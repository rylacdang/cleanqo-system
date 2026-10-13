<?php

use App\Enums\BookingStatus;
use App\Events\LoyaltyPointsUpdated;
use App\Http\Resources\BookingReviewResource;
use App\Jobs\DeleteProfileAttachments;
use App\Models\Booking;
use App\Models\User;
use App\Policies\BookingReviewPolicy;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\BookingReview\BookingReviewRepositoryInterface;
use App\Services\Booking\BookingReviewService;
use App\Services\LoyaltyService;
use App\Services\OperationService;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

beforeEach(function () {
    Storage::fake('local');
    Event::fake([LoyaltyPointsUpdated::class]);
});

function photoReviewBooking(User $customer): Booking
{
    return Booking::factory()->create([
        'customer_id' => $customer->id,
        'status' => BookingStatus::COMPLETED,
        'payment_status' => 'paid',
    ]);
}

function photoReviewUrl(Booking $booking): string
{
    return '/api/v1/customer/bookings/'.$booking->id.'/review';
}

test('customers can submit reviews with zero one or five private photos', function (int $count) {
    $customer = User::factory()->customer()->create();
    $booking = photoReviewBooking($customer);
    $files = array_map(fn (int $index) => UploadedFile::fake()->image('photo-'.$index.'.jpg'), array_slice(range(1, 5), 0, $count));

    $response = $this->actingAs($customer)->post(photoReviewUrl($booking), ['rating' => 5, 'images' => $files], ['Accept' => 'application/json'])
        ->assertCreated()->assertJsonCount($count, 'data.review.images');

    $review = $booking->review()->first();
    expect($review->images ?? [])->toHaveCount($count);
    expect($customer->refresh()->loyalty_points)->toBe(3);
    foreach ($review->images ?? [] as $image) {
        Storage::disk('local')->assertExists($image['path']);
        expect($image['mime_type'])->toBe('image/jpeg');
    }
    foreach ($response->json('data.review.images') as $image) {
        expect($image)->toHaveKeys(['id', 'url', 'mime_type', 'size'])->not->toHaveKey('path');
    }
})->with([0, 1, 5]);

test('review uploads accept supported still image formats', function (string $extension, string $mime) {
    $customer = User::factory()->customer()->create();
    $booking = photoReviewBooking($customer);
    $this->actingAs($customer)->post(photoReviewUrl($booking), ['rating' => 4, 'images' => [UploadedFile::fake()->image('photo.'.$extension)]], ['Accept' => 'application/json'])
        ->assertCreated()->assertJsonPath('data.review.images.0.mime_type', $mime);
})->with([['png', 'image/png'], ['webp', 'image/webp']]);

test('invalid review uploads return 422 without saving a review or files', function (string $case, string $field) {
    $customer = User::factory()->customer()->create();
    $booking = photoReviewBooking($customer);
    $payload = match ($case) {
        'six' => ['images' => array_map(fn () => UploadedFile::fake()->image('photo.jpg'), range(1, 6))],
        'large' => ['images' => [UploadedFile::fake()->image('photo.jpg')->size(5121)]],
        'gif' => ['images' => [UploadedFile::fake()->image('photo.gif')]],
        'svg' => ['images' => [UploadedFile::fake()->createWithContent('photo.svg', '<svg xmlns="http://www.w3.org/2000/svg"></svg>')]],
        'heic' => ['images' => [UploadedFile::fake()->create('photo.heic', 10, 'image/heic')]],
        'spoof' => ['images' => [UploadedFile::fake()->createWithContent('photo.jpg', 'plain text pretending to be an image')->mimeType('text/plain')]],
        'metadata' => ['images' => [['path' => 'arbitrary/path', 'id' => (string) Str::uuid()]]],
        'remove' => ['remove_image_ids' => [(string) Str::uuid()]],
    };

    $this->actingAs($customer)->post(photoReviewUrl($booking), ['rating' => 5, ...$payload], ['Accept' => 'application/json'])
        ->assertUnprocessable()->assertJsonValidationErrors($field);
    $this->assertDatabaseCount('booking_reviews', 0);
    expect(Storage::disk('local')->allFiles('booking-review-images'))->toBe([]);
    expect($customer->refresh()->loyalty_points)->toBe(0);
})->with([
    ['six', 'images'], ['large', 'images.0'], ['gif', 'images.0'], ['svg', 'images.0'],
    ['heic', 'images.0'], ['spoof', 'images.0'], ['metadata', 'images.0'], ['remove', 'remove_image_ids'],
]);

