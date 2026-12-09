import test from 'node:test';
import assert from 'node:assert/strict';
import { O, createOutfit, caseOne } from './helpers.mjs';
import * as G from '../../src/gen/compose.js';
import * as P from '../../src/gen/presentation.js';
import { outputText, composedOutput } from '../../src/ui/preview.js';
import { createGarment } from '../../src/model/schema.js';
import { catalog } from '../../src/catalog/index.js';

const FORMATS = ['detailed', 'short', 'markdown', 'ja'];
const mermaid = () => { const o = createOutfit(); o.garments.push(createGarment('mermaid_tail')); return o; };
/* 出力目的 × 補助の組み合わせ（保存されうる値をひととおり） */
function allSettings() {
  const out = [];
  for (const p of P.PURPOSES) for (const bg of ['none', 'simple', 'white']) for (const pose of ['none', 'natural', 'open'])
    for (const full of [false, true]) for (const center of [false, true]) for (const position of ['end', 'start'])
      out.push({ purpose: p.id, bg, pose, full, center, position });
  return out;
}

test('通常のイラスト・補助なしでは、全形式・HEX表示の有無で従来の出力と完全に一致する', () => {
  const { o } = caseOne();
  for (const display of [undefined, null, {}, { purpose: 'normal' }, P.choosePurpose({}, 'normal'), { purpose: 'normal', position: 'start' }]) {
    for (const f of FORMATS) for (const hex of [false, true]) {
      const r = composedOutput(o, f, hex, display);
      assert.equal(r.text, outputText(o, f, hex), f + ' ' + JSON.stringify(display));
      assert.equal(r.addition, '');
    }
  }
});

test('衣装プロンプト本体は変わらず、追加は末尾か先頭に区切りを挟んでつながる', () => {
  const { o } = caseOne();
  const sep = { detailed: '\n', short: ', ', markdown: '\n', ja: '\n' };
  let n = 0;
  for (const s of allSettings()) for (const f of FORMATS) for (const hex of [false, true]) {
    const body = outputText(o, f, hex);
    const r = composedOutput(o, f, hex, s);
    assert.equal(r.body, body);
    if (!r.addition) { assert.equal(r.text, body); continue; }
    n++;
    if (P.displaySettings(s).position === 'start') assert.equal(r.text, r.addition + sep[f] + body);
    else assert.equal(r.text, body + sep[f] + r.addition);
    assert.ok(!r.addition.includes(body));
  }
  assert.ok(n > 1000, n);
});

test('衣装だけコピーの内容（body）は、追加位置に関係なく従来の出力と同じ', () => {
  const { o } = caseOne();
  for (const position of ['end', 'start']) for (const f of FORMATS) {
    const r = composedOutput(o, f, false, { ...P.choosePurpose({}, 'sheet'), position });
    assert.equal(r.body, outputText(o, f, false));
    assert.notEqual(r.text, r.body);
  }
});

test('本体が空なら、追加だけを出さない', () => {
  const o = createOutfit();
  for (const f of FORMATS) {
    const r = composedOutput(o, f, false, P.choosePurpose({}, 'fullbody'));
    assert.equal(r.text, '');
    assert.equal(r.addition, '');
  }
});

test('出力目的の初期値：全身表示・三面図・立ち絵', () => {
  assert.deepEqual(P.choosePurpose({}, 'fullbody'), { purpose: 'fullbody', bg: 'simple', pose: 'open', full: true, center: true, position: 'end' });
  assert.deepEqual(P.choosePurpose({}, 'sheet'), { purpose: 'sheet', bg: 'white', pose: 'open', full: true, center: false, position: 'end' });
  assert.deepEqual(P.choosePurpose({}, 'tachie'), { purpose: 'tachie', bg: 'white', pose: 'natural', full: true, center: true, position: 'end' });
  assert.deepEqual(P.choosePurpose({}, 'normal'), { purpose: 'normal', bg: 'none', pose: 'none', full: false, center: false, position: 'end' });
});

test('目的を切り替えると補助は初期値に戻る。同じ目的を押してもリセットしない。追加位置は保つ', () => {
  const changed = { purpose: 'fullbody', bg: 'white', pose: 'natural', full: true, center: false, position: 'start' };
  assert.deepEqual(P.choosePurpose(changed, 'fullbody'), changed);
  assert.deepEqual(P.choosePurpose(changed, 'sheet'), { purpose: 'sheet', bg: 'white', pose: 'open', full: true, center: false, position: 'start' });
  assert.deepEqual(P.choosePurpose(changed, 'normal'), { purpose: 'normal', bg: 'none', pose: 'none', full: false, center: false, position: 'start' });
});

