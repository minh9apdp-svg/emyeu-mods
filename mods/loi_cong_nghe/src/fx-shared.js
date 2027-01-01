// Helper dùng chung cho 4 nhóm hiệu ứng lõi (fx-01-20 ... fx-61-80).
// Số liệu/logic gốc ở groups/cores-*.js (thư mục build), chuyển sang contract
// fx của engine (CONTRACT.md) khi tích hợp 1.0.0, game 0.3.7c.
export const fin = (v) => typeof v === 'number' && Number.isFinite(v);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Thọ tối đa gốc theo cảnh giới (wiki game): Phàm 70 ... Hóa Thần 2200.
export const MAX_LIFESPAN = [70, 120, 280, 550, 1100, 2200];
// Dự phòng bậc linh thạch khi stoneTierAmount không còn (nhóm 21-40):
// L = trung vị giá theo cảnh giới x 0,05.
export const STONE_TIER_FALLBACK = [2.25, 12, 47.5, 155, 400, 1200];

// Def vật phẩm từ input hook (item có thể là id, def, hoặc {id}).
export function defOf(api, item) {
  if (item && typeof item === 'object' && (item.loai || item.pham_cap)) return item;
  const id = typeof item === 'string' ? item : item?.id;
  if (!id) return null;
  try { return api.item(id) || null; } catch (e) { return null; }
}

// Cấp vật phẩm bằng effect add_item dạng id (dạng đã proven ở mod mẫu/hub);
// lặp từng món thay vì {id, so} chưa verify.
export function grantItem(api, id, count = 1) {
  if (!id || !(count > 0)) return false;
  const list = [];
  for (let i = 0; i < Math.trunc(count); i++) list.push({ add_item: id });
  api.applyEffects(list);
  return true;
}

// Đổi bậc linh thạch theo cảnh giới bằng hàm thật của game
// (core/kernel/realms.stoneTierAmount, 0.3.7c). fallback=true thì dùng bảng
// dự phòng của nhóm 21-40; không thì trả null để caller hoãn + báo.
export function stoneTierAmount(api, realm, bac, fallback = false) {
  try {
    const realms = api.tt?.core?.['kernel/realms'];
    const fn = realms?.stoneTierAmount || realms?.linhThachBac;
    if (typeof fn === 'function') {
      const v = fn(realm, bac);
      if (fin(v) && v >= 0) return Math.round(v);
    }
  } catch (e) { /* rơi xuống dự phòng/null */ }
  if (!fallback) return null;
  const L = STONE_TIER_FALLBACK[clamp(Math.trunc(realm || 0), 0, 5)];
  return Math.round(L * bac);
}

// Cộng linh thạch theo bậc vào nhân vật (trong action/tick/event).
// Trả số linh thạch đã cộng, hoặc null nếu không đổi được bậc.
export function grantBac(api, bac, fallback = false) {
  const nv = api.run?.nhanVat;
  if (!nv || !fin(nv.linhThach) || !(bac > 0)) return null;
  const stones = stoneTierAmount(api, nv.canhGioi, bac, fallback);
  if (stones === null) return null;
  nv.linhThach = Math.max(0, nv.linhThach + stones);
  return stones;
}

// Công thức chế tạo: donPhuong (field thật trong bundle, nhóm 1-20) hoặc
// recipes (nhóm 41-60 dự phòng). Trả def hoặc null.
export function recipeDef(api, recipeId) {
  if (!recipeId) return null;
  try {
    return api.tt?.content?.donPhuong?.get?.(recipeId)
      || api.tt?.content?.recipes?.get?.(recipeId) || null;
  } catch (e) { return null; }
}

// Danh sách nguyên liệu nhiều shape: [id], [{id|item, so|count}], {id: so}.
export function materialEntries(list) {
  if (!list) return [];
  if (Array.isArray(list)) {
    return list.map((e) => (typeof e === 'string'
      ? { id: e, so: 1 }
      : { id: e?.id || e?.item, so: fin(e?.so) ? e.so : (fin(e?.count) ? e.count : 1) }))
      .filter((e) => e.id);
  }
  if (typeof list === 'object') {
    return Object.entries(list).map(([id, so]) => ({ id, so: fin(so) ? so : 1 }));
  }
  return [];
}

// --- Phân phối chế tạo 6 ô (thuần, không random) ---
export const CELLS = ['hong_nang', 'hong', 'ha', 'trung', 'thuong', 'cuc'];
export function normCells(value) {
  const c = {};
  let total = 0;
  for (const k of CELLS) { c[k] = Math.max(0, fin(value?.[k]) ? value[k] : 0); total += c[k]; }
  if (!(total > 0)) return null;
  for (const k of CELLS) c[k] /= total;
  return c;
}
// Dời pp (0..1) từ ô hỏng/hỏng nặng sang ô trung, trần thành công 95%.
export function shiftSuccessToTrung(c, pp) {
  const success = c.ha + c.trung + c.thuong + c.cuc;
  const fail = c.hong_nang + c.hong;
  const move = Math.min(pp, fail, Math.max(0, 0.95 - success));
  if (!(move > 0) || !(fail > 0)) return c;
  c.hong_nang -= move * (c.hong_nang / fail);
  c.hong -= move * (c.hong / fail);
  c.trung += move;
  return c;
}