test('photo edits retain existing photos append new ones and never reward again', function () {
    $customer = User::factory()->customer()->create();
    $booking = photoReviewBooking($customer);
    $service = app(BookingReviewService::class);
    $original = $service->submit($booking, $customer, ['rating' => 5, 'images' => [UploadedFile::fake()->image('first.jpg')]])['review'];
    $first = $original->images[0];

    $this->actingAs($customer)->patchJson(photoReviewUrl($booking), ['rating' => 4])->assertOk()->assertJsonPath('data.images.0.id', $first['id']);
    $updated = $service->update($booking, $customer, ['rating' => 3, 'images' => [UploadedFile::fake()->image('second.png')]]);
    expect($updated->images)->toHaveCount(2);
    expect($updated->images[0]['id'])->toBe($first['id']);
    Storage::disk('local')->assertExists($first['path']);
    expect($customer->refresh()->loyalty_points)->toBe(3);
    $this->assertDatabaseCount('loyalty_point_transactions', 1);
});

test('multipart method override removes and replaces photos then allows clearing all photos', function () {
    $customer = User::factory()->customer()->create();
    $booking = photoReviewBooking($customer);
    $original = app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 5, 'images' => [UploadedFile::fake()->image('first.jpg')]])['review'];
    $first = $original->images[0];

    $response = $this->actingAs($customer)->post(photoReviewUrl($booking), [
        '_method' => 'PATCH', 'rating' => 4, 'remove_image_ids' => [$first['id']],
        'images' => [UploadedFile::fake()->image('replacement.jpg')],
    ], ['Accept' => 'application/json'])->assertOk()->assertJsonCount(1, 'data.images');
    Storage::disk('local')->assertMissing($first['path']);
    $replacement = $booking->review()->first()->images[0];
    Storage::disk('local')->assertExists($replacement['path']);

    $this->patchJson(photoReviewUrl($booking), ['rating' => 3, 'remove_image_ids' => [$response->json('data.images.0.id')]])
        ->assertOk()->assertJsonPath('data.images', []);
    Storage::disk('local')->assertMissing($replacement['path']);
    expect($booking->review()->first()->images)->toBeNull();
});

test('edits reject a combined total above five without partial changes or orphan uploads', function () {
    $customer = User::factory()->customer()->create();
    $booking = photoReviewBooking($customer);
    $original = app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 5, 'images' => array_map(fn () => UploadedFile::fake()->image('photo.jpg'), range(1, 5))])['review'];

    $this->actingAs($customer)->post(photoReviewUrl($booking), ['_method' => 'PATCH', 'rating' => 1, 'images' => [UploadedFile::fake()->image('extra.jpg')]], ['Accept' => 'application/json'])
        ->assertUnprocessable()->assertJsonValidationErrors('images');
    expect($original->refresh()->rating)->toBe(5);
    expect($original->images)->toHaveCount(5);
    expect(Storage::disk('local')->allFiles('booking-review-images'))->toHaveCount(5);
});

