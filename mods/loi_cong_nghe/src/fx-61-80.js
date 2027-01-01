// Hiệu ứng lõi 61-80 — chuyển từ groups/cores-61-80.js sang contract fx.
// Số liệu giữ nguyên thiết kế; expect-hash patch game 0.3.7c.
// Lõi đánh đổi 68/69/78/80: debuff chỉ áp khi patch thưởng còn sống (engine
// gỡ fx.debuff / api.debuffSuspended). 75 thưởng+giá cùng hook price.
// State trần 5 năm giữ tiền tố flag loi_cong_nghe_g61_ như module gốc.
import { fin, defOf, stoneTierAmount, normCells, shiftSuccessToTrung } from './fx-shared.js';

const FP = 'loi_cong_nghe_g61_';
const PHAM_THIEN = 5; // phẩm Thiên = 5 (1 Phàm..5 Thiên, 6 Tiên, 7 Thần, 8 Nghịch Thiên)
const warned = new Set();
function warn(api, msg) {
  if (warned.has(msg)) return;
  warned.add(msg);
  api.log(`【Tu tiên nhưng tôi có Hextech】 ${msg}`);
}
const getF = (run, k, d) => {
  const v = run?.flags?.[FP + k];
  return fin(v) ? v : d;
};
const setF = (run, k, v) => { if (run) { run.flags ??= {}; run.flags[FP + k] = v; } };
const yearOf = (run) => (fin(run?.nam) ? run.nam : 0);
const capUsed = (run, k) => (getF(run, `${k}_win`, -1) === Math.floor(yearOf(run) / 5) ? getF(run, `${k}_used`, 0) : 0);
const capAdd = (run, k, amount) => {
  setF(run, `${k}_win`, Math.floor(yearOf(run) / 5));
  setF(run, `${k}_used`, capUsed(run, k) + amount);
};
// Cộng linh thạch theo bậc, không bịa hệ số khi thiếu stoneTierAmount.
function grantBacStrict(api, bac, coreName) {
  const nv = api.run?.nhanVat;
  if (!nv || !(bac > 0)) return 0;
  const stones = stoneTierAmount(api, nv.canhGioi, bac, false);
  if (stones === null) {
    warn(api, `${coreName}: không tìm thấy stoneTierAmount của game — thưởng linh thạch đang hoãn, cần cập nhật mod theo bản game.`);
    return 0;
  }
  nv.linhThach = Math.max(0, (nv.linhThach || 0) + stones);
  return stones;
}
function grantCappedBac(api, k, want, cap, coreName) {
  const give = Math.max(0, Math.min(want, cap - capUsed(api.run, k)));
  if (give > 0 && grantBacStrict(api, give, coreName) > 0) capAdd(api.run, k, give);
  return give;
}
const isPlayerUnit = (u) => !!u && (u.ma === 'ta' || u.side === 'ta' || u.phe === 'ta' || u.isPlayer === true);
function isOwnDisciple(api, ctx, id) {
  const n = ctx?.run?.npc?.[id];
  if (!n) return false;
  try {
    const disc = api.tt?.core?.['character/disciple'];
    if (disc && typeof disc.isDisciple === 'function') return !!disc.isDisciple(n);
  } catch (e) { /* thử trường dự phòng */ }
  return n.suPhu === 'ta' || n.masterId === 'ta' || n.suPhuId === 'ta';
}
// Chống nhân đôi hảo cảm khi addAffinity gọi tiếp changeAffinity bên trong.
let affinityGuard = false;
function scaleAffinity(api, ctx, id, d, call) {
  if (affinityGuard || !(d > 0) || !isOwnDisciple(api, ctx, id)) return call(d);
  affinityGuard = true;
  try { return call(d * 1.5); } finally { affinityGuard = false; }
}
// Đồ mua từ tiệm/đấu giá trong 10 năm (lõi 79 chống vòng mua-ký gửi).
function recentBought(run) {
  try {
    const raw = run?.flags?.[FP + 'bought'];
    const obj = typeof raw === 'string' ? JSON.parse(raw) : {};
    return obj && typeof obj === 'object' ? obj : {};
  } catch (e) { return {}; }
}
const thienPlus = (input, api) => {
  const def = defOf(api, input.item);
  return !!def && def.loai !== 'dac_san' && (def.pham_cap || 0) >= PHAM_THIEN;
};

