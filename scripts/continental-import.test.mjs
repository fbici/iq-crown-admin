import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validateAdditions, questionId, checksumOf, references, normalizeText } from './continental-additions.mjs';
import { applyImport, buildBatch, memoryAdapter, TARGET_PROJECT_ID, BATCH_FORMAT, REPORT_FORMAT } from './continental-import.mjs';

const { rosterById, mobile } = references();

const existingFile = (questions, countryId = 'algeria') => ({
  name: `${countryId}.json`,
  data: { countryId, continentId: rosterById.get(countryId).continentId, status: 'draft', questions },
});

const question = (category, text, extra = {}) => ({
  category, text, options: ['Paris', 'Lyon', 'Marseille', 'Toulouse'],
  correctIndex: 0, explanation: 'Explication suffisamment longue pour le contrôle.',
  difficulty: 2, source: 'https://example.org/source', ...extra,
});

const baseline = { source: 'firestore', projectId: 'iq-arena-b7804', categories: [
  { countryId: 'algeria', category: 'algeria_culture', distinctValid: 12 },
] };

const validate = (files, options = {}) => validateAdditions(files, { baseline, rosterById, mobile, ...options });

test('identifiants déterministes et stables', () => {
  assert.equal(questionId('algeria', 'algeria_culture', 'Quelle est la capitale ?'), questionId('algeria', 'algeria_culture', 'QUELLE est la capitale !'));
  assert.notEqual(questionId('algeria', 'algeria_culture', 'Quelle est la capitale ?'), questionId('algeria', 'algeria_sport', 'Quelle est la capitale ?'));
  assert.match(questionId('algeria', 'algeria_culture', 'Quelle est la capitale ?'), /^continental_add_[0-9a-f]{20}$/);
  assert.equal(checksumOf({ a: 1, b: [2, 1] }), checksumOf({ b: [2, 1], a: 1 }));
});

test('un lot valide est accepté et plafonné au déficit', () => {
  const questions = Array.from({ length: 18 }, (_, i) => question('algeria_culture', `Question distincte numéro ${i} sur la culture algérienne ?`));
  const result = validate([existingFile(questions)]);
  assert.equal(result.questions.length, 18);
  assert.ok(result.questions.some(entry => entry.id === questionId('algeria', 'algeria_culture', questions[0].text)));
  assert.equal(result.countries[0].isNew, false);
});

test('la source, les choix et la difficulté sont obligatoires', () => {
  assert.throws(() => validate([existingFile([question('algeria_culture', 'Question valide suffisamment longue ?', { source: 'ftp://invalide' })])]), /source HTTP/);
  assert.throws(() => validate([existingFile([question('algeria_culture', 'Question valide suffisamment longue ?', { options: ['A', 'A', 'B', 'C'] })])]), /choix/);
  assert.throws(() => validate([existingFile([question('algeria_culture', 'Question valide suffisamment longue ?', { difficulty: 4 })])]), /difficulté/);
  assert.throws(() => validate([existingFile([question('algeria_culture', 'Question valide suffisamment longue ?', { correctIndex: 7 })])]), /correctIndex/);
  assert.throws(() => validate([existingFile([question('algeria_culture', 'Question valide suffisamment longue ?', { categorie: 'algeria_culture' })])]), /clé inconnue/);
});

test('les énoncés déjà présents ou dupliqués sont refusés', () => {
  const text = 'Question déjà présente dans la banque existante ?';
  const existing = { ids: new Set(), texts: new Set([normalizeText(text)]), textById: new Map() };
  assert.throws(() => validate([existingFile([question('algeria_culture', text)])], { existing }), /déjà présent dans la banque/);
  const twin = 'Question déjà présente dans la banque existante !';
  assert.throws(() => validate([existingFile([question('algeria_culture', text), question('algeria_sport', twin)])]), /déjà utilisé dans les ajouts/);
});

test('le déficit par catégorie fait autorité', () => {
  const questions = Array.from({ length: 19 }, (_, i) => question('algeria_culture', `Encore une question distincte numéro ${i} pour la culture ?`));
  assert.throws(() => validate([existingFile(questions)]), /déficit autorisé/);
  assert.throws(() => validate([existingFile([question('algeria_culture', 'Question hors thème du pays ?', { category: 'algeria_inconnue' })])]), /catégorie inconnue/);
});

test('la fiche d un pays nouveau exige huit catégories cohérentes', () => {
  const countryId = 'iceland';
  const row = rosterById.get(countryId);
  const categoryIds = ['islande_histoire'];
  const categories = categoryIds.map((id, order) => ({ id, name: id, description: '', color: 0xff1e88e5, icon: '', order, enabled: true, countryIds: [countryId] }));
  const bad = { name: `${countryId}.json`, data: {
    countryId, continentId: row.continentId, status: 'fiche',
    country: { id: countryId, name: 'Islande', countryCode: row.code, continentId: row.continentId, capital: 'Reykjavik', enabled: true, flagEmoji: 'x', color: 0xff1e88e5, categoryIds },
    categories, questions: [],
  } };
  assert.throws(() => validate([bad]), /huit catégories|flagEmoji/);
});

