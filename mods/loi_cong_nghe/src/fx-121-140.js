// Hiệu ứng lõi 121-140 (Nhóm 3: Nghề chế tạo / Thu thập / Bản mệnh) —
// số sau cân bằng lại 2027-01-01, game 0.3.7c, theo CONTRACT.md.
// Khi tích hợp vào pack/loi_cong_nghe/src/ đổi import dưới thành './fx-shared.js'.
// Patch (expect 0.3.7c từ patchable-0.3.7c.json, đã đối chiếu trực tiếp):
// 126/139 core/character/natal.addNatalExp da303373 (reward),
// 137 core/progress/craft_base.batchYearsOf 61b4aee0 (debuff — giá thời gian),
// 140 core/progress/craft_base.batchExp e2e3e177 (reward — phần exp).
// Modifier/craft.fn/patch wrap thuần: chỉ đọc api.readFlag, không random/ghi state.
// Mọi ghi state ở events/tick. Sản phẩm dôi cấp qua add_item (source:'mod' phía
// game) và mọi handler itemGained lọc bỏ source:'mod' nên không tự nuôi chuỗi.
import { fin, clamp, grantItem, grantBac, stoneTierAmount, normCells, shiftSuccessToTrung } from './fx-shared.js';

const ALL4 = ['luyen_dan', 'che_phu', 'luyen_bao', 'tran_phap'];
const SUCCESS = ['ha', 'trung', 'thuong', 'cuc'];
const isBatch = (p) => !!p && p.kind === 'batch';
const isSuccess = (p) => isBatch(p) && SUCCESS.includes(p.result);
const countOf = (p) => Math.max(0, Math.trunc(fin(p?.count) ? p.count : 1));
const loaiOf = (api, id) => { try { return api.item(id)?.loai; } catch (e) { return undefined; } };
const flagInt = (api, key, d = 0) => Math.trunc(api.flag(key, d));
const readInt = (api, key, d = 0) => Math.trunc(api.readFlag(key, d));

// statusLine(run) không biết idx (append sau các nhóm khác) nên quét flag theo
// hậu tố key duy nhất tiền tố g3_ — không phụ thuộc thứ tự tích hợp.
function statusFlag(run, key, d = 0) {
  const flags = run?.flags;
  if (!flags) return d;
  const suffix = `_${key}`;
  for (const k of Object.keys(flags)) {
    if (k.startsWith('loi_cong_nghe_c_') && k.endsWith(suffix) && fin(flags[k])) return Math.trunc(flags[k]);
  }
  return d;
}

// Linh thạch theo bậc, không bịa hệ số khi stoneTierAmount biến mất (mẫu fx-61-80).
function grantBacStrict(api, bac, coreName) {
  const stones = grantBac(api, bac, false);
  if (stones === null) {
    api.log(`【${coreName}】 Không tìm thấy stoneTierAmount của game — thưởng linh thạch ${bac} bậc đang hoãn, cần cập nhật mod theo bản game.`);
    return 0;
  }
  if (stones > 0) api.log(`【${coreName}】 Nhận linh thạch ${bac} bậc (${stones} linh thạch).`);
  return stones;
}
function warnOnce(api, key, msg) {
  if (flagInt(api, key, 0)) return;
  api.setFlag(key, 1);
  api.log(msg);
}

// --- Sản phẩm đầu mẻ: itemGained(source:'craft') đầu tiên kể từ event craft
// trước (game cấp thành phẩm trước, nguyên liệu dôi sau — mẫu lõi 15/16/18).
// Engine dispatch cùng một payload object cho mọi lõi nên snapshot một lần.
let firstCraftGain = null;
let lastCraftPayload = null;
let craftSnapshot = null;
function captureGain(payload) {
  if (!payload || payload.source !== 'craft' || !payload.id) return;
  if (!firstCraftGain) firstCraftGain = { id: payload.id, count: Math.max(1, countOf(payload)) };
}
function gainFor(payload) {
  if (payload !== lastCraftPayload) {
    lastCraftPayload = payload;
    craftSnapshot = firstCraftGain;
    firstCraftGain = null;
  }
  return craftSnapshot;
}
const gainEvents = (onCraft) => ({
  itemGained: (ctx, payload) => captureGain(payload),
  craft: onCraft,
});

