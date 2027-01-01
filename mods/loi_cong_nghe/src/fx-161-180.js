// Hiệu ứng lõi 161–180 — Nhóm 5: Kinh tế / Khí vận / Bí cảnh / Đấu giá /
// Cơ duyên / Nhân quả. Số SAU cân bằng lại 2027-01-01 (Ninh đã duyệt),
// game 0.3.7c, theo CONTRACT.md. Khi tích hợp: đặt file này cạnh fx-shared.js
// trong pack/loi_cong_nghe/src/ (import tương đối giữ nguyên) và gắn
// core.fx = FX_161_180[core.id].
//
// State: tiền tố riêng loi_cong_nghe_g161_ trong run.flags (số lẻ/chuỗi —
// quỹ, nợ bậc, sổ mua...), đồng thời ghi gương số nguyên qua api.setFlag /
// loi_cong_nghe_c_<idx>_<key> cho hook modifier đọc bằng api.readFlag
// (modifier thuần: không random, không ghi state). statusLine đọc tiền tố
// riêng nên không phụ thuộc idx của lõi.
//
// Chống vòng lặp kinh tế: nhóm này không thêm buff giá mua/bán khai báo;
// mọi hoàn/thưởng theo bán hàng (171/174/178) loại món mua từ tiệm/đấu giá
// trong 10 năm (sổ bought riêng của nhóm + sổ g61 của lõi 79 nếu có) và có
// trần/chu kỳ dài; sao chép loot (165/170/176) chỉ từ source='loot', bản sao
// source='mod' không kích hoạt lại, có trần/cooldown.
import { fin, clamp, stoneTierAmount, grantItem } from './fx-shared.js';

const FP = 'loi_cong_nghe_g161_';
const FP61 = 'loi_cong_nghe_g61_'; // sổ bought của lõi 79 (fx-61-80)
const warned = new Set();
function warn(api, msg) {
  if (warned.has(msg)) return;
  warned.add(msg);
  api?.log?.(`【Tu tiên nhưng tôi có Hextech】 ${msg}`);
}
const getF = (run, k, d = 0) => {
  const v = run?.flags?.[FP + k];
  return fin(v) ? v : d;
};
const setF = (run, k, v) => { if (run) { run.flags ??= {}; run.flags[FP + k] = v; } };
const getS = (run, k) => {
  const v = run?.flags?.[FP + k];
  return typeof v === 'string' ? v : null;
};
const yearOf = (run) => (fin(run?.nam) ? Math.trunc(run.nam) : 0);
const realmOf = (run) => (fin(run?.nhanVat?.canhGioi) ? Math.max(0, Math.trunc(run.nhanVat.canhGioi)) : 0);
const balanceOf = (run) => (fin(run?.nhanVat?.linhThach) ? run.nhanVat.linhThach : 0);
function addStones(run, n) {
  const nv = run?.nhanVat;
  if (nv && fin(nv.linhThach) && fin(n)) nv.linhThach = Math.max(0, nv.linhThach + n);
}
// Gương số nguyên cho hook đọc qua api.readFlag (kể cả trong patch wrap,
// nơi api.setFlag không ghi được vì ctx=null — ghi thẳng vào run.flags).
function mirror(api, run, key, v) {
  if (run && fin(api?.idx)) {
    run.flags ??= {};
    run.flags[`loi_cong_nghe_c_${api.idx}_${key}`] = Math.trunc(v);
  } else if (api?.setFlag) api.setFlag(key, v);
}
// Số nhịp 5 năm trọn trong lần tick này (cộng dồn phần lẻ qua các tick).
function periods(run, key, years) {
  const yrs = fin(years) && years > 0 ? years : 5;
  const total = getF(run, `${key}_acc`, 0) + yrs;
  const n = Math.floor(total / 5);
  setF(run, `${key}_acc`, total - n * 5);
  return n;
}
// Trần theo cửa sổ 5 năm (mẫu capUsed của fx-61-80).
const capUsed = (run, k) => (getF(run, `${k}_win`, -1) === Math.floor(yearOf(run) / 5) ? getF(run, `${k}_used`, 0) : 0);
const capAdd = (run, k, amount) => {
  setF(run, `${k}_win`, Math.floor(yearOf(run) / 5));
  setF(run, `${k}_used`, capUsed(run, k) + amount);
};
// Bậc -> linh thạch bằng hàm thật của game; null = không đổi được (hoãn + báo,
// không bịa hệ số). fallback chỉ dùng cho tiền vay nhận ngay khi chọn lõi
// (không được ghi nợ mà không trao tiền — mẫu lõi 25/29).
const tier = (api, run, bac, fallback = false) => stoneTierAmount(api, realmOf(run), bac, fallback);
function grantBacTo(api, run, bac, coreName, fallback = false) {
  if (!run?.nhanVat || !(bac > 0)) return null;
  const stones = tier(api, run, bac, fallback);
  if (stones === null) {
    warn(api, `${coreName}: không tìm thấy stoneTierAmount của game — thưởng linh thạch đang hoãn, cần cập nhật mod theo bản game.`);
    return null;
  }
  addStones(run, stones);
  return stones;
}
// Thưởng bậc chờ trả: cộng vào sổ owed rồi thử trả ngay; đổi bậc không được
// thì giữ owed, tick sau trả tiếp — thưởng không mất lặng lẽ.
function addOwed(run, key, bac) { setF(run, `${key}_owed`, getF(run, `${key}_owed`, 0) + bac); }
function payOwed(api, run, key, coreName) {
  const owed = getF(run, `${key}_owed`, 0);
  if (!(owed > 0) || !run?.nhanVat) return 0;
  const stones = grantBacTo(api, run, owed, coreName);
  if (stones === null) return 0;
  setF(run, `${key}_owed`, 0);
  return stones;
}
// Khóa chống trả trùng một lần đột phá (mẫu fx-21-40; flags chỉ chứa số).
function btKey(api, payload) {
  const year = yearOf(api?.run);
  const realm = fin(payload?.realmAfter) ? payload.realmAfter
    : (fin(payload?.realm) ? payload.realm : (fin(api?.realm) ? api.realm : 0));
  return realm * 1000000 + year * 2 + (payload?.success ? 1 : 0);
}
const realmAfterOf = (api, payload) => (fin(payload?.realmAfter) ? payload.realmAfter
  : (fin(payload?.realm) ? payload.realm : (fin(api?.realm) ? api.realm : 0)));

