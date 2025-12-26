<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class IncreaseExecutionTime
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Augmenter le temps d'exécution pour TOUTES les routes API
        // Cela évite les timeouts pendant la validation
        @set_time_limit(120);
        @ini_set('max_execution_time', '120');
        @ini_set('memory_limit', '256M');
        
        // Configuration supplémentaire pour les uploads de fichiers
        if ($request->is('api/auth/register') || $request->hasFile('cv_file') || $request->hasFile('piece_identite_file')) {
            @ini_set('post_max_size', '10M');
            @ini_set('upload_max_filesize', '5M');
        }
        
        return $next($request);
    }
}

