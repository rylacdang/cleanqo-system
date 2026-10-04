<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Add persistent operation status and interruption tracking.
     */
    public function up(): void
    {
        Schema::create('operation_statuses', function (Blueprint $table) {
            $table->id();
            $table->boolean('is_open')->default(true);
            $table->unsignedBigInteger('version')->default(0);
            $table->timestamp('closed_at')->nullable();
            $table->foreignId('changed_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        DB::table('operation_statuses')->insert([
            'id' => 1,
            'is_open' => true,
            'version' => 0,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        Schema::create('operation_interruptions', function (Blueprint $table) {
            $table->id();
            $table->timestamp('closed_at');
            $table->timestamp('reopened_at')->nullable();
            $table->foreignId('closed_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('reopened_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    /**
     * Remove interruption tracking fields and tables.
     */
    public function down(): void
    {
        Schema::dropIfExists('operation_interruptions');

        Schema::dropIfExists('operation_statuses');
    }
};
