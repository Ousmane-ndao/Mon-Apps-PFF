<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('niveaux_scolaires', function (Blueprint $table) {
            $table->id();
            $table->string('nom')->unique(); // '6ème', '5ème', etc.
            $table->enum('cycle', ['Collège', 'Lycée']);
            $table->integer('ordre')->unique();
            $table->text('description')->nullable();
            $table->boolean('actif')->default(true);
            $table->timestamps();
        });

        // Insertion des niveaux par défaut
        DB::table('niveaux_scolaires')->insert([
            ['nom' => '6ème', 'cycle' => 'Collège', 'ordre' => 1, 'description' => 'Première année du collège'],
            ['nom' => '5ème', 'cycle' => 'Collège', 'ordre' => 2, 'description' => 'Deuxième année du collège'],
            ['nom' => '4ème', 'cycle' => 'Collège', 'ordre' => 3, 'description' => 'Troisième année du collège'],
            ['nom' => '3ème', 'cycle' => 'Collège', 'ordre' => 4, 'description' => 'Dernière année du collège - Brevet'],
            ['nom' => '2nde', 'cycle' => 'Lycée', 'ordre' => 5, 'description' => 'Première année du lycée'],
            ['nom' => '1ère', 'cycle' => 'Lycée', 'ordre' => 6, 'description' => 'Deuxième année du lycée'],
            ['nom' => 'Terminale', 'cycle' => 'Lycée', 'ordre' => 7, 'description' => 'Dernière année du lycée - Baccalauréat'],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('niveaux_scolaires');
    }
};