<?php

namespace App\Exceptions;

use Illuminate\Contracts\Debug\ShouldntReport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use RuntimeException;

class ShopClosedException extends RuntimeException implements ShouldntReport
{
    /**
     * Explain why booking operations are unavailable.
     */
    public function __construct()
    {
        parent::__construct('Shop temporarily closed. Booking actions are paused until the shop reopens.');
    }

    /**
     * Return a recognizable API error or a browser validation message.
     */
    public function render(Request $request): JsonResponse|RedirectResponse
    {
        if ($request->is('api/*') || $request->expectsJson()) {
            return response()->json([
                'message' => $this->getMessage(),
                'code' => 'SHOP_TEMPORARILY_CLOSED',
            ], 409);
        }

        return back()->withErrors(['shop' => $this->getMessage()]);
    }
}
