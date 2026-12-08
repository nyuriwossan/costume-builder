/* 編集画面（スマホはボトムシート、PCは右パネル）。
 * 編集は下書き（ui.editor.draft）に対して行い、「留める」で初めて設計データへ確定する。
 * キャンセル・閉じる・戻るでは設計データは変わらない。 */
import { h, button } from './dom.js';
import { chipGroup, segmented, colorField, colorPicker, materialField, patternField, swatchStyle } from './widgets.js';
import { catalog, getGarment, getPartType, getDecoration, partLocations, garmentLocations, lengthOptionsFor, getLength, getLocation, getArrangement } from '../catalog/index.js';
import { resolveColor, resolveMaterial, partValues, axisActive, effectiveLayer } from '../model/resolve.js';
import { partSummaryJa } from '../gen/compose.js';
import * as O from '../model/ops.js';
import { clone } from '../model/schema.js';

const SIDE_JA = { both: '', left: '（左）', right: '（右）' };

function shell(app, { title, crumb, body, actions }) {
  return [
    h('div', { class: 'grab', 'aria-hidden': 'true' }),
    h('div', { class: 'editor' },
      h('h2', { class: 'editor-title', tabindex: '-1', text: title }),
      crumb ? h('p', { class: 'crumb', text: crumb }) : null,
      ...body),
    h('div', { class: 'editor-actions' }, ...actions)
  ];
}
const cancelBtn = (app, label = 'キャンセル') => button(label, () => app.closeEditor(), { class: 'btn', 'data-k': 'ed:cancel' });
const garmentOf = (app, gIid) => app.store.get().garments.find((g) => g.iid === gIid);
const garmentIndex = (app, gIid) => app.store.get().garments.findIndex((g) => g.iid === gIid);
const crumbFor = (app, gIid, suffix) => `衣装 ${garmentIndex(app, gIid) + 1} ${getGarment(garmentOf(app, gIid)?.catalogId)?.labelJa || ''} ${suffix}`;

/* 編集中の下書きを変えて再描画する（設計データは変えない） */
const mutate = (app, fn) => { fn(app.ui.editor); app.render(); };
const resetSubUi = (app) => { for (const k of Object.keys(app.ui.expand)) if (/^(deco:|dc|dm|dloc|darr|dqty|dsize)/.test(k)) delete app.ui.expand[k]; };
const uiState = (app) => ({ ui: app.ui.expand, setUi: (patch) => { Object.assign(app.ui.expand, patch); app.render(); } });

export function renderEditor(app) {
  const ed = app.ui.editor;
  if (ed.kind === 'part') return ed.sub ? decorationEditor(app, ed.sub, { nested: ed }) : partEditor(app, ed);
  if (ed.kind === 'deco') return decorationEditor(app, ed, {});
  if (ed.kind === 'garment') return garmentEditor(app, ed);
  if (ed.kind === 'palette') return paletteEditor(app, ed);
  if (ed.kind === 'menu') return garmentMenu(app, ed);
  if (ed.kind === 'basechange') return baseChange(app, ed);
  if (ed.kind === 'dormant') return dormantList(app, ed);
  if (ed.kind === 'rename') return renameEditor(app, ed);
  return [];
}

