<?php

namespace App\Services\Bubbles;

use App\Enums\Language;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Laravel\Ai\Approvals\Decision;
use Laravel\Ai\Approvals\Decisions;
use Laravel\Ai\Approvals\PendingApproval;
use Laravel\Ai\Models\Conversation;

class BubblesConfirmationService
{
    /**
     * Require ownership before continuing an AI conversation.
     */
    public function authorize(User $user, ?string $conversationId): void
    {
        if ($conversationId === null) {
            return;
        }

        $belongsToUser = Conversation::query()
            ->whereKey($conversationId)
            ->where('participant_type', Conversation::participantType($user))
            ->where('participant_id', Conversation::participantKey($user))
            ->exists();

        abort_unless($belongsToUser, 404, 'Conversation not found.');
    }

    /**
     * Build an account-scoped key for the conversation's pending action.
     */
    public function key(User $user, string $conversationId): string
    {
        return 'bubbles-status:'.$user->id.':'.$conversationId;
    }

    /**
     * Store one pending status approval and return its confirmation message.
     *
     * @param  iterable<PendingApproval>  $approvals
     */
    public function remember(User $user, string $conversationId, iterable $approvals, Language $language): ?string
    {
        $pending = collect($approvals)->filter(fn (PendingApproval $approval) => in_array($approval->tool, ['ChangeBookingStatusTool', 'ChangeMachineStatusTool'], true));

        if ($pending->isEmpty()) {
            return null;
        }

        $approval = $pending->first();
        $preview = json_decode($approval->reason ?? '{}', true);
        $key = $this->key($user, $conversationId);
        $valid = $pending->count() === 1 && ($preview['success'] ?? false) === true;
        $data = [
            'id' => $approval->id,
            'ids' => $pending->pluck('id')->all(),
            'user_id' => $user->id,
            'kind' => $preview['kind'] ?? null,
            'arguments' => $approval->arguments,
            'snapshot' => $preview['snapshot'] ?? null,
            'preview' => $preview,
            'valid' => $valid,
            'consumed' => false,
            'expires_at' => now()->addMinutes(5)->timestamp,
            'receipt_key' => $key.':receipt:'.Str::uuid(),
        ];

        Cache::put($key, $data, now()->addDay());

        if (! $valid) {
            if ($pending->count() !== 1) {
                return $language === Language::TAGALOG
                    ? 'Pumili muna ng isang booking o machine. Isa-isang pagbabago lang ang puwedeng kumpirmahin.'
                    : 'Choose one booking or machine. Confirm one status change at a time.';
            }

            return $this->previewFailure($preview['error'] ?? '', $language);
        }

        return $this->question($preview, $language);
    }

    /**
     * Resolve the latest reply into a confirmation, rejection or clarification.
     *
     * @return array{input: string|Decisions, approval: array<string, mixed>|null, reply: string|null}
     */
    public function input(User $user, ?string $conversationId, string $message, Language $language): array
    {
        if ($conversationId === null || ! ($pending = Cache::get($this->key($user, $conversationId)))) {
            return ['input' => $message, 'approval' => null, 'reply' => null];
        }

        $reply = trim(mb_strtolower(trim($message)), " \t\n\r\0\x0B.!?");
        $yes = in_array($reply, ['yes', 'confirm', 'yes confirm', 'yes, confirm', 'proceed', 'oo', 'sige', 'ituloy', 'oo ituloy', 'oo, ituloy'], true);
        $no = in_array($reply, ['no', 'reject', 'do not proceed', 'hindi', 'huwag', 'wag'], true);
        $expired = $pending['expires_at'] <= now()->timestamp;
        $receipt = Cache::get($pending['receipt_key']);

        if ($receipt !== null) {
            if ($yes) {
                return ['input' => $message, 'approval' => null, 'reply' => $this->result($receipt, $language)];
            }

            Cache::forget($this->key($user, $conversationId));

            return ['input' => $message, 'approval' => null, 'reply' => null];
        }

        if (! $yes && ! $no && ! $expired && $pending['valid']) {
            return ['input' => $message, 'approval' => null, 'reply' => $this->question($pending['preview'], $language)];
        }

        $approve = $yes && ! $expired && $pending['valid'];
        $decisions = [];

        foreach ($pending['ids'] as $id) {
            $decisions[$id] = $approve ? Decision::approve() : Decision::reject('Not approved. Request a new action if needed.');
        }

        if ($pending['consumed']) {
            Cache::forget($this->key($user, $conversationId));

            return ['input' => $message, 'approval' => null, 'reply' => null];
        }

        $pending['valid'] = false;
        $pending['consumed'] = true;
        Cache::put($this->key($user, $conversationId), $pending, now()->addDay());

        return ['input' => Decisions::from($decisions), 'approval' => $approve ? $pending : null, 'reply' => null];
    }

    /**
     * Return the saved action result in the selected response language.
     *
     * @param  array<string, mixed>|null  $approval
     */
    public function receipt(?array $approval, Language $language): ?string
    {
        $result = $approval ? Cache::get($approval['receipt_key']) : null;

        return $result ? $this->result($result, $language) : null;
    }