// --- Sổ món mua từ tiệm/đấu giá (chống vòng mua–bán/ký gửi lời) ---
function boughtMap(run, prefix = FP) {
  try {
    const raw = run?.flags?.[prefix + 'bought'];
    const obj = typeof raw === 'string' ? JSON.parse(raw) : {};
    return obj && typeof obj === 'object' ? obj : {};
  } catch (e) { return {}; }
}
function recordBought(run, payload) {
  if (!['shop', 'auction'].includes(payload?.source) || !payload.id || !run) return;
  const obj = boughtMap(run);
  const y = yearOf(run);
  for (const k of Object.keys(obj)) if (y - obj[k] >= 10) delete obj[k];
  obj[payload.id] = y;
  setF(run, 'bought', JSON.stringify(obj));
}
// Món mua trong vòng 10 năm (sổ riêng của nhóm hoặc sổ g61 của lõi 79).
function recentlyBought(run, id) {
  if (!run || !id) return false;
  const y = yearOf(run);
  for (const prefix of [FP, FP61]) {
    const at = boughtMap(run, prefix)[id];
    if (fin(at) && y - at < 10) return true;
  }
  return false;
}
// Trả một kỳ nợ bậc: trừ tối đa số dư, phần thiếu cộng lãi vào nợ.
// Trả {paidBac, shortBac} hoặc null khi không đổi được bậc (kỳ này hoãn).
function payDebtPeriod(api, run, debtKey, dueBac, interest, coreName) {
  const debt = getF(run, debtKey, 0);
  if (!(debt > 0)) return { paidBac: 0, shortBac: 0 };
  const due = Math.min(dueBac, debt);
  const dueStones = tier(api, run, due);
  const perBac = tier(api, run, 1);
  if (dueStones === null || !(perBac > 0)) {
    warn(api, `${coreName}: không tìm thấy stoneTierAmount của game — kỳ trả nợ này đang hoãn, nợ giữ nguyên.`);
    return null;
  }
  const pay = Math.min(balanceOf(run), dueStones);
  addStones(run, -pay);
  const paidBac = Math.min(due, pay / perBac);
  const shortBac = Math.max(0, due - paidBac);
  setF(run, debtKey, Math.max(0, debt - due + shortBac * (1 + interest)));
  return { paidBac, shortBac };
}
const fmtBac = (v) => (Math.round(v * 10) / 10).toString().replace('.', ',');

// Danh sách combo của 180 Vạn Bảo Quy Tông: 16 lõi cũ cùng nhóm
// kinh tế/khí vận/đấu giá/bí cảnh + 19 lõi mới còn lại của nhóm này.
export const COMBO_180_IDS = [
  'tui_linh_thach_ven_duong', 'phuc_tinh_chieu_menh', 'thuong_khach_lao_luyen',
  'tham_phuc_bai_tai', 'kho_linh_mach_sinh_lai', 'thien_co_doat_phuc',
  'tien_thuong_san_yeu', 'dan_phu_gia_mem', 'tran_phap_uu_dai',
  'bong_loc_thang_canh', 'ky_tran_duoc_gia', 'yeu_tai_day_tui',
  'bi_canh_mo_kho', 'quy_thi_quy_khach', 'van_bao_kim_bai', 'thien_dao_uu_ai',
  'quy_tu_bao', 'so_thuong_hoi', 'khe_uoc_vay_duyen', 'canh_bac_khi_van',
  'nhat_duyen_cua_roi', 'hoa_tan_du_thanh_bao', 'tich_duyen_thanh_phuc',
  'bao_hiem_xung_quan', 'vay_tho_doi_tai', 'bi_canh_tich_an',
  'song_bai_thuong_hoi', 'doi_da_lay_van_dot_pha', 'lien_thang_tich_phuc',
  'thuong_doan_vien_hanh', 'khe_uoc_nhan_qua', 'bi_canh_cong_huong',
  'thien_co_cuoc_menh', 'van_co_thuong_de', 'bi_canh_vo_tan_an',
];
const comboCount = (api) => COMBO_180_IDS.reduce((n, id) => n + (api?.hasCore?.(id) ? 1 : 0), 0);