/* ---------- パーツ ---------- */
function partEditor(app, ed) {
  const g = garmentOf(app, ed.gIid);
  if (!g) { app.ui.editor = null; return []; }
  const entry = getGarment(g.catalogId);
  const d = ed.draft;
  const pt = getPartType(d.type);
  const merged = pt.mergeIntoGarment || (pt.mergeIntoHead && entry && entry.en === pt.mergeIntoHead);
  const v = partValues(d);
  const { ui, setUi } = uiState(app);
  const body = [h('p', { class: 'field-note', text: '選んだ項目をもう一度押すと、未設定に戻ります。設定しない項目は出力されません。' })];
  if (merged) body.push(h('p', { class: 'field-note', text: `この部位は衣服名にまとめて出力します（例：wide-leg trousers）。色・素材は「衣装を編集」で設定してください。` }));
  if (v.exclusive) body.push(h('p', { class: 'field-note field-note--strong', text: `「${v.exclusive.opt.labelJa}」を選んでいる間、ほかの項目は休止します（値は残ります）。` }));
  for (const axis of pt.axes) {
    const k = `ax:${axis.key}`;
    const val = d.values[axis.key];
    if (!axisActive(d, axis)) {
      if (val) {
        const opt = axis.options.find((o) => o.id === val);
        const cond = axis.showWhen.in.map((id) => pt.axes.find((a) => a.key === axis.showWhen.axis).options.find((o) => o.id === id)?.labelJa).join('・');
        body.push(h('p', { class: 'field-note', text: `${axis.labelJa}：${opt ? opt.labelJa : val}（${cond}のときに有効。値は残っています）` }));
      }
      continue;
    }
    body.push(chipGroup({ k, label: axis.labelJa, options: axis.options, value: val, multi: axis.multi, limit: 10, expanded: !!ui[k],
      onExpand: () => setUi({ [k]: true }),
      onChange: (next) => mutate(app, (e) => { if (next == null || (Array.isArray(next) && !next.length)) delete e.draft.values[axis.key]; else e.draft.values[axis.key] = next; }) }));
  }
  if (pt.sideCapable) {
    if (d.pairId) body.push(h('div', { class: 'field' }, h('h3', { class: 'field-label', text: '左右' }), h('p', { class: 'field-note', text: `左右別に設定しています。いまは${d.side === 'left' ? '左' : '右'}側を編集中です。反対側は別の札から編集できます。` })));
    else body.push(segmented({ k: 'side', label: '左右', value: ed.split ? 'pair' : d.side,
      options: [{ id: 'both', labelJa: '両側共通' }, { id: 'left', labelJa: '左のみ' }, { id: 'right', labelJa: '右のみ' }, { id: 'pair', labelJa: '左右別' }],
      onChange: (s) => mutate(app, (e) => { e.split = s === 'pair'; e.draft.side = s === 'pair' ? 'both' : s; }) }));
    if (ed.split) body.push(h('p', { class: 'field-note', text: '留めると左右2つの札に分かれ、それぞれ別に編集できます（いまの内容は両方へ写します）。' }));
  }
  if (!merged) {
    const res = resolveColor(app.store.get(), g, d.color);
    body.push(colorField({ k: 'pc', label: pt.colorAxis ? '色（帯・ベルトに付きます）' : '色', value: d.color, allowGarment: true, resolved: res, ui, setUi,
      onChange: (c) => mutate(app, (e) => { if (c) e.draft.color = c; else delete e.draft.color; }) }));
    const gm = resolveMaterial(g, g.material);
    body.push(materialField({ k: 'pm', value: d.material, allowInherit: true, garmentMaterialLabel: gm && gm.labelJa,
      onChange: (m) => mutate(app, (e) => { if (m) e.draft.material = m; else delete e.draft.material; }) }));
    body.push(patternField({ k: 'pp', value: d.patterns, onChange: (p) => mutate(app, (e) => { e.draft.patterns = p; }) }));
  }
  // この部位の装飾
  const decos = d.decorations || [];
  body.push(h('div', { class: 'field' },
    h('h3', { class: 'field-label', text: `この${pt.labelJa}の装飾` }),
    decos.length ? h('ul', { class: 'deco-list' }, decos.map((x, i) => decoRow(app, g, x, {
      edit: () => { resetSubUi(app); mutate(app, (e) => { e.sub = { draft: clone(x), isNew: false, index: i }; }); },
      dup: () => mutate(app, (e) => { e.draft.decorations.splice(i + 1, 0, { ...clone(x), iid: O.newDecorationDraft().iid }); }),
      remove: () => mutate(app, (e) => { e.draft.decorations.splice(i, 1); }),
      k: 'pdeco:' + x.iid
    }))) : h('p', { class: 'field-note', text: 'まだ装飾はありません。' }),
    button([h('span', { class: 'pin-plus', 'aria-hidden': 'true', text: '＋' }), `${pt.labelJa}に装飾を付ける`],
      () => { resetSubUi(app); mutate(app, (e) => { e.sub = { draft: O.newDecorationDraft(), isNew: true }; }); }, { class: 'addline', 'data-k': 'ed:adddeco' })));
  const commit = () => {
    const label = `${pt.labelJa}を${ed.isNew ? '追加' : '変更'}`;
    const ok = app.commit((o) => {
      if (ed.split) { const [L, R] = O.splitPartSides(ed.draft); return O.commitPartPair(o, ed.gIid, L, R); }
      return O.commitPart(o, ed.gIid, ed.draft);
    }, label);
    if (ok) app.closeEditor();
  };
  const actions = [cancelBtn(app), button('この内容で留める', commit, { class: 'btn btn--ink', 'data-k': 'ed:commit' })];
  if (!ed.isNew) actions.unshift(button('この部位を外す', () => {
    const n = (d.decorations || []).length;
    if (app.commit((o) => O.removePart(o, ed.gIid, d.iid), `${pt.labelJa}${n ? `（装飾${n}件を含む）` : ''}を削除`)) app.closeEditor();
  }, { class: 'btn btn--danger', 'data-k': 'ed:remove' }));
  return shell(app, { title: pt.labelJa + SIDE_JA[d.side] + (ed.isNew ? 'を付ける' : ''), crumb: crumbFor(app, ed.gIid, 'の部位'), body, actions });
}

