import { useRef, useState } from 'react';
import { Bookmark, Download, ExternalLink, Heart, MessageSquare, Paperclip, Send, Trash2, X } from 'lucide-react';
import Confirmation from './Confirmation.jsx';
import { Erreur, Squelettes, Vide } from './Etats.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { supabase } from '../lib/supabase.js';
import { dateFr, messageErreur, taille } from '../lib/outils.js';
import { useRequete } from '../lib/useRequete.js';
import {
  basculer, FORMATS, listerPublications, publier, supprimerPublication, urlFichier, validerPublication,
} from '../lib/publications.js';

const PAR_LOT = 10;
const ACCEPT = Object.keys(FORMATS).map((e) => `.${e}`).join(',');

function Erreurs({ texte }) {
  return texte ? <p role="alert" className="text-sm text-red-700 dark:text-red-400">{texte}</p> : null;
}

function Composer({ apres }) {
  const [texte, setTexte] = useState('');
  const [fichier, setFichier] = useState(null);
  const [etat, setEtat] = useState({ envoi: false, progres: 0, erreur: '' });
  const champ = useRef(null);

  function choisir(f) {
    if (!f) return;
    const erreur = validerPublication(f);
    setFichier(erreur ? null : f);
    setEtat({ envoi: false, progres: 0, erreur });
  }

  function retirer() {
    setFichier(null);
    if (champ.current) champ.current.value = '';
  }

  async function envoyer(e) {
    e.preventDefault();
    if (etat.envoi || (!texte.trim() && !fichier)) return;
    setEtat({ envoi: true, progres: 0, erreur: '' });
    try {
      await publier(texte.trim(), fichier, (progres) => setEtat({ envoi: true, progres, erreur: '' }));
      setTexte('');
      retirer();
      setEtat({ envoi: false, progres: 0, erreur: '' });
      apres();
    } catch (err) {
      setEtat({ envoi: false, progres: 0, erreur: messageErreur(err) });
    }
  }

  return (
    <form onSubmit={envoyer} className="carte space-y-3">
      <label htmlFor="publication" className="sr-only">Votre publication</label>
      <textarea id="publication" className="champ" rows={3} maxLength={2000} placeholder="Partagez un document, une photo, une vidéo…"
        value={texte} onChange={(e) => setTexte(e.target.value)} />
      {fichier && (
        <p className="discret flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate">{fichier.name} · {taille(fichier.size)}</span>
          {!etat.envoi && <button type="button" className="btn !px-2" aria-label="Retirer le fichier" onClick={retirer}><X size={18} aria-hidden /></button>}
        </p>
      )}
      {etat.envoi && fichier && <progress className="w-full" max="100" value={etat.progres}>{etat.progres}%</progress>}
      <Erreurs texte={etat.erreur} />
      <div className="flex gap-2">
        <input ref={champ} type="file" accept={ACCEPT} className="sr-only" id="piece" onChange={(e) => choisir(e.target.files[0])} />
        <label htmlFor="piece" className="btn-secondaire flex-1 cursor-pointer"><Paperclip size={18} aria-hidden /> Joindre</label>
        <button className="btn-principal flex-1" disabled={etat.envoi || (!texte.trim() && !fichier)}>
          <Send size={18} aria-hidden /> {etat.envoi ? 'Envoi…' : 'Publier'}
        </button>
      </div>
      <p className="discret">50 Mo maximum. Vos publications sont visibles par tous les inscrits.</p>
    </form>
  );
}

