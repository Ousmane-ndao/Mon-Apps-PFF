<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('specialites_tuteurs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tuteur_id')->constrained()->onDelete('cascade');
            $table->foreignId('matiere_id')->constrained()->onDelete('cascade');
            $table->decimal('tarif_horaire', 10, 2)->default(0);
            $table->enum('niveau_expertise', ['debutant', 'intermediaire', 'avance', 'expert'])->default('intermediaire');
            $table->timestamps();

            $table->unique(['tuteur_id', 'matiere_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('specialites_tuteurs');
    }
};


