import { auditBank } from './continental-bank-audit.mjs';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { baselineFromExport, loadAdditions, loadExistingFromExport, normalizeText } from './continental-additions.mjs';
import { applyImport, buildBatch, firestoreAdapter, TARGET_PROJECT_ID } from './continental-import.mjs';
import { plan, roster } from './continental-plan.mjs';

const projectId = TARGET_PROJECT_ID;
const usage = () => {
  console.error(`Usage :
  node scripts/publish-continental.mjs baseline rapport.json
  node scripts/publish-continental.mjs audit rapport.json
  node scripts/publish-continental.mjs bank-audit rapport.json
  node scripts/publish-continental.mjs simulate rapport.json [export-firestore.json]
  node scripts/publish-continental.mjs apply rapport.json ${projectId} [export-firestore.json]
  node scripts/publish-continental.mjs compare avant.json apres.json rapport.json`);
  process.exit(1);
};

const args = process.argv.slice(2);
const [mode, first, second, third] = args;
const expected = { baseline: [2, 2], audit: [2, 2], 'bank-audit': [2, 2], simulate: [2, 3], apply: [3, 4], compare: [4, 4] }[mode];
if (!expected || args.length < expected[0] || args.length > expected[1]) usage();
if (mode === 'apply' && second !== projectId) usage();

const batchPathFor = path => path.replace(/\.json$/, '.batch.json');

if (mode === 'baseline') {
  const known = roster.filter(row => row.legacy);
  writeFileSync(first, JSON.stringify({ source: 'static-only', ...plan(known, known.map(({ id }) => ({ countryId: id }))) }, null, 2) + '\n', { flag: 'wx' });
} else if (mode === 'compare') {
  const before = JSON.parse(readFileSync(first, 'utf8'));
  const after = JSON.parse(readFileSync(second, 'utf8'));
  if (before.source !== 'firestore' || after.source !== 'firestore' || before.projectId !== projectId || after.projectId !== projectId) {
    throw new Error('Deux rapports bank-audit Firestore sont attendus.');
  }
  const key = row => `${row.countryId}|${row.category}`;
  const beforeMap = new Map(before.categories.map(row => [key(row), row]));
  const deltas = after.categories.map(row => {
    const previous = beforeMap.get(key(row));
    return { countryId: row.countryId, category: row.category, before: previous?.distinctValid ?? 0, after: row.distinctValid, added: row.distinctValid - (previous?.distinctValid ?? 0) };
  }).filter(row => row.added !== 0).sort((a, b) => a.countryId.localeCompare(b.countryId) || a.category.localeCompare(b.category));
  const report = {
    source: 'bank-audit-compare', projectId, at: new Date().toISOString(),
    categoriesBefore: before.categories.length, categoriesAfter: after.categories.length,
    questionsBefore: before.categories.reduce((n, row) => n + row.distinctValid, 0),
    questionsAfter: after.categories.reduce((n, row) => n + row.distinctValid, 0),
    newCategories: after.categories.filter(row => !beforeMap.has(key(row))).map(row => ({ countryId: row.countryId, category: row.category })),
    removedCategories: before.categories.filter(row => !after.categories.some(other => key(other) === key(row))).map(row => ({ countryId: row.countryId, category: row.category })),
    deltas,
  };
  writeFileSync(third, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(`${deltas.length} catégories modifiées, ${report.questionsBefore} → ${report.questionsAfter} questions distinctes valides.`);
} else if (mode === 'simulate') {
  const exportPath = second;
  let baseline = null;
  let existing = null;
  if (exportPath) {
    if (!existsSync(exportPath)) throw new Error(`Export introuvable : ${exportPath}`);
    baseline = baselineFromExport(exportPath);
    existing = loadExistingFromExport(exportPath);
  } else if (existsSync(new URL('../continental-audit-banque.json', import.meta.url))) {
    baseline = JSON.parse(readFileSync(new URL('../continental-audit-banque.json', import.meta.url), 'utf8'));
  } else {
    throw new Error('Fournissez l export Firestore ou créez continental-audit-banque.json avec bank-audit.');
  }
  const additions = loadAdditions({ baseline, existing });
  const { batch, report } = buildBatch({ additions, baseline, existing, createdAt: new Date().toISOString() });
  writeFileSync(first, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  writeFileSync(batchPathFor(first), JSON.stringify(batch, null, 2) + '\n', { flag: 'wx' });
  console.log(`Simulation : ${report.totals.questions} questions, ${report.totals.countries} pays (${report.totals.newCountries} nouveaux), ${report.totals.categoriesTouched} catégories, ${report.incomplete.length} encore sous 30, ${report.totals.deferredCountries} pays nouveaux différés.`);
  console.log(`Lot : ${batchPathFor(first)} — checksum ${report.checksum}`);
  console.log('Aucune écriture Firestore. L import exige : apply ' + first + ' ' + projectId);
} else {
  if (process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Retirez FIRESTORE_EMULATOR_HOST : ce script cible le projet indiqué.');
  const db = getFirestore(initializeApp({ projectId, credential: applicationDefault() }));
  try {
    if (mode === 'bank-audit') {
      const [countries, questions] = await Promise.all([
        db.collection('countries').select('categoryIds').get(),
        db.collection('questions').select('countryId', 'category', 'text', 'options', 'correctIndex').get(),
      ]);
      const bank = auditBank(countries.docs.map(doc => ({ ...doc.data(), id: doc.id })), questions.docs.map(doc => doc.data()));
      writeFileSync(first, JSON.stringify({ source: 'firestore', projectId, ...bank }, null, 2) + '\n', { flag: 'wx' });
      console.log(`${bank.categories.length} catégories : ${bank.categoriesBelowTarget} sous 30, ${bank.categoriesAtTarget} à 30, ${bank.categoriesAboveTarget} au-dessus.`);
    } else if (mode === 'audit') {
      const [countries, questions] = await Promise.all([db.collection('countries').get(), db.collection('questions').select('countryId').get()]);
      const current = plan(countries.docs.map(doc => ({ ...doc.data(), id: doc.id })), questions.docs.map(doc => doc.data()));
      writeFileSync(first, JSON.stringify({ source: 'firestore', projectId, ...current }, null, 2) + '\n', { flag: 'wx' });
      console.log(`${current.covered}/195 représentés, ${current.entries.length} fiches à relire, ${current.missingWithoutStarter.length} absents sans lot.`);
    } else {
      const report = JSON.parse(readFileSync(first, 'utf8'));
      const batch = JSON.parse(readFileSync(batchPathFor(first), 'utf8'));
      const exportPath = third;
      if (exportPath) {
        const existing = loadExistingFromExport(exportPath);
        for (const question of batch.questions) {
          const previous = existing.textById.get(question.id);
          if (previous === undefined) continue;
          if (previous !== normalizeText(question.text)) {
            throw new Error(`Pré-vol refusé : l identifiant ${question.id} existe déjà dans la banque avec un autre énoncé. Refaites la simulation.`);
          }
        }
      }
      const summary = await applyImport({ adapter: firestoreAdapter(db), batch, report, confirmation: second, statePath: new URL('../.continental-import-state.json', import.meta.url) });
      console.log(`Import terminé : ${summary.writtenQuestions} questions écrites, ${summary.skippedExisting} déjà présentes, ${summary.createdCountries} pays créés, ${summary.createdCategories} catégories créées, ${summary.appliedCountries} pays appliqués (${summary.resumedCountries} repris).`);
      console.log('Contrôle après import : node scripts/publish-continental.mjs bank-audit continental-audit-apres.json');
    }
  } finally { await db.terminate(); }
}
