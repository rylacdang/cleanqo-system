<?php

use App\Enums\BookingServiceMode;
use App\Enums\BookingServiceType;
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
        Schema::create('bookings', function (Blueprint $table) {
            $table->id();
            $table->string('booking_code')->unique();
            $table->foreignId('customer_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('customer_name');
            $table->string('customer_phone')->nullable();
            $table->foreignId('assigned_employee_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('assigned_machine_id')->nullable()->constrained('machines')->nullOnDelete();
            $table->string('service_mode')->default(BookingServiceMode::DROP_OFF->value);
            $table->string('service_type')->default(BookingServiceType::WASH_AND_DRY_AND_FOLD->value);
            $table->string('slot_status')->default('slot_secured');
            $table->string('status')->default('pending');
            $table->decimal('weight_kg', 8, 2)->default(8.00);
            $table->unsignedInteger('loads_count')->default(1);
            $table->decimal('price_per_load', 10, 2)->default(275.00);
            $table->decimal('total_amount', 10, 2)->default(275.00);
            $table->string('payment_status')->default('unpaid');
            $table->string('payment_method')->default('cash');
            $table->timestamp('dropped_off_at')->nullable();
            $table->timestamp('estimated_pickup_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamp('claimed_at')->nullable();
            $table->text('special_notes')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
            $table->index(['service_mode', 'created_at']);
            $table->index(['service_type', 'created_at']);
            $table->index(['assigned_machine_id', 'status']);
            $table->index(['assigned_employee_id', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('bookings');
    }
};
