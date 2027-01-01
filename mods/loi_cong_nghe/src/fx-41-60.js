// Hiệu ứng lõi 41-60 — chuyển từ groups/cores-41-60.js sang contract fx.
// Số liệu giữ nguyên thiết kế; expect-hash patch game 0.3.7c.
// Lõi đánh đổi 46/48/56: debuff chỉ áp khi patch thưởng còn sống (engine
// gỡ fx.debuff / api.debuffSuspended). 42/58 thưởng+giá cùng một hook.
// Hồi sinh lõi 50: tối đa đúng 1 lần/trận (WeakMap theo object trận), nhường
// Bất khuất (endure) của game dùng trước; Bất Tử+Niết Bàn bị loại trừ ở pool.
import { fin, clamp, grantItem, recipeDef, materialEntries, defOf, normCells } from './fx-shared.js';

const HARMFUL_STATUS = ['poison', 'burn', 'bleed', 'chill', 'sunder', 'decay', 'shieldBreak'];
// Trạng thái trong trận của lõi 47/50, khóa theo object TranState (không ghi save).
const battleState = new WeakMap();
const bsOf = (s) => {
  let b = battleState.get(s);
  if (!b) { b = { shield47: false, revived50: false, buffUntilHiep: -1 }; battleState.set(s, b); }
  return b;
};
const isPlayerHolder = (u) => !!u && typeof u === 'object' && ('linhLuc' in u || u.ma === 'ta');

// Lõi 56: dời 5 điểm % từ ô thành công sang ô hỏng.
function shiftSuccessToFail(cells, pp) {
  const out = { ...cells };
  const okKeys = ['ha', 'trung', 'thuong', 'cuc'];
  const okMass = okKeys.reduce((s, k) => s + (fin(out[k]) ? out[k] : 0), 0);
  if (okMass <= 0) return out;
  const move = Math.min(pp, okMass);
  for (const k of okKeys) if (fin(out[k])) out[k] -= move * (out[k] / okMass);
  out.hong = (fin(out.hong) ? out.hong : 0) + move;
  return out;
}
// Lõi 60 (exam): đỗ = thuong+cuc; dời tối đa 15 điểm % từ ô trượt sang ô đỗ, trần đỗ 95%.
function shiftExamPass(cells, pp) {
  const out = { ...cells };
  const failKeys = ['hong_nang', 'hong', 'ha', 'trung'];
  const passMass = (fin(out.thuong) ? out.thuong : 0) + (fin(out.cuc) ? out.cuc : 0);
  const failMass = failKeys.reduce((s, k) => s + (fin(out[k]) ? out[k] : 0), 0);
  const move = Math.min(pp, failMass, Math.max(0, 0.95 - passMass));
  if (move <= 0 || failMass <= 0) return out;
  for (const k of failKeys) if (fin(out[k])) out[k] -= move * (out[k] / failMass);
  if (passMass > 0) {
    out.thuong = (out.thuong || 0) + move * ((out.thuong || 0) / passMass);
    out.cuc = (out.cuc || 0) + move * ((out.cuc || 0) / passMass);
  } else {
    out.thuong = (out.thuong || 0) + move;
  }
  return out;
}

