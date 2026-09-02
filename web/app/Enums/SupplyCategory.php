<?php

namespace App\Enums;

enum SupplyCategory: string
{
    case DETERGENT = 'detergent';
    case SOFTENER = 'softener';
    case BLEACH = 'bleach';
    case STAIN_REMOVER = 'stain_remover';
    case PACKAGING = 'packaging';
    case OTHER = 'other';

    /**
     * Get user-friendly label for the category.
     */
    public function label(): string
    {
        return match ($this) {
            self::DETERGENT => 'Detergent',
            self::SOFTENER => 'Fabric Softener',
            self::BLEACH => 'Bleach & Sanitizer',
            self::STAIN_REMOVER => 'Stain Remover',
            self::PACKAGING => 'Packaging & Bags',
            self::OTHER => 'Other Supplies',
        };
    }
}
