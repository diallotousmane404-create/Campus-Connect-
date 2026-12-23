import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { Squelettes } from './components/Etats.jsx';
import Connexion from './pages/Connexion.jsx';
import { useAuth } from './context/AuthContext.jsx';

const Accueil = lazy(() => import('./pages/Accueil.jsx'));
const Filiere = lazy(() => import('./pages/Filiere.jsx'));
const Parcours = lazy(() => import('./pages/Parcours.jsx'));
const Semestre = lazy(() => import('./pages/Semestre.jsx'));
const Discussion = lazy(() => import('./pages/Discussion.jsx'));
const Profil = lazy(() => import('./pages/Profil.jsx'));
const Admin = lazy(() => import('./pages/admin/Admin.jsx'));
const Introuvable = lazy(() => import('./pages/Introuvable.jsx'));

export default function App() {
  const { utilisateur, chargement } = useAuth();
  if (chargement) return <div className="p-4"><Squelettes /></div>;
  if (!utilisateur) return <Connexion />;

  return (
    <Layout>
      <Suspense fallback={<Squelettes />}>
        <Routes>
          <Route path="/" element={<Accueil />} />
          <Route path="/filiere/:slug" element={<Filiere />} />
          <Route path="/filiere/:slug/:niveau/:numero" element={<Parcours />} />
          <Route path="/semestre/:numero" element={<Semestre />} />
          <Route path="/discussion" element={<Discussion />} />
          <Route path="/profil" element={<Profil />} />
          <Route path="/admin/*" element={<Admin />} />
          <Route path="*" element={<Introuvable />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
