<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cours', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tuteur_id')->constrained()->onDelete('cascade');
            $table->foreignId('matiere_id')->constrained()->onDelete('cascade');
            $table->string('titre');
            $table->text('description');
            $table->integer('duree_minutes');
            $table->decimal('prix', 10, 2);
            $table->enum('statut', ['brouillon', 'publie', 'archive'])->default('brouillon');
            $table->integer('nombre_eleves')->default(0);
            $table->decimal('evaluation_moyenne', 3, 2)->default(0);
            $table->json('niveaux_cibles')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cours');
    }
};