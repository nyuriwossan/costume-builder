/* 衣装セットへの操作。すべて純粋関数で、受け取った衣装セットは変更せず新しいものを返す。
 * 各操作は対象インスタンスだけに作用する（別衣装の同名パーツや同種装飾へ波及しない）。 */
import { createGarment, createPart, createDecoration, clone, PALETTE_ROLES } from './schema.js';
import { newId } from '../core/ids.js';
import { getGarment, getPartType, isPartTypeAllowed } from '../catalog/index.js';

export class OpError extends Error {
  constructor(messageJa) { super(messageJa); this.messageJa = messageJa; }
}
const touch = (o) => { o.updatedAt = new Date().toISOString(); return o; };
function findGarment(o, gIid) {
  const g = o.garments.find((x) => x.iid === gIid);
  if (!g) throw new OpError('対象の衣装が見つかりません');
  return g;
}
function findPart(g, pIid) {
  const p = g.parts.find((x) => x.iid === pIid);
  if (!p) throw new OpError('対象のパーツが見つかりません');
  return p;
}
const sidesOverlap = (a, b) => a === 'both' || b === 'both' || a === b;

/* ---------- 衣装 ---------- */
export function addGarment(outfit, catalogId) {
  if (!getGarment(catalogId)) throw new OpError('カタログにない衣装です: ' + catalogId);
  const o = clone(outfit);
  const g = createGarment(catalogId);
  o.garments.push(g);
  return { outfit: touch(o), iid: g.iid };
}
const GARMENT_FIELDS = ['color', 'subColor', 'material', 'patterns', 'fit', 'length', 'layer'];
export function updateGarment(outfit, gIid, patch) {
  const o = clone(outfit);
  const g = findGarment(o, gIid);
  for (const [k, v] of Object.entries(patch)) {
    if (!GARMENT_FIELDS.includes(k)) throw new OpError('変更できない項目です: ' + k);
    if (v === undefined || v === null) delete g[k]; else g[k] = clone(v);
  }
  return touch(o);
}
export function removeGarment(outfit, gIid) {
  const o = clone(outfit);
  findGarment(o, gIid);
  o.garments = o.garments.filter((g) => g.iid !== gIid);
  o.layering = o.layering.filter((r) => r.over !== gIid && r.under !== gIid);
  return touch(o);
}
/** 一覧の表示順だけを動かす。重ね着の関係（layering）には触れない。 */
export function moveGarment(outfit, gIid, delta) {
  const o = clone(outfit);
  const i = o.garments.findIndex((g) => g.iid === gIid);
  if (i < 0) throw new OpError('対象の衣装が見つかりません');
  const j = Math.max(0, Math.min(o.garments.length - 1, i + delta));
  if (i === j) return outfit;
  const [g] = o.garments.splice(i, 1);
  o.garments.splice(j, 0, g);
  return touch(o);
}
/* 子要素ごと新しいIDで複製する。左右別の相方IDも付け替える。 */
function reissuePart(p, pairMap) {
  const c = clone(p);
  c.iid = newId('p');
  if (c.pairId) { if (!pairMap.has(c.pairId)) pairMap.set(c.pairId, newId('pair')); c.pairId = pairMap.get(c.pairId); }
  c.decorations = (c.decorations || []).map((d) => ({ ...clone(d), iid: newId('d') }));
  return c;
}
export function duplicateGarment(outfit, gIid) {
  const o = clone(outfit);
  const i = o.garments.findIndex((g) => g.iid === gIid);
  if (i < 0) throw new OpError('対象の衣装が見つかりません');
  const pairMap = new Map();
  const c = clone(o.garments[i]);
  c.iid = newId('g');
  c.parts = c.parts.map((p) => reissuePart(p, pairMap));
  c.dormant = c.dormant.map((p) => reissuePart(p, pairMap));
  c.decorations = c.decorations.map((d) => ({ ...clone(d), iid: newId('d') }));
  o.garments.splice(i + 1, 0, c);
  return { outfit: touch(o), iid: c.iid };
}

/* ---------- ベース変更（適用外のパーツは休止。黙って捨てない） ---------- */
export function previewBaseChange(outfit, gIid, catalogId) {
  const g = findGarment(outfit, gIid);
  const keep = [], dormant = [], restore = [];
  for (const p of g.parts) (isPartTypeAllowed(catalogId, p.type) ? keep : dormant).push(p);
  for (const p of g.dormant) {
    const clash = keep.some((k) => k.type === p.type && sidesOverlap(k.side, p.side));
    if (isPartTypeAllowed(catalogId, p.type) && !clash) restore.push(p);
  }
  return { keep, dormant, restore };
}
export function changeBase(outfit, gIid, catalogId) {
  if (!getGarment(catalogId)) throw new OpError('カタログにない衣装です: ' + catalogId);
  const o = clone(outfit);
  const g = findGarment(o, gIid);
  const plan = previewBaseChange(o, gIid, catalogId);
  const restoreIds = new Set(plan.restore.map((p) => p.iid));
  g.catalogId = catalogId;
  g.parts = [...plan.keep, ...plan.restore];
  g.dormant = [...g.dormant.filter((p) => !restoreIds.has(p.iid)), ...plan.dormant];
  // 丈の値は保持する（新しいベースで候補外なら出力側で休止扱い）
  return touch(o);
}
export function discardDormant(outfit, gIid, pIid) {
  const o = clone(outfit);
  const g = findGarment(o, gIid);
  g.dormant = g.dormant.filter((p) => p.iid !== pIid);
  return touch(o);
}

