import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import ListeDocuments from '../components/ListeDocuments.jsx';
import { Erreur, Squelettes, Vide } from '../components/Etats.jsx';
import { useReferentiel } from '../context/ReferentielContext.jsx';

export default function Parcours() {
  const { slug, niveau, numero } = useParams();
  const { filieres, niveaux, semestres, chargement, erreur, recharger } = useReferentiel();
  const f = filieres.find((x) => x.slug === slug);
  const n = niveaux.find((x) => x.code === niveau);
  const s = semestres.find((x) => x.numero === Number(numero));

  if (chargement) return <Squelettes />;
  if (erreur) return <Erreur message={erreur} reessayer={recharger} />;
  if (!f || !n || !s) return <Vide titre="Parcours introuvable"><Link className="underline" to="/">Retour à l'accueil</Link></Vide>;

  return (
    <div className="space-y-4">
      <Link to={`/filiere/${slug}`} className="discret inline-flex items-center gap-1"><ArrowLeft size={16} aria-hidden /> {f.nom}</Link>
      <h1 className="text-2xl font-bold">{f.code} · {n.nom} · {s.nom}</h1>
      <ListeDocuments key={`${f.id}-${n.code}-${s.numero}`} filiere={f.id} niveau={n.code} semestre={s.numero} />
    </div>
  );
}
