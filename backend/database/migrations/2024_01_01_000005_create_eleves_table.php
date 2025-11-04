<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('eleves', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('niveau_etudes')->nullable();
            $table->text('objectifs')->nullable();
            $table->json('matieres_preferees')->nullable();
            $table->decimal('budget_mensuel', 10, 2)->nullable();
            $table->integer('heures_apprentissage_total')->default(0);
            $table->integer('sessions_suivies')->default(0);
            $table->decimal('progression_moyenne', 5, 2)->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('eleves');
    }
};