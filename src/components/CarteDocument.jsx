import { useState } from 'react';
import { Download, Eye, ExternalLink, FileText, Heart } from 'lucide-react';
import Modale from './Modale.jsx';
import { useBibliotheque } from '../context/BibliothequeContext.jsx';
import { dateFr, extension, taille, urlTelechargement, nomTelechargement } from '../lib/outils.js';

function Apercu({ doc, onFermer }) {
  const ext = extension(doc.file_name);
  const image = ['jpg', 'jpeg', 'png', 'webp'].includes(ext);
  // La plupart des navigateurs mobiles n'affichent pas un PDF dans une page.
  const pdfIntegre = ext === 'pdf' && navigator.pdfViewerEnabled !== false;

  return (
    <Modale titre={doc.titre} onFermer={onFermer} large>
      {image && <img src={doc.file_url} alt={doc.titre} className="mx-auto max-h-[65vh] rounded-lg" />}
      {pdfIntegre && <iframe src={doc.file_url} title={`Aperçu de ${doc.titre}`} className="h-[65vh] w-full rounded-lg border-0" />}
      {!image && !pdfIntegre && (
        <p className="discret">
          {ext === 'pdf' ? 'Ouvrez le PDF dans un nouvel onglet pour le lire.' : "Ce format n'a pas d'aperçu : téléchargez le fichier."}
        </p>
      )}
      {ext === 'pdf' && (
        <a href={doc.file_url} target="_blank" rel="noreferrer" className="btn-secondaire mt-3">
          <ExternalLink size={16} aria-hidden /> Ouvrir dans un nouvel onglet
        </a>
      )}
    </Modale>
  );
}

export default function CarteDocument({ doc }) {
  const { favoris, basculerFavori, noterConsultation } = useBibliotheque();
  const [apercu, setApercu] = useState(false);
  const favori = favoris.includes(doc.id);
  const previsualisable = ['pdf', 'jpg', 'jpeg', 'png', 'webp'].includes(extension(doc.file_name));

  return (
    <article className="carte animate-apparition">
      <div className="flex items-start gap-3">
        <FileText className="mt-1 shrink-0 text-marque-600" aria-hidden />
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-semibold">{doc.titre}</h3>
          <p className="discret">{doc.matiere} · {doc.filiere_code} {doc.niveau} · S{doc.semestre}</p>
        </div>
        <button type="button" onClick={() => basculerFavori(doc.id)} aria-pressed={favori}
          aria-label={favori ? 'Retirer des favoris' : 'Ajouter aux favoris'} className="btn !px-2">
          <Heart size={20} aria-hidden className={favori ? 'fill-rose-600 text-rose-600' : 'text-slate-500'} />
        </button>
      </div>
      {doc.description && <p className="discret mt-2 line-clamp-2">{doc.description}</p>}
      <p className="discret mt-2 flex flex-wrap items-center gap-x-2">
        <span className="rounded-full bg-marque-100 px-2 py-0.5 text-xs font-semibold text-marque-800 dark:bg-marque-900 dark:text-marque-100">{doc.type}</span>
        {doc.enseignant && <span>{doc.enseignant}</span>}
        <span>{doc.annee}</span>
        <span>{taille(doc.file_size)}</span>
        <span>Ajouté le {dateFr(doc.created_at)}</span>
      </p>
      <div className="mt-3 flex gap-2">
        {previsualisable && (
          <button type="button" className="btn-secondaire flex-1" onClick={() => { setApercu(true); noterConsultation(doc.id); }}>
            <Eye size={16} aria-hidden /> Consulter
          </button>
        )}
        <a className="btn-principal flex-1" href={urlTelechargement(doc)} download={nomTelechargement(doc)} onClick={() => noterConsultation(doc.id)}>
          <Download size={16} aria-hidden /> Télécharger
        </a>
      </div>
      {apercu && <Apercu doc={doc} onFermer={() => setApercu(false)} />}
    </article>
  );
}
