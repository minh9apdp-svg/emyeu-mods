// Thiên Đạo Lõi — Lõi Công Nghệ 1.0.0 (game 0.3.7c)
// Mở đầu đời (nhân vật mới bắt đầu) được chọn 1 lõi; sau đó mỗi lần đột phá
// đại cảnh giới chọn tiếp 1 lõi. Mỗi lượt roll độ hiếm MỘT LẦN cho cả lượt
// (Đồng 50 / Bạc 30 / Vàng 15 / Kim Cương 5), hiện 3 thẻ CÙNG bậc đó, chọn 1.
// Lõi cộng dồn cả kiếp, không trùng, không sở hữu cả Bất Tử Chi Khu + Niết Bàn.
// Cài mod giữa kiếp (chưa từng nhận lõi): cho đúng 1 lượt mở đầu ở cảnh giới
// hiện tại, không bù các cảnh đã qua; reload/load save không lặp lượt mở đầu.
// Engine + UI + registry ở file này; metadata 80 lõi ở src/cores.js, icon ở
// src/icons.js, hiệu ứng từng lõi ở src/fx-01-20.js ... src/fx-61-80.js
// (contract fx: xem CONTRACT.md ở thư mục build).
// State phẳng trong run.flags (số nguyên), modifier đọc cache tổng hợp.
// Đổi luật, khóa Tỉ thí.
import { CORES, EXCLUDE_PAIRS } from './src/cores.js';
import { iconSvg } from './src/icons.js';
import { FX_01_20 } from './src/fx-01-20.js';
import { FX_21_40 } from './src/fx-21-40.js';
import { FX_41_60 } from './src/fx-41-60.js';
import { FX_61_80 } from './src/fx-61-80.js';

const FX_ALL = { ...FX_01_20, ...FX_21_40, ...FX_41_60, ...FX_61_80 };
for (const core of CORES) if (FX_ALL[core.id]) core.fx = FX_ALL[core.id];

const MOD_ID = 'loi_cong_nghe';
const VERSION = '1.0.0';
const F = (k) => `${MOD_ID}_${k}`;
const REALMS = ['Phàm Nhân', 'Luyện Khí', 'Trúc Cơ', 'Kết Đan', 'Nguyên Anh', 'Hóa Thần'];
const RARITY = {
  dong: { label: 'Đồng', rate: 0.50, color: '#b87333' },
  bac: { label: 'Bạc', rate: 0.30, color: '#8f9aa6' },
  vang: { label: 'Vàng', rate: 0.15, color: '#c79a1b' },
  kim_cuong: { label: 'Kim Cương', rate: 0.05, color: '#0e9db8' },
};
const RARITY_ORDER = ['dong', 'bac', 'vang', 'kim_cuong'];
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
// loi_cong_nghe_rolled_tier     = bậc đã roll (0..3), -1 = không chờ
// loi_cong_nghe_pending_tier    = bậc thực tế của 3 thẻ (sau hạ bậc nếu cạn), -1 = không chờ
// loi_cong_nghe_owned_<idx>     = 1 đã chọn lõi CORES[idx]
// loi_cong_nghe_chosen_realm_<idx> = cảnh giới khi chọn lõi đó (0 = mở đầu đời)
// loi_cong_nghe_announced_realm = pending_realm đã hiện modal/toast (không lặp khi reload)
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
    rolledTier: Math.trunc(num(flags, 'rolled_tier', -1)),
    pendingTier: Math.trunc(num(flags, 'pending_tier', -1)),
    announcedRealm: Math.trunc(num(flags, 'announced_realm', -2)),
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
  for (let slot = 0; slot < 3; slot++) run.flags[F(`pending_${slot}`)] = (s.pending[slot] ?? -1) + 1;
  for (let i = 0; i < CORES.length; i++) run.flags[F(`owned_${i}`)] = s.owned.includes(i) ? 1 : 0;
}
const realmOf = (run) => {
  const r = run?.nhanVat?.canhGioi;
  return Number.isFinite(r) ? Math.max(0, Math.trunc(r)) : 0; // không kẹp 5: cảnh giới mod thêm vẫn nhận lõi
};
const hasPending = (s) => s.pendingRealm >= 0 && s.pending.some((i) => i >= 0 && i < CORES.length);
function realmName(tt, r) {
  try {
    const name = tt?.core?.['kernel/realms']?.tenCanhGioi?.(r, 0);
    if (typeof name === 'string' && name) return name;
  } catch (e) { /* dùng tên dự phòng */ }
  return REALMS[r] || `Cảnh giới ${r}`;
}