function decoRow(app, g, x, { edit, dup, remove, k }) {
  const def = getDecoration(x.catalogId);
  const where = [x.location && getLocation(x.location)?.labelJa, x.arrangement && getArrangement(x.arrangement)?.labelJa].filter(Boolean).join('・');
  const res = resolveColor(app.store.get(), g, x.color);
  return h('li', { class: 'deco-row' },
    h('i', { class: 'dot', style: swatchStyle(res && (res.hex || res.color?.hex)), 'aria-hidden': 'true' }),
    h('span', { class: 'deco-text' }, h('b', { text: def ? def.labelJa : '種類未選択' }), where ? h('small', { text: where }) : null),
    button('編集', edit, { class: 'btn btn--sm', 'data-k': k + ':edit', 'aria-label': `${def ? def.labelJa : '装飾'}を編集` }),
    button('複製', dup, { class: 'btn btn--sm', 'data-k': k + ':dup', 'aria-label': `${def ? def.labelJa : '装飾'}を複製` }),
    button('外す', remove, { class: 'btn btn--sm btn--danger', 'data-k': k + ':remove', 'aria-label': `${def ? def.labelJa : '装飾'}を外す` }));
}

/* ---------- 装飾 ---------- */
const DECO_GROUPS = [...new Set(catalog.decorations.map((d) => d.groupJa || 'その他'))];
function decorationEditor(app, ed, { nested }) {
  const gIid = nested ? nested.gIid : ed.target.garment;
  const g = garmentOf(app, gIid);
  if (!g) { app.ui.editor = null; return []; }
  const partType = nested ? getPartType(nested.draft.type) : (ed.target.part ? getPartType(g.parts.find((p) => p.iid === ed.target.part)?.type) : null);
  const d = ed.draft;
  const def = getDecoration(d.catalogId);
  const { ui, setUi } = uiState(app);
  const set = (fn) => { fn(d); app.render(); };
  const q = ui['deco:q'] || '';
  const grp = ui['deco:grp'] || (def ? def.groupJa || 'その他' : DECO_GROUPS[0]);
  const list = q ? catalog.decorations.filter((x) => (x.labelJa + ' ' + x.shortPrompt).toLowerCase().includes(q.toLowerCase().normalize('NFKC')))
    : catalog.decorations.filter((x) => (x.groupJa || 'その他') === grp);
  const locs = partType ? partLocations(partType.id) : garmentLocations(g.catalogId);
  const body = [
    def && !ui['deco:pick'] ? h('div', { class: 'field' }, h('h3', { class: 'field-label', text: '種類' }),
      h('p', { class: 'chosen' }, h('b', { text: def.labelJa }), h('span', { class: 'chosen-en', lang: 'en', text: def.shortPrompt }),
        button('種類を変える', () => setUi({ 'deco:pick': true }), { class: 'btn btn--sm', 'data-k': 'deco:change' }))) :
    h('div', { class: 'field' }, h('h3', { class: 'field-label', text: '種類' }),
      def ? h('p', { class: 'chosen' }, '選択中：', h('b', { text: def.labelJa })) : h('p', { class: 'field-note', text: '装飾の種類を選んでください。' }),
      h('label', { class: 'search search--small' }, h('span', { class: 'visually-hidden', text: '装飾を検索' }),
        h('input', { type: 'search', placeholder: '装飾を検索（例：レース、ribbon）', value: q, 'data-k': 'deco:q', oninput: (e) => { ui['deco:q'] = e.target.value; app.render(); } })),
      q ? null : h('div', { class: 'chips chips--tight', role: 'group', 'aria-label': '装飾の分類' }, DECO_GROUPS.map((x) =>
        button(x, () => setUi({ 'deco:grp': x }), { class: 'chip chip--small', 'aria-pressed': String(grp === x), 'data-k': 'deco:grp:' + x }))),
      h('div', { class: 'chips', role: 'group', 'aria-label': '装飾の種類' }, list.map((x) =>
        button(x.labelJa, () => { d.catalogId = x.id; ui['deco:pick'] = false; ui['deco:q'] = ''; app.render(); }, { class: 'chip', 'aria-pressed': String(d.catalogId === x.id), 'data-k': 'deco:t:' + x.id }))),
      q && !list.length ? h('p', { class: 'empty', text: '見つかりませんでした。' }) : null),
    chipGroup({ k: 'dloc', label: partType ? `位置（${partType.labelJa}の中）` : '位置', options: locs, value: d.location,
      note: partType && !locs.length ? `位置を選ばない場合は「${partType.labelJa}」全体に付きます。` : partType ? '選ばない場合は部位全体に付きます。' : null,
      onChange: (x) => set((y) => { if (x) y.location = x; else delete y.location; }) }),
    chipGroup({ k: 'darr', label: '配置', options: catalog.arrangements, value: d.arrangement, onChange: (x) => set((y) => { if (x) y.arrangement = x; else delete y.arrangement; }) }),
    def && def.uncountable ? null : segmented({ k: 'dqty', label: '数量', value: d.quantity || 'none',
      options: [{ id: 'none', labelJa: '指定なし' }, ...catalog.decorationQuantities.map((x) => ({ id: x.id, labelJa: x.labelJa }))],
      onChange: (x) => set((y) => { if (x === 'none') delete y.quantity; else y.quantity = x; }) }),
    segmented({ k: 'dsize', label: '大きさ', value: d.size || 'none',
      options: [{ id: 'none', labelJa: '指定なし' }, ...catalog.decorationSizes.map((x) => ({ id: x.id, labelJa: x.labelJa }))],
      onChange: (x) => set((y) => { if (x === 'none') delete y.size; else y.size = x; }) }),
    colorField({ k: 'dc', value: d.color, allowGarment: true, resolved: resolveColor(app.store.get(), g, d.color), ui, setUi,
      onChange: (c) => set((y) => { if (c) y.color = c; else delete y.color; }) }),
    materialField({ k: 'dm', value: d.material, allowInherit: true, garmentMaterialLabel: resolveMaterial(g, g.material)?.labelJa,
      onChange: (m) => set((y) => { if (m) y.material = m; else delete y.material; }) })
  ];
  const ready = !!d.catalogId;
  const title = (def ? def.labelJa : '装飾') + (ed.isNew ? 'を付ける' : 'を編集');
  const crumb = nested ? crumbFor(app, gIid, `› ${getPartType(nested.draft.type).labelJa}の装飾`) : crumbFor(app, gIid, partType ? `› ${partType.labelJa}の装飾` : 'の装飾');
  if (nested) {
    return shell(app, { title, crumb, body: [...body, ready ? null : h('p', { class: 'field-note', text: '種類を選ぶと決定できます。' })], actions: [
      button('取り消して戻る', () => mutate(app, (e) => { e.sub = null; }), { class: 'btn', 'data-k': 'ed:subcancel' }),
      button('装飾を決める', () => mutate(app, (e) => {
        if (e.sub.isNew) e.draft.decorations.push(clone(d)); else e.draft.decorations[e.sub.index] = clone(d);
        e.sub = null;
      }), { class: 'btn btn--ink', disabled: !ready, 'data-k': 'ed:subcommit' })] });
  }
  const actions = [cancelBtn(app), button('この内容で留める', () => {
    if (app.commit((o) => O.commitDecoration(o, ed.target, d), `${def.labelJa}を${ed.isNew ? '追加' : '変更'}`)) app.closeEditor();
  }, { class: 'btn btn--ink', disabled: !ready, 'data-k': 'ed:commit' })];
  if (!ed.isNew) {
    actions.unshift(button('外す', () => { if (app.commit((o) => O.removeDecoration(o, ed.target, d.iid), `${def ? def.labelJa : '装飾'}を削除`)) app.closeEditor(); }, { class: 'btn btn--danger', 'data-k': 'ed:remove' }),
      button('複製', () => { if (app.commit((o) => O.duplicateDecoration(o, ed.target, d.iid).outfit, `${def ? def.labelJa : '装飾'}を複製`)) app.closeEditor(); }, { class: 'btn', 'data-k': 'ed:dup' }));
  }
  return shell(app, { title, crumb, body: [...body, ready ? null : h('p', { class: 'field-note', text: '種類を選ぶと留められます。' })], actions });
}

