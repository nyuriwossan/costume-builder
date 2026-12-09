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
import { execFileSync } from 'node:child_process';
import { runLibraryChecks } from './library-checks.mjs';
import { runLibraryUiChecks } from './library-ui-checks.mjs';

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const shots = opt('--shots');
const legacyDir = opt('--legacy');
const only = opt('--only'); // 'library'（ライブラリ全体）／'library-ui'（画面だけ）に絞って実行する（開発中の確認用）
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
if (shots) mkdirSync(shots, { recursive: true });
// 検証版（別の名前空間）を作り、本番と同じ origin の /costume-builder-staging/ に置く（保存領域が重ならないことの検証用）
const stagingDir = resolve(root, 'test-results/staging-site');
execFileSync(process.execPath, [resolve(root, 'tools/build-site.mjs'), '--edition', 'staging', '--out', stagingDir], { stdio: 'ignore' });
const { server, origin } = await serve({ root, legacyDir, extra: [['/costume-builder-staging/', stagingDir]] });
const engine = process.env.CB_ENGINE === 'webkit' ? webkit : chromium;
const browser = await engine.launch(opt('--browser') || process.env.CB_BROWSER ? { executablePath: opt('--browser') || process.env.CB_BROWSER } : {});
/* テスト中に出たすべての通知（トースト）の文を集め、最後に文型を検査する。
 * 通知は「操作の名前＋しました」で作るので、名前が動詞で終わると「開くしました」のような誤りになる（2026-12-09 に実例） */
const toasts = new Set();
{
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (o) => {
    const c = await newContext(o);
    await c.exposeBinding('__cbToast', (_src, text) => { if (text) toasts.add(text); });
    await c.addInitScript(() => {
      const watch = () => {
        const el = document.getElementById('toast');
        if (!el) { requestAnimationFrame(watch); return; }
        new MutationObserver(() => { const t = el.querySelector('span'); if (t && window.__cbToast) window.__cbToast(t.textContent); }).observe(el, { childList: true, subtree: true });
      };
      document.addEventListener('DOMContentLoaded', watch);
    });
    return c;
  };
}
const results = [];
let current = '';
const notes = [];
/** 合否ではない観測（環境で結果が変わる大きさの検証など）。test-results と標準出力に残す */
function note(text) { notes.push(`[${current}] ${text}`); console.log('ℹ ' + notes.at(-1)); }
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
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const stray = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if (/^(null|undefined)$/.test(n.data.trim())) stray.push(n.parentElement ? n.parentElement.id || n.parentElement.className : '?');
    const toast = document.querySelector('#toast.is-shown');
    const toastH = toast ? Math.round(toast.getBoundingClientRect().height) : 0;
    return { over, small, outside, stray, toastH, vh: window.innerHeight, sw: document.documentElement.scrollWidth, vw };
  });
  check(`${label}：通知が画面を覆わない`, r.toastH <= Math.max(160, r.vh * 0.3), `通知の高さ ${r.toastH}px`);
  check(`${label}：「null」「undefined」の文字が出ていない`, !r.stray.length, r.stray.join(', '));
  check(`${label}：横スクロールなし`, !r.over, `scrollWidth ${r.sw} > ${r.vw}`);
  check(`${label}：操作対象が44px以上`, !r.small.length, r.small.join(', '));
  check(`${label}：画面外にはみ出す操作対象なし`, !r.outside.length, r.outside.join(', '));
}
const snap = (page) => page.evaluate(() => JSON.stringify(window.costumeBuilder.store.get()));
const k = (page, key) => page.locator(`[data-k="${key}"]`).first();
/* 押す。失敗したときは、どの段階のどの操作で、要素がどう動いていたかを記録して止める
 * （2026-12-08 に一度だけ「element is not stable」の待ち時間切れが起きた。再発時に原因を絞るための記録） */