// --- Helper phân phối 6 ô (thuần) ---
// Dời đồng thời theo tỉ lệ ô nguồn gốc: moves = [[từ, đến, tỉ lệ], ...].
function shiftQuality(c, moves) {
  const delta = {};
  for (const [from, to, frac] of moves) {
    const move = (c[from] || 0) * frac;
    delta[from] = (delta[from] || 0) - move;
    delta[to] = (delta[to] || 0) + move;
  }
  for (const k of Object.keys(delta)) c[k] = Math.max(0, (c[k] || 0) + delta[k]);
  return c;
}
// Ô hỏng nặng nhân mult, lấy từ ô hỏng thường, kẹp không vượt tổng hỏng.
function hongNangMult(c, mult) {
  const add = Math.min(c.hong, c.hong_nang * (mult - 1));
  if (add > 0) { c.hong_nang += add; c.hong -= add; }
  return c;
}
// Trừ pp điểm % thành công (dời tỉ lệ từ các ô thành công sang ô hỏng).
function shiftSuccessDown(c, pp) {
  const okMass = SUCCESS.reduce((s, k) => s + c[k], 0);
  const move = Math.min(pp, okMass);
  if (!(move > 0) || !(okMass > 0)) return c;
  for (const k of SUCCESS) c[k] -= move * (c[k] / okMass);
  c.hong += move;
  return c;
}
// craft.fn chuẩn: chỉ mẻ batch, chuẩn hóa 6 ô, fn sửa tại chỗ.
const craftFn = (professions, fn) => ({
  professions,
  fn: (input, api) => {
    if (input.kind !== 'batch') return input.value;
    const c = normCells(input.value);
    if (!c) return input.value;
    fn(c, api, input);
    return c;
  },
});
// Tích ấn từ itemUsed: đủ `need` món nạp 1 ấn, trần `cap` ấn; đầy ấn thì
// tiến độ kẹp ở need-1 (dùng thêm không tích trữ vô hạn).
function accumulateSeal(api, progKey, sealKey, amount, need, cap) {
  let prog = flagInt(api, progKey, 0) + amount;
  let seals = flagInt(api, sealKey, 0);
  while (prog >= need && seals < cap) { seals += 1; prog -= need; }
  if (seals >= cap) prog = Math.min(prog, need - 1);
  api.setFlag(progKey, prog);
  api.setFlag(sealKey, seals);
  return seals;
}

