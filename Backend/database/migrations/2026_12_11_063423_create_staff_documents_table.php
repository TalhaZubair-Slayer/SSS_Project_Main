
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('staff_documents', function (Blueprint $table) {
            $table->id();

            // Staff member who owns this document
            $table->foreignId('staff_id')
                ->constrained('staff')
                ->cascadeOnDelete();

            // Document information
            $table->string('document_type', 50);
            $table->string('document_name');
            $table->string('reference_number')->nullable();

            // Document dates
            $table->date('issue_date')->nullable();
            $table->date('expiry_date')->nullable();

            // Stored file location
            $table->string('file_path');

            // Verification tracking
            $table->string('verification_status', 30)->default('pending');
            $table->foreignId('verified_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->timestamp('verified_at')->nullable();
            $table->text('notes')->nullable();

            $table->timestamps();

            $table->index('document_type');
            $table->index('expiry_date');
            $table->index('verification_status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_documents');
    }
};
