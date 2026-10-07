<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\Attributes\Backoff;
use Illuminate\Queue\Attributes\Tries;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

#[Tries(3)]
#[Backoff(5, 15, 30)]
class DeleteProfileAttachments implements ShouldQueue
{
    use Queueable;

    /**
     * Create a new job instance.
     *
     * @param  list<string>  $paths
     */
    public function __construct(public readonly array $paths) {}

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        if (! Storage::disk('public')->delete($this->paths)) {
            throw new RuntimeException('Profile attachment cleanup failed.');
        }
    }
}