test('edits reject foreign missing and duplicate removal ids', function (string $case) {
    $customer = User::factory()->customer()->create();
    $booking = photoReviewBooking($customer);
    $service = app(BookingReviewService::class);
    $original = $service->submit($booking, $customer, ['rating' => 5, 'images' => [UploadedFile::fake()->image('photo.jpg')]])['review'];
    $other = $service->submit(photoReviewBooking($customer), $customer, ['rating' => 5, 'images' => [UploadedFile::fake()->image('other.jpg')]])['review'];
    $ids = match ($case) {
        'foreign' => [$other->images[0]['id']],
        'missing' => [(string) Str::uuid()],
        'duplicate' => [$original->images[0]['id'], $original->images[0]['id']],
    };
    $this->actingAs($customer)->patchJson(photoReviewUrl($booking), ['rating' => 1, 'remove_image_ids' => $ids])
        ->assertUnprocessable()->assertJsonValidationErrors($case === 'duplicate' ? 'remove_image_ids.0' : 'remove_image_ids');
    expect($original->refresh()->rating)->toBe(5);
    expect(Storage::disk('local')->allFiles('booking-review-images'))->toHaveCount(2);
})->with(['foreign', 'missing', 'duplicate']);

test('duplicate submissions preserve the original photos and clean up retry uploads', function () {
    $customer = User::factory()->customer()->create();
    $booking = photoReviewBooking($customer);
    $original = app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 5, 'images' => [UploadedFile::fake()->image('first.jpg')]])['review'];
    $this->actingAs($customer)->post(photoReviewUrl($booking), ['rating' => 1, 'images' => [UploadedFile::fake()->image('retry.jpg')]], ['Accept' => 'application/json'])
        ->assertOk()->assertJsonPath('data.review.images.0.id', $original->images[0]['id'])->assertJsonPath('data.review.rating', 5);
    expect(Storage::disk('local')->allFiles('booking-review-images'))->toHaveCount(1);
    expect($customer->refresh()->loyalty_points)->toBe(3);
});

test('private photos are accessible to their owner staff and admins only', function (string $role, int $status) {
    $owner = User::factory()->customer()->create();
    $booking = photoReviewBooking($owner);
    $review = app(BookingReviewService::class)->submit($booking, $owner, ['rating' => 5, 'images' => [UploadedFile::fake()->image('photo.jpg')]])['review'];
    $actor = $role === 'owner' ? $owner : User::factory()->{$role}()->create();
    expect((new BookingReviewPolicy)->view($actor, $review))->toBe($status === 200);
    $token = $actor->createToken('photo-test')->plainTextToken;
    $this->withToken($token)->get('/api/v1/bookings/'.$booking->id.'/review/images/'.$review->images[0]['id'])
        ->assertStatus($status);
})->with([['owner', 200], ['staff', 200], ['admin', 200], ['customer', 403]]);

test('private photo responses disable caching and missing files or ids return 404', function () {
    $customer = User::factory()->customer()->create();
    $booking = photoReviewBooking($customer);
    $review = app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 5, 'images' => [UploadedFile::fake()->image('photo.jpg')]])['review'];
    $url = '/api/v1/bookings/'.$booking->id.'/review/images/'.$review->images[0]['id'];
    $this->actingAs($customer)->get($url)->assertOk()->assertHeader('Content-Type', 'image/jpeg')
        ->assertHeader('Cache-Control', 'max-age=0, no-store, private')->assertHeader('X-Content-Type-Options', 'nosniff');
    $this->get('/api/v1/bookings/'.$booking->id.'/review/images/'.Str::uuid())->assertNotFound();
    Storage::disk('local')->delete($review->images[0]['path']);
    $this->get($url)->assertNotFound();
});

test('photo reads and uploads require authentication', function () {
    $customer = User::factory()->customer()->create();
    $booking = photoReviewBooking($customer);
    $this->getJson('/api/v1/bookings/'.$booking->id.'/review/images/'.Str::uuid())->assertUnauthorized();
    $this->post(photoReviewUrl($booking), ['rating' => 5, 'images' => [UploadedFile::fake()->image('photo.jpg')]], ['Accept' => 'application/json'])->assertUnauthorized();
    expect(Storage::disk('local')->allFiles('booking-review-images'))->toBe([]);
});

