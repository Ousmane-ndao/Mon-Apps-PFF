<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('matieres', function (Blueprint $table) {
            $table->id();
            $table->string('nom')->unique();
            $table->text('description')->nullable();
            $table->string('icone')->nullable();
            $table->string('couleur')->default('#3B82F6');
            $table->boolean('active')->default(true);
            $table->timestamps();
        });

        // Insertion des matières par défaut
        DB::table('matieres')->insert([
            ['nom' => 'Mathématiques', 'description' => 'Algèbre, géométrie, analyse', 'icone' => '📐', 'couleur' => '#3B82F6'],
            ['nom' => 'Physique', 'description' => 'Mécanique, thermodynamique, électricité', 'icone' => '⚡', 'couleur' => '#8B5CF6'],
            ['nom' => 'Chimie', 'description' => 'Chimie organique, inorganique, analytique', 'icone' => '🧪', 'couleur' => '#10B981'],
            ['nom' => 'Biologie', 'description' => 'Biologie cellulaire, génétique, écologie', 'icone' => '🧬', 'couleur' => '#059669'],
            ['nom' => 'Français', 'description' => 'Grammaire, littérature, expression écrite', 'icone' => '📚', 'couleur' => '#DC2626'],
            ['nom' => 'Anglais', 'description' => 'Grammaire, conversation, littérature', 'icone' => '🇬🇧', 'couleur' => '#7C3AED'],
            ['nom' => 'Histoire', 'description' => 'Histoire du monde, civilisations', 'icone' => '🏛️', 'couleur' => '#B45309'],
            ['nom' => 'Géographie', 'description' => 'Géographie physique et humaine', 'icone' => '🌍', 'couleur' => '#0891B2'],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('matieres');
    }
};