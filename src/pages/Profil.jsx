import { Link } from 'react-router-dom';
import { LogOut, Shield } from 'lucide-react';
import BoutonApk from '../components/BoutonApk.jsx';
import CarteDocument from '../components/CarteDocument.jsx';
import ChoixParcours from '../components/ChoixParcours.jsx';
import FormulaireAuth from '../components/FormulaireAuth.jsx';
import { Erreur, Squelettes, Vide } from '../components/Etats.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useBibliotheque } from '../context/BibliothequeContext.jsx';
import { documentsParIds } from '../lib/documents.js';
import { useRequete } from '../lib/useRequete.js';

function Liste({ ids, vide }) {
  const { data, erreur, chargement, recharger } = useRequete(() => documentsParIds(ids), [ids.join()]);
  if (!ids.length) return <Vide titre={vide} />;
  if (erreur) return <Erreur message={erreur} reessayer={recharger} />;
  if (chargement && !data) return <Squelettes nombre={2} />;
  return <div className="grid gap-3 md:grid-cols-2">{data?.map((d) => <CarteDocument key={d.id} doc={d} />)}</div>;
}

export default function Profil() {
  const { utilisateur, profil, estAdmin, chargement, deconnexion } = useAuth();
  const { favoris, historique, viderHistorique, preferences } = useBibliotheque();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Profil</h1>

      {chargement ? <Squelettes nombre={1} /> : utilisateur ? (
        <section className="carte space-y-3">
          <p className="font-semibold">{profil?.prenom} {profil?.nom}</p>
          <p className="discret break-all">{utilisateur.email}</p>
          <div className="flex flex-wrap gap-2">
            {estAdmin
              ? <Link to="/admin" className="btn-principal"><Shield size={16} aria-hidden /> Espace admin</Link>
              : <Link to="/admin" className="btn underline">J’ai un code admin</Link>}
            <button type="button" className="btn-secondaire" onClick={deconnexion}><LogOut size={16} aria-hidden /> Se déconnecter</button>
          </div>
        </section>
      ) : <FormulaireAuth />}

      <BoutonApk />

      <section>
        <h2 className="mb-2 text-lg font-bold">Mon parcours</h2>
        <ChoixParcours key={`${preferences.filiere}-${preferences.niveau}`} />
      </section>
      <section>
        <h2 className="mb-2 text-lg font-bold">Favoris</h2>
        <Liste ids={favoris.slice(0, 30)} vide="Aucun favori pour le moment" />
      </section>
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-bold">Historique récent</h2>
          {historique.length > 0 && <button type="button" className="btn underline" onClick={viderHistorique}>Effacer</button>}
        </div>
        <Liste ids={historique} vide="Aucun document consulté" />
      </section>

      <footer className="discret border-t border-slate-200 pt-4 text-center dark:border-slate-800">
        Application développée par <strong>Ousmane Diallo</strong> et <strong>Amadou Mbane</strong>,
        étudiants en mathématiques informatique.
      </footer>
    </div>
  );
}
