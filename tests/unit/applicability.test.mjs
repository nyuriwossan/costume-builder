import test from 'node:test';
import assert from 'node:assert/strict';
import { partTypesFor, isPartTypeAllowed, catalog } from '../../src/catalog/index.js';
import { O, createOutfit } from './helpers.mjs';

test('スカートに袖・襟は出ない。ワンピースには出る', () => {
  const s = partTypesFor('cb_skirt');
  assert.ok(![...s.core, ...s.more].includes('sleeves'));
  assert.ok(![...s.core, ...s.more].includes('collar'));
  assert.ok(partTypesFor('cb_dress').core.includes('sleeves'));
});
test('パンツにはスカート形状が出ず、パンツの形が出る', () => {
  assert.ok(!isPartTypeAllowed('cb_trousers', 'skirt_shape'));
  assert.ok(isPartTypeAllowed('cb_trousers', 'cb_leg'));
});
test('段階的な展開：初期表示の部位は種別ごとに8件以内', () => {
  for (const g of catalog.singleGarments) assert.ok(partTypesFor(g.id).core.length <= 8, g.id);
});
test('適用外の部位を付けようとすると拒否する', () => {
  const r = O.addGarment(createOutfit(), 'cb_skirt');
  assert.throws(() => O.commitPart(r.outfit, r.iid, O.newPartDraft('sleeves')), /付けられない/);
});
test('セット衣装は旧大分類の部位から導く（メイド服＝ドレス系）', () => {
  const p = partTypesFor('maid_dress');
  assert.ok([...p.core, ...p.more].includes('skirt_shape'));
  assert.ok(catalog.ensembles.find((g) => g.id === 'maid_dress').ensemble);
});
