import test from 'node:test';
import assert from 'node:assert/strict';
import { O, createOutfit } from './helpers.mjs';
import { evaluateWarnings, activeWarnings, keptWarnings, warningsFor } from '../../src/model/warnings.js';

function setup() {
  let o = createOutfit();
  let r = O.addGarment(o, 'cb_blouse'); o = r.outfit; const b = r.iid;
  r = O.addGarment(o, 'cb_jacket'); o = r.outfit; const j = r.iid;
  r = O.addGarment(o, 'cb_cardigan'); o = r.outfit; const c = r.iid;
  return { o, b, j, c };
}
const ids = (ws, rule) => ws.filter((w) => w.ruleId === rule);

test('警告は info と warning だけで、設計データを変えない', () => {
  const { o } = setup();
  const before = JSON.stringify(o);
  const ws = evaluateWarnings(o);
  assert.ok(ws.length > 0);
  assert.ok(ws.every((w) => ['info', 'warning'].includes(w.severity)));
  assert.equal(JSON.stringify(o), before);
});
test('維持は発生条件ごと：同じ条件・無関係な変更では非表示のまま、別の組は個別に出る', () => {
  let { o, b, j, c } = setup();
  const w = ids(activeWarnings(o), 'layering_unspecified').find((x) => x.targets.includes(b) && x.targets.includes(j));
  o = O.keepWarning(o, w);
  assert.ok(!ids(activeWarnings(o), 'layering_unspecified').some((x) => x.fp === w.fp));
  assert.ok(ids(activeWarnings(o), 'layering_unspecified').some((x) => x.targets.includes(c)), '同じルールでも別の組は表示');
  o = O.updateGarment(o, b, { color: { mode: 'custom', colorId: 'pure_white' } });
  o = O.setPaletteRole(o, 'primary', { colorId: 'navy' });
  assert.ok(!ids(activeWarnings(o), 'layering_unspecified').some((x) => x.fp === w.fp), '無関係な変更では非表示のまま');
  assert.equal(keptWarnings(o).length, 1);
});
test('関係する条件が変わると再判定する（ベースを変えると別の警告として再表示）', () => {
  let { o, b, j } = setup();
  const w = ids(activeWarnings(o), 'layering_unspecified').find((x) => x.targets.includes(b) && x.targets.includes(j));
  o = O.keepWarning(o, w);
  o = O.changeBase(o, j, 'cb_blazer');
  const again = ids(activeWarnings(o), 'layering_unspecified').find((x) => x.targets.includes(b) && x.targets.includes(j));
  assert.ok(again, '条件が変われば再表示');
  assert.notEqual(again.fp, w.fp);
});
test('関係を決めると警告が消え、維持の一覧から再表示もできる', () => {
  let { o, b, j } = setup();
  const w = ids(activeWarnings(o), 'layering_unspecified').find((x) => x.targets.includes(b) && x.targets.includes(j));
  o = O.keepWarning(o, w);
  o = O.unkeepWarning(o, w.fp);
  assert.ok(activeWarnings(o).some((x) => x.fp === w.fp));
  o = O.setLayering(o, j, b);
  assert.ok(!activeWarnings(o).some((x) => x.fp === w.fp));
});
test('ベルトの二重は info。対象ごとに出る', () => {
  let o = createOutfit();
  const r = O.addGarment(o, 'cb_dress'); o = r.outfit;
  const p = O.newPartDraft('waist'); p.values.sash = 'obi'; o = O.commitPart(o, r.iid, p);
  const belt = O.newAccessoryDraft('cb_acc_belt', { type: 'cb_belt_plain' }); belt.attachedTo = r.iid; o = O.commitAccessory(o, belt);
  const w = ids(activeWarnings(o), 'double_belt');
  assert.equal(w.length, 1);
  assert.equal(w[0].severity, 'info');
  assert.ok(warningsFor(o, belt.iid).length >= 1);
});
test('維持の保存はJSON往復で保たれる', () => {
  let { o, b, j } = setup();
  const w = ids(activeWarnings(o), 'layering_unspecified').find((x) => x.targets.includes(b) && x.targets.includes(j));
  o = O.keepWarning(o, w);
  const back = JSON.parse(JSON.stringify(o));
  assert.equal(keptWarnings(back)[0].fp, w.fp);
});
test('靴が2足は warning、左右で別の靴なら出さない', () => {
  let o = createOutfit();
  const a = O.newAccessoryDraft('cb_acc_shoes', { type: 'sneakers' }); o = O.commitAccessory(o, a);
  const b = O.newAccessoryDraft('cb_acc_shoes', { type: 'geta' }); o = O.commitAccessory(o, b);
  assert.equal(ids(activeWarnings(o), 'multiple_shoes').length, 1);
  o = O.commitAccessory(o, { ...o.accessories[0], side: 'left' });
  o = O.commitAccessory(o, { ...o.accessories[1], side: 'right' });
  assert.equal(ids(activeWarnings(o), 'multiple_shoes').length, 0);
});
