import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { supabaseConfigure } from './lib/supabase.js';
import { AuthProvider } from './context/AuthContext.jsx';
import { ReferentielProvider } from './context/ReferentielContext.jsx';
import { BibliothequeProvider } from './context/BibliothequeContext.jsx';
import './index.css';

const racine = ReactDOM.createRoot(document.getElementById('root'));

if (!supabaseConfigure) {
  racine.render(
    <p className="p-6">
      Configuration manquante : copiez <code>.env.example</code> vers <code>.env</code>, renseignez vos clés Supabase puis relancez l'application.
    </p>,
  );
} else {
  racine.render(
    <React.StrictMode>
      <BrowserRouter>
        <AuthProvider>
          <ReferentielProvider>
            <BibliothequeProvider>
              <App />
            </BibliothequeProvider>
          </ReferentielProvider>
        </AuthProvider>
      </BrowserRouter>
    </React.StrictMode>,
  );
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
