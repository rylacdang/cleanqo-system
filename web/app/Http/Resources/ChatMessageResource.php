<?php

namespace App\Http\Resources;

use App\Models\ChatMessage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/**
 * @mixin ChatMessage
 */
class ChatMessageResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'conversation_id' => $this->conversation_id,
            'sender' => [
                'id' => $this->sender?->id,
                'name' => $this->sender?->name,
                'role' => $this->sender?->role?->value,
            ],
            'body' => $this->body,
            'attachment' => $this->attachment_path ? [
                'url' => (function () use ($request) {
                    $url = Storage::disk('public')->url($this->attachment_path);
                    if ($request->hasHeader('Host') && ! app()->runningInConsole()) {
                        $url = preg_replace('#^https?://[^/]+#', $request->getSchemeAndHttpHost(), $url);
                    }

                    return $url;
                })(),
                'name' => $this->attachment_name,
                'type' => $this->attachment_type,
                'size' => $this->attachment_size,
            ] : null,
            'is_read' => $this->read_at !== null,
            'read_at' => $this->read_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
