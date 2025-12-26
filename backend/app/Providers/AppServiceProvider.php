<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Augmenter le temps d'exécution pour les requêtes avec upload de fichiers
        if (request()->hasFile('cv_file') || request()->hasFile('piece_identite_file')) {
            set_time_limit(120); // 2 minutes
        }
    }
}

