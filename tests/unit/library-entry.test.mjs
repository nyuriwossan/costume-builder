import test from 'node:test';
import assert from 'node:assert/strict';
import { validateEntry, migrateEntry, createEntry, normalizeTags, normalizeName, normalizeNote, entryBytes, ENTRY_FORMAT, ENTRY_SCHEMA_VERSION, LIMITS } from '../../src/library/entry.js';
import { VOCAB_STAMP } from '../../src/catalog/index.js';
import { validateOutfit } from '../../src/model/schema.js';
import { caseOne } from './helpers.mjs';
import { allKinds, outfitEntry, garmentEntry, partEntry, pairPartEntry, accessoryEntry, paletteEntry } from './library-fixtures.mjs';

const T = '2026-12-08T12:00:00.000Z';
const mutate = (e, fn) => { const c = structuredClone(e); fn(c); return c; };
const expectBad = (e, re) => { const v = validateEntry(e); assert.equal(v.ok, false, 'should be rejected'); if (re) assert.ok(v.errors.some((m) => re.test(m)), v.errors.join(' / ')); };

test('5種類の保存品（左右の組・付属小物を含む）が検査を通る', () => {
  for (const e of allKinds(T)) {
    const v = validateEntry(e);
    assert.ok(v.ok, e.kind + ': ' + v.errors.join(' / '));
    assert.equal(e.format, ENTRY_FORMAT); assert.equal(e.schemaVersion, ENTRY_SCHEMA_VERSION);
    assert.match(e.id, /^lib_/);
    assert.deepEqual(e.vocab, { ...VOCAB_STAMP });
    assert.equal(e.trashedAt, null); assert.equal(e.useCount, 0);
  }
  assert.equal(paletteEntry(T).resolved, null);
  assert.equal(garmentEntry(T).reuseForm, 'resolved');
});
test('既存の衣装セット検査は従来どおり（共有部品へ切り出した後も）', () => {
  const { o } = caseOne();
  assert.ok(validateOutfit(o).ok);
  const bad = structuredClone(o); bad.garments[0].parts[1].iid = bad.garments[0].parts[0].iid;
  assert.ok(validateOutfit(bad).errors.some((m) => /重複/.test(m)));
  assert.equal(validateOutfit({ format: 'costume-builder.outfit', schemaVersion: 1, id: 'o', palette: {}, garments: 'broken' }).ok, false);
  assert.equal(validateOutfit({ format: 'costume-builder.outfit', schemaVersion: 1, id: 'o', palette: {}, garments: [], layering: {} }).ok, true);
});
test('名前・タグ・メモの正規化', () => {
  assert.equal(normalizeName('  パフ\u0000スリーブ\n '), 'パフ スリーブ');
  assert.equal(normalizeName('あ'.repeat(200)).length, LIMITS.name);
  assert.deepEqual(normalizeTags([' #冬服 ', '冬服', '', null, 'レース', '  ', 'ﾚｰｽ'.normalize('NFC')]), ['冬服', 'レース', 'ﾚｰｽ']);
  assert.equal(normalizeTags(Array.from({ length: 50 }, (_, i) => 't' + i)).length, LIMITS.tags);
  assert.equal(normalizeNote('一行目\r\n二行目\u0007'), '一行目\n二行目');
  const e = createEntry({ kind: 'palette', name: '  配色  ', tags: ['a', 'a', ' b '], note: '  ', payload: { palette: { primary: null, secondary: null, accent: null, metal: null, gem: null } } }, T);
  assert.equal(e.name, '配色'); assert.deepEqual(e.tags, ['a', 'b']); assert.equal(e.note, undefined);
});
test('殻の検査：ID・種類・名前・日時・タグ・meta・色見本・再利用の既定', () => {
  const e = partEntry(T);
  expectBad(mutate(e, (x) => { x.id = 'g_abc'; }), /保存品のID/);
  expectBad(mutate(e, (x) => { x.kind = 'folder'; }), /種類/);
  expectBad(mutate(e, (x) => { x.name = ''; }), /名前/);
  expectBad(mutate(e, (x) => { x.name = ' 前後に空白 '; }), /名前/);
  expectBad(mutate(e, (x) => { x.createdAt = '昨日'; }), /日時/);
  expectBad(mutate(e, (x) => { x.trashedAt = 123; }), /trashedAt/);
  expectBad(mutate(e, (x) => { x.tags = ['a', 'a']; }), /タグ/);
  expectBad(mutate(e, (x) => { x.meta = { partType: 'sleeves', sideMode: 'left' }; }), /meta/);
  expectBad(mutate(e, (x) => { x.swatches = [{ hex: 'red' }]; }), /色見本/);
  expectBad(mutate(e, (x) => { x.reuseForm = 'auto'; }), /再利用/);
  expectBad(mutate(e, (x) => { x.useCount = -1; }), /使用回数/);
  expectBad(mutate(e, (x) => { delete x.vocab; }), /語彙/);
  expectBad(mutate(paletteEntry(T), (x) => { x.reuseForm = 'resolved'; }), /再利用/);
});
test('JSONとして危険・異常な値を拒否する', () => {
  const e = partEntry(T);
  expectBad(JSON.parse(JSON.stringify(e).replace('"values":{', '"values":{"__proto__":{"polluted":1},')), /使えないキー/);
  expectBad(mutate(e, (x) => { x.payload.parts[0].values.constructor = 'x'; }), /使えないキー/);
  expectBad(mutate(e, (x) => { x.meta.n = Infinity; }), /数値/);
  expectBad(mutate(e, (x) => { x.note = 'x'.repeat(LIMITS.string + 1); }), /長すぎ/);
  let deep = {}; const root = deep; for (let i = 0; i < LIMITS.depth + 5; i++) { deep.n = {}; deep = deep.n; }
  expectBad(mutate(e, (x) => { x.ext = root; }), /深すぎ/);
  expectBad(mutate(e, (x) => { x.ext = { d: new Date() }; }), /JSONで表せない/);
  assert.equal(({}).polluted, undefined);
});
test('中身の検査：IDの重複・文字種、参照関係（重ね着・取り付け先）', () => {
  const o = outfitEntry(T);
  expectBad(mutate(o, (x) => { x.payload.garments[0].parts[1].iid = x.payload.garments[0].parts[0].iid; }), /重複/);
  expectBad(mutate(o, (x) => { x.payload.garments[0].iid = 'g_<script>'; x.resolved.garments[0].iid = 'g_<script>'; }), /使えない文字/);
  expectBad(mutate(o, (x) => { x.payload.layering = [{ iid: 'l_1', over: x.payload.garments[0].iid, under: 'g_missing' }]; }), /存在しない衣装/);
  expectBad(mutate(o, (x) => { x.payload.accessories = [{ iid: 'a_1', category: 'cb_acc_necklace', side: null, values: {}, patterns: [], decorations: [], attachedTo: 'g_missing' }]; }), /取り付け先/);
  expectBad(mutate(o, (x) => { x.payload.format = 'cpw-outfit'; }), /形式/);
  const g = garmentEntry(T, { withAccessory: true });
  expectBad(mutate(g, (x) => { x.payload.accessories[0].attachedTo = 'g_other'; }), /付属小物/);
  expectBad(mutate(g, (x) => { x.payload.accessories = {}; }), /配列/);
  const a = accessoryEntry(T);
  expectBad(mutate(a, (x) => { x.payload.accessory.attachedTo = 'g_1'; }), /取り付け先/);
  expectBad(mutate(a, (x) => { x.payload.accessory.side = 'top'; }), /左右/);
});
test('部位：1つ、または左右の組の2つだけ', () => {
  const p = pairPartEntry(T);
  assert.ok(validateEntry(p).ok);
  expectBad(mutate(p, (x) => { x.payload.parts[1].side = 'left'; x.resolved.parts[1].side = 'left'; }), /左右の組/);
  expectBad(mutate(p, (x) => { delete x.payload.parts[1].pairId; }), /左右の組/);
  expectBad(mutate(p, (x) => { x.payload.parts.push(structuredClone(x.payload.parts[0])); }), /1つ、または/);
  expectBad(mutate(partEntry(T), (x) => { x.payload.parts[0].pairId = 'pair_x'; }), /片側だけ/);
  expectBad(mutate(partEntry(T), (x) => { x.payload.parts = []; }), /1つ、または/);
});
test('色・素材の参照：連動版は連動を許し、固定版は連動を許さない', () => {
  const o = outfitEntry(T);
  assert.ok(JSON.stringify(o.payload).includes('"inherit"'));
  assert.ok(!JSON.stringify(o.resolved).includes('"inherit"'));
  expectBad(mutate(o, (x) => { x.resolved.garments[0].color = { mode: 'inherit', scope: 'set', role: 'primary' }; }), /固定版.*連動|連動が残っています/);
  expectBad(mutate(o, (x) => { x.payload.garments[0].color = { mode: 'inherit', scope: 'set', role: 'tertiary' }; }), /役割/);
  expectBad(mutate(o, (x) => { x.payload.garments[0].color = { mode: 'magic' }; }), /指定方法/);
  expectBad(mutate(o, (x) => { x.payload.garments[0].color = { mode: 'custom', hex: '#fff' }; }), /HEX/);
  expectBad(mutate(o, (x) => { x.payload.garments[0].material = { mode: 'custom' }; }), /素材ID/);
  const a = accessoryEntry(T);
  expectBad(mutate(a, (x) => { x.resolved.accessory.decorations[0].material = { mode: 'inherit', scope: 'host' }; }), /連動が残っています/);
});
test('連動版と固定版の構成（インスタンスID）は一致する', () => {
  expectBad(mutate(outfitEntry(T), (x) => { x.resolved.garments[0].parts.pop(); }), /一致しません/);
  expectBad(mutate(partEntry(T), (x) => { x.resolved.parts[0].decorations[0].iid = 'd_other'; }), /一致しません/);
  expectBad(mutate(partEntry(T), (x) => { x.resolved = null; }), /固定版/);
  expectBad(mutate(paletteEntry(T), (x) => { x.resolved = structuredClone(x.payload); }), /固定版は不要/);
});
test('配色セットの検査', () => {
  expectBad(mutate(paletteEntry(T), (x) => { x.payload.palette.extra = { colorId: 'navy' }; }), /役割/);
  expectBad(mutate(paletteEntry(T), (x) => { x.payload.palette.primary = { hex: '#12345' }; }), /HEX/);
  expectBad(mutate(paletteEntry(T), (x) => { x.payload.palette.primary = 'navy'; }), /値が不正/);
});
test('版の移行：今の版はそのまま、新しい版と形式違いは拒否', () => {
  const e = paletteEntry(T);
  const m = migrateEntry(e);
  assert.ok(m.ok); assert.equal(m.migrated, false); assert.notEqual(m.entry, e); assert.deepEqual(m.entry, e);
  const newer = migrateEntry({ ...e, schemaVersion: ENTRY_SCHEMA_VERSION + 1 });
  assert.equal(newer.ok, false); assert.match(newer.errors[0], /新しい版/);
  assert.equal(migrateEntry({ ...e, format: 'cpw-library' }).ok, false);
  assert.equal(migrateEntry({ ...e, schemaVersion: 0 }).ok, false);
  assert.equal(migrateEntry('x').ok, false);
});
test('大きすぎる保存品は拒否し、大きさはUTF-8で数える', () => {
  const e = paletteEntry(T);
  assert.equal(entryBytes({ s: 'あ' }), JSON.stringify({ s: 'あ' }).length + 2);
  const big = mutate(e, (x) => { x.ext = { chunks: Array.from({ length: 80 }, () => 'あ'.repeat(5000)) }; });
  expectBad(big, /大きすぎ/);
});
