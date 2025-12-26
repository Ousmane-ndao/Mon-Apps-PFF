# 🔔 Guide de Configuration des Notifications en Temps Réel

## 📋 Vue d'ensemble

Le système de notifications en temps réel utilise Laravel Broadcasting avec Pusher (ou Socket.io). Les événements sont déjà créés et prêts à être diffusés.

---

## 🔧 Installation

### 1. Installer les packages nécessaires

#### Backend (Laravel)

```bash
cd backend
composer require pusher/pusher-php-server
```

#### Frontend (React)

```bash
npm install laravel-echo pusher-js
```

### 2. Configurer Pusher

#### Créer un compte Pusher

1. Créer un compte sur [Pusher](https://pusher.com/)
2. Créer une nouvelle application
3. Obtenir les identifiants (App ID, Key, Secret, Cluster)

#### Configurer les variables d'environnement

Ajoutez dans `backend/.env` :

```env
BROADCAST_DRIVER=pusher

PUSHER_APP_ID=your_app_id
PUSHER_APP_KEY=your_app_key
PUSHER_APP_SECRET=your_app_secret
PUSHER_APP_CLUSTER=mt1
```

### 3. Publier la configuration de broadcasting

```bash
cd backend
php artisan vendor:publish --provider="Illuminate\Broadcasting\BroadcastServiceProvider"
```

### 4. Configurer les routes de broadcasting

Les routes de broadcasting sont déjà configurées dans `routes/channels.php` (si le fichier existe).

Créez `backend/routes/channels.php` si nécessaire :

```php
<?php

use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('user.{userId}', function ($user, $userId) {
    return (int) $user->id === (int) $userId;
});

Broadcast::channel('tuteur.{tuteurId}', function ($user, $tuteurId) {
    return $user->tuteur && (int) $user->tuteur->id === (int) $tuteurId;
});

Broadcast::channel('eleve.{eleveId}', function ($user, $eleveId) {
    return $user->eleve && (int) $user->eleve->id === (int) $eleveId;
});
```

---

## 🎨 Frontend - Configuration React

### 1. Installer Laravel Echo et Pusher

```bash
npm install laravel-echo pusher-js
```

### 2. Configurer Laravel Echo

Créez ou modifiez `src/lib/echo.ts` :

```typescript
import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

const PUSHER_APP_KEY = import.meta.env.VITE_PUSHER_APP_KEY || 'your-key';
const PUSHER_APP_CLUSTER = import.meta.env.VITE_PUSHER_APP_CLUSTER || 'mt1';

window.Pusher = Pusher;

export const echo = new Echo({
  broadcaster: 'pusher',
  key: PUSHER_APP_KEY,
  cluster: PUSHER_APP_CLUSTER,
  forceTLS: true,
  authEndpoint: `${import.meta.env.VITE_API_URL}/broadcasting/auth`,
  auth: {
    headers: {
      Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
    },
  },
});

export default echo;
```

### 3. Ajouter les variables d'environnement

Dans `src/.env` ou `.env.local` :

```env
VITE_PUSHER_APP_KEY=your_pusher_key
VITE_PUSHER_APP_CLUSTER=mt1
```

### 4. Créer un composant de notifications

Créez `src/components/Notifications/NotificationsComponent.tsx` :

```typescript
import React, { useState, useEffect } from 'react';
import { Bell, X } from 'lucide-react';
import { echo } from '../../lib/echo';
import { useAuth } from '../../contexts/ContexteAuthentification';

interface Notification {
  id: string;
  type: 'reservation' | 'paiement' | 'message';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

const NotificationsComponent: React.FC = () => {
  const { utilisateurConnecte } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!utilisateurConnecte) return;

    const userId = utilisateurConnecte.id;
    const userRole = utilisateurConnecte.role;

    // Écouter les notifications pour l'utilisateur
    const userChannel = echo.private(`user.${userId}`);
    
    // Écouter les notifications de réservation
    userChannel.listen('.reservation.creee', (data: any) => {
      addNotification({
        id: Date.now().toString(),
        type: 'reservation',
        title: 'Nouvelle réservation',
        message: data.message || 'Vous avez reçu une nouvelle réservation',
        timestamp: data.timestamp || new Date().toISOString(),
        read: false,
      });
    });

    userChannel.listen('.reservation.confirmee', (data: any) => {
      addNotification({
        id: Date.now().toString(),
        type: 'reservation',
        title: 'Réservation confirmée',
        message: data.message || 'Votre réservation a été confirmée',
        timestamp: data.timestamp || new Date().toISOString(),
        read: false,
      });
    });

    userChannel.listen('.paiement.reussi', (data: any) => {
      addNotification({
        id: Date.now().toString(),
        type: 'paiement',
        title: 'Paiement réussi',
        message: data.message || 'Votre paiement a été confirmé',
        timestamp: data.timestamp || new Date().toISOString(),
        read: false,
      });
    });

    // Écouter les canaux spécifiques selon le rôle
    if (userRole === 'tuteur' && utilisateurConnecte.tuteur) {
      const tuteurChannel = echo.private(`tuteur.${utilisateurConnecte.tuteur.id}`);
      // Les événements sont déjà écoutés via userChannel
    }

    if (userRole === 'eleve' && utilisateurConnecte.eleve) {
      const eleveChannel = echo.private(`eleve.${utilisateurConnecte.eleve.id}`);
      // Les événements sont déjà écoutés via userChannel
    }

    return () => {
      userChannel.stopListening('.reservation.creee');
      userChannel.stopListening('.reservation.confirmee');
      userChannel.stopListening('.paiement.reussi');
      echo.leave(`user.${userId}`);
    };
  }, [utilisateurConnecte]);

  const addNotification = (notification: Notification) => {
    setNotifications(prev => [notification, ...prev]);
    setUnreadCount(prev => prev + 1);
  };

  const markAsRead = (id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const clearNotifications = () => {
    setNotifications([]);
    setUnreadCount(0);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-600 hover:text-gray-900 transition-colors"
      >
        <Bell size={24} />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-gray-200 z-50 max-h-96 overflow-y-auto">
          <div className="p-4 border-b border-gray-200 flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Notifications</h3>
            <div className="flex items-center space-x-2">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-sm text-blue-600 hover:text-blue-700"
                >
                  Tout marquer comme lu
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="divide-y divide-gray-200">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <Bell size={48} className="mx-auto mb-4 opacity-50" />
                <p>Aucune notification</p>
              </div>
            ) : (
              notifications.map(notification => (
                <div
                  key={notification.id}
                  className={`p-4 hover:bg-gray-50 cursor-pointer ${
                    !notification.read ? 'bg-blue-50' : ''
                  }`}
                  onClick={() => markAsRead(notification.id)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 text-sm">
                        {notification.title}
                      </p>
                      <p className="text-sm text-gray-600 mt-1">
                        {notification.message}
                      </p>
                      <p className="text-xs text-gray-400 mt-2">
                        {new Date(notification.timestamp).toLocaleString('fr-FR')}
                      </p>
                    </div>
                    {!notification.read && (
                      <div className="w-2 h-2 bg-blue-500 rounded-full ml-2 mt-1" />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {notifications.length > 0 && (
            <div className="p-3 border-t border-gray-200">
              <button
                onClick={clearNotifications}
                className="w-full text-sm text-red-600 hover:text-red-700"
              >
                Effacer toutes les notifications
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationsComponent;
```

### 5. Intégrer le composant dans l'en-tête

Ajoutez le composant dans `src/components/Layout/EnTeteNavigation.tsx` :

```typescript
import NotificationsComponent from '../Notifications/NotificationsComponent';

// Dans le JSX, ajoutez :
<NotificationsComponent />
```

---

## 🧪 Tester les Notifications

### 1. Démarrer le serveur de développement

```bash
# Backend
cd backend
php artisan serve

# Frontend
npm run dev
```

### 2. Tester manuellement

Créez une réservation et vérifiez que le tuteur reçoit une notification.

---

## 📝 Notes Importantes

1. **Alternative à Pusher**: Vous pouvez utiliser Socket.io au lieu de Pusher
2. **Coûts**: Pusher offre un plan gratuit jusqu'à 100k messages/jour
3. **Sécurité**: Les canaux privés nécessitent une authentification
4. **Performance**: Les notifications sont diffusées en temps réel sans polling

---

## 🔍 Dépannage

### Les notifications ne fonctionnent pas

1. Vérifiez que Pusher est configuré dans `.env`
2. Vérifiez que Laravel Echo est correctement initialisé
3. Vérifiez les logs du navigateur pour les erreurs
4. Vérifiez que les canaux sont correctement authentifiés

### Les événements ne sont pas diffusés

1. Vérifiez que `BROADCAST_DRIVER=pusher` dans `.env`
2. Vérifiez que les événements implémentent `ShouldBroadcast`
3. Vérifiez les logs Laravel pour les erreurs de diffusion

---

**Dernière mise à jour:** 2025-01-11



