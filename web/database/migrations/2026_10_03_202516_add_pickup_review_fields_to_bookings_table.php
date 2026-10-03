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
            $table->boolean('pickup_delayed')->default(false);
            $table->timestamp('pickup_reviewed_at')->nullable();
            $table->foreignId('pickup_reviewed_by_user_id')->nullable()->constrained('users')->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropConstrainedForeignId('pickup_reviewed_by_user_id');
            $table->dropColumn(['pickup_delayed', 'pickup_reviewed_at']);
        });
    }
};
