import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildFiche, flagEmojiOf, STANDARD_THEMES } from './continental-fiches.mjs';
import { references, validateAdditions } from './continental-additions.mjs';

const { rosterById, mobile } = references();

test('les 63 fiches générées passent la validation complète', () => {
  const candidates = [...rosterById.values()].filter(row => !row.legacy);
  assert.equal(candidates.length, 63);
  const files = candidates.map(row => ({ name: `${row.id}.json`, data: buildFiche(row) }));
  const result = validateAdditions(files, { baseline: null, rosterById, mobile });
  assert.equal(result.totals.newCountries, 63);
  assert.equal(result.totals.questions, 0);
  for (const entry of result.countries) {
    assert.equal(entry.status, 'fiche');
    assert.equal(entry.ready, false);
    assert.equal(entry.missingQuestions, 240);
    assert.equal(entry.fiche.categories.length, 8);
  }
});

test('un pays candidat sans thème local garde les huit catégories standard', () => {
  const fiche = buildFiche(rosterById.get('afghanistan'));
  assert.deepEqual(fiche.categories.map(category => category.id.slice('afghanistan_'.length)), STANDARD_THEMES.map(([key]) => key));
  assert.equal(fiche.country.name, 'Afghanistan');
  assert.equal(fiche.country.capital, 'Kaboul');
  assert.equal(fiche.country.flagEmoji, '🇦🇫');
  assert.equal(fiche.status, 'fiche');
  assert.deepEqual(fiche.questions, []);
});

test('un thème local remplace la catégorie générique sans changer le nombre de catégories', () => {
  const fiche = buildFiche(rosterById.get('iceland'));
  const ids = fiche.categories.map(category => category.id);
  assert.equal(ids.length, 8);
  assert.ok(ids.includes('iceland_volcans'));
  assert.ok(!ids.includes('iceland_nature'));
  assert.equal(fiche.categories.find(category => category.id === 'iceland_volcans').name, 'Volcans');
  assert.deepEqual(fiche.country.categoryIds, ids);
});

test('les pays sans capitale au référentiel gardent une fiche valide', () => {
  for (const id of ['israel', 'palestine', 'vatican_city', 'nauru']) {
    const fiche = buildFiche(rosterById.get(id));
    assert.equal(fiche.country.capital, null);
    assert.equal(fiche.categories.length, 8);
  }
});

test('le drapeau est dérivé du code ISO', () => {
  assert.equal(flagEmojiOf('IS'), '🇮🇸');
  assert.equal(flagEmojiOf('BH'), '🇧🇭');
  assert.equal(flagEmojiOf('VA'), '🇻🇦');
});
