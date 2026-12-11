
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('attendance_records', function (Blueprint $table) {
            $table->id();

            // Staff member's shift assignment
            $table->foreignId('shift_assignment_id')
                ->unique()
                ->constrained('shift_assignments')
                ->cascadeOnDelete();

            // User who recorded or managed attendance
            $table->foreignId('recorded_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            // Attendance status
            $table->string('status', 20)->default('present');

            // Check-in details
            $table->dateTime('check_in_at')->nullable();
            $table->decimal('check_in_latitude', 10, 7)->nullable();
            $table->decimal('check_in_longitude', 10, 7)->nullable();
            $table->decimal('check_in_accuracy', 8, 2)->nullable();

            // Check-out details
            $table->dateTime('check_out_at')->nullable();
            $table->decimal('check_out_latitude', 10, 7)->nullable();
            $table->decimal('check_out_longitude', 10, 7)->nullable();
            $table->decimal('check_out_accuracy', 8, 2)->nullable();

            // How attendance was recorded
            $table->string('check_in_source', 20)->nullable();
            $table->string('check_out_source', 20)->nullable();

            $table->text('notes')->nullable();

            $table->timestamps();

            $table->index(['status', 'check_in_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('attendance_records');
    }
};
