import test from 'node:test';
import assert from 'node:assert/strict';
import { O, createOutfit, caseOne } from './helpers.mjs';
import { validateOutfit } from '../../src/model/schema.js';

const allIds = (o) => o.garments.flatMap((g) => [g.iid, ...[...g.parts, ...g.dormant].flatMap((p) => [p.iid, ...(p.decorations || []).map((d) => d.iid)]), ...g.decorations.map((d) => d.iid)]);

test('操作は元の衣装セットを変更しない', () => {
  const { o, g } = caseOne();
  const before = JSON.stringify(o);
  O.addGarment(o, 'cb_blouse'); O.duplicateGarment(o, g); O.removeGarment(o, g); O.updateGarment(o, g, { fit: 'relaxed' });
  assert.equal(JSON.stringify(o), before);
});
test('衣装の複製：子要素ごと新しいIDが発行され、片方の編集が他方に影響しない', () => {
  const { o, g } = caseOne();
  const r = O.duplicateGarment(o, g);
  const ids = allIds(r.outfit);
  assert.equal(new Set(ids).size, ids.length);
  const copy = r.outfit.garments.find((x) => x.iid === r.iid);
  const p = structuredClone(copy.parts.find((x) => x.type === 'collar'));
  p.values.shape = 'peter_pan_collar';
  const edited = O.commitPart(r.outfit, r.iid, p);
  const orig = edited.garments.find((x) => x.iid === g);
  assert.equal(orig.parts.find((x) => x.type === 'collar').values.shape, 'sailor_collar');
  const o2 = O.removeDecoration(edited, { garment: r.iid }, copy.decorations[0].iid);
  assert.equal(o2.garments.find((x) => x.iid === g).decorations.length, 1);
});
test('同じ種類の装飾を複数付け、片方だけを変更・削除できる', () => {
  let { o, g } = caseOne();
  const d1 = O.newDecorationDraft('ribbon_bow'); d1.location = 'chest'; o = O.commitDecoration(o, { garment: g }, d1);
  const r = O.duplicateDecoration(o, { garment: g }, d1.iid); o = r.outfit;
  const d2 = structuredClone(o.garments[0].decorations.find((d) => d.iid === r.iid));
  d2.location = 'cuffs'; d2.color = { mode: 'custom', colorId: 'deep_crimson' };
  o = O.commitDecoration(o, { garment: g }, d2);
  const decos = o.garments[0].decorations;
  assert.equal(decos.find((d) => d.iid === d1.iid).location, 'chest');
  assert.equal(decos.find((d) => d.iid === d1.iid).color, undefined);
  o = O.removeDecoration(o, { garment: g }, d1.iid);
  assert.ok(o.garments[0].decorations.some((d) => d.iid === r.iid));
  assert.ok(!o.garments[0].decorations.some((d) => d.iid === d1.iid));
});
test('左右別：左右のパーツは独立したIDと値を持ち、相方を消しても片方は残る', () => {
  let { o } = caseOne();
  const r = O.addGarment(o, 'cb_blouse'); o = r.outfit;
  const p = O.newPartDraft('sleeves'); p.values.shape = 'puff_sleeves';
  const [L, R] = O.splitPartSides(p);
  R.values = { shape: 'bishop_sleeves' };
  o = O.commitPartPair(o, r.iid, L, R);
  const parts = o.garments.find((x) => x.iid === r.iid).parts;
  assert.equal(parts.length, 2);
  assert.notEqual(L.iid, R.iid);
  assert.equal(parts.find((x) => x.side === 'left').values.shape, 'puff_sleeves');
  assert.equal(parts.find((x) => x.side === 'right').values.shape, 'bishop_sleeves');
  o = O.removePart(o, r.iid, R.iid);
  const left = o.garments.find((x) => x.iid === r.iid).parts[0];
  assert.equal(left.side, 'left');
  assert.equal(left.pairId, undefined);
});
test('同じ部位・同じ側を重ねて付けることはできない', () => {
  const { o, g } = caseOne();
  assert.throws(() => O.commitPart(o, g, O.newPartDraft('collar')), /すでに/);
  assert.throws(() => O.commitPart(o, g, O.newPartDraft('collar', 'left')), /左右を分けられません/);
});
test('ベース変更：適用外のパーツは休止へ移り、戻すと復元される（黙って消えない）', () => {
  const { o, g } = caseOne();
  const plan = O.previewBaseChange(o, g, 'cb_skirt');
  assert.deepEqual(plan.dormant.map((p) => p.type).sort(), ['collar', 'sleeves']);
  const o2 = O.changeBase(o, g, 'cb_skirt');
  const g2 = o2.garments[0];
  assert.deepEqual(g2.parts.map((p) => p.type), ['hem']);
  assert.equal(g2.dormant.length, 2);
  assert.equal(g2.dormant.find((p) => p.type === 'sleeves').decorations.length, 1);
  const o3 = O.changeBase(o2, g, 'cb_dress');
  assert.deepEqual(o3.garments[0].parts.map((p) => p.type).sort(), ['collar', 'hem', 'sleeves']);
  assert.equal(o3.garments[0].dormant.length, 0);
  const o4 = O.discardDormant(o2, g, g2.dormant[0].iid);
  assert.equal(o4.garments[0].dormant.length, 1);
});
test('一覧の並べ替えは重ね着の関係を変えない。衣装を消すと関係も消える', () => {
  let { o, g } = caseOne();
  const r = O.addGarment(o, 'cb_cardigan'); o = r.outfit;
  o = O.setLayering(o, r.iid, g);
  const rel = JSON.stringify(o.layering);
  o = O.moveGarment(o, r.iid, -1);
  assert.equal(o.garments[0].iid, r.iid);
  assert.equal(JSON.stringify(o.layering), rel);
  assert.equal(O.removeGarment(o, g).layering.length, 0);
});
test('衣装の項目は決められたものだけ変更でき、null で未設定へ戻る', () => {
  const { o, g } = caseOne();
  assert.throws(() => O.updateGarment(o, g, { parts: [] }));
  const o2 = O.updateGarment(o, g, { length: null });
  assert.ok(!('length' in o2.garments[0]));
});
test('JSONの往復で全階層・ID・色連動・重ね着の関係を保持し、形の検査を通る', () => {
  let { o, g } = caseOne();
  const r = O.addGarment(o, 'cb_cardigan'); o = O.setLayering(r.outfit, r.iid, g);
  const back = JSON.parse(JSON.stringify(o));
  assert.deepEqual(back, o);
  assert.ok(validateOutfit(back).ok);
});
test('壊れたデータは検査で拒否される', () => {
  assert.equal(validateOutfit(null).ok, false);
  assert.equal(validateOutfit({ format: 'x' }).ok, false);
  const { o } = caseOne();
  const bad = structuredClone(o); bad.garments[0].parts[1].iid = bad.garments[0].parts[0].iid;
  assert.equal(validateOutfit(bad).ok, false);
  const bad2 = structuredClone(o); bad2.palette.primary = { colorId: 'navy', hex: 'red' };
  assert.equal(validateOutfit(bad2).ok, false);
});
