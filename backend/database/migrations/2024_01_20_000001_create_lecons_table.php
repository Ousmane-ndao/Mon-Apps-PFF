<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lecons', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cours_id')->constrained()->onDelete('cascade');
            $table->string('titre');
            $table->text('description')->nullable();
            $table->longText('contenu')->nullable(); // Contenu riche (texte, HTML)
            $table->integer('ordre')->default(0); // Ordre d'affichage
            $table->integer('duree_minutes')->nullable(); // Durée estimée
            $table->enum('type', ['video', 'document', 'texte', 'exercice', 'quiz'])->default('texte');
            $table->string('url_video')->nullable(); // URL de la vidéo (YouTube, Vimeo, etc.)
            $table->string('fichier_url')->nullable(); // URL du fichier (PDF, DOC, etc.)
            $table->string('fichier_nom')->nullable(); // Nom du fichier original
            $table->string('fichier_type')->nullable(); // Type MIME du fichier
            $table->integer('fichier_taille')->nullable(); // Taille en bytes
            $table->boolean('est_gratuit')->default(false); // Leçon gratuite ou payante
            $table->boolean('est_actif')->default(true); // Activer/désactiver une leçon
            $table->timestamps();

            $table->index(['cours_id', 'ordre']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lecons');
    }
};

