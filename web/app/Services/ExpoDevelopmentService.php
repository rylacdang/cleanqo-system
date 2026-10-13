<?php

namespace App\Services;

use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

class ExpoDevelopmentService
{
    /**
     * Read the current Expo launch URL and generate its QR code.
     *
     * @return array{status: string, url: ?string, qrCode: ?string}
     */
    public function status(): array
    {
        $offline = ['status' => 'offline', 'url' => null, 'qrCode' => null];

        if (! app()->environment('local')) {
            return ['status' => 'unavailable', 'url' => null, 'qrCode' => null];
        }

        try {
            $response = Http::acceptJson()->connectTimeout(1)->timeout(2)
                ->withoutRedirecting()
                ->get('http://127.0.0.1:'.(int) config('services.expo.port').'/_expo/open', [
                    'platform' => 'android',
                ]);
        } catch (ConnectionException) {
            return $offline;
        }

        $url = $response->json('url');

        if (! $response->successful() || ! is_string($url) || strlen($url) > 2048
            || ! preg_match('~^(?:exp|exps|https?|mobile)://[^\s]+$~', $url)) {
            return $offline;
        }

        $svg = (new Writer(new ImageRenderer(new RendererStyle(256), new SvgImageBackEnd)))
            ->writeString($url);

        return [
            'status' => 'online',
            'url' => $url,
            'qrCode' => 'data:image/svg+xml;base64,'.base64_encode($svg),
        ];
    }
}
