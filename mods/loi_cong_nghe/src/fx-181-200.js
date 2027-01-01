// Hiệu ứng 20 lõi MA TU 181–200 — Tu tiên nhưng tôi có Hextech.
// Contract: CONTRACT.md (fx khai báo thuần / debuff / hooks thuần / events /
// tick / patches expect-hash 0.3.7c, role reward hỏng thì engine gỡ debuff,
// giá tùy biến tự kiểm api.debuffSuspended()).
// Số liệu: THIET-KE-LOI-MA-TU.md sau cân bằng lại 2027-01-01.
// File tự chứa helper nhỏ (fin/clamp/MAX_LIFESPAN như fx-shared.js) để
// integrator copy thẳng vào pack/loi_cong_nghe/src/ không vỡ import.
// Flag riêng dùng key tiền tố g<so>_ để statusLine(run) quét theo hậu tố,
// không phụ thuộc idx cứng khi append vào CORES.
const fin = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const MAX_LIFESPAN = [70, 120, 280, 550, 1100, 2200]; // Phàm..Hóa Thần (fx-shared)

// Id 20 lõi ma tu — PHẢI khớp MA_CORE_IDS trong cores-fragment.js (test kiểm).
export const MA_CORE_IDS_181_200 = [
  'hop_hoan_so_nhap', 'luyen_hon_so_phap', 'thi_khi_duong_than', 'am_khi_tam_doc',
  'ma_niem_so_sinh', 'huyet_don_so_hoc', 'ma_dao_nhap_mon', 'thai_bo_doat_nguyen',
  'phe_hon_bo_than', 'luyen_thi_dong_thi', 'van_doc_am_khi', 'doan_truong_tan',
  'ma_niem_tham_chung', 'ma_cong_giai_the', 'hop_hoan_ma_kinh', 'luyen_hon_phien',
  'kim_thi_vuong', 'phe_hon_van_ma', 'hop_hoan_thai_bo_vo_tan', 'doat_xa_trung_sinh',
];

const warned = new Set();
function warn(api, msg) {
  if (warned.has(msg)) return;
  warned.add(msg);
  try { api.log(`【Tu tiên nhưng tôi có Hextech】 ${msg}`); } catch (e) { /* log không vỡ game */ }
}
// Ghi flag từ trong patch (api của patch không có ctx): khóa theo idx thật
// của lõi, cùng khóa api.setFlag dùng trong event/tick.
const flagKey = (api, key) => `loi_cong_nghe_c_${api.idx}_${key}`;
function writeFlag(api, run, key, v) {
  if (!run) return false;
  run.flags ??= {};
  run.flags[flagKey(api, key)] = Math.trunc(v);
  return true;
}
const runOf = (api) => { try { return api.tt?.state?.()?.run || null; } catch (e) { return null; } };
// statusLine(run) không có api/idx: quét flag theo hậu tố key duy nhất.
function scanFlag(run, suffix, d = 0) {
  const flags = run?.flags;
  if (!flags) return d;
  for (const k of Object.keys(flags)) {
    if (k.endsWith(`_${suffix}`) && fin(flags[k])) return flags[k];
  }
  return d;
}
const isAllyUnit = (u) => !!u && typeof u === 'object' && u.ma !== 'ta'
  && (u.ally === true || u.side === 'ta' || u.phe === 'ta');
const isEnemyUnit = (s, u) => !!u && typeof u === 'object' && u !== s?.ta
  && u.ma !== 'ta' && u.side !== 'ta' && u.phe !== 'ta' && u.ally !== true;
const poisoned = (u) => Array.isArray(u?.statuses)
  && u.statuses.some((st) => st && st.kind === 'poison' && (st.turns === undefined || st.turns > 0));

// Tốc độ trong trận: field unit chưa proven (sheet speed là điểm cộng ngoài
// trận). Áp lên field số đầu tiên nhận diện được, lưu gốc để khôi phục;
// không có field thì cảnh báo 1 lần thay vì lặng lẽ cắt phần tốc độ.
const SPEED_FIELDS = ['tocDo', 'speed', 'thanPhap'];
const speedStore = new WeakMap(); // unit -> {field, orig, mult}
function scaleSpeed(api, unit, mult, coreName) {
  if (!unit || typeof unit !== 'object') return false;
  const prev = speedStore.get(unit);
  if (prev) { // đã scale: đổi hệ số từ gốc, không nhân chồng
    unit[prev.field] = prev.orig * mult;
    prev.mult = mult;
    return true;
  }
  const field = SPEED_FIELDS.find((f) => fin(unit[f]) && unit[f] > 0);
  if (!field) {
    warn(api, `${coreName}: không nhận diện được field tốc độ của unit trong trận — phần tốc độ đang hoãn, cần verify trong game.`);
    return false;
  }
  speedStore.set(unit, { field, orig: unit[field], mult });
  unit[field] = unit[field] * mult;
  return true;
}
function restoreSpeed(unit) {
  const prev = unit && speedStore.get(unit);
  if (!prev) return;
  unit[prev.field] = prev.orig;
  speedStore.delete(unit);
}

