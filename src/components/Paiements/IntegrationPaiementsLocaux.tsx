import React, { useState, useEffect } from 'react';
import { CreditCard, Smartphone, Wallet, CheckCircle, AlertCircle, Clock, Loader2 } from 'lucide-react';
import { paiementsAPI } from '../../lib/api';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface MethodePaiement {
  id: string;
  nom: string;
  type: 'orange_money' | 'wave' | 'carte';
  icone: React.ReactNode;
  disponible: boolean;
  frais: number;
  delaiTraitement: string;
}

interface Transaction {
  id: string;
  montant: number;
  methode: string;
  statut: 'en_cours' | 'reussie' | 'echec' | 'en_attente';
  dateTransaction: Date;
  reference: string;
  numero_telephone?: string;
}

const IntegrationPaiementsLocaux: React.FC = () => {
  const [montant, setMontant] = useState<number>(0);
  const [methodeSelectionnee, setMethodeSelectionnee] = useState<string>('');
  const [numeroTelephone, setNumeroTelephone] = useState<string>('');
  const [etapeTransaction, setEtapeTransaction] = useState<'selection' | 'confirmation' | 'traitement' | 'resultat'>('selection');
  const [transactionActuelle, setTransactionActuelle] = useState<Transaction | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);

  const methodesPaiement: MethodePaiement[] = [
    {
      id: 'orange_money',
      nom: 'Orange Money',
      type: 'orange_money',
      icone: <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
        <span className="text-white font-bold text-sm">OM</span>
      </div>,
      disponible: true,
      frais: 1.5,
      delaiTraitement: 'Instantané'
    },
    {
      id: 'wave',
      nom: 'Wave',
      type: 'wave',
      icone: <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
        <span className="text-white font-bold text-sm">W</span>
      </div>,
      disponible: true,
      frais: 1.0,
      delaiTraitement: 'Instantané'
    },
    {
      id: 'carte',
      nom: 'Carte Bancaire',
      type: 'carte',
      icone: <CreditCard className="w-8 h-8 text-gray-600" />,
      disponible: true,
      frais: 2.5,
      delaiTraitement: '2-3 minutes'
    }
  ];

  // Charger l'historique des transactions au montage
  useEffect(() => {
    chargerTransactions();
  }, []);

  const chargerTransactions = async () => {
    try {
      setChargement(true);
      setErreur(null);
      const response = await paiementsAPI.list({});
      const paiementsRecus = response.paiements?.data || response.paiements || [];
      
      const transactionsAdaptees: Transaction[] = paiementsRecus.map((p: any) => ({
        id: p.id.toString(),
        montant: parseFloat(p.montant) || 0,
        methode: p.methode_paiement === 'orange_money' ? 'Orange Money' : 
                 p.methode_paiement === 'wave' ? 'Wave' : 
                 p.methode_paiement === 'stripe' ? 'Carte Bancaire' : p.methode_paiement,
        statut: p.statut === 'reussie' ? 'reussie' : 
                p.statut === 'echec' ? 'echec' : 
                p.statut === 'en_cours' ? 'en_cours' : 'en_attente',
        dateTransaction: new Date(p.created_at),
        reference: p.reference_externe || p.transaction_id || `PAY${p.id}`,
        numero_telephone: p.numero_telephone
      }));
      
      setTransactions(transactionsAdaptees);
    } catch (error: any) {
      console.error('Erreur lors du chargement des transactions:', error);
      setErreur('Erreur lors du chargement de l\'historique des paiements');
    } finally {
      setChargement(false);
    }
  };

  const obtenirCouleurStatut = (statut: string) => {
    switch (statut) {
      case 'reussie': return 'bg-green-100 text-green-800';
      case 'en_cours': return 'bg-yellow-100 text-yellow-800';
      case 'echec': return 'bg-red-100 text-red-800';
      case 'en_attente': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const obtenirIconeStatut = (statut: string) => {
    switch (statut) {
      case 'reussie': return <CheckCircle className="text-green-600" size={20} />;
      case 'en_cours': return <Clock className="text-yellow-600" size={20} />;
      case 'echec': return <AlertCircle className="text-red-600" size={20} />;
      case 'en_attente': return <Clock className="text-blue-600" size={20} />;
      default: return <AlertCircle className="text-gray-600" size={20} />;
    }
  };

  const calculerFrais = (montant: number, methode: string) => {
    const methodePaiement = methodesPaiement.find(m => m.id === methode);
    if (!methodePaiement) return 0;
    return Math.round(montant * (methodePaiement.frais / 100));
  };

  const gererPaiement = () => {
    if (!methodeSelectionnee || montant <= 0) return;

    setEtapeTransaction('confirmation');
  };

  const confirmerPaiement = async () => {
    try {
      setEtapeTransaction('traitement');
      setErreur(null);
      setSucces(null);

      // Mapper le type de méthode pour l'API
      const methodePaiementAPI = methodeSelectionnee === 'orange_money' ? 'orange_money' :
                                 methodeSelectionnee === 'wave' ? 'wave' :
                                 methodeSelectionnee === 'carte' ? 'stripe' : methodeSelectionnee;

      // Créer le paiement via l'API
      const response = await paiementsAPI.create({
        type_paiement: 'session', // ou 'abonnement', 'autre'
        reference_id: null, // ID de session ou autre référence
        montant: montant,
        methode_paiement: methodePaiementAPI,
        numero_telephone: (methodeSelectionnee === 'orange_money' || methodeSelectionnee === 'wave') ? numeroTelephone : null
      });

      if (response.success && response.paiement) {
        const paiement = response.paiement;
        const nouvelleTransaction: Transaction = {
          id: paiement.id.toString(),
          montant: parseFloat(paiement.montant) || montant,
          methode: methodesPaiement.find(m => m.id === methodeSelectionnee)?.nom || '',
          statut: paiement.statut === 'reussie' ? 'reussie' : 
                  paiement.statut === 'echec' ? 'echec' : 
                  paiement.statut === 'en_cours' ? 'en_cours' : 'en_attente',
          dateTransaction: new Date(paiement.created_at || new Date()),
          reference: paiement.reference_externe || paiement.transaction_id || `PAY${paiement.id}`,
          numero_telephone: paiement.numero_telephone || numeroTelephone
        };

        setTransactionActuelle(nouvelleTransaction);
        
        // Vérifier le statut périodiquement si en cours
        if (paiement.statut === 'en_cours') {
          verifierStatutPaiement(paiement.id);
        } else {
          setEtapeTransaction('resultat');
          setSucces('Paiement initié avec succès');
          // Recharger l'historique
          chargerTransactions();
        }
      } else {
        throw new Error(response.message || 'Erreur lors de la création du paiement');
      }
    } catch (error: any) {
      console.error('Erreur lors du paiement:', error);
      setErreur(error?.response?.data?.message || error?.message || 'Erreur lors du traitement du paiement');
      setEtapeTransaction('selection');
    }
  };

  const verifierStatutPaiement = async (paiementId: number | string) => {
    try {
      const response = await paiementsAPI.get(paiementId);
      if (response.success && response.paiement) {
        const paiement = response.paiement;
        
        if (transactionActuelle) {
          setTransactionActuelle({
            ...transactionActuelle,
            statut: paiement.statut === 'reussie' ? 'reussie' : 
                    paiement.statut === 'echec' ? 'echec' : 
                    paiement.statut === 'en_cours' ? 'en_cours' : 'en_attente'
          });
        }

        if (paiement.statut === 'reussie' || paiement.statut === 'echec') {
          setEtapeTransaction('resultat');
          setSucces(paiement.statut === 'reussie' ? 'Paiement réussi !' : 'Paiement échoué');
          chargerTransactions();
        } else {
          // Continuer à vérifier si toujours en cours
          setTimeout(() => verifierStatutPaiement(paiementId), 3000);
        }
      }
    } catch (error: any) {
      console.error('Erreur lors de la vérification du statut:', error);
      // En cas d'erreur, passer à l'étape résultat après 10 secondes
      setTimeout(() => {
        setEtapeTransaction('resultat');
        setErreur('Impossible de vérifier le statut du paiement. Veuillez consulter votre historique.');
      }, 10000);
    }
  };

  const reinitialiserTransaction = () => {
    setEtapeTransaction('selection');
    setTransactionActuelle(null);
    setMontant(0);
    setMethodeSelectionnee('');
    setNumeroTelephone('');
    setErreur(null);
    setSucces(null);
    chargerTransactions(); // Recharger l'historique
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center">
              <Wallet className="mr-3 text-green-600" size={28} />
              Paiements Mobiles
            </h2>
            <p className="text-gray-600 mt-1">
              Payez facilement avec Orange Money, Wave ou votre carte bancaire
            </p>
          </div>
        </div>
      </div>

      {/* Messages d'erreur et de succès */}
      {erreur && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle className="text-red-600" size={20} />
            <span className="text-red-800">{erreur}</span>
          </div>
          <button onClick={() => setErreur(null)} className="text-red-600 hover:text-red-800">
            ×
          </button>
        </div>
      )}

      {succes && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle className="text-green-600" size={20} />
            <span className="text-green-800">{succes}</span>
          </div>
          <button onClick={() => setSucces(null)} className="text-green-600 hover:text-green-800">
            ×
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Interface de paiement */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">
            Effectuer un Paiement
          </h3>

          {etapeTransaction === 'selection' && (
            <div className="space-y-6">
              {/* Montant */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Montant (CFA) *
                </label>
                <input
                  type="number"
                  value={montant || ''}
                  onChange={(e) => setMontant(parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-lg"
                  placeholder="Ex: 25000"
                  min="100"
                />
              </div>

              {/* Méthodes de paiement */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Méthode de paiement *
                </label>
                <div className="space-y-3">
                  {methodesPaiement.map((methode) => (
                    <div
                      key={methode.id}
                      className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                        methodeSelectionnee === methode.id
                          ? 'border-green-500 bg-green-50'
                          : 'border-gray-200 hover:border-green-300'
                      } ${!methode.disponible ? 'opacity-50 cursor-not-allowed' : ''}`}
                      onClick={() => methode.disponible && setMethodeSelectionnee(methode.id)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          {methode.icone}
                          <div>
                            <p className="font-medium text-gray-900">{methode.nom}</p>
                            <p className="text-sm text-gray-600">
                              Frais: {methode.frais}% • {methode.delaiTraitement}
                            </p>
                          </div>
                        </div>
                        {methodeSelectionnee === methode.id && (
                          <CheckCircle className="text-green-600" size={20} />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Numéro de téléphone pour mobile money */}
              {(methodeSelectionnee === 'orange_money' || methodeSelectionnee === 'wave') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Numéro de téléphone *
                  </label>
                  <input
                    type="tel"
                    value={numeroTelephone}
                    onChange={(e) => setNumeroTelephone(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    placeholder="+221 XX XXX XX XX"
                  />
                </div>
              )}

              {/* Résumé */}
              {montant > 0 && methodeSelectionnee && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-2">Résumé</h4>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span>Montant:</span>
                      <span>{montant.toLocaleString()} CFA</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Frais:</span>
                      <span>{calculerFrais(montant, methodeSelectionnee).toLocaleString()} CFA</span>
                    </div>
                    <div className="flex justify-between font-medium border-t pt-1">
                      <span>Total:</span>
                      <span>{(montant + calculerFrais(montant, methodeSelectionnee)).toLocaleString()} CFA</span>
                    </div>
                  </div>
                </div>
              )}

              <button
                onClick={gererPaiement}
                disabled={!montant || !methodeSelectionnee || (methodeSelectionnee !== 'carte' && !numeroTelephone)}
                className="w-full py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Continuer
              </button>
            </div>
          )}

          {etapeTransaction === 'confirmation' && (
            <div className="space-y-6">
              <div className="text-center">
                <h4 className="text-lg font-semibold text-gray-900 mb-2">
                  Confirmer le Paiement
                </h4>
                <p className="text-gray-600">
                  Vérifiez les détails avant de confirmer
                </p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Méthode:</span>
                  <span className="font-medium">
                    {methodesPaiement.find(m => m.id === methodeSelectionnee)?.nom}
                  </span>
                </div>
                {numeroTelephone && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Numéro:</span>
                    <span className="font-medium">{numeroTelephone}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">Montant:</span>
                  <span className="font-medium">{montant.toLocaleString()} CFA</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Frais:</span>
                  <span className="font-medium">{calculerFrais(montant, methodeSelectionnee).toLocaleString()} CFA</span>
                </div>
                <div className="flex justify-between font-bold text-lg border-t pt-2">
                  <span>Total:</span>
                  <span>{(montant + calculerFrais(montant, methodeSelectionnee)).toLocaleString()} CFA</span>
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => setEtapeTransaction('selection')}
                  className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Retour
                </button>
                <button
                  onClick={confirmerPaiement}
                  className="flex-1 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  Confirmer
                </button>
              </div>
            </div>
          )}

          {etapeTransaction === 'traitement' && (
            <div className="text-center space-y-6">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-green-600 mx-auto"></div>
              <div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">
                  Traitement en cours...
                </h4>
                <p className="text-gray-600">
                  Votre paiement est en cours de traitement. Veuillez patienter.
                </p>
              </div>
            </div>
          )}

          {etapeTransaction === 'resultat' && transactionActuelle && (
            <div className="text-center space-y-6">
              <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="text-green-600" size={32} />
              </div>
              
              <div>
                <h4 className="text-lg font-semibold text-green-900 mb-2">
                  Paiement Réussi !
                </h4>
                <p className="text-gray-600 mb-4">
                  Votre transaction a été traitée avec succès.
                </p>
                
                <div className="bg-green-50 rounded-lg p-4 text-left">
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Référence:</span>
                      <span className="font-mono">{transactionActuelle.reference}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Montant:</span>
                      <span>{transactionActuelle.montant.toLocaleString()} CFA</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Méthode:</span>
                      <span>{transactionActuelle.methode}</span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={reinitialiserTransaction}
                className="w-full py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                Nouveau Paiement
              </button>
            </div>
          )}
        </div>

        {/* Historique des transactions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Historique des Transactions
            </h3>
            <button
              onClick={chargerTransactions}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              disabled={chargement}
            >
              {chargement ? <Loader2 className="animate-spin" size={16} /> : 'Actualiser'}
            </button>
          </div>

          {chargement && transactions.length === 0 ? (
            <div className="text-center py-8">
              <Loader2 className="animate-spin mx-auto text-gray-400 mb-2" size={32} />
              <p className="text-gray-500">Chargement des transactions...</p>
            </div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-8">
              <Wallet className="mx-auto text-gray-300 mb-2" size={32} />
              <p className="text-gray-500">Aucune transaction</p>
            </div>
          ) : (
            <div className="space-y-3">
              {transactions.map((transaction) => (
              <div key={transaction.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                <div className="flex items-center space-x-3">
                  {obtenirIconeStatut(transaction.statut)}
                  <div>
                    <p className="font-medium text-gray-900">
                      {transaction.montant.toLocaleString()} CFA
                    </p>
                    <p className="text-sm text-gray-600">
                      {transaction.methode} • {transaction.reference}
                    </p>
                  </div>
                </div>
                
                <div className="text-right">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${obtenirCouleurStatut(transaction.statut)}`}>
                    {transaction.statut}
                  </span>
                  <p className="text-xs text-gray-500 mt-1">
                    {format(transaction.dateTransaction, 'dd/MM/yyyy HH:mm', { locale: fr })}
                  </p>
                </div>
              </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default IntegrationPaiementsLocaux;