// Hiệu ứng lõi 81-100 (Nhóm 1) — theo CONTRACT.md, số sau cân bằng lại
// 2027-01-01 (THIET-KE-THEM-100-LOI.md). Game đích 0.3.7c.
// Khi tích hợp vào pack/loi_cong_nghe/src/: đổi import dưới thành './fx-shared.js'.
// Flag riêng tiền tố g1_ để statusLine(run) quét theo hậu tố, không phụ thuộc idx.
import { fin, clamp, stoneTierAmount, MAX_LIFESPAN } from './fx-shared.js';

// Đọc flag trong statusLine: khóa thật là loi_cong_nghe_c_<idx>_<key>.
function getF(run, key, d = 0) {
  const flags = run?.flags;
  if (!flags) return d;
  const suffix = `_${key}`;
  for (const k of Object.keys(flags)) {
    if (k.endsWith(suffix) && fin(flags[k])) return Math.trunc(flags[k]);
  }
  return d;
}
const readInt = (api, key, d = 0) => {
  const v = api.readFlag(key, d);
  return fin(v) ? Math.trunc(v) : d;
};
// Tích năm theo nhịp tick thật (tick dài hơn 5 năm cộng theo tỉ lệ, lẻ giữ lại).
// Trả số nhịp periodYears trọn vẹn vừa qua; chỉ gọi trong tick (ghi state được).
function accrue(api, years, accKey, periodYears = 5) {
  const yrs = fin(years) && years > 0 ? years : 5;
  let acc = Math.max(0, Math.trunc(api.flag(accKey, 0))) + Math.round(yrs * 100);
  const periods = Math.floor(acc / (periodYears * 100));
  acc -= periods * periodYears * 100;
  api.setFlag(accKey, acc);
  return periods;
}
// Khóa chống trả trùng một lần đột phá (mẫu lõi 34 cũ: cảnh + năm + thành/bại).
function btKey(api, realm, success) {
  const year = fin(api.run?.nam) ? Math.trunc(api.run.nam) : 0;
  return realm * 1000000 + year * 2 + (success ? 1 : 0);
}
const realmAfterOf = (api, payload) => (fin(payload?.realmAfter) ? Math.trunc(payload.realmAfter)
  : (fin(payload?.realm) ? Math.trunc(payload.realm) : api.realm));
// Cảnh đích của lần đột phá thất bại (payload.realm nếu game gửi, không thì cảnh+1).
const targetRealmOf = (api, payload) => (fin(payload?.realm) ? Math.trunc(payload.realm)
  : (fin(api.realm) ? Math.trunc(api.realm) + 1 : 1));
const maxLifeOf = (realm) => MAX_LIFESPAN[clamp(Math.trunc(realm || 0), 0, MAX_LIFESPAN.length - 1)];

// Patch tần suất sự kiện tâm ma (91 thưởng ×0,6 / 96 giá ×1,2) — cùng một hàm,
// engine gộp patch trùng và nối chuỗi wrapper (có cả hai: ×0,72).
// expect-hash lấy trực tiếp từ patchable-0.3.7c.json: core/progress/heartDemon.
const heartDemonPatch = (mult, role) => ({
  path: 'core/progress/heartDemon', name: 'heartDemonEventChance', expect: '91ba1983', role,
  wrap: (orig, getApi, isOwned) => function (...args) {
    const out = orig.apply(this, args);
    if (!isOwned()) return out; // chưa sở hữu: passthrough nguyên vẹn
    if (!fin(out) || out < 0) return out; // giá trị lạ: trả nguyên
    return out * mult;
  },
});

