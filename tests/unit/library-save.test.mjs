import test from 'node:test';
import assert from 'node:assert/strict';
import { O, caseOne, createOutfit } from './helpers.mjs';
import { makeOutfitEntry, makeGarmentEntry, makePartEntry, makeAccessoryEntry, makePaletteEntry, attachedAccessories } from '../../src/library/save.js';
import { validateEntry } from '../../src/library/entry.js';
import { normalizeQuery, getDecoration } from '../../src/catalog/index.js';

const T = '2026-12-08T12:00:00.000Z';
const hasInherit = (v) => JSON.stringify(v).includes('"inherit"');

/** 袖（衣装の主色に連動）＋袖口レース（取り付け先＝袖に連動）＋衣装（セットの主色に連動）の多段の連動 */
function chain({ primaryHex } = {}) {
  let o = createOutfit();
  o = O.setPaletteRole(o, 'primary', primaryHex ? { colorId: 'navy', hex: primaryHex } : { colorId: 'navy' });
  o = O.setPaletteRole(o, 'secondary', { colorId: 'pure_white' });
  const r = O.addGarment(o, 'cb_dress'); o = r.outfit; const g = r.iid;
  o = O.updateGarment(o, g, { color: { mode: 'inherit', scope: 'set', role: 'primary' }, subColor: { mode: 'inherit', scope: 'set', role: 'accent' }, material: { mode: 'custom', materialId: 'cotton' } });
  const p = O.newPartDraft('sleeves'); p.values.shape = 'puff_sleeves';
  p.color = { mode: 'inherit', scope: 'garment', role: 'main' };
  p.material = { mode: 'inherit' };
  p.decorations = [{ iid: 'd_c', catalogId: 'lace_trim', location: 'cuffs', color: { mode: 'inherit', scope: 'host' }, material: { mode: 'inherit', scope: 'host' } }];
  o = O.commitPart(o, g, p);
  return { o, g, p: p.iid };
}

