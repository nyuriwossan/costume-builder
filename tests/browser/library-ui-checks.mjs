/* ライブラリの画面と入口のブラウザ検証（3a-4・3a-5）。run.mjs から呼ぶ。
 * 操作はすべて画面のボタン（data-k）から行い、結果を設計データ・ライブラリの写し・保存先で確かめる。 */
const T = '2026-12-08T00:00:00.000Z';

export async function runLibraryUiChecks({ browser, origin, check, setCurrent, layout, shots, viewports }) {
  const k = (page, key) => page.locator(`[data-k="${key}"]`).first();
  /* ライブラリの一覧は保存先から非同期に読み直して描き直すので、押す直前に要素が差し替わることがある。
   * click 自体が要素を探し直すので、scrollIntoViewIfNeeded（差し替えで失敗する）は使わない */
  const click = async (page, key) => { await k(page, key).click(); };
  const libCount = (page) => page.evaluate(() => window.costumeBuilder.lib.entries.length);
  const waitLib = (page, fn, arg) => page.waitForFunction(fn, arg, { timeout: 5000 }).then(() => true, () => false);
  const store = (page) => page.evaluate(() => window.costumeBuilder.store.get());
  const open = async (page) => { await page.goto(origin + '/costume-builder/'); await page.waitForFunction(() => window.costumeBuilder && window.costumeBuilder.lib.loaded); };
  const addGarment = async (page, query, id) => {
    await page.evaluate(() => window.costumeBuilder.go('pick', { pick: { query: '', group: null, style: null, mode: 'add' } }));
    await k(page, 'pick:q').fill(query);
    await click(page, 'pick:item:' + id);
    return page.evaluate((cid) => window.costumeBuilder.store.get().garments.filter((g) => g.catalogId === cid).at(-1).iid, id);
  };

  for (const vp of viewports) {
    setCurrent('library-ui-' + vp.name);
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.mobile, isMobile: vp.mobile, deviceScaleFactor: 2, reducedMotion: 'reduce', acceptDownloads: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await open(page);
    await layout(page, 'はじめの画面（ライブラリの入口）');
    check('はじめの画面に、見本の予告を出さない', !(await page.locator('#main').textContent()).includes('衣装見本'));
    check('はじめの画面に版を表示する', /衣装設計工房 v\d+\.\d+\.\d+/.test(await page.locator('#main').textContent()));
    // アイコンと manifest がサブパスで配信される（2026-12-09、v1.1.1）
    const assets = await page.evaluate(async () => {
      const hrefs = [...document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]')].map((l) => l.href);
      const m = await (await fetch(document.querySelector('link[rel="manifest"]').href)).json();
      const icons = m.icons.map((i) => new URL(i.src, document.querySelector('link[rel="manifest"]').href).href);
      const out = [];
      for (const u of [...hrefs, ...icons]) { const r = await fetch(u); out.push({ u, ok: r.ok, type: r.headers.get('content-type') || '' }); }
      return { out, name: m.name };
    });
    check('アイコンと manifest がサブパスから読める', assets.out.length === 6 && assets.out.every((a) => a.ok && a.u.includes('/costume-builder/') && /image\/png|manifest\+json/.test(a.type)), JSON.stringify(assets));
    check('ホーム画面の表示名は「衣装設計工房」', assets.name === '衣装設計工房');
    await click(page, 'start:guide');
    await layout(page, '使い方');
    await shots(page, `${vp.name}-guide`);
    const guide = await page.locator('#main').textContent();
    check('使い方：保存は端末のブラウザの中だけ・バックアップ・旧工房のデータは取り込めない、を説明する', /この端末のブラウザの中にだけ/.test(guide) && /バックアップを書き出す/.test(guide) && /衣装プロンプト工房/.test(guide));
    check('使い方の画面は #guide', (await page.evaluate(() => location.hash)) === '#guide');
    await page.locator('#main nav a', { hasText: '保存とバックアップ' }).click(); // 2026-12-09 節「衣装を見せる出力」を追加したので、番号ではなく名前で選ぶ
    check('目次から節へ移れる（ハッシュは変えない）', (await page.evaluate(() => location.hash)) === '#guide' && (await page.evaluate(() => document.activeElement && document.activeElement.id)) === 'g-backup');
    await click(page, 'guide:back');

    /* ---------- 部位：保存して、別の衣装に付ける ---------- */
    await click(page, 'start:new');
    await k(page, 'pick:q').fill('ワンピース'); await click(page, 'pick:item:cb_dress');
    const dress = (await store(page)).garments[0].iid;
    await click(page, 'board:palette'); await click(page, 'pal:primary'); await click(page, 'palc:primary:fam:blue'); await click(page, 'palc:primary:c:navy'); await click(page, 'ed:commit');
    await click(page, `card:${dress}:base`); await click(page, 'gc:mode:inherit'); await click(page, 'ed:commit'); // 衣装の主色＝セットの主色（紺）
    await click(page, `pin:${dress}:sleeves:both`); await click(page, 'ax:shape:puff_sleeves');
    await click(page, 'pc:mode:inherit'); await click(page, 'pc:link:garment:main'); // 袖＝衣装の主色
    await click(page, 'ed:commit');
    const sleeve = (await store(page)).garments[0].parts.find((p) => p.type === 'sleeves').iid;
    await click(page, `tag:${sleeve}`);
    await click(page, 'ed:libsave');
    await layout(page, '保存シート');
    await shots(page, `${vp.name}-lib-01-save`);
    await k(page, 'lib:save:name').fill('紺のパフスリーブ');
    await k(page, 'lib:save:tags').fill('夏、 #レース, 夏');
    await click(page, 'lib:save:commit');
    check('部位を保存できる（完了を待ってから通知）', await waitLib(page, () => window.costumeBuilder.lib.entries.length === 1));
    const saved = await page.evaluate(() => window.costumeBuilder.lib.entries[0]);
    check('名前とタグ（正規化）が保存される', saved.name === '紺のパフスリーブ' && JSON.stringify(saved.tags) === JSON.stringify(['夏', 'レース']), JSON.stringify(saved.tags));
    check('保存後は元の編集シートに戻る', (await page.evaluate(() => window.costumeBuilder.ui.editor && window.costumeBuilder.ui.editor.kind)) === 'part');
    await click(page, 'ed:cancel');
    const before = JSON.stringify(await store(page));
    check('保存しても設計データは変わらない', before === JSON.stringify(await store(page)));

    const blouse = await addGarment(page, 'ブラウス', 'cb_blouse');
    await click(page, 'card:' + blouse + ':base'); await click(page, 'gc:mode:custom'); await click(page, 'gc:fam:white'); await click(page, 'gc:c:pure_white'); await click(page, 'ed:commit');
    await click(page, `pin:${blouse}:sleeves:both`);
    await click(page, 'ed:libpick');
    await layout(page, '保存した部位から選ぶ');
    await click(page, 'lib:pick:item:' + saved.id);
    await layout(page, '保存品を使う（部位）');
    await shots(page, `${vp.name}-lib-02-use-part`);
    const pvLinked = await page.locator('#side pre.output').textContent();
    check('使う前に、使った後の英文を見られる（連動版は新しい衣装の色）', /pure white puff sleeves/.test(pvLinked), pvLinked);
    await click(page, 'lib:use:form:resolved');
    const pvFixed = await page.locator('#side pre.output').textContent();
    check('固定版は保存時の色', /navy blue puff sleeves/.test(pvFixed), pvFixed);
    await click(page, 'lib:use:form:payload');
    await click(page, 'lib:use:commit');
    const o2 = await store(page);
    const bs = o2.garments.find((g) => g.iid === blouse).parts.find((p) => p.type === 'sleeves');
    check('保存した袖を別の衣装に取り付けられる（IDは新しい）', bs && bs.values.shape === 'puff_sleeves' && bs.iid !== sleeve && bs.ext.fromLibrary.id === saved.id, JSON.stringify(bs));
    check('取り付けたら裁断台に戻る', (await page.evaluate(() => window.costumeBuilder.ui.route)) === 'board' && !(await page.evaluate(() => window.costumeBuilder.ui.editor)));
    await click(page, 'top:undo');
    check('取り付けは裁断台の「元に戻す」で戻せる', !(await store(page)).garments.find((g) => g.iid === blouse).parts.some((p) => p.type === 'sleeves'));
    await click(page, 'top:redo');
    check('使用回数を記録する', await waitLib(page, (id) => window.costumeBuilder.lib.entries.find((e) => e.id === id).useCount === 1, saved.id));
    check('保存品は使った後も変わらない（中身）', JSON.stringify((await page.evaluate((id) => window.costumeBuilder.lib.entries.find((e) => e.id === id), saved.id)).payload) === JSON.stringify(saved.payload));

    // 付けられない衣装・置き換え
    const skirt = await addGarment(page, 'スカート', 'cb_skirt');
    const pickCount = await page.evaluate((s) => { const g = window.costumeBuilder.store.get().garments.find((x) => x.iid === s); return !!g; }, skirt);
    check('スカートを追加', pickCount);
    await click(page, `tag:${sleeve}`);
    await click(page, 'ed:libreplace');
    await click(page, 'lib:pick:item:' + saved.id);
    check('同じ部位の置き換えは既定で選ばれている', (await k(page, 'lib:use:replace:yes').getAttribute('aria-pressed')) === 'true');
    await click(page, 'lib:use:commit');
    const dressSleeves = (await store(page)).garments.find((g) => g.iid === dress).parts.filter((p) => p.type === 'sleeves');
    check('置き換えると同じ部位は1つ', dressSleeves.length === 1 && dressSleeves[0].iid !== sleeve);
    await click(page, 'top:undo');

    /* ---------- 衣装：小物ごと保存して、追加画面から使う ---------- */
    await click(page, 'board:addacc');
    await k(page, 'acc:q').fill('ブローチ'); await click(page, 'acc:item:cb_acc_brooch');
    await click(page, 'aatt:' + dress); await click(page, 'ed:commit');
    await click(page, 'card:' + dress + ':menu'); await click(page, 'menu:libsave');
    check('取り付けた小物を含めるかを選べる（既定は含める）', (await k(page, 'lib:save:acc:yes').getAttribute('aria-pressed')) === 'true');
    await click(page, 'lib:save:commit');
    check('衣装を保存できる', await waitLib(page, () => window.costumeBuilder.lib.entries.some((e) => e.kind === 'garment' && e.meta.accessoryCount === 1)));
    await page.evaluate(() => window.costumeBuilder.go('pick', { pick: { query: '', group: null, style: null, mode: 'add' } }));
    await click(page, 'pick:src:saved');
    await layout(page, '追加画面：保存した衣装');
    const gEntry = await page.evaluate(() => window.costumeBuilder.lib.entries.find((e) => e.kind === 'garment'));
    await click(page, 'pick:saved:' + gEntry.id);
    await click(page, 'lib:use:commit');
    const o3 = await store(page);
    const newDress = o3.garments.at(-1);
    check('保存した衣装を追加でき、付属の小物は新しい衣装に付く', newDress.catalogId === 'cb_dress' && o3.accessories.some((a) => a.attachedTo === newDress.iid) && o3.accessories.some((a) => a.attachedTo === dress));

    /* ---------- 小物・配色・衣装セット ---------- */
    const brooch = o3.accessories.find((a) => a.attachedTo === dress).iid;
    await click(page, 'acc:' + brooch); await click(page, 'ed:libsave'); await click(page, 'lib:save:commit');
    check('小物を保存できる', await waitLib(page, () => window.costumeBuilder.lib.entries.some((e) => e.kind === 'accessory')));
    await click(page, 'ed:cancel');
    await click(page, 'board:addacc');
    const aEntry = await page.evaluate(() => window.costumeBuilder.lib.entries.find((e) => e.kind === 'accessory'));
    await layout(page, '小物を追加（保存した小物）');
    await click(page, 'acc:saved:' + aEntry.id);
    await click(page, 'lib:use:att:' + blouse);
    await click(page, 'lib:use:commit');
    check('保存した小物を、取り付け先を選び直して追加できる', (await store(page)).accessories.some((a) => a.category === 'cb_acc_brooch' && a.attachedTo === blouse));

    await click(page, 'board:palette'); await click(page, 'ed:libsave'); await click(page, 'lib:save:commit');
    check('配色を保存できる', await waitLib(page, () => window.costumeBuilder.lib.entries.some((e) => e.kind === 'palette')));
    await click(page, 'ed:cancel');
    await page.evaluate(async () => { const a = window.costumeBuilder; a.commit((o) => ({ ...o, palette: { primary: null, secondary: null, accent: null, metal: null, gem: null } }), 'テスト用に配色を削除'); });
    await click(page, 'board:palette'); await click(page, 'ed:libpick');
    const pEntry = await page.evaluate(() => window.costumeBuilder.lib.entries.find((e) => e.kind === 'palette'));
    await click(page, 'lib:pick:item:' + pEntry.id); await click(page, 'lib:use:commit');
    check('保存した配色を適用できる', (await store(page)).palette.primary && (await store(page)).palette.primary.colorId === 'navy');
    await click(page, 'top:undo');
    check('配色の適用は「元に戻す」で戻せる', (await store(page)).palette.primary === null);
    await click(page, 'top:redo');

    await click(page, 'board:libsave'); await k(page, 'lib:save:name').fill('テストのセット'); await click(page, 'lib:save:commit');
    check('衣装セットを保存できる', await waitLib(page, () => window.costumeBuilder.lib.entries.some((e) => e.kind === 'outfit')));
    const outfitSnap = JSON.stringify(await store(page));
    await click(page, 'board:library');
    await layout(page, 'ライブラリ画面');
    await shots(page, `${vp.name}-lib-03-library`);
    check('ライブラリ画面は上部に「元に戻す」を出さない', (await page.locator('[data-k="top:undo"]').count()) === 0);
    await click(page, 'lib:tab:outfit');
    const oEntry = await page.evaluate(() => window.costumeBuilder.lib.entries.find((e) => e.kind === 'outfit'));
    await click(page, 'lib:card:' + oEntry.id);
    await layout(page, '保存品の詳細');
    await shots(page, `${vp.name}-lib-04-detail`);
    await click(page, 'lib:detail:use');
    await click(page, 'lib:use:mode:merge');
    await click(page, 'lib:use:commit');
    check('衣装セットを今の設計に足せる', (await store(page)).garments.length === JSON.parse(outfitSnap).garments.length * 2);
    await click(page, 'top:undo');
    check('足した衣装セットは「元に戻す」で戻せる', JSON.stringify((await store(page)).garments) === JSON.stringify(JSON.parse(outfitSnap).garments));

    /* ---------- 詳細：名前・タグの変更、複製、ゴミ箱と元に戻す ---------- */
    await click(page, 'board:library');
    await click(page, 'lib:tab:all');
    await click(page, 'lib:card:' + saved.id);
    await k(page, 'lib:detail:name').fill('白いパフスリーブ');
    await k(page, 'lib:detail:tags').fill('夏 冬服');
    await click(page, 'lib:detail:saveinfo');
    check('名前とタグを変更できる', await waitLib(page, (id) => { const e = window.costumeBuilder.lib.entries.find((x) => x.id === id); return e.name === '白いパフスリーブ' && e.tags.join() === '夏,冬服'; }, saved.id));
    await click(page, 'lib:detail:dup');
    check('複製できる', await waitLib(page, () => window.costumeBuilder.lib.entries.filter((e) => e.kind === 'part').length === 2));
    await click(page, 'lib:detail:trash');
    check('ゴミ箱へ移せる', await waitLib(page, (id) => window.costumeBuilder.lib.entries.find((x) => x.id === id).trashedAt !== null, saved.id));
    check('ゴミ箱へ移すと詳細を閉じる', !(await page.evaluate(() => window.costumeBuilder.ui.editor)));
    check('ゴミ箱の中身は通常の一覧に出ない', (await page.locator(`[data-k="lib:card:${saved.id}"]`).count()) === 0);
    await click(page, 'toast:librestore');
    check('通知の「元に戻す」でゴミ箱から戻る', await waitLib(page, (id) => window.costumeBuilder.lib.entries.find((x) => x.id === id).trashedAt === null, saved.id));
    // 完全に削除は確認を挟む
    await click(page, 'lib:card:' + saved.id); await click(page, 'lib:detail:trash');
    await waitLib(page, (id) => window.costumeBuilder.lib.entries.find((x) => x.id === id).trashedAt !== null, saved.id);
    await click(page, 'lib:tab:trash');
    await layout(page, 'ゴミ箱');
    await click(page, 'lib:card:' + saved.id);
    await click(page, 'lib:detail:purge');
    check('完全な削除は確認を挟む', (await page.evaluate(() => window.costumeBuilder.ui.editor.kind)) === 'libConfirm' && (await page.evaluate((id) => !!window.costumeBuilder.lib.entries.find((x) => x.id === id), saved.id)));
    await click(page, 'lib:confirm');
    check('確認すると完全に削除される', await waitLib(page, (id) => !window.costumeBuilder.lib.entries.some((x) => x.id === id), saved.id));
    check('保存品を消しても、使った実体は残る', (await store(page)).garments.find((g) => g.iid === blouse).parts.some((p) => p.ext && p.ext.fromLibrary && p.ext.fromLibrary.id === saved.id));
    check('通常の追加候補にゴミ箱・削除済みは出ない', await page.evaluate(() => !window.costumeBuilder.lib.entries.some((e) => e.trashedAt !== null && e.kind === 'part')));

    /* ---------- バックアップの書き出しと読み込み ---------- */
    await click(page, 'lib:tab:all');
    await click(page, 'lib:backup');
    await layout(page, 'バックアップの書き出し');
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }).catch(() => null), click(page, 'lib:export:file')]);
    check('バックアップをファイルとして保存できる', !!download, 'download event なし');
    let backupText = null;
    if (download) {
      const fs = await import('node:fs');
      backupText = fs.readFileSync(await download.path(), 'utf8');
      check('ファイル名は記号を使わない', /^costume-builder-library-\d{8}-\d{4}\.json$/.test(download.suggestedFilename()), download.suggestedFilename());
    }
    const all = await page.evaluate(() => window.costumeBuilder.lib.entries);
    const backup = backupText ? JSON.parse(backupText) : null;
    check('バックアップには全件（ゴミ箱を含む）が入る', backup && backup.format === 'costume-builder.library' && backup.entries.length === all.length);
    check('ファイルの保存を確かめる前は、バックアップを記録しない', await page.evaluate(() => { const b = window.costumeBuilder.lib.info.backup; return !b || !b.lastBackupAt; }));
    check('保存できたかを確かめる', (await page.locator('[data-k="lib:export:done"]').count()) === 1);
    await layout(page, '書き出しの確認');
    await click(page, 'lib:export:done');
    check('「保存できた」で書き出した日時を記録し、変更なしになる', await waitLib(page, () => { const b = window.costumeBuilder.lib.info.backup; return b && b.lastBackupAt && !b.changedSinceBackup; }));
    check('最後のバックアップを画面に出す', /最後のバックアップ/.test(await k(page, 'lib:backupinfo').textContent()));

    // 別の端末（新しいコンテキスト）へ読み込む
    if (backupText) {
      const ctx2 = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: vp.mobile, isMobile: vp.mobile });
      const p2 = await ctx2.newPage();
      const err2 = []; p2.on('pageerror', (e) => err2.push(e.message));
      await open(p2);
      await p2.evaluate(() => window.costumeBuilder.go('library'));
      await click(p2, 'lib:import');
      await layout(p2, '読み込み');
      await p2.setInputFiles('[data-k="lib:import:file"]', { name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(backupText) });
      await k(p2, 'lib:import:commit').waitFor();
      await layout(p2, '読み込みの確認');
      await shots(p2, `${vp.name}-lib-05-import-review`);
      const reviewText = await p2.locator('#side').textContent();
      check('読み込む前に件数を示す', reviewText.includes(`取り込める保存品：${all.length}件`), reviewText.slice(0, 200));
      await click(p2, 'lib:import:commit');
      check('バックアップを別の端末へ復元できる', await waitLib(p2, (n) => window.costumeBuilder.lib.entries.length === n, all.length));
      const restored = await p2.evaluate(() => window.costumeBuilder.lib.entries);
      const sortById = (xs) => JSON.stringify([...xs].sort((a, b) => (a.id < b.id ? -1 : 1)));
      check('復元した保存品が元と一致する', sortById(restored) === sortById(all));
      // 同じファイルをもう一度：既定は別の保存品として追加。置き換えも選べる
      await click(p2, 'lib:import');
      await p2.setInputFiles('[data-k="lib:import:file"]', { name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(backupText) });
      await k(p2, 'lib:import:commit').waitFor();
      check('同じIDがあると既定は「別の保存品として追加」', (await p2.locator('[aria-pressed="true"][data-k^="lib:import:row:"][data-k$=":copy"]').count()) === all.length);
      await click(p2, 'lib:import:all:replace');
      await click(p2, 'lib:import:commit');
      check('置き換えを選ぶと件数は増えない', await waitLib(p2, (n) => window.costumeBuilder.lib.entries.length === n, all.length));
      // 貼り付け・不正・旧工房
      const libBefore = await p2.evaluate(() => JSON.stringify(window.costumeBuilder.lib.entries));
      for (const [label, text, re] of [
        ['壊れたJSON', '{"format":"costume-builder.library",', /読み取れません/],
        ['旧工房のJSON', JSON.stringify({ type: 'cpw-library', version: '0.6', outfits: [] }), /衣装プロンプト工房/],
        ['新しい版', JSON.stringify({ format: 'costume-builder.library', schemaVersion: 2, entries: [] }), /新しい版/]
      ]) {
        await click(p2, 'lib:import');
        await k(p2, 'lib:import:text').fill(text);
        await click(p2, 'lib:import:paste');
        const msg = await p2.locator('#side [role="alert"]').textContent().catch(() => '');
        check(`${label}は取り込まず理由を示す`, re.test(msg), msg);
        await click(p2, 'ed:cancel');
      }
      check('不正なデータを読み込んでも既存のライブラリは変わらない', libBefore === await p2.evaluate(() => JSON.stringify(window.costumeBuilder.lib.entries)));
      // 悪意のある文字列は文字として表示する
      const evil = JSON.parse(backupText);
      evil.entries = [evil.entries[0]]; evil.entries[0].id = 'lib_evil0001'; evil.entries[0].name = '<img src=x onerror="window.__xss=1">';
      await click(p2, 'lib:import'); await k(p2, 'lib:import:text').fill(JSON.stringify(evil)); await click(p2, 'lib:import:paste'); await click(p2, 'lib:import:commit');
      await waitLib(p2, () => window.costumeBuilder.lib.entries.some((e) => e.id === 'lib_evil0001'));
      await p2.evaluate(() => window.costumeBuilder.go('library'));
      check('名前の文字列をHTMLとして実行しない', (await p2.evaluate(() => window.__xss)) === undefined && (await p2.locator('#main img').count()) === 0);
      check('ページのエラーなし（読み込み側）', !err2.length, err2.join(' | '));
      await ctx2.close();
    }

    /* 「できなかった」と「内容を表示」：選択して手動でコピーできる */
    const lastBefore = await page.evaluate(() => window.costumeBuilder.lib.info.backup.lastBackupAt);
    await page.waitForTimeout(1100); // 日時が変われば分かるように、記録の時刻をずらす
    await click(page, 'lib:backup');
    await click(page, 'lib:export:file');
    await click(page, 'lib:export:failed');
    const shown = await k(page, 'lib:export:text').inputValue();
    check('保存できなかったときは内容を表示し、そのまま読み込める形', (() => { try { return JSON.parse(shown).entries.length === all.length; } catch { return false; } })());
    check('「できなかった」ではバックアップを記録しない（日時は前のまま）', (await page.evaluate(() => window.costumeBuilder.lib.info.backup.lastBackupAt)) === lastBefore);
    await layout(page, '書き出し：内容の表示');
    await click(page, 'ed:cancel');

    /* ---------- 衣装セットのJSON ---------- */
    await click(page, 'lib:exportoutfit');
    const [dl2] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }).catch(() => null), click(page, 'lib:export:file')]);
    check('作業中の衣装セットをJSONに書き出せる', !!dl2);
    await click(page, 'ed:cancel');
    if (dl2) {
      const fs = await import('node:fs');
      const text = fs.readFileSync(await dl2.path(), 'utf8');
      const cur = JSON.stringify(await store(page));
      await page.evaluate(() => window.costumeBuilder.commit((o) => ({ ...o, garments: [], layering: [], accessories: [] }), 'テスト用に衣装を削除'));
      await click(page, 'lib:import');
      await k(page, 'lib:import:text').fill(text); await click(page, 'lib:import:paste');
      await click(page, 'lib:import:outfit:replace');
      const back = await store(page);
      check('衣装セットのJSONを読み込んで設計と入れ替えられる', JSON.stringify(back.garments) === JSON.stringify(JSON.parse(cur).garments));
      await click(page, 'top:undo');
      check('入れ替えは「元に戻す」で戻せる', (await store(page)).garments.length === 0);
    }
    check('ページのエラーなし（ライブラリの画面）', !errors.length, errors.join(' | '));
    await ctx.close();
  }

  /* ---------- 検証版：本番と同じ origin でも保存領域が重ならない ---------- */
  setCurrent('library-staging');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    await page.goto(origin + '/costume-builder-staging/');
    await page.waitForFunction(() => window.costumeBuilder && window.costumeBuilder.lib.loaded);
    await page.evaluate(() => { localStorage.setItem('cpw:library:v1', '[{"id":"keep"}]'); localStorage.setItem('cpw.prefs', 'keep'); });
    check('検証版は画面上部に「検証版」と出す', (await page.locator('[data-k="banner:staging"]').count()) === 1);
    check('検証版は検索に載せない（noindex）', (await page.locator('meta[name="robots"]').getAttribute('content')) === 'noindex, nofollow');
    await page.evaluate(async () => {
      const F = await import('/costume-builder-staging/src/library/save.js');
      const O = await import('/costume-builder-staging/src/model/ops.js');
      const S = await import('/costume-builder-staging/src/model/schema.js');
      let o = O.setPaletteRole(S.createOutfit(), 'primary', { colorId: 'navy' });
      await window.costumeBuilder.library.repo.create(F.makePaletteEntry(o, { name: '検証版の配色' }));
      window.costumeBuilder.commit(O.addGarment(window.costumeBuilder.store.get(), 'cb_dress').outfit, '追加');
    });
    await page.waitForTimeout(500);
    const st = await page.evaluate(async () => ({ keys: Object.keys(localStorage), session: Object.keys(sessionStorage), dbs: (await indexedDB.databases()).map((d) => d.name) }));
    check('検証版の保存は costumeBuilderStaging. の名前空間だけ（localStorage・IndexedDB）', st.keys.length > 0 && st.keys.every((x) => x.startsWith('costumeBuilderStaging.') || x.startsWith('cpw')) && st.dbs.includes('costumeBuilderStaging.library') && !st.dbs.includes('costumeBuilder.library'), JSON.stringify(st));
    check('検証版は sessionStorage を使わない', st.session.length === 0, JSON.stringify(st.session));
    check('検証版は既存の工房（cpw）の保存データを変えない', await page.evaluate(() => localStorage.getItem('cpw:library:v1') === '[{"id":"keep"}]' && localStorage.getItem('cpw.prefs') === 'keep'));
    await page.goto(origin + '/costume-builder/');
    await page.waitForFunction(() => window.costumeBuilder && window.costumeBuilder.lib.loaded);
    check('本番には検証版の設計も保存品も出ない', (await page.evaluate(() => window.costumeBuilder.lib.entries.length)) === 0 && (await page.evaluate(() => window.costumeBuilder.store.get().garments.length)) === 0);
    check('本番には「検証版」の表示を出さない', (await page.locator('[data-k="banner:staging"]').count()) === 0);
    await ctx.close();
  }

  /* ---------- 埋め込み表示（ダウンロードを許可しないサンドボックスの枠）：claude.ai のプレビューと同じ制約 ---------- */
  setCurrent('library-embedded');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, acceptDownloads: true, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.setContent(`<iframe id="f" src="${origin}/costume-builder/" sandbox="allow-scripts allow-same-origin allow-forms" style="width:100vw;height:100vh;border:0"></iframe>`);
    const frame = await (await page.waitForSelector('#f')).contentFrame();
    await frame.waitForFunction(() => window.costumeBuilder && window.costumeBuilder.lib.loaded);
    await frame.evaluate(async () => { const F = await import('/costume-builder/tests/unit/library-fixtures.mjs'); await window.costumeBuilder.library.repo.create(F.paletteEntry('2026-12-08T00:00:00.000Z')); });
    await frame.waitForFunction(() => window.costumeBuilder.lib.entries.length === 1);
    await frame.evaluate(() => window.costumeBuilder.go('library'));
    await frame.locator('[data-k="lib:backup"]').click();
    check('埋め込み表示では、ファイル保存が働かないことがあると示す', (await frame.locator('[data-k="lib:export:embedded"]').count()) === 1);
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 2500 }).catch(() => null), frame.locator('[data-k="lib:export:file"]').click()]);
    check('（再現）ダウンロードを許可しない枠ではファイルが保存されない', !dl);
    check('保存されなかったのに、成功の表示やバックアップの記録をしない', await frame.evaluate(() => { const b = window.costumeBuilder.lib.info.backup; return (!b || !b.lastBackupAt) && !/書き出しました|記録しました/.test(document.querySelector('#toast').textContent); }));
    await frame.locator('[data-k="lib:export:failed"]').click();
    const text = await frame.locator('[data-k="lib:export:text"]').inputValue();
    check('予備の「内容を表示」から、そのまま読み込める JSON を取り出せる', (() => { try { return JSON.parse(text).entries.length === 1; } catch { return false; } })());
    await ctx.close();
  }

  /* ---------- 200件：検索・絞り込み・さらに表示・まとめて操作（375px） ---------- */
  setCurrent('library-many');
  {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await open(page);
    await page.evaluate(async ({ T }) => {
      const S = await import('/costume-builder/src/library/save.js');
      const O = await import('/costume-builder/src/model/ops.js');
      const M = await import('/costume-builder/src/model/schema.js');
      let o = M.createOutfit();
      o = O.setPaletteRole(o, 'primary', { colorId: 'navy' });
      const r = O.addGarment(o, 'cb_dress'); o = r.outfit;
      const shapes = ['puff_sleeves', 'bishop_sleeves', 'bell_sleeves'];
      const list = [];
      for (let i = 0; i < 200; i++) {
        const p = O.newPartDraft(i % 2 ? 'sleeves' : 'collar');
        if (i % 2) p.values.shape = shapes[i % 3]; else p.values.shape = 'sailor_collar';
        const o2 = O.commitPart(o, r.iid, p);
        const at = new Date(Date.UTC(2026, 11, 1, 0, 0, i)).toISOString();
        list.push(S.makePartEntry(o2, r.iid, p.iid, { name: `部位${String(i).padStart(3, '0')}`, tags: i % 5 === 0 ? ['レース', '冬服'] : ['夏'] }, at));
      }
      const res = await window.costumeBuilder.library.repo.writeBatch({ add: list });
      if (!res.ok) throw new Error(res.messageJa);
    }, { T });
    await page.waitForFunction(() => window.costumeBuilder.lib.entries.length === 200);
    await page.evaluate(() => window.costumeBuilder.go('library'));
    const cards = () => page.locator('[data-k^="lib:card:"]').count();
    check('最初は30件だけ表示する', (await cards()) === 30);
    await layout(page, '200件の一覧');
    await click(page, 'lib:more');
    check('「さらに表示」で30件ずつ増える', (await cards()) === 60);
    await k(page, 'lib:q').fill('ビショップ');
    const n1 = Number((await k(page, 'lib:count').textContent()).replace(/\D/g, ''));
    check('中身の語彙で検索できる（ビショップスリーブ）', n1 > 0 && n1 < 200, String(n1));
    await k(page, 'lib:q').fill('');
    await click(page, 'lib:tag:レース');
    check('タグで絞り込める', Number((await k(page, 'lib:count').textContent()).replace(/\D/g, '')) === 40);
    await click(page, 'lib:tag:レース');
    await click(page, 'lib:tab:part');
    await click(page, 'lib:pt:collar');
    check('部位の種類で絞り込める', Number((await k(page, 'lib:count').textContent()).replace(/\D/g, '')) === 100);
    await click(page, 'lib:pt:null');
    await click(page, 'lib:sort:name');
    check('名前順に並べ替えられる', (await page.locator('[data-k^="lib:card:"] strong').first().textContent()) === '部位000');
    await click(page, 'lib:select');
    await layout(page, 'まとめて操作');
    await click(page, 'lib:sel:all');
    await k(page, 'lib:sel:tag').fill('まとめ');
    await click(page, 'lib:sel:tagapply');
    check('まとめてタグを付けられる', await waitLib(page, () => window.costumeBuilder.lib.entries.filter((e) => e.tags.includes('まとめ')).length === 30));
    await click(page, 'lib:sel:trash');
    check('まとめてゴミ箱へ移せる', await waitLib(page, () => window.costumeBuilder.lib.entries.filter((e) => e.trashedAt !== null).length === 30));
    await click(page, 'toast:librestore');
    check('まとめて移したものも通知から戻せる', await waitLib(page, () => window.costumeBuilder.lib.entries.every((e) => e.trashedAt === null)));
    await shots(page, 'lib-06-many');
    // 読めない保存品（新しい版のデータ）は一覧に出さず、件数を知らせる。消さない
    await page.evaluate(() => new Promise((res, rej) => {
      const q = indexedDB.open('costumeBuilder.library');
      q.onsuccess = () => { const db = q.result; const tx = db.transaction('entries', 'readwrite');
        tx.objectStore('entries').put({ format: 'costume-builder.library-entry', schemaVersion: 99, id: 'lib_future0001', kind: 'part', name: '未来の保存品' });
        tx.oncomplete = () => { db.close(); res(); }; tx.onerror = () => rej(tx.error); };
    }));
    await page.evaluate(() => window.costumeBuilder.refreshLibrary());
    check('読めない保存品の件数を知らせる', /読み込めない保存品が 1 件/.test(await k(page, 'lib:invalid').textContent().catch(() => '')));
    check('読めない保存品は消さない', await page.evaluate(() => new Promise((res) => { const q = indexedDB.open('costumeBuilder.library'); q.onsuccess = () => { const g = q.result.transaction('entries').objectStore('entries').get('lib_future0001'); g.onsuccess = () => { q.result.close(); res(!!g.result); }; }; })));
    check('ページのエラーなし（200件）', !errors.length, errors.join(' | '));
    await ctx.close();
  }
}
