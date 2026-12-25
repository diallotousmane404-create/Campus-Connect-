// Réglages de l'application. Filières, niveaux, semestres et types sont en base.
export const APP = {
  nom: 'Campus Connect',
  etablissement: 'UFR Sciences et Technologies, UASZ',
  apk: 'https://github.com/diallotousmane404-create/Campus-Connect-/releases/latest/download/campus-connect.apk',
  disciplines: ['Mathématiques', 'Physique', 'Informatique'],
  bucket: 'documents',
  tailleMax: 20 * 1024 * 1024,
  parPage: 20,
  formats: {
    pdf: 'application/pdf',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
  },
};
