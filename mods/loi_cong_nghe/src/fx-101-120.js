// Hiệu ứng lõi 101-120 — CHIẾN ĐẤU / PHÒNG THỦ / KHỐNG CHẾ / ĐỒNG HÀNH / BIẾN HÌNH.
// Số liệu: THIET-KE-THEM-100-LOI.md Nhóm 2, ĐÃ gồm cân bằng lại 2027-01-01.
// Contract: CONTRACT.md (fx khai báo thuần + hooks thuần + events + patches
// expect-hash game 0.3.7c, role 'reward'; lõi đánh đổi có patch thưởng hỏng
// thì engine gỡ fx.debuff, phần giá nằm trong patch tự mất theo patch).
// File tự chứa (không import fx-shared) để test tại build200/group101-120 và
// khi tích hợp vào pack/loi_cong_nghe/src/ chỉ cần copy nguyên file.
//
// Nguyên tắc stack trong trận (mẫu lõi 47/50): WeakMap khóa theo object trận s,
// không ghi save, trận mới tự sạch. Preview chỉ hiện hệ số hiện tại, không
// cộng/trừ/tiêu stack, không kích hoạt biến hình, không cấp khiên.
// "Đánh trúng" = đòn thật (preview falsy) và sát thương computeDamage trả về > 0.
// Flag bền dùng tên duy nhất tiền tố g2_ để statusLine (không có api/idx) quét
// được key loi_cong_nghe_c_<idx>_g2_... trong run.flags bất kể idx khi tích hợp.

const fin = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Expect-hash patchable-0.3.7c.json (đã đối chiếu trực tiếp khi code):
// computeDamage d68e8763 (s,a,b,power,he,body,skillId,preview,pierce)
// startStatusTurn 1e561984 (s,unit) · controlChance b2e02524 (source,target,skill,threshold)
// applyOpeningStatus 1b968488 (s,list) · beginPlayerTurn 1a48835c (s)
const P_COMPUTE = { path: 'core/combat/damage', name: 'computeDamage', expect: 'd68e8763', role: 'reward' };
const P_STATUS = { path: 'core/combat/damage', name: 'startStatusTurn', expect: '1e561984', role: 'reward' };
const P_CONTROL = { path: 'core/combat/damage', name: 'controlChance', expect: 'b2e02524', role: 'reward' };
const P_OPENING = { path: 'core/combat/setup', name: 'applyOpeningStatus', expect: '1b968488', role: 'reward' };
const P_BEGIN = { path: 'core/combat/turn', name: 'beginPlayerTurn', expect: '1a48835c', role: 'reward' };

// --- Trạng thái trong trận ---
const battleState = new WeakMap();
function bs(s) {
  let b = battleState.get(s);
  if (!b) {
    b = {
      stack101: 0, stack105: 0, stack116: 0,
      attackers107: new Set(), targets112: new Set(),
      open104: false, firstHiep104: null, turnSerial104: 0,
      open115: false, open120: false,
      shield109: { count: 0, lastHiep: null, lastSerial: -Infinity, serial: 0 },
      stage114: 0,
      ma119: { used: false, active: false, turnsLeft: 0, exhausted: false },
    };
    battleState.set(s, b);
  }
  return b;
}
const validBattle = (s) => !!(s && s.ta && typeof s.ta === 'object' && !s.pvp && !s.spectate && !s.ketThuc);
function hpRatio(s) {
  const ta = s?.ta;
  if (!ta || !fin(ta.khiHuyet) || !fin(ta.khiHuyetToiDa) || ta.khiHuyetToiDa <= 0) return null;
  return ta.khiHuyet / ta.khiHuyetToiDa;
}
// Khiên: cộng hoThuan, kẹp trần khiên 60% máu tối đa (mẫu lõi 47).
// hoThuan không phải số hữu hạn thì không bịa field, bỏ qua.
function grantShield(s, pct) {
  const ta = s.ta;
  if (!fin(ta.khiHuyetToiDa) || ta.khiHuyetToiDa <= 0 || !fin(ta.hoThuan)) return false;
  ta.hoThuan = Math.min(ta.khiHuyetToiDa * 0.60, ta.hoThuan + ta.khiHuyetToiDa * pct);
  return true;
}
// Hiến tế/trừ máu theo % máu tối đa, sàn 1 máu (không tự giết người chơi).
function sacrifice(s, pct) {
  const ta = s.ta;
  if (!fin(ta.khiHuyet) || !fin(ta.khiHuyetToiDa) || ta.khiHuyetToiDa <= 0 || ta.khiHuyet <= 1) return 0;
  const deduct = Math.min(ta.khiHuyet - 1, Math.round(ta.khiHuyetToiDa * pct));
  if (deduct > 0) ta.khiHuyet -= deduct;
  return Math.max(0, deduct);
}
function logBattle(s, msg) {
  if (Array.isArray(s?.nhatKy)) s.nhatKy.push(msg);
}
// statusLine không có api/idx: quét flag theo hậu tố duy nhất g2_...
function scanFlag(run, suffix) {
  const flags = run?.flags;
  if (!flags || typeof flags !== 'object') return 0;
  for (const [k, v] of Object.entries(flags)) {
    if (k.endsWith(`_${suffix}`) && fin(v)) return v;
  }
  return 0;
}
const fmtPct = (x) => {
  const t = (Math.round(x * 100) / 100).toString().replace('.', ',');
  return t;
};

