import { useCallback, useEffect, useState } from 'react';
import { messageErreur } from './outils.js';

// Charge des données et ignore les réponses devenues obsolètes.
export function useRequete(fonction, dependances) {
  const [etat, setEtat] = useState({ data: null, erreur: null, chargement: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let actif = true;
    setEtat((e) => ({ ...e, erreur: null, chargement: true }));
    Promise.resolve()
      .then(fonction)
      .then((data) => actif && setEtat({ data, erreur: null, chargement: false }))
      .catch((e) => actif && setEtat({ data: null, erreur: messageErreur(e), chargement: false }));
    return () => {
      actif = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependances, version]);

  const recharger = useCallback(() => setVersion((v) => v + 1), []);
  return { ...etat, recharger };
}