export const FX_61_80 = {
  // 61 Thần Thức Khai Ấn (thần thức +4 -> ngự lực +1, cần verify trong game)
  than_thuc_khai_an: { stats: { than_thuc: 4 } },
  // 62 Khắc Trận Thuần Thục
  khac_tran_thuan_thuc: {
    craft: { professions: ['tran_phap'], fn: (input) => {
      if (input.kind !== 'batch') return input.value;
      const c = normCells(input.value);
      return c ? shiftSuccessToTrung(c, 0.08) : input.value;
    } },
  },
  // 63 Tích Công Môn Phái (trơ khi tán tu)
  tich_cong_mon_phai: {
    patches: [
      { path: 'core/progress/sect', name: 'changeContribution', expect: '9125f5df', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, d) {
          if (!isOwned() || !(d > 0) || !ctx?.run) return orig.call(this, ctx, d);
          const total = d * 1.1 + getF(ctx.run, 'contrib_frac', 0);
          const give = Math.floor(total);
          setF(ctx.run, 'contrib_frac', total - give);
          return orig.call(this, ctx, give);
        } },
    ],
  },
  // 64 Thuần Thú Sơ Quyết (chưa phân biệt người chơi/NPC thu phục — xem báo cáo)
  thuan_thu_so_quyet: {
    patches: [
      { path: 'core/combat/familiarBattle', name: 'captureChance', expect: '3048550f', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (s, d, ordinary) {
          const v = orig.call(this, s, d, ordinary);
          return isOwned() && fin(v) ? Math.min(1, v + 0.06) : v;
        } },
    ],
  },
  // 65 Trận Thế Luân Chuyển
  tran_the_luan_chuyen: {
    patches: [
      { path: 'core/combat/formationBattle', name: 'formationFactorIn', expect: '341e4185', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (s, side, grade, item) {
          const v = orig.call(this, s, side, grade, item);
          return isOwned() && side === 'ta' && fin(v) ? v * 1.25 : v;
        } },
    ],
  },
  // 66 Sư Đồ Đồng Tâm (trơ khi chưa có đệ tử)
  su_do_dong_tam: {
    patches: [
      { path: 'core/character/place_social', name: 'addAffinity', expect: '4f4b873a', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, id, n, d) {
          if (!isOwned()) return orig.call(this, ctx, id, n, d);
          return scaleAffinity(getApi(), ctx, id, d, (nd) => orig.call(this, ctx, id, n, nd));
        } },
      { path: 'core/character/npc_effects', name: 'changeAffinity', expect: '5f534adf', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, id, d) {
          if (!isOwned()) return orig.call(this, ctx, id, d);
          return scaleAffinity(getApi(), ctx, id, d, (nd) => orig.call(this, ctx, id, nd));
        } },
    ],
  },
  // 67 Âm Dương Hòa Hợp (trơ khi chưa song tu)
  am_duong_hoa_hop: {
    patches: [
      { path: 'core/character/dualCultivation', name: 'dualGain', expect: 'f28c7cad', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx) {
          const v = orig.call(this, ctx);
          if (!isOwned()) return v;
          if (!fin(v)) {
            warn(getApi(), 'Âm Dương Hòa Hợp: dualGain không trả số — phần thưởng song tu đang hoãn, cần cập nhật mod theo bản game.');
            return v;
          }
          return v * 1.5;
        } },
    ],
  },
  // 68 Huyết Mạch Thức Tỉnh (đánh đổi)
  huyet_mach_thuc_tinh: {
    debuff: { sheet: { maxHp: -0.10 } },
    patches: [
      { path: 'core/familiar/growth', name: 'evolveChance', expect: '75faaadc', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (content, f, branchId, bonus) {
          const v = orig.call(this, content, f, branchId, bonus);
          return isOwned() && fin(v) ? Math.min(0.95, v + 0.15) : v;
        } },
      { path: 'core/familiar/ritual', name: 'ritualYears', expect: '848da441', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (content, def, main) {
          const v = orig.call(this, content, def, main);
          return isOwned() && fin(v) ? Math.max(0, v * 0.6) : v;
        } },
    ],
  },
  // 69 Trận Nhãn Bất Diệt (đánh đổi; chỉ áp khi nhận diện được unit người chơi)
  tran_nhan_bat_diet: {
    debuff: { sheet: { spiritPerTurn: -0.20 } },
    patches: [
      { path: 'core/character/schoolPassive', name: 'eyeHpFactor', expect: '2963abe9', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (u) {
          const v = orig.call(this, u);
          if (!isOwned() || !fin(v)) return v;
          if (!isPlayerUnit(u)) {
            warn(getApi(), 'Trận Nhãn Bất Diệt: không nhận diện được unit người chơi trong eyeHpFactor — phần máu mắt trận đang hoãn.');
            return v;
          }
          return v * 1.4;
        } },
      { path: 'core/character/schoolPassive', name: 'formationLockOf', expect: '064e5ac5', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (u) {
          const v = orig.call(this, u);
          if (!isOwned() || !fin(v)) return v;
          if (!isPlayerUnit(u)) {
            warn(getApi(), 'Trận Nhãn Bất Diệt: không nhận diện được unit người chơi trong formationLockOf — phần giảm khóa linh lực đang hoãn.');
            return v;
          }
          return v * 0.5;
        } },
    ],
  },
  // 70 Vạn Pháp Quy Tông (phần hưng thịnh trơ khi tán tu)
  van_phap_quy_tong: {
    patches: [
      { path: 'core/combat/formationBattle', name: 'formationCap', expect: '3ba375ca', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (s, side) {
          const v = orig.call(this, s, side);
          return isOwned() && side === 'ta' && fin(v) ? v + 1 : v;
        } },
      { path: 'core/familiar/slots', name: 'fieldSlotCount', expect: '0f231ea0', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (worn) {
          const v = orig.call(this, worn);
          return isOwned() && fin(v) ? v + 1 : v;
        } },
    ],
    tick: (ctx, years, api) => {
      const run = ctx?.run;
      if (!run) return;
      let inSect = !!run.flags?.mon_phai;
      let sectKey = run.flags?.mon_phai;
      try {
        const pid = api.tt?.core?.['character/disciple']?.playerSectId?.(ctx);
        if (pid) { inSect = true; sectKey = pid; }
      } catch (e) { /* giữ kết quả từ flags */ }
      if (!inSect) return;
      try {
        const effects = api.tt?.core?.['kernel/effects'];
        if (effects && typeof effects.applyEffects === 'function') {
          effects.applyEffects([{ hung_thinh: 2 }], ctx);
          return;
        }
        throw new Error('no applyEffects');
      } catch (e) {
        try {
          const fl = api.tt?.core?.['world/faction_life'];
          if (fl && typeof fl.bumpProsperity === 'function' && sectKey) {
            fl.bumpProsperity(ctx, sectKey, 2);
            return;
          }
        } catch (e2) { /* rơi xuống warn */ }
        warn(api, 'Vạn Pháp Quy Tông: không gọi được hung_thinh/bumpProsperity — phần hưng thịnh tông môn đang hoãn.');
      }
    },
  },
  // 71 Tiền Thưởng Săn Yêu
  tien_thuong_san_yeu: {
    events: {
      combatEnd: (ctx, payload, api) => {
        if (payload?.result === 'win') grantCappedBac(api, 'hunt', 0.8, 6, 'Tiền Thưởng Săn Yêu');
      },
    },
    statusLine: (run) => `Đã nhận ${capUsed(run, 'hunt').toFixed(1)}/6 bậc trong 5 năm này.`,
  },
  // 72 Đan Phù Giá Mềm
  dan_phu_gia_mem: {
    price: { buy: -0.12, filter: (input, api) => ['dan_duoc', 'phu_luc'].includes(defOf(api, input.item)?.loai) },
  },
  // 73 Trận Pháp Ưu Đãi (không áp phù truyền tống)
  tran_phap_uu_dai: {
    hooks: {
      teleportTargets: (input) => {
        const list = Array.isArray(input.value) ? input.value : input.list;
        if (!Array.isArray(list)) return list;
        if (input.source && (input.source.kind === 'talisman' || input.source === 'talisman')) return list;
        return list.map((t) => (t && fin(t.cost) ? { ...t, cost: Math.max(0, t.cost * 0.6) } : t));
      },
    },
  },
  // 74 Bổng Lộc Thăng Cảnh
  bong_loc_thang_canh: {
    onPick: (ctx, api) => {
      const run = ctx?.run;
      if (!run || getF(run, 'stipend_chosen', 0) === 1) return;
      setF(run, 'stipend_chosen', 1);
      setF(run, 'stipend_realm', api.realm);
      if (grantBacStrict(api, 8, 'Bổng Lộc Thăng Cảnh') > 0) {
        setF(run, 'stipend_total', getF(run, 'stipend_total', 0) + 8);
      }
    },
    events: {
      breakthrough: (ctx, payload, api) => {
        if (!payload?.success || !ctx?.run) return;
        const realm = api.realm;
        if (realm <= getF(ctx.run, 'stipend_realm', -1)) return;
        const total = getF(ctx.run, 'stipend_total', 0);
        const give = Math.max(0, Math.min(16, 72 - total));
        if (give > 0 && grantBacStrict(api, give, 'Bổng Lộc Thăng Cảnh') > 0) {
          setF(ctx.run, 'stipend_total', total + give);
        }
        setF(ctx.run, 'stipend_realm', realm);
      },
    },
    statusLine: (run) => `Đã nhận ${getF(run, 'stipend_total', 0)}/72 bậc.`,
  },
  // 75 Kỳ Trân Được Giá (đánh đổi, cùng hook price; trừ đặc sản cả hai chiều)
  ky_tran_duoc_gia: {
    price: { sell: 0.18, filter: thienPlus },
    debuff: { price: { buy: 0.10, filter: thienPlus } },
  },
  // 76 Yêu Tài Đầy Túi (nguyên liệu chồng lõi 53 lấy hệ số lớn hơn; yêu tài qua patch)
  yeu_tai_day_tui: {
    drop: [{ mult: 1.45, maxGroup: 'nguyen_lieu_drop', filter: (input, api) => defOf(api, input.item)?.loai === 'nguyen_lieu' }],
    patches: [
      { path: 'core/combat/loot', name: 'beastPartChance', expect: 'a130cb2a', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (content, rank, e) {
          const v = orig.call(this, content, rank, e);
          return isOwned() && fin(v) ? Math.min(1, v * 1.45) : v;
        } },
    ],
  },
  // 77 Bí Cảnh Mở Kho
  bi_canh_mo_kho: {
    events: {
      itemGained: (ctx, payload, api) => {
        if (payload?.source !== 'loot' || !payload.id) return;
        const def = api.item(payload.id);
        if (def && (def.pham_cap || 0) >= PHAM_THIEN && api.random() < 0.30) {
          grantCappedBac(api, 'vault', 8, 24, 'Bí Cảnh Mở Kho');
        }
      },
    },
    statusLine: (run) => `Đã nhận ${capUsed(run, 'vault')}/24 bậc trong 5 năm này.`,
  },
  // 78 Quỷ Thị Quý Khách (đánh đổi; giá tiệm thường gỡ khi patch Quỷ Thị hỏng)
  quy_thi_quy_khach: {
    debuff: { price: { buy: 0.08 } },
    patches: [
      { path: 'core/encounter/shop/blackMarket', name: 'blackMarketPrice', expect: '566cfa2d', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, slot, itemId, factor) {
          const v = orig.call(this, ctx, slot, itemId, factor);
          return isOwned() && fin(v) ? Math.max(0, v * 0.85) : v;
        } },
      { path: 'core/encounter/shop/blackMarket', name: 'tradeInUnit', expect: 'c5d3fa10', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (item) {
          const v = orig.call(this, item);
          return isOwned() && fin(v) ? v * 1.15 : v;
        } },
    ],
  },
  // 79 Vạn Bảo Kim Bài
  van_bao_kim_bai: {
    events: {
      itemGained: (ctx, payload, api) => {
        if (!['shop', 'auction'].includes(payload?.source) || !payload.id || !ctx?.run) return;
        const obj = recentBought(ctx.run);
        const y = yearOf(ctx.run);
        for (const k of Object.keys(obj)) if (y - obj[k] >= 10) delete obj[k];
        obj[payload.id] = y;
        setF(ctx.run, 'bought', JSON.stringify(obj));
      },
    },
    patches: [
      { path: 'core/encounter/auction', name: 'settleForPlayer', expect: 'da18eefd', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, enc, lot, itemId, amount, rng) {
          const out = orig.call(this, ctx, enc, lot, itemId, amount, rng);
          if (!isOwned() || !ctx?.run?.nhanVat || !(amount > 0)) return out;
          if (lot && lot.own === false) return out;
          const boughtAt = recentBought(ctx.run)[itemId];
          if (fin(boughtAt) && yearOf(ctx.run) - boughtAt < 10) return out;
          const api = getApi();
          const realm = ctx.run.nhanVat.canhGioi;
          const capStones = stoneTierAmount(api, realm, Math.max(0, 40 - capUsed(ctx.run, 'auction')), false);
          if (capStones === null) {
            warn(api, 'Vạn Bảo Kim Bài: không tìm thấy stoneTierAmount của game — trần hoàn phí đấu giá không tính được, đang hoãn hoàn phí.');
            return out;
          }
          const refund = Math.min(amount * 0.10, capStones);
          if (refund > 0) {
            ctx.run.nhanVat.linhThach = Math.max(0, (ctx.run.nhanVat.linhThach || 0) + refund);
            const perBac = stoneTierAmount(api, realm, 1, false);
            if (perBac > 0) capAdd(ctx.run, 'auction', refund / perBac);
          }
          return out;
        } },
    ],
    statusLine: (run) => `Đã hoàn ${capUsed(run, 'auction').toFixed(1)}/40 bậc trong 5 năm này.`,
  },
  // 80 Thiên Đạo Ưu Ái (đánh đổi; khí vận +12 giữ cả khi patch hỏng, giá rơi gỡ)
  thien_dao_uu_ai: {
    stats: { khi_van: 12 },
    debuff: {},
    hooks: {
      dropChance: (input, api) => (api.debuffSuspended() || !fin(input.value)
        ? input.value
        : Math.max(0, Math.min(1, input.value * 0.85))),
    },
    patches: [
      { path: 'core/encounter/director', name: 'weightFor', expect: '6bb7d436', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, def, slotId) {
          const v = orig.call(this, ctx, def, slotId);
          if (!isOwned() || !fin(v)) return v;
          const nature = def?.tinh_chat || def?.nature || def?.tags?.tinh_chat || def?.tags?.nature;
          if (['co_duyen', 'ky_van', 'fortuitous', 'strange_tale'].includes(nature)) return v * 2.2;
          if (['nguy_hiem', 'danger'].includes(nature)) return v * 0.5;
          return v;
        } },
    ],
  },
};
