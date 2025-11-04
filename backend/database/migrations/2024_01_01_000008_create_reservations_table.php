<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reservations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('eleve_id')->constrained()->onDelete('cascade');
            $table->foreignId('tuteur_id')->constrained()->onDelete('cascade');
            $table->foreignId('cours_id')->nullable()->constrained()->onDelete('set null');
            $table->timestamp('date_heure_souhaitee');
            $table->integer('duree_minutes');
            $table->enum('statut', ['en_attente', 'confirmee', 'annulee', 'terminee'])->default('en_attente');
            $table->decimal('prix', 10, 2);
            $table->text('notes')->nullable();
            $table->timestamp('date_confirmation')->nullable();
            $table->timestamp('date_annulation')->nullable();
            $table->timestamps();

            $table->index(['eleve_id', 'statut']);
            $table->index(['tuteur_id', 'statut']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reservations');
    }
};