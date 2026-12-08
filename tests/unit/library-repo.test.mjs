import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createLibraryRepo } from '../../src/library/repo.js';
import { createMemoryBackend } from '../../src/library/backend-memory.js';
import { openLibrary, LIBRARY_CHANNEL } from '../../src/library/index.js';
import { openIdbBackend, guardDbName, LIBRARY_DB } from '../../src/library/backend-idb.js';
import { requestPersistence, persistenceState, originEstimate } from '../../src/library/persist.js';
import { classifyError } from '../../src/library/errors.js';
import { allKinds, partEntry, paletteEntry, outfitEntry } from './library-fixtures.mjs';
import { createStorage, KEYS } from '../../src/core/storage.js';
import { memArea } from './helpers.mjs';

/** IndexedDB の最小の代用品（開く・書き込みを失敗させる、だけを確かめる用） */
function fakeIdbFactory() {
  let failName = null;
  const stores = { entries: new Map(), meta: new Map() };
  const db = {
    name: 'costumeBuilder.library', objectStoreNames: { contains: () => true },
    transaction() {
      const tx = { error: null, oncomplete: null, onabort: null, onerror: null };
      const req = (fn) => { const r = { onsuccess: null }; queueMicrotask(() => { r.result = fn(); r.onsuccess && r.onsuccess(); }); return r; };
      tx.objectStore = (n) => ({
        add: (v) => req(() => stores[n].set(v.id, v)), put: (v, k) => req(() => stores[n].set(k ?? v.id, v)), delete: (k) => req(() => stores[n].delete(k)),
        get: (k) => req(() => stores[n].get(k)), getAll: () => req(() => [...stores[n].values()])
      });
      tx.abort = () => {};
      setTimeout(() => {
        if (failName) { tx.error = Object.assign(new Error(failName), { name: failName }); tx.onabort && tx.onabort(); }
        else tx.oncomplete && tx.oncomplete();
      }, 5);
      return tx;
    },
    close() {}
  };
  return {
    open() { const r = {}; setTimeout(() => { r.result = db; r.onsuccess && r.onsuccess(); }, 0); return r; },
    failWrites(name) { failName = name; }
  };
}

/* 進む時計（更新日の前後関係を決めるため） */
function clock(start = Date.UTC(2026, 11, 8, 3, 0, 0)) { let t = start; return () => new Date((t += 1000)).toISOString(); }
const T0 = '2026-12-08T00:00:00.000Z';
const setup = (opts = {}) => { const backend = createMemoryBackend(opts); const now = clock(); return { backend, now, repo: createLibraryRepo(backend, { now }) }; };