    /**
     * Use the same localized wording for saved receipts and direct SDK confirmations.
     */
    public function formatResult(array $result, Language $language): string
    {
        return $this->result($result, $language);
    }

    /**
     * Explain the exact status change and its effects before confirmation.
     *
     * @param  array<string, mixed>  $preview
     */
    private function question(array $preview, Language $language): string
    {
        $effects = [
            'paid' => ['Records payment as paid.', 'Mamarkahang bayad ang booking.'],
            'release' => ['Releases its machines.', 'Pakakawalan ang mga naka-assign na machine.'],
            'physical' => ['Do the physical laundry work yourself; this only updates the app.', 'Ikaw pa rin ang gagawa ng pag-load, paglipat o pagkuha ng laundry; app lang ang mababago.'],
            'cancel' => ['Cancels the booking and restores applicable supplies.', 'Kakanselahin ang booking at ibabalik ang naaangkop na supplies.'],
            'notify' => ['Notifies the customer that laundry is ready.', 'Aabisuhan ang customer na puwede nang kunin ang laundry.'],
            'queue_assignment' => ['Queued laundry may be assigned to this machine.', 'Maaaring ma-assign dito ang laundry na nasa pila.'],
            'maintenance' => ['Makes this machine unavailable for new assignments.', 'Hindi muna puwedeng ma-assign dito ang bagong laundry.'],
        ];
        $index = $language === Language::TAGALOG ? 1 : 0;
        $details = implode(' ', array_map(fn (string $effect) => $effects[$effect][$index], $preview['effects']));
        $from = $this->statusLabel($preview['previous_status'], $language);
        $to = $this->statusLabel($preview['status'], $language);

        return $language === Language::TAGALOG
            ? "Babaguhin ang {$preview['code']}: {$from} -> {$to}. {$details} Itutuloy? Sabihin ang 'Oo, ituloy' o 'Hindi'."
            : "Change {$preview['code']}: {$from} -> {$to}. {$details} Confirm? Say 'Yes, confirm' or 'No'.";
    }

    /**
     * Describe the saved action outcome without executing the action again.
     *
     * @param  array<string, mixed>  $result
     */
    private function result(array $result, Language $language): string
    {
        if (! $result['success']) {
            return $language === Language::TAGALOG
                ? 'Hindi nabago ang status. Maaaring nagbago na ang booking, machine o operation. Hilingin ulit ang pagbabago para sa bagong confirmation.'
                : 'The status was not changed. The booking, machine or operation may have changed. Request the action again for a fresh confirmation.';
        }

        $status = $this->statusLabel($result['status'], $language);

        return $language === Language::TAGALOG
            ? "Nabago na ang {$result['code']} sa {$status}."
            : "Updated {$result['code']} to {$status}.";
    }

    /**
     * Format a status label in the selected response language.
     */
    private function statusLabel(string $status, Language $language): string
    {
        if ($language !== Language::TAGALOG) {
            return str_replace('_', ' ', $status);
        }

        return match ($status) {
            'pending' => 'naghihintay',
            'assigned' => 'naka-assign',
            'in_progress', 'washing' => 'nilalabhan',
            'drying' => 'pinatutuyo',
            'folding' => 'tinutupi',
            'ready_for_pickup' => 'puwede nang kunin',
            'completed' => 'tapos na',
            'cancelled' => 'kanselado',
            'available' => 'puwedeng gamitin',
            'maintenance' => 'inaayos',
            'out_of_order' => 'sira',
            default => str_replace('_', ' ', $status),
        };
    }

    /**
     * Explain why a requested status change cannot proceed.
     */
    private function previewFailure(string $error, Language $language): string
    {
        $messages = [
            'No matching booking found for your account.' => ['No matching booking found for your account.', 'Walang booking na tumutugma sa account mo.'],
            'No matching machine found.' => ['No matching machine found.', 'Walang machine na tumutugma sa code na iyon.'],
            'Receive and weigh the laundry before processing.' => ['Staff must receive and weigh the laundry first.', 'Kailangang tanggapin at timbangin muna ng staff ang laundry.'],
            'Claim this booking through the existing workflow first.' => ['Claim this booking in the app first.', 'I-claim muna ang booking sa app.'],
            'This machine is occupied or assigned to an active booking.' => ['This machine is occupied or assigned to an active booking.', 'May laundry o aktibong booking na naka-assign sa machine na ito.'],
            'Only unused machines can be changed through Bubbles.' => ['Only unused machines can be changed through Bubbles.', 'Mga machine na hindi ginagamit lang ang puwedeng baguhin kay Bubbles.'],
            'Operation temporarily closed. Booking actions are paused until the operation reopens.' => ['Operations are paused. Request the change after reopening.', 'Naka-pause ang operation. Hilingin ulit ang pagbabago kapag bukas na.'],
        ];

        if (isset($messages[$error])) {
            return $messages[$error][$language === Language::TAGALOG ? 1 : 0];
        }

        return $language === Language::TAGALOG
            ? 'Hindi puwede ang pagbabagong ito sa kasalukuyang status o pahintulot mo. Tingnan muna ang booking o machine.'
            : 'This change is not allowed by the current status or your permissions. Check the booking or machine first.';
    }
}
