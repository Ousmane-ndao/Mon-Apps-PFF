<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class VideoConferenceService
{
    /**
     * URL de base pour Jitsi Meet
     * Par défaut, utilise le service public Jitsi
     * En production, vous pouvez utiliser votre propre instance Jitsi
     */
    private $jitsiBaseUrl;

    public function __construct()
    {
        // Utiliser la configuration ou l'URL par défaut de Jitsi
        $this->jitsiBaseUrl = config('services.jitsi.base_url', 'https://meet.jit.si');
    }

    /**
     * Générer un lien de vidéoconférence unique pour une session
     * 
     * @param int $sessionId ID de la session
     * @param string|null $titre Titre de la session (optionnel)
     * @param array $options Options supplémentaires (config, password, etc.)
     * @return string URL de la vidéoconférence
     */
    public function genererLienSession(int $sessionId, ?string $titre = null, array $options = []): string
    {
        // Créer un nom de room unique basé sur l'ID de session et un hash
        // Format: kaydiague-session-{id}-{hash}
        $hash = Str::random(8);
        $roomName = "kaydiague-session-{$sessionId}-{$hash}";
        
        // Nettoyer le titre pour l'utiliser dans l'URL si fourni
        if ($titre) {
            $titreClean = Str::slug($titre, '-', 'fr');
            $roomName = "kaydiague-{$titreClean}-{$sessionId}";
        }

        // Construire l'URL avec les paramètres optionnels
        $url = "{$this->jitsiBaseUrl}/{$roomName}";
        
        // Ajouter des paramètres de configuration Jitsi
        $params = [];
        
        // Configuration par défaut pour une meilleure expérience
        $params['config.startWithAudioMuted'] = 'false';
        $params['config.startWithVideoMuted'] = 'false';
        $params['config.enableWelcomePage'] = 'false';
        $params['config.enableClosePage'] = 'false';
        $params['interfaceConfig.SHOW_JITSI_WATERMARK'] = 'false';
        $params['interfaceConfig.SHOW_WATERMARK_FOR_GUESTS'] = 'false';
        
        // Ajouter un mot de passe optionnel pour la sécurité
        if (isset($options['password']) && $options['password']) {
            $params['jwt'] = $this->genererJWT($roomName, $options['password']);
        }
        
        // Ajouter les options personnalisées
        if (!empty($options['config'])) {
            $params = array_merge($params, $options['config']);
        }
        
        // Construire l'URL finale avec les paramètres
        if (!empty($params)) {
            $url .= '?' . http_build_query($params);
        }

        Log::info('Lien vidéoconférence généré', [
            'session_id' => $sessionId,
            'room_name' => $roomName,
            'url' => $url
        ]);

        return $url;
    }

    /**
     * Générer un lien de vidéoconférence pour une réservation
     * 
     * @param int $reservationId ID de la réservation
     * @param string|null $titre Titre de la réservation
     * @return string URL de la vidéoconférence
     */
    public function genererLienReservation(int $reservationId, ?string $titre = null): string
    {
        $hash = Str::random(8);
        $roomName = "kaydiague-reservation-{$reservationId}-{$hash}";
        
        if ($titre) {
            $titreClean = Str::slug($titre, '-', 'fr');
            $roomName = "kaydiague-{$titreClean}-{$reservationId}";
        }

        $url = "{$this->jitsiBaseUrl}/{$roomName}";
        
        // Configuration pour les réservations
        $params = [
            'config.startWithAudioMuted' => 'false',
            'config.startWithVideoMuted' => 'false',
        ];
        
        $url .= '?' . http_build_query($params);

        Log::info('Lien vidéoconférence généré pour réservation', [
            'reservation_id' => $reservationId,
            'room_name' => $roomName,
            'url' => $url
        ]);

        return $url;
    }

    /**
     * Générer un JWT pour sécuriser la room (optionnel)
     * Nécessite une clé JWT configurée dans .env
     * 
     * @param string $roomName Nom de la room
     * @param string $password Mot de passe optionnel
     * @return string JWT token
     */
    private function genererJWT(string $roomName, string $password): string
    {
        // Si JWT n'est pas configuré, retourner une chaîne vide
        $jwtSecret = config('services.jitsi.jwt_secret');
        if (!$jwtSecret) {
            return '';
        }

        // Générer un JWT simple (vous pouvez utiliser firebase/php-jwt pour une implémentation complète)
        // Pour l'instant, retourner une chaîne vide car cela nécessite une configuration Jitsi spécifique
        return '';
    }

    /**
     * Valider un lien de vidéoconférence
     * 
     * @param string $url URL de la vidéoconférence
     * @return bool True si l'URL est valide
     */
    public function validerLien(string $url): bool
    {
        // Vérifier que l'URL est une URL Jitsi valide
        $parsedUrl = parse_url($url);
        
        if (!$parsedUrl || !isset($parsedUrl['host'])) {
            return false;
        }

        // Vérifier que c'est bien un domaine Jitsi
        $allowedHosts = ['meet.jit.si', 'meet.kaydiague.sn', parse_url($this->jitsiBaseUrl, PHP_URL_HOST)];
        $host = $parsedUrl['host'];
        
        return in_array($host, $allowedHosts) || Str::contains($host, 'jitsi');
    }

    /**
     * Obtenir les informations d'une room
     * 
     * @param string $roomName Nom de la room
     * @return array Informations de la room
     */
    public function obtenirInfosRoom(string $roomName): array
    {
        return [
            'room_name' => $roomName,
            'url' => "{$this->jitsiBaseUrl}/{$roomName}",
            'created_at' => now(),
        ];
    }
}



