
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('company_contracts', function (Blueprint $table) {
            $table->id();

            // Company relationship
            $table->foreignId('company_id')
                ->constrained('companies')
                ->cascadeOnDelete();

            // Contract information
            $table->string('contract_reference')->nullable();
            $table->string('contract_type', 30);

            // Contract dates
            $table->date('signed_date')->nullable();
            $table->date('start_date');
            $table->date('end_date')->nullable();

            // Contract status
            $table->string('status', 20)->default('active');

            // Private contract document storage path
            $table->string('document_path')->nullable();

            $table->text('notes')->nullable();

            $table->timestamps();

            $table->index('contract_type');
            $table->index('status');
            $table->index(['start_date', 'end_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('company_contracts');
    }
};