/* ---------- 衣装（色・素材・柄・シルエット・丈） ---------- */
function garmentEditor(app, ed) {
  const g = garmentOf(app, ed.gIid);
  if (!g) { app.ui.editor = null; return []; }
  const entry = getGarment(g.catalogId);
  const d = ed.draft;
  const { ui, setUi } = uiState(app);
  const set = (fn) => { fn(d); app.render(); };
  const lengths = lengthOptionsFor(g.catalogId);
  const { layer, confirmed } = effectiveLayer(g);
  const body = [
    colorField({ k: 'gc', label: '主色', value: d.color, allowGarment: false, resolved: resolveColor(app.store.get(), d, d.color), ui, setUi, onChange: (c) => set((x) => { if (c) x.color = c; else delete x.color; }) }),
    colorField({ k: 'gs', label: '副色（差し色として出力）', value: d.subColor, allowGarment: false, resolved: resolveColor(app.store.get(), d, d.subColor), ui, setUi, onChange: (c) => set((x) => { if (c) x.subColor = c; else delete x.subColor; }) }),
    materialField({ k: 'gm', value: d.material, allowInherit: false, onChange: (m) => set((x) => { if (m) x.material = m; else delete x.material; }) }),
    patternField({ k: 'gp', value: d.patterns, onChange: (p) => set((x) => { x.patterns = p; }) }),
    chipGroup({ k: 'gfit', label: 'シルエット', options: catalog.fits, value: d.fit, limit: 8, expanded: !!ui.gfit, onExpand: () => setUi({ gfit: true }), onChange: (x) => set((y) => { if (x) y.fit = x; else delete y.fit; }) }),
    lengths.length ? chipGroup({ k: 'glen', label: '丈', options: lengths, value: d.length, onChange: (x) => set((y) => { if (x) y.length = x; else delete y.length; }),
      note: d.length && !lengths.some((l) => l.id === d.length) ? `「${getLength(d.length)?.labelJa}」はこの衣装では選べないため休止中です。` : null }) : null,
    h('div', { class: 'field' }, h('h3', { class: 'field-label', text: '重ね着の層' }),
      h('p', { class: 'field-note', text: `${layer ? layer.labelJa : '不明'}${confirmed ? '' : '（カタログ既定）'}。重ね着の関係の指定は次の段階で追加します。一覧の並び順を変えても英文の重ね着は変わりません。` }))
  ];
  return shell(app, { title: (entry ? entry.labelJa : '衣装') + 'を編集', crumb: `衣装 ${garmentIndex(app, g.iid) + 1}`, body, actions: [cancelBtn(app),
    button('この内容で留める', () => {
      const patch = {};
      for (const key of ['color', 'subColor', 'material', 'patterns', 'fit', 'length']) patch[key] = d[key] === undefined ? null : d[key];
      if (app.commit((o) => O.updateGarment(o, g.iid, patch), `${entry ? entry.labelJa : '衣装'}を変更`)) app.closeEditor();
    }, { class: 'btn btn--ink', 'data-k': 'ed:commit' })] });
}

