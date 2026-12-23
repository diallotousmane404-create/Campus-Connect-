import { Smartphone } from 'lucide-react';
import { APP } from '../config/app.js';

// Proposé sur Android et ordinateur ; masqué dans l'application elle-même et sur iPhone.
export default function BoutonApk() {
  const agent = navigator.userAgent;
  if (/CampusConnectApp|iPhone|iPad|iPod/.test(agent)) return null;
  return (
    <a href={APP.apk} className="btn-secondaire w-full">
      <Smartphone size={18} aria-hidden /> Télécharger l’application Android (APK)
    </a>
  );
}
