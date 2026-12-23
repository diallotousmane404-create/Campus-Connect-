// Route protégée. La vraie barrière reste la RLS : ceci ne fait que masquer l'interface.
import { NavLink, Route, Routes } from 'react-router-dom';
import FormulaireAuth from '../../components/FormulaireAuth.jsx';
import CodeAdmin from '../../components/CodeAdmin.jsx';
import { Squelettes } from '../../components/Etats.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import TableauDeBord from './TableauDeBord.jsx';
import Documents from './Documents.jsx';
import FormulaireDocument from './FormulaireDocument.jsx';
import Matieres from './Matieres.jsx';
import Comptes from './Comptes.jsx';

const ONGLETS = [
  ['/admin', 'Tableau de bord'],
  ['/admin/documents', 'Documents'],
  ['/admin/ajouter', 'Ajouter'],
  ['/admin/matieres', 'Matières'],
  ['/admin/comptes', 'Comptes'],
];

export default function Admin() {
  const { utilisateur, estAdmin, chargement, deconnexion } = useAuth();

  if (chargement) return <Squelettes />;
  if (!utilisateur) {
    return (
      <div className="mx-auto max-w-md space-y-3">
        <h1 className="text-2xl font-bold">Espace admin</h1>
        <FormulaireAuth inscriptionPermise={false} />
      </div>
    );
  }
  if (!estAdmin) {
    return (
      <div className="mx-auto max-w-md space-y-3">
        <h1 className="text-2xl font-bold">Espace admin</h1>
        <CodeAdmin />
        <button type="button" className="btn w-full underline" onClick={deconnexion}>Changer de compte</button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Espace admin</h1>
      <nav aria-label="Sections admin" className="flex gap-2 overflow-x-auto pb-1">
        {ONGLETS.map(([to, texte]) => (
          <NavLink key={to} to={to} end className={({ isActive }) => `shrink-0 ${isActive ? 'btn-principal' : 'btn-secondaire'}`}>{texte}</NavLink>
        ))}
      </nav>
      <Routes>
        <Route index element={<TableauDeBord />} />
        <Route path="documents" element={<Documents />} />
        <Route path="ajouter" element={<FormulaireDocument />} />
        <Route path="matieres" element={<Matieres />} />
        <Route path="comptes" element={<Comptes />} />
      </Routes>
    </div>
  );
}
