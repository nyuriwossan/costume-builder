/* 最小限のDOM組み立て。フレームワークは使わない。 */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  append(el, children);
  return el;
}
function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}
export const button = (label, onClick, props = {}) => h('button', { type: 'button', ...props, onclick: onClick }, label);

/* 再描画の前後でフォーカスと開いている領域のスクロールを保つ（data-k を目印にする） */
export function snapshotFocus(root) {
  const a = document.activeElement;
  const scrolls = [...root.querySelectorAll('[data-scroll-k]')].map((el) => [el.dataset.scrollK, el.scrollTop]);
  return { key: a && root.contains(a) && a.dataset ? a.dataset.k : null, scrolls, value: a && a.tagName === 'INPUT' ? { start: a.selectionStart, end: a.selectionEnd } : null };
}
export function restoreFocus(root, snap) {
  for (const [k, top] of snap.scrolls) { const el = root.querySelector(`[data-scroll-k="${k}"]`); if (el) el.scrollTop = top; }
  if (!snap.key) return;
  const el = root.querySelector(`[data-k="${CSS.escape(snap.key)}"]`);
  if (el) {
    el.focus({ preventScroll: true });
    if (snap.value && el.setSelectionRange) try { el.setSelectionRange(snap.value.start, snap.value.end); } catch { /* 型による */ }
  }
}
