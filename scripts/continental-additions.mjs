import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { TARGET_PER_CATEGORY } from './continental-content.mjs';

export const ADDITIONS_DIR = new URL('../content/continental/additions/', import.meta.url);
export const MOBILE_CATEGORIES_PATH = new URL('../src/data/continental-mobile-categories.json', import.meta.url);
export const ROSTER_PATH = new URL('../src/data/continental-roster.json', import.meta.url);
const QUESTION_KEYS = ['category', 'text', 'options', 'correctIndex', 'explanation', 'difficulty', 'source'];
const OPTIONAL_KEYS = ['timeLimitSeconds'];

export const normalizeText = value => typeof value === 'string'
  ? value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  : '';

export const questionId = (countryId, category, text) =>
  'continental_add_' + createHash('sha256').update(`${countryId}|${category}|${normalizeText(text)}`).digest('hex').slice(0, 20);

export const canonical = value => JSON.stringify(value, (_, entry) =>
  entry && typeof entry === 'object' && !Array.isArray(entry)
    ? Object.fromEntries(Object.keys(entry).sort().map(key => [key, entry[key]])) : entry);

export const checksumOf = payload => 'sha256:' + createHash('sha256').update(canonical(payload)).digest('hex');

export const isHttpUrl = value => typeof value === 'string' && /^https?:\/\/\S+$/.test(value.trim());

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8').replace(/^﻿/, ''));
}

export function references() {
  const roster = readJson(ROSTER_PATH);
  const mobile = readJson(MOBILE_CATEGORIES_PATH).categories;
  return { roster, mobile, rosterById: new Map(roster.map(row => [row.id, row])) };
}

export function readAdditionFiles(dir = ADDITIONS_DIR) {
  return readdirSync(dir).filter(name => name.endsWith('.json')).sort()
    .map(name => ({ name, path: new URL(name, dir), data: readJson(new URL(name, dir)) }));
}

export function baselineMap(baseline) {
  const map = new Map();
  for (const row of baseline?.categories ?? []) map.set(`${row.countryId}|${row.category}`, row.distinctValid);
  return map;
}

export function validateQuestion(question, context, allowedCategories, errors) {
  const where = `${context} : `;
  if (!question || typeof question !== 'object' || Array.isArray(question)) { errors.push(`${where}question invalide`); return; }
  const keys = Object.keys(question);
  for (const key of keys) if (!QUESTION_KEYS.includes(key) && !OPTIONAL_KEYS.includes(key)) errors.push(`${where}clé inconnue « ${key} »`);
  const missing = QUESTION_KEYS.filter(key => !(key in question));
  for (const key of missing) errors.push(`${where}clé manquante « ${key} »`);
  if (missing.length) return;
  const { category, text, options, correctIndex, explanation, difficulty, source, timeLimitSeconds = 30 } = question;
  if (typeof category !== 'string' || !allowedCategories.has(category)) {
    errors.push(`${where}catégorie inconnue pour ce pays : ${JSON.stringify(category)}`);
  }
  if (typeof text !== 'string' || text.trim().length < 12 || text !== text.trim()) errors.push(`${where}énoncé trop court ou mal nettoyé`);
  if (!Array.isArray(options) || options.length !== 4) { errors.push(`${where}quatre choix attendus`); return; }
  if (options.some(option => typeof option !== 'string' || !option.trim() || option !== option.trim())) errors.push(`${where}choix vide ou mal nettoyé`);
  if (new Set(options).size !== 4) errors.push(`${where}choix non distincts`);
  if (new Set(options.map(normalizeText)).size !== 4) errors.push(`${where}choix identiques après normalisation`);
  if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) errors.push(`${where}correctIndex hors 0-3`);
  if (typeof explanation !== 'string' || explanation.trim().length < 10 || explanation !== explanation.trim()) errors.push(`${where}explication trop courte ou mal nettoyée`);
  if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 3) errors.push(`${where}difficulté hors 1-3`);
  if (!isHttpUrl(source)) errors.push(`${where}source HTTP(S) absente ou invalide`);
  if (!Number.isInteger(timeLimitSeconds) || timeLimitSeconds < 10 || timeLimitSeconds > 120) errors.push(`${where}timeLimitSeconds hors 10-120`);
}

