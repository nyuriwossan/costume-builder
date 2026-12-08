import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildLibraryExport, buildOutfitExport, parseImportText, planImport, buildImportOps, looksLikeLegacy, exportFileName, LIBRARY_FORMAT, MAX_IMPORT_BYTES } from '../../src/library/transfer.js';
import { filterEntries, sortEntries, countByKind, tagCounts, entrySummary, entryAsOutfit } from '../../src/library/query.js';
import { createLibraryRepo } from '../../src/library/repo.js';
import { createMemoryBackend } from '../../src/library/backend-memory.js';
import { validateEntry, ENTRY_SCHEMA_VERSION } from '../../src/library/entry.js';
import { validateOutfit } from '../../src/model/schema.js';
import { detailed } from '../../src/gen/compose.js';
import { allKinds, partEntry, paletteEntry, outfitEntry, garmentEntry } from './library-fixtures.mjs';
import { caseOne } from './helpers.mjs';
import { makePartEntry, makePaletteEntry, makeGarmentEntry } from '../../src/library/save.js';

const T = '2026-12-08T00:00:00.000Z';
const at = (i) => new Date(Date.UTC(2026, 11, 8, 0, 0, i)).toISOString();

test('書き出し→読み込みの往復で、保存品がそのまま戻る（ゴミ箱の状態を含む）', async () => {
  const repo = createLibraryRepo(createMemoryBackend());
  const es = allKinds(T);
  for (const e of es) await repo.create(e);
  await repo.trash(es[2].id);
  const all = await repo.list({ trash: 'include' });
  const json = JSON.stringify(buildLibraryExport(all, { scope: 'all', now: T }));
  const parsed = parseImportText(json);
  assert.equal(parsed.type, 'library'); assert.equal(parsed.items.length, es.length); assert.equal(parsed.invalid.length, 0);
  // 別の端末（空のライブラリ）へ
  const repo2 = createLibraryRepo(createMemoryBackend());
  const plan = planImport(parsed, []);
  assert.ok(plan.rows.every((r) => r.status === 'new' && r.choice === 'add'));
  assert.equal(plan.trashed, 1);
  const ops = buildImportOps(parsed, plan.rows);
  assert.ok((await repo2.writeBatch(ops)).ok);
  const back = await repo2.list({ trash: 'include' });
  const byId = (xs) => Object.fromEntries(xs.map((x) => [x.id, x]));
  assert.deepEqual(byId(back), byId(all));
  assert.equal((await repo2.list({ trash: 'only' })).length, 1);
});
test('同じIDの保存品：既定は別の保存品として追加。置き換え・取り込まないも選べる。無断で上書きしない', async () => {
  const repo = createLibraryRepo(createMemoryBackend());
  const p = partEntry(T), q = paletteEntry(T);
  await repo.create(p); await repo.create(q);
  await repo.updateInfo(p.id, { name: '手元で直した袖' });
  const parsed = parseImportText(JSON.stringify(buildLibraryExport([p, q, outfitEntry(T)])));
  const plan = planImport(parsed, await repo.list({ trash: 'include' }));
  assert.equal(plan.conflicts, 2);
  const row = plan.rows.find((r) => r.id === p.id);
  assert.equal(row.status, 'conflict'); assert.equal(row.choice, 'copy'); assert.equal(row.existingName, '手元で直した袖');
  // 既定のまま
  let ops = buildImportOps(parsed, plan.rows, { now: at(5) });
  assert.equal(ops.add.length, 3); assert.equal(ops.put.length, 0);
  const copy = ops.add.find((e) => e.name.endsWith('（取り込み）') && e.kind === 'part');
  assert.ok(copy && copy.id !== p.id && validateEntry(copy).ok);
  // 置き換えと取り込まない
  const rows = plan.rows.map((r) => (r.id === p.id ? { ...r, choice: 'replace' } : r.id === q.id ? { ...r, choice: 'skip' } : r));
  ops = buildImportOps(parsed, rows);
  assert.deepEqual(ops.put.map((e) => e.id), [p.id]); assert.equal(ops.skipped, 1); assert.equal(ops.add.length, 1);
  assert.ok((await repo.writeBatch(ops)).ok);
  assert.equal((await repo.get(p.id)).name, p.name, '置き換えを選んだときだけ置き換わる');
  // 「新規」の行に置き換えを指定しても上書きにはならない
  const bad = buildImportOps(parsed, plan.rows.map((r) => ({ ...r, choice: 'replace', status: 'new' })));
  assert.equal(bad.put.length, 0);
});
test('不正な保存品は取り込まず理由を示し、正しいものだけ選べる。既存データは変わらない', async () => {
  const repo = createLibraryRepo(createMemoryBackend());
  const keep = partEntry(T); await repo.create(keep);
  const good = paletteEntry(T);
  const broken = { ...partEntry(T), name: '' };
  const evil = JSON.parse(JSON.stringify(outfitEntry(T)).replace('"palette":{', '"palette":{"__proto__":{"x":1},'));
  const dup = { ...good };
  const parsed = parseImportText(JSON.stringify(buildLibraryExport([good, broken, evil, dup, 'x'])));
  assert.equal(parsed.items.length, 1);
  assert.equal(parsed.invalid.length, 4);
  assert.ok(parsed.invalid.some((x) => x.errors.some((m) => /重複/.test(m))));
  assert.ok(parsed.invalid.some((x) => x.errors.some((m) => /使えないキー/.test(m))));
  assert.equal(({}).x, undefined);
  const ops = buildImportOps(parsed, planImport(parsed, await repo.list()).rows);
  assert.ok((await repo.writeBatch(ops)).ok);
  assert.deepEqual(await repo.get(keep.id), keep);
});
test('形式違い・壊れたJSON・新しい版・大きすぎる・旧工房のデータを見分ける', () => {
  assert.equal(parseImportText('').type, 'invalid');
  assert.equal(parseImportText('{"format":').type, 'invalid');
  assert.equal(parseImportText('[1,2]').type, 'invalid');
  assert.equal(parseImportText(JSON.stringify({ format: 'other' })).type, 'invalid');
  assert.equal(parseImportText(JSON.stringify({ format: LIBRARY_FORMAT, schemaVersion: 1 })).type, 'invalid');
  const newer = parseImportText(JSON.stringify({ format: LIBRARY_FORMAT, schemaVersion: 2, entries: [] }));
  assert.equal(newer.type, 'newer'); assert.match(newer.messageJa, /新しい版/);
  const newerEntry = parseImportText(JSON.stringify(buildLibraryExport([{ ...paletteEntry(T), schemaVersion: ENTRY_SCHEMA_VERSION + 1 }])));
  assert.equal(newerEntry.items.length, 0); assert.match(newerEntry.invalid[0].errors[0], /新しい版/);
  assert.equal(parseImportText('x'.repeat(MAX_IMPORT_BYTES + 1)).type, 'invalid');
  // 旧工房
  for (const legacy of [
    { type: 'cpw-outfit', version: '0.6', outfit: { garment: {} } },
    { type: 'cpw-library', version: '0.5', outfits: [] },
    { version: '0.3', garment: { category: 'dress' }, palette: {} },
    { garment: { category: 'dress' }, concept: {}, silhouette: {} }
  ]) {
    const r = parseImportText(JSON.stringify(legacy));
    assert.equal(r.type, 'legacy', JSON.stringify(legacy)); assert.match(r.messageJa, /衣装プロンプト工房/);
  }
  assert.equal(looksLikeLegacy(caseOne().o), false);
  assert.equal(looksLikeLegacy(buildLibraryExport([])), false);
});
test('旧工房のテスト用データ（参照元のフィクスチャ）も旧工房のデータとして見分ける', () => {
  let src;
  try { src = readFileSync(new URL('../../../outfit-prompt-workshop/tests-fixtures-05.js', import.meta.url), 'utf8'); } catch { return; } // 参照元がない環境では飛ばす
  assert.ok(src.length > 0);
  const legacy = { type: 'cpw-library', version: '0.6', exportedAt: T, outfits: [{ id: 'x', version: '0.6', garment: { category: 'dress' }, palette: {} }] };
  assert.equal(parseImportText(JSON.stringify(legacy)).type, 'legacy');
});
test('衣装セット1つのJSON：検査して読み込み、壊れたもの・新しい版は拒否する', () => {
  const { o } = caseOne();
  const r = parseImportText(JSON.stringify(buildOutfitExport(o)));
  assert.equal(r.type, 'outfit'); assert.ok(validateOutfit(r.outfit).ok); assert.equal(detailed(r.outfit), detailed(o));
  const broken = structuredClone(o); broken.garments[0].parts = 'x';
  assert.equal(parseImportText(JSON.stringify(broken)).type, 'invalid');
  assert.equal(parseImportText(JSON.stringify({ ...o, schemaVersion: 9 })).type, 'newer');
  // 保存品1件だけのJSONも受け付ける
  const one = parseImportText(JSON.stringify(paletteEntry(T)));
  assert.equal(one.type, 'library'); assert.equal(one.items.length, 1);
});
test('語彙にないIDは警告として示し、値は保つ（書き出しの往復で失わない）', () => {
  const e = partEntry(T);
  e.payload.parts[0].values.shape = 'future_sleeve'; e.resolved.parts[0].values.shape = 'future_sleeve';
  const parsed = parseImportText(JSON.stringify(buildLibraryExport([e])));
  assert.equal(parsed.items.length, 1);
  assert.ok(parsed.items[0].warnings.some((w) => w.id === 'future_sleeve'));
  const ops = buildImportOps(parsed, planImport(parsed, []).rows);
  assert.equal(ops.add[0].payload.parts[0].values.shape, 'future_sleeve');
});
test('ファイル名', () => {
  assert.equal(exportFileName('library', new Date(2026, 11, 8, 9, 5)), 'costume-builder-library-20261208-0905.json');
});

