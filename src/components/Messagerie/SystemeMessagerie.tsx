import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, Search, Phone, Video, MoreVertical, Paperclip, Smile, Users, Loader2 } from 'lucide-react';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';
import { messagesAPI } from '../../lib/api';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface Message {
  id: string;
  expediteurId: string;
  expediteurNom: string;
  contenu: string;
  dateEnvoi: Date;
  lu: boolean;
  type: 'texte' | 'fichier' | 'image';
}

interface Conversation {
  id: string;
  participantId: string;
  participantNom: string;
  participantRole: 'tuteur' | 'eleve';
  participantAvatar?: string;
  dernierMessage?: Message;
  messagesNonLus: number;
  enLigne: boolean;
  messages: Message[];
}

const SystemeMessagerie: React.FC = () => {
  const { utilisateurConnecte } = utiliserAuthentification();
  const [conversationActive, setConversationActive] = useState<string | null>(null);
  const [nouveauMessage, setNouveauMessage] = useState('');
  const [recherche, setRecherche] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [conversationPreselection, setConversationPreselection] = useState<{
    id: string;
    nom?: string;
    role?: 'tuteur' | 'eleve';
    avatar?: string | null;
  } | null>(null);

  useEffect(() => {
    chargerConversations();
  }, []);

  useEffect(() => {
    if (conversationActive) {
      chargerMessages(conversationActive);
    }
  }, [conversationActive]);

  useEffect(() => {
    const conversationStockee = sessionStorage.getItem('openConversationWith');
    if (conversationStockee) {
      try {
        const donnees = JSON.parse(conversationStockee);
        const id = (donnees?.id ?? conversationStockee)?.toString();
        if (id) {
          setConversationPreselection({
            id,
            nom: donnees?.nom,
            role: donnees?.role,
            avatar: donnees?.avatar ?? null,
          });
        }
      } catch (error) {
        const id = conversationStockee.toString();
        if (id) {
          setConversationPreselection({
            id,
          });
        }
      } finally {
        sessionStorage.removeItem('openConversationWith');
      }
    }
  }, []);

  useEffect(() => {
    if (!conversationPreselection) {
      return;
    }

    const targetId = conversationPreselection.id?.toString();
    if (!targetId) {
      setConversationPreselection(null);
      return;
    }

    const conversationExistante = conversations.find(conv => conv.participantId === targetId);
    if (conversationExistante) {
      setConversationActive(targetId);
      setConversationPreselection(null);
      return;
    }

    if (!chargement) {
      setConversations(prev => {
        if (prev.some(conv => conv.participantId === targetId)) {
          return prev;
        }

        const nouveauContact: Conversation = {
          id: targetId,
          participantId: targetId,
          participantNom: conversationPreselection.nom || 'Nouveau contact',
          participantRole: conversationPreselection.role || (utilisateurConnecte?.role === 'eleve' ? 'tuteur' : 'eleve'),
          participantAvatar: conversationPreselection.avatar || undefined,
          messagesNonLus: 0,
          enLigne: false,
          messages: [],
        };

        return [nouveauContact, ...prev];
      });

      setConversationActive(targetId);
      setConversationPreselection(null);
    }
  }, [conversationPreselection, conversations, chargement, utilisateurConnecte?.role]);

  const chargerConversations = async () => {
    try {
      setChargement(true);
      const response = await messagesAPI.conversations();
      const conversationsRecues = response.conversations || [];
      
      const conversationsAdaptees: Conversation[] = conversationsRecues.map((c: any) => ({
        id: c.participant_id.toString(),
        participantId: c.participant_id.toString(),
        participantNom: c.participant_nom,
        participantRole: c.participant_role,
        participantAvatar: c.participant_avatar,
        dernierMessage: c.dernier_message ? {
          id: '',
          expediteurId: '',
          expediteurNom: '',
          contenu: c.dernier_message.contenu,
          dateEnvoi: new Date(c.dernier_message.date_envoi),
          lu: true,
          type: 'texte'
        } : undefined,
        messagesNonLus: c.messages_non_lus || 0,
        enLigne: c.en_ligne || false,
        messages: [] // Chargé séparément
      }));
      
      setConversations(conversationsAdaptees);
    } catch (error: any) {
      console.error('Erreur lors du chargement des conversations:', error);
      setErreur(error.message || 'Erreur lors du chargement des conversations');
    } finally {
      setChargement(false);
    }
  };

  const chargerMessages = async (participantId: string) => {
    try {
      const response = await messagesAPI.messages(participantId);
      const messagesRecus = response.messages || [];
      
      const messagesAdaptes: Message[] = messagesRecus.map((m: any) => ({
        id: m.id.toString(),
        expediteurId: m.expediteur_id.toString(),
        expediteurNom: m.expediteur_nom,
        contenu: m.contenu,
        dateEnvoi: new Date(m.date_envoi),
        lu: m.lu,
        type: m.type || 'texte'
      }));

      // Mettre à jour les messages de la conversation
      setConversations(prevConversations => prevConversations.map(conv => {
        if (conv.id === participantId) {
          return { ...conv, messages: messagesAdaptes, messagesNonLus: 0 };
        }
        return conv;
      }));
    } catch (error: any) {
      if (error?.response?.status === 404) {
        setConversations(prevConversations => prevConversations.map(conv => {
          if (conv.id === participantId) {
            return { ...conv, messages: [], messagesNonLus: 0 };
          }
          return conv;
        }));
        return;
      }

      console.error('Erreur lors du chargement des messages:', error);
      setErreur(error.message || 'Erreur lors du chargement des messages');
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [conversationActive, conversations]);

  const envoyerMessage = async () => {
    if (!nouveauMessage.trim() || !conversationActive) return;

    try {
      await messagesAPI.send({
        destinataire_id: parseInt(conversationActive),
        contenu: nouveauMessage,
        type: 'texte'
      });

      // Recharger les messages et les conversations
      await chargerMessages(conversationActive);
      await chargerConversations(); // Recharger pour mettre à jour le dernier message
      setNouveauMessage('');
    } catch (error: any) {
      console.error('Erreur lors de l\'envoi du message:', error);
      setErreur(error.message || 'Erreur lors de l\'envoi du message');
    }
  };

  const marquerCommeLu = (conversationId: string) => {
    setConversations(conversations.map(conv => {
      if (conv.id === conversationId) {
        return {
          ...conv,
          messagesNonLus: 0,
          messages: conv.messages.map(msg => ({ ...msg, lu: true }))
        };
      }
      return conv;
    }));
  };

  const conversationsFiltrees = conversations.filter(conv =>
    conv.participantNom.toLowerCase().includes(recherche.toLowerCase())
  );

  const conversationActuelle = conversations.find(conv => conv.id === conversationActive);

  const obtenirInitiales = (nom: string) => {
    return nom.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  if (chargement) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-blue-600" size={48} />
        <span className="ml-3 text-gray-600">Chargement des conversations...</span>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 h-[600px] flex">
      {erreur && (
        <div className="absolute top-4 right-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg z-50">
          {erreur}
          <button onClick={() => setErreur(null)} className="ml-2 text-red-600">×</button>
        </div>
      )}

      {/* Liste des conversations */}
      <div className="w-1/3 border-r border-gray-200 flex flex-col">
        {/* En-tête */}
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center mb-4">
            <MessageSquare className="mr-2 text-blue-600" size={24} />
            Messages
          </h2>
          
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Rechercher une conversation..."
            />
          </div>
        </div>

        {/* Liste des conversations */}
        <div className="flex-1 overflow-y-auto">
          {conversationsFiltrees.length === 0 && !chargement ? (
            <div className="p-4 text-center text-gray-500 text-sm">
              Aucune conversation
            </div>
          ) : (
            conversationsFiltrees.map((conversation) => (
            <div
              key={conversation.id}
              onClick={() => {
                setConversationActive(conversation.id);
                marquerCommeLu(conversation.id);
              }}
              className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${
                conversationActive === conversation.id ? 'bg-blue-50 border-blue-200' : ''
              }`}
            >
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <div className="h-12 w-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-semibold">
                      {obtenirInitiales(conversation.participantNom)}
                    </span>
                  </div>
                  {conversation.enLigne && (
                    <div className="absolute bottom-0 right-0 h-3 w-3 bg-green-500 rounded-full border-2 border-white"></div>
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-gray-900 truncate">
                      {conversation.participantNom}
                    </p>
                    {conversation.messagesNonLus > 0 && (
                      <span className="bg-blue-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                        {conversation.messagesNonLus}
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-600 truncate">
                      {conversation.dernierMessage?.contenu || conversation.messages[conversation.messages.length - 1]?.contenu || 'Aucun message'}
                    </p>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      conversation.participantRole === 'tuteur' 
                        ? 'bg-blue-100 text-blue-700' 
                        : 'bg-green-100 text-green-700'
                    }`}>
                      {conversation.participantRole === 'tuteur' ? 'Tuteur' : 'Élève'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )))}
        </div>
      </div>

      {/* Zone de conversation */}
      <div className="flex-1 flex flex-col">
        {conversationActuelle ? (
          <>
            {/* En-tête de conversation */}
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <div className="h-10 w-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-semibold">
                      {obtenirInitiales(conversationActuelle.participantNom)}
                    </span>
                  </div>
                  {conversationActuelle.enLigne && (
                    <div className="absolute bottom-0 right-0 h-3 w-3 bg-green-500 rounded-full border-2 border-white"></div>
                  )}
                </div>
                
                <div>
                  <p className="font-medium text-gray-900">{conversationActuelle.participantNom}</p>
                  <p className="text-sm text-gray-500">
                    {conversationActuelle.enLigne ? 'En ligne' : 'Hors ligne'}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <button className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                  <Phone size={20} />
                </button>
                <button className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                  <Video size={20} />
                </button>
                <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors">
                  <MoreVertical size={20} />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {conversationActuelle.messages.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center text-gray-500">
                    <MessageSquare size={48} className="mx-auto text-gray-300 mb-2" />
                    <p className="text-sm">Aucun message pour le moment</p>
                    <p className="text-xs text-gray-400 mt-1">Envoyez le premier message !</p>
                  </div>
                </div>
              ) : (
                conversationActuelle.messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.expediteurId === utilisateurConnecte?.id?.toString() ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                      message.expediteurId === utilisateurConnecte?.id?.toString()
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    <p className="text-sm">{message.contenu}</p>
                    <p
                      className={`text-xs mt-1 ${
                        message.expediteurId === utilisateurConnecte?.id?.toString()
                          ? 'text-blue-100'
                          : 'text-gray-500'
                      }`}
                    >
                      {format(message.dateEnvoi, 'HH:mm', { locale: fr })}
                    </p>
                  </div>
                </div>
              )))}
              <div ref={messagesEndRef} />
            </div>

            {/* Zone de saisie */}
            <div className="p-4 border-t border-gray-200">
              <div className="flex items-center space-x-3">
                <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors">
                  <Paperclip size={20} />
                </button>
                
                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={nouveauMessage}
                    onChange={(e) => setNouveauMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && envoyerMessage()}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Tapez votre message..."
                  />
                </div>
                
                <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors">
                  <Smile size={20} />
                </button>
                
                <button
                  onClick={envoyerMessage}
                  disabled={!nouveauMessage.trim()}
                  className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Send size={20} />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageSquare size={64} className="mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500 text-lg">Sélectionnez une conversation</p>
              <p className="text-gray-400 text-sm">Choisissez une conversation pour commencer à discuter</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SystemeMessagerie;