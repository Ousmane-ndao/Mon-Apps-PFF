import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Users, Clock, Star, Calendar, Target, Award, Loader2 } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';
import { sessionsAPI, evaluationsAPI, adminAPI } from '../../lib/api';
import { format, startOfMonth, endOfMonth, subMonths, eachMonthOfInterval } from 'date-fns';
import { fr } from 'date-fns/locale';

const TableauBordAnalytique: React.FC = () => {
  const { utilisateurConnecte } = utiliserAuthentification();
  const [periodeSelectionnee, setPeriodeSelectionnee] = useState('mois');
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  // États pour les statistiques réelles
  const [statistiquesTuteur, setStatistiquesTuteur] = useState({
    sessionsTotal: 0,
    heuresEnseignees: 0,
    elevesUniques: 0,
    evaluationMoyenne: 0,
    tauxCompletion: 0,
    revenusMoyenSession: 0,
    croissanceEleves: 0,
    satisfactionEleves: 0
  });

  const [statistiquesEleve, setStatistiquesEleve] = useState({
    sessionsTotal: 0,
    heuresApprentissage: 0,
    matieresSuivies: 0,
    progressionMoyenne: 0,
    objectifsAtteints: 0,
    evaluationMoyenneDonnee: 0,
    tempsEtudeMoyen: 0,
    ameliorationNotes: 0
  });

  const [donneesGraphiques, setDonneesGraphiques] = useState({
    performanceParMois: [],
    repartitionMatieres: [],
    competencesTuteur: [],
    progressionEleve: []
  });

  // Charger les données au montage et quand la période change
  useEffect(() => {
    chargerDonnees();
  }, [periodeSelectionnee, utilisateurConnecte]);

  const chargerDonnees = async () => {
    try {
      setChargement(true);
      setErreur(null);

      // Charger les sessions
      const responseSessions = await sessionsAPI.list({});
      const sessionsRecues = responseSessions.sessions?.data || responseSessions.sessions || [];

      // Charger les évaluations
      const responseEvaluations = await evaluationsAPI.list({});
      const evaluationsRecues = responseEvaluations.evaluations?.data || responseEvaluations.evaluations || [];

      // Filtrer selon la période
      const dateDebut = obtenirDateDebutPeriode(periodeSelectionnee);
      const sessionsFiltrees = sessionsRecues.filter((s: any) => {
        const dateSession = new Date(s.date_heure_debut || s.created_at);
        return dateSession >= dateDebut;
      });

      if (utilisateurConnecte?.role === 'tuteur') {
        calculerStatistiquesTuteur(sessionsFiltrees, evaluationsRecues);
        calculerGraphiquesTuteur(sessionsFiltrees, evaluationsRecues);
      } else if (utilisateurConnecte?.role === 'eleve') {
        calculerStatistiquesEleve(sessionsFiltrees, evaluationsRecues);
        calculerGraphiquesEleve(sessionsFiltrees, evaluationsRecues);
      } else if (utilisateurConnecte?.role === 'admin') {
        // Pour admin, charger depuis l'API admin
        const responseAdmin = await adminAPI.statistics({ periode: periodeSelectionnee });
        if (responseAdmin.success) {
          setStatistiquesTuteur({
            sessionsTotal: responseAdmin.statistiques?.sessions_total || 0,
            heuresEnseignees: responseAdmin.statistiques?.heures_total || 0,
            elevesUniques: responseAdmin.statistiques?.eleves_uniques || 0,
            evaluationMoyenne: responseAdmin.statistiques?.evaluation_moyenne || 0,
            tauxCompletion: responseAdmin.statistiques?.taux_completion || 0,
            revenusMoyenSession: responseAdmin.statistiques?.revenus_moyen || 0,
            croissanceEleves: responseAdmin.statistiques?.croissance || 0,
            satisfactionEleves: responseAdmin.statistiques?.satisfaction || 0
          });
        }
      }
    } catch (error: any) {
      console.error('Erreur lors du chargement des statistiques:', error);
      setErreur('Erreur lors du chargement des statistiques');
    } finally {
      setChargement(false);
    }
  };

  const obtenirDateDebutPeriode = (periode: string): Date => {
    const maintenant = new Date();
    switch (periode) {
      case 'semaine':
        return new Date(maintenant.getTime() - 7 * 24 * 60 * 60 * 1000);
      case 'mois':
        return startOfMonth(maintenant);
      case 'trimestre':
        return subMonths(maintenant, 3);
      case 'annee':
        return subMonths(maintenant, 12);
      default:
        return startOfMonth(maintenant);
    }
  };

  const calculerStatistiquesTuteur = (sessions: any[], evaluations: any[]) => {
    const sessionsTerminees = sessions.filter((s: any) => s.statut === 'terminee');
    const elevesUniques = new Set(sessionsTerminees.map((s: any) => s.eleve_id)).size;
    
    const heuresEnseignees = sessionsTerminees.reduce((total, s: any) => {
      return total + (s.duree_minutes || 60) / 60;
    }, 0);

    const evaluationsTuteur = evaluations.filter((e: any) => 
      sessionsTerminees.some((s: any) => s.id === e.session_id)
    );

    const evaluationMoyenne = evaluationsTuteur.length > 0
      ? evaluationsTuteur.reduce((sum: number, e: any) => sum + (parseFloat(e.note_globale) || 0), 0) / evaluationsTuteur.length / 2 // Convertir de /10 à /5
      : 0;

    const tauxCompletion = sessions.length > 0
      ? Math.round((sessionsTerminees.length / sessions.length) * 100)
      : 0;

    const revenusTotal = sessionsTerminees.reduce((sum: number, s: any) => sum + (parseFloat(s.prix) || 0), 0);
    const revenusMoyenSession = sessionsTerminees.length > 0
      ? Math.round(revenusTotal / sessionsTerminees.length)
      : 0;

    const satisfactionEleves = evaluationMoyenne > 0
      ? Math.round((evaluationMoyenne / 5) * 100)
      : 0;

    setStatistiquesTuteur({
      sessionsTotal: sessionsTerminees.length,
      heuresEnseignees: Math.round(heuresEnseignees * 10) / 10,
      elevesUniques,
      evaluationMoyenne: Math.round(evaluationMoyenne * 10) / 10,
      tauxCompletion,
      revenusMoyenSession,
      croissanceEleves: 0, // À calculer avec données historiques
      satisfactionEleves
    });
  };

  const calculerStatistiquesEleve = (sessions: any[], evaluations: any[]) => {
    const sessionsTerminees = sessions.filter((s: any) => s.statut === 'terminee');
    
    const heuresApprentissage = sessionsTerminees.reduce((total, s: any) => {
      return total + (s.duree_minutes || 60) / 60;
    }, 0);

    const matieresUniques = new Set(
      sessionsTerminees.map((s: any) => s.cours?.matiere?.nom || 'Autre').filter(Boolean)
    ).size;

    const evaluationsEleve = evaluations.filter((e: any) =>
      sessionsTerminees.some((s: any) => s.id === e.session_id)
    );

    const evaluationMoyenneDonnee = evaluationsEleve.length > 0
      ? evaluationsEleve.reduce((sum: number, e: any) => sum + (parseFloat(e.note_globale) || 0), 0) / evaluationsEleve.length / 2
      : 0;

    const tempsEtudeMoyen = sessionsTerminees.length > 0
      ? Math.round((heuresApprentissage / sessionsTerminees.length) * 10) / 10
      : 0;

    setStatistiquesEleve({
      sessionsTotal: sessionsTerminees.length,
      heuresApprentissage: Math.round(heuresApprentissage * 10) / 10,
      matieresSuivies: matieresUniques,
      progressionMoyenne: 0, // À calculer avec données historiques
      objectifsAtteints: 0, // À implémenter avec système d'objectifs
      evaluationMoyenneDonnee: Math.round(evaluationMoyenneDonnee * 10) / 10,
      tempsEtudeMoyen,
      ameliorationNotes: 0 // À calculer avec données historiques
    });
  };

  const calculerGraphiquesTuteur = (sessions: any[], evaluations: any[]) => {
    // Calculer les données par mois
    const maintenant = new Date();
    const sixDerniersMois = eachMonthOfInterval({
      start: subMonths(maintenant, 5),
      end: maintenant
    });

    const performanceParMois = sixDerniersMois.map(mois => {
      const sessionsMois = sessions.filter((s: any) => {
        const dateSession = new Date(s.date_heure_debut || s.created_at);
        return dateSession.getMonth() === mois.getMonth() && 
               dateSession.getFullYear() === mois.getFullYear();
      });

      const sessionsTermineesMois = sessionsMois.filter((s: any) => s.statut === 'terminee');
      const evaluationsMois = evaluations.filter((e: any) =>
        sessionsTermineesMois.some((s: any) => s.id === e.session_id)
      );

      const satisfactionMois = evaluationsMois.length > 0
        ? evaluationsMois.reduce((sum: number, e: any) => sum + (parseFloat(e.note_globale) || 0), 0) / evaluationsMois.length / 2
        : 0;

      const revenusMois = sessionsTermineesMois.reduce((sum: number, s: any) => sum + (parseFloat(s.prix) || 0), 0);

      return {
        mois: format(mois, 'MMM', { locale: fr }),
        sessions: sessionsTermineesMois.length,
        satisfaction: Math.round(satisfactionMois * 10) / 10,
        revenus: Math.round(revenusMois)
      };
    });

    // Répartition par matières
    const repartitionMatieres: { [key: string]: number } = {};
    sessions.forEach((s: any) => {
      const matiere = s.cours?.matiere?.nom || 'Autre';
      repartitionMatieres[matiere] = (repartitionMatieres[matiere] || 0) + 1;
    });

    const repartitionMatieresArray = Object.entries(repartitionMatieres)
      .map(([nom, sessions]) => ({
        nom,
        sessions: sessions as number,
        couleur: obtenirCouleurMatiere(nom)
      }))
      .sort((a, b) => b.sessions - a.sessions)
      .slice(0, 5);

    // Compétences du tuteur
    const competencesTuteur = [
      { competence: 'Pédagogie', note: calculerNoteCompetence(evaluations, 'critere_pedagogie') },
      { competence: 'Clarté', note: calculerNoteCompetence(evaluations, 'critere_clarte') },
      { competence: 'Patience', note: calculerNoteCompetence(evaluations, 'critere_patience') },
      { competence: 'Ponctualité', note: calculerNoteCompetence(evaluations, 'critere_ponctualite') },
      { competence: 'Préparation', note: 0 }, // Non disponible dans les évaluations actuelles
      { competence: 'Interaction', note: 0 } // Non disponible dans les évaluations actuelles
    ];

    setDonneesGraphiques({
      performanceParMois,
      repartitionMatieres: repartitionMatieresArray,
      competencesTuteur,
      progressionEleve: []
    });
  };

  const calculerGraphiquesEleve = (sessions: any[], evaluations: any[]) => {
    // Calculer les données par mois
    const maintenant = new Date();
    const sixDerniersMois = eachMonthOfInterval({
      start: subMonths(maintenant, 5),
      end: maintenant
    });

    const performanceParMois = sixDerniersMois.map(mois => {
      const sessionsMois = sessions.filter((s: any) => {
        const dateSession = new Date(s.date_heure_debut || s.created_at);
        return dateSession.getMonth() === mois.getMonth() && 
               dateSession.getFullYear() === mois.getFullYear();
      });

      return {
        mois: format(mois, 'MMM', { locale: fr }),
        sessions: sessionsMois.length,
        satisfaction: 0 // Non disponible pour les élèves
      };
    });

    // Répartition par matières
    const repartitionMatieres: { [key: string]: number } = {};
    sessions.forEach((s: any) => {
      const matiere = s.cours?.matiere?.nom || 'Autre';
      repartitionMatieres[matiere] = (repartitionMatieres[matiere] || 0) + 1;
    });

    const repartitionMatieresArray = Object.entries(repartitionMatieres)
      .map(([nom, sessions]) => ({
        nom,
        sessions: sessions as number,
        couleur: obtenirCouleurMatiere(nom)
      }))
      .sort((a, b) => b.sessions - a.sessions)
      .slice(0, 5);

    setDonneesGraphiques({
      performanceParMois,
      repartitionMatieres: repartitionMatieresArray,
      competencesTuteur: [],
      progressionEleve: [] // À implémenter avec données historiques
    });
  };

  const calculerNoteCompetence = (evaluations: any[], critere: string): number => {
    const evaluationsAvecCritere = evaluations.filter((e: any) => e[critere]);
    if (evaluationsAvecCritere.length === 0) return 0;
    
    const moyenne = evaluationsAvecCritere.reduce((sum: number, e: any) => {
      return sum + (parseInt(e[critere]) || 0);
    }, 0) / evaluationsAvecCritere.length;

    return Math.round(moyenne * 10) / 10;
  };

  const obtenirCouleurMatiere = (matiere: string): string => {
    const couleurs: { [key: string]: string } = {
      'Mathématiques': '#3B82F6',
      'Physique': '#8B5CF6',
      'Chimie': '#10B981',
      'Français': '#F59E0B',
      'Anglais': '#EF4444',
      'Autre': '#6B7280'
    };
    return couleurs[matiere] || couleurs['Autre'];
  };

  const CarteStatistique = ({ titre, valeur, icone: Icone, couleur, changement, unite = '', description }: any) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-full ${
          couleur === 'text-blue-600' ? 'bg-blue-50' : 
          couleur === 'text-green-600' ? 'bg-green-50' : 
          couleur === 'text-orange-600' ? 'bg-orange-50' : 
          couleur === 'text-purple-600' ? 'bg-purple-50' : 'bg-gray-50'
        }`}>
          <Icone size={24} className={couleur} />
        </div>
        {changement && (
          <span className={`text-xs px-2 py-1 rounded-full ${
            changement > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
          }`}>
            {changement > 0 ? '+' : ''}{changement}%
          </span>
        )}
      </div>
      
      <div>
        <p className="text-sm font-medium text-gray-600 mb-1">{titre}</p>
        <p className={`text-2xl font-bold ${couleur} mb-1`}>
          {typeof valeur === 'number' && valeur > 1000 
            ? `${(valeur / 1000).toFixed(1)}k` 
            : valeur}{unite}
        </p>
        {description && (
          <p className="text-xs text-gray-500">{description}</p>
        )}
      </div>
    </div>
  );

  if (chargement) {
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-center py-12">
            <div className="flex flex-col items-center space-y-4">
              <Loader2 className="animate-spin text-purple-600" size={48} />
              <p className="text-gray-600">Chargement des statistiques...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (erreur) {
    return (
      <div className="space-y-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <p className="text-red-800">{erreur}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center">
              <BarChart3 className="mr-3 text-purple-600" size={28} />
              Statistiques et Analytics
            </h2>
            <p className="text-gray-600 mt-1">
              {utilisateurConnecte?.role === 'tuteur' 
                ? 'Analysez vos performances d\'enseignement'
                : 'Suivez votre progression d\'apprentissage'
              }
            </p>
          </div>
          
          <select
            value={periodeSelectionnee}
            onChange={(e) => setPeriodeSelectionnee(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            disabled={chargement}
          >
            <option value="semaine">Cette semaine</option>
            <option value="mois">Ce mois</option>
            <option value="trimestre">Ce trimestre</option>
            <option value="annee">Cette année</option>
          </select>
        </div>
      </div>

      {/* Statistiques principales */}
      {utilisateurConnecte?.role === 'tuteur' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <CarteStatistique
            titre="Sessions Données"
            valeur={statistiquesTuteur.sessionsTotal}
            icone={Calendar}
            couleur="text-blue-600"
            changement={12.5}
            description="Sessions complétées"
          />
          <CarteStatistique
            titre="Heures Enseignées"
            valeur={statistiquesTuteur.heuresEnseignees}
            icone={Clock}
            couleur="text-green-600"
            changement={8.3}
            unite="h"
            description="Temps total d'enseignement"
          />
          <CarteStatistique
            titre="Élèves Uniques"
            valeur={statistiquesTuteur.elevesUniques}
            icone={Users}
            couleur="text-orange-600"
            changement={statistiquesTuteur.croissanceEleves}
            description="Élèves différents"
          />
          <CarteStatistique
            titre="Évaluation Moyenne"
            valeur={statistiquesTuteur.evaluationMoyenne}
            icone={Star}
            couleur="text-purple-600"
            unite="/5"
            description="Note moyenne des élèves"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <CarteStatistique
            titre="Sessions Suivies"
            valeur={statistiquesEleve.sessionsTotal}
            icone={Calendar}
            couleur="text-blue-600"
            changement={15.2}
            description="Sessions complétées"
          />
          <CarteStatistique
            titre="Heures d'Apprentissage"
            valeur={statistiquesEleve.heuresApprentissage}
            icone={Clock}
            couleur="text-green-600"
            changement={22.1}
            unite="h"
            description="Temps total d'étude"
          />
          <CarteStatistique
            titre="Progression Moyenne"
            valeur={statistiquesEleve.progressionMoyenne}
            icone={TrendingUp}
            couleur="text-orange-600"
            changement={statistiquesEleve.ameliorationNotes}
            unite="%"
            description="Amélioration globale"
          />
          <CarteStatistique
            titre="Objectifs Atteints"
            valeur={statistiquesEleve.objectifsAtteints}
            icone={Target}
            couleur="text-purple-600"
            changement={18.7}
            description="Objectifs réalisés"
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Graphique de performance */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {utilisateurConnecte?.role === 'tuteur' ? 'Performance par Mois' : 'Progression par Mois'}
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={donneesGraphiques.performanceParMois.length > 0 ? donneesGraphiques.performanceParMois : [{ mois: 'Aucune donnée', sessions: 0, satisfaction: 0 }]}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="mois" />
              <YAxis />
              <Tooltip />
              <Line 
                type="monotone" 
                dataKey="sessions" 
                stroke="#3B82F6" 
                strokeWidth={3}
                name="Sessions"
              />
              <Line 
                type="monotone" 
                dataKey="satisfaction" 
                stroke="#10B981" 
                strokeWidth={3}
                name="Satisfaction"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Répartition par matières */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Répartition par Matières
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={donneesGraphiques.repartitionMatieres.length > 0 ? donneesGraphiques.repartitionMatieres : [{ nom: 'Aucune donnée', sessions: 0 }]}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="nom" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="sessions" fill="#8B5CF6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {utilisateurConnecte?.role === 'tuteur' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Radar des compétences */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Évaluation des Compétences
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={donneesGraphiques.competencesTuteur.length > 0 ? donneesGraphiques.competencesTuteur : [{ competence: 'Aucune donnée', note: 0 }]}>
                <PolarGrid />
                <PolarAngleAxis dataKey="competence" />
                <PolarRadiusAxis angle={90} domain={[0, 5]} />
                <Radar
                  name="Note"
                  dataKey="note"
                  stroke="#8B5CF6"
                  fill="#8B5CF6"
                  fillOpacity={0.3}
                />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Métriques avancées */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Métriques Avancées
            </h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                <div>
                  <p className="font-medium text-blue-900">Taux de Complétion</p>
                  <p className="text-sm text-blue-700">Sessions terminées avec succès</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-blue-600">{statistiquesTuteur.tauxCompletion}%</p>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                <div>
                  <p className="font-medium text-green-900">Revenus Moyen/Session</p>
                  <p className="text-sm text-green-700">Revenus par session</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-green-600">
                    {statistiquesTuteur.revenusMoyenSession.toLocaleString()} CFA
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-orange-50 rounded-lg">
                <div>
                  <p className="font-medium text-orange-900">Satisfaction Élèves</p>
                  <p className="text-sm text-orange-700">Pourcentage de satisfaction</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-orange-600">{statistiquesTuteur.satisfactionEleves}%</p>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
                <div>
                  <p className="font-medium text-purple-900">Croissance Élèves</p>
                  <p className="text-sm text-purple-700">Nouveaux élèves ce mois</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-purple-600">+{statistiquesTuteur.croissanceEleves}%</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Progression par matière */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Progression par Matière
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={donneesGraphiques.progressionEleve}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="matiere" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="debut" fill="#E5E7EB" name="Niveau initial" />
                <Bar dataKey="actuel" fill="#10B981" name="Niveau actuel" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Objectifs et réalisations */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Objectifs et Réalisations
            </h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Award className="text-green-600" size={24} />
                  <div>
                    <p className="font-medium text-green-900">Objectifs Atteints</p>
                    <p className="text-sm text-green-700">Ce mois</p>
                  </div>
                </div>
                <p className="text-2xl font-bold text-green-600">{statistiquesEleve.objectifsAtteints}</p>
              </div>

              <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Clock className="text-blue-600" size={24} />
                  <div>
                    <p className="font-medium text-blue-900">Temps d'Étude Moyen</p>
                    <p className="text-sm text-blue-700">Par session</p>
                  </div>
                </div>
                <p className="text-2xl font-bold text-blue-600">{statistiquesEleve.tempsEtudeMoyen}h</p>
              </div>

              <div className="flex items-center justify-between p-4 bg-orange-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <TrendingUp className="text-orange-600" size={24} />
                  <div>
                    <p className="font-medium text-orange-900">Amélioration Notes</p>
                    <p className="text-sm text-orange-700">Progression générale</p>
                  </div>
                </div>
                <p className="text-2xl font-bold text-orange-600">+{statistiquesEleve.ameliorationNotes}%</p>
              </div>

              <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Star className="text-purple-600" size={24} />
                  <div>
                    <p className="font-medium text-purple-900">Évaluation Donnée</p>
                    <p className="text-sm text-purple-700">Note moyenne aux tuteurs</p>
                  </div>
                </div>
                <p className="text-2xl font-bold text-purple-600">{statistiquesEleve.evaluationMoyenneDonnee}/5</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recommandations */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Recommandations Personnalisées
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {utilisateurConnecte?.role === 'tuteur' ? (
            <>
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-medium text-blue-900 mb-2">Optimiser les Créneaux</h4>
                <p className="text-sm text-blue-700">
                  Vos sessions du mardi sont les plus demandées. Considérez ajouter plus de créneaux.
                </p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <h4 className="font-medium text-green-900 mb-2">Diversifier les Matières</h4>
                <p className="text-sm text-green-700">
                  La demande en chimie augmente. Envisagez d'ajouter cette matière à vos spécialités.
                </p>
              </div>
              <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                <h4 className="font-medium text-orange-900 mb-2">Améliorer la Ponctualité</h4>
                <p className="text-sm text-orange-700">
                  Votre note en ponctualité peut être améliorée. Arrivez 5 minutes avant chaque session.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-medium text-blue-900 mb-2">Réviser les Mathématiques</h4>
                <p className="text-sm text-blue-700">
                  Votre progression en mathématiques ralentit. Planifiez des sessions supplémentaires.
                </p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <h4 className="font-medium text-green-900 mb-2">Excellent en Français</h4>
                <p className="text-sm text-green-700">
                  Vos progrès en français sont remarquables. Continuez sur cette lancée !
                </p>
              </div>
              <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                <h4 className="font-medium text-orange-900 mb-2">Planifier Plus de Sessions</h4>
                <p className="text-sm text-orange-700">
                  Augmentez votre fréquence de sessions pour maintenir votre rythme d'apprentissage.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default TableauBordAnalytique;