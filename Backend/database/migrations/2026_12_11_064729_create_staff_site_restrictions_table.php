<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('staff_site_restrictions', function (Blueprint $table) {
            $table->id();

            $table->foreignId('staff_id')
                ->constrained('staff')
                ->cascadeOnDelete();

            $table->foreignId('site_id')
                ->constrained('sites')
                ->cascadeOnDelete();

            $table->string('restriction_type', 20)->default('allowed');
            $table->text('reason')->nullable();

            $table->date('effective_from')->nullable();
            $table->date('effective_until')->nullable();

            $table->timestamps();

            $table->unique(['staff_id', 'site_id']);
            $table->index(['site_id', 'restriction_type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_site_restrictions');
    }
};