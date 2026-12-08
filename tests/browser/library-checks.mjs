/* ライブラリの保存基盤のブラウザ検証（Chrome の IndexedDB を実際に使う）。run.mjs から呼ぶ。
 * - 読み書き・再読み込み・一括確定・別タブへの通知・ほかのデータベースへの非干渉
 * - 容量不足（CDP で origin の上限を小さくして、実際に QuotaExceededError を起こす）
 * - 時間切れ（別の接続が読み書きのトランザクションを保ち、こちらの書き込みを待たせる）
 * - 大きな保存品・一括書き込み・複雑な衣装セット・旧データを含む保存品（環境で結果が変わるものは note に記録）
 * - 一時保存・開けない状態の常設表示 */
const LIB = '/costume-builder/src/library/index.js';
const FIX = '/costume-builder/tests/unit/library-fixtures.mjs';

export async function runLibraryChecks({ browser, origin, check, setCurrent, note, layout, shots }) {
  const storageDump = (page) => page.evaluate(() => {
    const dump = (s) => Object.fromEntries(Array.from({ length: s.length }, (_, i) => s.key(i)).map((key) => [key, s.getItem(key)]));
    return { local: dump(localStorage), session: dump(sessionStorage) };
  });
  const watch = (page) => { const errors = []; page.on('pageerror', (e) => errors.push(e.message)); return errors; };
  const open = async (page) => { await page.goto(origin + '/costume-builder/'); await page.waitForFunction(() => window.costumeBuilder); };

  /* ライブラリの保存先（IndexedDB）：読み書き・再読み込み・容量不足・一括確定・別タブへの通知・ほかのDBへの非干渉 */
  setCurrent('library-idb');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(origin + '/costume-builder/');
    await page.waitForFunction(() => window.costumeBuilder);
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
    check('ライブラリが localStorage に置くのは開けた印だけ', Object.keys(lsAfter.local).filter((key) => key.startsWith('costumeBuilder.') && /library/i.test(key)).join(',') === 'costumeBuilder.v1.libraryMarker', Object.keys(lsAfter.local).join(','));
    check('ページのエラーなし', !errors.length, errors.join(' | '));
    await ctx.close();
  }

  /* 容量不足：origin の上限を小さくして実際に QuotaExceededError を起こす。
   * Chrome は保存領域を最初に使う時点の上限を使い続けるので、新しいコンテキストで、IndexedDB を使う前に上限を与える */
  setCurrent('library-quota');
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
      }, { LIB, FIX });
      const brief = JSON.stringify({ ...quota, stored: quota.stored && quota.stored.id }).slice(0, 400);
      check('上限の内側の保存はできる（IndexedDB 版）', quota.backend === 'indexeddb' && quota.small, brief);
      check('容量不足を quota として返し、文言でJSONの控えを勧める', quota.ok === false && quota.reason === 'quota' && /JSON/.test(quota.msg), brief);
      check('容量不足のとき何も書かず、変更として数えず、通知もしない', quota.stored === null && quota.before === quota.after && !quota.events.length && quota.count === 1, brief);
    }
    await ctx.close();
  }

  /* ---------- 時間切れ：別の接続が書き込みを塞いでいる間に、時間切れで取り消す ---------- */
  setCurrent('library-timeout');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const errors = watch(page);
    await open(page);
    const r = await page.evaluate(async ({ LIB, FIX }) => {
      const L = await import(LIB); const F = await import(FIX);
      const T = '2026-12-08T00:00:00.000Z';
      const lib = await L.openLibrary({ writeTimeoutMs: 1500 });
      const base = F.paletteEntry(T);
      await lib.repo.create(base);
      await lib.repo.markBackedUp('2026-12-08T01:00:00.000Z');
      const statusBefore = await lib.repo.backupStatus();
      // 別の接続で読み書きのトランザクションを保ち続け、こちらの書き込みを待たせる
      const other = await new Promise((res, rej) => { const q = indexedDB.open('costumeBuilder.library'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
      let hold = true;
      const btx = other.transaction(['entries', 'meta'], 'readwrite');
      const bs = btx.objectStore('entries');
      const spin = () => { if (hold) bs.get('__hold__').onsuccess = spin; };
      spin();
      const events = [];
      lib.repo.subscribe((ev) => events.push(ev.type));
      const target = F.partEntry(T);
      const t0 = performance.now();
      const res = await lib.repo.create(target);
      const elapsed = Math.round(performance.now() - t0);
      hold = false;
      await new Promise((ok) => { btx.oncomplete = ok; });
      other.close();
      await new Promise((ok) => setTimeout(ok, 600));
      const late = await lib.repo.get(target.id);
      const statusAfter = await lib.repo.backupStatus();
      const baseAfter = await lib.repo.get(base.id);
      lib.repo.close();
      // 開き直しても残っていない（遅れて確定していない）
      const lib2 = await L.openLibrary({ writeTimeoutMs: 1500 });
      const lateReopen = await lib2.repo.get(target.id);
      const retry = await lib2.repo.create(target);
      const retried = await lib2.repo.get(target.id);
      const statusRetry = await lib2.repo.backupStatus();
      lib2.repo.close();
      return { reason: res.reason, ok: res.ok, msg: res.messageJa, elapsed, events, late, lateReopen, statusBefore, statusAfter,
        baseSame: JSON.stringify(baseAfter) === JSON.stringify(base), retryOk: retry.ok, retried: !!retried, statusRetry, backend: lib.backend };
    }, { LIB, FIX });
    const brief = JSON.stringify(r).slice(0, 500);
    check('時間切れは timeout の失敗として返す（成功扱いにしない）', r.backend === 'indexeddb' && r.ok === false && r.reason === 'timeout' && /されていません/.test(r.msg), brief);
    check('時間切れは設定した時間で返る', r.elapsed >= 1400 && r.elapsed < 6000, brief);
    check('時間切れの後に遅れて確定しない（開き直しても無い）', r.late === null && r.lateReopen === null, brief);
    check('時間切れで既存の保存品が壊れない', r.baseSame, brief);
    check('時間切れはバックアップ後の変更に数えず、通知もしない', r.statusAfter.revision === r.statusBefore.revision && r.statusAfter.changedSinceBackup === false && !r.events.length, brief);
    check('時間切れの後に再試行できる', r.retryOk && r.retried && r.statusRetry.changedSinceBackup === true, brief);
    check('ページのエラーなし（時間切れ）', !errors.length, errors.join(' | '));
    await ctx.close();
  }

  /* ---------- 大きな保存品・一括書き込み・複雑な衣装セット・旧データを含む保存品 ---------- */
  setCurrent('library-size');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const errors = watch(page);
    await open(page);
    const sizes = await page.evaluate(async ({ LIB, FIX }) => {
      const L = await import(LIB); const F = await import(FIX);
      const T = '2026-12-08T00:00:00.000Z';
      // 圧縮で縮まない乱数の文字列（1つ10,000字）を ext に積んで、目標の大きさにする
      const rnd = () => Array.from(crypto.getRandomValues(new Uint32Array(1500)), (n) => n.toString(36).padStart(7, '0').slice(0, 7)).join('').slice(0, 10000);
      const make = (kb) => { const e = F.paletteEntry(T); e.ext = { chunks: Array.from({ length: Math.max(1, Math.floor((kb * 1000 - 800) / 10012)) }, rnd) }; return e; };
      const out = [];
      for (const kb of [50, 100, 250, 500, 990]) {
        const lib = await L.openLibrary({ writeTimeoutMs: 5000 });
        const e = make(kb);
        const bytes = L.entryBytes(e);
        const before = (await lib.repo.backupStatus()).revision;
        const t0 = performance.now();
        const r = await lib.repo.create(e);
        const ms = Math.round(performance.now() - t0);
        const back = await lib.repo.get(e.id);
        const after = (await lib.repo.backupStatus()).revision;
        out.push({ kb, bytes, ok: r.ok, reason: r.reason || null, ms, same: !!back && JSON.stringify(back) === JSON.stringify(e), stored: !!back, before, after });
        lib.repo.close();
      }
      const lib = await L.openLibrary({ writeTimeoutMs: 5000 });
      const over = make(1100);
      const ro = await lib.repo.create(over);
      out.push({ kb: 1100, bytes: L.entryBytes(over), ok: ro.ok, reason: ro.reason, stored: !!(await lib.repo.get(over.id)) });
      lib.repo.close();
      return out;
    }, { LIB, FIX });
    for (const s of sizes) {
      if (s.kb > 1000) { check('約1MBを超える保存品は検査で拒否し、書かない', s.ok === false && s.reason === 'invalid' && !s.stored, JSON.stringify(s)); continue; }
      const label = `${s.kb}KB（${s.bytes}バイト）`;
      if (s.ok) check(`${label}：保存でき、読み戻すと一致する`, s.same && s.after === s.before + 1, JSON.stringify(s));
      else check(`${label}：保存できない場合は timeout の失敗で、何も残さず変更に数えない`, s.reason === 'timeout' && !s.stored && s.after === s.before, JSON.stringify(s));
      note(`大きな保存品 ${label}：${s.ok ? `完了 ${s.ms}ms` : `未完了（${s.reason}、${s.ms}ms）`}`);
    }

    const bulk = await page.evaluate(async ({ LIB, FIX }) => {
      const L = await import(LIB); const F = await import(FIX);
      const lib = await L.openLibrary({ writeTimeoutMs: 20000 });
      const entries = [];
      for (let i = 0; i < 100; i++) for (const e of F.allKinds('2026-12-08T00:00:00.000Z')) entries.push(e);
      const bytes = entries.reduce((n, e) => n + L.entryBytes(e), 0);
      const before = (await lib.repo.list()).length;
      const t0 = performance.now();
      const r = await lib.repo.writeBatch({ add: entries });
      const ms = Math.round(performance.now() - t0);
      const t1 = performance.now();
      const count = (await lib.repo.list()).length;
      const listMs = Math.round(performance.now() - t1);
      lib.repo.close();
      return { n: entries.length, bytes, ok: r.ok, reason: r.reason || null, ms, count, before, listMs };
    }, { LIB, FIX });
    check(`一括書き込み ${bulk.n}件（${bulk.bytes}バイト）を1回で確定できる`, bulk.ok && bulk.count === bulk.before + bulk.n, JSON.stringify(bulk));
    note(`一括書き込み ${bulk.n}件・${bulk.bytes}バイト：${bulk.ok ? '完了' : '未完了'} ${bulk.ms}ms、一覧の読み出し ${bulk.listMs}ms`);

    const complex = await page.evaluate(async ({ LIB }) => {
      const L = await import(LIB);
      const O = await import('/costume-builder/src/model/ops.js');
      const S = await import('/costume-builder/src/model/schema.js');
      const C = await import('/costume-builder/src/catalog/index.js');
      const G = await import('/costume-builder/src/gen/compose.js');
      let o = S.createOutfit();
      o = O.setPaletteRole(o, 'primary', { colorId: 'navy', hex: '#223355' });
      o = O.setPaletteRole(o, 'secondary', { colorId: 'pure_white' });
      o = O.setPaletteRole(o, 'accent', { colorId: 'burgundy' });
      o = O.setPaletteRole(o, 'metal', { colorId: 'antique_gold' });
      const decoIds = ['lace_trim', 'ribbon_bow', 'gold_embroidery'];
      for (const cid of ['cb_dress', 'cb_blouse', 'cb_skirt', 'long_coat', 'cb_jacket', 'tailored_vest']) {
        const r = O.addGarment(o, cid); o = r.outfit;
        o = O.updateGarment(o, r.iid, { color: { mode: 'inherit', scope: 'set', role: 'primary' }, subColor: { mode: 'inherit', scope: 'set', role: 'accent' }, material: { mode: 'custom', materialId: 'cotton' } });
        const { core, more } = C.partTypesFor(cid);
        for (const pt of [...core, ...more]) {
          const def = C.getPartType(pt);
          const p = O.newPartDraft(pt);
          for (const axis of def.axes) { const opt = axis.options.find((x) => !x.exclusive); if (opt) p.values[axis.key] = axis.multi ? [opt.id] : opt.id; }
          p.color = { mode: 'inherit', scope: 'garment', role: 'main' }; p.material = { mode: 'inherit' };
          p.decorations = decoIds.map((d) => ({ iid: 'd_' + Math.random().toString(36).slice(2, 10), catalogId: d, color: { mode: 'inherit', scope: 'host' }, material: { mode: 'inherit', scope: 'host' } }));
          try { o = O.commitPart(o, r.iid, p); } catch { /* 付けられない組み合わせは飛ばす */ }
        }
        for (const d of decoIds) { const dd = O.newDecorationDraft(d); dd.color = { mode: 'inherit', scope: 'set', role: 'metal' }; o = O.commitDecoration(o, { garment: r.iid }, dd); }
      }
      for (const cat of ['cb_acc_brooch', 'cb_acc_gloves', 'cb_acc_necklace', 'cb_acc_belt']) {
        const a = O.newAccessoryDraft(cat); a.color = { mode: 'inherit', scope: 'set', role: 'metal' };
        if (cat === 'cb_acc_brooch' || cat === 'cb_acc_belt') a.attachedTo = o.garments[0].iid;
        o = O.commitAccessory(o, a);
      }
      const e = L.makeOutfitEntry(o, {});
      const bytes = L.entryBytes(e);
      const payloadBytes = L.entryBytes(e.payload), resolvedBytes = L.entryBytes(e.resolved);
      const parts = o.garments.reduce((n, g) => n + g.parts.length, 0);
      const lib = await L.openLibrary({ writeTimeoutMs: 5000 });
      const r = await lib.repo.create(e);
      const back = await lib.repo.get(e.id);
      lib.repo.close();
      let english = null;
      if (back) {
        const a = L.useOutfitEntry(S.createOutfit(), back, { mode: 'replace', form: 'payload' }).outfit;
        const b = L.useOutfitEntry(S.createOutfit(), back, { mode: 'replace', form: 'resolved' }).outfit;
        english = G.detailed(a) === G.detailed(o) && G.detailed(b) === G.detailed(o);
      }
      return { garments: o.garments.length, parts, bytes, payloadBytes, resolvedBytes, ok: r.ok, reason: r.reason || null, same: !!back && JSON.stringify(back) === JSON.stringify(e), english };
    }, { LIB });
    if (complex.ok) check(`複雑な衣装セット（衣装${complex.garments}・部位${complex.parts}・${complex.bytes}バイト）を保存し、両方の形から同じ英文に戻せる`, complex.same && complex.english, JSON.stringify(complex));
    else check('複雑な衣装セット：保存できない場合は timeout の失敗', complex.reason === 'timeout', JSON.stringify(complex));
    note(`複雑な衣装セット（衣装${complex.garments}・部位${complex.parts}）：保存品 ${complex.bytes}バイト（連動版 ${complex.payloadBytes}・固定版 ${complex.resolvedBytes}）、${complex.ok ? '完了' : '未完了（' + complex.reason + '）'}`);

    const legacy = await page.evaluate(async ({ LIB, FIX }) => {
      const L = await import(LIB); const F = await import(FIX);
      const P = await import('/costume-builder/src/data/legacy/presets.js');
      const results = [];
      for (const count of [5, 60]) {
        const e = F.outfitEntry('2026-12-08T00:00:00.000Z');
        const src = P.presets.slice(0, count);
        e.ext = { legacyImport: { from: 'cpw', version: '0.6', source: { type: 'cpw-library', outfits: src },
          unconverted: src.flatMap((p) => Object.keys(p.patch || {}).map((k) => ({ path: p.id + '.' + k, labelJa: k, value: p.patch[k] }))) } };
        const v = L.validateEntry(e);
        const lib = await L.openLibrary({ writeTimeoutMs: 5000 });
        const r = v.ok ? await lib.repo.create(e) : { ok: false, reason: 'invalid' };
        const back = await lib.repo.get(e.id);
        lib.repo.close();
        results.push({ count, bytes: L.entryBytes(e), valid: v.ok, errors: v.errors.slice(0, 2), ok: r.ok, reason: r.reason || null, same: !!back && JSON.stringify(back.ext) === JSON.stringify(e.ext) });
      }
      return results;
    }, { LIB, FIX });
    for (const s of legacy) {
      const label = `旧データ（見本${s.count}件・${s.bytes}バイト）を含む保存品`;
      check(`${label}：検査を通る`, s.valid, JSON.stringify(s));
      if (s.ok) check(`${label}：保存して読み戻すと元データが一致する`, s.same, JSON.stringify(s));
      else check(`${label}：保存できない場合は timeout の失敗`, s.reason === 'timeout', JSON.stringify(s));
      note(`${label}：${s.ok ? '完了' : '未完了（' + s.reason + '）'}`);
    }
    check('ページのエラーなし（大きさの検証）', !errors.length, errors.join(' | '));
    await ctx.close();
  }

  /* ---------- 画面：一時保存・開けない状態の表示 ---------- */
  const blockIdb = () => {
    Object.defineProperty(window, 'indexedDB', { configurable: true, get() { return { open() { const e = new Error('blocked for test'); e.name = 'InvalidStateError'; throw e; } }; } });
  };
  setCurrent('library-banner');
  {
    // 通常：表示しない。初めて開けたときに印を残す
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const errors = watch(page);
    await open(page);
    await page.waitForFunction(() => window.costumeBuilder.library && window.costumeBuilder.library.status);
    check('通常は一時保存の表示を出さない', (await page.locator('[data-k="banner:library"]').count()) === 0);
    check('ライブラリを開けた印を残す', await page.evaluate(() => !!localStorage.getItem('costumeBuilder.v1.libraryMarker')));
    check('通常は persistent', (await page.evaluate(() => window.costumeBuilder.library.status)) === 'persistent');
    check('ページのエラーなし（通常）', !errors.length, errors.join(' | '));
    await ctx.close();
  }
  for (const vp of [{ name: '375', width: 375, height: 812 }, { name: '1280', width: 1280, height: 800 }]) {
    // 初めての環境で IndexedDB が使えない：一時保存で動き、常に表示する
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.width < 600, hasTouch: vp.width < 600 });
    await ctx.addInitScript(blockIdb);
    const page = await ctx.newPage();
    const errors = watch(page);
    await open(page);
    const banner = page.locator('[data-k="banner:library"]');
    await banner.waitFor();
    const text = await banner.textContent();
    check(`${vp.name}：一時保存のときは常に表示する`, /一時保存/.test(text) && /再読み込み/.test(text) && /消えます/.test(text) && /JSON/.test(text), text);
    check(`${vp.name}：一時保存の状態`, (await page.evaluate(() => window.costumeBuilder.library.status)) === 'temporary');
    await layout(page, `${vp.name}：一時保存の表示`);
    await shots(page, `${vp.name}-library-temporary`);
    await page.locator('[data-k="start:new"]').click();
    check(`${vp.name}：画面を移っても表示が残る`, (await page.locator('[data-k="banner:library"]').count()) === 1);
    check(`${vp.name}：開けなかったときは印を残さない`, await page.evaluate(() => localStorage.getItem('costumeBuilder.v1.libraryMarker') === null));
    check(`ページのエラーなし（${vp.name} 一時保存）`, !errors.length, errors.join(' | '));
    await ctx.close();
  }
  {
    // 以前の保存品がある（印がある）のに開けない：無断で一時保存に切り替えず、選んでもらう
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(blockIdb);
    await ctx.addInitScript(() => { if (!localStorage.getItem('costumeBuilder.v1.libraryMarker')) localStorage.setItem('costumeBuilder.v1.libraryMarker', JSON.stringify({ since: '2026-12-01T00:00:00.000Z' })); });
    const page = await ctx.newPage();
    const errors = watch(page);
    await open(page);
    const banner = page.locator('[data-k="banner:library"]');
    await banner.waitFor();
    const text = await banner.textContent();
    check('印があって開けないときは一時保存に切り替えない', (await page.evaluate(() => window.costumeBuilder.library.status)) === 'unavailable' && /切り替えていません/.test(text), text);
    check('再読み込みと一時保存の選択肢を出す', (await page.locator('[data-k="banner:library:reload"]').count()) === 1 && (await page.locator('[data-k="banner:library:temporary"]').count()) === 1);
    await layout(page, '375：開けない状態の表示');
    await shots(page, '375-library-unavailable');
    await page.locator('[data-k="banner:library:temporary"]').click();
    await page.waitForFunction(() => window.costumeBuilder.library.status === 'temporary');
    const text2 = await page.locator('[data-k="banner:library"]').textContent();
    check('利用者が選ぶと一時保存で動き、その旨を表示する', /一時保存/.test(text2) && /消えます/.test(text2), text2);
    check('印は消さない', await page.evaluate(() => !!localStorage.getItem('costumeBuilder.v1.libraryMarker')));
    check('ページのエラーなし（開けない状態）', !errors.length, errors.join(' | '));
    await ctx.close();
  }
}
