// Tu tiên nhưng tôi có Hextech 2.0.0 (game 0.3.7c)
// 2.0.0: thêm 120 lõi (tổng 200, gồm 20 lõi ma tu), 10 lõi Kim Cương cộng dồn vô hạn.
// 1.5.0: credit vNhi x emyeu (AI), QR ủng hộ trong panel, chữ vàng/đen dễ đọc.
// 1.3.0: mỗi thẻ có 1 lượt roll lại riêng dưới thẻ (kiểu TFT): chỉ thẻ đó đổi
// thành lõi khác cùng bậc, không trùng 2 thẻ còn lại/lõi đã sở hữu; lượt roll
// đã dùng + thẻ đã roll lưu trong pending offer, reload không hồi lượt.
// 1.2.0: UI Huyền Thiên Dạ Sắc (UI 5) + icon thủy tinh phát sáng (Icon 3):
// Đồng tam giác / Bạc tứ giác / Vàng ngũ giác / Kim Cương lục giác prismatic.
// 1.1.0: panel cài đặt riêng
// (tỷ lệ roll từng bậc, chế độ nhận lõi theo năm/tiểu cảnh/đại cảnh).
// Mở đầu đời (nhân vật mới bắt đầu) được chọn 1 lõi; sau đó mỗi lần đột phá
// đại cảnh giới chọn tiếp 1 lõi. Mỗi lượt roll độ hiếm MỘT LẦN cho cả lượt
// (Đồng 50 / Bạc 30 / Vàng 15 / Kim Cương 5), hiện 3 thẻ CÙNG bậc đó, chọn 1.
// Lõi cộng dồn cả kiếp, không trùng, không sở hữu cả Bất Tử Chi Khu + Niết Bàn.
// Cài mod giữa kiếp (chưa từng nhận lõi): cho đúng 1 lượt mở đầu ở cảnh giới
// hiện tại, không bù các cảnh đã qua; reload/load save không lặp lượt mở đầu.
// Engine + UI + registry ở file này; metadata 200 lõi ở src/cores.js, icon ở
// src/icons.js, hiệu ứng từng lõi ở src/fx-01-20.js ... src/fx-61-80.js ... fx-181-200.js
// (contract fx: xem CONTRACT.md ở thư mục build).
// State phẳng trong run.flags (số nguyên), modifier đọc cache tổng hợp.
// Đổi luật, khóa Tỉ thí.
import { CORES, EXCLUDE_PAIRS } from './src/cores.js';
import { iconSvg } from './src/icons.js';
import { FX_01_20 } from './src/fx-01-20.js';
import { FX_21_40 } from './src/fx-21-40.js';
import { FX_41_60 } from './src/fx-41-60.js';
import { FX_61_80 } from './src/fx-61-80.js';
import { FX_81_100 } from './src/fx-81-100.js';
import { FX_101_120 } from './src/fx-101-120.js';
import { FX_121_140 } from './src/fx-121-140.js';
import { FX_141_160 } from './src/fx-141-160.js';
import { FX_161_180 } from './src/fx-161-180.js';
import { FX_181_200 } from './src/fx-181-200.js';
import { SUPPORT_QR_DATA_URL } from './src/support-qr.js';

const FX_ALL = { ...FX_01_20, ...FX_21_40, ...FX_41_60, ...FX_61_80, ...FX_81_100, ...FX_101_120, ...FX_121_140, ...FX_141_160, ...FX_161_180, ...FX_181_200 };
for (const core of CORES) if (FX_ALL[core.id]) core.fx = FX_ALL[core.id];

const MOD_ID = 'loi_cong_nghe';
const VERSION = '2.0.0';
const CREDIT = 'vNhi x emyeu (AI)';
const F = (k) => `${MOD_ID}_${k}`;
const REALMS = ['Phàm Nhân', 'Luyện Khí', 'Trúc Cơ', 'Kết Đan', 'Nguyên Anh', 'Hóa Thần'];
const RARITY = {
  dong: { label: 'Đồng', rate: 0.50, color: '#b87333' },
  bac: { label: 'Bạc', rate: 0.30, color: '#8f9aa6' },
  vang: { label: 'Vàng', rate: 0.15, color: '#c79a1b' },
  kim_cuong: { label: 'Kim Cương', rate: 0.05, color: '#b48cff' },
};
const RARITY_ORDER = ['dong', 'bac', 'vang', 'kim_cuong'];
// ---------- Cài đặt người chơi (panel riêng của mod, lưu localStorage) ----------
// rates: % từng bậc (mặc định 50/30/15/5). Tổng khác 100 -> tự chuẩn hóa về
// 100 khi lưu/đọc (panel hiện tỷ lệ hiệu lực). mode: 'major' mỗi đại cảnh
// giới (mặc định cũ) | 'minor' mỗi tiểu cảnh giới | 'years' mỗi X năm game.
// Mở đầu đời luôn 1 lượt bất kể chế độ. Đổi chế độ giữa kiếp: mốc của chế độ
// mới tính từ hiện tại (không bù quá khứ, không trùng lượt đang chờ).
const SETTINGS_KEY = 'loi_cong_nghe_settings_v1';
const DEFAULT_SETTINGS = { rates: { dong: 50, bac: 30, vang: 15, kim_cuong: 5 }, mode: 'major', years: 10 };
const MODES = { major: 'Mỗi đại cảnh giới', minor: 'Mỗi tiểu cảnh giới', years: 'Theo năm' };
function normalizeSettings(raw) {
  const out = { rates: { ...DEFAULT_SETTINGS.rates }, mode: 'major', years: DEFAULT_SETTINGS.years };
  if (raw && typeof raw === 'object') {
    let sum = 0;
    for (const k of RARITY_ORDER) {
      const v = Number(raw.rates?.[k]);
      out.rates[k] = Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : DEFAULT_SETTINGS.rates[k];
      sum += out.rates[k];
    }
    if (sum <= 0) out.rates = { ...DEFAULT_SETTINGS.rates };
    else { // chuẩn hóa tổng = 100 (1 chữ số thập phân, dồn phần dư vào bậc lớn nhất)
      let acc = 0, big = RARITY_ORDER[0];
      for (const k of RARITY_ORDER) {
        out.rates[k] = Math.round(out.rates[k] / sum * 1000) / 10;
        acc += out.rates[k];
        if (out.rates[k] > out.rates[big]) big = k;
      }
      out.rates[big] = Math.round((out.rates[big] + (100 - acc)) * 10) / 10;
    }
    if (MODES[raw.mode]) out.mode = raw.mode;
    const y = Math.trunc(Number(raw.years));
    if (Number.isFinite(y)) out.years = Math.min(200, Math.max(1, y));
  }
  return out;
}
let settingsCache = null;
function loadSettings() {
  if (settingsCache) return settingsCache;
  try {
    const raw = globalThis.localStorage?.getItem?.(SETTINGS_KEY);
    settingsCache = normalizeSettings(raw ? JSON.parse(raw) : null);
  } catch (e) { settingsCache = normalizeSettings(null); }
  return settingsCache;
}
function saveSettings(next) {
  settingsCache = normalizeSettings(next);
  try { globalThis.localStorage?.setItem?.(SETTINGS_KEY, JSON.stringify(settingsCache)); } catch (e) { /* không lưu được thì giữ trong phiên */ }
  return settingsCache;
}
const ratesText = (rates) => RARITY_ORDER.map((k) => `${RARITY[k].label} ${rates[k]}%`).join(' · ');
// Trần trục cộng dồn từ lõi (chốt thiết kế): đột phá +20 điểm %, ngộ tính +30,
// giá mua tối đa -25%, giá bán tối đa +35% (phần khai báo giá; lọc loại đồ do lõi tự chịu).
const CAPS = { bt: 0.20, ngo_tinh: 30, priceBuy: -0.25, priceSell: 0.35 };
// Giá bán gốc của game = 0,60 x giá mua gốc. Kẹp chống vòng mua-bán lời:
// 0,60*(1+sell) phải <= 0,99*(1+buy) kể cả khi chồng lõi giá (vd 58+72+75)
// và chạm trần mua -25% / bán +35% cùng lúc (0,81 bán > 0,75 mua nếu không kẹp).
function clampPriceDeltas(buy, sell) {
  buy = Math.max(CAPS.priceBuy, buy);
  sell = Math.min(CAPS.priceSell, sell);
  const maxSell = (0.99 * (1 + buy)) / 0.6 - 1;
  if (sell > maxSell) sell = maxSell;
  return { buy, sell };
}
const IDX = new Map(CORES.map((c, i) => [c.id, i]));
const EXCLUDE = new Map(); // id -> Set(id không được cùng sở hữu / cùng offer)
for (const [a, b] of EXCLUDE_PAIRS) {
  if (!EXCLUDE.has(a)) EXCLUDE.set(a, new Set());
  if (!EXCLUDE.has(b)) EXCLUDE.set(b, new Set());
  EXCLUDE.get(a).add(b); EXCLUDE.get(b).add(a);
}

