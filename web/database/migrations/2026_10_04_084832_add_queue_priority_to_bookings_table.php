<?php

use App\Enums\BookingQueuePriority;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->foreignId('created_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedTinyInteger('queue_priority')->default(BookingQueuePriority::REGULAR->value);

            $table->index(['intake_status', 'slot_status', 'queue_priority', 'intake_confirmed_at', 'id'], 'bookings_priority_queue_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex('bookings_priority_queue_index');
            $table->dropConstrainedForeignId('created_by_user_id');
            $table->dropColumn('queue_priority');
        });
    }
};
