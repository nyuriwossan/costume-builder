/* 編集画面の部品：選択チップ・切替・色・素材・柄 */
import { h, button } from './dom.js';
import { catalog, getColor } from '../catalog/index.js';

/** 選択チップ。single のとき、選択中をもう一度押すと未設定へ戻る */
export function chipGroup({ k, label, options, value, multi = false, onChange, limit = 0, expanded = false, onExpand, disabled = false, note }) {
  const selected = new Set(Array.isArray(value) ? value : value ? [value] : []);
  const visible = limit && !expanded ? options.filter((o, i) => i < limit || selected.has(o.id)) : options;
  const group = h('div', { class: 'chips', role: 'group', 'aria-label': label });
  for (const o of visible) {
    const on = selected.has(o.id);
    group.appendChild(button(o.labelJa, () => {
      if (multi) onChange(on ? [...selected].filter((x) => x !== o.id) : [...selected, o.id]);
      else onChange(on ? null : o.id);
    }, { class: 'chip', 'aria-pressed': String(on), 'data-k': `${k}:${o.id}`, disabled }));
  }
  const hidden = options.length - visible.length;
  return h('div', { class: 'field' },
    h('h3', { class: 'field-label' }, label, multi ? h('small', { text: '（複数可）' }) : null),
    note ? h('p', { class: 'field-note', text: note }) : null,
    group,
    hidden > 0 ? button(`ほかの候補を表示（${hidden}）`, onExpand, { class: 'more-link', 'data-k': k + ':more' }) : null);
}

/** 横並びの切替（ラジオの代わり）。項目は少数に限る */
export function segmented({ k, label, options, value, onChange }) {
  return h('div', { class: 'field' },
    label ? h('h3', { class: 'field-label', text: label }) : null,
    h('div', { class: 'seg', role: 'group', 'aria-label': label || '' },
      options.map((o) => button(o.labelJa, () => onChange(o.id), { 'aria-pressed': String(value === o.id), 'data-k': `${k}:${o.id}` }))));
}

export const swatchStyle = (hex) => ({ background: hex || 'transparent' });

/* 色の連動先の候補 */
export function linkTargets({ allowGarment }) {
  const set = catalog.colorRoles.map((r) => ({ id: 'set:' + r.id, labelJa: 'セットの' + r.labelJa, scope: 'set', role: r.id }));
  const garment = [{ id: 'garment:main', labelJa: '衣装の主色', scope: 'garment', role: 'main' }, { id: 'garment:sub', labelJa: '衣装の副色', scope: 'garment', role: 'sub' }];
  return allowGarment ? [...garment, ...set] : set;
}

/**
 * 色の三態：指定なし／連動／個別（色名とHEXを独立に保存）
 * resolved … 現在の解決結果（見本表示用）
 */
export function colorField({ k, label = '色', value, onChange, allowGarment, resolved, ui, setUi }) {
  const mode = value ? value.mode : 'none';
  const parts = [segmented({ k: k + ':mode', label, value: mode,
    options: [{ id: 'none', labelJa: '指定なし' }, { id: 'inherit', labelJa: '連動' }, { id: 'custom', labelJa: '個別指定' }],
    onChange: (m) => {
      if (m === 'none') onChange(undefined);
      else if (m === 'inherit') onChange({ mode: 'inherit', scope: allowGarment ? 'garment' : 'set', role: allowGarment ? 'main' : 'primary' });
      else onChange({ mode: 'custom' });
    } })];
  if (mode === 'none') parts.push(h('p', { class: 'field-note', text: '色を出力しません。' }));
  if (mode === 'inherit') {
    const targets = linkTargets({ allowGarment });
    const cur = value.scope + ':' + value.role;
    parts.push(h('div', { class: 'chips', role: 'group', 'aria-label': '連動先' }, targets.map((t) =>
      button(t.labelJa, () => onChange({ mode: 'inherit', scope: t.scope, role: t.role }), { class: 'chip', 'aria-pressed': String(cur === t.id), 'data-k': `${k}:link:${t.id}` }))));
    parts.push(h('p', { class: 'resolved' },
      h('i', { class: 'dot', style: swatchStyle(resolved && (resolved.hex || (resolved.color && resolved.color.hex))), 'aria-hidden': 'true' }),
      resolved ? `いまの色：${[resolved.color && resolved.color.labelJa, resolved.hex].filter(Boolean).join(' ')}` : '連動先の色が未設定のため、色は出力されません。'));
  }
  if (mode === 'custom') parts.push(colorPicker({ k, value, onChange: (v) => onChange({ mode: 'custom', ...v }), ui, setUi }));
  return h('div', { class: 'field color-field' }, parts);
}

