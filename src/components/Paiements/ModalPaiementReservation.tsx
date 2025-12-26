import React, { useState, useEffect } from 'react';
import { X, CreditCard, Smartphone, Wallet, CheckCircle, AlertCircle, Loader2, Info, DollarSign } from 'lucide-react';
import { reservationsAPI, paiementsAPI } from '../../lib/api';

interface Reservation {
  id: string;
  titre: string;
  tuteur: string;
  prix: number;
  dateHeure: Date;
}

interface ModalPaiementReservationProps {
  reservation: Reservation;
  onClose: () => void;
  onPaiementReussi?: () => void;
}

const ModalPaiementReservation: React.FC<ModalPaiementReservationProps> = ({
  reservation,
  onClose,
  onPaiementReussi
}) => {
  const [methodeSelectionnee, setMethodeSelectionnee] = useState<string>('');
  const [numeroTelephone, setNumeroTelephone] = useState<string>('');
  const [etape, setEtape] = useState<'selection' | 'confirmation' | 'traitement' | 'resultat'>('selection');
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);
  const [paiementId, setPaiementId] = useState<number | null>(null);
  const [tentativesVerification, setTentativesVerification] = useState(0);
  const [peutFermer, setPeutFermer] = useState(false);
  const MAX_TENTATIVES = 10; // Maximum 10 tentatives (30 secondes)

  // Calcul de la commission (20% pour l'admin, 80% pour le tuteur)
  const montantTotal = reservation.prix;
  const commissionAdmin = Math.round(montantTotal * 0.20); // 20% pour l'admin
  const montantTuteur = Math.round(montantTotal * 0.80); // 80% pour le tuteur

  const methodesPaiement = [
    {
      id: 'orange_money',
      nom: 'Orange Money',
      icone: <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center">
        <span className="text-white font-bold text-sm">OM</span>
      </div>,
      disponible: true,
    },
    {
      id: 'wave',
      nom: 'Wave',
      icone: <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
        <span className="text-white font-bold text-sm">W</span>
      </div>,
      disponible: true,
    },
    {
      id: 'carte_bancaire',
      nom: 'Carte Bancaire',
      icone: <CreditCard className="w-10 h-10 text-gray-600" />,
      disponible: true,
    }
  ];

  const gererPaiement = () => {
    if (!methodeSelectionnee) {
      setErreur('Veuillez sélectionner une méthode de paiement');
      return;
    }

    if ((methodeSelectionnee === 'orange_money' || methodeSelectionnee === 'wave') && !numeroTelephone.trim()) {
      setErreur('Veuillez entrer votre numéro de téléphone');
      return;
    }

    setEtape('confirmation');
    setErreur(null);
  };

  const confirmerPaiement = async () => {
    try {
      setChargement(true);
      setErreur(null);
      setEtape('traitement');

      // Mapper la méthode pour l'API
      const methodeAPI = methodeSelectionnee === 'carte_bancaire' ? 'stripe' : methodeSelectionnee;

      const response = await reservationsAPI.payer(reservation.id, {
        methode_paiement: methodeAPI,
        numero_telephone: (methodeSelectionnee === 'orange_money' || methodeSelectionnee === 'wave') 
          ? numeroTelephone 
          : undefined
      });

      if (response.success && response.paiement) {
        setPaiementId(response.paiement.id);
        
        // Si le paiement est déjà réussi
        if (response.paiement.statut === 'reussie') {
          setEtape('resultat');
          setSucces('Paiement réussi !');
          if (onPaiementReussi) {
            setTimeout(() => {
              onPaiementReussi();
              onClose();
            }, 2000);
          }
        } else {
          // Vérifier le statut périodiquement (commencer à la tentative 1)
          setPeutFermer(false);
          verifierStatutPaiement(response.paiement.id, 1);
        }
      } else {
        throw new Error(response.message || 'Erreur lors du paiement');
      }
    } catch (error: any) {
      console.error('Erreur lors du paiement:', error);
      setErreur(error?.response?.data?.message || error?.message || 'Erreur lors du traitement du paiement');
      setEtape('selection');
    } finally {
      setChargement(false);
    }
  };

  const verifierStatutPaiement = async (paiementId: number, tentative: number = 1) => {
    try {
      // Si on a atteint le maximum de tentatives, arrêter
      if (tentative > MAX_TENTATIVES) {
        setEtape('resultat');
        setPeutFermer(true);
        setErreur(null);
        setSucces('Le paiement est en cours de traitement. Vous pouvez fermer cette fenêtre et vérifier le statut dans "Mes Sessions". Vous serez notifié lorsque le paiement sera confirmé.');
        return;
      }

      setTentativesVerification(tentative);
      const response = await paiementsAPI.get(paiementId);
      
      if (response.success && response.paiement) {
        if (response.paiement.statut === 'reussie') {
          setEtape('resultat');
          setSucces('Paiement réussi !');
          setPeutFermer(true);
          if (onPaiementReussi) {
            setTimeout(() => {
              onPaiementReussi();
              onClose();
            }, 2000);
          }
        } else if (response.paiement.statut === 'echec') {
          setEtape('selection');
          setErreur('Le paiement a échoué. Veuillez réessayer.');
          setPeutFermer(false);
        } else {
          // Continuer à vérifier si toujours en cours (maximum MAX_TENTATIVES fois)
          if (tentative < MAX_TENTATIVES) {
            setTimeout(() => verifierStatutPaiement(paiementId, tentative + 1), 3000);
          } else {
            // Après le maximum de tentatives, permettre à l'utilisateur de fermer
            setEtape('resultat');
            setPeutFermer(true);
            setSucces('Le paiement est en cours de traitement. Vous pouvez fermer cette fenêtre et vérifier le statut dans "Mes Sessions". Vous serez notifié lorsque le paiement sera confirmé.');
          }
        }
      }
    } catch (error: any) {
      console.error('Erreur lors de la vérification du statut:', error);
      
      // Si c'est la dernière tentative, permettre à l'utilisateur de fermer
      if (tentative >= MAX_TENTATIVES) {
        setEtape('resultat');
        setPeutFermer(true);
        setSucces('Le paiement est en cours de traitement. Vous pouvez fermer cette fenêtre et vérifier le statut dans "Mes Sessions". Vous serez notifié lorsque le paiement sera confirmé.');
      } else {
        // Continuer à essayer
        setTimeout(() => verifierStatutPaiement(paiementId, tentative + 1), 3000);
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* En-tête */}
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Payer la Réservation</h2>
            <p className="text-sm text-gray-600 mt-1">
              {reservation.titre} • {reservation.tuteur}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Contenu */}
        <div className="p-6">
          {/* Message d'information sur la commission */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-start space-x-3">
              <Info className="text-blue-600 mt-0.5 flex-shrink-0" size={20} />
              <div className="flex-1">
                <p className="text-sm font-medium text-blue-900 mb-2">
                  Répartition du paiement
                </p>
                <div className="space-y-2 text-sm text-blue-800">
                  <div className="flex justify-between">
                    <span>Montant total:</span>
                    <span className="font-semibold">{montantTotal.toLocaleString()} CFA</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Commission plateforme (20%):</span>
                    <span className="font-semibold text-orange-600">{commissionAdmin.toLocaleString()} CFA</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Montant tuteur (80%):</span>
                    <span className="font-semibold text-green-600">{montantTuteur.toLocaleString()} CFA</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Messages d'erreur et de succès */}
          {erreur && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 flex items-center space-x-2">
              <AlertCircle size={20} />
              <span>{erreur}</span>
            </div>
          )}

          {succes && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-4 flex items-center space-x-2">
              <CheckCircle size={20} />
              <span>{succes}</span>
            </div>
          )}

          {/* Étape de sélection */}
          {etape === 'selection' && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Méthode de paiement *
                </label>
                <div className="space-y-3">
                  {methodesPaiement.map((methode) => (
                    <div
                      key={methode.id}
                      onClick={() => {
                        setMethodeSelectionnee(methode.id);
                        setErreur(null);
                      }}
                      className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                        methodeSelectionnee === methode.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-blue-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          {methode.icone}
                          <span className="font-medium text-gray-900">{methode.nom}</span>
                        </div>
                        {methodeSelectionnee === methode.id && (
                          <CheckCircle className="text-blue-600" size={20} />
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
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="+221 XX XXX XX XX"
                  />
                </div>
              )}

              {/* Résumé */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-3">Résumé du paiement</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Montant à payer:</span>
                    <span className="font-semibold">{montantTotal.toLocaleString()} CFA</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Commission plateforme (20%):</span>
                    <span>{commissionAdmin.toLocaleString()} CFA</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Montant tuteur (80%):</span>
                    <span>{montantTuteur.toLocaleString()} CFA</span>
                  </div>
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={onClose}
                  className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Annuler
                </button>
                <button
                  onClick={gererPaiement}
                  disabled={!methodeSelectionnee || (methodeSelectionnee !== 'carte_bancaire' && !numeroTelephone.trim())}
                  className="flex-1 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Continuer
                </button>
              </div>
            </div>
          )}

          {/* Étape de confirmation */}
          {etape === 'confirmation' && (
            <div className="space-y-6">
              <div className="text-center">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Confirmer le Paiement
                </h3>
                <p className="text-sm text-gray-600">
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
                <div className="flex justify-between border-t pt-2">
                  <span className="text-gray-600 font-medium">Montant total:</span>
                  <span className="font-bold text-lg">{montantTotal.toLocaleString()} CFA</span>
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => {
                    setEtape('selection');
                    setErreur(null);
                  }}
                  className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Retour
                </button>
                <button
                  onClick={confirmerPaiement}
                  disabled={chargement}
                  className="flex-1 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2"
                >
                  {chargement && <Loader2 className="animate-spin" size={20} />}
                  <span>Confirmer le Paiement</span>
                </button>
              </div>
            </div>
          )}

          {/* Étape de traitement */}
          {etape === 'traitement' && (
            <div className="text-center space-y-6 py-8">
              <Loader2 className="animate-spin text-blue-600 mx-auto" size={48} />
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Traitement en cours...
                </h3>
                <p className="text-gray-600 mb-2">
                  Votre paiement est en cours de traitement. Veuillez patienter.
                </p>
                {tentativesVerification > 0 && (
                  <p className="text-sm text-gray-500">
                    Vérification du statut... ({tentativesVerification}/{MAX_TENTATIVES})
                  </p>
                )}
                <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4 text-left">
                  <p className="text-sm text-blue-800">
                    <strong>Note :</strong> Pour les paiements Orange Money et Wave, le traitement peut prendre quelques minutes. 
                    Si vous fermez cette fenêtre, vous pourrez vérifier le statut dans "Mes Sessions".
                  </p>
                </div>
                {tentativesVerification >= 5 && (
                  <button
                    onClick={() => {
                      setEtape('resultat');
                      setPeutFermer(true);
                      setSucces('Le paiement est en cours de traitement. Vous pouvez fermer cette fenêtre et vérifier le statut dans "Mes Sessions".');
                    }}
                    className="mt-4 px-4 py-2 text-sm text-blue-600 border border-blue-300 rounded-lg hover:bg-blue-50 transition-colors"
                  >
                    Fermer et vérifier plus tard
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Étape de résultat */}
          {etape === 'resultat' && (
            <div className="text-center space-y-6 py-8">
              {succes && succes.includes('réussi') ? (
                <>
                  <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                    <CheckCircle className="text-green-600" size={32} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-green-900 mb-2">
                      Paiement Réussi !
                    </h3>
                    <p className="text-gray-600">
                      Votre réservation a été payée avec succès. Vous pouvez maintenant accéder au contenu du cours.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      if (onPaiementReussi) onPaiementReussi();
                      onClose();
                    }}
                    className="w-full py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    Fermer
                  </button>
                </>
              ) : (
                <>
                  <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                    <Info className="text-blue-600" size={32} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      Paiement en traitement
                    </h3>
                    <p className="text-gray-600 mb-4">
                      {succes || 'Votre paiement est en cours de traitement. Le statut sera mis à jour automatiquement.'}
                    </p>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-left mb-4">
                      <p className="text-sm text-blue-800">
                        <strong>Prochaines étapes :</strong>
                      </p>
                      <ul className="text-sm text-blue-700 mt-2 list-disc list-inside space-y-1">
                        <li>Vous pouvez fermer cette fenêtre</li>
                        <li>Vérifier le statut dans "Mes Sessions"</li>
                        <li>Vous serez notifié lorsque le paiement sera confirmé</li>
                        <li>Une fois confirmé, vous pourrez accéder au contenu du cours</li>
                      </ul>
                    </div>
                  </div>
                  <div className="flex space-x-3">
                    <button
                      onClick={() => {
                        if (onPaiementReussi) onPaiementReussi();
                        onClose();
                      }}
                      className="flex-1 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      Voir mes sessions
                    </button>
                    <button
                      onClick={onClose}
                      className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Fermer
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ModalPaiementReservation;

