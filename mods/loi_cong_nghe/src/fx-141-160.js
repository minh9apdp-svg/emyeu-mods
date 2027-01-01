// Hiệu ứng lõi 141-160 — Nhóm 4 (Trận pháp / Ngự thú / Tông môn / Đệ tử /
// Song tu / Nhân mạch), số sau cân bằng lại 2027-01-01 (Ninh đã duyệt),
// game đích 0.3.7c, theo CONTRACT.md. Fragment: tích hợp copy vào
// pack/loi_cong_nghe/src/fx-141-160.js và gắn FX_141_160 theo id như các nhóm
// trước; file tự chứa helper (không import fx-shared) để test độc lập được.
//
// Quy ước state: mọi tích lũy ở flag riêng của lõi qua api.flag/setFlag
// (run.flags[loi_cong_nghe_c_<idx>_<key>], số nguyên, lẻ x1000). Trong patch,
// getApi() không có ctx nên api.setFlag là no-op: ghi thẳng ctx.run.flags
// theo api.idx. Modifier thuần: chỉ đọc api.readFlag, không random/ghi state.
// statusLine(run) không có api/idx: quét flag theo hậu tố key duy nhất
// (mọi key đều có tiền tố g141_..g160_ nên không đụng lõi khác, không phụ
// thuộc idx khi append).
const fin = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const trunc = (v, d = 0) => (fin(v) ? Math.trunc(v) : d);

const warned = new Set();
function warn(api, msg) {
  if (warned.has(msg)) return;
  warned.add(msg);
  try { api?.log?.(`【Tu tiên nhưng tôi có Hextech】 ${msg}`); } catch (e) { /* log không được vỡ game */ }
}

// --- Flag trong patch (ctx thật) + statusLine (chỉ có run) ---
const flagKey = (api, key) => `loi_cong_nghe_c_${api.idx}_${key}`;
function patchFlag(ctx, api, key, d = 0) {
  const v = ctx?.run?.flags?.[flagKey(api, key)];
  return fin(v) ? v : d;
}
function setPatchFlag(ctx, api, key, v) {
  if (!ctx?.run) return;
  ctx.run.flags ??= {};
  ctx.run.flags[flagKey(api, key)] = Math.trunc(v);
}
function statusFlag(run, key, d = 0) {
  const flags = run?.flags;
  if (!flags) return d;
  const suffix = `_${key}`;
  for (const k of Object.keys(flags)) {
    if (k.startsWith('loi_cong_nghe_c_') && k.endsWith(suffix) && fin(flags[k])) return flags[k];
  }
  return d;
}
const fmtPct = (v) => {
  const s = (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '');
  return s.replace('.', ',');
};

// --- Nhận diện thực thể game (chỉ dùng đường đã proven ở lõi 61-80 / thiết kế) ---
const isPlayerUnit = (u) => !!u && (u.ma === 'ta' || u.side === 'ta' || u.phe === 'ta'
  || u.isPlayer === true || u.id === 'ta' || u.laNguoiChoi === true);

// Số linh thú đang sở hữu qua familiarsOf(nhanVat) (core/familiar/familiar,
// patchable 0.3.7c). Không đọc được -> null (caller hoãn + warn, không tích khống).
function beastCount(api, run) {
  const nv = run?.nhanVat;
  if (!nv) return null;
  try {
    const fn = api.tt?.core?.['familiar/familiar']?.familiarsOf;
    if (typeof fn !== 'function') return null;
    const list = fn(nv);
    if (Array.isArray(list)) return list.length;
    if (list && typeof list === 'object') return Object.keys(list).length;
    return null;
  } catch (e) { return null; }
}
function beastCountOrWarn(api, run, coreName) {
  const n = beastCount(api, run);
  if (n === null) {
    warn(api, `${coreName}: không đọc được danh sách linh thú (familiarsOf) — phần tích lũy theo thú đang hoãn, cần cập nhật mod theo bản game.`);
  }
  return n;
}

// Đệ tử của người chơi: quét run.npc + isDisciple (đường lõi 66), dự phòng
// trường sư phụ như lõi 66 khi hàm game không còn.
function isDiscipleNpc(api, n) {
  if (!n || typeof n !== 'object') return false;
  try {
    const disc = api.tt?.core?.['character/disciple'];
    if (disc && typeof disc.isDisciple === 'function') return !!disc.isDisciple(n);
  } catch (e) { /* thử trường dự phòng */ }
  return n.suPhu === 'ta' || n.masterId === 'ta' || n.suPhuId === 'ta';
}
function discipleCount(api, run) {
  const npc = run?.npc;
  if (!npc || typeof npc !== 'object') return 0;
  let n = 0;
  for (const v of Object.values(npc)) if (isDiscipleNpc(api, v)) n++;
  return n;
}
function isOwnDisciple(api, ctx, id) {
  const n = ctx?.run?.npc?.[id];
  return !!n && isDiscipleNpc(api, n);
}

