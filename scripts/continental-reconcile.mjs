import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const fold = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const countryAliases = new Map([['congo_kinshasa', 'dr_congo']]);

export function reconcile(report) {
  const { categories, targetPerCategory: target } = report;
  if (report.source !== 'firestore' || report.projectId !== 'iq-arena-b7804' || target !== 30 || !Array.isArray(categories)
    || categories.length !== report.categoriesBelowTarget + report.categoriesAtTarget + report.categoriesAboveTarget) {
    throw new Error('Rapport Firestore incomplet ou incompatible. Utilisez le fichier JSON original.');
  }
  const groups = new Map();
  const ids = new Set();
  for (const row of categories) {
    const { countryId, category, declared, documents, distinctValid } = row;
    if (typeof countryId !== 'string' || !countryId || typeof category !== 'string' || !category
      || typeof declared !== 'boolean' || !Number.isInteger(documents) || !Number.isInteger(distinctValid)
      || distinctValid < 0 || documents < distinctValid) throw new Error('Ligne invalide dans le rapport.');
    const id = JSON.stringify([countryId, category]);
    if (ids.has(id)) throw new Error('Ligne dupliquée dans le rapport.');
    ids.add(id);
    const country = countryAliases.get(countryId) ?? countryId;
    const key = JSON.stringify([country, fold(category.startsWith(`${countryId}_`) ? `${country}_${category.slice(countryId.length + 1)}` : category)]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  const deficit = row => Math.max(0, target - row.distinctValid);
  const matches = [], review = [], editorial = [];
  for (const rows of groups.values()) {
    if (rows.length === 1) {
      const [row] = rows;
      if (row.declared && row.documents > 0) editorial.push({ ...row, deficit: deficit(row) });
      else review.push({ reason: row.declared ? 'declared-empty' : 'undeclared', rows });
      continue;
    }
    const empty = rows.filter(row => row.declared && row.documents === 0);
    const populated = rows.filter(row => !row.declared && row.distinctValid > 0);
    if (rows.length === 2 && empty.length === 1 && populated.length === 1) {
      matches.push({ declared: empty[0], populated: populated[0], deficitIfConfirmed: deficit(populated[0]),
        reason: empty[0].countryId === populated[0].countryId ? 'category-spelling' : 'country-alias' });
    } else review.push({ reason: 'ambiguous-match', rows });
  }
  return { source: 'reconciliation-preview', writes: false, targetPerCategory: target, categories: categories.length,
    rawDeficit: categories.reduce((n, row) => n + deficit(row), 0),
    savedIfAllMatchesConfirmed: matches.length * target,
    editorialDeficitForDeclaredPopulatedCategories: editorial.reduce((n, row) => n + row.deficit, 0),
    matches, review, editorial };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , input, output] = process.argv;
  if (!input || !output || process.argv.length !== 4) throw new Error('Usage : node scripts/continental-reconcile.mjs rapport-audit.json rapport-rapprochement.json');
  const result = reconcile(JSON.parse(readFileSync(input, 'utf8').replace(/^\uFEFF/, '')));
  writeFileSync(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
  console.log(`${result.matches.length} rapprochements proposés, ${result.review.length} groupes à examiner. Déficit brut : ${result.rawDeficit}. Aucune écriture Firestore.`);
}