const click = async (page, key) => {
  const l = k(page, key);
  try { await l.scrollIntoViewIfNeeded(); await l.click(); }
  catch (e) {
    const diag = await page.evaluate(async (key) => {
      const el = document.querySelector(`[data-k="${CSS.escape(key)}"]`);
      const box = () => { const r = el && el.getBoundingClientRect(); return r ? [r.x, r.y, r.width, r.height].map(Math.round) : null; };
      const a = box(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const b = box();
      return { exists: !!el, connected: !!(el && el.isConnected), boxes: [a, b], animations: document.getAnimations().map((x) => x.animationName || x.constructor.name),
        route: window.costumeBuilder && window.costumeBuilder.ui.route, editor: !!(window.costumeBuilder && window.costumeBuilder.ui.editor),
        toast: !!document.querySelector('#toast.is-shown'), scrollY: window.scrollY, vvh: document.documentElement.style.getPropertyValue('--vvh') };
    }, key).catch((x) => ({ diagError: String(x) }));
    mkdirSync(resolve(root, 'test-results'), { recursive: true });
    writeFileSync(resolve(root, 'test-results/browser-click-failure.json'), JSON.stringify({ viewport: current, key, error: String(e.message).slice(0, 1500), diag, at: new Date().toISOString() }, null, 1));
    await page.screenshot({ path: resolve(root, `test-results/browser-click-failure-${current}.png`) }).catch(() => {});
    e.message = `[${current}] ${key} を押せませんでした（詳細は test-results/browser-click-failure.json）: ` + e.message;
    throw e;
  }
};
const shot = async (page, vp, name, full = false) => { if (shots) await page.screenshot({ path: `${shots}/${vp.name}-${name}.png`, fullPage: full }); };
const storageDump = (page) => page.evaluate(() => {
  const dump = (s) => Object.fromEntries(Array.from({ length: s.length }, (_, i) => s.key(i)).map((key) => [key, s.getItem(key)]));
  return { local: dump(localStorage), session: dump(sessionStorage) };
});

for (const vp of only ? [] : VIEWPORTS) {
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

  /* 出力補助（2026-12-09）：出力目的・表示の補助・追加位置・衣装だけコピー。設計データと保存品は変えない */
  {
    const before = await snap(page);
    const store0 = await storageDump(page);
    if (!vp.mobile) {
      // PC の右パネル：選択欄は出さず、出力目的の1行だけ
      check('出力補助：PCの右パネルに出力目的の1行', await k(page, 'pv:dsp:line:c').isVisible());
      check('出力補助：PCの右パネルに選択欄を出さない', (await page.locator('#side [data-k^="pv:purpose:"]').count()) === 0);
    }
    await click(page, 'dock:preview');
    const pre = () => page.locator('#main pre.output').first().textContent();
    const body = async (fmt, hexOn) => page.evaluate(([f, x]) => window.__cbBody(f, x), [fmt, hexOn]);
    await page.evaluate(async () => {
      const C = await import('./src/gen/compose.js');
      window.__cbBody = (f, x) => {
        const o = window.costumeBuilder.store.get();
        if (f === 'short') return C.short(o, { includeHex: x });
        if (f === 'markdown') return C.markdown(o, { includeHex: x });
        if (f === 'ja') return C.japaneseStructure(o);
        return C.detailedSentences(o, { includeHex: x }).sentences.join('\n');
      };
    });
    await click(page, 'pv:fmt:detailed'); await click(page, 'pv:hex:off');
    check('出力補助：初期は通常のイラスト', (await k(page, 'pv:purpose:normal').getAttribute('aria-pressed')) === 'true');
    check('出力補助：通常・補助なしでは従来の出力と完全一致', (await pre()) === EXPECTED, await pre());
    check('出力補助：通常・補助なしでは「衣装だけコピー」を出さない', (await page.locator('[data-k="pv:copybody"]').count()) === 0);
    await layout(page, '出力補助（通常）');
    // 全身表示
    await click(page, 'pv:purpose:fullbody');
    const fb = await pre();
    check('出力補助：全身表示は本体の後ろに改行で追加', fb.startsWith(EXPECTED + '\nFull-body view showing the entire outfit clearly'), fb);
    check('出力補助：追加部分を区別して表示', (await page.locator('#main pre.output .output-add').count()) === 1);
    // 表示の補助を開いて変更
    await click(page, 'pv:dsp:open');
    check('出力補助：全身表示では全身を外せない', await k(page, 'pv:dsp:full').isDisabled());
    check('出力補助：全身表示ではポーズの「指定しない」を選べない', await k(page, 'pv:dsp:pose:none').isDisabled());
    await click(page, 'pv:dsp:bg:white'); await click(page, 'pv:dsp:pose:natural'); await click(page, 'pv:dsp:center');
    const fb2 = await pre();
    check('出力補助：補助の変更が反映される', /standing upright in a relaxed natural pose with the arms at the sides, on a plain white background\.$/.test(fb2) && !/centered/.test(fb2), fb2);
    await click(page, 'pv:purpose:fullbody');
    check('出力補助：同じ目的を押してもリセットしない', (await pre()) === fb2, await pre());
    // 形式・HEX表示を変えても保持
    await click(page, 'pv:fmt:short'); await click(page, 'pv:hex:on');
    check('出力補助：形式・HEXを変えても目的を保持', (await k(page, 'pv:purpose:fullbody').getAttribute('aria-pressed')) === 'true' && (await k(page, 'pv:dsp:bg:white').getAttribute('aria-pressed')) === 'true');
    const sh = await pre(); const shBody = await body('short', true);
    check('出力補助：短縮版は本体の後ろにカンマで追加', sh === shBody + ', full body, uncropped, feet visible, outfit clearly visible, standing, relaxed natural pose, arms at sides, white background', sh);
    // 先頭に追加
    await click(page, 'pv:dsp:pos:start');
    const st = await pre();
    check('出力補助：先頭に追加（本体は変えない）', st === 'full body, uncropped, feet visible, outfit clearly visible, standing, relaxed natural pose, arms at sides, white background, ' + shBody, st);
    // コピー：表示と一致／衣装だけ
    if (engine === chromium) {
      await click(page, 'pv:copy'); await page.waitForTimeout(150);
      check('出力補助：コピー内容が表示と一致', (await page.evaluate(() => navigator.clipboard.readText())) === st);
      await click(page, 'pv:copybody'); await page.waitForTimeout(150);
      check('出力補助：衣装だけコピーは従来の本体と一致（先頭に追加でも）', (await page.evaluate(() => navigator.clipboard.readText())) === shBody);
    }
    // Markdown・日本語構造
    await click(page, 'pv:fmt:markdown');
    const md = await pre();
    check('出力補助：Markdownは見出し付きで先頭に', md.startsWith('## Presentation\n- Full-body view') && md.endsWith(await body('markdown', true)), md);
    await click(page, 'pv:fmt:ja');
    const ja = await pre();
    check('出力補助：日本語構造で設定内容を確認できる', ja.startsWith('表示用の追加\n　出力目的：全身表示') && ja.includes('追加位置：先頭に追加（構図優先）') && ja.endsWith(await body('ja', false)), ja);
    // 三面図：目的の切り替えで初期値へ。追加位置は保つ
    await click(page, 'pv:fmt:detailed'); await click(page, 'pv:hex:off');
    await click(page, 'pv:purpose:sheet');
    check('出力補助：三面図の初期値（白・腕を少し開く・全身）', (await k(page, 'pv:dsp:bg:white').getAttribute('aria-pressed')) === 'true'
      && (await k(page, 'pv:dsp:pose:open').getAttribute('aria-pressed')) === 'true' && (await k(page, 'pv:dsp:full').getAttribute('aria-pressed')) === 'true');
    check('出力補助：三面図では中央配置・背景なしを選べない', (await k(page, 'pv:dsp:center').isDisabled()) && (await k(page, 'pv:dsp:bg:none').isDisabled()));
    const sh3 = await pre();
    check('出力補助：三面図（先頭）', sh3.startsWith('Outfit reference sheet, a character turnaround with three views side by side in a single image') && sh3.endsWith('\n' + EXPECTED), sh3);
    check('出力補助：三面図の案内（横長の比率・再現性）', /横長（4:3・16:9 など）がおすすめ/.test(await page.locator('#main .purpose-notes').textContent()) && /正確に再現されないことがあります/.test(await page.locator('#main .purpose-notes').textContent()));
    await layout(page, '出力補助（三面図・補助を開いた状態）');
    await shot(page, vp, '06b-preview-sheet', true);
    // 再読み込み後も保持
    await page.reload(); await page.waitForSelector('[data-k="dock:preview"]'); await click(page, 'dock:preview');
    check('出力補助：再読み込み後も目的と追加位置を保持', (await k(page, 'pv:purpose:sheet').getAttribute('aria-pressed')) === 'true' && (await pre()).startsWith('Outfit reference sheet'));
    // 立ち絵の案内
    await click(page, 'pv:purpose:tachie');
    check('出力補助：立ち絵は透明背景を約束しない', /透明な背景の画像にはなりません/.test(await page.locator('#main .purpose-notes').textContent()) && !/transparent/i.test(await pre()));
    // 設計データ・保存品は変わらない（保存されるのは表示設定だけ）
    check('出力補助：設計データが変わらない', (await snap(page)) === before);
    const store1 = await storageDump(page);
    const changed = Object.keys({ ...store0.local, ...store1.local }).filter((key) => store0.local[key] !== store1.local[key]);
    check('出力補助：変わった保存項目は表示設定だけ', changed.every((key) => key === 'costumeBuilder.v1.prefs'), changed.join(', '));
    const prefs = JSON.parse(store1.local['costumeBuilder.v1.prefs'] || '{}');
    check('出力補助：表示設定に目的を記憶', prefs.display && prefs.display.purpose === 'tachie' && prefs.display.position === 'start', JSON.stringify(prefs));
    // 元に戻す（以降のテストは通常・末尾で行う）
    await click(page, 'pv:purpose:normal'); await click(page, 'pv:dsp:pos:end'); await click(page, 'pv:dsp:open');
    check('出力補助：通常に戻すと従来の出力', (await pre()) === EXPECTED, await pre());
    await click(page, 'pv:back');
  }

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
  /* ナースキャップ（2026-12-09）：十字は選んだときだけ。十字の色に赤系を出さない・設定させない。確認後に外して元に戻す */
  {
    const before = await snap(page);
    await addAcc('ナース', 'acc:item:cb_acc_nursecap:cb_ncap_classic');
    check('ナースキャップ：十字を選ぶまで十字の色の欄を出さない', (await page.locator('[data-k^="ac2:"]').count()) === 0);
    await click(page, 'acc:mark:cb_ncap_cross');
    await click(page, 'ac2:mode:custom');
    check('ナースキャップ：十字の色に赤・ピンクの系統を出さない', (await page.locator('[data-k="ac2:fam:red"], [data-k="ac2:fam:pink"]').count()) === 0);
    await click(page, 'ac2:fam:gem');
    check('ナースキャップ：赤い宝石色を出さない', (await page.locator('[data-k="ac2:c:ruby_red"]').count()) === 0 && (await page.locator('[data-k^="ac2:c:"]').count()) > 0);
    await click(page, 'ac2:hexopen'); await k(page, 'ac2:hex').fill('#e00000'); await click(page, 'ac2:hexset');
    check('ナースキャップ：赤いHEXは設定させない', /赤系の色は選べません/.test(await page.locator('#side .field-error').first().textContent()));
    await click(page, 'ac2:fam:blue'); await click(page, 'ac2:c:royal_blue');
    await layout(page, 'ナースキャップの編集');
    await click(page, 'ed:commit');
    const cap = await page.evaluate(() => window.costumeBuilder.store.get().accessories.find((a) => a.category === 'cb_acc_nursecap'));
    check('ナースキャップ：十字の色を保存', cap && cap.values.mark === 'cb_ncap_cross' && cap.color2 && cap.color2.colorId === 'royal_blue' && !cap.color2.hex, JSON.stringify(cap));
    await click(page, 'acc:' + cap.iid); await click(page, 'ed:remove');
    const strip = (j) => { const x = JSON.parse(j); delete x.updatedAt; return JSON.stringify(x); };
    const after = await snap(page);
    check('ナースキャップ：外すと設計が元に戻る（更新日時を除く）', strip(after) === strip(before), after.slice(0, 400));
  }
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
if (!only) {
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

/* ライブラリの画面と入口（3a-4・3a-5）。tests/browser/library-ui-checks.mjs */
await runLibraryUiChecks({ browser, origin, check, setCurrent: (name) => { current = name; }, layout,
  shots: (page, name) => (shots ? page.screenshot({ path: `${shots}/${name}.png` }) : null),
  viewports: VIEWPORTS.filter((v) => v.name === '375' || v.name === '1280') });

/* ライブラリ（保存基盤・時間切れ・大きさ・一時保存の表示）。tests/browser/library-checks.mjs */
if (only !== 'library-ui') await runLibraryChecks({ browser, origin, check, setCurrent: (name) => { current = name; }, note, layout, shots: (page, name) => (shots ? page.screenshot({ path: `${shots}/${name}.png` }) : null) });

current = 'toast-wording';
{
  // 「しました」の直前がひらがなの通知は、動詞に「しました」を付けた誤り（例：開くしました・取り付けしました）
  const bad = [...toasts].filter((t) => /[ぁ-ゖ]しました/.test(t));
  check(`通知の文型（${toasts.size}種類の通知を検査）：動詞＋「しました」になっていない`, toasts.size > 20 && !bad.length, bad.join(' / '));
  const nested = [...toasts].filter((t) => /「[^」]*「/.test(t));
  check('通知のかぎかっこが入れ子になっていない（中は『』）', !nested.length, nested.join(' / '));
}

await browser.close();
server.close();
const failed = results.filter((r) => !r.ok);
mkdirSync(resolve(root, 'test-results'), { recursive: true });
writeFileSync(resolve(root, 'test-results/browser.json'), JSON.stringify({ engine: engine.name(), total: results.length, failed: failed.length, notes, results }, null, 1));
console.log(`${results.length - failed.length} / ${results.length} passed (${engine.name()})`);
process.exitCode = failed.length ? 1 : 0;
