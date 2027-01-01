// Hiệu ứng lõi 1-20 — chuyển từ groups/cores-01-20.js sang contract fx.
// Số liệu giữ nguyên thiết kế; expect-hash patch game 0.3.7c.
// Lõi đánh đổi: 5/11 thưởng qua hook (không patch), 17 debuff thời gian nằm
// ở patch (patch hỏng thì mất debuff, thưởng craft vẫn nguyên).
import { fin, grantItem, recipeDef, materialEntries, normCells, shiftSuccessToTrung, MAX_LIFESPAN } from './fx-shared.js';

const CRAFT_3 = ['luyen_dan', 'che_phu', 'luyen_bao'];

// Sản phẩm mẻ hiện tại: itemGained(source='craft') đầu tiên kể từ event
// craft trước (game cấp thành phẩm trước, nguyên liệu dôi sau). Dùng chung
// cho lõi 15/16/18; engine dispatch cùng một payload object cho mọi lõi.
let firstCraftGain = null;
let lastCraftPayload = null;
let craftSnapshot = null;
function onItemGained(ctx, payload, api) {
  const e = payload;
  if (!e || e.source !== 'craft' || !e.id) return;
  if (!firstCraftGain) firstCraftGain = { id: e.id, count: Math.max(1, Math.trunc(e.count || 1)) };
  // 16 Song Đan: 40% nhân đôi mẻ đan (chỉ handler của chính lõi 16 roll).
  if (api.core.id === 'song_dan' && api.item(e.id)?.loai === 'dan_duoc') {
    if (api.random() < 0.40) {
      const count = Math.max(1, Math.trunc(e.count || 1));
      grantItem(api, e.id, count);
      api.log(`【Song Đan】 Mẻ đan song sinh: +${count} đan.`);
    }
  }
}
function onCraft(ctx, payload, api) {
  if (payload !== lastCraftPayload) {
    lastCraftPayload = payload;
    craftSnapshot = firstCraftGain;
    firstCraftGain = null;
  }
  const e = payload;
  const gain = craftSnapshot;
  if (!e || e.kind !== 'batch') return;
  // 18 Vạn Lò Quy Nguyên: mẻ cực phẩm +1 sản phẩm.
  if (api.core.id === 'van_lo_quy_nguyen' && e.result === 'cuc' && gain) {
    grantItem(api, gain.id, 1);
    api.log('【Vạn Lò Quy Nguyên】 Mẻ cực phẩm: +1 sản phẩm.');
  }
  // 15 Tiết Kiệm Phôi: tích lũy 20% nguyên liệu chính, đủ 1 món thì hoàn
  // món rẻ nhất (hoàn sau mẻ thay vì bớt lúc trừ — xem groups/cores-01-20.js).
  if (api.core.id === 'tiet_kiem_phoi' && e.profession === 'luyen_bao' && e.recipe) {
    const chu = materialEntries(recipeDef(api, e.recipe)?.chu);
    if (!chu.length) {
      api.log('【Tiết Kiệm Phôi】 Không đọc được nguyên liệu chính của công thức để hoàn phôi.');
      return;
    }
    const totalMain = chu.reduce((s, m) => s + Math.max(0, m.so || 0), 0);
    if (!(totalMain > 0)) return;
    let carry = Math.max(0, Math.trunc(api.flag('carry100', 0))) + Math.round(totalMain * 20);
    const refunds = Math.floor(carry / 100);
    carry -= refunds * 100;
    api.setFlag('carry100', carry);
    if (refunds > 0) {
      let pick = chu[0];
      for (const m of chu) {
        const p = api.item(m.id)?.gia, best = api.item(pick.id)?.gia;
        if (fin(p) && (!fin(best) || p < best)) pick = m;
      }
      grantItem(api, pick.id, refunds);
      api.log(`【Tiết Kiệm Phôi】 Gọt phôi dôi ra ${refunds} nguyên liệu chính.`);
    }
  }
}
const craftEvents = { itemGained: onItemGained, craft: onCraft };

