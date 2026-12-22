import { auditBank } from './continental-bank-audit.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { plan, roster } from './continental-plan.mjs';

const projectId = 'iq-arena-b7804';
const [mode, path, confirmation, ...extra] = process.argv.slice(2);
if (!path || extra.length || !['baseline', 'audit', 'bank-audit', 'apply'].includes(mode)
  || (mode === 'apply' ? confirmation !== projectId : confirmation !== undefined)) {
  console.error('Usage : node scripts/publish-continental.mjs baseline|audit|bank-audit rapport.json\n       node scripts/publish-continental.mjs apply rapport.json iq-arena-b7804');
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
    if (mode === 'bank-audit') {
      const [countries, questions] = await Promise.all([
        db.collection('countries').select('categoryIds').get(),
        db.collection('questions').select('countryId', 'category', 'text', 'options', 'correctIndex').get(),
      ]);
      const bank = auditBank(countries.docs.map(doc => ({ ...doc.data(), id: doc.id })), questions.docs.map(doc => doc.data()));
      writeFileSync(path, JSON.stringify({ source: 'firestore', projectId, ...bank }, null, 2) + '\n', { flag: 'wx' });
      console.log(`${bank.categories.length} catégories : ${bank.categoriesBelowTarget} sous 30, ${bank.categoriesAtTarget} à 30, ${bank.categoriesAboveTarget} au-dessus.`);
    } else {
      const current = await load();
      if (mode === 'audit') {
        writeFileSync(path, JSON.stringify(current, null, 2) + '\n', { flag: 'wx' });
        console.log(`${current.covered}/195 représentés, ${current.entries.length} fiches à relire, ${current.missingWithoutStarter.length} absents sans lot.`);
      } else {
        const approved = JSON.parse(readFileSync(path, 'utf8'));
        if (JSON.stringify(approved) !== JSON.stringify(current)) throw new Error('Le rapport ne correspond plus à Firestore ou aux données préparées. Refaites l’audit.');
        if (current.unresolved.length || current.conflicts.length || current.duplicates.length) throw new Error('Identifiants non résolus, incohérents ou multiples : corrigez la correspondance avant toute écriture.');
        // The previous one-category importer must not publish this editorial draft.
        // A complete, reviewed bank needs a resumable import with one batch per country.
        throw new Error(`Publication désactivée : lot éditorial non validé (${current.editorial.draftedQuestions}/${current.editorial.expectedQuestions} questions).`);
      }
    }
  } finally { await db.terminate(); }
}
