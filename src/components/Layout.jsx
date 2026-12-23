import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { BookOpen, GraduationCap, Home, MessageCircle, Moon, Plus, Sun, User } from 'lucide-react';
import { APP } from '../config/app.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useBibliotheque } from '../context/BibliothequeContext.jsx';

const lireTheme = () => {
  try {
    return localStorage.getItem('cc-theme');
  } catch {
    return null;
  }
};

export function BoutonTheme() {
  const [sombre, setSombre] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    document.documentElement.classList.toggle('dark', sombre);
  }, [sombre]);

  // Tant que l'utilisateur n'a rien choisi, on suit le système.
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const suivre = (e) => !lireTheme() && setSombre(e.matches);
    media.addEventListener('change', suivre);
    return () => media.removeEventListener('change', suivre);
  }, []);

  function basculer() {
    const suivant = !sombre;
    setSombre(suivant);
    try {
      localStorage.setItem('cc-theme', suivant ? 'sombre' : 'clair');
    } catch {
      /* choix non mémorisé */
    }
  }

  return (
    <button type="button" onClick={basculer} className="btn-secondaire !px-3" aria-label={sombre ? 'Passer en mode clair' : 'Passer en mode sombre'}>
      {sombre ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
    </button>
  );
}

const LIENS = [
  { to: '/', texte: 'Accueil', Icone: Home },
  { to: '/semestre/1', texte: 'Semestre 1', Icone: BookOpen },
  { to: '/semestre/2', texte: 'Semestre 2', Icone: GraduationCap },
  { to: '/discussion', texte: 'Discussion', Icone: MessageCircle },
];

export default function Layout({ children }) {
  const { pathname } = useLocation();
  const { erreurFavori } = useBibliotheque();
  const { estAdmin } = useAuth();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-screen pb-36">
      <a href="#contenu" className="sr-only z-50 rounded bg-marque-700 p-3 text-white focus:not-sr-only focus:absolute">
        Aller au contenu
      </a>
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-2">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold">
            <img src="/icons/embleme.png" alt="" width="40" height="40" />
            {APP.nom}
          </Link>
          <div className="flex items-center gap-2">
            <BoutonTheme />
            <Link to="/profil" className="btn-secondaire !px-3" aria-label="Profil"><User size={20} aria-hidden /></Link>
          </div>
        </div>
      </header>

      <main id="contenu" key={pathname} className="mx-auto max-w-5xl animate-apparition px-4 py-5">
        {children}
      </main>

      {estAdmin && !pathname.startsWith('/admin') && pathname !== '/discussion' && (
        <Link to="/admin/ajouter" className="btn-principal fixed bottom-20 right-4 z-20 shadow-lg">
          <Plus size={20} aria-hidden /> Ajouter un fichier
        </Link>
      )}

      {erreurFavori && (
        <p role="alert" className="fixed inset-x-4 bottom-24 z-30 rounded-xl bg-red-700 p-3 text-center text-sm text-white">{erreurFavori}</p>
      )}

      <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] dark:border-slate-800 dark:bg-slate-950">
        <ul className="mx-auto grid max-w-xl grid-cols-4">
          {LIENS.map(({ to, texte, Icone }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 py-2 text-xs font-medium transition ${
                    isActive ? 'text-marque-700 dark:text-marque-300' : 'text-slate-600 dark:text-slate-400'
                  }`
                }
              >
                <Icone size={22} aria-hidden />
                {texte}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
