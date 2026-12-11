
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shift_assignments', function (Blueprint $table) {
            $table->id();

            // Shift being assigned
            $table->foreignId('shift_id')
                ->constrained('shifts')
                ->cascadeOnDelete();

            // Staff member assigned to the shift
            $table->foreignId('staff_id')
                ->constrained('staff')
                ->restrictOnDelete();

            // User who made the assignment
            $table->foreignId('assigned_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            // Assignment workflow
            $table->string('status', 20)->default('assigned');

            $table->timestamp('assigned_at')->nullable();
            $table->timestamp('responded_at')->nullable();

            $table->text('notes')->nullable();

            $table->timestamps();

            // Prevent assigning the same staff member twice to one shift
            $table->unique(['shift_id', 'staff_id']);

            $table->index(['staff_id', 'status']);
            $table->index(['shift_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('shift_assignments');
    }
};
