<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tuteurs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->text('presentation')->nullable();
            $table->text('experience')->nullable();
            $table->json('diplomes')->nullable();
            $table->json('langues_enseignees')->nullable();
            $table->json('niveaux_acceptes')->nullable();
            $table->decimal('tarif_horaire_min', 10, 2)->default(0);
            $table->decimal('tarif_horaire_max', 10, 2)->default(0);
            $table->decimal('evaluation_moyenne', 3, 2)->default(0);
            $table->integer('nombre_evaluations')->default(0);
            $table->integer('nombre_sessions_total')->default(0);
            $table->decimal('revenus_total', 12, 2)->default(0);
            $table->enum('statut', ['actif', 'inactif', 'suspendu'])->default('actif');
            $table->boolean('verifie')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tuteurs');
    }
};