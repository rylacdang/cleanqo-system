<?php

namespace App\Http\Requests\Ai;

use App\Enums\Language;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class BubblesVoiceRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'audio' => [
                'required',
                'file',
                'mimes:m4a,mp3,mp4,wav,aac,ogg,webm',
                'max:25600', // 25 MB max
            ],
            'conversation_id' => ['nullable', 'string', 'max:255'],
            'language' => ['nullable', Rule::enum(Language::class)],
        ];
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'audio.required' => 'An audio recording file is required.',
            'audio.file' => 'The audio upload must be a valid file.',
            'audio.mimes' => 'The audio file must be in m4a, mp3, mp4, wav, aac, ogg, or webm format.',
            'audio.max' => 'The audio file size cannot exceed 25MB.',
        ];
    }
}