test('外せない指定は、保存値が不正でも出力に反映される（不正な値は初期値で読む）', () => {
  assert.deepEqual(P.displaySettings({ purpose: 'sheet', bg: 'none', pose: 'none', full: false, center: true }),
    { purpose: 'sheet', bg: 'white', pose: 'open', full: true, center: false, position: 'end' });
  assert.deepEqual(P.displaySettings({ purpose: 'fullbody', pose: 'none', full: false }).full, true);
  assert.equal(P.displaySettings({ purpose: 'fullbody', pose: 'none' }).pose, 'open');
  assert.equal(P.displaySettings({ purpose: 'tachie', pose: 'none' }).pose, 'natural');
  assert.equal(P.displaySettings({ purpose: 'tachie', full: false }).full, false); // 立ち絵は膝上もありうるので外せる
  assert.deepEqual(P.displaySettings({ purpose: 'zzz', bg: 'red', pose: 1, full: 'yes', position: 'middle' }), { ...P.DEFAULT_DISPLAY });
});

test('全身表示：依頼の意味（全身・直立・中央・切れない・足先・衣装が見える・腕を少し開く・シンプル背景）がそろう', () => {
  const w = P.displayWords(P.choosePurpose({}, 'fullbody'));
  for (const t of ['full body', 'standing', 'centered composition', 'uncropped', 'feet visible', 'outfit clearly visible', 'arms slightly away from the body', 'simple background'])
    assert.ok(w.tags.includes(t), t);
  const s = w.sentences.join(' ');
  for (const t of ['Full-body view', 'entire outfit clearly', 'uncropped from head to toe', 'feet visible', 'arms held slightly away from the body', 'centered in the frame', 'simple background'])
    assert.ok(s.includes(t), t);
});

test('三面図：1枚に3方向・同一人物・同一衣装・一貫した体型と縮尺・全身・遠近の歪みを抑える・背景・ポーズが、詳細版と短縮版の両方で伝わる', () => {
  for (const pose of ['open', 'natural']) for (const bg of ['simple', 'white']) {
    const st = { ...P.choosePurpose({}, 'sheet'), pose, bg };
    const w = P.displayWords(st);
    for (const t of ['outfit reference sheet', 'character turnaround', 'three views side by side', 'front view', 'side view', 'back view',
      'same character in every view', 'same outfit in every view', 'consistent proportions', 'same scale', 'orthographic views', 'full body', 'uncropped', 'feet visible'])
      assert.ok(w.tags.includes(t), t);
    assert.ok(w.tags.includes(bg === 'white' ? 'white background' : 'simple background'));
    assert.ok(w.tags.includes(pose === 'open' ? 'arms slightly away from the body' : 'arms at sides'));
    const s = w.sentences.join(' ');
    for (const t of ['three views side by side in a single image', 'front view, side view, and back view', 'same character', 'same outfit in every view',
      'same scale with consistent proportions', 'orthographic views without perspective distortion', 'full body and uncropped', 'neutral standing pose'])
      assert.ok(s.includes(t), t);
    // 矛盾のないこと：中央配置・1体だけ（solo）を言わない、背景は1つだけ、腕の指定は1つだけ
    assert.ok(!w.tags.includes('centered composition') && !w.tags.includes('solo'));
    assert.ok(!/centered|solo|single character/.test(s));
    assert.equal(w.tags.filter((t) => /background$/.test(t)).length, 1);
    assert.equal(w.tags.filter((t) => /^arms /.test(t)).length, 1);
    assert.equal(new Set(w.tags).size, w.tags.length);
  }
  assert.equal(P.choosePurpose({}, 'sheet').pose, 'open'); // 初期ポーズは腕を少し開く
});

test('立ち絵：一人・正面向き。透明背景を約束する語は出さない', () => {
  for (const st of [P.choosePurpose({}, 'tachie'), { ...P.choosePurpose({}, 'tachie'), bg: 'none', full: false, center: false }]) {
    const w = P.displayWords(st);
    assert.ok(w.tags.includes('solo') && w.tags.includes('facing viewer'));
    assert.ok(/single character facing the viewer/.test(w.sentences.join(' ')));
    assert.ok(!/transparent|cutout|alpha|no background/i.test(w.tags.join(' ') + w.sentences.join(' ')));
  }
  for (const s of allSettings()) {
    const w = P.displayWords(s);
    assert.ok(!/transparent/i.test(w.tags.join(' ') + ' ' + w.sentences.join(' ')));
  }
});

