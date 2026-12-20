import { readFileSync, writeFileSync } from 'node:fs';
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { plan, roster } from './continental-plan.mjs';

const projectId = 'iq-arena-b7804';
const [mode, path, confirmation, ...extra] = process.argv.slice(2);
if (!path || extra.length || !['baseline', 'audit', 'apply'].includes(mode)
  || (mode === 'apply' ? confirmation !== projectId : confirmation !== undefined)) {
  console.error('Usage : node scripts/publish-continental.mjs baseline|audit rapport.json\n       node scripts/publish-continental.mjs apply rapport.json iq-arena-b7804');
  process.exit(1);
}

if (mode === 'baseline') {
  const known = roster.filter(row => row.legacy);
  writeFileSync(path, JSON.stringify({ source: 'static-only', ...plan(known, known.map(({ id }) => ({ countryId: id }))) }, null, 2) + '\n', { flag: 'wx' });
} else {
  if (process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Retirez FIRESTORE_EMULATOR_HOST : ce script cible le projet indiqué.');
  const db = getFirestore(initializeApp({ projectId, credential: applicationDefault() }));
  const load = async () => {
    const [countries, questions] = await Promise.all([db.collection('countries').get(), db.collection('questions').select('countryId').get()]);
    return { source: 'firestore', projectId, ...plan(countries.docs.map(doc => ({ ...doc.data(), id: doc.id })), questions.docs.map(doc => doc.data())) };
  };
  try {
    const current = await load();
    if (mode === 'audit') {
      writeFileSync(path, JSON.stringify(current, null, 2) + '\n', { flag: 'wx' });
      console.log(`${current.covered}/195 représentés, ${current.entries.length} lots prêts à examiner, ${current.missingWithoutStarter.length} absents sans lot.`);
    } else {
      const approved = JSON.parse(readFileSync(path, 'utf8'));
      if (JSON.stringify(approved) !== JSON.stringify(current)) throw new Error('Le rapport ne correspond plus à Firestore ou aux données préparées. Refaites l’audit.');
      if (current.unresolved.length || current.conflicts.length || current.duplicates.length) throw new Error('Identifiants non résolus, incohérents ou multiples : corrigez la correspondance avant toute écriture.');
      if (current.entries.length === 0) throw new Error('Rien à publier.');
      const batch = db.batch();
      const published = [];
      const add = (collection, row) => {
        const ref = db.collection(collection).doc(row.id);
        batch.create(ref, { ...row, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
        published.push(ref);
      };
      for (const { country, category, questions } of current.entries) {
        add('countries', country);
        add('country_categories', category);
        questions.forEach(question => add('questions', question));
      }
      if (published.length > 500) throw new Error('Lot supérieur à la limite prévue.');
      const output = `${path}.published.json`;
      writeFileSync(output, JSON.stringify({ ...approved, status: 'pending-verification' }, null, 2) + '\n', { flag: 'wx' });
      await batch.commit();
      const documents = await db.getAll(...published);
      if (documents.some(doc => !doc.exists)) throw new Error('Écriture envoyée, vérification incomplète. Relancez un audit, ne réécrivez pas les données.');
      const after = await load();
      writeFileSync(output, JSON.stringify({ ...approved, status: 'verified', coveredAfter: after.covered, verifiedDocuments: documents.map(doc => doc.ref.path) }, null, 2) + '\n');
      console.log(`Publication vérifiée : ${documents.length} documents. Référentiel couvert : ${after.covered}/195.`);
    }
  } finally { await db.terminate(); }
}
