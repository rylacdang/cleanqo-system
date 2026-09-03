<?php

use App\Enums\MachineStatus;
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
        Schema::create('machines', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('code')->unique();
            $table->string('status')->default(MachineStatus::AVAILABLE->value);
            $table->decimal('capacity_kg', 5, 2)->default(8.00);
            $table->string('model_number')->nullable();
            $table->string('serial_number')->nullable();
            $table->integer('wash_duration_minutes')->default(37);
            $table->integer('dry_duration_minutes')->default(40);

            // Real-time live cycle monitoring state
            $table->string('current_cycle_mode')->nullable();
            $table->timestamp('current_cycle_started_at')->nullable();
            $table->timestamp('current_cycle_ends_at')->nullable();
            $table->integer('current_cycle_duration_minutes')->nullable();
            $table->string('current_customer_name')->nullable();
            $table->string('current_order_reference')->nullable();
            $table->text('current_cycle_notes')->nullable();

            // Lifetime stats & maintenance
            $table->integer('total_cycles_count')->default(0);
            $table->timestamp('last_maintenance_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index('status');
            $table->index('current_cycle_ends_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('machines');
    }
};
