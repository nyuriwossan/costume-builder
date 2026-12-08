import test from 'node:test';
import assert from 'node:assert/strict';
import { O, createOutfit } from './helpers.mjs';
import * as G from '../../src/gen/compose.js';
import { resolveColor, resolveMaterial } from '../../src/model/resolve.js';
import { normalizeHex, toHsv, fromHsv, mismatch } from '../../src/core/color.js';

function base() {
  let o = createOutfit();
  o = O.setPaletteRole(o, 'primary', { colorId: 'deep_navy' });
  const r = O.addGarment(o, 'cb_blouse'); o = r.outfit;
  o = O.updateGarment(o, r.iid, { color: { mode: 'inherit', scope: 'set', role: 'primary' }, material: { mode: 'custom', materialId: 'silk' } });
  return { o, g: r.iid };
}
test('多階層の継承：装飾 → 取り付け先のパーツ → 衣装 → セットの配色', () => {
  let { o, g } = base();
  const p = O.newPartDraft('collar'); p.values.shape = 'sailor_collar';
  p.color = { mode: 'inherit', scope: 'garment', role: 'main' };
  p.material = { mode: 'inherit' };
  p.decorations = [{ iid: 'd1', catalogId: 'lace_trim', color: { mode: 'inherit', scope: 'host' }, material: { mode: 'inherit', scope: 'host' } }];
  o = O.commitPart(o, g, p);
  assert.match(G.detailed(o), /deep navy silk sailor collar decorated with deep navy silk lace trim around the collar/);
  o = O.setPaletteRole(o, 'primary', { colorId: 'burgundy', hex: '#7A1F2B' });
  assert.match(G.detailed(o), /burgundy silk sailor collar decorated with burgundy silk lace trim/);
  assert.match(G.detailed(o, { includeHex: true }), /burgundy \(#7A1F2B\) silk lace trim/);
});
test('取り付け先の色・素材が未指定なら、衣装やセットへ繰り上げない', () => {
  let { o, g } = base();
  const p = O.newPartDraft('collar'); p.values.shape = 'sailor_collar';
  p.decorations = [{ iid: 'd1', catalogId: 'lace_trim', color: { mode: 'inherit', scope: 'host' }, material: { mode: 'inherit', scope: 'host' } }];
  o = O.commitPart(o, g, p);
  const gar = o.garments[0], part = gar.parts[0];
  assert.equal(resolveColor(o, gar, part.decorations[0].color, { host: { inst: part, garment: gar } }), null);
  assert.equal(resolveMaterial(gar, part.decorations[0].material, { host: { inst: part, garment: gar } }), null);
  assert.match(G.detailed(o), /sailor collar decorated with lace trim around the collar/);
});
test('個別指定は継承元の変更で上書きされない。色名とHEXは独立', () => {
  let { o, g } = base();
  const p = O.newPartDraft('collar'); p.values.shape = 'sailor_collar'; p.color = { mode: 'custom', hex: '#FFFFFF' };
  o = O.commitPart(o, g, p);
  o = O.setPaletteRole(o, 'primary', { colorId: 'jet_black' });
  assert.match(G.detailed(o), /A jet black silk blouse with a sailor collar\./);
  assert.match(G.detailed(o, { includeHex: true }), /custom color \(#FFFFFF\) sailor collar/);
});
test('HEXの正規化とHSVの往復、色名との乖離判定（旧工房の関数の移植）', () => {
  assert.equal(normalizeHex('＃ｆ０ａ'), '#FF00AA');
  assert.equal(normalizeHex('12345'), null);
  for (const hex of ['#2A3A63', '#F3EBD9', '#000000', '#FFFFFF', '#7A1F2B']) assert.equal(fromHsv(toHsv(hex)), hex);
  assert.equal(mismatch('#FF0000', '#00FF00'), true);
  assert.equal(mismatch('#2A3A63', '#1F2D55'), false);
});
