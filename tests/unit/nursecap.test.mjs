import test from 'node:test';
import assert from 'node:assert/strict';
import { O, createOutfit } from './helpers.mjs';
import * as G from '../../src/gen/compose.js';
import { catalog, getAccessoryType } from '../../src/catalog/index.js';
import { validateOutfit } from '../../src/model/schema.js';
import { evaluateWarnings } from '../../src/model/warnings.js';
import { isRedLikeColor } from '../../src/model/resolve.js';
import { isRedLikeHex } from '../../src/core/color.js';

const T = 'cb_acc_nursecap';
function withCap(values = {}, extra = {}) {
  let o = createOutfit();
  const r = O.addGarment(o, 'nurse_dress'); o = r.outfit;
  const a = O.newAccessoryDraft(T, values); Object.assign(a, extra);
  o = O.commitAccessory(o, a);
  return { o, a, g: r.iid };
}
const text = (o) => G.detailedSentences(o).sentences.join(' ') + ' | ' + G.short(o) + ' | ' + G.markdown(o);
const rules = (o, id) => evaluateWarnings(o).filter((w) => w.ruleId === id);

test('ナースキャップ：小物として選べ、十字は自動では付けない', () => {
  const t = getAccessoryType(T);
  assert.ok(t && t.labelJa === 'ナースキャップ' && t.group === 'cb_accg_head');
  const { o } = withCap();
  const out = text(o);
  assert.ok(out.includes('nurse cap'));
  assert.ok(!/cross/i.test(out), out);
  assert.equal(validateOutfit(o).ok, true);
});

test('無地（十字なし）を明示できる', () => {
  const { o } = withCap({ type: 'cb_ncap_classic', mark: 'cb_ncap_plain' }, { color: { mode: 'custom', colorId: 'pure_white' } });
  assert.ok(G.detailed(o).includes('a plain pure white nurse cap with no cross or emblem'), G.detailed(o));
  assert.ok(G.short(o).includes('plain pure white nurse cap with no cross or emblem'));
});

test('十字マークあり：赤系以外の色を指定できる。色がなければ色を書かない', () => {
  let { o } = withCap({ mark: 'cb_ncap_cross' }, { color2: { mode: 'custom', colorId: 'sapphire_blue' } });
  assert.ok(G.detailed(o).includes('nurse cap with a small sapphire blue cross mark'), G.detailed(o));
  ({ o } = withCap({ mark: 'cb_ncap_cross' }));
  assert.ok(G.detailed(o).includes('nurse cap with a small cross mark'));
});

test('赤系の十字の色（赤・ピンクの色名、赤いHEX、赤い宝石色、連動先が赤）は出力せず、理由を示す。データは消さない', () => {
  const reds = [
    { mode: 'custom', colorId: 'scarlet' }, { mode: 'custom', colorId: 'pastel_pink' }, { mode: 'custom', colorId: 'ruby_red' },
    { mode: 'custom', hex: '#E00000' }, { mode: 'custom', hex: '#F6C9D8' }, { mode: 'custom', colorId: 'navy', hex: '#C81D25' }
  ];
  for (const c2 of reds) {
    const { o } = withCap({ mark: 'cb_ncap_cross' }, { color2: c2 });
    const out = text(o);
    assert.ok(out.includes('small cross mark'), out);
    assert.ok(!/\b(scarlet|pink|ruby|crimson|red)\b[^,.]*cross/i.test(out), out);
    assert.ok(G.detailedSentences(o).issues.some((i) => /赤系/.test(i.messageJa)));
    assert.equal(rules(o, 'red_cross_like').length, 1, JSON.stringify(c2));
    assert.deepEqual(o.accessories[0].color2, c2);
  }
  // 連動先（セットの差し色）が赤
  let { o } = withCap({ mark: 'cb_ncap_cross' }, { color2: { mode: 'inherit', scope: 'set', role: 'accent' } });
  o = O.setPaletteRole(o, 'accent', { colorId: 'cherry_red' });
  assert.ok(!/cherry/.test(text(o)));
  assert.equal(rules(o, 'red_cross_like').length, 1);
});