/** 色名の見本（系統ごと）＋HEX入力。色名とHEXは独立 */
export function colorPicker({ k, value = {}, onChange, ui, setUi }) {
  const fam = ui[k + ':fam'] || (value.colorId && getColor(value.colorId) ? getColor(value.colorId).family : 'white');
  const fams = catalog.colorFamilies;
  const sel = value.colorId;
  const hexKey = k + ':hexdraft';
  const hexDraft = ui[hexKey] !== undefined ? ui[hexKey] : value.hex || '';
  const err = ui[hexKey + ':err'];
  const setHex = () => {
    const raw = String(ui[hexKey] !== undefined ? ui[hexKey] : '').trim().normalize('NFKC').replace(/^#/, '');
    if (!raw) { const v = { ...value }; delete v.hex; delete v.mode; onChange(v); setUi({ [hexKey]: undefined, [hexKey + ':err']: null }); return; }
    const six = /^[0-9a-fA-F]{3}$/.test(raw) ? raw.split('').map((c) => c + c).join('') : raw;
    if (!/^[0-9a-fA-F]{6}$/.test(six)) { setUi({ [hexKey + ':err']: '#RRGGBB の形で入力してください（例：#2A3A63）。' }); return; }
    const v = { ...value, hex: '#' + six.toUpperCase() }; delete v.mode;
    onChange(v); setUi({ [hexKey]: undefined, [hexKey + ':err']: null });
  };
  return h('div', { class: 'picker' },
    h('div', { class: 'chips chips--tight', role: 'group', 'aria-label': '色の系統' }, fams.map((f) =>
      button(f.labelJa, () => setUi({ [k + ':fam']: f.id }), { class: 'chip chip--small', 'aria-pressed': String(fam === f.id), 'data-k': `${k}:fam:${f.id}` }))),
    h('div', { class: 'swatches', role: 'group', 'aria-label': '色名' }, catalog.colors.filter((c) => c.family === fam).map((c) =>
      button([h('i', { class: 'dot', style: swatchStyle(c.hex), 'aria-hidden': 'true' }), c.labelJa], () => {
        const v = { ...value }; delete v.mode;
        if (sel === c.id) delete v.colorId; else v.colorId = c.id;
        onChange(v);
      }, { class: 'swatch', 'aria-pressed': String(sel === c.id), 'data-k': `${k}:c:${c.id}` }))),
    h('div', { class: 'hex-row' },
      h('label', { class: 'hex-label' }, 'HEX（任意）',
        h('input', { type: 'text', inputmode: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: '9',
          placeholder: '#RRGGBB', value: hexDraft, 'data-k': k + ':hex', 'aria-describedby': err ? k + ':hexerr' : null,
          oninput: (e) => { ui[hexKey] = e.target.value; },
          onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); setHex(); } } })),
      button('HEXを設定', setHex, { class: 'btn btn--sm', 'data-k': k + ':hexset' })),
    err ? h('p', { class: 'field-error', id: k + ':hexerr', role: 'alert', text: err }) : null,
    h('p', { class: 'field-note', text: '色名とHEXは別々に保存します。HEXは「色名＋HEX」表示のときだけ出力されます。' }));
}

/** 素材の三態：指定なし／衣装と同じ（パーツ・装飾のみ）／個別 */
export function materialField({ k, value, onChange, allowInherit, garmentMaterialLabel }) {
  const mode = value ? value.mode : 'none';
  const options = [{ id: 'none', labelJa: '指定なし' }];
  if (allowInherit) options.push({ id: 'inherit', labelJa: '衣装と同じ' });
  options.push({ id: 'custom', labelJa: '個別指定' });
  const out = [segmented({ k: k + ':mode', label: '素材', value: mode, options, onChange: (m) => {
    if (m === 'none') onChange(undefined);
    else if (m === 'inherit') onChange({ mode: 'inherit' });
    else onChange({ mode: 'custom', materialId: value && value.materialId ? value.materialId : catalog.materials[0].id });
  } })];
  if (mode === 'inherit') out.push(h('p', { class: 'field-note', text: garmentMaterialLabel ? `いまの素材：${garmentMaterialLabel}` : '衣装の素材が未設定のため、素材は出力されません。' }));
  if (mode === 'custom') {
    out.push(h('label', { class: 'select-label' }, '素材を選ぶ',
      h('select', { 'data-k': k + ':sel', onchange: (e) => onChange({ mode: 'custom', materialId: e.target.value }) },
        catalog.materials.map((m) => h('option', { value: m.id, selected: m.id === value.materialId, text: m.labelJa })))));
  }
  return h('div', { class: 'field' }, out);
}

export function patternField({ k, value = [], onChange }) {
  return h('div', { class: 'field' }, h('label', { class: 'select-label' }, h('span', { class: 'field-label', text: '柄' }),
    h('select', { 'data-k': k, onchange: (e) => onChange(e.target.value ? [e.target.value] : []) },
      h('option', { value: '', text: '指定なし' }),
      catalog.patterns.map((p) => h('option', { value: p.id, selected: value[0] === p.id, text: p.labelJa })))));
}
