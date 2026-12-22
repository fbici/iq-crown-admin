import { TARGET_PER_CATEGORY } from './continental-content.mjs';

const normalize = text => typeof text === 'string'
  ? text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  : '';

export function auditBank(countries, questions) {
  const counts = new Map();
  const countryIds = new Set(countries.map(row => row.id));
  function group(countryId, category) {
    const key = JSON.stringify([countryId, category]);
    if (!counts.has(key)) counts.set(key, { countryId, category, declared: false, documents: 0, invalid: 0, duplicateTexts: 0, texts: new Set() });
    return counts.get(key);
  }
  for (const country of countries) {
    if (!Array.isArray(country.categoryIds)) continue;
    for (const id of country.categoryIds) if (typeof id === 'string' && id.trim()) group(country.id, id).declared = true;
  }
  let missingCategory = 0;
  let withoutCountryDocument = 0;
  for (const question of questions) {
    if (typeof question.countryId !== 'string' || !question.countryId.trim()) continue;
    if (!countryIds.has(question.countryId)) withoutCountryDocument++;
    if (typeof question.category !== 'string' || !question.category.trim()) { missingCategory++; continue; }
    const row = group(question.countryId, question.category);
    row.documents++;
    const text = normalize(question.text);
    const options = Array.isArray(question.options) ? question.options.map(normalize) : [];
    if (!text || options.length !== 4 || options.some(value => !value) || new Set(options).size !== 4
      || !Number.isInteger(question.correctIndex) || question.correctIndex < 0 || question.correctIndex >= 4) {
      row.invalid++; continue;
    }
    if (row.texts.has(text)) row.duplicateTexts++;
    row.texts.add(text);
  }
  const categories = [...counts.values()].map(({ texts, ...row }) => ({ ...row, distinctValid: texts.size }))
    .sort((a, b) => a.countryId.localeCompare(b.countryId) || a.category.localeCompare(b.category));
  return { targetPerCategory: TARGET_PER_CATEGORY, categoriesBelowTarget: categories.filter(row => row.distinctValid < TARGET_PER_CATEGORY).length,
    categoriesAtTarget: categories.filter(row => row.distinctValid === TARGET_PER_CATEGORY).length,
    categoriesAboveTarget: categories.filter(row => row.distinctValid > TARGET_PER_CATEGORY).length,
    missingCategory, withoutCountryDocument, categories };
}
