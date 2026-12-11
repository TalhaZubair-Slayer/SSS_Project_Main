
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('company_contacts', function (Blueprint $table) {
            $table->id();

            // Company relationship
            $table->foreignId('company_id')
                ->constrained('companies')
                ->cascadeOnDelete();

            // Contact details
            $table->string('first_name');
            $table->string('last_name')->nullable();
            $table->string('job_title')->nullable();

            $table->string('phone', 30)->nullable();
            $table->string('email')->nullable();

            $table->text('notes')->nullable();

            $table->timestamps();

            $table->index('job_title');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('company_contacts');
    }
};
