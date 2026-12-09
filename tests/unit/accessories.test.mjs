import test from 'node:test';
import assert from 'node:assert/strict';
import { O, createOutfit } from './helpers.mjs';
import * as G from '../../src/gen/compose.js';
import { catalog, getAccessoryType, searchAccessories } from '../../src/catalog/index.js';
import { accessoryTypes } from '../../src/data/builder/accessories.js';
import { validateOutfit } from '../../src/model/schema.js';

const add = (o, cat, values, extra = {}) => { const a = O.newAccessoryDraft(cat, values); Object.assign(a, extra); return { o: O.commitAccessory(o, a), a }; };

test('小物の語彙：19区分（2026-12-09 ナースキャップを追加）、新規IDは cb_、各区分の中でIDが重複せず、役割に応じた英語を持つ', () => {
  assert.equal(catalog.accessoryTypes.length, 19);
  for (const t of accessoryTypes) assert.match(t.id, /^cb_acc_[a-z]+$/);
  for (const t of catalog.accessoryTypes) {
    assert.ok(t.labelJa && t.head, t.id);
    for (const a of t.axes) {
      const ids = a.options.map((o) => o.id);
      assert.equal(new Set(ids).size, ids.length, t.id + '.' + a.key);
      for (const o of a.options) {
        assert.ok(o.labelJa, o.id);
        if (o.source === 'cb') assert.match(o.id, /^cb_/);
        if (a.role === 'noun' || a.role === 'gem') assert.ok(o.en, o.id);
        if (a.role === 'mod') assert.ok(o.mod, t.id + ' ' + o.id);
        if (a.role === 'suffix') assert.ok(o.suffix, o.id);
        if (a.role === 'position') assert.ok(o.at, o.id);
        if (a.role === 'mark') assert.ok(o.mod || o.suffix, o.id);
        assert.doesNotMatch([o.en, o.mod, o.suffix, o.at].join(' '), /\b(grey|colour|jewellery|armour)\b/);
      }
      if (a.showWhen) assert.ok(t.axes.some((x) => x.key === a.showWhen.axis));
    }
  }
});
test('小物の種類で同じ旧IDを2つの区分に使い回さない', () => {
  const seen = new Map();
  for (const t of catalog.accessoryTypes) for (const a of t.axes) for (const o of a.options) {
    if (!o.ref || a.role !== 'noun') continue;
    assert.ok(!seen.has(o.ref), o.ref + ' が ' + seen.get(o.ref) + ' と ' + t.id);
    seen.set(o.ref, t.id);
  }
});
test('追加指示の小物（髪飾り・組紐・房飾り・ネクタイ・クラバット・眼鏡・モノクル・仮面・懐中時計・アンクレット・アームレット・チョーカー・イヤーカフ）を検索で引ける', () => {
  for (const q of ['髪飾り', '組紐', '房飾り', 'ネクタイ', 'クラバット', 'モノクル', '仮面', '懐中時計', 'アンクレット', 'アームレット', 'チョーカー', 'イヤーカフ', 'pocket watch', 'cravat']) {
    assert.ok(searchAccessories(q).length > 0, q);
  }
});
test('同じ種類の小物を複数追加し、独立して編集・削除できる', () => {
  let o = createOutfit();
  let r1 = add(o, 'cb_acc_ring', { type: 'cb_ring_band' }, { side: 'left' }); o = r1.o;
  let r2 = add(o, 'cb_acc_ring', { type: 'cb_ring_band' }, { side: 'right' }); o = r2.o;
  assert.notEqual(r1.a.iid, r2.a.iid);
  const edited = structuredClone(o.accessories[1]); edited.values.gem = 'cb_gem_ruby';
  o = O.commitAccessory(o, edited);
  assert.equal(o.accessories[0].values.gem, undefined);
  const d = O.duplicateAccessory(o, r1.a.iid); o = d.outfit;
  assert.equal(o.accessories.length, 3);
  o = O.removeAccessory(o, r1.a.iid);
  assert.ok(o.accessories.some((a) => a.iid === d.iid));
  assert.ok(validateOutfit(o).ok);
});
test('指輪：左右と指の位置が英文で入れ替わらない', () => {
  let o = createOutfit();
  o = add(o, 'cb_acc_ring', { type: 'cb_ring_signet', finger: 'cb_finger_ring' }, { side: 'left', color: { mode: 'custom', colorId: 'bright_gold' } }).o;
  o = add(o, 'cb_acc_ring', { type: 'cb_ring_band', finger: 'cb_finger_thumb' }, { side: 'right' }).o;
  o = add(o, 'cb_acc_ring', { type: 'cb_ring_band', finger: 'cb_finger_middle' }).o;
  assert.equal(G.detailed(o), 'A bright gold signet ring on the left ring finger, a band ring on the right thumb and a band ring on the middle finger.');
});
test('耳飾り（左右一組）：既定は両耳、片耳は単数形と耳の位置', () => {
  let o = createOutfit();
  o = add(o, 'cb_acc_earrings', { type: 'cb_ear_drop', gem: 'cb_gem_pearl' }).o;
  o = add(o, 'cb_acc_earrings', { type: 'cb_ear_cuff' }, { side: 'right' }).o;
  assert.equal(G.detailed(o), 'Drop earrings set with a pearl, and an ear cuff on the right ear.');
  assert.throws(() => O.commitAccessory(createOutfit(), Object.assign(O.newAccessoryDraft('cb_acc_ring'), { side: 'both' })), /片側/);
});
test('髪飾り：取り付け位置に左右が入る。宝石の色は宝石の句に付く', () => {
  let o = createOutfit();
  o = add(o, 'cb_acc_hair', { type: 'cb_hair_kanzashi', place: 'cb_hpos_side', gem: 'cb_gem_crystal' }, { side: 'left', color2: { mode: 'custom', colorId: 'ice_blue' } }).o;
  assert.equal(G.detailed(o), 'A kanzashi hairpin set with an ice blue crystal on the left side of the head.');
});
test('小物への装飾：取り付け先の色・素材を継承し、未指定なら補完しない', () => {
  let o = createOutfit();
  o = O.setPaletteRole(o, 'metal', { colorId: 'antique_gold' });
  const boots = O.newAccessoryDraft('cb_acc_shoes', { type: 'lace_up_boots' });
  boots.color = { mode: 'inherit', scope: 'set', role: 'metal' };
  boots.decorations = [{ iid: 'd_b', catalogId: 'buckles', color: { mode: 'inherit', scope: 'host' }, material: { mode: 'inherit', scope: 'host' } }];
  o = O.commitAccessory(o, boots);
  assert.equal(G.detailed(o), 'Antique gold lace-up boots decorated with antique gold buckles.');
  o = O.setPaletteRole(o, 'metal', null);
  assert.equal(G.detailed(o), 'Lace-up boots decorated with buckles.');
  assert.ok(G.detailedSentences(o).issues.some((i) => /連動先/.test(i.messageJa)));
});
test('ベルト：衣装付属のベルトと小物のベルトを区別し、取り付け先を英文に書く', () => {
  let o = createOutfit();
  const r = O.addGarment(o, 'cb_dress'); o = r.outfit;
  const w = O.newPartDraft('waist'); w.values.sash = 'obi'; o = O.commitPart(o, r.iid, w);
  o = add(o, 'cb_acc_belt', { type: 'cb_belt_plain', width: 'narrow_belt' }, { attachedTo: r.iid, material: { mode: 'custom', materialId: 'leather' } }).o;
  assert.equal(G.detailed(o), 'A dress with an obi. Paired with a narrow leather belt over the dress.');
  const removed = O.removeGarment(o, r.iid);
  assert.equal(removed.accessories[0].attachedTo, undefined);
  assert.equal(G.detailed(removed), 'A narrow leather belt.');
});
test('ブローチ：取り付け先の位置と衣装', () => {
  let o = createOutfit();
  const r = O.addGarment(o, 'cb_jacket'); o = r.outfit;
  o = add(o, 'cb_acc_brooch', { type: 'cb_brooch_cameo' }, { attachedTo: r.iid, location: 'collar' }).o;
  assert.equal(G.short(o), 'jacket, cameo brooch pinned to the collar of the jacket');
  assert.throws(() => O.commitAccessory(o, Object.assign(O.newAccessoryDraft('cb_acc_ring'), { attachedTo: r.iid })), /取り付けられません/);
});
test('Markdown と日本語構造一覧に小物の節が出る', () => {
  let o = createOutfit();
  o = add(o, 'cb_acc_eyewear', { type: 'cb_eye_monocle' }, { side: 'right', color2: { mode: 'custom', colorId: 'sky_blue' } }).o;
  assert.equal(G.markdown(o), '## Accessories\n- A monocle with sky blue lenses on the right eye.');
  assert.match(G.japaneseStructure(o), /小物\n　├ 眼鏡・モノクル：モノクル／左右：右/);
});
test('手袋は旧工房の4軸を使い、腕カバーでは指先の軸を休止する', () => {
  let o = createOutfit();
  o = add(o, 'cb_acc_gloves', { type: 'hand_arm_warmers', fingertips: 'fingerless', length: 'elbow_length', material: 'knit_hand' }).o;
  assert.equal(G.detailed(o), 'Elbow-length knit arm warmers.');
  assert.ok(getAccessoryType('cb_acc_gloves').axes.find((a) => a.key === 'fingertips').showWhen);
});