// --- Factory patch computeDamage ---
// handler({s,a,b,preview,api,atk,def}) -> {factor, pierceAdd, after(dmg)}.
// atk = ngươi đánh kẻ khác, def = kẻ khác đánh ngươi. after chỉ chạy đòn thật.
function computePatch(handler) {
  return {
    ...P_COMPUTE,
    wrap: (orig, getApi, isOwned) => function (s, a, b, power, he, body, skillId, preview, pierce) {
      if (!isOwned() || !validBattle(s) || !a || !b || typeof a !== 'object' || typeof b !== 'object') {
        return orig.call(this, s, a, b, power, he, body, skillId, preview, pierce);
      }
      const out = handler({
        s, a, b, preview: !!preview, api: getApi(),
        atk: a === s.ta && b !== s.ta,
        def: b === s.ta && a !== s.ta,
      }) || {};
      let pierceOut = pierce;
      if (out.pierceAdd) pierceOut = Math.min(0.60, (fin(pierce) ? pierce : 0) + out.pierceAdd);
      let dmg = orig.call(this, s, a, b, power, he, body, skillId, preview, pierceOut);
      if (fin(dmg) && out.factor) dmg *= out.factor;
      if (!preview && fin(dmg) && out.after) out.after(dmg);
      return dmg;
    },
  };
}
// Cặp patch mở trận (mẫu lõi 47): applyOpeningStatus chạy gốc trước rồi cấp,
// beginPlayerTurn cấp trước rồi chạy gốc; apply tự chống cấp trùng bằng WeakMap.
function openingPatches(apply, onBeginTurn) {
  return [
    { ...P_OPENING,
      wrap: (orig, getApi, isOwned) => function (s, list) {
        const r = orig.call(this, s, list);
        if (isOwned() && validBattle(s)) apply(s, getApi());
        return r;
      } },
    { ...P_BEGIN,
      wrap: (orig, getApi, isOwned) => function (s) {
        if (isOwned() && validBattle(s)) {
          if (onBeginTurn) onBeginTurn(s, getApi());
          apply(s, getApi());
        }
        return orig.call(this, s);
      } },
  ];
}
// Patch startStatusTurn: chạy gốc trước (DoT/khống chế của game xử lý trước),
// rồi mới xét điều kiện của lõi khi unit là ngươi và ngươi còn sống.
function statusPatch(handler) {
  return {
    ...P_STATUS,
    wrap: (orig, getApi, isOwned) => function (s, unit) {
      const r = orig.call(this, s, unit);
      if (isOwned() && validBattle(s) && unit === s.ta && fin(s.ta.khiHuyet) && s.ta.khiHuyet > 0) {
        handler(s, getApi());
      }
      return r;
    },
  };
}

