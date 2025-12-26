<?php

namespace App\Http\Controllers;

use App\Models\Message;
use App\Models\Conversation;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MessageController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api');
    }

    /**
     * Liste des conversations
     */
    public function conversations(): JsonResponse
    {
        $user = auth()->user();
        
        // Récupérer toutes les conversations où l'utilisateur est participant
        $conversations = Conversation::where('participant1_id', $user->id)
            ->orWhere('participant2_id', $user->id)
            ->with(['participant1', 'participant2'])
            ->orderBy('derniere_activite', 'desc')
            ->get();

        $conversationsFormatees = [];
        
        foreach ($conversations as $conversation) {
            $participant = $conversation->getOtherParticipant($user->id);
            if (!$participant) continue;

            // Dernier message
            $dernierMessage = Message::where('conversation_id', $conversation->id)
                ->latest()
                ->first();

            // Messages non lus
            $messagesNonLus = Message::where('conversation_id', $conversation->id)
                ->where('expediteur_id', $participant->id)
                ->where('destinataire_id', $user->id)
                ->where('lu', false)
                ->count();

            $conversationsFormatees[] = [
                'id' => $participant->id,
                'participant_id' => $participant->id,
                'participant_nom' => $participant->nom . ' ' . $participant->prenom,
                'participant_role' => $participant->role,
                'participant_avatar' => $participant->avatar_url,
                'dernier_message' => $dernierMessage ? [
                    'contenu' => $dernierMessage->contenu,
                    'date_envoi' => $dernierMessage->created_at,
                ] : null,
                'messages_non_lus' => $messagesNonLus,
                'en_ligne' => false, // À implémenter avec WebSockets si nécessaire
            ];
        }

        return response()->json([
            'success' => true,
            'conversations' => $conversationsFormatees
        ]);
    }

    /**
     * Messages d'une conversation
     */
    public function messages(Request $request, $participantId): JsonResponse
    {
        $user = auth()->user();
        
        // Récupérer ou créer la conversation
        $conversation = Conversation::getOrCreate($user->id, $participantId);
        
        $messages = Message::where('conversation_id', $conversation->id)
            ->with(['expediteur'])
            ->orderBy('created_at', 'asc')
            ->get();

        // Marquer les messages comme lus
        Message::where('conversation_id', $conversation->id)
            ->where('expediteur_id', $participantId)
            ->where('destinataire_id', $user->id)
            ->where('lu', false)
            ->update(['lu' => true]);

        $messagesFormates = $messages->map(function ($msg) use ($user) {
            return [
                'id' => $msg->id,
                'expediteur_id' => $msg->expediteur_id,
                'expediteur_nom' => $msg->expediteur->nom . ' ' . $msg->expediteur->prenom,
                'contenu' => $msg->contenu,
                'date_envoi' => $msg->created_at,
                'lu' => $msg->lu,
                'type' => $msg->type ?? 'texte',
            ];
        });

        return response()->json([
            'success' => true,
            'messages' => $messagesFormates
        ]);
    }

    /**
     * Envoyer un message
     */
    public function store(Request $request): JsonResponse
    {
        $user = auth()->user();

        $validated = $request->validate([
            'destinataire_id' => 'required|exists:users,id',
            'contenu' => 'required|string',
            'session_id' => 'nullable|exists:sessions,id',
            'type' => 'nullable|in:texte,fichier,image,audio',
        ]);

        // Récupérer ou créer la conversation
        $conversation = Conversation::getOrCreate($user->id, $validated['destinataire_id']);
        
        // Mettre à jour la dernière activité
        $conversation->update(['derniere_activite' => now()]);

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'expediteur_id' => $user->id,
            'destinataire_id' => $validated['destinataire_id'],
            'session_id' => $validated['session_id'] ?? null,
            'contenu' => $validated['contenu'],
            'type' => $validated['type'] ?? 'texte',
            'lu' => false,
        ]);

        // Charger les relations pour la notification
        $message->load(['expediteur', 'destinataire']);

        // Envoyer notification au destinataire
        if ($message->destinataire) {
            $message->destinataire->notify(new \App\Notifications\NouveauMessageNotification($message));
        }

        return response()->json([
            'success' => true,
            'message' => $message
        ], 201);
    }
}