// --- Song tu: tổng hệ số từ mọi lõi kẹp ≤ ×3 (thiết kế ma tu, câu hỏi 2) ---
// Thứ tự = thứ tự trong CORES (67, 156 của đợt trước, rồi 181/188/195/199).
// Mỗi wrapper ma tu chỉ nhân phần còn thiếu tới trần ×3 tính theo hệ số
// danh nghĩa của các lõi song tu đứng trước đang sở hữu, nên tổng áp thật
// = min(×3, tích mọi hệ số) kể cả khi chồng 67/156.
const SONG_TU_FACTORS = [
  ['am_duong_hoa_hop', 1.5], // 67 Bạc
  ['song_tu_nghich_menh', 2], // 156 Vàng (đợt 100 lõi)
  ['hop_hoan_so_nhap', 1.4], // 181
  ['thai_bo_doat_nguyen', 1.8], // 188
  ['hop_hoan_ma_kinh', 2.5], // 195
  ['hop_hoan_thai_bo_vo_tan', 3], // 199
];
function dualGainPatch(coreId, coreName) {
  const own = SONG_TU_FACTORS.find(([id]) => id === coreId)[1];
  return {
    path: 'core/character/dualCultivation', name: 'dualGain', expect: 'f28c7cad', role: 'reward',
    wrap: (orig, getApi, isOwned) => function (ctx) {
      const v = orig.call(this, ctx);
      if (!isOwned() || !fin(v)) return v;
      const api = getApi();
      let prior = 1;
      for (const [id, f] of SONG_TU_FACTORS) {
        if (id === coreId) break;
        if (api.hasCore(id)) prior *= f;
      }
      const m = Math.min(own, Math.max(1, 3 / prior));
      return v * m;
    },
  };
}
// Đếm năm song tu qua absorbCultivation (mẫu lõi 146/150): gain > 0 và
// mỗi năm tính tối đa 1 lần. onYear(ctx, api, years) chạy khi năm mới tính;
// years = tổng năm song tu đã tính (kể cả năm này).
function absorbYearPatch(key, onYear) {
  return {
    path: 'core/character/dualCultivation', name: 'absorbCultivation', expect: '873c000a', role: 'reward',
    wrap: (orig, getApi, isOwned) => function (ctx, gain) {
      const r = orig.call(this, ctx, gain);
      if (isOwned() && fin(gain) && gain > 0 && ctx?.run) {
        const api = getApi();
        const year = fin(ctx.run.nam) ? Math.trunc(ctx.run.nam) : 0;
        if (api.readFlag(`${key}_last_year`, -1000000) !== year) {
          writeFlag(api, ctx.run, `${key}_last_year`, year);
          const years = Math.max(0, Math.trunc(api.readFlag(`${key}_years`, 0))) + 1;
          writeFlag(api, ctx.run, `${key}_years`, years);
          onYear(ctx, api, years, year);
        }
      }
      return r;
    },
  };
}
// statFactor động: deltaMap(api) -> {stat: delta}. Thuần, chỉ đọc flag.
const statHook = (deltaMap) => (input, api) => {
  if (!fin(input.value)) return input.value;
  const d = deltaMap(api)?.[input.stat];
  return fin(d) ? input.value + d : input.value;
};
// Chính đạo truy sát: trọng số sự kiện địch nguy hiểm (mẫu lõi 80 weightFor).
function truySatPatch(mult) {
  return {
    path: 'core/encounter/director', name: 'weightFor', expect: '6bb7d436', role: 'debuff',
    wrap: (orig, getApi, isOwned) => function (ctx, def, slotId) {
      const v = orig.call(this, ctx, def, slotId);
      if (!isOwned() || !fin(v)) return v;
      if (getApi().debuffSuspended()) return v; // patch thưởng hỏng: gỡ cả truy sát
      const nature = def?.tinh_chat || def?.nature || def?.tags?.tinh_chat || def?.tags?.nature;
      return ['nguy_hiem', 'danger'].includes(nature) ? v * mult : v;
    },
  };
}

// --- Trạng thái trong trận (WeakMap theo object trận, mẫu lõi 47/50) ---
const battleState = new WeakMap();
const bsOf = (s) => {
  let b = battleState.get(s);
  if (!b) { b = {}; battleState.set(s, b); }
  return b;
};
const hpRatio = (s) => (s?.ta && fin(s.ta.khiHuyet) && fin(s.ta.khiHuyetToiDa) && s.ta.khiHuyetToiDa > 0
  ? s.ta.khiHuyet / s.ta.khiHuyetToiDa : null);
const hiepOf = (s) => (fin(s?.hiep) ? s.hiep : 0);

