<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Session;
use Carbon\Carbon;

class MarquerSessionsTermineesCommand extends Command
{
    protected $signature = 'sessions:marquer-terminees';
    protected $description = 'Marque automatiquement les sessions comme terminées lorsque leur date de fin est passée.';

    public function handle()
    {
        $this->info('Vérification des sessions à marquer comme terminées...');
        $this->line('Date actuelle: ' . Carbon::now()->format('Y-m-d H:i:s'));

        $now = Carbon::now();
        $terminees = 0;
        $verifiees = 0;

        // Récupérer les sessions programmées ou en cours
        $sessions = Session::whereIn('statut', ['programmee', 'en_cours'])->get();

        $this->info("Nombre de sessions à vérifier: " . $sessions->count());

        foreach ($sessions as $session) {
            $verifiees++;
            
            // Calculer la date de fin si elle n'est pas définie
            $dateFin = $session->date_heure_fin;
            if (!$dateFin && $session->date_heure_debut && $session->duree_minutes) {
                $dateFin = $session->date_heure_debut->copy()->addMinutes($session->duree_minutes);
                $this->line("Session #{$session->id}: date_fin calculée = {$dateFin->format('Y-m-d H:i:s')} (début: {$session->date_heure_debut->format('Y-m-d H:i:s')}, durée: {$session->duree_minutes} min)");
            } else {
                $this->line("Session #{$session->id}: date_fin = " . ($dateFin ? $dateFin->format('Y-m-d H:i:s') : 'NULL') . " (début: {$session->date_heure_debut->format('Y-m-d H:i:s')}, durée: {$session->duree_minutes} min)");
            }

            // Vérifier si la session doit être marquée comme terminée
            if ($dateFin && $dateFin <= $now) {
                $this->info("  -> Session #{$session->id} doit être marquée comme terminée (fin: {$dateFin->format('Y-m-d H:i:s')} <= maintenant: {$now->format('Y-m-d H:i:s')})");
                $session->marquerCommeTerminee();
                $terminees++;
                $this->line("  -> Session #{$session->id} marquée comme terminée");
            } else {
                $this->line("  -> Session #{$session->id} pas encore terminée");
            }
        }

        $this->info("{$verifiees} session(s) vérifiée(s), {$terminees} session(s) marquée(s) comme terminée(s).");
        return Command::SUCCESS;
    }
}

