import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { roster, plan } from './continental-plan.mjs';

const known = roster.filter(row => row.legacy);
const snapshot = known.map(row => ({ countryId: row.id }));
test('référentiel, SVG et écarts issus de la configuration', () => {
  assert.equal(new Set(roster.map(row => row.id)).size, 197);
  assert.equal(new Set(roster.map(row => row.code)).size, 197);
  for (const { code } of roster) assert(existsSync(new URL(`../node_modules/flag-icons/flags/4x3/${code.toLowerCase()}.svg`, import.meta.url)));
  const report = plan(known, snapshot);
  assert.equal(report.covered, 132);
  assert.equal(report.entries.length, 63);
  assert.deepEqual(report.outsideReference, ['AQ', 'TW']);
  assert.equal(report.entries.flatMap(entry => entry.questions).length, 504);
});
test('identifiants stables, catégories et absence de réimport', () => {
  const { entries, editorial } = plan(known, snapshot);
  assert.equal(editorial.expectedQuestions, 15120);
  assert.equal(editorial.incomplete.length, 504);
  assert.equal(editorial.readyToPublish, false);
  const ids = entries.flatMap(entry => entry.questions.map(q => q.id));
  assert.equal(new Set(ids).size, ids.length);
  for (const { country, categories, questions } of entries) {
    assert.equal(categories.length, 8);
    assert.equal(questions.length, 8);
    assert.deepEqual(country.categoryIds, categories.map(({ id }) => id));
    for (const q of questions) {
      assert.equal(q.countryId, country.id);
      assert(categories.some(category => category.id === q.category && category.questionCount === 1));
      assert.equal(new Set(q.options).size, 4);
      assert(q.options[q.correctIndex]);
    }
  }
  assert.equal(plan([...known, ...entries.map(entry => entry.country)], [...snapshot, ...entries.flatMap(entry => entry.questions)]).entries.length, 0);
});
test('les alias présents ne déclenchent pas la création d’un doublon', () => {
  const report = plan([{ id: 'east_timor', name: 'Timor oriental', countryCode: 'TL' }], [{ countryId: 'east_timor' }]);
  assert.equal(report.covered, 1);
  assert(!report.entries.find(entry => entry.country.countryCode === 'TL'));
  assert.deepEqual(plan([{ id: 'unknown_row' }], []).unresolved, ['unknown_row']);
  assert.deepEqual(plan([{ id: 'east_timor', countryCode: 'FR' }], []).conflicts, ['east_timor']);
});

test('audit Firestore : un compteur déclaré ou des doublons ne font pas 30 questions jouables', async () => {
  const { auditBank } = await import('./continental-bank-audit.mjs');
  const question = { countryId: 'benin', category: 'benin_culture', text: 'Quel site ?', options: ['A', 'B', 'C', 'D'], correctIndex: 2 };
  const result = auditBank([{ id: 'benin', categoryIds: ['benin_culture', 'benin_histoire'] }], [question,
    { ...question, text: 'QUEL SITE !' }, { ...question, text: 'Autre ?', correctIndex: 4 },
    ...Array.from({ length: 30 }, (_, i) => ({ ...question, category: 'benin_sport', text: `Question ${i} ?` })),
  ]);
  assert.equal(result.categoriesBelowTarget, 2);
  assert.equal(result.categoriesAtTarget, 1);
  assert.deepEqual(result.categories[0], { countryId: 'benin', category: 'benin_culture', declared: true, documents: 3, invalid: 1, duplicateTexts: 1, distinctValid: 1 });
});
