import { useCallback, useEffect, useRef, useState } from 'react';
import { Send, Trash2 } from 'lucide-react';
import Confirmation from '../components/Confirmation.jsx';
import { Erreur, Squelettes, Vide } from '../components/Etats.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useReferentiel } from '../context/ReferentielContext.jsx';
import { useBibliotheque } from '../context/BibliothequeContext.jsx';
import { supabase } from '../lib/supabase.js';
import { messageErreur } from '../lib/outils.js';

const PAR_LOT = 50;
const quand = (d) => new Date(d).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function Salon({ filiere }) {
  const { utilisateur, estAdmin } = useAuth();
  const [messages, setMessages] = useState([]);
  const [limite, setLimite] = useState(PAR_LOT);
  const [etat, setEtat] = useState({ chargement: true, erreur: '' });
  const [texte, setTexte] = useState('');
  const [envoi, setEnvoi] = useState({ enCours: false, erreur: '' });
  const [aSupprimer, setASupprimer] = useState(null);
  const fin = useRef(null);

  const charger = useCallback(async () => {
    let q = supabase.from('messages').select('*');
    q = filiere ? q.eq('filiere_id', filiere) : q.is('filiere_id', null);
    const { data, error } = await q.order('id', { ascending: false }).range(0, limite - 1);
    if (error) return setEtat({ chargement: false, erreur: messageErreur(error) });
    setMessages([...data].reverse());
    return setEtat({ chargement: false, erreur: '' });
  }, [filiere, limite]);

  useEffect(() => {
    charger();
    const canal = supabase.channel(`salon-${filiere ?? 'general'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, charger)
      .subscribe();
    return () => { supabase.removeChannel(canal); };
  }, [charger, filiere]);

  const dernier = messages.at(-1)?.id;
  useEffect(() => { fin.current?.scrollIntoView({ block: 'nearest' }); }, [dernier]);

  async function envoyer(e) {
    e.preventDefault();
    const contenu = texte.trim();
    if (!contenu || envoi.enCours) return;
    setEnvoi({ enCours: true, erreur: '' });
    const { error } = await supabase.from('messages').insert({ filiere_id: filiere, contenu });
    if (error) return setEnvoi({ enCours: false, erreur: messageErreur(error) });
    setTexte('');
    setEnvoi({ enCours: false, erreur: '' });
    charger();
  }

  return (
    <div className="space-y-3">
      {etat.chargement && <Squelettes />}
      {etat.erreur && <Erreur message={etat.erreur} reessayer={charger} />}
      {!etat.chargement && !etat.erreur && messages.length === 0 && <Vide titre="Aucun message">Lancez la discussion.</Vide>}
      {messages.length >= limite && (
        <button type="button" className="btn w-full underline" onClick={() => setLimite(limite + PAR_LOT)}>Messages précédents</button>
      )}
      <ul aria-live="polite" className="space-y-2">
        {messages.map((m) => {
          const moi = m.auteur_id === utilisateur.id;
          return (
            <li key={m.id} className={`flex ${moi ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl px-3 py-2 ${moi ? 'bg-marque-600 text-white' : 'border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'}`}>
                <p className="text-xs font-semibold">{moi ? 'Vous' : m.auteur_nom}</p>
                <p className="whitespace-pre-wrap break-words">{m.contenu}</p>
                <p className="flex items-center justify-end gap-2 text-xs opacity-80">
                  {quand(m.created_at)}
                  {(moi || estAdmin) && (
                    <button type="button" className="p-1" aria-label="Supprimer ce message" onClick={() => setASupprimer(m)}><Trash2 size={14} aria-hidden /></button>
                  )}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      <div ref={fin} className="scroll-mb-40" />
      {envoi.erreur && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{envoi.erreur}</p>}
      <form onSubmit={envoyer} className="sticky bottom-20 flex gap-2 rounded-2xl bg-slate-50 py-1 dark:bg-slate-950">
        <input aria-label="Votre message" className="champ flex-1" placeholder="Votre message…" maxLength={1000} value={texte} onChange={(e) => setTexte(e.target.value)} />
        <button className="btn-principal" disabled={envoi.enCours || !texte.trim()} aria-label="Envoyer"><Send size={18} aria-hidden /></button>
      </form>
      {aSupprimer && (
        <Confirmation titre="Supprimer ce message ?" message={aSupprimer.contenu}
          action={async () => {
            const { error } = await supabase.from('messages').delete().eq('id', aSupprimer.id);
            if (error) throw error;
            await charger();
          }}
          onFermer={() => setASupprimer(null)} />
      )}
    </div>
  );
}

export default function Discussion() {
  const { filieres } = useReferentiel();
  const { preferences } = useBibliotheque();
  const [salon, setSalon] = useState(null);

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Discussion</h1>
      <div>
        <label htmlFor="salon" className="libelle">Salon</label>
        <select id="salon" className="champ" value={salon ?? ''} onChange={(e) => setSalon(e.target.value ? Number(e.target.value) : null)}>
          <option value="">Général (tous les étudiants)</option>
          {filieres.map((f) => <option key={f.id} value={f.id}>{f.nom}{f.id === preferences.filiere ? ' (ma filière)' : ''}</option>)}
        </select>
      </div>
      <Salon key={salon ?? 'general'} filiere={salon} />
    </div>
  );
}
