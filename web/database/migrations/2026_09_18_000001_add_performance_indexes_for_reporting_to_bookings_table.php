<?php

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
            $table->index(['payment_status', 'created_at'], 'bookings_payment_status_created_at_idx');
            $table->index(['status', 'payment_status', 'created_at'], 'bookings_status_payment_status_created_at_idx');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex('bookings_payment_status_created_at_idx');
            $table->dropIndex('bookings_status_payment_status_created_at_idx');
        });
    }
};
