<?php

namespace App\Services\Booking;

use App\Enums\BookingStatus;
use App\Models\Booking;
use App\Models\BookingReview;
use App\Models\User;
use App\Repositories\Booking\BookingRepositoryInterface;
use App\Repositories\BookingReview\BookingReviewRepositoryInterface;
use App\Services\LoyaltyService;
use App\Services\OperationService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class BookingReviewService
{
    public function __construct(
        private readonly BookingRepositoryInterface $bookingRepo,
        private readonly BookingReviewRepositoryInterface $reviewRepo,
        private readonly LoyaltyService $loyaltyServices,
        private readonly OperationService $operationServices,
    ) {}

    /**
     * Save a first review and its reward together, including during a pause.
     */
    public function submit(Booking $booking, User $actor, array $data): array
    {
        $this->eligibleBooking($booking, $actor, lock: false);
        $images = $this->storeImages($data['images'] ?? []);

        try {
            $result = $this->operationServices->transaction(function () use ($booking, $actor, $data, $images): array {
                $locked = $this->eligibleBooking($booking, $actor);
                $review = $this->reviewRepo->findForBooking($locked->id);
                $created = $review === null;

                if ($created) {
                    $this->reviewRepo->create([
                        'booking_id' => $locked->id,
                        'customer_id' => $actor->id,
                        'rating' => $data['rating'],
                        'comment' => $this->normalizeComment($data['comment'] ?? null),
                        'images' => $images ?: null,
                    ]);
                }

                $balance = $this->loyaltyServices->awardBookingReview($locked, $actor);

                return [
                    'review' => $this->reviewRepo->findForBooking($locked->id) ?? abort(404, 'Review not found.'),
                    'loyalty_points' => $balance,
                    'created' => $created,
                ];
            }, allowPaused: true);
        } catch (Throwable $exception) {
            $this->deleteImages($images);
            throw $exception;
        }

        if (! $result['created']) {
            $this->deleteImages($images);
        }

        return $result;
    }

    /**
     * Edit the customer's existing review without awarding more points.
     *
     * @param  array<string, mixed>  $data
     */
    public function update(Booking $booking, User $actor, array $data): BookingReview
    {
        $this->eligibleBooking($booking, $actor, lock: false);
        $images = $this->storeImages($data['images'] ?? []);

        try {
            return $this->operationServices->transaction(function () use ($booking, $actor, $data, $images): BookingReview {
                $locked = $this->eligibleBooking($booking, $actor);
                $review = $this->reviewRepo->findForBooking($locked->id);

                abort_unless($review !== null, 404, 'Review not found.');

                Gate::forUser($actor)->authorize('update', $review);

                $currentImages = $review->images ?? [];
                $removeIds = $data['remove_image_ids'] ?? [];
                if (array_diff($removeIds, array_column($currentImages, 'id')) !== []) {
                    throw ValidationException::withMessages(['remove_image_ids' => 'Only photos belonging to this review can be removed.']);
                }

                $removed = array_values(array_filter($currentImages, fn (array $image): bool => in_array($image['id'], $removeIds, true)));
                $retained = array_values(array_filter($currentImages, fn (array $image): bool => ! in_array($image['id'], $removeIds, true)));
                $updatedImages = [...$retained, ...$images];
                if (count($updatedImages) > 5) {
                    throw ValidationException::withMessages(['images' => 'A review may have at most five photos.']);
                }

                $this->reviewRepo->update($review, [
                    'rating' => $data['rating'],
                    'comment' => $this->normalizeComment($data['comment'] ?? null),
                    'images' => $updatedImages ?: null,
                ]);
                DB::afterCommit(fn () => $this->deleteImages($removed));

                return $this->reviewRepo->findForBooking($locked->id) ?? abort(404, 'Review not found.');
            }, allowPaused: true);
        } catch (Throwable $exception) {
            $this->deleteImages($images);
            throw $exception;
        }
    }

    /**
     * Serve a private photo after checking who can view its review.
     */
    public function image(Booking $booking, User $actor, string $image): StreamedResponse
    {
        $review = $this->reviewRepo->findForBooking($booking->id) ?? abort(404);

        Gate::forUser($actor)->authorize('view', $review);

        $photo = collect($review->images ?? [])->firstWhere('id', $image);
        abort_unless($photo !== null, 404);

        $disk = Storage::disk('local');
        abort_unless($disk->exists($photo['path']), 404);

        return $disk->response($photo['path'], null, [
            'Content-Type' => $photo['mime_type'],
            'Cache-Control' => 'private, no-store, max-age=0',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    /**
     * Store uploads once so database retries do not create extra files.
     */
    private function storeImages(array $files): array
    {
        if (count($files) > 5) {
            throw ValidationException::withMessages(['images' => 'A review may have at most five photos.']);
        }

        $images = [];
        try {
            foreach ($files as $file) {
                $mime = $file->getMimeType();
                $size = $file->getSize();
                if ($mime === null || $size === false) {
                    throw new RuntimeException('Could not read the uploaded photo.');
                }
                $path = $file->store('booking-review-images', 'local');
                if ($path === false) {
                    throw new RuntimeException('Could not store the uploaded photo.');
                }
                $images[] = ['id' => (string) Str::uuid(), 'path' => $path, 'mime_type' => $mime, 'size' => $size];
            }
        } catch (Throwable $exception) {
            $this->deleteImages($images);
            throw $exception;
        }

        return $images;
    }

    /**
     * Remove unused files without turning a committed review into a failed request.
     */
    private function deleteImages(array $images): void
    {
        if ($images === []) {
            return;
        }

        try {
            if (! Storage::disk('local')->delete(array_column($images, 'path'))) {
                throw new RuntimeException('Booking review photo cleanup failed.');
            }
        } catch (Throwable $exception) {
            report($exception);
        }
    }

    /**
     * Verify ownership and eligibility, locking again before review writes.
     */
    private function eligibleBooking(Booking $booking, User $actor, bool $lock = true): Booking
    {
        /** @var Booking|null $locked */
        $locked = $lock ? $this->bookingRepo->findForUpdate($booking->id) : $this->bookingRepo->find($booking->id);

        abort_unless($locked !== null, 404, 'Booking not found.');

        Gate::forUser($actor)->authorize('create', [BookingReview::class, $locked]);

        abort_unless($locked->status === BookingStatus::COMPLETED && $locked->payment_status === 'paid', 422, 'Only completed and paid bookings can be reviewed.');

        return $locked;
    }

    /**
     * Trim the review comment and store an empty comment as null.
     */
    private function normalizeComment(?string $comment): ?string
    {
        $comment = trim($comment ?? '');

        return $comment === '' ? null : $comment;
    }
}
