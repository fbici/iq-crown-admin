import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reconcile } from './continental-reconcile.mjs';

const row = (countryId, category, declared, n) => ({ countryId, category, declared, documents: n, distinctValid: n });
const report = categories => ({ source: 'firestore', projectId: 'iq-arena-b7804', targetPerCategory: 30,
  categoriesBelowTarget: categories.length, categoriesAtTarget: 0, categoriesAboveTarget: 0, categories });

test('propose les alias sans écriture et conserve les thèmes distincts', () => {
  const result = reconcile(report([
    row('uruguay', 'uruguay_littérature', true, 0), row('uruguay', 'uruguay_litterature', false, 11),
    row('dr_congo', 'dr_congo_culture', true, 0), row('congo_kinshasa', 'congo_kinshasa_culture', false, 10),
    row('burkina_faso', 'burkina_faso_fespaco', true, 0), row('burkina_faso', 'burkina_faso_film', false, 12),
    row('benin', 'benin_culture', true, 11),
  ]));
  assert.equal(result.rawDeficit, 166);
  assert.equal(result.writes, false);
  assert.deepEqual(result.matches.map(x => x.deficitIfConfirmed), [19, 20]);
  assert.equal(result.review.length, 2);
  assert.equal(result.editorialDeficitForDeclaredPopulatedCategories, 19);
});
test('ne cumule pas deux banques remplies et refuse les extraits', () => {
  const input = report([row('uruguay', 'uruguay_littérature', true, 11), row('uruguay', 'uruguay_litterature', false, 11)]);
  assert.equal(reconcile(input).review[0].reason, 'ambiguous-match');
  assert.throws(() => reconcile({ ...input, categoriesBelowTarget: 1086 }), /incomplet/);
});