function validateFiche(file, entry, rosterById, errors) {
  const { countryId, country, categories } = entry;
  const where = `${file} : `;
  if (!country || typeof country !== 'object') { errors.push(`${where}fiche de pays manquante pour un pays candidat`); return null; }
  if (!Array.isArray(categories) || categories.length !== 8) { errors.push(`${where}huit catégories attendues`); return null; }
  if (country.id !== countryId) errors.push(`${where}country.id ≠ nom de fichier`);
  const rosterRow = rosterById.get(countryId);
  if (!rosterRow) errors.push(`${where}pays absent du référentiel continental`);
  else {
    if (country.countryCode !== rosterRow.code) errors.push(`${where}code ISO ≠ référentiel (${country.countryCode} ≠ ${rosterRow.code})`);
    if (country.continentId !== rosterRow.continentId) errors.push(`${where}continent ≠ référentiel`);
    if (['AQ', 'TW'].includes(rosterRow.code)) errors.push(`${where}code hors référence ONU (${rosterRow.code})`);
  }
  if (country.continentId !== entry.continentId) errors.push(`${where}continentId du fichier ≠ fiche`);
  const expectedFlag = String.fromCodePoint(...Array.from(country.countryCode ?? '', letter => 0x1f1e6 + letter.charCodeAt(0) - 65));
  if (country.flagEmoji !== expectedFlag) errors.push(`${where}flagEmoji incohérent avec le code ISO`);
  if (!Number.isInteger(country.color)) errors.push(`${where}color entier attendu`);
  if (country.enabled !== true) errors.push(`${where}enabled doit être true`);
  const ids = categories.map(category => category.id);
  if (new Set(ids).size !== ids.length) errors.push(`${where}identifiants de catégorie dupliqués`);
  for (const category of categories) {
    if (typeof category.id !== 'string' || !category.id.startsWith(`${countryId}_`)) errors.push(`${where}identifiant de catégorie non préfixé : ${category.id}`);
    if (typeof category.name !== 'string' || !category.name.trim()) errors.push(`${where}nom de catégorie manquant : ${category.id}`);
    if (!Number.isInteger(category.order) || category.order < 0) errors.push(`${where}order invalide : ${category.id}`);
    if (category.enabled !== true) errors.push(`${where}enabled doit être true : ${category.id}`);
    if (!Array.isArray(category.countryIds) || category.countryIds.length !== 1 || category.countryIds[0] !== countryId) errors.push(`${where}countryIds incohérent : ${category.id}`);
    if (!Number.isInteger(category.color)) errors.push(`${where}color entier attendu : ${category.id}`);
    if ('questionCount' in category) errors.push(`${where}questionCount sera recalculé à l import : ${category.id}`);
  }
  if (JSON.stringify(country.categoryIds ?? []) !== JSON.stringify(ids)) errors.push(`${where}country.categoryIds ≠ liste des catégories`);
  return { country, categories };
}

