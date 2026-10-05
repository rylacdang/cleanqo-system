<?php

namespace App\Ai\Tools;

use App\Http\Resources\OperationStatusResource;
use App\Models\User;
use App\Services\OperationService;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Illuminate\Support\Facades\Gate;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;
use Throwable;

class ChangeOperationStatusTool implements Tool
{
    public function __construct(
        private readonly User $user,
        private readonly OperationService $operationServices,
    ) {}

    /**
     * Get the description of the tool's purpose.
     */
    public function description(): Stringable|string
    {
        return 'Pause or reopen CleanQo operations for authenticated staff or admins only. First explain the effects and ask for confirmation. Set confirmed to true only after the user confirms the specific action; never change operation status for a question, customer request, or ambiguous voice transcription.';
    }

    /**
     * Execute the tool.
     */
    public function handle(Request $request): Stringable|string
    {
        if (Gate::forUser($this->user)->denies('manage-operations')) {
            return (string) json_encode([
                'success' => false,
                'code' => 'FORBIDDEN',
                'error' => 'Only staff and admins may pause or reopen operations.',
            ]);
        }

        $action = $request['action'] ?? null;

        if (! in_array($action, ['pause', 'reopen'], true)) {
            return (string) json_encode([
                'success' => false,
                'error' => 'Choose either pause or reopen.',
            ]);
        }

        if (($request['confirmed'] ?? false) !== true) {
            return (string) json_encode([
                'success' => false,
                'confirmation_required' => true,
                'action' => $action,
                'message' => 'Explain the effects and ask the user to confirm this action before continuing.',
            ]);
        }

        try {
            $state = $action === 'pause'
                ? $this->operationServices->close($this->user->id)
                : $this->operationServices->reopen($this->user->id);

            return (string) json_encode([
                'success' => true,
                'operation' => (new OperationStatusResource($state))->resolve(),
                'message' => $state->is_open
                    ? 'Operation is open. Saved machine timers and queued assignments resume.'
                    : 'Operation is paused. Booking actions and app machine timers are paused. Existing bookings and chat remain available.',
                'appliance_note' => 'Staff must stop or restart physical machines themselves; this action only changes application workflows.',
            ]);
        } catch (Throwable $exception) {
            report($exception);

            return (string) json_encode([
                'success' => false,
                'error' => 'Unable to change operation status. Check the current status before retrying.',
            ]);
        }
    }

    /**
     * Get the tool's schema definition.
     */
    public function schema(JsonSchema $schema): array
    {
        return [
            'action' => $schema->string()->enum(['pause', 'reopen'])
                ->description('The specific action requested by staff: pause operation or reopen operation.')
                ->required(),
            'confirmed' => $schema->boolean()
                ->description('True only after staff explicitly confirms the action after its effects have been explained.')
                ->required(),
        ];
    }
}
