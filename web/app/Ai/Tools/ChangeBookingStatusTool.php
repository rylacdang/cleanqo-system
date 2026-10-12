<?php

namespace App\Ai\Tools;

use App\Exceptions\OperationsPausedException;
use App\Models\User;
use App\Services\Bubbles\BubblesStatusService;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Illuminate\Validation\ValidationException;
use Laravel\Ai\Approvals\Approval;
use Laravel\Ai\Concerns\InteractsWithApprovals;
use Laravel\Ai\Contracts\Approvable;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;
use Symfony\Component\HttpKernel\Exception\HttpException;

class ChangeBookingStatusTool implements Approvable, Tool
{
    use InteractsWithApprovals;

    public function __construct(
        private readonly User $user,
        private readonly BubblesStatusService $statuses,
        private readonly ?array $approval = null,
    ) {}

    /**
     * Get the description of the tool's purpose.
     */
    public function description(): Stringable|string
    {
        return 'Propose a booking status change for one exact code. Always requires human confirmation. Use fresh lookup data and existing permissions. Never guess a code or treat questions as commands.';
    }

    /**
     * Execute the tool.
     */
    public function handle(Request $request): Stringable|string
    {
        return $this->statuses->execute($this->user, 'booking', $request->toArray(), $this->approval, $request->toolCallId());
    }

    /**
     * Get the tool's schema definition.
     *
     * @return array<string, mixed>
     */
    public function schema(JsonSchema $schema): array
    {
        return [
            'code' => $schema->string()->description('Exact booking code from a fresh lookup.')->required(),
            'status' => $schema->string()->enum(['washing', 'drying', 'folding', 'ready_for_pickup', 'completed', 'cancelled'])->required(),
            'notes' => $schema->string()->description('Optional notes, at most 500 characters.'),
        ];
    }

    /**
     * Require confirmation of a fresh, authorized status preview.
     */
    protected function needsApproval(Request $request): Approval|bool
    {
        try {
            $preview = $this->statuses->preview($this->user, 'booking', $request->toArray());
        } catch (HttpException|ValidationException|OperationsPausedException|AuthorizationException $exception) {
            $preview = ['success' => false, 'error' => $exception->getMessage()];
        }

        return Approval::required(json_encode($preview, JSON_THROW_ON_ERROR));
    }
}