test('le lot ne contient que des ajouts et reste déterministe', () => {
  const questions = Array.from({ length: 18 }, (_, i) => question('algeria_culture', `Question distincte numéro ${i} sur la culture algérienne ?`));
  const first = validate([existingFile(questions)]);
  const shuffled = validate([existingFile([...questions].reverse())]);
  const a = buildBatch({ additions: first, baseline, createdAt: '2026-12-27T00:00:00.000Z' });
  const b = buildBatch({ additions: shuffled, baseline, createdAt: '2026-12-27T00:00:00.000Z' });
  assert.equal(a.report.checksum, b.report.checksum);
  assert.equal(a.batch.format, BATCH_FORMAT);
  assert.equal(a.report.format, REPORT_FORMAT);
  assert.equal(a.report.status, 'simulated');
  assert.equal(a.report.totals.questions, 18);
  assert.equal(a.report.totals.newCountries, 0);
  assert.equal(a.report.perCountry[0].categories[0].before, 12);
  assert.equal(a.report.perCountry[0].categories[0].after, 30);
  assert.equal(a.report.perCountry[0].categories[0].complete, true);
  assert.equal(a.report.incomplete.length, 0);
  assert.ok(a.report.guards.additionsOnly && a.report.guards.capRespected && a.report.guards.sourcesPresent);
  assert.ok(a.batch.questions.every(entry => entry.id.startsWith('continental_add_')));
});

const runImport = async (additions, { seed = {}, statePath = null, confirmation = TARGET_PROJECT_ID, tamper = null } = {}) => {
  const { batch, report } = buildBatch({ additions, baseline, createdAt: '2026-12-27T00:00:00.000Z' });
  const adapter = memoryAdapter(seed);
  const summary = await applyImport({ adapter, batch, report: tamper ? { ...report, ...tamper } : report, confirmation, statePath });
  return { adapter, summary, batch, report };
};

test('l import est rejouable et n écrase aucune question', async () => {
  const questions = Array.from({ length: 18 }, (_, i) => question('algeria_culture', `Question distincte numéro ${i} sur la culture algérienne ?`));
  const additions = validate([existingFile(questions)]);
  const first = await runImport(additions);
  assert.equal(first.summary.writtenQuestions, 18);
  const existingQuestion = first.adapter.store.questions.get(first.batch.questions[0].id);
  const second = await runImport(additions, { seed: { questions: Object.fromEntries(first.adapter.store.questions) } });
  assert.equal(second.summary.writtenQuestions, 0);
  assert.equal(second.summary.skippedExisting, 18);
  assert.deepEqual(second.adapter.store.questions.get(first.batch.questions[0].id), existingQuestion);

  const conflicting = { questions: { [first.batch.questions[0].id]: { ...first.batch.questions[0], text: 'Autre énoncé complètement différent pour éprouver le refus d écrasement.' } } };
  await assert.rejects(runImport(additions, { seed: conflicting }), /écriture refusée/);
});

test('les garde-fous de publication sont testés', async () => {
  const questions = Array.from({ length: 18 }, (_, i) => question('algeria_culture', `Question distincte numéro ${i} sur la culture algérienne ?`));
  const additions = validate([existingFile(questions)]);
  await assert.rejects(runImport(additions, { confirmation: 'autre-projet' }), /Confirmation du projet/);
  await assert.rejects(runImport(additions, { tamper: { status: 'approved' } }), /non simulé/);
  await assert.rejects(runImport(additions, { tamper: { checksum: 'sha256:0000' } }), /ne correspond plus au lot/);
});

