/* ブラウザ受入テスト（Playwright）。
 *   node tests/browser/run.mjs [--shots <dir>] [--legacy <旧工房チェックアウト>] [--browser <path>] [--only library]
 * - /costume-builder/ のサブパスで配信して実行する（GitHub Pages と同じ）。
 * - --legacy を渡すと同じoriginに旧工房を置き、旧工房の保存データが変わらないことを確かめる。
 * - Chromium系を使う（--browser で実行ファイルを指定可。CB_ENGINE=webkit で WebKit）。 */
import { chromium, webkit } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from './server.mjs';

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const shots = opt('--shots');
const legacyDir = opt('--legacy');
const only = opt('--only'); // 'library' でライブラリの検証だけを実行する（開発中の確認用）
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
if (shots) mkdirSync(shots, { recursive: true });
const { server, origin } = await serve({ root, legacyDir });
const engine = process.env.CB_ENGINE === 'webkit' ? webkit : chromium;
const browser = await engine.launch(opt('--browser') || process.env.CB_BROWSER ? { executablePath: opt('--browser') || process.env.CB_BROWSER } : {});
const results = [];
let current = '';
function check(name, ok, detail = '') { results.push({ viewport: current, name, ok: !!ok, detail: ok ? '' : String(detail).slice(0, 600) }); if (!ok) console.error(`✗ [${current}] ${name}: ${detail}`); }

const EXPECTED = 'A navy blue cotton mini dress with a pure white sailor collar, puff sleeves decorated with pure white lace trim around the cuffs, and a ruffled hem with two tiers, adorned with warm ivory lace panels set diagonally across the bodice.';
const VIEWPORTS = [
  { name: '375', width: 375, height: 812, mobile: true },
  { name: '390', width: 390, height: 844, mobile: true },
  { name: '430', width: 430, height: 932, mobile: true },
  { name: '1280', width: 1280, height: 800, mobile: false }
];

async function layout(page, label) {
  const r = await page.evaluate(() => {
    const vw = window.innerWidth;
    const over = document.documentElement.scrollWidth > vw + 1;
    const small = [], outside = [];
    for (const el of document.querySelectorAll('button, a[href], input, select, summary')) {
      if (el.closest('.visually-hidden') || el.classList.contains('skip-link')) continue;
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden') continue;
      const rc = el.getBoundingClientRect();
      if (!rc.width || !rc.height) continue;
      if (rc.bottom < 0 || rc.top > window.innerHeight) continue;
      if (el.closest('[inert]')) continue;
      if (rc.width < 44 - 0.5 || rc.height < 44 - 0.5) small.push(`${el.dataset.k || el.textContent.trim().slice(0, 12)} ${Math.round(rc.width)}x${Math.round(rc.height)}`);
      if (rc.right > vw + 1 || rc.left < -1) outside.push(el.dataset.k || el.textContent.trim().slice(0, 12));
    }
    return { over, small, outside, sw: document.documentElement.scrollWidth, vw };
  });
  check(`${label}：横スクロールなし`, !r.over, `scrollWidth ${r.sw} > ${r.vw}`);
  check(`${label}：操作対象が44px以上`, !r.small.length, r.small.join(', '));
  check(`${label}：画面外にはみ出す操作対象なし`, !r.outside.length, r.outside.join(', '));
}
const snap = (page) => page.evaluate(() => JSON.stringify(window.costumeBuilder.store.get()));
const k = (page, key) => page.locator(`[data-k="${key}"]`).first();
const click = async (page, key) => { const l = k(page, key); await l.scrollIntoViewIfNeeded(); await l.click(); };
const shot = async (page, vp, name, full = false) => { if (shots) await page.screenshot({ path: `${shots}/${vp.name}-${name}.png`, fullPage: full }); };
const storageDump = (page) => page.evaluate(() => {
  const dump = (s) => Object.fromEntries(Array.from({ length: s.length }, (_, i) => s.key(i)).map((key) => [key, s.getItem(key)]));
  return { local: dump(localStorage), session: dump(sessionStorage) };
});

