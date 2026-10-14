<?php

namespace App\Services\Bubbles;

use App\Enums\Language;
use Laravel\Ai\Messages\Message;
use Laravel\Ai\Messages\ToolResultMessage;

class BubblesResultFormatter
{
    /**
     * Format only one successful result from the immediately preceding tool turn.
     *
     * @param  array<int, Message>  $messages
     */
    public function fromMessages(array $messages, Language $language): ?string
    {
        $last = $messages[array_key_last($messages)] ?? null;

        if (! $last instanceof ToolResultMessage || $last->toolResults->count() !== 1) {
            return null;
        }

        $result = $last->toolResults->first();

        if (! $result->successful() || ! is_string($result->result)) {
            return null;
        }

        $data = json_decode($result->result, true);

        if (! is_array($data) || ($data['success'] ?? false) !== true) {
            return null;
        }

        if ($result->name === 'CreateBookingTool' && ! empty($data['booking_code'])) {
            return $this->booking($data, $language);
        }

        if (in_array($result->name, ['ChangeBookingStatusTool', 'ChangeMachineStatusTool'], true)
            && isset($data['code'], $data['status'])) {
            return app(BubblesConfirmationService::class)->formatResult($data, $language);
        }

        return null;
    }

    /**
     * Render committed booking details without estimating missing intake values.
     *
     * @param  array<string, mixed>  $data
     */
    private function booking(array $data, Language $language): string
    {
        $tagalog = $language === Language::TAGALOG;
        $awaiting = ($data['intake_status'] ?? null) === 'awaiting_intake';

        $lines = [$awaiting
            ? ($tagalog ? '✅ **Nagawa na ang booking request**' : '✅ **Booking request created**')
            : ($tagalog ? '✅ **Nagawa na ang booking**' : '✅ **Booking created**')];
        $lines[] = '';

        $fields = [
            'Reference' => $data['booking_code'],
            'Customer' => trim(($data['customer_name'] ?? '').(! empty($data['customer_phone']) ? ', '.$data['customer_phone'] : '')),
            'Service / Mode' => implode(' / ', array_filter([$data['service_type'] ?? null, $data['service_mode'] ?? null])),
            'Status' => implode(', ', array_filter([$data['status'] ?? null, $data['slot_status'] ?? null])),
        ];

        if (! $awaiting) {
            $fields['Weight / Loads'] = implode(' / ', array_filter([
                isset($data['weight_kg']) ? $data['weight_kg'].' kg' : null,
                isset($data['loads_count']) ? $data['loads_count'].' load(s)' : null,
            ]));
            $fields['Payment'] = implode(', ', array_filter([
                $data['payment_status'] ?? null,
                $data['payment_method'] ?? null,
                $data['total_amount'] ?? null,
            ]));

            $fields['Assigned staff'] = $data['assigned_staff'] ?? null;
            $fields['Machines'] = implode('; ', array_filter([
                $data['washer_details'] ?? $data['washer'] ?? null,
                $data['dryer_details'] ?? $data['dryer'] ?? null,
            ]));
            $fields['Estimated pickup'] = $data['estimated_pickup_at'] ?? ($tagalog ? 'Hindi pa kumpirmado' : 'Not yet confirmed');
        }

        $fields['Add-ons'] = empty($data['items']) ? ($tagalog ? 'Wala' : 'None')
            : implode('; ', array_map(
                fn (array $item): string => ($item['name'] ?? '').' × '.($item['quantity'] ?? '').' ('.($item['subtotal'] ?? '').')',
                $data['items'],
            ));

        $fields['Notes'] = $data['special_notes'] ?? null;

        foreach ($fields as $label => $value) {
            if ($value !== null && $value !== '') {
                if ($tagalog) {
                    $label = [
                        'Reference' => 'Reference',
                        'Customer' => 'Customer',
                        'Service / Mode' => 'Serbisyo / Mode',
                        'Status' => 'Status',
                        'Weight / Loads' => 'Timbang / Loads',
                        'Payment' => 'Bayad',
                        'Assigned staff' => 'Naka-assign na staff',
                        'Machines' => 'Mga machine',
                        'Estimated pickup' => 'Tinatayang pickup',
                        'Add-ons' => 'Add-ons',
                        'Notes' => 'Mga bilin',
                    ][$label];
                }

                $lines[] = '- **'.$label.':** '.$this->plain((string) $value);
            }
        }

        if ($awaiting) {
            $lines[] = '';
            $lines[] = $tagalog
                ? 'Timbang, presyo, machines at pickup time ay kukumpirmahin ng staff sa intake.'
                : 'Staff will confirm weight, price, machines and pickup time after receiving and weighing the laundry.';
        }

        return implode("\n", $lines);
    }

    /**
     * Keep booking values on one line and escape characters used by Markdown formatting.
     */
    private function plain(string $value): string
    {
        return str_replace(['\\', '*', '_', '`', '[', ']'], ['\\\\', '\\*', '\\_', '\\`', '\\[', '\\]'], preg_replace('/[\r\n]+/u', ' ', $value) ?? $value);
    }
}
