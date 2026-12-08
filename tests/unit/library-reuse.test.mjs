import test from 'node:test';
import assert from 'node:assert/strict';
import { O, caseOne, createOutfit } from './helpers.mjs';
import { makeOutfitEntry, makeGarmentEntry, makePartEntry, makeAccessoryEntry, makePaletteEntry } from '../../src/library/save.js';
import { materialize, useOutfitEntry, useGarmentEntry, usePartEntry, planPartUse, partEntryFits, partSideChoices,
  useAccessoryEntry, planAccessoryUse, usePaletteEntry, vocabularyIssues, chooseForm } from '../../src/library/reuse.js';
import { validateOutfit } from '../../src/model/schema.js';
import { resolveColor } from '../../src/model/resolve.js';
import { detailed, short } from '../../src/gen/compose.js';
import { activeWarnings, keptWarnings } from '../../src/model/warnings.js';
import { createLibraryRepo } from '../../src/library/repo.js';
import { createMemoryBackend } from '../../src/library/backend-memory.js';

const T = '2026-12-08T12:00:00.000Z';
/** 中身のインスタンスIDをすべて集める */
function allIds(x, out = new Set()) {
  if (Array.isArray(x)) { x.forEach((v) => allIds(v, out)); return out; }
  if (!x || typeof x !== 'object') return out;
  for (const k of ['iid', 'pairId']) if (typeof x[k] === 'string') out.add(x[k]);
  for (const v of Object.values(x)) allIds(v, out);
  return out;
}
/** 2着・重ね着・取り付け小物・左右別・維持した確認事項を含む衣装セット */
function richOutfit() {
  let { o, g, sleeves } = caseOne();
  let r = O.addGarment(o, 'long_coat'); o = r.outfit; const coat = r.iid;
  o = O.updateGarment(o, coat, { color: { mode: 'inherit', scope: 'set', role: 'accent' } }); // 連動先が空 → 確認事項（info）
  o = O.setLayering(o, coat, g);
  const [l, rr] = O.splitPartSides(o.garments[0].parts.find((p) => p.iid === sleeves));
  o = O.removePart(o, g, sleeves); o = O.commitPartPair(o, g, l, rr);
  const b = O.newAccessoryDraft('cb_acc_brooch'); b.attachedTo = coat; b.location = 'collar';
  b.color = { mode: 'inherit', scope: 'garment', role: 'main' }; o = O.commitAccessory(o, b);
  const w = activeWarnings(o).find((x) => x.targets.includes(coat));
  o = O.keepWarning(o, w);
  return { o, g, coat, brooch: b.iid, left: l.iid, right: rr.iid, kept: w };
}