// ---------- Roll: MỘT lần độ hiếm cho cả lượt, 3 thẻ cùng bậc ----------
// r trong [0,1): [0,.50) Đồng, [.50,.80) Bạc, [.80,.95) Vàng, [.95,1) Kim Cương.
function rollRarity(r) {
  let acc = 0;
  for (const key of RARITY_ORDER) { acc += RARITY[key].rate; if (r < acc) return key; }
  return 'kim_cuong';
}
function eligible(idx, takenIds) {
  const core = CORES[idx];
  const banned = EXCLUDE.get(core.id);
  if (banned) for (const id of banned) if (takenIds.has(id)) return false;
  return true;
}
// Trả { tier, rolledTier, cards:[idx x3] } — cards rỗng nếu bậc đã roll và mọi
// bậc thấp hơn đều cạn lõi chưa sở hữu (không leo lên bậc cao hơn).
function rollOffer(ownedIdx, rand) {
  const ownedIds = new Set(ownedIdx.map((i) => CORES[i].id));
  const rolledTier = rollRarity(rand());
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

// Mở lượt chọn cho một cảnh giới đích (0 = mở đầu đời; cảnh giới hiện tại khi
// cài mod giữa kiếp; cảnh giới vừa đột phá). Roll một lần, lưu flags ngay nên
// reload/đóng panel không reroll. Trả offer hoặc null.
function openPendingAt(run, s, targetRealm, rand, log) {
  if (hasPending(s)) return null;
  const offer = rollOffer(s.owned, rand);
  s.nextRealm = targetRealm + 1;
  if (!offer.tier) { // bậc đã roll + mọi bậc thấp hơn đều cạn: không hiện thẻ, bỏ lượt này
    log?.(`【Thiên Đạo Lõi】 ${targetRealm === 0 ? 'Mở đầu đời' : `Cảnh giới ${realmName(ttRef, targetRealm)}`}: bậc ${RARITY[offer.rolledTier].label} và các bậc thấp hơn đều hết lõi chưa sở hữu — lượt này không có thẻ.`);
    writeState(run, s);
    return null;
  }
  s.pendingRealm = targetRealm;
  s.pending = offer.cards;
  s.rolledTier = RARITY_ORDER.indexOf(offer.rolledTier);
  s.pendingTier = RARITY_ORDER.indexOf(offer.tier);
  writeState(run, s);
  if (offer.tier !== offer.rolledTier) {
    log?.(`【Thiên Đạo Lõi】 Roll ra bậc ${RARITY[offer.rolledTier].label} nhưng bậc đó hết lõi chưa sở hữu — hạ xuống bậc ${RARITY[offer.tier].label}.`);
  }
  return offer;
}
// Hàng đợi đột phá: mở lượt cho cảnh giới kế tiếp nếu đã đạt (nhảy cóc nhiều
// cảnh giới thì từng cảnh giới một, chọn xong mở tiếp).
function maybeOpenPending(run, s, rand, log) {
  if (hasPending(s) || realmOf(run) < s.nextRealm) return null;
  return openPendingAt(run, s, s.nextRealm, rand, log);
}
// Khởi tạo kiếp lần đầu mod thấy nhân vật này (chưa có state):
// - Kiếp mới Phàm Nhân: lượt mở đầu đời ở cảnh giới 0, đúng một lần.
// - Cài mod giữa kiếp, chưa từng nhận lõi: đúng một lượt mở đầu ở cảnh giới
//   hiện tại, KHÔNG bù các cảnh giới đã qua (tránh nhận 3-5 lõi dồn một lúc
//   và phá cân bằng; người chơi vẫn có lõi ngay để chơi tiếp).
// Sau init, v=1 bền trong flags nên load save/reload không bao giờ lặp lại.
function initLife(run, s, rand, log) {
  if (s.owned.length) { // state lạ (có lõi mà chưa init): không mở lượt mở đầu
    s.nextRealm = realmOf(run) + 1;
    writeState(run, s);
    return null;
  }
  return openPendingAt(run, s, realmOf(run), rand, log);
}
const isFirstOffer = (s) => hasPending(s) && s.owned.length === 0;
function offerTitle(tt, s) {
  return isFirstOffer(s)
    ? 'Thiên Đạo Lõi — lượt mở đầu đời'
    : `Thiên Đạo Lõi — đột phá ${realmName(tt, s.pendingRealm)}`;
}

(window.tuTienMods ??= []).push({
  id: MOD_ID,
  name: 'Thiên Đạo Lõi — Lõi Công Nghệ',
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
      return [...input.value, { key: 'loi_cong_nghe', label: 'Thiên Đạo Lõi', value: summary(cache.state) }];
    });
    mod.modify('statTooltip', (input) => {
      if (input.stat !== 'spellPower' || !Array.isArray(input.value)) return input.value;
      return [...input.value, `Thiên Đạo Lõi: ${summary(cache.state)}`];
    });
    mod.modify('breakthroughSummary', (input) => {
      if (!Array.isArray(input.value)) return input.value;
      return [...input.value, 'Thiên Đạo Lõi: một lượt chọn lõi đã mở (3 thẻ cùng bậc).'];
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
        if (g.expect !== p.expect) mod.log(`【Thiên Đạo Lõi】 Patch ${key} có expect-hash không khớp giữa các lõi (${g.expect} / ${p.expect}).`);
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
      s.announcedRealm = Math.trunc(args?.realm ?? s.pendingRealm);
      writeState(run, s);
      refreshCache(run);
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
      const realm = s.pendingRealm;
      s.owned.push(idx);
      s.nextRealm = realm + 1;
      s.pendingRealm = -1; s.pending = [-1, -1, -1]; s.rolledTier = -1; s.pendingTier = -1;
      writeState(run, s);
      run.flags[F(`chosen_realm_${idx}`)] = realm;
      refreshCache(run);
      // Hiệu ứng một lần khi chọn (thọ/linh thạch/vật phẩm...). Lỗi ở đây phải
      // lộ ra log chứ không nuốt: ném tiếp sẽ rollback cả lựa chọn, nên bắt và báo.
      try {
        const api = makeApi(core, ctx, h);
        if (core.fx?.onPickEffects?.length) api.applyEffects(core.fx.onPickEffects);
        core.fx?.onPick?.(ctx, api);
      } catch (e) {
        mod.log(`【Thiên Đạo Lõi】 Lỗi áp hiệu ứng khi chọn ${core.name}: ${e?.message || e}`);
      }
      refreshCache(run);
      mod.log(`【Thiên Đạo Lõi】 ${realm === 0 ? 'Mở đầu đời' : `Đột phá ${realmName(tt, realm)}`} — đã lắp ${core.name} (${RARITY[core.rarity].label}). ${summary(readState(run.flags))}`);
      // Nhảy cóc nhiều cảnh giới: mở lượt tiếp theo ngay (hàng đợi từng cảnh giới).
      maybeOpenPending(run, readState(run.flags), () => h.random(), (m) => mod.log(m));
      refreshCache(run);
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
    let modalOpenRealm = -2;
    const openOfferModal = () => {
      const s = readState(tt.state()?.run?.flags);
      if (!hasPending(s) || modalOpenRealm === s.pendingRealm) return;
      modalOpenRealm = s.pendingRealm;
      const tier = RARITY_ORDER[s.pendingTier] || CORES[s.pending.find((i) => i >= 0)]?.rarity;
      try {
        const m = tt.ui.kit.modal({
          title: `${offerTitle(tt, s)} · bậc ${RARITY[tier]?.label || ''}`,
          size: 'lg',
          closeOnBackdrop: true,
          mount: (el) => { el.append(buildOffer(tt, mod, () => { try { m.close(); } catch (e) { /* đã đóng */ } })); },
          buttons: [{ text: 'Để sau (thẻ vẫn chờ ở panel Thiên Đạo Lõi)', kind: 'flat' }],
        });
        const realm = s.pendingRealm;
        Promise.resolve(m.closed)
          .then(() => { if (modalOpenRealm === realm) modalOpenRealm = -2; })
          .catch(() => { if (modalOpenRealm === realm) modalOpenRealm = -2; });
      } catch (e) { modalOpenRealm = -2; }
    };
    // Hiện toast + modal cho lượt chờ chưa từng hiện (mở đầu đời, cài giữa
    // kiếp, đột phá). Đánh dấu bền trong flags: reload không hiện lại, thẻ
    // vẫn chờ ở panel/tab Nhân vật.
    const announceIfNeeded = () => {
      try {
        const s = readState(tt.state()?.run?.flags);
        if (!hasPending(s) || s.announcedRealm === s.pendingRealm) return;
        const tier = RARITY_ORDER[s.pendingTier];
        const head = isFirstOffer(s) ? 'Lượt mở đầu đời' : `Đột phá ${realmName(tt, s.pendingRealm)}`;
        tt.ui.toast(`【Thiên Đạo Lõi】 ${head} — roll ra bậc ${RARITY[RARITY_ORDER[s.rolledTier]]?.label || ''}, chọn 1 trong 3 lõi ${RARITY[tier]?.label || ''}!`);
        tt.game.modAction(MOD_ID, 'danh_dau_hien', { realm: s.pendingRealm });
        openOfferModal();
      } catch (e) { /* guard */ }
    };
    tt.on('runStart', () => { sync(); announceIfNeeded(); });
    tt.on('timePass', sync);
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
          if (Number.isFinite(r) && Number.isFinite(pr) && r > pr) sync();
        } catch (e) { /* giữ cache */ }
      });
    } catch (e) { /* không subscribe được */ }

    const mount = (el, tt2) => {
      const draw = () => {
        try { el.textContent = ''; el.append(buildPanel(tt2, mod, openOfferModal)); }
        catch (e) { el.textContent = 'Thiên Đạo Lõi đang chờ nhân vật của ngươi.'; }
      };
      draw();
      try { return tt2.subscribe(draw); } catch (e) { return undefined; }
    };
    mod.ui.addPanel({ id: 'loi', title: 'Thiên Đạo Lõi', mount });
    mod.ui.addSlot('characterTab', { id: 'loi', title: 'Lõi', mount });
    sync();
    announceIfNeeded();
  },
});