/* ---------- セットの配色 ---------- */
function paletteEditor(app, ed) {
  const { ui, setUi } = uiState(app);
  const body = [h('p', { class: 'field-note', text: '衣装・パーツ・装飾の色を「連動」にすると、ここで決めた色に追従します。個別に指定した色は変わりません。' })];
  for (const role of catalog.colorRoles) {
    const v = ed.draft[role.id];
    const c = v && v.colorId && catalog.colors.find((x) => x.id === v.colorId);
    const open = !!ui['pal:' + role.id];
    body.push(h('div', { class: 'field pal-row' },
      button([h('i', { class: 'dot', style: swatchStyle(v && (v.hex || (c && c.hex))), 'aria-hidden': 'true' }), h('b', { text: role.labelJa }),
        h('span', { text: v ? [c && c.labelJa, v.hex].filter(Boolean).join(' ') : '未設定' })],
      () => setUi({ ['pal:' + role.id]: !open }), { class: 'pal-toggle', 'aria-expanded': String(open), 'data-k': 'pal:' + role.id }),
      open ? colorPicker({ k: 'palc:' + role.id, value: v || {}, ui, setUi, onChange: (nv) => { ed.draft[role.id] = nv.colorId || nv.hex ? nv : null; app.render(); } }) : null,
      open && v ? button('この色を未設定に戻す', () => { ed.draft[role.id] = null; app.render(); }, { class: 'btn btn--sm', 'data-k': 'pal:' + role.id + ':clear' }) : null));
  }
  return shell(app, { title: 'セットの配色', body, actions: [cancelBtn(app), button('この内容で留める', () => {
    if (app.commit((o) => catalog.colorRoles.reduce((acc, r) => O.setPaletteRole(acc, r.id, ed.draft[r.id]), o), 'セットの配色を変更')) app.closeEditor();
  }, { class: 'btn btn--ink', 'data-k': 'ed:commit' })] });
}

