<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('conversations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('participant1_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('participant2_id')->constrained('users')->onDelete('cascade');
            $table->timestamp('derniere_activite')->useCurrent();
            $table->timestamps();

            $table->unique(['participant1_id', 'participant2_id']);
        });

        Schema::create('messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conversation_id')->constrained()->onDelete('cascade');
            $table->foreignId('expediteur_id')->constrained('users')->onDelete('cascade');
            $table->text('contenu');
            $table->enum('type_message', ['texte', 'fichier', 'image', 'audio'])->default('texte');
            $table->string('fichier_url')->nullable();
            $table->boolean('lu')->default(false);
            $table->timestamps();

            $table->index(['conversation_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('messages');
        Schema::dropIfExists('conversations');
    }
};