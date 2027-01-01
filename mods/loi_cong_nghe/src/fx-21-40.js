// Hiệu ứng lõi 21-40 — chuyển từ groups/cores-21-40.js sang contract fx.
// Số liệu giữ nguyên thiết kế; expect-hash patch game 0.3.7c.
// Lõi đánh đổi 23/28/29/30/37/39: thưởng+giá cùng hook/tick; riêng 37 patch
// chặn đan ở màn chuẩn bị hỏng thì giá yếu đi, thưởng ngộ tính vẫn nguyên.
import { fin, clamp, grantBac, stoneTierAmount, grantItem, MAX_LIFESPAN } from './fx-shared.js';

const GRADES = ['ha', 'trung', 'thuong', 'hoan_my'];
const THANH_TAM_DAN = 'item.thanh_tam_dan';

// Đan tu luyện/đột phá: loai dan_duoc + field dot_pha/tu_luyen, hoặc effect
// dung có khóa tu_luyen. Đan hồi/thọ không chặn.
function isBlockedPill(api, itemOrId) {
  const item = typeof itemOrId === 'string' ? api.item(itemOrId) : itemOrId;
  if (!item || item.loai !== 'dan_duoc') return false;
  if (item.dot_pha || item.tu_luyen) return true;
  return Array.isArray(item.dung) && item.dung.some(
    (e) => e && typeof e === 'object' && 'tu_luyen' in e);
}
function isPlayerNv(api, nv) {
  if (!nv) return false;
  const mine = api.tt?.state?.()?.run?.nhanVat;
  if (!mine) return false;
  if (mine === nv) return true;
  return mine.ten === nv.ten && mine.canhGioi === nv.canhGioi
    && mine.tieuCanhGioi === nv.tieuCanhGioi && mine.tuoi === nv.tuoi;
}
// Khóa chống trả trùng một lần đột phá (flags chỉ chứa số nguyên).
function breakthroughKey(api, payload) {
  const year = fin(api.run?.nam) ? Math.trunc(api.run.nam) : 0;
  const realm = fin(payload?.realmAfter) ? payload.realmAfter
    : (fin(payload?.realm) ? payload.realm : api.realm);
  return realm * 1000000 + year * 2 + (payload?.success ? 1 : 0);
}

