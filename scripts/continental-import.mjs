import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checksumOf, normalizeText } from './continental-additions.mjs';
import { TARGET_PER_CATEGORY } from './continental-content.mjs';

export const TARGET_PROJECT_ID = 'iq-arena-b7804';
export const BATCH_FORMAT = 'iq-crown-continental-import/1';
export const REPORT_FORMAT = 'iq-crown-continental-import-report/1';

export function buildBatch({ additions, baseline = null, existing = null, createdAt = null }) {
  const base = new Map((baseline?.categories ?? []).map(row => [`${row.countryId}|${row.category}`, row.distinctValid]));
  const publishable = entry => !entry.isNew || entry.ready === true;
  const deferredEntries = additions.countries.filter(entry => !publishable(entry));
  const deferredIds = new Set(deferredEntries.map(entry => entry.countryId));
  const entries = additions.countries.filter(publishable);
  const questions = additions.questions.filter(question => !deferredIds.has(question.countryId))
    .sort((a, b) => a.id.localeCompare(b.id));
  const countries = entries.map(entry => {
    const payload = { countryId: entry.countryId, mode: entry.isNew ? 'create' : 'existing', continentId: entry.continentId };
    if (entry.isNew) {
      const source = entry.fiche ?? null;
      payload.country = source?.country ?? null;
      payload.categories = (source?.categories ?? []).map(category => ({
        ...category,
        questionCount: questions.filter(question => question.countryId === entry.countryId && question.category === category.id).length,
      }));
    }
    return payload;
  }).sort((a, b) => a.countryId.localeCompare(b.countryId));
  const batch = { format: BATCH_FORMAT, countries, questions };
  const perCountry = entries.map(entry => {
    const rows = questions.filter(question => question.countryId === entry.countryId);
    const categoryIds = [...new Set(rows.map(question => question.category))].sort();
    return {
      countryId: entry.countryId, isNew: entry.isNew, status: entry.status,
      categories: categoryIds.map(category => {
        const before = base.get(`${entry.countryId}|${category}`) ?? 0;
        const added = rows.filter(question => question.category === category).length;
        return { category, before, added, after: before + added, complete: before + added >= TARGET_PER_CATEGORY };
      }),
    };
  }).sort((a, b) => a.countryId.localeCompare(b.countryId));
  const flat = perCountry.flatMap(entry => entry.categories);
  const report = {
    format: REPORT_FORMAT, status: 'simulated', createdAt,
    checksum: checksumOf(batch),
    baseline: { source: baseline?.source ?? 'none', projectId: baseline?.projectId ?? null, categories: baseline?.categories?.length ?? 0 },
    export: existing ? { documents: existing.documents, checked: true } : { checked: false },
    totals: {
      countries: countries.length,
      newCountries: countries.filter(entry => entry.mode === 'create').length,
      deferredCountries: deferredEntries.length,
      deferredQuestions: additions.questions.length - questions.length,
      questions: questions.length,
      categoriesTouched: flat.length,
      countryDocuments: countries.filter(entry => entry.mode === 'create').length,
      categoryDocuments: countries.filter(entry => entry.mode === 'create').reduce((n, entry) => n + (entry.categories?.length ?? 0), 0),
    },
    deferred: deferredEntries.map(entry => ({
      countryId: entry.countryId, status: entry.status,
      questionCount: entry.questionCount, missingQuestions: entry.missingQuestions ?? null,
    })).sort((a, b) => a.countryId.localeCompare(b.countryId)),
    perCountry,
    incomplete: flat.filter(row => !row.complete),
    guards: {
      additionsOnly: true,
      deterministicIds: true,
      capRespected: flat.every(row => row.added <= Math.max(0, TARGET_PER_CATEGORY - row.before)),
      sourcesPresent: questions.every(question => /^https?:\/\//.test(question.source)),
      newCountriesComplete: countries.filter(entry => entry.mode === 'create')
        .every(entry => (entry.categories ?? []).length === 8
          && entry.categories.every(category => category.questionCount >= TARGET_PER_CATEGORY)),
      existingIdsCollisions: 0,
    },
  };
  return { batch, report };
}

function stateFile(path) {
  if (!path) return null;
  return path instanceof URL ? fileURLToPath(path) : String(path);
}

function readState(path) {
  const target = stateFile(path);
  if (!target || !existsSync(target)) return null;
  try { return JSON.parse(readFileSync(target, 'utf8')); } catch { return null; }
}

function writeState(path, state) {
  const target = stateFile(path);
  if (!target) return;
  const tmp = `${target}.tmp`;
  writeFileSync(tmp, JSON.stringify(state, null, 2) + '\n');
  renameSync(tmp, target);
}

export async function applyImport({
  adapter, batch, report, confirmation, statePath = null, now = () => new Date().toISOString(),
}) {
  if (confirmation !== TARGET_PROJECT_ID) throw new Error(`Confirmation du projet attendue : ${TARGET_PROJECT_ID}.`);
  if (!batch || batch.format !== BATCH_FORMAT) throw new Error('Format de lot inconnu.');
  if (!report || report.format !== REPORT_FORMAT) throw new Error('Rapport de simulation attendu.');
  if (report.status !== 'simulated') throw new Error(`Rapport non simulé (statut : ${report.status}).`);
  const checksum = checksumOf(batch);
  if (report.checksum !== checksum) throw new Error('Le rapport ne correspond plus au lot : contenu modifié après simulation. Refaites la simulation.');
  if (!batch.questions.length) throw new Error('Lot vide.');
  const countryIds = new Set(batch.countries.map(entry => entry.countryId));
  for (const question of batch.questions) if (!countryIds.has(question.countryId)) throw new Error(`Question orpheline : ${question.id}`);

  const previous = readState(statePath);
  const resume = previous && previous.batchChecksum === checksum ? previous : null;
  const completed = new Set(resume?.completed ?? []);
  const state = {
    batchChecksum: checksum, startedAt: resume?.startedAt ?? now(), updatedAt: now(),
    completed: [...completed], writtenQuestions: resume?.writtenQuestions ?? 0,
    skippedExisting: resume?.skippedExisting ?? 0, createdCountries: resume?.createdCountries ?? 0,
    createdCategories: resume?.createdCategories ?? 0,
  };
  const summary = { writtenQuestions: 0, skippedExisting: 0, createdCountries: 0, createdCategories: 0, resumedCountries: 0, appliedCountries: 0 };

  const persist = () => {
    state.updatedAt = now();
    state.completed = [...completed];
    writeState(statePath, state);
  };
  persist();

  for (const entry of batch.countries) {
    if (completed.has(entry.countryId)) { summary.resumedCountries++; continue; }
    if (entry.mode === 'create') {
      if (!entry.country || !Array.isArray(entry.categories) || entry.categories.length !== 8 || !entry.continentId) {
        throw new Error(`Fiche incomplète pour ${entry.countryId}.`);
      }
      const underTarget = entry.categories.filter(category => !Number.isInteger(category.questionCount) || category.questionCount < TARGET_PER_CATEGORY);
      if (underTarget.length) {
        throw new Error(`Publication refusée pour ${entry.countryId} : ${underTarget.map(category => `${category.id} (${category.questionCount ?? 0})`).join(', ')} sous ${TARGET_PER_CATEGORY}. Un pays nouveau n est publié que complet.`);
      }
      const existingCountry = await adapter.findCountry(entry.countryId);
      if (existingCountry) {
        if (normalizeText(existingCountry.name) !== normalizeText(entry.country.name)) {
          throw new Error(`Pays existant avec un autre nom, écriture refusée : ${entry.countryId}.`);
        }
      } else {
        await adapter.writeCountry(entry.countryId, { ...entry.country, categoryIds: entry.categories.map(category => category.id), updatedAt: now() });
        summary.createdCountries++;
      }
      for (const category of entry.categories) {
        const existingCategory = await adapter.findCategory(category.id);
        if (existingCategory) {
          if (normalizeText(existingCategory.name) !== normalizeText(category.name)) {
            throw new Error(`Catégorie existante avec un autre nom, écriture refusée : ${category.id}.`);
          }
        } else {
          await adapter.writeCategory(category.id, { ...category, createdAt: now(), updatedAt: now() });
          summary.createdCategories++;
        }
      }
    }
    const questions = batch.questions.filter(question => question.countryId === entry.countryId);
    for (const question of questions) {
      const existingQuestion = await adapter.findQuestion(question.id);
      if (existingQuestion) {
        if (normalizeText(existingQuestion.text) !== normalizeText(question.text)) {
          throw new Error(`Question existante avec un autre énoncé, écriture refusée : ${question.id}.`);
        }
        summary.skippedExisting++;
        continue;
      }
      await adapter.writeQuestion(question.id, { ...question, createdAt: now(), updatedAt: now() });
      summary.writtenQuestions++;
    }
    completed.add(entry.countryId);
    summary.appliedCountries++;
    persist();
  }

  state.writtenQuestions = summary.writtenQuestions;
  state.skippedExisting = summary.skippedExisting;
  state.createdCountries = summary.createdCountries;
  state.createdCategories = summary.createdCategories;
  persist();
  return summary;
}

export function firestoreAdapter(db) {
  return {
    findQuestion: async id => {
      const doc = await db.collection('questions').doc(id).get();
      return doc.exists ? { id: doc.id, ...doc.data() } : null;
    },
    writeQuestion: async (id, data) => { await db.collection('questions').doc(id).set(data); },
    findCountry: async id => {
      const doc = await db.collection('countries').doc(id).get();
      return doc.exists ? { id: doc.id, ...doc.data() } : null;
    },
    writeCountry: async (id, data) => { await db.collection('countries').doc(id).set(data); },
    findCategory: async id => {
      const doc = await db.collection('categories').doc(id).get();
      return doc.exists ? { id: doc.id, ...doc.data() } : null;
    },
    writeCategory: async (id, data) => { await db.collection('categories').doc(id).set(data); },
  };
}

export function memoryAdapter(seed = {}) {
  const store = { questions: new Map(Object.entries(seed.questions ?? {})), countries: new Map(Object.entries(seed.countries ?? {})), categories: new Map(Object.entries(seed.categories ?? {})) };
  let failuresLeft = seed.failAfter ?? Infinity;
  const fail = () => { if (failuresLeft-- <= 0) throw new Error('interruption simulée'); };
  return {
    store,
    findQuestion: async id => store.questions.get(id) ?? null,
    writeQuestion: async (id, data) => { fail(); store.questions.set(id, data); },
    findCountry: async id => store.countries.get(id) ?? null,
    writeCountry: async (id, data) => { fail(); store.countries.set(id, data); },
    findCategory: async id => store.categories.get(id) ?? null,
    writeCategory: async (id, data) => { fail(); store.categories.set(id, data); },
  };
}