export const FX_161_180 = {
  // 161 Quỹ Tụ Bảo (Đồng, đánh đổi: khóa thanh khoản + mất 5% quỹ khi hỏng)
  quy_tu_bao: {
    tick: (ctx, years, api) => {
      const run = ctx?.run;
      if (!run?.nhanVat) return;
      const n = periods(run, 'quy', years);
      for (let i = 0; i < n; i++) {
        // Lãi kép 1,5%/năm trên quỹ hiện có, rồi mới trích kỳ này.
        setF(run, 'quy_fund', getF(run, 'quy_fund', 0) * Math.pow(1.015, 5));
        const cap = tier(api, run, 6);
        if (cap === null) {
          warn(api, 'Quỹ Tụ Bảo: không tìm thấy stoneTierAmount của game — kỳ trích quỹ này đang hoãn.');
          continue;
        }
        const extract = Math.floor(Math.min(balanceOf(run) * 0.10, cap));
        if (extract > 0) {
          addStones(run, -extract);
          setF(run, 'quy_fund', getF(run, 'quy_fund', 0) + extract);
        }
      }
    },
    events: {
      breakthrough: (ctx, payload, api) => {
        const run = ctx?.run;
        if (!run?.nhanVat) return;
        const key = btKey(api, payload);
        if (getF(run, 'quy_bt_key', -1) === key) return;
        setF(run, 'quy_bt_key', key);
        const fund = getF(run, 'quy_fund', 0);
        if (!(fund > 0)) return;
        if (payload?.success) {
          const payout = Math.floor(fund * 1.25);
          setF(run, 'quy_fund', 0);
          addStones(run, payout);
          api.log(`【Quỹ Tụ Bảo】 Đột phá thành công: rút quỹ + thưởng 25% = ${payout} linh thạch.`);
        } else {
          setF(run, 'quy_fund', fund * 0.95);
          api.log('【Quỹ Tụ Bảo】 Đột phá thất bại: quỹ mất 5%.');
        }
      },
    },
    statusLine: (run) => `Quỹ tụ bảo: ${Math.floor(getF(run, 'quy_fund', 0))} linh thạch đang khóa (lãi kép 1,5%/năm, rút +25% khi đột phá thành công).`,
  },

  // 162 Sổ Thương Hội (Đồng)
  so_thuong_hoi: {
    tick: (ctx, years, api) => {
      const run = ctx?.run;
      if (!run) return;
      const start = getF(run, 'so_start', -1);
      if (start >= 0 && yearOf(run) - start > 10) {
        setF(run, 'so_start', -1);
        setF(run, 'so_types', '[]');
      }
      payOwed(api, run, 'so', 'Sổ Thương Hội');
    },
    events: {
      itemGained: (ctx, payload, api) => {
        const run = ctx?.run;
        if (!run || payload?.source !== 'shop' || !payload.id) return;
        const y = yearOf(run);
        if (y < getF(run, 'so_cooldown_until', -1)) return; // đang nghỉ 5 năm
        let start = getF(run, 'so_start', -1);
        let types;
        try { types = JSON.parse(getS(run, 'so_types') || '[]'); } catch (e) { types = []; }
        if (!Array.isArray(types)) types = [];
        if (start < 0 || y - start > 10) { start = y; types = []; }
        const loai = api.item(payload.id)?.loai;
        if (!loai) {
          warn(api, 'Sổ Thương Hội: không đọc được loại vật phẩm mua ở tiệm — món này không tính vào sổ.');
          setF(run, 'so_start', start);
          setF(run, 'so_types', JSON.stringify(types));
          return;
        }
        if (!types.includes(loai)) types.push(loai);
        if (types.length >= 3) {
          setF(run, 'so_start', -1);
          setF(run, 'so_types', '[]');
          setF(run, 'so_cooldown_until', y + 5);
          addOwed(run, 'so', 12);
          const stones = payOwed(api, run, 'so', 'Sổ Thương Hội');
          api.log(`【Sổ Thương Hội】 Đủ 3 loại hàng: thương hội thưởng 12 bậc${stones ? ` (${stones} linh thạch)` : ''}, nghỉ 5 năm.`);
        } else {
          setF(run, 'so_start', start);
          setF(run, 'so_types', JSON.stringify(types));
        }
      },
    },
    statusLine: (run) => {
      const y = yearOf(run);
      const cd = getF(run, 'so_cooldown_until', -1);
      if (y < cd) return `Sổ thương hội đang nghỉ, năm ${cd} tích lại được.`;
      let types = [];
      try { types = JSON.parse(getS(run, 'so_types') || '[]'); } catch (e) { types = []; }
      const start = getF(run, 'so_start', -1);
      return `Sổ thương hội: ${Array.isArray(types) ? types.length : 0}/3 loại hàng${start >= 0 ? ` (hạn năm ${start + 10})` : ''}.`;
    },
  },

  // 163 Khế Ước Vay Duyên (Đồng, đánh đổi: nợ 24 bậc, lãi phạt thiếu 2%)
  khe_uoc_vay_duyen: {
    onPick: (ctx, api) => {
      const run = ctx?.run;
      if (!run || getF(run, 'vayduyen_done', 0) === 1) return;
      const stones = grantBacTo(api, run, 22, 'Khế Ước Vay Duyên', true);
      if (stones === null) return; // không trao được tiền thì không ghi nợ
      setF(run, 'vayduyen_done', 1);
      setF(run, 'vayduyen_debt', 24);
      api.log(`【Khế Ước Vay Duyên】 Nhận ${stones} linh thạch (22 bậc), nợ 24 bậc trả 2 bậc/5 năm.`);
    },
    tick: (ctx, years, api) => {
      const run = ctx?.run;
      if (!run?.nhanVat) return;
      let n = periods(run, 'vayduyen', years) + getF(run, 'vayduyen_pending', 0);
      setF(run, 'vayduyen_pending', 0);
      while (n > 0 && getF(run, 'vayduyen_debt', 0) > 0) {
        const r = payDebtPeriod(api, run, 'vayduyen_debt', 2, 0.02, 'Khế Ước Vay Duyên');
        if (r === null) { setF(run, 'vayduyen_pending', n); break; }
        n--;
      }
    },
    events: {
      breakthrough: (ctx, payload, api) => {
        const run = ctx?.run;
        if (!run?.nhanVat || !payload?.success) return;
        const realm = realmAfterOf(api, payload);
        if (realm <= getF(run, 'vayduyen_bt_realm', -1)) return;
        setF(run, 'vayduyen_bt_realm', realm);
        const debt = getF(run, 'vayduyen_debt', 0);
        if (!(debt > 0)) return;
        const cost = tier(api, run, debt * 0.9);
        if (cost === null) warn(api, 'Khế Ước Vay Duyên: không tìm thấy stoneTierAmount của game — chưa tất toán được, nợ giữ nguyên.');
        if (cost !== null && balanceOf(run) >= cost) {
          addStones(run, -cost);
          setF(run, 'vayduyen_debt', 0);
          api.log(`【Khế Ước Vay Duyên】 Đột phá thành công: tất toán nợ còn lại giảm 10% (${cost} linh thạch).`);
        }
      },
    },
    statusLine: (run) => {
      const debt = getF(run, 'vayduyen_debt', 0);
      return debt > 0 ? `Nợ khế ước vay duyên: còn ${fmtBac(debt)} bậc (trả 2 bậc/5 năm).` : 'Khế ước vay duyên đã trả hết nợ.';
    },
  },

  // 164 Canh Bạc Khí Vận (Đồng)
  canh_bac_khi_van: {
    tick: (ctx, years, api) => {
      const run = ctx?.run;
      if (!run?.nhanVat) return;
      const n = periods(run, 'canhbac', years);
      for (let i = 0; i < n; i++) {
        const bet = tier(api, run, 1);
        const prize = tier(api, run, 4);
        if (bet === null || prize === null) {
          warn(api, 'Canh Bạc Khí Vận: không tìm thấy stoneTierAmount của game — kỳ cược này đang hoãn.');
          continue;
        }
        if (balanceOf(run) < bet) continue; // không đủ 1 bậc: bỏ cược, không ghi nợ
        addStones(run, -bet);
        if (api.random() < 0.45) {
          addStones(run, prize);
          setF(run, 'canhbac_win', getF(run, 'canhbac_win', 0) + 1);
          api.log(`【Canh Bạc Khí Vận】 Thắng cược: nhận ${prize} linh thạch (4 bậc).`);
        } else {
          setF(run, 'canhbac_lose', getF(run, 'canhbac_lose', 0) + 1);
          api.log('【Canh Bạc Khí Vận】 Thua cược: mất 1 bậc linh thạch.');
        }
      }
    },
    statusLine: (run) => `Canh bạc khí vận: thắng ${getF(run, 'canhbac_win', 0)} · thua ${getF(run, 'canhbac_lose', 0)} kỳ.`,
  },

  // 165 Nhặt Duyên Của Rơi (Đồng)
  nhat_duyen_cua_roi: {
    events: {
      itemGained: (ctx, payload, api) => {
        const run = ctx?.run;
        if (!run || payload?.source !== 'loot' || !payload.id) return;
        const def = api.item(payload.id);
        if (!def || !fin(def.pham_cap) || def.pham_cap > 3) return;
        if (capUsed(run, 'nhatduyen') >= 2) return;
        if (api.random() >= 0.12) return;
        capAdd(run, 'nhatduyen', 1);
        grantItem(api, payload.id, 1);
        api.log('【Nhặt Duyên Của Rơi】 Nhặt thêm 1 món y hệt từ loot.');
      },
    },
    statusLine: (run) => `Đã sao chép loot phẩm thấp ${capUsed(run, 'nhatduyen')}/2 lần trong 5 năm này.`,
  },

  // 166 Hóa Tàn Dư Thành Bảo (Đồng)
  hoa_tan_du_thanh_bao: {
    tick: (ctx, years, api) => { if (ctx?.run) payOwed(api, ctx.run, 'tandu', 'Hóa Tàn Dư Thành Bảo'); },
    events: {
      itemUsed: (ctx, payload, api) => {
        const run = ctx?.run;
        if (!run || !payload?.id) return;
        const loai = api.item(payload.id)?.loai;
        if (!['dan_duoc', 'phu_luc'].includes(loai)) return;
        let count = getF(run, 'tandu_count', 0) + 1;
        while (count >= 8) {
          count -= 8;
          addOwed(run, 'tandu', 6);
          const stones = payOwed(api, run, 'tandu', 'Hóa Tàn Dư Thành Bảo');
          api.log(`【Hóa Tàn Dư Thành Bảo】 Đủ 8 tàn dư: đổi 6 bậc${stones ? ` (${stones} linh thạch)` : ''}.`);
        }
        setF(run, 'tandu_count', count);
      },
    },
    statusLine: (run) => `Tàn dư đan/phù: ${getF(run, 'tandu_count', 0)}/8.`,
  },

  // 167 Tích Duyên Thành Phúc (Đồng)
  tich_duyen_thanh_phuc: {
    hooks: {
      statFactor: (input, api) => (input.stat === 'khi_van' && fin(input.value)
        ? input.value + Math.max(0, Math.trunc(api.readFlag('kv_temp', 0)))
        : input.value),
    },
    tick: (ctx, years, api) => {
      const run = ctx?.run;
      if (!run) return;
      // Khí vận tạm +10 chỉ tới nhịp 5 năm kế tiếp.
      if (periods(run, 'tichduyen', years) > 0 && getF(run, 'tichduyen_kv', 0) > 0) {
        setF(run, 'tichduyen_kv', 0);
        mirror(api, run, 'kv_temp', 0);
      }
      payOwed(api, run, 'tichduyen', 'Tích Duyên Thành Phúc');
    },
    events: {
      choiceMade: (ctx, payload, api) => {
        const run = ctx?.run;
        if (!run) return;
        let count = getF(run, 'tichduyen_count', 0) + 1;
        if (count >= 10) {
          count -= 10;
          const roll = api.random();
          if (roll < 0.50) {
            addOwed(run, 'tichduyen', 8);
            const stones = payOwed(api, run, 'tichduyen', 'Tích Duyên Thành Phúc');
            api.log(`【Tích Duyên Thành Phúc】 Mở phúc: nhận 8 bậc${stones ? ` (${stones} linh thạch)` : ''}.`);
          } else if (roll < 0.80) {
            api.applyEffects([{ tho_nguyen: 6 }]);
            api.log('【Tích Duyên Thành Phúc】 Mở phúc: thọ nguyên +6 năm.');
          } else {
            setF(run, 'tichduyen_kv', 10);
            mirror(api, run, 'kv_temp', 10);
            api.log('【Tích Duyên Thành Phúc】 Mở phúc: khí vận +10 tới nhịp 5 năm kế tiếp.');
          }
        }
        setF(run, 'tichduyen_count', count);
      },
    },
    statusLine: (run) => `Duyên tích lũy: ${getF(run, 'tichduyen_count', 0)}/10${getF(run, 'tichduyen_kv', 0) > 0 ? ' · khí vận tạm +10 đang hiệu lực' : ''}.`,
  },

  // 168 Bảo Hiểm Xung Quan (Bạc)
  bao_hiem_xung_quan: {
    onPick: (ctx, api) => {
      const run = ctx?.run;
      if (!run?.nhanVat || getF(run, 'baohiem_started', 0) === 1) return;
      setF(run, 'baohiem_started', 1);
      setF(run, 'baohiem_claimed', 0);
      const fee = tier(api, run, 1);
      if (fee !== null && balanceOf(run) >= fee) {
        addStones(run, -fee);
        setF(run, 'baohiem_insured', 1);
        api.log(`【Bảo Hiểm Xung Quan】 Đóng phí kỳ đầu ${fee} linh thạch (1 bậc), đang được bảo hiểm.`);
      } else {
        setF(run, 'baohiem_insured', 0);
        if (fee === null) warn(api, 'Bảo Hiểm Xung Quan: không tìm thấy stoneTierAmount của game — kỳ đầu không đóng được phí.');
        else api.log('【Bảo Hiểm Xung Quan】 Không đủ đá đóng phí kỳ đầu: kỳ này không có bảo hiểm.');
      }
    },
    tick: (ctx, years, api) => {
      const run = ctx?.run;
      if (!run?.nhanVat) return;
      payOwed(api, run, 'baohiem', 'Bảo Hiểm Xung Quan');
      const n = periods(run, 'baohiem', years);
      for (let i = 0; i < n; i++) {
        setF(run, 'baohiem_claimed', 0);
        const fee = tier(api, run, 1);
        if (fee !== null && balanceOf(run) >= fee) {
          addStones(run, -fee);
          setF(run, 'baohiem_insured', 1);
        } else {
          setF(run, 'baohiem_insured', 0);
          if (fee === null) warn(api, 'Bảo Hiểm Xung Quan: không tìm thấy stoneTierAmount của game — kỳ này không đóng được phí.');
        }
      }
    },
    events: {
      breakthrough: (ctx, payload, api) => {
        const run = ctx?.run;
        if (!run?.nhanVat || payload?.success) return;
        const key = btKey(api, payload);
        if (getF(run, 'baohiem_bt_key', -1) === key) return;
        setF(run, 'baohiem_bt_key', key);
        if (getF(run, 'baohiem_insured', 0) !== 1 || getF(run, 'baohiem_claimed', 0) === 1) return;
        setF(run, 'baohiem_claimed', 1);
        addOwed(run, 'baohiem', 30);
        const stones = payOwed(api, run, 'baohiem', 'Bảo Hiểm Xung Quan');
        api.applyEffects([{ tho_nguyen: 15 }]);
        api.log(`【Bảo Hiểm Xung Quan】 Xung quan thất bại: bồi thường 30 bậc${stones ? ` (${stones} linh thạch)` : ''} và thọ nguyên +15 năm.`);
      },
    },
    statusLine: (run) => (getF(run, 'baohiem_insured', 0) === 1
      ? `Đang được bảo hiểm xung quan${getF(run, 'baohiem_claimed', 0) === 1 ? ' (kỳ này đã bồi thường)' : ''}.`
      : 'Kỳ này không có bảo hiểm xung quan (chưa đóng phí).'),
  },

  // 169 Vay Thọ Đổi Tài (Bạc, đánh đổi: nợ thọ 16 năm)
  vay_tho_doi_tai: {
    onPick: (ctx, api) => {
      const run = ctx?.run;
      if (!run || getF(run, 'vaytho_done', 0) === 1) return;
      const stones = grantBacTo(api, run, 45, 'Vay Thọ Đổi Tài', true);
      if (stones === null) return;
      setF(run, 'vaytho_done', 1);
      setF(run, 'vaytho_debt', 16);
      api.log(`【Vay Thọ Đổi Tài】 Nhận ${stones} linh thạch (45 bậc), nợ thọ 16 năm.`);
    },
    tick: (ctx, years, api) => {
      const run = ctx?.run;
      if (!run?.nhanVat) return;
      const n = periods(run, 'vaytho', years);
      for (let i = 0; i < n; i++) {
        const debt = getF(run, 'vaytho_debt', 0);
        if (!(debt > 0)) break;
        const pay = Math.min(2, debt);
        // Bắt buộc đọc được thọ còn lại và kẹp còn ≥1 năm; không đọc được
        // hoặc trừ sẽ nguy hiểm thì hoãn kỳ này, nợ giữ nguyên.
        let remaining = null;
        try {
          const ch = api.tt?.core?.['character/character'];
          const maxLife = ch?.maxLifespan?.(run.nhanVat) ?? ch?.thoNguyenToiDa?.(run.nhanVat);
          if (fin(maxLife) && fin(run.nhanVat.tuoi)) remaining = maxLife - run.nhanVat.tuoi;
        } catch (e) { remaining = null; }
        if (!fin(remaining) || remaining - pay < 1) {
          warn(api, 'Vay Thọ Đổi Tài: thọ còn lại quá ít hoặc không đọc được — kỳ trả thọ này đang hoãn, nợ giữ nguyên.');
          break;
        }
        api.applyEffects([{ tho_nguyen: -pay }]);
        setF(run, 'vaytho_debt', debt - pay);
      }
    },
    events: {
      breakthrough: (ctx, payload, api) => {
        const run = ctx?.run;
        if (!run || !payload?.success) return;
        const realm = realmAfterOf(api, payload);
        if (realm <= getF(run, 'vaytho_bt_realm', -1)) return;
        setF(run, 'vaytho_bt_realm', realm);
        const debt = getF(run, 'vaytho_debt', 0);
        if (debt > 0) {
          setF(run, 'vaytho_debt', Math.max(0, debt - 4));
          api.log('【Vay Thọ Đổi Tài】 Đột phá thành công: nợ thọ giảm thêm 4 năm.');
        }
      },
    },
    statusLine: (run) => {
      const debt = getF(run, 'vaytho_debt', 0);
      return debt > 0 ? `Nợ thọ: còn ${debt} năm (trả 2 năm/5 năm, đột phá thành công giảm thêm 4 năm).` : 'Đã trả hết nợ thọ.';
    },
  },

  // 170 Bí Cảnh Tích Ấn (Bạc)
  bi_canh_tich_an: {
    events: {
      itemGained: (ctx, payload, api) => {
        const run = ctx?.run;
        if (!run || payload?.source !== 'loot' || !payload.id) return;
        const def = api.item(payload.id);
        if (!def || !fin(def.pham_cap)) return;
        const y = yearOf(run);
        if (getF(run, 'tichan_armed', 0) === 1) {
          if (def.pham_cap >= 5) {
            setF(run, 'tichan_armed', 0);
            setF(run, 'tichan_seals', 0);
            setF(run, 'tichan_cooldown_until', y + 25);
            grantItem(api, payload.id, 1);
            api.log('【Bí Cảnh Tích Ấn】 Ấn kích hoạt: sao chép thêm 1 món phẩm Thiên trở lên, khóa tích ấn 25 năm.');
          }
          return; // món kích hoạt / lúc đang chờ kích hoạt không tích ấn
        }
        if (y < getF(run, 'tichan_cooldown_until', -1)) return;
        if (def.pham_cap >= 4) {
          const seals = Math.min(5, getF(run, 'tichan_seals', 0) + 1);
          setF(run, 'tichan_seals', seals);
          if (seals >= 5) {
            setF(run, 'tichan_armed', 1);
            api.log('【Bí Cảnh Tích Ấn】 Đủ 5 ấn: món loot phẩm Thiên trở lên tiếp theo sẽ được sao chép.');
          }
        }
      },
    },
    statusLine: (run) => {
      const y = yearOf(run);
      const cd = getF(run, 'tichan_cooldown_until', -1);
      if (getF(run, 'tichan_armed', 0) === 1) return 'Ấn bí cảnh đã kích hoạt: chờ loot phẩm Thiên trở lên để sao chép.';
      if (y < cd) return `Ấn bí cảnh đang khóa, năm ${cd} tích lại được.`;
      return `Ấn bí cảnh: ${getF(run, 'tichan_seals', 0)}/5.`;
    },
  },

  // 171 Song Bài Thương Hội (Bạc, combo Vạn Bảo Kim Bài)
  song_bai_thuong_hoi: {
    hooks: {
      statFactor: (input, api) => (input.stat === 'khi_van' && fin(input.value) && api.hasCore('van_bao_kim_bai')
        ? input.value + 6
        : input.value),
    },
    events: { itemGained: (ctx, payload) => recordBought(ctx?.run, payload) },
    patches: [{
      path: 'core/encounter/auction', name: 'settleForPlayer', expect: 'da18eefd', role: 'reward',
      wrap: (orig, getApi, isOwned) => function (ctx, enc, lot, itemId, amount, rng) {
        const out = orig.call(this, ctx, enc, lot, itemId, amount, rng);
        const run = ctx?.run;
        if (!isOwned() || !run?.nhanVat || !(amount > 0)) return out;
        if (lot && lot.own === false) return out;
        if (recentlyBought(run, itemId)) return out;
        const api = getApi();
        const combo = api.hasCore('van_bao_kim_bai');
        const capBac = combo ? 24 : 12;
        const capStones = tier(api, run, Math.max(0, capBac - capUsed(run, 'songbai')));
        if (capStones === null) {
          warn(api, 'Song Bài Thương Hội: không tìm thấy stoneTierAmount của game — trần hoàn đấu giá không tính được, đang hoãn hoàn.');
          return out;
        }
        const refund = Math.min(amount * (combo ? 0.05 : 0.03), capStones);
        if (refund > 0) {
          addStones(run, refund);
          const perBac = tier(api, run, 1);
          if (perBac > 0) capAdd(run, 'songbai', refund / perBac);
        }
        return out;
      },
    }],
    statusLine: (run) => `Đã hoàn đấu giá ${fmtBac(capUsed(run, 'songbai'))}/12 bậc trong 5 năm này (trần 24 bậc nếu có Vạn Bảo Kim Bài).`,
  },

  // 172 Đổi Đá Lấy Vận Đột Phá (Bạc, đánh đổi: đá đổi không hoàn)
  doi_da_lay_van_dot_pha: {
    btDynamic: (api) => 0.01 * clamp(Math.trunc(api.readFlag('stacks', 0)), 0, 5),
    tick: (ctx, years, api) => {
      const run = ctx?.run;
      if (!run?.nhanVat) return;
      const n = periods(run, 'doidavandp', years);
      for (let i = 0; i < n; i++) {
        const stacks = getF(run, 'doidavandp_stacks', 0);
        if (stacks >= 5) break;
        const threshold = tier(api, run, 30);
        const cost = tier(api, run, 2);
        if (threshold === null || cost === null) {
          warn(api, 'Đổi Đá Lấy Vận Đột Phá: không tìm thấy stoneTierAmount của game — kỳ đổi đá này đang hoãn.');
          break;
        }
        if (balanceOf(run) < threshold) break; // chưa giữ đủ 30 bậc: lõi trơ kỳ này
        addStones(run, -cost);
        setF(run, 'doidavandp_stacks', stacks + 1);
        mirror(api, run, 'stacks', stacks + 1);
      }
    },
    events: {
      breakthrough: (ctx, payload, api) => {
        const run = ctx?.run;
        if (!run || !payload?.success) return; // thất bại vẫn giữ điểm
        const realm = realmAfterOf(api, payload);
        if (realm <= getF(run, 'doidavandp_bt_realm', -1)) return;
        setF(run, 'doidavandp_bt_realm', realm);
        setF(run, 'doidavandp_stacks', 0);
        mirror(api, run, 'stacks', 0);
      },
    },
    statusLine: (run) => `Điểm vận đột phá tích lũy: +${getF(run, 'doidavandp_stacks', 0)} điểm % (tối đa +5).`,
  },

  // 173 Liên Thắng Tích Phúc (Bạc)
  lien_thang_tich_phuc: {
    tick: (ctx, years, api) => { if (ctx?.run) payOwed(api, ctx.run, 'lienthang', 'Liên Thắng Tích Phúc'); },
    events: {
      combatEnd: (ctx, payload, api) => {
        const run = ctx?.run;
        if (!run || !payload?.result) return;
        if (payload.result !== 'win') {
          // Chạy trốn không reset; thua (và mọi kết quả không phải thắng
          // khác) reset chuỗi — chống farm chuỗi qua kết quả lạ.
          if (!['flee', 'escape', 'run', 'retreat', 'chay_tron'].includes(payload.result)) {
            if (getF(run, 'lienthang_streak', 0) > 0) api.log('【Liên Thắng Tích Phúc】 Thua trận: chuỗi thắng reset về 0.');
            setF(run, 'lienthang_streak', 0);
          }
          return;
        }
        if (yearOf(run) < getF(run, 'lienthang_cooldown_until', -1)) return;
        const streak = getF(run, 'lienthang_streak', 0) + 1;
        const milestone = { 3: 2, 6: 3, 10: 6, 15: 12 }[streak];
        if (milestone) {
          addOwed(run, 'lienthang', milestone);
          const stones = payOwed(api, run, 'lienthang', 'Liên Thắng Tích Phúc');
          api.log(`【Liên Thắng Tích Phúc】 Chuỗi ${streak} thắng: nhận ${milestone} bậc${stones ? ` (${stones} linh thạch)` : ''}.`);
        }
        if (streak >= 15) {
          setF(run, 'lienthang_streak', 0);
          setF(run, 'lienthang_cooldown_until', yearOf(run) + 10);
        } else {
          setF(run, 'lienthang_streak', streak);
        }
      },
    },
    statusLine: (run) => {
      const cd = getF(run, 'lienthang_cooldown_until', -1);
      if (yearOf(run) < cd) return `Chuỗi thắng đang nghỉ, năm ${cd} tích lại được.`;
      return `Chuỗi thắng hiện tại: ${getF(run, 'lienthang_streak', 0)} trận (mốc thưởng 3/6/10/15).`;
    },
  },

  // 174 Thương Đoàn Viễn Hành (Vàng)
  thuong_doan_vien_hanh: {
    hooks: {
      statFactor: (input, api) => (input.stat === 'khi_van' && fin(input.value) && api.readFlag('kv_perm', 0) === 1
        ? input.value + 12
        : input.value),
    },
    onPick: (ctx, api) => {
      const run = ctx?.run;
      if (!run || getF(run, 'thuongdoan_started', 0) === 1) return;
      setF(run, 'thuongdoan_started', 1);
      setF(run, 'thuongdoan_start', yearOf(run));
      setF(run, 'thuongdoan_progress', 0);
    },
    tick: (ctx, years, api) => {
      const run = ctx?.run;
      if (!run) return;
      payOwed(api, run, 'thuongdoan', 'Thương Đoàn Viễn Hành');
      // Hết hạn 25 năm chưa đủ: tiến độ giữ một nửa, gia hạn 25 năm.
      let start = getF(run, 'thuongdoan_start', -1);
      if (start < 0) { setF(run, 'thuongdoan_start', yearOf(run)); return; }
      while (yearOf(run) - start >= 25) {
        setF(run, 'thuongdoan_progress', getF(run, 'thuongdoan_progress', 0) / 2);
        start += 25;
        setF(run, 'thuongdoan_start', start);
        api.log('【Thương Đoàn Viễn Hành】 Hết hạn nhiệm vụ: tiến độ giữ lại một nửa, gia hạn 25 năm.');
      }
    },
    events: { itemGained: (ctx, payload) => recordBought(ctx?.run, payload) },
    patches: [{
      path: 'core/encounter/shop/trade', name: 'shopSell', expect: '93b1a5e9', role: 'reward',
      wrap: (orig, getApi, isOwned) => function (ctx, id, qty) {
        const run = ctx?.run;
        const before = balanceOf(run);
        const out = orig.call(this, ctx, id, qty);
        if (!isOwned() || !run?.nhanVat) return out;
        const revenue = balanceOf(run) - before;
        if (!(revenue > 0) || recentlyBought(run, id)) return out;
        const api = getApi();
        const perBac = tier(api, run, 1);
        if (!(perBac > 0)) {
          warn(api, 'Thương Đoàn Viễn Hành: không tìm thấy stoneTierAmount của game — doanh số bán này chưa tính được.');
          return out;
        }
        // Chu kỳ hết hạn ngay tại thời điểm bán cũng áp luật giữ một nửa.
        let start = getF(run, 'thuongdoan_start', -1);
        if (start < 0) { start = yearOf(run); setF(run, 'thuongdoan_start', start); }
        while (yearOf(run) - start >= 25) {
          setF(run, 'thuongdoan_progress', getF(run, 'thuongdoan_progress', 0) / 2);
          start += 25;
          setF(run, 'thuongdoan_start', start);
        }
        const progress = getF(run, 'thuongdoan_progress', 0) + revenue / perBac;
        if (progress >= 80) {
          setF(run, 'thuongdoan_progress', 0); // vượt mốc không cộng sang chu kỳ sau
          setF(run, 'thuongdoan_start', yearOf(run));
          addOwed(run, 'thuongdoan', 50);
          const stones = payOwed(api, run, 'thuongdoan', 'Thương Đoàn Viễn Hành');
          let kvNote = '';
          if (getF(run, 'thuongdoan_kv', 0) !== 1) {
            setF(run, 'thuongdoan_kv', 1);
            mirror(api, run, 'kv_perm', 1);
            kvNote = ' và khí vận +12 vĩnh viễn';
          }
          api.log(`【Thương Đoàn Viễn Hành】 Hoàn thành nhiệm vụ bán 80 bậc: thưởng 50 bậc${stones ? ` (${stones} linh thạch)` : ''}${kvNote}.`);
        } else {
          setF(run, 'thuongdoan_progress', progress);
        }
        return out;
      },
    }],
    statusLine: (run) => {
      const start = getF(run, 'thuongdoan_start', -1);
      return `Nhiệm vụ thương đoàn: doanh số ${fmtBac(getF(run, 'thuongdoan_progress', 0))}/80 bậc${start >= 0 ? ` (hạn năm ${start + 25})` : ''}.`;
    },
  },

  // 175 Khế Ước Nhân Quả (Vàng, đánh đổi: nợ 96 bậc, lãi phạt 5%, khí vận −5 khi trễ)
  khe_uoc_nhan_qua: {
    hooks: {
      statFactor: (input, api) => (input.stat === 'khi_van' && fin(input.value) && api.readFlag('penalty', 0) === 1
        ? input.value - 5
        : input.value),
    },
    onPick: (ctx, api) => {
      const run = ctx?.run;
      if (!run || getF(run, 'nhanqua_done', 0) === 1) return;
      const stones = grantBacTo(api, run, 80, 'Khế Ước Nhân Quả', true);
      if (stones === null) return;
      setF(run, 'nhanqua_done', 1);
      setF(run, 'nhanqua_debt', 96);
      setF(run, 'nhanqua_short', 0);
      api.log(`【Khế Ước Nhân Quả】 Nhận ${stones} linh thạch (80 bậc), nợ 96 bậc trả 6 bậc/5 năm.`);
    },
    tick: (ctx, years, api) => {
      const run = ctx?.run;
      if (!run?.nhanVat) return;
      let n = periods(run, 'nhanqua', years) + getF(run, 'nhanqua_pending', 0);
      setF(run, 'nhanqua_pending', 0);
      while (n > 0 && getF(run, 'nhanqua_debt', 0) > 0) {
        const r = payDebtPeriod(api, run, 'nhanqua_debt', 6, 0.05, 'Khế Ước Nhân Quả');
        if (r === null) { setF(run, 'nhanqua_pending', n); break; }
        // Phần trả trước hết trừ vào phần thiếu cũ; thiếu mới cộng lãi 5%
        // và bật phạt khí vận −5 tới khi trả đủ phần thiếu.
        let short = Math.max(0, getF(run, 'nhanqua_short', 0) - r.paidBac);
        if (r.shortBac > 0) short += r.shortBac * 1.05;
        setF(run, 'nhanqua_short', short);
        const penalty = short > 0.0001 ? 1 : 0;
        setF(run, 'nhanqua_penalty', penalty);
        mirror(api, run, 'penalty', penalty);
        n--;
      }
      if (getF(run, 'nhanqua_debt', 0) <= 0.0001) {
        setF(run, 'nhanqua_debt', 0);
        setF(run, 'nhanqua_short', 0);
        setF(run, 'nhanqua_penalty', 0);
        mirror(api, run, 'penalty', 0);
      }
    },
    events: {
      breakthrough: (ctx, payload, api) => {
        const run = ctx?.run;
        if (!run || !payload?.success) return;
        const realm = realmAfterOf(api, payload);
        if (realm <= getF(run, 'nhanqua_bt_realm', -1)) return;
        setF(run, 'nhanqua_bt_realm', realm);
        const debt = getF(run, 'nhanqua_debt', 0);
        if (debt > 0) {
          setF(run, 'nhanqua_debt', debt * 0.9);
          setF(run, 'nhanqua_short', getF(run, 'nhanqua_short', 0) * 0.9);
          api.log('【Khế Ước Nhân Quả】 Đột phá thành công: nợ còn lại giảm 10%.');
        }
      },
    },
    statusLine: (run) => {
      const debt = getF(run, 'nhanqua_debt', 0);
      if (!(debt > 0)) return 'Khế ước nhân quả đã trả hết nợ.';
      return `Nợ nhân quả: còn ${fmtBac(debt)} bậc (trả 6 bậc/5 năm)${getF(run, 'nhanqua_penalty', 0) === 1 ? ' · đang trễ hạn: khí vận −5' : ''}.`;
    },
  },

  // 176 Bí Cảnh Cộng Hưởng (Vàng)
  bi_canh_cong_huong: {
    tick: (ctx, years, api) => { if (ctx?.run) payOwed(api, ctx.run, 'conghuong', 'Bí Cảnh Cộng Hưởng'); },
    events: {
      itemGained: (ctx, payload, api) => {
        const run = ctx?.run;
        if (!run || payload?.source !== 'loot' || !payload.id) return;
        const def = api.item(payload.id);
        if (!def || !fin(def.pham_cap) || def.pham_cap < 5) return;
        setF(run, 'conghuong_last', payload.id);
        let points = getF(run, 'conghuong_points', 0) + Math.min(3, def.pham_cap - 4);
        if (points >= 6) {
          points -= 6;
          addOwed(run, 'conghuong', 30);
          const stones = payOwed(api, run, 'conghuong', 'Bí Cảnh Cộng Hưởng');
          let copyNote = '';
          if (api.random() < 0.30) {
            grantItem(api, payload.id, 1);
            copyNote = ' và sao chép thêm 1 món vừa nhận';
          }
          api.log(`【Bí Cảnh Cộng Hưởng】 Đủ 6 điểm cộng hưởng: nhận 30 bậc${stones ? ` (${stones} linh thạch)` : ''}${copyNote}.`);
        }
        setF(run, 'conghuong_points', points);
      },
    },
    statusLine: (run) => `Điểm cộng hưởng bí cảnh: ${getF(run, 'conghuong_points', 0)}/6.`,
  },

  // 177 Thiên Cơ Cược Mệnh (Vàng, đánh đổi: hỏng cửa mất 6 bậc/ghi nợ)
  thien_co_cuoc_menh: {
    bt: 0.05,
    tick: (ctx, years, api) => {
      const run = ctx?.run;
      if (!run?.nhanVat) return;
      payOwed(api, run, 'thienco', 'Thiên Cơ Cược Mệnh');
      const n = periods(run, 'thienco', years);
      for (let i = 0; i < n; i++) {
        const debt = getF(run, 'thienco_debt', 0);
        if (!(debt > 0)) break;
        const dueStones = tier(api, run, debt);
        const perBac = tier(api, run, 1);
        if (dueStones === null || !(perBac > 0)) {
          warn(api, 'Thiên Cơ Cược Mệnh: không tìm thấy stoneTierAmount của game — nợ cược đang hoãn thu.');
          break;
        }
        const pay = Math.min(balanceOf(run), dueStones);
        if (!(pay > 0)) break; // chưa có đá: nợ giữ nguyên tới nhịp sau
        addStones(run, -pay);
        setF(run, 'thienco_debt', Math.max(0, debt - pay / perBac));
      }
    },
    events: {
      breakthrough: (ctx, payload, api) => {
        const run = ctx?.run;
        if (!run?.nhanVat) return;
        const key = btKey(api, payload);
        if (getF(run, 'thienco_bt_key', -1) === key) return;
        setF(run, 'thienco_bt_key', key);
        if (payload?.success) {
          addOwed(run, 'thienco', 40);
          const stones = payOwed(api, run, 'thienco', 'Thiên Cơ Cược Mệnh');
          api.log(`【Thiên Cơ Cược Mệnh】 Qua cửa: thiên cơ trả thưởng 40 bậc${stones ? ` (${stones} linh thạch)` : ''}.`);
        } else {
          const cost = tier(api, run, 6);
          const perBac = tier(api, run, 1);
          if (cost === null || !(perBac > 0)) {
            setF(run, 'thienco_debt', getF(run, 'thienco_debt', 0) + 6);
            warn(api, 'Thiên Cơ Cược Mệnh: không tìm thấy stoneTierAmount của game — phạt 6 bậc đã ghi nợ.');
            return;
          }
          const pay = Math.min(balanceOf(run), cost);
          addStones(run, -pay);
          const shortBac = Math.max(0, 6 - pay / perBac);
          if (shortBac > 0) setF(run, 'thienco_debt', getF(run, 'thienco_debt', 0) + shortBac);
          api.log(`【Thiên Cơ Cược Mệnh】 Gục cửa: mất ${pay} linh thạch${shortBac > 0 ? `, phần thiếu ${fmtBac(shortBac)} bậc ghi nợ` : ''}.`);
        }
      },
    },
    statusLine: (run) => {
      const debt = getF(run, 'thienco_debt', 0);
      return debt > 0
        ? `Nợ cược thiên cơ: còn ${fmtBac(debt)} bậc (tự trừ ở nhịp 5 năm khi có đá).`
        : 'Ván cược thiên cơ đang mở: qua cửa +40 bậc, gục cửa −6 bậc.';
    },
  },

  // 178 Vạn Cổ Thương Đế (Kim Cương, cộng dồn vô hạn khí vận +1/ấn)
  van_co_thuong_de: {
    hooks: {
      statFactor: (input, api) => (input.stat === 'khi_van' && fin(input.value)
        ? input.value + Math.max(0, Math.trunc(api.readFlag('seals', 0)))
        : input.value),
    },
    tick: (ctx, years, api) => { if (ctx?.run) payOwed(api, ctx.run, 'thuongde', 'Vạn Cổ Thương Đế'); },
    events: { itemGained: (ctx, payload) => recordBought(ctx?.run, payload) },
    patches: [{
      path: 'core/encounter/auction', name: 'settleForPlayer', expect: 'da18eefd', role: 'reward',
      wrap: (orig, getApi, isOwned) => function (ctx, enc, lot, itemId, amount, rng) {
        const out = orig.call(this, ctx, enc, lot, itemId, amount, rng);
        const run = ctx?.run;
        if (!isOwned() || !run?.nhanVat || !(amount > 0)) return out;
        if (lot && lot.own === false) return out;
        if (recentlyBought(run, itemId)) return out;
        const api = getApi();
        const seals = getF(run, 'thuongde_seals', 0) + 1;
        setF(run, 'thuongde_seals', seals);
        mirror(api, run, 'seals', seals);
        if (seals % 5 === 0) {
          addOwed(run, 'thuongde', 25);
          payOwed(api, run, 'thuongde', 'Vạn Cổ Thương Đế');
          api.log(`【Vạn Cổ Thương Đế】 Đạt ${seals} ấn Thương Đế: nhận thêm 25 bậc, khí vận +${seals} vĩnh viễn.`);
        }
        return out;
      },
    }],
    statusLine: (run) => {
      const seals = getF(run, 'thuongde_seals', 0);
      const next = (Math.floor(seals / 5) + 1) * 5;
      return `Ấn Thương Đế: ${seals} ấn — khí vận +${seals} vĩnh viễn, KHÔNG TRẦN; mốc thưởng kế tiếp ở ${next} ấn (+25 bậc).`;
    },
  },

  // 179 Bí Cảnh Vô Tận Ấn (Kim Cương, cộng dồn vô hạn rơi ×(1+1%×ấn))
  bi_canh_vo_tan_an: {
    hooks: {
      dropChance: (input, api) => {
        if (!fin(input.value)) return input.value;
        const seals = Math.max(0, Math.trunc(api.readFlag('seals', 0)));
        return clamp(input.value * (1 + 0.01 * seals), 0, 1);
      },
    },
    tick: (ctx, years, api) => { if (ctx?.run) payOwed(api, ctx.run, 'votan', 'Bí Cảnh Vô Tận Ấn'); },
    events: {
      itemGained: (ctx, payload, api) => {
        const run = ctx?.run;
        if (!run || payload?.source !== 'loot' || !payload.id) return;
        const def = api.item(payload.id);
        if (!def || !fin(def.pham_cap) || def.pham_cap < 5) return;
        const seals = getF(run, 'votan_seals', 0) + 1;
        setF(run, 'votan_seals', seals);
        mirror(api, run, 'seals', seals);
        if (seals % 3 === 0) {
          addOwed(run, 'votan', 20);
          const stones = payOwed(api, run, 'votan', 'Bí Cảnh Vô Tận Ấn');
          api.log(`【Bí Cảnh Vô Tận Ấn】 Đạt ${seals} ấn Vô Tận: nhận thêm 20 bậc${stones ? ` (${stones} linh thạch)` : ''}, tỉ lệ rơi ×${fmtBac(1 + 0.01 * seals)}.`);
        }
      },
    },
    statusLine: (run) => {
      const seals = getF(run, 'votan_seals', 0);
      const next = (Math.floor(seals / 3) + 1) * 3;
      return `Ấn Vô Tận: ${seals} ấn — tỉ lệ rơi ×${fmtBac(1 + 0.01 * seals)}, KHÔNG TRẦN; mốc thưởng kế tiếp ở ${next} ấn (+20 bậc).`;
    },
  },

  // 180 Vạn Bảo Quy Tông (Kim Cương, combo lõi kinh tế/khí vận/đấu giá/bí cảnh)
  van_bao_quy_tong: {
    hooks: {
      statFactor: (input, api) => (input.stat === 'khi_van' && fin(input.value)
        ? input.value + 4 * comboCount(api)
        : input.value),
      dropChance: (input, api) => (fin(input.value)
        ? clamp(input.value * Math.pow(1.06, comboCount(api)), 0, 1)
        : input.value),
    },
    onPick: (ctx, api) => {
      if (ctx?.run) setF(ctx.run, 'quytong_combo', comboCount(api));
    },
    tick: (ctx, years, api) => {
      const run = ctx?.run;
      if (!run?.nhanVat) return;
      const n = comboCount(api);
      setF(run, 'quytong_combo', n);
      const periodsCount = periods(run, 'quytong', years);
      if (periodsCount > 0 && n > 0) addOwed(run, 'quytong', 2.5 * n * periodsCount);
      payOwed(api, run, 'quytong', 'Vạn Bảo Quy Tông');
    },
    statusLine: (run) => {
      const n = getF(run, 'quytong_combo', 0);
      return n > 0
        ? `Combo quy tông: ${n} lõi cùng nhóm — khí vận +${4 * n}, tỉ lệ rơi ×${fmtBac(Math.pow(1.06, n))}, ${fmtBac(2.5 * n)} bậc/5 năm.`
        : 'Chưa có lõi kinh tế/khí vận/đấu giá/bí cảnh nào khác: lõi này đang trơ.';
    },
  },
};