export const FX_41_60 = {
  // 41 Tiên Phong Thân Pháp
  tien_phong_than_phap: { sheet: { speed: 8, spiritPerTurn: 0.06 } },
  // 42 Thể Phách Phá Quân (đánh đổi, cùng hook damage)
  the_phach_pha_quan: {
    hooks: {
      damage: (input) => {
        const body = typeof input.skill?.body === 'boolean' ? input.skill.body : undefined;
        if (input.attacker?.ma !== 'ta' || body === undefined || !fin(input.value)) return input.value;
        return Math.max(0, input.value * (body ? 1.20 : 0.90));
      },
    },
  },
  // 43 Ngưng Tâm Kháng Hiệu (bỏ qua mark:<ấn>, không cắt buff tự ban)
  ngung_tam_khang_hieu: {
    hooks: {
      effectChance: (input) => {
        if (!fin(input.value)) return input.value;
        const isMark = typeof input.effect === 'string' && input.effect.startsWith('mark:');
        if (input.target?.ma === 'ta' && input.attacker?.ma !== 'ta' && !isMark) {
          return clamp(input.value * 0.75, 0, 1);
        }
        return input.value;
      },
    },
  },
  // 44 Đan Điền Sung Mãn
  dan_dien_sung_man: { sheet: { spiritPerTurn: 0.12, spiritMax: 0.18 } },
  // 45 Dị Hiệu Phụ Thể (+10 điểm %, trần game 85%)
  di_hieu_phu_the: {
    hooks: {
      effectChance: (input) => {
        if (!fin(input.value)) return input.value;
        const isMark = typeof input.effect === 'string' && input.effect.startsWith('mark:');
        if (input.attacker?.ma === 'ta' && input.target?.ma !== 'ta' && !isMark) {
          return clamp(Math.min(0.85, input.value + 0.10), 0, 1);
        }
        return input.value;
      },
    },
  },
  // 46 Xuyên Giáp Thần Châm (đánh đổi; giá gỡ khi patch computeDamage hỏng)
  xuyen_giap_than_cham: {
    debuff: { sheet: { guard: -0.04 } },
    patches: [
      { path: 'core/combat/damage', name: 'computeDamage', expect: 'd68e8763', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (s, a, b, power, he, body, skillId, preview, pierce) {
          const isPlayer = !!(s && a && s.ta === a);
          let pierceOut = pierce;
          if (isPlayer && isOwned()) pierceOut = Math.min(0.60, (fin(pierce) ? pierce : 0) + 0.35);
          return orig.call(this, s, a, b, power, he, body, skillId, preview, pierceOut);
        } },
    ],
  },
  // 47 Khai Trận Hộ Thuẫn (khiên 18% máu tối đa, trần khiên 60%, 1 lần/trận)
  khai_tran_ho_thuan: {
    patches: [
      { path: 'core/combat/setup', name: 'applyOpeningStatus', expect: '1b968488', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (s, list) {
          const r = orig.call(this, s, list);
          grantOpeningShield(s, isOwned);
          return r;
        } },
      { path: 'core/combat/turn', name: 'beginPlayerTurn', expect: '1a48835c', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (s) {
          grantOpeningShield(s, isOwned);
          return orig.call(this, s);
        } },
    ],
  },
  // 48 Sát Ý Bạo Kích (đánh đổi; giá gỡ khi patch computeDamage hỏng)
  sat_y_bao_kich: {
    debuff: { sheet: { maxHp: -0.12 } },
    patches: [
      { path: 'core/combat/damage', name: 'computeDamage', expect: 'd68e8763', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (s, a, b, power, he, body, skillId, preview, pierce) {
          let dmg = orig.call(this, s, a, b, power, he, body, skillId, preview, pierce);
          const isPlayer = !!(s && a && s.ta === a);
          if (isPlayer && isOwned() && fin(dmg) && dmg > 0) {
            // Preview hiện kỳ vọng x1,30; đòn thật roll 30% x2,0 (không có
            // h.random ở tầng patch — Math.random, xem DEVIATIONS nhóm 41-60).
            dmg *= preview ? 1.30 : (Math.random() < 0.30 ? 2.0 : 1);
          }
          return dmg;
        } },
    ],
  },
  // 49 Kháng Pháp Kim Thân (pháp thuật -22%, thể tu -8%; DoT không qua hook)
  khang_phap_kim_than: {
    hooks: {
      damage: (input) => {
        const body = typeof input.skill?.body === 'boolean' ? input.skill.body : undefined;
        if (input.target?.ma !== 'ta' || input.attacker?.ma === 'ta' || body === undefined || !fin(input.value)) {
          return input.value;
        }
        return Math.max(0, input.value * (body ? 0.92 : 0.78));
      },
    },
  },
  // 50 Niết Bàn Nhất Mệnh (1 lần hồi sinh/trận từ mod)
  niet_ban_nhat_menh: {
    patches: [
      { path: 'core/combat/damage', name: 'settleFallen', expect: 'b7a29e9a', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (s) {
          try {
            if (isOwned() && s && s.ta && !s.pvp && !s.spectate && !s.ketThuc) {
              const ta = s.ta;
              const bs = bsOf(s);
              const maxHp = ta.khiHuyetToiDa;
              if (!bs.revived50 && fin(ta.khiHuyet) && ta.khiHuyet <= 0 && fin(maxHp) && maxHp > 0) {
                const endureReady = !ta.endureUsed
                  && Array.isArray(ta.statuses)
                  && ta.statuses.some((st) => st && st.kind === 'endure' && st.turns > 0);
                if (!endureReady) {
                  bs.revived50 = true;
                  ta.khiHuyet = Math.max(1, Math.round(maxHp * 0.35));
                  if (fin(ta.hoThuan)) ta.hoThuan = Math.min(maxHp * 0.60, ta.hoThuan + maxHp * 0.20);
                  if (Array.isArray(ta.statuses)) {
                    ta.statuses = ta.statuses.filter((st) => st && !HARMFUL_STATUS.includes(st.kind));
                  }
                  delete ta.khongChe;
                  ta.frozen = false;
                  ta.matLuotThem = 0;
                  bs.buffUntilHiep = (fin(s.hiep) ? s.hiep : 0) + 2;
                  if (Array.isArray(s.nhatKy)) {
                    s.nhatKy.push('【Niết Bàn Nhất Mệnh】 Ngươi gục xuống rồi lại đứng dậy, khí huyết hồi 35%, hộ thuẫn dựng lên, sát thương +20% trong 3 lượt!');
                  }
                }
              }
            }
          } catch (e) {
            getApi().log(`【Tu tiên nhưng tôi có Hextech】 Lõi 50 lỗi khi xét hồi sinh: ${e?.message || e}`);
          }
          return orig.call(this, s);
        } },
      { path: 'core/combat/damage', name: 'computeDamage', expect: 'd68e8763', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (s, a, b, power, he, body, skillId, preview, pierce) {
          let dmg = orig.call(this, s, a, b, power, he, body, skillId, preview, pierce);
          const isPlayer = !!(s && a && s.ta === a);
          if (isPlayer && isOwned() && fin(dmg) && dmg > 0) {
            const bs = battleState.get(s);
            if (bs && fin(s.hiep) && s.hiep <= bs.buffUntilHiep) dmg *= 1.20;
          }
          return dmg;
        } },
    ],
  },
  // 51 Linh Điền Sung Túc (30% +1 cây, roll 1 lần mỗi sự kiện thu hoạch một loại)
  linh_dien_sung_tuc: {
    events: {
      itemGained: (ctx, payload, api) => {
        if (payload?.source !== 'harvest' || !(payload.count > 0) || !payload.id) return;
        if (api.random() < 0.30 && grantItem(api, payload.id, 1)) {
          api.log('【Linh Điền Sung Túc】 Thu hoạch dôi thêm 1 cây.');
        }
      },
    },
  },
  // 52 Tay Nghề Thuần Thục
  tay_nghe_thuan_thuc: {
    patches: [
      { path: 'core/progress/craft_base', name: 'batchExp', expect: 'e2e3e177', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (bac, grade, kq) {
          const v = orig.call(this, bac, grade, kq);
          return isOwned() && fin(v) && v > 0 ? v * 1.25 : v;
        } },
    ],
  },
  // 53 Mắt Thợ Tìm Mạch (nguyên liệu chồng lõi 76: lấy hệ số lớn hơn, maxGroup)
  mat_tho_tim_mach: {
    stats: { khi_van: 5 },
    drop: [
      { mult: 1.3, filter: (input, api) => ['linh_duoc', 'yeu_tai'].includes(defOf(api, input.item)?.loai) },
      { mult: 1.3, maxGroup: 'nguyen_lieu_drop', filter: (input, api) => defOf(api, input.item)?.loai === 'nguyen_lieu' },
    ],
  },
  // 54 Vớt Phế Hoàn Liệu
  vot_phe_hoan_lieu: {
    events: {
      craft: (ctx, payload, api) => {
        if (payload?.kind !== 'batch' || !['hong', 'hong_nang'].includes(payload.result)) return;
        const def = recipeDef(api, payload.recipe);
        if (!def) {
          api.log('【Vớt Phế Hoàn Liệu】 Không đọc được công thức của mẻ hỏng để hoàn liệu.');
          return;
        }
        const side = materialEntries(def.phu || def.side_materials || def.lieu_phu);
        const main = materialEntries(def.chu || def.main_materials || def.lieu_chinh);
        if (side.length) {
          if (grantItem(api, side[0].id, 1)) api.log('【Vớt Phế Hoàn Liệu】 Hoàn lại 1 nguyên liệu phụ từ mẻ hỏng.');
        } else if (main.length && api.random() < 0.40) {
          const cheapest = main.slice().sort(
            (x, y) => (api.item(x.id)?.gia ?? Infinity) - (api.item(y.id)?.gia ?? Infinity))[0];
          if (grantItem(api, cheapest.id, 1)) api.log('【Vớt Phế Hoàn Liệu】 Vớt lại được 1 nguyên liệu chính từ phế liệu.');
        }
      },
    },
  },
  // 55 Phù Tâm Thông Suốt
  phu_tam_thong_suot: {
    patches: [
      { path: 'core/character/schoolPassive', name: 'talismanPowerFactor', expect: '433e041e', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (u) {
          const v = orig.call(this, u);
          return isOwned() && isPlayerHolder(u) && fin(v) ? v * 1.10 : v;
        } },
      { path: 'core/character/schoolPassive', name: 'talismanCostFor', expect: '98407faa', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (base, u) {
          const v = orig.call(this, base, u);
          return isOwned() && isPlayerHolder(u) && fin(v) ? v * 0.85 : v;
        } },
    ],
  },
  // 56 Cấp Tốc Khai Lò (đánh đổi; giá gỡ khi patch batchYearsOf hỏng)
  cap_toc_khai_lo: {
    hooks: {
      craftDistribution: (input, api) => {
        if (input.kind !== 'batch' || api.debuffSuspended()) return input.value;
        const c = normCells(input.value);
        return c ? shiftSuccessToFail(c, 0.05) : input.value;
      },
    },
    patches: [
      { path: 'core/progress/craft_base', name: 'batchYearsOf', expect: '61b4aee0', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (ctx, craft, grade, hoa) {
          const v = orig.call(this, ctx, craft, grade, hoa);
          return isOwned() && fin(v) && v > 0 ? v * 0.75 : v;
        } },
    ],
  },
  // 57 Phù Khố Tích Trữ
  phu_kho_tich_tru: {
    events: {
      itemGained: (ctx, payload, api) => {
        if (payload?.source !== 'craft' || !(payload.count > 0) || !payload.id) return;
        if (api.item(payload.id)?.loai === 'phu_luc' && grantItem(api, payload.id, 1)) {
          api.log('【Phù Khố Tích Trữ】 Mẻ phù dôi thêm 1 lá cùng loại.');
        }
      },
    },
  },
  // 58 Thương Hiệu Tông Sư (đánh đổi, cùng hook price)
  thuong_hieu_tong_su: {
    price: { sell: 0.25, filter: (input, api) => ['dan_duoc', 'phu_luc', 'phap_khi'].includes(defOf(api, input.item)?.loai) },
    debuff: { price: { buy: 0.10, filter: (input, api) => ['linh_duoc', 'nguyen_lieu'].includes(defOf(api, input.item)?.loai) } },
  },
  // 59 Bản Mệnh Huyết Dưỡng
  ban_menh_huyet_duong: {
    patches: [
      { path: 'core/character/natal', name: 'addNatalExp', expect: 'da303373', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (nv, delta) {
          const d = isOwned() && fin(delta) && delta > 0 ? delta * 2 : delta;
          return orig.call(this, nv, d);
        } },
      { path: 'core/character/natal', name: 'refineQuote', expect: 'f07b66a4', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (...args) {
          const q = orig.apply(this, args);
          return isOwned() && q && fin(q.essence) ? { ...q, essence: q.essence * 0.70 } : q;
        } },
      { path: 'core/character/natal', name: 'ascendQuote', expect: 'fac5ee1c', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (...args) {
          const q = orig.apply(this, args);
          return isOwned() && q && fin(q.essence) ? { ...q, essence: q.essence * 0.70 } : q;
        } },
      { path: 'core/character/natal', name: 'applyRefine', expect: 'ae9c97cc', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (nv, ...rest) {
          const r = orig.call(this, nv, ...rest);
          if (isOwned() && r && fin(r.burned)) refundBurn(nv, r.burned);
          return r;
        } },
      { path: 'core/character/natal', name: 'applyAscend', expect: 'ce6002e5', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (nv, ...rest) {
          const r = orig.call(this, nv, ...rest);
          if (isOwned() && r && fin(r.burned)) refundBurn(nv, r.burned);
          return r;
        } },
      { path: 'core/character/natal', name: 'applyTemper', expect: 'f0480bc3', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (nv) {
          const before = nv && fin(nv.lifespanLost) ? nv.lifespanLost : undefined;
          const r = orig.call(this, nv);
          if (isOwned() && before !== undefined && fin(nv.lifespanLost)) refundBurn(nv, nv.lifespanLost - before);
          return r;
        } },
    ],
  },
  // 60 Bách Nghệ Quy Tông
  bach_nghe_quy_tong: {
    craft: { professions: 'all', fn: (input) => {
      if (input.kind !== 'exam') return input.value;
      const c = normCells(input.value);
      return c ? shiftExamPass(c, 0.15) : input.value;
    } },
    patches: [
      { path: 'core/progress/craft_base', name: 'batchExp', expect: 'e2e3e177', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (bac, grade, kq) {
          const v = orig.call(this, bac, grade, kq);
          return isOwned() && fin(v) && v > 0 ? v * 2 : v;
        } },
    ],
    events: {
      breakthrough: (ctx, payload, api) => {
        if (!payload?.success) return;
        const realm = api.realm;
        if (realm <= api.flag('last_realm', -1)) return;
        api.setFlag('last_realm', realm);
        let pool = [];
        try {
          const crafting = api.tt?.core?.['progress/crafting'];
          for (const prof of ['luyen_dan', 'che_phu', 'luyen_bao', 'tran_phap']) {
            const list = crafting.teachableRecipes(ctx, prof, realm + 1);
            if (Array.isArray(list)) {
              pool.push(...list.map((e) => (typeof e === 'string' ? e : e?.id)).filter(Boolean));
            }
          }
        } catch (e) {
          api.log(`【Bách Nghệ Quy Tông】 Không liệt kê được đơn phương chưa biết: ${e?.message || e}`);
        }
        pool = [...new Set(pool)];
        if (pool.length) {
          const pick = pool[Math.min(pool.length - 1, Math.floor(api.random() * pool.length))];
          api.applyEffects([{ hoc_don_phuong: pick }]);
          api.log(`【Bách Nghệ Quy Tông】 Đột phá cảnh giới mới, lĩnh ngộ thêm đơn phương ${pick}.`);
        } else {
          api.log('【Bách Nghệ Quy Tông】 Cảnh giới này không còn đơn phương chưa biết đúng phẩm để học.');
        }
      },
    },
  },
};

function grantOpeningShield(s, isOwned) {
  if (!isOwned() || !s || !s.ta || s.pvp || s.spectate) return;
  const bs = bsOf(s);
  if (bs.shield47) return;
  const ta = s.ta;
  if (!fin(ta.khiHuyetToiDa) || ta.khiHuyetToiDa <= 0 || !fin(ta.hoThuan)) return;
  bs.shield47 = true;
  ta.hoThuan = Math.min(ta.khiHuyetToiDa * 0.60, ta.hoThuan + ta.khiHuyetToiDa * 0.18);
}
function refundBurn(nv, burned) {
  if (!nv || !fin(burned) || burned <= 0) return;
  if (fin(nv.lifespanLost)) nv.lifespanLost = Math.max(0, nv.lifespanLost - burned * 0.30);
  else if (fin(nv.thoNguyenThem)) nv.thoNguyenThem += burned * 0.30;
}
