import React, { useState, useEffect } from 'react';
import { Users, Calendar, BookOpen, DollarSign, Plus, Edit, Trash2, Eye, Video, MessageSquare, Download, Upload, FileText, Search, Filter, Loader2 } from 'lucide-react';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';
import { tuteursAPI, sessionsAPI, paiementsAPI, referencesAPI } from '../../lib/api';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface Eleve {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  niveau: string;
  avatar?: string;
  dateInscription: Date;
  sessionsTotal: number;
  derniereSesssion?: Date;
  progression: number;
  statut: 'actif' | 'inactif' | 'suspendu';
}

interface Session {
  id: string;
  eleveId: string;
  eleveNom: string;
  matiere: string;
  titre: string;
  dateHeure: Date;
  duree: number;
  statut: 'programmee' | 'en_cours' | 'terminee' | 'annulee';
  prix: number;
  lienVideo?: string;
  notes?: string;
  ressources: Ressource[];
}

interface Ressource {
  id: string;
  nom: string;
  type: 'document' | 'video' | 'image' | 'audio';
  url: string;
  taille: string;
  dateAjout: Date;
}

interface RevenusData {
  periode: string;
  sessionsTotal: number;
  revenus: number;
  commission: number;
  net: number;
}

const MesEleves: React.FC = () => {
  const { utilisateurConnecte } = utiliserAuthentification();
  const [ongletActif, setOngletActif] = useState<'eleves' | 'sessions' | 'revenus' | 'niveaux'>('eleves');
  const [recherche, setRecherche] = useState('');
  const [filtreNiveau, setFiltreNiveau] = useState('tous');
  const [filtreStatut, setFiltreStatut] = useState('tous');
  
  // Modals
  const [modalSession, setModalSession] = useState<{ type: 'create' | 'edit' | 'view'; session?: Session } | null>(null);
  const [modalRessource, setModalRessource] = useState<{ sessionId: string; ressource?: Ressource } | null>(null);
  const [modalExport, setModalExport] = useState(false);

  // Données simulées
  const [eleves, setEleves] = useState<Eleve[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    chargerDonnees();
  }, [ongletActif]);

  const chargerDonnees = async () => {
    try {
      setChargement(true);
      setErreur(null);

      if (ongletActif === 'eleves' || ongletActif === 'niveaux') {
        // Charger les élèves
        const responseEleves = await tuteursAPI.mesEleves();
        const elevesRecus = responseEleves.eleves || [];
        
        const elevesAdaptes: Eleve[] = elevesRecus.map((e: any) => ({
          id: e.id.toString(),
          nom: e.nom,
          prenom: e.prenom,
          email: e.email,
          niveau: e.niveau || 'Non défini',
          dateInscription: new Date(e.date_inscription),
          sessionsTotal: e.sessions_total || 0,
          derniereSesssion: e.derniere_session ? new Date(e.derniere_session) : undefined,
          progression: e.progression || 0,
          statut: e.statut || 'actif'
        }));
        
        setEleves(elevesAdaptes);
      }

      if (ongletActif === 'sessions') {
        // Charger les sessions
        const responseSessions = await sessionsAPI.list({});
        const sessionsRecues = responseSessions.sessions?.data || responseSessions.sessions || [];

        const sessionsAdaptees: Session[] = sessionsRecues.map((s: any) => ({
          id: s.id.toString(),
          eleveId: s.eleve?.user?.id?.toString() || '',
          eleveNom: s.eleve?.user ? `${s.eleve.user.prenom} ${s.eleve.user.nom}` : 'Élève',
          matiere: s.cours?.matiere?.nom || 'Matière',
          titre: s.titre || s.cours?.titre || 'Session',
          dateHeure: new Date(s.date_heure_debut),
          duree: s.duree_minutes || 60,
          statut: s.statut || 'programmee',
          prix: s.prix || 0,
          lienVideo: s.lien_videoconference,
          notes: s.notes || s.description,
          ressources: s.ressources?.map((r: any) => ({
            id: r.id.toString(),
            nom: r.nom || r.fichier || 'Ressource',
            type: r.type || 'document',
            url: r.url || '#',
            taille: r.taille || '0 KB',
            dateAjout: new Date(r.created_at)
          })) || []
        }));
        
        setSessions(sessionsAdaptees);
      }

      if (ongletActif === 'revenus') {
        // Charger les revenus depuis les sessions terminées
        const responseRevenus = await sessionsAPI.list({ statut: 'terminee' });
        const sessionsTerminees = responseRevenus.sessions?.data || responseRevenus.sessions || [];
        
        // Grouper par mois
        const revenusParMois = new Map<string, { sessions: number; revenus: number }>();
        
        sessionsTerminees.forEach((s: any) => {
          const mois = format(new Date(s.date_heure_debut), 'MMMM yyyy', { locale: fr });
          const existant = revenusParMois.get(mois) || { sessions: 0, revenus: 0 };
          existant.sessions += 1;
          existant.revenus += s.prix || 0;
          revenusParMois.set(mois, existant);
        });
        
        // Les revenus sont déjà adaptés via les sessions terminées ci-dessus
      }

    } catch (error: any) {
      console.error('Erreur lors du chargement:', error);
      setErreur(error.message || 'Erreur lors du chargement des données');
    } finally {
      setChargement(false);
    }
  };


  const [revenusData, setRevenusData] = useState<RevenusData[]>([]);

  const niveaux = ['6ème', '5ème', '4ème', '3ème', '2nde', '1ère', 'Terminale'];

  // CRUD Sessions
  const creerSession = async (nouvelleSession: Omit<Session, 'id'>) => {
    try {
      await sessionsAPI.create({
        eleve_id: parseInt(nouvelleSession.eleveId),
        cours_id: null, // À déterminer
        titre: nouvelleSession.titre,
        description: '',
        date_heure_debut: nouvelleSession.dateHeure.toISOString(),
        duree_minutes: nouvelleSession.duree,
        prix: nouvelleSession.prix,
        lien_videoconference: nouvelleSession.lienVideo
      });
    setModalSession(null);
      chargerDonnees();
    } catch (error: any) {
      console.error('Erreur lors de la création:', error);
      setErreur(error.message || 'Erreur lors de la création de la session');
    }
  };

  const modifierSession = async (sessionId: string, donneesModifiees: Partial<Session>) => {
    try {
      await sessionsAPI.update(sessionId, {
        titre: donneesModifiees.titre,
        date_heure_debut: donneesModifiees.dateHeure?.toISOString(),
        duree_minutes: donneesModifiees.duree,
        prix: donneesModifiees.prix,
        lien_videoconference: donneesModifiees.lienVideo
      });
    setModalSession(null);
      chargerDonnees();
    } catch (error: any) {
      console.error('Erreur lors de la modification:', error);
      setErreur(error.message || 'Erreur lors de la modification de la session');
    }
  };

  const supprimerSession = async (sessionId: string) => {
    try {
      await sessionsAPI.delete(sessionId);
      chargerDonnees();
    } catch (error: any) {
      console.error('Erreur lors de la suppression:', error);
      setErreur(error.message || 'Erreur lors de la suppression de la session');
    }
  };

  const rejoindreSession = (session: Session) => {
    if (session.lienVideo) {
      window.open(session.lienVideo, '_blank');
      // Mettre à jour le statut si nécessaire
      modifierSession(session.id, { statut: 'en_cours' });
    }
  };

  // CRUD Ressources
  const ajouterRessource = (sessionId: string, ressource: Omit<Ressource, 'id' | 'dateAjout'>) => {
    const nouvelleRessource: Ressource = {
      ...ressource,
      id: Date.now().toString(),
      dateAjout: new Date()
    };
    
    setSessions(sessions.map(s => 
      s.id === sessionId 
        ? { ...s, ressources: [...s.ressources, nouvelleRessource] }
        : s
    ));
    setModalRessource(null);
  };

  const supprimerRessource = (sessionId: string, ressourceId: string) => {
    setSessions(sessions.map(s => 
      s.id === sessionId 
        ? { ...s, ressources: s.ressources.filter(r => r.id !== ressourceId) }
        : s
    ));
  };

  // Export des revenus
  const exporterRevenus = (format: 'csv' | 'pdf') => {
    const donnees = revenusData.map(r => ({
      Période: r.periode,
      Sessions: r.sessionsTotal,
      'Revenus Bruts': `${r.revenus.toLocaleString()} CFA`,
      Commission: `${r.commission.toLocaleString()} CFA`,
      'Revenus Nets': `${r.net.toLocaleString()} CFA`
    }));

    if (format === 'csv') {
      const csv = [
        Object.keys(donnees[0]).join(','),
        ...donnees.map(row => Object.values(row).join(','))
      ].join('\n');
      
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `revenus_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
    }
    
    setModalExport(false);
  };

  const obtenirCouleurStatut = (statut: string) => {
    switch (statut) {
      case 'programmee': return 'bg-blue-100 text-blue-800';
      case 'en_cours': return 'bg-green-100 text-green-800';
      case 'terminee': return 'bg-gray-100 text-gray-800';
      case 'annulee': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const obtenirIconeRessource = (type: string) => {
    switch (type) {
      case 'document': return <FileText size={16} className="text-red-600" />;
      case 'video': return <Video size={16} className="text-blue-600" />;
      case 'image': return <Eye size={16} className="text-green-600" />;
      default: return <FileText size={16} className="text-gray-600" />;
    }
  };

  const elevesFiltres = eleves.filter(eleve => {
    const correspondRecherche = eleve.nom.toLowerCase().includes(recherche.toLowerCase()) ||
                               eleve.prenom.toLowerCase().includes(recherche.toLowerCase());
    const correspondNiveau = filtreNiveau === 'tous' || eleve.niveau === filtreNiveau;
    const correspondStatut = filtreStatut === 'tous' || eleve.statut === filtreStatut;
    
    return correspondRecherche && correspondNiveau && correspondStatut;
  });

  if (chargement && ongletActif === 'eleves') {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-blue-600" size={48} />
        <span className="ml-3 text-gray-600">Chargement...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {erreur && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {erreur}
        </div>
      )}

      {/* En-tête */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center">
              <Users className="mr-3 text-blue-600" size={28} />
              Mes Élèves
            </h2>
            <p className="text-gray-600 mt-1">
              Gérez vos élèves, sessions et ressources pédagogiques
            </p>
          </div>
        </div>
      </div>

      {/* Navigation par onglets */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'eleves', nom: 'Mes Élèves', icone: Users },
              { id: 'sessions', nom: 'Sessions', icone: Calendar },
              { id: 'revenus', nom: 'Revenus', icone: DollarSign },
              { id: 'niveaux', nom: 'Niveaux Scolaires', icone: BookOpen }
            ].map((onglet) => {
              const Icone = onglet.icone;
              return (
                <button
                  key={onglet.id}
                  onClick={() => setOngletActif(onglet.id as any)}
                  className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
                    ongletActif === onglet.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icone size={18} />
                  <span>{onglet.nom}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-6">
          {/* Onglet Élèves */}
          {ongletActif === 'eleves' && (
            <div className="space-y-6">
              {/* Filtres */}
              <div className="flex flex-col md:flex-row md:items-center space-y-4 md:space-y-0 md:space-x-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                    <input
                      type="text"
                      value={recherche}
                      onChange={(e) => setRecherche(e.target.value)}
                      className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Rechercher un élève..."
                    />
                  </div>
                </div>
                <select
                  value={filtreNiveau}
                  onChange={(e) => setFiltreNiveau(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="tous">Tous les niveaux</option>
                  {niveaux.map(niveau => (
                    <option key={niveau} value={niveau}>{niveau}</option>
                  ))}
                </select>
                <select
                  value={filtreStatut}
                  onChange={(e) => setFiltreStatut(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="tous">Tous les statuts</option>
                  <option value="actif">Actifs</option>
                  <option value="inactif">Inactifs</option>
                  <option value="suspendu">Suspendus</option>
                </select>
              </div>

              {/* Liste des élèves */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {elevesFiltres.map((eleve) => (
                  <div key={eleve.id} className="bg-gray-50 rounded-xl p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-center space-x-4 mb-4">
                      <div className="h-12 w-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                        <span className="text-white font-semibold">
                          {eleve.prenom[0]}{eleve.nom[0]}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">
                          {eleve.prenom} {eleve.nom}
                        </h3>
                        <p className="text-sm text-gray-600">{eleve.niveau}</p>
                      </div>
                    </div>

                    <div className="space-y-2 mb-4">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Sessions:</span>
                        <span className="font-medium">{eleve.sessionsTotal}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Progression:</span>
                        <span className="font-medium text-green-600">{eleve.progression}%</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Statut:</span>
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          eleve.statut === 'actif' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {eleve.statut}
                        </span>
                      </div>
                    </div>

                    <div className="flex space-x-2">
                      <button className="flex-1 flex items-center justify-center space-x-1 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm">
                        <Calendar size={14} />
                        <span>Sessions</span>
                      </button>
                      <button className="flex items-center justify-center px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                        <MessageSquare size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Onglet Sessions */}
          {ongletActif === 'sessions' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-gray-900">
                  Gestion des Sessions ({sessions.length})
                </h3>
                <button
                  onClick={() => setModalSession({ type: 'create' })}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Plus size={20} />
                  <span>Nouvelle Session</span>
                </button>
              </div>

              <div className="space-y-4">
                {sessions.map((session) => (
                  <div key={session.id} className="border border-gray-200 rounded-lg p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h4 className="font-semibold text-gray-900">{session.titre}</h4>
                        <p className="text-sm text-gray-600">
                          {session.eleveNom} • {session.matiere}
                        </p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${obtenirCouleurStatut(session.statut)}`}>
                        {session.statut}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4 text-sm">
                      <div>
                        <span className="text-gray-600">Date:</span>
                        <p className="font-medium">{format(session.dateHeure, 'dd/MM/yyyy HH:mm')}</p>
                      </div>
                      <div>
                        <span className="text-gray-600">Durée:</span>
                        <p className="font-medium">{session.duree} min</p>
                      </div>
                      <div>
                        <span className="text-gray-600">Prix:</span>
                        <p className="font-medium text-green-600">{session.prix.toLocaleString()} CFA</p>
                      </div>
                      <div>
                        <span className="text-gray-600">Ressources:</span>
                        <p className="font-medium">{session.ressources.length}</p>
                      </div>
                    </div>

                    {/* Ressources */}
                    {session.ressources.length > 0 && (
                      <div className="mb-4">
                        <h5 className="text-sm font-medium text-gray-700 mb-2">Ressources:</h5>
                        <div className="flex flex-wrap gap-2">
                          {session.ressources.map((ressource) => (
                            <div key={ressource.id} className="flex items-center space-x-2 px-3 py-1 bg-gray-100 rounded-lg text-sm">
                              {obtenirIconeRessource(ressource.type)}
                              <span>{ressource.nom}</span>
                              <button
                                onClick={() => supprimerRessource(session.id, ressource.id)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center space-x-2">
                      {session.statut === 'programmee' && session.lienVideo && (
                        <button
                          onClick={() => rejoindreSession(session)}
                          className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                        >
                          <Video size={16} />
                          <span>Rejoindre</span>
                        </button>
                      )}
                      <button
                        onClick={() => setModalRessource({ sessionId: session.id })}
                        className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        <Upload size={16} />
                        <span>Ajouter Ressource</span>
                      </button>
                      <button
                        onClick={() => setModalSession({ type: 'edit', session })}
                        className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => setModalSession({ type: 'view', session })}
                        className="p-2 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => supprimerSession(session.id)}
                        className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Onglet Revenus */}
          {ongletActif === 'revenus' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-gray-900">
                  Historique des Revenus
                </h3>
                <button
                  onClick={() => setModalExport(true)}
                  className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Download size={20} />
                  <span>Exporter</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-medium text-gray-600">Période</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-600">Sessions</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-600">Revenus Bruts</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-600">Commission (15%)</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-600">Revenus Nets</th>
                    </tr>
                  </thead>
                  <tbody>
                    {revenusData.map((revenus, index) => (
                      <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4 font-medium text-gray-900">{revenus.periode}</td>
                        <td className="py-3 px-4 text-gray-600">{revenus.sessionsTotal}</td>
                        <td className="py-3 px-4 text-gray-900">{revenus.revenus.toLocaleString()} CFA</td>
                        <td className="py-3 px-4 text-red-600">-{revenus.commission.toLocaleString()} CFA</td>
                        <td className="py-3 px-4 font-semibold text-green-600">{revenus.net.toLocaleString()} CFA</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Onglet Niveaux Scolaires */}
          {ongletActif === 'niveaux' && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-900">
                Organisation par Niveaux Scolaires (6ème → Terminale)
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Collège */}
                <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
                  <h4 className="text-lg font-semibold text-blue-900 mb-4">Collège</h4>
                  <div className="space-y-3">
                    {['6ème', '5ème', '4ème', '3ème'].map((niveau) => {
                      const elevesNiveau = eleves.filter(e => e.niveau === niveau);
                      return (
                        <div key={niveau} className="flex items-center justify-between p-3 bg-white rounded-lg">
                          <div>
                            <p className="font-medium text-gray-900">{niveau}</p>
                            <p className="text-sm text-gray-600">{elevesNiveau.length} élève{elevesNiveau.length > 1 ? 's' : ''}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-blue-600">
                              {elevesNiveau.reduce((sum, e) => sum + e.sessionsTotal, 0)} sessions
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Lycée */}
                <div className="bg-green-50 rounded-xl p-6 border border-green-200">
                  <h4 className="text-lg font-semibold text-green-900 mb-4">Lycée</h4>
                  <div className="space-y-3">
                    {['2nde', '1ère', 'Terminale'].map((niveau) => {
                      const elevesNiveau = eleves.filter(e => e.niveau === niveau);
                      return (
                        <div key={niveau} className="flex items-center justify-between p-3 bg-white rounded-lg">
                          <div>
                            <p className="font-medium text-gray-900">{niveau}</p>
                            <p className="text-sm text-gray-600">{elevesNiveau.length} élève{elevesNiveau.length > 1 ? 's' : ''}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-green-600">
                              {elevesNiveau.reduce((sum, e) => sum + e.sessionsTotal, 0)} sessions
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Statistiques globales */}
              <div className="bg-gray-50 rounded-xl p-6">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">Statistiques Globales</h4>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-white rounded-lg">
                    <p className="text-2xl font-bold text-blue-600">{eleves.length}</p>
                    <p className="text-sm text-gray-600">Élèves Total</p>
                  </div>
                  <div className="text-center p-4 bg-white rounded-lg">
                    <p className="text-2xl font-bold text-green-600">{sessions.length}</p>
                    <p className="text-sm text-gray-600">Sessions Total</p>
                  </div>
                  <div className="text-center p-4 bg-white rounded-lg">
                    <p className="text-2xl font-bold text-orange-600">
                      {Math.round(eleves.reduce((sum, e) => sum + e.progression, 0) / eleves.length)}%
                    </p>
                    <p className="text-sm text-gray-600">Progression Moyenne</p>
                  </div>
                  <div className="text-center p-4 bg-white rounded-lg">
                    <p className="text-2xl font-bold text-purple-600">
                      {sessions.reduce((sum, s) => sum + s.ressources.length, 0)}
                    </p>
                    <p className="text-sm text-gray-600">Ressources Total</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal Session */}
      {modalSession && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {modalSession.type === 'create' ? 'Nouvelle Session' : 
               modalSession.type === 'edit' ? 'Modifier Session' : 'Détails Session'}
            </h3>
            
            {modalSession.type !== 'view' ? (
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const sessionData = {
                  eleveId: formData.get('eleveId') as string,
                  eleveNom: eleves.find(e => e.id === formData.get('eleveId'))?.prenom + ' ' + eleves.find(e => e.id === formData.get('eleveId'))?.nom || '',
                  matiere: formData.get('matiere') as string,
                  titre: formData.get('titre') as string,
                  dateHeure: new Date(formData.get('dateHeure') as string),
                  duree: parseInt(formData.get('duree') as string),
                  prix: parseInt(formData.get('prix') as string),
                  statut: 'programmee' as const,
                  lienVideo: formData.get('lienVideo') as string,
                  ressources: modalSession.session?.ressources || []
                };

                if (modalSession.type === 'create') {
                  creerSession(sessionData);
                } else {
                  modifierSession(modalSession.session!.id, sessionData);
                }
              }}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Élève</label>
                    <select name="eleveId" required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                      <option value="">Sélectionner un élève</option>
                      {eleves.map(eleve => (
                        <option key={eleve.id} value={eleve.id}>{eleve.prenom} {eleve.nom}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Matière</label>
                      <input name="matiere" type="text" required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Titre</label>
                      <input name="titre" type="text" required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Date et Heure</label>
                      <input name="dateHeure" type="datetime-local" required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Durée (min)</label>
                      <select name="duree" required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                        <option value="60">60 minutes</option>
                        <option value="90">90 minutes</option>
                        <option value="120">120 minutes</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Prix (CFA)</label>
                      <input name="prix" type="number" required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Lien Vidéo</label>
                      <input name="lienVideo" type="url" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end space-x-3 mt-6">
                  <button type="button" onClick={() => setModalSession(null)} className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                    Annuler
                  </button>
                  <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                    {modalSession.type === 'create' ? 'Créer' : 'Modifier'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Élève</label>
                    <p className="text-gray-900">{modalSession.session?.eleveNom}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Matière</label>
                    <p className="text-gray-900">{modalSession.session?.matiere}</p>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button onClick={() => setModalSession(null)} className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors">
                    Fermer
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Ressource */}
      {modalRessource && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Ajouter une Ressource
            </h3>
            
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              ajouterRessource(modalRessource.sessionId, {
                nom: formData.get('nom') as string,
                type: formData.get('type') as 'document' | 'video' | 'image' | 'audio',
                url: '#', // Simulation
                taille: '1.5 MB' // Simulation
              });
            }}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nom du fichier</label>
                  <input name="nom" type="text" required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select name="type" required className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                    <option value="document">Document</option>
                    <option value="video">Vidéo</option>
                    <option value="image">Image</option>
                    <option value="audio">Audio</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Fichier</label>
                  <input type="file" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button type="button" onClick={() => setModalRessource(null)} className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                  Annuler
                </button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                  Ajouter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Export */}
      {modalExport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Exporter les Revenus
            </h3>
            
            <div className="space-y-4">
              <p className="text-gray-600">Choisissez le format d'export :</p>
              
              <div className="space-y-2">
                <button
                  onClick={() => exporterRevenus('csv')}
                  className="w-full flex items-center justify-center space-x-2 px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <FileText size={20} />
                  <span>Exporter en CSV</span>
                </button>
                
                <button
                  onClick={() => exporterRevenus('pdf')}
                  className="w-full flex items-center justify-center space-x-2 px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <Download size={20} />
                  <span>Exporter en PDF</span>
                </button>
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button onClick={() => setModalExport(false)} className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MesEleves;