import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Atom, ChevronRight, Code2, FlaskConical, Globe2, Search, Sprout, BookOpen } from 'lucide-react';
import CarteDocument from '../components/CarteDocument.jsx';
import Pagination from '../components/Pagination.jsx';
import Publications from '../components/Publications.jsx';
import { Erreur, Squelettes, Vide } from '../components/Etats.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useReferentiel } from '../context/ReferentielContext.jsx';
import { chercherDocuments } from '../lib/documents.js';
import { useRequete } from '../lib/useRequete.js';
import { APP } from '../config/app.js';

const ICONES = { mpi: Atom, pc: FlaskConical, 'ingenierie-informatique': Code2, agroforesterie: Sprout, geographie: Globe2 };

function Resultats({ texte }) {
  const [page, setPage] = useState(1);
  const { data, erreur, chargement, recharger } = useRequete(
    () => chercherDocuments({ texte, page, parPage: 12 }),
    [texte, page],
  );
  if (chargement) return <Squelettes />;
  if (erreur) return <Erreur message={erreur} reessayer={recharger} />;
  if (!data) return <Squelettes />;
  if (!data.documents.length) return <Vide titre="Aucun résultat">Essayez un autre titre, une matière ou un type (TD, Examen…).</Vide>;
  return (
    <section aria-label="Résultats de recherche">
      <p className="discret mb-2" role="status">{data.total} résultat(s)</p>
      <div className="grid gap-3 md:grid-cols-2">{data.documents.map((d) => <CarteDocument key={d.id} doc={d} />)}</div>
      <Pagination page={page} total={data.total} parPage={12} changer={setPage} />
    </section>
  );
}

function Recents() {
  const { data, erreur, chargement, recharger } = useRequete(() => chercherDocuments({ parPage: 6 }), []);
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold">Derniers documents ajoutés</h2>
      {chargement && <Squelettes />}
      {erreur && <Erreur message={erreur} reessayer={recharger} />}
      {!chargement && data && (data.documents.length
        ? <div className="grid gap-3 md:grid-cols-2">{data.documents.map((d) => <CarteDocument key={d.id} doc={d} />)}</div>
        : <Vide titre="Aucun document publié" />)}
    </section>
  );
}

export default function Accueil() {
  const { profil } = useAuth();
  const { filieres, chargement, erreur, recharger } = useReferentiel();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const [saisie, setSaisie] = useState(q);
  const texte = q.trim();
  const social = params.get('onglet') === 'publications';

  // Attend la fin de la frappe pour économiser la connexion.
  useEffect(() => {
    if (saisie === q) return undefined;
    const t = setTimeout(() => setParams(saisie ? { q: saisie } : {}, { replace: true }), 400);
    return () => clearTimeout(t);
  }, [saisie, q, setParams]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Bienvenue{profil?.prenom ? `, ${profil.prenom}` : ''} !</h1>
        <p className="discret">{APP.etablissement}. Cours, TD, TP, examens et corrigés.</p>
      </div>

      <div className="flex gap-2">
        {[[false, 'Cours', {}], [true, 'Publications', { onglet: 'publications' }]].map(([v, nom, p]) => (
          <button key={nom} type="button" aria-pressed={social === v} className={`${social === v ? 'btn-principal' : 'btn-secondaire'} flex-1`}
            onClick={() => { setSaisie(''); setParams(p); }}>{nom}</button>
        ))}
      </div>

      {social ? <Publications /> : (
      <>
      <form role="search" onSubmit={(e) => { e.preventDefault(); setParams(saisie ? { q: saisie } : {}); }} className="relative">
        <label htmlFor="recherche" className="sr-only">Rechercher par titre, matière ou type</label>
        <Search className="absolute left-3 top-3 text-slate-500" size={20} aria-hidden />
        <input id="recherche" type="search" className="champ !pl-10" placeholder="Titre, matière, type…"
          value={saisie} onChange={(e) => setSaisie(e.target.value)} />
      </form>

      {texte.length >= 2 ? (
        <Resultats key={texte} texte={texte} />
      ) : (
        <>
          <section>
            <h2 className="mb-3 text-lg font-bold">Filières</h2>
            {chargement && <Squelettes />}
            {erreur && <Erreur message={erreur} reessayer={recharger} />}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filieres.map((f) => {
                const Icone = ICONES[f.slug] ?? BookOpen;
                return (
                  <Link key={f.id} to={`/filiere/${f.slug}`} className="carte flex items-center gap-3 transition hover:-translate-y-0.5 hover:shadow-md">
                    <span className="rounded-xl bg-marque-100 p-3 text-marque-700 dark:bg-marque-900 dark:text-marque-200"><Icone aria-hidden /></span>
                    <span className="flex-1">
                      <span className="block font-semibold">{f.nom}</span>
                      <span className="discret">{f.description}</span>
                    </span>
                    <ChevronRight className="shrink-0 text-slate-400" aria-hidden />
                  </Link>
                );
              })}
            </div>
          </section>
          <Recents />
        </>
      )}
      </>
      )}
    </div>
  );
}