/* ---------- 衣装の操作メニュー ---------- */
function garmentMenu(app, ed) {
  const o = app.store.get();
  const g = garmentOf(app, ed.gIid);
  if (!g) { app.ui.editor = null; return []; }
  const i = garmentIndex(app, g.iid);
  const entry = getGarment(g.catalogId);
  const name = entry ? entry.labelJa : '衣装';
  const nParts = g.parts.length, nDeco = g.decorations.length + g.parts.reduce((n, p) => n + (p.decorations || []).length, 0);
  const item = (label, fn, k, cls = '') => button(label, fn, { class: 'menu-item ' + cls, 'data-k': 'menu:' + k, disabled: cls === 'is-disabled' });
  return shell(app, { title: name + 'の操作', crumb: `衣装 ${i + 1}`, body: [h('div', { class: 'menu' },
    item('色・素材・丈を編集', () => app.openEditor({ kind: 'garment', gIid: g.iid, draft: clone(g) }, `card:${g.iid}:menu`), 'edit'),
    item('ベースを変更', () => app.go('pick', { pick: { query: '', group: null, style: null, mode: 'change', garment: g.iid } }), 'base'),
    item('複製する（部位・装飾ごと）', () => { if (app.commit((x) => O.duplicateGarment(x, g.iid).outfit, `${name}を複製`)) app.closeEditor(); }, 'dup'),
    item('一覧で上へ', () => { if (app.commit((x) => O.moveGarment(x, g.iid, -1), '並び順を変更')) app.closeEditor(); }, 'up', i === 0 ? 'is-disabled' : ''),
    item('一覧で下へ', () => { if (app.commit((x) => O.moveGarment(x, g.iid, 1), '並び順を変更')) app.closeEditor(); }, 'down', i === o.garments.length - 1 ? 'is-disabled' : ''),
    h('p', { class: 'field-note', text: '並び順は表示上の順序で、重ね着の関係は変わりません。' }),
    item(`削除する（部位${nParts}・装飾${nDeco}も消えます）`, () => {
      if (app.commit((x) => O.removeGarment(x, g.iid), `${name}（部位${nParts}・装飾${nDeco}）を削除`)) app.closeEditor();
    }, 'remove', 'menu-item--danger'))], actions: [cancelBtn(app, '閉じる')] });
}

function baseChange(app, ed) {
  const g = garmentOf(app, ed.gIid);
  const from = getGarment(g.catalogId), to = getGarment(ed.catalogId);
  const label = (p) => { const s = partSummaryJa(p); return `${s.label}${s.side ? '（' + s.side + '）' : ''}：${s.values.join('・') || '形は未設定'}`; };
  const list = (title, parts, note) => parts.length ? h('div', { class: 'field' }, h('h3', { class: 'field-label', text: `${title}（${parts.length}）` }),
    note ? h('p', { class: 'field-note', text: note }) : null, h('ul', { class: 'plain-list' }, parts.map((p) => h('li', { text: label(p) })))) : null;
  return shell(app, { title: 'ベースを変更しますか', crumb: `${from?.labelJa} → ${to?.labelJa}`, body: [
    list('そのまま残る部位', ed.plan.keep),
    list('休止する部位', ed.plan.dormant, '新しいベースには付けられないため出力しません。データは消さずに残し、ベースを戻すと復元します。'),
    list('休止から戻る部位', ed.plan.restore),
    !ed.plan.keep.length && !ed.plan.dormant.length && !ed.plan.restore.length ? h('p', { class: 'field-note', text: '付けている部位はありません。' }) : null,
    h('p', { class: 'field-note', text: '色・素材・装飾はそのまま引き継ぎます。' })
  ], actions: [cancelBtn(app), button('ベースを変更する', () => {
    if (app.commit((o) => O.changeBase(o, g.iid, ed.catalogId), `ベースを「${to.labelJa}」へ変更`)) app.closeEditor();
  }, { class: 'btn btn--ink', 'data-k': 'ed:commit' })] });
}

function dormantList(app, ed) {
  const g = garmentOf(app, ed.gIid);
  if (!g) { app.ui.editor = null; return []; }
  return shell(app, { title: '休止中のパーツ', crumb: crumbFor(app, g.iid, ''), body: [
    h('p', { class: 'field-note', text: 'いまのベースには付けられないため出力していません。ベースを戻すと自動で復元します。不要なら削除できます。' }),
    g.dormant.length ? h('ul', { class: 'deco-list' }, g.dormant.map((p) => {
      const s = partSummaryJa(p);
      return h('li', { class: 'deco-row' }, h('span', { class: 'deco-text' }, h('b', { text: s.label + (s.side ? '（' + s.side + '）' : '') }), h('small', { text: s.values.join('・') || '形は未設定' })),
        button('削除', () => app.commit((o) => O.discardDormant(o, g.iid, p.iid), `休止中の${s.label}を削除`), { class: 'btn btn--sm btn--danger', 'data-k': 'dormant:' + p.iid }));
    })) : h('p', { class: 'field-note', text: '休止中のパーツはありません。' })
  ], actions: [cancelBtn(app, '閉じる')] });
}

function renameEditor(app, ed) {
  const save = () => { if (app.commit((o) => O.rename(o, ed.draft), '名前を変更')) app.closeEditor(); };
  return shell(app, { title: '衣装セットの名前', body: [h('label', { class: 'select-label' }, '名前',
    h('input', { type: 'text', value: ed.draft || '', maxlength: '80', 'data-k': 'rename', placeholder: '例：春の制服風セット',
      oninput: (e) => { ed.draft = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } } }))],
  actions: [cancelBtn(app), button('保存', save, { class: 'btn btn--ink', 'data-k': 'ed:commit' })] });
}