// ---------- State phẳng trong run.flags ----------
// loi_cong_nghe_v               = 1 đã khởi tạo kiếp này
// loi_cong_nghe_next_realm      = cảnh giới lớn kế tiếp được nhận lõi (hàng đợi)
// loi_cong_nghe_pending_realm   = cảnh giới đang chờ chọn, -1 = không chờ
// loi_cong_nghe_pending_0/1/2   = idx+1 của 3 thẻ chờ chọn (cùng bậc), 0 = trống
// loi_cong_nghe_pending_reroll_0/1/2 = 1 đã dùng lượt roll lại của thẻ đó (1.3.0)
// loi_cong_nghe_rolled_tier     = bậc đã roll (0..3), -1 = không chờ
// loi_cong_nghe_pending_tier    = bậc thực tế của 3 thẻ (sau hạ bậc nếu cạn), -1 = không chờ
// loi_cong_nghe_owned_<idx>     = 1 đã chọn lõi CORES[idx]
// loi_cong_nghe_chosen_realm_<idx> = cảnh giới khi chọn lõi đó (0 = mở đầu đời)
// loi_cong_nghe_announced_realm = pending_realm đã hiện modal/toast (không lặp khi reload)
// 1.1.0: pending_kind 0 mở đầu/1 đại cảnh/2 tiểu cảnh/3 năm; pending_key mốc của lượt
// next_minor = mốc tiểu cảnh kế tiếp (canhGioi*16+tieuCanhGioi), -1 chưa đặt mốc
// next_year_due = năm game đến hạn lượt theo năm, -1 chưa đặt mốc
// announced_key = kind*1000000+key đã hiện modal (không lặp khi reload)
// loi_cong_nghe_c_<idx>_<key>   = biến riêng của lõi (api.flag), số nguyên
const num = (flags, k, d) => (flags && Number.isFinite(flags[F(k)]) ? flags[F(k)] : d);
function readState(flags) {
  const owned = [];
  for (let i = 0; i < CORES.length; i++) if (num(flags, `owned_${i}`, 0) === 1) owned.push(i);
  return {
    v: num(flags, 'v', 0),
    nextRealm: Math.max(1, Math.trunc(num(flags, 'next_realm', 1))),
    pendingRealm: Math.trunc(num(flags, 'pending_realm', -1)),
    pending: [0, 1, 2].map((s) => Math.trunc(num(flags, `pending_${s}`, 0)) - 1),
    pendingReroll: [0, 1, 2].map((s) => (num(flags, `pending_reroll_${s}`, 0) === 1 ? 1 : 0)),
    rolledTier: Math.trunc(num(flags, 'rolled_tier', -1)),
    pendingTier: Math.trunc(num(flags, 'pending_tier', -1)),
    announcedRealm: Math.trunc(num(flags, 'announced_realm', -2)),
    pendingKind: Math.trunc(num(flags, 'pending_kind', -1)),
    pendingKey: Math.trunc(num(flags, 'pending_key', -1)),
    nextMinor: Math.trunc(num(flags, 'next_minor', -1)),
    nextYearDue: Math.trunc(num(flags, 'next_year_due', -1)),
    announcedKey: Math.trunc(num(flags, 'announced_key', -2)),
    owned,
  };
}
function writeState(run, s) {
  run.flags ??= {};
  run.flags[F('v')] = 1;
  run.flags[F('next_realm')] = s.nextRealm;
  run.flags[F('pending_realm')] = s.pendingRealm;
  run.flags[F('rolled_tier')] = s.rolledTier;
  run.flags[F('pending_tier')] = s.pendingTier;
  run.flags[F('announced_realm')] = s.announcedRealm ?? -2;
  run.flags[F('pending_kind')] = s.pendingKind ?? -1;
  run.flags[F('pending_key')] = s.pendingKey ?? -1;
  run.flags[F('next_minor')] = s.nextMinor ?? -1;
  run.flags[F('next_year_due')] = s.nextYearDue ?? -1;
  run.flags[F('announced_key')] = s.announcedKey ?? -2;
  for (let slot = 0; slot < 3; slot++) {
    run.flags[F(`pending_${slot}`)] = (s.pending[slot] ?? -1) + 1;
    run.flags[F(`pending_reroll_${slot}`)] = s.pendingReroll?.[slot] ? 1 : 0;
  }
  for (let i = 0; i < CORES.length; i++) run.flags[F(`owned_${i}`)] = s.owned.includes(i) ? 1 : 0;
}
const realmOf = (run) => {
  const r = run?.nhanVat?.canhGioi;
  return Number.isFinite(r) ? Math.max(0, Math.trunc(r)) : 0; // không kẹp 5: cảnh giới mod thêm vẫn nhận lõi
};
const hasPending = (s) => s.pendingRealm >= 0 && s.pending.some((i) => i >= 0 && i < CORES.length);
// Save 1.0.0 chưa có pending_kind: suy ra mở đầu (pendingRealm 0 + chưa có lõi) / đại cảnh.
function pendingKindOf(s) {
  if (s.pendingKind >= 0) return s.pendingKind;
  return (s.pendingRealm === 0 && s.owned.length === 0) ? 0 : 1;
}
const pendingKeyOf = (s) => (s.pendingKey >= 0 ? s.pendingKey : s.pendingRealm);
const announceKeyOf = (s) => pendingKindOf(s) * 1000000 + Math.max(0, pendingKeyOf(s));
const stageOf = (run) => {
  const t = run?.nhanVat?.tieuCanhGioi;
  return Number.isFinite(t) ? Math.min(15, Math.max(0, Math.trunc(t))) : 0;
};
const progressOf = (run) => realmOf(run) * 16 + stageOf(run);
const yearOf = (run) => (Number.isFinite(run?.nam) ? Math.trunc(run.nam) : 0);
function realmName(tt, r) {
  try {
    const name = tt?.core?.['kernel/realms']?.tenCanhGioi?.(r, 0);
    if (typeof name === 'string' && name) return name;
  } catch (e) { /* dùng tên dự phòng */ }
  return REALMS[r] || `Cảnh giới ${r}`;
}
function realmStageName(tt, r, stage) {
  try {
    const name = tt?.core?.['kernel/realms']?.tenCanhGioi?.(r, stage);
    if (typeof name === 'string' && name) return name;
  } catch (e) { /* dự phòng */ }
  const stages = ['Sơ kỳ', 'Trung kỳ', 'Hậu kỳ', 'Đại viên mãn'];
  return `${realmName(tt, r)} ${stages[stage] || `tiểu cảnh ${stage}`}`;
}
function offerLabel(tt, s) {
  const kind = pendingKindOf(s), key = pendingKeyOf(s);
  if (kind === 0) return 'lượt mở đầu đời';
  if (kind === 2) return `lên ${realmStageName(tt, Math.floor(key / 16), key % 16)}`;
  if (kind === 3) return `năm ${key}`;
  return `đột phá ${realmName(tt, s.pendingRealm)}`;
}

// ---------- Roll: MỘT lần độ hiếm cho cả lượt, 3 thẻ cùng bậc ----------
// r trong [0,1), tỷ lệ % theo cài đặt (mặc định 50/30/15/5, tổng đã chuẩn hóa 100).
function rollRarity(r, rates = loadSettings().rates) {
  let acc = 0;
  for (const key of RARITY_ORDER) { acc += (rates[key] || 0) / 100; if (r < acc) return key; }
  return [...RARITY_ORDER].reverse().find((k) => (rates[k] || 0) > 0) || 'dong';
}
function eligible(idx, takenIds) {
  const core = CORES[idx];
  const banned = EXCLUDE.get(core.id);
  if (banned) for (const id of banned) if (takenIds.has(id)) return false;
  return true;
}
// Trả { tier, rolledTier, cards:[idx x3] } — cards rỗng nếu bậc đã roll và mọi
// bậc thấp hơn đều cạn lõi chưa sở hữu (không leo lên bậc cao hơn).
function rollOffer(ownedIdx, rand, rates = loadSettings().rates) {
  const ownedIds = new Set(ownedIdx.map((i) => CORES[i].id));
  const rolledTier = rollRarity(rand(), rates);
  for (let t = RARITY_ORDER.indexOf(rolledTier); t >= 0; t--) {
    const tier = RARITY_ORDER[t];
    const cands = CORES.map((c, i) => i)
      .filter((i) => CORES[i].rarity === tier && !ownedIdx.includes(i) && eligible(i, ownedIds));
    if (!cands.length) continue; // cạn bậc này -> hạ xuống bậc gần nhất còn lõi
    const takenIds = new Set(ownedIds);
    const cards = [];
    const pool = [...cands];
    while (cards.length < 3 && pool.length) {
      const pickAt = Math.min(pool.length - 1, Math.floor(rand() * pool.length));
      const idx = pool.splice(pickAt, 1)[0];
      if (!eligible(idx, takenIds)) continue; // loại trừ combo trong cùng offer
      cards.push(idx); takenIds.add(CORES[idx].id);
    }
    while (cards.length < 3) cards.push(-1);
    return { tier, rolledTier, cards };
  }
  return { tier: null, rolledTier, cards: [-1, -1, -1] };
}

// ---------- Roll lại từng thẻ (1.3.0, kiểu TFT) ----------
// Mỗi thẻ 1 lượt roll lại trong mỗi lượt chọn: chỉ thẻ đó đổi thành lõi KHÁC
// cùng bậc của lượt (pendingTier), không trùng 2 thẻ còn lại, lõi đã sở hữu
// và cặp loại trừ. Không đổi bậc, không tốn gì. Hết ứng viên (bậc cạn) thì
// không tiêu lượt roll. Trạng thái lưu trong pending offer nên reload giữ
// nguyên thẻ đã roll + lượt đã dùng.
function rerollCandidates(s, slot) {
  const cur = s.pending[slot];
  if (!(cur >= 0 && cur < CORES.length)) return [];
  const tier = RARITY_ORDER[s.pendingTier] || CORES[cur].rarity;
  const others = s.pending.filter((i, sl) => sl !== slot && i >= 0 && i < CORES.length);
  const takenIds = new Set([...s.owned, ...others].map((i) => CORES[i].id));
  return CORES.map((c, i) => i).filter((i) => CORES[i].rarity === tier
    && i !== cur && !s.owned.includes(i) && !others.includes(i) && eligible(i, takenIds));
}
const canReroll = (s, slot) => hasPending(s) && !s.pendingReroll?.[slot] && rerollCandidates(s, slot).length > 0;
// Trả idx lõi mới, hoặc -1 nếu không roll được (đã dùng lượt / hết ứng viên).
function rerollCard(s, slot, rand) {
  if (!hasPending(s) || s.pendingReroll?.[slot]) return -1;
  const cands = rerollCandidates(s, slot);
  if (!cands.length) return -1;
  const idx = cands[Math.min(cands.length - 1, Math.floor(rand() * cands.length))];
  s.pending[slot] = idx;
  s.pendingReroll[slot] = 1;
  return idx;
}

// ---------- Patch health ----------
// mod.patch chỉ gọi ở boot; factory chỉ được gọi khi patch thật sự được áp
// (expect-hash khớp). Factory không chạy = patch bị game bỏ qua vì lệch hash.
// Lõi đánh đổi có patch phần thưởng hỏng -> gỡ debuff (không giữ giá oan),
// phần hook còn lại vẫn chạy, panel/thẻ báo rõ.
const patchHealth = new Map(); // `${coreId}|${path}|${name}` -> true đã áp
function corePatchBroken(core) {
  const patches = core.fx?.patches || [];
  return patches.filter((p) => !patchHealth.get(`${core.id}|${p.path}|${p.name}`));
}
function debuffSuspended(core) {
  // Không đòi fx.debuff: lõi đánh đổi có giá tùy biến (hook) tự kiểm hàm này.
  if (!core.tradeoff) return false;
  return corePatchBroken(core).some((p) => (p.role || 'reward') === 'reward');
}

// ---------- Tổng hợp hiệu ứng khai báo (cache cho modifier) ----------
const SHEET_PCT = ['maxHp', 'spellPower', 'bodyPower', 'spiritPerTurn', 'spiritMax', 'healFactor'];
const SHEET_ADD = ['guard', 'speed', 'sense'];
function emptyAgg() {
  return {
    stats: {}, sheetPct: {}, sheetAdd: {}, allyPct: {}, bt: 0, damageOut: 0, damageIn: 0,
    healIn: 0, healOut: 0, shieldIn: 0, effectOutAdd: 0, effectInMult: 1,
    meridianSlots: 0, spiritQi: 0, meridians: {}, priceBuy: 0, priceSell: 0,
  };
}
function addFx(agg, fx) {
  if (!fx) return;
  for (const [k, v] of Object.entries(fx.stats || {})) agg.stats[k] = (agg.stats[k] || 0) + v;
  for (const k of SHEET_PCT) if (fx.sheet?.[k]) agg.sheetPct[k] = (agg.sheetPct[k] || 0) + fx.sheet[k];
  for (const k of SHEET_ADD) if (fx.sheet?.[k]) agg.sheetAdd[k] = (agg.sheetAdd[k] || 0) + fx.sheet[k];
  for (const [k, v] of Object.entries(fx.ally || {})) agg.allyPct[k] = (agg.allyPct[k] || 0) + v;
  agg.bt += fx.bt || 0;
  agg.damageOut += fx.damageOut || 0; agg.damageIn += fx.damageIn || 0;
  agg.healIn += fx.healIn || 0; agg.healOut += fx.healOut || 0;
  agg.shieldIn += fx.shieldIn || 0;
  agg.effectOutAdd += fx.effectOutAdd || 0;
  if (Number.isFinite(fx.effectInMult)) agg.effectInMult *= fx.effectInMult;
  agg.meridianSlots += fx.meridianSlots || 0;
  agg.spiritQi += fx.spiritQi || 0;
  for (const [k, v] of Object.entries(fx.meridians || {})) agg.meridians[k] = (agg.meridians[k] || 0) + v;
  agg.priceBuy += fx.price?.buy || 0; agg.priceSell += fx.price?.sell || 0;
}
function aggregate(ownedIdx) {
  const agg = emptyAgg();
  for (const i of ownedIdx) {
    const core = CORES[i];
    if (!core.fx) continue;
    addFx(agg, core.fx);
    if (!debuffSuspended(core)) addFx(agg, core.fx.debuff);
  }
  agg.bt = Math.min(CAPS.bt, agg.bt); // trần trục đột phá +20 điểm %
  if ((agg.stats.ngo_tinh || 0) > CAPS.ngo_tinh) agg.stats.ngo_tinh = CAPS.ngo_tinh;
  agg.priceBuy = Math.max(CAPS.priceBuy, agg.priceBuy);
  agg.priceSell = Math.min(CAPS.priceSell, agg.priceSell);
  return agg;
}
let cache = { state: readState(null), agg: aggregate([]), realm: 0, flags: {} };
function refreshCache(run) {
  const s = readState(run?.flags);
  cache = { state: s, agg: aggregate(s.owned), realm: realmOf(run), flags: run?.flags || {} };
  return s;
}
const ownedCores = () => cache.state.owned.map((i) => CORES[i]).filter((c) => c.fx);
function summary(s) {
  if (!s.owned.length) return hasPending(s) ? 'Đang chờ chọn lõi đầu tiên' : 'Chưa có lõi nào';
  const names = s.owned.map((i) => `${CORES[i].name} (${RARITY[CORES[i].rarity].label})`);
  return `${s.owned.length} lõi: ${names.join(' · ')}${hasPending(s) ? ' · đang chờ chọn lõi mới' : ''}`;
}

// ---------- API trao cho hiệu ứng lõi (xem CONTRACT.md) ----------
let ttRef = null;
let modRef = null;
function makeApi(core, ctx, h) {
  const idx = IDX.get(core.id);
  return {
    core, idx,
    tt: ttRef,
    run: ctx?.run,
    realm: realmOf(ctx?.run),
    log: (msg) => { try { modRef?.log?.(msg); } catch (e) { /* log không được vỡ game */ } },
    random: () => (h?.random ? h.random() : Math.random()),
    // Biến riêng bền trong run.flags (số nguyên). Chỉ ghi trong action/tick/event/onPick.
    flag: (key, d = 0) => num(ctx?.run?.flags, `c_${idx}_${key}`, d),
    setFlag: (key, v) => { if (ctx?.run) { ctx.run.flags ??= {}; ctx.run.flags[F(`c_${idx}_${key}`)] = Math.trunc(v); } },
    // Đọc biến riêng trong modifier (chỉ đọc cache, không ghi).
    readFlag: (key, d = 0) => num(cache.flags, `c_${idx}_${key}`, d),
    hasCore: (id) => cache.state.owned.includes(IDX.get(id)),
    debuffSuspended: () => debuffSuspended(core), // patch thưởng hỏng -> true, lõi tự gỡ phần giá tùy biến
    applyEffects: (list) => ttRef.core['kernel/effects'].applyEffects(list, ctx),
    addStones: (n) => {
      const nv = ctx?.run?.nhanVat;
      if (nv && Number.isFinite(nv.linhThach)) nv.linhThach = Math.max(0, nv.linhThach + Math.trunc(n));
    },
    item: (id) => { try { return ttRef?.content?.items?.get?.(id); } catch (e) { return undefined; } },
    // Dịch phân phối chế tạo: moves = [[từ, đến, tỉ lệ của ô nguồn], ...]
    craftShift: (dist, moves) => {
      const out = { ...dist };
      for (const [from, to, frac] of moves) {
        const move = (out[from] || 0) * frac;
        out[from] -= move; out[to] = (out[to] || 0) + move;
      }
      return out;
    },
    // +points điểm % thành công: lấy từ hong_nang/hong (theo tỉ lệ) chia cho ha/trung/thuong/cuc.
    craftSuccess: (dist, points) => {
      const out = { ...dist };
      const fail = (out.hong_nang || 0) + (out.hong || 0);
      const take = Math.min(fail, points);
      if (take <= 0) return out;
      const r = take / fail;
      out.hong_nang -= (out.hong_nang || 0) * r;
      out.hong -= (out.hong || 0) * r;
      const okCells = ['ha', 'trung', 'thuong', 'cuc'];
      const ok = okCells.reduce((a, k) => a + (out[k] || 0), 0) || 1;
      for (const k of okCells) out[k] = (out[k] || 0) + take * ((out[k] || 0) / ok);
      return out;
    },
  };
}

// Mở một lượt chọn. kind: 0 mở đầu đời, 1 đại cảnh, 2 tiểu cảnh, 3 theo năm.
// key: mốc của lượt (cảnh giới / progress tiểu cảnh / năm đến hạn). Mốc kế
// tiếp của đúng chế độ đó được đẩy lên ngay khi mở lượt (kể cả khi bậc cạn
// không có thẻ) nên reload/đổi chế độ không bao giờ mở trùng một mốc.
// Roll một lần, lưu flags ngay nên reload/đóng panel không reroll.
function advanceMark(run, s, kind, key, settings) {
  if (kind === 0) { // mở đầu: đặt mốc nền cho cả 3 chế độ từ hiện tại, không bù quá khứ
    s.nextRealm = realmOf(run) + 1;
    s.nextMinor = progressOf(run) + 1;
    s.nextYearDue = yearOf(run) + settings.years;
  } else if (kind === 1) s.nextRealm = key + 1;
  else if (kind === 2) s.nextMinor = key + 1;
  else if (kind === 3) s.nextYearDue = key + settings.years;
}
function openPending(run, s, kind, key, rand, log, settings = loadSettings()) {
  if (hasPending(s)) return null;
  const offer = rollOffer(s.owned, rand, settings.rates);
  advanceMark(run, s, kind, key, settings);
  const label = kind === 0 ? 'Mở đầu đời'
    : kind === 2 ? `Lên ${realmStageName(ttRef, Math.floor(key / 16), key % 16)}`
    : kind === 3 ? `Năm ${key}` : `Đột phá ${realmName(ttRef, key)}`;
  if (!offer.tier) { // bậc đã roll + mọi bậc thấp hơn đều cạn: bỏ lượt này, mốc đã đẩy
    log?.(`【Tu tiên nhưng tôi có Hextech】 ${label}: bậc ${RARITY[offer.rolledTier].label} và các bậc thấp hơn đều hết lõi chưa sở hữu — lượt này không có thẻ.`);
    writeState(run, s);
    return null;
  }
  s.pendingRealm = (kind === 0 || kind === 1) ? key : realmOf(run); // giữ ngữ nghĩa 1.0.0 cho mở đầu/đại cảnh
  s.pendingKind = kind;
  s.pendingKey = key;
  s.pending = offer.cards;
  s.pendingReroll = [0, 0, 0]; // lượt chọn mới: mỗi thẻ 1 lượt roll lại
  s.rolledTier = RARITY_ORDER.indexOf(offer.rolledTier);
  s.pendingTier = RARITY_ORDER.indexOf(offer.tier);
  writeState(run, s);
  if (offer.tier !== offer.rolledTier) {
    log?.(`【Tu tiên nhưng tôi có Hextech】 Roll ra bậc ${RARITY[offer.rolledTier].label} nhưng bậc đó hết lõi chưa sở hữu — hạ xuống bậc ${RARITY[offer.tier].label}.`);
  }
  return offer;
}
// Hàng đợi theo chế độ đang chọn: mở lượt cho mốc kế tiếp nếu đã đạt (nhảy
// cóc nhiều mốc thì từng mốc một, chọn xong mở tiếp). Mốc chưa đặt (-1, save
// cũ mới nâng cấp / mới đổi chế độ): đặt mốc nền từ hiện tại, không bù.
function maybeOpenPending(run, s, rand, log, settings = loadSettings()) {
  if (hasPending(s)) return null;
  if (settings.mode === 'minor') {
    if (s.nextMinor < 0) { s.nextMinor = progressOf(run) + 1; writeState(run, s); return null; }
    if (progressOf(run) < s.nextMinor) return null;
    return openPending(run, s, 2, s.nextMinor, rand, log, settings);
  }
  if (settings.mode === 'years') {
    if (s.nextYearDue < 0) { s.nextYearDue = yearOf(run) + settings.years; writeState(run, s); return null; }
    if (yearOf(run) < s.nextYearDue) return null;
    return openPending(run, s, 3, s.nextYearDue, rand, log, settings);
  }
  if (realmOf(run) < s.nextRealm) return null;
  return openPending(run, s, 1, s.nextRealm, rand, log, settings);
}
// Khởi tạo kiếp lần đầu mod thấy nhân vật này (chưa có state):
// - Kiếp mới Phàm Nhân: lượt mở đầu đời, đúng một lần.
// - Cài mod giữa kiếp, chưa từng nhận lõi: đúng một lượt mở đầu ở cảnh giới
//   hiện tại, KHÔNG bù các mốc đã qua. Mốc nền cả 3 chế độ đặt từ hiện tại.
// Sau init, v=1 bền trong flags nên load save/reload không bao giờ lặp lại.
function initLife(run, s, rand, log, settings = loadSettings()) {
  if (s.owned.length) { // state lạ (có lõi mà chưa init): không mở lượt mở đầu
    s.nextRealm = realmOf(run) + 1;
    s.nextMinor = progressOf(run) + 1;
    s.nextYearDue = yearOf(run) + settings.years;
    writeState(run, s);
    return null;
  }
  return openPending(run, s, 0, realmOf(run), rand, log, settings);
}
const isFirstOffer = (s) => hasPending(s) && pendingKindOf(s) === 0;
function offerTitle(tt, s) {
  return `Tu tiên nhưng tôi có Hextech — ${offerLabel(tt, s)}`;
}

