<?php

use Illuminate\Support\Facades\Broadcast;

/*
|--------------------------------------------------------------------------
| Broadcast Channels
|--------------------------------------------------------------------------
|
| Here you may register all of the event broadcasting channels that your
| application supports. The given channel authorization callbacks are
| used to check if an authenticated user can listen to the channel.
|
*/

// Canal privé pour les utilisateurs
Broadcast::channel('user.{userId}', function ($user, $userId) {
    return (int) $user->id === (int) $userId;
});

// Canal privé pour les tuteurs
Broadcast::channel('tuteur.{tuteurId}', function ($user, $tuteurId) {
    if (!$user->tuteur) {
        return false;
    }
    return (int) $user->tuteur->id === (int) $tuteurId;
});

// Canal privé pour les élèves
Broadcast::channel('eleve.{eleveId}', function ($user, $eleveId) {
    if (!$user->eleve) {
        return false;
    }
    return (int) $user->eleve->id === (int) $eleveId;
});



