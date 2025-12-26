import React from 'react';
import { CheckCircle, Circle, ArrowRight, Search, Calendar, CreditCard, BookOpen, AlertCircle, Info } from 'lucide-react';

interface Etape {
  id: string;
  titre: string;
  description: string;
  icone: React.ReactNode;
  etat: 'complete' | 'en_cours' | 'a_venir';
}

interface GuideReservationProps {
  etapeActuelle: 'recherche' | 'reservation' | 'paiement' | 'acces';
  onAction?: (etape: string) => void;
  compact?: boolean;
}

const GuideReservation: React.FC<GuideReservationProps> = ({ 
  etapeActuelle, 
  onAction,
  compact = false 
}) => {
  const etapes: Etape[] = [
    {
      id: 'recherche',
      titre: 'Trouver un tuteur',
      description: 'Recherchez un tuteur qui enseigne le cours qui vous intéresse',
      icone: <Search size={20} />,
      etat: etapeActuelle === 'recherche' ? 'en_cours' : 
            ['reservation', 'paiement', 'acces'].includes(etapeActuelle) ? 'complete' : 'a_venir'
    },
    {
      id: 'reservation',
      titre: 'Réserver une session',
      description: 'Réservez une session avec le tuteur de votre choix',
      icone: <Calendar size={20} />,
      etat: etapeActuelle === 'reservation' ? 'en_cours' : 
            ['paiement', 'acces'].includes(etapeActuelle) ? 'complete' : 'a_venir'
    },
    {
      id: 'paiement',
      titre: 'Payer pour le cours',
      description: 'Effectuez le paiement pour confirmer votre réservation',
      icone: <CreditCard size={20} />,
      etat: etapeActuelle === 'paiement' ? 'en_cours' : 
            etapeActuelle === 'acces' ? 'complete' : 'a_venir'
    },
    {
      id: 'acces',
      titre: 'Accéder au cours',
      description: 'Une fois payé, accédez au contenu complet du cours',
      icone: <BookOpen size={20} />,
      etat: etapeActuelle === 'acces' ? 'en_cours' : 'a_venir'
    }
  ];

  const obtenirCouleurEtape = (etat: string) => {
    switch (etat) {
      case 'complete':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'en_cours':
        return 'text-blue-600 bg-blue-50 border-blue-300';
      case 'a_venir':
        return 'text-gray-400 bg-gray-50 border-gray-200';
      default:
        return 'text-gray-400 bg-gray-50 border-gray-200';
    }
  };

  if (compact) {
    return (
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200 p-4">
        <div className="flex items-start space-x-3">
          <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h4 className="font-semibold text-gray-900 mb-1">Comment réserver un cours ?</h4>
            <ol className="list-decimal list-inside space-y-1 text-sm text-gray-700">
              <li>Trouvez un tuteur qui donne le cours</li>
              <li>Réservez une session avec ce tuteur</li>
              <li>Payez pour confirmer votre réservation</li>
              <li>Accédez au contenu complet du cours</li>
            </ol>
            {etapeActuelle === 'recherche' && (
              <button
                onClick={() => onAction && onAction('recherche')}
                className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
              >
                Commencer la recherche
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Étapes pour réserver un cours
        </h3>
        <p className="text-sm text-gray-600">
          Suivez ces étapes pour réserver et accéder à votre cours
        </p>
      </div>

      <div className="relative">
        {/* Ligne de connexion */}
        <div className="absolute left-6 top-8 bottom-8 w-0.5 bg-gray-200">
          <div 
            className={`absolute top-0 left-0 w-full transition-all duration-500 ${
              etapeActuelle === 'recherche' ? 'h-0' :
              etapeActuelle === 'reservation' ? 'h-1/3' :
              etapeActuelle === 'paiement' ? 'h-2/3' :
              'h-full bg-green-500'
            }`}
          />
        </div>

        {/* Étapes */}
        <div className="space-y-6">
          {etapes.map((etape, index) => (
            <div key={etape.id} className="relative flex items-start space-x-4">
              {/* Icône de l'étape */}
              <div className={`relative z-10 flex items-center justify-center w-12 h-12 rounded-full border-2 transition-all duration-300 ${obtenirCouleurEtape(etape.etat)}`}>
                {etape.etat === 'complete' ? (
                  <CheckCircle className="text-green-600" size={24} />
                ) : (
                  <div className="flex items-center justify-center">
                    {React.cloneElement(etape.icone as React.ReactElement, {
                      className: etape.etat === 'en_cours' ? 'text-blue-600' : 'text-gray-400'
                    })}
                  </div>
                )}
              </div>

              {/* Contenu de l'étape */}
              <div className="flex-1 pt-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className={`font-semibold ${
                      etape.etat === 'en_cours' ? 'text-blue-600' :
                      etape.etat === 'complete' ? 'text-green-600' :
                      'text-gray-500'
                    }`}>
                      {etape.titre}
                    </h4>
                    <p className="text-sm text-gray-600 mt-1">
                      {etape.description}
                    </p>
                  </div>
                  {etape.etat === 'en_cours' && (
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                      En cours
                    </span>
                  )}
                  {etape.etat === 'complete' && (
                    <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                      Terminé
                    </span>
                  )}
                </div>
                
                {/* Actions */}
                {etape.etat === 'en_cours' && onAction && (
                  <button
                    onClick={() => onAction(etape.id)}
                    className="mt-3 flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                  >
                    <span>{etape.id === 'recherche' ? 'Rechercher un tuteur' :
                           etape.id === 'reservation' ? 'Réserver maintenant' :
                           etape.id === 'paiement' ? 'Payer maintenant' :
                           'Accéder au cours'}</span>
                    <ArrowRight size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default GuideReservation;

