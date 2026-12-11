
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sites', function (Blueprint $table) {
            $table->id();

            $table->string('site_code')->unique();
            $table->string('site_name');

            // Client company responsible for this site
            $table->foreignId('client_company_id')
                ->constrained('companies')
                ->restrictOnDelete();

            // Site address
            $table->string('address_line_1');
            $table->string('address_line_2')->nullable();
            $table->string('city')->nullable();
            $table->string('county')->nullable();
            $table->string('postcode', 20)->nullable();
            $table->string('country')->default('United Kingdom');

            // GPS and geofence
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->unsignedInteger('geofence_radius')->default(100);

            // Site status and instructions
            $table->string('status', 20)->default('active');
            $table->text('site_instructions')->nullable();
            $table->text('notes')->nullable();

            $table->timestamps();

            $table->index(['client_company_id', 'status']);
            $table->index('postcode');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sites');
    }
};