(window.tuTienMods ??= []).push({
  id: MOD_ID,
  name: 'Tu tiên nhưng tôi có Hextech',
  version: VERSION,
  boot(tt, mod) {
    ttRef = tt;
    modRef = mod;
    const custom = (hook, input, value) => {
      let v = value;
      for (const core of ownedCores()) {
        const fn = core.fx.hooks?.[hook];
        if (fn) v = fn({ ...input, value: v }, makeApi(core, null, null));
      }
      return v;
    };

    // --- Modifier khai báo + hook tùy biến của lõi ---
    // Chỉ đăng ký modifier mà ít nhất một lõi thật sự dùng (máy yếu: game không
    // phải dựng input cho hook nóng như damage/healAmount khi không lõi nào cần).
    const HOOK_FIELDS = {
      playerSheet: ['sheet'], statFactor: ['stats'], breakthroughChance: ['bt', 'btDynamic'],
      damage: ['damageOut', 'damageIn'], healAmount: ['healIn', 'healOut'], shieldAmount: ['shieldIn'],
      effectChance: ['effectOutAdd', 'effectInMult'], enemySheet: ['ally'], price: ['price'],
      dropChance: ['drop'], craftDistribution: ['craft'], itemUseBlock: ['itemBlock'],
      extraMeridianSlots: ['meridianSlots'], spiritQi: ['spiritQi'], meridians: ['meridians'],
      encounterWeight: ['encounter'], teleportTargets: ['teleport'],
    };
    const needs = (hook) => CORES.some((c) => c.fx && (
      c.fx.hooks?.[hook] || HOOK_FIELDS[hook].some((f) => c.fx[f] !== undefined || c.fx.debuff?.[f] !== undefined)));
    if (needs('playerSheet')) mod.modify('playerSheet', (input) => {
      if (!input.value) return input.value;
      const out = { ...input.value };
      for (const k of SHEET_PCT) if (Number.isFinite(out[k])) out[k] = Math.max(k === 'maxHp' ? 1 : 0, out[k] * (1 + (cache.agg.sheetPct[k] || 0)));
      for (const k of SHEET_ADD) if (Number.isFinite(out[k])) out[k] = Math.max(0, out[k] + (cache.agg.sheetAdd[k] || 0));
      // guard là tỉ lệ 0..0.6 (trần hộ thể game): không nâng quá trần, nhưng
      // cũng không hạ guard sẵn có vượt trần do thể chất (nhóm 1-20, lõi 10).
      if (Number.isFinite(input.value.guard) && Number.isFinite(out.guard)) {
        out.guard = Math.min(out.guard, Math.max(0.6, input.value.guard));
      }
      return custom('playerSheet', input, out);
    });
    if (needs('statFactor')) mod.modify('statFactor', (input) => custom('statFactor', input, input.value + (cache.agg.stats[input.stat] || 0)));
    if (needs('breakthroughChance')) mod.modify('breakthroughChance', (input) => {
      let bt = cache.agg.bt;
      for (const core of ownedCores()) if (core.fx.btDynamic) bt += core.fx.btDynamic(makeApi(core, null, null), input) || 0;
      bt = Math.min(CAPS.bt, bt); // trần +20 điểm % gồm cả phần động (pity...)
      return Math.max(0, Math.min(1, custom('breakthroughChance', input, input.value + bt)));
    });
    if (needs('damage')) mod.modify('damage', (input) => {
      let v = input.value;
      if (input.attacker?.ma === 'ta') v *= 1 + cache.agg.damageOut;
      if (input.target?.ma === 'ta') v *= 1 + cache.agg.damageIn;
      return Math.max(0, custom('damage', input, v));
    });
    if (needs('healAmount')) mod.modify('healAmount', (input) => {
      let v = input.value;
      if (input.target?.ma === 'ta') v *= 1 + cache.agg.healIn;
      if (input.attacker?.ma === 'ta') v *= 1 + cache.agg.healOut;
      return Math.max(0, custom('healAmount', input, v));
    });
    if (needs('shieldAmount')) mod.modify('shieldAmount', (input) => {
      let v = input.value;
      if (input.target?.ma === 'ta') v *= 1 + cache.agg.shieldIn;
      return Math.max(0, custom('shieldAmount', input, v));
    });
    if (needs('effectChance')) mod.modify('effectChance', (input) => {
      let v = input.value;
      if (input.attacker?.ma === 'ta') v += cache.agg.effectOutAdd;
      if (input.target?.ma === 'ta') v *= cache.agg.effectInMult;
      return Math.max(0, Math.min(1, custom('effectChance', input, v)));
    });
    if (needs('enemySheet')) mod.modify('enemySheet', (input) => {
      if (!input.ally || !input.value) return custom('enemySheet', input, input.value);
      const out = { ...input.value };
      for (const [k, pct] of Object.entries(cache.agg.allyPct)) {
        if (Number.isFinite(out[k])) out[k] = Math.max(k === 'maxHp' ? 1 : 0, out[k] * (1 + pct));
      }
      return custom('enemySheet', input, out);
    });
    if (needs('price')) mod.modify('price', (input) => {
      // Cộng tuyến tính delta giá theo từng lõi (lọc loại đồ bằng
      // fx.price.filter, tính cả hai chiều cho cùng món), rồi kẹp trần tổng
      // mua -25% / bán +35% và chống vòng mua-bán lời.
      let buy = 0, sell = 0;
      for (const core of ownedCores()) {
        for (const part of [core.fx, debuffSuspended(core) ? null : core.fx.debuff]) {
          const p = part?.price;
          if (!p) continue;
          const api = makeApi(core, null, null);
          if (!p.filter || p.filter({ ...input, side: 'buy' }, api)) buy += p.buy || 0;
          if (!p.filter || p.filter({ ...input, side: 'sell' }, api)) sell += p.sell || 0;
        }
      }
      const clamped = clampPriceDeltas(buy, sell);
      const v = input.value * (1 + (input.side === 'sell' ? clamped.sell : clamped.buy));
      return Math.max(0, custom('price', input, v));
    });
    if (needs('dropChance')) mod.modify('dropChance', (input) => {
      // Cộng tuyến tính phần vượt của hệ số rơi (1 + Σ(mult-1)), không nhân
      // chồng; mục drop có maxGroup chỉ lấy hệ số lớn nhất trong nhóm
      // (lõi 53 x1,3 và 76 x1,45 cùng nguyên liệu -> x1,45, không x1,75).
      let excess = 0, add = 0;
      const groupMax = {};
      for (const core of ownedCores()) {
        const entries = Array.isArray(core.fx.drop) ? core.fx.drop : (core.fx.drop ? [core.fx.drop] : []);
        for (const d of entries) {
          if (d.filter && !d.filter(input, makeApi(core, null, null))) continue;
          const e = (d.mult ?? 1) - 1;
          if (d.maxGroup) groupMax[d.maxGroup] = Math.max(groupMax[d.maxGroup] ?? -Infinity, e);
          else excess += e;
          add += d.add || 0;
        }
      }
      for (const e of Object.values(groupMax)) excess += e;
      const v = input.value * (1 + excess) + add;
      return Math.max(0, Math.min(1, custom('dropChance', input, v)));
    });
    if (needs('craftDistribution')) mod.modify('craftDistribution', (input) => {
      let v = input.value;
      for (const core of ownedCores()) {
        const c = core.fx.craft;
        if (!c) continue;
        if (c.professions && c.professions !== 'all' && !c.professions.includes(input.profession)) continue;
        const api = makeApi(core, null, null);
        if (c.successAdd) v = api.craftSuccess(v, c.successAdd);
        if (c.shift) v = api.craftShift(v, c.shift);
        if (c.clearHongNang && v.hong_nang) { v = { ...v, hong: (v.hong || 0) + v.hong_nang, hong_nang: 0 }; }
        if (c.fn) v = c.fn({ ...input, value: v }, api);
      }
      return custom('craftDistribution', input, v);
    });
    if (needs('itemUseBlock')) mod.modify('itemUseBlock', (input) => {
      for (const core of ownedCores()) {
        const b = core.fx.itemBlock;
        if (b && b.filter(input, makeApi(core, null, null))) return b.reason || `${core.name}: vật phẩm này bị khóa.`;
      }
      return custom('itemUseBlock', input, input.value || '');
    });
    if (needs('extraMeridianSlots')) mod.modify('extraMeridianSlots', (input) => custom('extraMeridianSlots', input, input.value + cache.agg.meridianSlots));
    if (needs('spiritQi')) mod.modify('spiritQi', (input) => custom('spiritQi', input, input.value + cache.agg.spiritQi));
    if (needs('meridians')) mod.modify('meridians', (input) => {
      if (input.owner !== 'player' || !input.value) return input.value;
      const out = { ...input.value };
      for (const [k, pct] of Object.entries(cache.agg.meridians)) {
        if (Number.isFinite(out[k])) out[k] = Math.max(0, out[k] * (1 + pct));
      }
      return custom('meridians', input, out);
    });
    if (needs('encounterWeight')) mod.modify('encounterWeight', (input) => {
      let v = input.value;
      for (const core of ownedCores()) {
        const e = core.fx.encounter;
        if (e && (!e.filter || e.filter(input, makeApi(core, null, null)))) v *= e.mult ?? 1;
      }
      return Math.max(0, custom('encounterWeight', input, v));
    });
    if (needs('teleportTargets')) mod.modify('teleportTargets', (input) => {
      let mult = 1;
      for (const core of ownedCores()) if (core.fx.teleport?.costMult) mult *= core.fx.teleport.costMult;
      const list = Array.isArray(input.value) ? input.value : input.list;
      const v = mult === 1 || !Array.isArray(list) ? list
        : list.map((t) => ({ ...t, cost: Math.max(0, (t.cost || 0) * mult) }));
      return custom('teleportTargets', input, v);
    });
    // Hiển thị: dòng Nhân vật + tooltip + nhật ký đột phá (không tự khóa Tỉ thí).
    mod.modify('characterStats', (input) => {
      if (!Array.isArray(input.value)) return input.value;
      return [...input.value, { key: 'loi_cong_nghe', label: 'Tu tiên nhưng tôi có Hextech', value: summary(cache.state) }];
    });
    mod.modify('statTooltip', (input) => {
      if (input.stat !== 'spellPower' || !Array.isArray(input.value)) return input.value;
      return [...input.value, `Tu tiên nhưng tôi có Hextech: ${summary(cache.state)}`];
    });
    mod.modify('breakthroughSummary', (input) => {
      if (!Array.isArray(input.value)) return input.value;
      return [...input.value, loadSettings().mode === 'major' ? 'Tu tiên nhưng tôi có Hextech: một lượt chọn lõi đã mở (3 thẻ cùng bậc).' : 'Tu tiên nhưng tôi có Hextech: chế độ nhận lõi hiện tại không theo đại cảnh giới (xem panel Tu tiên nhưng tôi có Hextech).'];
    });

    // --- Patch của từng lõi: đăng ký sẵn ở boot, wrapper tự kiểm tra sở hữu ---
    // Nhiều lõi patch cùng một hàm (computeDamage: 46/48/50; batchYearsOf:
    // 17/56; batchExp: 52/60) -> gộp thành MỘT lần mod.patch duy nhất, các
    // wrapper nối chuỗi theo thứ tự lõi. Đăng ký trùng từng lõi sẽ làm lần
    // hai đối chiếu expect-hash với wrapper thay vì hàm gốc và bị game bỏ.
    const patchGroups = new Map(); // `${path}|${name}` -> {path,name,expect,entries:[{core,p}]}
    for (const core of CORES) {
      for (const p of core.fx?.patches || []) {
        const key = `${p.path}|${p.name}`;
        if (!patchGroups.has(key)) patchGroups.set(key, { path: p.path, name: p.name, expect: p.expect, entries: [] });
        const g = patchGroups.get(key);
        if (g.expect !== p.expect) mod.log(`【Tu tiên nhưng tôi có Hextech】 Patch ${key} có expect-hash không khớp giữa các lõi (${g.expect} / ${p.expect}).`);
        g.entries.push({ core, p });
      }
    }
    for (const g of patchGroups.values()) {
      mod.patch(g.path, g.name, (orig) => {
        let fn = orig;
        for (const { core, p } of g.entries) {
          patchHealth.set(`${core.id}|${p.path}|${p.name}`, true);
          fn = p.wrap(fn, () => makeApi(core, null, null), () => cache.state.owned.includes(IDX.get(core.id)));
        }
        return fn;
      }, { expect: g.expect });
    }

    // --- Tick 5 năm cho lõi cần (lãi, thọ theo năm...) ---
    mod.addTickHook((ctx, years, h) => {
      if (!ctx?.run?.nhanVat) return;
      refreshCache(ctx.run);
      for (const core of ownedCores()) core.fx.tick?.(ctx, years, makeApi(core, ctx, h));
      refreshCache(ctx.run);
    });

    // --- Actions ---
    // Đồng bộ: khởi tạo kiếp lần đầu (mở đầu đời / cài giữa kiếp: một lượt
    // mở đầu ở cảnh giới hiện tại, không bù cảnh đã qua), sau đó mở lượt chờ
    // nếu đã đạt cảnh giới kế tiếp (lưới an toàn khi lỡ event đột phá).
    mod.addAction('dong_bo', (ctx, args, h) => {
      const run = ctx.run;
      if (!run?.nhanVat) return 'khong_tick';
      const s = readState(run.flags);
      if (s.v === 0) initLife(run, s, () => h.random(), (m) => mod.log(m));
      else maybeOpenPending(run, s, () => h.random(), (m) => mod.log(m));
      refreshCache(run);
      return 'khong_tick';
    });
    // Đột phá đại cảnh thành công: cảnh giới vừa đạt được nhận lượt chọn.
    mod.addAction('mo_loi', (ctx, args, h) => {
      const run = ctx.run;
      if (!run?.nhanVat) return 'khong_tick';
      const s = readState(run.flags);
      if (s.v === 0) {
        // Chưa init mà đã đột phá (hiếm: ready/runStart đã dong_bo trước):
        // lượt mở đầu ở cảnh giới vừa đạt gộp luôn lượt đột phá này.
        initLife(run, s, () => h.random(), (m) => mod.log(m));
      } else {
        maybeOpenPending(run, s, () => h.random(), (m) => mod.log(m));
      }
      refreshCache(run);
      return 'khong_tick';
    });
    // Đánh dấu đã hiện modal/toast cho lượt chờ này (reload không hiện lại).
    mod.addAction('danh_dau_hien', (ctx, args) => {
      const run = ctx.run;
      if (!run?.nhanVat) return 'khong_tick';
      const s = readState(run.flags);
      s.announcedRealm = s.pendingRealm;
      s.announcedKey = Math.trunc(args?.key ?? announceKeyOf(s));
      writeState(run, s);
      refreshCache(run);
      return 'khong_tick';
    });
    // Roll lại 1 thẻ (mỗi thẻ 1 lượt/lượt chọn): chỉ thẻ đó đổi, cùng bậc.
    mod.addAction('roll_lai', (ctx, args, h) => {
      const run = ctx.run;
      if (!run?.nhanVat) return 'khong_tick';
      const s = readState(run.flags);
      const slot = Math.trunc(args?.slot);
      if (!(slot >= 0 && slot < 3)) return 'khong_tick';
      const before = s.pending[slot];
      const idx = rerollCard(s, slot, () => h.random());
      if (idx < 0) return 'khong_tick'; // đã dùng lượt hoặc bậc hết lõi khác
      writeState(run, s);
      refreshCache(run);
      mod.log(`【Tu tiên nhưng tôi có Hextech】 Roll lại thẻ ${slot + 1}: ${CORES[before]?.name || '?'} -> ${CORES[idx].name} (${RARITY[CORES[idx].rarity].label}).`);
      return 'khong_tick';
    });
    // Chọn 1 trong 3 thẻ cùng bậc.
    mod.addAction('chon_loi', (ctx, args, h) => {
      const run = ctx.run;
      if (!run?.nhanVat) return 'khong_tick';
      const s = readState(run.flags);
      const slot = Math.trunc(args?.slot);
      const idx = s.pending[slot];
      if (!hasPending(s) || !(idx >= 0 && idx < CORES.length) || s.owned.includes(idx)) return 'khong_tick';
      const core = CORES[idx];
      const banned = EXCLUDE.get(core.id);
      if (banned && s.owned.some((i) => banned.has(CORES[i].id))) return 'khong_tick'; // không bao giờ đủ combo hồi sinh
      const realm = realmOf(run);
      const kind = pendingKindOf(s), key = pendingKeyOf(s);
      const label = offerLabel(tt, s);
      s.owned.push(idx);
      s.pendingRealm = -1; s.pendingKind = -1; s.pendingKey = -1;
      s.pending = [-1, -1, -1]; s.pendingReroll = [0, 0, 0]; s.rolledTier = -1; s.pendingTier = -1;
      writeState(run, s);
      run.flags[F(`chosen_realm_${idx}`)] = realm;
      run.flags[F(`chosen_kind_${idx}`)] = kind;
      run.flags[F(`chosen_key_${idx}`)] = key;
      refreshCache(run);
      // Hiệu ứng một lần khi chọn (thọ/linh thạch/vật phẩm...). Lỗi ở đây phải
      // lộ ra log chứ không nuốt: ném tiếp sẽ rollback cả lựa chọn, nên bắt và báo.
      try {
        const api = makeApi(core, ctx, h);
        if (core.fx?.onPickEffects?.length) api.applyEffects(core.fx.onPickEffects);
        core.fx?.onPick?.(ctx, api);
      } catch (e) {
        mod.log(`【Tu tiên nhưng tôi có Hextech】 Lỗi áp hiệu ứng khi chọn ${core.name}: ${e?.message || e}`);
      }
      refreshCache(run);
      mod.log(`【Tu tiên nhưng tôi có Hextech】 ${label} — đã lắp ${core.name} (${RARITY[core.rarity].label}). ${summary(readState(run.flags))}`);
      // Nhảy cóc nhiều mốc: mở lượt tiếp theo ngay (hàng đợi từng mốc).
      maybeOpenPending(run, readState(run.flags), () => h.random(), (m) => mod.log(m));
      refreshCache(run);
      return 'khong_tick';
    });
    // Lưu cài đặt từ panel riêng. Đổi chế độ (hoặc đổi số năm ở chế độ năm):
    // mốc của chế độ mới tính từ hiện tại — không bù mốc đã qua, lượt đang
    // chờ (nếu có) giữ nguyên thẻ đã roll. Chỉ đổi tỷ lệ thì không đụng mốc.
    mod.addAction('cai_dat', (ctx, args) => {
      const run = ctx.run;
      const before = loadSettings();
      const after = saveSettings(args?.settings);
      if (run?.nhanVat) {
        const s = readState(run.flags);
        if (s.v !== 0 && (after.mode !== before.mode || (after.mode === 'years' && after.years !== before.years))) {
          if (after.mode === 'minor') s.nextMinor = progressOf(run) + 1;
          else if (after.mode === 'years') s.nextYearDue = yearOf(run) + after.years;
          else s.nextRealm = realmOf(run) + 1;
          writeState(run, s);
        }
        refreshCache(run);
      }
      mod.log(`【Tu tiên nhưng tôi có Hextech】 Cài đặt: tỷ lệ ${ratesText(after.rates)} · nhận lõi: ${MODES[after.mode]}${after.mode === 'years' ? ` (mỗi ${after.years} năm)` : ''}.`);
      return 'khong_tick';
    });
    // Event của lõi: đi qua action để ghi state trong transaction + có h.random().
    mod.addAction('core_event', (ctx, args, h) => {
      const run = ctx.run;
      if (!run?.nhanVat) return 'khong_tick';
      refreshCache(run);
      for (const core of ownedCores()) {
        const fn = core.fx.events?.[args?.event];
        if (fn) fn(ctx, args?.payload || {}, makeApi(core, ctx, h));
      }
      refreshCache(run);
      return 'khong_tick';
    });
  },

  ready(tt, mod) {
    ttRef = tt;
    modRef = mod;
    const sync = () => { try { tt.game.modAction(MOD_ID, 'dong_bo', {}); } catch (e) { /* guard */ } };
    // Event lõi khai báo trong fx.events (trừ breakthrough xử lý riêng bên dưới).
    const CORE_EVENTS = ['combatEnd', 'combatStart', 'itemGained', 'itemLost', 'itemUsed', 'craft',
      'professionPromoted', 'encounterEnd', 'choiceMade', 'cultivationGain', 'travel', 'lifeEnd'];
    for (const ev of CORE_EVENTS) {
      tt.on(ev, (payload) => {
        if (!ownedCores().some((c) => c.fx.events?.[ev])) return;
        try { tt.game.modAction(MOD_ID, 'core_event', { event: ev, payload }); } catch (e) { /* guard */ }
      });
    }
    let modalOpenKey = -2;
    const openOfferModal = () => {
      const s = readState(tt.state()?.run?.flags);
      if (!hasPending(s) || modalOpenKey === announceKeyOf(s)) return;
      modalOpenKey = announceKeyOf(s);
      const tier = RARITY_ORDER[s.pendingTier] || CORES[s.pending.find((i) => i >= 0)]?.rarity;
      try {
        const m = tt.ui.kit.modal({
          title: `${offerTitle(tt, s)} · bậc ${RARITY[tier]?.label || ''}`,
          size: 'lg',
          closeOnBackdrop: true,
          mount: (el) => { el.append(buildOffer(tt, mod, () => { try { m.close(); } catch (e) { /* đã đóng */ } })); },
          buttons: [{ text: 'Để sau (thẻ vẫn chờ ở panel Tu tiên nhưng tôi có Hextech)', kind: 'flat' }],
        });
        const key = announceKeyOf(s);
        Promise.resolve(m.closed)
          .then(() => { if (modalOpenKey === key) modalOpenKey = -2; })
          .catch(() => { if (modalOpenKey === key) modalOpenKey = -2; });
      } catch (e) { modalOpenKey = -2; }
    };
    // Hiện toast + modal cho lượt chờ chưa từng hiện (mở đầu đời, cài giữa
    // kiếp, đột phá). Đánh dấu bền trong flags: reload không hiện lại, thẻ
    // vẫn chờ ở panel/tab Nhân vật.
    const announceIfNeeded = () => {
      try {
        const s = readState(tt.state()?.run?.flags);
        if (!hasPending(s) || s.announcedKey === announceKeyOf(s)) return;
        const tier = RARITY_ORDER[s.pendingTier];
        const head = offerLabel(tt, s);
        tt.ui.toast(`【Tu tiên nhưng tôi có Hextech】 ${head} — roll ra bậc ${RARITY[RARITY_ORDER[s.rolledTier]]?.label || ''}, chọn 1 trong 3 lõi ${RARITY[tier]?.label || ''}!`);
        tt.game.modAction(MOD_ID, 'danh_dau_hien', { key: announceKeyOf(s) });
        openOfferModal();
      } catch (e) { /* guard */ }
    };
    tt.on('runStart', () => { sync(); announceIfNeeded(); });
    tt.on('timePass', () => { sync(); announceIfNeeded(); });
    tt.on('breakthrough', (payload) => {
      // Lõi nghe event đột phá (pity, thọ theo cảnh, bổng lộc...) kể cả khi
      // thất bại. Bổ sung realmAfter/isMajor cho handler của lõi.
      const realmNow = realmOf(tt.state()?.run);
      const enriched = {
        ...payload,
        isMajor: true,
        realmAfter: Number.isFinite(payload?.realm) ? payload.realm : realmNow,
        realmBefore: payload?.success ? realmNow - 1 : realmNow,
      };
      if (ownedCores().some((c) => c.fx.events?.breakthrough)) {
        try { tt.game.modAction(MOD_ID, 'core_event', { event: 'breakthrough', payload: enriched }); } catch (e) { /* guard */ }
      }
      if (!payload?.success) return;
      try {
        tt.game.modAction(MOD_ID, 'mo_loi', {});
        announceIfNeeded();
      } catch (e) { /* guard */ }
    });
    try {
      tt.subscribe((st, prev) => {
        try {
          refreshCache(st?.run);
          // Lưới an toàn: cảnh giới tăng mà lỡ event breakthrough thì đồng bộ mở lượt.
          const r = st?.run?.nhanVat?.canhGioi, pr = prev?.run?.nhanVat?.canhGioi;
          const tg = st?.run?.nhanVat?.tieuCanhGioi, ptg = prev?.run?.nhanVat?.tieuCanhGioi;
          const nam = st?.run?.nam, pnam = prev?.run?.nam;
          if ((Number.isFinite(r) && Number.isFinite(pr) && r > pr)
            || (Number.isFinite(tg) && Number.isFinite(ptg) && (r > pr || tg > ptg))
            || (Number.isFinite(nam) && Number.isFinite(pnam) && nam > pnam)) { sync(); announceIfNeeded(); }
        } catch (e) { /* giữ cache */ }
      });
    } catch (e) { /* không subscribe được */ }

    const mount = (el, tt2) => {
      const draw = () => {
        try {
          const ae = typeof document !== 'undefined' ? document.activeElement : null;
          if (ae && ae.classList?.contains?.('lcn-input') && el.contains?.(ae)) return; // đang gõ cài đặt
          el.textContent = ''; el.append(buildPanel(tt2, mod, openOfferModal));
        }
        catch (e) { el.textContent = 'Tu tiên nhưng tôi có Hextech đang chờ nhân vật của ngươi.'; }
      };
      draw();
      try { return tt2.subscribe(draw); } catch (e) { return undefined; }
    };
    mod.ui.addPanel({ id: 'loi', title: 'Tu tiên nhưng tôi có Hextech', mount });
    mod.ui.addSlot('characterTab', { id: 'loi', title: 'Lõi', mount });
    sync();
    announceIfNeeded();
  },
});