test('作成・読み出し・一覧（種類で絞る・更新日の新しい順）', async () => {
  const { repo } = setup();
  const entries = allKinds(T0);
  for (const e of entries) assert.ok((await repo.create(e)).ok, e.kind);
  assert.equal((await repo.list()).length, entries.length);
  assert.equal((await repo.list({ kind: 'part' })).length, 2);
  const got = await repo.get(entries[0].id);
  assert.deepEqual(got, entries[0]);
  got.name = '書き換え'; got.payload.garments = [];
  assert.equal((await repo.get(entries[0].id)).name, 'セーラーワンピース', '読み出した値を変えても保存品は変わらない');
  await repo.updateInfo(entries[2].id, { name: '最新' });
  assert.equal((await repo.list())[0].id, entries[2].id);
  assert.equal(await repo.get('lib_missing0'), null);
});
test('作成は上書きしない（同じIDは conflict）。不正な保存品は書かない', async () => {
  const { repo, backend } = setup();
  const e = partEntry(T0);
  assert.ok((await repo.create(e)).ok);
  const again = await repo.create({ ...e, name: '別物' });
  assert.equal(again.ok, false); assert.equal(again.reason, 'conflict'); assert.match(again.messageJa, /同じID/);
  assert.equal((await repo.get(e.id)).name, e.name);
  const bad = await repo.create({ ...partEntry(T0), name: '' });
  assert.equal(bad.ok, false); assert.equal(bad.reason, 'invalid'); assert.ok(bad.errors.length);
  assert.equal((await backend.getAll()).length, 1);
  assert.equal((await repo.backupStatus()).revision, 1, '失敗した書き込みで revision を進めない');
});
test('容量不足・書き込み失敗は理由つきで返し、成功の通知を出さない', async () => {
  const { repo, backend } = setup({ quotaBytes: 2000 });
  const events = [];
  repo.subscribe((ev) => events.push(ev.type));
  assert.ok((await repo.create(paletteEntry(T0))).ok);
  const big = await repo.create(outfitEntry(T0));
  assert.equal(big.ok, false); assert.equal(big.reason, 'quota'); assert.match(big.messageJa, /容量/); assert.match(big.messageJa, /JSON/);
  backend.failNextWrite('failed');
  const p = partEntry(T0);
  const r = await repo.create(p);
  assert.equal(r.ok, false); assert.equal(r.reason, 'failed');
  assert.equal(await repo.get(p.id), null);
  assert.deepEqual(events, ['create'], '失敗した書き込みは通知しない');
});
test('まとめて書く：1件でも不正・衝突なら何も書かない', async () => {
  const { repo, backend } = setup();
  const existing = paletteEntry(T0);
  await repo.create(existing);
  const a = partEntry(T0), b = outfitEntry(T0);
  const clash = await repo.writeBatch({ add: [a, { ...existing }] });
  assert.equal(clash.ok, false); assert.equal(clash.reason, 'conflict');
  assert.equal((await backend.getAll()).length, 1, '途中まで書いた状態を残さない');
  const invalid = await repo.writeBatch({ add: [a, { ...b, kind: 'nope' }] });
  assert.equal(invalid.ok, false); assert.equal(invalid.reason, 'invalid');
  const dup = await repo.writeBatch({ add: [a, a] });
  assert.equal(dup.ok, false);
  assert.equal((await backend.getAll()).length, 1);
  assert.ok((await repo.writeBatch({ add: [a, b], put: [{ ...existing, name: '置換' }] })).ok);
  assert.equal((await repo.list()).length, 3);
  assert.equal((await repo.get(existing.id)).name, '置換');
});
test('名前・タグ・メモ・再利用の既定の変更（中身は変えない）', async () => {
  const { repo } = setup();
  const e = partEntry(T0);
  await repo.create(e);
  const r = await repo.updateInfo(e.id, { name: '  袖A ', tags: ['冬服', '#レース', '冬服'], note: 'メモ', reuseForm: 'resolved' });
  assert.ok(r.ok);
  const got = await repo.get(e.id);
  assert.equal(got.name, '袖A'); assert.deepEqual(got.tags, ['冬服', 'レース']); assert.equal(got.note, 'メモ'); assert.equal(got.reuseForm, 'resolved');
  assert.deepEqual(got.payload, e.payload); assert.ok(got.updatedAt > e.updatedAt);
  assert.ok((await repo.updateInfo(e.id, { note: '' })).ok);
  assert.equal((await repo.get(e.id)).note, undefined);
  assert.equal((await repo.updateInfo(e.id, { payload: {} })).reason, 'invalid');
  assert.equal((await repo.updateInfo(e.id, { name: '   ' })).reason, 'invalid', '空の名前は拒否');
  assert.equal((await repo.updateInfo(e.id, { reuseForm: 'x' })).reason, 'invalid');
  assert.equal((await repo.updateInfo('lib_none0', { name: 'x' })).reason, 'notFound');
});
test('中身の差し替え・使用記録・複製', async () => {
  const { repo } = setup();
  const e = partEntry(T0);
  await repo.create(e);
  const r = await repo.replaceContent(e.id, { searchText: '新しい検索語' });
  assert.ok(r.ok); assert.equal((await repo.get(e.id)).searchText, '新しい検索語');
  assert.equal((await repo.replaceContent(e.id, { name: 'x' })).reason, 'invalid');
  assert.equal((await repo.replaceContent(e.id, { resolved: structuredClone(e.payload) })).reason, 'invalid', '固定版に連動が残る中身は拒否');
  const before = await repo.get(e.id);
  await repo.markUsed(e.id); await repo.markUsed(e.id);
  const used = await repo.get(e.id);
  assert.equal(used.useCount, 2); assert.ok(used.usedAt); assert.equal(used.updatedAt, before.updatedAt);
  const d = await repo.duplicate(e.id);
  assert.ok(d.ok); assert.notEqual(d.entry.id, e.id); assert.equal(d.entry.name, before.name + 'のコピー');
  assert.equal(d.entry.useCount, 0); assert.equal(d.entry.usedAt, undefined);
  d.entry.payload.parts[0].values.shape = 'changed';
  assert.notEqual((await repo.get(e.id)).payload.parts[0].values.shape, 'changed');
  assert.equal((await repo.list()).length, 2);
});
test('ゴミ箱：移す・一覧から外す・戻す・完全に削除（ゴミ箱の中だけ）・空にする', async () => {
  const { repo } = setup();
  const [a, b, c] = [partEntry(T0), paletteEntry(T0), outfitEntry(T0)];
  for (const e of [a, b, c]) await repo.create(e);
  assert.ok((await repo.trash(a.id)).ok);
  assert.deepEqual((await repo.list()).map((x) => x.id).sort(), [b.id, c.id].sort());
  assert.deepEqual((await repo.list({ trash: 'only' })).map((x) => x.id), [a.id]);
  assert.equal((await repo.list({ trash: 'include' })).length, 3);
  assert.equal((await repo.list({ kind: 'part' })).length, 0, '種類で絞っても、ゴミ箱の中身は出さない');
  assert.equal((await repo.purge(b.id)).reason, 'notTrashed');
  assert.ok((await repo.get(b.id)));
  assert.ok((await repo.restore(a.id)).ok);
  assert.equal((await repo.get(a.id)).trashedAt, null);
  await repo.trash(a.id); await repo.trash(b.id);
  assert.ok((await repo.purge(a.id)).ok);
  assert.equal(await repo.get(a.id), null);
  const emptied = await repo.emptyTrash();
  assert.ok(emptied.ok); assert.equal(emptied.count, 1);
  assert.deepEqual((await repo.list({ trash: 'include' })).map((x) => x.id), [c.id]);
  assert.equal((await repo.emptyTrash()).count, 0);
});
test('バックアップの状態：最後に書き出した日時と、その後の変更の有無', async () => {
  const { repo } = setup();
  assert.deepEqual(await repo.backupStatus(), { revision: 0, lastBackupAt: null, changedSinceBackup: false });
  const e = partEntry(T0);
  await repo.create(e);
  assert.equal((await repo.backupStatus()).changedSinceBackup, true);
  assert.ok((await repo.markBackedUp('2026-12-08T09:00:00.000Z')).ok);
  let s = await repo.backupStatus();
  assert.equal(s.lastBackupAt, '2026-12-08T09:00:00.000Z'); assert.equal(s.changedSinceBackup, false); assert.equal(s.revision, 1);
  await repo.trash(e.id);
  s = await repo.backupStatus();
  assert.equal(s.changedSinceBackup, true); assert.equal(s.revision, 2);
});
test('使用量：衣装設計工房自身のデータ量（ゴミ箱を含む）と種類別の件数', async () => {
  const { repo } = setup();
  const es = allKinds(T0);
  for (const e of es) await repo.create(e);
  await repo.trash(es[0].id);
  const u = await repo.usage();
  assert.equal(u.count, es.length - 1); assert.equal(u.trashed, 1);
  assert.equal(u.byKind.part, 2); assert.equal(u.byKind.outfit, 0);
  const expected = es.reduce((n, e) => n + new TextEncoder().encode(JSON.stringify(e)).length, 0);
  assert.ok(Math.abs(u.bytes - expected) < 200, `${u.bytes} vs ${expected}`); // trashedAt の分だけ増える
});
test('壊れた保存品は一覧から外して報告し、読むだけでは書き換えない', async () => {
  const { repo, backend } = setup();
  const ok = paletteEntry(T0);
  await repo.create(ok);
  backend._rawPut('lib_broken01', { format: 'costume-builder.library-entry', schemaVersion: 1, id: 'lib_broken01', kind: 'part', name: '壊れ' });
  backend._rawPut('lib_future01', { ...ok, id: 'lib_future01', schemaVersion: 99 });
  const list = await repo.list({ trash: 'include' });
  assert.deepEqual(list.map((x) => x.id), [ok.id]);
  const s = await repo.scan();
  assert.equal(s.valid, 1);
  assert.deepEqual(s.invalid.map((x) => x.id).sort(), ['lib_broken01', 'lib_future01']);
  assert.ok(s.invalid.find((x) => x.id === 'lib_future01').errors[0].includes('新しい版'));
  assert.equal((await backend.getAll()).length, 3, '壊れた保存品も消さない');
  assert.equal((await repo.emptyTrash()).count, 0);
  assert.equal((await repo.trash('lib_broken01')).reason, 'notFound');
});
test('変更の通知（同じタブの購読と、別のタブへの BroadcastChannel）', async () => {
  const posted = [];
  const channel = { postMessage: (m) => posted.push(m), close() {}, onmessage: null };
  const backend = createMemoryBackend();
  const repo = createLibraryRepo(backend, { channel, now: clock() });
  const events = [];
  const off = repo.subscribe((ev) => events.push(ev));
  const e = partEntry(T0);
  await repo.create(e); await repo.updateInfo(e.id, { name: 'x' }); await repo.trash(e.id);
  assert.deepEqual(events.map((x) => x.type), ['create', 'update', 'trash']);
  assert.deepEqual(posted.map((m) => m.revision), [1, 2, 3]);
  channel.onmessage({ data: { type: 'changed', revision: 9 } });
  assert.deepEqual(events.at(-1), { type: 'remote', revision: 9 });
  off();
  await repo.restore(e.id);
  assert.equal(events.length, 4);
});
test('閉じた保存先への書き込みは失敗として返す', async () => {
  const { repo } = setup();
  repo.close();
  const r = await repo.create(partEntry(T0));
  assert.equal(r.ok, false); assert.equal(r.reason, 'closed');
});
test('名前空間：costumeBuilder. 以外のデータベースは開かない', async () => {
  assert.throws(() => guardDbName('cpw.library'));
  assert.throws(() => guardDbName('keyval-store'));
  assert.doesNotThrow(() => guardDbName(LIBRARY_DB));
  assert.equal(LIBRARY_DB, 'costumeBuilder.library');
  assert.ok(LIBRARY_CHANNEL.startsWith('costumeBuilder.'));
  const opened = [];
  const factory = { open: (name) => { opened.push(name); throw new Error('不可'); } };
  assert.throws(() => openIdbBackend(factory, { name: 'other-db' }));
  await assert.rejects(openLibrary({ indexedDB: factory, dbName: 'other-db', BroadcastChannel: null }));
  assert.deepEqual(opened, [], '防壁は open を呼ぶ前に止める');
});
test('IndexedDB が使えない環境（以前の保存品なし）では一時保存で動き、その旨を返す', async () => {
  const area = memArea();
  const storage = createStorage(area);
  const lib = await openLibrary({ indexedDB: undefined, BroadcastChannel: null, storage });
  assert.equal(lib.status, 'temporary'); assert.equal(lib.backend, 'memory'); assert.equal(lib.fallbackReason, 'unavailable');
  assert.match(lib.messageJa, /一時保存/); assert.match(lib.messageJa, /再読み込み/); assert.match(lib.messageJa, /JSON/);
  assert.ok((await lib.repo.create(partEntry(T0))).ok);
  assert.equal(area.getItem(KEYS.libraryMarker), null, '開けなかったときは印を残さない');
  const throwing = { open() { const e = new Error('x'); e.name = 'InvalidStateError'; throw e; } };
  assert.equal((await openLibrary({ indexedDB: throwing, BroadcastChannel: null })).status, 'temporary');
});
test('以前の保存品がある（印がある）のに開けないときは、無断で一時保存に切り替えない', async () => {
  const area = memArea({ [KEYS.libraryMarker]: JSON.stringify({ since: T0 }) });
  const storage = createStorage(area);
  const lib = await openLibrary({ indexedDB: undefined, BroadcastChannel: null, storage });
  assert.equal(lib.status, 'unavailable'); assert.equal(lib.backend, 'unavailable'); assert.equal(lib.hadLibrary, true);
  assert.match(lib.messageJa, /切り替えていません/);
  const w = await lib.repo.create(partEntry(T0));
  assert.equal(w.ok, false); assert.equal(w.reason, 'unavailable');
  await assert.rejects(lib.repo.list(), (e) => e.reason === 'unavailable');
  const chosen = await openLibrary({ indexedDB: undefined, BroadcastChannel: null, storage, allowTemporary: true });
  assert.equal(chosen.status, 'temporary', '利用者が選んだときだけ一時保存で動く');
  assert.ok((await chosen.repo.create(partEntry(T0))).ok);
  assert.ok(area.getItem(KEYS.libraryMarker), '印は消さない');
});
test('開けたときは印を残す。開いた後の書き込み失敗で保存先を切り替えない', async () => {
  const area = memArea();
  const storage = createStorage(area);
  const fake = fakeIdbFactory();
  const lib = await openLibrary({ indexedDB: fake, BroadcastChannel: null, storage });
  assert.equal(lib.status, 'persistent'); assert.equal(lib.backend, 'indexeddb');
  assert.match(area.getItem(KEYS.libraryMarker), /since/);
  fake.failWrites('QuotaExceededError');
  const r = await lib.repo.create(partEntry(T0));
  assert.equal(r.reason, 'quota');
  assert.equal(lib.repo.backend, 'indexeddb', '容量不足でもメモリ版へ切り替わらない');
});
test('失敗の分類', () => {
  const err = (name, code) => Object.assign(new Error(name), { name, ...(code ? { code } : {}) });
  assert.equal(classifyError(err('QuotaExceededError')), 'quota');
  assert.equal(classifyError(err('Error', 22)), 'quota');
  assert.equal(classifyError(err('ConstraintError')), 'conflict');
  assert.equal(classifyError(err('DataCloneError')), 'invalid');
  assert.equal(classifyError(err('InvalidStateError')), 'unavailable');
  assert.equal(classifyError(err('UnknownError')), 'failed');
  assert.equal(classifyError(null), 'failed');
});
test('永続化の要求と推定使用量（対応していない環境でも動く）', async () => {
  assert.equal(await requestPersistence(null), 'unsupported');
  assert.equal(await persistenceState({}), 'unsupported');
  assert.equal(await originEstimate({}), null);
  let asked = 0;
  const granted = { persisted: async () => false, persist: async () => { asked++; return true; }, estimate: async () => ({ usage: 10, quota: 100 }) };
  assert.equal(await requestPersistence(granted), 'granted'); assert.equal(asked, 1);
  assert.equal(await requestPersistence({ persisted: async () => true, persist: async () => { asked++; return false; } }), 'granted');
  assert.equal(asked, 1, 'すでに永続化済みなら要求しない');
  assert.equal(await requestPersistence({ persisted: async () => false, persist: async () => false }), 'denied');
  assert.equal(await requestPersistence({ persist: async () => { throw new Error('x'); } }), 'unsupported');
  assert.equal(await persistenceState(granted), 'not-granted');
  assert.deepEqual(await originEstimate(granted), { usage: 10, quota: 100 });
});
test('ソース：IndexedDB を開くのは backend-idb.js だけ。deleteDatabase・databases() を使わない', () => {
  const files = [];
  const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.js')) files.push(p); } };
  walk(new URL('../../src', import.meta.url).pathname);
  for (const f of files) {
    const t = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    assert.doesNotMatch(t, /deleteDatabase|\.databases\s*\(/, f);
    if (!f.endsWith('library/backend-idb.js')) assert.doesNotMatch(t, /\.open\(\s*name\s*,|indexedDB\.open/, f);
    assert.doesNotMatch(t, /innerHTML|outerHTML|insertAdjacentHTML/, f);
  }
});
test('ソース：保存領域の名前は env.js の NAMESPACE からだけ作る（検証版で本番と重ならないように）', () => {
  const files = [];
  const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.js')) files.push(p); } };
  walk(new URL('../../src', import.meta.url).pathname);
  for (const f of files) {
    if (f.endsWith('core/env.js')) continue;
    const code = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    assert.doesNotMatch(code, /['"`]costumeBuilder\./, f + ' に名前空間の文字列が直接書かれています');
    assert.doesNotMatch(code, /sessionStorage|caches\.open|document\.cookie/, f + ' は想定していない保存領域を使っています');
  }
});