// Bùng nổ máu thấp 186/194: kích hoạt 1 lần/trận, cửa sổ lượt theo s.hiep.
function burstPatches(cfg) {
  const { key, threshold, turns, dmgMult, speedMult, coreName, onTrigger, onExpire } = cfg;
  const maybeTrigger = (s, api, isOwned) => {
    if (!isOwned() || !s?.ta || s.pvp || s.spectate || s.ketThuc) return;
    const bs = bsOf(s);
    const st = bs[key] || (bs[key] = { used: false, until: -1, expired: false });
    const ratio = hpRatio(s);
    if (!st.used && ratio !== null && ratio > 0 && ratio < threshold) {
      st.used = true;
      st.until = hiepOf(s) + turns - 1;
      scaleSpeed(api, s.ta, speedMult, coreName);
      if (Array.isArray(s.nhatKy)) s.nhatKy.push(`【${coreName}】 Máu xuống dưới ${Math.round(threshold * 100)}%: sát thương +${Math.round((dmgMult - 1) * 100)}%, tốc độ +${Math.round((speedMult - 1) * 100)}% trong ${turns} lượt!`);
      onTrigger?.(s, api);
    }
    if (st.used && !st.expired && hiepOf(s) > st.until) {
      st.expired = true;
      restoreSpeed(s.ta);
      onExpire?.(s, api);
    }
  };
  return [
    { path: 'core/combat/turn', name: 'beginPlayerTurn', expect: '1a48835c', role: 'reward',
      wrap: (orig, getApi, isOwned) => function (s) {
        maybeTrigger(s, getApi(), isOwned);
        return orig.call(this, s);
      } },
    { path: 'core/combat/damage', name: 'computeDamage', expect: 'd68e8763', role: 'reward',
      wrap: (orig, getApi, isOwned) => function (s, a, b, power, he, body, skillId, preview, pierce) {
        maybeTrigger(s, getApi(), isOwned);
        let dmg = orig.call(this, s, a, b, power, he, body, skillId, preview, pierce);
        const st = s && battleState.get(s)?.[key];
        if (isOwned() && st?.used && !st.expired && hiepOf(s) <= st.until
          && a === s.ta && fin(dmg) && dmg > 0) dmg *= dmgMult;
        return dmg;
      } },
  ];
}