export const FX_121_140 = {
  // 121 Thập Lò Tích Hỏa — chuỗi 10 mẻ thành công, mẻ thứ 10 dôi +2 (khí: 8 bậc)
  thap_lo_tich_hoa: {
    events: gainEvents((ctx, payload, api) => {
      const gain = gainFor(payload);
      if (!isSuccess(payload)) return;
      const count = flagInt(api, 'g3_tich_hoa', 0) + 1;
      if (count < 10) { api.setFlag('g3_tich_hoa', count); return; }
      api.setFlag('g3_tich_hoa', 0);
      if (payload.profession === 'luyen_bao') {
        grantBacStrict(api, 8, 'Thập Lò Tích Hỏa');
      } else if (gain && grantItem(api, gain.id, 2)) {
        api.log('【Thập Lò Tích Hỏa】 Mẻ thứ 10 tích đủ hỏa: dôi thêm 2 sản phẩm cùng loại.');
      } else {
        warnOnce(api, 'g3_warn_121', '【Thập Lò Tích Hỏa】 Không bắt được sản phẩm của mẻ thứ 10 để cấp dôi — cần kiểm tra thứ tự event craft/itemGained trong game.');
      }
    }),
    statusLine: (run) => `Tích Hỏa: ${statusFlag(run, 'g3_tich_hoa', 0)}/10 mẻ.`,
  },

  // 122 Nhặt Rơi Gom Mạch — gom 15 món thu thập, +1 món chốt chuỗi
  nhat_roi_gom_mach: {
    events: {
      itemGained: (ctx, payload, api) => {
        if (!payload?.id || payload.source === 'mod') return;
        if (!['harvest', 'loot'].includes(payload.source)) return;
        if (!['linh_duoc', 'nguyen_lieu', 'yeu_tai'].includes(loaiOf(api, payload.id))) return;
        let total = flagInt(api, 'g3_gom_mach', 0) + countOf(payload);
        let bonus = 0;
        while (total >= 15) { total -= 15; bonus += 1; }
        api.setFlag('g3_gom_mach', total);
        if (bonus > 0 && grantItem(api, payload.id, bonus)) {
          api.log(`【Nhặt Rơi Gom Mạch】 Gom đủ mạch: +${bonus} món cùng loại món chốt chuỗi.`);
        }
      },
    },
    statusLine: (run) => `Gom Mạch: ${statusFlag(run, 'g3_gom_mach', 0)}/15 món.`,
  },

  // 123 Phế Liệu Phân Loại — hỏng +1 / hỏng nặng +2 điểm, 4 điểm đổi 6 bậc
  phe_lieu_phan_loai: {
    events: {
      craft: (ctx, payload, api) => {
        if (!isBatch(payload) || !['hong', 'hong_nang'].includes(payload.result)) return;
        let points = flagInt(api, 'g3_diem_phe', 0) + (payload.result === 'hong_nang' ? 2 : 1);
        while (points >= 4) {
          if (grantBacStrict(api, 6, 'Phế Liệu Phân Loại') <= 0) break; // hoãn: giữ điểm
          points -= 4;
        }
        api.setFlag('g3_diem_phe', points);
      },
    },
    statusLine: (run) => `Điểm phế: ${statusFlag(run, 'g3_diem_phe', 0)}/4.`,
  },

  // 124 Chu Sa Dưỡng Bút — chuỗi thắng chế phù, tối đa 4 tầng × +3pp, hỏng mất hết
  chu_sa_duong_but: {
    craft: craftFn(['che_phu'], (c, api) => {
      const tiers = clamp(readInt(api, 'g3_duong_but', 0), 0, 4);
      if (tiers > 0) shiftSuccessToTrung(c, 0.03 * tiers);
    }),
    events: {
      craft: (ctx, payload, api) => {
        if (!isBatch(payload) || payload.profession !== 'che_phu') return;
        if (SUCCESS.includes(payload.result)) {
          api.setFlag('g3_duong_but', Math.min(4, flagInt(api, 'g3_duong_but', 0) + 1));
        } else if (['hong', 'hong_nang'].includes(payload.result)) {
          api.setFlag('g3_duong_but', 0);
        }
      },
    },
    statusLine: (run) => {
      const t = clamp(statusFlag(run, 'g3_duong_but', 0), 0, 4);
      return `Dưỡng bút: ${t}/4 tầng (+${t * 3} điểm % chế phù).`;
    },
  },

  // 125 Khoáng Mạch Cổ Phần — 5 nguyên liệu/cổ phần (tối đa 6), lãi 1 bậc/cổ phần/5 năm
  khoang_mach_co_phan: {
    events: {
      itemGained: (ctx, payload, api) => {
        if (!payload?.id || payload.source === 'mod') return;
        if (!['harvest', 'loot'].includes(payload.source)) return;
        if (loaiOf(api, payload.id) !== 'nguyen_lieu') return;
        let shares = flagInt(api, 'g3_co_phan', 0);
        let pending = flagInt(api, 'g3_gop_co_phan', 0) + countOf(payload);
        while (pending >= 5 && shares < 6) { shares += 1; pending -= 5; }
        if (shares >= 6) pending = 0; // đủ trần: nguyên liệu thừa không góp nữa
        api.setFlag('g3_co_phan', shares);
        api.setFlag('g3_gop_co_phan', pending);
      },
    },
    tick: (ctx, years, api) => {
      const shares = clamp(flagInt(api, 'g3_co_phan', 0), 0, 6);
      if (shares > 0) grantBacStrict(api, shares, 'Khoáng Mạch Cổ Phần');
    },
    statusLine: (run) => {
      const s = clamp(statusFlag(run, 'g3_co_phan', 0), 0, 6);
      return `Cổ phần: ${s}/6 (lãi ${s} bậc/5 năm), đang góp ${statusFlag(run, 'g3_gop_co_phan', 0)}/5 món.`;
    },
  },

  // 126 Ấn Văn Sơ Khắc — 10 mẻ khí/tầng (tối đa 3), tâm huyết +10%/tầng
  an_van_so_khac: {
    events: {
      craft: (ctx, payload, api) => {
        if (!isSuccess(payload) || payload.profession !== 'luyen_bao') return;
        let tier = flagInt(api, 'g3_an_van_tang', 0);
        if (tier >= 3) return;
        let count = flagInt(api, 'g3_an_van_me', 0) + 1;
        if (count >= 10) {
          tier += 1; count = 0;
          api.log(`【Ấn Văn Sơ Khắc】 Khắc thêm tầng Ấn Văn ${tier}/3: tâm huyết bản mệnh +${tier * 10}%.`);
        }
        api.setFlag('g3_an_van_tang', tier);
        api.setFlag('g3_an_van_me', count);
      },
    },
    patches: [
      { path: 'core/character/natal', name: 'addNatalExp', expect: 'da303373', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (nv, delta) {
          const tier = isOwned() ? clamp(readInt(getApi(), 'g3_an_van_tang', 0), 0, 3) : 0;
          const d = tier > 0 && fin(delta) && delta > 0 ? delta * (1 + 0.10 * tier) : delta;
          return orig.call(this, nv, d);
        } },
    ],
    statusLine: (run) => {
      const t = clamp(statusFlag(run, 'g3_an_van_tang', 0), 0, 3);
      return t >= 3
        ? 'Ấn Văn: tầng 3/3 (tâm huyết +30%).'
        : `Ấn Văn: tầng ${t}/3 (mẻ khí ${statusFlag(run, 'g3_an_van_me', 0)}/10 tới tầng sau).`;
    },
  },

  // 127 Giống Tốt Lưu Chủng — điểm giống = phẩm cây, đủ 20 dôi 1 cây chốt chuỗi
  giong_tot_luu_chung: {
    events: {
      itemGained: (ctx, payload, api) => {
        if (!payload?.id || payload.source !== 'harvest') return;
        const def = (() => { try { return api.item(payload.id); } catch (e) { return null; } })();
        if (def?.loai !== 'linh_duoc') return;
        const pham = fin(def.pham_cap) && def.pham_cap >= 1 ? Math.trunc(def.pham_cap) : 1;
        let points = flagInt(api, 'g3_diem_giong', 0) + pham * countOf(payload);
        let bonus = 0;
        while (points >= 20) { points -= 20; bonus += 1; }
        api.setFlag('g3_diem_giong', points);
        if (bonus > 0 && grantItem(api, payload.id, bonus)) {
          api.log(`【Giống Tốt Lưu Chủng】 Lưu chủng đủ điểm: dôi thêm ${bonus} cây cùng loại.`);
        }
      },
    },
    statusLine: (run) => `Điểm giống: ${statusFlag(run, 'g3_diem_giong', 0)}/20.`,
  },

  // 128 Lò Nổ Hoàn Hồn (đánh đổi cùng craft.fn) — ép phẩm, hỏng nặng ×1,5,
  // hỏng nặng 50% nhặt tàn hỏa đổi 8 bậc
  lo_no_hoan_hon: {
    craft: craftFn('all', (c) => {
      shiftQuality(c, [['thuong', 'cuc', 0.50], ['ha', 'thuong', 0.40]]);
      hongNangMult(c, 1.5);
    }),
    events: {
      craft: (ctx, payload, api) => {
        if (!isBatch(payload) || payload.result !== 'hong_nang') return;
        if (api.random() < 0.50) grantBacStrict(api, 8, 'Lò Nổ Hoàn Hồn (tàn hỏa)');
      },
    },
  },

  // 129 Đan Phù Hoán Chuyển — 3 viên đan dùng → 1 ấn (tối đa 2), mẻ phù thắng tiêu ấn dôi +1
  dan_phu_hoan_chuyen: {
    events: {
      ...gainEvents((ctx, payload, api) => {
        const gain = gainFor(payload);
        if (!isSuccess(payload) || payload.profession !== 'che_phu') return;
        const seals = flagInt(api, 'g3_an_hoan_chuyen', 0);
        if (seals <= 0) return;
        if (gain && grantItem(api, gain.id, 1)) {
          api.setFlag('g3_an_hoan_chuyen', seals - 1);
          api.log('【Đan Phù Hoán Chuyển】 Tiêu 1 ấn Hoán Chuyển: mẻ phù dôi thêm 1 lá cùng loại.');
        } else {
          warnOnce(api, 'g3_warn_129', '【Đan Phù Hoán Chuyển】 Không bắt được sản phẩm mẻ phù để cấp dôi — ấn được giữ lại.');
        }
      }),
      itemUsed: (ctx, payload, api) => {
        if (!payload?.id || loaiOf(api, payload.id) !== 'dan_duoc') return;
        accumulateSeal(api, 'g3_duoc_luc', 'g3_an_hoan_chuyen', Math.max(1, countOf(payload)), 3, 2);
      },
    },
    statusLine: (run) => `Dược lực ${statusFlag(run, 'g3_duoc_luc', 0)}/3 · ấn Hoán Chuyển ${statusFlag(run, 'g3_an_hoan_chuyen', 0)}/2.`,
  },

  // 130 Trận Văn Tích Lũy — 4 mẻ trận/tầng (tối đa 4), mỗi tầng dời 10%/10%
  tran_van_tich_luy: {
    craft: craftFn(['tran_phap'], (c, api) => {
      const tier = clamp(readInt(api, 'g3_tran_van_tang', 0), 0, 4);
      if (tier > 0) shiftQuality(c, [['trung', 'thuong', 0.10 * tier], ['thuong', 'cuc', 0.10 * tier]]);
    }),
    events: {
      craft: (ctx, payload, api) => {
        if (!isSuccess(payload) || payload.profession !== 'tran_phap') return;
        let tier = flagInt(api, 'g3_tran_van_tang', 0);
        if (tier >= 4) return;
        let count = flagInt(api, 'g3_tran_van_me', 0) + 1;
        if (count >= 4) {
          tier += 1; count = 0;
          api.log(`【Trận Văn Tích Lũy】 Lên tầng Trận Văn ${tier}/4.`);
        }
        api.setFlag('g3_tran_van_tang', tier);
        api.setFlag('g3_tran_van_me', count);
      },
    },
    statusLine: (run) => {
      const t = clamp(statusFlag(run, 'g3_tran_van_tang', 0), 0, 4);
      return t >= 4
        ? 'Trận Văn: tầng 4/4 (dời ô 40%/40%).'
        : `Trận Văn: tầng ${t}/4 (mẻ trận ${statusFlag(run, 'g3_tran_van_me', 0)}/4 tới tầng sau).`;
    },
  },

  // 131 Thu Hoạch Theo Mùa — mùa luân chuyển mỗi tick 5 năm từ lúc chọn (Xuân trước)
  thu_hoach_theo_mua: {
    craft: craftFn('all', (c, api) => {
      if (readInt(api, 'g3_mua', 0) === 3) shiftSuccessToTrung(c, 0.10); // Đông
    }),
    events: {
      itemGained: (ctx, payload, api) => {
        if (!payload?.id || payload.source === 'mod' || !(countOf(payload) > 0)) return;
        const season = flagInt(api, 'g3_mua', 0);
        const loai = loaiOf(api, payload.id);
        const inSeason =
          (season === 0 && payload.source === 'harvest' && loai === 'linh_duoc') ||
          (season === 1 && payload.source === 'loot' && loai === 'yeu_tai') ||
          (season === 2 && ['harvest', 'loot'].includes(payload.source) && loai === 'nguyen_lieu');
        if (inSeason && api.random() < 0.50 && grantItem(api, payload.id, 1)) {
          api.log('【Thu Hoạch Theo Mùa】 Đúng mùa thu hoạch: dôi thêm 1 món cùng loại.');
        }
      },
    },
    tick: (ctx, years, api) => {
      api.setFlag('g3_mua', (flagInt(api, 'g3_mua', 0) + 1) % 4);
    },
    statusLine: (run) => {
      const names = ['Xuân — thu hoạch linh dược 50% dôi +1 cây', 'Hạ — nhặt rơi yêu tài 50% dôi +1 món',
        'Thu — thu thập nguyên liệu 50% dôi +1 món', 'Đông — mọi nghề thành công +10 điểm %'];
      return `Mùa hiện tại: ${names[clamp(statusFlag(run, 'g3_mua', 0), 0, 3)]}.`;
    },
  },

  // 132 Phù Trận Liên Hoàn — 2 lá phù dùng → 1 ấn (tối đa 2); mẻ trận có ấn:
  // +12pp, 40% thượng→cực; ấn tiêu khi mẻ kết thúc dù thành hay hỏng
  phu_tran_lien_hoan: {
    craft: craftFn(['tran_phap'], (c, api) => {
      if (readInt(api, 'g3_an_lien_hoan', 0) > 0) {
        shiftSuccessToTrung(c, 0.12);
        shiftQuality(c, [['thuong', 'cuc', 0.40]]);
      }
    }),
    events: {
      itemUsed: (ctx, payload, api) => {
        if (!payload?.id || loaiOf(api, payload.id) !== 'phu_luc') return;
        accumulateSeal(api, 'g3_phu_tich', 'g3_an_lien_hoan', Math.max(1, countOf(payload)), 2, 2);
      },
      craft: (ctx, payload, api) => {
        if (!isBatch(payload) || payload.profession !== 'tran_phap') return;
        const seals = flagInt(api, 'g3_an_lien_hoan', 0);
        if (seals > 0) {
          api.setFlag('g3_an_lien_hoan', seals - 1);
          api.log('【Phù Trận Liên Hoàn】 Mẻ trận đã tiêu 1 ấn Liên Hoàn.');
        }
      },
    },
    statusLine: (run) => `Ấn Liên Hoàn: ${statusFlag(run, 'g3_an_lien_hoan', 0)}/2 (đang tích ${statusFlag(run, 'g3_phu_tich', 0)}/2 lá phù).`,
  },

  // 133 Nghề Bậc Hoàn Lễ — thăng bậc nghề: +10 bậc, +1 ấn nghề (tối đa 5, +2pp/ấn)
  nghe_bac_hoan_le: {
    craft: craftFn('all', (c, api) => {
      const seals = clamp(readInt(api, 'g3_an_nghe', 0), 0, 5);
      if (seals > 0) shiftSuccessToTrung(c, 0.02 * seals);
    }),
    events: {
      professionPromoted: (ctx, payload, api) => {
        api.setFlag('g3_thang_bac_lan', flagInt(api, 'g3_thang_bac_lan', 0) + 1);
        api.setFlag('g3_an_nghe', Math.min(5, flagInt(api, 'g3_an_nghe', 0) + 1));
        grantBacStrict(api, 10, 'Nghề Bậc Hoàn Lễ');
      },
    },
    statusLine: (run) => {
      const s = clamp(statusFlag(run, 'g3_an_nghe', 0), 0, 5);
      return `Ấn nghề: ${s}/5 (+${s * 2} điểm % mọi nghề) · đã thăng bậc ${statusFlag(run, 'g3_thang_bac_lan', 0)} lần.`;
    },
  },

  // 134 Song Lò Đối Chiếu (đánh đổi) — đan↔phù nạp/tiêu ấn chéo, cày một nghề
  // ăn phạt −3pp mẻ kế; combo Song Đan/Phù Khố Tích Trữ: trần ấn 2 → 3
  song_lo_doi_chieu: {
    craft: craftFn(['luyen_dan', 'che_phu'], (c, api, input) => {
      const key = input.profession === 'luyen_dan' ? 'g3_phat_dan' : 'g3_phat_phu';
      if (readInt(api, key, 0) > 0) shiftSuccessDown(c, 0.03);
    }),
    events: gainEvents((ctx, payload, api) => {
      const gain = gainFor(payload);
      if (!isSuccess(payload)) return;
      const prof = payload.profession;
      if (prof !== 'luyen_dan' && prof !== 'che_phu') return;
      const cap = (api.hasCore('song_dan') || api.hasCore('phu_kho_tich_tru')) ? 3 : 2;
      const ownSeal = prof === 'luyen_dan' ? 'g3_an_dan' : 'g3_an_phu';
      const otherSeal = prof === 'luyen_dan' ? 'g3_an_phu' : 'g3_an_dan';
      const penalty = prof === 'luyen_dan' ? 'g3_phat_dan' : 'g3_phat_phu';
      const seals = flagInt(api, ownSeal, 0);
      if (seals > 0) {
        if (gain && grantItem(api, gain.id, 1)) {
          api.setFlag(ownSeal, seals - 1);
          api.setFlag(penalty, 0);
          api.log('【Song Lò Đối Chiếu】 Hai lò đối chiếu: mẻ này dôi thêm 1 sản phẩm cùng loại.');
        } else {
          warnOnce(api, 'g3_warn_134', '【Song Lò Đối Chiếu】 Không bắt được sản phẩm của mẻ để cấp dôi — ấn được giữ lại, không phạt.');
        }
      } else {
        api.setFlag(penalty, 1);
      }
      api.setFlag(otherSeal, Math.min(cap, flagInt(api, otherSeal, 0) + 1));
    }),
    statusLine: (run) => {
      const base = `Ấn Đan ${statusFlag(run, 'g3_an_dan', 0)} · Ấn Phù ${statusFlag(run, 'g3_an_phu', 0)}`;
      const warn = [];
      if (statusFlag(run, 'g3_phat_dan', 0) > 0) warn.push('mẻ đan kế −3 điểm %');
      if (statusFlag(run, 'g3_phat_phu', 0) > 0) warn.push('mẻ phù kế −3 điểm %');
      return warn.length ? `${base} · đang phạt: ${warn.join(', ')}.` : `${base}.`;
    },
  },

  // 135 Hấp Thụ Phẩm Chất — ký ức phẩm cao nhất; mẻ phẩm thấp hơn: 60% dôi +1
  // (khí: 12 bậc) và ký ức −1; mẻ phẩm ≥ ký ức cập nhật ký ức
  hap_thu_pham_chat: {
    events: gainEvents((ctx, payload, api) => {
      const gain = gainFor(payload);
      if (!isSuccess(payload)) return;
      if (!gain) {
        warnOnce(api, 'g3_warn_135_gain', '【Hấp Thụ Phẩm Chất】 Không bắt được sản phẩm của mẻ để đọc phẩm — mẻ này không tính ký ức.');
        return;
      }
      let pham;
      try { pham = api.item(gain.id)?.pham_cap; } catch (e) { pham = undefined; }
      if (!fin(pham) || pham < 1) {
        warnOnce(api, 'g3_warn_135_pham', '【Hấp Thụ Phẩm Chất】 Sản phẩm ra lò không đọc được pham_cap — mẻ này không tính ký ức, không đoán phẩm.');
        return;
      }
      pham = Math.trunc(pham);
      const memory = flagInt(api, 'g3_ky_uc_pham', 0);
      if (pham >= memory) {
        if (pham > memory) api.setFlag('g3_ky_uc_pham', pham);
        return;
      }
      if (api.random() < 0.60) {
        api.setFlag('g3_ky_uc_pham', memory - 1);
        if (payload.profession === 'luyen_bao') {
          grantBacStrict(api, 12, 'Hấp Thụ Phẩm Chất');
        } else if (grantItem(api, gain.id, 1)) {
          api.log('【Hấp Thụ Phẩm Chất】 Ký ức phẩm chất bị hấp thụ: dôi thêm 1 sản phẩm cùng loại, ký ức giảm 1 phẩm.');
        }
      }
    }),
    statusLine: (run) => `Ký ức phẩm: ${statusFlag(run, 'g3_ky_uc_pham', 0)}.`,
  },

  // 136 Thiên Công Khai Vật — chu kỳ đủ 4 nghề: +25 bậc, +1 tầng (tối đa 5,
  // mỗi tầng dời 8%/8% mọi nghề)
  thien_cong_khai_vat: {
    craft: craftFn('all', (c, api) => {
      const tier = clamp(readInt(api, 'g3_khai_vat_tang', 0), 0, 5);
      if (tier > 0) shiftQuality(c, [['trung', 'thuong', 0.08 * tier], ['thuong', 'cuc', 0.08 * tier]]);
    }),
    events: {
      craft: (ctx, payload, api) => {
        if (!isSuccess(payload)) return;
        const bit = ALL4.indexOf(payload.profession);
        if (bit < 0) return;
        let mask = flagInt(api, 'g3_khai_vat_mask', 0) | (1 << bit);
        if (mask === 0b1111) {
          mask = 0;
          const tier = Math.min(5, flagInt(api, 'g3_khai_vat_tang', 0) + 1);
          api.setFlag('g3_khai_vat_tang', tier);
          api.log(`【Thiên Công Khai Vật】 Khép chu kỳ 4 nghề: tầng Khai Vật ${tier}/5.`);
          grantBacStrict(api, 25, 'Thiên Công Khai Vật');
        }
        api.setFlag('g3_khai_vat_mask', mask);
      },
    },
    statusLine: (run) => {
      const mask = statusFlag(run, 'g3_khai_vat_mask', 0);
      const mark = (bit, label) => `${label}${(mask & (1 << bit)) ? '✓' : '·'}`;
      return `Chu kỳ: ${mark(0, 'Đan')} ${mark(1, 'Phù')} ${mark(2, 'Khí')} ${mark(3, 'Trận')} · tầng Khai Vật ${clamp(statusFlag(run, 'g3_khai_vat_tang', 0), 0, 5)}/5.`;
    },
  },

  // 137 Lò Địa Hỏa Tâm (đánh đổi) — ép cực phẩm, cực phẩm dôi +1 (khí: 20 bậc);
  // giá: hỏng nặng ×2 cùng craft.fn + thời gian mẻ +10% ở patch role debuff
  lo_dia_hoa_tam: {
    craft: craftFn('all', (c) => {
      shiftQuality(c, [['thuong', 'cuc', 0.80], ['trung', 'thuong', 0.60]]);
      hongNangMult(c, 2);
    }),
    events: gainEvents((ctx, payload, api) => {
      const gain = gainFor(payload);
      if (!isBatch(payload) || payload.result !== 'cuc') return;
      if (payload.profession === 'luyen_bao') {
        grantBacStrict(api, 20, 'Lò Địa Hỏa Tâm');
      } else if (gain && grantItem(api, gain.id, 1)) {
        api.log('【Lò Địa Hỏa Tâm】 Mẻ cực phẩm bùng nổ: dôi thêm 1 sản phẩm cùng loại.');
      } else {
        warnOnce(api, 'g3_warn_137', '【Lò Địa Hỏa Tâm】 Không bắt được sản phẩm cực phẩm để cấp dôi.');
      }
    }),
    patches: [
      { path: 'core/progress/craft_base', name: 'batchYearsOf', expect: '61b4aee0', role: 'debuff',
        wrap: (orig, getApi, isOwned) => function (ctx, craft, grade, hoa) {
          const years = orig.call(this, ctx, craft, grade, hoa);
          if (!isOwned() || !ALL4.includes(craft)) return years;
          return fin(years) && years > 0 ? years * 1.10 : years;
        } },
    ],
  },

  // 138 Thiên Chuy Bách Luyện (Kim Cương CỘNG DỒN VÔ HẠN) — mỗi mẻ thành công
  // +1 Tích Luyện không trần; cơ hội dôi = Tích Luyện/5 điểm % (phần nguyên
  // chắc chắn, phần lẻ roll); khí kích hoạt thay bằng 10 bậc/lần dôi
  thien_chuy_bach_luyen: {
    events: gainEvents((ctx, payload, api) => {
      const gain = gainFor(payload);
      if (!isSuccess(payload)) return;
      const total = flagInt(api, 'g3_tich_luyen', 0) + 1; // mẻ này hưởng ngay
      api.setFlag('g3_tich_luyen', total);
      const chancePct = total / 5;
      let units = Math.floor(chancePct / 100);
      if (api.random() * 100 < chancePct % 100) units += 1;
      if (units <= 0) return;
      if (payload.profession === 'luyen_bao') {
        grantBacStrict(api, 10 * units, 'Thiên Chuy Bách Luyện');
      } else if (gain && grantItem(api, gain.id, units)) {
        api.log(`【Thiên Chuy Bách Luyện】 Tích Luyện ${total} bùng nổ: dôi thêm ${units} sản phẩm cùng loại.`);
      } else {
        warnOnce(api, 'g3_warn_138', '【Thiên Chuy Bách Luyện】 Kích hoạt dôi sản phẩm nhưng không bắt được sản phẩm của mẻ.');
      }
    }),
    statusLine: (run) => {
      const n = Math.max(0, statusFlag(run, 'g3_tich_luyen', 0));
      const pct = (n / 5).toFixed(1).replace(/\.0$/, '');
      return `Tích Luyện: ${n} (cơ hội dôi sản phẩm ${pct}% mỗi mẻ thành công, không trần).`;
    },
  },

  // 139 Bản Mệnh Thôn Khí (đánh đổi) — hỏng nặng +1 tầng (tối đa 5): tâm huyết
  // +20%/tầng, pháp/thể +3%/tầng; giá HP −5% (debuff, engine gỡ khi patch
  // thưởng hỏng) + thành công −2pp trong craft.fn tự kiểm debuffSuspended
  ban_menh_thon_khi: {
    debuff: { sheet: { maxHp: -0.05 } },
    craft: craftFn('all', (c, api) => {
      if (!api.debuffSuspended()) shiftSuccessDown(c, 0.02);
    }),
    hooks: {
      playerSheet: (input, api) => {
        const tier = clamp(readInt(api, 'g3_thon_khi_tang', 0), 0, 5);
        if (tier <= 0 || !input.value || typeof input.value !== 'object') return input.value;
        const out = { ...input.value };
        const mult = 1 + 0.03 * tier;
        if (fin(out.spellPower)) out.spellPower *= mult;
        if (fin(out.bodyPower)) out.bodyPower *= mult;
        return out;
      },
    },
    events: {
      craft: (ctx, payload, api) => {
        if (!isBatch(payload) || payload.result !== 'hong_nang') return;
        const tier = flagInt(api, 'g3_thon_khi_tang', 0);
        if (tier >= 5) return;
        api.setFlag('g3_thon_khi_tang', tier + 1);
        api.log(`【Bản Mệnh Thôn Khí】 Phôi vỡ hiến cho bản mệnh: tầng Thôn Khí ${tier + 1}/5.`);
      },
    },
    patches: [
      { path: 'core/character/natal', name: 'addNatalExp', expect: 'da303373', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (nv, delta) {
          const tier = isOwned() ? clamp(readInt(getApi(), 'g3_thon_khi_tang', 0), 0, 5) : 0;
          const d = tier > 0 && fin(delta) && delta > 0 ? delta * (1 + 0.20 * tier) : delta;
          return orig.call(this, nv, d);
        } },
    ],
    statusLine: (run) => {
      const t = clamp(statusFlag(run, 'g3_thon_khi_tang', 0), 0, 5);
      return `Thôn Khí: tầng ${t}/5 (tâm huyết +${t * 20}%, công kích +${t * 3}%).`;
    },
  },

  // 140 Nghề Tổ Hiến Tế (đánh đổi) — tick hiến 1 bậc/5 năm giữ tầng (tối đa 5):
  // +3pp/tầng, exp nghề +15%/tầng; thiếu tiền tụt tầng; không đọc được giá
  // bậc thì hoãn hiến, không trừ tiền, không tụt tầng
  nghe_to_hien_te: {
    craft: craftFn('all', (c, api) => {
      const tier = clamp(readInt(api, 'g3_hien_te_tang', 0), 0, 5);
      if (tier > 0) shiftSuccessToTrung(c, 0.03 * tier);
    }),
    tick: (ctx, years, api) => {
      const nv = api.run?.nhanVat;
      if (!nv || !fin(nv.linhThach)) return;
      const cost = stoneTierAmount(api, nv.canhGioi, 1, false);
      if (cost === null) {
        api.log('【Nghề Tổ Hiến Tế】 Không đọc được giá 1 bậc linh thạch (stoneTierAmount) — hoãn hiến tế nhịp này, không trừ tiền, không tụt tầng.');
        return;
      }
      api.setFlag('g3_hien_te_gia', cost);
      const tier = clamp(flagInt(api, 'g3_hien_te_tang', 0), 0, 5);
      if (nv.linhThach >= cost) {
        api.addStones(-cost);
        const next = Math.min(5, tier + 1);
        api.setFlag('g3_hien_te_tang', next);
        api.log(`【Nghề Tổ Hiến Tế】 Hiến ${cost} linh thạch (1 bậc) cho nghề tổ: tầng Hiến Tế ${next}/5.`);
      } else {
        const next = Math.max(0, tier - 1);
        api.setFlag('g3_hien_te_tang', next);
        api.log(`【Nghề Tổ Hiến Tế】 Không đủ ${cost} linh thạch (1 bậc) để hiến — tụt xuống tầng Hiến Tế ${next}/5.`);
      }
    },
    patches: [
      { path: 'core/progress/craft_base', name: 'batchExp', expect: 'e2e3e177', role: 'reward',
        wrap: (orig, getApi, isOwned) => function (bac, grade, kq) {
          const v = orig.call(this, bac, grade, kq);
          if (!isOwned() || !fin(v) || v <= 0) return v;
          const tier = clamp(readInt(getApi(), 'g3_hien_te_tang', 0), 0, 5);
          return tier > 0 ? v * (1 + 0.15 * tier) : v;
        } },
    ],
    statusLine: (run) => {
      const t = clamp(statusFlag(run, 'g3_hien_te_tang', 0), 0, 5);
      const cost = statusFlag(run, 'g3_hien_te_gia', 0);
      return cost > 0
        ? `Hiến Tế: tầng ${t}/5 · hiến kế tiếp 1 bậc (≈${cost} linh thạch).`
        : `Hiến Tế: tầng ${t}/5 · hiến kế tiếp 1 bậc.`;
    },
  },
};