test('other customers cannot upload photos and unpaid bookings write no files', function () {
    $owner = User::factory()->customer()->create();
    $booking = photoReviewBooking($owner);
    $this->actingAs(User::factory()->customer()->create())->post(photoReviewUrl($booking), ['rating' => 5, 'images' => [UploadedFile::fake()->image('photo.jpg')]], ['Accept' => 'application/json'])->assertForbidden();
    $booking->update(['payment_status' => 'unpaid']);
    $this->actingAs($owner)->post(photoReviewUrl($booking), ['rating' => 5, 'images' => [UploadedFile::fake()->image('photo.jpg')]], ['Accept' => 'application/json'])->assertUnprocessable();
    expect(Storage::disk('local')->allFiles('booking-review-images'))->toBe([]);
});

test('resources include safe photo metadata without additional queries', function () {
    $customer = User::factory()->customer()->create();
    $booking = photoReviewBooking($customer);
    app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 5, 'images' => [UploadedFile::fake()->image('photo.jpg')]]);
    $reviews = app(BookingReviewRepositoryInterface::class)->paginateVisible($customer, []);
    DB::enableQueryLog();
    DB::flushQueryLog();
    $payload = BookingReviewResource::collection($reviews)->resolve(Request::create('/api/v1/customer/reviews'));
    expect(DB::getQueryLog())->toBe([]);
    DB::disableQueryLog();
    expect($payload[0]['images'][0])->not->toHaveKey('path');
    $this->actingAs($customer)->getJson(photoReviewUrl($booking))->assertOk()->assertJsonCount(1, 'data.images');
    $this->getJson('/api/v1/customer/bookings/'.$booking->id)->assertOk()->assertJsonCount(1, 'data.review.images');
    $this->actingAs(User::factory()->staff()->create())->getJson('/api/v1/staff/reviews')->assertOk()->assertJsonCount(1, 'data.data.0.images');
});

test('admin web photo URLs use session authorization', function () {
    $customer = User::factory()->customer()->create();
    $booking = photoReviewBooking($customer);
    $review = app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 5, 'images' => [UploadedFile::fake()->image('photo.jpg')]])['review'];
    $url = '/bookings/'.$booking->id.'/review/images/'.$review->images[0]['id'];
    $this->get($url)->assertRedirect('/login');
    $this->actingAs(User::factory()->admin()->create())->get($url)->assertOk();
});

test('account deletion queues private review photos separately from public chat files', function () {
    Queue::fake([DeleteProfileAttachments::class]);
    $customer = User::factory()->customer()->create();
    $booking = photoReviewBooking($customer);
    $review = app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 5, 'images' => [UploadedFile::fake()->image('photo.jpg')]])['review'];
    $path = $review->images[0]['path'];
    $this->actingAs($customer)->deleteJson('/api/v1/profile', ['password' => 'password'])->assertOk();
    $this->assertDatabaseMissing('booking_reviews', ['id' => $review->id]);
    Queue::assertPushed(DeleteProfileAttachments::class, fn ($job) => $job->disk === 'local' && $job->paths === [$path]);
    (new DeleteProfileAttachments([$path], 'local'))->handle();
    Storage::disk('local')->assertMissing($path);
});

test('partial storage failure removes uploaded files without creating a review', function () {
    $customer = User::factory()->customer()->create();
    $booking = photoReviewBooking($customer);
    $failingFile = Mockery::mock(UploadedFile::class);
    $failingFile->shouldReceive('getMimeType')->once()->andReturn('image/jpeg');
    $failingFile->shouldReceive('getSize')->once()->andReturn(100);
    $failingFile->shouldReceive('store')->once()->with('booking-review-images', 'local')->andReturn(false);

    expect(fn () => app(BookingReviewService::class)->submit($booking, $customer, [
        'rating' => 5, 'images' => [UploadedFile::fake()->image('first.jpg'), $failingFile],
    ]))->toThrow(RuntimeException::class, 'Could not store the uploaded photo.');
    expect(Storage::disk('local')->allFiles('booking-review-images'))->toBe([]);
    $this->assertDatabaseCount('booking_reviews', 0);
    expect($customer->refresh()->loyalty_points)->toBe(0);
});