test('l import reprend après une interruption sans doublon', async () => {
  const questions = Array.from({ length: 18 }, (_, i) => question('algeria_culture', `Question distincte numéro ${i} sur la culture algérienne ?`));
  const additions = validate([existingFile(questions)]);
  const dir = mkdtempSync(join(tmpdir(), 'continental-import-'));
  const statePath = join(dir, 'state.json');
  try {
    const { batch, report } = buildBatch({ additions, baseline, createdAt: '2026-12-27T00:00:00.000Z' });
    const interrupted = memoryAdapter({ failAfter: 5 });
    await assert.rejects(
      applyImport({ adapter: interrupted, batch, report, confirmation: TARGET_PROJECT_ID, statePath }),
      /interruption simulée/,
    );
    const partial = interrupted.store.questions.size;
    assert.ok(partial > 0 && partial < 18);
    const resumed = memoryAdapter({ questions: Object.fromEntries(interrupted.store.questions) });
    const summary = await applyImport({ adapter: resumed, batch, report, confirmation: TARGET_PROJECT_ID, statePath });
    assert.equal(summary.writtenQuestions, 18 - partial);
    assert.equal(summary.skippedExisting, partial);
    assert.equal(resumed.store.questions.size, 18);
    const fresh = memoryAdapter();
    await applyImport({ adapter: fresh, batch, report, confirmation: TARGET_PROJECT_ID, statePath: null });
    assert.equal(fresh.store.questions.size, 18);
    assert.deepEqual([...fresh.store.questions.keys()].sort(), [...resumed.store.questions.keys()].sort());
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

const newCountryFile = ({ status = 'ready', perCategory = 30 } = {}) => {
  const countryId = 'iceland';
  const row = rosterById.get(countryId);
  const names = { histoire: 'Histoire', culture: 'Culture', gastronomie: 'Gastronomie', sport: 'Sport', personnalites: 'Personnalités', musique: 'Musique', nature: 'Nature', geographie: 'Géographie' };
  const categoryIds = Object.keys(names).map(key => `${countryId}_${key}`);
  const categories = categoryIds.map((id, order) => ({
    id, name: names[id.slice(countryId.length + 1)], description: `${names[id.slice(countryId.length + 1)]} · Islande`,
    color: 0xff1e88e5, icon: '', order, enabled: true, countryIds: [countryId],
  }));
  const questions = categoryIds.flatMap(id => Array.from({ length: perCategory }, (_, i) =>
    question(id, `Question ${i + 1} sur ${id} de l Islande suffisamment longue ?`)));
  return { name: `${countryId}.json`, data: {
    countryId, continentId: row.continentId, status,
    country: {
      id: countryId, name: 'Islande', countryCode: row.code, continentId: row.continentId, capital: 'Reykjavik',
      enabled: true, flagEmoji: '🇮🇸', color: 0xff1e88e5, categoryIds,
    },
    categories, questions,
  } };
};

test('un pays nouveau complet est publié avec ses huit catégories', async () => {
  const additions = validate([newCountryFile()]);
  assert.equal(additions.countries[0].isNew, true);
  assert.equal(additions.countries[0].ready, true);
  assert.equal(additions.countries[0].missingQuestions, 0);
  const { batch, report } = buildBatch({ additions, baseline: { source: 'none', categories: [] }, createdAt: '2026-12-27T00:00:00.000Z' });
  assert.equal(report.totals.newCountries, 1);
  assert.equal(report.totals.countryDocuments, 1);
  assert.equal(report.totals.categoryDocuments, 8);
  assert.equal(report.totals.questions, 240);
  assert.equal(report.totals.deferredCountries, 0);
  assert.equal(report.deferred.length, 0);
  assert.equal(report.guards.newCountriesComplete, true);
  const adapter = memoryAdapter();
  const summary = await applyImport({ adapter, batch, report, confirmation: TARGET_PROJECT_ID, statePath: null });
  assert.equal(summary.createdCountries, 1);
  assert.equal(summary.createdCategories, 8);
  assert.equal(summary.writtenQuestions, 240);
  assert.equal(adapter.store.countries.get('iceland').categoryIds.length, 8);
  assert.equal(adapter.store.categories.get('iceland_histoire').questionCount, 30);
  const again = await applyImport({ adapter, batch, report, confirmation: TARGET_PROJECT_ID, statePath: null });
  assert.equal(again.createdCountries, 0);
  assert.equal(again.writtenQuestions, 0);
});

test('un pays nouveau incomplet est différé et jamais publié', async () => {
  const additions = validate([newCountryFile({ status: 'draft', perCategory: 12 })]);
  assert.equal(additions.countries[0].ready, false);
  assert.equal(additions.countries[0].missingQuestions, 8 * 18);
  const { batch, report } = buildBatch({ additions, baseline: { source: 'none', categories: [] }, createdAt: '2026-12-27T00:00:00.000Z' });
  assert.equal(batch.countries.length, 0);
  assert.equal(batch.questions.length, 0);
  assert.equal(report.totals.newCountries, 0);
  assert.equal(report.totals.deferredCountries, 1);
  assert.equal(report.totals.deferredQuestions, 96);
  assert.deepEqual(report.deferred[0], { countryId: 'iceland', status: 'draft', questionCount: 96, missingQuestions: 144 });
  await assert.rejects(
    applyImport({ adapter: memoryAdapter(), batch, report, confirmation: TARGET_PROJECT_ID, statePath: null }),
    /Lot vide/,
  );
});

test('le statut ready exige des catégories complètes et inversement', () => {
  assert.throws(() => validate([newCountryFile({ status: 'ready', perCategory: 12 })]), /statut « ready » alors que 144 questions manquent/);
  assert.throws(() => validate([newCountryFile({ status: 'draft', perCategory: 30 })]), /passez le statut à « ready »/);
});

test('l import refuse un pays nouveau qui ne serait pas complet', async () => {
  const additions = validate([newCountryFile()]);
  const { batch, report } = buildBatch({ additions, baseline: { source: 'none', categories: [] }, createdAt: '2026-12-27T00:00:00.000Z' });
  batch.countries[0].categories[0].questionCount = 7;
  const tampered = { ...report, checksum: checksumOf(batch) };
  await assert.rejects(
    applyImport({ adapter: memoryAdapter(), batch, report: tampered, confirmation: TARGET_PROJECT_ID, statePath: null }),
    /sous 30\. Un pays nouveau n est publié que complet/,
  );
});
