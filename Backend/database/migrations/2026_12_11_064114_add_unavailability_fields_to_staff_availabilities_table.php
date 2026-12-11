
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('staff_availabilities', function (Blueprint $table) {
            $table->text('reason')->nullable()->after('is_available');

            $table->unsignedTinyInteger('day_of_week')->nullable()->change();
            $table->time('start_time')->nullable()->change();
            $table->time('end_time')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('staff_availabilities', function (Blueprint $table) {
            $table->dropColumn('reason');

            $table->unsignedTinyInteger('day_of_week')->nullable(false)->change();
            $table->time('start_time')->nullable(false)->change();
            $table->time('end_time')->nullable(false)->change();
        });
    }
};
