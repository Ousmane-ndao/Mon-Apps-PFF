import React, { useState, useEffect } from 'react';
import { DollarSign, TrendingUp, TrendingDown, Calendar, Download, Filter, CreditCard, Wallet, PieChart, Loader2 } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart as RechartsPieChart, Cell, Pie } from 'recharts';
import { utiliserAuthentification } from '../../contexts/ContexteAuthentification';
import { paiementsAPI, sessionsAPI } from '../../lib/api';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { fr } from 'date-fns/locale';

interface Transaction {
  id: string;
  type: 'revenus' | 'paiement' | 'commission' | 'remboursement';
  montant: number;
  description: string;
  date: Date;
  statut: 'valide' | 'en_attente' | 'echec';
  methode: 'stripe' | 'paypal' | 'mobile_money' | 'virement' | 'autre';
}

interface Abonnement {
  id: string;
  type: 'basique' | 'premium' | 'illimite';
  prix: number;
  dateDebut: Date;
  dateFin: Date;
  actif: boolean;
  sessionsIncluses: number;
  sessionsUtilisees: number;
}

const GestionFinanciere: React.FC = () => {
  const { utilisateurConnecte } = utiliserAuthentification();
  const [periodeSelectionnee, setPeriodeSelectionnee] = useState('mois');
  const [filtreType, setFiltreType] = useState('tous');
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [statistiquesTuteur, setStatistiquesTuteur] = useState({
    revenusMois: 0,
    revenusTotal: 0,
    sessionsPayees: 0,
    tauxCommission: 20, // Corrigé: 20% au lieu de 15%
    soldeDisponible: 0,
    prochainVirement: new Date()
  });
  const [statistiquesEleve, setStatistiquesEleve] = useState({
    depensesMois: 0,
    depensesTotal: 0,
    sessionsAchetees: 0,
    abonnementActuel: '',
    prochainRenouvellement: new Date()
  });
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [donneesGraphiques, setDonneesGraphiques] = useState({
    revenusParMois: [],
    repartitionDepenses: []
  });

  useEffect(() => {
    chargerDonnees();
  }, [periodeSelectionnee, utilisateurConnecte]);

  const chargerDonnees = async () => {
    try {
      setChargement(true);
      setErreur(null);

      // Charger les paiements
      const responsePaiements = await paiementsAPI.list({});
      const paiementsRecus = responsePaiements.paiements?.data || responsePaiements.paiements || [];

      // Charger les sessions pour calculer les revenus
      const responseSessions = await sessionsAPI.list({});
      const sessionsRecues = responseSessions.sessions?.data || responseSessions.sessions || [];

      if (utilisateurConnecte?.role === 'tuteur') {
        // Calculer les statistiques pour tuteur
        const sessionsTerminees = sessionsRecues.filter((s: any) => 
          s.statut === 'terminee' && s.tuteur?.user?.id === utilisateurConnecte.id
        );

        const sessionsMois = sessionsTerminees.filter((s: any) => {
          const dateSession = new Date(s.date_heure_debut);
          const maintenant = new Date();
          return dateSession.getMonth() === maintenant.getMonth() && 
                 dateSession.getFullYear() === maintenant.getFullYear();
        });

        const revenusMois = sessionsMois.reduce((sum: number, s: any) => {
          const prix = parseFloat(s.prix) || 0;
          return sum + prix;
        }, 0);
        const revenusTotal = sessionsTerminees.reduce((sum: number, s: any) => {
          const prix = parseFloat(s.prix) || 0;
          return sum + prix;
        }, 0);
        const commissionMois = revenusMois * 0.20; // Corrigé: 20% au lieu de 15%
        const commissionTotal = revenusTotal * 0.20; // Corrigé: 20% au lieu de 15%

        const soldeDisponible = revenusMois - commissionMois;
        
        setStatistiquesTuteur({
          revenusMois: isNaN(revenusMois) ? 0 : Math.round(revenusMois * 100) / 100,
          revenusTotal: isNaN(revenusTotal) ? 0 : Math.round(revenusTotal * 100) / 100,
          sessionsPayees: sessionsMois.length || 0,
          tauxCommission: 20, // Corrigé: 20% au lieu de 15%
          soldeDisponible: isNaN(soldeDisponible) ? 0 : Math.round(soldeDisponible * 100) / 100,
          prochainVirement: new Date(new Date().getFullYear(), new Date().getMonth(), 25)
        });

        // Calculer les revenus par mois pour le graphique
        const revenusParMois: any[] = [];
        for (let i = 3; i >= 0; i--) {
          const mois = subMonths(new Date(), i);
          const sessionsMoisData = sessionsTerminees.filter((s: any) => {
            const dateSession = new Date(s.date_heure_debut);
            return dateSession.getMonth() === mois.getMonth() && 
                   dateSession.getFullYear() === mois.getFullYear();
          });
          const revenus = sessionsMoisData.reduce((sum: number, s: any) => sum + (s.prix || 0), 0);
          revenusParMois.push({
            mois: format(mois, 'MMM', { locale: fr }),
            revenus: revenus,
            depenses: 0
          });
        }
        setDonneesGraphiques(prev => ({ ...prev, revenusParMois }));

        // Transformer les paiements en transactions
        const transactionsAdaptees: Transaction[] = paiementsRecus.map((p: any) => ({
          id: p.id.toString(),
          type: p.type_paiement === 'session' ? 'revenus' : 'paiement',
          montant: p.statut === 'reussie' ? p.montant : -p.montant,
          description: p.description || `Paiement ${p.type_paiement}`,
          date: new Date(p.created_at),
          statut: p.statut === 'reussie' ? 'valide' : p.statut === 'en_cours' ? 'en_attente' : 'echec',
          methode: p.methode_paiement || 'autre'
        }));

        // Ajouter les commissions comme transactions
        const transactionsAvecCommission: Transaction[] = [];
        sessionsMois.forEach((s: any) => {
          const prix = parseFloat(s.prix) || 0;
          const nomEleve = s.eleve?.user ? `${s.eleve.user.prenom || ''} ${s.eleve.user.nom || ''}`.trim() : 'Élève';
          const matiere = s.cours?.matiere?.nom || 'Session';
          
          transactionsAvecCommission.push({
            id: `session-${s.id}`,
            type: 'revenus',
            montant: prix,
            description: `Session ${matiere} - ${nomEleve}`,
            date: new Date(s.date_heure_debut),
            statut: 'valide',
            methode: 'stripe'
          });
          transactionsAvecCommission.push({
            id: `commission-${s.id}`,
            type: 'commission',
            montant: Math.round(-prix * 0.20 * 100) / 100,
            description: 'Commission plateforme (20%)',
            date: new Date(s.date_heure_debut),
            statut: 'valide',
            methode: 'stripe'
          });
        });
        transactionsAvecCommission.sort((a, b) => b.date.getTime() - a.date.getTime());
        setTransactions(transactionsAvecCommission.slice(0, 50)); // Limiter à 50 dernières

      } else {
        // Calculer les statistiques pour élève
        // Les paiements sont déjà filtrés par l'API pour l'utilisateur connecté
        const paiementsEleve = paiementsRecus.filter((p: any) => {
          // Vérifier que le paiement appartient à l'utilisateur connecté
          // L'API devrait déjà filtrer, mais on double-vérifie
          return p.user_id === utilisateurConnecte?.id || p.user?.id === utilisateurConnecte?.id;
        });

        const paiementsMois = paiementsEleve.filter((p: any) => {
          const datePaiement = new Date(p.created_at);
          const maintenant = new Date();
          return datePaiement.getMonth() === maintenant.getMonth() && 
                 datePaiement.getFullYear() === maintenant.getFullYear();
        });

        const depensesMois = paiementsMois
          .filter((p: any) => p.statut === 'reussie')
          .reduce((sum: number, p: any) => {
            const montant = parseFloat(p.montant) || 0;
            return sum + (isNaN(montant) ? 0 : montant);
          }, 0);
        
        const depensesTotal = paiementsEleve
          .filter((p: any) => p.statut === 'reussie')
          .reduce((sum: number, p: any) => {
            const montant = parseFloat(p.montant) || 0;
            return sum + (isNaN(montant) ? 0 : montant);
          }, 0);

        // Compter les sessions achetées (paiements de type 'session' réussis)
        const sessionsAchetees = paiementsEleve.filter((p: any) => 
          p.type_paiement === 'session' && p.statut === 'reussie'
        ).length;

        setStatistiquesEleve({
          depensesMois: isNaN(depensesMois) ? 0 : Math.max(0, depensesMois),
          depensesTotal: isNaN(depensesTotal) ? 0 : Math.max(0, depensesTotal),
          sessionsAchetees: sessionsAchetees || 0,
          abonnementActuel: 'premium',
          prochainRenouvellement: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 15)
        });

        // Calculer les dépenses par mois pour le graphique
        const revenusParMois: any[] = [];
        for (let i = 3; i >= 0; i--) {
          const mois = subMonths(new Date(), i);
          const paiementsMoisData = paiementsEleve.filter((p: any) => {
            const datePaiement = new Date(p.created_at);
            return datePaiement.getMonth() === mois.getMonth() && 
                   datePaiement.getFullYear() === mois.getFullYear() &&
                   p.statut === 'reussie';
          });
          const depenses = paiementsMoisData.reduce((sum: number, p: any) => {
            const montant = parseFloat(p.montant) || 0;
            return sum + (isNaN(montant) ? 0 : montant);
          }, 0);
          revenusParMois.push({
            mois: format(mois, 'MMM', { locale: fr }),
            revenus: 0,
            depenses: isNaN(depenses) ? 0 : Math.max(0, depenses)
          });
        }
        setDonneesGraphiques(prev => ({ ...prev, revenusParMois }));

        // Transformer les paiements en transactions avec des descriptions améliorées
        const transactionsAdaptees: Transaction[] = paiementsEleve.map((p: any) => {
          // Créer une description plus détaillée
          let description = p.description;
          if (!description || description.trim() === '') {
            if (p.type_paiement === 'session') {
              // Utiliser les informations de la réservation si disponibles (chargées depuis le backend)
              if (p.reservation) {
                const reservation = p.reservation;
                const coursTitre = reservation.cours?.titre || reservation.coursNom || 'Session';
                const matiere = reservation.cours?.matiere?.nom || reservation.matiereNom || 'Matière';
                const tuteurNom = reservation.tuteur?.user 
                  ? `${reservation.tuteur.user.prenom || ''} ${reservation.tuteur.user.nom || ''}`.trim()
                  : reservation.tuteurNom || 'Tuteur';
                description = `Paiement session - ${coursTitre} (${matiere}) - ${tuteurNom}`;
              } else {
                description = `Paiement session${p.reference_id ? ` #${p.reference_id}` : ''}`;
              }
            } else if (p.type_paiement === 'abonnement') {
              description = `Abonnement ${p.reference_id || 'premium'}`;
            } else {
              description = `Paiement ${p.type_paiement || 'divers'}`;
            }
          }

          // Mapper les méthodes de paiement
          let methode = p.methode_paiement || 'autre';
          if (methode === 'orange_money') {
            methode = 'mobile_money';
          } else if (methode === 'wave') {
            methode = 'mobile_money';
          } else if (methode === 'stripe' || methode === 'carte_bancaire') {
            methode = 'stripe';
          }

          // S'assurer que le montant est un nombre valide
          const montant = parseFloat(p.montant) || 0;
          const montantFinal = isNaN(montant) ? 0 : montant;

          return {
            id: p.id.toString(),
            type: p.type_paiement === 'abonnement' ? 'paiement' : 'paiement',
            montant: -montantFinal, // Négatif car c'est une dépense pour l'élève
            description: description,
            date: new Date(p.created_at || p.date_transaction || new Date()),
            statut: p.statut === 'reussie' ? 'valide' : p.statut === 'en_cours' || p.statut === 'en_attente' ? 'en_attente' : 'echec',
            methode: methode as any
          };
        });
        transactionsAdaptees.sort((a, b) => b.date.getTime() - a.date.getTime());
        setTransactions(transactionsAdaptees);

        // Calculer la répartition des dépenses pour le graphique en camembert
        // Grouper par type de paiement ou par matière si disponible
        const repartitionDepenses: any[] = [];
        if (paiementsEleve.length > 0) {
          const paiementsReussis = paiementsEleve.filter((p: any) => p.statut === 'reussie');
          
          // Grouper par type de paiement
          const parType: Record<string, number> = {};
          paiementsReussis.forEach((p: any) => {
            const type = p.type_paiement || 'autre';
            const montant = parseFloat(p.montant) || 0;
            if (!isNaN(montant) && montant > 0) {
              parType[type] = (parType[type] || 0) + montant;
            }
          });

          const totalDepenses = Object.values(parType).reduce((sum: number, val: any) => sum + (parseFloat(val) || 0), 0);
          
          if (totalDepenses > 0) {
            const couleurs = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];
            let couleurIndex = 0;
            
            Object.entries(parType).forEach(([type, montant]) => {
              const pourcentage = Math.round((montant / totalDepenses) * 100);
              repartitionDepenses.push({
                nom: type === 'session' ? 'Sessions' : type === 'abonnement' ? 'Abonnements' : 'Autres',
                valeur: pourcentage,
                montant: montant,
                couleur: couleurs[couleurIndex % couleurs.length]
              });
              couleurIndex++;
            });
          }
        }
        
        setDonneesGraphiques(prev => ({ ...prev, repartitionDepenses }));
      }

    } catch (error: any) {
      console.error('Erreur lors du chargement des données financières:', error);
      setErreur(error.message || 'Erreur lors du chargement des données');
    } finally {
      setChargement(false);
    }
  };


  const abonnements = [
    {
      type: 'basique',
      nom: 'Basique',
      prix: 15000,
      sessions: 4,
      avantages: ['4 sessions par mois', 'Support email', 'Accès aux ressources de base']
    },
    {
      type: 'premium',
      nom: 'Premium',
      prix: 25000,
      sessions: 8,
      avantages: ['8 sessions par mois', 'Support prioritaire', 'Accès à toutes les ressources', 'Enregistrement des sessions']
    },
    {
      type: 'illimite',
      nom: 'Illimité',
      prix: 40000,
      sessions: -1,
      avantages: ['Sessions illimitées', 'Support 24/7', 'Accès premium', 'Coaching personnalisé']
    }
  ];

  const obtenirCouleurStatut = (statut: string) => {
    switch (statut) {
      case 'valide': return 'bg-green-100 text-green-800';
      case 'en_attente': return 'bg-yellow-100 text-yellow-800';
      case 'echec': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const obtenirIconeMethode = (methode: string) => {
    switch (methode) {
      case 'stripe':
      case 'carte_bancaire': return <CreditCard size={16} className="text-blue-600" />;
      case 'paypal': return <Wallet size={16} className="text-blue-800" />;
      case 'mobile_money':
      case 'orange_money':
      case 'wave': return <DollarSign size={16} className="text-green-600" />;
      case 'virement': return <Wallet size={16} className="text-indigo-600" />;
      case 'autre': return <DollarSign size={16} className="text-gray-600" />;
      default: return <DollarSign size={16} className="text-gray-600" />;
    }
  };

  const transactionsFiltrees = transactions.filter(t => 
    filtreType === 'tous' || t.type === filtreType
  );

  const formaterMontant = (valeur: any): string => {
    if (valeur === null || valeur === undefined || isNaN(valeur)) {
      return '0';
    }
    if (typeof valeur === 'string') {
      const num = parseFloat(valeur);
      if (isNaN(num)) return valeur;
      return num.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
    }
    return valeur.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  };

  const CarteStatistique = ({ titre, valeur, icone: Icone, couleur, changement, unite = '' }: any) => {
    const valeurFormatee = typeof valeur === 'number' ? formaterMontant(valeur) : (valeur || '0');
    
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-600 truncate">{titre}</p>
            <p className={`text-2xl font-bold ${couleur} break-words`}>
              {valeurFormatee}{unite}
            </p>
            {changement !== undefined && changement !== null && !isNaN(changement) && (
              <p className={`text-xs mt-1 flex items-center ${changement > 0 ? 'text-green-600' : 'text-red-600'}`}>
                {changement > 0 ? <TrendingUp size={12} className="mr-1" /> : <TrendingDown size={12} className="mr-1" />}
                {Math.abs(changement).toFixed(1)}% ce mois
              </p>
            )}
          </div>
          <div className={`p-3 rounded-full flex-shrink-0 ml-4 ${
            couleur === 'text-blue-600' ? 'bg-blue-50' : 
            couleur === 'text-green-600' ? 'bg-green-50' : 
            couleur === 'text-orange-600' ? 'bg-orange-50' : 'bg-purple-50'
          }`}>
            <Icone size={24} className={couleur} />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center">
              <DollarSign className="mr-3 text-green-600" size={28} />
              {utilisateurConnecte?.role === 'tuteur' ? 'Mes Revenus' : 'Mon Abonnement'}
            </h2>
            <p className="text-gray-600 mt-1">
              {utilisateurConnecte?.role === 'tuteur' 
                ? 'Suivez vos revenus et gérez vos paiements'
                : 'Gérez votre abonnement et vos paiements'
              }
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-3">
            <select
              value={periodeSelectionnee}
              onChange={(e) => setPeriodeSelectionnee(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="semaine">Cette semaine</option>
              <option value="mois">Ce mois</option>
              <option value="trimestre">Ce trimestre</option>
              <option value="annee">Cette année</option>
            </select>
            
            {(utilisateurConnecte?.role === 'tuteur' || utilisateurConnecte?.role === 'admin') && (
              <button 
                onClick={() => {
                  if (utilisateurConnecte?.role === 'tuteur' || utilisateurConnecte?.role === 'admin') {
                    paiementsAPI.exportRevenus('csv').then(() => {
                      alert('Export réussi');
                    }).catch((error) => {
                      console.error('Erreur export:', error);
                      alert('Erreur lors de l\'export');
                    });
                  }
                }}
                className="flex items-center justify-center space-x-2 px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm sm:text-base"
              >
                <Download size={18} className="sm:w-5 sm:h-5" />
                <span>Exporter</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Statistiques principales */}
      {utilisateurConnecte?.role === 'tuteur' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <CarteStatistique
            titre="Revenus ce Mois"
            valeur={statistiquesTuteur.revenusMois}
            icone={DollarSign}
            couleur="text-green-600"
            changement={undefined}
            unite=" CFA"
          />
          <CarteStatistique
            titre="Revenus Total"
            valeur={statistiquesTuteur.revenusTotal}
            icone={TrendingUp}
            couleur="text-blue-600"
            unite=" CFA"
          />
          <CarteStatistique
            titre="Sessions Payées"
            valeur={statistiquesTuteur.sessionsPayees}
            icone={Calendar}
            couleur="text-orange-600"
            changement={undefined}
          />
          <CarteStatistique
            titre="Solde Disponible"
            valeur={statistiquesTuteur.soldeDisponible}
            icone={Wallet}
            couleur="text-purple-600"
            unite=" CFA"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <CarteStatistique
            titre="Dépenses ce Mois"
            valeur={statistiquesEleve.depensesMois}
            icone={DollarSign}
            couleur="text-red-600"
            changement={undefined}
            unite=" CFA"
          />
          <CarteStatistique
            titre="Dépenses Total"
            valeur={statistiquesEleve.depensesTotal}
            icone={TrendingDown}
            couleur="text-blue-600"
            unite=" CFA"
          />
          <CarteStatistique
            titre="Sessions Achetées"
            valeur={statistiquesEleve.sessionsAchetees}
            icone={Calendar}
            couleur="text-orange-600"
            changement={undefined}
          />
          <CarteStatistique
            titre="Abonnement"
            valeur="Premium"
            icone={CreditCard}
            couleur="text-purple-600"
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Graphique des revenus/dépenses */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {utilisateurConnecte?.role === 'tuteur' ? 'Évolution des Revenus' : 'Évolution des Dépenses'}
          </h3>
          {donneesGraphiques.revenusParMois && donneesGraphiques.revenusParMois.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={donneesGraphiques.revenusParMois.map(d => ({
                ...d,
                revenus: isNaN(d.revenus) ? 0 : Math.max(0, d.revenus),
                depenses: isNaN(d.depenses) ? 0 : Math.max(0, d.depenses)
              }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="mois" />
                <YAxis />
                <Tooltip 
                  formatter={(value: any) => {
                    const numValue = parseFloat(value) || 0;
                    return [`${isNaN(numValue) ? 0 : numValue.toLocaleString('fr-FR')} CFA`, utilisateurConnecte?.role === 'tuteur' ? 'Revenus' : 'Dépenses'];
                  }} 
                />
                <Line 
                  type="monotone" 
                  dataKey={utilisateurConnecte?.role === 'tuteur' ? 'revenus' : 'depenses'}
                  stroke={utilisateurConnecte?.role === 'tuteur' ? '#10B981' : '#EF4444'}
                  strokeWidth={3}
                  dot={{ fill: utilisateurConnecte?.role === 'tuteur' ? '#10B981' : '#EF4444', strokeWidth: 2, r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px] text-gray-500 text-sm">
              <p>Aucune donnée disponible pour cette période</p>
            </div>
          )}
        </div>

        {/* Répartition des dépenses (pour élèves) ou prochains paiements (pour tuteurs) */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          {utilisateurConnecte?.role === 'eleve' ? (
            <>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Répartition des Dépenses
              </h3>
              {donneesGraphiques.repartitionDepenses && donneesGraphiques.repartitionDepenses.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <RechartsPieChart>
                    <Pie
                      data={donneesGraphiques.repartitionDepenses}
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="valeur"
                      label={({ nom, valeur }) => `${nom}: ${valeur}%`}
                    >
                      {donneesGraphiques.repartitionDepenses.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.couleur} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </RechartsPieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[300px] text-gray-500 text-sm">
                  <p>Aucune donnée de dépenses disponible</p>
                </div>
              )}
            </>
          ) : (
            <>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Informations de Paiement
              </h3>
              <div className="space-y-4">
                <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-green-900">Prochain Virement</p>
                      <p className="text-sm text-green-700">
                        {format(statistiquesTuteur.prochainVirement, 'dd MMMM yyyy', { locale: fr })}
                      </p>
                    </div>
                    <p className="text-lg font-bold text-green-600">
                      {formaterMontant(statistiquesTuteur.soldeDisponible)} CFA
                    </p>
                  </div>
                </div>
                
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-blue-900">Taux de Commission</p>
                      <p className="text-sm text-blue-700">Commission plateforme</p>
                    </div>
                    <p className="text-lg font-bold text-blue-600">
                      {statistiquesTuteur.tauxCommission}%
                    </p>
                  </div>
                </div>
                
                <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-orange-900">Sessions ce Mois</p>
                      <p className="text-sm text-orange-700">Sessions payées</p>
                    </div>
                    <p className="text-lg font-bold text-orange-600">
                      {statistiquesTuteur.sessionsPayees}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Abonnements (pour élèves) */}
      {utilisateurConnecte?.role === 'eleve' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">
            Plans d'Abonnement
          </h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {abonnements.map((abonnement) => (
              <div
                key={abonnement.type}
                className={`border-2 rounded-xl p-6 transition-all hover:shadow-lg ${
                  abonnement.type === 'premium' 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-blue-300'
                }`}
              >
                <div className="text-center mb-6">
                  <h4 className="text-xl font-bold text-gray-900 mb-2">
                    {abonnement.nom}
                  </h4>
                  <div className="text-3xl font-bold text-blue-600 mb-1">
                    {abonnement.prix.toLocaleString()} CFA
                  </div>
                  <p className="text-sm text-gray-600">par mois</p>
                </div>
                
                <ul className="space-y-3 mb-6">
                  {abonnement.avantages.map((avantage, index) => (
                    <li key={index} className="flex items-center text-sm text-gray-600">
                      <div className="w-2 h-2 bg-blue-600 rounded-full mr-3"></div>
                      {avantage}
                    </li>
                  ))}
                </ul>
                
                <button
                  className={`w-full py-3 px-4 rounded-lg font-medium transition-colors ${
                    abonnement.type === 'premium'
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                  }`}
                >
                  {abonnement.type === 'premium' ? 'Abonnement Actuel' : 'Choisir ce Plan'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Historique des transactions */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6 gap-3">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900">
            Historique des Transactions
          </h3>
          
          <div className="flex items-center space-x-2 sm:space-x-3">
            <Filter className="text-gray-400 hidden sm:block" size={20} />
            <select
              value={filtreType}
              onChange={(e) => setFiltreType(e.target.value)}
              className="flex-1 sm:flex-none border border-gray-300 rounded-lg px-3 py-2 text-sm sm:text-base focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="tous">Toutes les transactions</option>
              <option value="revenus">Revenus</option>
              <option value="paiement">Paiements</option>
              <option value="commission">Commissions</option>
              <option value="remboursement">Remboursements</option>
            </select>
          </div>
        </div>
        
        <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
          <table className="w-full min-w-[600px]">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 sm:py-3 px-2 sm:px-4 font-medium text-xs sm:text-sm text-gray-600 whitespace-nowrap">Date</th>
                <th className="text-left py-2 sm:py-3 px-2 sm:px-4 font-medium text-xs sm:text-sm text-gray-600 min-w-[150px] sm:min-w-[200px]">Description</th>
                <th className="text-left py-2 sm:py-3 px-2 sm:px-4 font-medium text-xs sm:text-sm text-gray-600 whitespace-nowrap">Méthode</th>
                <th className="text-left py-2 sm:py-3 px-2 sm:px-4 font-medium text-xs sm:text-sm text-gray-600 whitespace-nowrap">Statut</th>
                <th className="text-right py-2 sm:py-3 px-2 sm:px-4 font-medium text-xs sm:text-sm text-gray-600 whitespace-nowrap">Montant</th>
              </tr>
            </thead>
            <tbody>
              {chargement ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-500 text-sm">
                    <div className="flex items-center justify-center space-x-2">
                      <Loader2 className="animate-spin text-blue-600" size={20} />
                      <span>Chargement des transactions...</span>
                    </div>
                  </td>
                </tr>
              ) : transactionsFiltrees.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <div className="flex flex-col items-center justify-center space-y-3">
                      <CreditCard className="text-gray-400" size={48} />
                      <div>
                        <p className="text-gray-900 font-medium text-sm sm:text-base mb-1">
                          Aucune transaction
                        </p>
                        <p className="text-gray-500 text-xs sm:text-sm">
                          {utilisateurConnecte?.role === 'eleve' 
                            ? 'Vous n\'avez pas encore effectué de paiements. Les transactions apparaîtront ici après avoir payé une réservation.'
                            : 'Aucune transaction trouvée pour cette période.'}
                        </p>
                        {utilisateurConnecte?.role === 'eleve' && (
                          <p className="text-blue-600 text-xs sm:text-sm mt-2">
                            <a href="#reservations" className="underline hover:text-blue-700">
                              Réserver une session pour commencer
                            </a>
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                transactionsFiltrees.map((transaction) => (
                <tr key={transaction.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm text-gray-600 whitespace-nowrap">
                    {format(transaction.date, 'dd/MM/yyyy', { locale: fr })}
                  </td>
                  <td className="py-2 sm:py-3 px-2 sm:px-4 min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-gray-900 truncate max-w-[200px] sm:max-w-xs" title={transaction.description}>
                      {transaction.description}
                    </p>
                  </td>
                  <td className="py-2 sm:py-3 px-2 sm:px-4">
                    <div className="flex items-center space-x-1 sm:space-x-2 min-w-0">
                      <span className="flex-shrink-0">{obtenirIconeMethode(transaction.methode)}</span>
                      <span className="text-xs sm:text-sm text-gray-600 capitalize truncate">
                        {transaction.methode.replace('_', ' ')}
                      </span>
                    </div>
                  </td>
                  <td className="py-2 sm:py-3 px-2 sm:px-4">
                    <span className={`px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-medium whitespace-nowrap ${obtenirCouleurStatut(transaction.statut)}`}>
                      {transaction.statut}
                    </span>
                  </td>
                  <td className="py-2 sm:py-3 px-2 sm:px-4 text-right">
                    <span className={`font-medium whitespace-nowrap text-xs sm:text-sm ${
                      transaction.montant > 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {transaction.montant > 0 ? '+' : ''}{formaterMontant(transaction.montant)} CFA
                    </span>
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default GestionFinanciere;