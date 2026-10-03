<?php

use App\Enums\BookingIntakeStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->string('intake_status')->default(BookingIntakeStatus::CONFIRMED->value)->index();
            $table->timestamp('intake_confirmed_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex(['intake_status']);
            $table->dropColumn(['intake_status', 'intake_confirmed_at']);
        });
    }
};