test('衣装セット：連動版は連動を保ち、固定版は保存時の値で固定する', () => {
  const { o, g } = caseOne();
  const before = structuredClone(o);
  const e = makeOutfitEntry(o, {}, T);
  assert.ok(validateEntry(e).ok);
  assert.ok(hasInherit(e.payload)); assert.ok(!hasInherit(e.resolved));
  assert.deepEqual(e.payload.garments, o.garments, '連動版は保存時の写し');
  const rg = e.resolved.garments[0];
  assert.deepEqual(rg.color, { mode: 'custom', colorId: 'navy' });
  const cuff = rg.parts.find((p) => p.type === 'sleeves').decorations[0];
  assert.deepEqual(cuff.color, { mode: 'custom', colorId: 'pure_white' });
  assert.deepEqual(rg.decorations[0].color, { mode: 'custom', colorId: 'warm_ivory', hex: '#F3EBD9' }, '明示したHEXは保つ');
  assert.equal(e.meta.garmentCount, 1); assert.equal(e.meta.accessoryCount, 0);
  assert.equal(e.kind, 'outfit'); assert.equal(e.reuseForm, 'payload');
  assert.deepEqual(o, before, '元の衣装セットは変わらない');
  assert.equal(o.garments[0].iid, g);
});
test('多段の連動（飾り→部位→衣装→セット）を解決し、元の衣装セットは変えない', () => {
  const { o, g, p } = chain();
  const before = structuredClone(o);
  const e = makePartEntry(o, g, p, {}, T);
  assert.deepEqual(o, before);
  const part = e.resolved.parts[0];
  assert.deepEqual(part.color, { mode: 'custom', colorId: 'navy' });
  assert.deepEqual(part.material, { mode: 'custom', materialId: 'cotton' });
  assert.deepEqual(part.decorations[0].color, { mode: 'custom', colorId: 'navy' });
  assert.deepEqual(part.decorations[0].material, { mode: 'custom', materialId: 'cotton' });
  assert.deepEqual(e.payload.parts[0].decorations[0].color, { mode: 'inherit', scope: 'host' });
});
test('HEX：連動先に明示したHEXだけを引き継ぎ、色名から作らない', () => {
  const withHex = chain({ primaryHex: '#112233' });
  const e1 = makePartEntry(withHex.o, withHex.g, withHex.p, {}, T);
  assert.deepEqual(e1.resolved.parts[0].color, { mode: 'custom', colorId: 'navy', hex: '#112233' });
  const noHex = chain();
  const e2 = makePartEntry(noHex.o, noHex.g, noHex.p, {}, T);
  assert.equal(e2.resolved.parts[0].color.hex, undefined, 'navy のカタログのHEXを合成しない');
});
test('連動先が空なら、固定版でもキーごと消す（値を補わない）', () => {
  const { o, g } = chain();
  const e = makeGarmentEntry(o, g, {}, T);
  assert.deepEqual(e.payload.garment.subColor, { mode: 'inherit', scope: 'set', role: 'accent' });
  assert.ok(!('subColor' in e.resolved.garment));
  let o2 = O.updateGarment(o, g, { material: null });
  const e2 = makePartEntry(o2, g, o2.garments[0].parts[0].iid, {}, T);
  assert.ok(!('material' in e2.resolved.parts[0]), '衣装の素材が未指定なら部位の「衣装と同じ」は消える');
  assert.ok(!('material' in e2.resolved.parts[0].decorations[0]));
  assert.deepEqual(e2.payload.parts[0].material, { mode: 'inherit' });
});
test('単品衣装：取り付けた小物を含めるかを選べる。関係のない小物は含めない', () => {
  let { o, g } = caseOne();
  let r = O.addGarment(o, 'cb_dress'); o = r.outfit; const other = r.iid;
  const brooch = O.newAccessoryDraft('cb_acc_brooch'); brooch.attachedTo = g; brooch.location = 'collar';
  brooch.color = { mode: 'inherit', scope: 'garment', role: 'main' };
  o = O.commitAccessory(o, brooch);
  const onOther = O.newAccessoryDraft('cb_acc_brooch'); onOther.attachedTo = other; o = O.commitAccessory(o, onOther);
  const loose = O.newAccessoryDraft('cb_acc_necklace'); o = O.commitAccessory(o, loose);
  o = O.setLayering(o, other, g);
  assert.equal(attachedAccessories(o, g).length, 1);
  const without = makeGarmentEntry(o, g, {}, T);
  assert.deepEqual(without.payload.accessories, []); assert.equal(without.meta.accessoryCount, 0);
  const withAcc = makeGarmentEntry(o, g, { includeAccessories: true }, T);
  assert.ok(validateEntry(withAcc).ok);
  assert.deepEqual(withAcc.payload.accessories.map((a) => a.iid), [brooch.iid]);
  assert.equal(withAcc.payload.accessories[0].attachedTo, g);
  assert.deepEqual(withAcc.resolved.accessories[0].color, { mode: 'custom', colorId: 'navy' }, '小物の「衣装の色」も保存時の衣装で解決');
  assert.ok(!JSON.stringify(withAcc.payload).includes(other), '重ね着の相手や別の衣装を含めない');
  assert.equal(withAcc.meta.catalogId, 'cb_dress');
});
test('部位：左右別の組は2つまとめて、相方のいない片側はその側のまま1件に', () => {
  let { o, g, sleeves } = caseOne();
  const [l, rr] = O.splitPartSides(o.garments[0].parts.find((p) => p.iid === sleeves));
  o = O.removePart(o, g, sleeves);
  o = O.commitPartPair(o, g, l, rr);
  const pair = makePartEntry(o, g, rr.iid, {}, T);
  assert.equal(pair.meta.sideMode, 'pair');
  assert.deepEqual(pair.payload.parts.map((p) => p.side), ['left', 'right']);
  assert.equal(pair.payload.parts[0].pairId, pair.payload.parts[1].pairId);
  o = O.removePart(o, g, l.iid);
  const single = makePartEntry(o, g, rr.iid, {}, T);
  assert.equal(single.meta.sideMode, 'single'); assert.equal(single.payload.parts[0].side, 'right');
  assert.equal(single.payload.parts[0].pairId, undefined);
  const c1 = caseOne();
  const both = makePartEntry(c1.o, c1.g, c1.sleeves, {}, T);
  assert.equal(both.meta.sideMode, 'both'); assert.equal(both.meta.partType, 'sleeves'); assert.equal(both.meta.sourceKind, 'cb_kind_dress');
});
test('小物：取り付け先と位置は持たず、前の位置は meta に残す', () => {
  let { o, g } = caseOne();
  const b = O.newAccessoryDraft('cb_acc_brooch'); b.attachedTo = g; b.location = 'collar';
  b.color = { mode: 'custom', colorId: 'antique_gold' };
  b.decorations = [{ iid: 'd_b', catalogId: 'lace_trim', color: { mode: 'inherit', scope: 'host' } }];
  o = O.commitAccessory(o, b);
  const e = makeAccessoryEntry(o, b.iid, {}, T);
  assert.ok(validateEntry(e).ok);
  assert.equal(e.payload.accessory.attachedTo, undefined); assert.equal(e.payload.accessory.location, undefined);
  assert.equal(e.meta.prevLocation, 'collar'); assert.equal(e.meta.category, 'cb_acc_brooch');
  assert.deepEqual(e.resolved.accessory.decorations[0].color, { mode: 'custom', colorId: 'antique_gold' });
});
test('配色セット：色名とHEXを独立に写す。空の配色は保存しない', () => {
  let o = createOutfit();
  assert.throws(() => makePaletteEntry(o, {}, T), /配色が設定されていない/);
  o = O.setPaletteRole(o, 'primary', { colorId: 'navy' });
  o = O.setPaletteRole(o, 'accent', { hex: '#ABCDEF' });
  const e = makePaletteEntry(o, {}, T);
  assert.ok(validateEntry(e).ok);
  assert.deepEqual(e.payload.palette, { primary: { colorId: 'navy' }, secondary: null, accent: { hex: '#ABCDEF' }, metal: null, gem: null });
  assert.equal(e.resolved, null); assert.equal(e.reuseForm, 'payload');
  assert.deepEqual(e.swatches, [{ colorId: 'navy' }, { hex: '#ABCDEF' }]);
});
test('名前・タグ・メモ・既定の使い方、既定の名前', () => {
  const { o, g, sleeves } = caseOne();
  const e = makePartEntry(o, g, sleeves, { tags: ['夏', '夏'], note: 'メモ', reuseForm: 'resolved' }, T);
  assert.deepEqual(e.tags, ['夏']); assert.equal(e.note, 'メモ'); assert.equal(e.reuseForm, 'resolved');
  assert.equal(e.name, 'パフスリーブ（レース縁取り）');
  assert.equal(makePartEntry(o, g, sleeves, { name: ' 白い袖 ' }, T).name, '白い袖');
  assert.equal(makeGarmentEntry(o, g, {}, T).name, 'ワンピース（ネイビー・' + getDecoration('lace_panels').labelJa + '）');
  assert.match(makeOutfitEntry(o, {}, T).name, /ワンピース/);
  assert.equal(makeOutfitEntry(O.rename(o, '夏の制服'), {}, T).name, '夏の制服');
});
test('検索用の文字列（正規化済み）と色見本（最大5）', () => {
  const { o, g, sleeves } = caseOne();
  const e = makePartEntry(o, g, sleeves, {}, T);
  for (const w of ['パフスリーブ', 'puff sleeves', 'レース', '袖口']) assert.ok(e.searchText.includes(normalizeQuery(w)), w);
  const oe = makeOutfitEntry(o, {}, T);
  assert.ok(oe.searchText.includes(normalizeQuery('ワンピース')));
  assert.ok(oe.searchText.includes(normalizeQuery('ネイビー')), '固定版の色名も検索できる');
  assert.ok(oe.swatches.length >= 2 && oe.swatches.length <= 5);
  assert.deepEqual(oe.swatches[0], { colorId: 'navy' });
});
test('保存品の中身に由来の印（ext.fromLibrary）を持ち込まない', () => {
  const { o, g, sleeves } = caseOne();
  const marked = structuredClone(o);
  marked.ext.fromLibrary = { id: 'lib_old0', savedAt: T, form: 'payload' };
  marked.garments[0].ext.fromLibrary = { id: 'lib_old1', savedAt: T, form: 'payload' };
  marked.garments[0].parts[1].ext = { fromLibrary: { id: 'lib_old2', savedAt: T, form: 'payload' }, other: 1 };
  for (const e of [makeOutfitEntry(marked, {}, T), makeGarmentEntry(marked, g, {}, T), makePartEntry(marked, g, sleeves, {}, T)]) {
    assert.ok(!JSON.stringify(e.payload).includes('fromLibrary'), e.kind);
    assert.ok(!JSON.stringify(e.resolved).includes('fromLibrary'), e.kind);
  }
  assert.ok(marked.garments[0].ext.fromLibrary, '元の衣装セットの印は残る');
  assert.equal(makePartEntry(marked, g, sleeves, {}, T).payload.parts[0].ext.other, 1);
});
test('存在しない対象は保存しない', () => {
  const { o, g } = caseOne();
  assert.throws(() => makeGarmentEntry(o, 'g_none', {}, T), /衣装が見つかりません/);
  assert.throws(() => makePartEntry(o, g, 'p_none', {}, T), /パーツが見つかりません/);
  assert.throws(() => makeAccessoryEntry(o, 'a_none', {}, T), /小物が見つかりません/);
});
test('固定版は resolveColor / resolveMaterial と同じ結果になり、語彙にない明示の値も保つ', async () => {
  const { resolveColor, resolveMaterial } = await import('../../src/model/resolve.js');
  const { fixedColorRef, fixedMaterialRef } = await import('../../src/library/save.js');
  const { o, g } = chain({ primaryHex: '#112233' });
  const garment = o.garments.find((x) => x.iid === g);
  const part = garment.parts[0];
  const host = { inst: part, garment };
  const cases = [[garment, garment.color, null], [garment, garment.subColor, null], [garment, part.color, null], [garment, part.decorations[0].color, host]];
  for (const [gg, ref, h] of cases) {
    const r = resolveColor(o, gg, ref, { host: h });
    const f = fixedColorRef(o, gg, ref, h);
    assert.deepEqual(f, r ? { mode: 'custom', ...(r.color ? { colorId: r.color.id } : {}), ...(r.hex ? { hex: r.hex } : {}) } : undefined);
  }
  assert.equal(fixedMaterialRef(garment, part.decorations[0].material, host).materialId, resolveMaterial(garment, part.decorations[0].material, { host }).id);
  assert.deepEqual(fixedColorRef(o, garment, { mode: 'custom', colorId: 'no_such_color' }), { mode: 'custom', colorId: 'no_such_color' });
  const o2 = O.setPaletteRole(o, 'gem', { colorId: 'no_such_gem' });
  assert.deepEqual(fixedColorRef(o2, garment, { mode: 'inherit', scope: 'set', role: 'gem' }), { mode: 'custom', colorId: 'no_such_gem' });
  assert.deepEqual(fixedMaterialRef(garment, { mode: 'custom', materialId: 'no_such_mat' }), { mode: 'custom', materialId: 'no_such_mat' });
});
