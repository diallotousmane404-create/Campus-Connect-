import { Link } from 'react-router-dom';
import { Vide } from '../components/Etats.jsx';

export default function Introuvable() {
  return <Vide titre="Page introuvable"><Link to="/" className="underline">Retour à l'accueil</Link></Vide>;
}
