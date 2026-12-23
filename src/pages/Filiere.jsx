import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useReferentiel } from '../context/ReferentielContext.jsx';
import { Squelettes, Vide, Erreur } from '../components/Etats.jsx';

export default function Filiere() {
  const { slug } = useParams();
  const { filieres, niveaux, semestres, chargement, erreur, recharger } = useReferentiel();
  const filiere = filieres.find((f) => f.slug === slug);

  if (chargement) return <Squelettes />;
  if (erreur) return <Erreur message={erreur} reessayer={recharger} />;
  if (!filiere) return <Vide titre="Filière introuvable"><Link className="underline" to="/">Retour à l'accueil</Link></Vide>;

  return (
    <div className="space-y-3">
      <Link to="/" className="discret inline-flex items-center gap-1"><ArrowLeft size={16} aria-hidden /> Accueil</Link>
      <h1 className="text-2xl font-bold">{filiere.nom}</h1>
      <p className="discret">Choisissez un niveau et un semestre.</p>
      {niveaux.map((n) => (
        <section key={n.code} className="carte">
          <h2 className="mb-2 font-semibold">{n.nom}</h2>
          <div className="flex gap-2">
            {semestres.map((s) => (
              <Link key={s.numero} className="btn-secondaire flex-1" to={`/filiere/${slug}/${n.code}/${s.numero}`}
                aria-label={`${n.nom}, ${s.nom}`}>
                {s.nom}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
