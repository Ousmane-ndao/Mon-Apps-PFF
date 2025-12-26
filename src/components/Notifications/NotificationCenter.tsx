import React, { useState, useEffect } from 'react';
import { Bell, X, Check, CheckCheck, Loader2 } from 'lucide-react';
import { notificationsAPI } from '../../lib/api';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface Notification {
  id: string;
  type: string;
  data: {
    type?: string;
    message?: string;
    [key: string]: any;
  };
  read_at: string | null;
  created_at: string;
}

interface NotificationCenterProps {
  onClose?: () => void;
}

const NotificationCenter: React.FC<NotificationCenterProps> = ({ onClose }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    chargerNotifications();
    chargerUnreadCount();
    
    // Rafraîchir toutes les 30 secondes
    const interval = setInterval(() => {
      chargerNotifications();
      chargerUnreadCount();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const chargerNotifications = async () => {
    try {
      setChargement(true);
      const response = await notificationsAPI.list({});
      if (response.success && response.notifications) {
        const data = response.notifications.data || response.notifications;
        setNotifications(Array.isArray(data) ? data : []);
      }
    } catch (error: any) {
      console.error('Erreur chargement notifications:', error);
      setErreur(error.message || 'Erreur lors du chargement des notifications');
    } finally {
      setChargement(false);
    }
  };

  const chargerUnreadCount = async () => {
    try {
      const response = await notificationsAPI.unreadCount();
      if (response.success) {
        setUnreadCount(response.count || 0);
      }
    } catch (error: any) {
      console.error('Erreur chargement nombre notifications:', error);
    }
  };

  const marquerCommeLu = async (notificationId: string) => {
    try {
      await notificationsAPI.markAsRead(notificationId);
      setNotifications(prev =>
        prev.map(notif =>
          notif.id === notificationId ? { ...notif, read_at: new Date().toISOString() } : notif
        )
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error: any) {
      console.error('Erreur marquage notification:', error);
    }
  };

  const marquerToutCommeLu = async () => {
    try {
      await notificationsAPI.markAllAsRead();
      setNotifications(prev =>
        prev.map(notif => ({ ...notif, read_at: new Date().toISOString() }))
      );
      setUnreadCount(0);
    } catch (error: any) {
      console.error('Erreur marquage toutes notifications:', error);
    }
  };

  const obtenirIconeType = (type: string) => {
    switch (type) {
      case 'reservation_creee':
        return '📅';
      case 'session_programmee':
        return '🎓';
      case 'paiement_reussi':
        return '💳';
      case 'nouveau_message':
        return '💬';
      default:
        return '🔔';
    }
  };

  const obtenirCouleurType = (type: string) => {
    switch (type) {
      case 'reservation_creee':
        return 'bg-blue-100 text-blue-700';
      case 'session_programmee':
        return 'bg-green-100 text-green-700';
      case 'paiement_reussi':
        return 'bg-yellow-100 text-yellow-700';
      case 'nouveau_message':
        return 'bg-purple-100 text-purple-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[600px] flex flex-col">
      {/* En-tête */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div className="flex items-center space-x-2">
          <Bell className="w-5 h-5 text-gray-700" />
          <h3 className="text-lg font-semibold text-gray-900">Notifications</h3>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 bg-red-500 text-white text-xs font-bold rounded-full">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="flex items-center space-x-2">
          {unreadCount > 0 && (
            <button
              onClick={marquerToutCommeLu}
              className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              title="Marquer tout comme lu"
            >
              <CheckCheck size={16} />
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Liste des notifications */}
      <div className="flex-1 overflow-y-auto">
        {chargement ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
          </div>
        ) : erreur ? (
          <div className="p-4 text-center text-red-600 text-sm">{erreur}</div>
        ) : notifications.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <Bell className="w-12 h-12 mx-auto text-gray-300 mb-3" />
            <p className="text-sm">Aucune notification</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {notifications.map((notification) => {
              const data = notification.data || {};
              const type = data.type || notification.type;
              const message = data.message || 'Notification';
              const isUnread = !notification.read_at;

              return (
                <div
                  key={notification.id}
                  className={`p-4 hover:bg-gray-50 transition-colors cursor-pointer ${
                    isUnread ? 'bg-blue-50' : ''
                  }`}
                  onClick={() => {
                    if (isUnread) {
                      marquerCommeLu(notification.id);
                    }
                  }}
                >
                  <div className="flex items-start space-x-3">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-lg flex-shrink-0 ${obtenirCouleurType(
                        type
                      )}`}
                    >
                      {obtenirIconeType(type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm ${
                          isUnread ? 'font-semibold text-gray-900' : 'text-gray-700'
                        }`}
                      >
                        {message}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        {format(new Date(notification.created_at), 'dd MMM yyyy à HH:mm', {
                          locale: fr,
                        })}
                      </p>
                    </div>
                    {isUnread && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          marquerCommeLu(notification.id);
                        }}
                        className="p-1 text-gray-400 hover:text-gray-600 rounded transition-colors flex-shrink-0"
                        title="Marquer comme lu"
                      >
                        <Check size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationCenter;

