<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('paiements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->enum('type_paiement', ['session', 'abonnement', 'recharge']);
            $table->unsignedBigInteger('reference_id')->nullable(); // session_id, abonnement_id, etc.
            $table->decimal('montant', 12, 2);
            $table->string('devise', 3)->default('XOF');
            $table->enum('methode_paiement', ['stripe', 'orange_money', 'wave', 'carte_bancaire']);
            $table->enum('statut', ['en_attente', 'en_cours', 'reussie', 'echec', 'annule', 'remboursee'])->default('en_attente');
            $table->string('transaction_id')->nullable();
            $table->string('reference_externe')->nullable(); // Référence Orange Money/Wave
            $table->decimal('frais_plateforme', 10, 2)->default(0);
            $table->decimal('montant_net', 12, 2)->nullable();
            $table->string('numero_telephone')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamp('date_transaction')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'statut']);
            $table->index(['transaction_id']);
            $table->index(['reference_externe']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('paiements');
    }
};