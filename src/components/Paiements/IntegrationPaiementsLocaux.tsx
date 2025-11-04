import React, { useState } from 'react';
import { CreditCard, Smartphone, Wallet, CheckCircle, AlertCircle, Clock } from 'lucide-react';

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
}

const IntegrationPaiementsLocaux: React.FC = () => {
  const [montant, setMontant] = useState<number>(0);
  const [methodeSelectionnee, setMethodeSelectionnee] = useState<string>('');
  const [numeroTelephone, setNumeroTelephone] = useState<string>('');
  const [etapeTransaction, setEtapeTransaction] = useState<'selection' | 'confirmation' | 'traitement' | 'resultat'>('selection');
  const [transactionActuelle, setTransactionActuelle] = useState<Transaction | null>(null);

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

  const [transactions] = useState<Transaction[]>([
    {
      id: '1',
      montant: 25000,
      methode: 'Orange Money',
      statut: 'reussie',
      dateTransaction: new Date(2024, 0, 15),
      reference: 'OM240115001'
    },
    {
      id: '2',
      montant: 15000,
      methode: 'Wave',
      statut: 'reussie',
      dateTransaction: new Date(2024, 0, 12),
      reference: 'WV240112001'
    },
    {
      id: '3',
      montant: 7500,
      methode: 'Orange Money',
      statut: 'en_cours',
      dateTransaction: new Date(2024, 0, 16),
      reference: 'OM240116001'
    }
  ]);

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

  const confirmerPaiement = () => {
    setEtapeTransaction('traitement');
    
    // Simulation du traitement
    const nouvelleTransaction: Transaction = {
      id: Date.now().toString(),
      montant: montant,
      methode: methodesPaiement.find(m => m.id === methodeSelectionnee)?.nom || '',
      statut: 'en_cours',
      dateTransaction: new Date(),
      reference: `${methodeSelectionnee.toUpperCase()}${Date.now()}`
    };

    setTransactionActuelle(nouvelleTransaction);

    // Simulation du résultat après 3 secondes
    setTimeout(() => {
      setTransactionActuelle(prev => prev ? { ...prev, statut: 'reussie' } : null);
      setEtapeTransaction('resultat');
    }, 3000);
  };

  const reinitialiserTransaction = () => {
    setEtapeTransaction('selection');
    setTransactionActuelle(null);
    setMontant(0);
    setMethodeSelectionnee('');
    setNumeroTelephone('');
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
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Historique des Transactions
          </h3>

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
                    {transaction.dateTransaction.toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default IntegrationPaiementsLocaux;