<?php

namespace App\Http\Controllers;

use App\Services\ExpoDevelopmentService;
use Illuminate\Http\JsonResponse;

class MobileAppQrController extends Controller
{
    /**
     * Show the mobile development server status for the QR panel.
     */
    public function __invoke(ExpoDevelopmentService $expo): JsonResponse
    {
        return response()->json($expo->status())->header('Cache-Control', 'no-store');
    }
}
