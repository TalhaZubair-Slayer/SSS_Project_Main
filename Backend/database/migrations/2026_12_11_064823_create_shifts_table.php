
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shifts', function (Blueprint $table) {
            $table->id();

            // Site where the shift will take place
            $table->foreignId('site_id')
                ->constrained('sites')
                ->restrictOnDelete();

            // Required job position, e.g. Security Guard
            $table->foreignId('job_position_id')
                ->nullable()
                ->constrained('job_positions')
                ->restrictOnDelete();

            // User who created the shift
            $table->foreignId('created_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            // Shift schedule
            $table->dateTime('start_at');
            $table->dateTime('end_at');

            // Number of staff required
            $table->unsignedSmallInteger('required_staff_count')->default(1);

            // Unpaid break duration in minutes
            $table->unsignedSmallInteger('break_minutes')->default(0);

            // draft, open, filled, cancelled, completed
            $table->string('status', 20)->default('open');

            $table->text('instructions')->nullable();
            $table->text('notes')->nullable();

            $table->timestamps();

            $table->index(['site_id', 'start_at', 'status']);
            $table->index(['job_position_id', 'start_at']);
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('shifts');
    }
};