/* ---------- パーツ ---------- */
export function newPartDraft(type, side = 'both') { return createPart(type, side); }

/** 編集画面で確定したパーツを書き戻す（新規なら追加、既存なら置き換え） */
export function commitPart(outfit, gIid, part) {
  const o = clone(outfit);
  const g = findGarment(o, gIid);
  const pt = getPartType(part.type);
  if (!pt) throw new OpError('未知の部位です: ' + part.type);
  if (!isPartTypeAllowed(g.catalogId, part.type)) throw new OpError('この衣装には付けられない部位です');
  if (part.side !== 'both' && !pt.sideCapable) throw new OpError('この部位は左右を分けられません');
  const clash = g.parts.find((p) => p.iid !== part.iid && p.type === part.type && sidesOverlap(p.side, part.side));
  if (clash) throw new OpError('同じ部位がすでにあります');
  const i = g.parts.findIndex((p) => p.iid === part.iid);
  if (i >= 0) g.parts[i] = clone(part); else g.parts.push(clone(part));
  return touch(o);
}
export function removePart(outfit, gIid, pIid) {
  const o = clone(outfit);
  const g = findGarment(o, gIid);
  const p = findPart(g, pIid);
  g.parts = g.parts.filter((x) => x.iid !== pIid);
  if (p.pairId) for (const x of g.parts) if (x.pairId === p.pairId) delete x.pairId; // 相方は残す（左右の設定はそのまま）
  return touch(o);
}
/** 両側共通のパーツを左右別の2つへ分ける。右側は左の深いコピー（新ID）。 */
export function splitPartSides(part) {
  const pairId = newId('pair');
  const left = { ...clone(part), side: 'left', pairId };
  const right = reissuePart({ ...clone(part), side: 'right', pairId: null }, new Map());
  right.pairId = pairId;
  return [left, right];
}
export function commitPartPair(outfit, gIid, left, right) {
  let o = commitPart(outfit, gIid, left);
  o = commitPart(o, gIid, right);
  return o;
}

/* ---------- 装飾（衣装直下 or パーツ直下） ---------- */
export function newDecorationDraft(catalogId = null) { return createDecoration(catalogId); }
function decorationHost(o, target) {
  const g = findGarment(o, target.garment);
  return target.part ? findPart(g, target.part) : g;
}
export function commitDecoration(outfit, target, deco) {
  const o = clone(outfit);
  const host = decorationHost(o, target);
  host.decorations = host.decorations || [];
  const i = host.decorations.findIndex((d) => d.iid === deco.iid);
  if (i >= 0) host.decorations[i] = clone(deco); else host.decorations.push(clone(deco));
  return touch(o);
}
export function removeDecoration(outfit, target, dIid) {
  const o = clone(outfit);
  const host = decorationHost(o, target);
  if (!host.decorations.some((d) => d.iid === dIid)) throw new OpError('対象の装飾が見つかりません');
  host.decorations = host.decorations.filter((d) => d.iid !== dIid);
  return touch(o);
}
export function duplicateDecoration(outfit, target, dIid) {
  const o = clone(outfit);
  const host = decorationHost(o, target);
  const i = host.decorations.findIndex((d) => d.iid === dIid);
  if (i < 0) throw new OpError('対象の装飾が見つかりません');
  const c = { ...clone(host.decorations[i]), iid: newId('d') };
  host.decorations.splice(i + 1, 0, c);
  return { outfit: touch(o), iid: c.iid };
}

/* ---------- セット ---------- */
export function setPaletteRole(outfit, role, value) {
  if (!PALETTE_ROLES.includes(role)) throw new OpError('配色の役割が不正です');
  const o = clone(outfit);
  o.palette[role] = value && (value.colorId || value.hex) ? clone(value) : null;
  return touch(o);
}
export function rename(outfit, name) {
  const o = clone(outfit);
  o.name = String(name || '').slice(0, 80);
  return touch(o);
}
/** 重ね着の関係を確定する（Phase 2のUIから使う）。一覧の順序とは独立。 */
export function setLayering(outfit, over, under) {
  const o = clone(outfit);
  findGarment(o, over); findGarment(o, under);
  if (over === under) throw new OpError('同じ衣装どうしは重ねられません');
  o.layering = o.layering.filter((r) => !((r.over === over && r.under === under) || (r.over === under && r.under === over)));
  o.layering.push({ iid: newId('l'), over, under });
  return touch(o);
}
export function clearLayering(outfit, rIid) {
  const o = clone(outfit);
  o.layering = o.layering.filter((r) => r.iid !== rIid);
  return touch(o);
}
