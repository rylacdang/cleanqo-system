<?php

use Illuminate\Support\Facades\Http;

beforeEach(function () {
    app()->detectEnvironment(fn () => 'local');
    config(['services.expo.port' => 8081]);
    Http::preventStrayRequests();
});

test('guests receive a QR code for the current Expo launch URL', function (string $url) {
    Http::fake([
        'http://127.0.0.1:8081/_expo/open?platform=android' => Http::response(['url' => $url]),
    ]);

    $response = $this->getJson(route('mobile-app.qr'));

    $response->assertOk()->assertJsonPath('status', 'online')->assertJsonPath('url', $url);
    expect(base64_decode(substr($response->json('qrCode'), strlen('data:image/svg+xml;base64,'))))
        ->toContain('<svg');
    expect($response->headers->get('Cache-Control'))->toContain('no-store');
    Http::assertSentCount(1);
})->with([
    'LAN' => 'exp://192.168.1.10:8081',
    'tunnel' => 'exp://example.exp.direct',
    'development build' => 'mobile://expo-development-client/?url=http%3A%2F%2F192.168.1.10%3A8081',
]);

test('guests receive an offline state when Expo is stopped', function () {
    Http::fake([
        'http://127.0.0.1:8081/_expo/open?platform=android' => Http::failedConnection(),
    ]);

    $this->getJson(route('mobile-app.qr'))->assertOk()->assertExactJson([
        'status' => 'offline', 'url' => null, 'qrCode' => null,
    ]);
    Http::assertSentCount(1);
});

test('guests receive an offline state for invalid Expo responses', function (array $body, int $status) {
    Http::fake([
        'http://127.0.0.1:8081/_expo/open?platform=android' => Http::response($body, $status),
    ]);

    $this->getJson(route('mobile-app.qr'))->assertOk()->assertExactJson([
        'status' => 'offline', 'url' => null, 'qrCode' => null,
    ]);
    Http::assertSentCount(1);
})->with([
    'missing URL' => [[], 200],
    'invalid URL type' => [['url' => []], 200],
    'unsafe scheme' => [['url' => 'javascript:alert(1)'], 200],
    'server error' => [['url' => 'exp://192.168.1.10:8081'], 500],
    'redirect' => [[], 302],
]);

test('the QR endpoint never probes Expo outside local development', function () {
    app()->detectEnvironment(fn () => 'production');

    $this->getJson(route('mobile-app.qr'))->assertOk()->assertExactJson([
        'status' => 'unavailable', 'url' => null, 'qrCode' => null,
    ]);
    Http::assertNothingSent();
});

test('the configured port is used instead of a caller supplied URL', function () {
    config(['services.expo.port' => 8082]);
    Http::fake([
        'http://127.0.0.1:8082/_expo/open?platform=android' => Http::response(['url' => 'exp://192.168.1.10:8082']),
    ]);

    $this->getJson(route('mobile-app.qr', ['url' => 'http://example.com']))
        ->assertOk()->assertJsonPath('url', 'exp://192.168.1.10:8082');
    Http::assertSentCount(1);
});
