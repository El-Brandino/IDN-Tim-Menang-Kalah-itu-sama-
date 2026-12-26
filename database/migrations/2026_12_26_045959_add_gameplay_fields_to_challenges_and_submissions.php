<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('challenges', function (Blueprint $table) {
            $table->json('hints')->nullable();
            $table->json('game_config')->nullable();
        });

        Schema::table('submissions', function (Blueprint $table) {
            $table->unsignedSmallInteger('passed_tests')->default(0);
            $table->unsignedSmallInteger('total_tests')->default(0);
            $table->text('output')->nullable();
            $table->text('error_message')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('submissions', function (Blueprint $table) {
            $table->dropColumn(['passed_tests', 'total_tests', 'output', 'error_message']);
        });

        Schema::table('challenges', function (Blueprint $table) {
            $table->dropColumn(['hints', 'game_config']);
        });
    }
};