export const FX_181_200 = {
  // 181 Hợp Hoan Sơ Nhập (đánh đổi: đạo tâm tích lũy theo năm song tu,
  // patch thưởng hỏng thì api.debuffSuspended gỡ phần giá động)
  hop_hoan_so_nhap: {
    hooks: {
      statFactor: statHook((api) => (api.debuffSuspended() ? {}
        : { dao_tam: -Math.min(3, Math.floor(Math.max(0, api.readFlag('g181_years', 0)) / 5)) })),
    },
    patches: [dualGainPatch('hop_hoan_so_nhap', 'Hợp Hoan Sơ Nhập'), absorbYearPatch('g181', () => {})],
    statusLine: (run) => {
      const y = scanFlag(run, 'g181_years', 0);
      return `Năm song tu đã tính: ${y} — đạo tâm −${Math.min(3, Math.floor(y / 5))}/3.`;
    },
  },
  // 182 Luyện Hồn Sơ Pháp (hồi máu/tu vi ghi thẳng field nhân vật có guard;
  // field khiHuyet/tuVi của nhanVat cần verify trong game — xem report)
  luyen_hon_so_phap: {
    events: {
      combatEnd: (ctx, payload, api) => {
        if (payload?.result !== 'win') return;
        const run = ctx?.run;
        const nv = run?.nhanVat;
        if (!run || !nv) return;
        const win = Math.floor((fin(run.nam) ? run.nam : 0) / 5);
        const used = api.flag('g182_win', -1) === win ? api.flag('g182_used', 0) : 0;
        if (used >= 3 || api.random() >= 0.25) return;
        api.setFlag('g182_win', win);
        api.setFlag('g182_used', used + 1);
        let healed = 0;
        if (fin(nv.khiHuyet) && fin(nv.khiHuyetToiDa) && nv.khiHuyetToiDa > 0) {
          healed = Math.min(nv.khiHuyetToiDa - nv.khiHuyet, Math.round(nv.khiHuyetToiDa * 0.04));
          if (healed > 0) nv.khiHuyet += healed;
        } else {
          warn(api, 'Luyện Hồn Sơ Pháp: không đọc được máu nhân vật ngoài trận (khiHuyet/khiHuyetToiDa) — phần hồi máu đang hoãn, cần verify trong game.');
        }
        // Tu vi nhỏ = 1% tu vi tiểu cảnh = 0,2 × dualGain gốc (5%/lần song tu).
        let tuVi = 0;
        try {
          const dual = api.tt?.core?.['character/dualCultivation'];
          const base = dual?.dualGain?.(ctx);
          if (fin(base) && base > 0 && fin(nv.tuVi)) {
            tuVi = base * 0.2;
            nv.tuVi += tuVi;
          }
        } catch (e) { /* rơi xuống warn dưới */ }
        if (!(tuVi > 0)) {
          warn(api, 'Luyện Hồn Sơ Pháp: không cộng được tu vi hút hồn (dualGain/tuVi) — phần tu vi đang hoãn, cần verify trong game.');
        }
        api.log(`【Luyện Hồn Sơ Pháp】 Hút mảnh hồn địch: hồi ${Math.max(0, Math.round(healed))} máu${tuVi > 0 ? `, +${Math.round(tuVi)} tu vi` : ''} (${used + 1}/3 lần trong 5 năm).`);
      },
    },
    statusLine: (run) => {
      const win = Math.floor((fin(run?.nam) ? run.nam : 0) / 5);
      const used = scanFlag(run, 'g182_win', -1) === win ? scanFlag(run, 'g182_used', 0) : 0;
      return `Hút hồn đã dùng ${used}/3 lần trong 5 năm này.`;
    },
  },
  // 183 Thi Khí Dưỡng Thân (đánh đổi khai báo thuần)
  thi_khi_duong_than: {
    sheet: { maxHp: 0.08 },
    effectInMult: 0.9,
    debuff: { healIn: -0.05 },
  },
  // 184 Ám Khí Tẩm Độc (đọc trạng thái poison trên target.statuses)
  am_khi_tam_doc: {
    hooks: {
      effectChance: (input) => {
        if (!fin(input.value)) return input.value;
        if (input.effect === 'poison' && input.attacker?.ma === 'ta' && input.target?.ma !== 'ta') {
          return clamp(Math.min(0.85, input.value + 0.06), 0, 1);
        }
        return input.value;
      },
      damage: (input) => (input.attacker?.ma === 'ta' && fin(input.value) && poisoned(input.target)
        ? Math.max(0, input.value * 1.05) : input.value),
    },
  },
  // 185 Ma Niệm Sơ Sinh (đánh đổi khai báo thuần)
  ma_niem_so_sinh: {
    stats: { ngo_tinh: 5 },
    debuff: { stats: { tam_ma: 2 } },
  },
  // 186 Huyết Độn Sơ Học
  huyet_don_so_hoc: {
    patches: burstPatches({
      key: 'b186', threshold: 0.30, turns: 2, dmgMult: 1.10, speedMult: 1.25,
      coreName: 'Huyết Độn Sơ Học',
    }),
  },
  // 187 Ma Đạo Nhập Môn (combo: đếm lõi ma tu khác qua api.hasCore)
  ma_dao_nhap_mon: {
    hooks: {
      damage: (input, api) => {
        if (input.attacker?.ma !== 'ta' || !fin(input.value)) return input.value;
        let others = 0;
        for (const id of MA_CORE_IDS_181_200) {
          if (id !== 'ma_dao_nhap_mon' && api.hasCore(id)) others++;
        }
        return Math.max(0, input.value * (1.05 + Math.min(5, others) * 0.01));
      },
    },
  },
  // 188 Thải Bổ Đoạt Nguyên (đánh đổi: khí vận khai báo + tâm ma tích lũy)
  thai_bo_doat_nguyen: {
    debuff: { stats: { khi_van: -3 } },
    hooks: {
      statFactor: statHook((api) => (api.debuffSuspended() ? {}
        : { tam_ma: Math.min(5, Math.floor(Math.max(0, api.readFlag('g188_years', 0)) / 10)) })),
    },
    patches: [dualGainPatch('thai_bo_doat_nguyen', 'Thải Bổ Đoạt Nguyên'), absorbYearPatch('g188', () => {})],
    statusLine: (run) => {
      const y = scanFlag(run, 'g188_years', 0);
      return `Năm thải bổ đã tính: ${y} — tâm ma +${Math.min(5, Math.floor(y / 10))}/5.`;
    },
  },
  // 189 Phệ Hồn Bổ Thần (thần thức tích lũy, tick 5 năm mất một nửa)
  phe_hon_bo_than: {
    hooks: {
      statFactor: statHook((api) => ({
        than_thuc: clamp(Math.trunc(api.readFlag('g189_stacks', 0)), 0, 10),
      })),
    },
    events: {
      combatEnd: (ctx, payload, api) => {
        if (payload?.result !== 'win') return;
        const stacks = clamp(Math.trunc(api.flag('g189_stacks', 0)), 0, 10);
        if (stacks < 10) api.setFlag('g189_stacks', stacks + 1);
      },
    },
    tick: (ctx, years, api) => {
      const yrs = fin(years) && years > 0 ? years : 5;
      let acc = api.flag('g189_years100', 0) + Math.round(yrs * 100);
      const periods = Math.floor(acc / 500);
      acc -= periods * 500;
      api.setFlag('g189_years100', acc);
      let stacks = clamp(Math.trunc(api.flag('g189_stacks', 0)), 0, 10);
      for (let i = 0; i < periods && stacks > 0; i++) stacks = Math.ceil(stacks / 2);
      api.setFlag('g189_stacks', stacks);
    },
    statusLine: (run) => `Thần thức tích lũy: +${clamp(scanFlag(run, 'g189_stacks', 0), 0, 10)}/10 (mỗi 5 năm mất một nửa).`,
  },
  // 190 Luyện Thi Đồng Thi (buff đồng minh; giá hồi phục đồng minh qua hook)
  luyen_thi_dong_thi: {
    ally: { maxHp: 0.12, spellPower: 0.06 },
    hooks: {
      healAmount: (input, api) => (fin(input.value) && isAllyUnit(input.target) && !api.debuffSuspended()
        ? Math.max(0, input.value * 0.92) : input.value),
    },
  },
  // 191 Vạn Độc Ám Khí (độc DoT +30% quy đổi +8% sát thương trực tiếp lên
  // mục tiêu trúng độc theo đường dự phòng của thiết kế; chậm 10% qua field
  // tốc độ unit, khôi phục khi hết độc)
  van_doc_am_khi: {
    hooks: {
      effectChance: (input) => {
        if (!fin(input.value)) return input.value;
        if (input.effect === 'poison' && input.attacker?.ma === 'ta' && input.target?.ma !== 'ta') {
          return clamp(Math.min(0.85, input.value + 0.10), 0, 1);
        }
        return input.value;
      },
      damage: (input) => (input.attacker?.ma === 'ta' && fin(input.value) && poisoned(input.target)
        ? Math.max(0, input.value * 1.08) : input.value),
    },
    patches: [
      { path: 'core/combat/damage', name: 'startStatusTurn', expect: '1e561984', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (s, unit) {
          const ended = orig.call(this, s, unit);
          if (isOwned() && s && isEnemyUnit(s, unit)) {
            if (poisoned(unit)) scaleSpeed(getApi(), unit, 0.9, 'Vạn Độc Ám Khí');
            else restoreSpeed(unit);
          }
          return ended;
        } },
    ],
  },
  // 192 Đoạn Trường Tán (đánh đổi: khí vận khai báo + truy sát patch debuff;
  // luyện đan +6 điểm % mọi mẻ luyện đan vì game chưa phân loại đan độc)
  doan_truong_tan: {
    craft: { professions: ['luyen_dan'], successAdd: 0.06 },
    price: { sell: 0.12, filter: (input, api) => api.item(input.item?.id || input.item)?.loai === 'dan_duoc' },
    debuff: { stats: { khi_van: -3 } },
    patches: [truySatPatch(1.1)],
  },
  // 193 Ma Niệm Thâm Chủng (đánh đổi: đạo tâm khai báo + tần suất tâm ma
  // patch role debuff — patch hỏng mất phần giá tần suất, thưởng giữ)
  ma_niem_tham_chung: {
    bt: 0.04,
    debuff: { stats: { dao_tam: -2 } },
    patches: [
      { path: 'core/progress/heartDemon', name: 'heartDemonEventChance', expect: '91ba1983', role: 'debuff',
        wrap: (orig, getApi, isOwned) => function (ctx, years) {
          const v = orig.call(this, ctx, years);
          return isOwned() && fin(v) && v >= 0 ? v * 1.2 : v;
        } },
    ],
  },
  // 194 Thiên Ma Giải Thể (id ma_cong_giai_the; giá máu trừ khi giải thể
  // tan trong trận hoặc hết trận, giá thọ trừ ở combatEnd, trần −10/kiếp)
  ma_cong_giai_the: {
    patches: burstPatches({
      key: 'b194', threshold: 0.40, turns: 3, dmgMult: 1.35, speedMult: 1.20,
      coreName: 'Thiên Ma Giải Thể',
      onTrigger: (s, api) => {
        const run = runOf(api);
        writeFlag(api, run, 'g194_hp_pending', 1);
        writeFlag(api, run, 'g194_tho_pending', 1);
      },
      onExpire: (s, api) => {
        const ta = s.ta;
        if (fin(ta.khiHuyet) && fin(ta.khiHuyetToiDa) && ta.khiHuyetToiDa > 0) {
          ta.khiHuyet = Math.max(1, ta.khiHuyet - Math.round(ta.khiHuyetToiDa * 0.08));
        }
        writeFlag(api, runOf(api), 'g194_hp_pending', 0);
        if (Array.isArray(s.nhatKy)) s.nhatKy.push('【Thiên Ma Giải Thể】 Giải thể tan, khí huyết hao 8% máu tối đa.');
      },
    }),
    events: {
      combatEnd: (ctx, payload, api) => {
        const nv = ctx?.run?.nhanVat;
        if (api.flag('g194_hp_pending', 0) === 1) {
          api.setFlag('g194_hp_pending', 0);
          if (nv && fin(nv.khiHuyet) && fin(nv.khiHuyetToiDa) && nv.khiHuyetToiDa > 0) {
            nv.khiHuyet = Math.max(1, nv.khiHuyet - Math.round(nv.khiHuyetToiDa * 0.08));
          } else {
            warn(api, 'Thiên Ma Giải Thể: trận kết thúc trước khi giải thể tan và không đọc được máu nhân vật ngoài trận — phần giá máu lần này chưa trừ được, cần verify trong game.');
          }
        }
        if (api.flag('g194_tho_pending', 0) === 1) {
          api.setFlag('g194_tho_pending', 0);
          const used = Math.max(0, Math.trunc(api.flag('g194_tho_used', 0)));
          if (used < 10) {
            api.setFlag('g194_tho_used', used + 1);
            api.applyEffects([{ tho_nguyen: -1 }]);
            api.log(`【Thiên Ma Giải Thể】 Đốt 1 năm thọ nguyên (${used + 1}/10 năm cả kiếp).`);
          }
        }
      },
    },
    statusLine: (run) => `Thọ đã đốt do giải thể: ${scanFlag(run, 'g194_tho_used', 0)}/10 năm.`,
  },
  // 195 Hợp Hoan Ma Kinh (đánh đổi: đạo tâm khai báo + truy sát; ngộ tạm
  // theo năm song tu, mất khi 5 năm không song tu — tick kiểm)
  hop_hoan_ma_kinh: {
    debuff: { stats: { dao_tam: -4 } },
    hooks: {
      statFactor: statHook((api) => ({
        ngo_tinh: clamp(Math.trunc(api.readFlag('g195_stack', 0)), 0, 6),
      })),
    },
    patches: [
      dualGainPatch('hop_hoan_ma_kinh', 'Hợp Hoan Ma Kinh'),
      absorbYearPatch('g195', (ctx, api) => {
        const stack = clamp(Math.trunc(api.readFlag('g195_stack', 0)), 0, 6);
        writeFlag(api, ctx.run, 'g195_stack', Math.min(6, stack + 1));
      }),
      truySatPatch(1.15),
    ],
    tick: (ctx, years, api) => {
      const run = ctx?.run;
      if (!run) return;
      const last = api.flag('g195_last_year', -1000000);
      const now = fin(run.nam) ? run.nam : 0;
      if (now - last >= 5 && api.flag('g195_stack', 0) > 0) api.setFlag('g195_stack', 0);
    },
    statusLine: (run) => `Ngộ tạm từ song tu: +${clamp(scanFlag(run, 'g195_stack', 0), 0, 6)}/6.`,
  },
  // 196 Luyện Hồn Phiên (tích hồn, mở trận tốn 5 hồn, địch −10% sát thương
  // 2 lượt đầu; tiêu hồn ghi flag qua tt.state vì patch không có ctx)
  luyen_hon_phien: {
    events: {
      combatEnd: (ctx, payload, api) => {
        if (payload?.result !== 'win') return;
        const souls = clamp(Math.trunc(api.flag('g196_souls', 0)), 0, 20);
        if (souls < 20) api.setFlag('g196_souls', souls + 1);
      },
    },
    patches: [
      { path: 'core/combat/setup', name: 'applyOpeningStatus', expect: '1b968488', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (s, list) {
          const r = orig.call(this, s, list);
          openSoulBanner(s, getApi, isOwned);
          return r;
        } },
      { path: 'core/combat/turn', name: 'beginPlayerTurn', expect: '1a48835c', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (s) {
          openSoulBanner(s, getApi, isOwned);
          return orig.call(this, s);
        } },
      { path: 'core/combat/damage', name: 'computeDamage', expect: 'd68e8763', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (s, a, b, power, he, body, skillId, preview, pierce) {
          let dmg = orig.call(this, s, a, b, power, he, body, skillId, preview, pierce);
          const until = s && battleState.get(s)?.b196_until;
          if (isOwned() && fin(until) && hiepOf(s) <= until && isEnemyUnit(s, a)
            && fin(dmg) && dmg > 0) dmg *= 0.9;
          return dmg;
        } },
    ],
    statusLine: (run) => `Hồn tích lũy: ${clamp(scanFlag(run, 'g196_souls', 0), 0, 20)}/20 (từ 10 hồn mở trận tốn 5 hồn).`,
  },
  // 197 Kim Thi Vương (buff đồng minh + kháng khống chế; giá máu khai báo
  // + đồng minh không hồi từ ngươi qua hook, tự gỡ khi patch thưởng hỏng —
  // lõi này không patch nên giá luôn áp như thẻ)
  kim_thi_vuong: {
    ally: { maxHp: 0.20, spellPower: 0.12 },
    debuff: { sheet: { maxHp: -0.08 } },
    hooks: {
      effectChance: (input) => (input.effect === 'control' && isAllyUnit(input.target) && fin(input.value)
        ? clamp(input.value * 0.5, 0, 1) : input.value),
      healAmount: (input, api) => (fin(input.value) && input.attacker?.ma === 'ta'
        && isAllyUnit(input.target) && !api.debuffSuspended() ? 0 : input.value),
    },
  },
  // 198 Phệ Hồn Vạn Ma — KIM CƯƠNG CỘNG DỒN VÔ HẠN: +0,1% sát thương/trận
  // thắng không trần; tâm ma +1/200 hồn (giá động, không patch)
  phe_hon_van_ma: {
    hooks: {
      damage: (input, api) => {
        if (input.attacker?.ma !== 'ta' || !fin(input.value)) return input.value;
        const wins = Math.max(0, Math.trunc(api.readFlag('g198_wins', 0)));
        return Math.max(0, input.value * (1 + wins * 0.001));
      },
      statFactor: statHook((api) => (api.debuffSuspended() ? {}
        : { tam_ma: Math.floor(Math.max(0, api.readFlag('g198_wins', 0)) / 200) })),
    },
    events: {
      combatEnd: (ctx, payload, api) => {
        if (payload?.result !== 'win') return; // flee/thua không tính
        api.setFlag('g198_wins', Math.max(0, Math.trunc(api.flag('g198_wins', 0))) + 1);
      },
    },
    statusLine: (run) => {
      const wins = Math.max(0, scanFlag(run, 'g198_wins', 0));
      return `Hồn đã phệ: ${wins} — sát thương +${(wins * 0.1).toFixed(1)}% vĩnh viễn (không trần), tâm ma +${Math.floor(wins / 200)}.`;
    },
  },
  // 199 Hợp Hoan Thải Bổ Vô Tận — KIM CƯƠNG CỘNG DỒN VÔ HẠN: ngộ +0,2/năm
  // song tu không trần; giá khí vận khai báo + tâm ma/đạo tâm mỗi 20 năm
  hop_hoan_thai_bo_vo_tan: {
    debuff: { stats: { khi_van: -3 } },
    hooks: {
      statFactor: statHook((api) => {
        const years = Math.max(0, api.readFlag('g199_years', 0));
        const out = { ngo_tinh: years * 0.2 };
        if (!api.debuffSuspended()) {
          out.tam_ma = Math.floor(years / 20);
          out.dao_tam = -Math.floor(years / 20);
        }
        return out;
      }),
    },
    patches: [dualGainPatch('hop_hoan_thai_bo_vo_tan', 'Hợp Hoan Thải Bổ Vô Tận'), absorbYearPatch('g199', () => {})],
    statusLine: (run) => {
      const y = Math.max(0, scanFlag(run, 'g199_years', 0));
      return `Năm thải bổ: ${y} — ngộ tính +${(y * 0.2).toFixed(1)} vĩnh viễn (không trần), tâm ma +${Math.floor(y / 20)}, đạo tâm −${Math.floor(y / 20)}.`;
    },
  },
  // 200 Đoạt Xá Trùng Sinh (1 lần/kiếp; giá chỉ áp SAU đoạt xá; loại trừ
  // Bất Tử Chi Khu/Niết Bàn Nhất Mệnh qua EXCLUDE_PAIRS_181_200)
  doat_xa_trung_sinh: {
    hooks: {
      damage: (input, api) => (input.attacker?.ma === 'ta' && fin(input.value)
        && api.readFlag('g200_reborn', 0) === 1
        ? Math.max(0, input.value * 1.15) : input.value),
      statFactor: statHook((api) => {
        if (api.readFlag('g200_reborn', 0) !== 1) return {};
        const out = { ngo_tinh: 5 };
        if (!api.debuffSuspended()) {
          out.dao_tam = -4;
          out.tam_ma = 5;
          out.khi_van = -3;
        }
        return out;
      }),
    },
    patches: [
      { path: 'core/combat/damage', name: 'settleFallen', expect: 'b7a29e9a', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (s) {
          try {
            const api = getApi();
            if (isOwned() && s?.ta && !s.pvp && !s.spectate && !s.ketThuc
              && api.readFlag('g200_used', 0) !== 1
              && !api.hasCore('niet_ban_nhat_menh')) { // nhường Niết Bàn dùng trước
              const ta = s.ta;
              const maxHp = ta.khiHuyetToiDa;
              if (fin(ta.khiHuyet) && ta.khiHuyet <= 0 && fin(maxHp) && maxHp > 0) {
                const endureReady = !ta.endureUsed && Array.isArray(ta.statuses)
                  && ta.statuses.some((st) => st && st.kind === 'endure' && st.turns > 0);
                if (!endureReady) {
                  ta.khiHuyet = Math.max(1, Math.round(maxHp * 0.5));
                  if (Array.isArray(ta.statuses)) {
                    ta.statuses = ta.statuses.filter((st) => st
                      && !['poison', 'burn', 'bleed', 'chill', 'sunder', 'decay', 'shieldBreak'].includes(st.kind));
                  }
                  delete ta.khongChe;
                  ta.frozen = false;
                  ta.matLuotThem = 0;
                  consumeRebirth(api, runOf(api));
                  if (Array.isArray(s.nhatKy)) {
                    s.nhatKy.push('【Đoạt Xá Trùng Sinh】 Hồn ngươi đoạt xá thân thể mới, khí huyết hồi 50%, sát thương +15%, ngộ tính +5 vĩnh viễn!');
                  }
                }
              }
            }
          } catch (e) {
            getApi().log(`【Tu tiên nhưng tôi có Hextech】 Lõi 200 lỗi khi xét đoạt xá: ${e?.message || e}`);
          }
          return orig.call(this, s);
        } },
      // Đột phá thất bại chí mạng: chỉ tiêu lượt đoạt xá khi canDieOnFail/
      // failDeathChance được gọi BÊN TRONG fail() thật (không tiêu khi game
      // chỉ tính trước tỉ lệ chết ở màn chuẩn bị).
      { path: 'core/progress/breakthrough', name: 'fail', expect: 'a0dc0ee5', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (...args) {
          btFailDepth++;
          try { return orig.apply(this, args); } finally { btFailDepth--; }
        } },
      { path: 'core/progress/breakthrough', name: 'canDieOnFail', expect: '250fd51d', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (nv, len) {
          const api = getApi();
          if (isOwned() && btFailDepth > 0 && api.readFlag('g200_used', 0) !== 1
            && isPlayerNv(api, nv)) {
            consumeRebirth(api, runOf(api));
            return false;
          }
          return orig.call(this, nv, len);
        } },
      { path: 'core/progress/breakthrough', name: 'failDeathChance', expect: '21a88e7c', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, len) {
          const api = getApi();
          if (isOwned() && btFailDepth > 0 && api.readFlag('g200_used', 0) !== 1) {
            consumeRebirth(api, ctx?.run || runOf(api));
            return 0;
          }
          return orig.call(this, ctx, len);
        } },
    ],
    events: {
      // Giá thọ −2% thọ tối đa trừ ở event kế tiếp sau đoạt xá (patch không
      // có ctx để applyEffects).
      combatEnd: (ctx, payload, api) => payRebirthTho(api),
      breakthrough: (ctx, payload, api) => payRebirthTho(api),
    },
    statusLine: (run) => (scanFlag(run, 'g200_reborn', 0) === 1
      ? 'Đã đoạt xá trùng sinh: sát thương +15%, ngộ tính +5 vĩnh viễn.'
      : 'Đoạt xá còn 1 lần/kiếp (không cứu hết thọ).'),
  },
};

