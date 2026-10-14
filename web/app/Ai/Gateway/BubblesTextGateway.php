<?php

namespace App\Ai\Gateway;

use App\Enums\Language;
use App\Services\Bubbles\BubblesResultFormatter;
use Generator;
use Illuminate\Support\Str;
use Laravel\Ai\Contracts\Gateway\StepTextGateway;
use Laravel\Ai\Contracts\Providers\TextProvider;
use Laravel\Ai\Gateway\StepContext;
use Laravel\Ai\Gateway\StepResponse;
use Laravel\Ai\Gateway\TextGenerationOptions;
use Laravel\Ai\Responses\Data\FinishReason;
use Laravel\Ai\Responses\Data\Meta;
use Laravel\Ai\Responses\Data\Usage;
use Laravel\Ai\Streaming\Events\TextDelta;
use Laravel\Ai\Streaming\Events\TextEnd;
use Laravel\Ai\Streaming\Events\TextStart;

class BubblesTextGateway implements StepTextGateway
{
    public function __construct(
        private readonly StepTextGateway $gateway,
        private readonly Language $language,
        private readonly BubblesResultFormatter $formatter,
    ) {}

    /**
     * Return a saved tool confirmation, or delegate the step to the AI provider.
     */
    public function generateTextStep(TextProvider $provider, string $model, ?string $instructions, array $messages, array $tools, ?array $schema, ?TextGenerationOptions $options, ?int $timeout, StepContext $stepContext): StepResponse
    {
        $text = $this->formatter->fromMessages($messages, $this->language);

        if ($text === null) {
            return $this->gateway->generateTextStep($provider, $model, $instructions, $messages, $tools, $schema, $options, $timeout, $stepContext);
        }

        return $this->response($text, $model);
    }

    /**
     * Emit a local confirmation through SDK text events, or stream the provider's reply.
     */
    public function generateStreamStep(string $invocationId, TextProvider $provider, string $model, ?string $instructions, array $messages, array $tools, ?array $schema, ?TextGenerationOptions $options, ?int $timeout, StepContext $stepContext): Generator
    {
        $text = $this->formatter->fromMessages($messages, $this->language);

        if ($text === null) {
            return yield from $this->gateway->generateStreamStep($invocationId, $provider, $model, $instructions, $messages, $tools, $schema, $options, $timeout, $stepContext);
        }

        $messageId = (string) Str::uuid();

        yield (new TextStart((string) Str::uuid(), $messageId, time()))->withInvocationId($invocationId);
        yield (new TextDelta((string) Str::uuid(), $messageId, $text, time()))->withInvocationId($invocationId);
        yield (new TextEnd((string) Str::uuid(), $messageId, time()))->withInvocationId($invocationId);

        return $this->response($text, $model);
    }

    /**
     * Retain the SDK's tool history and approval receipts without another provider request.
     */
    private function response(string $text, string $model): StepResponse
    {
        return new StepResponse($text, [], FinishReason::Stop, new Usage, new Meta('local', $model));
    }
}