// --- Hook thuần dùng chung ---
// damage hook: chỉ nhân khi ngươi là attacker (input.attacker.ma === 'ta').
const damageHook = (factorFn) => (input, api) => (
  input.attacker?.ma === 'ta' && fin(input.value)
    ? Math.max(0, input.value * factorFn(api))
    : input.value
);
// enemySheet hook cho đồng minh: engine đã áp ally khai báo của mọi lõi trước
// hook; ở đây nhân hệ số TUYỆT ĐỐI của riêng lõi này (không khai báo ally kèm
// theo) để tổng % của lõi khớp đúng lines, không bị nhân chồng 1,06×1,06.
function allyHook(factorsFn) {
  return (input, api) => {
    if (!input.ally || !input.value || typeof input.value !== 'object') return input.value;
    const factors = factorsFn(api);
    const out = { ...input.value };
    for (const [k, f] of Object.entries(factors)) {
      if (fin(out[k])) out[k] = Math.max(k === 'maxHp' ? 1 : 0, out[k] * f);
    }
    return out;
  };
}
const isMark = (input) => typeof input.effect === 'string' && input.effect.startsWith('mark:');
// combatEnd: payload.result === 'win' là thắng (proven lõi 71); kết quả khác
// (thua/chạy) xử lý theo từng lõi; payload thiếu result thì không đụng flag.
function combatEndEvent(onWin, onNotWin) {
  return (ctx, payload, api) => {
    if (!payload || payload.result === undefined) return;
    if (payload.result === 'win') { if (onWin) onWin(api); }
    else if (onNotWin) onNotWin(api);
  };
}
const streakEvent = (key) => combatEndEvent(
  (api) => api.setFlag(key, Math.max(0, Math.trunc(api.flag(key, 0))) + 1),
  (api) => api.setFlag(key, 0),
);

// --- 114/119: ngưỡng biến hình ---
function stage114Threshold(s) {
  const r = hpRatio(s);
  if (r === null || s.ta.khiHuyet <= 0) return 0;
  return r <= 0.25 ? 2 : (r <= 0.50 ? 1 : 0);
}
function commit114(s) {
  const b = bs(s);
  const target = stage114Threshold(s);
  while (b.stage114 < target) {
    b.stage114 += 1;
    grantShield(s, b.stage114 === 1 ? 0.12 : 0.16);
    logBattle(s, b.stage114 === 1
      ? '【Huyết Nguyệt Hóa Hình】 Máu xuống dưới nửa, huyết nguyệt hóa hình giai đoạn 1: sát thương +14%, khiên dựng lên!'
      : '【Huyết Nguyệt Hóa Hình】 Máu cạn tới đáy, hóa hình giai đoạn 2: sát thương +24%, sát thương nhận −12%, khiên dựng thêm!');
  }
  return b.stage114;
}
function ma119Effective(s, api) {
  const st = bs(s).ma119;
  if (st.active) return true;
  if (st.used || api.debuffSuspended()) return false;
  const r = hpRatio(s);
  return r !== null && s.ta.khiHuyet > 0 && r <= 0.35;
}
function commit119(s, api) {
  const st = bs(s).ma119;
  if (st.used || st.active || api.debuffSuspended()) return st.active;
  const r = hpRatio(s);
  if (r === null || s.ta.khiHuyet <= 0 || r > 0.35) return false;
  st.used = true;
  st.active = true;
  st.turnsLeft = 3;
  logBattle(s, '【Thiên Ma Giải Thể】 Máu xuống ≤35%, thiên ma giải thể 3 lượt: sát thương +35%, sát thương nhận −20%, xuyên hộ thể +25 điểm %!');
  return true;
}

// 113: đếm lần bị khống chế theo object target của ngươi (controlChance không
// nhận s). combatStart tăng thế hệ để reset đếm mỗi trận kể cả khi object
// người chơi bị tái dùng qua nhiều trận.
const controlState = new WeakMap();
let controlGen = 0;

