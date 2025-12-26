import React, { useState, useEffect } from 'react';
import { Settings, User, Lock, Bell, CreditCard, Shield, Globe, Trash2, Save, Camera, Mail, Phone, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';
import { authAPI } from '../../lib/api';

const ConfigurationCompte: React.FC = () => {
  const { utilisateurConnecte, mettreAJourUtilisateur } = utiliserAuthentification();
  const [ongletActif, setOngletActif] = useState('profil');
  const [modifications, setModifications] = useState(false);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);
  const [uploadAvatarEnCours, setUploadAvatarEnCours] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  // États pour les différentes sections
  const [profilData, setProfilData] = useState({
    prenom: utilisateurConnecte?.prenom || '',
    nom: utilisateurConnecte?.nom || '',
    email: utilisateurConnecte?.email || '',
    telephone: utilisateurConnecte?.telephone || '',
    bio: utilisateurConnecte?.tuteur?.presentation || 'Passionné d\'enseignement et d\'apprentissage...',
    localisation: 'Dakar, Sénégal',
    langues: utilisateurConnecte?.tuteur?.langues_enseignees || ['Français', 'Wolof', 'Anglais']
  });

  const [securiteData, setSecuriteData] = useState({
    motDePasseActuel: '',
    nouveauMotDePasse: '',
    confirmerMotDePasse: '',
    authentificationDeuxFacteurs: false,
    connexionsActives: 3
  });

  const [notificationsData, setNotificationsData] = useState({
    emailSessions: true,
    emailMessages: true,
    emailPaiements: true,
    pushSessions: true,
    pushMessages: false,
    pushPaiements: true,
    smsRappels: false
  });

  const [confidentialiteData, setConfidentialiteData] = useState({
    profilPublic: true,
    afficherEmail: false,
    afficherTelephone: false,
    autoriserRecherche: true,
    partagerStatistiques: false
  });

  const onglets = [
    { id: 'profil', nom: 'Profil', icone: User },
    { id: 'securite', nom: 'Sécurité', icone: Lock },
    { id: 'notifications', nom: 'Notifications', icone: Bell },
    { id: 'paiements', nom: 'Paiements', icone: CreditCard },
    { id: 'confidentialite', nom: 'Confidentialité', icone: Shield },
    { id: 'preferences', nom: 'Préférences', icone: Globe }
  ];

  // Charger les données du profil au montage
  useEffect(() => {
    chargerProfil();
  }, [utilisateurConnecte]);

  const chargerProfil = async () => {
    try {
      const response = await authAPI.profile();
      if (response.success && response.user) {
        const user = response.user;
        setProfilData({
          prenom: user.prenom || '',
          nom: user.nom || '',
          email: user.email || '',
          telephone: user.telephone || '',
          bio: user.tuteur?.presentation || '',
          localisation: 'Dakar, Sénégal', // À implémenter si présent dans le modèle
          langues: user.tuteur?.langues_enseignees || ['Français']
        });
      }
    } catch (error: any) {
      console.error('Erreur lors du chargement du profil:', error);
    }
  };

  const sauvegarderModifications = async () => {
    try {
      setChargement(true);
      setErreur(null);
      setSucces(null);

      if (ongletActif === 'profil') {
        const response = await authAPI.updateProfile({
          prenom: profilData.prenom,
          nom: profilData.nom,
          email: profilData.email,
          telephone: profilData.telephone,
          bio: profilData.bio,
          localisation: profilData.localisation,
          presentation: utilisateurConnecte?.role === 'tuteur' ? profilData.bio : undefined
        });

        if (response.success) {
          mettreAJourUtilisateur(response.user);
          setSucces('Profil mis à jour avec succès');
          setModifications(false);
          setTimeout(() => setSucces(null), 3000);
        }
      } else if (ongletActif === 'securite') {
        if (securiteData.nouveauMotDePasse !== securiteData.confirmerMotDePasse) {
          setErreur('Les mots de passe ne correspondent pas');
          return;
        }

        const response = await authAPI.changePassword({
          mot_de_passe_actuel: securiteData.motDePasseActuel,
          nouveau_mot_de_passe: securiteData.nouveauMotDePasse,
          nouveau_mot_de_passe_confirmation: securiteData.confirmerMotDePasse
        });

        if (response.success) {
          setSucces('Mot de passe modifié avec succès');
          setSecuriteData({
            motDePasseActuel: '',
            nouveauMotDePasse: '',
            confirmerMotDePasse: '',
            authentificationDeuxFacteurs: securiteData.authentificationDeuxFacteurs,
            connexionsActives: securiteData.connexionsActives
          });
          setModifications(false);
          setTimeout(() => setSucces(null), 3000);
        }
      } else {
        // Pour notifications et confidentialité, on sauvegarde en local pour l'instant
        // (nécessiterait une table user_preferences)
        setSucces('Préférences sauvegardées');
        setModifications(false);
        setTimeout(() => setSucces(null), 3000);
      }
    } catch (error: any) {
      console.error('Erreur lors de la sauvegarde:', error);
      const messageErreur = error?.response?.data?.message 
        || error?.response?.data?.errors 
        || error?.message 
        || 'Erreur lors de la sauvegarde';
      setErreur(typeof messageErreur === 'string' ? messageErreur : JSON.stringify(messageErreur));
      setTimeout(() => setErreur(null), 5000);
    } finally {
      setChargement(false);
    }
  };

  const gererChangementProfil = (champ: string, valeur: any) => {
    setProfilData(prev => ({ ...prev, [champ]: valeur }));
    setModifications(true);
  };

  const gererChangementSecurite = (champ: string, valeur: any) => {
    setSecuriteData(prev => ({ ...prev, [champ]: valeur }));
    setModifications(true);
  };

  const gererChangementNotifications = (champ: string, valeur: boolean) => {
    setNotificationsData(prev => ({ ...prev, [champ]: valeur }));
    setModifications(true);
  };

  const gererChangementConfidentialite = (champ: string, valeur: boolean) => {
    setConfidentialiteData(prev => ({ ...prev, [champ]: valeur }));
    setModifications(true);
  };

  const RenduContenuOnglet = () => {
    switch (ongletActif) {
      case 'profil':
        return (
          <div className="space-y-6">
            <div className="flex items-center space-x-6">
              <div className="relative">
                {utilisateurConnecte?.avatar_url || avatarPreview ? (
                  <img
                    src={avatarPreview || utilisateurConnecte?.avatar_url || ''}
                    alt="Avatar"
                    className="h-24 w-24 rounded-full object-cover border-4 border-white shadow-lg"
                  />
                ) : (
                  <div className="h-24 w-24 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center border-4 border-white shadow-lg">
                    <span className="text-white text-2xl font-semibold">
                      {profilData.prenom[0]}{profilData.nom[0]}
                    </span>
                  </div>
                )}
                <label
                  htmlFor="avatar-upload"
                  className="absolute bottom-0 right-0 p-2 bg-white rounded-full shadow-lg border border-gray-200 hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  {uploadAvatarEnCours ? (
                    <Loader2 size={16} className="text-gray-600 animate-spin" />
                  ) : (
                    <Camera size={16} className="text-gray-600" />
                  )}
                  <input
                    id="avatar-upload"
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        // Vérifier la taille (2MB max)
                        if (file.size > 2 * 1024 * 1024) {
                          setErreur('L\'image ne doit pas dépasser 2 Mo');
                          setTimeout(() => setErreur(null), 5000);
                          return;
                        }

                        // Prévisualisation
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setAvatarPreview(reader.result as string);
                        };
                        reader.readAsDataURL(file);

                        // Upload
                        try {
                          setUploadAvatarEnCours(true);
                          setErreur(null);
                          const response = await authAPI.uploadAvatar(file);
                          if (response.success) {
                            // Mapper avatar_url vers avatar pour compatibilité et normaliser l'URL
                            const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
                            const API_DOMAIN = API_BASE.replace('/api', '');
                            const normaliserUrlAvatar = (avatarUrl: string | null | undefined): string | undefined => {
                              if (!avatarUrl) return undefined;
                              if (avatarUrl.startsWith('http://') || avatarUrl.startsWith('https://')) {
                                return avatarUrl;
                              }
                              const cleanUrl = avatarUrl.startsWith('/') ? avatarUrl : `/${avatarUrl}`;
                              return `${API_DOMAIN}${cleanUrl}`;
                            };
                            const user = {
                              ...response.user,
                              avatar: normaliserUrlAvatar(response.user.avatar_url || response.user.avatar)
                            };
                            mettreAJourUtilisateur(user);
                            setSucces('Avatar mis à jour avec succès');
                            setAvatarPreview(null);
                            setTimeout(() => setSucces(null), 3000);
                          }
                        } catch (error: any) {
                          console.error('Erreur upload avatar:', error);
                          setErreur(error?.message || 'Erreur lors de l\'upload de l\'avatar');
                          setAvatarPreview(null);
                          setTimeout(() => setErreur(null), 5000);
                        } finally {
                          setUploadAvatarEnCours(false);
                        }
                      }
                    }}
                    disabled={uploadAvatarEnCours}
                  />
                </label>
              </div>
              <div>
                <h3 className="text-xl font-semibold text-gray-900">Photo de Profil</h3>
                <p className="text-sm text-gray-600">Cliquez pour modifier votre photo</p>
                <p className="text-xs text-gray-500 mt-1">Formats acceptés: JPEG, PNG, GIF, WEBP (max 2 Mo)</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Prénom
                </label>
                <input
                  type="text"
                  value={profilData.prenom}
                  onChange={(e) => gererChangementProfil('prenom', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nom
                </label>
                <input
                  type="text"
                  value={profilData.nom}
                  onChange={(e) => gererChangementProfil('nom', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type="email"
                    value={profilData.email}
                    onChange={(e) => gererChangementProfil('email', e.target.value)}
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Téléphone
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input
                    type="tel"
                    value={profilData.telephone}
                    onChange={(e) => gererChangementProfil('telephone', e.target.value)}
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Biographie
              </label>
              <textarea
                value={profilData.bio}
                onChange={(e) => gererChangementProfil('bio', e.target.value)}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Parlez-nous de vous..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Localisation
                </label>
                <input
                  type="text"
                  value={profilData.localisation}
                  onChange={(e) => gererChangementProfil('localisation', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Langues Parlées
                </label>
                <div className="flex flex-wrap gap-2">
                  {profilData.langues.map((langue, index) => (
                    <span key={index} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                      {langue}
                    </span>
                  ))}
                  <button className="px-3 py-1 border border-gray-300 rounded-full text-sm text-gray-600 hover:bg-gray-50">
                    + Ajouter
                  </button>
                </div>
              </div>
            </div>
          </div>
        );

      case 'securite':
        return (
          <div className="space-y-6">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-center">
                <Shield className="text-yellow-600 mr-3" size={20} />
                <div>
                  <h4 className="font-medium text-yellow-800">Sécurité de votre compte</h4>
                  <p className="text-sm text-yellow-700">
                    Utilisez un mot de passe fort et activez l'authentification à deux facteurs.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-medium text-gray-900">Changer le mot de passe</h4>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Mot de passe actuel
                </label>
                <input
                  type="password"
                  value={securiteData.motDePasseActuel}
                  onChange={(e) => gererChangementSecurite('motDePasseActuel', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nouveau mot de passe
                  </label>
                  <input
                    type="password"
                    value={securiteData.nouveauMotDePasse}
                    onChange={(e) => gererChangementSecurite('nouveauMotDePasse', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Confirmer le mot de passe
                  </label>
                  <input
                    type="password"
                    value={securiteData.confirmerMotDePasse}
                    onChange={(e) => gererChangementSecurite('confirmerMotDePasse', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-gray-900">Authentification à deux facteurs</h4>
                  <p className="text-sm text-gray-600">
                    Ajoutez une couche de sécurité supplémentaire à votre compte
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={securiteData.authentificationDeuxFacteurs}
                    onChange={(e) => gererChangementSecurite('authentificationDeuxFacteurs', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h4 className="font-medium text-gray-900 mb-4">Sessions actives</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Navigateur actuel</p>
                    <p className="text-sm text-gray-600">Chrome sur Windows • Dakar, Sénégal</p>
                  </div>
                  <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                    Actuelle
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">Mobile</p>
                    <p className="text-sm text-gray-600">Safari sur iPhone • Il y a 2 heures</p>
                  </div>
                  <button className="text-red-600 hover:text-red-700 text-sm">
                    Déconnecter
                  </button>
                </div>
              </div>
            </div>
          </div>
        );

      case 'notifications':
        return (
          <div className="space-y-6">
            <div>
              <h4 className="font-medium text-gray-900 mb-4">Notifications Email</h4>
              <div className="space-y-4">
                {[
                  { key: 'emailSessions', label: 'Sessions programmées', description: 'Rappels de vos sessions à venir' },
                  { key: 'emailMessages', label: 'Nouveaux messages', description: 'Notifications des messages reçus' },
                  { key: 'emailPaiements', label: 'Paiements', description: 'Confirmations et reçus de paiement' }
                ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">{item.label}</p>
                      <p className="text-sm text-gray-600">{item.description}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationsData[item.key as keyof typeof notificationsData] as boolean}
                        onChange={(e) => gererChangementNotifications(item.key, e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h4 className="font-medium text-gray-900 mb-4">Notifications Push</h4>
              <div className="space-y-4">
                {[
                  { key: 'pushSessions', label: 'Sessions programmées', description: 'Rappels push sur votre appareil' },
                  { key: 'pushMessages', label: 'Nouveaux messages', description: 'Notifications push des messages' },
                  { key: 'pushPaiements', label: 'Paiements', description: 'Notifications push des transactions' }
                ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">{item.label}</p>
                      <p className="text-sm text-gray-600">{item.description}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationsData[item.key as keyof typeof notificationsData] as boolean}
                        onChange={(e) => gererChangementNotifications(item.key, e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">Notifications SMS</p>
                  <p className="text-sm text-gray-600">Rappels importants par SMS</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notificationsData.smsRappels}
                    onChange={(e) => gererChangementNotifications('smsRappels', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>
            </div>
          </div>
        );

      case 'paiements':
        return (
          <div className="space-y-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center">
                <CreditCard className="text-blue-600 mr-3" size={20} />
                <div>
                  <h4 className="font-medium text-blue-800">Méthodes de paiement</h4>
                  <p className="text-sm text-blue-700">
                    Gérez vos moyens de paiement et vos préférences de facturation.
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-medium text-gray-900 mb-4">Cartes enregistrées</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-8 bg-blue-600 rounded flex items-center justify-center">
                      <span className="text-white text-xs font-bold">VISA</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">•••• •••• •••• 4242</p>
                      <p className="text-sm text-gray-600">Expire 12/25</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                      Défaut
                    </span>
                    <button className="text-red-600 hover:text-red-700">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
              
              <button className="mt-4 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
                + Ajouter une carte
              </button>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h4 className="font-medium text-gray-900 mb-4">Mobile Money</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-8 bg-orange-500 rounded flex items-center justify-center">
                      <span className="text-white text-xs font-bold">OM</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">+221 77 123 45 67</p>
                      <p className="text-sm text-gray-600">Orange Money</p>
                    </div>
                  </div>
                  <button className="text-red-600 hover:text-red-700">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              
              <button className="mt-4 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
                + Ajouter Mobile Money
              </button>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h4 className="font-medium text-gray-900 mb-4">Facturation</h4>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Adresse de facturation
                  </label>
                  <textarea
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Votre adresse complète..."
                  />
                </div>
                
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label className="ml-2 text-sm text-gray-700">
                    Recevoir les factures par email
                  </label>
                </div>
              </div>
            </div>
          </div>
        );

      case 'confidentialite':
        return (
          <div className="space-y-6">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center">
                <Shield className="text-green-600 mr-3" size={20} />
                <div>
                  <h4 className="font-medium text-green-800">Contrôlez votre confidentialité</h4>
                  <p className="text-sm text-green-700">
                    Gérez qui peut voir vos informations et comment elles sont utilisées.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              {[
                { 
                  key: 'profilPublic', 
                  label: 'Profil public', 
                  description: 'Permettre aux autres utilisateurs de voir votre profil' 
                },
                { 
                  key: 'afficherEmail', 
                  label: 'Afficher l\'email', 
                  description: 'Rendre votre adresse email visible sur votre profil' 
                },
                { 
                  key: 'afficherTelephone', 
                  label: 'Afficher le téléphone', 
                  description: 'Rendre votre numéro de téléphone visible sur votre profil' 
                },
                { 
                  key: 'autoriserRecherche', 
                  label: 'Autoriser la recherche', 
                  description: 'Permettre aux autres de vous trouver via la recherche' 
                },
                { 
                  key: 'partagerStatistiques', 
                  label: 'Partager les statistiques', 
                  description: 'Permettre l\'utilisation anonyme de vos données pour améliorer la plateforme' 
                }
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between py-4 border-b border-gray-200 last:border-b-0">
                  <div>
                    <p className="font-medium text-gray-900">{item.label}</p>
                    <p className="text-sm text-gray-600">{item.description}</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={confidentialiteData[item.key as keyof typeof confidentialiteData]}
                      onChange={(e) => gererChangementConfidentialite(item.key, e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
              ))}
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h4 className="font-medium text-gray-900 mb-4">Données personnelles</h4>
              <div className="space-y-3">
                <button className="w-full text-left px-4 py-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">Télécharger mes données</p>
                      <p className="text-sm text-gray-600">Obtenez une copie de toutes vos données</p>
                    </div>
                    <span className="text-blue-600">→</span>
                  </div>
                </button>
                
                <button className="w-full text-left px-4 py-3 border border-red-200 rounded-lg hover:bg-red-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-red-900">Supprimer mon compte</p>
                      <p className="text-sm text-red-600">Suppression définitive de votre compte</p>
                    </div>
                    <Trash2 className="text-red-600" size={20} />
                  </div>
                </button>
              </div>
            </div>
          </div>
        );

      case 'preferences':
        return (
          <div className="space-y-6">
            <div>
              <h4 className="font-medium text-gray-900 mb-4">Langue et région</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Langue de l'interface
                  </label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                    <option value="fr">Français</option>
                    <option value="en">English</option>
                    <option value="wo">Wolof</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Fuseau horaire
                  </label>
                  <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                    <option value="GMT">GMT (Dakar)</option>
                    <option value="CET">CET (Paris)</option>
                    <option value="EST">EST (New York)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h4 className="font-medium text-gray-900 mb-4">Préférences d'affichage</h4>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Thème
                  </label>
                  <div className="flex space-x-4">
                    <label className="flex items-center">
                      <input type="radio" name="theme" value="light" className="mr-2" defaultChecked />
                      Clair
                    </label>
                    <label className="flex items-center">
                      <input type="radio" name="theme" value="dark" className="mr-2" />
                      Sombre
                    </label>
                    <label className="flex items-center">
                      <input type="radio" name="theme" value="auto" className="mr-2" />
                      Automatique
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Taille de police
                  </label>
                  <select className="w-full md:w-48 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                    <option value="small">Petite</option>
                    <option value="medium" selected>Moyenne</option>
                    <option value="large">Grande</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h4 className="font-medium text-gray-900 mb-4">Préférences de cours</h4>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Durée de session préférée
                  </label>
                  <select className="w-full md:w-48 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                    <option value="60">60 minutes</option>
                    <option value="90" selected>90 minutes</option>
                    <option value="120">120 minutes</option>
                  </select>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    defaultChecked
                  />
                  <label className="ml-2 text-sm text-gray-700">
                    Enregistrer automatiquement les sessions
                  </label>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label className="ml-2 text-sm text-gray-700">
                    Activer les rappels 15 minutes avant les sessions
                  </label>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center">
              <Settings className="mr-3 text-gray-600" size={28} />
              Paramètres du Compte
            </h2>
            <p className="text-gray-600 mt-1">
              Gérez vos préférences et paramètres de compte
            </p>
          </div>
          
          {modifications && (
            <button
              onClick={sauvegarderModifications}
              disabled={chargement}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {chargement ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  <span>Sauvegarde...</span>
                </>
              ) : (
                <>
                  <Save size={20} />
                  <span>Sauvegarder</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="flex">
          {/* Navigation des onglets */}
          <div className="w-64 bg-gray-50 border-r border-gray-200">
            <nav className="p-4 space-y-2">
              {onglets.map((onglet) => {
                const Icone = onglet.icone;
                return (
                  <button
                    key={onglet.id}
                    onClick={() => setOngletActif(onglet.id)}
                    className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      ongletActif === onglet.id
                        ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-500'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                  >
                    <Icone size={18} />
                    <span>{onglet.nom}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Contenu de l'onglet */}
          <div className="flex-1 p-6">
            <RenduContenuOnglet />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfigurationCompte;