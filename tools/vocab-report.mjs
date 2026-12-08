/* 新規語彙（cb_）と、旧語彙に新しく付けた英語（修飾語形など）の一覧を生成する。
 *   node tools/vocab-report.mjs  → docs/VOCABULARY_ADDITIONS.md */
import { writeFileSync } from 'node:fs';
import { catalog, getKind, getLayer, partTypesFor } from '../src/catalog/index.js';
import * as S from '../src/data/builder/structure.js';
import * as PT from '../src/data/builder/part-types.js';
import * as DE from '../src/data/builder/decor.js';
import * as MO from '../src/data/builder/modifiers.js';

const L = [];
const p = (...x) => L.push(...x);
const esc = (s) => String(s ?? '').replace(/\|/g, '\\|');
const groupJa = Object.fromEntries(catalog.garmentGroups.map((g) => [g.id, g.labelJa]));
const styleJa = Object.fromEntries(catalog.garmentStyles.map((g) => [g.id, g.labelJa]));
const zoneJa = Object.fromEntries(catalog.coverageZones.map((g) => [g.id, g.labelJa]));
const ptJa = Object.fromEntries(catalog.partTypes.map((x) => [x.id, x.labelJa]));

const cbOptions = catalog.partTypes.flatMap((pt) => pt.axes.flatMap((a) => a.options.filter((o) => o.source === 'cb').map((o) => ({ pt, a, o }))));
const reshaped = catalog.partTypes.flatMap((pt) => pt.axes.flatMap((a) => a.options.filter((o) => o.source === 'legacy' && (o.mod || o.suffix || o.noun)).map((o) => ({ pt, a, o }))));
const cbGarments = catalog.singleGarments.filter((g) => g.source === 'cb');
const counts = [
  ['単品衣服（新規の衣服名）', cbGarments.length],
  ['部位タイプ（新設：胴部・パンツの形・フード）', catalog.partTypes.filter((x) => x.id.startsWith('cb_')).length],
  ['部位の値（段数・襟の大きさ・フード等）', cbOptions.length],
  ['装飾の位置', DE.extraLocations.length],
  ['装飾の配置', DE.arrangements.length],
  ['層（中間着）', S.layers.filter((x) => x.id).length],
  ['衣服種別', S.garmentKinds.length],
  ['被覆範囲', S.coverageZones.length],
  ['ベース選択の分類', S.garmentGroups.length],
  ['様式の絞り込み', S.garmentStyles.length]
];
const total = counts.reduce((n, [, c]) => n + c, 0);
p('# 追加語彙一覧（自動生成）', '', '`node tools/vocab-report.mjs` で生成。手で編集しないこと。', '',
  '旧工房の語彙は ID・日本語名・英語を変えずに使う。足りないものだけを `cb_` で始まるIDで追加した。', '',
  '## 件数', '', '| 区分 | 件数 |', '|---|---:|', ...counts.map(([a, b]) => `| ${a} | ${b} |`), `| **新規ID 合計** | **${total}** |`, '',
  '旧語彙への英語の付け足し（IDは旧のまま、修飾語として前に置く形などを新設）：', '',
  '| 区分 | 件数 |', '|---|---:|',
  `| 部位の値の修飾語形・後置句・名詞形 | ${reshaped.length} |`,
  `| 丈の修飾語形 | ${Object.keys(MO.lengthModifiers).length} |`,
  `| シルエットの修飾語形 | ${Object.keys(MO.fitModifiers).length} |`,
  `| 素材を後置する指定 | ${Object.keys(MO.materialForms).length} |`, '',
  `単品衣服カタログは計 **${catalog.singleGarments.length}件**（旧語彙から ${catalog.singleGarments.length - cbGarments.length}件、新規 ${cbGarments.length}件）。セット衣装は **${catalog.ensembles.length}件**（旧「基本衣装」184件のうち単品へ移した ${184 - catalog.ensembles.length}件を除いたもの）。`, '');

p('## 単品衣服カタログ', '', '「由来」が旧のものは日本語名・英語とも旧辞書のまま。', '',
  '| ID | 日本語名 | 英語 | 分類 | 種別 | 被覆 | 層（既定） | 様式 | 由来 |', '|---|---|---|---|---|---|---|---|---|');
for (const g of catalog.singleGarments) p(`| \`${g.id}\` | ${esc(g.labelJa)} | ${esc(g.en)} | ${groupJa[g.group]} | ${getKind(g.kind).labelJa} | ${g.cover.map((z) => zoneJa[z]).join('＋')} | ${getLayer(g.layer).labelJa} | ${g.styles.map((s) => styleJa[s]).join('・')} | ${g.source === 'cb' ? '新規' : '旧 ' + g.ref} |`);