test('transaction failures clean up new photos and preserve saved reviews', function () {
    $customer = User::factory()->customer()->create();
    $booking = photoReviewBooking($customer);
    $original = app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 5, 'images' => [UploadedFile::fake()->image('first.jpg')]])['review'];
    $repository = Mockery::mock(BookingReviewRepositoryInterface::class);
    $repository->shouldReceive('findForBooking')->once()->with($booking->id)->andReturn($original);
    $repository->shouldReceive('update')->once()->andThrow(new RuntimeException('Database failure'));
    $service = new BookingReviewService(app(BookingRepositoryInterface::class), $repository, app(LoyaltyService::class), app(OperationService::class));

    expect(fn () => $service->update($booking, $customer, [
        'rating' => 1, 'remove_image_ids' => [$original->images[0]['id']], 'images' => [UploadedFile::fake()->image('replacement.jpg')],
    ]))->toThrow(RuntimeException::class, 'Database failure');
    expect($original->refresh()->rating)->toBe(5);
    Storage::disk('local')->assertExists($original->images[0]['path']);
    expect(Storage::disk('local')->allFiles('booking-review-images'))->toHaveCount(1);
});

test('retrying a rolled back edit reuses uploads and deletes removed files only after commit', function () {
    $customer = User::factory()->customer()->create();
    $booking = photoReviewBooking($customer);
    $original = app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 5, 'images' => [UploadedFile::fake()->image('first.jpg')]])['review'];
    $originalPath = $original->images[0]['path'];
    $operation = Mockery::mock(OperationService::class);
    $operation->shouldReceive('transaction')->once()->andReturnUsing(function (callable $callback) use ($originalPath) {
        try {
            DB::transaction(function () use ($callback, $originalPath) {
                $callback();
                Storage::disk('local')->assertExists($originalPath);
                throw new RuntimeException('Retry the transaction');
            });
        } catch (RuntimeException $exception) {
            expect($exception->getMessage())->toBe('Retry the transaction');
        }
        Storage::disk('local')->assertExists($originalPath);

        return DB::transaction($callback);
    });
    $service = new BookingReviewService(app(BookingRepositoryInterface::class), app(BookingReviewRepositoryInterface::class), app(LoyaltyService::class), $operation);
    $updated = $service->update($booking, $customer, ['rating' => 3, 'remove_image_ids' => [$original->images[0]['id']], 'images' => [UploadedFile::fake()->image('replacement.jpg')]]);
    expect($updated->images)->toHaveCount(1);
    Storage::disk('local')->assertMissing($originalPath);
    Storage::disk('local')->assertExists($updated->images[0]['path']);
    expect(Storage::disk('local')->allFiles('booking-review-images'))->toHaveCount(1);
});

test('cleanup failure does not undo a committed review edit', function () {
    $customer = User::factory()->customer()->create();
    $booking = photoReviewBooking($customer);
    $original = app(BookingReviewService::class)->submit($booking, $customer, ['rating' => 5, 'images' => [UploadedFile::fake()->image('first.jpg')]])['review'];
    $disk = Mockery::mock(Storage::disk('local'));
    $disk->shouldReceive('delete')->once()->with([$original->images[0]['path']])->andReturn(false);
    Storage::shouldReceive('disk')->once()->with('local')->andReturn($disk);
    $updated = app(BookingReviewService::class)->update($booking, $customer, ['rating' => 2, 'remove_image_ids' => [$original->images[0]['id']]]);
    expect($updated->rating)->toBe(2);
    expect($updated->images)->toBeNull();
});

test('profile cleanup jobs queued before the disk field was added still use public storage', function () {
    Storage::fake('public');
    Storage::disk('public')->put('chat-attachments/legacy.txt', 'file');
    $reflection = new ReflectionClass(DeleteProfileAttachments::class);
    $job = $reflection->newInstanceWithoutConstructor();
    $reflection->getProperty('paths')->setValue($job, ['chat-attachments/legacy.txt']);
    $job->handle();
    Storage::disk('public')->assertMissing('chat-attachments/legacy.txt');
});
