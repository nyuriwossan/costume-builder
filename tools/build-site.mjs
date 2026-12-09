/* 配信用のファイル一式を作る（ビルドは不要なので、必要なファイルを写して少し書き換えるだけ）。
 *
 *   node tools/build-site.mjs --edition staging --out <dir>
 *   node tools/build-site.mjs --edition preview --out <dir>
 *
 * edition
 *   staging  検証版。本番と同じ origin（nyuriwossan.github.io）に置いても保存領域が重ならないよう、
 *            名前空間を costumeBuilderStaging. に変える。検索に載らないよう noindex を付け、画面上部に「検証版」と出す。
 *   preview  claude.ai の非公開プレビュー（アーティファクト）。題名に「（プレビュー）」、検索用の説明を付ける。
 * 本番（GitHub Pages）は、リポジトリの main をそのまま配信する（このツールは使わない）。 */
import { cpSync, mkdirSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const edition = opt('--edition');
const out = opt('--out');
if (!['staging', 'preview'].includes(edition) || !out) {
  console.error('使い方: node tools/build-site.mjs --edition staging|preview --out <dir>');
  process.exit(2);
}
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dest = resolve(out);
if (dest === root || dest.startsWith(join(root, 'src'))) { console.error('出力先にリポジトリ自身は使えません'); process.exit(2); }
if (existsSync(dest)) rmSync(dest, { recursive: true });
mkdirSync(dest, { recursive: true });
for (const f of ['index.html', 'manifest.webmanifest', 'icons', 'styles', 'src']) cpSync(join(root, f), join(dest, f), { recursive: true });
// 実行時に読み込まないファイル（Phase 3b を再開するときの資産）は配らない
for (const f of ['src/data/legacy/presets.js', 'src/data/legacy/reserve.js']) rmSync(join(dest, f), { force: true });

const envPath = join(dest, 'src/core/env.js');
let env = readFileSync(envPath, 'utf8');
let html = readFileSync(join(dest, 'index.html'), 'utf8');
const TITLE = '<title>衣装設計工房 | Costume Builder</title>';
if (!html.includes(TITLE)) { console.error('index.html の <title> が想定と違います'); process.exit(1); }
if (edition === 'staging') {
  env = env.replace("export const NAMESPACE = 'costumeBuilder.';", "export const NAMESPACE = 'costumeBuilderStaging.';")
    .replace("export const EDITION = 'production';", "export const EDITION = 'staging';");
  html = html.replace(TITLE, '<title>衣装設計工房（検証版）</title>\n<meta name="robots" content="noindex, nofollow">');
} else {
  html = html.replace(TITLE, '<title>衣装設計工房（プレビュー）</title>\n<meta name="claude:search" content="衣装設計工房のプレビュー版。ベース衣装を選び、黄色い待ち針の＋で襟・袖・裾などの部位と装飾を取り付けて、画像生成AI向けの英語の衣装プロンプトを組み立てる。保存した衣装・部位・小物・配色を再利用できるマイライブラリとJSONのバックアップつき。濃緑のカッティングマット風の裁断台に白い札が並ぶ見た目。衣装プロンプトのビルダー、着せ替え設計ツール。">');
}
if (edition === 'staging' && !env.includes("'costumeBuilderStaging.'")) { console.error('env.js の書き換えに失敗しました'); process.exit(1); }
writeFileSync(envPath, env);
// ホーム画面の表示名：検証版・プレビューは本番と見分けられる名前にする（アイコンは同じ）
{
  const mp = join(dest, 'manifest.webmanifest');
  const m = JSON.parse(readFileSync(mp, 'utf8'));
  const label = edition === 'staging' ? '衣装設計工房（検証版）' : '衣装設計工房（プレビュー）';
  m.name = label; m.short_name = edition === 'staging' ? '検証版 衣装設計' : '衣装設計工房';
  writeFileSync(mp, JSON.stringify(m, null, 2) + '\n');
  html = html.replace('<meta name="apple-mobile-web-app-title" content="衣装設計工房">', `<meta name="apple-mobile-web-app-title" content="${m.short_name}">`);
}
writeFileSync(join(dest, 'index.html'), html);
writeFileSync(join(dest, '.nojekyll'), ''); // GitHub Pages で Jekyll の処理をさせない（ファイルをそのまま配る）
if (edition === 'staging') {
  const sha = (() => { try { return execFileSync('git', ['-C', root, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { return 'unknown'; } })();
  writeFileSync(join(dest, 'README.md'), [
    '# 衣装設計工房（検証版）',
    '',
    '公開前の確認用の検証版です。本体は [nyuriwossan/costume-builder](https://github.com/nyuriwossan/costume-builder) です。',
    '',
    '- このリポジトリの中身は `tools/build-site.mjs --edition staging` で作ったものです。直接編集しないでください。',
    `- 元にしたコミット：\`${sha}\``,
    '- 保存領域は本番と別です（localStorage・IndexedDB・BroadcastChannel の名前は `costumeBuilderStaging.` で始まる）。ここで作った設計や保存品は、本番には表示されません。',
    '- 検索エンジンに載らないよう `noindex` を付けています。',
    ''
  ].join('\n'));
}
console.log(`${edition} を ${dest} に作りました`);