export const FX_101_120 = {
  // 101 Tích Thế Liên Hoàn (Đồng): +1 tầng/đòn trúng (tối đa 5), +1,6%/tầng;
  // bị đánh trúng mất 2 tầng. Hệ số tầng hiện tại áp cho đòn đang ra, rồi mới +1.
  tich_the_lien_hoan: {
    patches: [computePatch(({ s, preview, atk, def }) => {
      const b = bs(s);
      if (atk) {
        return {
          factor: 1 + 0.016 * b.stack101,
          after: (dmg) => { if (dmg > 0) b.stack101 = Math.min(5, b.stack101 + 1); },
        };
      }
      if (def) {
        return { after: (dmg) => { if (dmg > 0) b.stack101 = Math.max(0, b.stack101 - 2); } };
      }
      return {};
    })],
  },
  // 102 Nghịch Huyết Sơ Khởi (Đồng): máu ≤50% +5%, ≤30% +8% (không cộng dồn).
  nghich_huyet_so_khoi: {
    patches: [computePatch(({ s, atk }) => {
      if (!atk) return {};
      const r = hpRatio(s);
      if (r === null) return {};
      return { factor: r <= 0.30 ? 1.08 : (r <= 0.50 ? 1.05 : 1) };
    })],
  },
  // 103 Đồng Minh Tiếp Lửa (Đồng): đồng minh +6% pháp lực/sức thể, chuỗi thắng
  // ≥3 tổng +12%. Trơ khi không có đồng minh (enemySheet ally không chạy).
  dong_minh_tiep_lua: {
    hooks: {
      enemySheet: allyHook((api) => {
        const pct = api.readFlag('g2_tiep_lua_streak', 0) >= 3 ? 0.12 : 0.06;
        return { spellPower: 1 + pct, bodyPower: 1 + pct };
      }),
    },
    events: { combatEnd: streakEvent('g2_tiep_lua_streak') },
  },
  // 104 Huyết Tế Khai Trận (Đồng, đánh đổi): mở trận mất 4% máu tối đa, khiên
  // 16% máu tối đa, +8% sát thương 3 hiệp đầu. Giá nằm trong patch: bất kỳ
  // patch thưởng nào hỏng (debuffSuspended) thì không hiến tế/không cấp khiên/
  // không cửa sổ sát thương — không giữ giá oan, không thưởng nửa vời.
  huyet_te_khai_tran: {
    patches: [
      ...openingPatches((s, api) => {
        const b = bs(s);
        if (b.open104 || api.debuffSuspended()) return;
        b.open104 = true;
        if (b.firstHiep104 === null && fin(s.hiep)) b.firstHiep104 = s.hiep;
        sacrifice(s, 0.04);
        grantShield(s, 0.16);
      }, (s) => { bs(s).turnSerial104 += 1; }),
      computePatch(({ s, preview, atk, api }) => {
        if (!atk || api.debuffSuspended()) return {};
        const b = bs(s);
        if (!preview && b.firstHiep104 === null && fin(s.hiep)) b.firstHiep104 = s.hiep;
        const inWindow = fin(s.hiep) && fin(b.firstHiep104)
          ? (s.hiep - b.firstHiep104 < 3)
          : (fin(s.hiep) ? true : b.turnSerial104 <= 3);
        return inWindow ? { factor: 1.08 } : {};
      }),
    ],
  },
  // 105 Thủ Thế Phản Chấn (Đồng): bị đánh trúng +1 tầng (tối đa 4); đòn kế của
  // ngươi tiêu hết, +2,5%/tầng. Đòn hụt (sát thương 0) không tiêu tầng.
  thu_the_phan_chan: {
    patches: [computePatch(({ s, atk, def }) => {
      const b = bs(s);
      if (atk) {
        return {
          factor: 1 + 0.025 * b.stack105,
          after: (dmg) => { if (dmg > 0) b.stack105 = 0; },
        };
      }
      if (def) {
        return { after: (dmg) => { if (dmg > 0) b.stack105 = Math.min(4, b.stack105 + 1); } };
      }
      return {};
    })],
  },
  // 106 Dị Hiệu Song Ấn (Đồng): gắn hiệu ứng +6 điểm % (có Dị Hiệu Phụ Thể
  // thêm +4, tổng +10), hiệu ứng xấu vào ×0,90. Qua hook effectChance thay vì
  // effectOutAdd/effectInMult khai báo để bỏ qua mark:<ấn> và buff tự ban
  // (mẫu lõi 43/45); số liệu giữ nguyên thiết kế.
  di_hieu_song_an: {
    hooks: {
      effectChance: (input, api) => {
        if (!fin(input.value) || isMark(input)) return input.value;
        if (input.attacker?.ma === 'ta' && input.target?.ma !== 'ta') {
          return clamp(input.value + 0.06 + (api.hasCore('di_hieu_phu_the') ? 0.04 : 0), 0, 1);
        }
        if (input.target?.ma === 'ta' && input.attacker?.ma !== 'ta') {
          return clamp(input.value * 0.90, 0, 1);
        }
        return input.value;
      },
    },
  },
  // 107 Quần Hùng Áp Trận (Đồng): mỗi kẻ phân biệt đã đánh trúng ngươi từ kẻ
  // thứ hai: nhận −3%/gây +3%, tối đa 3 kẻ. Kẻ mới chỉ tính từ đòn sau đòn
  // đầu tiên của hắn (hệ số tính trước khi ghi nhận kẻ tấn công).
  quan_hung_ap_tran: {
    patches: [computePatch(({ s, a, atk, def }) => {
      const b = bs(s);
      const extra = clamp(b.attackers107.size - 1, 0, 3);
      if (atk) return { factor: 1 + 0.03 * extra };
      if (def) {
        return {
          factor: 1 - 0.03 * extra,
          after: (dmg) => { if (dmg > 0) b.attackers107.add(a); },
        };
      }
      return {};
    })],
  },
  // 108 Liên Thắng Dưỡng Kiếm (Bạc): +2%/trận thắng liên tiếp, tối đa +10%;
  // thua/chạy reset. Chuỗi tính từ khi lắp lõi.
  lien_thang_duong_kiem: {
    hooks: {
      damage: damageHook((api) => 1 + 0.02 * clamp(Math.trunc(api.readFlag('g2_lien_thang_streak', 0)), 0, 5)),
    },
    events: { combatEnd: streakEvent('g2_lien_thang_streak') },
    statusLine: (run) => {
      const n = Math.max(0, Math.trunc(scanFlag(run, 'g2_lien_thang_streak')));
      return `Chuỗi thắng hiện tại: ${n} trận (+${Math.min(n, 5) * 2}% sát thương, tối đa +10%).`;
    },
  },
  // 109 Hộ Thuẫn Tái Sinh (Bạc): đầu lượt ngươi, khiên = 0 và máu <70% thì
  // dựng khiên 8% máu tối đa; tối đa 2 lần/trận, cách nhau ít nhất 4 hiệp
  // (thiếu s.hiep thì đếm theo số lần startStatusTurn của ngươi).
  ho_thuan_tai_sinh: {
    patches: [statusPatch((s) => {
      const st = bs(s).shield109;
      st.serial += 1;
      const ta = s.ta;
      if (st.count >= 2 || !fin(ta.hoThuan) || ta.hoThuan > 0) return;
      const r = hpRatio(s);
      if (r === null || r >= 0.70) return;
      const cooled = fin(s.hiep) && fin(st.lastHiep)
        ? (s.hiep - st.lastHiep >= 4)
        : (st.lastHiep === null && st.serial - st.lastSerial >= 4);
      if (!cooled) return;
      if (grantShield(s, 0.08)) {
        st.count += 1;
        st.lastHiep = fin(s.hiep) ? s.hiep : null;
        st.lastSerial = st.serial;
        logBattle(s, '【Hộ Thuẫn Tái Sinh】 Khiên vỡ, máu thấp — hộ thuẫn tái sinh 8% máu tối đa!');
      }
    })],
  },
  // 110 Cuồng Huyết Đốt Mệnh (Bạc, đánh đổi): máu ≤60% sát thương +16% (patch
  // thưởng), gắn hiệu ứng +6 điểm % (hook, bỏ qua mark); giá máu tối đa −4%,
  // hồi phục nhận vào −8% (debuff, engine gỡ khi patch thưởng hỏng).
  cuong_huyet_dot_menh: {
    debuff: { sheet: { maxHp: -0.04 }, healIn: -0.08 },
    hooks: {
      effectChance: (input) => {
        if (!fin(input.value) || isMark(input)) return input.value;
        if (input.attacker?.ma === 'ta' && input.target?.ma !== 'ta') {
          return clamp(input.value + 0.06, 0, 1);
        }
        return input.value;
      },
    },
    patches: [computePatch(({ s, atk }) => {
      if (!atk) return {};
      const r = hpRatio(s);
      return r !== null && r <= 0.60 ? { factor: 1.16 } : {};
    })],
  },
  // 111 Linh Thú Hộ Chủ (Bạc): đồng minh máu +10%, pháp lực/sức thể +8%;
  // báo thù sau thua/chạy +10% pháp lực/sức thể tới khi thắng lại; combo
  // Dẫn Thú Quy Tâm/Vạn Thú Cộng Minh +5% cả ba chỉ số. Các % cộng điểm
  // phần trăm (tổng tuyệt đối), không nhân chồng. Trơ khi không đồng minh.
  linh_thu_ho_chu: {
    hooks: {
      enemySheet: allyHook((api) => {
        const combo = (api.hasCore('dan_thu_quy_tam') || api.hasCore('van_thu_cong_minh')) ? 0.05 : 0;
        const revenge = api.readFlag('g2_ho_chu_bao_thu', 0) > 0 ? 0.10 : 0;
        return {
          maxHp: 1 + 0.10 + combo,
          spellPower: 1 + 0.08 + revenge + combo,
          bodyPower: 1 + 0.08 + revenge + combo,
        };
      }),
    },
    events: {
      combatEnd: combatEndEvent(
        (api) => api.setFlag('g2_ho_chu_bao_thu', 0),
        (api) => api.setFlag('g2_ho_chu_bao_thu', 1),
      ),
    },
  },
  // 112 Trấn Áp Quần Hùng (Bạc): đòn đầu trúng mỗi kẻ phân biệt +15%, đòn lặp
  // +6%. Preview hiện đúng hệ số nhưng không ghi nhận mục tiêu.
  tran_ap_quan_hung: {
    patches: [computePatch(({ s, b: target, atk }) => {
      if (!atk) return {};
      const st = bs(s);
      return {
        factor: st.targets112.has(target) ? 1.06 : 1.15,
        after: (dmg) => { if (dmg > 0) st.targets112.add(target); },
      };
    })],
  },
  // 113 Tĩnh Tâm Phá Khống (Bạc): khống chế đầu mỗi trận ×0,25, sau ×0,7
  // (patch controlChance — return là tỉ lệ 0..1, mẫu lõi 12 trả 0 để miễn);
  // hiệu ứng xấu khác vào ×0,9 qua hook (loại trừ control để không nhân chồng
  // thành ×0,225/×0,63, loại trừ mark). Không miễn nhiễm tuyệt đối.
  tinh_tam_pha_khong: {
    hooks: {
      effectChance: (input) => {
        if (!fin(input.value) || isMark(input) || input.effect === 'control') return input.value;
        if (input.target?.ma === 'ta' && input.attacker?.ma !== 'ta') {
          return clamp(input.value * 0.90, 0, 1);
        }
        return input.value;
      },
    },
    patches: [
      { ...P_CONTROL,
        wrap: (orig, getApi, isOwned) => function (source, target, skill, threshold) {
          const v = orig.call(this, source, target, skill, threshold);
          // Unit người chơi không có field ma; đồng minh/địch đều có (lõi 12).
          if (!isOwned() || !target || typeof target !== 'object' || 'ma' in target || !fin(v)) return v;
          let st = controlState.get(target);
          if (!st || st.gen !== controlGen) { st = { gen: controlGen, count: 0 }; controlState.set(target, st); }
          const factor = st.count === 0 ? 0.25 : 0.7;
          st.count += 1;
          const scaled = v * factor;
          return v >= 0 && v <= 1 ? clamp(scaled, 0, 1) : scaled;
        } },
    ],
    events: { combatStart: () => { controlGen += 1; } },
  },
  // 114 Huyết Nguyệt Hóa Hình (Vàng): máu ≤50% giai đoạn 1 (+14% sát thương,
  // khiên 12%), ≤25% giai đoạn 2 (tổng +24%, nhận −12%, khiên thêm 16%).
  // Giữ dạng tới hết trận; mỗi giai đoạn 1 lần/trận; máu về 0 không kích hoạt.
  // Preview hiện hệ số của giai đoạn sẽ kích hoạt nhưng không cấp khiên.
  huyet_nguyet_hoa_hinh: {
    patches: [
      computePatch(({ s, preview, atk, def }) => {
        if (!atk && !def) return {};
        if (!preview) commit114(s);
        const stage = Math.max(bs(s).stage114, stage114Threshold(s));
        if (atk) return { factor: stage === 2 ? 1.24 : (stage === 1 ? 1.14 : 1) };
        return stage === 2 ? { factor: 0.88 } : {};
      }),
      statusPatch((s) => { commit114(s); }),
    ],
  },
  // 115 Huyết Khế Song Sinh (Vàng, đánh đổi): đồng minh +24% máu/pháp lực/sức
  // thể (ally khai báo), sát thương ngươi +12% (hook); giá máu tối đa −3%
  // (debuff) + mở mỗi trận mất 5% máu tối đa kể cả không đồng minh (patch mở
  // trận; patch hỏng thì hiến tế mất theo, engine gỡ debuff máu tối đa).
  huyet_khe_song_sinh: {
    ally: { maxHp: 0.24, spellPower: 0.24, bodyPower: 0.24 },
    debuff: { sheet: { maxHp: -0.03 } },
    hooks: { damage: damageHook(() => 1.12) },
    patches: openingPatches((s) => {
      const b = bs(s);
      if (b.open115) return;
      b.open115 = true;
      sacrifice(s, 0.05);
    }),
  },
  // 116 Vạn Kiếm Quy Tâm (Vàng): +1 tầng/đòn trúng (tối đa 10), +2%/tầng; bị
  // đánh trúng mất 3 tầng; đủ 10 tầng đòn kế tiêu hết tầng, +45% đòn đó
  // (thay hệ số tầng, đòn xả không cộng tầng mới). Preview ở 10 tầng hiện
  // +45% nhưng không tiêu tầng; đòn hụt (sát thương 0) không tiêu tầng.
  van_kiem_quy_tam: {
    patches: [computePatch(({ s, atk, def }) => {
      const b = bs(s);
      if (atk) {
        if (b.stack116 >= 10) {
          return { factor: 1.45, after: (dmg) => { if (dmg > 0) b.stack116 = 0; } };
        }
        return {
          factor: 1 + 0.02 * b.stack116,
          after: (dmg) => { if (dmg > 0) b.stack116 = Math.min(10, b.stack116 + 1); },
        };
      }
      if (def) {
        return { after: (dmg) => { if (dmg > 0) b.stack116 = Math.max(0, b.stack116 - 3); } };
      }
      return {};
    })],
  },
  // 117 Cô Độc Kiếm Khách (Vàng, đánh đổi): sát thương +24%, có lõi đồng minh
  // (Dẫn Thú Quy Tâm/Vạn Thú Cộng Minh/Chu Thiên Tinh Đấu Trận) còn +16%;
  // giá đồng minh −6% máu/pháp lực/sức thể, hồi phục nhận vào −8% (debuff;
  // lõi không có patch nên debuff không bị gỡ theo patch hỏng).
  co_doc_kiem_khach: {
    debuff: { ally: { maxHp: -0.06, spellPower: -0.06, bodyPower: -0.06 }, healIn: -0.08 },
    hooks: {
      damage: damageHook((api) => (
        api.hasCore('dan_thu_quy_tam') || api.hasCore('van_thu_cong_minh')
        || api.hasCore('chu_thien_tinh_dau_tran') ? 1.16 : 1.24
      )),
    },
  },
  // 118 Vạn Chiến Quy Tông (Kim Cương, cộng dồn vô hạn không trần): mỗi trận
  // thắng pháp lực/sức thể +0,15%, máu tối đa +0,05% vĩnh viễn; mỗi mốc 25
  // thắng sát thương +1% vĩnh viễn. Hook chỉ đọc flag thắng, không kẹp trần.
  van_chien_quy_tong: {
    hooks: {
      playerSheet: (input, api) => {
        if (!input.value || typeof input.value !== 'object') return input.value;
        const wins = Math.max(0, Math.trunc(api.readFlag('g2_van_chien_wins', 0)));
        if (!wins) return input.value;
        const out = { ...input.value };
        if (fin(out.spellPower)) out.spellPower *= 1 + 0.0015 * wins;
        if (fin(out.bodyPower)) out.bodyPower *= 1 + 0.0015 * wins;
        if (fin(out.maxHp)) out.maxHp = Math.max(1, out.maxHp * (1 + 0.0005 * wins));
        return out;
      },
      damage: damageHook((api) => 1 + 0.01 * Math.floor(Math.max(0, Math.trunc(api.readFlag('g2_van_chien_wins', 0))) / 25)),
    },
    events: {
      combatEnd: combatEndEvent((api) => {
        api.setFlag('g2_van_chien_wins', Math.max(0, Math.trunc(api.flag('g2_van_chien_wins', 0))) + 1);
      }, null),
    },
    statusLine: (run) => {
      const wins = Math.max(0, Math.trunc(scanFlag(run, 'g2_van_chien_wins')));
      return `Đã thắng ${wins} trận từ khi có lõi: pháp lực/sức thể +${fmtPct(wins * 0.15)}%, máu tối đa +${fmtPct(wins * 0.05)}%, sát thương mốc +${Math.floor(wins / 25)}% (không trần).`;
    },
  },
  // 119 Thiên Ma Giải Thể (Kim Cương, đánh đổi): máu ≤35% giải thể 3 lượt
  // ngươi (+35% sát thương, nhận −20%, xuyên hộ thể +25 điểm % kẹp tổng
  // pierce ≤0,60); đầu mỗi lượt trong dạng mất 1% máu tối đa (sàn 1 máu);
  // hết dạng kiệt sức −5% sát thương tới hết trận. 1 lần/trận, không hồi sinh.
  // Patch thưởng nào hỏng (debuffSuspended) thì không kích hoạt — không trả
  // giá máu/kiệt sức khi phần thưởng patch đã mất.
  thien_ma_giai_the: {
    patches: [
      computePatch(({ s, preview, atk, def, api }) => {
        if (!atk && !def) return {};
        if (!preview) commit119(s, api);
        const st = bs(s).ma119;
        if (ma119Effective(s, api)) {
          if (atk) return { factor: 1.35, pierceAdd: 0.25 };
          return { factor: 0.80 };
        }
        if (atk && st.exhausted) return { factor: 0.95 };
        return {};
      }),
      statusPatch((s, api) => {
        commit119(s, api);
        const st = bs(s).ma119;
        if (!st.active) return;
        if (st.turnsLeft <= 0) {
          st.active = false;
          st.exhausted = true;
          logBattle(s, '【Thiên Ma Giải Thể】 Hết dạng giải thể, kiệt sức: sát thương −5% tới hết trận.');
          return;
        }
        sacrifice(s, 0.01);
        st.turnsLeft -= 1;
      }),
    ],
  },
  // 120 Ảnh Vệ Song Hành (Kim Cương): đồng minh +20% máu/pháp lực/sức thể
  // (tổng +36% ở trận kế sau trận thắng), khiên nhận vào +20%; sau trận thắng
  // trận kế mở trận khiên 30% máu tối đa. Không tạo unit triệu hồi mới —
  // ảnh vệ là hộ vệ vô hình buff đồng minh hiện có + dựng khiên cho ngươi.
  anh_ve_song_hanh: {
    shieldIn: 0.20,
    hooks: {
      enemySheet: allyHook((api) => {
        const pct = 0.20 + (api.readFlag('g2_anh_ve_next', 0) > 0 ? 0.16 : 0);
        return { maxHp: 1 + pct, spellPower: 1 + pct, bodyPower: 1 + pct };
      }),
    },
    events: {
      combatEnd: combatEndEvent(
        (api) => api.setFlag('g2_anh_ve_next', 1),
        (api) => api.setFlag('g2_anh_ve_next', 0),
      ),
    },
    patches: openingPatches((s, api) => {
      const b = bs(s);
      if (b.open120) return;
      b.open120 = true;
      if (api.readFlag('g2_anh_ve_next', 0) > 0) grantShield(s, 0.30);
    }),
  },
};