// ============ UI Huyền Thiên Dạ Sắc: 4 mẫu thẻ theo bậc + panel + cài đặt ============
let cssInjected = false;
function injectCss() {
  if (cssInjected || typeof document === 'undefined') return;
  cssInjected = true;
  const style = document.createElement('style');
  style.textContent = `
/* Huyền Thiên Dạ Sắc: tím đen sao trời, góc hoa văn vàng; bậc càng xịn càng rực.
   Concept màu thẻ khớp concept màu thủy tinh icon cùng bậc. */
.lcn-grid{display:flex;gap:14px;flex-wrap:wrap;align-items:stretch;justify-content:center;padding:10px 4px 12px;border-radius:18px;
  background:radial-gradient(circle 1.6px at 8% 18%,#fff 98%,transparent),radial-gradient(circle 1.2px at 22% 72%,#cfd8ff 98%,transparent),
  radial-gradient(circle 1.8px at 46% 12%,#fff 98%,transparent),radial-gradient(circle 1.2px at 63% 84%,#ffe9b8 98%,transparent),
  radial-gradient(circle 1.6px at 82% 26%,#fff 98%,transparent),radial-gradient(circle 1.2px at 93% 66%,#cfd8ff 98%,transparent),
  radial-gradient(circle 1.1px at 35% 44%,#fff 98%,transparent),radial-gradient(circle 1.3px at 74% 52%,#fff 98%,transparent),
  linear-gradient(180deg,#171233,#0d0a24 70%,#120e2e)}
.lcn-card{--lcn-c:#d98a4a;--lcn-c2:#8c5220;--lcn-pill:#a8642e;--lcn-glow:rgba(217,138,74,.5);
  flex:1 1 196px;max-width:284px;display:flex;flex-direction:column;gap:7px;padding:16px 14px 13px;position:relative;
  border-radius:16px;text-align:center;color:#f2ecff;
  background:radial-gradient(circle 1.3px at 14% 22%,rgba(255,255,255,.95) 98%,transparent),radial-gradient(circle 1px at 84% 16%,rgba(255,255,255,.8) 98%,transparent),
  radial-gradient(circle 1.2px at 70% 58%,rgba(207,216,255,.85) 98%,transparent),radial-gradient(circle 1px at 24% 78%,rgba(255,233,184,.8) 98%,transparent),
  radial-gradient(circle 1.1px at 90% 86%,rgba(255,255,255,.75) 98%,transparent),
  linear-gradient(180deg,#2a1c52,#1d1440 55%,#150f33);
  border:2px solid #d4af37;
  box-shadow:0 4px 14px rgba(5,2,20,.55),inset 0 0 0 1px rgba(212,175,55,.35),inset 0 -18px 28px -20px var(--lcn-glow);
  transition:transform .18s ease,box-shadow .18s ease;
  animation:lcn-in .45s cubic-bezier(.2,.9,.3,1.2) both}
.lcn-card:hover,.lcn-card:focus-within{transform:translateY(-5px) scale(1.015);
  box-shadow:0 16px 32px -8px var(--lcn-glow),0 4px 12px rgba(5,2,20,.6),inset 0 0 0 1px rgba(255,232,154,.65)}
@keyframes lcn-in{from{opacity:0;transform:translateY(16px) scale(.96)}to{opacity:1;transform:none}}
/* Hoa văn vàng 4 góc */
.lcn-card::after{content:"❖";position:absolute;inset:3px;border-radius:13px;border:1px solid rgba(212,175,55,.4);
  color:#d4af37;font-size:13px;line-height:1;text-align:left;padding:2px 5px;pointer-events:none;
  text-shadow:0 0 8px rgba(212,175,55,.8);opacity:.9}
.lcn-tier{align-self:center;font-size:11px;letter-spacing:3px;font-weight:900;text-transform:uppercase;color:#171006;
  background:linear-gradient(180deg,#ffe066,#f5c518);padding:4px 15px 4px 18px;border-radius:999px;
  box-shadow:0 2px 8px var(--lcn-glow),inset 0 1px 0 rgba(255,255,255,.45)}
.lcn-icon{margin:2px auto 0;width:108px;height:108px;display:flex;align-items:center;justify-content:center;
  filter:drop-shadow(0 6px 12px var(--lcn-glow))}
.lcn-name{font-weight:800;font-size:18px;line-height:1.25;color:#fff8e6;text-shadow:0 1px 6px rgba(0,0,0,.5)}
.lcn-path{font-size:11.5px;color:#efe9ff;font-weight:600;letter-spacing:.4px}
.lcn-divider{height:1px;margin:1px 10px;background:linear-gradient(90deg,transparent,var(--lcn-c),transparent);opacity:.85}
.lcn-lines{text-align:left;font-size:13px;line-height:1.5;display:flex;flex-direction:column;gap:4px;color:#ece6ff;
  background:rgba(13,9,36,.55);border:1px solid rgba(212,175,55,.28);border-radius:10px;padding:8px 10px}
.lcn-good{color:#8ff5b0} .lcn-bad{color:#ff9d9d;font-weight:600}
.lcn-warn{font-size:12px;font-weight:700;color:#171006;background:#ffd94d;border:1px dashed #8a6508;border-radius:8px;padding:5px 7px;text-align:left}
.lcn-stamp{position:absolute;top:12px;right:-4px;font-size:10px;font-weight:800;color:#fff;background:linear-gradient(90deg,#a41623,#e53935);
  padding:3px 9px;border-radius:3px;transform:rotate(7deg);letter-spacing:1.5px;box-shadow:0 3px 8px rgba(164,22,35,.5);z-index:2}
.lcn-btn{margin-top:auto;font-weight:800;border-radius:999px!important;border:1px solid rgba(255,255,255,.35)!important;
  background:linear-gradient(180deg,#ffe066,#f5c518)!important;color:#171006!important;
  box-shadow:0 4px 12px var(--lcn-glow),inset 0 1px 0 rgba(255,255,255,.5)}
.lcn-btn:hover{filter:brightness(1.12)}
.lcn-reroll{margin-top:8px;width:100%;padding:7px 10px;border-radius:999px;cursor:pointer;font-size:12.5px;font-weight:800;
  color:#ffe89a;background:rgba(13,9,36,.65);border:1px dashed rgba(255,232,154,.75);transition:all .15s}
.lcn-reroll:hover:not(:disabled){background:rgba(90,64,180,.55);border-style:solid;filter:brightness(1.15)}
.lcn-reroll:disabled{opacity:.8;cursor:not-allowed;border-style:solid;border-color:rgba(255,255,255,.45);color:#efe9ff;background:rgba(58,40,110,.75)}
/* Đồng — tam giác đồng ấm */
.lcn-dong{--lcn-c:#e09a52;--lcn-c2:#6e3f16;--lcn-pill:#a8642e;--lcn-glow:rgba(224,154,82,.5)}
/* Bạc — tứ giác bạc xanh lạnh, viền sáng hơn */
.lcn-bac{--lcn-c:#c3d3e2;--lcn-c2:#46586a;--lcn-pill:#7d93a8;--lcn-glow:rgba(180,205,230,.6);border-color:#c9d6e2}
.lcn-bac .lcn-icon{filter:drop-shadow(0 6px 14px rgba(180,205,230,.8))}
/* Vàng — ngũ giác vàng kim, hào quang ấm dày */
.lcn-vang{--lcn-c:#f2cd5c;--lcn-c2:#8a6508;--lcn-pill:#c49a24;--lcn-glow:rgba(242,205,92,.7);border-width:2.5px}
.lcn-vang .lcn-icon{filter:drop-shadow(0 6px 16px rgba(242,205,92,.9))}
/* Kim Cương — lục giác prismatic: viền cầu vồng, shimmer quét, hào quang nhịp, sao nhấp nháy */
.lcn-kim_cuong{--lcn-c:#b48cff;--lcn-c2:#4a2d8f;--lcn-pill:#7a5fd0;--lcn-glow:rgba(168,140,255,.85);
  border:2.5px solid transparent;
  background:radial-gradient(circle 1.6px at 16% 20%,#fff 98%,transparent),radial-gradient(circle 1.3px at 86% 14%,#ffe9f6 98%,transparent),
  radial-gradient(circle 1.5px at 72% 62%,#d9f7ff 98%,transparent),radial-gradient(circle 1.2px at 22% 82%,#fff3c4 98%,transparent),
  linear-gradient(180deg,#32205e,#211547 55%,#170f38) padding-box,
  linear-gradient(135deg,#8be9ff,#7aa8ff,#b48cff,#ff8fd6,#ffd28f,#8ff5c8) border-box;
  animation:lcn-in .45s cubic-bezier(.2,.9,.3,1.2) both,lcn-pulse 2.2s ease-in-out .5s infinite}
.lcn-kim_cuong::before{content:"✦ ✧ ✦";position:absolute;top:34px;left:0;right:0;z-index:1;pointer-events:none;
  color:#fff;font-size:13px;letter-spacing:52px;text-indent:52px;text-shadow:0 0 10px #b48cff,0 0 18px #8be9ff;
  animation:lcn-twinkle 1.5s ease-in-out infinite}
.lcn-kim_cuong .lcn-icon{filter:drop-shadow(0 0 18px rgba(180,140,255,.95)) drop-shadow(0 6px 14px rgba(139,233,255,.7))}
.lcn-kim_cuong .lcn-tier{background:linear-gradient(90deg,#8be9ff,#ffd94d,#ff8fd6);color:#171006}
.lcn-kim_cuong .lcn-btn{background:linear-gradient(90deg,#8be9ff,#ffd94d,#ff8fd6)!important;color:#171006!important}
@keyframes lcn-twinkle{0%,100%{opacity:.35}50%{opacity:1}}
@keyframes lcn-pulse{0%,100%{box-shadow:0 4px 14px rgba(5,2,20,.55),0 0 14px rgba(168,140,255,.45)}50%{box-shadow:0 4px 14px rgba(5,2,20,.55),0 0 34px rgba(255,143,214,.75),0 0 20px rgba(139,233,255,.6)}}
@media (prefers-reduced-motion:reduce){.lcn-card,.lcn-kim_cuong,.lcn-kim_cuong::before{animation:none}.lcn-card{transition:none}}
@media (max-width:560px){.lcn-card{flex-basis:100%;max-width:340px}.lcn-icon{width:96px;height:96px}}
/* Panel Huyền Thiên Dạ Sắc */
.lcn-panel{border-radius:16px;padding:12px 14px;color:#f2ecff;border:1px solid rgba(212,175,55,.55);
  background:radial-gradient(circle 1.3px at 6% 12%,rgba(255,255,255,.9) 98%,transparent),radial-gradient(circle 1px at 92% 8%,rgba(255,255,255,.75) 98%,transparent),
  radial-gradient(circle 1.2px at 78% 46%,rgba(207,216,255,.8) 98%,transparent),radial-gradient(circle 1px at 14% 88%,rgba(255,233,184,.75) 98%,transparent),
  linear-gradient(180deg,#1d1440,#120e2e)}
.lcn-owned{display:flex;gap:11px;align-items:flex-start;border-left:4px solid #999;border-radius:10px;padding:7px 9px;margin:6px 0;
  background:rgba(13,9,36,.5);border-top:1px solid rgba(212,175,55,.22);border-right:1px solid rgba(212,175,55,.22);border-bottom:1px solid rgba(212,175,55,.22);
  font-size:13px;line-height:1.45;color:#ece6ff}
.lcn-owned .lcn-icon{width:56px;height:56px;flex:none;margin:0}
.lcn-owned .lcn-good{color:#8ff5b0}.lcn-owned .lcn-bad{color:#ff9d9d}
/* Panel cài đặt riêng */
.lcn-set{border:1px solid rgba(212,175,55,.45);border-radius:12px;padding:10px 12px;margin:6px 0 10px;
  background:linear-gradient(180deg,rgba(58,40,110,.55),rgba(13,9,36,.55));color:#f2ecff}
.lcn-set-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:7px 0}
.lcn-set-label{font-size:12.5px;font-weight:700;min-width:118px;color:#ffe89a}
.lcn-rate{display:flex;align-items:center;gap:5px;font-size:12.5px}
.lcn-dot{width:10px;height:10px;border-radius:50%;flex:none;box-shadow:inset 0 -2px 3px rgba(0,0,0,.3),0 0 6px rgba(255,255,255,.35)}
.lcn-input{width:62px;padding:5px 7px;border:1px solid rgba(212,175,55,.55);border-radius:7px;font-size:13px;
  background:#150f33;color:#fff8e6}
select.lcn-input{width:auto;max-width:100%}
.lcn-input:focus{outline:2px solid #d4af37;outline-offset:1px}
.lcn-set-note{font-size:12.5px;color:#ffffff;font-weight:600;line-height:1.5}
.lcn-set-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:9px}
.lcn-set-btn{padding:7px 16px;border-radius:999px;border:1px solid #ffe89a;cursor:pointer;font-size:13px;font-weight:800;
  background:linear-gradient(180deg,#f6d97b,#d4af37);color:#4a3503;box-shadow:0 2px 8px rgba(212,175,55,.45)}
.lcn-set-btn:hover{filter:brightness(1.08)}
.lcn-set-btn.flat{background:#2a1c52;color:#ffffff;border-color:rgba(212,175,55,.6);box-shadow:none;font-weight:600}

/* 2.0.0: chữ nổi vàng nền / đen chữ như mặc định, hết chữ nhạt khó đọc */
.lcn-head{display:block;margin:12px 0 8px;padding:7px 12px;border-radius:10px;font-size:15px;font-weight:900;
  background:linear-gradient(180deg,#ffe066,#f5c518);color:#171006;box-shadow:0 2px 8px rgba(245,197,24,.35)}
.lcn-head:first-child{margin-top:0}
.lcn-text{font-size:13px;line-height:1.55;color:#ffffff;background:rgba(10,6,28,.72);
  border:1px solid rgba(255,224,102,.45);border-radius:10px;padding:9px 11px;margin:6px 0}
.lcn-credit{display:inline-block;margin:2px 0 8px;padding:5px 12px;border-radius:999px;font-size:13px;font-weight:900;
  background:#ffd94d;color:#171006;border:1px solid #fff3b0}
.lcn-note{font-size:13px;font-weight:700;line-height:1.5;color:#171006;background:linear-gradient(180deg,#ffe066,#f5c518);
  border-radius:12px;padding:9px 12px;margin:4px 0 8px;text-align:center;box-shadow:0 3px 10px rgba(245,197,24,.35)}
.lcn-support{margin-top:14px;padding:12px;border-radius:14px;text-align:center;color:#171006;
  background:linear-gradient(180deg,#fff3b0,#ffd94d);border:2px solid #f5c518;box-shadow:0 4px 14px rgba(245,197,24,.35)}
.lcn-support-title{font-size:16px;font-weight:900;margin:0 0 6px;color:#171006}
.lcn-support-text{font-size:13px;line-height:1.55;margin:0 auto 10px;max-width:520px;color:#2b1d00}
.lcn-qr-btn{display:block;margin:0 auto;padding:0;border:3px solid #171006;border-radius:14px;cursor:zoom-in;background:#fff;overflow:hidden}
.lcn-qr-btn img{display:block;width:min(260px,78vw);height:auto}
.lcn-qr-hint{font-size:12px;font-weight:700;margin-top:7px;color:#2b1d00}
.lcn-qr-overlay{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;
  background:rgba(5,2,20,.88);cursor:zoom-out;padding:16px}
.lcn-qr-overlay img{max-width:min(92vw,560px);max-height:92vh;border-radius:16px;border:3px solid #ffd94d;background:#fff}
.lcn-wide-btn{display:block;width:100%;margin:8px 0;padding:9px 14px;border-radius:999px;cursor:pointer;
  font-size:13.5px;font-weight:900;background:linear-gradient(180deg,#ffe066,#f5c518);color:#171006;border:1px solid #fff3b0}
.lcn-empty{font-size:13px;color:#ffffff;background:rgba(10,6,28,.72);border:1px dashed rgba(255,224,102,.6);
  border-radius:10px;padding:9px 11px;margin:6px 0}
`;
  document.head.append(style);
}
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function patchWarnText(core) {
  const broken = corePatchBroken(core);
  if (!broken.length) return null;
  const parts = broken.map((p) => `${p.path}.${p.name}`);
  return debuffSuspended(core)
    ? `⚠ Patch hỏng do game cập nhật (${parts.join(', ')}): phần thưởng patch chưa chạy, giá phải trả đã gỡ tạm. Cần bản mod cập nhật theo game.`
    : `⚠ Patch hỏng do game cập nhật (${parts.join(', ')}): phần hiệu ứng patch chưa chạy, phần còn lại vẫn hoạt động.`;
}
function buildCard(tt, mod, idx, slot, onChosen, reroll) {
  const core = CORES[idx];
  const rar = RARITY[core.rarity];
  const card = el('div', `lcn-card lcn-${core.rarity}`);
  card.style.animationDelay = `${slot * 0.12}s`;
  if (core.tradeoff) card.append(el('div', 'lcn-stamp', 'ĐÁNH ĐỔI'));
  const icon = el('div', 'lcn-icon');
  icon.innerHTML = iconSvg(core.id, 100, core.rarity);
  card.append(el('div', 'lcn-tier', `◆ ${rar.label} ◆`), icon,
    el('div', 'lcn-name', core.name), el('div', 'lcn-path', core.path), el('div', 'lcn-divider'));
  const lines = el('div', 'lcn-lines');
  for (const line of core.lines) lines.append(el('div', line.good ? 'lcn-good' : 'lcn-bad', `${line.good ? '▲' : '▼'} ${line.text}`));
  card.append(lines);
  const warn = patchWarnText(core);
  if (warn) card.append(el('div', 'lcn-warn', warn));
  if (!core.fx) card.append(el('div', 'lcn-warn', 'Lõi này chưa cắm hiệu ứng (bản đang hoàn thiện).'));
  const btn = tt.ui.kit.button({
    text: 'Lắp lõi này', kind: 'flat', block: true,
    onClick: () => {
      tt.game.modAction(MOD_ID, 'chon_loi', { slot });
      tt.ui.toast(`Đã lắp ${core.name} (${rar.label}).`);
      onChosen?.();
    },
  });
  btn.classList.add('lcn-btn');
  card.append(btn);
  if (reroll) { // nút roll lại riêng dưới mỗi thẻ, 1 lượt/thẻ/lượt chọn
    const rb = el('button', 'lcn-reroll');
    if (reroll.used) { rb.textContent = '↻ Đã roll lại thẻ này'; rb.disabled = true; }
    else if (!reroll.available) { rb.textContent = '↻ Hết lõi khác cùng bậc'; rb.disabled = true; }
    else {
      rb.textContent = '↻ Roll lại thẻ này (1 lượt)';
      rb.title = 'Chỉ thẻ này đổi thành lõi khác cùng bậc, 2 thẻ còn lại giữ nguyên';
      rb.addEventListener('click', () => reroll.onClick());
    }
    card.append(rb);
  }
  return card;
}
function buildOffer(tt, mod, onChosen) {
  injectCss();
  const wrap = el('div');
  const draw = () => { wrap.textContent = ''; drawInto(wrap); };
  const drawInto = (wrap) => {
  const s = readState(tt.state()?.run?.flags);
  if (!hasPending(s)) { wrap.append(el('div', 'lcn-note', 'Không có lượt chọn lõi nào đang chờ.')); return; }
  const tierKey = RARITY_ORDER[s.pendingTier];
  const rolledKey = RARITY_ORDER[s.rolledTier];
  const note = tierKey !== rolledKey
    ? `Roll ra bậc ${RARITY[rolledKey]?.label} nhưng bậc đó hết lõi chưa sở hữu — đã hạ xuống bậc ${RARITY[tierKey]?.label}. Cả 3 thẻ cùng bậc ${RARITY[tierKey]?.label}, chọn 1.`
    : `Lượt này roll ra bậc ${RARITY[tierKey]?.label} — cả 3 thẻ cùng bậc, chọn 1. Mỗi thẻ có 1 lượt roll lại riêng ở nút dưới thẻ (chỉ thẻ đó đổi, cùng bậc). Lõi cộng dồn cả kiếp, không trùng.`;
  const noteEl = el('div', 'lcn-note', note);
  wrap.append(noteEl);
  const grid = el('div', 'lcn-grid');
  s.pending.forEach((idx, slot) => {
    if (!(idx >= 0 && idx < CORES.length)) return;
    grid.append(buildCard(tt, mod, idx, slot, onChosen, {
      used: !!s.pendingReroll?.[slot],
      available: canReroll(s, slot),
      onClick: () => { tt.game.modAction(MOD_ID, 'roll_lai', { slot }); draw(); },
    }));
  });
  wrap.append(grid);
  };
  draw();
  return wrap;
}
// Panel cài đặt riêng của mod: tỷ lệ roll + chế độ nhận lõi.
function buildSettings(tt, mod) {
  injectCss();
  const cur = loadSettings();
  const box = el('div', 'lcn-set');
  const rateInputs = {};
  const row1 = el('div', 'lcn-set-row');
  row1.append(el('span', 'lcn-set-label', 'Tỷ lệ roll bậc (%)'));
  for (const k of RARITY_ORDER) {
    const lab = el('label', 'lcn-rate');
    const dot = el('span', 'lcn-dot'); dot.style.background = RARITY[k].color;
    const input = el('input', 'lcn-input');
    input.type = 'number'; input.min = '0'; input.max = '100'; input.step = '1';
    input.value = String(cur.rates[k]);
    rateInputs[k] = input;
    lab.append(dot, el('span', null, RARITY[k].label), input);
    row1.append(lab);
  }
  box.append(row1);
  const eff = el('div', 'lcn-set-note');
  const showEff = () => {
    const raw = {}; let sum = 0;
    for (const k of RARITY_ORDER) { raw[k] = Number(rateInputs[k].value) || 0; sum += Math.max(0, raw[k]); }
    const norm = normalizeSettings({ rates: raw, mode: cur.mode, years: cur.years });
    eff.textContent = sum <= 0
      ? '⚠ Tổng tỷ lệ đang là 0 — lưu sẽ quay về mặc định 50/30/15/5.'
      : `Tổng nhập: ${Math.round(sum * 10) / 10}%${Math.abs(sum - 100) > 0.001 ? ' → tự chuẩn hóa về 100%' : ''}. Tỷ lệ hiệu lực: ${ratesText(norm.rates)}.`;
  };
  for (const k of RARITY_ORDER) rateInputs[k].addEventListener?.('input', showEff);
  showEff();
  box.append(eff);

  const row2 = el('div', 'lcn-set-row');
  row2.append(el('span', 'lcn-set-label', 'Cách nhận lõi'));
  const modeSel = el('select', 'lcn-input');
  for (const [v, label] of Object.entries(MODES)) {
    const opt = el('option', null, label); opt.value = v;
    if (v === cur.mode) opt.selected = true;
    modeSel.append(opt);
  }
  modeSel.value = cur.mode;
  const yearsWrap = el('label', 'lcn-rate');
  const yearsInput = el('input', 'lcn-input');
  yearsInput.type = 'number'; yearsInput.min = '1'; yearsInput.max = '200'; yearsInput.step = '1';
  yearsInput.value = String(cur.years);
  yearsWrap.append(el('span', null, 'mỗi'), yearsInput, el('span', null, 'năm game'));
  const syncYears = () => { yearsWrap.style.display = modeSel.value === 'years' ? '' : 'none'; };
  modeSel.addEventListener?.('change', syncYears);
  syncYears();
  row2.append(modeSel, yearsWrap);
  box.append(row2);
  box.append(el('div', 'lcn-set-note',
    'Mở đầu đời luôn được 1 lượt. Đổi chế độ giữa kiếp: mốc mới tính từ hiện tại (không bù mốc đã qua, lượt đang chờ giữ nguyên thẻ). Cài đặt lưu trên trình duyệt này, áp cho mọi kiếp.'));

  const btns = el('div', 'lcn-set-btns');
  const saveBtn = el('button', 'lcn-set-btn', 'Lưu cài đặt');
  saveBtn.addEventListener?.('click', () => {
    const rates = {};
    for (const k of RARITY_ORDER) rates[k] = Number(rateInputs[k].value) || 0;
    const next = normalizeSettings({ rates, mode: modeSel.value, years: Number(yearsInput.value) });
    try { tt.game.modAction(MOD_ID, 'cai_dat', { settings: next }); }
    catch (e) { saveSettings(next); }
    tt.ui.toast(`Đã lưu: ${ratesText(next.rates)} · ${MODES[next.mode]}${next.mode === 'years' ? ` mỗi ${next.years} năm` : ''}.`);
  });
  const resetBtn = el('button', 'lcn-set-btn flat', 'Khôi phục mặc định');
  resetBtn.addEventListener?.('click', () => {
    try { tt.game.modAction(MOD_ID, 'cai_dat', { settings: DEFAULT_SETTINGS }); }
    catch (e) { saveSettings(DEFAULT_SETTINGS); }
    for (const k of RARITY_ORDER) rateInputs[k].value = String(DEFAULT_SETTINGS.rates[k]);
    modeSel.value = DEFAULT_SETTINGS.mode;
    yearsInput.value = String(DEFAULT_SETTINGS.years);
    syncYears(); showEff();
    tt.ui.toast('Đã khôi phục mặc định: Đồng 50% · Bạc 30% · Vàng 15% · Kim Cương 5%, mỗi đại cảnh giới.');
  });
  btns.append(saveBtn, resetBtn);
  box.append(btns);
  return box;
}
function nextOfferText(tt, run, s) {
  const st = loadSettings();
  if (st.mode === 'minor') {
    const target = s.nextMinor >= 0 ? s.nextMinor : progressOf(run) + 1;
    return `Lên ${realmStageName(tt, Math.floor(target / 16), target % 16)} để nhận lượt chọn lõi tiếp theo (chế độ mỗi tiểu cảnh giới).`;
  }
  if (st.mode === 'years') {
    const due = s.nextYearDue >= 0 ? s.nextYearDue : yearOf(run) + st.years;
    return `Đến năm ${due} để nhận lượt chọn lõi tiếp theo (chế độ mỗi ${st.years} năm, nay năm ${yearOf(run)}).`;
  }
  return `Đột phá lên ${realmName(tt, Math.max(s.nextRealm, realmOf(run) + 1))} để nhận lượt chọn lõi tiếp theo.`;
}

