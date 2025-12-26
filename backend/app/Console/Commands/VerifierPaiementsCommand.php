<?php

namespace App\Console\Commands;

use App\Jobs\VerifierPaiementsEnAttente;
use Illuminate\Console\Command;

class VerifierPaiementsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'paiements:verifier';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Vérifier les paiements en attente et mettre à jour leur statut';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Vérification des paiements en attente...');
        
        // Dispatch le job
        VerifierPaiementsEnAttente::dispatch();
        
        $this->info('Job de vérification des paiements dispatché avec succès.');
        
        return 0;
    }
}
