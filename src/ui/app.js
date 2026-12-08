/* 画面全体の状態と描画の振り分け。
 * 画面の位置は #start / #pick / #board / #preview の単純なハッシュで表す（埋め込み表示でも壊れない形）。
 * 設計データ（store）と画面の状態（ui）を分ける。開閉・展開・画面遷移は ui だけを変え、設計データには触れない。 */
import { h, button, snapshotFocus, restoreFocus } from './dom.js';
import { createStore } from '../core/store.js';
import { createStorage, memoryArea, KEYS } from '../core/storage.js';
import { createOutfit, validateOutfit } from '../model/schema.js';
import { OpError } from '../model/ops.js';
import { renderStart } from './start.js';
import { renderPick } from './pick.js';
import { renderBoard, renderOutline } from './board.js';
import { renderEditor, editorAlive } from './editors.js';
import { renderPreview } from './preview.js';
import { openLibrary } from '../library/index.js';

const DESKTOP = '(min-width: 1024px)';

export function startApp(root) {
  const local = (() => { try { return window.localStorage; } catch { return null; } })();
  let storage = createStorage(local || memoryArea());
  let storageOk = storage.available();
  if (!storageOk) storage = createStorage(memoryArea());

  const prefs = { format: 'detailed', hex: false, ...(storage.read(KEYS.prefs, {}) || {}) };
  let initial = createOutfit();
  let loadNote = null;
  const saved = storage.read(KEYS.draft, null);
  if (saved) {
    const v = validateOutfit(saved);
    if (v.ok) initial = saved;
    else {
      // 壊れた下書きは上書きする前に控えへ移す
      storage.write(KEYS.draft + '.unreadable', saved);
      loadNote = '前回の下書きを読み込めなかったため、新しく始めます（元のデータは控えとして残しています）。';
    }
  }
  const store = createStore(initial);
  const hasDraft = initial.garments.length > 0;

  const app = {
    store, storage, prefs,
    ui: { route: hasDraft ? 'board' : 'start', editor: null, folded: {}, moreOpen: {}, activeGarment: null, pick: { query: '', group: null, style: null, mode: 'new' },
      expand: {}, saveState: storageOk ? 'idle' : 'unavailable', saveMessage: storageOk ? '' : 'このブラウザでは保存できないため、閉じると設計は消えます。', banner: loadNote, toast: null },
    isDesktop: () => window.matchMedia(DESKTOP).matches,
    setUi(patch) { Object.assign(app.ui, patch); render(); },
    /** 設計データを確定する。失敗は画面に表示し、状態は変えない */
    commit(fnOrOutfit, label, { toast = true } = {}) {
      try {
        const next = typeof fnOrOutfit === 'function' ? fnOrOutfit(store.get()) : fnOrOutfit;
        const changed = store.commit(next, label);
        if (changed && toast) app.toast(label + 'しました', { undo: true });
        return true;
      } catch (e) {
        app.toast(e instanceof OpError ? e.messageJa : '操作できませんでした：' + e.message, { error: true });
        return false;
      }
    },
    toast(message, { undo = false, error = false } = {}) {
      clearTimeout(app._toastTimer);
      app.ui.toast = { message, undo, error };
      renderToast();
      app._toastTimer = setTimeout(() => { app.ui.toast = null; renderToast(); }, error ? 7000 : 5000);
    },
    undo() { const l = store.undo(); if (l) app.toast(`「${l}」を元に戻しました`); },
    redo() { const l = store.redo(); if (l) app.toast(`「${l}」をやり直しました`); },
    /** 編集画面を開く。trigger は閉じたときにフォーカスを戻す要素の data-k */
    openEditor(editor, trigger) {
      app._returnFocus = trigger || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.k) || null;
      const wasOpen = !!app.ui.editor;
      app.ui.editor = editor;
      app.ui.expand = {};
      if (!wasOpen && !app.isDesktop() && !app._sheetPushed) { history.pushState({ sheet: true }, '', location.hash); app._sheetPushed = true; }
      render();
      const heading = document.querySelector('#side .editor-title');
      if (heading) heading.focus({ preventScroll: true });
      const sheet = document.querySelector('#side');
      if (sheet) sheet.scrollTop = 0;
    },
    /** 編集画面を閉じる。編集対象が消えて描画中にすでに閉じていた場合も、
     *  シートの表示・背面の inert・履歴の後始末は必ず行う（削除直後に操作不能になる不具合の対策） */
    closeEditor({ fromHistory = false } = {}) {
      const wasOpen = !!app.ui.editor;
      if (!wasOpen && !app._sheetPushed && !document.body.classList.contains('sheet-open')) return;
      app.ui.editor = null;
      if (!fromHistory && app._sheetPushed && history.state && history.state.sheet) { app._skipPop = true; history.back(); }
      app._sheetPushed = false;
      render();
      returnFocus();
    },
    go(route, patch = {}) {
      Object.assign(app.ui, patch, { route, editor: null });
      app._sheetPushed = false;
      const hash = { start: '#start', pick: '#pick', board: '#board', preview: '#preview' }[route] || '#start';
      if (location.hash !== hash) history.pushState({}, '', hash);
      render();
      window.scrollTo(0, 0);
      const main = document.querySelector('#main h1, #main [data-autofocus]');
      if (main) main.focus({ preventScroll: true });
    },
    savePrefs() { storage.write(KEYS.prefs, app.prefs); },
    /** ライブラリ（マイライブラリ）を開く。開けないときの状態は常設の表示で示す（library.status）。
     *  allowTemporary は「一時保存で続ける」を利用者が選んだときだけ true にする */
    library: { status: 'opening', repo: null, messageJa: null },
    async openLibrary({ allowTemporary = false } = {}) {
      const prev = app.library && app.library.repo;
      try {
        const lib = await openLibrary({ storage, allowTemporary });
        if (prev) { try { prev.close(); } catch { /* 閉じられなくても続ける */ } }
        app.library = lib;
      } catch (e) {
        app.library = { status: 'unavailable', repo: null, messageJa: 'ライブラリを開けませんでした（' + (e && e.message) + '）。ページを再読み込みしてください。' };
      }
      renderBanner();
      return app.library;
    }
  };

  /* 自動保存（設計データが変わったときだけ） */
  let saveTimer = null;
  store.subscribe(() => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (app.ui.saveState === 'unavailable') return;
      const r = storage.write(KEYS.draft, store.get());
      app.ui.saveState = r.ok ? 'saved' : 'error';
      app.ui.saveMessage = r.ok ? '' : r.messageJa;
      renderHeader();
    }, 300);
    render();
  });

  window.addEventListener('popstate', () => {
    if (app._skipPop) { app._skipPop = false; return; }
    if (app.ui.editor || app._sheetPushed) { app._sheetPushed = false; app.closeEditor({ fromHistory: true }); return; }
    const route = { '#pick': 'pick', '#board': 'board', '#preview': 'preview' }[location.hash] || (store.get().garments.length ? 'board' : 'start');
    app.ui.route = route; render();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && app.ui.editor) { e.preventDefault(); app.closeEditor(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
      e.preventDefault(); e.shiftKey ? app.redo() : app.undo();
    }
  });
  window.matchMedia(DESKTOP).addEventListener('change', () => render());
  // ソフトウェアキーボードで見える高さが変わったら、シートの最大高さを合わせる
  if (window.visualViewport) {
    const fit = () => document.documentElement.style.setProperty('--vvh', window.visualViewport.height + 'px');
    window.visualViewport.addEventListener('resize', fit);
    fit();
  }

  /* ---------- 描画 ---------- */
  /** 子要素を入れ替える。null・false は飛ばす（replaceChildren は null を文字列「null」にしてしまうため） */
  const fill = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  const header = h('header', { class: 'top', id: 'top' });
  const banner = h('div', { id: 'banner' });
  const layout = h('div', { class: 'layout', id: 'layout' });
  const outline = h('nav', { class: 'outline', id: 'outline', 'aria-label': '衣装セットの構成' });
  const main = h('main', { id: 'main', class: 'main' });
  const side = h('aside', { id: 'side', class: 'side', 'data-scroll-k': 'side' });
  const scrim = h('div', { class: 'scrim', id: 'scrim', onclick: () => app.closeEditor() });
  const dock = h('div', { class: 'dock', id: 'dock' });
  const toastEl = h('div', { class: 'toast', id: 'toast', role: 'status', 'aria-live': 'polite' });
  layout.append(outline, main, side);
  root.append(header, banner, layout, scrim, dock, toastEl);

  function renderHeader() {
    const o = store.get();
    const status = { idle: '', saved: '自動保存しました', error: '保存できませんでした', unavailable: '保存できない環境です' }[app.ui.saveState];
    fill(header,
      app.ui.route === 'start' ? h('span', { class: 'brand', text: '衣装設計工房' })
        : button('←', () => app.go(app.ui.route === 'board' ? 'start' : 'board'), { class: 'btn btn--icon', 'aria-label': app.ui.route === 'board' ? 'はじめの画面へ戻る' : '裁断台へ戻る', 'data-k': 'top:back' }),
      app.ui.route === 'start' ? null : h('div', { class: 'top-title' },
        button(o.name || '名前のない衣装セット', () => app.openEditor({ kind: 'rename', draft: o.name }, 'top:name'), { class: 'title-btn', 'data-k': 'top:name', 'aria-label': `衣装セットの名前：${o.name || '未設定'}。押すと変更できます` }),
        h('small', { class: app.ui.saveState === 'error' || app.ui.saveState === 'unavailable' ? 'is-error' : '', text: status })),
      app.ui.route === 'start' ? null : h('div', { class: 'top-actions' },
        button('↶', () => app.undo(), { class: 'btn btn--icon', 'aria-label': '元に戻す', disabled: !store.canUndo(), 'data-k': 'top:undo' }),
        button('↷', () => app.redo(), { class: 'btn btn--icon', 'aria-label': 'やり直す', disabled: !store.canRedo(), 'data-k': 'top:redo' })));
  }
  function renderBanner() {
    const msgs = [app.ui.banner, app.ui.saveState !== 'saved' && app.ui.saveMessage].filter(Boolean);
    fill(banner, libraryNotice(), ...msgs.map((m) => h('p', { class: 'banner', role: 'alert', text: m })));
  }
  /** ライブラリが端末に保存されていないときの常設の表示（通常の永続保存と区別する）。閉じるボタンは置かない */
  function libraryNotice() {
    const lib = app.library;
    if (!lib || (lib.status !== 'temporary' && lib.status !== 'unavailable')) return null;
    const temporary = lib.status === 'temporary';
    return h('div', { class: 'banner banner--library' + (temporary ? '' : ' is-error'), role: 'status', 'data-k': 'banner:library' },
      h('strong', { class: 'banner-title', text: temporary ? 'ライブラリは一時保存です' : 'ライブラリを開けません' }),
      h('p', { class: 'banner-text', text: lib.messageJa }),
      temporary ? null : h('div', { class: 'banner-actions' },
        button('再読み込み', () => location.reload(), { class: 'btn btn--sm', 'data-k': 'banner:library:reload' }),
        button('一時保存で続ける', () => app.openLibrary({ allowTemporary: true }), { class: 'btn btn--sm', 'data-k': 'banner:library:temporary' })));
  }
  function renderToast() {
    const t = app.ui.toast;
    toastEl.classList.toggle('is-shown', !!t);
    toastEl.classList.toggle('is-error', !!(t && t.error));
    fill(toastEl, ...(t ? [h('span', { text: t.message }), t.undo ? button('元に戻す', () => { app.ui.toast = null; renderToast(); app.undo(); }, { class: 'toast-undo', 'data-k': 'toast:undo' }) : null] : []));
  }
  function render() {
    const snap = snapshotFocus(document.body);
    const route = app.ui.route;
    document.body.dataset.route = route;
    // 編集対象が消えていたら、描画の前に編集画面を閉じる（シートと inert の状態を内容と食い違わせない）
    if (app.ui.editor && !editorAlive(app)) {
      app.ui.editor = null;
      if (app._sheetPushed && history.state && history.state.sheet) { app._skipPop = true; history.back(); }
      app._sheetPushed = false;
      queueMicrotask(returnFocus);
    }
    const sheetOpen = !!app.ui.editor && !app.isDesktop();
    document.body.classList.toggle('sheet-open', sheetOpen);
    renderHeader();
    renderBanner();
    fill(outline, ...(route === 'board' ? renderOutline(app) : []));
    main.replaceChildren(...({ start: renderStart, pick: renderPick, board: renderBoard, preview: renderPreview }[route] || renderStart)(app).filter(Boolean));
    // 右パネル（PC）／ボトムシート（スマホ）
    if (app.ui.editor) {
      side.setAttribute('role', sheetOpen ? 'dialog' : 'region');
      if (sheetOpen) side.setAttribute('aria-modal', 'true'); else side.removeAttribute('aria-modal');
      side.setAttribute('aria-label', '編集');
      side.replaceChildren(...renderEditor(app).filter(Boolean));
      if (!app.ui.editor) { render(); return; } // 念のため：描画中に閉じた場合は描き直す
    } else if (route === 'board' && app.isDesktop()) {
      side.setAttribute('role', 'region'); side.removeAttribute('aria-modal');
      side.setAttribute('aria-label', 'プロンプトのプレビュー');
      side.replaceChildren(...renderPreview(app, { compact: true }).filter(Boolean));
    } else side.replaceChildren();
    side.classList.toggle('is-open', !!app.ui.editor);
    scrim.classList.toggle('is-shown', sheetOpen);
    // 内容の後ろを操作できないようにする（シート表示中）
    for (const el of [header, main, outline, dock]) { if (sheetOpen) el.setAttribute('inert', ''); else el.removeAttribute('inert'); }
    const o = store.get();
    dock.hidden = route !== 'board' || sheetOpen;
    dock.replaceChildren(h('span', { class: 'dock-hint', text: `衣装 ${o.garments.length}` }),
      app.isDesktop() ? button('出力画面を開く', () => app.go('preview'), { class: 'btn btn--ink', 'data-k': 'dock:preview' })
        : button('プロンプトを確認', () => app.go('preview'), { class: 'btn btn--ink', 'data-k': 'dock:preview' }));
    restoreFocus(document.body, snap);
  }
  app.render = render;

  /** 閉じたあとのフォーカス。開いたボタンが消えていれば（衣装の削除など）裁断台の見出しへ */
  function returnFocus() {
    const back = app._returnFocus && document.querySelector(`[data-k="${CSS.escape(app._returnFocus)}"]`);
    if (back) { back.focus({ preventScroll: false }); return; }
    const a = document.activeElement;
    if (a && a !== document.body && document.body.contains(a)) return;
    const fallback = document.querySelector('#main h1, #main [data-autofocus]');
    if (fallback) { if (!fallback.hasAttribute('tabindex')) fallback.setAttribute('tabindex', '-1'); fallback.focus({ preventScroll: true }); }
  }
  render();
  app.openLibrary(); // 非同期。開けた結果は常設の表示（renderBanner）に反映する
  return app;
}
