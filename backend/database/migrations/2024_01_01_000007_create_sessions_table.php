<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tuteur_id')->constrained()->onDelete('cascade');
            $table->foreignId('eleve_id')->constrained()->onDelete('cascade');
            $table->foreignId('cours_id')->nullable()->constrained()->onDelete('set null');
            $table->string('titre');
            $table->text('description')->nullable();
            $table->timestamp('date_heure_debut');
            $table->timestamp('date_heure_fin');
            $table->integer('duree_minutes');
            $table->enum('statut', ['programmee', 'en_cours', 'terminee', 'annulee', 'reportee'])->default('programmee');
            $table->decimal('prix', 10, 2);
            $table->string('lien_videoconference')->nullable();
            $table->text('notes_tuteur')->nullable();
            $table->text('notes_eleve')->nullable();
            $table->string('enregistrement_url')->nullable();
            $table->timestamps();

            $table->index(['tuteur_id', 'date_heure_debut']);
            $table->index(['eleve_id', 'date_heure_debut']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sessions');
    }
};