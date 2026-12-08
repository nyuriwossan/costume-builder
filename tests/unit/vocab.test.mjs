import test from 'node:test';
import assert from 'node:assert/strict';
import * as LG from '../../src/data/legacy/garments.js';
import { catalog, getKind, getPartType, getLayer, partTypesFor, lengthOptionsFor, garmentLocations, searchGarments } from '../../src/catalog/index.js';
import { layers, garmentKinds, coverageZones, garmentStyles, garmentGroups } from '../../src/data/builder/structure.js';
import { partTypes } from '../../src/data/builder/part-types.js';
import { singleGarments } from '../../src/data/builder/garments.js';
import { extraLocations, arrangements } from '../../src/data/builder/decor.js';

const cbIds = [
  ...layers.filter((x) => x.id).map((x) => x.id), ...garmentKinds.map((x) => x.id), ...coverageZones.map((x) => x.id),
  ...garmentStyles.map((x) => x.id), ...garmentGroups.map((x) => x.id), ...singleGarments.filter((x) => x.id).map((x) => x.id),
  ...extraLocations.map((x) => x.id), ...arrangements.map((x) => x.id),
  ...partTypes.flatMap((p) => p.axes.flatMap((a) => a.options.filter((o) => o.id).map((o) => o.id)))
];
const newPartTypeIds = partTypes.map((p) => p.id).filter((id) => !['collar', 'neckline', 'shoulders', 'sleeves', 'closure', 'waist', 'skirt_shape', 'hem', 'straps', 'back', 'cutout'].includes(id));