// Tông môn của người chơi: playerSectId(ctx) (lõi 70), dự phòng flags.mon_phai.
function sectIdOf(api, ctx) {
  try {
    const pid = api.tt?.core?.['character/disciple']?.playerSectId?.(ctx);
    if (pid) return pid;
  } catch (e) { /* rơi xuống dự phòng */ }
  return ctx?.run?.flags?.mon_phai || null;
}
function hashId(v) {
  let h = 2166136261;
  for (const ch of String(v)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h | 0;
}

// --- Linh thạch theo bậc (stoneTierAmount thật của game, không bịa hệ số) ---
function stoneTier(api, realm, bac) {
  try {
    const fn = api.tt?.core?.['kernel/realms']?.stoneTierAmount;
    if (typeof fn === 'function') {
      const v = fn(realm, bac);
      if (fin(v) && v >= 0) return Math.round(v);
    }
  } catch (e) { /* trả null để caller hoãn + warn */ }
  return null;
}
// Cộng linh thạch theo bậc trong tick/event. Trả số đá đã cộng, null nếu
// không đổi được bậc (đã warn, không lặng lẽ cắt thưởng).
function grantBac(api, bac, coreName) {
  const nv = api.run?.nhanVat;
  if (!nv || !fin(nv.linhThach) || !(bac > 0)) return null;
  const stones = stoneTier(api, nv.canhGioi, bac);
  if (stones === null) {
    warn(api, `${coreName}: không tìm thấy stoneTierAmount của game — thưởng linh thạch đang hoãn, cần cập nhật mod theo bản game.`);
    return null;
  }
  nv.linhThach = Math.max(0, nv.linhThach + stones);
  return stones;
}
// applyEffects với ctx thật (trong patch api không có ctx — đường lõi 70).
function applyEffectsCtx(api, ctx, list) {
  try {
    const effects = api.tt?.core?.['kernel/effects'];
    if (effects && typeof effects.applyEffects === 'function') {
      effects.applyEffects(list, ctx);
      return true;
    }
  } catch (e) { /* caller warn */ }
  return false;
}

// Tick engine mỗi 5 năm; nếu years lớn hơn (nhảy thời gian) thì tính đủ nhịp.
const periodsOf = (years) => (fin(years) && years > 0 ? Math.max(1, Math.round(years / 5)) : 1);
const yearOf = (run) => (fin(run?.nam) ? Math.trunc(run.nam) : 0);
const windowOf = (run) => Math.floor(yearOf(run) / 5);

// Hook enemySheet đồng minh: nhân % theo trường, thuần, giá trị lạ trả nguyên.
function allyScale(input, pct) {
  if (!input.ally || !input.value || typeof input.value !== 'object') return input.value;
  const out = { ...input.value };
  for (const [k, p] of Object.entries(pct)) {
    if (fin(out[k]) && p) out[k] = Math.max(k === 'maxHp' ? 1 : 0, out[k] * (1 + p));
  }
  return out;
}
const allyAll = (p) => ({ maxHp: p, spellPower: p, bodyPower: p });

// Đếm song tu 1 lần/năm dùng chung 146/150: patch absorbCultivation, chỉ khi
// gain > 0 và năm khác năm đã tính gần nhất (chống preview/lặp trong năm).
// onCount(ctx, api) chạy khi được tính 1 lần.
function dualCountPatch(coreName, lastYearKey, onCount) {
  return {
    path: 'core/character/dualCultivation', name: 'absorbCultivation', expect: '873c000a', role: 'reward',
    wrap: (orig, getApi, isOwned) => function (ctx, gain) {
      const out = orig.call(this, ctx, gain);
      if (!isOwned() || !ctx?.run || !(gain > 0)) return out;
      const api = getApi();
      if (!fin(ctx.run.nam)) {
        warn(api, `${coreName}: không đọc được năm hiện tại (run.nam) — lần song tu này chưa được tính để tránh đếm trùng.`);
        return out;
      }
      const year = Math.trunc(ctx.run.nam);
      if (patchFlag(ctx, api, lastYearKey, -1) === year) return out;
      setPatchFlag(ctx, api, lastYearKey, year);
      onCount(ctx, api);
      return out;
    },
  };
}

// Kết quả thành công của patch hành động (feed/invite): chỉ nhận tín hiệu rõ
// (true / số / object không lỗi). Chuỗi thường là lý do chặn ở game này nên
// không tự coi là thành công — caller warn một lần thay vì đếm khống.
function actionSucceeded(out) {
  if (out === true || (fin(out) && out > 0)) return true;
  if (out && typeof out === 'object') return !out.error && out.ok !== false && out.success !== false;
  return false;
}

export const FX_141_160 = {
  // 141 Âm Dương Trận Luân Chuyển (Đồng): thế luân phiên sau mỗi trận.
  am_duong_tran_luan_chuyen: {
    hooks: {
      shieldAmount: (input, api) => (input.target?.ma === 'ta' && api.readFlag('g141_stance', 0) === 0 && fin(input.value)
        ? input.value * 1.12 : input.value),
      healAmount: (input, api) => (input.target?.ma === 'ta' && api.readFlag('g141_stance', 0) === 0 && fin(input.value)
        ? input.value * 1.08 : input.value),
      damage: (input, api) => (input.attacker?.ma === 'ta' && api.readFlag('g141_stance', 0) === 1 && fin(input.value)
        ? input.value * 1.06 : input.value),
      effectChance: (input, api) => (input.attacker?.ma === 'ta' && api.readFlag('g141_stance', 0) === 1 && fin(input.value)
        ? clamp(input.value + 0.03, 0, 1) : input.value),
    },
    events: {
      combatEnd: (ctx, payload, api) => {
        api.setFlag('g141_stance', api.flag('g141_stance', 0) === 1 ? 0 : 1);
      },
    },
    statusLine: (run) => (statusFlag(run, 'g141_stance', 0) === 1
      ? 'Thế trận hiện tại: Dương (sát thương +6%, hiệu ứng +3 điểm %) — trận sau: Âm.'
      : 'Thế trận hiện tại: Âm (khiên +12%, hồi +8%) — trận sau: Dương.'),
  },

  // 142 Dưỡng Thú Tích Niên (Đồng, trơ khi chưa có linh thú).
  duong_thu_tich_nien: {
    hooks: {
      enemySheet: (input, api) => allyScale(input, allyAll(0.015 * clamp(trunc(api.readFlag('g142_stacks', 0)), 0, 6))),
    },
    tick: (ctx, years, api) => {
      const beasts = beastCountOrWarn(api, ctx?.run, 'Dưỡng Thú Tích Niên');
      if (!beasts) return;
      const stacks = clamp(trunc(api.flag('g142_stacks', 0)) + periodsOf(years), 0, 6);
      api.setFlag('g142_stacks', stacks);
    },
    events: {
      combatEnd: (ctx, payload, api) => {
        if (typeof payload?.result === 'string' && payload.result !== 'win') {
          api.setFlag('g142_stacks', Math.max(0, trunc(api.flag('g142_stacks', 0)) - 1));
        }
      },
    },
    statusLine: (run) => {
      const s = clamp(trunc(statusFlag(run, 'g142_stacks', 0)), 0, 6);
      return `Dưỡng thú: ${s}/6 tầng (đồng minh +${fmtPct(1.5 * s)}%).`;
    },
  },

  // 143 Tàng Kinh Ưu Đãi (Đồng, trơ khi tán tu).
  tang_kinh_uu_dai: {
    events: {
      breakthrough: (ctx, payload, api) => {
        if (!payload?.success || !ctx?.run) return;
        const realmAfter = fin(payload.realmAfter) ? payload.realmAfter
          : (fin(payload.realm) ? payload.realm : api.realm);
        // Chống trả trùng nếu event bắn lặp cho cùng một cảnh giới.
        if (realmAfter <= api.flag('g143_last_realm', -1)) return;
        api.setFlag('g143_last_realm', realmAfter);
        if (!sectIdOf(api, ctx)) return;
        api.setFlag('g143_tier', Math.min(4, trunc(api.flag('g143_tier', 0)) + 1));
      },
    },
    patches: [
      { path: 'core/progress/sect', name: 'exchangePrice', expect: 'd72aef2b', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, itemId, goc) {
          const v = orig.call(this, ctx, itemId, goc);
          if (!isOwned() || !fin(v) || !ctx?.run) return v;
          const api = getApi();
          if (!sectIdOf(api, ctx)) return v;
          const tier = clamp(trunc(patchFlag(ctx, api, 'g143_tier', 0)), 0, 4);
          return Math.max(0, v * (1 - (6 + 2 * tier) / 100));
        } },
    ],
    statusLine: (run) => {
      const tier = clamp(trunc(statusFlag(run, 'g143_tier', 0)), 0, 4);
      return `Ưu đãi đổi đồ trong tông: −${6 + 2 * tier}% (mốc ${tier}/4).`;
    },
  },

  // 144 Đệ Tử Chép Kinh (Đồng, trơ khi chưa có đệ tử).
  de_tu_chep_kinh: {
    hooks: {
      statFactor: (input, api) => (input.stat === 'ngo_tinh' && fin(input.value)
        ? input.value + clamp(trunc(api.readFlag('g144_tier', 0)), 0, 4) : input.value),
    },
    tick: (ctx, years, api) => {
      let tier = clamp(trunc(api.flag('g144_tier', 0)), 0, 4);
      if (tier >= 4) return;
      let progress = Math.max(0, trunc(api.flag('g144_progress', 0)));
      progress += Math.min(3, discipleCount(api, ctx?.run)) * periodsOf(years);
      while (progress >= 4 && tier < 4) { progress -= 4; tier++; }
      if (tier >= 4) progress = Math.min(progress, 4);
      api.setFlag('g144_progress', progress);
      api.setFlag('g144_tier', tier);
    },
    statusLine: (run) => `Chép kinh: ${clamp(trunc(statusFlag(run, 'g144_progress', 0)), 0, 4)}/4 phần — ngộ tính đã +${clamp(trunc(statusFlag(run, 'g144_tier', 0)), 0, 4)}/4.`,
  },

  // 145 Nhân Mạch Sơ Giao (Đồng): sổ hảo cảm dương, trừ đệ tử của mình.
  nhan_mach_so_giao: {
    hooks: {
      statFactor: (input, api) => (input.stat === 'khi_van' && fin(input.value)
        ? input.value + 2 * clamp(trunc(api.readFlag('g145_tier', 0)), 0, 3) : input.value),
    },
    patches: [
      { path: 'core/character/npc_effects', name: 'changeAffinity', expect: '5f534adf', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, id, d) {
          const out = orig.call(this, ctx, id, d);
          if (!isOwned() || !ctx?.run || !fin(d) || d === 0) return out;
          const api = getApi();
          if (isOwnDisciple(api, ctx, id)) return out;
          const counted = clamp(d, -5, 5); // chống farm: mỗi lần tính tối đa 5 điểm
          let tier = clamp(trunc(patchFlag(ctx, api, 'g145_tier', 0)), 0, 3);
          let progress = Math.max(0, patchFlag(ctx, api, 'g145_progress1000', 0) / 1000);
          progress += counted;
          if (progress < 0) progress = 0; // âm chỉ trừ phần chưa thành tầng
          while (progress >= 10 && tier < 3) { progress -= 10; tier++; }
          if (tier >= 3) progress = Math.min(progress, 10);
          setPatchFlag(ctx, api, 'g145_progress1000', Math.round(progress * 1000));
          setPatchFlag(ctx, api, 'g145_tier', tier);
          return out;
        } },
    ],
    statusLine: (run) => `Nhân mạch: ${fmtPct(clamp(statusFlag(run, 'g145_progress1000', 0) / 1000, 0, 10))}/10 điểm — khí vận đã +${2 * clamp(trunc(statusFlag(run, 'g145_tier', 0)), 0, 3)}/6.`,
  },

  // 146 Song Tu Điều Tức (Đồng, trơ khi chưa có đạo lữ).
  song_tu_dieu_tuc: {
    patches: [
      dualCountPatch('Song Tu Điều Tức', 'g146_last_year', (ctx, api) => {
        let progress = Math.max(0, trunc(patchFlag(ctx, api, 'g146_progress', 0))) + 1;
        let granted = clamp(trunc(patchFlag(ctx, api, 'g146_granted', 0)), 0, 40);
        while (progress >= 4 && granted < 40) {
          if (!applyEffectsCtx(api, ctx, [{ tho_nguyen: 5 }])) {
            warn(api, 'Song Tu Điều Tức: không gọi được applyEffects của game — thọ điều tức đang hoãn, phần tích lũy vẫn giữ.');
            break;
          }
          progress -= 4;
          granted += 5;
        }
        if (granted >= 40) progress = Math.min(progress, 4);
        setPatchFlag(ctx, api, 'g146_progress', progress);
        setPatchFlag(ctx, api, 'g146_granted', granted);
      }),
    ],
    statusLine: (run) => `Điều tức: ${clamp(trunc(statusFlag(run, 'g146_progress', 0)), 0, 4)}/4 lần — thọ đã +${clamp(trunc(statusFlag(run, 'g146_granted', 0)), 0, 40)}/40 năm.`,
  },

  // 147 Trận Ấn Dưỡng Thú (Bạc).
  tran_an_duong_thu: {
    hooks: {
      enemySheet: (input, api) => {
        const seals = clamp(trunc(api.readFlag('g147_seals', 0)), 0, 3);
        return allyScale(input, { maxHp: 0.04 * seals, spellPower: 0.05 * seals, bodyPower: 0.05 * seals });
      },
    },
    events: {
      craft: (ctx, payload, api) => {
        if (payload?.kind !== 'batch' || payload?.profession !== 'tran_phap') return;
        if (!['thuong', 'cuc'].includes(payload.result)) return;
        api.setFlag('g147_seals', Math.min(3, trunc(api.flag('g147_seals', 0)) + 1));
      },
      combatEnd: (ctx, payload, api) => {
        if (typeof payload?.result !== 'string') return;
        api.setFlag('g147_seals', Math.max(0, trunc(api.flag('g147_seals', 0)) - 1));
      },
    },
    statusLine: (run) => {
      const seals = clamp(trunc(statusFlag(run, 'g147_seals', 0)), 0, 3);
      return `Trận Ấn: ${seals}/3 (đồng minh pháp/thể +${5 * seals}%, khí huyết +${4 * seals}%).`;
    },
  },

  // 148 Hiến Kho Hưng Tông (Bạc, trơ khi tán tu): hiến 12 bậc, hoàn 8 bậc
  // + hưng thịnh +4, tối đa 2 mốc/5 năm (ròng −4 bậc/mốc, không vòng lãi).
  hien_kho_hung_tong: {
    patches: [
      { path: 'core/progress/sect', name: 'sectDonate', expect: '4ba948c7', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, stones) {
          const nv = ctx?.run?.nhanVat;
          const before = fin(nv?.linhThach) ? nv.linhThach : null;
          const out = orig.call(this, ctx, stones);
          if (!isOwned() || !ctx?.run || !nv || before === null || !fin(nv.linhThach)) return out;
          const spent = before - nv.linhThach;
          if (!(spent > 0)) return out; // hiến thất bại / không trừ đá: không tính
          const api = getApi();
          const perBac = stoneTier(api, nv.canhGioi, 1);
          if (!perBac) {
            warn(api, 'Hiến Kho Hưng Tông: không đổi được linh thạch ra bậc (stoneTierAmount) — lần hiến này chưa được ghi sổ.');
            return out;
          }
          let acc1000 = Math.max(0, trunc(patchFlag(ctx, api, 'g148_acc1000', 0)))
            + Math.round((spent / perBac) * 1000);
          const win = windowOf(ctx.run);
          let used = patchFlag(ctx, api, 'g148_win', -1) === win
            ? Math.max(0, trunc(patchFlag(ctx, api, 'g148_used', 0))) : 0;
          while (acc1000 >= 12000 && used < 2) {
            if (!applyEffectsCtx(api, ctx, [{ hung_thinh: 4 }])) {
              warn(api, 'Hiến Kho Hưng Tông: không gọi được hung_thinh của game — mốc hiến tế đang hoãn, phần đã hiến vẫn ghi sổ.');
              break;
            }
            acc1000 -= 12000;
            used++;
            const refund = stoneTier(api, nv.canhGioi, 8);
            if (refund === null) {
              warn(api, 'Hiến Kho Hưng Tông: không đổi được bậc hoàn thưởng ra linh thạch — phần hoàn 8 bậc đang hoãn.');
            } else {
              nv.linhThach = Math.max(0, nv.linhThach + refund);
            }
          }
          setPatchFlag(ctx, api, 'g148_acc1000', acc1000);
          setPatchFlag(ctx, api, 'g148_win', win);
          setPatchFlag(ctx, api, 'g148_used', used);
          return out;
        } },
    ],
    statusLine: (run) => {
      const acc = Math.max(0, statusFlag(run, 'g148_acc1000', 0) / 1000);
      const used = statusFlag(run, 'g148_win', -1) === windowOf(run)
        ? clamp(trunc(statusFlag(run, 'g148_used', 0)), 0, 2) : 0;
      return `Đã hiến tích lũy ${fmtPct(acc)}/12 bậc tới mốc kế — mốc trong 5 năm này: ${used}/2.`;
    },
  },

  // 149 Đệ Tử Phụng Dưỡng (Bạc, trơ khi chưa có đệ tử).
  de_tu_phung_duong: {
    tick: (ctx, years, api) => {
      const disciples = discipleCount(api, ctx?.run);
      const periods = periodsOf(years);
      const bac = Math.min(6, 2 * disciples) * periods;
      if (!(bac > 0)) { api.setFlag('g149_last', 0); return; }
      const stones = grantBac(api, bac, 'Đệ Tử Phụng Dưỡng');
      api.setFlag('g149_last', stones === null ? 0 : Math.round(bac / periods));
      if (stones !== null) {
        try { api.log(`【Đệ Tử Phụng Dưỡng】 Đệ tử gửi bổng ${bac} bậc linh thạch (${stones} linh thạch).`); } catch (e) { /* log */ }
      }
    },
    statusLine: (run) => `Bổng đệ tử nhịp gần nhất: ${Math.max(0, trunc(statusFlag(run, 'g149_last', 0)))} bậc.`,
  },

  // 150 Đồng Tâm Song Tu (Bạc, trơ khi chưa có đạo lữ).
  dong_tam_song_tu: {
    hooks: {
      healAmount: (input, api) => (input.target?.ma === 'ta' && fin(input.value)
        ? input.value * (1 + 0.03 * clamp(trunc(api.readFlag('g150_tier', 0)), 0, 5)) : input.value),
      shieldAmount: (input, api) => (input.target?.ma === 'ta' && fin(input.value)
        ? input.value * (1 + 0.03 * clamp(trunc(api.readFlag('g150_tier', 0)), 0, 5)) : input.value),
    },
    patches: [
      dualCountPatch('Đồng Tâm Song Tu', 'g150_last_year', (ctx, api) => {
        let tier = clamp(trunc(patchFlag(ctx, api, 'g150_tier', 0)), 0, 5);
        let progress = Math.max(0, trunc(patchFlag(ctx, api, 'g150_progress', 0))) + 1;
        while (progress >= 5 && tier < 5) { progress -= 5; tier++; }
        if (tier >= 5) progress = Math.min(progress, 5);
        setPatchFlag(ctx, api, 'g150_progress', progress);
        setPatchFlag(ctx, api, 'g150_tier', tier);
      }),
    ],
    statusLine: (run) => {
      const tier = clamp(trunc(statusFlag(run, 'g150_tier', 0)), 0, 5);
      return `Đồng Tâm: tầng ${tier}/5 (hồi/khiên nhận vào +${3 * tier}%) — tiến trình ${clamp(trunc(statusFlag(run, 'g150_progress', 0)), 0, 5)}/5 lần.`;
    },
  },

  // 151 Huyết Khế Dưỡng Thú (Bạc, trơ khi chưa có linh thú): trần 5 khế/5 năm.
  huyet_khe_duong_thu: {
    hooks: {
      enemySheet: (input, api) => allyScale(input, allyAll(0.03 * clamp(trunc(api.readFlag('g151_tier', 0)), 0, 5))),
    },
    patches: [
      { path: 'core/familiar/growth', name: 'feedFamiliar', expect: 'd70cb3c8', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, f, itemId, count) {
          const out = orig.call(this, ctx, f, itemId, count);
          if (!isOwned() || !ctx?.run) return out;
          const api = getApi();
          if (!actionSucceeded(out)) {
            warn(api, 'Huyết Khế Dưỡng Thú: feedFamiliar không trả tín hiệu thành công rõ ràng (true/số dương/object) nên lần này không tính khế — nếu thú vẫn ăn được mà khế không tăng, cần cập nhật mod.');
            return out;
          }
          const win = windowOf(ctx.run);
          let counted = patchFlag(ctx, api, 'g151_win', -1) === win
            ? Math.max(0, trunc(patchFlag(ctx, api, 'g151_counted', 0))) : 0;
          if (counted >= 5) return out; // chống spam thức ăn rẻ
          counted++;
          let tier = clamp(trunc(patchFlag(ctx, api, 'g151_tier', 0)), 0, 5);
          let progress = Math.max(0, trunc(patchFlag(ctx, api, 'g151_progress', 0))) + 1;
          while (progress >= 6 && tier < 5) { progress -= 6; tier++; }
          if (tier >= 5) progress = Math.min(progress, 6);
          setPatchFlag(ctx, api, 'g151_win', win);
          setPatchFlag(ctx, api, 'g151_counted', counted);
          setPatchFlag(ctx, api, 'g151_progress', progress);
          setPatchFlag(ctx, api, 'g151_tier', tier);
          return out;
        } },
    ],
    statusLine: (run) => {
      const tier = clamp(trunc(statusFlag(run, 'g151_tier', 0)), 0, 5);
      const counted = statusFlag(run, 'g151_win', -1) === windowOf(run)
        ? clamp(trunc(statusFlag(run, 'g151_counted', 0)), 0, 5) : 0;
      return `Huyết Khế: tầng ${tier}/5 (đồng minh +${3 * tier}%) — khế ${clamp(trunc(statusFlag(run, 'g151_progress', 0)), 0, 6)}/6, đã tính ${counted}/5 trong 5 năm này.`;
    },
  },

  // 152 Bảo Chứng Nhân Mạch (Bạc).
  bao_chung_nhan_mach: {
    hooks: {
      enemySheet: (input, api) => allyScale(input, {
        maxHp: 0.02 * Math.min(3, Math.max(0, trunc(api.readFlag('g152_invites', 0)))),
      }),
    },
    patches: [
      { path: 'core/character/place_social', name: 'companionAcceptChance', expect: '7a880f39', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, n) {
          const v = orig.call(this, ctx, n);
          return isOwned() && fin(v) ? clamp(v + 0.18, 0, 0.95) : v;
        } },
      { path: 'core/character/place_social', name: 'inviteCompanion', expect: '1d665db3', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, id) {
          const npcBefore = ctx?.run?.npc?.[id];
          const wasCompanion = !!npcBefore && (npcBefore.companion === true || npcBefore.isCompanion === true
            || npcBefore.dongHanh === true || npcBefore.dangDongHanh === true || npcBefore.theoTa === true);
          const out = orig.call(this, ctx, id);
          if (!isOwned() || !ctx?.run) return out;
          const api = getApi();
          const npcAfter = ctx.run.npc?.[id];
          const nowCompanion = !!npcAfter && (npcAfter.companion === true || npcAfter.isCompanion === true
            || npcAfter.dongHanh === true || npcAfter.dangDongHanh === true || npcAfter.theoTa === true);
          if (actionSucceeded(out) || (nowCompanion && !wasCompanion)) {
            setPatchFlag(ctx, api, 'g152_invites', Math.max(0, trunc(patchFlag(ctx, api, 'g152_invites', 0))) + 1);
          } else if (out === undefined || out === null) {
            warn(api, 'Bảo Chứng Nhân Mạch: inviteCompanion không trả tín hiệu thành công rõ ràng nên lần mời này chưa tính tầng khí huyết — nếu đồng hành đã theo mà tầng không tăng, cần cập nhật mod.');
          }
          return out;
        } },
    ],
    statusLine: (run) => {
      const invites = Math.max(0, trunc(statusFlag(run, 'g152_invites', 0)));
      return `Đồng hành đã mời thành công: ${invites} — đồng minh khí huyết +${2 * Math.min(3, invites)}/6%.`;
    },
  },

  // 153 Vạn Thú Triều Bái (Vàng đánh đổi): patch thưởng hỏng -> engine gỡ debuff.
  van_thu_trieu_bai: {
    debuff: { sheet: { spellPower: -0.04, bodyPower: -0.04 } },
    hooks: {
      enemySheet: (input, api) => allyScale(input,
        allyAll(0.05 * Math.min(5, Math.max(0, trunc(api.readFlag('g153_beasts', 0)))))),
    },
    onPick: (ctx, api) => {
      const n = beastCountOrWarn(api, ctx?.run, 'Vạn Thú Triều Bái');
      if (n !== null) api.setFlag('g153_beasts', n);
    },
    tick: (ctx, years, api) => {
      const n = beastCountOrWarn(api, ctx?.run, 'Vạn Thú Triều Bái');
      if (n !== null) api.setFlag('g153_beasts', n);
    },
    events: {
      combatEnd: (ctx, payload, api) => {
        const n = beastCount(api, ctx?.run);
        if (n !== null) api.setFlag('g153_beasts', n);
      },
    },
    patches: [
      { path: 'core/familiar/slots', name: 'equipFamiliar', expect: '214f6360', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, f) {
          const out = orig.call(this, ctx, f);
          if (isOwned() && ctx?.run) {
            const api = getApi();
            const n = beastCount(api, ctx.run);
            if (n !== null) setPatchFlag(ctx, api, 'g153_beasts', n);
          }
          return out;
        } },
      { path: 'core/familiar/slots', name: 'unequipFamiliar', expect: '0a91cf04', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, f) {
          const out = orig.call(this, ctx, f);
          if (isOwned() && ctx?.run) {
            const api = getApi();
            const n = beastCount(api, ctx.run);
            if (n !== null) setPatchFlag(ctx, api, 'g153_beasts', n);
          }
          return out;
        } },
      { path: 'core/familiar/familiar', name: 'releaseFamiliar', expect: '511556ce', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, f) {
          const out = orig.call(this, ctx, f);
          if (isOwned() && ctx?.run) {
            const api = getApi();
            const n = beastCount(api, ctx.run);
            if (n !== null) setPatchFlag(ctx, api, 'g153_beasts', n);
          }
          return out;
        } },
    ],
    statusLine: (run) => {
      const n = Math.max(0, trunc(statusFlag(run, 'g153_beasts', 0)));
      return `Linh thú đang sở hữu: ${n} — đồng minh +${5 * Math.min(5, n)}% (trần 5 thú).`;
    },
  },

  // 154 Tông Môn Trường Tồn (Vàng, trơ khi tán tu).
  tong_mon_truong_ton: {
    btDynamic: (api) => 0.01 * clamp(trunc(api.readFlag('g154_tier', 0)), 0, 6),
    tick: (ctx, years, api) => {
      const sect = sectIdOf(api, ctx);
      const sectHash = sect ? hashId(sect) : 0;
      let progress = Math.max(0, trunc(api.flag('g154_progress', 0)));
      if (trunc(api.flag('g154_sect', 0)) !== sectHash) {
        progress = 0; // đổi/rời tông: nhịp dở xóa, tầng đã thành giữ
        api.setFlag('g154_sect', sectHash);
      }
      if (!sect) { api.setFlag('g154_progress', 0); return; }
      progress += periodsOf(years);
      let tier = clamp(trunc(api.flag('g154_tier', 0)), 0, 6);
      while (progress >= 3) {
        progress -= 3;
        tier = Math.min(6, tier + 1);
        grantBac(api, 15, 'Tông Môn Trường Tồn'); // bổng mỗi mốc, kể cả khi tầng đột phá đã đầy
      }
      api.setFlag('g154_progress', progress);
      api.setFlag('g154_tier', tier);
    },
    statusLine: (run) => `Trường Tồn: tầng đột phá +${clamp(trunc(statusFlag(run, 'g154_tier', 0)), 0, 6)}/6 điểm % — nhịp ${clamp(trunc(statusFlag(run, 'g154_progress', 0)), 0, 2)}/3 tới mốc kế.`,
  },

  // 155 Trận Pháp Hiến Tế (Vàng đánh đổi). Patch khóa linh lực mang role
  // debuff và tự passthrough khi patch thưởng hỏng (không giữ giá oan).
  tran_phap_hien_te: {
    debuff: { sheet: { spiritPerTurn: -0.06 } },
    patches: [
      { path: 'core/combat/formationBattle', name: 'formationFactorIn', expect: '341e4185', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (s, side, grade, item) {
          const v = orig.call(this, s, side, grade, item);
          return isOwned() && side === 'ta' && fin(v) ? v * 1.45 : v;
        } },
      { path: 'core/character/schoolPassive', name: 'formationLockOf', expect: '064e5ac5', role: 'debuff',
        wrap: (orig, getApi, isOwned) => function (u) {
          const v = orig.call(this, u);
          if (!isOwned() || !fin(v)) return v;
          const api = getApi();
          if (api.debuffSuspended()) return v;
          if (!isPlayerUnit(u)) {
            warn(api, 'Trận Pháp Hiến Tế: không nhận diện được unit người chơi trong formationLockOf (ma/side/phe/isPlayer) — phần khóa linh lực x1,2 chỉ áp khi nhận diện được.');
            return v;
          }
          return v * 1.2;
        } },
    ],
  },

  // 156 Song Tu Nghịch Mệnh (Vàng đánh đổi, giá vẫn chịu khi chưa đạo lữ).
  song_tu_nghich_menh: {
    debuff: { stats: { tam_ma: 4 } },
    patches: [
      { path: 'core/character/dualCultivation', name: 'dualGain', expect: 'f28c7cad', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx) {
          const v = orig.call(this, ctx);
          if (!isOwned()) return v;
          if (!fin(v)) {
            warn(getApi(), 'Song Tu Nghịch Mệnh: dualGain không trả số — phần thưởng song tu đang hoãn, cần cập nhật mod theo bản game.');
            return v;
          }
          return v * 2;
        } },
    ],
  },

  // 157 Nhân Quả Báo Ứng (Vàng đánh đổi hai chiều): giá nằm trong sổ; patch
  // sổ hỏng thì phía âm tự gỡ (debuffSuspended), phía dương đã tích vẫn giữ.
  nhan_qua_bao_ung: {
    debuff: {},
    btDynamic: (api) => {
      const tier = karmaTier(api.readFlag('g157_net1000', 0));
      if (tier < 0 && api.debuffSuspended()) return 0;
      return tier > 0 ? 0.01 * tier : 0.005 * tier;
    },
    hooks: {
      damage: (input, api) => {
        if (input.attacker?.ma !== 'ta' || !fin(input.value)) return input.value;
        const tier = karmaTier(api.readFlag('g157_net1000', 0));
        if (tier > 0) return input.value * (1 + 0.02 * tier);
        if (tier < 0 && !api.debuffSuspended()) return input.value * (1 + 0.01 * tier);
        return input.value;
      },
    },
    patches: [
      { path: 'core/character/npc_effects', name: 'changeAffinity', expect: '5f534adf', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, id, d) {
          const out = orig.call(this, ctx, id, d);
          if (!isOwned() || !ctx?.run || !fin(d) || d === 0) return out;
          const api = getApi();
          const counted = clamp(d, -5, 5); // mỗi lần tính tối đa 5 điểm, tính cả đệ tử/đạo lữ
          setPatchFlag(ctx, api, 'g157_net1000',
            trunc(patchFlag(ctx, api, 'g157_net1000', 0)) + Math.round(counted * 1000));
          return out;
        } },
    ],
    statusLine: (run) => {
      const net = statusFlag(run, 'g157_net1000', 0) / 1000;
      const tier = karmaTier(statusFlag(run, 'g157_net1000', 0));
      const dmg = tier > 0 ? `+${2 * tier}%` : tier < 0 ? `${tier}%` : '0%';
      const bt = tier > 0 ? `+${tier}` : tier < 0 ? fmtPct(0.5 * tier) : '0';
      return `Nhân quả ròng: ${fmtPct(net)} điểm — tầng ${tier} (sát thương ${dmg}, đột phá ${bt} điểm %).`;
    },
  },

  // 158 Vạn Thú Chiến Hồn (Kim Cương, cộng dồn vô hạn không trần).
  van_thu_chien_hon: {
    hooks: {
      enemySheet: (input, api) => allyScale(input,
        allyAll(0.002 * Math.max(0, trunc(api.readFlag('g158_wins', 0))))),
    },
    events: {
      combatEnd: (ctx, payload, api) => {
        if (payload?.result !== 'win') return;
        const beasts = beastCountOrWarn(api, ctx?.run, 'Vạn Thú Chiến Hồn');
        if (!beasts) return;
        api.setFlag('g158_wins', Math.max(0, trunc(api.flag('g158_wins', 0))) + 1);
      },
    },
    statusLine: (run) => {
      const wins = Math.max(0, trunc(statusFlag(run, 'g158_wins', 0)));
      return `Chiến hồn: ${wins} trận thắng đã tính — đồng minh +${fmtPct(0.2 * wins)}% (không trần).`;
    },
  },

  // 159 Song Trận Đồng Khai (Kim Cương đánh đổi): patch thưởng hỏng -> gỡ giá.
  song_tran_dong_khai: {
    debuff: { sheet: { maxHp: -0.03, spiritPerTurn: -0.05 } },
    patches: [
      { path: 'core/combat/formationBattle', name: 'formationCap', expect: '3ba375ca', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (s, side) {
          const v = orig.call(this, s, side);
          return isOwned() && side === 'ta' && fin(v) ? v + 2 : v;
        } },
      { path: 'core/character/schoolPassive', name: 'eyeHpFactor', expect: '2963abe9', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (u) {
          const v = orig.call(this, u);
          if (!isOwned() || !fin(v)) return v;
          if (!isPlayerUnit(u)) {
            warn(getApi(), 'Song Trận Đồng Khai: không nhận diện được unit người chơi trong eyeHpFactor (ma/side/phe/isPlayer) — phần máu mắt trận x1,5 chỉ áp khi nhận diện được.');
            return v;
          }
          return v * 1.5;
        } },
      { path: 'core/character/schoolPassive', name: 'formationLockOf', expect: '064e5ac5', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (u) {
          const v = orig.call(this, u);
          if (!isOwned() || !fin(v)) return v;
          if (!isPlayerUnit(u)) {
            warn(getApi(), 'Song Trận Đồng Khai: không nhận diện được unit người chơi trong formationLockOf (ma/side/phe/isPlayer) — phần giảm khóa linh lực x0,7 chỉ áp khi nhận diện được.');
            return v;
          }
          return v * 0.7;
        } },
    ],
  },

  // 160 Truyền Thừa Vạn Thế (Kim Cương, cộng dồn vô hạn; thiếu điều kiện
  // 15 năm liên tiếp mới hao 1 tầng).
  truyen_thua_van_the: {
    hooks: {
      playerSheet: (input, api) => {
        if (!input.value || typeof input.value !== 'object') return input.value;
        const p = 0.004 * Math.max(0, trunc(api.readFlag('g160_stacks', 0)));
        if (!p) return input.value;
        const out = { ...input.value };
        for (const k of ['spellPower', 'bodyPower']) {
          if (fin(out[k])) out[k] = Math.max(0, out[k] * (1 + p));
        }
        return out;
      },
      enemySheet: (input, api) => allyScale(input,
        allyAll(0.004 * Math.max(0, trunc(api.readFlag('g160_stacks', 0))))),
    },
    tick: (ctx, years, api) => {
      let stacks = Math.max(0, trunc(api.flag('g160_stacks', 0)));
      let miss = clamp(trunc(api.flag('g160_miss', 0)), 0, 2);
      const ok = !!sectIdOf(api, ctx) && discipleCount(api, ctx?.run) >= 1;
      for (let i = 0; i < periodsOf(years); i++) {
        if (ok) { stacks++; miss = 0; } else {
          miss++;
          if (miss >= 3) { stacks = Math.max(0, stacks - 1); miss = 0; }
        }
      }
      api.setFlag('g160_stacks', stacks);
      api.setFlag('g160_miss', miss);
      api.setFlag('g160_cond', ok ? 1 : 0);
    },
    statusLine: (run) => {
      const stacks = Math.max(0, trunc(statusFlag(run, 'g160_stacks', 0)));
      const cond = statusFlag(run, 'g160_cond', -1);
      const condText = cond === 1 ? 'đủ' : cond === 0 ? 'thiếu' : 'chưa kiểm nhịp đầu';
      return `Truyền Thừa: ${stacks} tầng (ngươi +${fmtPct(0.4 * stacks)}% pháp/thể, đồng minh +${fmtPct(0.4 * stacks)}%, không trần) — điều kiện nhịp gần nhất: ${condText}.`;
    },
  },
};

// Tầng nhân quả 157: +12 điểm/tầng (trần +4), −12 điểm/tầng (sàn −4);
// ròng −11..+11 chưa đổi tầng.
function karmaTier(net1000) {
  const net = (fin(net1000) ? net1000 : 0) / 1000;
  if (net >= 0) return Math.min(4, Math.floor(net / 12));
  return Math.max(-4, Math.ceil(net / 12));
}
