// Premier écran : rien n'est accessible dans l'interface sans compte.
import BoutonApk from '../components/BoutonApk.jsx';
import FormulaireAuth from '../components/FormulaireAuth.jsx';
import { BoutonTheme } from '../components/Layout.jsx';
import { APP } from '../config/app.js';

export default function Connexion() {
  return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-5">
      <div className="flex justify-end"><BoutonTheme /></div>
      <div className="text-center">
        <img src="/icons/icon-192.png" alt="" width="128" height="128" className="mx-auto" />
        <h1 className="mt-2 text-2xl font-bold">{APP.nom}</h1>
        <p className="discret">{APP.etablissement}</p>
      </div>
      <FormulaireAuth />
      <BoutonApk />
    </main>
  );
}