test('新規語彙のIDは cb_ で始まる（旧IDと物理的に区別できる）', () => {
  for (const id of [...cbIds, ...newPartTypeIds]) assert.match(id, /^cb_[a-z0-9_]+$/, id);
});
test('部位タイプの名前を旧スロットと共有する場合は、同じ意味の旧スロットが存在する', async () => {
  const { partSlots } = await import('../../src/data/legacy/parts.js');
  for (const p of partTypes) if (!p.id.startsWith('cb_')) assert.ok(partSlots.some((s) => s.id === p.id), p.id);
});
test('衣装カタログ：単品とセット衣装でIDが重複せず、旧基本衣装184件はどちらか一方に必ず入る', () => {
  const all = [...catalog.singleGarments, ...catalog.ensembles];
  const ids = all.map((g) => g.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const g of LG.garments) {
    const n = all.filter((x) => x.id === g.id).length;
    assert.equal(n, 1, g.id);
  }
  assert.equal(catalog.ensembles.length + catalog.singleGarments.filter((g) => g.ref && g.ref.startsWith('garments/')).length, LG.garments.length);
});
test('単品衣服は日本語名・英語・種別・被覆範囲・層・分類を持ち、英語名が重複しない', () => {
  const ens = new Set();
  for (const g of catalog.singleGarments) {
    assert.ok(g.labelJa && g.en, g.id);
    assert.ok(getKind(g.kind), g.id + ' kind');
    assert.ok(getLayer(g.layer), g.id + ' layer');
    assert.ok(g.cover.length && g.cover.every((z) => coverageZones.some((c) => c.id === z)), g.id + ' cover');
    assert.ok(garmentGroups.some((x) => x.id === g.group), g.id + ' group');
    assert.ok(g.styles.every((s) => garmentStyles.some((x) => x.id === s)), g.id + ' style');
    assert.ok(!ens.has(g.en), '英語名の重複: ' + g.en); ens.add(g.en);
  }
});
test('分類ごとに十分な単品衣服がある（全身・上半身・下半身・アウター・インナー）', () => {
  for (const grp of ['cb_group_full', 'cb_group_upper', 'cb_group_lower', 'cb_group_outer', 'cb_group_inner']) {
    assert.ok(catalog.singleGarments.filter((g) => g.group === grp).length >= 10, grp);
  }
  for (const s of garmentStyles) assert.ok(catalog.singleGarments.filter((g) => g.styles.includes(s.id)).length >= 8, s.id);
});
test('衣服種別の部位はすべて定義されている。丈の候補は修飾語形を持つ', () => {
  for (const k of garmentKinds) for (const id of [...k.core, ...k.more]) assert.ok(getPartType(id), k.id + ' → ' + id);
  for (const g of catalog.singleGarments) {
    for (const id of g.coreExtra || []) assert.ok(getPartType(id));
    for (const l of lengthOptionsFor(g.id)) { const m = catalog.modifiers.length[l.id]; assert.ok(m && (m.mod || m.suffix), l.id); }
  }
});
test('部位の軸：各軸の中でIDが重複せず、役割に応じた英語を持つ', () => {
  for (const p of catalog.partTypes) {
    assert.ok(p.labelJa);
    const keys = p.axes.map((a) => a.key);
    assert.equal(new Set(keys).size, keys.length, p.id);
    for (const a of p.axes) {
      const ids = a.options.map((o) => o.id);
      assert.equal(new Set(ids).size, ids.length, p.id + '.' + a.key);
      for (const o of a.options) {
        assert.ok(o.labelJa, o.id);
        if (o.exclusive) { assert.ok(o.en || o.noun, o.id); continue; }
        if (a.role === 'mod') assert.ok(o.mod, p.id + '.' + a.key + ' mod ' + o.id);
        if (a.role === 'suffix') assert.ok(o.suffix, o.id);
        if (['noun', 'feature', 'sub'].includes(a.role)) assert.ok(o.en, o.id);
      }
      if (a.showWhen) assert.ok(keys.includes(a.showWhen.axis), 'showWhen ' + a.key);
    }
  }
});
test('同じ旧IDを複数の部位で使い回さない（意味の重複を作らない）', () => {
  const seen = new Map();
  for (const p of catalog.partTypes) for (const a of p.axes) for (const o of a.options) {
    if (!o.ref) continue;
    assert.ok(!seen.has(o.ref), `${o.ref} が ${seen.get(o.ref)} と ${p.id}.${a.key} の両方にある`);
    seen.set(o.ref, p.id + '.' + a.key);
  }
});
test('段数は段状のスカートと複数段の裾にだけ現れる', () => {
  const tiered = catalog.partTypes.flatMap((p) => p.axes.filter((a) => a.key === 'tiers').map((a) => [p.id, a.showWhen]));
  assert.deepEqual(tiered.map((t) => t[0]).sort(), ['hem', 'skirt_shape']);
  for (const [, w] of tiered) assert.ok(w && w.in.length);
});
test('英語は American English（grey/colour/armour を含まない）', () => {
  const texts = [...catalog.singleGarments.map((g) => g.en), ...catalog.partTypes.flatMap((p) => p.axes.flatMap((a) => a.options.map((o) => [o.en, o.mod, o.suffix, o.noun].join(' ')))),
    ...catalog.arrangements.map((a) => a.at + ' ' + a.bare), ...catalog.locations.map((l) => l.promptEn)];
  for (const t of texts) assert.doesNotMatch(t, /\b(grey|colour|armour|jewellery)\b/i, t);
});
test('装飾の位置：衣装から導いた候補は実在する', () => {
  for (const g of [...catalog.singleGarments, ...catalog.ensembles]) {
    const locs = garmentLocations(g.id);
    assert.ok(locs.length >= 1 && locs.every(Boolean), g.id);
  }
});
test('検索：日本語（ひらがな）・英語・別名で引ける', () => {
  assert.ok(searchGarments('ぶらうす').some((g) => g.id === 'cb_blouse'));
  assert.ok(searchGarments('Trousers').some((g) => g.id === 'cb_trousers'));
  assert.ok(searchGarments('スラックス').some((g) => g.id === 'cb_trousers'));
  assert.ok(searchGarments('', { group: 'cb_group_ensemble' }).every((g) => g.ensemble));
});