p('', '## 衣服種別と出せる部位', '', '初期表示＝待ち針を最初から出す部位、展開＝「ほかの部位」から出す部位。', '', '| 種別 | 初期表示 | 展開 | 丈の候補 |', '|---|---|---|---|');
for (const k of S.garmentKinds) p(`| \`${k.id}\` ${k.labelJa} | ${k.core.map((x) => ptJa[x]).join('・') || '旧大分類から導出'} | ${k.more.map((x) => ptJa[x]).join('・') || '—'} | ${k.lengthSet ? k.lengthSet : '—'} |`);

p('', '## 部位の編集軸', '', '旧スロットの選択肢を、意味ごとの軸（形状・長さ・幅・構造など）へ振り分けた。`mod` 等が付いた値は、旧IDの英語に加えて新しい英語の形を定義したもの。', '');
const roleJa = { noun: '形状（名詞句）', mod: '修飾語', feature: '独立句', sub: '下位の部位', suffix: '後置句' };
for (const pt of catalog.partTypes) {
  p(`### ${pt.labelJa}（\`${pt.id}\`）${pt.id.startsWith('cb_') ? ' — 新設' : ''}`, '',
    `英語の芯：${pt.head ? '`' + pt.head + '`' : '衣服名へ統合'}${pt.sideCapable ? '／左右を分けられる' : ''}${pt.colorAxis ? '／色・素材は「' + pt.axes.find((a) => a.key === pt.colorAxis).labelJa + '」に付く' : ''}`, '',
    '| 軸 | 役割 | ID | 日本語名 | 英語 | 新しい英語の形 | 由来 |', '|---|---|---|---|---|---|---|');
  for (const a of pt.axes) for (const o of a.options) {
    const extra = [o.mod && 'mod: ' + o.mod, o.suffix && 'suffix: ' + o.suffix, o.noun && 'noun: ' + o.noun, o.exclusive && '「なし」'].filter(Boolean).join(' / ');
    p(`| ${a.labelJa}${a.multi ? '（複数）' : ''}${a.showWhen ? '※' : ''} | ${roleJa[a.role]} | \`${o.id}\` | ${esc(o.labelJa)} | ${esc(o.en)} | ${esc(extra)} | ${o.source === 'cb' ? '新規' : '旧 ' + o.ref.split('/')[0]} |`);
  }
  const conds = pt.axes.filter((a) => a.showWhen);
  if (conds.length) p('', ...conds.map((a) => `※ ${a.labelJa}は ${a.showWhen.axis} が ${a.showWhen.in.join('・')} のときだけ表示・出力する。`));
  p('');
}
p('## 装飾の位置（新規）', '', '| ID | 日本語名 | 英語 |', '|---|---|---|', ...DE.extraLocations.map((x) => `| \`${x.id}\` | ${x.labelJa} | ${x.promptEn} |`), '',
  '## 装飾の配置（新規）', '', '`{loc}` に位置の英語が入る。位置がないときは「位置なし」の形。', '', '| ID | 日本語名 | 位置あり | 位置なし |', '|---|---|---|---|',
  ...DE.arrangements.map((x) => `| \`${x.id}\` | ${x.labelJa} | ${x.at} | ${x.bare} |`), '',
  '## 丈・シルエットの修飾語形（旧IDに追加した英語）', '', '| 旧ID | 修飾語 | 後置句 |', '|---|---|---|',
  ...Object.entries(MO.lengthModifiers).map(([id, m]) => `| \`silhouette.length/${id}\` | ${m.mod || ''} | ${m.suffix || ''} |`),
  ...Object.entries(MO.fitModifiers).map(([id, m]) => `| \`silhouette.fit/${id}\` | ${m} | |`), '',
  '## 使わなくなった旧値（軸の再整理による）', '', '旧JSONの取り込み時はここに書いた読み替え先へ変換する予定。', '', '| 旧値 | 理由 |', '|---|---|',
  ...PT.retiredLegacyOptions.map((x) => `| \`${x.ref}\` | ${x.reasonJa} |`), '',
  '## 単品へ取り込まなかった旧「衣服」', '', '| 旧値 | 理由 |', '|---|---|',
  ...catalog.notPromoted.map((x) => `| ${x.refs.map((r) => '`' + r + '`').join('<br>')} | ${x.reasonJa} |`), '');
writeFileSync(new URL('../docs/VOCABULARY_ADDITIONS.md', import.meta.url), L.join('\n'));
console.log(JSON.stringify({ total, counts, reshaped: reshaped.length, singles: catalog.singleGarments.length, cbGarments: cbGarments.length, ensembles: catalog.ensembles.length }));
void partTypesFor;
