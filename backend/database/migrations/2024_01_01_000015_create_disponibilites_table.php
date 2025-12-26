<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('disponibilites', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tuteur_id')->constrained()->onDelete('cascade');
            $table->enum('jour_semaine', ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']);
            $table->time('heure_debut');
            $table->time('heure_fin');
            $table->boolean('actif')->default(true);
            $table->timestamps();

            $table->index(['tuteur_id', 'jour_semaine']);
            // Nom court pour l'index unique (MySQL limite à 64 caractères)
            $table->unique(['tuteur_id', 'jour_semaine', 'heure_debut', 'heure_fin'], 'disponibilites_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('disponibilites');
    }
};



