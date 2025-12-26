<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Reservation;
use Illuminate\Support\Facades\Log;

class ExpirerReservationsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'reservations:expire';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Mettre à jour les réservations dont la date est dépassée en les marquant comme expirées';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $now = now();
        $reservations = Reservation::where('statut', 'en_attente')
            ->where('date_heure_souhaitee', '<=', $now)
            ->get();

        $expirees = 0;

        foreach ($reservations as $reservation) {
            $dateDebut = $reservation->date_heure_souhaitee;

            if (!$dateDebut) {
                continue;
            }

            $duree = $reservation->duree_minutes ?? 60;
            $dateFin = (clone $dateDebut)->addMinutes($duree);

            if ($dateFin->lessThanOrEqualTo($now)) {
                $reservation->expirer();
                $expirees++;

                Log::info('Réservation expirée automatiquement', [
                    'reservation_id' => $reservation->id,
                    'eleve_id' => $reservation->eleve_id,
                    'tuteur_id' => $reservation->tuteur_id,
                    'date_heure_souhaitee' => $reservation->date_heure_souhaitee,
                ]);
            }
        }

        if ($expirees > 0) {
            $this->info("{$expirees} réservation(s) ont été marquées comme expirées.");
        } else {
            $this->info('Aucune réservation à expirer.');
        }

        return Command::SUCCESS;
    }
}


