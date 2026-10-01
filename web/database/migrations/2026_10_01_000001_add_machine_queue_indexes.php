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
            $table->index(['status', 'slot_status', 'id'], 'bookings_queue_lookup_index');
        });

        Schema::table('machines', function (Blueprint $table) {
            $table->index(['type', 'status', 'stack_bay', 'code'], 'machines_available_lookup_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex('bookings_queue_lookup_index');
        });

        Schema::table('machines', function (Blueprint $table) {
            $table->dropIndex('machines_available_lookup_index');
        });
    }
};
