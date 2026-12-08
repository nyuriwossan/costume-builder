import * as O from '../../src/model/ops.js';
import { createOutfit } from '../../src/model/schema.js';
export { O, createOutfit };
/** 受入テスト1の衣装（ワンピース＋セーラー襟・パフスリーブ・ミニ丈・裾フリル、胴部の斜めレースと袖口レース） */
export function caseOne() {
  let o = createOutfit();
  o = O.setPaletteRole(o, 'primary', { colorId: 'navy' });
  o = O.setPaletteRole(o, 'secondary', { colorId: 'pure_white' });
  const r = O.addGarment(o, 'cb_dress'); o = r.outfit; const g = r.iid;
  o = O.updateGarment(o, g, { color: { mode: 'inherit', scope: 'set', role: 'primary' }, material: { mode: 'custom', materialId: 'cotton' }, length: 'mini' });
  let p = O.newPartDraft('collar'); p.values.shape = 'sailor_collar'; o = O.commitPart(o, g, p);
  p = O.newPartDraft('sleeves'); p.values.shape = 'puff_sleeves';
  p.decorations = [{ iid: 'd_cuff', catalogId: 'lace_trim', location: 'cuffs', color: { mode: 'inherit', scope: 'set', role: 'secondary' } }];
  o = O.commitPart(o, g, p); const sleeves = p.iid;
  p = O.newPartDraft('hem'); p.values.finish = 'ruffled_hem'; o = O.commitPart(o, g, p);
  const d = O.newDecorationDraft('lace_panels'); d.location = 'cb_bodice'; d.arrangement = 'cb_arr_diagonal';
  d.color = { mode: 'custom', colorId: 'warm_ivory', hex: '#F3EBD9' };
  o = O.commitDecoration(o, { garment: g }, d);
  return { o, g, sleeves, bodiceDeco: d.iid };
}
export function memArea(seed = {}) {
  const m = new Map(Object.entries(seed));
  return { map: m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k),
    key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } };
}