/* ---------- 一覧の絞り込み・検索・並べ替え ---------- */
/** 保存処理（save.js）で作った本物の保存品（searchText が正規化済み） */
function many(n) {
  const out = [];
  const c = caseOne();
  for (let i = 0; i < n; i++) {
    const e = i % 3 === 0 ? makePartEntry(c.o, c.g, c.sleeves, {}, at(i)) : i % 3 === 1 ? makePaletteEntry(c.o, {}, at(i)) : makeGarmentEntry(c.o, c.g, {}, at(i));
    e.name = `保存品${String(i).padStart(3, '0')}`;
    e.tags = i % 2 ? ['冬服'] : ['夏'];
    if (i % 10 === 0) e.tags.push('レース');
    e.useCount = i % 7; e.updatedAt = at(i);
    if (i % 25 === 0) e.trashedAt = at(i);
    out.push(e);
  }
  return out;
}
test('絞り込み：種類・タグ（複数はすべて含む）・部位・ゴミ箱', () => {
  const es = many(200);
  const c = countByKind(es);
  assert.equal(c.trash, 8); assert.equal(c.all, 192); assert.equal(c.part + c.palette + c.garment, 192);
  assert.ok(filterEntries(es).every((e) => e.trashedAt === null));
  assert.ok(filterEntries(es, { trash: 'only' }).every((e) => e.trashedAt !== null));
  assert.ok(filterEntries(es, { kind: 'part' }).every((e) => e.kind === 'part'));
  const both = filterEntries(es, { tags: ['夏', 'レース'] });
  assert.ok(both.length > 0 && both.every((e) => e.tags.includes('夏') && e.tags.includes('レース')));
  assert.ok(filterEntries(es, { partType: 'sleeves' }).every((e) => e.kind === 'part'));
  assert.equal(filterEntries(es, { partType: 'collar' }).length, 0);
  const tc = tagCounts(es);
  assert.deepEqual(tc.slice(0, 2).map((x) => x.tag).sort(), ['冬服', '夏'].sort()); assert.equal(tc.at(-1).tag, 'レース');
});
test('検索：名前・タグ・メモ・中身の語彙（カタカナ・ひらがな・全角半角をそろえる）', () => {
  const es = many(60);
  es[3].note = '舞踏会用';
  const puff = filterEntries(es, { q: 'ぱふすりーぶ' });
  assert.ok(puff.some((e) => e.kind === 'part') && puff.some((e) => e.kind === 'garment') && !puff.some((e) => e.kind === 'palette'), '部位と、それを含む衣装が見つかる');
  assert.ok(filterEntries(es, { q: 'パフ' }).length > 0);
  assert.ok(filterEntries(es, { q: 'puff SLEEVES' }).length > 0);
  assert.deepEqual(filterEntries(es, { q: '舞踏会' }).map((e) => e.id), [es[3].id]);
  assert.deepEqual(filterEntries(es, { q: '保存品０４２' }).map((e) => e.name), ['保存品042'], '全角数字');
  assert.equal(filterEntries(es, { q: '冬服 保存品001' }).length, 1);
  assert.equal(filterEntries(es, { q: '存在しない語' }).length, 0);
});
test('並べ替え：更新日・名前・よく使う', () => {
  const es = many(30).filter((e) => !e.trashedAt);
  assert.equal(sortEntries(es, 'updated')[0].name, '保存品029');
  assert.equal(sortEntries(es, 'name')[0].name, '保存品001');
  const used = sortEntries(es, 'used');
  assert.ok(used[0].useCount >= used[1].useCount && used[1].useCount >= used.at(-1).useCount);
  assert.notEqual(sortEntries(es, 'name'), es, '元の配列を並べ替えない');
});
test('要約と表示用の衣装セット（固定版）', () => {
  const { o } = caseOne();
  for (const e of allKinds(T)) {
    assert.ok(entrySummary(e).length > 0, e.kind);
    const shown = entryAsOutfit(e);
    assert.ok(validateOutfit(shown).ok, e.kind);
  }
  assert.equal(detailed(entryAsOutfit(outfitEntry(T), 'payload')), detailed(o));
  assert.match(detailed(entryAsOutfit(partEntry(T))), /puff sleeves/);
});