function Fichier({ p }) {
  if (!p.file_path) return null;
  const url = urlFichier(p.file_path);
  const genre = p.file_type?.split('/')[0];
  return (
    <div className="mt-3 space-y-2">
      {genre === 'image' && <img src={url} alt={p.texte || p.file_name} loading="lazy" className="max-h-[28rem] w-full rounded-xl object-contain" />}
      {genre === 'video' && <video src={url} controls playsInline preload="metadata" className="max-h-[28rem] w-full rounded-xl bg-black" />}
      {genre === 'audio' && <audio src={url} controls preload="none" className="w-full" />}
      <div className="flex flex-wrap items-center gap-2">
        <span className="discret min-w-0 flex-1 truncate">{p.file_name} · {taille(p.file_size ?? 0)}</span>
        {p.file_type === 'application/pdf' && (
          <a className="btn-secondaire" href={url} target="_blank" rel="noreferrer"><ExternalLink size={16} aria-hidden /> Ouvrir</a>
        )}
        <a className="btn-secondaire" href={`${url}?download=${encodeURIComponent(p.file_name)}`}><Download size={16} aria-hidden /> Télécharger</a>
      </div>
    </div>
  );
}

function Commentaires({ publicationId, changer }) {
  const { utilisateur, estAdmin } = useAuth();
  const [texte, setTexte] = useState('');
  const [envoi, setEnvoi] = useState({ enCours: false, erreur: '' });
  const [aSupprimer, setASupprimer] = useState(null);
  const { data, erreur, chargement, recharger } = useRequete(async () => {
    const r = await supabase.from('commentaires').select('*').eq('publication_id', publicationId).order('id', { ascending: false }).range(0, 99);
    if (r.error) throw r.error;
    return [...r.data].reverse();
  }, [publicationId]);

  async function envoyer(e) {
    e.preventDefault();
    if (!texte.trim() || envoi.enCours) return;
    setEnvoi({ enCours: true, erreur: '' });
    const { error } = await supabase.from('commentaires').insert({ publication_id: publicationId, texte: texte.trim() });
    if (error) return setEnvoi({ enCours: false, erreur: messageErreur(error) });
    setTexte('');
    setEnvoi({ enCours: false, erreur: '' });
    changer(1);
    return recharger();
  }

  return (
    <div className="mt-3 space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
      {chargement && !data && <Squelettes nombre={1} />}
      {erreur && <Erreur message={erreur} reessayer={recharger} />}
      {data?.map((c) => (
        <div key={c.id} className="flex items-start gap-2 rounded-xl bg-slate-100 px-3 py-2 dark:bg-slate-800">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold">{c.auteur_nom} <span className="discret !text-xs">· {dateFr(c.created_at)}</span></p>
            <p className="whitespace-pre-wrap break-words text-sm">{c.texte}</p>
          </div>
          {(estAdmin || c.auteur_id === utilisateur.id) && (
            <button type="button" className="p-1" aria-label="Supprimer ce commentaire" onClick={() => setASupprimer(c)}><Trash2 size={14} aria-hidden /></button>
          )}
        </div>
      ))}
      <form onSubmit={envoyer} className="flex gap-2">
        <input aria-label="Votre commentaire" className="champ flex-1" placeholder="Commenter…" maxLength={1000} value={texte} onChange={(e) => setTexte(e.target.value)} />
        <button className="btn-principal" disabled={envoi.enCours || !texte.trim()} aria-label="Envoyer"><Send size={18} aria-hidden /></button>
      </form>
      <Erreurs texte={envoi.erreur} />
      {aSupprimer && (
        <Confirmation titre="Supprimer ce commentaire ?" message={aSupprimer.texte}
          action={async () => {
            const { error } = await supabase.from('commentaires').delete().eq('id', aSupprimer.id);
            if (error) throw error;
            changer(-1);
            await recharger();
          }}
          onFermer={() => setASupprimer(null)} />
      )}
    </div>
  );
}

