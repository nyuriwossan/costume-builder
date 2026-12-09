import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/* ホーム画面のアイコンと Web App Manifest（2026-12-09、v1.1.1） */
const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const pngSize = (p) => {
  const b = readFileSync(join(root, p));
  assert.equal(b.toString('latin1', 1, 4), 'PNG', p);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};
const html = readFileSync(join(root, 'index.html'), 'utf8');

test('アイコン5種が正方形・指定の大きさで存在する', () => {
  for (const [p, s] of [['icons/apple-touch-icon.png', 180], ['icons/icon-192.png', 192], ['icons/icon-512.png', 512], ['icons/favicon-32.png', 32], ['icons/favicon-16.png', 16]])
    assert.deepEqual(pngSize(p), [s, s], p);
});

test('index.html の link：favicon 32・16、apple-touch-icon 180、manifest。パスはサブパスで動く相対パス', () => {
  const links = [...html.matchAll(/<link ([^>]+)>/g)].map((m) => m[1]);
  const find = (rel, sizes) => links.find((l) => l.includes(`rel="${rel}"`) && (!sizes || l.includes(`sizes="${sizes}"`)));
  for (const [rel, sizes, href] of [['icon', '32x32', './icons/favicon-32.png'], ['icon', '16x16', './icons/favicon-16.png'],
    ['apple-touch-icon', '180x180', './icons/apple-touch-icon.png'], ['manifest', null, './manifest.webmanifest']]) {
    const l = find(rel, sizes);
    assert.ok(l && l.includes(`href="${href}"`), rel + ' ' + sizes);
    assert.ok(existsSync(join(root, href)), href);
  }
  assert.ok(!/href="data:,"/.test(html), '仮の favicon は外した');
  assert.ok(!/(href|src)="\/(?!\/)/.test(html), 'ルートからの絶対パスを使わない');
  assert.ok(html.includes('<meta name="apple-mobile-web-app-title" content="衣装設計工房">'));
});

test('manifest：表示名「衣装設計工房」、相対パス、Safari と保存領域を分けない表示モード', () => {
  const m = JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));
  assert.equal(m.name, '衣装設計工房');
  assert.equal(m.short_name, '衣装設計工房');
  assert.equal(m.start_url, './');
  assert.equal(m.scope, './');
  // standalone にすると、iPhone ではホーム画面から開いたときの保存領域が Safari と別になり、保存品が見えなくなる
  assert.equal(m.display, 'browser');
  assert.deepEqual(m.icons.map((i) => [i.src, i.sizes, i.type]), [['./icons/icon-192.png', '192x192', 'image/png'], ['./icons/icon-512.png', '512x512', 'image/png']]);
  for (const i of m.icons) assert.deepEqual(pngSize(i.src.slice(2)), i.sizes.split('x').map(Number));
});
