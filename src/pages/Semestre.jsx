import { Link, useParams } from 'react-router-dom';
import ListeDocuments from '../components/ListeDocuments.jsx';
import ChoixParcours from '../components/ChoixParcours.jsx';
import { Erreur, Squelettes } from '../components/Etats.jsx';
import { useReferentiel } from '../context/ReferentielContext.jsx';
import { useBibliotheque } from '../context/BibliothequeContext.jsx';

export default function Semestre() {
  const numero = Number(useParams().numero) === 2 ? 2 : 1;
  const { filieres, chargement, erreur, recharger } = useReferentiel();
  const { preferences } = useBibliotheque();
  const filiere = filieres.find((f) => f.id === preferences.filiere);

  if (chargement) return <Squelettes />;
  if (erreur) return <Erreur message={erreur} reessayer={recharger} />;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Semestre {numero}</h1>
      {filiere && preferences.niveau ? (
        <>
          <p className="discret">{filiere.nom} · {preferences.niveau} · <Link to="/profil" className="underline">Modifier</Link></p>
          <ListeDocuments key={`${filiere.id}-${preferences.niveau}-${numero}`} filiere={filiere.id} niveau={preferences.niveau} semestre={numero} />
        </>
      ) : (
        <>
          <p className="discret">Choisissez votre filière et votre niveau pour voir vos documents.</p>
          <ChoixParcours />
        </>
      )}
    </div>
  );
}