for (const vp of only === 'library' ? [] : VIEWPORTS) {
  current = vp.name;
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.mobile, isMobile: vp.mobile, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  if (engine === chromium) await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  /* 旧工房の保存データ（同じorigin） */
  if (legacyDir) {
    await page.goto(origin + '/outfit-prompt-workshop/');
    await page.waitForFunction(() => window.CPW && window.CPW.store);
    await page.evaluate(() => {
      const o = window.CPW.schema.createOutfit(); o.name = '旧工房の衣装';
      window.CPW.store.saveDraft(o); window.CPW.store.saveOutfit(o);
      localStorage.setItem('cpw.uiPrefs.v1', JSON.stringify({ workshopLevel: 'detailed', conceptLevel: 'simple' }));
      sessionStorage.setItem('cpw.presetUndo.v1', JSON.stringify({ targetId: 'x', previous: null }));
    });
  } else {
    await page.goto(origin + '/costume-builder/');
    await page.evaluate(() => { localStorage.setItem('cpw:draft:v1', '{"seed":1}'); localStorage.setItem('cpw.uiPrefs.v1', '{}'); sessionStorage.setItem('cpw.presetUndo.v1', '{}'); });
  }
  const before = await storageDump(page);

  await page.goto(origin + '/costume-builder/');
  await page.waitForFunction(() => window.costumeBuilder);
  await layout(page, 'はじめの画面');
  await shot(page, vp, '01-start');
  await click(page, 'start:new');
  await layout(page, 'ベース選択');
  await k(page, 'pick:q').fill('ワンピース');
  await shot(page, vp, '02-pick');
  await click(page, 'pick:item:cb_dress');
  const g = await page.evaluate(() => window.costumeBuilder.store.get().garments[0].iid);
  check('ワンピースが追加される', !!g);
  await layout(page, '裁断台（空）');

  /* 受入1：セットの配色 */
  await click(page, 'board:palette');
  await click(page, 'pal:primary'); await click(page, 'palc:primary:fam:blue'); await click(page, 'palc:primary:c:navy');
  await click(page, 'pal:secondary'); await click(page, 'palc:secondary:c:pure_white');
  await click(page, 'ed:commit');
  /* 衣装の色・素材・丈 */
  await click(page, `card:${g}:base`);
  await click(page, 'gc:mode:inherit');
  await click(page, 'gm:mode:custom'); await k(page, 'gm:sel').selectOption('cotton');
  await click(page, 'glen:mini');
  await layout(page, '衣装の編集');
  await click(page, 'ed:commit');
  /* 襟 */
  await click(page, `pin:${g}:collar:both`);
  await click(page, 'ax:shape:sailor_collar');
  await click(page, 'pc:mode:inherit'); await click(page, 'pc:link:set:secondary');
  await click(page, 'ed:commit');
  /* 袖＋袖口のレース */
  await click(page, `pin:${g}:sleeves:both`);
  await click(page, 'ax:shape:puff_sleeves');
  if (vp.mobile) {
    const dockHidden = await page.locator('#dock').isHidden();
    check('シート表示中は下部バーを隠す', dockHidden);
    const act = await page.locator('.editor-actions').boundingBox();
    check('シートの確定ボタンが画面内にある', act && act.y + act.height <= vp.height + 1, JSON.stringify(act));
  }
  await shot(page, vp, '03-sheet-sleeves');
  await layout(page, 'パーツの編集');
  await click(page, 'ed:adddeco');
  await click(page, 'deco:t:lace_trim');
  await click(page, 'dloc:cuffs');
  await click(page, 'dc:mode:inherit'); await click(page, 'dc:link:set:secondary');
  await shot(page, vp, '04-sheet-decoration');
  await layout(page, '装飾の編集');
  await click(page, 'ed:subcommit');
  await click(page, 'ed:commit');
  /* 裾フリル（2段） */
  await click(page, `pin:${g}:hem:both`);
  await click(page, 'ax:finish:ruffled_hem');
  await click(page, 'ax:tiers:cb_tiers_2');
  await click(page, 'ed:commit');
  /* 胴部の斜めレース（個別色＋HEX） */
  await click(page, `card:${g}:adddeco`);
  await k(page, 'deco:q').fill('レースパネル');
  await click(page, 'deco:t:lace_panels');
  await click(page, 'dloc:cb_bodice'); await click(page, 'darr:cb_arr_diagonal');
  await click(page, 'dc:mode:custom'); await click(page, 'dc:fam:white'); await click(page, 'dc:c:warm_ivory');
  await click(page, 'dc:hexopen'); await k(page, 'dc:hex').fill('#f3ebd9'); await click(page, 'dc:hexset');
  await click(page, 'ed:commit');
  await layout(page, '裁断台（受入1）');
  await shot(page, vp, '05-board-case1', true);

  /* 出力 */
  if (vp.mobile) await click(page, 'dock:preview');
  const sfx = vp.mobile ? '' : ':c';
  await click(page, 'pv:fmt:detailed' + sfx); await click(page, 'pv:hex:off' + sfx);
  const out = () => page.locator('pre.output').first().textContent();
  check('受入1：詳細版の帰属', (await out()) === EXPECTED, await out());
  await click(page, 'pv:hex:on' + sfx);
  check('色名＋HEX：明示したHEXだけ出る', /warm ivory \(#F3EBD9\) lace panels/.test(await out()) && ((await out()).match(/#/g) || []).length === 1, await out());
  await click(page, 'pv:fmt:short' + sfx);
  check('短縮版', (await out()).startsWith('navy blue cotton mini dress, pure white sailor collar, puff sleeves, pure white lace trim around the cuffs'), await out());
  await click(page, 'pv:copy' + sfx);
  await page.waitForTimeout(150);
  const toast = await page.locator('#toast').textContent();
  check('コピーの通知', /コピーしました|コピーできませんでした/.test(toast), toast);
  if (engine === chromium) check('コピー内容が表示と一致', (await page.evaluate(() => navigator.clipboard.readText())) === (await out()));
  await click(page, 'pv:fmt:ja' + sfx);
  check('日本語構造一覧', /袖：パフスリーブ[\s\S]*装飾：レース縁取り（袖口）/.test(await out()), await out());
  await layout(page, '出力');
  await shot(page, vp, '06-preview');
  if (vp.mobile) {
    await click(page, 'pv:back');
    await click(page, 'dock:preview');
    check('戻って再表示しても形式を保持', (await page.locator('[data-k="pv:fmt:ja"]').getAttribute('aria-pressed')) === 'true');
    await click(page, 'pv:back');
  }
  await click(page, 'pv:fmt:detailed' + sfx).catch(() => {});

  /* 開閉・キャンセルでは設計データが変わらない */
  let s0 = await snap(page);
  const sleevesTag = await page.evaluate((gi) => window.costumeBuilder.store.get().garments[0].parts.find((p) => p.type === 'sleeves').iid, g);
  await click(page, 'tag:' + sleevesTag);
  await click(page, 'ax:shape:bishop_sleeves');
  await click(page, 'ed:cancel');
  check('キャンセルで元の状態を保持', (await snap(page)) === s0);
  await click(page, `pin:${g}:neckline:both`);
  await page.keyboard.press('Escape');
  check('Escapeで閉じ、設計データは不変', (await snap(page)) === s0);
  check('閉じたあと元の待ち針へフォーカスが戻る', await page.evaluate((gi) => document.activeElement && document.activeElement.dataset.k === `pin:${gi}:neckline:both`, g));
  if (vp.mobile) {
    await click(page, 'tag:' + sleevesTag);
    await page.goBack();
    await page.waitForTimeout(150);
    check('端末の「戻る」でシートだけ閉じる', !(await page.locator('#side.is-open').count()) && (await page.evaluate(() => window.costumeBuilder.ui.route)) === 'board');
    check('「戻る」で設計データは不変', (await snap(page)) === s0);
  }
  await click(page, `card:${g}:fold`);
  check('折りたたみで設計データは不変', (await snap(page)) === s0);
  await layout(page, '折りたたみ');
  await click(page, `card:${g}:fold`);
  await click(page, `card:${g}:more`);
  check('ほかの部位の展開で設計データは不変', (await snap(page)) === s0);
  check('展開で追加の部位が出る', await k(page, `pin:${g}:back:both`).isVisible());
  await click(page, `card:${g}:more`);

  /* 削除と取り消し */
  const deco = await page.evaluate(() => window.costumeBuilder.store.get().garments[0].decorations[0].iid);
  await click(page, 'deco:' + deco);
  await click(page, 'ed:remove');
  check('衣装の装飾を削除', (await page.evaluate(() => window.costumeBuilder.store.get().garments[0].decorations.length)) === 0);
  await click(page, 'toast:undo');
  check('通知の「元に戻す」で復元', (await snap(page)) === s0);

  /* 複数衣装：追加・並べ替え（重ね着の関係は変えない）・複製 */
  await click(page, 'board:add');
  await k(page, 'pick:q').fill('blouse');
  await click(page, 'pick:item:cb_blouse');
  const b = await page.evaluate(() => window.costumeBuilder.store.get().garments[1].iid);
  await click(page, `pin:${b}:sleeves:both`);
  await click(page, 'ax:shape:bishop_sleeves');
  await click(page, 'ax:cuff:lace_cuffs');
  await click(page, 'ed:commit');
  await click(page, `card:${b}:menu`); await click(page, 'menu:up');
  const order = await page.evaluate(() => window.costumeBuilder.store.get().garments.map((x) => x.catalogId).join(','));
  check('一覧の並べ替え', order === 'cb_blouse,cb_dress', order);
  check('並べ替えで重ね着の関係は作られない', (await page.evaluate(() => window.costumeBuilder.store.get().layering.length)) === 0);
  await click(page, `card:${b}:menu`); await click(page, 'menu:dup');
  const ids = await page.evaluate(() => { const o = window.costumeBuilder.store.get(); return o.garments.flatMap((x) => [x.iid, ...x.parts.flatMap((p) => [p.iid, ...p.decorations.map((d) => d.iid)]), ...x.decorations.map((d) => d.iid)]); });
  check('複製でIDが重複しない', new Set(ids).size === ids.length, ids.join(','));
  await layout(page, '複数衣装');
  await shot(page, vp, '07-multi', true);

  /* 装飾を多数付けた場合 */
  await page.evaluate(async (gi) => {
    const O = await import('/costume-builder/src/model/ops.js');
    const app = window.costumeBuilder;
    app.commit((o) => {
      let x = o;
      const ids = ['fabric_flowers', 'layered_bows', 'pearl_details', 'clockwork_details', 'decorative_topstitching', 'harlequin_diamonds', 'bead_embroidery', 'ornamental_clasps', 'heraldic_panels', 'tanzaku_strips', 'gem_settings', 'contrast_embroidery'];
      for (const id of ids) { const d = O.newDecorationDraft(id); d.location = 'cb_bodice'; d.arrangement = 'cb_arr_scattered'; d.color = { mode: 'inherit', scope: 'set', role: 'secondary' }; x = O.commitDecoration(x, { garment: gi }, d); }
      const g = x.garments.find((y) => y.iid === gi);
      const sl = g.parts.find((p) => p.type === 'sleeves');
      for (const id of ['ribbon_bow', 'pearl_details', 'rhinestones', 'feather_trim', 'bell_ornaments', 'star_charms']) { const d = O.newDecorationDraft(id); d.location = 'cuffs'; x = O.commitDecoration(x, { garment: gi, part: sl.iid }, d); }
      return x;
    }, '装飾をまとめて追加', { toast: false });
  }, g);
  await layout(page, '装飾を多数付けた裁断台');
  const shownDeco = await page.locator(`[data-garment="${g}"] .tag--deco`).count();
  check('衣装の装飾が多いときは先頭だけ表示する', shownDeco === 4, String(shownDeco));
  await shot(page, vp, '08a-many-decorations-folded', true);
  const sBefore = await snap(page);
  await click(page, `card:${g}:decomore`);
  check('「すべて表示」で全件が出る', (await page.locator(`[data-garment="${g}"] .tag--deco`).count()) === 13);
  check('装飾の展開で設計データは不変', (await snap(page)) === sBefore);
  const tagH = await page.locator(`[data-k="tag:${sleevesTag}"]`).boundingBox();
  check('装飾が多くても袖の札は件数要約で収まる', tagH && tagH.height < 160, JSON.stringify(tagH));
  await shot(page, vp, '08-many-decorations', true);
  await click(page, 'tag:' + sleevesTag);
  await layout(page, '装飾を多数持つパーツの編集');
  await shot(page, vp, '09-sheet-many');
  await click(page, 'ed:cancel');

  /* ===== Phase 2 ===== */
  /* シート内で色を選んでも先頭へ戻らない（実機での指摘の回帰） */
  await click(page, 'board:palette');
  await click(page, 'pal:accent');
  await click(page, 'palc:accent:fam:red');
  const sc = page.locator('#side .editor');
  await sc.evaluate((el) => { el.scrollTop = el.scrollHeight; });
  const top0 = await sc.evaluate((el) => el.scrollTop);
  await click(page, 'palc:accent:c:deep_crimson');
  const top1 = await page.locator('#side .editor').evaluate((el) => el.scrollTop);
  check('色を選んでもシートのスクロール位置を保つ', top0 > 50 && Math.abs(top1 - top0) < 40, `${top0} → ${top1}`);
  check('確定ボタンの表記は「決定」', (await k(page, 'ed:commit').textContent()).trim() === '決定');
  await click(page, 'ed:commit');

  /* HSVピッカー：衣装の主色にHEXを設定 */
  const blouse = await page.evaluate(() => window.costumeBuilder.store.get().garments.find((x) => x.catalogId === 'cb_blouse').iid);
  await click(page, `card:${blouse}:base`);
  await click(page, 'gc:mode:custom'); await click(page, 'gc:fam:white'); await click(page, 'gc:c:pure_white');
  await click(page, 'gc:hexopen');
  await layout(page, 'HSVピッカー');
  await shot(page, vp, '10-hsv-picker');
  await k(page, 'gc:hex').fill('#fafafa');
  await click(page, 'gc:hexset');
  await click(page, 'ed:commit');
  check('HEXを色名と独立に保存', await page.evaluate((b) => { const g = window.costumeBuilder.store.get().garments.find((x) => x.iid === b); return g.color.colorId === 'pure_white' && g.color.hex === '#FAFAFA'; }, blouse));

  /* 小物：同じ種類を複数、左右・指、装飾（取り付け先から継承） */
  const addAcc = async (q, item) => { await click(page, 'board:addacc'); await k(page, 'acc:q').fill(q); await click(page, item); };
  await addAcc('指輪', 'acc:item:cb_acc_ring:cb_ring_signet');
  await click(page, 'acc:gem:cb_gem_ruby'); await click(page, 'acc:finger:cb_finger_ring'); await click(page, 'aside:left');
  await layout(page, '小物の編集');
  await shot(page, vp, '11-accessory-ring');
  await click(page, 'ed:commit');
  await addAcc('指輪', 'acc:item:cb_acc_ring:cb_ring_signet');
  await click(page, 'acc:finger:cb_finger_index'); await click(page, 'aside:right');
  await click(page, 'ed:commit');
  const rings = await page.evaluate(() => window.costumeBuilder.store.get().accessories.filter((a) => a.category === 'cb_acc_ring').map((a) => a.iid));
  check('同じ種類の小物を2つ追加（別ID）', rings.length === 2 && rings[0] !== rings[1]);
  await click(page, 'acc:' + rings[1]); await click(page, 'acc:gem:cb_gem_sapphire'); await click(page, 'ed:commit');
  check('片方の指輪の編集が他方に影響しない', await page.evaluate((r) => { const a = window.costumeBuilder.store.get().accessories; return a.find((x) => x.iid === r[0]).values.gem === 'cb_gem_ruby' && a.find((x) => x.iid === r[1]).values.gem === 'cb_gem_sapphire'; }, rings));
  await addAcc('しずく', 'acc:item:cb_acc_earrings:cb_ear_drop');
  await click(page, 'aside:left'); await click(page, 'ed:commit');
  await addAcc('簪', 'acc:item:cb_acc_hair:cb_hair_kanzashi');
  await click(page, 'acc:place:cb_hpos_side'); await click(page, 'aside:right'); await click(page, 'ed:commit');
  await addAcc('チェーン', 'acc:item:cb_acc_necklace:cb_neck_chain');
  await click(page, 'ac:mode:custom'); await click(page, 'ac:c:bright_gold');
  await click(page, 'ed:adddeco'); await click(page, 'deco:t:pearl_details'); await click(page, 'dc:mode:inherit');
  check('小物の装飾の連動先は「取り付け先」が先頭', (await k(page, 'dc:link:host:color').getAttribute('aria-pressed')) === 'true');
  await click(page, 'ed:subcommit'); await click(page, 'ed:commit');
  /* ベルト（小物）をワンピースに取り付け、衣装付属の帯と併用 */
  const dress = await page.evaluate(() => window.costumeBuilder.store.get().garments.find((x) => x.catalogId === 'cb_dress').iid);
  await click(page, `pin:${dress}:waist:both`); await click(page, 'ax:sash:obi'); await click(page, 'ed:commit');
  await addAcc('ベルト', 'acc:item:cb_acc_belt:cb_belt_plain');
  await click(page, 'aatt:' + dress); await click(page, 'ed:commit');
  await layout(page, '小物入り裁断台');
  await shot(page, vp, '12-board-accessories', true);
  if (vp.mobile) await click(page, 'dock:preview');
  await click(page, 'pv:fmt:detailed' + sfx); await click(page, 'pv:hex:off' + sfx);
  const d2 = await out();
  for (const [name, re] of [['指輪の左右と指', /signet ring set with a ruby on the left ring finger/], ['もう一方の指輪', /signet ring set with a sapphire on the right index finger/],
    ['片耳の耳飾り', /a drop earring on the left ear/], ['髪飾りの位置と左右', /kanzashi hairpin on the right side of the head/],
    ['小物の装飾が取り付け先の色を継承', /bright gold chain necklace decorated with bright gold pearl details/],
    ['衣装付属の帯と小物のベルトの所属', /dress with [^.]*an obi[^.]*\.\s+Paired with [^.]*a belt over the dress/]]) check('英文：' + name, re.test(d2), d2);
  if (vp.mobile) await click(page, 'pv:back');

  /* 警告：条件ごとの維持と再判定、再表示 */
  await click(page, 'board:warn');
  await layout(page, '確認事項');
  await shot(page, vp, '13-warnings');
  const beltId = await page.evaluate(() => window.costumeBuilder.store.get().accessories.find((a) => a.category === 'cb_acc_belt').iid);
  const dbl = await page.locator('[data-k^="warn:keep:double_belt:"]').count();
  check('ベルトの二重は参考の警告', dbl === 1);
  await page.locator('[data-k^="warn:keep:double_belt:"]').first().click();
  check('維持した警告は一覧から外れ、維持の欄に出る', (await page.locator('[data-k^="warn:keep:double_belt:"]').count()) === 0 && (await page.locator('[data-k^="warn:show:double_belt:"]').count()) === 1);
  await click(page, 'ed:cancel');
  await click(page, 'board:palette'); await click(page, 'pal:gem'); await click(page, 'palc:gem:fam:gem'); await click(page, 'palc:gem:c:ruby_red'); await click(page, 'ed:commit');
  check('無関係な変更では維持したまま', await page.evaluate(async () => { const W = await import('/costume-builder/src/model/warnings.js'); return !W.activeWarnings(window.costumeBuilder.store.get()).some((w) => w.ruleId === 'double_belt'); }));
  await click(page, 'acc:' + beltId); await click(page, 'acc:type:cb_belt_corset'); await click(page, 'ed:commit');
  check('関係する条件が変わると再表示', await page.evaluate(async () => { const W = await import('/costume-builder/src/model/warnings.js'); return W.activeWarnings(window.costumeBuilder.store.get()).some((w) => w.ruleId === 'double_belt'); }));

  /* 重ね着：設定・循環の拒否・確認・削除と復元 */
  await click(page, 'board:add'); await k(page, 'pick:q').fill('仕立てベスト'); await click(page, 'pick:item:tailored_vest');
  await click(page, 'board:add'); await k(page, 'pick:q').fill('ジャケット'); await click(page, 'pick:item:cb_jacket');
  const ids2 = await page.evaluate(() => { const o = window.costumeBuilder.store.get(); return { vest: o.garments.find((g) => g.catalogId === 'tailored_vest').iid, jacket: o.garments.find((g) => g.catalogId === 'cb_jacket').iid }; });
  await click(page, `card:${ids2.vest}:menu`); await click(page, 'menu:layering');
  await click(page, 'lay:under:' + blouse);
  await click(page, `lay:over:${ids2.jacket}`);
  await layout(page, '重ね着の設定');
  await shot(page, vp, '14-layering');
  await click(page, 'ed:cancel');
  await click(page, `card:${blouse}:menu`); await click(page, 'menu:layering');
  check('循環する重ね方は選べない', await k(page, 'lay:under:' + ids2.jacket).isDisabled());
  await click(page, 'ed:cancel');
  await click(page, 'board:layers');
  const stackText = await page.locator('.stack-list').first().textContent();
  check('重ね順の確認（内側→外側）', /ブラウス.*仕立てベスト.*ジャケット/.test(stackText), stackText);
  await layout(page, '重ね着の確認');
  await click(page, 'ed:cancel');
  if (vp.mobile) await click(page, 'dock:preview');
  check('英文の重ね着', /tailored vest, worn over the [^.]*blouse/.test(await out()) && /jacket, worn over the tailored vest/.test(await out()), await out());
  if (vp.mobile) await click(page, 'pv:back');
  await click(page, `card:${ids2.vest}:menu`);
  check('削除の表示に解除される関係の件数', /重ね着の関係2件/.test(await k(page, 'menu:remove').textContent()));
  await click(page, 'menu:remove');
  check('削除で関係も消える', (await page.evaluate(() => window.costumeBuilder.store.get().layering.length)) === 0);
  await click(page, 'toast:undo');
  check('元に戻すで関係ごと復元', (await page.evaluate(() => window.costumeBuilder.store.get().layering.length)) === 2);

  /* ===== 実機（iPhone）での指摘の回帰 ===== */
  /* 1. 衣装の削除後に画面が操作不能にならない（シート・背面の inert・履歴の後始末） */
  const uiState = () => page.evaluate((mobile) => ({
    scrim: document.querySelector('#scrim').classList.contains('is-shown'), inert: document.querySelectorAll('[inert]').length,
    sheet: document.body.classList.contains('sheet-open'), open: document.querySelector('#side').classList.contains('is-open'),
    hist: !!(history.state && history.state.sheet), dock: mobile ? !document.querySelector('#dock').hidden : true }), vp.mobile);
  const closedOk = async (label) => {
    await page.waitForFunction(() => !(history.state && history.state.sheet), null, { timeout: 3000 }).catch(() => {});
    const st = await uiState();
    check(`${label}：シートと背面の暗転が解除される`, !st.scrim && !st.inert && !st.sheet && !st.open && st.dock, JSON.stringify(st));
    check(`${label}：シート用の履歴が残らない`, !st.hist, JSON.stringify(st));
  };
  const canContinue = async (label) => {
    await click(page, 'board:palette');
    const opened = await page.locator('#side .editor').count();
    await click(page, 'ed:cancel');
    check(`${label}：続けて編集画面を開ける`, opened === 1);
    await closedOk(label + '（編集画面を閉じたあと）');
  };
  const gCount = () => page.evaluate(() => window.costumeBuilder.store.get().garments.length);
  const relCount = () => page.evaluate(() => window.costumeBuilder.store.get().layering.length);
  // 1a. 重ね着の関係がある衣装
  const n0 = await gCount();
  await click(page, `card:${ids2.vest}:menu`); await click(page, 'menu:remove');
  check('削除（重ね着あり）：衣装と関係が消える', (await gCount()) === n0 - 1 && (await relCount()) === 0);
  await closedOk('削除（重ね着あり）');
  await canContinue('削除（重ね着あり）');
  await click(page, 'top:undo');
  check('削除（重ね着あり）→取り消し：衣装と関係が戻る', (await gCount()) === n0 && (await relCount()) === 2);
  await closedOk('取り消し（重ね着あり）');
  await canContinue('取り消し（重ね着あり）');
  // 1b. 重ね着の関係がない衣装：削除後に衣装を追加して続けられる
  const loner = await page.evaluate(() => { const o = window.costumeBuilder.store.get(); return o.garments.find((g) => !o.layering.some((r) => r.over === g.iid || r.under === g.iid) && g.catalogId === 'cb_blouse').iid; });
  await click(page, `card:${loner}:menu`); await click(page, 'menu:remove');
  check('削除（重ね着なし）：衣装が消える', (await gCount()) === n0 - 1);
  await closedOk('削除（重ね着なし）');
  await click(page, 'board:add'); await k(page, 'pick:q').fill('スカート'); await click(page, 'pick:item:cb_skirt');
  check('削除（重ね着なし）→そのまま衣装を追加できる', (await gCount()) === n0);
  await closedOk('削除後の追加');
  await click(page, 'top:undo'); await click(page, 'top:undo');
  check('削除（重ね着なし）→取り消しで元の衣装が戻る', (await gCount()) === n0 && await page.evaluate((id) => window.costumeBuilder.store.get().garments.some((g) => g.iid === id), loner));
  await closedOk('取り消し（重ね着なし）');
  // 1c. 編集中に通知の「元に戻す」で編集対象の衣装が消えても、操作不能にならない
  await click(page, 'board:add'); await k(page, 'pick:q').fill('スカート'); await click(page, 'pick:item:cb_skirt');
  const sk = await page.evaluate(() => window.costumeBuilder.store.get().garments.at(-1).iid);
  await click(page, `card:${sk}:base`);
  await page.locator('[data-k="toast:undo"]').click();
  check('編集中に追加を取り消し：衣装が消える', (await gCount()) === n0);
  await closedOk('編集中に追加を取り消し');
  await canContinue('編集中に追加を取り消し');

  /* 2. 選択式（select）は1回で確定し、選択後に select へフォーカスを戻さない（iPhone で選択UIが再表示される対策） */
  const selectOnce = async (key, label) => {
    const sel = k(page, key);
    await sel.scrollIntoViewIfNeeded();
    const vals = await sel.locator('option').evaluateAll((os) => os.map((o) => o.value).filter(Boolean));
    const target = vals[Math.min(2, vals.length - 1)];
    await sel.focus(); // 実機ではタップで select にフォーカスが入ってから選択UIが開く
    await sel.selectOption(target);
    const st = await page.evaluate((key) => { const a = document.activeElement; const s = document.querySelector(`[data-k="${key}"]`);
      return { tag: a.tagName, inLabel: !!(s && s.closest('label') === a), val: s && s.value, open: !!document.querySelector('#side .editor') }; }, key);
    check(`${label}：1回の選択で値が入る`, st.val === target && st.open, JSON.stringify(st));
    check(`${label}：選択後のフォーカスは select ではなく見出し`, st.tag !== 'SELECT' && st.inLabel, JSON.stringify(st));
  };
  const beforeSel = await snap(page);
  await click(page, `card:${blouse}:base`);
  await selectOnce('gp', '衣装の柄'); await click(page, 'gm:mode:custom'); await selectOnce('gm:sel', '衣装の素材');
  await click(page, 'ed:cancel');
  const hemTag = await page.evaluate((d) => 'tag:' + window.costumeBuilder.store.get().garments.find((g) => g.iid === d).parts.find((p) => p.type === 'hem').iid, dress);
  await click(page, hemTag);
  await selectOnce('pp', '部位の柄'); await click(page, 'pm:mode:custom'); await selectOnce('pm:sel', '部位の素材');
  await click(page, 'ed:adddeco'); await click(page, 'deco:t:pearl_details'); await click(page, 'dm:mode:custom'); await selectOnce('dm:sel', '部位の装飾の素材');
  await click(page, 'ed:subcancel'); await click(page, 'ed:cancel');
  await click(page, `card:${dress}:adddeco`); await k(page, 'deco:q').fill('リボン'); await page.locator('[data-k^="deco:t:"]').first().click();
  await click(page, 'dm:mode:custom'); await selectOnce('dm:sel', '衣装の装飾の素材');
  await click(page, 'ed:cancel');
  await click(page, 'board:addacc'); await k(page, 'acc:q').fill('スカーフ'); await click(page, 'acc:item:cb_acc_scarf:neck_scarf');
  await selectOnce('ap', '小物の柄'); await click(page, 'am:mode:custom'); await selectOnce('am:sel', '小物の素材');
  await click(page, 'ed:cancel');
  check('選択式の確認ではキャンセルで設計データが変わらない', (await snap(page)) === beforeSel);
  await closedOk('選択式の確認後');

  /* 再読込で保持 */
  const s1 = await snap(page);
  await page.waitForTimeout(400);
  await page.reload();
  await page.waitForFunction(() => window.costumeBuilder);
  check('再読込で全階層・ID・色連動を保持', (await snap(page)) === s1);

  /* 保存領域の独立 */
  const after = await storageDump(page);
  const cpw = (d) => JSON.stringify(Object.fromEntries(Object.entries(d).filter(([key]) => !key.startsWith('costumeBuilder.'))));
  check('旧工房のlocalStorageキーが不変', cpw(before.local) === cpw(after.local), cpw(after.local));
  check('旧工房のsessionStorageキーが不変', cpw(before.session) === cpw(after.session));
  const own = Object.keys(after.local).filter((key) => !(key in before.local));
  check('新規キーは costumeBuilder. だけ', own.length > 0 && own.every((key) => key.startsWith('costumeBuilder.')), own.join(','));
  if (legacyDir) {
    await page.goto(origin + '/outfit-prompt-workshop/');
    await page.waitForFunction(() => window.CPW && window.CPW.store);
    const ok = await page.evaluate(() => { const d = window.CPW.store.loadDraft(); return d && d.name === '旧工房の衣装' && window.CPW.store.listOutfits().length === 1; });
    check('旧工房は同じoriginで従来どおり下書き・保存一覧を読める', ok);
  }
  check('ページのエラーなし', !errors.length, errors.join(' | '));
  await ctx.close();
}

/* 不正な下書き */
current = 'robust';
if (only !== 'library') {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto(origin + '/costume-builder/');
  await page.evaluate(() => localStorage.setItem('costumeBuilder.v1.draft', '{"format":"costume-builder.outfit","garments":"broken"}'));
  await page.reload();
  await page.waitForFunction(() => window.costumeBuilder);
  const banner = await page.locator('#banner').textContent();
  check('壊れた下書きは読み込まず案内する', /読み込めなかった/.test(banner), banner);
  check('壊れた下書きは控えに残す', await page.evaluate(() => !!localStorage.getItem('costumeBuilder.v1.draft.unreadable')));
  await ctx.close();
}

/* ライブラリの保存先（IndexedDB）：読み書き・再読み込み・容量不足・一括確定・別タブへの通知・ほかのDBへの非干渉 */
current = 'library-idb';
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(origin + '/costume-builder/');
  await page.waitForFunction(() => window.costumeBuilder);
  const LIB = '/costume-builder/src/library/index.js';
  const FIX = '/costume-builder/tests/unit/library-fixtures.mjs';
  /* ほかの工房のデータ（同じorigin）を用意しておく */
  await page.evaluate(async () => {
    const seed = (name) => new Promise((res, rej) => {
      const r = indexedDB.open(name, 1);
      r.onupgradeneeded = () => r.result.createObjectStore('s');
      r.onsuccess = () => { const db = r.result; const tx = db.transaction('s', 'readwrite'); tx.objectStore('s').put({ v: name + ':保存データ' }, 'k'); tx.oncomplete = () => { db.close(); res(); }; tx.onerror = () => rej(tx.error); };
      r.onerror = () => rej(r.error);
    });
    await seed('cpw.otherWorkshop'); await seed('keyval-store');
    localStorage.setItem('cpw:library:v1', '[{"id":"keep"}]');
  });
  const lsBefore = await storageDump(page);

  const created = await page.evaluate(async ({ LIB, FIX }) => {
    const L = await import(LIB); const F = await import(FIX);
    const lib = await L.openLibrary();
    const es = F.allKinds('2026-12-08T00:00:00.000Z');
    const results = [];
    for (const e of es) results.push((await lib.repo.create(e)).ok);
    await lib.repo.trash(es[1].id);
    await lib.repo.markBackedUp('2026-12-08T10:00:00.000Z');
    await lib.repo.updateInfo(es[0].id, { tags: ['冬服'] });
    const list = await lib.repo.list({ trash: 'include' });
    lib.repo.close();
    return { backend: lib.backend, results, ids: es.map((e) => e.id), snapshot: JSON.stringify(list) };
  }, { LIB, FIX });
  check('IndexedDB 版で開く', created.backend === 'indexeddb', created.backend);
  check('5種類の保存品を書き込める', created.results.every(Boolean), JSON.stringify(created.results));

  await page.reload();
  await page.waitForFunction(() => window.costumeBuilder);
  const reread = await page.evaluate(async ({ LIB }) => {
    const L = await import(LIB);
    const lib = await L.openLibrary();
    const r = { snapshot: JSON.stringify(await lib.repo.list({ trash: 'include' })), trashed: (await lib.repo.list({ trash: 'only' })).length,
      normal: (await lib.repo.list()).length, status: await lib.repo.backupStatus(), usage: await lib.repo.usage() };
    lib.repo.close();
    return r;
  }, { LIB });
  check('再読み込み後も同じ保存品を読める（ゴミ箱の状態を含む）', reread.snapshot === created.snapshot);
  check('ゴミ箱の中身は通常の一覧に出ない', reread.trashed === 1 && reread.normal === created.ids.length - 1, JSON.stringify(reread));
  check('バックアップ後の変更を記録している', reread.status.lastBackupAt === '2026-12-08T10:00:00.000Z' && reread.status.changedSinceBackup === true, JSON.stringify(reread.status));
  check('自前のデータ量を数える', reread.usage.bytes > 1000 && reread.usage.count === created.ids.length - 1, JSON.stringify(reread.usage));

  /* 一括確定：衝突が1件でもあれば何も書かない */
  const batch = await page.evaluate(async ({ LIB, FIX, ids }) => {
    const L = await import(LIB); const F = await import(FIX);
    const lib = await L.openLibrary();
    const fresh = F.partEntry('2026-12-08T00:00:00.000Z');
    const existing = await lib.repo.get(ids[5]);
    const clash = await lib.repo.writeBatch({ add: [fresh, existing] });
    const after = await lib.repo.get(fresh.id);
    const dup = await lib.repo.create(existing);
    lib.repo.close();
    return { clash: clash.reason, after, dup: dup.reason };
  }, { LIB, FIX, ids: created.ids });
  check('一括の書き込みは衝突があれば全体を取り消す', batch.clash === 'conflict' && batch.after === null, JSON.stringify(batch));
  check('同じIDの作成は上書きしない', batch.dup === 'conflict', batch.dup);

  /* 別のタブへの通知 */
  const page2 = await ctx.newPage();
  await page2.goto(origin + '/costume-builder/');
  await page2.waitForFunction(() => window.costumeBuilder);
  await page2.evaluate(async ({ LIB }) => {
    const L = await import(LIB);
    window.__lib2 = await L.openLibrary(); window.__events2 = [];
    window.__lib2.repo.subscribe((ev) => window.__events2.push(ev.type));
  }, { LIB });
  await page.evaluate(async ({ LIB, ids }) => {
    const L = await import(LIB); const lib = await L.openLibrary();
    await lib.repo.restore(ids[1]); lib.repo.close();
  }, { LIB, ids: created.ids });
  const remote = await page2.waitForFunction(() => window.__events2.includes('remote'), null, { timeout: 3000 }).then(() => true, () => false);
  check('別のタブの変更を通知で受け取る', remote);
  const seen2 = await page2.evaluate(async (id) => !!(await window.__lib2.repo.get(id)) && (await window.__lib2.repo.get(id)).trashedAt === null, created.ids[1]);
  check('別のタブで復元した保存品を読める', seen2);
  await page2.evaluate(() => window.__lib2.repo.close());
  await page2.close();

  /* ほかのデータベース・保存領域に触れていない */
  const after = await page.evaluate(async () => {
    const names = (await indexedDB.databases()).map((d) => d.name).sort();
    const readSeed = (name) => new Promise((res) => {
      const r = indexedDB.open(name);
      r.onsuccess = () => { const db = r.result; const g = db.transaction('s').objectStore('s').get('k'); g.onsuccess = () => { db.close(); res(g.result && g.result.v); }; };
      r.onerror = () => res(null);
    });
    return { names, other: await readSeed('cpw.otherWorkshop'), kv: await readSeed('keyval-store') };
  });
  check('IndexedDB は costumeBuilder.library だけを作る', JSON.stringify(after.names) === JSON.stringify(['costumeBuilder.library', 'cpw.otherWorkshop', 'keyval-store']), after.names.join(','));
  check('ほかの工房の IndexedDB の中身が変わらない', after.other === 'cpw.otherWorkshop:保存データ' && after.kv === 'keyval-store:保存データ', JSON.stringify(after));
  const lsAfter = await storageDump(page);
  const foreign = (d) => JSON.stringify(Object.entries(d.local).filter(([key]) => !key.startsWith('costumeBuilder.')).sort());
  check('ライブラリの操作で localStorage のほかのキーが変わらない', foreign(lsBefore) === foreign(lsAfter));
  check('ライブラリはライブラリ用の localStorage キーを作らない', !Object.keys(lsAfter.local).some((key) => /library/i.test(key) && key.startsWith('costumeBuilder.')));
  check('ページのエラーなし', !errors.length, errors.join(' | '));
  await ctx.close();
}

/* 容量不足：origin の上限を小さくして実際に QuotaExceededError を起こす。
 * Chrome は保存領域を最初に使う時点の上限を使い続けるので、新しいコンテキストで、IndexedDB を使う前に上限を与える */
current = 'library-quota';
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto(origin + '/costume-builder/');
  await page.waitForFunction(() => window.costumeBuilder);
  let cdpOk = true;
  try { const cdp = await ctx.newCDPSession(page); await cdp.send('Storage.overrideQuotaForOrigin', { origin, quotaSize: 120000 }); }
  catch (e) { cdpOk = false; check('容量の上書き（CDP）が使える', false, e.message); }
  if (cdpOk) {
    const quota = await page.evaluate(async ({ LIB, FIX }) => {
      const L = await import(LIB); const F = await import(FIX);
      const lib = await L.openLibrary();
      const small = await lib.repo.create(F.partEntry('2026-12-08T00:00:00.000Z'));
      const big = F.paletteEntry('2026-12-08T00:00:00.000Z');
      const rnd = () => Array.from(crypto.getRandomValues(new Uint32Array(1500)), (n) => n.toString(36).padStart(7, '0').slice(0, 7)).join('').slice(0, 10000);
      big.ext = { chunks: Array.from({ length: 7 }, rnd) }; // 圧縮で縮まないよう乱数の文字列（約70KB）
      const before = (await lib.repo.backupStatus()).revision;
      const events = [];
      lib.repo.subscribe((ev) => events.push(ev.type));
      const r = await lib.repo.create(big);
      const stored = await lib.repo.get(big.id);
      const after = (await lib.repo.backupStatus()).revision;
      const count = (await lib.repo.list()).length;
      lib.repo.close();
      return { backend: lib.backend, small: small.ok, ok: r.ok, reason: r.reason, msg: r.messageJa, stored, before, after, events, count };
    }, { LIB: '/costume-builder/src/library/index.js', FIX: '/costume-builder/tests/unit/library-fixtures.mjs' });
    const brief = JSON.stringify({ ...quota, stored: quota.stored && quota.stored.id }).slice(0, 400);
    check('上限の内側の保存はできる（IndexedDB 版）', quota.backend === 'indexeddb' && quota.small, brief);
    check('容量不足を quota として返し、文言でJSONの控えを勧める', quota.ok === false && quota.reason === 'quota' && /JSON/.test(quota.msg), brief);
    check('容量不足のとき何も書かず、変更として数えず、通知もしない', quota.stored === null && quota.before === quota.after && !quota.events.length && quota.count === 1, brief);
  }
  await ctx.close();
}

await browser.close();
server.close();
const failed = results.filter((r) => !r.ok);
mkdirSync(resolve(root, 'test-results'), { recursive: true });
writeFileSync(resolve(root, 'test-results/browser.json'), JSON.stringify({ engine: engine.name(), total: results.length, failed: failed.length, results }, null, 1));
console.log(`${results.length - failed.length} / ${results.length} passed (${engine.name()})`);
process.exitCode = failed.length ? 1 : 0;
