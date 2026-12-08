import test from 'node:test';
import assert from 'node:assert/strict';
import { O, createOutfit } from './helpers.mjs';
import * as G from '../../src/gen/compose.js';
import { coverageOf, COVERAGE_RULES } from '../../src/model/coverage.js';

function set3() {
  let o = createOutfit(); const ids = {};
  for (const [k, c] of [['blouse', 'cb_blouse'], ['vest', 'tailored_vest'], ['jacket', 'cb_jacket'], ['skirt', 'cb_skirt'], ['petticoat', 'cb_petticoat'], ['coat', 'long_coat']]) {
    const r = O.addGarment(o, c); o = r.outfit; ids[k] = r.iid;
  }
  return { o, ids };
}
test('循環参照を拒否し、経路を示す', () => {
  let { o, ids } = set3();
  o = O.setLayering(o, ids.vest, ids.blouse);
  o = O.setLayering(o, ids.jacket, ids.vest);
  assert.throws(() => O.setLayering(o, ids.blouse, ids.jacket), /外側から ジャケット ＞ 仕立てベスト ＞ ブラウス の順.*ブラウスをジャケットの上には重ねられません/);
  assert.equal(O.layeringCheck(o, ids.blouse, ids.jacket).reason, 'cycle');
});
test('自己参照・範囲の重ならない組は拒否。一部でも重なれば候補になる', () => {
  const { o, ids } = set3();
  assert.equal(O.layeringCheck(o, ids.blouse, ids.blouse).reason, 'self');
  assert.equal(O.layeringCheck(o, ids.blouse, ids.skirt).reason, 'coverage');
  assert.ok(O.layeringCheck(o, ids.coat, ids.skirt).ok, 'ロングコート（上半身＋下半身）とスカートは一部重なる');
  assert.ok(O.layeringCheck(o, ids.skirt, ids.petticoat).ok);
});
test('同じ層どうしの重ね着ができる（ジャケットの上にコート：どちらも外層）', () => {
  let { o, ids } = set3();
  o = O.setLayering(o, ids.coat, ids.jacket);
  assert.match(G.detailed(o), /A long coat, worn over the jacket\./);
});
test('逆向きの関係は確認つきで置き換える', () => {
  let { o, ids } = set3();
  o = O.setLayering(o, ids.vest, ids.blouse);
  assert.throws(() => O.setLayering(o, ids.blouse, ids.vest), /逆向き/);
  o = O.setLayering(o, ids.blouse, ids.vest, { replaceReverse: true });
  assert.equal(o.layering.length, 1);
  assert.equal(o.layering[0].over, ids.blouse);
});
test('削除で関係が消え、件数を事前に数えられる。取り消しで関係ごと戻る', async () => {
  const { createStore } = await import('../../src/core/store.js');
  let { o, ids } = set3();
  o = O.setLayering(o, ids.vest, ids.blouse); o = O.setLayering(o, ids.jacket, ids.vest);
  assert.equal(O.removalImpact(o, ids.vest).relations, 2);
  const st = createStore(o);
  st.commit(O.removeGarment(o, ids.vest), '削除');
  assert.equal(st.get().layering.length, 0);
  st.undo();
  assert.equal(st.get().layering.length, 2);
});
test('関係の解除と、範囲ごとの重ね順（内側→外側）', () => {
  let { o, ids } = set3();
  o = O.setLayering(o, ids.vest, ids.blouse); o = O.setLayering(o, ids.jacket, ids.vest);
  const upper = O.layerStacks(o).find((s) => s.zone === 'cb_zone_upper');
  assert.deepEqual(upper.order, [ids.blouse, ids.vest, ids.jacket]);
  assert.ok(upper.unordered.includes(ids.coat));
  o = O.clearLayering(o, o.layering[0].iid);
  assert.equal(o.layering.length, 1);
});
test('複製した衣装には重ね着の関係を写さない', () => {
  let { o, ids } = set3();
  o = O.setLayering(o, ids.vest, ids.blouse);
  const d = O.duplicateGarment(o, ids.vest);
  assert.equal(d.outfit.layering.length, 1);
});
test('被覆範囲は拡張できる（規則を足すと判定が変わる）', () => {
  const { o, ids } = set3();
  const g = o.garments.find((x) => x.iid === ids.coat);
  assert.deepEqual(coverageOf(g), ['cb_zone_upper', 'cb_zone_lower']);
  COVERAGE_RULES.push((garment, e, zones) => (garment.length === 'cropped' ? zones.filter((z) => z !== 'cb_zone_lower') : zones));
  try { assert.deepEqual(coverageOf({ ...g, length: 'cropped' }), ['cb_zone_upper']); } finally { COVERAGE_RULES.pop(); }
});
