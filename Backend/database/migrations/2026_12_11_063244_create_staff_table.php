
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('staff', function (Blueprint $table) {
            $table->id();

            // Unique staff reference
            $table->string('staff_code')->unique();

            // Optional login account
            $table->foreignId('user_id')
                ->nullable()
                ->unique()
                ->constrained('users')
                ->nullOnDelete();

            // Employer: NULL means directly employed by Vigil
            $table->foreignId('employer_company_id')
                ->nullable()
                ->constrained('companies')
                ->restrictOnDelete();

            // Staff job position
            $table->foreignId('job_position_id')
                ->nullable()
                ->constrained('job_positions')
                ->restrictOnDelete();

            // Personal details
            $table->string('first_name');
            $table->string('middle_name')->nullable();
            $table->string('last_name')->nullable();
            $table->string('known_as')->nullable();
            $table->date('date_of_birth')->nullable();

            // Contact details
            $table->string('phone', 30)->nullable();
            $table->string('email')->nullable();

            // Home address
            $table->string('address_line_1')->nullable();
            $table->string('address_line_2')->nullable();
            $table->string('city')->nullable();
            $table->string('county')->nullable();
            $table->string('postcode', 20)->nullable();
            $table->string('country')->default('United Kingdom');

            // Employment details
            $table->string('employment_type', 30)->default('full_time');
            $table->string('employment_status', 30)->default('active');

            $table->date('start_date')->nullable();
            $table->date('end_date')->nullable();

            $table->decimal('max_weekly_hours', 5, 2)->nullable();
            $table->boolean('can_drive')->default(false);

            // Profile
            $table->string('profile_photo_path')->nullable();
            $table->text('notes')->nullable();

            $table->timestamps();

            $table->index('employer_company_id');
            $table->index('job_position_id');
            $table->index('employment_status');
            $table->index('employment_type');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('staff');
    }
};
