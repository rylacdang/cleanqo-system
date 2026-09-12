<?php

use App\Enums\SupplyCategory;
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
        Schema::create('supplies', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('category')->default(SupplyCategory::DETERGENT->value);
            $table->integer('stock')->default(0);
            $table->string('unit')->default('bottles');
            $table->integer('min_stock_alert')->default(10);
            $table->decimal('unit_price', 10, 2)->default(0.00);
            $table->timestamps();

            $table->index(['category', 'stock']);
            $table->index('stock');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('supplies');
    }
};