test('構図は「全身」「中央」の独立した切り替え。どちらもオフなら構図を指定しない', () => {
  const base = { purpose: 'normal', bg: 'none', pose: 'none' };
  assert.deepEqual(P.displayWords({ ...base, full: true, center: false }).tags, ['full body']);
  assert.deepEqual(P.displayWords({ ...base, full: false, center: true }).tags, ['centered composition']);
  assert.deepEqual(P.displayWords({ ...base, full: true, center: true }).tags, ['full body', 'centered composition']);
  assert.deepEqual(P.displayWords({ ...base, full: false, center: false }).tags, []);
  assert.equal(P.displayWords({ purpose: 'normal', bg: 'white' }).sentences[0], 'On a plain white background.');
});

test('人魚の衣装：足と立ち姿の語を尾びれ向けに置き換える（人魚がいなければ置き換えない）', () => {
  const o = mermaid();
  assert.ok(P.hasMerfolk(o));
  for (const s of allSettings()) {
    const add = ['short', 'detailed', 'markdown'].map((f) => P.displayAddition(o, s, f)).join(' ');
    assert.ok(!/\bfeet\b|\bstanding\b|head to toe/.test(add), add);
  }
  const fb = P.displayAddition(o, P.choosePurpose({}, 'fullbody'), 'short');
  assert.ok(fb.includes('entire tail visible') && fb.includes('upright pose'));
  for (const p of ['fullbody', 'sheet']) {
    // 尾びれの先端まで画面内に収める（2026-12-09 強化）
    const st = P.choosePurpose({}, p);
    assert.ok(P.displayAddition(o, st, 'short').includes('entire tail visible, tail fin fully in frame'), p);
    const d = P.displayAddition(o, st, 'detailed');
    assert.ok(d.includes('uncropped from head to the tip of the tail fin, with the entire tail and tail fin fully inside the frame'), d);
  }
  assert.ok(P.displayAddition(o, P.choosePurpose({}, 'fullbody'), 'ja').includes('尾びれ'));
  const { o: plain } = caseOne();
  assert.ok(!P.hasMerfolk(plain));
  assert.ok(P.displayAddition(plain, P.choosePurpose({}, 'fullbody'), 'short').includes('feet visible'));
  // 人魚系のセット衣装はカタログで3件
  assert.equal(catalog.ensembles.filter((e) => e.legacyCategory === 'merfolk').length, 3);
});

test('形式ごとの追加：短縮版はカンマ区切りの語、詳細版は英文、Markdownは見出し付き、日本語構造は設定内容', () => {
  const { o } = caseOne();
  const st = { ...P.choosePurpose({}, 'fullbody'), position: 'start' };
  assert.ok(!/\.$/.test(P.displayAddition(o, st, 'short')) && P.displayAddition(o, st, 'short').includes(', '));
  assert.match(P.displayAddition(o, st, 'detailed'), /^Full-body view.*\.$/);
  assert.match(P.displayAddition(o, st, 'markdown'), /^## Presentation\n- Full-body view/);
  const ja = P.displayAddition(o, st, 'ja');
  for (const t of ['表示用の追加', '出力目的：全身表示', '構図：全身が入る・中央配置', 'ポーズ：腕を少し開く', '背景：シンプル背景', '追加位置：先頭に追加（構図優先）']) assert.ok(ja.includes(t), t);
  const md = composedOutput(o, 'markdown', false, st).text;
  assert.ok(md.startsWith('## Presentation\n') && md.includes('\n## Outfit\n'));
});

test('表示用の設定は設計データに入らない（出力を作っても衣装セットは変わらない）', () => {
  const { o } = caseOne();
  const before = JSON.stringify(o);
  for (const s of allSettings().slice(0, 50)) for (const f of FORMATS) composedOutput(o, f, true, s);
  assert.equal(JSON.stringify(o), before);
  assert.ok(!('display' in o) && !('display' in o.output));
});

test('英語の表記：米語で、同じ語を重ねない', () => {
  for (const s of allSettings()) {
    const w = P.displayWords(s);
    assert.equal(new Set(w.tags).size, w.tags.length);
    assert.doesNotMatch(w.tags.join(' ') + w.sentences.join(' '), /\b(colour|centred|grey)\b|,,|\s,|\.\./);
  }
});
