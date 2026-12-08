import test from 'node:test';
import assert from 'node:assert/strict';
import { O, createOutfit, caseOne } from './helpers.mjs';
import * as G from '../../src/gen/compose.js';

test('受入1：全出力で帰属が正しい（袖口レースは袖に、斜めレースは胴部に）', () => {
  const { o } = caseOne();
  const d = G.detailed(o);
  assert.match(d, /^A navy blue cotton mini dress with a sailor collar, puff sleeves decorated with pure white lace trim around the cuffs, and a ruffled hem, adorned with warm ivory lace panels set diagonally across the bodice\.$/);
  const s = G.short(o);
  assert.equal(s, 'navy blue cotton mini dress, sailor collar, puff sleeves, pure white lace trim around the cuffs, ruffled hem, warm ivory lace panels set diagonally across the bodice');
  assert.match(G.detailed(o, { includeHex: true }), /warm ivory \(#F3EBD9\) lace panels/);
  assert.doesNotMatch(d, /#/);
  const ja = G.japaneseStructure(o);
  assert.match(ja, /袖：パフスリーブ\n　│　└ 装飾：レース縁取り（袖口） 色：純白（セットの副色と連動）/);
  assert.match(ja, /├ 装飾：レースパネル（胴部・斜め）/);
  assert.match(G.markdown(o), /^## Outfit\n- A navy blue/);
});
test('未設定のパーツ・値は出力しない', () => {
  let { o, g } = caseOne();
  o = O.commitPart(o, g, O.newPartDraft('neckline'));
  assert.doesNotMatch(G.detailed(o), /neckline/);
  const empty = O.addGarment(createOutfit(), 'cb_blouse').outfit;
  assert.equal(G.detailed(empty), 'A blouse.');
});
test('「なし」は他の軸を休止させ、値は保持する', () => {
  let r = O.addGarment(createOutfit(), 'cb_blouse'); let o = r.outfit;
  const p = O.newPartDraft('sleeves'); p.values = { length: 'sleeveless', shape: 'puff_sleeves' }; o = O.commitPart(o, r.iid, p);
  assert.equal(G.detailed(o), 'A blouse with no sleeves.');
  assert.equal(G.short(o), 'blouse, sleeveless');
  assert.equal(o.garments[0].parts[0].values.shape, 'puff_sleeves');
});
test('段数：段状の形を選んだときだけ出力され、形を外すと値は保持したまま休止', () => {
  let r = O.addGarment(createOutfit(), 'cb_skirt'); let o = r.outfit;
  const p = O.newPartDraft('skirt_shape'); p.values = { shape: 'tiered_skirt', tiers: 'cb_tiers_3' }; o = O.commitPart(o, r.iid, p);
  assert.equal(G.detailed(o), 'A tiered skirt with three tiers.');
  const q = structuredClone(o.garments[0].parts[0]); q.values.shape = 'a_line_skirt'; o = O.commitPart(o, r.iid, q);
  assert.equal(G.detailed(o), 'An A-line skirt.');
  assert.equal(o.garments[0].parts[0].values.tiers, 'cb_tiers_3');
  r = O.addGarment(createOutfit(), 'cb_dress'); o = r.outfit;
  const h = O.newPartDraft('hem'); h.values = { finish: 'ruffled_hem', tiers: 'cb_tiers_2', shape: 'scalloped_hem' }; o = O.commitPart(o, r.iid, h);
  assert.equal(G.detailed(o), 'A dress with a scalloped ruffled hem with two tiers.');
});
test('袖の長さと形状は独立して組み合わさる', () => {
  const r = O.addGarment(createOutfit(), 'cb_blouse'); let o = r.outfit;
  const p = O.newPartDraft('sleeves'); p.values = { length: 'short_sleeves', shape: 'puff_sleeves', width: 'fitted_sleeves', cuff: 'lace_cuffs' }; o = O.commitPart(o, r.iid, p);
  assert.equal(G.detailed(o), 'A blouse with short fitted puff sleeves with lace-trimmed cuffs.');
});
test('複数衣装：同じ装飾・色を衣装ごとに保持し、短縮版は衣装名で所属を示す', () => {
  let o = createOutfit();
  let r = O.addGarment(o, 'cb_blouse'); o = r.outfit; const b = r.iid;
  o = O.updateGarment(o, b, { color: { mode: 'custom', colorId: 'pure_white' } });
  let p = O.newPartDraft('sleeves'); p.values.cuff = 'lace_cuffs'; p.color = { mode: 'custom', colorId: 'jet_black' }; o = O.commitPart(o, b, p);
  p = O.newPartDraft('collar'); p.decorations = [{ iid: 'd1', catalogId: 'lace_trim', color: { mode: 'custom', colorId: 'pure_white' } }]; o = O.commitPart(o, b, p);
  r = O.addGarment(o, 'cb_jacket'); o = r.outfit; const j = r.iid;
  o = O.updateGarment(o, j, { color: { mode: 'custom', colorId: 'jet_black' } });
  p = O.newPartDraft('collar'); p.decorations = [{ iid: 'd2', catalogId: 'lace_trim', color: { mode: 'custom', colorId: 'pure_white' } }]; o = O.commitPart(o, j, p);
  const s = G.short(o);
  assert.equal(s, 'pure white blouse with jet black sleeves with lace-trimmed cuffs, blouse with pure white lace trim around the collar, jet black jacket with pure white lace trim around the collar');
  assert.equal((G.detailed(o).match(/lace trim/g) || []).length, 2);
});
test('同じ衣服名が複数ある場合は色・素材で区別する', () => {
  let o = createOutfit();
  let r = O.addGarment(o, 'cb_shirt'); o = O.updateGarment(r.outfit, r.iid, { color: { mode: 'custom', colorId: 'pure_white' } });
  let p = O.newPartDraft('collar'); p.values.shape = 'point_collar'; o = O.commitPart(o, r.iid, p);
  r = O.addGarment(o, 'cb_shirt'); o = O.updateGarment(r.outfit, r.iid, { color: { mode: 'custom', colorId: 'jet_black' } });
  p = O.newPartDraft('collar'); p.values.shape = 'band_collar'; o = O.commitPart(o, r.iid, p);
  p = O.newPartDraft('sleeves'); p.values.length = 'long_sleeves'; o = O.commitPart(o, r.iid, p);
  assert.equal(G.short(o), 'pure white shirt with point collar, jet black shirt with band collar, jet black shirt with long sleeves');
});
test('重ね着：確定した関係があり範囲が重なるときだけ書く。一覧順・未確定からは推測しない', () => {
  let o = createOutfit();
  let r = O.addGarment(o, 'cb_blouse'); o = r.outfit; const b = r.iid;
  r = O.addGarment(o, 'tailored_vest'); o = r.outfit; const v = r.iid;
  r = O.addGarment(o, 'cb_skirt'); o = r.outfit; const s = r.iid;
  r = O.addGarment(o, 'cb_petticoat'); o = r.outfit; const pc = r.iid;
  assert.doesNotMatch(G.detailed(o), /worn over/);
  o = O.setLayering(o, v, b);
  o = O.setLayering(o, s, pc);
  assert.match(G.detailed(o), /A tailored vest, worn over the blouse\./);
  assert.match(G.detailed(o), /A skirt, worn over the petticoat\./);
  const moved = O.moveGarment(o, v, -1);
  assert.equal(G.detailed(moved).match(/worn over the blouse/g).length, 1);
  assert.throws(() => O.setLayering(o, b, s), /覆う範囲が重ならない/); // ブラウスとスカートは範囲が重ならない
  const forced = structuredClone(o); forced.layering.push({ iid: 'l_x', over: b, under: s }); // 読み込んだデータに含まれていた場合
  assert.doesNotMatch(G.detailed(forced), /blouse, worn over the skirt/);
  assert.ok(G.detailedSentences(forced).issues.some((i) => i.kind === 'layering'));
});
test('左右別は「左は…、右は…」の1句にまとまり、入れ替わらない', () => {
  const r = O.addGarment(createOutfit(), 'cb_shirt'); let o = r.outfit;
  const p = O.newPartDraft('sleeves'); p.values.shape = 'puff_sleeves';
  const [L, R] = O.splitPartSides(p); R.values = { shape: 'bishop_sleeves' };
  o = O.commitPartPair(o, r.iid, R, L); // 右を先に保存しても順序は左→右
  assert.equal(G.detailed(o), 'A shirt with a puff sleeve on the left side and a bishop sleeve on the right side.');
  const only = O.removePart(o, r.iid, R.iid);
  assert.equal(G.detailed(only), 'A shirt with a puff sleeve on the left side.');
});
test('色：連動先が空なら色を付けない。HEXは明示したものだけ、色名と独立に出す', () => {
  let r = O.addGarment(createOutfit(), 'cb_blouse'); let o = r.outfit;
  o = O.updateGarment(o, r.iid, { color: { mode: 'inherit', scope: 'set', role: 'accent' } });
  assert.equal(G.detailed(o), 'A blouse.');
  assert.ok(G.detailedSentences(o).issues.some((i) => i.kind === 'color'));
  o = O.updateGarment(o, r.iid, { color: { mode: 'custom', hex: '#123456' } });
  assert.equal(G.detailed(o), 'A blouse.');
  assert.equal(G.detailed(o, { includeHex: true }), 'A custom color (#123456) blouse.');
  o = O.setPaletteRole(o, 'accent', { colorId: 'deep_crimson' });
  o = O.updateGarment(o, r.iid, { color: { mode: 'inherit', scope: 'set', role: 'accent' } });
  assert.equal(G.detailed(o), 'A deep crimson blouse.');
  o = O.setPaletteRole(o, 'accent', { colorId: 'sapphire_blue' });
  assert.equal(G.detailed(o), 'A sapphire blue blouse.');
});
test('共通配色の変更は連動しているものだけに反映し、個別指定は変えない', () => {
  let { o, g } = caseOne();
  const deco = structuredClone(o.garments[0].parts.find((p) => p.type === 'sleeves'));
  deco.decorations.push({ iid: 'd_ind', catalogId: 'lace_trim', location: 'cb_upper_sleeves', color: { mode: 'custom', colorId: 'jet_black' } });
  o = O.commitPart(o, g, deco);
  o = O.setPaletteRole(o, 'secondary', { colorId: 'pale_gold' });
  const d = G.detailed(o);
  assert.match(d, /pale gold lace trim around the cuffs/);
  assert.match(d, /jet black lace trim around the upper sleeves/);
});
test('パンツの形とスカート形状は衣服名へ統合する', () => {
  let r = O.addGarment(createOutfit(), 'cb_trousers'); let o = r.outfit;
  let p = O.newPartDraft('cb_leg'); p.values.shape = 'wide_trousers'; o = O.commitPart(o, r.iid, p);
  o = O.updateGarment(o, r.iid, { length: 'ankle_length', material: { mode: 'custom', materialId: 'wool' } });
  assert.equal(G.detailed(o), 'Wool ankle-length wide-leg trousers.');
  r = O.addGarment(createOutfit(), 'cb_skirt'); o = r.outfit;
  p = O.newPartDraft('skirt_shape'); p.values.shape = 'pleated_skirt'; o = O.commitPart(o, r.iid, p);
  assert.equal(G.detailed(o), 'A pleated skirt.');
});
test('候補外の丈・未知IDは出力せず、理由を返す', () => {
  const r = O.addGarment(createOutfit(), 'cb_trousers'); let o = r.outfit;
  o = O.updateGarment(o, r.iid, { length: 'mini' });
  assert.equal(G.detailed(o), 'Trousers.');
  const bad = structuredClone(o); bad.garments[0].parts.push({ iid: 'p_x', type: 'waist', side: 'both', values: { line: 'no_such' }, decorations: [] });
  bad.garments.push({ iid: 'g_x', catalogId: 'no_such_garment', parts: [], decorations: [], dormant: [], patterns: [] });
  const res = G.detailedSentences(bad);
  assert.equal(res.sentences.join(' '), 'Trousers.');
  assert.ok(res.issues.some((i) => /no_such/.test(i.messageJa)));
});
test('句読点：「.,」「,,」を作らず、文末はピリオド1つ', () => {
  const { o } = caseOne();
  for (const t of [G.detailed(o), G.short(o)]) { assert.doesNotMatch(t, /[.,]\s*[.,]/); assert.doesNotMatch(t, /\s{2}/); }
  assert.doesNotMatch(G.short(o), /\.$/);
});
