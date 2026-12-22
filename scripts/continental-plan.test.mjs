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
  assert.equal(editorial.expectedQuestions, 5040);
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