test('小物の修飾語が種類名と同じ意味なら重ねない（2026-12-09）。別の意味の修飾語・色・素材は残す', async () => {
  const G = await import('../../src/gen/compose.js');
  const S = await import('../../src/model/schema.js');
  const phrase = (values, color) => {
    const o = S.createOutfit(); o.garments.push(S.createGarment('cb_dress'));
    const a = S.createAccessory('cb_acc_shoes'); a.values = values; if (color) a.color = { mode: 'custom', colorId: color };
    o.accessories.push(a);
    return G.short(o).split(', ').slice(1).join(', ');
  };
  assert.equal(phrase({ type: 'knee_high_boots', shaft: 'cb_shaft_knee', heel: 'cb_heel_stiletto', fastening: 'cb_fasten_lace' }, 'jet_black'),
    'stiletto-heeled lace-up jet black polished knee-high boots');
  assert.equal(phrase({ type: 'lace_up_boots', fastening: 'cb_fasten_lace', shaft: 'cb_shaft_thigh' }), 'thigh-high lace-up boots');
  assert.equal(phrase({ type: 'cb_shoe_ankle_boots', shaft: 'cb_shaft_ankle' }), 'ankle boots');
  assert.equal(phrase({ type: 'cb_shoe_platform', heel: 'cb_heel_platform' }), 'platform shoes');
  // 別の意味（high-heeled と knee-high）は残す。種類名に入っていない丈も残す
  assert.equal(phrase({ type: 'knee_high_boots', heel: 'cb_heel_high' }), 'high-heeled polished knee-high boots');
  assert.equal(phrase({ type: 'cb_shoe_boots', shaft: 'cb_shaft_knee' }), 'knee-high boots');
  assert.equal(phrase({ type: 'knee_high_boots', shaft: 'cb_shaft_thigh' }), 'thigh-high polished knee-high boots'); // 食い違いは消さない（意図の判断は利用者に任せる）
});
