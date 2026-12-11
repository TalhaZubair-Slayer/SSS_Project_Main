
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('staff_licenses', function (Blueprint $table) {
            $table->id();

            // Staff member who owns this licence
            $table->foreignId('staff_id')
                ->constrained('staff')
                ->cascadeOnDelete();

            // Licence information
            $table->string('license_type', 100);
            $table->string('license_number')->unique();
            $table->string('issuing_authority')->nullable();

            // Licence dates
            $table->date('issue_date')->nullable();
            $table->date('expiry_date')->nullable();

            // Verification
            $table->string('verification_status', 30)->default('pending');

            $table->foreignId('verified_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamp('verified_at')->nullable();

            // Supporting document
            $table->string('file_path')->nullable();

            $table->text('notes')->nullable();

            $table->timestamps();

            $table->index('license_type');
            $table->index('expiry_date');
            $table->index('verification_status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_licenses');
    }
};
