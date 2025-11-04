<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cours_niveaux', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cours_id')->constrained()->onDelete('cascade');
            $table->foreignId('niveau_scolaire_id')->constrained('niveaux_scolaires')->onDelete('cascade');
            $table->timestamps();

            $table->unique(['cours_id', 'niveau_scolaire_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cours_niveaux');
    }
};


