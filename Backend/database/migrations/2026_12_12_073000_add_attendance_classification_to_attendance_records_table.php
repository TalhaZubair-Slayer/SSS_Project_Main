<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('attendance_records', function (Blueprint $table) {
            $table->string('attendance_status', 20)
                ->default('pending')
                ->after('status');

            $table->unsignedInteger('late_minutes')
                ->nullable()
                ->after('attendance_status');

            $table->dateTime('absence_marked_at')
                ->nullable()
                ->after('late_minutes');
        });
    }

    public function down(): void
    {
        Schema::table('attendance_records', function (Blueprint $table) {
            $table->dropColumn([
                'attendance_status',
                'late_minutes',
                'absence_marked_at',
            ]);
        });
    }
};
