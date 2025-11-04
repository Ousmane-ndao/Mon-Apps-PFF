<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ressources', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cours_id')->nullable()->constrained()->onDelete('cascade');
            $table->foreignId('session_id')->nullable()->constrained()->onDelete('cascade');
            $table->foreignId('proprietaire_id')->constrained('users')->onDelete('cascade');
            $table->string('nom_fichier');
            $table->enum('type_fichier', ['document', 'video', 'image', 'audio']);
            $table->bigInteger('taille_fichier')->nullable();
            $table->string('url_fichier');
            $table->text('description')->nullable();
            $table->boolean('visible_eleve')->default(true);
            $table->timestamps();

            $table->index(['cours_id']);
            $table->index(['session_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ressources');
    }
};