export function validateAdditions(files, { baseline = null, existing = null, rosterById, mobile } = {}) {
  const errors = [];
  const seenTexts = new Map();
  const seenIds = new Map();
  const perCategory = new Map();
  const questions = [];
  const countries = [];
  const base = baselineMap(baseline);
  const existingTexts = existing?.texts ?? new Set();
  const existingIds = existing?.ids ?? new Set();

  for (const { name, data } of files) {
    const countryId = typeof data?.countryId === 'string' ? data.countryId : '';
    const context = name;
    if (!countryId || name !== `${countryId}.json`) { errors.push(`${context} : countryId absent ou ≠ nom de fichier`); continue; }
    if (!['fiche', 'draft', 'ready'].includes(data.status)) errors.push(`${context} : status doit être fiche|draft|ready`);
    if (data.continentId !== undefined && typeof data.continentId !== 'string') errors.push(`${context} : continentId invalide`);
    const known = mobile?.[countryId];
    const isNew = !known;
    if (!isNew && (data.country !== undefined || data.categories !== undefined)) {
      errors.push(`${context} : pays existant déjà présent dans le jeu, la fiche et les catégories ne sont pas rédigées ici`);
    }
    if (isNew && (!data.country || !data.categories)) { errors.push(`${context} : pays nouveau, fiche et catégories obligatoires`); continue; }
    const allowed = new Set(known ?? (data.categories ?? []).map(category => category.id));
    let fiche = null;
    if (isNew) {
      fiche = validateFiche(context, data, rosterById, errors);
      if (fiche && fiche.country.continentId !== data.continentId) errors.push(`${context} : continentId du fichier ≠ continentId de la fiche`);
    }
    const list = Array.isArray(data.questions) ? data.questions : [];
    if (data.status !== 'fiche' && list.length === 0) errors.push(`${context} : aucune question alors que le statut n’est pas « fiche »`);
    if (data.status === 'fiche' && list.length > 0) errors.push(`${context} : statut « fiche » avec des questions`);
    let index = 0;
    for (const question of list) {
      index++;
      const at = `${context} #${index}`;
      const before = errors.length;
      validateQuestion(question, at, allowed, errors);
      if (errors.length > before) continue;
      const id = questionId(countryId, question.category, question.text);
      if (seenIds.has(id)) errors.push(`${at} : identifiant déterministe déjà présent (${seenIds.get(id)})`);
      else seenIds.set(id, at);
      if (existingIds.has(id)) errors.push(`${at} : identifiant déjà présent dans la banque existante (${id})`);
      const normalized = normalizeText(question.text);
      if (seenTexts.has(normalized)) errors.push(`${at} : énoncé déjà utilisé dans les ajouts (${seenTexts.get(normalized)})`);
      else seenTexts.set(normalized, at);
      if (existingTexts.has(normalized)) errors.push(`${at} : énoncé déjà présent dans la banque existante`);
      const key = `${countryId}|${question.category}`;
      perCategory.set(key, (perCategory.get(key) ?? 0) + 1);
      questions.push({
        id, countryId, continentId: data.continentId ?? rosterById?.get(countryId)?.continentId ?? null,
        category: question.category, text: question.text, options: [...question.options],
        correctIndex: question.correctIndex, explanation: question.explanation,
        difficulty: question.difficulty, timeLimitSeconds: question.timeLimitSeconds ?? 30, source: question.source.trim(),
      });
    }
    countries.push({ countryId, isNew, status: data.status, continentId: data.continentId ?? null, fiche, questionCount: list.length });
  }

  const caps = [];
  for (const [key, count] of perCategory) {
    const [countryId, category] = key.split('|');
    const before = base.get(key) ?? 0;
    const cap = Math.max(0, TARGET_PER_CATEGORY - before);
    if (count > cap) caps.push({ countryId, category, before, added: count, cap, excess: count - cap });
  }
  for (const { countryId, category } of caps) errors.push(`${countryId}/${category} : ${perCategory.get(`${countryId}|${category}`)} questions ajoutées alors que le déficit autorisé est de ${Math.max(0, TARGET_PER_CATEGORY - (base.get(`${countryId}|${category}`) ?? 0))}`);

  for (const entry of countries) {
    if (!entry.isNew || !entry.fiche) continue;
    const counts = entry.fiche.categories.map(category => perCategory.get(`${entry.countryId}|${category.id}`) ?? 0);
    entry.ready = counts.every(count => count >= TARGET_PER_CATEGORY);
    entry.missingQuestions = counts.reduce((n, count) => n + Math.max(0, TARGET_PER_CATEGORY - count), 0);
    if (entry.status === 'ready' && !entry.ready) {
      errors.push(`${entry.countryId} : statut « ready » alors que ${entry.missingQuestions} questions manquent pour atteindre ${TARGET_PER_CATEGORY} par catégorie`);
    }
    if (entry.status !== 'ready' && entry.ready) {
      errors.push(`${entry.countryId} : statut « ${entry.status} » alors que les huit catégories atteignent ${TARGET_PER_CATEGORY} — passez le statut à « ready »`);
    }
  }

  if (files.length === 0) errors.push('Aucun fichier d’ajout trouvé dans content/continental/additions/');
  if (errors.length) {
    const shown = errors.slice(0, 40);
    throw new Error(`Ajouts continentaux invalides (${errors.length}) :\n- ${shown.join('\n- ')}${errors.length > shown.length ? `\n… et ${errors.length - shown.length} autres.` : ''}`);
  }

  const perCountry = new Map();
  for (const question of questions) {
    if (!perCountry.has(question.countryId)) perCountry.set(question.countryId, []);
    perCountry.get(question.countryId).push(question);
  }
  return {
    countries: countries.map(entry => ({ ...entry, questions: perCountry.get(entry.countryId) ?? [] })),
    questions: [...questions].sort((a, b) => a.id.localeCompare(b.id)),
    perCategory: Object.fromEntries([...perCategory].sort()),
    totals: { files: files.length, questions: questions.length, newCountries: countries.filter(entry => entry.isNew).length },
  };
}

export function loadAdditions({ dir = ADDITIONS_DIR, baseline = null, existing = null } = {}) {
  const { rosterById, mobile } = references();
  return validateAdditions(readAdditionFiles(dir), { baseline, existing, rosterById, mobile });
}

export function loadExistingFromExport(exportPath) {
  const docs = readJson(exportPath);
  if (!Array.isArray(docs)) throw new Error('L’export Firestore doit être un tableau de questions.');
  const ids = new Set();
  const texts = new Set();
  const textById = new Map();
  for (const doc of docs) {
    const normalized = normalizeText(doc.text);
    if (typeof doc.id === 'string' && doc.id) {
      ids.add(doc.id);
      if (normalized) textById.set(doc.id, normalized);
    }
    if (normalized) texts.add(normalized);
  }
  return { ids, texts, textById, documents: docs.length };
}

export function baselineFromExport(exportPath) {
  const docs = readJson(exportPath);
  if (!Array.isArray(docs)) throw new Error('L’export Firestore doit être un tableau de questions.');
  const texts = new Map();
  for (const doc of docs) {
    if (typeof doc.countryId !== 'string' || typeof doc.category !== 'string') continue;
    const key = `${doc.countryId}|${doc.category}`;
    if (!texts.has(key)) texts.set(key, new Set());
    const text = normalizeText(doc.text);
    if (text) texts.get(key).add(text);
  }
  return {
    source: 'export-local',
    projectId: null,
    categories: [...texts].map(([key, set]) => {
      const [countryId, category] = key.split('|');
      return { countryId, category, distinctValid: set.size };
    }),
  };
}
