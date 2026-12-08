import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createStorage, KEYS } from '../../src/core/storage.js';
import { createStore } from '../../src/core/store.js';
import { memArea, caseOne, O } from './helpers.mjs';

test('costumeBuilder. 以外のキーには触れない', () => {
  const area = memArea({ 'cpw:draft:v1': '{"x":1}', 'cpw.uiPrefs.v1': '{}' });
  const st = createStorage(area);
  assert.throws(() => st.read('cpw:draft:v1'));
  assert.throws(() => st.write('cpw:library:v1', []));
  assert.throws(() => st.remove('cpw.uiPrefs.v1'));
  assert.equal(st.clear, undefined);
  assert.ok(st.available());
  assert.ok(st.write(KEYS.draft, caseOne().o).ok);
  assert.equal(area.getItem('cpw:draft:v1'), '{"x":1}');
  assert.equal(area.getItem('cpw.uiPrefs.v1'), '{}');
  assert.ok(!area.map.has(KEYS.probe));
});
test('容量超過・保存禁止を理由つきで返す', () => {
  const quota = { getItem: () => null, removeItem() {}, setItem() { const e = new Error('q'); e.name = 'QuotaExceededError'; throw e; } };
  const r = createStorage(quota).write(KEYS.draft, {});
  assert.equal(r.ok, false); assert.equal(r.reason, 'quota'); assert.match(r.messageJa, /JSON/);
  const denied = { getItem: () => null, removeItem() {}, setItem() { throw new Error('SecurityError'); } };
  assert.equal(createStorage(denied).write(KEYS.draft, {}).reason, 'denied');
  assert.equal(createStorage(denied).available(), false);
});
test('ソースに localStorage/sessionStorage の直接操作や clear() がない（保存は storage.js だけ）', () => {
  const files = [];
  const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith('.js')) files.push(p); } };
  walk(new URL('../../src', import.meta.url).pathname);
  for (const f of files) {
    const t = readFileSync(f, 'utf8');
    assert.doesNotMatch(t, /\.clear\(\)/, f);
    if (!f.endsWith('core/storage.js')) assert.doesNotMatch(t, /(localStorage|sessionStorage)\.(setItem|getItem|removeItem)/, f);
    assert.doesNotMatch(t.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''), /['"`]cpw[:.]/, f);
  }
});
test('取り消し・やり直し', () => {
  const { o, g } = caseOne();
  const s = createStore(o);
  s.commit(O.updateGarment(o, g, { fit: 'relaxed' }), 'シルエット');
  assert.equal(s.get().garments[0].fit, 'relaxed');
  assert.equal(s.undo(), 'シルエット');
  assert.equal(s.get(), o);
  s.redo();
  assert.equal(s.get().garments[0].fit, 'relaxed');
  assert.equal(s.commit(s.get()), false);
});
