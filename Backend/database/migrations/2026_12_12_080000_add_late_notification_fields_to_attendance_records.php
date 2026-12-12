<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('attendance_records', function (Blueprint $table) {
            $table->dateTime('late_notified_at')->nullable();
            $table->foreignId('late_notified_by')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();
            $table->dateTime('expected_arrival_at')->nullable();
            $table->text('late_notification_reason')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('attendance_records', function (Blueprint $table) {
            $table->dropForeign(['late_notified_by']);
            $table->dropColumn([
                'late_notified_at',
                'late_notified_by',
                'expected_arrival_at',
                'late_notification_reason',
            ]);
        });
    }
};