export const FX_81_100 = {
  // 81 Tích Niệm Thành Hà — tick tích niệm, ngộ +1/4 niệm, trần riêng +6.
  tich_niem_thanh_ha: {
    tick: (ctx, years, api) => {
      const periods = accrue(api, years, 'g1_tich_nien_years100');
      if (periods > 0) api.setFlag('g1_tich_nien_stacks', Math.max(0, Math.trunc(api.flag('g1_tich_nien_stacks', 0))) + periods);
    },
    hooks: {
      statFactor: (input, api) => {
        if (input.stat !== 'ngo_tinh' || !fin(input.value)) return input.value;
        const stacks = Math.max(0, readInt(api, 'g1_tich_nien_stacks', 0));
        return input.value + Math.min(6, Math.floor(stacks / 4));
      },
    },
    statusLine: (run) => {
      const stacks = Math.max(0, getF(run, 'g1_tich_nien_stacks', 0));
      const bonus = Math.min(6, Math.floor(stacks / 4));
      return bonus >= 6
        ? `Đã tích ${stacks} niệm — ngộ tính +6/6 (đã chạm trần).`
        : `Đã tích ${stacks} niệm — ngộ tính +${bonus}/6, niệm kế tiếp còn ${stacks % 4}/4.`;
    },
  },
  // 82 Trầm Hương Tĩnh Tọa — đạo tâm +4, tĩnh 20 năm không chiến thành +10.
  tram_huong_tinh_toa: {
    tick: (ctx, years, api) => {
      const periods = accrue(api, years, 'g1_tinh_toa_years100');
      if (periods > 0) api.setFlag('g1_tinh_toa_quiet5', Math.max(0, Math.trunc(api.flag('g1_tinh_toa_quiet5', 0))) + periods);
    },
    events: {
      combatStart: (ctx, payload, api) => { api.setFlag('g1_tinh_toa_quiet5', 0); },
      combatEnd: (ctx, payload, api) => { api.setFlag('g1_tinh_toa_quiet5', 0); },
    },
    hooks: {
      statFactor: (input, api) => {
        if (input.stat !== 'dao_tam' || !fin(input.value)) return input.value;
        return input.value + (readInt(api, 'g1_tinh_toa_quiet5', 0) >= 4 ? 10 : 4);
      },
    },
    statusLine: (run) => {
      const quiet = Math.max(0, getF(run, 'g1_tinh_toa_quiet5', 0));
      return quiet >= 4
        ? 'Đang tĩnh tọa: đạo tâm +10 (giao chiến sẽ mất trạng thái tĩnh).'
        : `Đã tĩnh ${quiet * 5}/20 năm — đạo tâm +4, đủ 20 năm thành +10.`;
    },
  },
  // 83 Mạch Nhỏ Thông Sơn — linh lực +6%, combo Khai Thiên Mạch/Mạch Lộ +12%.
  mach_nho_thong_son: {
    hooks: {
      meridians: (input, api) => {
        if (!input.value || !fin(input.value.linhLuc)) return input.value;
        const combo = api.hasCore('khai_thien_mach') || api.hasCore('mach_lo_mo_rong');
        return { ...input.value, linhLuc: input.value.linhLuc * (combo ? 1.12 : 1.06) };
      },
    },
  },
  // 84 Nhất Niệm Hồi Quang — bại đột phá +5 thọ, trần 5 lần/cửa.
  nhat_niem_hoi_quang: {
    events: {
      breakthrough: (ctx, payload, api) => {
        if (payload?.success) return;
        const target = targetRealmOf(api, payload);
        const key = btKey(api, target, false);
        if (api.flag('g1_hoi_quang_last_key', -1) === key) return;
        api.setFlag('g1_hoi_quang_last_key', key);
        const countKey = `g1_hoi_quang_fails_${target}`;
        const count = Math.max(0, Math.trunc(api.flag(countKey, 0)));
        if (count >= 5) return;
        api.setFlag(countKey, count + 1);
        api.setFlag('g1_hoi_quang_total', Math.max(0, Math.trunc(api.flag('g1_hoi_quang_total', 0))) + 5);
        api.applyEffects([{ tho_nguyen: 5 }]);
        api.log(`【Nhất Niệm Hồi Quang】 Đột phá thất bại, thọ nguyên +5 năm (${count + 1}/5 lần ở cửa này).`);
      },
    },
    statusLine: (run) => {
      const realm = fin(run?.nhanVat?.canhGioi) ? Math.trunc(run.nhanVat.canhGioi) : 0;
      const count = Math.max(0, getF(run, `g1_hoi_quang_fails_${realm + 1}`, 0));
      const total = Math.max(0, getF(run, 'g1_hoi_quang_total', 0));
      return `Cửa hiện tại đã hồi quang ${count}/5 lần — tổng thọ đã nhận +${total} năm.`;
    },
  },
  // 85 Ma Niệm Dẫn Lộ (đánh đổi, khai báo thuần, không patch).
  ma_niem_dan_lo: {
    bt: 0.04,
    debuff: { stats: { tam_ma: 3, dao_tam: -2 } },
  },
  // 86 Chu Thiên Tiểu Vận — ngộ +2; 5 năm cuối chu kỳ 25 năm linh khí +0,8.
  chu_thien_tieu_van: {
    stats: { ngo_tinh: 2 },
    tick: (ctx, years, api) => {
      const periods = accrue(api, years, 'g1_chu_thien_years100');
      if (periods > 0) api.setFlag('g1_chu_thien_ticks', Math.max(0, Math.trunc(api.flag('g1_chu_thien_ticks', 0))) + periods);
    },
    hooks: {
      spiritQi: (input, api) => {
        if (!fin(input.value)) return input.value;
        const ticks = Math.max(0, readInt(api, 'g1_chu_thien_ticks', 0));
        return input.value + (ticks % 5 === 4 ? 0.8 : 0);
      },
    },
    statusLine: (run) => {
      const ticks = Math.max(0, getF(run, 'g1_chu_thien_ticks', 0));
      const phase = ticks % 5;
      return phase === 4
        ? 'Đang vận mở: linh khí nơi đứng +0,8 bậc (5 năm cuối chu kỳ).'
        : `Chu kỳ hiện tại: năm ${phase * 5}/25 — vận mở sau ${(4 - phase) * 5} năm.`;
    },
  },
  // 87 Tâm Đăng Bất Tắt — đạo tâm +5; 8 cơ duyên (cổng 5 năm) → +15 thọ, lặp.
  tam_dang_bat_tat: {
    stats: { dao_tam: 5 },
    events: (() => {
      const handler = (ctx, payload, api) => {
        const nam = api.run?.nam;
        if (!fin(nam)) return; // không đọc được năm thì không tính (chống farm)
        const year = Math.trunc(nam);
        if (year - Math.trunc(api.flag('g1_tam_dang_last_year', -1000000)) < 5) return;
        api.setFlag('g1_tam_dang_last_year', year);
        const count = Math.max(0, Math.trunc(api.flag('g1_tam_dang_count', 0))) + 1;
        if (count >= 8) {
          api.setFlag('g1_tam_dang_count', 0);
          api.applyEffects([{ tho_nguyen: 15 }]);
          api.log('【Tâm Đăng Bất Tắt】 Đủ 8 tâm đăng: thọ nguyên +15 năm.');
        } else {
          api.setFlag('g1_tam_dang_count', count);
        }
      };
      return { encounterEnd: handler, choiceMade: handler };
    })(),
    statusLine: (run) => `Tâm đăng ${Math.max(0, getF(run, 'g1_tam_dang_count', 0))}/8 — đủ 8 thọ nguyên +15 năm.`,
  },
  // 88 Nghịch Cảnh Sinh Liên — bại tích khí huyết +5%/liên trần 4, thành công tan hết.
  nghich_canh_sinh_lien: {
    events: {
      breakthrough: (ctx, payload, api) => {
        const realm = payload?.success ? realmAfterOf(api, payload) : targetRealmOf(api, payload);
        const key = btKey(api, realm, !!payload?.success);
        if (api.flag('g1_nghich_lien_last_key', -1) === key) return;
        api.setFlag('g1_nghich_lien_last_key', key);
        const stacks = payload?.success ? 0
          : Math.min(4, Math.max(0, Math.trunc(api.flag('g1_nghich_lien_stacks', 0))) + 1);
        api.setFlag('g1_nghich_lien_stacks', stacks);
      },
    },
    hooks: {
      playerSheet: (input, api) => {
        if (!input.value || !fin(input.value.maxHp)) return input.value;
        const stacks = clamp(readInt(api, 'g1_nghich_lien_stacks', 0), 0, 4);
        if (!stacks) return input.value;
        return { ...input.value, maxHp: input.value.maxHp * (1 + 0.05 * stacks) };
      },
    },
    statusLine: (run) => {
      const stacks = clamp(getF(run, 'g1_nghich_lien_stacks', 0), 0, 4);
      return `Nghịch liên ${stacks}/4 — khí huyết tối đa +${stacks * 5}% (đột phá thành công sẽ tan hết).`;
    },
  },
  // 89 Song Mạch Cộng Hưởng — kinh mạch +8%/+8%, combo Khai Thiên Mạch +16%/+16%.
  song_mach_cong_huong: {
    hooks: {
      meridians: (input, api) => {
        if (!input.value) return input.value;
        const mult = api.hasCore('khai_thien_mach') ? 1.16 : 1.08;
        const out = { ...input.value };
        if (fin(out.linhLuc)) out.linhLuc *= mult;
        if (fin(out.linhLucToiDa)) out.linhLucToiDa *= mult;
        return out;
      },
    },
  },
  // 90 Thọ Nguyên Ký Khế (đánh đổi) — tự trừ 1 bậc linh thạch/5 năm,
  // đủ 10 nhịp +60 thọ, lặp. Thiếu tiền: không trừ, không tiến độ, không nợ.
  tho_nguyen_ky_khe: {
    onPick: (ctx, api) => {
      const nv = ctx?.run?.nhanVat;
      const cost = nv ? stoneTierAmount(api, nv.canhGioi, 1, false) : null;
      if (fin(cost)) api.setFlag('g1_ky_khe_cost', cost);
    },
    tick: (ctx, years, api) => {
      if (api.debuffSuspended()) return;
      const periods = accrue(api, years, 'g1_ky_khe_years100');
      const nv = ctx?.run?.nhanVat;
      if (!nv || !fin(nv.linhThach)) return;
      for (let i = 0; i < periods; i++) {
        const cost = stoneTierAmount(api, nv.canhGioi, 1, false);
        if (!fin(cost) || cost < 0) return; // không quy đổi được bậc: nhịp này trơ, không trừ mù
        api.setFlag('g1_ky_khe_cost', cost);
        if (nv.linhThach < cost) return; // thiếu tiền: không trừ, không tính tiến độ, không nợ
        nv.linhThach -= cost;
        const paid = Math.max(0, Math.trunc(api.flag('g1_ky_khe_paid', 0))) + 1;
        if (paid >= 10) {
          api.setFlag('g1_ky_khe_paid', 0);
          api.applyEffects([{ tho_nguyen: 60 }]);
          api.log('【Thọ Nguyên Ký Khế】 Trả đủ 10 nhịp: thọ nguyên +60 năm, khế ước mới bắt đầu.');
        } else {
          api.setFlag('g1_ky_khe_paid', paid);
        }
      }
    },
    statusLine: (run) => {
      const paid = Math.max(0, getF(run, 'g1_ky_khe_paid', 0));
      const cost = getF(run, 'g1_ky_khe_cost', -1);
      return `Khế ước thọ: đã trả ${paid}/10 nhịp — nhịp tới trừ ${cost >= 0 ? `≈${cost} linh thạch` : '1 bậc linh thạch'} (thiếu tiền thì nhịp đó bỏ qua).`;
    },
  },
  // 91 Tâm Ma Hóa Kính — đạo tâm +5; patch thưởng sự kiện tâm ma ×0,6.
  // Patch hỏng: phần −40% tạm mất, +5 đạo tâm vẫn còn (không có debuff để gỡ).
  tam_ma_hoa_kinh: {
    stats: { dao_tam: 5 },
    patches: [heartDemonPatch(0.6, 'reward')],
  },
  // 92 Bế Quan Tích Thế — ngộ +6; 20 năm tu luyện thật → đột phá kế +5 điểm % một lần.
  be_quan_tich_the: {
    stats: { ngo_tinh: 6 },
    btDynamic: (api) => (readInt(api, 'g1_tich_the_armed', 0) ? 0.05 : 0),
    events: {
      cultivationGain: (ctx, payload, api) => {
        if (readInt(api, 'g1_tich_the_armed', 0)) return; // thế đã thành: không tích thêm
        const nam = api.run?.nam;
        if (!fin(nam)) return;
        const year = Math.trunc(nam);
        if (year <= Math.trunc(api.flag('g1_tich_the_last_year', -1000000))) return; // tối đa 1 thế/năm
        api.setFlag('g1_tich_the_last_year', year);
        const count = Math.min(20, Math.max(0, Math.trunc(api.flag('g1_tich_the_count', 0))) + 1);
        api.setFlag('g1_tich_the_count', count);
        if (count >= 20) {
          api.setFlag('g1_tich_the_armed', 1);
          api.log('【Bế Quan Tích Thế】 Thế đã thành: lần đột phá đại cảnh kế tiếp +5 điểm %.');
        }
      },
      breakthrough: (ctx, payload, api) => {
        if (!readInt(api, 'g1_tich_the_armed', 0)) return; // chưa đủ 20 thế: giữ tích lũy
        const realm = payload?.success ? realmAfterOf(api, payload) : targetRealmOf(api, payload);
        const key = btKey(api, realm, !!payload?.success);
        if (api.flag('g1_tich_the_last_key', -1) === key) return;
        api.setFlag('g1_tich_the_last_key', key);
        api.setFlag('g1_tich_the_armed', 0);
        api.setFlag('g1_tich_the_count', 0);
      },
    },
    statusLine: (run) => (getF(run, 'g1_tich_the_armed', 0)
      ? 'Thế đã thành: đột phá đại cảnh kế tiếp +5 điểm % (một lần).'
      : `Tích thế ${Math.max(0, getF(run, 'g1_tich_the_count', 0))}/20 — đủ 20 thế đột phá kế +5 điểm %.`),
  },
  // 93 Linh Lung Thất Khiếu — ngộ +3; thần thức +2 + cảnh giới đã đạt.
  linh_lung_that_khieu: {
    stats: { ngo_tinh: 3 },
    onPick: (ctx, api) => { api.setFlag('g1_that_khieu_realm', Math.max(0, Math.trunc(api.realm || 0))); },
    tick: (ctx, years, api) => { api.setFlag('g1_that_khieu_realm', Math.max(0, Math.trunc(api.realm || 0))); },
    events: {
      breakthrough: (ctx, payload, api) => {
        if (payload?.success) api.setFlag('g1_that_khieu_realm', Math.max(0, realmAfterOf(api, payload)));
      },
    },
    hooks: {
      statFactor: (input, api) => {
        if (input.stat !== 'than_thuc' || !fin(input.value)) return input.value;
        return input.value + 2 + Math.max(0, readInt(api, 'g1_that_khieu_realm', 0));
      },
    },
    statusLine: (run) => `Thần thức +${2 + Math.max(0, getF(run, 'g1_that_khieu_realm', 0))} (tăng theo đại cảnh giới), ngộ tính +3.`,
  },
  // 94 Huyết Thọ Đảo Ngược (đánh đổi) — hiến 5% thọ tối đa khi chọn,
  // hoàn 2% thọ tối đa cảnh mới mỗi cửa thành công tới khi đủ nợ.
  huyet_tho_dao_nguoc: {
    bt: 0.06,
    sheet: { spellPower: 0.12, bodyPower: 0.12 },
    onPick: (ctx, api) => {
      if (api.flag('g1_huyet_tho_done', 0)) return;
      api.setFlag('g1_huyet_tho_done', 1);
      const realm = Math.max(0, Math.trunc(api.realm || 0));
      let deduct = Math.round(maxLifeOf(realm) * 0.05);
      const nv = ctx?.run?.nhanVat;
      try {
        const ch = api.tt?.core?.['character/character'];
        const maxLife = ch?.maxLifespan?.(nv) ?? ch?.thoNguyenToiDa?.(nv);
        const remaining = fin(maxLife) && fin(nv?.tuoi) ? maxLife - nv.tuoi : null;
        if (fin(remaining)) deduct = Math.min(deduct, Math.max(0, Math.floor(remaining) - 1));
      } catch (e) { /* không đọc được thọ còn lại: hiến đủ 5% như lõi 5 cũ */ }
      deduct = Math.max(0, deduct);
      api.setFlag('g1_huyet_tho_paid', deduct);
      api.setFlag('g1_huyet_tho_debt', deduct);
      if (deduct > 0) api.applyEffects([{ tho_nguyen: -deduct }]);
      api.log(`【Huyết Thọ Đảo Ngược】 Hiến ${deduct} năm thọ nguyên, sẽ hoàn dần mỗi lần đột phá thành công.`);
    },
    events: {
      breakthrough: (ctx, payload, api) => {
        if (!payload?.success) return;
        const debt = Math.max(0, Math.trunc(api.flag('g1_huyet_tho_debt', 0)));
        if (debt <= 0) return;
        const realmAfter = realmAfterOf(api, payload);
        if (realmAfter <= Math.trunc(api.flag('g1_huyet_tho_last_realm', -1))) return;
        const refund = Math.min(debt, Math.round(maxLifeOf(realmAfter) * 0.02));
        if (refund <= 0) return;
        api.setFlag('g1_huyet_tho_last_realm', realmAfter);
        api.setFlag('g1_huyet_tho_debt', debt - refund);
        api.applyEffects([{ tho_nguyen: refund }]);
        api.log(`【Huyết Thọ Đảo Ngược】 Hoàn lại ${refund} năm thọ nguyên (còn ${debt - refund} năm chưa hoàn).`);
      },
    },
    statusLine: (run) => {
      const paid = Math.max(0, getF(run, 'g1_huyet_tho_paid', 0));
      const debt = Math.max(0, getF(run, 'g1_huyet_tho_debt', 0));
      return debt > 0
        ? `Đã hiến ${paid} năm thọ — còn ${debt} năm chưa hoàn.`
        : `Đã hiến ${paid} năm thọ — đã hoàn đủ.`;
    },
  },
  // 95 Vạn Mạch Triều Tông — kinh mạch +15%/+15%; combo Khai Thiên Mạch +1 lượt/tiểu cảnh.
  van_mach_trieu_tong: {
    meridians: { linhLuc: 0.15, linhLucToiDa: 0.15 },
    hooks: {
      extraMeridianSlots: (input, api) => {
        if (!fin(input.value)) return input.value;
        return input.value + (api.hasCore('khai_thien_mach') ? 1 : 0);
      },
    },
  },
  // 96 Tâm Ma Đồng Hành (đánh đổi) — ngộ +10, đột phá +4 điểm %;
  // giá tâm ma +5/đạo tâm −3 (debuff khai báo) + patch role debuff sự kiện ×1,2.
  // Patch giá hỏng: phần +20% tần suất tạm mất, giá tâm ma/đạo tâm vẫn áp
  // (engine chỉ gỡ debuff khi patch role reward hỏng — lõi này không có).
  tam_ma_dong_hanh: {
    stats: { ngo_tinh: 10 },
    bt: 0.04,
    debuff: { stats: { tam_ma: 5, dao_tam: -3 } },
    patches: [heartDemonPatch(1.2, 'debuff')],
  },
  // 97 Đạo Quả Sơ Thành — mỗi cửa thành công 1 quả (trần 5): đạo tâm +6,
  // linh lực +6%/quả; quả thứ 3 thọ +60 một lần.
  dao_qua_so_thanh: {
    events: {
      breakthrough: (ctx, payload, api) => {
        if (!payload?.success) return;
        const realmAfter = realmAfterOf(api, payload);
        if (realmAfter <= Math.trunc(api.flag('g1_dao_qua_last_realm', -1))) return;
        api.setFlag('g1_dao_qua_last_realm', realmAfter);
        const count = Math.min(5, Math.max(0, Math.trunc(api.flag('g1_dao_qua_count', 0))) + 1);
        api.setFlag('g1_dao_qua_count', count);
        if (count >= 3 && !api.flag('g1_dao_qua_tho_done', 0)) {
          api.setFlag('g1_dao_qua_tho_done', 1);
          api.applyEffects([{ tho_nguyen: 60 }]);
          api.log('【Đạo Quả Sơ Thành】 Quả thứ 3 kết thành: thọ nguyên +60 năm.');
        }
      },
    },
    hooks: {
      statFactor: (input, api) => {
        if (input.stat !== 'dao_tam' || !fin(input.value)) return input.value;
        return input.value + 6 * clamp(readInt(api, 'g1_dao_qua_count', 0), 0, 5);
      },
      meridians: (input, api) => {
        if (!input.value || !fin(input.value.linhLuc)) return input.value;
        const count = clamp(readInt(api, 'g1_dao_qua_count', 0), 0, 5);
        if (!count) return input.value;
        return { ...input.value, linhLuc: input.value.linhLuc * (1 + 0.06 * count) };
      },
    },
    statusLine: (run) => {
      const count = clamp(getF(run, 'g1_dao_qua_count', 0), 0, 5);
      return `Đạo quả ${count}/5 — đạo tâm +${6 * count}, linh lực kinh mạch +${6 * count}%.`;
    },
  },
  // 98 Vạn Niệm Quy Đạo (Kim Cương, CỘNG DỒN VÔ HẠN) — mỗi 5 năm +0,4%
  // pháp/thể, mỗi 5 niệm đạo tâm +1, không trần.
  van_niem_quy_dao: {
    tick: (ctx, years, api) => {
      const periods = accrue(api, years, 'g1_van_nien_years100');
      if (periods > 0) api.setFlag('g1_van_nien_stacks', Math.max(0, Math.trunc(api.flag('g1_van_nien_stacks', 0))) + periods);
    },
    hooks: {
      playerSheet: (input, api) => {
        if (!input.value) return input.value;
        const stacks = Math.max(0, readInt(api, 'g1_van_nien_stacks', 0));
        if (!stacks) return input.value;
        const mult = 1 + 0.004 * stacks;
        const out = { ...input.value };
        if (fin(out.spellPower)) out.spellPower *= mult;
        if (fin(out.bodyPower)) out.bodyPower *= mult;
        return out;
      },
      statFactor: (input, api) => {
        if (input.stat !== 'dao_tam' || !fin(input.value)) return input.value;
        return input.value + Math.floor(Math.max(0, readInt(api, 'g1_van_nien_stacks', 0)) / 5);
      },
    },
    statusLine: (run) => {
      const stacks = Math.max(0, getF(run, 'g1_van_nien_stacks', 0));
      const pct = (stacks * 0.4).toFixed(1).replace('.', ',').replace(',0', '');
      return `Vạn niệm: ${stacks} (không trần) — pháp/thể +${pct}%, đạo tâm +${Math.floor(stacks / 5)}.`;
    },
  },
  // 99 Bách Kiếp Bất Diệt Tâm (Kim Cương, CỘNG DỒN VÔ HẠN, đánh đổi) —
  // mỗi lần bại 1 kiếp ấn: đạo tâm +2, khí huyết +1%, đột phá +0,5 điểm %
  // (trần tổng +20 điểm % của engine); giá tâm ma +1 mỗi 3 ấn, không trần.
  bach_kiep_bat_diet_tam: {
    btDynamic: (api) => 0.005 * Math.max(0, readInt(api, 'g1_kiep_an_stacks', 0)),
    events: {
      breakthrough: (ctx, payload, api) => {
        if (payload?.success) return; // thành công không xóa ấn
        const target = targetRealmOf(api, payload);
        const key = btKey(api, target, false);
        if (api.flag('g1_kiep_an_last_key', -1) === key) return;
        api.setFlag('g1_kiep_an_last_key', key);
        const stacks = Math.max(0, Math.trunc(api.flag('g1_kiep_an_stacks', 0))) + 1;
        api.setFlag('g1_kiep_an_stacks', stacks);
        api.log(`【Bách Kiếp Bất Diệt Tâm】 Khắc kiếp ấn thứ ${stacks}: đạo tâm +${2 * stacks}, khí huyết +${stacks}%, tâm ma +${Math.floor(stacks / 3)}.`);
      },
    },
    hooks: {
      statFactor: (input, api) => {
        if (!fin(input.value)) return input.value;
        const stacks = Math.max(0, readInt(api, 'g1_kiep_an_stacks', 0));
        if (input.stat === 'dao_tam') return input.value + 2 * stacks;
        // Giá tùy biến: patch thưởng (nếu sau này có) hỏng thì engine gỡ giá.
        if (input.stat === 'tam_ma' && !api.debuffSuspended()) return input.value + Math.floor(stacks / 3);
        return input.value;
      },
      playerSheet: (input, api) => {
        if (!input.value || !fin(input.value.maxHp)) return input.value;
        const stacks = Math.max(0, readInt(api, 'g1_kiep_an_stacks', 0));
        if (!stacks) return input.value;
        return { ...input.value, maxHp: input.value.maxHp * (1 + 0.01 * stacks) };
      },
    },
    statusLine: (run) => {
      const stacks = Math.max(0, getF(run, 'g1_kiep_an_stacks', 0));
      const bt = (stacks * 0.5).toFixed(1).replace('.', ',').replace(',0', '');
      return `Kiếp ấn: ${stacks} (không trần) — đạo tâm +${2 * stacks}, khí huyết +${stacks}%, đột phá +${bt} điểm % (trần tổng +20), tâm ma +${Math.floor(stacks / 3)}.`;
    },
  },
  // 100 Cửu Khiếu Huyền Mạch — +1 lượt/tiểu cảnh; 15 năm mở 1 khiếu (trần 9):
  // linh khí +0,15/khiếu, ngộ +1/khiếu; mỗi cửa thành công thọ +4% tối đa cảnh mới.
  cuu_khieu_huyen_mach: {
    meridianSlots: 1,
    tick: (ctx, years, api) => {
      const periods = accrue(api, years, 'g1_huyen_khieu_years100', 15);
      if (periods > 0) {
        const count = Math.min(9, Math.max(0, Math.trunc(api.flag('g1_huyen_khieu_count', 0))) + periods);
        api.setFlag('g1_huyen_khieu_count', count);
      }
    },
    events: {
      breakthrough: (ctx, payload, api) => {
        if (!payload?.success) return;
        const realmAfter = realmAfterOf(api, payload);
        if (realmAfter <= Math.trunc(api.flag('g1_huyen_khieu_last_realm', -1))) return;
        const years = Math.round(maxLifeOf(realmAfter) * 0.04);
        if (years <= 0) return;
        api.setFlag('g1_huyen_khieu_last_realm', realmAfter);
        api.applyEffects([{ tho_nguyen: years }]);
        api.log(`【Cửu Khiếu Huyền Mạch】 Thọ nguyên +${years} năm.`);
      },
    },
    hooks: {
      spiritQi: (input, api) => {
        if (!fin(input.value)) return input.value;
        return input.value + 0.15 * clamp(readInt(api, 'g1_huyen_khieu_count', 0), 0, 9);
      },
      statFactor: (input, api) => {
        if (input.stat !== 'ngo_tinh' || !fin(input.value)) return input.value;
        return input.value + clamp(readInt(api, 'g1_huyen_khieu_count', 0), 0, 9);
      },
    },
    statusLine: (run) => {
      const count = clamp(getF(run, 'g1_huyen_khieu_count', 0), 0, 9);
      const qi = (count * 0.15).toFixed(2).replace('.', ',').replace(/0$/, '');
      return `Huyền khiếu ${count}/9 — linh khí nơi đứng +${qi} bậc, ngộ tính +${count}.`;
    },
  },
};
