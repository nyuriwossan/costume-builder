/* ライブラリの単体テスト用の保存品。3a-2（保存処理）ができるまでは、ここで手組みする。
 * resolved は「連動を固定値へ置き換えた形」の見本（値の正しさは 3a-2 のテストで確かめる）。 */
import { O, caseOne } from './helpers.mjs';
import { createEntry } from '../../src/library/entry.js';
import { clone } from '../../src/model/schema.js';

/** 連動をすべて固定値に置き換える（テスト用の簡易版） */
export function fixAll(v) {
  const c = clone(v);
  const walk = (x) => {
    if (Array.isArray(x)) { x.forEach(walk); return; }
    if (!x || typeof x !== 'object') return;
    for (const k of ['color', 'subColor', 'color2']) if (x[k] && x[k].mode === 'inherit') x[k] = { mode: 'custom', colorId: 'navy' };
    if (x.material && x.material.mode === 'inherit') x.material = { mode: 'custom', materialId: 'cotton' };
    for (const val of Object.values(x)) walk(val);
  };
  walk(c);
  return c;
}

export function outfitEntry(now) {
  const { o } = caseOne();
  return createEntry({ kind: 'outfit', name: 'セーラーワンピース', tags: ['夏', 'レース'], meta: { garmentCount: 1, accessoryCount: 0 },
    payload: o, resolved: fixAll(o), searchText: 'セーラーワンピース sailor collar' }, now);
}
export function garmentEntry(now, { withAccessory = false } = {}) {
  let { o, g } = caseOne();
  let accessories = [];
  if (withAccessory) {
    const a = O.newAccessoryDraft('cb_acc_brooch'); a.attachedTo = g; o = O.commitAccessory(o, a);
    accessories = clone(o.accessories);
  }
  const garment = clone(o.garments[0]);
  const payload = { garment, accessories };
  return createEntry({ kind: 'garment', name: 'ワンピース', meta: { catalogId: garment.catalogId, kind: null, group: null },
    payload, resolved: fixAll(payload), reuseForm: 'resolved', searchText: 'ワンピース dress' }, now);
}
export function partEntry(now) {
  const { o, sleeves } = caseOne();
  const part = clone(o.garments[0].parts.find((p) => p.iid === sleeves));
  const payload = { parts: [part] };
  return createEntry({ kind: 'part', name: 'パフスリーブ（白・レース）', meta: { partType: 'sleeves', sideMode: 'both', sourceKind: null },
    payload, resolved: fixAll(payload), searchText: 'パフスリーブ puff sleeves' }, now);
}
export function pairPartEntry(now) {
  const { o, sleeves } = caseOne();
  const [left, right] = O.splitPartSides(o.garments[0].parts.find((p) => p.iid === sleeves));
  const payload = { parts: [left, right] };
  return createEntry({ kind: 'part', name: '左右別の袖', meta: { partType: 'sleeves', sideMode: 'pair', sourceKind: null },
    payload, resolved: fixAll(payload), searchText: '袖' }, now);
}
export function accessoryEntry(now) {
  const a = O.newAccessoryDraft('cb_acc_necklace');
  a.color = { mode: 'custom', colorId: 'gold' };
  a.decorations = [{ iid: 'd_acc1', catalogId: 'lace_trim', color: { mode: 'inherit', scope: 'host' }, material: { mode: 'inherit', scope: 'host' } }];
  const payload = { accessory: a };
  return createEntry({ kind: 'accessory', name: '金のネックレス', meta: { category: a.category, group: null },
    payload, resolved: fixAll(payload), searchText: 'ネックレス necklace' }, now);
}
export function paletteEntry(now) {
  return createEntry({ kind: 'palette', name: '紺と白', tags: ['制服'],
    payload: { palette: { primary: { colorId: 'navy' }, secondary: { colorId: 'pure_white', hex: '#FFFFFF' }, accent: null, metal: null, gem: null } },
    swatches: [{ colorId: 'navy' }, { hex: '#FFFFFF' }], searchText: '紺 白' }, now);
}
export const allKinds = (now) => [outfitEntry(now), garmentEntry(now, { withAccessory: true }), partEntry(now), pairPartEntry(now), accessoryEntry(now), paletteEntry(now)];