// ================= UI: 4 mẫu thẻ theo bậc + panel =================
let cssInjected = false;
function injectCss() {
  if (cssInjected || typeof document === 'undefined') return;
  cssInjected = true;
  const style = document.createElement('style');
  style.textContent = `
.lcn-grid{display:flex;gap:10px;flex-wrap:wrap;align-items:stretch}
.lcn-card{flex:1 1 170px;max-width:260px;display:flex;flex-direction:column;gap:6px;padding:12px 12px 10px;position:relative;
  background:linear-gradient(180deg,var(--giay,#f7f1e3),rgba(0,0,0,.04));color:var(--muc,#2b2118);text-align:center}
.lcn-icon{margin:2px auto 0;width:84px;height:84px;display:flex;align-items:center;justify-content:center;border-radius:50%}
.lcn-name{font-weight:800;font-size:16px;line-height:1.25}
.lcn-tier{font-size:11px;letter-spacing:2px;font-weight:700;text-transform:uppercase}
.lcn-path{font-size:11px;opacity:.75}
.lcn-lines{text-align:left;font-size:12.5px;line-height:1.45;display:flex;flex-direction:column;gap:3px}
.lcn-good{color:var(--ngoc-luc,#2e7d32)} .lcn-bad{color:var(--chu-do,#c62828);font-weight:600}
.lcn-warn{font-size:11.5px;color:#9a6a00;background:rgba(255,201,60,.18);border:1px dashed #c79a1b;border-radius:6px;padding:4px 6px;text-align:left}
.lcn-stamp{position:absolute;top:8px;right:8px;font-size:10px;font-weight:800;color:#fff;background:var(--chu-do,#c62828);
  padding:2px 7px;border-radius:3px;transform:rotate(6deg);letter-spacing:1px}
.lcn-btn{margin-top:auto}
/* Mẫu Đồng: khung gỗ/nâu đồng một lớp, đinh tán 4 góc, không hào quang */
.lcn-dong{border:3px solid #b87333;border-radius:6px;box-shadow:inset 0 0 0 2px rgba(184,115,51,.35)}
.lcn-dong .lcn-icon{background:radial-gradient(circle,rgba(184,115,51,.22),transparent 70%)}
.lcn-dong .lcn-tier{color:#9a5a24}.lcn-dong .lcn-name{color:#6e3f16}
.lcn-dong::before{content:"";position:absolute;inset:5px;border-radius:4px;pointer-events:none;
  background:radial-gradient(circle 3px at 6px 6px,#8c5a2b 98%,transparent),radial-gradient(circle 3px at calc(100% - 6px) 6px,#8c5a2b 98%,transparent),
  radial-gradient(circle 3px at 6px calc(100% - 6px),#8c5a2b 98%,transparent),radial-gradient(circle 3px at calc(100% - 6px) calc(100% - 6px),#8c5a2b 98%,transparent)}
/* Mẫu Bạc: viền đôi bạc, ánh xanh mảnh, hào quang trắng bạc mờ */
.lcn-bac{border:3px double #9aa3ad;border-radius:10px;box-shadow:inset 0 0 0 1px rgba(140,180,220,.5),0 0 10px rgba(190,205,220,.45)}
.lcn-bac .lcn-icon{background:radial-gradient(circle,rgba(200,215,230,.55),transparent 70%)}
.lcn-bac .lcn-tier{color:#6d7a88}.lcn-bac .lcn-name{color:#46525f}
/* Mẫu Vàng: khung vàng hai lớp, hồi văn góc, hào quang vàng ấm, tên vàng kim */
.lcn-vang{border:3px solid #d4af37;border-radius:10px;box-shadow:inset 0 0 0 3px rgba(212,175,55,.4),0 0 16px rgba(230,185,61,.5)}
.lcn-vang .lcn-icon{background:radial-gradient(circle,rgba(255,217,112,.65),transparent 70%)}
.lcn-vang .lcn-tier{color:#a87f14}.lcn-vang .lcn-name{color:#8a6508}
.lcn-vang::before{content:"❖";position:absolute;top:2px;left:7px;color:#d4af37;font-size:15px}
.lcn-vang::after{content:"❖";position:absolute;top:2px;right:7px;color:#d4af37;font-size:15px}
/* Mẫu Kim Cương: cắt góc mặt đá quý, viền xanh kim cương, shimmer nhẹ */
.lcn-kim_cuong{border:3px solid #35b6d9;border-radius:4px;clip-path:polygon(14px 0,calc(100% - 14px) 0,100% 14px,100% calc(100% - 14px),calc(100% - 14px) 100%,14px 100%,0 calc(100% - 14px),0 14px);
  box-shadow:inset 0 0 0 3px rgba(127,212,230,.55),0 0 22px rgba(80,200,230,.65)}
.lcn-kim_cuong .lcn-icon{background:radial-gradient(circle,rgba(160,230,250,.8),transparent 70%)}
.lcn-kim_cuong .lcn-tier{color:#0e7d99}.lcn-kim_cuong .lcn-name{color:#0a5d73}
.lcn-kim_cuong::before{content:"";position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.55) 50%,transparent 65%);background-size:250% 100%;
  animation:lcn-shimmer 2.6s linear infinite}
@keyframes lcn-shimmer{from{background-position:120% 0}to{background-position:-120% 0}}
@media (prefers-reduced-motion:reduce){.lcn-kim_cuong::before{animation:none}}
.lcn-owned{display:flex;gap:10px;align-items:flex-start;border-left:4px solid #999;padding:6px 8px;margin:5px 0;background:rgba(0,0,0,.03)}
.lcn-owned .lcn-icon{width:44px;height:44px;flex:none;margin:0}`;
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
function buildCard(tt, mod, idx, slot, onChosen) {
  const core = CORES[idx];
  const rar = RARITY[core.rarity];
  const card = el('div', `lcn-card lcn-${core.rarity}`);
  if (core.tradeoff) card.append(el('div', 'lcn-stamp', 'ĐÁNH ĐỔI'));
  const icon = el('div', 'lcn-icon');
  icon.innerHTML = iconSvg(core.id, 76);
  card.append(icon, el('div', 'lcn-name', core.name), el('div', 'lcn-tier', `◆ ${rar.label} ◆`), el('div', 'lcn-path', core.path));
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
  return card;
}
function buildOffer(tt, mod, onChosen) {
  injectCss();
  const wrap = el('div');
  const s = readState(tt.state()?.run?.flags);
  if (!hasPending(s)) { wrap.append(el('div', null, 'Không có lượt chọn lõi nào đang chờ.')); return wrap; }
  const tierKey = RARITY_ORDER[s.pendingTier];
  const rolledKey = RARITY_ORDER[s.rolledTier];
  const note = tierKey !== rolledKey
    ? `Roll ra bậc ${RARITY[rolledKey]?.label} nhưng bậc đó hết lõi chưa sở hữu — đã hạ xuống bậc ${RARITY[tierKey]?.label}. Cả 3 thẻ cùng bậc ${RARITY[tierKey]?.label}, chọn 1.`
    : `Lượt này roll ra bậc ${RARITY[tierKey]?.label} — cả 3 thẻ cùng bậc, chọn 1. Lõi cộng dồn cả kiếp, không trùng.`;
  const noteEl = el('div', null, note);
  noteEl.style.cssText = 'font-size:12.5px;opacity:.85;margin-bottom:8px;text-align:center';
  wrap.append(noteEl);
  const grid = el('div', 'lcn-grid');
  s.pending.forEach((idx, slot) => { if (idx >= 0 && idx < CORES.length) grid.append(buildCard(tt, mod, idx, slot, onChosen)); });
  wrap.append(grid);
  return wrap;
}
function buildPanel(tt, mod, openOfferModal) {
  injectCss();
  const kit = tt.ui.kit;
  const wrap = el('div');
  const run = tt.state()?.run;
  const s = readState(run?.flags);
  const realm = realmOf(run);
  wrap.append(kit.section({ title: 'Thiên Đạo Lõi — Lõi Công Nghệ' }));
  wrap.append(kit.text({
    text: 'Mở đầu đời được chọn 1 lõi, sau đó mỗi lần đột phá đại cảnh giới chọn tiếp 1 lõi. Mỗi lượt Thiên Đạo roll độ hiếm một lần cho cả lượt (Đồng 50% · Bạc 30% · Vàng 15% · Kim Cương 5%) rồi hiện 3 thẻ cùng bậc đó — chọn 1. Lõi cộng dồn cả kiếp, không trùng; Bất Tử Chi Khu và Niết Bàn Nhất Mệnh không bao giờ cùng xuất hiện. Trần từ lõi: đột phá +20 điểm %, ngộ tính +30, giá mua -25%, giá bán +35%. Cài mod giữa kiếp chỉ nhận một lượt mở đầu ở cảnh giới hiện tại, không bù cảnh đã qua.',
    variant: 'hint', block: true,
  }));
  if (hasPending(s)) {
    wrap.append(kit.section({ title: isFirstOffer(s) ? 'Chọn lõi — lượt mở đầu đời' : `Chọn lõi — đột phá ${realmName(tt, s.pendingRealm)}` }));
    wrap.append(buildOffer(tt, mod, null));
    wrap.append(kit.button({ text: 'Mở overlay chọn lõi', kind: 'flat', block: true, onClick: () => openOfferModal?.() }));
  } else {
    wrap.append(kit.text({
      text: s.v === 0 ? 'Đang chờ nhân vật của ngươi.'
        : `Đột phá lên ${realmName(tt, Math.max(s.nextRealm, realm + 1))} để nhận lượt chọn lõi tiếp theo.`,
      variant: 'muted', block: true,
    }));
  }
  wrap.append(kit.section({ title: `Lõi đã lắp (${s.owned.length})` }));
  if (!s.owned.length) {
    wrap.append(kit.empty({ text: 'Chưa lắp lõi nào.' }));
  } else {
    for (const idx of s.owned) {
      const core = CORES[idx];
      const rar = RARITY[core.rarity];
      const row = el('div', 'lcn-owned');
      row.style.borderLeftColor = rar.color;
      const icon = el('div', 'lcn-icon');
      icon.innerHTML = iconSvg(core.id, 42);
      const body = el('div');
      const chosenRealm = num(run?.flags, `chosen_realm_${idx}`, -1);
      const chosenText = chosenRealm === 0 ? ' · lắp lúc mở đầu đời'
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
    wrap.append(kit.text({
      text: `⚠ ${brokenOwned.length} lõi đã lắp có patch hỏng do game cập nhật (${brokenOwned.map((c) => c.name).join(', ')}). Phần hook vẫn chạy; lõi đánh đổi đã gỡ giá phải trả. Hãy cập nhật mod theo bản game mới.`,
      variant: 'hint', block: true,
    }));
  }
  return wrap;
}

// Xuất cho test harness (không ảnh hưởng game).
export const __test = { CORES, RARITY, RARITY_ORDER, CAPS, rollRarity, rollOffer, aggregate, readState, patchHealth, debuffSuspended, corePatchBroken, clampPriceDeltas, hasPending, isFirstOffer };