test('再利用ごとにIDをすべて振り直し、中身どうしの参照を付け替える', () => {
  const { o } = richOutfit();
  const e = makeOutfitEntry(o, {}, T);
  for (const form of ['payload', 'resolved']) {
    const { body } = materialize(e, form);
    const before = allIds(e[form]), after = allIds(body);
    for (const id of after) assert.ok(!before.has(id), `${form}: ${id} が保存品と同じ`);
    assert.equal(after.size, before.size);
    const gIds = new Set(body.garments.map((g) => g.iid));
    assert.ok(body.layering.every((r) => gIds.has(r.over) && gIds.has(r.under)));
    assert.ok(body.accessories.every((a) => !a.attachedTo || gIds.has(a.attachedTo)));
    const pairs = body.garments.flatMap((g) => g.parts).filter((p) => p.pairId);
    assert.equal(pairs.length, 2); assert.equal(pairs[0].pairId, pairs[1].pairId); assert.match(pairs[0].pairId, /^pair_/);
    const second = materialize(e, form).body;
    assert.ok([...allIds(second)].every((id) => !after.has(id)), '使うたびに別のIDになる');
  }
});
test('衣装セット（入れ替え）：英文・確認事項の維持が保存前と同じになる', () => {
  const { o, kept } = richOutfit();
  const e = makeOutfitEntry(o, {}, T);
  for (const form of ['payload', 'resolved']) {
    const r = useOutfitEntry(createOutfit(), e, { mode: 'replace', form });
    assert.ok(validateOutfit(r.outfit).ok);
    assert.equal(detailed(r.outfit), detailed(o), form);
    assert.equal(short(r.outfit), short(o), form);
    assert.notEqual(r.outfit.id, o.id);
    assert.deepEqual(r.outfit.ext.fromLibrary, { id: e.id, savedAt: e.updatedAt, form });
    if (form === 'payload') {
      assert.ok(kept && keptWarnings(o).length >= 1);
      assert.equal(keptWarnings(r.outfit).length, keptWarnings(o).length, '維持した確認事項は付け替え後も維持のまま');
      assert.equal(activeWarnings(r.outfit).length, activeWarnings(o).length);
      assert.ok(r.outfit.ext.keptWarnings.every((k) => k.targets.every((t) => r.outfit.garments.some((g) => g.iid === t))));
    }
  }
});
test('衣装セット（追加）：配色は今のものを残し、連動は今の配色で決まる。固定版は保存時の色', () => {
  const { o } = richOutfit();
  const e = makeOutfitEntry(o, {}, T);
  let cur = createOutfit();
  cur = O.setPaletteRole(cur, 'primary', { colorId: 'jet_black' });
  const r = useOutfitEntry(cur, e, { mode: 'merge', form: 'payload' });
  assert.deepEqual(r.outfit.palette, cur.palette);
  assert.ok(r.setLinks > 0);
  const dress = r.outfit.garments.find((g) => g.catalogId === 'cb_dress');
  assert.equal(resolveColor(r.outfit, dress, dress.color).color.id, 'jet_black');
  const coat = r.outfit.garments.find((g) => g.catalogId === 'long_coat');
  assert.equal(resolveColor(r.outfit, coat, coat.color), null, '連動先（副色）が空なら空のまま');
  assert.equal(r.outfit.layering.length, 1); assert.equal(r.garmentIids.length, 2);
  assert.ok(dress.ext.fromLibrary);
  const fixed = useOutfitEntry(cur, e, { mode: 'merge', form: 'resolved' });
  const fd = fixed.outfit.garments.find((g) => g.catalogId === 'cb_dress');
  assert.deepEqual(fd.color, { mode: 'custom', colorId: 'navy' });
  assert.equal(fixed.setLinks, 0);
  const twice = useOutfitEntry(r.outfit, e, { mode: 'merge' });
  assert.ok(validateOutfit(twice.outfit).ok, '同じ保存品を2回足してもIDが衝突しない');
  assert.equal(twice.outfit.garments.length, 4);
});
test('独立性：使った後の編集は保存品に影響せず、保存品を消しても実体は残る', async () => {
  const backend = createMemoryBackend();
  const repo = createLibraryRepo(backend);
  const { o, g, sleeves } = caseOne();
  const pe = makePartEntry(o, g, sleeves, {}, T);
  await repo.create(pe);
  const stored = await repo.get(pe.id);
  const snapshot = structuredClone(stored);
  let target = createOutfit(); const r0 = O.addGarment(target, 'cb_blouse'); target = r0.outfit;
  const used = usePartEntry(target, r0.iid, stored, {});
  const pIid = used.iids[0];
  const part = structuredClone(used.outfit.garments[0].parts[0]); part.values.shape = 'bishop_sleeves'; part.decorations[0].catalogId = 'buttons';
  const edited = O.commitPart(used.outfit, r0.iid, part);
  assert.deepEqual(stored, snapshot, '使った後の編集が保存品の写しに波及しない');
  assert.deepEqual(await repo.get(pe.id), snapshot, '保存先の保存品も変わらない');
  stored.payload.parts[0].values.shape = 'changed';
  assert.equal(used.outfit.garments[0].parts[0].values.shape, 'puff_sleeves', '保存品の写しを変えても実体は変わらない');
  await repo.trash(pe.id); await repo.purge(pe.id);
  assert.equal(await repo.get(pe.id), null);
  assert.ok(validateOutfit(edited).ok);
  assert.equal(edited.garments[0].parts.find((p) => p.iid === pIid).values.shape, 'bishop_sleeves', '保存品を消しても実体は残る');
  assert.deepEqual(edited.garments[0].parts[0].ext.fromLibrary.id, pe.id);
});
test('連動版と固定版：部位を別の衣装に付けると、連動版は新しい衣装の色、固定版は保存時の色', () => {
  let o = createOutfit();
  o = O.setPaletteRole(o, 'primary', { colorId: 'navy' });
  let r = O.addGarment(o, 'cb_dress'); o = r.outfit; const g = r.iid;
  o = O.updateGarment(o, g, { color: { mode: 'inherit', scope: 'set', role: 'primary' } });
  const p = O.newPartDraft('sleeves'); p.values.shape = 'puff_sleeves'; p.color = { mode: 'inherit', scope: 'garment', role: 'main' };
  p.decorations = [{ iid: 'd_l', catalogId: 'lace_trim', location: 'cuffs', color: { mode: 'inherit', scope: 'host' } }];
  o = O.commitPart(o, g, p);
  const e = makePartEntry(o, g, p.iid, {}, T);
  r = O.addGarment(o, 'cb_blouse'); let o2 = r.outfit; const blouse = r.iid;
  o2 = O.updateGarment(o2, blouse, { color: { mode: 'custom', colorId: 'pure_white' } });
  const linked = usePartEntry(o2, blouse, e, { form: 'payload' }).outfit;
  const fixed = usePartEntry(o2, blouse, e, { form: 'resolved' }).outfit;
  const lp = linked.garments[1].parts[0], fp = fixed.garments[1].parts[0];
  assert.equal(resolveColor(linked, linked.garments[1], lp.color).color.id, 'pure_white');
  assert.equal(resolveColor(linked, linked.garments[1], lp.decorations[0].color, { host: { inst: lp, garment: linked.garments[1] } }).color.id, 'pure_white');
  assert.equal(resolveColor(fixed, fixed.garments[1], fp.color).color.id, 'navy');
  assert.match(detailed(linked), /pure white puff sleeves/);
  assert.match(detailed(fixed), /navy blue puff sleeves/);
  const empty = O.addGarment(createOutfit(), 'cb_blouse');
  const lp2 = usePartEntry(empty.outfit, empty.iid, e, { form: 'payload' }).outfit;
  assert.equal(resolveColor(lp2, lp2.garments[0], lp2.garments[0].parts[0].color), null, '新しい衣装の色が空なら空のまま');
  assert.equal(chooseForm(e), 'payload');
  assert.equal(chooseForm({ ...e, reuseForm: 'resolved' }), 'resolved');
});
test('部位の適合：付けられない衣装・左右・同じ部位の置き換え', () => {
  const { o, g, sleeves } = caseOne();
  const e = makePartEntry(o, g, sleeves, {}, T);
  assert.equal(partEntryFits(e, 'cb_dress').ok, true);
  const skirtFit = partEntryFits(e, 'cb_skirt');
  assert.equal(skirtFit.ok, false); assert.match(skirtFit.messageJa, /袖/);
  let t = createOutfit(); const s = O.addGarment(t, 'cb_skirt'); t = s.outfit;
  assert.equal(planPartUse(t, s.iid, e).reason, 'notAllowed');
  assert.throws(() => usePartEntry(t, s.iid, e), /付けられません/);
  assert.deepEqual(partSideChoices(e), ['both', 'pair', 'left', 'right']);
  const collar = makePartEntry(o, g, o.garments[0].parts.find((p) => p.type === 'collar').iid, {}, T);
  assert.deepEqual(partSideChoices(collar), ['both']);
  assert.equal(planPartUse(o, g, collar, { side: 'left' }).reason, 'side');
  // 同じ部位がある
  const plan = planPartUse(o, g, e);
  assert.deepEqual(plan.conflicts, [sleeves]);
  assert.throws(() => usePartEntry(o, g, e), /置き換える/);
  const rep = usePartEntry(o, g, e, { replace: true });
  assert.deepEqual(rep.replaced, [sleeves]);
  const sl = rep.outfit.garments[0].parts.filter((p) => p.type === 'sleeves');
  assert.equal(sl.length, 1); assert.notEqual(sl[0].iid, sleeves);
  assert.ok(validateOutfit(rep.outfit).ok);
});
test('部位の左右：組・片側・両側を使う側で選び直せる。置き換えで残る相方の設定は変えない', () => {
  const { o, g, sleeves } = caseOne();
  const both = makePartEntry(o, g, sleeves, {}, T);
  let t = createOutfit(); const b = O.addGarment(t, 'cb_blouse'); t = b.outfit;
  const asPair = usePartEntry(t, b.iid, both, { side: 'pair' });
  const ps = asPair.outfit.garments[0].parts;
  assert.deepEqual(ps.map((p) => p.side), ['left', 'right']); assert.ok(ps[0].pairId && ps[0].pairId === ps[1].pairId);
  const leftOnly = usePartEntry(t, b.iid, both, { side: 'left' });
  assert.equal(leftOnly.outfit.garments[0].parts[0].side, 'left');
  const pairEntry = makePartEntry(asPair.outfit, b.iid, ps[1].iid, {}, T);
  assert.equal(pairEntry.meta.sideMode, 'pair');
  const asBoth = usePartEntry(t, b.iid, pairEntry, { side: 'both' }).outfit.garments[0].parts;
  assert.equal(asBoth.length, 1); assert.equal(asBoth[0].side, 'both'); assert.equal(asBoth[0].pairId, undefined);
  const rightOnly = usePartEntry(t, b.iid, pairEntry, { side: 'right' }).outfit.garments[0].parts;
  assert.equal(rightOnly[0].side, 'right'); assert.equal(rightOnly[0].pairId, undefined);
  // 左右別の組の片側だけを置き換える：残る左は相方の印だけ外れ、設定はそのまま
  const leftBefore = ps[0];
  const replaced = usePartEntry(asPair.outfit, b.iid, both, { side: 'right', replace: true }).outfit.garments[0].parts;
  const left = replaced.find((p) => p.iid === leftBefore.iid);
  assert.equal(left.pairId, undefined); assert.deepEqual(left.values, leftBefore.values); assert.equal(left.side, 'left');
  assert.equal(replaced.length, 2);
});
test('使えない値：使う前に一覧で示し、決定したときだけ外す（黙って落とさない）', () => {
  const { o, g, sleeves } = caseOne();
  const e = makePartEntry(o, g, sleeves, {}, T);
  const odd = structuredClone(e);
  for (const f of ['payload', 'resolved']) {
    odd[f].parts[0].values.shape = 'no_such_shape';
    odd[f].parts[0].values.ghost = 'x';
    odd[f].parts[0].decorations[0].location = 'hem';
  }
  let t = createOutfit(); const b = O.addGarment(t, 'cb_blouse'); t = b.outfit;
  const plan = planPartUse(t, b.iid, odd);
  assert.equal(plan.ok, true);
  assert.deepEqual(plan.unusable.map((u) => u.id).sort(), ['hem', 'no_such_shape', 'x']);
  assert.throws(() => usePartEntry(t, b.iid, odd), /使えない値/);
  const r = usePartEntry(t, b.iid, odd, { acceptDrop: true });
  const p = r.outfit.garments[0].parts[0];
  assert.equal(p.values.shape, undefined); assert.equal(p.values.ghost, undefined); assert.equal(p.decorations[0].location, undefined);
  assert.equal(r.dropped.length, 3);
  assert.equal(odd.payload.parts[0].values.shape, 'no_such_shape', '保存品の値は残る');
  const issues = vocabularyIssues(odd);
  assert.ok(issues.some((x) => x.kind === 'option' && x.id === 'no_such_shape'));
});
test('単品衣装：付属小物の取り付け先を新しい衣装のIDへ。小物を含めない使い方も選べる', () => {
  const { o, coat, brooch } = richOutfit();
  const e = makeGarmentEntry(o, coat, { includeAccessories: true }, T);
  const r = useGarmentEntry(createOutfit(), e, {});
  assert.ok(validateOutfit(r.outfit).ok);
  assert.equal(r.outfit.accessories.length, 1);
  assert.equal(r.outfit.accessories[0].attachedTo, r.iid);
  assert.notEqual(r.iid, coat); assert.notEqual(r.outfit.accessories[0].iid, brooch);
  assert.equal(r.outfit.accessories[0].location, 'collar');
  assert.equal(r.outfit.layering.length, 0, '重ね着の関係は持ち込まない');
  const without = useGarmentEntry(createOutfit(), e, { includeAccessories: false });
  assert.equal(without.outfit.accessories.length, 0);
  const twice = useGarmentEntry(r.outfit, e, {});
  assert.equal(new Set(twice.outfit.accessories.map((a) => a.attachedTo)).size, 2, '2回使えば、それぞれの衣装に付く');
  const bad = structuredClone(e); bad.payload.garment.catalogId = 'no_such_garment';
  assert.throws(() => useGarmentEntry(createOutfit(), bad, { form: 'payload' }), /今の語彙にありません/);
});
test('小物：左右・取り付け先・位置を選び直して使う', () => {
  const { o, coat, brooch } = richOutfit();
  const e = makeAccessoryEntry(o, brooch, {}, T);
  let t = createOutfit(); const r0 = O.addGarment(t, 'long_coat'); t = r0.outfit;
  const loose = useAccessoryEntry(t, e, {});
  assert.equal(loose.outfit.accessories[0].attachedTo, undefined);
  const plan = planAccessoryUse(t, e, { attachedTo: r0.iid, location: 'collar' });
  assert.equal(plan.ok, true); assert.equal(plan.prevLocation, 'collar');
  const att = useAccessoryEntry(t, e, { attachedTo: r0.iid, location: 'collar' });
  const a = att.outfit.accessories[0];
  assert.equal(a.attachedTo, r0.iid); assert.equal(a.location, 'collar'); assert.notEqual(a.iid, brooch);
  assert.equal(planAccessoryUse(t, e, { attachedTo: 'g_none' }).reason, 'missing');
  assert.equal(planAccessoryUse(t, e, { location: 'collar' }).reason, 'location');
  assert.equal(planAccessoryUse(t, e, { side: 'left' }).reason, 'side');
  // 連動版：小物の「衣装の色」は新しい取り付け先の色
  const t2 = O.updateGarment(t, r0.iid, { color: { mode: 'custom', colorId: 'pure_white' } });
  const linked = useAccessoryEntry(t2, e, { attachedTo: r0.iid, form: 'payload' }).outfit;
  assert.equal(resolveColor(linked, linked.garments[0], linked.accessories[0].color).color.id, 'pure_white');
  // 手袋（左右の組）・指輪（片側）
  let o3 = createOutfit();
  const gl = O.newAccessoryDraft('cb_acc_gloves'); o3 = O.commitAccessory(o3, gl);
  const ge = makeAccessoryEntry(o3, gl.iid, {}, T);
  assert.equal(useAccessoryEntry(createOutfit(), ge, {}).outfit.accessories[0].side, 'both');
  assert.equal(useAccessoryEntry(createOutfit(), ge, { side: 'left' }).outfit.accessories[0].side, 'left');
  const ring = O.newAccessoryDraft('cb_acc_ring'); ring.side = 'right'; o3 = O.commitAccessory(o3, ring);
  const re = makeAccessoryEntry(o3, ring.iid, {}, T);
  assert.equal(useAccessoryEntry(createOutfit(), re, {}).outfit.accessories[0].side, 'right');
  assert.equal(planAccessoryUse(createOutfit(), re, { side: 'both' }).reason, 'side');
  const neck = O.newAccessoryDraft('cb_acc_necklace'); o3 = O.commitAccessory(o3, neck);
  const ne = makeAccessoryEntry(o3, neck.iid, {}, T);
  const cr = O.addGarment(createOutfit(), 'long_coat');
  assert.equal(planAccessoryUse(cr.outfit, ne, { attachedTo: cr.iid }).reason, 'attach');
});
test('配色セット：置き換える（取り消しは裁断台の履歴で）', () => {
  let src = createOutfit();
  src = O.setPaletteRole(src, 'primary', { colorId: 'navy', hex: '#112233' });
  const e = makePaletteEntry(src, {}, T);
  let cur = createOutfit(); cur = O.setPaletteRole(cur, 'gem', { colorId: 'jet_black' });
  const r = usePaletteEntry(cur, e);
  assert.deepEqual(r.outfit.palette, { primary: { colorId: 'navy', hex: '#112233' }, secondary: null, accent: null, metal: null, gem: null });
  r.outfit.palette.primary.hex = '#000000';
  assert.equal(e.payload.palette.primary.hex, '#112233');
  assert.throws(() => usePaletteEntry(cur, makePartEntry(caseOne().o, caseOne().o.garments[0].iid, caseOne().o.garments[0].parts[0].iid, {}, T)));
});
test('種類の違う保存品・不正な使い方は拒否する', () => {
  const { o } = caseOne();
  const e = makeOutfitEntry(o, {}, T);
  assert.throws(() => useGarmentEntry(createOutfit(), e), /種類が違います/);
  assert.throws(() => useOutfitEntry(createOutfit(), e, { mode: 'mix' }), /使い方/);
  assert.throws(() => useOutfitEntry(createOutfit(), e, { form: 'auto' }), /使う形/);
});
