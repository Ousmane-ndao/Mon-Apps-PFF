<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Models\User;
use App\Models\Tuteur;
use App\Models\Eleve;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Tymon\JWTAuth\Facades\JWTAuth;

class AuthController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api', ['except' => ['login', 'register', 'refresh']]);
    }

    /**
     * Inscription d'un nouvel utilisateur
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        try {
            $user = User::create([
                'nom' => $request->nom,
                'prenom' => $request->prenom,
                'email' => $request->email,
                'password' => Hash::make($request->password),
                'telephone' => $request->telephone,
                'role' => $request->role,
            ]);

            // Créer le profil spécifique selon le rôle
            if ($request->role === 'tuteur') {
                Tuteur::create([
                    'user_id' => $user->id,
                    'presentation' => $request->presentation,
                    'experience' => $request->experience,
                    'langues_enseignees' => $request->langues_enseignees ?? ['Français'],
                    'niveaux_acceptes' => $request->niveaux_acceptes ?? [],
                ]);
            } elseif ($request->role === 'eleve') {
                Eleve::create([
                    'user_id' => $user->id,
                    'niveau_etudes' => $request->niveau_etudes,
                    'objectifs' => $request->objectifs,
                    'matieres_preferees' => $request->matieres_preferees ?? [],
                ]);
            }

            $token = JWTAuth::fromUser($user);

            return response()->json([
                'success' => true,
                'message' => 'Inscription réussie',
                'user' => $user->load(['tuteur', 'eleve']),
                'token' => $token,
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de l\'inscription',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Connexion utilisateur
     */
    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->only('email', 'password');

        if (!$token = JWTAuth::attempt($credentials)) {
            return response()->json([
                'success' => false,
                'message' => 'Identifiants invalides'
            ], 401);
        }

        $user = auth()->user();
        $user->update(['derniere_connexion' => now()]);

        return response()->json([
            'success' => true,
            'message' => 'Connexion réussie',
            'user' => $user->load(['tuteur', 'eleve']),
            'token' => $token,
            'expires_in' => config('jwt.ttl') * 60
        ]);
    }

    /**
     * Déconnexion
     */
    public function logout(): JsonResponse
    {
        JWTAuth::invalidate(JWTAuth::getToken());

        return response()->json([
            'success' => true,
            'message' => 'Déconnexion réussie'
        ]);
    }

    /**
     * Rafraîchir le token
     */
    public function refresh(): JsonResponse
    {
        try {
            // Récupérer le token de la requête (même s'il est expiré)
            $token = JWTAuth::getToken();
            
            if (!$token) {
                return response()->json([
                    'success' => false,
                    'message' => 'Token manquant'
                ], 401);
            }

            // Rafraîchir le token (fonctionne même si le token est expiré)
            $newToken = JWTAuth::refresh($token);

            return response()->json([
                'success' => true,
                'token' => $newToken,
                'expires_in' => config('jwt.ttl') * 60
            ]);
        } catch (\Tymon\JWTAuth\Exceptions\TokenExpiredException $e) {
            // Si le token est vraiment trop expiré (au-delà du refresh_ttl)
            return response()->json([
                'success' => false,
                'message' => 'Token expiré. Veuillez vous reconnecter.'
            ], 401);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors du rafraîchissement du token',
                'error' => $e->getMessage()
            ], 401);
        }
    }

    /**
     * Profil utilisateur
     */
    public function profile(): JsonResponse
    {
        $user = auth()->user()->load(['tuteur', 'eleve']);

        return response()->json([
            'success' => true,
            'user' => $user
        ]);
    }
}