
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('attendance_verifications', function (Blueprint $table) {
            $table->id();

            $table->foreignId('attendance_record_id')
                ->constrained('attendance_records')
                ->cascadeOnDelete();

            // Check-in or check-out being verified
            $table->string('event_type', 20);

            // gps, geofence, face, manual, etc.
            $table->string('verification_method', 30);

            // passed, failed, review, pending
            $table->string('result', 20)->default('pending');

            // Distance between staff and registered site location
            $table->decimal('distance_from_site', 10, 2)->nullable();

            // Site geofence radius used for this verification
            $table->unsignedInteger('geofence_radius')->nullable();

            $table->dateTime('verified_at')->nullable();

            // Additional verification response or evidence metadata
            $table->json('details')->nullable();

            $table->text('notes')->nullable();

            $table->timestamps();

            $table->index(['attendance_record_id', 'event_type']);
            $table->index(['verification_method', 'result']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('attendance_verifications');
    }
};
