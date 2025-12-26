<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tuteurs', function (Blueprint $table) {
            // Informations personnelles
            $table->date('date_naissance')->nullable()->after('user_id');
            $table->string('adresse')->nullable()->after('date_naissance');
            $table->string('ville')->nullable()->after('adresse');
            $table->string('pays')->default('Sénégal')->after('ville');
            $table->string('code_postal')->nullable()->after('pays');
            
            // CV et documents
            $table->string('cv_url')->nullable()->after('code_postal');
            $table->string('cv_nom_fichier')->nullable()->after('cv_url');
            $table->string('piece_identite_url')->nullable()->after('cv_nom_fichier');
            $table->string('piece_identite_nom_fichier')->nullable()->after('piece_identite_url');
            
            // Informations professionnelles supplémentaires
            $table->string('numero_cni')->nullable()->after('piece_identite_nom_fichier');
            $table->string('profession')->nullable()->after('numero_cni');
            $table->text('formation_academique')->nullable()->after('profession');
            $table->text('competences_techniques')->nullable()->after('formation_academique');
            
            // Statut de validation
            $table->enum('statut_validation', ['en_attente', 'approuve', 'rejete'])->default('en_attente')->after('verifie');
            $table->text('commentaire_validation')->nullable()->after('statut_validation');
            $table->timestamp('date_validation')->nullable()->after('commentaire_validation');
        });
    }

    public function down(): void
    {
        Schema::table('tuteurs', function (Blueprint $table) {
            $table->dropColumn([
                'date_naissance',
                'adresse',
                'ville',
                'pays',
                'code_postal',
                'cv_url',
                'cv_nom_fichier',
                'piece_identite_url',
                'piece_identite_nom_fichier',
                'numero_cni',
                'profession',
                'formation_academique',
                'competences_techniques',
                'statut_validation',
                'commentaire_validation',
                'date_validation'
            ]);
        });
    }
};

