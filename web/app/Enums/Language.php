<?php

namespace App\Enums;

enum Language: string
{
    case ENGLISH = 'en';
    case TAGALOG = 'tl';

    /**
     * Get the language label.
     */
    public function label(): string
    {
        return match ($this) {
            self::ENGLISH => 'English',
            self::TAGALOG => 'Tagalog',
        };
    }
}
