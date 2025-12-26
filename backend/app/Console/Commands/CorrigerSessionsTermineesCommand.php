<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Session;
use Carbon\Carbon;

class CorrigerSessionsTermineesCommand extends Command
{
    protected $signature = 'sessions:corriger-terminees';
    protected $description = 'Corrige les sessions incorrectement marquées comme terminées alors que leur date de fin est dans le futur.';

    public function handle()
    {
        $this->info('Correction des sessions incorrectement marquées comme terminées...');

        $now = Carbon::now();
        $corrigees = 0;

        // Trouver les sessions marquées comme terminées mais dont la date de fin est dans le futur
        $sessionsIncorrectes = Session::where('statut', 'terminee')
            ->whereNotNull('date_heure_fin')
            ->where('date_heure_fin', '>', $now)
            ->get();

        $this->info("Nombre de sessions à corriger: " . $sessionsIncorrectes->count());

        foreach ($sessionsIncorrectes as $session) {
            $this->line("Session #{$session->id}: date_fin = {$session->date_heure_fin}, date_debut = {$session->date_heure_debut}");
            
            // Remettre le statut à 'programmee' si la date de début est dans le futur
            // ou à 'en_cours' si la session est en cours
            if ($session->date_heure_debut > $now) {
                $session->update(['statut' => 'programmee']);
                $this->info("  -> Statut corrigé à 'programmee'");
            } elseif ($session->date_heure_debut <= $now && $session->date_heure_fin > $now) {
                $session->update(['statut' => 'en_cours']);
                $this->info("  -> Statut corrigé à 'en_cours'");
            } else {
                $this->line("  -> Session conservée comme 'terminee' (date de fin dans le passé)");
                continue;
            }
            
            $corrigees++;
        }

        $this->info("{$corrigees} session(s) corrigée(s).");
        return Command::SUCCESS;
    }
}

