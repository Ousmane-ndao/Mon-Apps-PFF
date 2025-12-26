<?php

namespace App\Console;

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Console\Kernel as ConsoleKernel;

class Kernel extends ConsoleKernel
{
    /**
     * Define the application's command schedule.
     */
    protected function schedule(Schedule $schedule): void
    {
        // Vérifier les paiements en attente toutes les 5 minutes
        $schedule->command('paiements:verifier')->everyFiveMinutes();

        // Expirer les réservations dépassées toutes les 5 minutes
        $schedule->command('reservations:expire')->everyFiveMinutes();

        // Marquer automatiquement les sessions comme terminées toutes les 5 minutes
        $schedule->command('sessions:marquer-terminees')->everyFiveMinutes();

        // Corriger les sessions incorrectement marquées comme terminées (une fois par jour)
        $schedule->command('sessions:corriger-terminees')->daily();

        // Envoyer les rappels de sessions (24h avant) - toutes les heures
        $schedule->call(function () {
            \App\Jobs\EnvoyerRappelsSessions::dispatch('rappel_24h');
        })->hourlyAt(0);

        // Envoyer les rappels de sessions (1h avant) - toutes les 15 minutes
        $schedule->call(function () {
            \App\Jobs\EnvoyerRappelsSessions::dispatch('rappel_1h');
        })->everyFifteenMinutes();
    }

    /**
     * Register the commands for the application.
     */
    protected function commands(): void
    {
        $this->load(__DIR__.'/Commands');

        require base_path('routes/console.php');
    }
}