export const FX_01_20 = {
  // 1 Tụ Linh Căn
  tu_linh_can: { stats: { ngo_tinh: 3 } },
  // 2 Duyên Thọ Sơ Kết
  duyen_tho_so_ket: { onPickEffects: [{ tho_nguyen: 25 }] },
  // 3 Phá Cảnh Chi Tâm
  pha_canh_chi_tam: { bt: 0.03 },
  // 4 Trường Sinh Đạo Thể
  truong_sinh_dao_the: { stats: { can_cot: 3 }, onPickEffects: [{ tho_nguyen: 50 }] },
  // 5 Nghịch Thọ Xung Quan (đánh đổi: trừ thọ một lần khi chọn)
  nghich_tho_xung_quan: {
    bt: 0.08, stats: { ngo_tinh: 10 },
    onPick: (ctx, api) => {
      const realm = Math.max(0, Math.min(MAX_LIFESPAN.length - 1, api.realm));
      let deduct = Math.round(MAX_LIFESPAN[realm] * 0.08);
      const nv = ctx?.run?.nhanVat;
      try {
        const ch = api.tt?.core?.['character/character'];
        const maxLife = ch?.maxLifespan?.(nv) ?? ch?.thoNguyenToiDa?.(nv);
        const remaining = fin(maxLife) && fin(nv?.tuoi) ? maxLife - nv.tuoi : null;
        if (fin(remaining)) deduct = Math.min(deduct, Math.max(0, Math.floor(remaining) - 1));
      } catch (e) { /* không đọc được thọ còn lại: trừ đủ 8% */ }
      if (deduct > 0) api.applyEffects([{ tho_nguyen: -deduct }]);
      api.log(`【Nghịch Thọ Xung Quan】 Đốt ${deduct} năm thọ nguyên lấy đột phá +8%, ngộ tính +10.`);
    },
  },
  // 6 Khai Thiên Mạch
  khai_thien_mach: { meridianSlots: 1, stats: { ngo_tinh: 10 } },
  // 7 Khí Huyết Dồi Dào
  khi_huyet_doi_dao: { sheet: { maxHp: 0.10 } },
  // 8 Sinh Cơ Dạt Dào
  sinh_co_dat_dao: { healIn: 0.20 },
  // 9 Chiến Ý
  chien_y: { sheet: { spellPower: 0.15, bodyPower: 0.15 } },
  // 10 Kim Cương Bất Hoại (guard là tỉ lệ 0..0.6, +6 điểm = +0.06)
  kim_cuong_bat_hoai: { sheet: { maxHp: 0.20, guard: 0.06 } },
  // 11 Sát Phạt Liều Thân (đánh đổi, thưởng+giá cùng playerSheet)
  sat_phat_lieu_than: {
    sheet: { spellPower: 0.50, bodyPower: 0.50 },
    debuff: { sheet: { maxHp: -0.25 } },
  },
  // 12 Bất Tử Chi Khu
  bat_tu_chi_khu: {
    sheet: { maxHp: 1.00 },
    hooks: {
      // Chiêu khống chế vào ta -> tỉ lệ 0 (patch lo phù/trận/hàn khí).
      effectChance: (input) => (input.effect === 'control' && input.target?.ma === 'ta' ? 0 : input.value),
    },
    patches: [
      { path: 'core/combat/damage', name: 'startStatusTurn', expect: '1e561984', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (s, unit) {
          const ended = orig.call(this, s, unit);
          if (!isOwned() || !s || unit !== s.ta || ended || s.ketThuc) return ended;
          if (!(unit.khiHuyet > 0) || !fin(unit.khiHuyetToiDa)) return ended;
          const heal = Math.min(unit.khiHuyetToiDa - unit.khiHuyet, Math.round(unit.khiHuyetToiDa * 0.10));
          if (heal > 0) unit.khiHuyet += heal;
          unit.controlImmunity = Math.max(unit.controlImmunity || 0, 2);
          return ended;
        } },
      { path: 'core/combat/damage', name: 'controlChance', expect: 'b2e02524', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (source, target, skill, threshold) {
          // Unit người chơi không có field `ma`; đồng minh/địch đều có.
          if (isOwned() && target && !('ma' in target)) return 0;
          return orig.call(this, source, target, skill, threshold);
        } },
    ],
  },
  // 13 Lò Ấm
  lo_am: {
    craft: { professions: ['luyen_dan'], fn: (input) => {
      if (input.kind !== 'batch') return input.value;
      const c = normCells(input.value);
      return c ? shiftSuccessToTrung(c, 0.08) : input.value;
    } },
  },
  // 14 Nét Bút Đều
  net_but_deu: {
    craft: { professions: ['che_phu'], fn: (input) => {
      if (input.kind !== 'batch') return input.value;
      const c = normCells(input.value);
      if (!c) return input.value;
      const ha = c.ha * 0.2, trung = c.trung * 0.2, thuong = c.thuong * 0.2;
      c.ha -= ha; c.trung += ha - trung; c.thuong += trung - thuong; c.cuc += thuong;
      return c;
    } },
  },
  // 15 Tiết Kiệm Phôi
  tiet_kiem_phoi: {
    events: craftEvents,
    statusLine: (run) => {
      const carry = run?.flags?.loi_cong_nghe_c_14_carry100;
      return fin(carry) ? `Phôi tích lũy: ${carry}/100 món nguyên liệu chính.` : null;
    },
  },
  // 16 Song Đan
  song_dan: { events: craftEvents },
  // 17 Hỏa Liều (đánh đổi: hỏng nặng gấp đôi cùng hook; thời gian +30% ở patch)
  hoa_lieu: {
    craft: { professions: CRAFT_3, fn: (input) => {
      if (input.kind !== 'batch') return input.value;
      const c = normCells(input.value);
      if (!c) return input.value;
      const add = Math.min(c.hong_nang, c.hong);
      c.hong_nang += add; c.hong -= add;
      shiftSuccessToTrung(c, 0.05);
      const haUp = c.ha * 0.4; c.ha -= haUp; c.thuong += haUp;
      const trUp = c.trung * 0.4; c.trung -= trUp; c.cuc += trUp;
      return c;
    } },
    patches: [
      { path: 'core/progress/craft_base', name: 'batchYearsOf', expect: '61b4aee0', role: 'debuff',
        wrap: (orig, getApi, isOwned) => function (ctx, craft, grade, hoa) {
          const years = orig.call(this, ctx, craft, grade, hoa);
          if (!isOwned() || !CRAFT_3.includes(craft)) return years;
          return fin(years) ? years * 1.3 : years;
        } },
    ],
  },
  // 18 Vạn Lò Quy Nguyên
  van_lo_quy_nguyen: {
    craft: { professions: CRAFT_3, fn: (input) => {
      if (input.kind !== 'batch') return input.value;
      const c = normCells(input.value);
      if (!c) return input.value;
      c.hong += c.hong_nang; c.hong_nang = 0;
      shiftSuccessToTrung(c, 0.20);
      const up = c.thuong * 0.5; c.thuong -= up; c.cuc += up;
      return c;
    } },
    events: craftEvents,
  },
  // 19 Tụ Linh Hộ Trận
  tu_linh_ho_tran: { shieldIn: 0.06, sheet: { maxHp: 0.02 } },
  // 20 Dẫn Thú Quy Tâm (ally gồm linh thú/đồng minh/đệ tử phe ta)
  dan_thu_quy_tam: { ally: { maxHp: 0.08 } },
};
