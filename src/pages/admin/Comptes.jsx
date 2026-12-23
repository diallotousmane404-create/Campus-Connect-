import { useEffect, useState } from 'react';
import Confirmation from '../../components/Confirmation.jsx';
import Pagination from '../../components/Pagination.jsx';
import { Erreur, Squelettes, Vide } from '../../components/Etats.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { supabase } from '../../lib/supabase.js';
import { useRequete } from '../../lib/useRequete.js';
import { normaliser } from '../../lib/outils.js';

export default function Comptes() {
  const { profil } = useAuth();
  const [saisie, setSaisie] = useState('');
  const [texte, setTexte] = useState('');
  const [page, setPage] = useState(1);
  const [cible, setCible] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => { setTexte(saisie); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [saisie]);

  const { data, erreur, chargement, recharger } = useRequete(async () => {
    let q = supabase.from('profiles').select('*', { count: 'exact' }).order('role').order('created_at', { ascending: false });
    const mot = normaliser(texte);
    if (mot) q = q.ilike('email', `%${mot}%`);
    const { data: lignes, error, count } = await q.range((page - 1) * 20, page * 20 - 1);
    if (error) throw error;
    return { lignes, total: count };
  }, [texte, page]);

  const nouveauRole = cible?.role === 'admin' ? 'etudiant' : 'admin';

  return (
    <div className="space-y-3">
      {!profil?.est_principal && <p className="discret">Seul l'administrateur principal peut modifier les rôles.</p>}
      <input type="search" aria-label="Rechercher par email" placeholder="Rechercher par email…" className="champ" value={saisie} onChange={(e) => setSaisie(e.target.value)} />
      {erreur && <Erreur message={erreur} reessayer={recharger} />}
      {chargement ? <Squelettes /> : data?.lignes.length === 0 ? <Vide titre="Aucun compte" /> : (
        <ul className="space-y-2">
          {data?.lignes.map((u) => (
            <li key={u.id} className="carte flex flex-wrap items-center gap-2">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{u.prenom} {u.nom}</p>
                <p className="discret break-all">{u.email} · {u.est_principal ? 'Admin principal' : u.role === 'admin' ? 'Admin' : 'Étudiant'}</p>
              </div>
              {profil?.est_principal && !u.est_principal && (
                <button type="button" className="btn-secondaire" onClick={() => setCible(u)}>
                  {u.role === 'admin' ? 'Retirer les droits' : 'Promouvoir admin'}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {data && <Pagination page={page} total={data.total} parPage={20} changer={setPage} />}
      {cible && (
        <Confirmation titre="Modifier le rôle ?" libelle="Confirmer"
          message={nouveauRole === 'admin' ? `${cible.email} pourra publier et supprimer des documents.` : `${cible.email} n'aura plus accès à l'administration.`}
          action={async () => {
            const { error } = await supabase.rpc('definir_role', { cible: cible.id, nouveau_role: nouveauRole });
            if (error) throw error;
            recharger();
          }}
          onFermer={() => setCible(null)} />
      )}
    </div>
  );
}
