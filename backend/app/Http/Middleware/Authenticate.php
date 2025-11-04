<?php

namespace App\Http\Middleware;

use Illuminate\Auth\Middleware\Authenticate as Middleware;
use Illuminate\Http\Request;

class Authenticate extends Middleware
{
    /**
     * Get the path the user should be redirected to when they are not authenticated.
     */
    protected function redirectTo(Request $request): ?string
    {
        // Pour les routes API, ne jamais rediriger - retourner null
        // Le middleware JWT gérera l'authentification et retournera du JSON
        if ($request->is('api/*')) {
            return null;
        }
        
        // Si la requête attend du JSON (même pour les routes web), ne pas rediriger
        if ($request->expectsJson() || $request->wantsJson()) {
            return null;
        }

        // Pour les routes web uniquement, rediriger vers la page de connexion
        // Note: La route 'login' n'existe peut-être pas encore, mais cela n'est utilisé
        // que pour les routes web, pas pour l'API
        return '/login';
    }
    
    /**
     * Handle an unauthenticated user.
     * Override pour retourner du JSON pour les routes API au lieu de rediriger.
     */
    protected function unauthenticated($request, array $guards)
    {
        // Pour les routes API, retourner une réponse JSON 401
        if ($request->is('api/*') || $request->expectsJson() || $request->wantsJson()) {
            throw new \Illuminate\Auth\AuthenticationException(
                'Non authentifié. Veuillez vous connecter.',
                $guards,
                $this->redirectTo($request)
            );
        }

        // Pour les routes web, utiliser le comportement par défaut (redirection)
        return parent::unauthenticated($request, $guards);
    }
}