function openSoulBanner(s, getApi, isOwned) {
  if (!isOwned() || !s?.ta || s.pvp || s.spectate || s.ketThuc) return;
  const bs = bsOf(s);
  if (bs.b196_until !== undefined) return; // đã mở trận này (hoặc đã quyết không mở)
  const api = getApi();
  const souls = clamp(Math.trunc(api.readFlag('g196_souls', 0)), 0, 20);
  if (souls < 10) { bs.b196_until = -1; return; }
  if (!writeFlag(api, runOf(api), 'g196_souls', souls - 5)) {
    warn(api, 'Luyện Hồn Phiên: không ghi được số hồn tiêu hao — hồn phiên chưa mở trận này.');
    bs.b196_until = -1;
    return;
  }
  bs.b196_until = hiepOf(s) + 1; // 2 lượt đầu kể từ hiệp mở trận
  if (Array.isArray(s.nhatKy)) {
    s.nhatKy.push(`【Luyện Hồn Phiên】 Thả hồn phiên: địch toàn đội −10% sát thương trong 2 lượt đầu (tốn 5 hồn, còn ${souls - 5}).`);
  }
}

let btFailDepth = 0;
function isPlayerNv(api, nv) {
  if (!nv) return false;
  const mine = runOf(api)?.nhanVat;
  if (!mine) return false;
  if (mine === nv) return true;
  return mine.ten === nv.ten && mine.canhGioi === nv.canhGioi
    && mine.tieuCanhGioi === nv.tieuCanhGioi && mine.tuoi === nv.tuoi;
}
function consumeRebirth(api, run) {
  writeFlag(api, run, 'g200_used', 1);
  writeFlag(api, run, 'g200_reborn', 1);
  writeFlag(api, run, 'g200_tho_pending', 1);
}
function payRebirthTho(api) {
  if (api.flag('g200_tho_pending', 0) !== 1) return;
  api.setFlag('g200_tho_pending', 0);
  const realm = clamp(Math.trunc(fin(api.realm) ? api.realm : 0), 0, MAX_LIFESPAN.length - 1);
  const deduct = Math.round(MAX_LIFESPAN[realm] * 0.02);
  if (deduct > 0) api.applyEffects([{ tho_nguyen: -deduct }]);
  api.log(`【Đoạt Xá Trùng Sinh】 Giá đoạt xá: thọ nguyên −${deduct} năm, đạo tâm −4, tâm ma +5, khí vận −3.`);
}