function lcnHead(text) { return el('div', 'lcn-head', text); }
function lcnText(text) { return el('div', 'lcn-text', text); }
// Credit + QR ủng hộ: ảnh nhúng base64 trong src/support-qr.js, bấm để phóng to.
function buildSupport() {
  injectCss();
  const box = el('div', 'lcn-support');
  box.append(el('div', 'lcn-support-title', 'Cảm ơn mọi người đã chơi mod! ❤'));
  box.append(el('div', 'lcn-support-text',
    `Mod được làm bởi ${CREDIT}. Nếu mọi người thích mod và muốn ủng hộ, có thể quét mã QR bên dưới. Cảm ơn mọi người rất nhiều!`));
  const btn = el('button', 'lcn-qr-btn');
  btn.type = 'button';
  btn.title = 'Bấm để phóng to mã QR ủng hộ';
  const img = el('img');
  img.src = SUPPORT_QR_DATA_URL;
  img.alt = 'Mã QR ủng hộ mod Tu tiên nhưng tôi có Hextech';
  img.loading = 'lazy';
  btn.append(img);
  btn.addEventListener?.('click', () => {
    if (typeof document === 'undefined') return;
    const ov = el('div', 'lcn-qr-overlay');
    const big = el('img');
    big.src = SUPPORT_QR_DATA_URL;
    big.alt = img.alt;
    ov.append(big);
    ov.addEventListener?.('click', () => ov.remove());
    document.body.append(ov);
  });
  box.append(btn, el('div', 'lcn-qr-hint', 'Bấm vào ảnh để phóng to · Credit: ' + CREDIT));
  return box;
}
function buildPanel(tt, mod, openOfferModal) {
  injectCss();
  const kit = tt.ui.kit;
  const wrap = el('div', 'lcn-panel');
  const run = tt.state()?.run;
  const s = readState(run?.flags);
  const st = loadSettings();
  wrap.append(lcnHead('Tu tiên nhưng tôi có Hextech'));
  wrap.append(el('div', 'lcn-credit', 'Credit: ' + CREDIT));
  wrap.append(lcnText(
    `Mở đầu đời được chọn 1 lõi, sau đó nhận thêm theo chế độ đang chọn (${MODES[st.mode].toLowerCase()}${st.mode === 'years' ? `, mỗi ${st.years} năm` : ''}). Mỗi lượt mod roll độ hiếm một lần cho cả lượt (${ratesText(st.rates)}) rồi hiện 3 thẻ cùng bậc đó — chọn 1, mỗi thẻ có 1 lượt roll lại riêng (nút dưới thẻ, chỉ thẻ đó đổi cùng bậc). Lõi cộng dồn cả kiếp, không trùng; Bất Tử Chi Khu và Niết Bàn Nhất Mệnh không bao giờ cùng xuất hiện. Trần từ lõi: đột phá +20 điểm %, ngộ tính +30, giá mua -25%, giá bán +35%. Cài mod giữa kiếp chỉ nhận một lượt mở đầu ở cảnh giới hiện tại, không bù mốc đã qua.`));
  wrap.append(lcnHead('Cài đặt Tu tiên nhưng tôi có Hextech'));
  wrap.append(buildSettings(tt, mod));
  if (hasPending(s)) {
    wrap.append(lcnHead(`Chọn lõi — ${offerLabel(tt, s)}`));
    wrap.append(buildOffer(tt, mod, null));
    const ovBtn = el('button', 'lcn-wide-btn', 'Mở overlay chọn lõi');
    ovBtn.addEventListener?.('click', () => openOfferModal?.());
    wrap.append(ovBtn);
  } else {
    wrap.append(lcnText(s.v === 0 ? 'Đang chờ nhân vật của ngươi.' : nextOfferText(tt, run, s)));
  }
  wrap.append(lcnHead(`Lõi đã lắp (${s.owned.length})`));
  if (!s.owned.length) {
    wrap.append(el('div', 'lcn-empty', 'Chưa lắp lõi nào.'));
  } else {
    for (const idx of s.owned) {
      const core = CORES[idx];
      const rar = RARITY[core.rarity];
      const row = el('div', 'lcn-owned');
      row.style.borderLeftColor = rar.color;
      const icon = el('div', 'lcn-icon');
      icon.innerHTML = iconSvg(core.id, 52, core.rarity);
      const body = el('div');
      const chosenRealm = num(run?.flags, `chosen_realm_${idx}`, -1);
      const chosenKind = Math.trunc(num(run?.flags, `chosen_kind_${idx}`, -1));
      const chosenKey = Math.trunc(num(run?.flags, `chosen_key_${idx}`, -1));
      const chosenText = chosenKind === 0 ? ' · lắp lúc mở đầu đời'
        : chosenKind === 2 && chosenKey >= 0 ? ` · lắp khi lên ${realmStageName(tt, Math.floor(chosenKey / 16), chosenKey % 16)}`
        : chosenKind === 3 && chosenKey >= 0 ? ` · lắp năm ${chosenKey}`
        : chosenRealm === 0 ? ' · lắp lúc mở đầu đời'
        : (chosenRealm > 0 ? ` · lắp khi lên ${realmName(tt, chosenRealm)}` : '');
      body.append(el('div', null, `${core.name} · ${rar.label}${chosenText}`));
      body.firstChild.style.cssText = `font-weight:700;color:${rar.color}`;
      for (const line of core.lines) body.append(el('div', line.good ? 'lcn-good' : 'lcn-bad', `${line.good ? '▲' : '▼'} ${line.text}`));
      try {
        const status = core.fx?.statusLine?.(run);
        if (status) body.append(el('div', 'lcn-path', status));
      } catch (e) { /* status chỉ là hiển thị */ }
      const warn = patchWarnText(core);
      if (warn) body.append(el('div', 'lcn-warn', warn));
      row.append(icon, body);
      wrap.append(row);
    }
  }
  const brokenOwned = s.owned.map((i) => CORES[i]).filter((c) => corePatchBroken(c).length);
  if (brokenOwned.length) {
    wrap.append(el('div', 'lcn-note', `⚠ ${brokenOwned.length} lõi đã lắp có patch hỏng do game cập nhật (${brokenOwned.map((c) => c.name).join(', ')}). Phần hook vẫn chạy; lõi đánh đổi đã gỡ giá phải trả. Hãy cập nhật mod theo bản game mới.`));
  }
  wrap.append(buildSupport());
  return wrap;
}

// Xuất cho test harness (không ảnh hưởng game).
export const __test = { CORES, RARITY, RARITY_ORDER, CAPS, rollRarity, rollOffer, aggregate, readState, writeState, patchHealth, debuffSuspended, corePatchBroken, clampPriceDeltas, hasPending, isFirstOffer, DEFAULT_SETTINGS, MODES, normalizeSettings, loadSettings, saveSettings, maybeOpenPending, initLife, openPending, progressOf, yearOf, pendingKindOf, offerLabel, buildPanel, buildOffer, buildSettings, buildSupport, CREDIT, rerollCard, rerollCandidates, canReroll, buildCard };