function Publication({ p, apresSuppression }) {
  const { utilisateur, estAdmin } = useAuth();
  const [etat, setEtat] = useState({ aime: p.aime, nbAime: Number(p.nb_aime), favori: p.favori, nbCom: Number(p.nb_commentaires) });
  const [ouvert, setOuvert] = useState(false);
  const [confirmer, setConfirmer] = useState(false);
  const [erreur, setErreur] = useState('');

  // Affiche tout de suite le changement, puis revient en arrière si le serveur refuse.
  async function agir(table, cle) {
    const actif = !etat[cle];
    const appliquer = (v) => setEtat((e) => ({ ...e, [cle]: v, ...(cle === 'aime' && { nbAime: e.nbAime + (v ? 1 : -1) }) }));
    appliquer(actif);
    setErreur('');
    try {
      await basculer(table, p.id, utilisateur.id, actif);
    } catch (err) {
      appliquer(!actif);
      setErreur(messageErreur(err));
    }
  }

  return (
    <article className="carte">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">{p.auteur_nom}</h3>
          <p className="discret">{dateFr(p.created_at)}</p>
        </div>
        {(estAdmin || p.auteur_id === utilisateur.id) && (
          <button type="button" className="btn !px-2" aria-label="Supprimer cette publication" onClick={() => setConfirmer(true)}><Trash2 size={18} aria-hidden /></button>
        )}
      </div>
      {p.texte && <p className="mt-2 whitespace-pre-wrap break-words">{p.texte}</p>}
      <Fichier p={p} />
      <div className="mt-3 grid grid-cols-3 gap-2">
        <button type="button" className="btn-secondaire !px-2" aria-pressed={etat.aime} onClick={() => agir('j_aime', 'aime')}>
          <Heart size={18} aria-hidden className={etat.aime ? 'fill-rose-600 text-rose-600' : ''} /> J’aime {etat.nbAime || ''}
        </button>
        <button type="button" className="btn-secondaire !px-2" aria-expanded={ouvert} aria-label={`Commentaires : ${etat.nbCom}`} onClick={() => setOuvert(!ouvert)}>
          <MessageSquare size={18} aria-hidden /> Avis {etat.nbCom || ''}
        </button>
        <button type="button" className="btn-secondaire !px-2" aria-pressed={etat.favori} onClick={() => agir('favoris_publications', 'favori')}>
          <Bookmark size={18} aria-hidden className={etat.favori ? 'fill-marque-600 text-marque-600' : ''} /> Favori
        </button>
      </div>
      <Erreurs texte={erreur} />
      {ouvert && <Commentaires publicationId={p.id} changer={(n) => setEtat((e) => ({ ...e, nbCom: e.nbCom + n }))} />}
      {confirmer && (
        <Confirmation titre="Supprimer cette publication ?" message="Ses commentaires seront aussi supprimés."
          action={async () => { await supprimerPublication(p); apresSuppression(); }}
          onFermer={() => setConfirmer(false)} />
      )}
    </article>
  );
}

export default function Publications() {
  const [favoris, setFavoris] = useState(false);
  const [limite, setLimite] = useState(PAR_LOT);
  const { data, erreur, chargement, recharger } = useRequete(() => listerPublications({ favoris, limite }), [favoris, limite]);

  return (
    <section aria-label="Publications des étudiants" className="space-y-3">
      <Composer apres={recharger} />
      <div className="flex gap-2">
        {[[false, 'Toutes'], [true, 'Mes favoris']].map(([v, nom]) => (
          <button key={nom} type="button" aria-pressed={favoris === v} className={`${favoris === v ? 'btn-principal' : 'btn-secondaire'} flex-1`}
            onClick={() => { setFavoris(v); setLimite(PAR_LOT); }}>{nom}</button>
        ))}
      </div>
      {erreur && <Erreur message={erreur} reessayer={recharger} />}
      {chargement && !data && <Squelettes />}
      {data && data.publications.length === 0 && <Vide titre={favoris ? 'Aucun favori' : 'Aucune publication'}>{favoris ? null : 'Soyez le premier à partager.'}</Vide>}
      {data?.publications.map((p) => <Publication key={p.id} p={p} apresSuppression={recharger} />)}
      {data && data.total > data.publications.length && (
        <button type="button" className="btn-secondaire w-full" disabled={chargement} onClick={() => setLimite(limite + PAR_LOT)}>Voir plus</button>
      )}
    </section>
  );
}