test('どの色名を十字に選んでも "red cross" や赤系の色名＋cross は出ない', () => {
  for (const c of catalog.colors) {
    const { o } = withCap({ mark: 'cb_ncap_cross' }, { color2: { mode: 'custom', colorId: c.id } });
    const out = text(o);
    assert.ok(!/red cross/i.test(out), c.id);
    if (c.family === 'red' || c.family === 'pink') assert.ok(!out.includes(c.promptEn + ' cross'), c.id);
  }
});

test('赤系の判定：赤・ピンクは含み、橙・茶・白・黒・青は含まない', () => {
  for (const hex of ['#C81D25', '#E5399E', '#F6C9D8', '#8B1E2D', '#FF0000']) assert.ok(isRedLikeHex(hex), hex);
  for (const hex of ['#F28C28', '#4E342B', '#FFFFFF', '#000000', '#2E5AAC', '#F2B33D', '#808080']) assert.ok(!isRedLikeHex(hex), hex);
  for (const c of catalog.colors.filter((x) => x.family === 'red' || x.family === 'pink')) assert.ok(isRedLikeColor({ color: c, hex: null }), c.id);
  for (const c of catalog.colors.filter((x) => ['white', 'black', 'blue', 'green', 'yellow', 'brown', 'orange'].includes(x.family))) assert.ok(!isRedLikeColor({ color: c, hex: null }), c.id);
});

test('無地のときの十字の色は休止（出力しない）。値は残る', () => {
  const { o } = withCap({ mark: 'cb_ncap_plain' }, { color2: { mode: 'custom', colorId: 'sapphire_blue' } });
  assert.ok(!/sapphire/.test(text(o)));
  assert.ok(!/十字の色/.test(G.japaneseStructure(o)));
  assert.deepEqual(o.accessories[0].color2, { mode: 'custom', colorId: 'sapphire_blue' });
});

test('十字の有無・色が未指定なら参考の確認事項を出す（無地、または色を指定すれば出ない）', () => {
  assert.equal(rules(withCap().o, 'nurse_cap_mark').length, 1);
  assert.equal(rules(withCap({ mark: 'cb_ncap_cross' }).o, 'nurse_cap_mark').length, 1);
  assert.equal(rules(withCap({ mark: 'cb_ncap_plain' }).o, 'nurse_cap_mark').length, 0);
  assert.equal(rules(withCap({ mark: 'cb_ncap_cross' }, { color2: { mode: 'custom', colorId: 'sapphire_blue' } }).o, 'nurse_cap_mark').length, 0);
});

test('利用者が付けた赤系の十字飾りは削除も変更もしない（出力もそのまま）。ナース風の衣装では確認事項で知らせる', () => {
  let { o, g } = withCap({ mark: 'cb_ncap_plain' });
  const d = O.newDecorationDraft('cross_ornament'); d.color = { mode: 'custom', colorId: 'scarlet' };
  o = O.commitDecoration(o, { garment: g }, d);
  const before = JSON.stringify(o);
  const out = G.detailed(o);
  assert.ok(/scarlet cross ornaments?/.test(out), out);
  assert.equal(rules(o, 'red_cross_like').length, 1);
  assert.equal(JSON.stringify(o), before);
  // ナース以外の衣装の十字飾りには出さない
  let o2 = createOutfit(); const r2 = O.addGarment(o2, 'cb_dress'); o2 = r2.outfit;
  const d2 = O.newDecorationDraft('cross_ornament'); d2.color = { mode: 'custom', colorId: 'scarlet' };
  o2 = O.commitDecoration(o2, { garment: r2.iid }, d2);
  assert.equal(rules(o2, 'red_cross_like').length, 0);
});

test('ナースキャップは帽子と同じく、フードとの重なりの確認事項の対象', () => {
  const { o } = withCap({ mark: 'cb_ncap_plain' });
  assert.ok(evaluateWarnings(o).every((w) => w.ruleId !== 'hat_and_hood'));
});
