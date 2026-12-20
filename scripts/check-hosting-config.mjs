import { readFile } from 'node:fs/promises';
import { loadEnv } from 'vite';

const env = loadEnv('production', process.cwd(), 'VITE_FIREBASE_');
const required = ['API_KEY', 'AUTH_DOMAIN', 'PROJECT_ID', 'STORAGE_BUCKET', 'MESSAGING_SENDER_ID', 'APP_ID'];
const missing = required.filter(key => {
  const value = env[`VITE_FIREBASE_${key}`]?.trim();
  return !value || /^(YOUR_|CHANGE_ME)/i.test(value);
});
if (missing.length) {
  console.error(`Déploiement Hosting annulé : configuration de production manquante (${missing.join(', ')}).`);
  process.exit(1);
}
const { projects } = JSON.parse(await readFile('.firebaserc', 'utf8'));
if (env.VITE_FIREBASE_PROJECT_ID !== projects.default) {
  console.error('Déploiement Hosting annulé : le projet du build ne correspond pas à la cible Firebase.');
  process.exit(1);
}
