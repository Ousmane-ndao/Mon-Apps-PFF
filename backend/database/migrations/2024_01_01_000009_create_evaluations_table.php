<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('evaluations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('session_id')->constrained()->onDelete('cascade');
            $table->foreignId('evaluateur_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('evalue_id')->constrained('users')->onDelete('cascade');
            $table->decimal('note_globale', 3, 2);
            $table->integer('critere_pedagogie')->default(5);
            $table->integer('critere_ponctualite')->default(5);
            $table->integer('critere_patience')->default(5);
            $table->integer('critere_clarte')->default(5);
            $table->text('commentaire')->nullable();
            $table->boolean('est_visible')->default(true);
            $table->timestamps();

            $table->index(['evalue_id', 'est_visible']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('evaluations');
    }
};