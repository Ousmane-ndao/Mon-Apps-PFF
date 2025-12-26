<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Models\User;
use App\Models\Tuteur;
use App\Models\Eleve;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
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
        // Augmenter le temps d'exécution pour les uploads de fichiers
        @set_time_limit(120);
        ini_set('max_execution_time', '120');
        ini_set('post_max_size', '10M');
        ini_set('upload_max_filesize', '5M');
        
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
                // Gérer l'upload des fichiers
                $cvUrl = null;
                $cvNomFichier = null;
                $pieceIdentiteUrl = null;
                $pieceIdentiteNomFichier = null;
                
                if ($request->hasFile('cv_file')) {
                    $cvFile = $request->file('cv_file');
                    // Valider la taille avant l'upload
                    if ($cvFile->getSize() > 5 * 1024 * 1024) {
                        return response()->json([
                            'success' => false,
                            'message' => 'Le fichier CV ne doit pas dépasser 5 Mo'
                        ], 422);
                    }
                    $cvNomFichier = time() . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $cvFile->getClientOriginalName());
                    $cvChemin = $cvFile->storeAs('cvs', $cvNomFichier, 'public');
                    $cvUrl = Storage::url($cvChemin);
                }
                
                if ($request->hasFile('piece_identite_file')) {
                    $pieceIdentiteFile = $request->file('piece_identite_file');
                    // Valider la taille avant l'upload
                    if ($pieceIdentiteFile->getSize() > 5 * 1024 * 1024) {
                        return response()->json([
                            'success' => false,
                            'message' => 'Le fichier de pièce d\'identité ne doit pas dépasser 5 Mo'
                        ], 422);
                    }
                    $pieceIdentiteNomFichier = time() . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $pieceIdentiteFile->getClientOriginalName());
                    $pieceIdentiteChemin = $pieceIdentiteFile->storeAs('pieces_identite', $pieceIdentiteNomFichier, 'public');
                    $pieceIdentiteUrl = Storage::url($pieceIdentiteChemin);
                }
                
                // Normaliser les tableaux langues_enseignees et niveaux_acceptes
                // Laravel devrait déjà les recevoir comme tableaux grâce au format key[]
                $languesEnseignees = $request->input('langues_enseignees', []);
                if (!is_array($languesEnseignees)) {
                    $languesEnseignees = ['Français'];
                } else {
                    // Filtrer et nettoyer les valeurs - convertir en string et trim
                    $languesEnseignees = array_values(array_filter(array_map(function($item) {
                        return trim((string)$item);
                    }, $languesEnseignees), function($item) {
                        return !empty($item);
                    }));
                    if (empty($languesEnseignees)) {
                        $languesEnseignees = ['Français'];
                    }
                }
                
                $niveauxAcceptes = $request->input('niveaux_acceptes', []);
                if (!is_array($niveauxAcceptes)) {
                    $niveauxAcceptes = [];
                } else {
                    // Filtrer et nettoyer les valeurs - convertir en string et trim
                    $niveauxAcceptes = array_values(array_filter(array_map(function($item) {
                        return trim((string)$item);
                    }, $niveauxAcceptes), function($item) {
                        return !empty($item);
                    }));
                }
                
                Tuteur::create([
                    'user_id' => $user->id,
                    'presentation' => $request->presentation,
                    'experience' => $request->experience,
                    'langues_enseignees' => $languesEnseignees,
                    'niveaux_acceptes' => $niveauxAcceptes,
                    // Informations professionnelles (optionnelles)
                    'profession' => $request->profession,
                    'formation_academique' => $request->formation_academique,
                    'competences_techniques' => $request->competences_techniques,
                    // Fichiers
                    'cv_url' => $cvUrl,
                    'cv_nom_fichier' => $cvNomFichier,
                    'piece_identite_url' => $pieceIdentiteUrl,
                    'piece_identite_nom_fichier' => $pieceIdentiteNomFichier,
                    // Statut de validation
                    'statut_validation' => 'en_attente',
                    'verifie' => false, // Non vérifié par défaut, nécessite validation admin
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
            // Logger l'erreur pour le débogage
            \Log::error('Erreur lors de l\'inscription', [
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString()
            ]);
            
            $isDebug = config('app.debug', false);
            
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de l\'inscription',
                'error' => $isDebug ? $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine() : 'Une erreur est survenue. Veuillez réessayer.',
                'debug' => $isDebug ? [
                    'message' => $e->getMessage(),
                    'file' => $e->getFile(),
                    'line' => $e->getLine(),
                    'trace' => explode("\n", substr($e->getTraceAsString(), 0, 1000))
                ] : null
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

    /**
     * Mettre à jour le profil utilisateur
     */
    public function updateProfile(Request $request): JsonResponse
    {
        try {
            $user = auth()->user();
            
            $validated = $request->validate([
                'prenom' => 'sometimes|string|max:255',
                'nom' => 'sometimes|string|max:255',
                'email' => 'sometimes|email|unique:users,email,' . $user->id,
                'telephone' => 'sometimes|string|max:20',
                'bio' => 'nullable|string|max:1000',
                'localisation' => 'nullable|string|max:255',
            ]);

            $user->update(array_filter($validated));

            // Mettre à jour le profil spécifique si présent
            if ($request->has('presentation') && $user->tuteur) {
                $user->tuteur->update(['presentation' => $request->presentation]);
            }

            if ($request->has('niveau_etudes') && $user->eleve) {
                $user->eleve->update(['niveau_etudes' => $request->niveau_etudes]);
            }

            return response()->json([
                'success' => true,
                'message' => 'Profil mis à jour avec succès',
                'user' => $user->fresh()->load(['tuteur', 'eleve'])
            ]);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur de validation',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la mise à jour du profil',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Changer le mot de passe
     */
    public function changePassword(Request $request): JsonResponse
    {
        try {
            $user = auth()->user();
            
            $validated = $request->validate([
                'mot_de_passe_actuel' => 'required|string',
                'nouveau_mot_de_passe' => 'required|string|min:8|confirmed',
            ], [
                'nouveau_mot_de_passe.confirmed' => 'La confirmation du mot de passe ne correspond pas.',
                'nouveau_mot_de_passe.min' => 'Le mot de passe doit contenir au moins 8 caractères.',
            ]);

            // Vérifier le mot de passe actuel
            if (!Hash::check($validated['mot_de_passe_actuel'], $user->password)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Le mot de passe actuel est incorrect'
                ], 422);
            }

            // Mettre à jour le mot de passe
            $user->update([
                'password' => Hash::make($validated['nouveau_mot_de_passe'])
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Mot de passe modifié avec succès'
            ]);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur de validation',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors du changement de mot de passe',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Récupérer les notifications de l'utilisateur
     */
    public function notifications(Request $request): JsonResponse
    {
        try {
            $user = auth()->user();
            $unreadOnly = $request->get('unread_only', false);

            $query = $user->notifications()->orderBy('created_at', 'desc');

            if ($unreadOnly) {
                $query->whereNull('read_at');
            }

            $notifications = $query->paginate(20);

            return response()->json([
                'success' => true,
                'notifications' => $notifications
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la récupération des notifications',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Récupérer le nombre de notifications non lues
     */
    public function unreadNotificationsCount(): JsonResponse
    {
        try {
            $user = auth()->user();
            $count = $user->unreadNotifications()->count();

            return response()->json([
                'success' => true,
                'count' => $count
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors du comptage des notifications',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Marquer une notification comme lue
     */
    public function markNotificationAsRead($notificationId): JsonResponse
    {
        try {
            $user = auth()->user();
            $notification = $user->notifications()->find($notificationId);

            if (!$notification) {
                return response()->json([
                    'success' => false,
                    'message' => 'Notification non trouvée'
                ], 404);
            }

            $notification->markAsRead();

            return response()->json([
                'success' => true,
                'message' => 'Notification marquée comme lue'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors du marquage de la notification',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Marquer toutes les notifications comme lues
     */
    public function markAllNotificationsAsRead(): JsonResponse
    {
        try {
            $user = auth()->user();
            $user->unreadNotifications->markAsRead();

            return response()->json([
                'success' => true,
                'message' => 'Toutes les notifications ont été marquées comme lues'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors du marquage des notifications',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Upload d'avatar
     */
    public function uploadAvatar(Request $request): JsonResponse
    {
        try {
            $user = auth()->user();

            $validated = $request->validate([
                'avatar' => 'required|image|mimes:jpeg,jpg,png,gif,webp|max:2048', // 2MB max
            ], [
                'avatar.required' => 'Veuillez sélectionner une image',
                'avatar.image' => 'Le fichier doit être une image',
                'avatar.mimes' => 'L\'image doit être au format JPEG, JPG, PNG, GIF ou WEBP',
                'avatar.max' => 'L\'image ne doit pas dépasser 2 Mo',
            ]);

            // Supprimer l'ancien avatar si existe
            if ($user->avatar_url) {
                $oldAvatarPath = str_replace('/storage/', '', $user->avatar_url);
                if (Storage::disk('public')->exists($oldAvatarPath)) {
                    Storage::disk('public')->delete($oldAvatarPath);
                }
            }

            // Upload du nouvel avatar
            $avatar = $request->file('avatar');
            $avatarName = time() . '_' . uniqid() . '.' . $avatar->getClientOriginalExtension();
            $avatarPath = $avatar->storeAs('avatars', $avatarName, 'public');
            $avatarUrl = Storage::url($avatarPath);

            // Mettre à jour l'utilisateur
            $user->update([
                'avatar_url' => $avatarUrl
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Avatar mis à jour avec succès',
                'avatar_url' => $avatarUrl,
                'user' => $user->fresh()->load(['tuteur', 'eleve'])
            ]);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur de validation',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Erreur lors de l\'upload de l\'avatar', [
                'user_id' => auth()->id(),
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de l\'upload de l\'avatar',
                'error' => config('app.debug') ? $e->getMessage() : 'Une erreur est survenue'
            ], 500);
        }
    }
}