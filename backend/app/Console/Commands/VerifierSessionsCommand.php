<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Session;
use Carbon\Carbon;

class VerifierSessionsCommand extends Command
{
    protected $signature = 'sessions:verifier {--date=}';
    protected $description = 'Vérifie toutes les sessions et leur statut, optionnellement filtrées par date.';

    public function handle()
    {
        $this->info('Vérification de toutes les sessions...');
        $this->line('Date actuelle: ' . Carbon::now()->format('Y-m-d H:i:s'));

        $now = Carbon::now();
        $query = Session::orderBy('date_heure_debut', 'desc');

        // Filtrer par date si fournie
        if ($date = $this->option('date')) {
            $dateDebut = Carbon::parse($date)->startOfDay();
            $dateFin = Carbon::parse($date)->endOfDay();
            $query->whereBetween('date_heure_debut', [$dateDebut, $dateFin]);
            $this->info("Filtrage par date: {$date}");
        }

        $sessions = $query->get();
        $this->info("Nombre de sessions trouvées: " . $sessions->count());

        foreach ($sessions as $session) {
            $dateFin = $session->date_heure_fin;
            if (!$dateFin && $session->date_heure_debut && $session->duree_minutes) {
                $dateFin = $session->date_heure_debut->copy()->addMinutes($session->duree_minutes);
            }

            $dateDebutStr = $session->date_heure_debut ? $session->date_heure_debut->format('Y-m-d H:i:s') : 'NULL';
            $dateFinStr = $dateFin ? $dateFin->format('Y-m-d H:i:s') : 'NULL';
            $estPassee = $dateFin ? $dateFin <= $now : false;

            $this->line("Session #{$session->id}:");
            $this->line("  - Titre: {$session->titre}");
            $this->line("  - Statut actuel: {$session->statut}");
            $this->line("  - Date début: {$dateDebutStr}");
            $this->line("  - Date fin: {$dateFinStr}");
            $this->line("  - Durée: {$session->duree_minutes} min");
            $this->line("  - Date fin passée: " . ($estPassee ? 'OUI' : 'NON'));
            
            if ($estPassee && !in_array($session->statut, ['terminee', 'annulee'])) {
                $this->warn("  -> ATTENTION: Cette session devrait être marquée comme terminée!");
            }
            $this->line("");
        }

        return Command::SUCCESS;
    }
}

