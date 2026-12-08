/* 色・素材の継承の解決。連動先が空なら色を付けない（補完しない）。 */
import { getColor, getMaterial, getGarment, getLayer, getPartType, getAxis } from '../catalog/index.js';

/** @returns {null | {color: object|null, hex: string|null, via: string}} */
export function resolveColor(outfit, garment, ref, depth = 0) {
  if (!ref || depth > 4) return null;
  if (ref.mode === 'custom') {
    const color = ref.colorId ? getColor(ref.colorId) : null;
    const hex = ref.hex || null;
    return color || hex ? { color, hex, via: 'custom' } : null;
  }
  if (ref.mode === 'inherit') {
    if (ref.scope === 'set') {
      const v = outfit.palette && outfit.palette[ref.role];
      if (!v) return null;
      const color = v.colorId ? getColor(v.colorId) : null;
      return color || v.hex ? { color, hex: v.hex || null, via: 'set:' + ref.role } : null;
    }
    if (ref.scope === 'garment' && garment) {
      const target = ref.role === 'sub' ? garment.subColor : garment.color;
      const r = resolveColor(outfit, null, target, depth + 1);
      return r ? { ...r, via: 'garment:' + ref.role } : null;
    }
  }
  return null;
}
export function resolveMaterial(garment, ref) {
  if (!ref) return null;
  if (ref.mode === 'custom') return getMaterial(ref.materialId);
  if (ref.mode === 'inherit' && garment) return resolveMaterial(null, garment.material);
  return null;
}
/** 層：ユーザーが確定した値があればそれ、なければカタログ由来の初期値（由来を区別して返す） */
export function effectiveLayer(garment) {
  if (garment.layer) return { layer: getLayer(garment.layer), confirmed: true };
  const entry = getGarment(garment.catalogId);
  return { layer: entry ? getLayer(entry.layer) : null, confirmed: false };
}

/** 軸の表示条件（showWhen）を満たすか */
export function axisActive(part, axis) {
  if (!axis.showWhen) return true;
  const v = part.values[axis.showWhen.axis];
  const vals = Array.isArray(v) ? v : v ? [v] : [];
  return vals.some((id) => axis.showWhen.in.includes(id));
}
/** パーツの軸の値を、定義に存在するものだけ option で返す。未知IDは unknown に分ける。 */
export function partValues(part) {
  const pt = getPartType(part.type);
  const out = { active: [], dormant: [], unknown: [], exclusive: null };
  if (!pt) return out;
  for (const axis of pt.axes) {
    const raw = part.values[axis.key];
    const ids = Array.isArray(raw) ? raw : raw ? [raw] : [];
    for (const id of ids) {
      const opt = axis.options.find((o) => o.id === id);
      if (!opt) { out.unknown.push({ axis: axis.key, id }); continue; }
      const entry = { axis, opt };
      if (!axisActive(part, axis)) out.dormant.push(entry); else out.active.push(entry);
      if (opt.exclusive && !out.exclusive && axisActive(part, axis)) out.exclusive = entry;
    }
  }
  if (out.exclusive) {
    // 「なし」が選ばれている間、他の軸の値は休止（保持はする）
    out.dormant.push(...out.active.filter((e) => e !== out.exclusive));
    out.active = [out.exclusive];
  }
  return out;
}
export { getAxis };