export const FX_21_40 = {
  // 21 Bát Quái Hồi Sinh Trận
  bat_quai_hoi_sinh_tran: { shieldIn: 0.10, healIn: 0.08 },
  // 22 Vạn Thú Cộng Minh
  van_thu_cong_minh: { ally: { spellPower: 0.08, bodyPower: 0.08, maxHp: 0.05 } },
  // 23 Huyết Tế Sát Trận (đánh đổi)
  huyet_te_sat_tran: {
    shieldIn: 0.20, damageOut: 0.08,
    debuff: { sheet: { maxHp: -0.08 } },
  },
  // 24 Chu Thiên Tinh Đấu Trận
  chu_thien_tinh_dau_tran: {
    shieldIn: 0.18, healIn: 0.12,
    ally: { maxHp: 0.12, spellPower: 0.10, bodyPower: 0.10 },
    stats: { khi_van: 2 },
  },
  // 25 Túi Linh Thạch Ven Đường
  tui_linh_thach_ven_duong: {
    onPick: (ctx, api) => {
      if (api.flag('done', 0)) return;
      const stones = grantBac(api, 24, true);
      if (stones !== null) {
        api.setFlag('done', 1);
        api.log(`【Túi Linh Thạch Ven Đường】 Nhận ${stones} linh thạch.`);
      }
    },
  },
  // 26 Phúc Tinh Chiếu Mệnh
  phuc_tinh_chieu_menh: { stats: { khi_van: 8 }, drop: { mult: 1.08 } },
  // 27 Thương Khách Lão Luyện
  thuong_khach_lao_luyen: { price: { buy: -0.08, sell: 0.08 } },
  // 28 Tham Phúc Bại Tài (đánh đổi)
  tham_phuc_bai_tai: {
    stats: { khi_van: 18 }, drop: { mult: 1.20 },
    debuff: { price: { buy: 0.10 } },
  },
  // 29 Kho Linh Mạch Sinh Lãi (đánh đổi)
  kho_linh_mach_sinh_lai: {
    debuff: { price: { buy: 0.10 } },
    onPick: (ctx, api) => {
      if (api.flag('done', 0)) return;
      const stones = grantBac(api, 30, true);
      if (stones !== null) {
        api.setFlag('done', 1);
        api.setFlag('years100', 0);
        api.log(`【Kho Linh Mạch Sinh Lãi】 Nhận ${stones} linh thạch vốn kho.`);
      }
    },
    tick: (ctx, years, api) => {
      const yrs = fin(years) && years > 0 ? years : 5;
      let acc = api.flag('years100', 0) + Math.round(yrs * 100);
      const periods = Math.floor(acc / 500);
      acc -= periods * 500;
      api.setFlag('years100', acc);
      const nv = ctx?.run?.nhanVat;
      let total = 0;
      for (let i = 0; i < periods && nv && fin(nv.linhThach); i++) {
        const cap = stoneTierAmount(api, nv.canhGioi, 15, true) || 0;
        const gain = Math.max(0, Math.min(Math.floor(nv.linhThach * 0.03), cap));
        nv.linhThach += gain; total += gain;
      }
      if (total > 0) api.log(`【Kho Linh Mạch Sinh Lãi】 +${total} linh thạch tiền lãi.`);
    },
  },
  // 30 Thiên Cơ Đoạt Phúc (đánh đổi)
  thien_co_doat_phuc: {
    stats: { khi_van: 20 }, drop: { mult: 1.35 },
    debuff: { damageOut: -0.10 },
  },
  // 31 Linh Khí Theo Thân
  linh_khi_theo_than: { spiritQi: 0.5 },
  // 32 Thanh Tâm Sơ Định
  thanh_tam_so_dinh: { stats: { dao_tam: 8 } },
  // 33 Hộp Đan Hộ Quan
  hop_dan_ho_quan: {
    onPick: (ctx, api) => {
      if (api.flag('done', 0)) return;
      if (!api.item(THANH_TAM_DAN)) {
        throw new Error(`không thấy ${THANH_TAM_DAN} trong bản game này, chưa cấp đan`);
      }
      grantItem(api, THANH_TAM_DAN, 2);
      api.setFlag('done', 1);
    },
  },
  // 34 Hậu Tích Bạc Phát (pity trong trần đột phá +20 điểm % của engine)
  hau_tich_bac_phat: {
    btDynamic: (api) => 0.02 * clamp(Math.trunc(api.readFlag('pity', 0)), 0, 3),
    events: {
      breakthrough: (ctx, payload, api) => {
        const key = breakthroughKey(api, payload);
        if (api.flag('last_key', -1) === key) return;
        api.setFlag('last_key', key);
        const stacks = payload?.success ? 0
          : Math.min(3, Math.max(0, Math.trunc(api.flag('pity', 0))) + 1);
        api.setFlag('pity', stacks);
      },
    },
    statusLine: (run) => {
      const pity = run?.flags?.loi_cong_nghe_c_33_pity;
      return fin(pity) && pity > 0 ? `Hậu tích: đột phá lần sau +${pity * 2}% (trần +6%).` : null;
    },
  },
  // 35 Thọ Theo Cảnh
  tho_theo_canh: {
    events: {
      breakthrough: (ctx, payload, api) => {
        if (!payload?.success) return;
        const realmAfter = fin(payload.realmAfter) ? payload.realmAfter
          : (fin(payload.realm) ? payload.realm : api.realm);
        if (realmAfter <= api.flag('last_realm', -1)) return;
        let base = MAX_LIFESPAN[realmAfter];
        if (!fin(base)) {
          try { base = api.tt?.core?.['character/character']?.maxLifespan?.(ctx?.run?.nhanVat); }
          catch (e) { base = undefined; }
        }
        if (fin(base) && base > 0) {
          const years = Math.round(base * 0.02);
          if (years > 0) {
            api.applyEffects([{ tho_nguyen: years }]);
            api.setFlag('last_realm', realmAfter);
            api.log(`【Thọ Theo Cảnh】 Thọ nguyên +${years} năm.`);
          }
        }
      },
    },
  },
  // 36 Mạch Lộ Mở Rộng
  mach_lo_mo_rong: {
    meridians: { linhLuc: 0.10, linhLucToiDa: 0.10 },
    onPick: (ctx, api) => {
      try { api.tt?.core?.['kernel/modHooks']?.bumpModEpoch?.(); } catch (e) { /* cache cũ tới reload */ }
    },
  },
  // 37 Khổ Tu Đoạn Dục (đánh đổi; patch chặn đan màn chuẩn bị là phần giá)
  kho_tu_doan_duc: {
    stats: { ngo_tinh: 18 },
    itemBlock: {
      filter: (input, api) => isBlockedPill(api, input.id),
      reason: 'Khổ Tu Đoạn Dục: không dùng đan tu luyện/đan đột phá.',
    },
    patches: [
      { path: 'core/progress/breakthrough', name: 'breakthroughPillBlockReason', expect: '9bf413ce', role: 'debuff',
        wrap: (orig, getApi, isOwned) => function (item, realm) {
          if (isOwned() && isBlockedPill(getApi(), item)) return 'Khổ Tu Đoạn Dục: không dùng đan đột phá.';
          return orig.call(this, item, realm);
        } },
    ],
  },
  // 38 Phẩm Cảnh Thăng Hoa
  pham_canh_thang_hoa: {
    events: {
      breakthrough: (ctx, payload, api) => {
        if (!payload?.success) return;
        const realmAfter = fin(payload.realmAfter) ? payload.realmAfter
          : (fin(payload.realm) ? payload.realm : api.realm);
        if (realmAfter <= api.flag('last_realm', -1)) return;
        api.setFlag('last_realm', realmAfter);
        if (api.random() >= 0.30) return;
        const bt = api.tt?.core?.['progress/breakthrough'];
        const nv = ctx?.run?.nhanVat;
        if (!bt?.breakthroughGradeOf || !bt?.setBreakthroughGrade || !nv) {
          api.log('【Phẩm Cảnh Thăng Hoa】 Bản game thiếu hàm phẩm cảnh giới, lõi trơ lần này.');
          return;
        }
        const cur = bt.breakthroughGradeOf(nv, realmAfter);
        const idx = GRADES.indexOf(cur);
        if (idx >= 0 && idx < GRADES.length - 1) {
          bt.setBreakthroughGrade(nv, realmAfter, GRADES[idx + 1]);
          api.log(`【Phẩm Cảnh Thăng Hoa】 Phẩm cảnh giới ${cur} → ${GRADES[idx + 1]}.`);
        }
      },
    },
  },
  // 39 Rùa Thọ Tích Niên (đánh đổi)
  rua_tho_tich_nien: {
    debuff: { stats: { ngo_tinh: -8 } },
    tick: (ctx, years, api) => {
      const yrs = fin(years) && years > 0 ? years : 5;
      let acc = api.flag('years100', 0) + Math.round(yrs * 100);
      const periods = Math.floor(acc / 500);
      acc -= periods * 500;
      api.setFlag('years100', acc);
      if (periods > 0) api.applyEffects([{ tho_nguyen: periods }]);
    },
  },
  // 40 Đạo Cơ Bất Diệt (thuần patch)
  dao_co_bat_diet: {
    patches: [
      { path: 'core/progress/breakthrough', name: 'canDieOnFail', expect: '250fd51d', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (nv, len) {
          if (isOwned() && isPlayerNv(getApi(), nv)) return false;
          return orig.call(this, nv, len);
        } },
      { path: 'core/progress/breakthrough', name: 'failDeathChance', expect: '21a88e7c', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, len) {
          if (isOwned()) return 0;
          return orig.call(this, ctx, len);
        } },
      { path: 'core/progress/breakthrough', name: 'fail', expect: 'a0dc0ee5', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, len, minimum, light, beatHeartDemon) {
          const nv = ctx?.run?.nhanVat;
          const before = nv ? { cg: nv.canhGioi, tieu: nv.tieuCanhGioi } : null;
          const out = orig.call(this, ctx, len, minimum, light, beatHeartDemon);
          if (before && isOwned() && fin(len) && len > before.cg) {
            if (nv.canhGioi < before.cg) nv.canhGioi = before.cg;
            if (nv.canhGioi === before.cg && nv.tieuCanhGioi < before.tieu) nv.tieuCanhGioi = before.tieu;
          }
          return out;
        } },
    ],
  },
};
