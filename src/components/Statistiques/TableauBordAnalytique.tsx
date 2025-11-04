import React, { useState } from 'react';
import { BarChart3, TrendingUp, Users, Clock, Star, Calendar, Target, Award } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';

const TableauBordAnalytique: React.FC = () => {
  const { utilisateurConnecte } = utiliserAuthentification();
  const [periodeSelectionnee, setPeriodeSelectionnee] = useState('mois');

  // Données simulées pour tuteur
  const statistiquesTuteur = {
    sessionsTotal: 156,
    heuresEnseignees: 234,
    elevesUniques: 28,
    evaluationMoyenne: 4.8,
    tauxCompletion: 94,
    revenusMoyenSession: 7500,
    croissanceEleves: 15.3,
    satisfactionEleves: 96
  };

  // Données simulées pour élève
  const statistiquesEleve = {
    sessionsTotal: 45,
    heuresApprentissage: 67.5,
    matieresSuivies: 4,
    progressionMoyenne: 78,
    objectifsAtteints: 12,
    evaluationMoyenneDonnee: 4.6,
    tempsEtudeMoyen: 2.5,
    ameliorationNotes: 23
  };

  const [donneesGraphiques] = useState({
    performanceParMois: [
      { mois: 'Sep', sessions: 12, satisfaction: 4.6, revenus: 90000 },
      { mois: 'Oct', sessions: 15, satisfaction: 4.7, revenus: 112500 },
      { mois: 'Nov', sessions: 18, satisfaction: 4.8, revenus: 135000 },
      { mois: 'Déc', sessions: 22, satisfaction: 4.9, revenus: 165000 },
      { mois: 'Jan', sessions: 25, satisfaction: 4.8, revenus: 187500 }
    ],
    repartitionMatieres: [
      { nom: 'Mathématiques', sessions: 45, couleur: '#3B82F6' },
      { nom: 'Physique', sessions: 32, couleur: '#8B5CF6' },
      { nom: 'Chimie', sessions: 28, couleur: '#10B981' },
      { nom: 'Français', sessions: 25, couleur: '#F59E0B' },
      { nom: 'Anglais', sessions: 18, couleur: '#EF4444' }
    ],
    competencesTuteur: [
      { competence: 'Pédagogie', note: 4.8 },
      { competence: 'Clarté', note: 4.7 },
      { competence: 'Patience', note: 4.9 },
      { competence: 'Ponctualité', note: 4.6 },
      { competence: 'Préparation', note: 4.8 },
      { competence: 'Interaction', note: 4.7 }
    ],
    progressionEleve: [
      { matiere: 'Mathématiques', debut: 65, actuel: 82 },
      { matiere: 'Physique', debut: 58, actuel: 75 },
      { matiere: 'Chimie', debut: 70, actuel: 85 },
      { matiere: 'Français', debut: 72, actuel: 88 }
    ]
  });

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
            <LineChart data={donneesGraphiques.performanceParMois}>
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
            <BarChart data={donneesGraphiques.repartitionMatieres}>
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
              <RadarChart data={donneesGraphiques.competencesTuteur}>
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