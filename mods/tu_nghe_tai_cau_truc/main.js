// TỰ SINH từ src/ bởi tools/build.js — KHÔNG SỬA TRỰC TIẾP. Sửa trong src/ rồi chạy: node tools/build.js
(() => {
  "use strict";
  // ===== src/core/constants.js =====
// [Cốt lõi] Hằng số định danh mod, phiên bản, thông số thiên phú và danh mục Tứ Nghệ.
// Cung cấp: MOD_ID, API_VERSION, NGHE, MIN_TIEN_PHU, MAX_TIEN_PHU, TALENT_VERSION, TALENT_IDS
// Phụ thuộc: không có

  const MOD_ID = "tu_nghe_tai_cau_truc";
  const API_VERSION = 1;

  const NGHE = Object.freeze({
    luyen_dan: Object.freeze({
      id: "luyen_dan",
      ten: "Luyện Đan",
      moTa: "Thiên phú trong việc khống chế hỏa hầu và ngưng luyện đan dược."
    }),
    che_phu: Object.freeze({
      id: "che_phu",
      ten: "Chế Phù",
      moTa: "Thiên phú trong việc dẫn linh lực và khắc họa phù văn."
    }),
    luyen_bao: Object.freeze({
      id: "luyen_bao",
      ten: "Luyện Bảo",
      moTa: "Thiên phú trong việc rèn đúc, dung hợp và tạo linh tính pháp bảo."
    }),
    tran_phap: Object.freeze({
      id: "tran_phap",
      ten: "Trận Pháp",
      moTa: "Thiên phú trong việc bố trí trận văn và điều hòa linh mạch."
    })
  });

  const MIN_TIEN_PHU = 0;
  const MAX_TIEN_PHU = 100;
  const TALENT_VERSION = 1;
  const TALENT_IDS = Object.freeze([
    "luyen_dan",
    "che_phu",
    "luyen_bao",
    "tran_phap"
  ]);
  // ===== src/core/runtime-state.js =====
// [Cốt lõi] Biến trạng thái chạy dùng chung cho mod.
// Cung cấp: readyTt, readyApi
// Phụ thuộc: không có

  let readyTt = null;
  let readyApi = null;
  // ===== src/core/profession.js =====
// [Cốt lõi] Bảng danh hiệu, bậc nghề, phẩm cấp vật phẩm và hàm tính cấp chế tác nghề nghiệp.
// Cung cấp: MASTERY_LABELS, PROFESSION_TITLES, professionTitle, BAC_NGHE_TABLE, GRADE_NAMES_BY_GRADE, professionMaxGrade, isRecipeUnderTier
// Phụ thuộc: không có

  const MASTERY_LABELS = Object.freeze({
    luyen_dan: "Đan đồ",
    che_phu: "Phù đồ",
    luyen_bao: "Khí đồ",
    tran_phap: "Trận đồ"
  });
  const PROFESSION_TITLES = Object.freeze({
    luyen_dan: Object.freeze(["Đan đồ", "Đan sư", "Đại đan sư", "Đan tông", "Đan thánh"]),
    che_phu: Object.freeze(["Phù đồ", "Phù sư", "Đại phù sư", "Phù tông", "Phù thánh"]),
    luyen_bao: Object.freeze(["Khí đồ", "Khí sư", "Đại khí sư", "Khí tông", "Khí thánh"]),
    tran_phap: Object.freeze(["Trận đồ", "Trận sư", "Đại trận sư", "Trận tông", "Trận thánh"])
  });

  function professionTitle(ngheId, bac) {
    const titles = PROFESSION_TITLES[ngheId];
    if (!titles) return null;
    const index = Math.max(0, Math.min(titles.length - 1, Math.floor(Number(bac) || 0)));
    return titles[index];
  }

  const BAC_NGHE_TABLE = [
    { diem: 0, canhGioi: 0, kinhNghiem: 0 },
    { diem: 8, canhGioi: 1, kinhNghiem: 40 },
    { diem: 16, canhGioi: 2, kinhNghiem: 120 },
    { diem: 24, canhGioi: 3, kinhNghiem: 300 },
    { diem: 32, canhGioi: 4, kinhNghiem: 600 }
  ];

  const GRADE_NAMES_BY_GRADE = Object.freeze({
    1: "Phàm phẩm",
    2: "Hoàng phẩm",
    3: "Huyền phẩm",
    4: "Địa phẩm",
    5: "Thiên phẩm",
    6: "Thần phẩm"
  });

  function professionMaxGrade(bac) {
    return Math.max(2, Math.floor(Number(bac) || 0) + 2);
  }

  function isRecipeUnderTier(recipeGrade, professionBac) {
    const bac = Number(professionBac) || 0;
    const rGrade = Number(recipeGrade) || 0;
    if (bac <= 0) return false;
    return rGrade < professionMaxGrade(bac);
  }
  // ===== src/core/utils.js =====
// [Cốt lõi] Tiện ích ghi đè an toàn thuộc tính đối tượng và chuẩn hoá đối tượng plain cloneable.
// Cung cấp: safeOverride, toPlainCloneableObject
// Phụ thuộc: không có

  function safeOverride(obj, prop, val) {
    if (!obj || (typeof obj !== "object" && typeof obj !== "function")) return false;
    try {
      const desc = Object.getOwnPropertyDescriptor(obj, prop);
      if (!desc || desc.configurable) {
        Object.defineProperty(obj, prop, {
          value: val,
          writable: true,
          configurable: true,
          enumerable: desc ? desc.enumerable : true
        });
        return true;
      }
    } catch {}
    try {
      obj[prop] = val;
      return true;
    } catch {}
    return false;
  }

  function toPlainCloneableObject(obj) {
    if (!obj || typeof obj !== "object") return obj;
    if (typeof structuredClone === "function") {
      try {
        structuredClone(obj);
        return obj;
      } catch {
        const clean = {};
        for (const k of Object.keys(obj)) {
          clean[k] = obj[k];
        }
        return clean;
      }
    }
    return obj;
  }
  // ===== src/features/talent/roll.js =====
// [Tính năng] Khởi tạo và chuẩn hoá điểm thiên phú Tứ Nghệ cho nhân vật.
// Cung cấp: rollOneTalent, rollTalent, isTalentData, ensureTalent
// Phụ thuộc: TALENT_IDS, TALENT_VERSION, MIN_TIEN_PHU (core/constants.js)

  function rollOneTalent(random = Math.random) {
    const bucket = random();
    const [min, max] = bucket < 0.8
      ? [20, 35]
      : bucket < 0.95
        ? [35, 55]
        : bucket < 0.99
          ? [55, 80]
          : [80, 100];

    return min + Math.floor(random() * (max - min + 1));
  }

  function rollTalent(random = Math.random) {
    return Object.fromEntries(
      TALENT_IDS.map(id => [id, rollOneTalent(random)])
    );
  }

  function isTalentData(value) {
    return Boolean(
      value &&
      value.version === TALENT_VERSION &&
      value.nghe &&
      TALENT_IDS.every(id =>
        Number.isInteger(value.nghe[id]) &&
        value.nghe[id] >= MIN_TIEN_PHU &&
        value.nghe[id] <= 100
      )
    );
  }

  function ensureTalent(nhanVat, random = Math.random) {
    if (!nhanVat) return null;
    if (isTalentData(nhanVat.tuNgheTalent)) {
      return nhanVat.tuNgheTalent;
    }

    nhanVat.tuNgheTalent = {
      version: TALENT_VERSION,
      nghe: rollTalent(random)
    };
    return nhanVat.tuNgheTalent;
  }
  // ===== src/features/mastery/exp.js =====
// [Tính năng] Hệ thống độ thuần thục và kinh nghiệm chế tạo nghề.
// Cung cấp: MASTERY_BANDS, CRAFT_EXP, roundExp, masteryExpMultiplier, expOfResult, masteryBand, addMasteryExp, parseCraftPayload
// Phụ thuộc: TALENT_IDS (core/constants.js), clampMasteryCap (legacy.js)

  const MASTERY_BANDS = Object.freeze([
    Object.freeze({ cap: 0, maxExp: 10, ten: "Sơ Thành" }),
    Object.freeze({ cap: 1, maxExp: 25, ten: "Tiểu Thành" }),
    Object.freeze({ cap: 2, maxExp: 45, ten: "Đại Thành" }),
    Object.freeze({ cap: 3, maxExp: 70, ten: "Viên Mãn" })
  ]);

  const CRAFT_EXP = Object.freeze({
    hong_nang: 0,
    hong: 0.5,
    ha: 1,
    trung: 2,
    thuong: 3,
    cuc: 5
  });

  function roundExp(value) {
    return Math.round((Number(value) || 0) * 100) / 100;
  }

  function masteryExpMultiplier(recipeGrade, currentMaxGrade, masteryCap = 0) {
    const rGrade = Number(recipeGrade);
    const maxGrade = Number(currentMaxGrade);
    if (!Number.isFinite(rGrade) || !Number.isFinite(maxGrade)) return 1;
    const diff = Math.round(rGrade - maxGrade);
    const cap = clampMasteryCap(masteryCap);
    if (diff >= 1) return 1.5;
    if (diff === 0) return 1.0;
    if (diff === -1) {
      if (cap === 0) return 0.5;
      if (cap === 1) return 0.3;
      return 0.2;
    }
    if (diff === -2) {
      return cap === 0 ? 0.1 : 0;
    }
    return 0;
  }

  function expOfResult(result) {
    return Object.prototype.hasOwnProperty.call(CRAFT_EXP, result)
      ? CRAFT_EXP[result]
      : null;
  }

  function masteryBand(exp) {
    const value = Math.max(0, Number(exp) || 0);
    if (value >= 45) return MASTERY_BANDS[3];
    if (value >= 25) return MASTERY_BANDS[2];
    if (value >= 10) return MASTERY_BANDS[1];
    return MASTERY_BANDS[0];
  }

  function addMasteryExp(state, gain) {
    const currentCap = Math.max(0, Math.min(3, Math.floor(state.cap || 0)));
    const currentExp = Math.max(0, Number(state.exp) || 0);
    const delta = Math.max(0, Number(gain) || 0);
    if (currentCap >= 3) return { cap: 3, exp: Math.min(70, roundExp(currentExp + delta)) };

    const currentBand = MASTERY_BANDS[currentCap];
    const nextExp = roundExp(currentExp + delta);
    if (nextExp > currentBand.maxExp) {
      return { cap: currentCap + 1, exp: 0 };
    }
    return { cap: currentCap, exp: nextExp };
  }

  function parseCraftPayload(payload, recipes, items) {
    if (!payload || !recipes || typeof recipes.get !== "function") return null;
    let recipe;
    try {
      recipe = recipes.get(payload.recipe);
    } catch {
      return null;
    }
    const ngheId = recipe && recipe.nghe;
    if (!TALENT_IDS.includes(ngheId) || expOfResult(payload.result) === null) {
      return null;
    }
    let pham = Number(payload.grade || (recipe && (recipe.pham_cap ?? recipe.pham))) || 0;
    if (!pham && items && typeof items.get === "function" && recipe && recipe.ra) {
      try {
        const outItem = items.get(recipe.ra);
        pham = Number(outItem && (outItem.pham_cap ?? outItem.pham)) || 0;
      } catch {
        pham = 0;
      }
    }
    const result = { ngheId, ketQua: payload.result };
    if (pham > 0) result.pham = pham;
    return result;
  }
  // ===== src/features/mastery/sync.js =====
// [Tính năng] Đồng bộ kinh nghiệm nghề gốc và khởi tạo, hiển thị tiến độ độ thuần thục.
// Cung cấp: syncProfessionKinhNghiem, needsKinhNghiemSync, ensureMastery, formatMasteryProgress
// Phụ thuộc: TALENT_IDS (core/constants.js), BAC_NGHE_TABLE, MASTERY_LABELS (core/profession.js), MASTERY_BANDS (features/mastery/exp.js)

  function syncProfessionKinhNghiem(nhanVat) {
    if (!nhanVat || !nhanVat.nghe || !nhanVat.tuNgheMastery || !nhanVat.tuNgheMastery.nghe) return;
    for (const id of TALENT_IDS) {
      const prof = nhanVat.nghe[id];
      if (!prof) continue;
      const mastery = nhanVat.tuNgheMastery.nghe[id];
      const cap = Math.max(0, Number(mastery && mastery.cap) || 0);
      const nextBac = (Number(prof.bac) || 0) + 1;
      const req = BAC_NGHE_TABLE[nextBac];
      if (!req) continue;

      if (cap >= 2) {
        if ((Number(prof.kinhNghiem) || 0) < req.kinhNghiem) {
          prof.kinhNghiem = req.kinhNghiem;
        }
      } else {
        if ((Number(prof.kinhNghiem) || 0) > 0) {
          prof.kinhNghiem = 0;
        }
      }
    }
  }

  function needsKinhNghiemSync(nhanVat) {
    if (!nhanVat || !nhanVat.nghe || !nhanVat.tuNgheMastery || !nhanVat.tuNgheMastery.nghe) return false;
    for (const id of TALENT_IDS) {
      const prof = nhanVat.nghe[id];
      if (!prof) continue;
      const mastery = nhanVat.tuNgheMastery.nghe[id];
      const cap = Math.max(0, Number(mastery && mastery.cap) || 0);
      const nextBac = (Number(prof.bac) || 0) + 1;
      const req = BAC_NGHE_TABLE[nextBac];
      if (!req) continue;
      const exp = Number(prof.kinhNghiem) || 0;
      if (cap >= 2 && exp < req.kinhNghiem) return true;
      if (cap < 2 && exp > 0) return true;
    }
    return false;
  }

  function ensureMastery(nhanVat) {
    let current = nhanVat && nhanVat.tuNgheMastery;
    if (
      !current ||
      current.version !== 1 ||
      !current.nghe ||
      !TALENT_IDS.every(id => current.nghe[id])
    ) {
      const nghe = Object.fromEntries(
        TALENT_IDS.map(id => [id, { exp: 0, cap: 0 }])
      );
      nhanVat.tuNgheMastery = { version: 1, nghe };
      current = nhanVat.tuNgheMastery;
    }
    syncProfessionKinhNghiem(nhanVat);
    return current;
  }

  function formatMasteryProgress(ngheId, mastery, label = MASTERY_LABELS[ngheId]) {
    const entry = mastery && mastery.nghe && mastery.nghe[ngheId];
    if (!entry || !label) return null;
    const band = MASTERY_BANDS[Math.max(0, Math.min(3, entry.cap))];
    return `${label} · ${band.ten} ${entry.exp} / ${band.maxExp}`;
  }
  // ===== src/features/craft-time/index.js =====
// [Tính năng] Giảm thời gian chế tạo theo độ thuần thục nghề và đồng bộ vào core game.
// Cung cấp: BASE_HE_SO_NAM, MASTERY_TIME_DISCOUNT, craftTimeMultiplier, calculateCraftTime, calculateRecipeTimeDiscount, formatDiscountedTime, TIME_UNIT_REGEX, TIME_TEST_REGEX, updateTimeInText, syncCraftTime
// Phụ thuộc: TALENT_IDS (core/constants.js), clampMasteryCap (legacy.js)

  const BASE_HE_SO_NAM = Object.freeze({
    luyen_dan: 1,
    che_phu: 0.5,
    luyen_bao: 1.5,
    tran_phap: 1
  });
  const MASTERY_TIME_DISCOUNT = Object.freeze([
    0,
    0.10,
    0.25,
    0.50
  ]);

  function craftTimeMultiplier(masteryCap) {
    const cap = clampMasteryCap(masteryCap);
    return 1 - MASTERY_TIME_DISCOUNT[cap];
  }

  function calculateCraftTime(ngheId, masteryCap) {
    const base = BASE_HE_SO_NAM[ngheId] ?? 1;
    const mult = craftTimeMultiplier(masteryCap);
    return Math.round(base * mult * 1000) / 1000;
  }

  function calculateRecipeTimeDiscount(recipeGrade, currentMaxGrade, masteryCap) {
    const rGrade = Number(recipeGrade) || 1;
    const maxGrade = Number(currentMaxGrade) || 1;
    if (rGrade > maxGrade) {
      return 0;
    }
    if (rGrade < maxGrade) {
      return 0.50;
    }
    const cap = clampMasteryCap(masteryCap);
    return MASTERY_TIME_DISCOUNT[cap] || 0;
  }

  function formatDiscountedTime(originalTime, discount) {
    const discounted = originalTime * (1 - discount);
    return parseFloat(discounted.toFixed(3));
  }

  const TIME_UNIT_REGEX = /\b(\d+(?:\.\d+)?)\s*(ngày|tháng|năm|canh giờ|giờ)\b/gi;
  const TIME_TEST_REGEX = /\b\d+(?:\.\d+)?\s*(ngày|tháng|năm|canh giờ|giờ)\b/i;

  function updateTimeInText(text, discount) {
    if (discount <= 0 || !text) return text;
    const pct = Math.round(discount * 100);
    const clean = text.replace(/\s*\([-−]?\d+%\)/g, "").replace(/\s*[-−]\d+%/g, "");

    if (/\(\s*\d+(?:\.\d+)?\s*(?:ngày|tháng|năm|canh giờ|giờ)\s*\)/i.test(clean)) {
      return clean.replace(
        /\(\s*(\d+(?:\.\d+)?)\s*(ngày|tháng|năm|canh giờ|giờ)\s*\)/gi,
        (match, num, unit) => {
          const val = parseFloat(num);
          if (isNaN(val) || val <= 0) return match;
          const discounted = formatDiscountedTime(val, discount);
          return `(${discounted} ${unit} -${pct}%)`;
        }
      );
    }

    return clean.replace(TIME_UNIT_REGEX, (match, num, unit) => {
      const val = parseFloat(num);
      if (isNaN(val) || val <= 0) return match;
      const discounted = formatDiscountedTime(val, discount);
      return `${discounted} ${unit} (-${pct}%)`;
    });
  }

  function syncCraftTime(tt, mastery, activeNgheId = null, activeDiscount = null) {
    const globalTt = typeof window !== "undefined" && window.tuTien ? window.tuTien : null;
    const core = (tt && tt.core) || (globalTt && globalTt.core);
    if (!core) return;

    function getCraftTime(ngheId) {
      if (activeNgheId && ngheId === activeNgheId && typeof activeDiscount === "number") {
        const base = BASE_HE_SO_NAM[ngheId] ?? 1;
        return Math.round(base * (1 - activeDiscount) * 1000) / 1000;
      }
      const cap = mastery && mastery.nghe && mastery.nghe[ngheId] ? mastery.nghe[ngheId].cap : 0;
      return calculateCraftTime(ngheId, cap);
    }

    try {
      const craftingBal = core["balance/crafting"];
      if (craftingBal && craftingBal.NGHE_NUMBERS) {
        for (const ngheId of TALENT_IDS) {
          if (craftingBal.NGHE_NUMBERS[ngheId]) {
            craftingBal.NGHE_NUMBERS[ngheId].heSoNam = getCraftTime(ngheId);
          }
        }
      }
    } catch {
      // Bỏ qua nếu module balance/crafting không hỗ trợ ghi trực tiếp
    }

    try {
      const balOverride = core["balance/override"];
      if (balOverride && typeof balOverride.applyBalance === "function") {
        const overrides = {};
        for (const ngheId of TALENT_IDS) {
          overrides[`crafting.NGHE_NUMBERS.${ngheId}.heSoNam`] = getCraftTime(ngheId);
        }
        balOverride.applyBalance(overrides);
      }
    } catch {
      // Bỏ qua nếu override không thành công
    }
  }
  // ===== src/features/craft-tu-vi/index.js =====
// [Tính năng] Cộng Tu Vi khi luyện chế thành công theo thời gian thực tế, phẩm chất và chênh lệch phẩm cấp.
// Cung cấp: CRAFT_TU_VI_RESULT_MULT, formatTuViSoPhay, recordCraftBatchHoaHau, resolveCraftBatchYears, craftTuViGradeMultiplier, calculateCraftTuViEffectInput, applyCraftTuViReward, mergeTuViIntoLastBatch
// Phụ thuộc: BASE_HE_SO_NAM, calculateCraftTime (features/craft-time/index.js)

  function formatTuViSoPhay(value) {
    const rounded = Math.round((Number(value) || 0) * 100) / 100;
    return String(rounded).replace(".", ",");
  }

  const CRAFT_TU_VI_RESULT_MULT = Object.freeze({
    hong_nang: 0,
    hong: 0,
    ha: 0.35,
    trung: 0.50,
    thuong: 0.75,
    cuc: 2.00
  });

  const CRAFT_HOA_HAU_NAM_MULT = Object.freeze({
    on: 1.5,
    thuong: 1,
    lieu: 0.75
  });

  const lastCraftHoaHauByRecipe = new Map();

  function recordCraftBatchHoaHau(recipeId, hoaHau = "thuong") {
    if (!recipeId) return;
    const normalized = hoaHau === "on" || hoaHau === "lieu" ? hoaHau : "thuong";
    lastCraftHoaHauByRecipe.set(String(recipeId), normalized);
  }

  function resolveCraftBatchYears(recipeId, opts = {}) {
    const recordedHoaHau = recipeId ? lastCraftHoaHauByRecipe.get(String(recipeId)) : null;
    const hoaHau = opts.hoaHau || recordedHoaHau || "thuong";
    const tt = opts.tt || (typeof window !== "undefined" ? window.tuTien : null);
    const lc = (tt && tt.core && tt.core["progress/luyen_che"]) || null;

    if (lc && typeof lc.namMoiMe === "function" && opts.state && opts.ngheId && opts.recipeGrade) {
      try {
        const gameYears = Number(lc.namMoiMe(opts.state, opts.ngheId, opts.recipeGrade, hoaHau));
        if (Number.isFinite(gameYears) && gameYears > 0) {
          return gameYears;
        }
      } catch {
        // Fallback xuống thời gian chuẩn từ craft-time nếu namMoiMe lỗi
      }
    }

    if (opts.ngheId && typeof calculateCraftTime === "function") {
      const baseYears = calculateCraftTime(opts.ngheId, opts.masteryCap || 0);
      const hoaMult = CRAFT_HOA_HAU_NAM_MULT[hoaHau] || 1;
      return Math.round(baseYears * hoaMult * 10000) / 10000;
    }

    return 0;
  }

  function craftTuViGradeMultiplier(recipeGrade, currentMaxGrade) {
    const rGrade = Number(recipeGrade);
    const maxGrade = Number(currentMaxGrade);
    if (!Number.isFinite(rGrade) || !Number.isFinite(maxGrade)) return 1.0;
    const diff = Math.round(rGrade - maxGrade);
    if (diff >= 1) return 1.15;
    if (diff === 0) return 1.00;
    if (diff === -1) return 0.35;
    return 0;
  }

  function calculateCraftTuViEffectInput({
    result,
    realYears,
    recipeGrade,
    currentMaxGrade,
    isExam = false,
    heSoTuViSuKien = 2
  }) {
    if (isExam) return 0;
    const resultMult = Object.prototype.hasOwnProperty.call(CRAFT_TU_VI_RESULT_MULT, result)
      ? CRAFT_TU_VI_RESULT_MULT[result]
      : 0;
    if (resultMult <= 0) return 0;

    const years = Number(realYears);
    if (!Number.isFinite(years) || years <= 0) return 0;

    const gradeMult = craftTuViGradeMultiplier(recipeGrade, currentMaxGrade);
    if (gradeMult <= 0) return 0;

    const eventFactor = Number(heSoTuViSuKien) > 0 ? Number(heSoTuViSuKien) : 2;
    return (years * resultMult * gradeMult) / eventFactor;
  }

  function applyCraftTuViReward(tt, state, opts = {}) {
    if (!state || !state.run || !state.run.nhanVat || opts.isExam) return null;
    const globalTt = typeof window !== "undefined" && window.tuTien ? window.tuTien : null;
    const core = (tt && tt.core) || (globalTt && globalTt.core);
    if (!core || typeof core !== "object") return null;

    const cultBal = core["balance/cultivation"];
    const heSoTuViSuKien = (cultBal && typeof cultBal.HE_SO_TU_VI_SU_KIEN === "number" && cultBal.HE_SO_TU_VI_SU_KIEN > 0)
      ? cultBal.HE_SO_TU_VI_SU_KIEN
      : 2;

    const effectInput = calculateCraftTuViEffectInput({
      result: opts.result,
      realYears: opts.realYears,
      recipeGrade: opts.recipeGrade,
      currentMaxGrade: opts.currentMaxGrade,
      isExam: Boolean(opts.isExam),
      heSoTuViSuKien
    });
    if (!(effectInput > 0)) return null;

    const kernelEffects = core["kernel/effects"];
    const tuViEffect = kernelEffects && kernelEffects.registry && typeof kernelEffects.registry.get === "function"
      ? kernelEffects.registry.get("tu_vi")
      : null;
    if (typeof tuViEffect !== "function") return null;

    const nv = state.run.nhanVat;
    const beforeTuVi = Number(nv.tuVi) || 0;
    const beforeMinor = Number(nv.tieuCanhGioi) || 0;
    const beforeRealm = Number(nv.canhGioi) || 0;
    const logArr = Array.isArray(state.run.log) ? state.run.log : null;
    const beforeLogLen = logArr ? logArr.length : 0;

    try {
      tuViEffect(effectInput, state);
    } catch {
      return null;
    }

    const afterTuVi = Number(nv.tuVi) || 0;
    const afterMinor = Number(nv.tieuCanhGioi) || 0;
    const afterRealm = Number(nv.canhGioi) || 0;
    const advancedRealm = afterMinor !== beforeMinor || afterRealm !== beforeRealm;

    let tuViDelta = null;
    if (!advancedRealm) {
      tuViDelta = Math.max(0, Math.round((afterTuVi - beforeTuVi) * 1000) / 1000);
    } else if (afterRealm === beforeRealm && cultBal && Array.isArray(cultBal.REALM_CULTIVATION_PER_STAGE)) {
      const stageCap = Number(cultBal.REALM_CULTIVATION_PER_STAGE[beforeRealm]) || 0;
      if (stageCap > 0) {
        const est = (afterMinor - beforeMinor) * stageCap + afterTuVi - beforeTuVi;
        if (est > 0) tuViDelta = Math.round(est * 1000) / 1000;
      }
    }

    let logText = null;
    const rounded2 = tuViDelta && tuViDelta > 0 ? Math.round(tuViDelta * 100) / 100 : 0;
    if (rounded2 > 0) {
      logText = `Tu vi +${formatTuViSoPhay(rounded2)}.`;
    }

    if (logArr && logText) {
      const addedLogs = logArr.slice(beforeLogLen);
      const hasGameTuViLog = addedLogs.some(entry => entry && typeof entry.text === "string" && /^Tu vi\b/i.test(entry.text));
      if (!hasGameTuViLog) {
        logArr.push({
          nam: state.run.nam,
          text: logText
        });
      }
    }

    return {
      effectInput,
      realYears: Number(opts.realYears) || 0,
      advancedRealm,
      tuViDelta,
      logText
    };
  }

  function mergeTuViIntoLastBatch(lastBatch, tuViEntries) {
    if (!Array.isArray(lastBatch) || lastBatch.length === 0 || !Array.isArray(tuViEntries)) {
      return lastBatch;
    }
    const validEntries = tuViEntries.filter(Boolean);
    if (validEntries.length === 0) return lastBatch;
    if (lastBatch.some(line => typeof line === "string" && /^Tu vi\b/i.test(line))) {
      return lastBatch;
    }

    const next = [];
    let batchCursor = 0;
    const matchedIndexes = new Set();

    for (const line of lastBatch) {
      next.push(line);
      if (typeof line === "string" && /^Mẻ\s+\d+\b/i.test(line)) {
        const entry = tuViEntries[batchCursor];
        if (entry) {
          next.push(entry);
          matchedIndexes.add(batchCursor);
        }
        batchCursor += 1;
      }
    }

    for (let i = 0; i < tuViEntries.length; i++) {
      if (!matchedIndexes.has(i) && tuViEntries[i]) {
        next.push(tuViEntries[i]);
      }
    }

    return next;
  }
  // ===== src/features/cuc-pham-bonus/index.js =====
// [Tính năng] Thưởng thuộc tính vĩnh viễn khi chế tạo đạt phẩm chất Cực Phẩm.
// Cung cấp: CUC_PHAM_STAT_MAP, CUC_PHAM_STAT_LABELS, CUC_PHAM_BONUS_AMOUNTS, ensureBonusData, applyStatBonus, processCucPhamBonus, formatCucPhamBonusStatus
// Phụ thuộc: TALENT_IDS (core/constants.js), professionTitle (core/profession.js)

  const CUC_PHAM_STAT_MAP = Object.freeze({
    luyen_bao: "can_cot",
    luyen_dan: "than_thuc",
    che_phu: "than_thuc",
    tran_phap: "ngo_tinh"
  });

  const CUC_PHAM_STAT_LABELS = Object.freeze({
    can_cot: "Căn cốt",
    than_thuc: "Thần thức",
    ngo_tinh: "Ngộ tính"
  });

  const CUC_PHAM_BONUS_AMOUNTS = Object.freeze([3, 1]);

  function ensureBonusData(nhanVat) {
    if (!nhanVat) return null;
    if (!nhanVat.tuNgheBonus || typeof nhanVat.tuNgheBonus !== "object") {
      nhanVat.tuNgheBonus = { version: 1, nghe: {} };
    }
    if (!nhanVat.tuNgheBonus.nghe) {
      nhanVat.tuNgheBonus.nghe = {};
    }
    for (const ngheId of TALENT_IDS) {
      const prof = nhanVat.nghe && nhanVat.nghe[ngheId];
      const currentBac = Number(prof && prof.bac) || 0;
      if (!nhanVat.tuNgheBonus.nghe[ngheId]) {
        nhanVat.tuNgheBonus.nghe[ngheId] = { bac: currentBac, count: 0 };
      } else {
        if (currentBac > nhanVat.tuNgheBonus.nghe[ngheId].bac) {
          nhanVat.tuNgheBonus.nghe[ngheId].bac = currentBac;
          nhanVat.tuNgheBonus.nghe[ngheId].count = 0;
        }
      }
    }
    return nhanVat.tuNgheBonus;
  }

  function applyStatBonus(nhanVat, statKey, amount) {
    if (!nhanVat || !statKey || !amount) return;
    const camelKey = statKey.replace(/_([a-z])/g, (_, l) => l.toUpperCase());

    if (nhanVat.chiSo && typeof nhanVat.chiSo === "object") {
      if (typeof nhanVat.chiSo[statKey] === "number") {
        nhanVat.chiSo[statKey] += amount;
      } else if (typeof nhanVat.chiSo[camelKey] === "number") {
        nhanVat.chiSo[camelKey] += amount;
      }
    }

    if (typeof nhanVat[statKey] === "number") {
      nhanVat[statKey] += amount;
    } else if (typeof nhanVat[camelKey] === "number") {
      nhanVat[camelKey] += amount;
    } else if (!nhanVat.chiSo || (typeof nhanVat.chiSo[statKey] !== "number" && typeof nhanVat.chiSo[camelKey] !== "number")) {
      nhanVat[statKey] = (Number(nhanVat[statKey]) || 0) + amount;
    }
  }

  function processCucPhamBonus(nhanVat, ngheId) {
    if (!nhanVat || !TALENT_IDS.includes(ngheId)) return null;
    const bonus = ensureBonusData(nhanVat);
    const entry = bonus && bonus.nghe && bonus.nghe[ngheId];
    if (!entry) return null;

    const prof = nhanVat.nghe && nhanVat.nghe[ngheId];
    const currentBac = Number(prof && prof.bac) || 0;

    if (currentBac > entry.bac) {
      entry.bac = currentBac;
      entry.count = 0;
    }

    if (entry.count >= CUC_PHAM_BONUS_AMOUNTS.length) {
      return null;
    }

    const amount = CUC_PHAM_BONUS_AMOUNTS[entry.count];
    const statKey = CUC_PHAM_STAT_MAP[ngheId];
    entry.count += 1;

    applyStatBonus(nhanVat, statKey, amount);

    return {
      ngheId,
      statKey,
      statLabel: CUC_PHAM_STAT_LABELS[statKey],
      amount,
      bac: entry.bac,
      count: entry.count,
      maxCount: CUC_PHAM_BONUS_AMOUNTS.length
    };
  }

  function formatCucPhamBonusStatus(ngheId, bonusEntry, curBac = 0) {
    if (!TALENT_IDS.includes(ngheId)) return "";
    const effectiveCount = (bonusEntry && Number(bonusEntry.bac) === Number(curBac))
      ? Math.max(0, Number(bonusEntry.count) || 0)
      : 0;
    const remaining = Math.max(0, CUC_PHAM_BONUS_AMOUNTS.length - effectiveCount);
    const nextBonus = CUC_PHAM_BONUS_AMOUNTS[effectiveCount] || 0;
    const targetStatKey = CUC_PHAM_STAT_MAP[ngheId];
    const targetStatLabel = CUC_PHAM_STAT_LABELS[targetStatKey] || "Thuộc tính";
    if (remaining > 0) {
      return `Cực phẩm: còn ${remaining}/2 lượt (+${nextBonus} ${targetStatLabel})`;
    }
    const nextTitle = curBac < 4 ? professionTitle(ngheId, curBac + 1) : null;
    return `Cực phẩm: 0/2 lượt (đã hết, chờ thăng cấp ${nextTitle || "nghề"})`;
  }
  // ===== src/features/crafting-formula/distribution.js =====
// [Tính năng] Bảng xác suất cơ sở và thuật toán phân phối phẩm chất luyện chế.
// Cung cấp: CRAFT_OUTCOMES, CRAFT_BASE_TABLE, OVER_TIER_TABLE, TALENT_BRACKETS, clampMasteryCap, cloneDistribution, moveProbability, distributionTotal, normalizeDistribution, findTalentBracket, computeFailureSplit, computeSuccessSplit, applyQualityCaps, buildCraftDistribution
// Phụ thuộc: không có

  const CRAFT_OUTCOMES = Object.freeze([
    "hong_nang", "hong", "ha", "trung", "thuong", "cuc"
  ]);
  const CRAFT_BASE_TABLE = Object.freeze([
    Object.freeze({ hong_nang: 4, hong: 32, ha: 45, trung: 17, thuong: 2, cuc: 0 }),
    Object.freeze({ hong_nang: 2, hong: 20, ha: 42, trung: 29, thuong: 7, cuc: 0 }),
    Object.freeze({ hong_nang: 1, hong: 12, ha: 33, trung: 40, thuong: 13, cuc: 1 }),
    Object.freeze({ hong_nang: 1, hong: 8, ha: 22, trung: 44, thuong: 21, cuc: 4 })
  ]);
  const OVER_TIER_TABLE = Object.freeze([
    Object.freeze({ hong_nang: 55, hong: 35, ha: 9, trung: 1, thuong: 0, cuc: 0 }),
    Object.freeze({ hong_nang: 45, hong: 35, ha: 16, trung: 4, thuong: 0, cuc: 0 }),
    Object.freeze({ hong_nang: 32, hong: 36, ha: 23, trung: 8, thuong: 1, cuc: 0 }),
    Object.freeze({ hong_nang: 20, hong: 30, ha: 31, trung: 16, thuong: 3, cuc: 0 })
  ]);
  const TALENT_BRACKETS = Object.freeze([
    Object.freeze({ min: 0, max: 19, failMul: 1.25, failDeltaMin: 3, heavyDelta: 0.08, qualityShift: -0.22 }),
    Object.freeze({ min: 20, max: 39, failMul: 1, failDeltaMin: 0, heavyDelta: 0, qualityShift: 0 }),
    Object.freeze({ min: 40, max: 59, failMul: 0.85, failDeltaMin: -1, heavyDelta: -0.03, qualityShift: 0.12 }),
    Object.freeze({ min: 60, max: 79, failMul: 0.70, failDeltaMin: -2, heavyDelta: -0.06, qualityShift: 0.22 }),
    Object.freeze({ min: 80, max: 100, failMul: 0.55, failDeltaMin: -3, heavyDelta: -0.10, qualityShift: 0.32 })
  ]);

  function clampMasteryCap(value) { return Math.max(0, Math.min(3, Math.floor(Number(value) || 0))); }
  function cloneDistribution(value) { return Object.fromEntries(CRAFT_OUTCOMES.map(key => [key, Number(value[key]) || 0])); }
  function moveProbability(distribution, from, to, amount) {
    const moved = Math.min(distribution[from], Math.max(0, Number(amount) || 0));
    distribution[from] -= moved; distribution[to] += moved; return moved;
  }
  function distributionTotal(distribution) { return CRAFT_OUTCOMES.reduce((sum, key) => sum + distribution[key], 0); }
  function normalizeDistribution(distribution) {
    for (const key of CRAFT_OUTCOMES) {
      distribution[key] = Math.max(0, Math.round(distribution[key]));
    }
    const delta = 100 - distributionTotal(distribution);
    if (delta !== 0) {
      const target = distribution.trung + delta >= 0 ? "trung" : (distribution.ha + delta >= 0 ? "ha" : "hong");
      distribution[target] = Math.max(0, distribution[target] + delta);
    }
    return distribution;
  }
  function findTalentBracket(talent) {
    return TALENT_BRACKETS.find(item => talent >= item.min && talent <= item.max) || TALENT_BRACKETS[1];
  }
  function computeFailureSplit(base, bracket, context, overTier) {
    const baseFail = base.hong_nang + base.hong;
    const baseHeavyRatio = baseFail > 0 ? base.hong_nang / baseFail : 0;
    const hoaHau = context.hoaHau || "thuong";
    const matching = Math.min(3, Math.max(-2, Number(context.matchingConditions) || 0));
    const injury = Math.min(4, Math.max(0, Number(context.injury) || 0));
    const isFireCraft = !context.nghe || context.nghe === "luyen_dan" || context.nghe === "luyen_bao";
    const hasToolGrade = Number.isFinite(Number(context.toolGrade)) && Number.isFinite(Number(context.resultTier));
    const toolDiff = hasToolGrade
      ? Number(context.toolGrade) - Number(context.resultTier)
      : (context.toolAboveRequirement ? 1 : 0);
    const missingTool = hasToolGrade && Number(context.toolGrade) <= 0;

    let fail = baseFail;
    if (bracket.failMul > 1) {
      fail += Math.max(bracket.failDeltaMin, Math.round(baseFail * (bracket.failMul - 1)));
    } else if (bracket.failMul < 1) {
      fail -= Math.max(-bracket.failDeltaMin, Math.round(baseFail * (1 - bracket.failMul)));
    }

    if (hoaHau === "on") {
      fail -= Math.max(2, Math.round(fail * 0.20));
    } else if (hoaHau === "lieu") {
      fail += Math.max(6, Math.round(fail * 0.25));
    }

    if (missingTool) {
      fail += Math.max(3, Math.round(fail * 0.18));
    } else if (toolDiff < 0) {
      fail += Math.max(2, Math.round(fail * 0.08));
    } else if (toolDiff > 0) {
      fail -= Math.max(1, Math.round(fail * 0.05)) * Math.min(2, toolDiff);
    }

    if (context.hoaLinhCan && isFireCraft) {
      fail -= Math.max(1, Math.round(fail * 0.08));
    }
    if (context.danDuocDung || context.danSinh) {
      fail -= Math.max(1, Math.round(fail * 0.10));
    }
    if (context.underTier) {
      fail -= Math.max(1, Math.round(fail * 0.10));
    }
    if (matching > 0) {
      for (let i = 0; i < matching; i++) {
        fail -= Math.max(1, Math.round(fail * 0.03));
      }
    } else if (matching < 0) {
      for (let i = 0; i < -matching; i++) {
        fail += Math.max(1, Math.round(fail * 0.03));
      }
    }
    for (let i = 0; i < injury; i++) {
      fail += Math.max(3, Math.round((100 - fail) * 0.08));
    }

    if (overTier && fail < baseFail) {
      fail = baseFail - Math.round((baseFail - fail) * 0.5);
    }

    const overFloor = overTier ? [78, 65, 50, 32][clampMasteryCap(context.masteryCap)] : 0;
    const minFail = Math.max(overFloor, hoaHau === "lieu" ? 10 : 3);
    const totalFail = Math.max(minFail, Math.min(95, fail));

    let heavyRatio = baseHeavyRatio;
    if (hoaHau === "on" || context.thieuDot) {
      heavyRatio = 0;
    } else {
      if (hoaHau === "lieu") {
        heavyRatio = Math.min(0.75, Math.max(0.45, heavyRatio + 0.30));
      }
      heavyRatio += bracket.heavyDelta;
      if (context.diHoa && isFireCraft) heavyRatio -= 0.05;
      if (missingTool) {
        heavyRatio += 0.08;
      } else if (toolDiff < 0) {
        heavyRatio += 0.05;
      } else if (toolDiff > 0) {
        heavyRatio -= 0.05 * Math.min(2, toolDiff);
      }
      heavyRatio += injury * 0.04;
      heavyRatio = Math.max(0, Math.min(0.85, heavyRatio));
    }

    const hong_nang = Math.round(totalFail * heavyRatio);
    const hong = totalFail - hong_nang;
    return { totalFail, hong_nang, hong };
  }
  function computeSuccessSplit(base, totalSuccess, bracket, context, masteryCap, talentValue, overTier) {
    const baseSuccess = base.ha + base.trung + base.thuong + base.cuc;
    const scale = baseSuccess > 0 ? totalSuccess / baseSuccess : 0;
    const d = {
      ha: base.ha * scale,
      trung: base.trung * scale,
      thuong: base.thuong * scale,
      cuc: base.cuc * scale
    };

    const hoaHau = context.hoaHau || "thuong";
    const premium = Math.min(3, Math.max(-1, Number(context.premiumIngredients) || 0));
    const matching = Math.min(3, Math.max(-2, Number(context.matchingConditions) || 0));
    const isFireCraft = !context.nghe || context.nghe === "luyen_dan" || context.nghe === "luyen_bao";
    const hasToolGrade = Number.isFinite(Number(context.toolGrade)) && Number.isFinite(Number(context.resultTier));
    const toolDiff = hasToolGrade
      ? Number(context.toolGrade) - Number(context.resultTier)
      : (context.toolAboveRequirement ? 1 : 0);
    const missingTool = hasToolGrade && Number(context.toolGrade) <= 0;

    let shift = bracket.qualityShift;
    if (hoaHau === "lieu") shift += 0.24;
    if (hoaHau === "on") shift -= 0.10;
    if (context.hoaLinhCan && isFireCraft) shift += 0.08;
    if (context.diHoa && isFireCraft) shift += 0.12;
    if (missingTool) {
      shift -= 0.12;
    } else if (toolDiff < 0) {
      shift -= 0.06;
    } else if (toolDiff > 0) {
      shift += 0.05 * Math.min(2, toolDiff);
    }
    shift += premium * 0.10;
    shift += matching * 0.05;
    if (context.underTier) {
      shift += 0.10;
    }
    shift = Math.max(-0.50, Math.min(0.65, shift));

    if (shift > 0) {
      moveProbability(d, "ha", "trung", Math.max(d.ha * shift, totalSuccess * shift * 0.40));
      moveProbability(d, "trung", "thuong", Math.max(d.trung * (shift * 0.70), totalSuccess * shift * 0.32));
      if (!overTier && masteryCap === 3) {
        moveProbability(d, "thuong", "cuc", Math.max(d.thuong * (shift * 0.25), totalSuccess * shift * 0.10));
      } else if (!overTier && masteryCap === 2 && (talentValue >= 60 || hoaHau === "lieu" || shift >= 0.15)) {
        moveProbability(d, "thuong", "cuc", d.thuong * (shift * 0.15));
      }
    } else if (shift < 0) {
      const down = -shift;
      moveProbability(d, "cuc", "thuong", Math.max(d.cuc * down, totalSuccess * down * 0.08));
      moveProbability(d, "thuong", "trung", Math.max(d.thuong * down, totalSuccess * down * 0.28));
      moveProbability(d, "trung", "ha", Math.max(d.trung * (down * 0.75), totalSuccess * down * 0.35));
    }
    if (hoaHau === "on" && d.cuc > 0) {
      moveProbability(d, "cuc", "thuong", d.cuc);
    }
    return d;
  }
  function applyQualityCaps(d, masteryCap, overTier, hoaHau) {
    const caps = overTier ? [10, 0] : [[8, 0], [16, 0], [26, 4], [36, 12]][masteryCap];
    const cucCap = hoaHau === "on" ? 0 : caps[1];
    if (d.cuc > cucCap) moveProbability(d, "cuc", "thuong", d.cuc - cucCap);
    if (d.thuong > caps[0]) moveProbability(d, "thuong", "trung", d.thuong - caps[0]);
  }
  function buildCraftDistribution(input = {}) {
    const isUnderTier = Boolean(input.underTier);
    const masteryCap = isUnderTier ? 3 : clampMasteryCap(input.masteryCap);
    const talentValue = Number.isFinite(Number(input.talent)) ? Math.max(0, Math.min(100, Number(input.talent))) : 30;
    const overTier = !isUnderTier && Boolean(input.overTier);
    const base = (overTier ? OVER_TIER_TABLE : CRAFT_BASE_TABLE)[masteryCap];
    const bracket = findTalentBracket(talentValue);
    const { totalFail, hong_nang, hong } = computeFailureSplit(base, bracket, input, overTier);
    const success = computeSuccessSplit(base, 100 - totalFail, bracket, input, masteryCap, talentValue, overTier);
    const d = cloneDistribution({ hong_nang, hong, ...success });
    applyQualityCaps(d, masteryCap, overTier, input.hoaHau || "thuong");
    return normalizeDistribution(d);
  }
  // ===== src/features/crafting-formula/context.js =====
// [Tính năng] Trích xuất ngữ cảnh luyện chế từ trạng thái nhân vật, đơn phương và DOM.
// Cung cấp: craftContextFromState, findLuyenCheChoiceFromDOM, parseOriginalDistribution, hoaHauFromOriginalDistribution, extractNguonModifiers, resolveAuxiliaryModifiers
// Phụ thuộc: TALENT_IDS (core/constants.js), professionMaxGrade, isRecipeUnderTier (core/profession.js), CRAFT_OUTCOMES, clampMasteryCap, distributionTotal (features/crafting-formula/distribution.js)

  function craftContextFromState(input) {
    if (!input || !input.recipe || !Number.isFinite(Number(input.resultTier)) || !Number.isFinite(Number(input.currentMaxGrade))) return null;
    const ngheId = input.recipe.nghe;
    const talent = input.nhanVat && input.nhanVat.tuNgheTalent && input.nhanVat.tuNgheTalent.nghe;
    const mastery = input.nhanVat && input.nhanVat.tuNgheMastery && input.nhanVat.tuNgheMastery.nghe;
    const talentValue = talent && Number(talent[ngheId]);
    const masteryValue = mastery && mastery[ngheId];
    const profession = input.nhanVat && input.nhanVat.nghe && input.nhanVat.nghe[ngheId];
    const professionBac = Number(input.professionBac ?? (profession && profession.bac)) || 0;

    const underTier = isRecipeUnderTier(input.resultTier, professionBac);
    const naturalCap = clampMasteryCap(masteryValue && masteryValue.cap);
    const effectiveCap = underTier ? 3 : naturalCap;

    const context = {
      masteryCap: effectiveCap,
      talent: Number.isFinite(talentValue) ? talentValue : 30,
      overTier: Number(input.resultTier) > Number(input.currentMaxGrade),
      hoaHau: input.hoaHau || "thuong",
      injury: Math.max(0, Number(input.nhanVat && input.nhanVat.thuongThe) || 0)
    };
    if (underTier) {
      context.underTier = true;
    }
    if (input.nghe) context.nghe = input.nghe;
    if (input.thieuDot) context.thieuDot = true;
    if (Number.isFinite(Number(input.toolGrade))) {
      context.toolGrade = Number(input.toolGrade);
      context.resultTier = Number(input.resultTier);
    }
    if (input.toolAboveRequirement) context.toolAboveRequirement = true;
    if (input.hoaLinhCan) context.hoaLinhCan = true;
    if (input.diHoa) context.diHoa = true;
    if (Number(input.matchingConditions)) context.matchingConditions = Number(input.matchingConditions);
    if (Number(input.premiumIngredients)) context.premiumIngredients = Number(input.premiumIngredients);
    if (input.danDuocDung || input.danSinh) context.danDuocDung = true;
    return context;
  }

  function findLuyenCheChoiceFromDOM(recipeId, expectedHoa) {
    if (typeof document === "undefined") return null;
    const root = document.querySelector(".luyen-che");
    if (!root) return null;
    const fiberKey = Object.keys(root).find(k => k.startsWith("__reactFiber$"));
    let f = fiberKey ? root[fiberKey] : null;
    let fallbackChoice = null;
    for (let depth = 0; f && depth < 8; depth++, f = f.return) {
      for (const candidate of [f.alternate, f]) {
        if (!candidate) continue;
        for (let h = candidate.memoizedState; h; h = h.next) {
          const st = h.memoizedState;
          if (st && typeof st === "object" && !Array.isArray(st) && (!recipeId || st.dp === recipeId)) {
            if (!expectedHoa || st.hoa === expectedHoa) return st;
            if (!fallbackChoice) fallbackChoice = st;
          }
        }
      }
    }
    return fallbackChoice;
  }

  function parseOriginalDistribution(distribution, recipeId) {
    const heavyFail = Math.max(0, Number(distribution && distribution.hong_nang) || 0);
    const lightFail = Math.max(0, Number(distribution && distribution.hong) || 0);
    const failed = heavyFail + lightFail;
    const ha = Math.max(0, Number(distribution && distribution.ha) || 0);
    const trung = Math.max(0, Number(distribution && distribution.trung) || 0);
    const thuong = Math.max(0, Number(distribution && distribution.thuong) || 0);
    const cuc = Math.max(0, Number(distribution && distribution.cuc) || 0);
    const succeeded = ha + trung + thuong + cuc;

    let hoaHau = "thuong";
    let thieuDot = false;
    if (failed > 0) {
      const heavyRatio = heavyFail / failed;
      if (heavyRatio >= 0.375) {
        hoaHau = "lieu";
      } else if (heavyRatio >= 0.125) {
        hoaHau = "thuong";
      } else if (succeeded > 0 && Math.abs(trung / succeeded - 0.45) < 0.025) {
        hoaHau = "lieu";
        thieuDot = true;
      } else {
        hoaHau = "on";
      }
    } else if (succeeded > 0) {
      const r = ha / succeeded;
      const s = trung / succeeded;
      const h = (thuong + cuc) / succeeded;
      if (Math.abs(s - 0.45) < 0.025) {
        hoaHau = "lieu";
        const uiChoice = findLuyenCheChoiceFromDOM(recipeId, "lieu");
        if (uiChoice && typeof uiChoice.thieuDot === "boolean") {
          thieuDot = uiChoice.thieuDot;
        } else if (typeof document !== "undefined") {
          const cb = document.querySelector(".luyen-che .lc-thieu-dot input[type='checkbox']");
          if (cb) thieuDot = Boolean(cb.checked);
        }
      } else if (r >= 0.275 || h <= 0.225) {
        hoaHau = "on";
      } else {
        hoaHau = "thuong";
      }
    }

    const expectedTrungShare = hoaHau === "lieu" ? 0.45 : 0.50;
    const baseHaShare = hoaHau === "on" ? 0.40 : hoaHau === "thuong" ? 0.25 : 0.10;
    const isStandardPhanBo = succeeded > 0 && Math.abs(trung / succeeded - expectedTrungShare) < 0.025;
    const danSinh = Boolean(isStandardPhanBo && (ha / succeeded) < baseHaShare - 0.03);

    return { hoaHau, thieuDot, danSinh, totalSuccess: succeeded, totalFail: failed };
  }

  function hoaHauFromOriginalDistribution(distribution) {
    return parseOriginalDistribution(distribution).hoaHau;
  }

  function extractNguonModifiers(nguonRows, ngheId, grade) {
    if (!Array.isArray(nguonRows)) return null;
    const isFireCraft = ngheId === "luyen_dan" || ngheId === "luyen_bao";
    let toolAboveRequirement = false;
    let hoaLinhCan = false;
    let diHoa = false;
    let matchingConditions = 0;
    let premiumIngredients = 0;
    let danDuocDung = false;

    const toolRow = nguonRows[3];
    if (toolRow && Number(toolRow.gt) > 0) {
      const toolGrade = Math.round(Number(toolRow.gt) / 3);
      if (toolGrade > Number(grade)) toolAboveRequirement = true;
    }

    if (isFireCraft) {
      const fireRow = nguonRows[4];
      if (fireRow && Number(fireRow.gt) > 0) diHoa = true;
      const locRow = nguonRows[5];
      if (locRow) {
        if (Number(locRow.gt) > 0) matchingConditions += 1;
        else if (Number(locRow.gt) < 0) matchingConditions -= 1;
      }
    } else {
      const locRow = nguonRows[4];
      if (locRow) {
        if (Number(locRow.gt) > 0) matchingConditions += 1;
        else if (Number(locRow.gt) < 0) matchingConditions -= 1;
      }
    }

    for (const row of nguonRows) {
      if (!row || !row.ten) continue;
      const gt = Number(row.gt) || 0;
      if (row.ten === "Hỏa linh căn" && gt > 0) {
        hoaLinhCan = true;
      } else if (row.ten.startsWith("Linh căn hợp hệ") && gt > 0) {
        matchingConditions += 1;
      } else if (row.ten === "Lửa bí phương") {
        if (gt > 0) matchingConditions += 1;
        else if (gt < 0) matchingConditions -= 1;
      } else if (row.ten === "Phụ liệu phẩm cao" && gt > 0) {
        premiumIngredients += 1;
      } else if (row.ten === "Dẫn dược") {
        if (gt > 0) {
          premiumIngredients += 1;
          danDuocDung = true;
        } else if (gt < 0) {
          premiumIngredients -= 1;
        }
      }
    }

    return {
      toolAboveRequirement,
      hoaLinhCan,
      diHoa,
      matchingConditions,
      premiumIngredients,
      danDuocDung
    };
  }

  function resolveAuxiliaryModifiers(hook, state, tt, parsedOriginal) {
    const ngheId = hook.profession;
    const isFireCraft = ngheId === "luyen_dan" || ngheId === "luyen_bao";
    const nhanVat = state && state.run && state.run.nhanVat;
    const hoaHau = parsedOriginal.hoaHau;
    let premiumBonus = parsedOriginal.danSinh ? 1 : 0;
    let danDuocDungBonus = Boolean(parsedOriginal.danSinh);

    const globalTt = typeof window !== "undefined" && window.tuTien ? window.tuTien : null;
    let luyenCheCore = null;
    try {
      luyenCheCore = (tt && tt.core && tt.core["progress/luyen_che"]) ||
        (globalTt && globalTt.core && globalTt.core["progress/luyen_che"]);
    } catch {
      luyenCheCore = null;
    }
    let content = null;
    try {
      content = (tt && tt.content) || (state && state.content) || (globalTt && globalTt.content);
    } catch {
      content = state && state.content;
    }

    let equippedToolGrade = 0;
    let hasEquippedDiHoa = false;
    if (content && content.items && typeof content.items.get === "function" && nhanVat && nhanVat.trangBi) {
      for (const itemId of Object.values(nhanVat.trangBi)) {
        if (!itemId) continue;
        try {
          const item = content.items.get(itemId);
          if (!item) continue;
          if (item.dung_cu === ngheId) {
            let g = Number(item.pham_cap ?? item.pham) || 0;
            if (item.dung_cu_tinh_pham || (typeof item.id === "string" && item.id.endsWith("_tinh_pham"))) {
              g += 1;
            }
            if (g > equippedToolGrade) equippedToolGrade = g;
          }
          if (isFireCraft && (item.loai === "di_hoa" || item.loai === "linh_hoa")) {
            hasEquippedDiHoa = true;
          }
        } catch {
          // Bỏ qua nếu không đọc được trang bị
        }
      }
    }

    const isExamSession = Boolean(state && state.run && state.run.nhanVat && state.run.nhanVat.tuNgheExam && state.run.nhanVat.tuNgheExam.activeSession);
    const standardGrade = isExamSession ? (Number(hook.grade) || 1) : 0;
    const effectiveToolGrade = Math.max(equippedToolGrade, standardGrade);

    if (luyenCheCore && typeof luyenCheCore.nguonDiem === "function" && content && state && state.run) {
      try {
        const uiChoice = findLuyenCheChoiceFromDOM(hook.recipe, hoaHau);
        const choiceArg = {
          dp: hook.recipe,
          hoa: hoaHau,
          phu: uiChoice && Array.isArray(uiChoice.phu) ? uiChoice.phu : [],
          dan: uiChoice && uiChoice.dan ? uiChoice.dan : undefined
        };
        const nguonRows = luyenCheCore.nguonDiem(
          { ...state, run: state.run, content },
          choiceArg,
          {}
        );
        const extracted = extractNguonModifiers(nguonRows, ngheId, hook.grade);
        if (extracted) {
          const rowToolGrade = nguonRows[3] && Number(nguonRows[3].gt) > 0
            ? Math.round(Number(nguonRows[3].gt) / 3)
            : 0;
          const finalToolGrade = Math.max(effectiveToolGrade, rowToolGrade);
          extracted.toolGrade = finalToolGrade;
          extracted.toolAboveRequirement = finalToolGrade > Number(hook.grade);
          if (hasEquippedDiHoa) extracted.diHoa = true;
          extracted.premiumIngredients += premiumBonus;
          if (danDuocDungBonus) extracted.danDuocDung = true;
          return extracted;
        }
      } catch {
        // Fallback xuống kiểm tra trực tiếp từ state & content
      }
    }

    const hasContentItems = Boolean(content && content.items && typeof content.items.get === "function");
    const finalToolGrade = effectiveToolGrade;
    const toolAboveRequirement = finalToolGrade > Number(hook.grade);
    let hoaLinhCan = false;
    let diHoa = hasEquippedDiHoa;
    let matchingConditions = 0;
    const linhCanHe = nhanVat && nhanVat.linhCan && Array.isArray(nhanVat.linhCan.he)
      ? nhanVat.linhCan.he
      : [];

    if (isFireCraft && linhCanHe.includes("hoa")) {
      hoaLinhCan = true;
    }

    let recipeObj = null;
    if (content && content.donPhuong && typeof content.donPhuong.get === "function") {
      try {
        recipeObj = content.donPhuong.get(hook.recipe);
      } catch {
        recipeObj = null;
      }
    }

    if (recipeObj) {
      if (!isFireCraft && hasContentItems) {
        try {
          const outItem = content.items.get(recipeObj.ra);
          const itemHe = outItem && (Array.isArray(outItem.he) ? outItem.he[0] : outItem.he);
          if (itemHe && itemHe !== "vo_sac" && linhCanHe.includes(itemHe)) {
            matchingConditions += 1;
          }
        } catch {
          // Bỏ qua nếu không đọc được item
        }
      }
      if (recipeObj.hoa) {
        const d = recipeObj.hoa === "van"
          ? (hoaHau === "on" ? 1 : hoaHau === "lieu" ? -1 : 0)
          : (hoaHau === "lieu" ? 1 : hoaHau === "on" ? -1 : 0);
        matchingConditions += d;
      }
    }

    const result = {
      toolAboveRequirement,
      hoaLinhCan,
      diHoa,
      matchingConditions,
      premiumIngredients: premiumBonus,
      danDuocDung: danDuocDungBonus
    };
    if (hasContentItems || isExamSession) {
      result.toolGrade = finalToolGrade;
    }
    return result;
  }
  // ===== src/features/crafting-formula/hook-adapter.js =====
// [Tính năng] Điều hợp hook tính xác suất chế tạo của game gốc sang công thức Tứ Nghệ.
// Cung cấp: forceCucMode, craftDistributionFromHook, craftDistributionDiagnostic
// Phụ thuộc: professionMaxGrade, isRecipeUnderTier (core/profession.js), buildCraftDistribution (features/crafting-formula/distribution.js), craftContextFromState, parseOriginalDistribution, resolveAuxiliaryModifiers (features/crafting-formula/context.js)

  let forceCucMode = false;

  function craftDistributionFromHook(hook, state, tt) {
    if (hook && (hook.kind === "batch" || hook.kind === "exam") && hook.recipe) {
      const parsedForTiming = hook.value ? parseOriginalDistribution(hook.value, hook.recipe) : null;
      recordCraftBatchHoaHau(hook.recipe, parsedForTiming && parsedForTiming.hoaHau ? parsedForTiming.hoaHau : "thuong");
    }
    if (forceCucMode || (typeof window !== "undefined" && window.__tuNgheForceCuc)) {
      return { cuc: 1, thuong: 0, trung: 0, ha: 0, hong: 0, hong_nang: 0 };
    }
    const original = hook && hook.value;
    const isExamSession = Boolean(state && state.run && state.run.nhanVat && state.run.nhanVat.tuNgheExam && state.run.nhanVat.tuNgheExam.activeSession);
    const isValidKind = hook && (hook.kind === "batch" || hook.kind === "exam" || isExamSession);
    if (
      !hook ||
      !isValidKind ||
      !TALENT_IDS.includes(hook.profession) ||
      !original
    ) {
      return original;
    }

    const nhanVat = state && state.run && state.run.nhanVat;
    const profession = nhanVat && nhanVat.nghe && nhanVat.nghe[hook.profession];
    const currentProfessionTier = Number(profession && profession.bac);
    if (!nhanVat || !Number.isFinite(currentProfessionTier)) return original;

    const parsedOriginal = parseOriginalDistribution(original, hook.recipe);
    const aux = resolveAuxiliaryModifiers(hook, state, tt, parsedOriginal);

    const context = craftContextFromState({
      nhanVat,
      nghe: hook.profession,
      recipe: { nghe: hook.profession },
      resultTier: hook.grade,
      currentMaxGrade: professionMaxGrade(currentProfessionTier),
      professionBac: currentProfessionTier,
      hoaHau: parsedOriginal.hoaHau,
      thieuDot: parsedOriginal.thieuDot,
      ...aux
    });
    if (!context) return original;

    return Object.fromEntries(
      Object.entries(buildCraftDistribution(context)).map(([result, percent]) => [
        result,
        percent / 100
      ])
    );
  }

  function craftDistributionDiagnostic(hook, state, distribution, tt) {
    const nhanVat = state && state.run && state.run.nhanVat;
    const profession = nhanVat && nhanVat.nghe && nhanVat.nghe[hook.profession];
    const mastery = nhanVat && nhanVat.tuNgheMastery &&
      nhanVat.tuNgheMastery.nghe &&
      nhanVat.tuNgheMastery.nghe[hook.profession];
    const talent = nhanVat && nhanVat.tuNgheTalent &&
      nhanVat.tuNgheTalent.nghe &&
      nhanVat.tuNgheTalent.nghe[hook.profession];
    const professionTier = profession && profession.bac;
    const maxGrade = professionMaxGrade(professionTier);
    const parsedOriginal = hook && hook.value ? parseOriginalDistribution(hook.value, hook.recipe) : null;
    const modifiers = parsedOriginal && state && tt
      ? resolveAuxiliaryModifiers(hook, state, tt, parsedOriginal)
      : undefined;

    const isUnder = isRecipeUnderTier(hook.grade, professionTier);
    const diag = {
      profession: hook.profession,
      recipe: hook.recipe,
      grade: hook.grade,
      professionTier,
      maxGrade,
      overTier: Number(hook.grade) > maxGrade,
      masteryCap: isUnder ? 3 : (mastery && mastery.cap),
      talent,
      applied: distribution
    };
    if (isUnder) {
      diag.underTier = true;
    }
    if (modifiers) {
      diag.hoaHau = parsedOriginal.hoaHau;
      diag.thieuDot = parsedOriginal.thieuDot;
      diag.modifiers = modifiers;
    }
    return diag;
  }
  // ===== src/features/drug-resistance/index.js =====
// [Tính năng] Sửa lỗi và đồng bộ kháng đan (số lần cắn đan) giữa đan dược thường và tinh phẩm.
// Cung cấp: KNOWN_CRAFTABLE_ELIXIR_IDS, repairCorruptedDrugCounts, needsDrugRepair, syncSharedDrugProperties, ensureSharedDrugResistance
// Phụ thuộc: toPlainCloneableObject (core/utils.js)

  const KNOWN_CRAFTABLE_ELIXIR_IDS = new Set();

  function repairCorruptedDrugCounts(nhanVat) {
    if (!nhanVat || typeof nhanVat !== "object") return;
    if (nhanVat.__tuNgheDrugRepaired_v0112) return;
    nhanVat.__tuNgheDrugRepaired_v0112 = true;

    const dru = nhanVat.drugRealmUses;
    const uses = dru && dru.uses && typeof dru.uses === "object" ? dru.uses : null;
    const du = nhanVat.drugUses;

    // Chỉ nhận diện duy nhất chữ ký dị thường của bug nhân đôi lũy thừa (uVal >= 16, là lũy thừa của 2 và uses === du)
    // Tuyệt đối không can thiệp vào các giá trị cắn đan hợp lệ (1, 2, 3...) hoặc dữ liệu kiếp chơi bình thường
    if (uses && du && typeof du === "object") {
      for (const k of Object.keys(uses)) {
        const uVal = uses[k];
        const dVal = du[k];
        if (typeof uVal === "number" && uVal >= 16 && (uVal & (uVal - 1)) === 0 && uVal === dVal) {
          uses[k] = 1;
          du[k] = 1;
        }
      }
    }
  }

  function needsDrugRepair(nhanVat) {
    if (!nhanVat || typeof nhanVat !== "object") return false;
    if (nhanVat.__tuNgheDrugRepaired_v0112) return false;
    const dru = nhanVat.drugRealmUses;
    const uses = dru && dru.uses && typeof dru.uses === "object" ? dru.uses : null;
    const du = nhanVat.drugUses;
    if (uses && du && typeof du === "object") {
      for (const k of Object.keys(uses)) {
        const uVal = uses[k];
        const dVal = du[k];
        if (typeof uVal === "number" && uVal >= 16 && (uVal & (uVal - 1)) === 0 && uVal === dVal) {
          return true;
        }
      }
    }
    return false;
  }

  function syncSharedDrugProperties(nhanVat) {
    if (!nhanVat || typeof nhanVat !== "object") return;

    // 1. Dọn dẹp Proxy cũ nếu có từ phiên bản trước
    if (nhanVat.drugUses && typeof nhanVat.drugUses === "object") {
      nhanVat.drugUses = toPlainCloneableObject(nhanVat.drugUses);
    }

    if (nhanVat.drugRealmUses && typeof nhanVat.drugRealmUses === "object") {
      if (nhanVat.drugRealmUses.uses && typeof nhanVat.drugRealmUses.uses === "object") {
        nhanVat.drugRealmUses.uses = toPlainCloneableObject(nhanVat.drugRealmUses.uses);
      }
    }

    // 2. Thu thập danh sách ID đan dược cần chia sẻ
    const elixirIds = new Set(KNOWN_CRAFTABLE_ELIXIR_IDS);
    if (nhanVat.drugUses && typeof nhanVat.drugUses === "object") {
      for (const k of Object.keys(nhanVat.drugUses)) {
        if (typeof k === "string") {
          if (k.endsWith("_tinh_pham")) {
            elixirIds.add(k.replace(/_tinh_pham$/, ""));
          } else if (k.startsWith("item.")) {
            elixirIds.add(k);
          }
        }
      }
    }
    if (nhanVat.drugRealmUses && nhanVat.drugRealmUses.uses && typeof nhanVat.drugRealmUses.uses === "object") {
      for (const k of Object.keys(nhanVat.drugRealmUses.uses)) {
        if (typeof k === "string") {
          if (k.endsWith("_tinh_pham")) {
            elixirIds.add(k.replace(/_tinh_pham$/, ""));
          } else if (k.startsWith("item.")) {
            elixirIds.add(k);
          }
        }
      }
    }

    // 3. Gắn getter/setter cho nhanVat.drugUses trên plain object
    // enumerable: false BẮT BUỘC để structuredClone không clone property này, tránh nhân đôi số lần dùng
    const du = nhanVat.drugUses;
    if (du && typeof du === "object") {
      for (const baseId of elixirIds) {
        const tpId = baseId + "_tinh_pham";
        const desc = Object.getOwnPropertyDescriptor(du, tpId);
        if (!desc || !desc.get) {
          if (du[tpId] !== undefined) {
            du[baseId] = Math.max(du[baseId] || 0, du[tpId] || 0);
            delete du[tpId];
          }
          try {
            Object.defineProperty(du, tpId, {
              configurable: true,
              enumerable: false,
              get() {
                return this[baseId] || 0;
              },
              set(v) {
                this[baseId] = v;
              }
            });
          } catch {
            du[tpId] = du[baseId] || 0;
          }
        }
      }
    }

    // 4. Gắn getter/setter cho nhanVat.drugRealmUses.uses trên plain object
    const dru = nhanVat.drugRealmUses;
    if (dru && dru.uses && typeof dru.uses === "object") {
      const uses = dru.uses;
      for (const baseId of elixirIds) {
        const tpId = baseId + "_tinh_pham";
        const desc = Object.getOwnPropertyDescriptor(uses, tpId);
        if (!desc || !desc.get) {
          if (uses[tpId] !== undefined) {
            uses[baseId] = Math.max(uses[baseId] || 0, uses[tpId] || 0);
            delete uses[tpId];
          }
          try {
            Object.defineProperty(uses, tpId, {
              configurable: true,
              enumerable: false,
              get() {
                return this[baseId] || 0;
              },
              set(v) {
                this[baseId] = v;
              }
            });
          } catch {
            uses[tpId] = uses[baseId] || 0;
          }
        }
      }
    }
  }

  function ensureSharedDrugResistance(nhanVat) {
    if (nhanVat && typeof nhanVat === "object") {
      repairCorruptedDrugCounts(nhanVat);
      syncSharedDrugProperties(nhanVat);
    }
  }
  // ===== src/features/tinh-pham/scale-talisman.js =====
// [Tính năng] Tạo và phóng đại chỉ số phù lục Tinh Phẩm.
// Cung cấp: scaleTalisman
// Phụ thuộc: không có

  function scaleTalisman(baseItem) {
    if (!baseItem || typeof baseItem !== "object") return null;
    const item = JSON.parse(JSON.stringify(baseItem));

    item.id = item.id + "_tinh_pham";
    item.ten = item.ten + " (Tinh Phẩm)";
    item.pham_chat = "tinh_pham";
    item.tinhPham = true;
    if (typeof item.gia === "number") {
      item.gia = Math.round(item.gia * 3);
    }
    const extraDesc = "\n[Tinh phẩm luyện chế: Linh văn tinh thuần, uy lực vượt xa thường phẩm.]";
    item.mo_ta = item.mo_ta ? item.mo_ta + extraDesc : extraDesc.trim();

    if (Array.isArray(item.dung)) {
      for (const d of item.dung) {
        if (!d || typeof d !== "object") continue;
        if (d.dung_truyen_tong_phu && typeof d.dung_truyen_tong_phu.tam === "number") {
          d.dung_truyen_tong_phu.tam = Math.round(d.dung_truyen_tong_phu.tam * 1.5);
        }
        if (typeof d.do_duong === "number") {
          d.do_duong = Math.round(d.do_duong * 1.5);
        }
        if (typeof d.tranh_hiem === "number") {
          d.tranh_hiem = Math.round(d.tranh_hiem * 1.5);
        }
        if (typeof d.truyen_am === "number") {
          d.truyen_am = Math.round(d.truyen_am * 1.5);
        }
      }
    }

    if (item.tran && typeof item.tran === "object") {
      const t = item.tran;

      if (typeof t.thuan === "number") {
        t.thuan = Number(Math.min(0.9, Number((t.thuan * 1.5).toFixed(3))));
      }

      if (typeof t.bao_phat === "number") {
        t.bao_phat = t.bao_phat + 1;
      }

      if (t.bo_chay === true) {
        t.khi_huyet = 0.25;
      }

      if (t.chieu && typeof t.chieu === "object") {
        const c = t.chieu;
        if (typeof c.uy === "number") {
          c.uy = Number((c.uy * 1.5).toFixed(2));
        }

        if (typeof c.controlChance === "number") {
          c.controlChance = Number(Math.min(1.0, Number((c.controlChance * 1.25).toFixed(2))));
        }

        if (Array.isArray(c.effects)) {
          for (const eff of c.effects) {
            if (!eff || typeof eff !== "object") continue;
            if (typeof eff.ratio === "number") {
              eff.ratio = Number(Math.min(1.0, Number((eff.ratio * 1.5).toFixed(2))));
            }
            if (typeof eff.chance === "number") {
              eff.chance = Number(Math.min(1.0, Number((eff.chance * 1.25).toFixed(2))));
            }
          }
        }
      }
    }

    return item;
  }
  // ===== src/features/tinh-pham/scale-elixir.js =====
// [Tính năng] Kiểm tra khả năng tạo bản sao và phóng đại hiệu quả đan dược Tinh Phẩm.
// Cung cấp: shouldCloneElixir, scaleElixir
// Phụ thuộc: không có

  function shouldCloneElixir(baseItem) {
    if (!baseItem || typeof baseItem !== "object") return false;

    // Loại trừ các cơ chế nhị phân / không scale
    if (Array.isArray(baseItem.dung)) {
      for (const d of baseItem.dung) {
        if (!d || typeof d !== "object") continue;
        if (d.heal_breakthrough_scar !== undefined) return false;
        if (d.dinh_nhan !== undefined) return false;
        if (d.pha_binh_canh !== undefined) return false;
      }
    }

    let hasScalable = false;

    if (baseItem.dot_pha && typeof baseItem.dot_pha === "object" && typeof baseItem.dot_pha.ti_le === "number") {
      hasScalable = true;
    }
    if (baseItem.tu_luyen && typeof baseItem.tu_luyen === "object" && typeof baseItem.tu_luyen.toc_do === "number") {
      hasScalable = true;
    }

    if (baseItem.tran && typeof baseItem.tran === "object") {
      const t = baseItem.tran;
      if (typeof t.khi_huyet === "number" || typeof t.linh_luc === "number" || typeof t.bao_phat === "number") {
        hasScalable = true;
      }
    }

    if (Array.isArray(baseItem.dung)) {
      for (const d of baseItem.dung) {
        if (!d || typeof d !== "object") continue;
        if (typeof d.tho_nguyen === "number" || typeof d.heal === "number" || typeof d.tu_vi === "number" || typeof d.tam_ma === "number") {
          hasScalable = true;
        }
        if (d.stat && typeof d.stat === "object") {
          hasScalable = true;
        }
      }
    }

    return hasScalable;
  }

  function scaleElixir(baseItem) {
    if (!shouldCloneElixir(baseItem)) return null;
    const item = JSON.parse(JSON.stringify(baseItem));

    item.id = item.id + "_tinh_pham";
    item.ten = item.ten + " (Tinh Phẩm)";
    item.pham_chat = "tinh_pham";
    item.tinhPham = true;
    if (typeof item.gia === "number") {
      item.gia = Math.round(item.gia * 3);
    }
    const extraDesc = "\n[Tinh phẩm luyện chế: Đan văn tự thành, dược lực tinh thuần vượt xa thường phẩm.]";
    item.mo_ta = item.mo_ta ? item.mo_ta + extraDesc : extraDesc.trim();

    // 1. Đột phá đại cảnh giới
    if (item.dot_pha && typeof item.dot_pha === "object") {
      if (typeof item.dot_pha.ti_le === "number") {
        item.dot_pha.ti_le = Number(Math.min(1.0, Number((item.dot_pha.ti_le * 1.5).toFixed(4))));
      }
    }

    // 2. Bế quan tu luyện
    if (item.tu_luyen && typeof item.tu_luyen === "object") {
      if (typeof item.tu_luyen.toc_do === "number") {
        item.tu_luyen.toc_do = Number(Number((item.tu_luyen.toc_do * 1.5).toFixed(3)));
      }
    }

    // 3. Dùng ngoài
    if (Array.isArray(item.dung)) {
      for (const d of item.dung) {
        if (!d || typeof d !== "object") continue;
        if (typeof d.tho_nguyen === "number") {
          d.tho_nguyen = Math.round(d.tho_nguyen * 1.5);
        }
        if (typeof d.heal === "number") {
          d.heal = Math.min(3, Math.round(d.heal * 1.5));
        }
        if (typeof d.tu_vi === "number") {
          d.tu_vi = Number(Number((d.tu_vi * 1.5).toFixed(2)));
        }
        if (typeof d.tam_ma === "number") {
          d.tam_ma = d.tam_ma < 0 ? -Math.round(Math.abs(d.tam_ma) * 1.5) : Math.round(d.tam_ma * 1.5);
        }
        if (d.stat && typeof d.stat === "object") {
          for (const [k, val] of Object.entries(d.stat)) {
            if (typeof val === "number") {
              d.stat[k] = Math.round(val * 1.5);
            }
          }
        }
      }
    }

    // 4. Trong trận
    if (item.tran && typeof item.tran === "object") {
      const t = item.tran;
      if (typeof t.khi_huyet === "number") {
        t.khi_huyet = Number(Math.min(1.0, Number((t.khi_huyet * 1.5).toFixed(3))));
      }
      if (typeof t.linh_luc === "number") {
        t.linh_luc = Math.round(t.linh_luc * 1.5);
      }
      if (typeof t.bao_phat === "number") {
        t.bao_phat = t.bao_phat + 1;
      }
    }

    return item;
  }
  // ===== src/features/tinh-pham/scale-formation.js =====
// [Tính năng] Mô tả hiệu ứng và phóng đại chỉ số trận bàn Tinh Phẩm.
// Cung cấp: getFormationTinhPhamDesc, scaleFormation
// Phụ thuộc: không có

  function getFormationTinhPhamDesc(kieu) {
    switch (kieu) {
      case "sat":
        return "[Tinh phẩm Trận Pháp: Đòn đơn lan 45% (thường 30%) sang 2 mục tiêu lân cận.]";
      case "ngu_hanh":
        return "[Tinh phẩm Trận Pháp: Đòn đúng hệ trận bàn tăng +30% sát thương (thường +20%).]";
      case "pha_thuan":
        return "[Tinh phẩm Trận Pháp: Giảm -75% hộ thuẫn của phe địch (thường -50%).]";
      case "dan_linh":
        return "[Tinh phẩm Trận Pháp: Tăng +22.5% tỷ lệ khống chế, hiệu ứng hại và phù chú (thường +15%).]";
      case "tan_linh":
        return "[Tinh phẩm Trận Pháp: Giảm -37.5% linh lực tự sinh mỗi lượt của địch (thường -25%).]";
      case "tuyet_sinh":
        return "[Tinh phẩm Trận Pháp: Giảm -75% lượng hồi phục khí huyết của địch (thường -50%).]";
      case "me":
        return "[Tinh phẩm Trận Pháp: Đòn đơn của địch có 30% xác suất đánh nhầm đồng bọn (thường 20%).]";
      case "duc_linh":
        return "[Tinh phẩm Trận Pháp: Đặt trên bàn cờ Linh điền: Cây trong vùng ảnh hưởng chín nhanh hơn 45%–80% (thường 30%–55%) & tăng tỷ lệ đột biến.]";
      case "phong_ho":
        return "[Tinh phẩm Trận Pháp: Giảm -75% nguy cơ bị quấy phá và mất trộm; Trận nhãn tăng x1.5 độ bền hứng đòn.]";
      case "tu_linh":
        return "[Tinh phẩm Trận Pháp: Linh khí bế quan +1 bậc & Tăng +50% tốc độ hấp thu tu luyện.]";
      case "huyet_te":
        return "[Tinh phẩm Trận Pháp: Hồi phục 15% linh lực tối đa khi có kẻ ngã xuống (thường 10%).]";
      case "cau_hon":
        return "[Tinh phẩm Trận Pháp: Địch ngã dậy đánh cho ta 3 lượt, tối đa 3 con (thường 2 lượt, 2 con). Tà trận +1 tâm ma.]";
      case "khon":
        return "[Tinh phẩm Trận Pháp: Địch không thể chạy trốn & Tỷ lệ thu phục linh thú tăng x1.5.]";
      case "toa_linh":
        return "[Tinh phẩm Trận Pháp: Địch không thể gọi viện binh & Đè nén linh mạch khiến địch tốn thêm +30% linh lực xuất chiêu.]";
      case "truyen_tong":
        return "[Tinh phẩm Trận Pháp: Tầm dịch chuyển Hoàng tăng lên 6.000 dặm (thường 4.000) & Giảm 50% chi phí linh thạch.]";
      default:
        return "[Tinh phẩm Trận Pháp: Trận văn huyền diệu, trận nhãn cô đọng, uy lực trận pháp tăng vọt.]";
    }
  }

  function scaleFormation(baseItem) {
    if (!baseItem || typeof baseItem !== "object") return null;

    const baseId = String(baseItem.id || "");
    const tinhPhamId = baseId.endsWith("_tinh_pham") ? baseId : baseId + "_tinh_pham";
    const tenGoc = String(baseItem.ten || "");
    const tenMoi = tenGoc.includes("(Tinh Phẩm)") ? tenGoc : tenGoc + " (Tinh Phẩm)";
    const giaMoi = Math.round((Number(baseItem.gia) || 0) * 3);
    const moTaTinhPham = getFormationTinhPhamDesc(baseItem.tran_phap?.kieu);

    const item = {
      ...baseItem,
      id: tinhPhamId,
      ten: tenMoi,
      pham_chat: "tinh_pham",
      tinhPham: true,
      gia: giaMoi,
      mo_ta: (baseItem.mo_ta || "") + "\n" + moTaTinhPham,
      tran_phap: baseItem.tran_phap ? { ...baseItem.tran_phap } : {}
    };

    const tp = item.tran_phap;
    tp.tinhPham = true;
    tp.scale = 1.5;

    const kieu = tp.kieu;
    switch (kieu) {
      case "sat":
        // 1. Sát trận: đòn đơn trúng 1 địch lan 30% -> 45% sang 2 kẻ kề
        tp.sat_lan = 0.45;
        break;
      case "ngu_hanh":
        // 2. Ngũ hành: đòn đúng hệ trận bàn +20% -> +30% sát thương
        tp.sat_thuong_he = 0.30;
        break;
      case "pha_thuan":
        // 3. Phá thuẫn: hộ thuẫn phe địch nhận -50% -> -75%
        tp.giam_khien = 0.75;
        break;
      case "dan_linh":
        // 4. Dẫn linh: khống chế, hiệu ứng hại, phù +15% -> +22.5%
        tp.tang_hieu_ung = 0.225;
        break;
      case "tan_linh":
        // 5. Tán linh: linh lực phe địch sinh mỗi lượt -25% -> -37.5%
        tp.giam_linh_sinh = 0.375;
        break;
      case "tuyet_sinh":
        // 6. Tuyệt sinh: phe địch hồi khí huyết -50% -> -75%
        tp.giam_hoi_mau = 0.75;
        break;
      case "me":
        // 7. Mê trận: đòn đơn phe địch có 20% -> 30% đánh nhầm đồng đội
        tp.danh_nham = 0.30;
        break;
      case "duc_linh":
        // 8. Dục linh điền: cây gieo mới chín nhanh 30% -> 45%
        tp.chin_nhanh = 0.45;
        break;
      case "phong_ho":
        // 9. Phòng hộ: quấy phá -50% -> -75%, mất trộm -50% -> -75%; Trận nhãn máu/độ bền x1.5
        tp.giam_quay = 0.75;
        tp.nhan_khi_huyet_mul = 1.5;
        break;
      case "tu_linh":
        // 10. Tụ linh: linh khí bế quan +1 bậc & Tốc độ hấp thu tu luyện +50%
        tp.linh_khi_bac = 1;
        tp.tu_luyen_bonus = 0.5;
        break;
      case "huyet_te":
        // 11. Huyết tế (tà): mỗi người ngã hồi 10% -> 15% linh lực tối đa
        tp.hoi_linh_luc = 0.15;
        break;
      case "cau_hon":
        // 12. Câu hồn (tà): địch ngã dậy đánh cho ta 2 -> 3 lượt, tối đa 2 -> 3 con
        tp.quyet_luot = 3;
        tp.quyet_toi_da = 3;
        break;
      case "khon":
        // 13. Khốn địch: địch không chạy được & Tỉ lệ thu phục linh thú x1.5
        tp.thu_phuc_mul = 1.5;
        break;
      case "toa_linh":
        // 14. Tỏa linh (Phương án 1): Địch không gọi viện binh & Đè nén linh mạch khiến phe địch tốn thêm +30% linh lực
        tp.tang_phi_linh_dich = 0.30;
        break;
      case "truyen_tong":
        // 15. Truyền tống: tầm xa Hoàng 4.000 -> 6.000 dặm (x1.5) & Giảm 50% chi phí linh thạch
        tp.tam_xa_mul = 1.5;
        tp.phi_giam = 0.5;
        break;
      default:
        tp.he_so = 1.5;
        break;
    }

    return item;
  }
  // ===== src/features/tinh-pham/scale-gear.js =====
// [Tính năng] Phóng đại thuộc tính pháp khí và trang bị Tinh Phẩm.
// Cung cấp: scaleGear
// Phụ thuộc: không có

  function scaleGear(baseItem) {
    if (!baseItem || typeof baseItem !== "object") return null;

    const baseId = String(baseItem.id || "");
    const tinhPhamId = baseId.endsWith("_tinh_pham") ? baseId : baseId + "_tinh_pham";
    const tenGoc = String(baseItem.ten || "");
    const tenMoi = tenGoc.includes("(Tinh Phẩm)") ? tenGoc : tenGoc + " (Tinh Phẩm)";
    const giaMoi = Math.round((Number(baseItem.gia) || 0) * 3);

    const item = {
      ...baseItem,
      id: tinhPhamId,
      ten: tenMoi,
      pham_chat: "tinh_pham",
      tinhPham: true,
      gia: giaMoi,
      mo_ta: (baseItem.mo_ta || "") + "\n[Tinh phẩm rèn đúc: Tinh hoa địa hỏa tôi luyện, linh tính viên mãn, uy năng tăng vọt.]"
    };

    // 1. Nhóm Pháp Khí (phap_khi)
    if (baseItem.loai === "phap_khi") {
      if (baseItem.chieu && typeof baseItem.chieu === "object") {
        item.chieu = { ...baseItem.chieu };
        const hasEffects = Array.isArray(baseItem.chieu.effects) && baseItem.chieu.effects.length > 0;
        item.tran_phap_luc_he_so = hasEffects ? 1.25 : 1.5;
        const tranDesc = hasEffects ? "Trần pháp lực x1.25" : "Trần pháp lực x1.5";
        item.mo_ta = (baseItem.mo_ta || "") + `\n[Tinh phẩm rèn đúc: Tinh hoa địa hỏa tôi luyện, uy năng tăng vọt, ${tranDesc} khi vượt cảnh giới.]`;

        if (hasEffects) {
          // Có hiệu ứng: uy lực x1.25, hiệu ứng x1.25, trần pháp lực x1.25
          if (baseItem.chieu.uy !== undefined) {
            item.chieu.uy = Math.round(Number(baseItem.chieu.uy) * 1.25 * 100) / 100;
          }
          item.chieu.effects = baseItem.chieu.effects.map(eff => {
            if (!eff || typeof eff !== "object") return eff;
            const scaledEff = { ...eff };
            if (typeof eff.ratio === "number") {
              scaledEff.ratio = Math.round(eff.ratio * 1.25 * 1000) / 1000;
            }
            if (typeof eff.chance === "number") {
              scaledEff.chance = Math.min(1, Math.round(eff.chance * 1.25 * 100) / 100);
            }
            return scaledEff;
          });
        } else {
          // Không có hiệu ứng: uy lực tăng thẳng x1.5
          if (baseItem.chieu.uy !== undefined) {
            item.chieu.uy = Math.round(Number(baseItem.chieu.uy) * 1.5 * 100) / 100;
          }
          if (typeof baseItem.chieu.controlChance === "number") {
            item.chieu.controlChance = Math.min(1, Math.round(baseItem.chieu.controlChance * 1.25 * 100) / 100);
          }
          if (typeof baseItem.chieu.shieldTurns === "number") {
            item.chieu.shieldTurns = baseItem.chieu.shieldTurns + 1;
          }
        }
      }

      // Nội tại bị động bi_dong (16 món Giáp / Pháp Y)
      if (baseItem.bi_dong && typeof baseItem.bi_dong === "object") {
        item.bi_dong = { ...baseItem.bi_dong };
        for (const [k, val] of Object.entries(baseItem.bi_dong)) {
          if (typeof val === "number") {
            item.bi_dong[k] = Math.round(val * 1.5 * 1000) / 1000;
          }
        }
      }

      // Ngự linh (ngu_linh)
      if (baseItem.ngu_linh && typeof baseItem.ngu_linh === "object") {
        item.ngu_linh = {
          ...baseItem.ngu_linh,
          tinhPham: true,
          scale: 1.5
        };
      }

      // Cộng Linh Lực (linh_luc)
      if (typeof baseItem.linh_luc === "number") {
        item.linh_luc = Math.round(baseItem.linh_luc * 1.5);
      }
    }

    // 2. Nhóm Phương Tiện (phuong_tien)
    if (baseItem.loai === "phuong_tien") {
      if (typeof baseItem.di_lai === "number") {
        item.di_lai = Math.round(baseItem.di_lai * 1.5 * 10) / 10;
      }
      if (typeof baseItem.tam === "number") {
        item.tam = Math.round(baseItem.tam * 1.5);
      }
      if (typeof baseItem.than_phap === "number") {
        item.than_phap = Math.round(baseItem.than_phap * 1.5 * 1000) / 1000;
      }
      if (typeof baseItem.tui === "number") {
        item.tui = Math.round(baseItem.tui * 1.5);
      }
      if (typeof baseItem.duoi_theo === "number") {
        item.duoi_theo = Math.round(baseItem.duoi_theo * 1.5 * 1000) / 1000;
      }
    }

    // 3. Nhóm Trữ Vật (tru_vat)
    if (baseItem.loai === "tru_vat") {
      if (typeof baseItem.tru_vat === "number") {
        item.tru_vat = Math.round(baseItem.tru_vat * 1.5);
      }
    }

    // 4. Nhóm Dụng Cụ (dung_cu)
    if (baseItem.loai === "dung_cu" || baseItem.dung_cu) {
      item.dung_cu_tinh_pham = true;
    }

    return item;
  }
  // ===== src/features/tinh-pham/combat-hooks.js =====
// [Tính năng] Can thiệp combat trận pháp và khống chế trần uy lực kỹ năng trang bị Tinh Phẩm.
// Cung cấp: hookCombatFormations, BASE_CEILING_RATIO, getBaseSpellPowerCeiling, calculateCeilingBonusRatio, hookCombatGearSkills, hookCoreCeilingFunctions
// Phụ thuộc: safeOverride (core/utils.js)

  function hookCombatFormations(tran) {
    if (!tran || !Array.isArray(tran.formations)) return;
    if (Object.prototype.hasOwnProperty.call(tran.formations, "push")) {
      delete tran.formations.push;
    }
    delete tran.formations._tuNgheHooked;

    for (let i = 0; i < tran.formations.length; i++) {
      const f = tran.formations[i];
      if (f && !f._tuNgheScaled && typeof f.item === "string" && f.item.endsWith("_tinh_pham")) {
        Object.defineProperty(f, "_tuNgheScaled", {
          value: true,
          enumerable: false,
          configurable: true,
          writable: true
        });
        f.f = Math.round((f.f || 1) * 1.5 * 1000) / 1000;
      }
    }
  }

  const BASE_CEILING_RATIO = 2.5854875;
  function getBaseSpellPowerCeiling(phamCap) {
    const p = Math.max(1, Math.min(7, Math.floor(Number(phamCap) || 1)));
    if (p <= 2) return 15;
    return 15 * Math.pow(BASE_CEILING_RATIO, p - 2);
  }

  function calculateCeilingBonusRatio(spellPower, phamCap, hasEffects) {
    const sp = Number(spellPower) || 0;
    if (sp <= 0) return 1.0;
    const tranGoc = getBaseSpellPowerCeiling(phamCap);
    if (sp <= tranGoc) {
      return 1.0;
    }
    const heSoTran = hasEffects ? 1.25 : 1.5;
    const tranMoi = tranGoc * heSoTran;
    const oldPower = tranGoc;
    const newPower = Math.min(sp, tranMoi);
    return newPower / oldPower;
  }

  function hookCombatGearSkills(tran, itemsRepo) {
    if (!tran || !tran.ta || !Array.isArray(tran.ta.chieu)) return;
    const spellPower = Number(tran.ta.spellPower) || 0;
    if (spellPower <= 0) return;

    for (let i = 0; i < tran.ta.chieu.length; i++) {
      const c = tran.ta.chieu[i];
      if (!c || c._tuNgheTranScaled) continue;

      const rawId = typeof c.item === "string"
        ? c.item
        : (typeof c.id === "string" ? c.id.split("#")[0] : "");
      if (!rawId || !rawId.endsWith("_tinh_pham")) continue;

      const baseId = rawId.replace(/_tinh_pham$/, "");
      const itemObj = (itemsRepo && typeof itemsRepo.get === "function") ? itemsRepo.get(rawId) : null;
      const baseObj = (itemsRepo && typeof itemsRepo.get === "function") ? itemsRepo.get(baseId) : null;

      const phamCap = (itemObj && itemObj.pham_cap) || (baseObj && baseObj.pham_cap) || 2;
      const hasEffects = Boolean(
        (itemObj && itemObj.tran_phap_luc_he_so === 1.25) ||
        (Array.isArray(c.effects) && c.effects.length > 0) ||
        (itemObj && itemObj.chieu && Array.isArray(itemObj.chieu.effects) && itemObj.chieu.effects.length > 0) ||
        (baseObj && baseObj.chieu && Array.isArray(baseObj.chieu.effects) && baseObj.chieu.effects.length > 0)
      );

      const bonusRatio = calculateCeilingBonusRatio(spellPower, phamCap, hasEffects);

      Object.defineProperty(c, "_tuNgheTranScaled", {
        value: bonusRatio,
        enumerable: false,
        configurable: true,
        writable: true
      });
      // Giữ nguyên sát thương chuẩn do game tạo ra từ scaleGear (ví dụ 42,3 cho Thanh Sương Kiếm Tinh Phẩm)
      // Không nhân đúp bonusRatio vào c.uy/c.uyLuc để tránh biến sát thương thành trần pháp lực hoặc số phóng đại.
    }
  }

  function hookCoreCeilingFunctions(coreHolder, itemsRepo) {
    if (!coreHolder) return;
    try {
      const targets = [];
      if (coreHolder.core) {
        targets.push(coreHolder.core);
        if (coreHolder.core.index) targets.push(coreHolder.core.index);
      } else {
        targets.push(coreHolder);
        if (coreHolder.index) targets.push(coreHolder.index);
      }

      for (const target of targets) {
        if (!target || typeof target !== "object") continue;

        // 1. Hook gearOutput
        if (typeof target.gearOutput === "function" && !target.gearOutput._tuNgheHooked) {
          const origGearOutput = target.gearOutput;
          const wrappedGearOutput = function(gearList, options) {
            const res = origGearOutput.apply(this, arguments);
            // Giữ nguyên res gốc từ scaleGear để đảm bảo Uy lực tối đa chuẩn
            return res;
          };
          wrappedGearOutput._tuNgheHooked = true;
          safeOverride(target, "gearOutput", wrappedGearOutput);
        }

        // 2. Hook playerSheet
        if (typeof target.playerSheet === "function" && !target.playerSheet._tuNgheHooked) {
          const origPlayerSheet = target.playerSheet;
          const wrappedPlayerSheet = function(nhanVat, content) {
            const res = origPlayerSheet.apply(this, arguments);
            // Giữ nguyên skills từ scaleGear để đảm bảo Uy lực tối đa chuẩn
            return res;
          };
          wrappedPlayerSheet._tuNgheHooked = true;
          safeOverride(target, "playerSheet", wrappedPlayerSheet);
        }

        // 3. Hook taoBenTa
        if (typeof target.taoBenTa === "function" && !target.taoBenTa._tuNgheHooked) {
          const origTaoBenTa = target.taoBenTa;
          const wrappedTaoBenTa = function(nhanVat, content) {
            const res = origTaoBenTa.apply(this, arguments);
            if (!res || !Array.isArray(res.chieu) || !res.spellPower) return res;
            hookCombatGearSkills(res, (content && content.items) || itemsRepo);
            return res;
          };
          wrappedTaoBenTa._tuNgheHooked = true;
          safeOverride(target, "taoBenTa", wrappedTaoBenTa);
        }
      }
    } catch (err) {
      // Bỏ qua nếu môi trường đóng băng nghiêm ngặt
    }
  }
  // ===== src/features/tinh-pham/star-badge.js =====
// [Tính năng] Xử lý hình ảnh nhãn sao 4 cánh và áp dụng biểu tượng Tinh Phẩm vào slot giao diện.
// Cung cấp: TINH_PHAM_STAR_URL, prepareStarImageData, SLOT_PADDING_EXPAND, starBadgeCanvasPromise, ensureTinhPhamSlotStyle, syncTinhPhamSlotElements, loadStarBadgeCanvas, compositeItemWithStarBadge, setTinhPhamItemAsset
// Phụ thuộc: không có

  const TINH_PHAM_STAR_URL = "https://res.cloudinary.com/dvywhcgid/image/upload/v1794114413/Ngoisao4canh_cmwkmt.png";

  function prepareStarImageData(data, width, height) {
    if (!data || width <= 0 || height <= 0) {
      return { minX: 0, minY: 0, cropW: width || 1, cropH: height || 1 };
    }

    const cornerCoords = [
      [0, 0],
      [width - 1, 0],
      [0, height - 1],
      [width - 1, height - 1]
    ];
    const cornerColors = [];
    let opaqueCorners = 0;

    for (const [cx, cy] of cornerCoords) {
      const idx = (cy * width + cx) * 4;
      if (data[idx + 3] > 180) {
        opaqueCorners++;
        cornerColors.push([data[idx], data[idx + 1], data[idx + 2]]);
      }
    }

    if (opaqueCorners >= 3 && cornerColors.length > 0) {
      const visited = new Uint8Array(width * height);
      const queue = [];

      const colorDist = (r, g, b) => {
        let best = 999;
        for (const [cr, cg, cb] of cornerColors) {
          const d = Math.abs(r - cr) + Math.abs(g - cg) + Math.abs(b - cb);
          if (d < best) best = d;
        }
        return best;
      };

      const tryPush = (x, y) => {
        if (x < 0 || x >= width || y < 0 || y >= height) return;
        const pos = y * width + x;
        if (visited[pos]) return;
        const idx = pos * 4;
        const dist = colorDist(data[idx], data[idx + 1], data[idx + 2]);
        if (dist <= 90) {
          visited[pos] = 1;
          data[idx + 3] = 0;
          queue.push(pos);
        } else if (dist <= 135) {
          visited[pos] = 1;
          const factor = (dist - 90) / 45;
          data[idx + 3] = Math.round(data[idx + 3] * factor);
        }
      };

      for (let x = 0; x < width; x++) {
        tryPush(x, 0);
        tryPush(x, height - 1);
      }
      for (let y = 0; y < height; y++) {
        tryPush(0, y);
        tryPush(width - 1, y);
      }

      let head = 0;
      while (head < queue.length) {
        const pos = queue[head++];
        const x = pos % width;
        const y = (pos - x) / width;
        tryPush(x + 1, y);
        tryPush(x - 1, y);
        tryPush(x, y + 1);
        tryPush(x, y - 1);
      }
    }

    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const alpha = data[(y * width + x) * 4 + 3];
        if (alpha > 140) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX >= minX && maxY >= minY) {
      return {
        minX,
        minY,
        cropW: maxX - minX + 1,
        cropH: maxY - minY + 1
      };
    }
    return { minX: 0, minY: 0, cropW: width, cropH: height };
  }

  const SLOT_PADDING_EXPAND = 60 / 52;
  let starBadgeCanvasPromise = null;
  const compositedAssetPromiseCache = new Map();
  const compositedAssetSyncCache = new Map();

  function ensureTinhPhamSlotStyle() {
    if (typeof document === "undefined" || !document.head) return;
    if (document.getElementById("tu-nghe-tinh-pham-slot-style")) return;
    const style = document.createElement("style");
    style.id = "tu-nghe-tinh-pham-slot-style";
    style.textContent = `
      img[src^="data:image/png"] {
        transform: scale(${SLOT_PADDING_EXPAND.toFixed(4)});
        transform-origin: center center;
      }
      [style*="data:image/png"] {
        background-size: 98% 98% !important;
      }
    `;
    document.head.appendChild(style);
  }

  function syncTinhPhamSlotElements() {
    if (typeof document === "undefined") return;
    ensureTinhPhamSlotStyle();
    const els = document.querySelectorAll('img[src^="data:image/png"], [style*="data:image/png"]');
    for (const el of els) {
      if (el.getAttribute("data-tu-nghe-tp-synced") === "1") continue;
      el.setAttribute("data-tu-nghe-tp-synced", "1");
      if (el.tagName === "IMG") {
        el.style.transform = `scale(${SLOT_PADDING_EXPAND.toFixed(4)})`;
        el.style.transformOrigin = "center center";
      } else if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
        const cs = window.getComputedStyle(el);
        const hasBorder = cs && parseFloat(cs.borderTopWidth) > 0;
        if (hasBorder) {
          el.style.backgroundSize = "98% 98%";
        } else {
          el.style.backgroundSize = "100% 100%";
          el.style.transform = `scale(${SLOT_PADDING_EXPAND.toFixed(4)})`;
          el.style.transformOrigin = "center center";
        }
      }
    }
  }

  function loadStarBadgeCanvas() {
    if (starBadgeCanvasPromise) return starBadgeCanvasPromise;
    if (typeof document === "undefined" || typeof Image === "undefined") {
      return Promise.resolve(null);
    }
    starBadgeCanvasPromise = new Promise(resolve => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const w = img.naturalWidth || img.width;
          const h = img.naturalHeight || img.height;
          const tempCanvas = document.createElement("canvas");
          tempCanvas.width = w;
          tempCanvas.height = h;
          const tempCtx = tempCanvas.getContext("2d");
          tempCtx.drawImage(img, 0, 0, w, h);
          const imgData = tempCtx.getImageData(0, 0, w, h);
          const crop = prepareStarImageData(imgData.data, w, h);
          tempCtx.putImageData(imgData, 0, 0);

          const outCanvas = document.createElement("canvas");
          outCanvas.width = crop.cropW;
          outCanvas.height = crop.cropH;
          const outCtx = outCanvas.getContext("2d");
          outCtx.drawImage(
            tempCanvas,
            crop.minX,
            crop.minY,
            crop.cropW,
            crop.cropH,
            0,
            0,
            crop.cropW,
            crop.cropH
          );
          resolve(outCanvas);
        } catch {
          resolve(img);
        }
      };
      img.onerror = () => resolve(null);
      img.src = TINH_PHAM_STAR_URL;
    });
    return starBadgeCanvasPromise;
  }

  function compositeItemWithStarBadge(baseAssetUrl, position = "top-right") {
    const cacheKey = `${baseAssetUrl}::${position}`;
    if (compositedAssetPromiseCache.has(cacheKey)) {
      return compositedAssetPromiseCache.get(cacheKey);
    }
    if (typeof document === "undefined" || typeof Image === "undefined") {
      return Promise.resolve(null);
    }
    ensureTinhPhamSlotStyle();
    const promise = Promise.all([
      loadStarBadgeCanvas(),
      new Promise(resolve => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = baseAssetUrl;
      })
    ]).then(([starBadge, baseImg]) => {
      if (!starBadge || !baseImg) return null;
      try {
        const w = baseImg.naturalWidth || baseImg.width || 128;
        const h = baseImg.naturalHeight || baseImg.height || 128;
        const baseSize = Math.max(w, h);
        const canvasSize = Math.round(baseSize * SLOT_PADDING_EXPAND);
        const canvas = document.createElement("canvas");
        canvas.width = canvasSize;
        canvas.height = canvasSize;
        const ctx = canvas.getContext("2d");
        const offsetX = Math.round((canvasSize - w) / 2);
        const offsetY = Math.round((canvasSize - h) / 2);
        ctx.drawImage(baseImg, offsetX, offsetY, w, h);

        const starW = starBadge.width || starBadge.naturalWidth || 64;
        const starH = starBadge.height || starBadge.naturalHeight || 64;
        const badgeMax = Math.round(baseSize * 0.34);
        const scale = Math.min(badgeMax / starW, badgeMax / starH);
        const drawW = Math.max(1, Math.round(starW * scale));
        const drawH = Math.max(1, Math.round(starH * scale));
        const drawX = position === "top-left" ? 0 : (canvasSize - drawW);
        const drawY = 0;

        ctx.save();
        ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
        ctx.shadowBlur = Math.max(2, Math.round(baseSize * 0.04));
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = Math.max(1, Math.round(baseSize * 0.015));
        ctx.drawImage(starBadge, drawX, drawY, drawW, drawH);
        ctx.restore();

        const dataUrl = canvas.toDataURL("image/png");
        compositedAssetSyncCache.set(cacheKey, dataUrl);
        return dataUrl;
      } catch {
        return null;
      }
    });
    compositedAssetPromiseCache.set(cacheKey, promise);
    return promise;
  }

  function setTinhPhamItemAsset(assets, tinhPhamId, baseAssetUrl, position = "top-right") {
    if (!assets || typeof assets.set !== "function") return;
    const cacheKey = `${baseAssetUrl}::${position}`;
    const cachedDataUrl = compositedAssetSyncCache.get(cacheKey);
    try {
      assets.set("item", tinhPhamId, cachedDataUrl || baseAssetUrl);
    } catch {
      // Bỏ qua nếu assets.set lỗi
    }
    if (!cachedDataUrl && typeof document !== "undefined" && typeof Image !== "undefined") {
      compositeItemWithStarBadge(baseAssetUrl, position).then(dataUrl => {
        if (dataUrl) {
          try {
            assets.set("item", tinhPhamId, dataUrl);
            syncTinhPhamSlotElements();
          } catch {}
        }
      });
    }
  }
  // ===== src/features/tinh-pham/world-sanitize.js =====
// [Tính năng] Nhận diện, che giấu và dọn dẹp vật phẩm Tinh Phẩm trong thế giới trước khi lưu.
// Cung cấp: isTinhPhamItemId, isTinhPhamEntry, hideTinhPhamFromItemsMap, buildProtectedPlayerRefs, hasWorldTinhPhamItems, sanitizeWorldTinhPhamItems
// Phụ thuộc: không có

  function isTinhPhamItemId(str) {
    return typeof str === "string" && /^item\.[a-z0-9_]+_tinh_pham$/.test(str);
  }

  function isTinhPhamEntry(key, val) {
    if (isTinhPhamItemId(key) || (typeof key === "string" && key.endsWith("_tinh_pham"))) {
      return true;
    }
    if (val && typeof val === "object" && (val.tinhPham === true || val.pham_chat === "tinh_pham")) {
      return true;
    }
    return false;
  }

  function hideTinhPhamFromItemsMap(items) {
    if (!items || typeof items !== "object" || items.__tuNgheHideTinhPham) return;
    const protoEntries = typeof Map !== "undefined" && items instanceof Map
      ? Map.prototype.entries
      : (typeof items.entries === "function" ? items.entries : null);
    if (!protoEntries) return;

    Object.defineProperty(items, "__tuNgheHideTinhPham", {
      value: true,
      enumerable: false,
      configurable: true
    });

    const getRawEntries = () => protoEntries.call(items);

    const filteredEntries = function* () {
      for (const entry of getRawEntries()) {
        if (!isTinhPhamEntry(entry[0], entry[1])) {
          yield entry;
        }
      }
    };

    const filteredValues = function* () {
      for (const entry of getRawEntries()) {
        if (!isTinhPhamEntry(entry[0], entry[1])) {
          yield entry[1];
        }
      }
    };

    const filteredKeys = function* () {
      for (const entry of getRawEntries()) {
        if (!isTinhPhamEntry(entry[0], entry[1])) {
          yield entry[0];
        }
      }
    };

    const filteredForEach = function (callback, thisArg) {
      for (const entry of getRawEntries()) {
        if (!isTinhPhamEntry(entry[0], entry[1])) {
          callback.call(thisArg, entry[1], entry[0], items);
        }
      }
    };

    Object.defineProperty(items, "entries", { value: filteredEntries, configurable: true, writable: true });
    Object.defineProperty(items, "values", { value: filteredValues, configurable: true, writable: true });
    Object.defineProperty(items, "keys", { value: filteredKeys, configurable: true, writable: true });
    Object.defineProperty(items, "forEach", { value: filteredForEach, configurable: true, writable: true });
    if (typeof Symbol !== "undefined" && Symbol.iterator) {
      Object.defineProperty(items, Symbol.iterator, { value: filteredEntries, configurable: true, writable: true });
    }
  }

  function buildProtectedPlayerRefs(runState) {
    const protectedRefs = new Set();
    if (!runState || typeof runState !== "object") return protectedRefs;

    function addRecursive(node) {
      if (!node || typeof node !== "object" || protectedRefs.has(node)) return;
      protectedRefs.add(node);
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) {
          const val = node[i];
          if (val && typeof val === "object") addRecursive(val);
        }
      } else {
        const keys = Object.keys(node);
        for (let i = 0; i < keys.length; i++) {
          const val = node[keys[i]];
          if (val && typeof val === "object") addRecursive(val);
        }
      }
    }

    if (runState.nhanVat && typeof runState.nhanVat === "object") {
      addRecursive(runState.nhanVat);
    }

    const playerFacilityKeys = [
      "kho", "dongPhu", "dong_phu", "phu", "linhDien", "linh_dien", "dien",
      "beQuan", "be_quan", "formations", "tran", "tranPhap", "tran_phap",
      "tuNgheLinhDien"
    ];
    for (let i = 0; i < playerFacilityKeys.length; i++) {
      const key = playerFacilityKeys[i];
      if (runState[key] && typeof runState[key] === "object") {
        addRecursive(runState[key]);
      }
    }

    return protectedRefs;
  }

  function hasWorldTinhPhamItems(runState) {
    if (!runState || typeof runState !== "object") return false;
    const protectedRefs = buildProtectedPlayerRefs(runState);
    const visited = new Set();

    function scan(node) {
      if (!node || typeof node !== "object") return false;
      if (protectedRefs.has(node) || visited.has(node)) return false;
      visited.add(node);

      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) {
          const val = node[i];
          if (isTinhPhamItemId(val)) return true;
          if (val && typeof val === "object" && scan(val)) return true;
        }
        return false;
      }

      const keys = Object.keys(node);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (node === runState.nhanVat && (k === "tuiDo" || k === "xepTui" || k === "trangBi" || k === "kho")) {
          continue;
        }
        if (isTinhPhamItemId(k)) return true;
        const val = node[k];
        if (isTinhPhamItemId(val)) return true;
        if (val && typeof val === "object" && scan(val)) return true;
      }
      return false;
    }

    return scan(runState);
  }

  function sanitizeWorldTinhPhamItems(runState) {
    if (!runState || typeof runState !== "object") return 0;
    const protectedRefs = buildProtectedPlayerRefs(runState);
    const visited = new Set();
    let replaced = 0;

    function clean(node) {
      if (!node || typeof node !== "object") return;
      if (protectedRefs.has(node) || visited.has(node)) return;
      visited.add(node);

      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) {
          const val = node[i];
          if (isTinhPhamItemId(val)) {
            node[i] = val.replace(/_tinh_pham$/, "");
            replaced++;
          } else if (val && typeof val === "object") {
            clean(val);
          }
        }
        return;
      }

      const keys = Object.keys(node);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (node === runState.nhanVat && (k === "tuiDo" || k === "xepTui" || k === "trangBi" || k === "kho")) {
          continue;
        }
        const val = node[k];
        if (isTinhPhamItemId(k)) {
          const baseKey = k.replace(/_tinh_pham$/, "");
          if (typeof val === "number" && typeof node[baseKey] === "number") {
            node[baseKey] += val;
          } else if (node[baseKey] === undefined) {
            node[baseKey] = val;
          }
          delete node[k];
          replaced++;
          if (node[baseKey] && typeof node[baseKey] === "object") {
            clean(node[baseKey]);
          }
          continue;
        }
        if (isTinhPhamItemId(val)) {
          node[k] = val.replace(/_tinh_pham$/, "");
          replaced++;
        } else if (val && typeof val === "object") {
          clean(val);
        }
      }
    }

    clean(runState);
    return replaced;
  }
  // ===== src/features/tinh-pham/registry.js =====
// [Tính năng] Đăng ký vật phẩm Tinh Phẩm vào kho và tráo vật phẩm vừa chế tạo sang Tinh Phẩm trong túi.
// Cung cấp: registerCraftableItems, registerCraftableTalismans, swapCraftedItemToTinhPham
// Phụ thuộc: KNOWN_CRAFTABLE_ELIXIR_IDS (features/drug-resistance/index.js), scaleTalisman (features/tinh-pham/scale-talisman.js), shouldCloneElixir, scaleElixir (features/tinh-pham/scale-elixir.js), scaleFormation (features/tinh-pham/scale-formation.js), scaleGear (features/tinh-pham/scale-gear.js), setTinhPhamItemAsset (features/tinh-pham/star-badge.js), hideTinhPhamFromItemsMap (features/tinh-pham/world-sanitize.js)

  function registerCraftableItems(recipes, items, assets) {
    if (!recipes || !items || typeof items.set !== "function") return 0;
    hideTinhPhamFromItemsMap(items);
    let count = 0;
    const recipeList = typeof recipes.values === "function"
      ? Array.from(recipes.values())
      : (typeof recipes === "object" ? Object.values(recipes) : []);

    for (const dp of recipeList) {
      if (!dp || !dp.ra) continue;
      if (dp.nghe !== "che_phu" && dp.nghe !== "luyen_dan" && dp.nghe !== "tran_phap" && dp.nghe !== "luyen_bao") continue;

      // Xóa bỏ ra_cuc (đột biến) để game luôn sinh ra đúng sản phẩm gốc và chuyển thành Tinh Phẩm
      if (dp.ra_cuc) {
        if (!dp._tuNgheOrigRaCuc) {
          dp._tuNgheOrigRaCuc = dp.ra_cuc;
        }
        delete dp.ra_cuc;
      }

      const baseItem = typeof items.get === "function" ? items.get(dp.ra) : null;
      if (!baseItem) continue;

      if (dp.nghe === "luyen_dan") {
        if (!shouldCloneElixir(baseItem)) continue;
        KNOWN_CRAFTABLE_ELIXIR_IDS.add(baseItem.id);
      }

      const tinhPhamId = baseItem.id + "_tinh_pham";
      const loai = baseItem.loai || (dp.nghe === "luyen_dan" ? "dan_duoc" : dp.nghe === "tran_phap" ? "tran_ban" : dp.nghe === "luyen_bao" ? "phap_khi" : "phu_luc");
      const cleanId = String(baseItem.id).replace(/^item\./, "");
      const assetUrl = `/img/vat/${loai}/${cleanId}.webp`;
      const isGear = dp.nghe === "luyen_bao";
      const starPos = (isGear || loai === "phap_khi") ? "top-left" : "top-right";

      setTinhPhamItemAsset(assets, tinhPhamId, assetUrl, starPos);

      if (typeof items.has === "function" && items.has(tinhPhamId)) continue;
      const tinhPhamItem = dp.nghe === "che_phu"
        ? scaleTalisman(baseItem)
        : dp.nghe === "luyen_dan"
        ? scaleElixir(baseItem)
        : dp.nghe === "tran_phap"
        ? scaleFormation(baseItem)
        : scaleGear(baseItem);
      if (tinhPhamItem) {
        items.set(tinhPhamId, tinhPhamItem);
        count++;
      }
    }
    return count;
  }
  const registerCraftableTalismans = registerCraftableItems;

  function swapCraftedItemToTinhPham(nhanVat, baseItemId, tinhPhamId) {
    if (!tinhPhamId && baseItemId) tinhPhamId = baseItemId + "_tinh_pham";
    if (!nhanVat || !baseItemId || !tinhPhamId) return false;
    if (!nhanVat.tuiDo || typeof nhanVat.tuiDo !== "object") return false;

    const currentCount = Number(nhanVat.tuiDo[baseItemId]) || 0;
    if (currentCount <= 0) return false;

    nhanVat.tuiDo[baseItemId] = currentCount - 1;
    nhanVat.tuiDo[tinhPhamId] = (Number(nhanVat.tuiDo[tinhPhamId]) || 0) + 1;

    if (Array.isArray(nhanVat.xepTui)) {
      const xep = nhanVat.xepTui;
      if (nhanVat.tuiDo[baseItemId] === 0) {
        const baseIdx = xep.findIndex(x => (typeof x === "string" ? x === baseItemId : x && (x.id === baseItemId || x.item === baseItemId)));
        if (baseIdx !== -1) {
          if (typeof xep[baseIdx] === "string") {
            xep[baseIdx] = tinhPhamId;
          } else if (xep[baseIdx] && typeof xep[baseIdx] === "object") {
            if ("id" in xep[baseIdx]) xep[baseIdx].id = tinhPhamId;
            if ("item" in xep[baseIdx]) xep[baseIdx].item = tinhPhamId;
          }
          return true;
        }
      }
      const alreadyHas = xep.some(x => (typeof x === "string" ? x === tinhPhamId : x && (x.id === tinhPhamId || x.item === tinhPhamId)));
      if (!alreadyHas) {
        const nullIdx = xep.indexOf(null);
        if (nullIdx !== -1) {
          xep[nullIdx] = tinhPhamId;
        } else {
          xep.push(tinhPhamId);
        }
      }
    }
    return true;
  }
  // ===== src/features/khao-hach/fees.js =====
// [Tính năng] Bảng lệ phí khảo hạch theo bậc nghề và hàm tính lệ phí (linh thạch / cống hiến).
// Cung cấp: KHAO_HACH_FEE_TABLE, calculateKhaoHachFee
// Phụ thuộc: không có

  const KHAO_HACH_FEE_TABLE = Object.freeze({
    linh_thach: Object.freeze([50, 200, 800, 5000]),
    cong_hien: Object.freeze([20, 60, 180, 600])
  });

  function calculateKhaoHachFee(ngheId, nhanVatOrState, paymentType = "linh_thach") {
    const nhanVat = (nhanVatOrState && nhanVatOrState.run && nhanVatOrState.run.nhanVat) ||
                    (nhanVatOrState && nhanVatOrState.nhanVat) ||
                    nhanVatOrState;
    const prof = nhanVat && nhanVat.nghe && nhanVat.nghe[ngheId];
    const curBac = Math.max(0, Math.min(3, Number(prof && prof.bac) || 0));
    const isCongHien = paymentType === "cong_hien";
    const fees = isCongHien ? KHAO_HACH_FEE_TABLE.cong_hien : KHAO_HACH_FEE_TABLE.linh_thach;
    return fees[curBac] ?? (isCongHien ? 20 : 50);
  }
  // ===== src/features/khao-hach/rules.js =====
// [Tính năng] Kiểm tra điều kiện dự thi và chọn đề bài khảo hạch ngẫu nhiên theo bậc nghề.
// Cung cấp: checkThieuDeKhaoHach, resolveKhaoHachDeBai
// Phụ thuộc: calculateKhaoHachFee (features/khao-hach/fees.js), MASTERY_BANDS (features/mastery/exp.js)

  function checkThieuDeKhaoHach(state, ngheId, paymentType, originalThieuDeFn) {
    const errors = [];
    const run = state && state.run;
    const nhanVat = run && run.nhanVat;
    const prof = nhanVat && nhanVat.nghe && nhanVat.nghe[ngheId];

    if (typeof originalThieuDeFn === "function") {
      try {
        const origErrs = originalThieuDeFn(state, ngheId, paymentType);
        if (Array.isArray(origErrs)) {
          for (const err of origErrs) {
            // Lọc bỏ lỗi kinh nghiệm (mod dùng tay nghề), cooldown (mod quản lý 1 năm),
            // và lệ phí cũ của game gốc (mod tự kiểm tra theo bảng lệ phí mới)
            if (
              /kinh nghiệm/i.test(err) ||
              /năm sau mới thi lại/i.test(err) ||
              /lệ phí/i.test(err) ||
              /linh thạch/i.test(err) ||
              /cống hiến/i.test(err)
            ) {
              continue;
            }
            errors.push(err);
          }
        }
      } catch {}
    } else {
      if (!prof) {
        errors.push(`chưa vào nghề ${ngheId}`);
      } else if (prof.bac >= 4) {
        errors.push("đã tới bậc cao nhất");
      }
    }

    // Cooldown 1 năm của mod
    if (run && run.flags) {
      const curViTri = (run && run.viTri) || (nhanVat && nhanVat.viTri);
      const flagKey = `khao_hach_rot.${ngheId}.${curViTri}`;
      const rotNam = run.flags[flagKey];
      if (typeof rotNam === "number") {
        if ((run.nam - rotNam) < 1) {
          errors.push("vừa rớt, 1 năm sau mới thi lại");
        } else {
          delete run.flags[flagKey];
        }
      }
    }

    // Kiểm tra bậc tay nghề mod tối thiểu Đại Thành (cap >= 2)
    const mastery = nhanVat && nhanVat.tuNgheMastery && nhanVat.tuNgheMastery.nghe && nhanVat.tuNgheMastery.nghe[ngheId];
    const cap = Math.max(0, Number(mastery && mastery.cap) || 0);
    if (cap < 2) {
      const tenCap = (MASTERY_BANDS[cap] && MASTERY_BANDS[cap].ten) || `Cấp ${cap}`;
      errors.push(`cần tay nghề Đại Thành (hiện là ${tenCap})`);
    }

    // Kiểm tra lệ phí khảo hạch theo bảng chuẩn của mod
    const fee = calculateKhaoHachFee(ngheId, nhanVat, paymentType);
    if (paymentType === "cong_hien") {
      const curCH = Number(nhanVat && nhanVat.congHien) || 0;
      if (curCH < fee) {
        errors.push(`lệ phí ${fee} cống hiến (hiện có ${curCH})`);
      }
    } else {
      const curLT = Number(nhanVat && nhanVat.linhThach) || 0;
      if (curLT < fee) {
        errors.push(`lệ phí ${fee} linh thạch (hiện có ${curLT})`);
      }
    }

    return errors;
  }

  function resolveKhaoHachDeBai(state, ngheId, randomFn = Math.random) {
    const nhanVat = state && state.run && state.run.nhanVat;
    if (!nhanVat) return null;
    if (!nhanVat.tuNgheExam) {
      nhanVat.tuNgheExam = { deBai: {}, activeSession: null };
    }
    if (!nhanVat.tuNgheExam.deBai) {
      nhanVat.tuNgheExam.deBai = {};
    }

    // Khảo hạch thăng cấp yêu cầu luyện chế đơn phương trên 1 phẩm so với phẩm cao nhất nghề hiện tại có thể luyện:
    // Bậc 0 (Phù đồ: luyện được Phàm phẩm - Hoàng phẩm, tức phẩm 1-2) -> khảo hạch thi Huyền phẩm (Phẩm 3)
    // Bậc 1 (Phù sư: luyện được Huyền phẩm, phẩm 3) -> khảo hạch thi Địa phẩm (Phẩm 4)
    // Bậc 2 (Đại phù sư: luyện được Địa phẩm, phẩm 4) -> khảo hạch thi Thiên phẩm (Phẩm 5)
    // Bậc 3 (Phù tông: luyện được Thiên phẩm, phẩm 5) -> khảo hạch thi Tiên phẩm (Phẩm 6)
    const prof = nhanVat.nghe && nhanVat.nghe[ngheId];
    const curBac = Number(prof && prof.bac) || 0;
    const maxGradeCraftable = typeof professionMaxGrade === "function" ? professionMaxGrade(curBac) : Math.max(2, curBac + 2);
    const targetPham = Math.min(7, maxGradeCraftable + 1);

    let dpList = [];
    const dpRepo = (state && state.content && state.content.donPhuong) || (readyTt && readyTt.content && readyTt.content.donPhuong) || (typeof window !== "undefined" && window.tuTien && window.tuTien.content && window.tuTien.content.donPhuong);
    const itemsRepo = (state && state.content && state.content.items) || (readyTt && readyTt.content && readyTt.content.items) || (typeof window !== "undefined" && window.tuTien && window.tuTien.content && window.tuTien.content.items);

    if (dpRepo) {
      if (typeof dpRepo.values === "function") {
        dpList = [...dpRepo.values()];
      } else if (dpRepo instanceof Map) {
        dpList = [...dpRepo.values()];
      } else if (Array.isArray(dpRepo)) {
        dpList = dpRepo;
      } else if (typeof dpRepo === "object") {
        dpList = Object.values(dpRepo);
      }
    }

    function getRecipePham(dp) {
      if (!dp) return 0;
      if (dp.pham !== undefined && dp.pham !== null && Number(dp.pham) > 0) return Number(dp.pham);
      if (dp.pham_cap !== undefined && dp.pham_cap !== null && Number(dp.pham_cap) > 0) return Number(dp.pham_cap);
      if (dp.ra && itemsRepo && typeof itemsRepo.get === "function") {
        try {
          const it = itemsRepo.get(dp.ra);
          if (it) {
            if (it.pham_cap !== undefined && it.pham_cap !== null && Number(it.pham_cap) > 0) return Number(it.pham_cap);
            if (it.pham !== undefined && it.pham !== null && Number(it.pham) > 0) return Number(it.pham);
          }
        } catch {}
      }
      return 0;
    }

    // 1. Tìm ứng viên đúng targetPham (curBac + 2)
    let candidates = dpList.filter(dp => dp && dp.nghe === ngheId && getRecipePham(dp) === targetPham);

    // 2. Nếu không tìm thấy, thử tìm targetPham - 1 (curBac + 1)
    if (candidates.length === 0) {
      candidates = dpList.filter(dp => dp && dp.nghe === ngheId && getRecipePham(dp) === (curBac + 1));
    }

    // 3. Nếu vẫn không tìm thấy, lấy toàn bộ đơn phương của nghề có phẩm > 0
    if (candidates.length === 0) {
      candidates = dpList.filter(dp => dp && dp.nghe === ngheId && getRecipePham(dp) > 0);
    }

    // 4. Nếu vẫn không có, lấy bất kỳ đơn phương của nghề
    if (candidates.length === 0) {
      candidates = dpList.filter(dp => dp && dp.nghe === ngheId);
    }

    let chosenId = null;
    if (candidates.length > 0) {
      const idx = Math.floor(randomFn() * candidates.length);
      chosenId = candidates[idx].id;
    } else {
      chosenId = `dp.${ngheId}_bac_${targetPham}`;
    }

    if (!Array.isArray(nhanVat.donPhuong)) nhanVat.donPhuong = [];
    const alreadyLearned = nhanVat.donPhuong.includes(chosenId);
    if (!alreadyLearned) {
      nhanVat.donPhuong.push(chosenId);
    }

    // Đánh dấu đơn phương ảo để tự động thu hồi khi kết thúc kỳ thi
    if (!nhanVat.tuNgheExam.virtualRecipes) nhanVat.tuNgheExam.virtualRecipes = {};
    nhanVat.tuNgheExam.virtualRecipes[chosenId] = !alreadyLearned;
    // Không cố định đề bài để lần thi sau roll mới
    delete nhanVat.tuNgheExam.deBai[ngheId];

    return chosenId;
  }
  // ===== src/features/khao-hach/exam-session.js =====
// [Tính năng] Cấp phát nguyên liệu thi, chấm điểm từng mẻ luyện chế, chặn sự kiện mùi đan khi thi và xử lý từ bỏ khảo hạch.
// Cung cấp: MUI_DAN_ENCOUNTER_IDS, hasActiveExamSession, isMuiDanEncounterId, syncExamMuiDanSuppression, timPhuLieuPhuHop, capPhatNguyenLieuThi, processExamCraftBatch, abandonExamSession
// Phụ thuộc: readyTt (core/runtime-state.js)

  const MUI_DAN_ENCOUNTER_IDS = Object.freeze([
    "ev.mui_dan_yeu_thu",
    "ev.mui_dan_ke_cuop",
    "ev.mui_dan_tan_tu",
    "ev.mui_dan_ke_xin"
  ]);

  let baseTiLeMuiDan = null;

  function hasActiveExamSession(stateOrNhanVat) {
    if (!stateOrNhanVat || typeof stateOrNhanVat !== "object") return false;
    const nv = (stateOrNhanVat.run && stateOrNhanVat.run.nhanVat) ||
      stateOrNhanVat.nhanVat ||
      stateOrNhanVat;
    return Boolean(nv && nv.tuNgheExam && nv.tuNgheExam.activeSession);
  }

  function isMuiDanEncounterId(encId) {
    if (!encId) return false;
    const idStr = String(encId);
    return MUI_DAN_ENCOUNTER_IDS.includes(idStr) || idStr.startsWith("ev.mui_dan_");
  }

  function syncExamMuiDanSuppression(tt, suppress) {
    const globalTt = typeof window !== "undefined" && window.tuTien ? window.tuTien : null;
    const core = (tt && tt.core) || (globalTt && globalTt.core);
    if (!core || typeof core !== "object") return;

    const craftingBal = core["balance/crafting"];
    if (baseTiLeMuiDan === null) {
      if (craftingBal && typeof craftingBal.TI_LE_MUI_DAN === "number" && Number.isFinite(craftingBal.TI_LE_MUI_DAN)) {
        baseTiLeMuiDan = craftingBal.TI_LE_MUI_DAN;
      } else {
        baseTiLeMuiDan = 0.1;
      }
    }

    const targetRate = suppress ? 0 : baseTiLeMuiDan;

    try {
      if (craftingBal && typeof craftingBal === "object" && "TI_LE_MUI_DAN" in craftingBal) {
        craftingBal.TI_LE_MUI_DAN = targetRate;
      }
    } catch {
      // Bỏ qua nếu module balance/crafting không hỗ trợ ghi trực tiếp
    }

    try {
      const balOverride = core["balance/override"];
      if (balOverride && typeof balOverride.applyBalance === "function") {
        balOverride.applyBalance({ "crafting.TI_LE_MUI_DAN": targetRate });
      }
    } catch {
      // Bỏ qua nếu override không thành công
    }
  }

  function timPhuLieuPhuHop(phuReq, itemsRepo, targetGrade = 1) {
    if (!phuReq || !itemsRepo) return null;
    if (phuReq.id) return phuReq.id;
    if (phuReq.vat_pham) return phuReq.vat_pham;

    let itemsList = [];
    if (typeof itemsRepo.values === "function") {
      itemsList = [...itemsRepo.values()];
    } else if (itemsRepo instanceof Map) {
      itemsList = [...itemsRepo.values()];
    } else if (typeof itemsRepo === "object") {
      itemsList = Object.values(itemsRepo);
    }

    const loai = phuReq.loai;
    const reqHe = Array.isArray(phuReq.he) ? phuReq.he : (phuReq.he ? [phuReq.he] : []);

    const matches = itemsList.filter(item => {
      if (!item || !item.id || String(item.id).endsWith("_tinh_pham")) return false;
      if (loai && item.loai !== loai) return false;
      if (reqHe.length > 0) {
        const itemHe = Array.isArray(item.he) ? item.he : (item.he ? [item.he] : []);
        const matchHe = itemHe.some(h => reqHe.includes(h));
        if (!matchHe) return false;
      }
      return true;
    });

    if (matches.length === 0) return null;

    matches.sort((a, b) => {
      const gA = Number(a.pham_cap ?? a.pham) || 1;
      const gB = Number(b.pham_cap ?? b.pham) || 1;
      const diffA = Math.abs(gA - targetGrade);
      const diffB = Math.abs(gB - targetGrade);
      return diffA - diffB;
    });

    return matches[0].id;
  }

  function capPhatNguyenLieuThi(nhanVat, donPhuong, itemsRepo) {
    if (!nhanVat || !donPhuong) return;
    if (!nhanVat.tuiDo || typeof nhanVat.tuiDo !== "object") nhanVat.tuiDo = {};
    if (!Array.isArray(nhanVat.xepTui)) nhanVat.xepTui = [];

    const itemsToGrant = [];

    // 1. Cấp phát Chủ liệu (3x)
    if (Array.isArray(donPhuong.chu)) {
      for (const item of donPhuong.chu) {
        if (!item) continue;
        const itemId = item.id || item.vat_pham;
        if (!itemId) continue;
        const soLuong = (Number(item.so) || 1) * 3;
        itemsToGrant.push({ id: itemId, so: soLuong });
      }
    }

    // 2. Cấp phát Phụ liệu (3x)
    if (Array.isArray(donPhuong.phu)) {
      const resolvedItemsRepo = itemsRepo || (readyTt && readyTt.content && readyTt.content.items) || (typeof window !== "undefined" && window.tuTien && window.tuTien.content && window.tuTien.content.items);
      const recipeGrade = Number(donPhuong.pham_cap ?? donPhuong.pham) || 1;

      for (const phuReq of donPhuong.phu) {
        if (!phuReq) continue;
        let itemId = phuReq.id || phuReq.vat_pham;
        if (!itemId && resolvedItemsRepo) {
          itemId = timPhuLieuPhuHop(phuReq, resolvedItemsRepo, recipeGrade);
        }
        if (!itemId) continue;
        const soLuong = (Number(phuReq.so) || 1) * 3;
        itemsToGrant.push({ id: itemId, so: soLuong });
      }
    }

    // Nạp vào tuiDo và xepTui
    for (const grant of itemsToGrant) {
      const itemId = grant.id;
      const soLuong = grant.so;
      nhanVat.tuiDo[itemId] = (Number(nhanVat.tuiDo[itemId]) || 0) + soLuong;

      const alreadyHas = nhanVat.xepTui.some(x =>
        typeof x === "string" ? x === itemId : x && (x.id === itemId || x.item === itemId)
      );
      if (!alreadyHas) {
        const nullIdx = nhanVat.xepTui.indexOf(null);
        if (nullIdx !== -1) {
          nhanVat.xepTui[nullIdx] = itemId;
        } else {
          nhanVat.xepTui.push(itemId);
        }
      }
    }
  }

  function processExamCraftBatch(run, nhanVat, ketQua) {
    if (!nhanVat || !nhanVat.tuNgheExam || !nhanVat.tuNgheExam.activeSession) {
      return { passed: false, finished: false };
    }
    const session = nhanVat.tuNgheExam.activeSession;
    const ngheId = session.ngheId;
    const isSuccess = ketQua === "ha" || ketQua === "trung" || ketQua === "thuong" || ketQua === "cuc";

    if (isSuccess) {
      if (nhanVat.nghe && nhanVat.nghe[ngheId]) {
        nhanVat.nghe[ngheId].bac = (Number(nhanVat.nghe[ngheId].bac) || 0) + 1;
        nhanVat.nghe[ngheId].kinhNghiem = 0;
      }
      if (nhanVat.tuNgheMastery && nhanVat.tuNgheMastery.nghe && nhanVat.tuNgheMastery.nghe[ngheId]) {
        nhanVat.tuNgheMastery.nghe[ngheId] = { cap: 0, exp: 0 };
      }
      if (run && run.flags) {
        const flagKey = `khao_hach_rot.${ngheId}.${session.viTri || (run && run.viTri)}`;
        delete run.flags[flagKey];
      }
      if (nhanVat.tuNgheExam.deBai) {
        delete nhanVat.tuNgheExam.deBai[ngheId];
      }
      // Thu hồi đơn phương ảo sau khi thi đỗ (không lưu vào kho đơn phương của nhân vật)
      if (session.isVirtualRecipe && Array.isArray(nhanVat.donPhuong)) {
        const idx = nhanVat.donPhuong.indexOf(session.recipeId);
        if (idx !== -1) nhanVat.donPhuong.splice(idx, 1);
      }
      if (nhanVat.tuNgheExam.virtualRecipes) {
        delete nhanVat.tuNgheExam.virtualRecipes[session.recipeId];
      }
      nhanVat.tuNgheExam.activeSession = null;
      return {
        passed: true,
        promoted: true,
        finished: true,
        bac: nhanVat.nghe && nhanVat.nghe[ngheId] ? nhanVat.nghe[ngheId].bac : 1
      };
    } else {
      session.remainingAttempts = (Number(session.remainingAttempts) || 1) - 1;
      if (session.remainingAttempts <= 0) {
        if (run && run.flags) {
          const flagKey = `khao_hach_rot.${ngheId}.${session.viTri || (run && run.viTri)}`;
          run.flags[flagKey] = run.nam;
        }
        // Thu hồi đơn phương ảo khi trượt
        if (session.isVirtualRecipe && Array.isArray(nhanVat.donPhuong)) {
          const idx = nhanVat.donPhuong.indexOf(session.recipeId);
          if (idx !== -1) nhanVat.donPhuong.splice(idx, 1);
        }
        if (nhanVat.tuNgheExam.virtualRecipes) {
          delete nhanVat.tuNgheExam.virtualRecipes[session.recipeId];
        }
        nhanVat.tuNgheExam.activeSession = null;
        return { passed: false, finished: true, remainingAttempts: 0 };
      } else {
        return { passed: false, finished: false, remainingAttempts: session.remainingAttempts };
      }
    }
  }

  function abandonExamSession(run, nhanVat) {
    if (!nhanVat || !nhanVat.tuNgheExam || !nhanVat.tuNgheExam.activeSession) {
      return false;
    }
    const session = nhanVat.tuNgheExam.activeSession;
    const ngheId = session.ngheId;
    if (run && run.flags) {
      const flagKey = `khao_hach_rot.${ngheId}.${session.viTri || (run && run.viTri)}`;
      run.flags[flagKey] = run.nam;
    }
    // Thu hồi đơn phương ảo khi từ bỏ
    if (session.isVirtualRecipe && Array.isArray(nhanVat.donPhuong)) {
      const idx = nhanVat.donPhuong.indexOf(session.recipeId);
      if (idx !== -1) nhanVat.donPhuong.splice(idx, 1);
    }
    if (nhanVat.tuNgheExam && nhanVat.tuNgheExam.virtualRecipes) {
      delete nhanVat.tuNgheExam.virtualRecipes[session.recipeId];
    }
    nhanVat.tuNgheExam.activeSession = null;
    return true;
  }
  // ===== src/features/khao-hach/encounters.js =====
// [Tính năng] Cấu hình lời thoại, sự kiện khảo hạch tại các địa điểm và định dạng text điều kiện thi.
// Cung cấp: KHAO_HACH_SCENE_CONFIGS, KHAO_HACH_QUOTE_REPLACEMENTS, patchKhaoHachEncounters, formatEncounterRequirementText
// Phụ thuộc: calculateKhaoHachFee (features/khao-hach/fees.js), readyTt (core/runtime-state.js)

  const KHAO_HACH_SCENE_CONFIGS = Object.freeze({
    // Luyện Đan
    khao_hach: {
      ngheId: "luyen_dan",
      text: 'Đan đường là gian nhà ba lò. {giam_khao} giám khảo mặt ám khói, râu cháy sém một bên, gõ tẩu vào thành lò: "Nộp lệ phí, nhận ba phần linh dược. Tự chọn đan lò, cân nhắc hỏa hậu, luyện ra một mẻ thành đan là ghi tên."\n'
    },
    // Chế Phù
    khao_hach_phu: {
      ngheId: "che_phu",
      text: 'Phù đường thanh tịnh, cửa gỗ khép hờ, trong phòng lạnh như chùa, thoảng mùi chu sa và mực tùng. {giam_khao_phu.hoa} trải ba tờ phù chỉ, đặt bút xuống: "Nộp lệ phí, nhận ba phần chu sa phù liệu. Tự chọn phù bút, điều hòa tâm cảnh, vẽ thành một tấm linh phù là ghi tên."\n'
    },
    // Luyện Bảo
    khao_hach_khi: {
      ngheId: "luyen_bao",
      text: 'Khí phòng nóng hầm hập, mặt đe mòn lõm một vũng. {giam_khao_khi.hoa} cởi trần, đẩy lại ba phần linh tài khoáng thạch: "Nộp lệ phí, nhận đủ phôi liệu. Tự chọn hỏa lò đúc rèn, linh văn khắc định thành hình một kiện pháp bảo là ghi tên."\n'
    },
    // Trận Pháp
    khao_hach_tran: {
      ngheId: "tran_phap",
      text: 'Trận đường là khoảng sân lát đá xanh, giữa sân dựng một bàn khắc. {giam_khao_tran.hoa} đặt xuống ba phần trận bàn cùng linh tài: "Nộp lệ phí, nhận đủ liệu trận. Tự chọn trận bút khắc văn, trận bàn câu thông linh khí vận hành trôi chảy là ghi tên."\n'
    }
  });

  const KHAO_HACH_QUOTE_REPLACEMENTS = Object.freeze([
    {
      search: /Nộp lệ phí, luyện một mẻ\. Thành hạng Thượng mới ghi tên\./gi,
      replace: "Nộp lệ phí, nhận ba phần linh dược. Tự chọn đan lò, cân nhắc hỏa hậu, luyện ra một mẻ thành đan là ghi tên."
    },
    {
      search: /Vẽ một mẻ\. Nét liền, phù sáng thì ghi tên\. Đứt nét là cháy giấy\./gi,
      replace: "Nộp lệ phí, nhận ba phần chu sa phù liệu. Tự chọn phù bút, điều hòa tâm cảnh, vẽ thành một tấm linh phù là ghi tên."
    },
    {
      search: /Rèn cho ra món\. Phôi không nứt, linh văn ăn vào thép thì đậu\./gi,
      replace: "Nộp lệ phí, nhận đủ phôi liệu. Tự chọn hỏa lò đúc rèn, linh văn khắc định thành hình một kiện pháp bảo là ghi tên."
    },
    {
      search: /Khắc một mẻ\. Trận văn khép kín, đặt xuống đất linh khí phải xoáy, thì ghi tên\./gi,
      replace: "Nộp lệ phí, nhận đủ liệu trận. Tự chọn trận bút khắc văn, trận bàn câu thông linh khí vận hành trôi chảy là ghi tên."
    }
  ]);

  function patchKhaoHachEncounters(encountersRepo, state) {
    if (!encountersRepo) return 0;
    let patched = 0;
    const encountersList = typeof encountersRepo.values === "function"
      ? Array.from(encountersRepo.values())
      : Object.values(encountersRepo);

    let curState = state || null;
    if (!curState) {
      try {
        curState = (readyTt && typeof readyTt.state === "function" && readyTt.state()) ||
          (typeof window !== "undefined" && window.tuTien && typeof window.tuTien.state === "function" && window.tuTien.state());
      } catch {}
    }
    const nhanVat = curState && curState.run && curState.run.nhanVat;

    for (const enc of encountersList) {
      if (!enc || !enc.scenes || typeof enc.scenes !== "object") continue;
      for (const [sceneKey, cfg] of Object.entries(KHAO_HACH_SCENE_CONFIGS)) {
        const scene = enc.scenes[sceneKey];
        if (!scene || !Array.isArray(scene.choices)) continue;

        // Cập nhật mô tả mới
        scene.text = cfg.text;

        const firstChoice = scene.choices[0];
        const khaoHachEffect = firstChoice && Array.isArray(firstChoice.effects)
          ? firstChoice.effects.find(e => e && e.khao_hach)
          : null;
        const feeType = (khaoHachEffect && khaoHachEffect.khao_hach && khaoHachEffect.khao_hach.phi) || "linh_thach";
        const fee = calculateKhaoHachFee(cfg.ngheId, nhanVat, feeType);
        const feeLabel = feeType === "cong_hien" ? `${fee} Cống Hiến` : `${fee} Linh Thạch`;
        const vaoThiText = `Vào thi (Lệ phí: ${feeLabel})`;

        // Chỉ giữ đúng 2 lựa chọn: 1. Vào thi (Lệ phí: ...) và 2. Quay ra phố
        const vaoThi = firstChoice ? { ...firstChoice, text: vaoThiText } : { text: vaoThiText };
        const quayRa = scene.choices.find(c => c && /quay\s*ra|rời|thôi/i.test(c.text)) ||
          scene.choices[scene.choices.length - 1] ||
          { text: "Quay ra phố" };

        scene.choices = [vaoThi, quayRa];
        patched++;
      }
    }
    return patched;
  }

  function formatEncounterRequirementText(text, tenCap, cap) {
    if (!text || typeof text !== "string") return text;
    let res = text;

    // 1. Cooldown năm thi lại: (\d+) năm sau -> 1 năm sau
    res = res.replace(/(\d+)\s*năm\s+sau\s+mới\s+thi\s+lại/gi, "1 năm sau mới thi lại");
    res = res.replace(/(\d+)\s*năm\s+sau\s+mới\s+được\s+thi\s+lại/gi, "1 năm sau mới được thi lại");

    // 2. Kinh nghiệm nghề
    if (/kinh\s*nghiệm/i.test(res)) {
      if (Number(cap) < 2) {
        // Chưa đạt Đại Thành -> Báo cần tay nghề Đại Thành
        res = res.replace(/cần\s+\d+\s+kinh\s+nghiệm(?:\s*\([^)]*\))?/gi, `cần tay nghề Đại Thành (hiện là ${tenCap || "Sơ Thành"})`);
      } else {
        // Đã đạt Đại Thành -> Xóa bỏ hoàn toàn phần cần kinh nghiệm
        res = res.replace(/cần\s+\d+\s+kinh\s+nghiệm(?:\s*\([^)]*\))?[,\s]*/gi, "");
        res = res.replace(/\(\s*,\s*/g, "(").replace(/,\s*\)/g, ")").replace(/\(\s*\)/g, "");
      }
    }

    return res;
  }
  // ===== src/features/khao-hach/core-hook.js =====
// [Tính năng] Hook vào kernel effects, luyen_che và encounter của game để điều khiển quy trình khảo hạch.
// Cung cấp: hookKhaoHachCore
// Phụ thuộc: NAM_CHO_THI_LAI, TALENT_IDS (core/constants.js), safeOverride (core/utils.js), calculateKhaoHachFee (features/khao-hach/fees.js), checkThieuDeKhaoHach, resolveKhaoHachDeBai (features/khao-hach/rules.js), capPhatNguyenLieuThi, hasActiveExamSession, isMuiDanEncounterId, syncExamMuiDanSuppression (features/khao-hach/exam-session.js)

  function resolveExamHookState(tt, globalTt) {
    try {
      if (tt && typeof tt.state === "function") return tt.state();
      if (globalTt && typeof globalTt.state === "function") return globalTt.state();
    } catch {}
    return null;
  }

  function withShelteredPlace(place) {
    if (place && typeof place === "object") {
      return place.sheltered ? place : { ...place, sheltered: true };
    }
    return { sheltered: true };
  }

  function hookKhaoHachCore(tt, mod) {
    const globalTt = typeof window !== "undefined" && window.tuTien ? window.tuTien : null;
    const holders = [];
    if (tt && tt.core) holders.push(tt.core);
    if (globalTt && globalTt.core && !holders.includes(globalTt.core)) holders.push(globalTt.core);

    for (const core of holders) {
      if (!core || typeof core !== "object") continue;

      // 1. Hook vào kernel/effects registry (đây là nơi engine game thực thi effect khao_hach khi bấm nút thi)
      const kernelEffects = core["kernel/effects"];
      if (kernelEffects && kernelEffects.registry && typeof kernelEffects.registry.set === "function") {
        if (!kernelEffects.registry._tuNgheExamHooked) {
          kernelEffects.registry._tuNgheExamHooked = true;
          const origHandler = kernelEffects.registry.get("khao_hach");
          kernelEffects.registry.set("khao_hach", function(payload, state) {
            const ngheId = payload && payload.nghe;
            if (!TALENT_IDS.includes(ngheId)) {
              if (typeof origHandler === "function") {
                return origHandler.apply(this, arguments);
              }
              return;
            }

            const feeType = (payload && payload.phi) || "linh_thach";
            const hoa = (payload && payload.hoa) || "on";
            const lc = core["progress/luyen_che"];
            const origThieuDeFn = lc && typeof lc.thieuDeKhaoHach === "function" ? lc.thieuDeKhaoHach : null;

            const errs = checkThieuDeKhaoHach(state, ngheId, feeType, origThieuDeFn);
            if (errs.length > 0) {
              const toastFn = (tt && tt.ui && tt.ui.toast) || (globalTt && globalTt.ui && globalTt.ui.toast);
              if (toastFn) toastFn(`Chưa đủ điều kiện khảo hạch: ${errs.join(", ")}.`);
              if (state && state.enc && state.enc.nodeFlags) {
                state.enc.nodeFlags.khao_hach_rot = true;
              }
              return false;
            }

            const run = state && state.run;
            const nhanVat = run && run.nhanVat;

            const fee = calculateKhaoHachFee(ngheId, nhanVat, feeType);
            if (nhanVat) {
              if (feeType === "cong_hien") {
                nhanVat.congHien = Math.max(0, (nhanVat.congHien || 0) - fee);
              } else {
                nhanVat.linhThach = Math.max(0, (nhanVat.linhThach || 0) - fee);
              }
            }

            const recipeId = resolveKhaoHachDeBai(state, ngheId);
            const isVirtualRecipe = Boolean(nhanVat && nhanVat.tuNgheExam && nhanVat.tuNgheExam.virtualRecipes && nhanVat.tuNgheExam.virtualRecipes[recipeId]);
            const dpRepo = (state && state.content && state.content.donPhuong) || (readyTt && readyTt.content && readyTt.content.donPhuong) || (globalTt && globalTt.content && globalTt.content.donPhuong);
            const itemsRepo = (state && state.content && state.content.items) || (readyTt && readyTt.content && readyTt.content.items) || (globalTt && globalTt.content && globalTt.content.items);
            const dpObj = dpRepo && typeof dpRepo.get === "function" ? dpRepo.get(recipeId) : null;

            if (dpObj && nhanVat) {
              capPhatNguyenLieuThi(nhanVat, dpObj, itemsRepo);
            }

            if (nhanVat) {
              if (!nhanVat.tuNgheExam) nhanVat.tuNgheExam = { deBai: {}, activeSession: null };
              nhanVat.tuNgheExam.activeSession = {
                ngheId,
                recipeId,
                isVirtualRecipe,
                remainingAttempts: 3,
                viTri: (run && run.viTri) || "",
                paymentType: feeType,
                hoa
              };
            }
            syncExamMuiDanSuppression(tt, true);

            // Đóng encounter nếu đang mở
            const encMod = core["encounter/encounter"];
            if (encMod) {
              try {
                if (state && state.run && state.run.active) state.run.active.done = true;
                if (typeof encMod.finishEncounter === "function") {
                  encMod.finishEncounter(state);
                } else if (typeof encMod.closeEncounter === "function") {
                  encMod.closeEncounter(state);
                }
              } catch (e) {
                console.warn("[Tứ Nghệ] Lỗi đóng encounter:", e);
              }
            }

            let dpTen = (dpObj && dpObj.ten) || "";
            if (!dpTen && dpObj && dpObj.ra && itemsRepo && typeof itemsRepo.get === "function") {
              try { const it = itemsRepo.get(dpObj.ra); if (it && it.ten) dpTen = it.ten; } catch {}
            }
            if (!dpTen && itemsRepo && typeof itemsRepo.get === "function") {
              try { const it = itemsRepo.get(String(recipeId).replace(/^dp\./, "item.")); if (it && it.ten) dpTen = it.ten; } catch {}
            }
            if (!dpTen) dpTen = recipeId;

            const toastFn = (tt && tt.ui && tt.ui.toast) || (globalTt && globalTt.ui && globalTt.ui.toast);
            if (toastFn) {
              toastFn(`Khảo quan phát 3 phần nguyên liệu [${dpTen}]. Mời vào vị trí luyện chế (cần 1 mẻ thành phẩm để đỗ)!`);
            }

            setTimeout(() => {
              try {
                if (typeof document !== "undefined") {
                  const btn = Array.from(document.querySelectorAll("button, .nav-item, [role='button']"))
                    .find(b => (b.innerText && /luyện\s*chế/i.test(b.innerText)) || (b.getAttribute("aria-label") && /luyện\s*chế/i.test(b.getAttribute("aria-label"))));
                  if (btn) btn.click();
                } else if (tt && tt.ui && typeof tt.ui.openPanel === "function") {
                  tt.ui.openPanel("luyen_che");
                }
              } catch (e) {
                console.warn("[Tứ Nghệ] Lỗi mở panel luyện chế khi khảo hạch:", e);
              }
            }, 100);

            return true;
          });
        }
      }

      // 2. Hook progress/luyen_che (Hỗ trợ cả trường hợp module bị Object.freeze)
      const lc = core["progress/luyen_che"];
      if (lc && typeof lc === "object" && !lc._tuNgheProxyHooked) {
        const origLePhi = typeof lc.lePhiKhaoHach === "function" ? lc.lePhiKhaoHach.bind(lc) : null;
        const customLePhi = function(state, ngheId, paymentType) {
          if (TALENT_IDS.includes(ngheId)) {
            return calculateKhaoHachFee(ngheId, state, paymentType);
          }
          return typeof origLePhi === "function" ? origLePhi.apply(this, arguments) : 20;
        };
        const origThieuDe = typeof lc.thieuDeKhaoHach === "function" ? lc.thieuDeKhaoHach.bind(lc) : null;
        const customThieuDe = function(state, ngheId, paymentType) {
          return checkThieuDeKhaoHach(state, ngheId, paymentType, origThieuDe);
        };
        const origKhaoHach = typeof lc.khaoHach === "function" ? lc.khaoHach.bind(lc) : null;
        const customKhaoHach = function(state, ngheId, choiceArg, paymentType) {
          if (!TALENT_IDS.includes(ngheId)) {
            return typeof origKhaoHach === "function" ? origKhaoHach.apply(this, arguments) : true;
          }
          const errs = checkThieuDeKhaoHach(state, ngheId, paymentType, origThieuDe);
          if (errs.length > 0) {
            const toastFn = (tt && tt.ui && tt.ui.toast) || (globalTt && globalTt.ui && globalTt.ui.toast);
            if (toastFn) toastFn(`Chưa dự thi được: ${errs.join(", ")}.`);
            return false;
          }
          const nhanVat = state && state.run && state.run.nhanVat;
          const fee = calculateKhaoHachFee(ngheId, nhanVat, paymentType);
          if (nhanVat) {
            if (paymentType === "cong_hien") {
              nhanVat.congHien = Math.max(0, (nhanVat.congHien || 0) - fee);
            } else {
              nhanVat.linhThach = Math.max(0, (nhanVat.linhThach || 0) - fee);
            }
          }
          const recipeId = resolveKhaoHachDeBai(state, ngheId);
          const isVirtualRecipe = Boolean(nhanVat && nhanVat.tuNgheExam && nhanVat.tuNgheExam.virtualRecipes && nhanVat.tuNgheExam.virtualRecipes[recipeId]);
          const dpRepo = (state && state.content && state.content.donPhuong) || (readyTt && readyTt.content && readyTt.content.donPhuong) || (globalTt && globalTt.content && globalTt.content.donPhuong);
          const itemsRepo = (state && state.content && state.content.items) || (readyTt && readyTt.content && readyTt.content.items) || (globalTt && globalTt.content && globalTt.content.items);
          const dpObj = dpRepo && typeof dpRepo.get === "function" ? dpRepo.get(recipeId) : null;
          if (dpObj && nhanVat) capPhatNguyenLieuThi(nhanVat, dpObj, itemsRepo);
          if (nhanVat) {
            if (!nhanVat.tuNgheExam) nhanVat.tuNgheExam = { deBai: {}, activeSession: null };
            nhanVat.tuNgheExam.activeSession = {
              ngheId,
              recipeId,
              isVirtualRecipe,
              remainingAttempts: 3,
              viTri: state.run && state.run.viTri,
              paymentType
            };
          }
          syncExamMuiDanSuppression(tt, true);
          const dpTen = (dpObj && dpObj.ten) || recipeId;
          const toastFn = (tt && tt.ui && tt.ui.toast) || (globalTt && globalTt.ui && globalTt.ui.toast);
          if (toastFn) {
            toastFn(`Khảo quan phát 3 phần nguyên liệu [${dpTen}]. Mời vào vị trí luyện chế (cần 1 mẻ thành phẩm để đỗ)!`);
          }
          try {
            if (state && state.run && state.run.active) state.run.active.done = true;
            const encMod = core["encounter/encounter"];
            if (encMod) {
              if (typeof encMod.finishEncounter === "function") encMod.finishEncounter(state);
              else if (typeof encMod.closeEncounter === "function") encMod.closeEncounter(state);
            }
          } catch {}
          try {
            if (mod && mod.ui && typeof mod.ui.openPanel === "function") {
              mod.ui.openPanel("luyen_che");
            } else if (tt && tt.ui && typeof tt.ui.openPanel === "function") {
              tt.ui.openPanel("luyen_che");
            }
          } catch {}
          if (typeof document !== "undefined") {
            setTimeout(() => {
              try {
                const btn = Array.from(document.querySelectorAll("button, .nav-item, [role='button']"))
                  .find(b => b.textContent && b.textContent.includes("Luyện chế"));
                if (btn) btn.click();
              } catch (e) {
                console.warn("[Tứ Nghệ] Lỗi mở panel luyện chế:", e);
              }
            }, 100);
          }
          return true;
        };

        const origLuyen = typeof lc.luyen === "function" ? lc.luyen.bind(lc) : null;
        const customLuyen = origLuyen
          ? function(state, choice, place) {
              if (hasActiveExamSession(state)) {
                const res = origLuyen.call(this, state, choice, withShelteredPlace(place));
                if (state && state.enc && state.enc.nodeFlags && state.enc.nodeFlags.mui_dan) {
                  delete state.enc.nodeFlags.mui_dan;
                }
                return res;
              }
              return origLuyen.apply(this, arguments);
            }
          : null;
        const wrapPlaceFn = origFn => (typeof origFn === "function"
          ? function(state) {
              const res = origFn.apply(lc, arguments);
              return hasActiveExamSession(state) ? withShelteredPlace(res) : res;
            }
          : null);
        const customNoiCua = wrapPlaceFn(lc.noiCua);
        const customNoiTaiCho = wrapPlaceFn(lc.noiTaiCho);

        if (!Object.isFrozen(lc)) {
          lc._tuNgheProxyHooked = true;
          lc.NAM_CHO_THI_LAI = 1;
          lc.lePhiKhaoHach = customLePhi;
          lc.thieuDeKhaoHach = customThieuDe;
          lc.khaoHach = customKhaoHach;
          if (customLuyen) lc.luyen = customLuyen;
          if (customNoiCua) lc.noiCua = customNoiCua;
          if (customNoiTaiCho) lc.noiTaiCho = customNoiTaiCho;
        } else {
          const proxiedLc = new Proxy(Object.create(lc), {
            get(target, prop, receiver) {
              if (prop === "_tuNgheProxyHooked") return true;
              if (prop === "NAM_CHO_THI_LAI") return 1;
              if (prop === "lePhiKhaoHach") return customLePhi;
              if (prop === "thieuDeKhaoHach") return customThieuDe;
              if (prop === "khaoHach") return customKhaoHach;
              if (prop === "luyen" && customLuyen) return customLuyen;
              if (prop === "noiCua" && customNoiCua) return customNoiCua;
              if (prop === "noiTaiCho" && customNoiTaiCho) return customNoiTaiCho;
              if (prop === "TI_LE_MUI_DAN") {
                const curState = resolveExamHookState(tt, globalTt);
                if (hasActiveExamSession(curState)) return 0;
              }
              return Reflect.get(lc, prop, receiver);
            }
          });
          safeOverride(core, "progress/luyen_che", proxiedLc);
          if (core.index && core.index["progress/luyen_che"]) {
            safeOverride(core.index, "progress/luyen_che", proxiedLc);
          }
        }
      }

      // 3. Hook encounter/encounter để chặn mở trực tiếp các encounter mùi đan trong phiên khảo hạch
      const encMod = core["encounter/encounter"];
      if (encMod && typeof encMod === "object" && !encMod._tuNgheEncHooked) {
        const origStartEncounter = typeof encMod.startEncounter === "function" ? encMod.startEncounter.bind(encMod) : null;
        if (origStartEncounter) {
          const customStartEncounter = function(state, encId) {
            if (hasActiveExamSession(state) && isMuiDanEncounterId(encId)) {
              return undefined;
            }
            return origStartEncounter.apply(this, arguments);
          };
          if (!Object.isFrozen(encMod)) {
            encMod._tuNgheEncHooked = true;
            encMod.startEncounter = customStartEncounter;
          } else {
            const proxiedEnc = new Proxy(Object.create(encMod), {
              get(target, prop, receiver) {
                if (prop === "_tuNgheEncHooked") return true;
                if (prop === "startEncounter") return customStartEncounter;
                return Reflect.get(encMod, prop, receiver);
              }
            });
            safeOverride(core, "encounter/encounter", proxiedEnc);
            if (core.index && core.index["encounter/encounter"]) {
              safeOverride(core.index, "encounter/encounter", proxiedEnc);
            }
          }
        }
      }
    }
  }
  // ===== src/features/shop-price/pricing.js =====
// [Tính năng] Định nghĩa loại vật phẩm nghề, hệ số giá bán, hạn mức bán và giảm ép giá theo bậc nghề.
// Cung cấp: PROFESSION_ITEM_KINDS, PROFESSION_SALE_MULTIPLIERS, PROFESSION_SELL_CAP_MULTIPLIERS, PROFESSION_GLUT_PENALTY_REDUCTIONS, getProfessionForItem, getProfessionSaleMultiplier, getProfessionSellCapMultiplier, getProfessionGlutPenaltyReduction, computeAdjustedGlutTiers, computeAdjustedGlutPrices, withEconomyGlutParams, withProfessionEconomyGlut, needsMarketGlutTierSync, syncMarketGlutTiersInState, calculateItemSaleBonus, isSellingContext, applyProfessionDynamicPriceGetters
// Phụ thuộc: readyTt (core/runtime-state.js)

  const PROFESSION_ITEM_KINDS = Object.freeze({
    luyen_dan: Object.freeze(["dan_duoc"]),
    che_phu: Object.freeze(["phu_luc"]),
    luyen_bao: Object.freeze(["phap_khi", "phuong_tien", "dung_cu", "tru_vat"]),
    tran_phap: Object.freeze(["tran_ban"])
  });

  const PROFESSION_SALE_MULTIPLIERS = Object.freeze([
    1.0, // Bậc 0: Đồ (+0%)
    1.1, // Bậc 1: Sư (+10%)
    1.2, // Bậc 2: Đại sư (+20%)
    1.3, // Bậc 3: Tông (+30%)
    1.4  // Bậc 4: Thánh (+40%)
  ]);

  const PROFESSION_SELL_CAP_MULTIPLIERS = Object.freeze([
    1.0,  // Bậc 0: Đồ (x1.0)
    1.25, // Bậc 1: Sư (x1.25)
    1.50, // Bậc 2: Đại sư (x1.5)
    2.00, // Bậc 3: Tông (x2.0)
    2.50  // Bậc 4: Thánh (x2.5)
  ]);

  const PROFESSION_GLUT_PENALTY_REDUCTIONS = Object.freeze([
    0,    // Bậc 0: Đồ (giảm 0% ép giá)
    0.15, // Bậc 1: Sư (giảm 15% ép giá)
    0.30, // Bậc 2: Đại sư (giảm 30% ép giá)
    0.45, // Bậc 3: Tông (giảm 45% ép giá)
    0.60  // Bậc 4: Thánh (giảm 60% ép giá)
  ]);

  let baseEconomyGlutTiers = null;
  let baseEconomyGlutPrices = null;
  let sellingContextDepth = 0;
  let sellingContextNhanVat = null;

  function withSellingPriceContext(nhanVat, fn) {
    if (typeof fn !== "function") return undefined;
    sellingContextDepth += 1;
    const prevNv = sellingContextNhanVat;
    if (nhanVat !== undefined) {
      sellingContextNhanVat = nhanVat;
    }
    try {
      return fn();
    } finally {
      sellingContextDepth -= 1;
      sellingContextNhanVat = prevNv;
    }
  }

  function getProfessionForItem(item) {
    if (!item || typeof item !== "object") return null;
    const loai = item.loai;
    if (!loai) return null;
    for (const [ngheId, kinds] of Object.entries(PROFESSION_ITEM_KINDS)) {
      if (kinds.includes(loai)) return ngheId;
    }
    return null;
  }

  function getProfessionSaleMultiplier(item, nhanVat) {
    const ngheId = getProfessionForItem(item);
    if (!ngheId) return 1.0;
    const profession = nhanVat && nhanVat.nghe && nhanVat.nghe[ngheId];
    const bac = Math.max(0, Math.min(4, Number(profession && profession.bac) || 0));
    return PROFESSION_SALE_MULTIPLIERS[bac] || 1.0;
  }

  function getProfessionRankForItem(item, nhanVat) {
    const ngheId = getProfessionForItem(item);
    if (!ngheId) return 0;
    const profession = nhanVat && nhanVat.nghe && nhanVat.nghe[ngheId];
    return Math.max(0, Math.min(4, Number(profession && profession.bac) || 0));
  }

  function getProfessionSellCapMultiplier(item, nhanVat) {
    if (!getProfessionForItem(item)) return 1.0;
    const bac = getProfessionRankForItem(item, nhanVat);
    return PROFESSION_SELL_CAP_MULTIPLIERS[bac] || 1.0;
  }

  function getProfessionGlutPenaltyReduction(item, nhanVat) {
    if (!getProfessionForItem(item)) return 0;
    const bac = getProfessionRankForItem(item, nhanVat);
    return PROFESSION_GLUT_PENALTY_REDUCTIONS[bac] || 0;
  }

  function computeAdjustedGlutTiers(baseTiers, capMult) {
    const mult = Number(capMult) > 0 ? Number(capMult) : 1.0;
    const source = Array.isArray(baseTiers) && baseTiers.length ? baseTiers : [2.5, 4, 5];
    return source.map(val => Math.round(Number(val) * mult * 10000) / 10000);
  }

  function computeAdjustedGlutPrices(basePrices, penaltyReduction) {
    const red = Math.max(0, Math.min(1, Number(penaltyReduction) || 0));
    const source = Array.isArray(basePrices) && basePrices.length ? basePrices : [1, 0.8, 0.5];
    return source.map(p => {
      const baseP = Number(p);
      if (!Number.isFinite(baseP)) return 1;
      const adjusted = 1 - (1 - baseP) * (1 - red);
      return Math.round(adjusted * 10000) / 10000;
    });
  }

  function withEconomyGlutParams(tt, capMult, penaltyReduction, fn) {
    if (typeof fn !== "function") return undefined;
    if (!(capMult > 1.0) && !(penaltyReduction > 0)) {
      return fn();
    }
    const globalTt = typeof window !== "undefined" && window.tuTien ? window.tuTien : null;
    const core = (tt && tt.core) || (globalTt && globalTt.core);
    const econ = core && core["balance/economy"];
    const tiersArr = econ && Array.isArray(econ.MARKET_GLUT_TIERS) ? econ.MARKET_GLUT_TIERS : null;
    const pricesArr = econ && Array.isArray(econ.MARKET_GLUT_PRICE) ? econ.MARKET_GLUT_PRICE : null;
    if (!tiersArr && !pricesArr) {
      return fn();
    }

    if (tiersArr && baseEconomyGlutTiers === null) {
      baseEconomyGlutTiers = tiersArr.slice();
    }
    if (pricesArr && baseEconomyGlutPrices === null) {
      baseEconomyGlutPrices = pricesArr.slice();
    }

    const prevTiers = tiersArr ? tiersArr.slice() : null;
    const prevPrices = pricesArr ? pricesArr.slice() : null;

    try {
      if (tiersArr && baseEconomyGlutTiers) {
        const nextTiers = computeAdjustedGlutTiers(baseEconomyGlutTiers, capMult);
        for (let i = 0; i < nextTiers.length; i++) {
          tiersArr[i] = nextTiers[i];
        }
      }
      if (pricesArr && baseEconomyGlutPrices) {
        const nextPrices = computeAdjustedGlutPrices(baseEconomyGlutPrices, penaltyReduction);
        for (let i = 0; i < nextPrices.length; i++) {
          pricesArr[i] = nextPrices[i];
        }
      }
      return fn();
    } finally {
      if (tiersArr && prevTiers) {
        for (let i = 0; i < prevTiers.length; i++) {
          tiersArr[i] = prevTiers[i];
        }
      }
      if (pricesArr && prevPrices) {
        for (let i = 0; i < prevPrices.length; i++) {
          pricesArr[i] = prevPrices[i];
        }
      }
    }
  }

  function withProfessionEconomyGlut(tt, item, nhanVat, fn) {
    const capMult = getProfessionSellCapMultiplier(item, nhanVat);
    const penaltyReduction = getProfessionGlutPenaltyReduction(item, nhanVat);
    return withSellingPriceContext(
      nhanVat,
      () => withEconomyGlutParams(tt, capMult, penaltyReduction, fn)
    );
  }

  function computeGlutTierForValue(value, tiers) {
    const v = Number(value) || 0;
    const t = Array.isArray(tiers) && tiers.length >= 3 ? tiers : [2.5, 4, 5];
    if (v >= Number(t[2])) return 3;
    if (v >= Number(t[1])) return 2;
    if (v >= Number(t[0])) return 1;
    return 0;
  }

  function resolveBaseGlutTiers(tt) {
    if (baseEconomyGlutTiers && baseEconomyGlutTiers.length >= 3) return baseEconomyGlutTiers;
    const globalTt = typeof window !== "undefined" && window.tuTien ? window.tuTien : null;
    const core = (tt && tt.core) || (globalTt && globalTt.core);
    const econ = core && core["balance/economy"];
    const tiersArr = econ && Array.isArray(econ.MARKET_GLUT_TIERS) ? econ.MARKET_GLUT_TIERS : null;
    if (tiersArr && tiersArr.length >= 3) {
      baseEconomyGlutTiers = tiersArr.slice();
      return baseEconomyGlutTiers;
    }
    return [2.5, 4, 5];
  }

  function iterateProfessionGlutEntries(tt, state, visitor) {
    const marketGlut = state && state.run && state.run.marketGlut;
    const nhanVat = state && state.run && state.run.nhanVat;
    if (!marketGlut || typeof marketGlut !== "object" || !nhanVat) return;
    const baseTiers = resolveBaseGlutTiers(tt);
    for (const regionObj of Object.values(marketGlut)) {
      if (!regionObj || typeof regionObj !== "object") continue;
      for (const [loai, clusterMap] of Object.entries(regionObj)) {
        if (!clusterMap || typeof clusterMap !== "object") continue;
        const capMult = getProfessionSellCapMultiplier({ loai }, nhanVat);
        const adjustedTiers = capMult > 1.0 ? computeAdjustedGlutTiers(baseTiers, capMult) : baseTiers;
        for (const entry of Object.values(clusterMap)) {
          if (!entry || typeof entry !== "object" || typeof entry.value !== "number") continue;
          const expectedTier = computeGlutTierForValue(entry.value, adjustedTiers);
          if (entry.tier !== expectedTier) {
            if (visitor(entry, expectedTier) === false) return;
          }
        }
      }
    }
  }

  function needsMarketGlutTierSync(tt, state) {
    let needed = false;
    iterateProfessionGlutEntries(tt, state, () => {
      needed = true;
      return false;
    });
    return needed;
  }

  function syncMarketGlutTiersInState(tt, state) {
    let updated = 0;
    iterateProfessionGlutEntries(tt, state, (entry, expectedTier) => {
      entry.tier = expectedTier;
      updated += 1;
    });
    return updated;
  }

  function calculateItemSaleBonus(item, qty, baseQuote, nhanVat) {
    if (!item || !baseQuote || baseQuote <= 0) return 0;
    const mult = getProfessionSaleMultiplier(item, nhanVat);
    if (mult <= 1.0) return 0;
    const totalWithBonus = Math.round(baseQuote * mult);
    return Math.max(0, totalWithBonus - baseQuote);
  }

  function isSellingContext(stackStr) {
    if (sellingContextDepth > 0 && !stackStr) return true;
    const stack = stackStr || (new Error().stack) || "";
    return /\b(kEt|sellView|shopSell|previewBulkSell|shopSellBulk|shopSellQuote)\b/.test(stack);
  }

  function applyProfessionDynamicPriceGetters(items, getStateFn) {
    if (!items || typeof items.values !== "function") return 0;
    if (typeof items.size === "number" && items._tuNghePricesAppliedSize === items.size) return 0;
    let count = 0;
    const itemList = Array.from(items.values());
    for (const item of itemList) {
      if (!item || typeof item !== "object" || !item.id) continue;
      const ngheId = getProfessionForItem(item);
      if (!ngheId) continue;
      if (item._tuNghePriceGetterInstalled) continue;

      const basePrice = typeof item.gia === "number" ? item.gia : 0;
      item._tuNgheGiaGoc = basePrice;
      item._tuNghePriceGetterInstalled = true;

      Object.defineProperty(item, "gia", {
        get() {
          if (sellingContextDepth > 0) {
            let nhanVat = sellingContextNhanVat;
            if (!nhanVat) {
              const state = typeof getStateFn === "function"
                ? getStateFn()
                : (readyTt && typeof readyTt.state === "function" ? readyTt.state() : (typeof window !== "undefined" && window.tuTien && typeof window.tuTien.state === "function" ? window.tuTien.state() : null));
              nhanVat = state && state.run && state.run.nhanVat;
            }
            const mult = getProfessionSaleMultiplier(this, nhanVat);
            if (mult > 1.0) {
              return Math.round(this._tuNgheGiaGoc * mult);
            }
            return this._tuNgheGiaGoc;
          }
          if (typeof getStateFn !== "function") {
            return this._tuNgheGiaGoc;
          }
          if (!isSellingContext()) {
            return this._tuNgheGiaGoc;
          }
          const state = getStateFn();
          const nhanVat = state && state.run && state.run.nhanVat;
          const mult = getProfessionSaleMultiplier(this, nhanVat);
          if (mult > 1.0) {
            return Math.round(this._tuNgheGiaGoc * mult);
          }
          return this._tuNgheGiaGoc;
        },
        set(val) {
          if (typeof val === "number") {
            this._tuNgheGiaGoc = val;
          }
        },
        configurable: true,
        enumerable: true
      });
      count++;
    }
    if (typeof items.size === "number") {
      try { items._tuNghePricesAppliedSize = items.size; } catch {}
    }
    return count;
  }
  // ===== src/features/shop-price/shop-hook.js =====
// [Tính năng] Hook vào encounter/shop/trade, encounter/shop/view và encounter/shop/policy để cộng thưởng giá bán, nâng hạn mức bán và giảm ép giá theo bậc nghề.
// Cung cấp: hookShopTrade
// Phụ thuộc: safeOverride (core/utils.js), calculateItemSaleBonus, getProfessionForItem, getProfessionSaleMultiplier, getProfessionSellCapMultiplier, getProfessionGlutPenaltyReduction, withEconomyGlutParams, withProfessionEconomyGlut, needsMarketGlutTierSync, syncMarketGlutTiersInState, PROFESSION_SALE_MULTIPLIERS (features/shop-price/pricing.js)

  function installCoreModuleProxy(core, moduleName, flagProp, methodMap) {
    const modObj = core && core[moduleName];
    if (!modObj || typeof modObj !== "object" || modObj[flagProp]) return false;

    if (!Object.isFrozen(modObj) && !modObj._tuNgheProxy) {
      let allWritten = true;
      for (const [key, fn] of Object.entries(methodMap)) {
        if (!safeOverride(modObj, key, fn)) {
          allWritten = false;
          break;
        }
      }
      if (allWritten) {
        safeOverride(modObj, flagProp, true);
        return true;
      }
    }

    const proxied = new Proxy(Object.create(modObj), {
      get(target, prop, receiver) {
        if (prop === "_tuNgheProxy") return true;
        if (prop === flagProp) return true;
        if (Object.prototype.hasOwnProperty.call(methodMap, prop)) {
          return methodMap[prop];
        }
        return Reflect.get(modObj, prop, receiver);
      }
    });
    safeOverride(core, moduleName, proxied);
    if (core.index && core.index[moduleName]) {
      safeOverride(core.index, moduleName, proxied);
    }
    return true;
  }

  function groupKindsByEconomyPerk(kinds, nhanVat) {
    const groups = new Map();
    for (const kind of kinds) {
      const syntheticItem = { loai: kind };
      const capMult = getProfessionSellCapMultiplier(syntheticItem, nhanVat);
      const penaltyReduction = getProfessionGlutPenaltyReduction(syntheticItem, nhanVat);
      const key = `${capMult}|${penaltyReduction}`;
      if (!groups.has(key)) {
        groups.set(key, { capMult, penaltyReduction, kinds: [] });
      }
      groups.get(key).kinds.push(kind);
    }
    return Array.from(groups.values());
  }

  function mergeBulkPreviewResults(parts) {
    const merged = {
      lines: [],
      totalQty: 0,
      totalPrice: 0,
      hasHighGrade: false,
      skipped: { outOfGrade: 0, locked: 0, notBought: 0, unsellable: 0, relic: 0 }
    };
    for (const part of parts) {
      if (!part) continue;
      if (Array.isArray(part.lines)) merged.lines.push(...part.lines);
      merged.totalQty += Number(part.totalQty) || 0;
      merged.totalPrice += Number(part.totalPrice) || 0;
      if (part.hasHighGrade) merged.hasHighGrade = true;
      if (part.skipped && typeof part.skipped === "object") {
        for (const [k, v] of Object.entries(part.skipped)) {
          merged.skipped[k] = (merged.skipped[k] || 0) + (Number(v) || 0);
        }
      }
    }
    return merged;
  }

  function hookShopTrade(tt, mod) {
    const globalTt = typeof window !== "undefined" && window.tuTien ? window.tuTien : null;
    const holders = [];
    if (tt && tt.core) holders.push(tt.core);
    if (globalTt && globalTt.core && !holders.includes(globalTt.core)) holders.push(globalTt.core);

    for (const core of holders) {
      if (!core || typeof core !== "object") continue;
      const coreWrapper = { core };
      const resolveItem = (state, itemId) => (
        state && state.content && state.content.items && typeof state.content.items.get === "function"
          ? state.content.items.get(itemId)
          : null
      );
      const isTreasuryShop = state => {
        const policyMod = core["encounter/shop/policy"];
        return Boolean(policyMod && typeof policyMod.isSectTreasury === "function" && policyMod.isSectTreasury(state));
      };
      const hasEconomyGlutSupport = () => {
        const econ = core["balance/economy"];
        return Boolean(econ && (Array.isArray(econ.MARKET_GLUT_TIERS) || Array.isArray(econ.MARKET_GLUT_PRICE)));
      };

      // 1. Hook encounter/shop/trade
      const trade = core["encounter/shop/trade"];
      if (trade && typeof trade === "object" && !trade._tuNgheShopTradeHooked) {
        const origShopSellQuote = typeof trade.shopSellQuote === "function" ? trade.shopSellQuote.bind(trade) : null;
        const origPreviewBulkSell = typeof trade.previewBulkSell === "function" ? trade.previewBulkSell.bind(trade) : null;
        const origShopSell = typeof trade.shopSell === "function" ? trade.shopSell.bind(trade) : null;
        const origShopSellBulk = typeof trade.shopSellBulk === "function" ? trade.shopSellBulk.bind(trade) : null;

        const customShopSellQuote = function(state, itemId, qty) {
          if (!origShopSellQuote) return 0;
          const item = resolveItem(state, itemId);
          const nhanVat = state && state.run && state.run.nhanVat;
          const origQuote = withProfessionEconomyGlut(
            coreWrapper,
            item,
            nhanVat,
            () => origShopSellQuote(state, itemId, qty)
          );
          if (origQuote <= 0) return origQuote;
          if (item && item._tuNghePriceGetterInstalled) {
            return origQuote;
          }
          const mult = getProfessionSaleMultiplier(item, nhanVat);
          if (mult > 1.0) {
            return Math.round(origQuote * mult);
          }
          return origQuote;
        };

        const runPreviewForGroup = (state, opts) => {
          if (!origPreviewBulkSell) return { lines: [], totalQty: 0, totalPrice: 0 };
          const nhanVat = state && state.run && state.run.nhanVat;
          return withSellingPriceContext(nhanVat, () => {
            const canSplitByKind = hasEconomyGlutSupport() && !isTreasuryShop(state) && opts && Array.isArray(opts.kinds) && opts.kinds.length > 0;
            if (!canSplitByKind) {
              return origPreviewBulkSell(state, opts);
            }
            const groups = groupKindsByEconomyPerk(opts.kinds, nhanVat);
            if (groups.length === 1) {
              const g = groups[0];
              return withEconomyGlutParams(
                coreWrapper,
                g.capMult,
                g.penaltyReduction,
                () => origPreviewBulkSell(state, opts)
              );
            }
            const parts = groups.map(g => withEconomyGlutParams(
              coreWrapper,
              g.capMult,
              g.penaltyReduction,
              () => origPreviewBulkSell(state, { ...opts, kinds: g.kinds })
            ));
            return mergeBulkPreviewResults(parts);
          });
        };

        const customPreviewBulkSell = function(state, opts) {
          if (!origPreviewBulkSell) return { lines: [], totalQty: 0, totalPrice: 0 };
          const preview = runPreviewForGroup(state, opts);
          if (!preview || !Array.isArray(preview.lines)) return preview;
          const nhanVat = state && state.run && state.run.nhanVat;
          let totalExtra = 0;
          for (const line of preview.lines) {
            if (!line || !line.itemId || !line.total || line.total <= 0) continue;
            const item = resolveItem(state, line.itemId);
            if (item && item._tuNghePriceGetterInstalled) continue;
            const mult = getProfessionSaleMultiplier(item, nhanVat);
            if (mult > 1.0) {
              const newTotal = Math.round(line.total * mult);
              const extra = newTotal - line.total;
              line.total = newTotal;
              totalExtra += extra;
            }
          }
          if (totalExtra > 0) {
            preview.totalPrice = (preview.totalPrice || 0) + totalExtra;
          }
          return preview;
        };

        const customShopSell = function(state, itemId, qty) {
          if (!origShopSell) return "Không thể bán";
          const item = resolveItem(state, itemId);
          const nhanVat = state && state.run && state.run.nhanVat;
          const args = arguments;
          let bonus = 0;
          const res = withProfessionEconomyGlut(coreWrapper, item, nhanVat, () => {
            if (item && nhanVat && origShopSellQuote) {
              const origQuote = origShopSellQuote(state, itemId, qty);
              bonus = calculateItemSaleBonus(item, qty, origQuote, nhanVat);
            }
            return origShopSell.apply(this, args);
          });
          if (typeof res === "string" && res.length > 0) {
            return res;
          }
          if (bonus > 0 && nhanVat) {
            if (!item || !item._tuNghePriceGetterInstalled) {
              nhanVat.linhThach = (nhanVat.linhThach || 0) + bonus;
            }
            const ngheId = getProfessionForItem(item);
            const bac = Math.max(0, Math.min(4, Number(nhanVat.nghe && nhanVat.nghe[ngheId] && nhanVat.nghe[ngheId].bac) || 0));
            const pct = Math.round((PROFESSION_SALE_MULTIPLIERS[bac] - 1.0) * 100);
            const title = professionTitle(ngheId, bac) || "Thợ nghề";
            const toastFn = (tt && tt.ui && tt.ui.toast) || (globalTt && globalTt.ui && globalTt.ui.toast);
            if (toastFn) {
              toastFn(`Thương hội ưu đãi ${title}: Bán ${item.ten || "vật phẩm"} được giá cao hơn (+${pct}%)!`);
            }
          }
          return res;
        };

        const customShopSellBulk = function(state, opts) {
          if (!origShopSellBulk) return "Không thể bán";
          const nhanVat = state && state.run && state.run.nhanVat;
          const canSplitByKind = hasEconomyGlutSupport() && !isTreasuryShop(state) && opts && Array.isArray(opts.kinds) && opts.kinds.length > 0;
          let totalBonus = 0;
          let hasUninstalled = false;

          const executeGroupBulk = (groupOpts, capMult, penaltyReduction) => {
            return withSellingPriceContext(nhanVat, () => withEconomyGlutParams(coreWrapper, capMult, penaltyReduction, () => {
              if (nhanVat && origPreviewBulkSell) {
                const preview = origPreviewBulkSell(state, groupOpts);
                if (preview && Array.isArray(preview.lines)) {
                  for (const line of preview.lines) {
                    if (!line || !line.itemId || !line.total || line.total <= 0) continue;
                    const item = resolveItem(state, line.itemId);
                    if (item && !item._tuNghePriceGetterInstalled) hasUninstalled = true;
                    totalBonus += calculateItemSaleBonus(item, line.qty || 1, line.total, nhanVat);
                  }
                }
              }
              return origShopSellBulk.call(this, state, groupOpts);
            }));
          };

          let res;
          if (!canSplitByKind) {
            res = executeGroupBulk(opts, 1.0, 0);
          } else {
            const groups = groupKindsByEconomyPerk(opts.kinds, nhanVat);
            if (groups.length === 1) {
              res = executeGroupBulk(opts, groups[0].capMult, groups[0].penaltyReduction);
            } else {
              let anySold = false;
              let lastErr;
              for (const g of groups) {
                const gOpts = { ...opts, kinds: g.kinds };
                if (origPreviewBulkSell) {
                  const p = withEconomyGlutParams(coreWrapper, g.capMult, g.penaltyReduction, () => origPreviewBulkSell(state, gOpts));
                  if (!p || !p.totalQty) continue;
                }
                const partRes = executeGroupBulk(gOpts, g.capMult, g.penaltyReduction);
                if (typeof partRes === "string" && partRes.length > 0) {
                  lastErr = partRes;
                } else {
                  anySold = true;
                }
              }
              res = anySold ? undefined : (lastErr || "Không có món nào khớp để bán.");
            }
          }

          if (typeof res === "string" && res.length > 0) {
            return res;
          }
          if (totalBonus > 0 && nhanVat) {
            if (hasUninstalled) {
              nhanVat.linhThach = (nhanVat.linhThach || 0) + totalBonus;
            }
            const toastFn = (tt && tt.ui && tt.ui.toast) || (globalTt && globalTt.ui && globalTt.ui.toast);
            if (toastFn) {
              toastFn(`Thương hội ưu đãi danh xưng: Bán nhanh nhận thêm linh thạch ưu đãi!`);
            }
          }
          return res;
        };

        installCoreModuleProxy(core, "encounter/shop/trade", "_tuNgheShopTradeHooked", {
          shopSellQuote: customShopSellQuote,
          previewBulkSell: customPreviewBulkSell,
          shopSell: customShopSell,
          shopSellBulk: customShopSellBulk
        });
      }

      // 2. Hook encounter/shop/view (sellView, viewShop)
      const shopViewMod = core["encounter/shop/view"];
      if (shopViewMod && typeof shopViewMod === "object" && !shopViewMod._tuNgheShopViewHooked) {
        const origSellView = typeof shopViewMod.sellView === "function" ? shopViewMod.sellView.bind(shopViewMod) : null;
        const origViewShop = typeof shopViewMod.viewShop === "function" ? shopViewMod.viewShop.bind(shopViewMod) : null;
        const origGlutOf = typeof shopViewMod.glutOf === "function" ? shopViewMod.glutOf.bind(shopViewMod) : null;

        const customSellView = origSellView
          ? function(state, itemId) {
              const item = resolveItem(state, itemId);
              const nhanVat = state && state.run && state.run.nhanVat;
              const args = arguments;
              return withProfessionEconomyGlut(coreWrapper, item, nhanVat, () => origSellView.apply(this, args));
            }
          : null;

        const customViewShop = origViewShop
          ? function(state) {
              const viewRes = origViewShop.apply(this, arguments);
              if (!viewRes || !Array.isArray(viewRes.sells)) return viewRes;
              const nhanVat = state && state.run && state.run.nhanVat;
              const policyMod = core["encounter/shop/policy"];
              let curPolicy;
              if (policyMod && typeof policyMod.shopPolicy === "function") {
                try { curPolicy = policyMod.shopPolicy(state); } catch {}
              }
              let maxCapMult = 1.0;
              let maxPenaltyRed = 0;
              for (let i = 0; i < viewRes.sells.length; i++) {
                const entry = viewRes.sells[i];
                if (!entry || !entry.itemId) continue;
                const item = resolveItem(state, entry.itemId);
                const capMult = getProfessionSellCapMultiplier(item, nhanVat);
                const penaltyRed = getProfessionGlutPenaltyReduction(item, nhanVat);
                if (capMult > 1.0 || penaltyRed > 0) {
                  if (customSellView) {
                    viewRes.sells[i] = customSellView(state, entry.itemId, curPolicy);
                  }
                  if (viewRes.sells[i] && viewRes.sells[i].glutTip) {
                    if (capMult > maxCapMult) maxCapMult = capMult;
                    if (penaltyRed > maxPenaltyRed) maxPenaltyRed = penaltyRed;
                  }
                }
              }
              if (origGlutOf) {
                viewRes.glut = withEconomyGlutParams(coreWrapper, maxCapMult, maxPenaltyRed, () => origGlutOf(state, viewRes.sells));
              }
              return viewRes;
            }
          : null;

        const viewOverrides = {};
        if (customSellView) viewOverrides.sellView = customSellView;
        if (customViewShop) viewOverrides.viewShop = customViewShop;
        if (Object.keys(viewOverrides).length > 0) {
          installCoreModuleProxy(core, "encounter/shop/view", "_tuNgheShopViewHooked", viewOverrides);
        }
      }

      // 3. Hook encounter/shop/policy (bestSource, sellSources)
      const shopPolicyMod = core["encounter/shop/policy"];
      if (shopPolicyMod && typeof shopPolicyMod === "object" && !shopPolicyMod._tuNgheShopPolicyHooked) {
        const origBestSource = typeof shopPolicyMod.bestSource === "function" ? shopPolicyMod.bestSource.bind(shopPolicyMod) : null;
        const origSellSources = typeof shopPolicyMod.sellSources === "function" ? shopPolicyMod.sellSources.bind(shopPolicyMod) : null;

        const wrapPolicyByItem = origFn => function(state, itemId) {
          const item = resolveItem(state, itemId);
          const nhanVat = state && state.run && state.run.nhanVat;
          const args = arguments;
          return withProfessionEconomyGlut(coreWrapper, item, nhanVat, () => origFn.apply(this, args));
        };

        const policyOverrides = {};
        if (origBestSource) policyOverrides.bestSource = wrapPolicyByItem(origBestSource);
        if (origSellSources) policyOverrides.sellSources = wrapPolicyByItem(origSellSources);
        if (Object.keys(policyOverrides).length > 0) {
          installCoreModuleProxy(core, "encounter/shop/policy", "_tuNgheShopPolicyHooked", policyOverrides);
        }
      }
    }

    // 4. Hook trực tiếp vào tt.game (nơi UI cửa hàng Ywe / Owe / Kwe gọi trực tiếp)
    const gameHolders = [];
    if (tt && tt.game && typeof tt.game === "object") gameHolders.push({ host: tt, game: tt.game });
    if (globalTt && globalTt.game && typeof globalTt.game === "object" && !gameHolders.some(h => h.game === globalTt.game)) {
      gameHolders.push({ host: globalTt, game: globalTt.game });
    }

    for (const { host, game } of gameHolders) {
      if (game._tuNgheShopGameHooked || Object.isFrozen(game)) continue;
      game._tuNgheShopGameHooked = true;

      const getCurState = () => {
        try {
          if (typeof game.state === "function") return game.state();
          if (typeof host.state === "function") return host.state();
        } catch {}
        return null;
      };
      const getCore = () => (host && host.core) || (tt && tt.core) || (globalTt && globalTt.core) || null;
      const getItemsRepo = state => (
        (game.env && game.env.content && game.env.content.items) ||
        (state && state.content && state.content.items) ||
        (host && host.content && host.content.items) ||
        null
      );
      const resolveGameItem = (state, itemId) => {
        const repo = getItemsRepo(state);
        return repo && typeof repo.get === "function" ? repo.get(itemId) : null;
      };
      const isGameTreasury = state => {
        const core = getCore();
        const policyMod = core && core["encounter/shop/policy"];
        return Boolean(policyMod && typeof policyMod.isSectTreasury === "function" && policyMod.isSectTreasury(state));
      };
      const hasGameEconomyGlut = () => {
        const core = getCore();
        const econ = core && core["balance/economy"];
        return Boolean(econ && (Array.isArray(econ.MARKET_GLUT_TIERS) || Array.isArray(econ.MARKET_GLUT_PRICE)));
      };
      const ttForEconomy = () => ({ core: getCore() });

      const origGameSellQuote = typeof game.shopSellQuote === "function" ? game.shopSellQuote.bind(game) : null;
      const origGamePreviewBulk = typeof game.previewBulkSell === "function" ? game.previewBulkSell.bind(game) : null;
      const origGameSell = typeof game.shopSell === "function" ? game.shopSell.bind(game) : null;
      const origGameSellBulk = typeof game.shopSellBulk === "function" ? game.shopSellBulk.bind(game) : null;
      const origGameSellView = typeof game.sellView === "function" ? game.sellView.bind(game) : null;
      const origGameShopView = typeof game.shopView === "function" ? game.shopView.bind(game) : (typeof game.viewShop === "function" ? game.viewShop.bind(game) : null);

      const ensureGlutTiersSynced = state => {
        if (!state || typeof game.dev !== "function") return;
        const helperTt = ttForEconomy();
        if (needsMarketGlutTierSync(helperTt, state)) {
          try {
            game.dev(st => {
              syncMarketGlutTiersInState(helperTt, st);
            });
          } catch {}
        }
      };

      const runWithFullState = fn => {
        if (typeof game.read === "function") {
          return game.read(fn);
        }
        return fn(getCurState());
      };

      if (origGameSellQuote) {
        game.shopSellQuote = function(itemId, qty) {
          const state = getCurState();
          ensureGlutTiersSynced(state);
          const item = resolveGameItem(state, itemId);
          const nhanVat = state && state.run && state.run.nhanVat;
          const origQuote = withProfessionEconomyGlut(
            ttForEconomy(),
            item,
            nhanVat,
            () => origGameSellQuote(itemId, qty)
          );
          if (origQuote <= 0) return origQuote;
          if (item && item._tuNghePriceGetterInstalled) return origQuote;
          const mult = getProfessionSaleMultiplier(item, nhanVat);
          return mult > 1.0 ? Math.round(origQuote * mult) : origQuote;
        };
      }

      if (origGameSellView) {
        game.sellView = function(itemId) {
          const state = getCurState();
          ensureGlutTiersSynced(state);
          const item = resolveGameItem(state, itemId);
          const nhanVat = state && state.run && state.run.nhanVat;
          return withProfessionEconomyGlut(
            ttForEconomy(),
            item,
            nhanVat,
            () => origGameSellView(itemId)
          );
        };
      }

      if (origGameShopView) {
        const wrappedShopView = function() {
          ensureGlutTiersSynced(getCurState());
          const viewRes = origGameShopView();
          if (!viewRes || !Array.isArray(viewRes.sells)) return viewRes;

          runWithFullState(fullState => {
            if (!fullState) return;
            const nhanVat = fullState.run && fullState.run.nhanVat;
            const core = getCore();
            const viewMod = core && core["encounter/shop/view"];
            const policyMod = core && core["encounter/shop/policy"];
            let curPolicy;
            if (policyMod && typeof policyMod.shopPolicy === "function") {
              try { curPolicy = policyMod.shopPolicy(fullState); } catch {}
            }
            let maxCapMult = 1.0;
            let maxPenaltyRed = 0;
            for (let i = 0; i < viewRes.sells.length; i++) {
              const entry = viewRes.sells[i];
              if (!entry || !entry.itemId) continue;
              const item = resolveGameItem(fullState, entry.itemId);
              const capMult = getProfessionSellCapMultiplier(item, nhanVat);
              const penaltyRed = getProfessionGlutPenaltyReduction(item, nhanVat);
              if (capMult > 1.0 || penaltyRed > 0) {
                if (viewMod && typeof viewMod.sellView === "function") {
                  viewRes.sells[i] = withProfessionEconomyGlut(
                    ttForEconomy(),
                    item,
                    nhanVat,
                    () => viewMod.sellView(fullState, entry.itemId, curPolicy)
                  );
                } else if (typeof game.sellView === "function") {
                  viewRes.sells[i] = game.sellView(entry.itemId);
                }
                if (viewRes.sells[i] && viewRes.sells[i].glutTip) {
                  if (capMult > maxCapMult) maxCapMult = capMult;
                  if (penaltyRed > maxPenaltyRed) maxPenaltyRed = penaltyRed;
                }
              }
            }
            if (viewMod && typeof viewMod.glutOf === "function") {
              try {
                viewRes.glut = withEconomyGlutParams(
                  ttForEconomy(),
                  maxCapMult,
                  maxPenaltyRed,
                  () => viewMod.glutOf(fullState, viewRes.sells)
                );
              } catch {}
            }
          });
          return viewRes;
        };
        if (typeof game.shopView === "function") game.shopView = wrappedShopView;
        if (typeof game.viewShop === "function") game.viewShop = wrappedShopView;
      }

      if (origGamePreviewBulk) {
        game.previewBulkSell = function(opts) {
          const state = getCurState();
          ensureGlutTiersSynced(state);
          const nhanVat = state && state.run && state.run.nhanVat;
          return withSellingPriceContext(nhanVat, () => {
            const canSplit = hasGameEconomyGlut() && !isGameTreasury(state) && opts && Array.isArray(opts.kinds) && opts.kinds.length > 0;
            let preview;
            if (!canSplit) {
              preview = origGamePreviewBulk(opts);
            } else {
              const groups = groupKindsByEconomyPerk(opts.kinds, nhanVat);
              if (groups.length === 1) {
                preview = withEconomyGlutParams(
                  ttForEconomy(),
                  groups[0].capMult,
                  groups[0].penaltyReduction,
                  () => origGamePreviewBulk(opts)
                );
              } else {
                const parts = groups.map(g => withEconomyGlutParams(
                  ttForEconomy(),
                  g.capMult,
                  g.penaltyReduction,
                  () => origGamePreviewBulk({ ...opts, kinds: g.kinds })
                ));
                preview = mergeBulkPreviewResults(parts);
              }
            }
            if (!preview || !Array.isArray(preview.lines)) return preview;
            let totalExtra = 0;
            for (const line of preview.lines) {
              if (!line || !line.itemId || !line.total || line.total <= 0) continue;
              const item = resolveGameItem(state, line.itemId);
              if (item && item._tuNghePriceGetterInstalled) continue;
              const mult = getProfessionSaleMultiplier(item, nhanVat);
              if (mult > 1.0) {
                const newTotal = Math.round(line.total * mult);
                totalExtra += newTotal - line.total;
                line.total = newTotal;
              }
            }
            if (totalExtra > 0) preview.totalPrice = (preview.totalPrice || 0) + totalExtra;
            return preview;
          });
        };
      }

      if (origGameSell) {
        game.shopSell = function(itemId, qty) {
          const state = getCurState();
          ensureGlutTiersSynced(state);
          const item = resolveGameItem(state, itemId);
          const nhanVat = state && state.run && state.run.nhanVat;
          let bonus = 0;
          const res = withProfessionEconomyGlut(ttForEconomy(), item, nhanVat, () => {
            if (item && nhanVat && origGameSellQuote && !item._tuNghePriceGetterInstalled) {
              const origQ = origGameSellQuote(itemId, qty);
              if (origQ > 0) {
                bonus = calculateItemSaleBonus(item, qty, origQ, nhanVat);
              }
            }
            return origGameSell(itemId, qty);
          });
          if (typeof res === "string" && res.length > 0) return res;
          if (bonus > 0 && typeof game.dev === "function") {
            game.dev(st => {
              if (st && st.run && st.run.nhanVat) {
                st.run.nhanVat.linhThach = (st.run.nhanVat.linhThach || 0) + bonus;
              }
            });
          }
          return res;
        };
      }

      if (origGameSellBulk) {
        game.shopSellBulk = function(opts) {
          const state = getCurState();
          ensureGlutTiersSynced(state);
          const nhanVat = state && state.run && state.run.nhanVat;
          return withSellingPriceContext(nhanVat, () => {
            const canSplit = hasGameEconomyGlut() && !isGameTreasury(state) && opts && Array.isArray(opts.kinds) && opts.kinds.length > 0;
            if (!canSplit) {
              return origGameSellBulk(opts);
            }
            const groups = groupKindsByEconomyPerk(opts.kinds, nhanVat);
            if (groups.length === 1) {
              return withEconomyGlutParams(
                ttForEconomy(),
                groups[0].capMult,
                groups[0].penaltyReduction,
                () => origGameSellBulk(opts)
              );
            }
            let anySold = false;
            let lastErr;
            for (const g of groups) {
              const gOpts = { ...opts, kinds: g.kinds };
              if (origGamePreviewBulk) {
                const p = withEconomyGlutParams(ttForEconomy(), g.capMult, g.penaltyReduction, () => origGamePreviewBulk(gOpts));
                if (!p || !p.totalQty) continue;
              }
              const partRes = withEconomyGlutParams(
                ttForEconomy(),
                g.capMult,
                g.penaltyReduction,
                () => origGameSellBulk(gOpts)
              );
              if (typeof partRes === "string" && partRes.length > 0) {
                lastErr = partRes;
              } else {
                anySold = true;
              }
            }
            return anySold ? undefined : (lastErr || "Không có món nào khớp để bán.");
          });
        };
      }
    }
  }
  // ===== src/features/shop-order/index.js =====
// [Tính năng] Mở rộng đặt hàng Phường Thị (shopOrder): nâng hạn mức & tỉ lệ Địa/Thiên phẩm, mở nguyên liệu & bí phương Tiên/Thần theo bậc Tông/Thánh, siết nguyên liệu tăng thọ và chu kỳ đổi mối riêng (Tiên 3 năm, Thần 5 năm).
// Cung cấp: ORDER_UNLOCK_MATERIAL_KINDS, ORDER_PROFESSION_IDS, SHOP_ORDER_MATERIAL_CONFIG, SHOP_ORDER_MATERIAL_MAX_QTY_OVERRIDES, SHOP_ORDER_MID_GRADE_MATERIAL_RATES, SHOP_ORDER_LONGEVITY_CONFIG, SHOP_ORDER_RECIPE_CONFIG, SHOP_ORDER_OFFER_RESET_YEARS, getMaxProfessionBac, getMaxUnlockedOrderMaterialGrade, getBoostedMaterialMaxQty, getMidGradeMaterialRates, getOrderOfferResetYears, applyMaterialQtyBoostToBaseOptions, isLongevityOrderMaterial, isShopOrderModEligibleItem, buildModShopOrderOptions, placeModShopOrder, hookShopOrder
// Phụ thuộc: installCoreModuleProxy (features/shop-price/shop-hook.js)

  const ORDER_UNLOCK_MATERIAL_KINDS = Object.freeze(["linh_duoc", "yeu_tai", "nguyen_lieu"]);
  const ORDER_PROFESSION_IDS = Object.freeze(["luyen_dan", "che_phu", "luyen_bao", "tran_phap"]);

  const SHOP_ORDER_MATERIAL_MAX_QTY_OVERRIDES = Object.freeze({
    3: Object.freeze({ 3: 7, 4: 10 }), // Huyền phẩm: Tông 7, Thánh 10
    4: Object.freeze({ 3: 7, 4: 10 }), // Địa phẩm: Tông 7, Thánh 10
    5: Object.freeze({ 3: 3, 4: 5 })   // Thiên phẩm: Tông 3, Thánh 5
  });

  const SHOP_ORDER_MID_GRADE_MATERIAL_RATES = Object.freeze({
    4: Object.freeze({
      3: Object.freeze({ offerChance: 0.80, findChance: 0.95 }),
      4: Object.freeze({ offerChance: 0.95, findChance: 1.00 })
    }),
    5: Object.freeze({
      3: Object.freeze({ offerChance: 0.60, findChance: 0.85 }),
      4: Object.freeze({ offerChance: 0.75, findChance: 0.95 })
    })
  });

  const SHOP_ORDER_MATERIAL_CONFIG = Object.freeze({
    6: Object.freeze({
      ton: Object.freeze({ offerChance: 0.22, findChance: 0.65, maxQty: 2, wait: 5, markup: 1.8 }),
      thanh: Object.freeze({ offerChance: 0.32, findChance: 0.75, maxQty: 3, wait: 5, markup: 1.8 })
    }),
    7: Object.freeze({
      thanh: Object.freeze({ offerChance: 0.18, findChance: 0.60, maxQty: 1, wait: 8, markup: 2.2 })
    })
  });

  const SHOP_ORDER_LONGEVITY_CONFIG = Object.freeze({
    probFactorPerStep: 0.7, // Giảm mỗi bước ~0.7x để xác suất gộp còn ~50% so với nguyên liệu thường
    maxQty: 1,
    markupByGrade: Object.freeze({ 6: 5, 7: 6 })
  });

  const SHOP_ORDER_RECIPE_CONFIG = Object.freeze({
    6: Object.freeze({
      ton: Object.freeze({ offerChance: 0.12, findChance: 0.70, maxQty: 1, wait: 5, markup: 3 }),
      thanh: Object.freeze({ offerChance: 0.20, findChance: 0.80, maxQty: 1, wait: 5, markup: 3 })
    }),
    7: Object.freeze({
      thanh: Object.freeze({ offerChance: 0.10, findChance: 0.65, maxQty: 1, wait: 8, markup: 4 })
    })
  });

  const SHOP_ORDER_OFFER_RESET_YEARS = Object.freeze({
    6: 3, // Tiên phẩm: đổi mối mỗi 3 năm
    7: 5  // Thần phẩm: đổi mối mỗi 5 năm
  });

  /**
   * Băm chuỗi seed thành số thực [0, 1) ổn định (FNV-1a + Mulberry32) để roll cố định theo năm/tiệm.
   */
  function seededOrderUnitFloat(seedText) {
    let h = 2166136261 >>> 0;
    const str = String(seedText || "");
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    let t = (h + 0x6D2B79F5) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * Trả về bậc nghề hiện tại (0..4) nếu đã nhập nghề, hoặc -1 nếu chưa có nghề đó.
   */
  function getProfessionOrderBac(nhanVat, ngheId) {
    const prof = nhanVat && nhanVat.nghe && nhanVat.nghe[ngheId];
    if (!prof || typeof prof !== "object") return -1;
    return Math.max(0, Math.floor(Number(prof.bac) || 0));
  }

  /**
   * Bậc nghề cao nhất trong 4 nghề (dùng cho mở khóa nguyên liệu chung).
   */
  function getMaxProfessionBac(nhanVat) {
    let maxBac = -1;
    for (const ngheId of ORDER_PROFESSION_IDS) {
      const bac = getProfessionOrderBac(nhanVat, ngheId);
      if (bac > maxBac) maxBac = bac;
    }
    return maxBac;
  }

  /**
   * Phẩm cấp nguyên liệu tối đa được mở đặt hàng theo bậc nghề cao nhất.
   */
  function getMaxUnlockedOrderMaterialGrade(nhanVat) {
    const maxBac = getMaxProfessionBac(nhanVat);
    if (maxBac >= 4) return 7;
    if (maxBac >= 3) return 6;
    return 5;
  }

  function isTinhPhamOrderExcluded(item) {
    if (!item || typeof item !== "object") return true;
    return Boolean(item.tinh_pham || item._tuNgheTinhPham || (typeof item.id === "string" && /_tinh_pham$/.test(item.id)));
  }

  function getItemGrade(item) {
    const grade = Number(item && (item.pham_cap ?? item.pham));
    return Number.isFinite(grade) ? Math.floor(grade) : 0;
  }

  function isShopOrderModEligibleItem(item) {
    if (!item || typeof item !== "object") return false;
    if (isTinhPhamOrderExcluded(item)) return false;
    const grade = getItemGrade(item);
    if (grade < 6 || grade > 7) return false;
    if (!(Number(item.gia) > 0)) return false;
    return ORDER_UNLOCK_MATERIAL_KINDS.includes(item.loai) || item.loai === "don_phuong";
  }

  /**
   * Hạn mức số lượng đặt mới cho nguyên liệu Huyền/Địa/Thiên (Phẩm 3–5) theo bậc Tông/Thánh.
   */
  function getBoostedMaterialMaxQty(item, nhanVat) {
    if (!item || typeof item !== "object" || isTinhPhamOrderExcluded(item)) return null;
    if (!ORDER_UNLOCK_MATERIAL_KINDS.includes(item.loai)) return null;
    const maxBac = getMaxProfessionBac(nhanVat);
    if (maxBac < 3) return null;
    const grade = getItemGrade(item);
    const tierMap = SHOP_ORDER_MATERIAL_MAX_QTY_OVERRIDES[grade];
    if (!tierMap) return null;
    return maxBac >= 4 ? tierMap[4] : tierMap[3];
  }

  /**
   * Tỉ lệ có mối và tìm hàng nâng cao cho nguyên liệu Địa (P4) & Thiên (P5) khi đạt Tông/Thánh.
   */
  function getMidGradeMaterialRates(item, nhanVatOrMaxBac) {
    if (!item || typeof item !== "object" || isTinhPhamOrderExcluded(item)) return null;
    if (!ORDER_UNLOCK_MATERIAL_KINDS.includes(item.loai)) return null;
    const maxBac = typeof nhanVatOrMaxBac === "number"
      ? nhanVatOrMaxBac
      : getMaxProfessionBac(nhanVatOrMaxBac);
    if (maxBac < 3) return null;
    const grade = getItemGrade(item);
    const tierMap = SHOP_ORDER_MID_GRADE_MATERIAL_RATES[grade];
    if (!tierMap) return null;
    return maxBac >= 4 ? tierMap[4] : tierMap[3];
  }

  function applyMaterialQtyBoostToBaseOptions(state, baseOpts, deps = {}) {
    if (!Array.isArray(baseOpts) || baseOpts.length === 0) return Array.isArray(baseOpts) ? baseOpts : [];
    const nhanVat = state && state.run && state.run.nhanVat;
    const contentItems = state && state.content && state.content.items;
    if (!nhanVat || !contentItems || typeof contentItems.get !== "function") return baseOpts;
    const maxBac = getMaxProfessionBac(nhanVat);
    if (maxBac < 3) return baseOpts;

    let changed = false;
    const next = baseOpts.map(opt => {
      if (!opt || !opt.itemId) return opt;
      const item = contentItems.get(opt.itemId);
      const boostedMaxQty = getBoostedMaterialMaxQty(item, nhanVat);
      const midRates = getMidGradeMaterialRates(item, maxBac);
      if (boostedMaxQty === null && !midRates) return opt;

      let updated = opt;
      if (boostedMaxQty !== null && boostedMaxQty > (Number(opt.maxQty) || 0)) {
        updated = { ...updated, maxQty: boostedMaxQty };
        changed = true;
      }
      if (midRates) {
        const offered = computeModOrderOffered(state, item, midRates.offerChance);
        updated = {
          ...updated,
          offered,
          pitch: resolveModOrderPitch(item, offered, deps.shopIdx)
        };
        changed = true;
      }
      return updated;
    });
    return changed ? next : baseOpts;
  }

  function findBoostedBaseOrderOption(state, itemId, qty, baseOpts, deps = {}) {
    if (!Array.isArray(baseOpts) || !state || !state.content || !state.content.items || !state.run || !state.run.nhanVat) {
      return null;
    }
    const item = state.content.items.get(itemId);
    const nhanVat = state.run.nhanVat;
    const maxBac = getMaxProfessionBac(nhanVat);
    if (maxBac < 3) return null;

    const origOpt = baseOpts.find(o => o && o.itemId === itemId);
    if (!origOpt) return null;

    const boostedMaxQty = getBoostedMaterialMaxQty(item, nhanVat);
    const midRates = getMidGradeMaterialRates(item, maxBac);
    const origMaxQty = Number(origOpt.maxQty) || 1;
    const finalMaxQty = boostedMaxQty !== null && boostedMaxQty > origMaxQty ? boostedMaxQty : origMaxQty;

    // Nguyên liệu Địa/Thiên (P4-P5) luôn đi qua mod từ bậc Tông để đồng bộ tỉ lệ offer/find mới ở mọi số lượng
    if (midRates) {
      const offered = computeModOrderOffered(state, item, midRates.offerChance);
      return {
        ...origOpt,
        maxQty: finalMaxQty,
        offered,
        pitch: resolveModOrderPitch(item, offered, deps.shopIdx)
      };
    }

    if (boostedMaxQty !== null && boostedMaxQty > origMaxQty) {
      if (Number.isInteger(qty) && qty >= 1 && qty <= origMaxQty) return null;
      return { ...origOpt, maxQty: boostedMaxQty };
    }
    return null;
  }

  function mergeShopOrderOptions(state, baseOpts, deps = {}) {
    const safeBase = Array.isArray(baseOpts) ? baseOpts : [];
    const boostedBase = applyMaterialQtyBoostToBaseOptions(state, safeBase, deps);
    const extra = buildModShopOrderOptions(state, safeBase, deps);
    return extra.length > 0 ? [...boostedBase, ...extra] : boostedBase;
  }

  function getMaterialTierConfig(grade, maxBac) {
    const byGrade = SHOP_ORDER_MATERIAL_CONFIG[grade];
    if (!byGrade) return null;
    if (grade === 6) {
      if (maxBac >= 4) return byGrade.thanh;
      if (maxBac >= 3) return byGrade.ton;
      return null;
    }
    if (grade === 7) {
      return maxBac >= 4 ? byGrade.thanh : null;
    }
    return null;
  }

  function isLongevityOrderMaterial(item) {
    if (!item || typeof item !== "object" || !ORDER_UNLOCK_MATERIAL_KINDS.includes(item.loai)) {
      return false;
    }
    return Array.isArray(item.dung) && item.dung.some(d => d && typeof d === "object" && Number(d.tho_nguyen) > 0);
  }

  function resolveModMaterialConfig(item, grade, maxBac, shopIdx) {
    const baseCfg = getMaterialConfigFromShopConstants(shopIdx, grade, getMaterialTierConfig(grade, maxBac));
    if (!baseCfg) return null;
    if (!isLongevityOrderMaterial(item)) return baseCfg;

    const factor = SHOP_ORDER_LONGEVITY_CONFIG.probFactorPerStep;
    const longevityMarkup = SHOP_ORDER_LONGEVITY_CONFIG.markupByGrade[grade] || baseCfg.markup;
    return {
      offerChance: Number((baseCfg.offerChance * factor).toFixed(4)),
      findChance: Number((baseCfg.findChance * factor).toFixed(4)),
      maxQty: SHOP_ORDER_LONGEVITY_CONFIG.maxQty,
      wait: baseCfg.wait,
      markup: longevityMarkup
    };
  }

  function getMaterialConfigFromShopConstants(shopIdx, grade, tierCfg) {
    if (!tierCfg) return null;
    const arrMarkup = shopIdx && Array.isArray(shopIdx.ORDER_MARKUP_BY_GRADE) ? shopIdx.ORDER_MARKUP_BY_GRADE : null;
    const arrWait = shopIdx && Array.isArray(shopIdx.ORDER_WAIT_BY_GRADE) ? shopIdx.ORDER_WAIT_BY_GRADE : null;
    const markup = Number(tierCfg.markup) > 0
      ? Number(tierCfg.markup)
      : (Number(arrMarkup && arrMarkup[grade - 1]) > 0 ? Number(arrMarkup[grade - 1]) : 1);
    const wait = Number(arrWait && arrWait[grade - 1]) > 0 ? Number(arrWait[grade - 1]) : tierCfg.wait;
    return {
      offerChance: tierCfg.offerChance,
      findChance: tierCfg.findChance,
      maxQty: tierCfg.maxQty,
      wait,
      markup
    };
  }

  function extractShopZoneAndAlignmentContext(state, baseOpts, contentItems) {
    const active = state && state.run && state.run.active;
    const slot = active && active.slot;
    let worldInfo = null;
    if (slot && state && state.world && typeof state.world.info === "function") {
      try {
        worldInfo = state.world.info(slot);
      } catch {}
    }

    const allowedKinds = new Set();
    let maxBaseCanhGioi = -1;
    let hasMaInBase = false;
    let hasChinhInBase = false;

    if (Array.isArray(baseOpts)) {
      for (const opt of baseOpts) {
        if (!opt || !opt.itemId) continue;
        const item = contentItems && typeof contentItems.get === "function" ? contentItems.get(opt.itemId) : null;
        if (!item) continue;
        if (item.loai) allowedKinds.add(item.loai);
        const cg = Number(item.canh_gioi);
        if (Number.isFinite(cg) && cg > maxBaseCanhGioi) maxBaseCanhGioi = cg;
        if (Array.isArray(item.tag)) {
          if (item.tag.includes("ma")) hasMaInBase = true;
          if (item.tag.includes("chinh")) hasChinhInBase = true;
        }
      }
    }

    let zoneRealm = null;
    const noiChonSlot = slot && state && state.run && state.run.noiChon && state.run.noiChon[slot];
    if (worldInfo && Number.isFinite(Number(worldInfo.canh_gioi))) {
      zoneRealm = Number(worldInfo.canh_gioi);
    } else if (noiChonSlot && Number.isFinite(Number(noiChonSlot.canh_gioi))) {
      zoneRealm = Number(noiChonSlot.canh_gioi);
    } else if (maxBaseCanhGioi >= 4) {
      const nvRealm = Number(state && state.run && state.run.nhanVat && state.run.nhanVat.canhGioi) || 0;
      zoneRealm = Math.max(maxBaseCanhGioi - 1, nvRealm >= 4 ? 4 : 3);
    } else if (maxBaseCanhGioi >= 0) {
      zoneRealm = Math.max(0, maxBaseCanhGioi - 1);
    }

    const phe = worldInfo && worldInfo.phe ? String(worldInfo.phe) : "";
    return { allowedKinds, zoneRealm, phe, hasMaInBase, hasChinhInBase };
  }

  function itemMatchesZoneAndAlignment(item, ctx) {
    if (!item) return false;
    if (ctx.allowedKinds.size > 0 && !ctx.allowedKinds.has(item.loai)) return false;

    if (ctx.zoneRealm !== null && item.canh_gioi !== undefined && item.canh_gioi !== null) {
      if (Number(item.canh_gioi) > ctx.zoneRealm + 1) return false;
    }

    if (Array.isArray(item.tag)) {
      if (item.tag.includes("ma") && ctx.phe && ctx.phe !== "ma" && !ctx.hasMaInBase) {
        return false;
      }
      if (item.tag.includes("chinh") && ctx.phe === "ma" && !ctx.hasChinhInBase) {
        return false;
      }
    }
    return true;
  }

  function resolveModRecipeConfig(item, grade, nhanVat, donPhuongRepo, shopIdx) {
    if (!item || item.loai !== "don_phuong" || !item.day || !donPhuongRepo || typeof donPhuongRepo.get !== "function") {
      return null;
    }
    const dp = donPhuongRepo.get(item.day);
    const ngheId = dp && dp.nghe;
    if (!ngheId || !ORDER_PROFESSION_IDS.includes(ngheId)) return null;

    const bac = getProfessionOrderBac(nhanVat, ngheId);
    const byGrade = SHOP_ORDER_RECIPE_CONFIG[grade];
    if (!byGrade) return null;

    let tierCfg = null;
    if (grade === 6) {
      if (bac >= 4) tierCfg = byGrade.thanh;
      else if (bac >= 3) tierCfg = byGrade.ton;
    } else if (grade === 7) {
      if (bac >= 4) tierCfg = byGrade.thanh;
    }
    return getMaterialConfigFromShopConstants(shopIdx, grade, tierCfg);
  }

  function computeModOrderUnitPrice(item, markup, discountPct) {
    const basePrice = Number(item && item.gia) || 0;
    const disc = Math.max(0, Math.min(90, Number(discountPct) || 0));
    return Math.max(1, Math.round(basePrice * (1 - disc / 100) * markup));
  }

  function computeModOrderWait(item, baseWait, shopIdx) {
    const farMult = shopIdx && Number(shopIdx.ORDER_WAIT_FAR) > 0 ? Number(shopIdx.ORDER_WAIT_FAR) : 1.5;
    const rawWait = baseWait * (item && item.dot_pha ? farMult : 1);
    return Math.round(rawWait * 100) / 100;
  }

  function getOrderOfferResetYears(itemOrGrade) {
    const grade = typeof itemOrGrade === "number" ? Math.floor(itemOrGrade) : getItemGrade(itemOrGrade);
    return SHOP_ORDER_OFFER_RESET_YEARS[grade] || 1;
  }

  function computeModOrderOffered(state, item, offerChance) {
    if (offerChance >= 1) return true;
    const run = state && state.run;
    const active = run && run.active;
    const resetYears = getOrderOfferResetYears(item);
    const cycle = Math.floor((Number(run && run.nam) || 0) / resetYears);
    const seedKey = `${run && run.seed}|${active && active.id}|${active && active.slot}|tu_nghe_moi_hang|${item.id}|r${resetYears}|${cycle}`;
    return seededOrderUnitFloat(seedKey) < offerChance;
  }

  function computeModOrderFound(state, item, findChance, shopIdx) {
    const btMult = shopIdx && Number(shopIdx.ORDER_FIND_BREAKTHROUGH) > 0 ? Number(shopIdx.ORDER_FIND_BREAKTHROUGH) : 0.8;
    const finalChance = Math.min(1, findChance * (item && item.dot_pha ? btMult : 1));
    const run = state && state.run;
    const active = run && run.active;
    const seedKey = `${run && run.seed}|${active && active.id}|${active && active.slot}|tu_nghe_dat_hang|${item.id}|${run && run.nam}`;
    return seededOrderUnitFloat(seedKey) < finalChance;
  }

  function resolveModOrderPitch(item, offered, shopIdx) {
    if (shopIdx && typeof shopIdx.orderPitch === "function") {
      try {
        const text = shopIdx.orderPitch(item, offered);
        if (typeof text === "string" && text.length > 0) return text;
      } catch {}
    }
    return offered
      ? 'Chủ tiệm gật đầu: "Món này có đường tìm, đạo hữu cứ đặt cọc."'
      : 'Chủ tiệm lắc đầu: "Năm nay tiệm chưa tìm được mối hàng này."';
  }

  function resolveShopOrderContext(state, shopIdx, viewRes) {
    const orderInfo = viewRes && viewRes.order;
    const patronInfo = viewRes && viewRes.patron;
    const active = state && state.run && state.run.active;

    let depositRate = 0.3;
    if (orderInfo && Number.isFinite(Number(orderInfo.depositPct))) {
      depositRate = Number(orderInfo.depositPct) / 100;
    } else if (shopIdx && typeof shopIdx.orderDepositRate === "function" && active) {
      try {
        const r = Number(shopIdx.orderDepositRate(state, active.slot, active.id));
        if (Number.isFinite(r) && r >= 0) depositRate = r;
      } catch {}
    }

    const maxOrders = (orderInfo && Number(orderInfo.maxOrders) > 0)
      ? Number(orderInfo.maxOrders)
      : (shopIdx && Number(shopIdx.MAX_ORDERS) > 0 ? Number(shopIdx.MAX_ORDERS) : 3);
    const discountPct = patronInfo && Number.isFinite(Number(patronInfo.discountPct))
      ? Number(patronInfo.discountPct)
      : 0;
    const allowed = orderInfo ? Boolean(orderInfo.allowed) : true;
    const reason = orderInfo && orderInfo.reason ? orderInfo.reason : "Cửa hàng này hiện chưa cho đặt hàng.";

    return { allowed, reason, depositRate, maxOrders, discountPct };
  }

  /**
   * Tạo danh sách tùy chọn đặt hàng Phẩm 6–7 mở rộng (nguyên liệu mở chung theo maxBac, bí phương mở riêng từng nghề).
   */
  function buildModShopOrderOptions(state, baseOpts = [], deps = {}) {
    if (!state || !state.run || !state.run.active || !state.run.nhanVat || !state.content || !state.content.items) {
      return [];
    }
    const shopIdx = deps.shopIdx || null;
    const orderCtx = resolveShopOrderContext(state, shopIdx, deps.viewRes);
    if (!orderCtx.allowed) return [];

    const contentItems = state.content.items;
    const donPhuongRepo = state.content.donPhuong || null;
    const nhanVat = state.run.nhanVat;
    const maxBac = getMaxProfessionBac(nhanVat);
    const maxMatGrade = getMaxUnlockedOrderMaterialGrade(nhanVat);
    const zoneCtx = extractShopZoneAndAlignmentContext(state, baseOpts, contentItems);

    const existingIds = new Set(Array.isArray(baseOpts) ? baseOpts.map(o => o && o.itemId).filter(Boolean) : []);
    const learned = new Set(Array.isArray(nhanVat.donPhuong) ? nhanVat.donPhuong : []);

    const entries = [];
    const allItems = typeof contentItems.values === "function" ? [...contentItems.values()] : [];
    for (const item of allItems) {
      if (!isShopOrderModEligibleItem(item) || existingIds.has(item.id)) continue;
      const grade = getItemGrade(item);

      let cfg = null;
      if (item.loai === "don_phuong") {
        if (!item.day || learned.has(item.day) || learned.has(item.id)) continue;
        if (!itemMatchesZoneAndAlignment(item, zoneCtx)) continue;
        cfg = resolveModRecipeConfig(item, grade, nhanVat, donPhuongRepo, shopIdx);
      } else if (ORDER_UNLOCK_MATERIAL_KINDS.includes(item.loai)) {
        if (grade > maxMatGrade) continue;
        if (!itemMatchesZoneAndAlignment(item, zoneCtx)) continue;
        cfg = resolveModMaterialConfig(item, grade, maxBac, shopIdx);
      }

      if (!cfg) continue;
      const offered = computeModOrderOffered(state, item, cfg.offerChance);
      const price = computeModOrderUnitPrice(item, cfg.markup, orderCtx.discountPct);
      const deposit = Math.round(price * orderCtx.depositRate);
      const wait = computeModOrderWait(item, cfg.wait, shopIdx);
      const pitch = resolveModOrderPitch(item, offered, shopIdx);

      entries.push({
        item,
        grade,
        cfg,
        option: {
          itemId: item.id,
          price,
          deposit,
          maxQty: cfg.maxQty,
          wait,
          offered,
          pitch
        }
      });
    }

    entries.sort((a, b) => a.grade - b.grade || String(a.item.ten || a.item.id).localeCompare(String(b.item.ten || b.item.id), "vi"));
    return entries.map(e => e.option);
  }

  /**
   * Thực thi đặt hàng cho vật phẩm Phẩm 6–7 do mod mở khóa.
   * Trả về chuỗi thông báo lỗi nếu không hợp lệ, hoặc undefined nếu thành công (khớp quy ước Oq của game).
   */
  function placeModShopOrder(state, itemId, qty = 1, deps = {}) {
    if (!state || !state.run || !state.run.active || !state.run.nhanVat || !state.content || !state.content.items) {
      return "Không có cửa hàng đang mở";
    }
    const shopIdx = deps.shopIdx || null;
    const policyMod = deps.policyMod || null;
    const orderCtx = resolveShopOrderContext(state, shopIdx, deps.viewRes);
    if (!orderCtx.allowed) return orderCtx.reason;

    const item = state.content.items.get(itemId);
    if (!item) return "Tiệm không nhận đặt món này.";

    const matched = deps.matchedOption || buildModShopOrderOptions(state, deps.baseOpts || [], deps).find(o => o.itemId === itemId);
    if (!matched) return "Tiệm không nhận đặt món này.";
    if (!matched.offered) return "Năm nay tiệm chưa có mối nhận món này.";

    const run = state.run;
    const active = run.active;
    const orders = Array.isArray(run.orders) ? run.orders : [];
    if (orders.length >= orderCtx.maxOrders) {
      return `Đã có ${orderCtx.maxOrders} đơn đang chờ.`;
    }
    if (orders.some(o => o && o.slot === active.slot && o.encId === active.id && o.itemId === itemId)) {
      return "Món này đã đặt ở đây rồi.";
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > matched.maxQty) {
      return `Món này mỗi đơn đặt tối đa ${matched.maxQty}.`;
    }

    const totalCost = matched.price * qty;
    const deposit = Math.round(totalCost * orderCtx.depositRate);
    const nhanVat = run.nhanVat;
    if ((Number(nhanVat.linhThach) || 0) < deposit) {
      return `cần ${deposit} linh thạch tiền cọc`;
    }

    const grade = getItemGrade(item);
    const maxBac = getMaxProfessionBac(nhanVat);
    let findChance = 0.65;
    if (grade >= 1 && grade <= 5) {
      const midRates = getMidGradeMaterialRates(item, maxBac);
      if (midRates) {
        findChance = midRates.findChance;
      } else {
        const baseFindArr = shopIdx && Array.isArray(shopIdx.ORDER_FIND_BY_GRADE) ? shopIdx.ORDER_FIND_BY_GRADE : [1, 1, 1, 0.9, 0.75];
        findChance = Number(baseFindArr[grade - 1]) > 0 ? Number(baseFindArr[grade - 1]) : 0.75;
      }
    } else {
      const cfg = item.loai === "don_phuong"
        ? resolveModRecipeConfig(item, grade, nhanVat, state.content.donPhuong, shopIdx)
        : resolveModMaterialConfig(item, grade, maxBac, shopIdx);
      if (cfg) findChance = cfg.findChance;
    }
    const found = computeModOrderFound(state, item, findChance, shopIdx);

    nhanVat.linhThach = (Number(nhanVat.linhThach) || 0) - deposit;
    if (!Array.isArray(run.orders)) run.orders = [];
    run.orders.push({
      slot: active.slot,
      encId: active.id,
      itemId,
      ...(qty > 1 ? { qty } : {}),
      deposit,
      rest: totalCost - deposit,
      readyYear: (Number(run.nam) || 0) + matched.wait,
      found
    });

    const itemName = item.ten || itemId;
    const qtySuffix = qty > 1 ? ` ×${qty}` : "";
    const choiceText = `Đặt hàng ${itemName}${qtySuffix}`;
    if (Array.isArray(state.transcript)) {
      state.transcript.push({ kind: "choice", text: choiceText });
    }
    if (Array.isArray(run.log)) {
      if (matched.pitch) {
        run.log.push({ nam: run.nam, text: matched.pitch });
      }
      run.log.push({
        nam: run.nam,
        text: `Đặt ${itemName}${qtySuffix}: cọc ${deposit} linh thạch, khoảng ${matched.wait} năm nữa tới lấy.`
      });
    }

    if (policyMod) {
      if (typeof policyMod.tradeLedger === "function") {
        try {
          const ledger = policyMod.tradeLedger(state);
          if (ledger && typeof ledger === "object") {
            ledger.spent = (Number(ledger.spent) || 0) + deposit;
          }
        } catch {}
      }
      if (typeof policyMod.notePatron === "function") {
        try {
          policyMod.notePatron(state, deposit);
        } catch {}
      }
    }

    return undefined;
  }

  /**
   * Gắn hook mở rộng shopOrderOptions & shopOrder lên core encounter/shop/index và tt.game.
   */
  function hookShopOrder(tt) {
    const globalTt = typeof window !== "undefined" && window.tuTien ? window.tuTien : null;
    const coreHolders = [];
    if (tt && tt.core) coreHolders.push(tt.core);
    if (globalTt && globalTt.core && !coreHolders.includes(globalTt.core)) coreHolders.push(globalTt.core);

    for (const core of coreHolders) {
      if (!core || typeof core !== "object") continue;
      const shopIdx = core["encounter/shop/index"];
      if (!shopIdx || typeof shopIdx !== "object" || shopIdx._tuNgheShopOrderHooked) continue;

      const policyMod = core["encounter/shop/policy"] || null;
      const origCoreOptions = typeof shopIdx.shopOrderOptions === "function" ? shopIdx.shopOrderOptions.bind(shopIdx) : null;
      const origCoreOrder = typeof shopIdx.shopOrder === "function" ? shopIdx.shopOrder.bind(shopIdx) : null;
      const origCoreView = typeof shopIdx.viewShop === "function" ? shopIdx.viewShop.bind(shopIdx) : null;

      const overrides = {};
      if (origCoreOptions) {
        overrides.shopOrderOptions = function(state) {
          const baseOpts = origCoreOptions(state) || [];
          let viewRes = null;
          if (origCoreView) {
            try { viewRes = origCoreView(state); } catch {}
          }
          return mergeShopOrderOptions(state, baseOpts, { shopIdx, policyMod, viewRes });
        };
      }
      if (origCoreOrder) {
        overrides.shopOrder = function(state, itemId, qty = 1) {
          const item = state && state.content && state.content.items && typeof state.content.items.get === "function"
            ? state.content.items.get(itemId)
            : null;
          const baseOpts = origCoreOptions ? (origCoreOptions(state) || []) : [];
          let viewRes = null;
          if (origCoreView) {
            try { viewRes = origCoreView(state); } catch {}
          }
          const boostedBaseOpt = findBoostedBaseOrderOption(state, itemId, qty, baseOpts, { shopIdx });
          if (isShopOrderModEligibleItem(item) || boostedBaseOpt) {
            return placeModShopOrder(state, itemId, qty, {
              shopIdx,
              policyMod,
              viewRes,
              baseOpts,
              matchedOption: boostedBaseOpt || undefined
            });
          }
          return origCoreOrder(state, itemId, qty);
        };
      }

      if (Object.keys(overrides).length > 0) {
        installCoreModuleProxy(core, "encounter/shop/index", "_tuNgheShopOrderHooked", overrides);
      }
    }

    const gameHolders = [];
    if (tt && tt.game && typeof tt.game === "object") gameHolders.push({ host: tt, game: tt.game });
    if (globalTt && globalTt.game && typeof globalTt.game === "object" && !gameHolders.some(h => h.game === globalTt.game)) {
      gameHolders.push({ host: globalTt, game: globalTt.game });
    }

    for (const { host, game } of gameHolders) {
      if (game._tuNgheShopOrderGameHooked || Object.isFrozen(game)) continue;
      game._tuNgheShopOrderGameHooked = true;

      const getCore = () => (host && host.core) || (tt && tt.core) || (globalTt && globalTt.core) || null;
      const runWithFullState = fn => {
        if (typeof game.read === "function") return game.read(fn);
        if (typeof game.state === "function") return fn(game.state());
        if (typeof host.state === "function") return fn(host.state());
        return undefined;
      };
      const resolveItemById = itemId => {
        const directRepo = (game.env && game.env.content && game.env.content.items) ||
          (host && host.content && host.content.items) ||
          (globalTt && globalTt.content && globalTt.content.items);
        if (directRepo && typeof directRepo.get === "function") {
          return directRepo.get(itemId);
        }
        return runWithFullState(st => st && st.content && st.content.items && st.content.items.get ? st.content.items.get(itemId) : null);
      };

      const origGameOrderOptions = typeof game.shopOrderOptions === "function" ? game.shopOrderOptions.bind(game) : null;
      const origGameShopOrder = typeof game.shopOrder === "function" ? game.shopOrder.bind(game) : null;
      const origGameShopView = typeof game.shopView === "function" ? game.shopView.bind(game) : null;

      if (origGameOrderOptions) {
        game.shopOrderOptions = function() {
          const baseOpts = origGameOrderOptions() || [];
          const core = getCore();
          const shopIdx = core && core["encounter/shop/index"];
          const policyMod = core && core["encounter/shop/policy"];
          let viewRes = null;
          if (origGameShopView) {
            try { viewRes = origGameShopView(); } catch {}
          }
          let merged = baseOpts;
          runWithFullState(fullState => {
            if (!fullState) return;
            merged = mergeShopOrderOptions(fullState, baseOpts, { shopIdx, policyMod, viewRes });
          });
          return merged;
        };
      }

      if (origGameShopOrder) {
        game.shopOrder = function(itemId, qty = 1) {
          const core = getCore();
          const shopIdx = core && core["encounter/shop/index"];
          const policyMod = core && core["encounter/shop/policy"];
          const item = resolveItemById(itemId);
          const baseOpts = origGameOrderOptions ? (origGameOrderOptions() || []) : [];
          let handleInMod = isShopOrderModEligibleItem(item);
          let boostedBaseOpt = null;
          if (!handleInMod) {
            runWithFullState(fullState => {
              boostedBaseOpt = findBoostedBaseOrderOption(fullState, itemId, qty, baseOpts, { shopIdx });
              if (boostedBaseOpt) handleInMod = true;
            });
          }
          if (!handleInMod) {
            return origGameShopOrder(itemId, qty);
          }

          let viewRes = null;
          if (origGameShopView) {
            try { viewRes = origGameShopView(); } catch {}
          }

          const execOrder = fullState => {
            const matchedOption = boostedBaseOpt || findBoostedBaseOrderOption(fullState, itemId, qty, baseOpts, { shopIdx }) || undefined;
            return placeModShopOrder(fullState, itemId, qty, {
              shopIdx,
              policyMod,
              viewRes,
              baseOpts,
              matchedOption
            });
          };

          if (typeof game.actKinhMach === "function") {
            return game.actKinhMach(execOrder);
          }
          let result;
          if (typeof game.dev === "function") {
            game.dev(fullState => {
              result = execOrder(fullState);
            });
            return result;
          }
          return runWithFullState(execOrder);
        };
      }
    }
  }
  // ===== src/features/van-yeu-lau/catalog.js =====
// [Tính năng] Cấu hình 5 lầu Vạn Yêu Lâu, lọc nguyên liệu, tính giá Yêu Đan và xoay vòng danh mục hàng theo năm.
// Cung cấp: VAN_YEU_LAU_FLOORS, VAN_YEU_LAU_PRICE_MULT, VAN_YEU_LAU_POOL_LIMITS, getVanYeuLauFloorConfig, getVanYeuLauFloorCycle, isVanYeuLauYeuDanItem, isVanYeuLauEligibleItem, computeVanYeuLauUnitPrice, getVanYeuLauItemMaxStock, selectVanYeuLauAnnualPool
// Phụ thuộc: seededOrderUnitFloat, getItemGrade, isTinhPhamOrderExcluded, isLongevityOrderMaterial (features/shop-order/index.js)

  const VAN_YEU_LAU_FLOORS = Object.freeze({
    1: Object.freeze({ floor: 1, label: "Lầu 1", yeuDanId: "item.yeu_dan_1", grades: Object.freeze([2, 3]), maxStock: 8, priceMult: 1, resetYears: 1 }),
    2: Object.freeze({ floor: 2, label: "Lầu 2", yeuDanId: "item.yeu_dan_2", grades: Object.freeze([4]), maxStock: 6, priceMult: 1, resetYears: 1 }),
    3: Object.freeze({ floor: 3, label: "Lầu 3", yeuDanId: "item.yeu_dan_3", grades: Object.freeze([5]), maxStock: 4, priceMult: 2, resetYears: 3 }),
    4: Object.freeze({ floor: 4, label: "Lầu 4", yeuDanId: "item.yeu_dan_4", grades: Object.freeze([6]), maxStock: 2, priceMult: 3, resetYears: 5 }),
    5: Object.freeze({ floor: 5, label: "Lầu 5", yeuDanId: "item.yeu_dan_5", grades: Object.freeze([7]), maxStock: 1, priceMult: 5, resetYears: 10 })
  });

  const VAN_YEU_LAU_PRICE_MULT = Object.freeze({
    yeu_tai: 1.0,
    linh_duoc: 1.2,
    longevity: 2.5
  });

  const VAN_YEU_LAU_POOL_LIMITS = Object.freeze({
    yeuTai: 6,
    linhDuoc: 4,
    maxLongevityPerYear: 1,
    longevityChanceByFloor: Object.freeze({ 1: 0.25, 2: 0.25, 3: 0.25, 4: 0.20, 5: 0.15 })
  });

  /**
   * Trả về cấu hình lầu (1..5) hoặc null nếu không hợp lệ.
   */
  function getVanYeuLauFloorConfig(floor) {
    const num = Number(floor);
    if (!Number.isInteger(num)) return null;
    return VAN_YEU_LAU_FLOORS[num] || null;
  }

  /**
   * Trả về chỉ số chu kỳ reset (dựa trên `resetYears` của lầu) ứng với `yearInt`.
   */
  function getVanYeuLauFloorCycle(yearInt, floor) {
    const cfg = getVanYeuLauFloorConfig(floor);
    const resetYears = Math.max(1, Number(cfg && cfg.resetYears) || 1);
    const y = Math.floor(Number(yearInt) || 0);
    return Math.floor(y / resetYears);
  }

  /**
   * Nhận diện vật phẩm Yêu Đan để loại trừ khỏi danh mục hàng bán.
   */
  function isVanYeuLauYeuDanItem(item) {
    if (!item || typeof item !== "object") return false;
    return typeof item.id === "string" && /^item\.yeu_dan_\d+$/i.test(item.id);
  }

  /**
   * Kiểm tra vật phẩm có đủ điều kiện bày bán ở Lầu `floor` không.
   */
      const LINH_NGU_FISH_IDS = new Set([
    "item.ngan_tuyen_ngu", "item.truc_diep_ngu", "item.hoang_ne_thu",
    "item.tien_thoa_ngu", "item.bat_tu_niem", "item.bang_tam_ngu",
    "item.bich_huyet_ngu", "item.loi_van_thien", "item.thien_tri_ngu"
  ]);

  function isLinhNguFish(it) {
    if (!it || typeof it !== "object") return false;
    if (LINH_NGU_FISH_IDS.has(it.id)) return true;
    const tags = Array.isArray(it.tag) ? it.tag : (typeof it.tag === "string" ? it.tag.split("|") : []);
    return tags.some(t => /^ca_(ho|song|dam|hiem)$/.test(String(t).trim()));
  }

  function isVanYeuLauEligibleItem(item, floor) {
    const cfg = getVanYeuLauFloorConfig(floor);

    if (!cfg || !item || typeof item !== "object") return false;
    if (item.loai !== "yeu_tai" && item.loai !== "linh_duoc") return false;
    if (isLinhNguFish(item)) return false;
    if (isVanYeuLauYeuDanItem(item)) return false;
    if (isTinhPhamOrderExcluded(item)) return false;
    if (!(Number(item.gia) > 0)) return false;
    const grade = getItemGrade(item);
    return cfg.grades.includes(grade);
  }

  function resolveVanYeuLauFloorPriceMult(yeuDanItem, floor = null) {
    const explicitCfg = floor !== null && floor !== undefined ? getVanYeuLauFloorConfig(floor) : null;
    if (explicitCfg && Number.isFinite(explicitCfg.priceMult)) return explicitCfg.priceMult;
    const danId = yeuDanItem && yeuDanItem.id;
    if (danId) {
      for (const cfg of Object.values(VAN_YEU_LAU_FLOORS)) {
        if (cfg.yeuDanId === danId && Number.isFinite(cfg.priceMult)) {
          return cfg.priceMult;
        }
      }
    }
    return 1;
  }

  /**
   * Tính đơn giá theo số viên Yêu Đan của lầu tương ứng (nhân hệ số tăng giá theo lầu).
   */
  function computeVanYeuLauUnitPrice(item, yeuDanItem, floor = null) {
    const itemPrice = Number(item && item.gia) || 0;
    const danPrice = Math.max(1, Number(yeuDanItem && yeuDanItem.gia) || 1);
    let mult = VAN_YEU_LAU_PRICE_MULT.yeu_tai;
    if (item && item.loai === "linh_duoc") {
      mult = isLongevityOrderMaterial(item)
        ? VAN_YEU_LAU_PRICE_MULT.longevity
        : VAN_YEU_LAU_PRICE_MULT.linh_duoc;
    }
    const floorMult = resolveVanYeuLauFloorPriceMult(yeuDanItem, floor);
    return Math.max(1, Math.round((itemPrice * mult * floorMult) / danPrice));
  }

  /**
   * Hạn mức tồn kho tối đa mỗi năm cho một món trên Lầu `floor`.
   */
  function getVanYeuLauItemMaxStock(item, floor) {
    const cfg = getVanYeuLauFloorConfig(floor);
    if (!cfg) return 0;
    if (isLongevityOrderMaterial(item)) return 1;
    return cfg.maxStock;
  }

  /**
   * Chọn ổn định danh mục hàng xoay vòng trong năm từ `itemsRepo`.
   */
  function selectVanYeuLauAnnualPool(itemsRepo, floor, seed, slot, yearInt) {
    const cfg = getVanYeuLauFloorConfig(floor);
    if (!cfg || !itemsRepo || typeof itemsRepo.values !== "function") return [];

    const yeuTaiRanked = [];
    const linhDuocRanked = [];
    const cycle = getVanYeuLauFloorCycle(yearInt, cfg.floor);
    const basePrefix = `${seed || 0}|tu_nghe_van_yeu_lau|${slot || ""}|lau${cfg.floor}|c${cycle}`;

    for (const item of itemsRepo.values()) {
      if (!isVanYeuLauEligibleItem(item, cfg.floor)) continue;
      const score = seededOrderUnitFloat(`${basePrefix}|${item.id}`);
      const entry = { item, score };
      if (item.loai === "yeu_tai") {
        yeuTaiRanked.push(entry);
      } else {
        linhDuocRanked.push(entry);
      }
    }

    const byRank = (a, b) => (a.score - b.score) || String(a.item.id).localeCompare(String(b.item.id));
    yeuTaiRanked.sort(byRank);
    linhDuocRanked.sort(byRank);

    const pickedYeuTai = yeuTaiRanked
      .slice(0, VAN_YEU_LAU_POOL_LIMITS.yeuTai)
      .map(e => e.item);

    const pickedLinhDuoc = [];
    const longevityChance = VAN_YEU_LAU_POOL_LIMITS.longevityChanceByFloor[cfg.floor] ?? 0.20;
    const allowLongevityThisYear = seededOrderUnitFloat(`${basePrefix}|longevity_gate`) < longevityChance;
    let longevityCount = 0;
    for (const entry of linhDuocRanked) {
      if (pickedLinhDuoc.length >= VAN_YEU_LAU_POOL_LIMITS.linhDuoc) break;
      const isLongevity = isLongevityOrderMaterial(entry.item);
      if (isLongevity && (!allowLongevityThisYear || longevityCount >= VAN_YEU_LAU_POOL_LIMITS.maxLongevityPerYear)) {
        continue;
      }
      if (isLongevity) longevityCount++;
      pickedLinhDuoc.push(entry.item);
    }

    return [...pickedYeuTai, ...pickedLinhDuoc];
  }
  // ===== src/features/van-yeu-lau/shop.js =====
// [Tính năng] Quản lý tồn kho theo chu kỳ lầu, dựng shopView, shopBuyQuote và thực thi mua bằng Yêu Đan cho Vạn Yêu Lâu.
// Cung cấp: ensureVanYeuLauState, getVanYeuLauRemainingStock, buildVanYeuLauOffers, buildVanYeuLauShopView, quoteVanYeuLauBuy, executeVanYeuLauBuy
// Phụ thuộc: getVanYeuLauFloorConfig, getVanYeuLauFloorCycle, computeVanYeuLauUnitPrice, getVanYeuLauItemMaxStock, selectVanYeuLauAnnualPool (features/van-yeu-lau/catalog.js), getItemGrade (features/shop-order/index.js)

  function getVanYeuLauYearInt(run) {
    return Math.floor(Number(run && run.nam) || 0);
  }

  function getVanYeuLauSlot(state, active) {
    const run = state && state.run;
    return (active && active.slot) || (run && run.viTri) || "slot.kinh_do";
  }

  function makeVanYeuLauBoughtKey(slot, floor, itemId) {
    return `${slot || ""}|${floor}|${itemId}`;
  }

  /**
   * Khởi tạo hoặc reset dữ liệu mua theo chu kỳ từng lầu trên `state.run.tuNgheVanYeuLau` (plain object an toàn structuredClone).
   */
  function ensureVanYeuLauState(run, floor = null) {
    if (!run || typeof run !== "object") {
      return floor ? { cycle: 0, bought: {} } : { floors: {} };
    }
    const yearInt = getVanYeuLauYearInt(run);
    let cur = run.tuNgheVanYeuLau;
    if (!cur || typeof cur !== "object" || !cur.floors || typeof cur.floors !== "object") {
      const migratedFloors = {};
      if (cur && typeof cur === "object" && cur.bought && typeof cur.bought === "object") {
        const legacyYear = Math.floor(Number(cur.nam) || 0);
        for (const [k, qty] of Object.entries(cur.bought)) {
          const parts = k.split("|");
          const fNum = Number(parts[1]);
          if (!Number.isInteger(fNum)) continue;
          const legacyCycle = getVanYeuLauFloorCycle(legacyYear, fNum);
          const nowCycle = getVanYeuLauFloorCycle(yearInt, fNum);
          if (legacyCycle !== nowCycle) continue;
          const fKey = String(fNum);
          if (!migratedFloors[fKey]) migratedFloors[fKey] = { cycle: nowCycle, bought: {} };
          migratedFloors[fKey].bought[k] = qty;
        }
      }
      cur = { floors: migratedFloors };
      run.tuNgheVanYeuLau = cur;
    }

    if (floor === null || floor === undefined) {
      return cur;
    }

    const cfg = getVanYeuLauFloorConfig(floor);
    const floorNum = cfg ? cfg.floor : Math.floor(Number(floor) || 1);
    const floorKey = String(floorNum);
    const cycle = getVanYeuLauFloorCycle(yearInt, floorNum);
    const entry = cur.floors[floorKey];
    if (!entry || typeof entry !== "object" || entry.cycle !== cycle || !entry.bought || typeof entry.bought !== "object") {
      cur.floors[floorKey] = { cycle, bought: {} };
    }
    return cur.floors[floorKey];
  }

  /**
   * Trả về số lượng còn lại có thể mua trong chu kỳ hiện tại của `itemId` tại Lầu `floor`.
   */
  function getVanYeuLauRemainingStock(run, slot, floor, itemId, maxStock) {
    const yearInt = getVanYeuLauYearInt(run);
    const cfg = getVanYeuLauFloorConfig(floor);
    const floorNum = cfg ? cfg.floor : Math.floor(Number(floor) || 1);
    const cycle = getVanYeuLauFloorCycle(yearInt, floorNum);
    const tracker = run && run.tuNgheVanYeuLau;
    const key = makeVanYeuLauBoughtKey(slot, floorNum, itemId);
    let bought = 0;

    if (tracker && typeof tracker === "object") {
      const floorEntry = tracker.floors && typeof tracker.floors === "object" ? tracker.floors[String(floorNum)] : null;
      if (floorEntry && typeof floorEntry === "object" && floorEntry.cycle === cycle && floorEntry.bought) {
        bought = Math.max(0, Math.floor(Number(floorEntry.bought[key]) || 0));
      } else if (!tracker.floors && tracker.bought && typeof tracker.bought === "object") {
        const legacyCycle = getVanYeuLauFloorCycle(tracker.nam, floorNum);
        if (legacyCycle === cycle) {
          bought = Math.max(0, Math.floor(Number(tracker.bought[key]) || 0));
        }
      }
    }
    return Math.max(0, Math.floor(Number(maxStock) || 0) - bought);
  }

  function buildVanYeuLauOffers(state, floor) {
    const cfg = getVanYeuLauFloorConfig(floor);
    if (!cfg || !state || !state.run || !state.content || !state.content.items) return [];

    const run = state.run;
    const nhanVat = run.nhanVat || {};
    const tuiDo = (nhanVat.tuiDo && typeof nhanVat.tuiDo === "object") ? nhanVat.tuiDo : {};
    const itemsRepo = state.content.items;
    const yeuDanItem = typeof itemsRepo.get === "function" ? itemsRepo.get(cfg.yeuDanId) : null;
    if (!yeuDanItem) return [];

    const slot = getVanYeuLauSlot(state, run.active);
    const yearInt = getVanYeuLauYearInt(run);
    const pool = selectVanYeuLauAnnualPool(itemsRepo, cfg.floor, run.seed, slot, yearInt);

    const wallet = Math.max(0, Math.floor(Number(tuiDo[cfg.yeuDanId]) || 0));

    return pool.map((item, index) => {
      const unitPrice = computeVanYeuLauUnitPrice(item, yeuDanItem, cfg.floor);
      const maxStock = getVanYeuLauItemMaxStock(item, cfg.floor);
      const stock = getVanYeuLauRemainingStock(run, slot, cfg.floor, item.id, maxStock);
      const maxQty = Math.min(stock, Math.floor(wallet / unitPrice));
      const grade = getItemGrade(item);
      return {
        index,
        itemId: item.id,
        perBuy: 1,
        unitPrice,
        currency: "linh_thach",
        maxQty,
        label: `Đổi ${item.ten || item.id}`,
        rare: grade >= 6,
        owned: Math.max(0, Math.floor(Number(tuiDo[item.id]) || 0)),
        stock,
        maxStock,
        shelf: false,
        reserve: false,
        fake: false,
        treasure: false,
        trend: null,
        trendPct: 0
      };
    });
  }

  function resolveVanYeuLauPlaceName(state, slot, deps) {
    if (deps && typeof deps.placeName === "string" && deps.placeName) return deps.placeName;
    if (state && state.world && typeof state.world.info === "function") {
      try {
        const info = state.world.info(slot);
        if (info && info.ten) return info.ten;
      } catch {}
    }
    return "Kinh thành";
  }

  /**
   * Dựng payload tương thích `shopView()` của `.ui-trade` cho Vạn Yêu Lâu Lầu `floor`.
   */
  function buildVanYeuLauShopView(state, floor, deps = {}) {
    const cfg = getVanYeuLauFloorConfig(floor);
    if (!cfg || !state || !state.run || !state.run.nhanVat || !state.content || !state.content.items) return null;

    const run = state.run;
    const nhanVat = run.nhanVat;
    const tuiDo = (nhanVat.tuiDo && typeof nhanVat.tuiDo === "object") ? nhanVat.tuiDo : {};
    const itemsRepo = state.content.items;
    const yeuDanItem = typeof itemsRepo.get === "function" ? itemsRepo.get(cfg.yeuDanId) : null;
    const yeuDanTen = (yeuDanItem && yeuDanItem.ten) || cfg.yeuDanId;
    const slot = getVanYeuLauSlot(state, run.active);
    const offers = buildVanYeuLauOffers(state, cfg.floor);
    const resetYears = Math.max(1, Number(cfg.resetYears) || 1);
    const yearInt = getVanYeuLauYearInt(run);
    const cycle = getVanYeuLauFloorCycle(yearInt, cfg.floor);
    const yearsLeft = Math.max(1, (cycle + 1) * resetYears - yearInt);
    const resetDesc = resetYears === 1
      ? "Hàng hóa luân chuyển mỗi năm, hết năm đổi mối mới."
      : `Hàng hóa luân chuyển ${resetYears} năm một lần (còn ${yearsLeft} năm đổi mới).`;

    return {
      encounterId: `ev.tu_nghe_van_yeu_lau_${cfg.floor}`,
      title: `Vạn Yêu Lâu · ${cfg.label}`,
      place: resolveVanYeuLauPlaceName(state, slot, deps),
      intro: `Dùng ${yeuDanTen} để đổi yêu tài và linh dược tại ${cfg.label}. ${resetDesc}`,
      keeper: undefined,
      wallet: Math.max(0, Math.floor(Number(tuiDo[cfg.yeuDanId]) || 0)),
      currency: "linh_thach",
      patron: undefined,
      order: { allowed: false, depositPct: 0, maxOrders: 0, total: 0, entries: [] },
      lookup: null,
      offering: undefined,
      hasOffers: true,
      offers,
      sells: [],
      glut: undefined,
      deals: [],
      actions: [],
      buyKind: "van_yeu_lau",
      offTradeRate: 1,
      specialtyNames: [],
      buys: null,
      feed: []
    };
  }

  function findVanYeuLauOffer(offers, itemIdOrIndex) {
    if (!Array.isArray(offers)) return null;
    if (typeof itemIdOrIndex === "number" && Number.isInteger(itemIdOrIndex)) {
      return offers.find(o => o && o.index === itemIdOrIndex) || null;
    }
    if (typeof itemIdOrIndex === "string" && /^\d+$/.test(itemIdOrIndex)) {
      const idx = Number(itemIdOrIndex);
      return offers.find(o => o && o.index === idx) || null;
    }
    if (!itemIdOrIndex) return null;
    return offers.find(o => o && o.itemId === itemIdOrIndex) || null;
  }

  function quoteVanYeuLauBuy(state, floor, itemIdOrIndex, qty = 1) {
    const cfg = getVanYeuLauFloorConfig(floor);
    if (!cfg || itemIdOrIndex === null || itemIdOrIndex === undefined || itemIdOrIndex === "") return 0;
    const count = Math.floor(Number(qty) || 0);
    if (count < 1) return 0;
    const offers = buildVanYeuLauOffers(state, cfg.floor);
    const offer = findVanYeuLauOffer(offers, itemIdOrIndex);
    if (!offer) return 0;
    return offer.unitPrice * count;
  }

  function hasItemInXepTui(nhanVat, itemId) {
    if (!Array.isArray(nhanVat.xepTui)) return false;
    return nhanVat.xepTui.some(slotVal => (
      typeof slotVal === "string"
        ? slotVal === itemId
        : Boolean(slotVal && (slotVal.id === itemId || slotVal.item === itemId))
    ));
  }

  function clearItemFromXepTui(nhanVat, itemId) {
    if (!Array.isArray(nhanVat.xepTui)) return;
    for (let i = 0; i < nhanVat.xepTui.length; i++) {
      const slotVal = nhanVat.xepTui[i];
      const matches = typeof slotVal === "string"
        ? slotVal === itemId
        : Boolean(slotVal && (slotVal.id === itemId || slotVal.item === itemId));
      if (matches) nhanVat.xepTui[i] = null;
    }
  }

  function addItemToXepTui(nhanVat, itemId) {
    if (!Array.isArray(nhanVat.xepTui)) nhanVat.xepTui = [];
    if (hasItemInXepTui(nhanVat, itemId)) return;
    const emptyIdx = nhanVat.xepTui.indexOf(null);
    if (emptyIdx !== -1) {
      nhanVat.xepTui[emptyIdx] = itemId;
    } else {
      nhanVat.xepTui.push(itemId);
    }
  }

  function hasBagSpaceForVanYeuLau(state, nhanVat, itemId, tuiDoMod, isFreeingDanSlot = false) {
    const tuiDo = (nhanVat.tuiDo && typeof nhanVat.tuiDo === "object") ? nhanVat.tuiDo : {};
    if ((Number(tuiDo[itemId]) || 0) > 0) return true;
    if (isFreeingDanSlot) return true;
    if (tuiDoMod && typeof tuiDoMod === "object") {
      if (typeof tuiDoMod.conCho === "function") {
        try {
          return Boolean(tuiDoMod.conCho(nhanVat, state && state.content, itemId));
        } catch {}
      }
      if (typeof tuiDoMod.sucChua === "function" && Array.isArray(nhanVat.xepTui)) {
        try {
          const cap = Number(tuiDoMod.sucChua(nhanVat, state && state.content));
          if (Number.isFinite(cap) && cap > 0) {
            return nhanVat.xepTui.filter(Boolean).length < cap;
          }
        } catch {}
      }
    }
    if (Number.isFinite(Number(nhanVat.sucChua)) && Number(nhanVat.sucChua) > 0 && Array.isArray(nhanVat.xepTui)) {
      return nhanVat.xepTui.filter(Boolean).length < Number(nhanVat.sucChua);
    }
    return true;
  }

  /**
   * Thực thi đổi vật phẩm tại Lầu `floor`. Trả về `undefined` nếu thành công, hoặc chuỗi thông báo lỗi.
   */
  function executeVanYeuLauBuy(state, floor, itemIdOrIndex, qty = 1, deps = {}) {
    const cfg = getVanYeuLauFloorConfig(floor);
    if (!cfg || !state || !state.run || !state.run.nhanVat || !state.content || !state.content.items) {
      return "Vạn Yêu Lâu hiện không mở.";
    }
    if (!Number.isInteger(qty) || qty < 1) {
      return "Số lượng không hợp lệ.";
    }

    const offers = buildVanYeuLauOffers(state, cfg.floor);
    const offer = findVanYeuLauOffer(offers, itemIdOrIndex);
    const periodLabel = (cfg.resetYears || 1) > 1 ? "đợt này" : "năm nay";
    if (!offer) {
      return `Lầu này ${periodLabel} không bày món này.`;
    }
    const itemId = offer.itemId;
    if (offer.stock <= 0) {
      return `Món này ${periodLabel} đã hết hàng.`;
    }
    if (qty > offer.stock) {
      return `Món này ${periodLabel} chỉ còn ${offer.stock}.`;
    }

    const run = state.run;
    const nhanVat = run.nhanVat;
    if (!nhanVat.tuiDo || typeof nhanVat.tuiDo !== "object") nhanVat.tuiDo = {};
    const itemsRepo = state.content.items;
    const yeuDanItem = typeof itemsRepo.get === "function" ? itemsRepo.get(cfg.yeuDanId) : null;
    const yeuDanTen = (yeuDanItem && yeuDanItem.ten) || cfg.yeuDanId;
    const totalCost = offer.unitPrice * qty;
    const ownedDan = Math.max(0, Math.floor(Number(nhanVat.tuiDo[cfg.yeuDanId]) || 0));

    if (ownedDan < totalCost) {
      return `Cần ${totalCost} ${yeuDanTen}.`;
    }

    const tuiDoMod = deps && deps.tuiDoMod ? deps.tuiDoMod : null;
    const isFreeingDanSlot = ownedDan === totalCost && hasItemInXepTui(nhanVat, cfg.yeuDanId);
    if (!hasBagSpaceForVanYeuLau(state, nhanVat, itemId, tuiDoMod, isFreeingDanSlot)) {
      return "Túi đồ đã đầy, không đủ chỗ chứa.";
    }

    let transferredViaCore = false;
    if (tuiDoMod && typeof tuiDoMod.layKhoiTui === "function" && typeof tuiDoMod.nhanVaoTui === "function") {
      const tryCoreTransfer = target => {
        const beforeDan = Number(nhanVat.tuiDo[cfg.yeuDanId]) || 0;
        const beforeItem = Number(nhanVat.tuiDo[itemId]) || 0;
        tuiDoMod.layKhoiTui(target, cfg.yeuDanId, totalCost);
        const midDan = Number(nhanVat.tuiDo[cfg.yeuDanId]) || 0;
        if (midDan !== beforeDan - totalCost) return false;
        if (midDan <= 0) {
          delete nhanVat.tuiDo[cfg.yeuDanId];
          clearItemFromXepTui(nhanVat, cfg.yeuDanId);
        }
        tuiDoMod.nhanVaoTui(target, itemId, qty);
        const afterItem = Number(nhanVat.tuiDo[itemId]) || 0;
        return afterItem === beforeItem + qty;
      };
      try {
        transferredViaCore = tryCoreTransfer(state) || tryCoreTransfer(nhanVat);
      } catch {}
    }

    if (!transferredViaCore) {
      const currentDan = Math.max(0, Math.floor(Number(nhanVat.tuiDo[cfg.yeuDanId]) || 0));
      if (currentDan === ownedDan) {
        const nextDan = currentDan - totalCost;
        if (nextDan <= 0) {
          delete nhanVat.tuiDo[cfg.yeuDanId];
          clearItemFromXepTui(nhanVat, cfg.yeuDanId);
        } else {
          nhanVat.tuiDo[cfg.yeuDanId] = nextDan;
        }
      }
      if ((Number(nhanVat.tuiDo[itemId]) || 0) === 0 || !hasItemInXepTui(nhanVat, itemId)) {
        nhanVat.tuiDo[itemId] = Math.max(0, Math.floor(Number(nhanVat.tuiDo[itemId]) || 0)) + qty;
        addItemToXepTui(nhanVat, itemId);
      }
    }

    const slot = getVanYeuLauSlot(state, run.active);
    const floorTracker = ensureVanYeuLauState(run, cfg.floor);
    const key = makeVanYeuLauBoughtKey(slot, cfg.floor, itemId);
    floorTracker.bought[key] = Math.max(0, Math.floor(Number(floorTracker.bought[key]) || 0)) + qty;

    const boughtItem = typeof itemsRepo.get === "function" ? itemsRepo.get(itemId) : null;
    const boughtName = (boughtItem && boughtItem.ten) || itemId;
    if (Array.isArray(run.log)) {
      run.log.push({
        nam: run.nam,
        text: `Đổi ${totalCost} ${yeuDanTen} lấy ${boughtName}${qty > 1 ? ` ×${qty}` : ""} tại Vạn Yêu Lâu (${cfg.label}).`
      });
    }

    return undefined;
  }
  // ===== src/features/van-yeu-lau/kinh-thanh-hubs.js =====
// [Tính năng] Gom nhóm các hoạt động Mua bán tại Kinh Thành thành 3 mục hub lựa chọn gọn gàng.
// Cung cấp: KINH_THANH_MUA_BAN_HUBS, getKinhThanhHubConfig, resolveKinhThanhHubSubItems, buildKinhThanhHubEncounterDefs, buildKinhThanhHubEncounterView, groupKinhThanhMuaBanActivities
// Phụ thuộc: VAN_YEU_LAU_ENCOUNTER_ID, VAN_YEU_LAU_FLOOR_ENCOUNTER_PREFIX (features/van-yeu-lau/hooks.js - dùng chuỗi ID trực tiếp để không phụ thuộc thứ tự)

  const KINH_THANH_MUA_BAN_HUBS = Object.freeze([
    Object.freeze({
      id: "ev.tu_nghe_hub_cho_thuong_hoi",
      ten: "Chợ & Thương hội",
      intro: "Khu chợ chính và các thương hội lớn tại kinh thành.",
      matchIds: Object.freeze([
        "ev.phuong_thi_cho_tu_si",
        "ev.tu_nghe_van_yeu_lau",
        "ev.van_bao_phan_hoi_ngoai",
        "ev.dau_gia_lau"
      ]),
      matchNames: Object.freeze([
        "phường thị tu sĩ",
        "vạn yêu lâu",
        "phân hội vạn bảo",
        "đấu giá lâu"
      ])
    }),
    Object.freeze({
      id: "ev.tu_nghe_hub_pho_nghe_tang_thu",
      ten: "Phố nghề & Tàng thư",
      intro: "Dãy phố chuyên môn về khôi lỗi, cơ quan, văn phòng và điển tịch.",
      matchIds: Object.freeze([
        "ev.kl_sap_tho_khoi",
        "ev.kl_lau_co_quan",
        "ev.hieu_van_phong",
        "ev.hoc_duong_tang_thu"
      ]),
      matchNames: Object.freeze([
        "sạp thợ khôi",
        "lầu cơ quan",
        "hiệu văn phòng",
        "thư viện"
      ])
    }),
    Object.freeze({
      id: "ev.tu_nghe_hub_phuong_ngam_giai_tri",
      ten: "Phường ngầm & Giải trí",
      intro: "Góc phố kín đáo của chợ đen, tin tức ngầm và sòng bạc.",
      matchIds: Object.freeze([
        "ev.cd_hac_thi",
        "ev.cd_an_tuc_phuong",
        "ev.song_bac_chieu_bac"
      ]),
      matchNames: Object.freeze([
        "hắc thị",
        "ẩn tức phường",
        "sòng bạc"
      ])
    })
  ]);

  function normalizeHubItemName(name) {
    return String(name || "").trim().toLowerCase();
  }

  function getKinhThanhHubConfig(hubId) {
    if (!hubId || typeof hubId !== "string") return null;
    return KINH_THANH_MUA_BAN_HUBS.find(h => h.id === hubId) || null;
  }

  function matchHubRank(hubCfg, item) {
    if (!hubCfg || !item || typeof item !== "object") return -1;
    const idIdx = hubCfg.matchIds.indexOf(item.id);
    if (idIdx !== -1) return idIdx;
    const norm = normalizeHubItemName(item.ten);
    if (!norm) return -1;
    return hubCfg.matchNames.indexOf(norm);
  }

  function isVanYeuLauManagedActivityId(id) {
    if (typeof id !== "string") return false;
    return (
      id === "ev.tu_nghe_van_yeu_lau" ||
      id.startsWith("ev.tu_nghe_van_yeu_lau_") ||
      Boolean(getKinhThanhHubConfig(id))
    );
  }

  function resolveKinhThanhHubSubItems(hubCfg, baseHoatDong) {
    if (!hubCfg) return [];
    const list = Array.isArray(baseHoatDong) ? baseHoatDong : [];
    const matched = [];
    const seenIds = new Set();

    for (const act of list) {
      if (!act || act.an || isVanYeuLauManagedActivityId(act.id)) continue;
      if (act.group && act.group !== "mua_ban") continue;
      const rank = matchHubRank(hubCfg, act);
      if (rank === -1 || seenIds.has(act.id)) continue;
      seenIds.add(act.id);
      matched.push({ id: act.id, ten: act.ten || act.id, rank });
    }

    if (hubCfg.id === "ev.tu_nghe_hub_cho_thuong_hoi" && !seenIds.has("ev.tu_nghe_van_yeu_lau")) {
      const hasAnyCho = matched.length > 0;
      if (hasAnyCho) {
        matched.push({ id: "ev.tu_nghe_van_yeu_lau", ten: "Vạn Yêu Lâu", rank: 1 });
      }
    }

    matched.sort((a, b) => a.rank - b.rank || String(a.ten).localeCompare(String(b.ten), "vi"));
    return matched.map(({ id, ten }) => ({ id, ten }));
  }

  function buildKinhThanhHubEncounterDefs() {
    return KINH_THANH_MUA_BAN_HUBS.map(hub => ({
      id: hub.id,
      ten: hub.ten,
      kind: "su_kien",
      tien_ich: false,
      weight: 0,
      text: hub.intro,
      choices: [],
      scenes: {
        start: {
          text: hub.intro,
          choices: []
        }
      }
    }));
  }

  function buildKinhThanhHubEncounterView(active) {
    if (!active || typeof active !== "object") return null;
    const hubCfg = getKinhThanhHubConfig(active.id);
    if (!hubCfg) return null;

    const subItems = Array.isArray(active.tuNgheHubItems) ? active.tuNgheHubItems : [];
    const choices = subItems.map((item, index) => ({
      index,
      text: item.ten,
      available: true,
      vat: []
    }));
    choices.push({
      index: subItems.length,
      text: "Quay lại",
      available: true,
      vat: []
    });

    return {
      id: hubCfg.id,
      kind: "su_kien",
      ten: hubCfg.ten,
      noi: active.tuNgheHubPlace || "Kinh đô",
      text: hubCfg.intro,
      ketQua: undefined,
      waiting: undefined,
      transcript: [],
      done: false,
      choices,
      thuongTruc: undefined,
      hang: undefined,
      nguoi: {}
    };
  }

  function groupKinhThanhMuaBanActivities(baseHoatDong) {
    if (!Array.isArray(baseHoatDong)) return [];
    const cleaned = baseHoatDong.filter(a => a && !isVanYeuLauManagedActivityId(a.id));

    const hubEntries = [];
    for (const hub of KINH_THANH_MUA_BAN_HUBS) {
      const subItems = resolveKinhThanhHubSubItems(hub, cleaned);
      if (subItems.length === 0) continue;
      hubEntries.push({
        id: hub.id,
        loai: "tien_ich",
        group: "mua_ban",
        ten: hub.ten,
        an: false
      });
    }

    const unmatchedMuaBan = [];
    const result = [];
    let insertedHubs = false;

    for (const act of cleaned) {
      if (act.group !== "mua_ban") {
        result.push(act);
        continue;
      }
      if (!insertedHubs) {
        insertedHubs = true;
        result.push(...hubEntries);
      }
      const belongsToHub = KINH_THANH_MUA_BAN_HUBS.some(hub => matchHubRank(hub, act) !== -1);
      if (!belongsToHub) {
        unmatchedMuaBan.push(act);
      }
    }

    if (unmatchedMuaBan.length > 0) {
      const lastHubIdx = result.reduce((acc, item, idx) => (item && item.group === "mua_ban" ? idx : acc), -1);
      if (lastHubIdx !== -1) {
        result.splice(lastHubIdx + 1, 0, ...unmatchedMuaBan);
      } else {
        result.push(...unmatchedMuaBan);
      }
    }

    return result;
  }
  // ===== src/features/van-yeu-lau/hooks.js =====
// [Tính năng] Đăng ký encounter Vạn Yêu Lâu (menu 5 lầu + 5 cửa hàng), chèn vào Kinh Thành và hook tt.game / core.
// Cung cấp: VAN_YEU_LAU_ENCOUNTER_ID, VAN_YEU_LAU_FLOOR_ENCOUNTER_PREFIX, getActiveVanYeuLauFloor, buildVanYeuLauEncounterDefs, registerVanYeuLauEncounters, hasStrayVanYeuLauEncounters, sanitizeVanYeuLauStrayEncounters, patchKinhThanhNoiView, hookVanYeuLau
// Phụ thuộc: VAN_YEU_LAU_FLOORS, getVanYeuLauFloorConfig (features/van-yeu-lau/catalog.js), buildVanYeuLauShopView, quoteVanYeuLauBuy, executeVanYeuLauBuy (features/van-yeu-lau/shop.js), isVanYeuLauManagedActivityId, getKinhThanhHubConfig, resolveKinhThanhHubSubItems, buildKinhThanhHubEncounterDefs, buildKinhThanhHubEncounterView, groupKinhThanhMuaBanActivities (features/van-yeu-lau/kinh-thanh-hubs.js), installCoreModuleProxy (features/shop-price/shop-hook.js)

  const VAN_YEU_LAU_ENCOUNTER_ID = "ev.tu_nghe_van_yeu_lau";
  const VAN_YEU_LAU_FLOOR_ENCOUNTER_PREFIX = "ev.tu_nghe_van_yeu_lau_";

  /**
   * Trả về số lầu (1..5) nếu người chơi đang mở một lầu shop của Vạn Yêu Lâu, ngược lại trả null.
   */
  function getActiveVanYeuLauFloor(state) {
    const active = state && state.run && state.run.active;
    if (!active || typeof active !== "object") return null;
    if (active.id === VAN_YEU_LAU_ENCOUNTER_ID) return null;

    if (typeof active.id === "string" && active.id.startsWith(VAN_YEU_LAU_FLOOR_ENCOUNTER_PREFIX)) {
      const suffix = active.id.slice(VAN_YEU_LAU_FLOOR_ENCOUNTER_PREFIX.length);
      const cfg = getVanYeuLauFloorConfig(Number(suffix));
      if (cfg) return cfg.floor;
    }

    if (Number.isInteger(active.tuNgheVanYeuLauFloor)) {
      const cfg = getVanYeuLauFloorConfig(active.tuNgheVanYeuLauFloor);
      if (cfg) return cfg.floor;
    }
    return null;
  }

  /**
   * Tạo định nghĩa encounter menu 5 lầu và 5 encounter shop (`kind: "cua_hang"`).
   */
  function buildVanYeuLauEncounterDefs() {
    const menuChoices = [
      { text: "Quay lại", effects: [{ van_yeu_lau: { action: "exit" } }] }
    ];
    const shopDefs = [];
    for (let floor = 1; floor <= 5; floor++) {
      const cfg = VAN_YEU_LAU_FLOORS[floor];
      menuChoices.push({
        text: cfg.label,
        effects: [{ van_yeu_lau: { action: "floor", lau: cfg.floor } }]
      });
      shopDefs.push({
        id: `${VAN_YEU_LAU_FLOOR_ENCOUNTER_PREFIX}${cfg.floor}`,
        ten: `Vạn Yêu Lâu · ${cfg.label}`,
        kind: "cua_hang",
        giao_dien: "cua_hang",
        tien_ich: false,
        weight: 0,
        thu_mua: false,
        ke_hang: [{ loai: "yeu_tai", so: [0, 0] }],
        text: "",
        choices: [],
        scenes: { start: { text: "", choices: [] } }
      });
    }

    const introText = "Lầu cao năm tầng dựng giữa phố chợ kinh thành, chuyên thu yêu đan đổi yêu tài và linh dược cho tu sĩ luyện chế.";
    const menuDef = {
      id: VAN_YEU_LAU_ENCOUNTER_ID,
      ten: "Vạn Yêu Lâu",
      kind: "su_kien",
      tien_ich: false,
      weight: 0,
      text: introText,
      choices: menuChoices,
      scenes: {
        start: {
          text: introText,
          choices: menuChoices
        }
      }
    };
    return [menuDef, ...shopDefs];
  }

  function registerVanYeuLauEncounters(encountersRepo) {
    if (!encountersRepo || typeof encountersRepo !== "object") return 0;
    const defs = [...buildVanYeuLauEncounterDefs(), ...buildKinhThanhHubEncounterDefs()];
    let count = 0;
    for (const def of defs) {
      if (typeof encountersRepo.set === "function") {
        encountersRepo.set(def.id, def);
        count++;
      } else if (!Object.isFrozen(encountersRepo)) {
        encountersRepo[def.id] = def;
        count++;
      }
    }
    return count;
  }

  function isKinhThanhNoiView(viewRes, state) {
    if (!viewRes || typeof viewRes !== "object") return false;
    if (typeof viewRes.loai === "string") {
      return viewRes.loai === "Kinh đô" || viewRes.loai === "kinh_do";
    }
    const slot = viewRes.slot || (state && state.run && state.run.viTri);
    const noiChonRepo = state && state.content && state.content.noiChon;
    const noiSlot = slot && state && state.run && state.run.noiChon && state.run.noiChon[slot];
    const noiId = noiSlot && (noiSlot.id || noiSlot.noiId);
    if (noiId && noiChonRepo && typeof noiChonRepo.get === "function") {
      const noiDef = noiChonRepo.get(noiId);
      if (noiDef && Array.isArray(noiDef.loai) && noiDef.loai.includes("kinh_do")) return true;
      if (noiDef && noiDef.ten === "Kinh đô") return true;
    }
    return false;
  }

  const STRAY_NOI_CHON_LIST_KEYS = ["suKien", "standing", "contextual", "gan"];

  /**
   * Kiểm tra xem save cũ có bị lỡ roll encounter Vạn Yêu Lâu / Hub vào noiChon hoặc nodes không.
   */
  function hasStrayVanYeuLauEncounters(run) {
    if (!run || typeof run !== "object") return false;
    if (run.noiChon && typeof run.noiChon === "object") {
      for (const slotData of Object.values(run.noiChon)) {
        if (!slotData || typeof slotData !== "object") continue;
        for (const key of STRAY_NOI_CHON_LIST_KEYS) {
          const list = slotData[key];
          if (Array.isArray(list) && list.some(id => isVanYeuLauManagedActivityId(id))) return true;
        }
        if (slotData.standingDoneAt && typeof slotData.standingDoneAt === "object") {
          if (Object.keys(slotData.standingDoneAt).some(id => isVanYeuLauManagedActivityId(id))) return true;
        }
      }
    }
    if (run.nodes && typeof run.nodes === "object") {
      for (const node of Object.values(run.nodes)) {
        if (node && isVanYeuLauManagedActivityId(node.encounter)) return true;
      }
    }
    return false;
  }

  /**
   * Dọn sạch mọi encounter Vạn Yêu Lâu / Hub bị bản trước lỡ roll vào noiChon hoặc nodes.
   */
  function sanitizeVanYeuLauStrayEncounters(run) {
    if (!run || typeof run !== "object") return false;
    let changed = false;
    if (run.noiChon && typeof run.noiChon === "object") {
      for (const slotData of Object.values(run.noiChon)) {
        if (!slotData || typeof slotData !== "object") continue;
        for (const key of STRAY_NOI_CHON_LIST_KEYS) {
          const list = slotData[key];
          if (!Array.isArray(list)) continue;
          const filtered = list.filter(id => !isVanYeuLauManagedActivityId(id));
          if (filtered.length !== list.length) {
            slotData[key] = filtered;
            changed = true;
          }
        }
        if (slotData.standingDoneAt && typeof slotData.standingDoneAt === "object") {
          for (const key of Object.keys(slotData.standingDoneAt)) {
            if (isVanYeuLauManagedActivityId(key)) {
              delete slotData.standingDoneAt[key];
              changed = true;
            }
          }
        }
      }
    }
    if (run.nodes && typeof run.nodes === "object") {
      for (const node of Object.values(run.nodes)) {
        if (!node || !isVanYeuLauManagedActivityId(node.encounter)) continue;
        delete node.encounter;
        delete node.vars;
        delete node.hetHanNam;
        delete node.coDinh;
        changed = true;
      }
    }
    return changed;
  }

  /**
   * Lọc sạch các encounter Vạn Yêu Lâu / Hub bị rò rỉ ở mọi nơi và gom nhóm Mua bán tại Kinh Thành.
   */
  function patchKinhThanhNoiView(viewRes, state) {
    if (!viewRes || typeof viewRes !== "object" || !Array.isArray(viewRes.hoatDong)) return viewRes;
    const cleaned = viewRes.hoatDong.filter(a => a && !isVanYeuLauManagedActivityId(a.id));
    if (!isKinhThanhNoiView(viewRes, state)) {
      return cleaned.length === viewRes.hoatDong.length ? viewRes : { ...viewRes, hoatDong: cleaned };
    }
    return {
      ...viewRes,
      hoatDong: groupKinhThanhMuaBanActivities(cleaned)
    };
  }

  function openKinhThanhHubInState(state, hubId, subItems, placeName) {
    if (!state || !state.run) return;
    const prevSlot = (state.run.active && state.run.active.slot) || state.run.viTri || "slot.kinh_do";
    state.run.active = {
      id: hubId,
      slot: prevSlot,
      scene: "start",
      nodeFlags: {},
      transcript: [],
      taiNoi: true,
      tuNgheHubItems: Array.isArray(subItems) ? subItems.map(s => ({ id: s.id, ten: s.ten })) : [],
      tuNgheHubPlace: placeName || ""
    };
  }

  function openVanYeuLauMenuInState(state, returnToHubId = null, returnHubItems = null, returnHubPlace = "") {
    if (!state || !state.run) return;
    const prevActive = state.run.active;
    const prevSlot = (prevActive && prevActive.slot) || state.run.viTri || "slot.kinh_do";
    const resolvedHubId = returnToHubId !== null ? returnToHubId : (prevActive && prevActive.returnToHubId) || null;
    const resolvedHubItems = returnHubItems || (prevActive && prevActive.returnHubItems) || null;
    const resolvedHubPlace = returnHubPlace || (prevActive && prevActive.returnHubPlace) || "";
    state.run.active = {
      id: VAN_YEU_LAU_ENCOUNTER_ID,
      slot: prevSlot,
      scene: "start",
      nodeFlags: {},
      transcript: [],
      taiNoi: true,
      ...(resolvedHubId ? { returnToHubId: resolvedHubId } : {}),
      ...(resolvedHubItems ? { returnHubItems: resolvedHubItems } : {}),
      ...(resolvedHubPlace ? { returnHubPlace: resolvedHubPlace } : {})
    };
  }

  function enterVanYeuLauFloorInState(state, floor, returnToHubId = null, returnHubItems = null, returnHubPlace = "") {
    const cfg = getVanYeuLauFloorConfig(floor);
    if (!cfg || !state || !state.run) return;
    const prevActive = state.run.active;
    const prevSlot = (prevActive && prevActive.slot) || state.run.viTri || "slot.kinh_do";
    const resolvedHubId = returnToHubId !== null ? returnToHubId : (prevActive && prevActive.returnToHubId) || null;
    const resolvedHubItems = returnHubItems || (prevActive && prevActive.returnHubItems) || null;
    const resolvedHubPlace = returnHubPlace || (prevActive && prevActive.returnHubPlace) || "";
    state.run.active = {
      id: `${VAN_YEU_LAU_FLOOR_ENCOUNTER_PREFIX}${cfg.floor}`,
      slot: prevSlot,
      nodeFlags: {},
      transcript: [],
      taiNoi: true,
      tuNgheVanYeuLauFloor: cfg.floor,
      ...(resolvedHubId ? { returnToHubId: resolvedHubId } : {}),
      ...(resolvedHubItems ? { returnHubItems: resolvedHubItems } : {}),
      ...(resolvedHubPlace ? { returnHubPlace: resolvedHubPlace } : {})
    };
  }

  function exitVanYeuLauInState(state, core) {
    if (!state || !state.run) return;
    const encMod = core && core["encounter/encounter"];
    if (encMod && typeof encMod.finishEncounter === "function") {
      try { encMod.finishEncounter(state); } catch {}
    }
    state.run.active = null;
  }

  function hookVanYeuLau(tt) {
    const globalTt = typeof window !== "undefined" && window.tuTien ? window.tuTien : null;
    const coreHolders = [];
    if (tt && tt.core) coreHolders.push(tt.core);
    if (globalTt && globalTt.core && !coreHolders.includes(globalTt.core)) coreHolders.push(globalTt.core);

    for (const core of coreHolders) {
      if (!core || typeof core !== "object") continue;

      const kernelEffects = core["kernel/effects"];
      if (kernelEffects && kernelEffects.registry && typeof kernelEffects.registry.set === "function") {
        if (!kernelEffects.registry._tuNgheVanYeuLauHooked) {
          kernelEffects.registry._tuNgheVanYeuLauHooked = true;
          kernelEffects.registry.set("van_yeu_lau", function(payload, state) {
            if (!state || !state.run) return;
            const action = payload && payload.action;
            if (action === "floor") {
              enterVanYeuLauFloorInState(state, payload.lau);
            } else if (action === "exit") {
              exitVanYeuLauInState(state, core);
            } else if (action === "menu") {
              openVanYeuLauMenuInState(state);
            }
          });
        }
      }

      const shopViewMod = core["encounter/shop/view"];
      if (shopViewMod && typeof shopViewMod === "object" && !shopViewMod._tuNgheVanYeuLauViewHooked) {
        const origCoreView = typeof shopViewMod.viewShop === "function" ? shopViewMod.viewShop.bind(shopViewMod) : null;
        if (origCoreView) {
          installCoreModuleProxy(core, "encounter/shop/view", "_tuNgheVanYeuLauViewHooked", {
            viewShop(state) {
              const floor = getActiveVanYeuLauFloor(state);
              if (floor) return buildVanYeuLauShopView(state, floor);
              return origCoreView.apply(this, arguments);
            }
          });
        }
      }

      const shopTradeMod = core["encounter/shop/trade"];
      if (shopTradeMod && typeof shopTradeMod === "object" && !shopTradeMod._tuNgheVanYeuLauTradeHooked) {
        const origCoreBuyQuote = typeof shopTradeMod.shopBuyQuote === "function" ? shopTradeMod.shopBuyQuote.bind(shopTradeMod) : null;
        const origCoreBuy = typeof shopTradeMod.shopBuy === "function" ? shopTradeMod.shopBuy.bind(shopTradeMod) : null;
        const tradeOverrides = {};
        if (origCoreBuyQuote) {
          tradeOverrides.shopBuyQuote = function(state, itemId, qty) {
            const floor = getActiveVanYeuLauFloor(state);
            if (floor) return quoteVanYeuLauBuy(state, floor, itemId, qty);
            return origCoreBuyQuote.apply(this, arguments);
          };
        }
        if (origCoreBuy) {
          tradeOverrides.shopBuy = function(state, itemId, qty) {
            const floor = getActiveVanYeuLauFloor(state);
            if (floor) {
              return executeVanYeuLauBuy(state, floor, itemId, qty, { tuiDoMod: core["character/tui_do"] || null });
            }
            return origCoreBuy.apply(this, arguments);
          };
        }
        if (Object.keys(tradeOverrides).length > 0) {
          installCoreModuleProxy(core, "encounter/shop/trade", "_tuNgheVanYeuLauTradeHooked", tradeOverrides);
        }
      }
    }

    const gameHolders = [];
    if (tt && tt.game && typeof tt.game === "object") gameHolders.push({ host: tt, game: tt.game });
    if (globalTt && globalTt.game && typeof globalTt.game === "object" && !gameHolders.some(h => h.game === globalTt.game)) {
      gameHolders.push({ host: globalTt, game: globalTt.game });
    }

    for (const { host, game } of gameHolders) {
      if (game._tuNgheVanYeuLauGameHooked || Object.isFrozen(game)) continue;
      game._tuNgheVanYeuLauGameHooked = true;

      const getCore = () => (host && host.core) || (tt && tt.core) || (globalTt && globalTt.core) || null;
      const getReadState = () => {
        try {
          if (typeof game.state === "function") return game.state();
          if (typeof host.state === "function") return host.state();
        } catch {}
        return null;
      };
      const withFullState = fn => {
        if (typeof game.read === "function") return game.read(fn);
        return fn(getReadState());
      };
      const commitAction = fn => {
        if (typeof game.act === "function") {
          return game.act(st => {
            fn(st);
            return "khong_tick";
          });
        }
        if (typeof game.dev === "function") {
          return game.dev(fn);
        }
        const st = getReadState();
        if (st) return fn(st);
        return undefined;
      };

      const origNoiView = typeof game.noiView === "function" ? game.noiView.bind(game) : null;
      const origChooseActivity = typeof game.chooseActivity === "function" ? game.chooseActivity.bind(game) : null;
      const origEncounterView = typeof game.encounterView === "function" ? game.encounterView.bind(game) : null;
      const origChoose = typeof game.choose === "function" ? game.choose.bind(game) : null;
      const origShopView = typeof game.shopView === "function" ? game.shopView.bind(game) : (typeof game.viewShop === "function" ? game.viewShop.bind(game) : null);
      const origShopBuyQuote = typeof game.shopBuyQuote === "function" ? game.shopBuyQuote.bind(game) : null;
      const origShopBuy = typeof game.shopBuy === "function" ? game.shopBuy.bind(game) : null;
      const origLeaveShop = typeof game.leaveShop === "function" ? game.leaveShop.bind(game) : null;
      const origCloseEncounter = typeof game.closeEncounter === "function" ? game.closeEncounter.bind(game) : null;

      if (origNoiView) {
        game.noiView = function() {
          const baseView = origNoiView.apply(this, arguments);
          return withFullState(fullState => patchKinhThanhNoiView(baseView, fullState));
        };
      }

      if (origChooseActivity) {
        game.chooseActivity = function(actId) {
          const hubCfg = getKinhThanhHubConfig(actId);
          if (hubCfg) {
            let baseNv = null;
            if (origNoiView) {
              try { baseNv = origNoiView(); } catch {}
            }
            const subItems = resolveKinhThanhHubSubItems(hubCfg, baseNv && baseNv.hoatDong);
            const placeName = (baseNv && baseNv.ten) || "";
            return commitAction(fullState => {
              openKinhThanhHubInState(fullState, actId, subItems, placeName);
            });
          }
          if (actId === VAN_YEU_LAU_ENCOUNTER_ID) {
            return commitAction(fullState => {
              openVanYeuLauMenuInState(fullState, null);
            });
          }
          return origChooseActivity.apply(this, arguments);
        };
      }

      if (origEncounterView) {
        game.encounterView = function() {
          const customEv = withFullState(fullState => {
            const active = fullState && fullState.run && fullState.run.active;
            return buildKinhThanhHubEncounterView(active);
          });
          if (customEv) return customEv;
          return origEncounterView.apply(this, arguments);
        };
      }

      if (origChoose) {
        game.choose = function(choiceIdx) {
          const activeSnapshot = withFullState(fullState => (
            fullState && fullState.run && fullState.run.active ? { ...fullState.run.active } : null
          ));
          if (activeSnapshot && activeSnapshot.id === VAN_YEU_LAU_ENCOUNTER_ID) {
            const idx = Number(choiceIdx);
            const core = getCore();
            return commitAction(fullState => {
              if (idx === 0) {
                if (activeSnapshot.returnToHubId && getKinhThanhHubConfig(activeSnapshot.returnToHubId)) {
                  openKinhThanhHubInState(
                    fullState,
                    activeSnapshot.returnToHubId,
                    activeSnapshot.returnHubItems || [],
                    activeSnapshot.returnHubPlace || ""
                  );
                } else {
                  exitVanYeuLauInState(fullState, core);
                }
              } else if (Number.isInteger(idx) && idx >= 1 && idx <= 5) {
                enterVanYeuLauFloorInState(fullState, idx);
              }
            });
          }
          if (activeSnapshot && getKinhThanhHubConfig(activeSnapshot.id)) {
            const idx = Number(choiceIdx);
            const hubItems = Array.isArray(activeSnapshot.tuNgheHubItems) ? activeSnapshot.tuNgheHubItems : [];
            const core = getCore();
            if (idx === hubItems.length) {
              return commitAction(fullState => {
                exitVanYeuLauInState(fullState, core);
              });
            }
            if (Number.isInteger(idx) && idx >= 0 && idx < hubItems.length) {
              const target = hubItems[idx];
              if (target.id === VAN_YEU_LAU_ENCOUNTER_ID) {
                return commitAction(fullState => {
                  openVanYeuLauMenuInState(
                    fullState,
                    activeSnapshot.id,
                    hubItems,
                    activeSnapshot.tuNgheHubPlace || ""
                  );
                });
              }
              commitAction(fullState => {
                if (fullState && fullState.run) fullState.run.active = null;
              });
              if (origChooseActivity) {
                return origChooseActivity(target.id);
              }
            }
            return undefined;
          }
          return origChoose.apply(this, arguments);
        };
      }

      if (origShopView) {
        const wrappedShopView = function() {
          let customView = null;
          withFullState(fullState => {
            const floor = getActiveVanYeuLauFloor(fullState);
            if (!floor) return;
            let placeName = null;
            if (origNoiView) {
              try {
                const nv = origNoiView();
                if (nv && nv.ten) placeName = nv.ten;
              } catch {}
            }
            customView = buildVanYeuLauShopView(fullState, floor, { placeName });
          });
          if (customView) return customView;
          return origShopView.apply(this, arguments);
        };
        if (typeof game.shopView === "function") game.shopView = wrappedShopView;
        if (typeof game.viewShop === "function") game.viewShop = wrappedShopView;
      }

      if (origShopBuyQuote) {
        game.shopBuyQuote = function(itemId, qty = 1) {
          let quoted;
          let handled = false;
          withFullState(fullState => {
            const floor = getActiveVanYeuLauFloor(fullState);
            if (!floor) return;
            handled = true;
            quoted = quoteVanYeuLauBuy(fullState, floor, itemId, qty);
          });
          if (handled) return quoted;
          return origShopBuyQuote.apply(this, arguments);
        };
      }

      if (origShopBuy) {
        game.shopBuy = function(itemId, qty = 1) {
          const activeFloor = withFullState(fullState => getActiveVanYeuLauFloor(fullState));
          if (!activeFloor) {
            return origShopBuy.apply(this, arguments);
          }
          const core = getCore();
          const tuiDoMod = core && core["character/tui_do"];
          const execBuy = fullState => executeVanYeuLauBuy(fullState, activeFloor, itemId, qty, { tuiDoMod });
          if (typeof game.actKinhMach === "function") {
            return game.actKinhMach(execBuy, "buy");
          }
          return commitAction(fullState => {
            const err = execBuy(fullState);
            if (err) throw new Error(err);
          });
        };
      }

      if (origLeaveShop) {
        game.leaveShop = function() {
          const activeFloor = withFullState(fullState => getActiveVanYeuLauFloor(fullState));
          if (activeFloor) {
            return commitAction(fullState => {
              openVanYeuLauMenuInState(fullState);
            });
          }
          return origLeaveShop.apply(this, arguments);
        };
      }

      if (origCloseEncounter) {
        game.closeEncounter = function() {
          const isVanYeuLau = withFullState(fullState => {
            const active = fullState && fullState.run && fullState.run.active;
            if (!active) return false;
            return (
              active.id === VAN_YEU_LAU_ENCOUNTER_ID ||
              Boolean(getKinhThanhHubConfig(active.id)) ||
              Boolean(getActiveVanYeuLauFloor(fullState))
            );
          });
          if (isVanYeuLau) {
            const core = getCore();
            return commitAction(fullState => {
              exitVanYeuLauInState(fullState, core);
            });
          }
          return origCloseEncounter.apply(this, arguments);
        };
      }
    }
  }
  // ===== src/features/linh-dien/shapes.js =====
// [Tính năng] Hình khối 1–6 ô, xoay 4 chiều và quy tắc khai hoang mở rộng lưới 7×7 Linh Điền.
// Cung cấp: LINH_DIEN_GRID_SIZE, LINH_DIEN_INITIAL_BOUNDS, getLinhDienPlantSize, getLinhDienItemShape, normalizeLinhDienShape, rotateLinhDienShape, translateLinhDienShape, getLinhDienUnlockRing, createInitialLinhDienUnlockMap, canUnlockLinhDienCell, canPlaceOnLinhDienGrid
// Phụ thuộc: seededOrderUnitFloat, getItemGrade (features/shop-order/index.js)

  const LINH_DIEN_GRID_SIZE = 7;
  const LINH_DIEN_INITIAL_BOUNDS = Object.freeze({ minR: 2, maxR: 4, minC: 2, maxC: 4 });
  const LINH_DIEN_INITIAL_OPEN_COUNT = 9;
  const LINH_DIEN_UPGRADE_LEVELS = Object.freeze([
    Object.freeze({ level: 1, unlockGrant: 6, cost: 250 }),
    Object.freeze({ level: 2, unlockGrant: 7, cost: 500 }),
    Object.freeze({ level: 3, unlockGrant: 8, cost: 1000 }),
    Object.freeze({ level: 4, unlockGrant: 9, cost: 1600 }),
    Object.freeze({ level: 5, unlockGrant: 10, cost: 2250 })
  ]);
  const LINH_DIEN_MAX_UPGRADE_LEVEL = LINH_DIEN_UPGRADE_LEVELS.length;

  /**
   * Ánh xạ phẩm cấp dược thảo (1..7) sang số ô chiếm trên bàn cờ (1..6 ô).
   */
  function getLinhDienPlantSize(grade) {
    const g = Number(grade);
    if (!Number.isFinite(g) || g <= 2) return 1;
    if (g === 3) return 2;
    if (g === 4) return 3;
    if (g === 5) return 4;
    if (g === 6) return 5;
    return 6;
  }

  /**
   * Lấy hình khối ban đầu (chuẩn hóa về minR=0, minC=0) cho Linh dược dựa trên phẩm cấp và id.
   */
  function getLinhDienItemShape(item) {
    if (typeof getDucLinhFormationSpec === "function") {
      const formSpec = getDucLinhFormationSpec(item);
      if (formSpec && Array.isArray(formSpec.shape) && formSpec.shape.length > 0) {
        return formSpec.shape.map(([r, c]) => [r, c]);
      }
    }
    const grade = getItemGrade(item);
    const size = getLinhDienPlantSize(grade);
    if (size === 1) {
      return [[0, 0]];
    }
    if (size === 2) {
      return [[0, 0], [0, 1]];
    }
    const val = seededOrderUnitFloat((item && item.id) || "");
    if (size === 3) {
      const p4Variants = [
        [[0, 0], [0, 1], [0, 2]],
        [[0, 0], [1, 0], [1, 1]]
      ];
      return p4Variants[Math.min(1, Math.floor(val * 2))].map(([r, c]) => [r, c]);
    }
    if (size === 4) {
      const p5Variants = [
        [[0, 0], [0, 1], [1, 0], [1, 1]],
        [[0, 0], [1, 0], [2, 0], [2, 1]],
        [[0, 0], [0, 1], [0, 2], [1, 1]]
      ];
      return p5Variants[Math.min(2, Math.floor(val * 3))].map(([r, c]) => [r, c]);
    }
    if (size === 5) {
      const p6Variants = [
        [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0]],
        [[0, 0], [0, 2], [1, 0], [1, 1], [1, 2]]
      ];
      return p6Variants[Math.min(1, Math.floor(val * 2))].map(([r, c]) => [r, c]);
    }
    // size === 6: 2x3 chữ nhật
    return [
      [0, 0], [0, 1], [0, 2],
      [1, 0], [1, 1], [1, 2]
    ];
  }

  /**
   * Chuẩn hóa tọa độ hình khối sao cho minR=0, minC=0 và sắp xếp tọa độ tăng dần.
   */
  function normalizeLinhDienShape(cells) {
    if (!Array.isArray(cells) || cells.length === 0) return [];
    let minR = Infinity;
    let minC = Infinity;
    for (const [r, c] of cells) {
      if (r < minR) minR = r;
      if (c < minC) minC = c;
    }
    const normalized = cells.map(([r, c]) => [r - minR, c - minC]);
    normalized.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return normalized;
  }

  /**
   * Xoay hình khối 4 chiều (rot mod 4, quay 90 độ thuận chiều kim đồng hồ) và đưa về gốc (0,0).
   */
  function rotateLinhDienShape(cells, rot) {
    if (!Array.isArray(cells) || cells.length === 0) return [];
    const rTimes = ((Number(rot) || 0) % 4 + 4) % 4;
    let rotated = cells;
    if (rTimes === 1) {
      // Quay 90 độ: (r, c) -> (c, -r)
      rotated = cells.map(([r, c]) => [c, -r]);
    } else if (rTimes === 2) {
      // Quay 180 độ: (r, c) -> (-r, -c)
      rotated = cells.map(([r, c]) => [-r, -c]);
    } else if (rTimes === 3) {
      // Quay 270 độ: (r, c) -> (-c, r)
      rotated = cells.map(([r, c]) => [-c, r]);
    } else {
      rotated = cells.map(([r, c]) => [r, c]);
    }
    return normalizeLinhDienShape(rotated);
  }

  /**
   * Tịnh tiến các ô của hình khối tới vị trí neo (anchorR, anchorC).
   */
  function translateLinhDienShape(cells, anchorR, anchorC) {
    if (!Array.isArray(cells)) return [];
    const ar = Number(anchorR) || 0;
    const ac = Number(anchorC) || 0;
    return cells.map(([r, c]) => [r + ar, c + ac]);
  }

  /**
   * Xác định vòng khai hoang, yêu cầu cấp Động phủ và chi phí Linh thạch cho ô (r, c) trên lưới 7×7.
   * - Vòng 0 (3x3 ở tâm): 2 <= r <= 4 && 2 <= c <= 4 (9 ô, mở sẵn miễn phí)
   * - Vòng 1 (5x5): 1 <= r <= 5 && 1 <= c <= 5 ngoài vòng 0 (16 ô, cost: 50, req: 0)
   * - Vòng 2 (7x7): các ô ngoài cùng (24 ô, cost: 200, req: 1)
   */
  function getLinhDienUnlockRing(r, c) {
    const row = Number(r);
    const col = Number(c);
    if (!Number.isFinite(row) || !Number.isFinite(col) || row < 0 || row >= LINH_DIEN_GRID_SIZE || col < 0 || col >= LINH_DIEN_GRID_SIZE) {
      return { ring: -1, requiredFieldLevel: 99, cost: Infinity };
    }
    if (row >= 2 && row <= 4 && col >= 2 && col <= 4) {
      return { ring: 0, requiredFieldLevel: 0, cost: 0 };
    }
    if (row >= 1 && row <= 5 && col >= 1 && col <= 5) {
      return { ring: 1, requiredFieldLevel: 0, cost: 50 };
    }
    return { ring: 2, requiredFieldLevel: 1, cost: 200 };
  }

  /**
   * Khởi tạo ma trận boolean 7×7 biểu diễn các ô đã mở khóa (vùng 3×3 ở tâm mở sẵn).
   */
  function createInitialLinhDienUnlockMap() {
    const grid = [];
    for (let r = 0; r < LINH_DIEN_GRID_SIZE; r++) {
      const row = [];
      for (let c = 0; c < LINH_DIEN_GRID_SIZE; c++) {
        row.push(r >= 2 && r <= 4 && c >= 2 && c <= 4);
      }
      grid.push(row);
    }
    return grid;
  }

  /**
   * Lấy cấu hình nâng cấp Linh điền cho cấp mục tiêu (1..5).
   */
  function getLinhDienUpgradeSpec(targetLevel) {
    const lvl = Math.floor(Number(targetLevel) || 0);
    return LINH_DIEN_UPGRADE_LEVELS.find(item => item.level === lvl) || null;
  }

  /**
   * Tổng số lượt mở thêm tích lũy khi đạt cấp Linh điền `level` (0..5).
   */
  function getLinhDienTotalGrantedForLevel(level) {
    const lvl = Math.max(0, Math.min(LINH_DIEN_MAX_UPGRADE_LEVEL, Math.floor(Number(level) || 0)));
    let total = 0;
    for (let i = 0; i < lvl; i++) {
      total += LINH_DIEN_UPGRADE_LEVELS[i].unlockGrant;
    }
    return total;
  }

  /**
   * Đếm số ô đã khai hoang trên ma trận unlockedGrid 7×7.
   */
  function getLinhDienUnlockedCount(unlockedGrid) {
    if (!Array.isArray(unlockedGrid)) return 0;
    let count = 0;
    for (let r = 0; r < LINH_DIEN_GRID_SIZE; r++) {
      const row = unlockedGrid[r];
      if (!Array.isArray(row)) continue;
      for (let c = 0; c < LINH_DIEN_GRID_SIZE; c++) {
        if (row[c]) count++;
      }
    }
    return count;
  }

  /**
   * Suy ra cấp nâng cấp tối thiểu tương ứng với số ô đã mở sẵn (dùng cho save cũ).
   */
  function inferLinhDienUpgradeLevel(unlockedCount) {
    const extraOpened = Math.max(0, (Number(unlockedCount) || 0) - LINH_DIEN_INITIAL_OPEN_COUNT);
    for (let lvl = 0; lvl <= LINH_DIEN_MAX_UPGRADE_LEVEL; lvl++) {
      if (getLinhDienTotalGrantedForLevel(lvl) >= extraOpened) {
        return lvl;
      }
    }
    return LINH_DIEN_MAX_UPGRADE_LEVEL;
  }

  /**
   * Tính số lượt mở ô đất còn lại của một Linh điền.
   */
  function getLinhDienRemainingUnlocks(garden) {
    if (!garden) return 0;
    const unlockedCount = getLinhDienUnlockedCount(garden.unlockedGrid);
    const extraOpened = Math.max(0, unlockedCount - LINH_DIEN_INITIAL_OPEN_COUNT);
    const rawLevel = garden.upgradeLevel;
    const level = (rawLevel !== undefined && rawLevel !== null && Number.isFinite(Number(rawLevel)))
      ? Math.max(0, Math.min(LINH_DIEN_MAX_UPGRADE_LEVEL, Math.floor(Number(rawLevel))))
      : inferLinhDienUpgradeLevel(unlockedCount);
    return Math.max(0, getLinhDienTotalGrantedForLevel(level) - extraOpened);
  }

  /**
   * Kiểm tra điều kiện mở khóa một ô đất:
   * - Tọa độ hợp lệ trong 7×7
   * - Chưa được mở trước đó
   * - Tiếp giáp 4 hướng với ít nhất một ô đã mở
   * - Còn lượt mở ô đất (remainingUnlocks > 0)
   */
  function canUnlockLinhDienCell(unlockedGrid, r, c, remainingUnlocks) {
    const row = Number(r);
    const col = Number(c);
    const rem = Math.max(0, Math.floor(Number(remainingUnlocks) || 0));
    if (!Number.isFinite(row) || !Number.isFinite(col) || row < 0 || row >= LINH_DIEN_GRID_SIZE || col < 0 || col >= LINH_DIEN_GRID_SIZE) {
      return {
        ok: false,
        reason: "Tọa độ nằm ngoài phạm vi lưới Linh Điền.",
        cost: 0,
        remainingUnlocks: rem
      };
    }
    if (unlockedGrid && unlockedGrid[row] && unlockedGrid[row][col]) {
      return {
        ok: false,
        reason: "Ô đất đã được khai hoang.",
        cost: 0,
        remainingUnlocks: rem
      };
    }
    const deltas = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    let adjacentToUnlocked = false;
    if (unlockedGrid && Array.isArray(unlockedGrid)) {
      for (const [dr, dc] of deltas) {
        const nr = row + dr;
        const nc = col + dc;
        if (nr >= 0 && nr < LINH_DIEN_GRID_SIZE && nc >= 0 && nc < LINH_DIEN_GRID_SIZE) {
          if (unlockedGrid[nr] && unlockedGrid[nr][nc]) {
            adjacentToUnlocked = true;
            break;
          }
        }
      }
    }
    if (!adjacentToUnlocked) {
      return {
        ok: false,
        reason: "Ô cần mở phải tiếp giáp với ít nhất một ô đã khai hoang.",
        cost: 0,
        remainingUnlocks: rem
      };
    }
    if (rem <= 0) {
      return {
        ok: false,
        reason: "Đã hết lượt mở ô đất. Hãy nâng cấp Linh điền để nhận thêm lượt mở.",
        cost: 0,
        remainingUnlocks: 0
      };
    }
    return {
      ok: true,
      cost: 0,
      remainingUnlocks: rem
    };
  }

  /**
   * Helper kiểm tra xem ô (r, c) có đang bị chiếm dụng bởi cây hay Trận nhãn không.
   */
  function isLinhDienCellOccupied(occupiedMap, r, c) {
    if (!occupiedMap) return false;
    const key = `${r},${c}`;
    if (typeof occupiedMap.has === "function") {
      return occupiedMap.has(key);
    }
    if (Array.isArray(occupiedMap)) {
      if (Array.isArray(occupiedMap[r])) {
        return Boolean(occupiedMap[r][c]);
      }
      return occupiedMap.some(item => Array.isArray(item) && item[0] === r && item[1] === c);
    }
    if (typeof occupiedMap === "object") {
      if (occupiedMap[key]) return true;
      if (occupiedMap[r] && occupiedMap[r][c]) return true;
    }
    return false;
  }

  /**
   * Kiểm tra điều kiện đặt một hình khối lên lưới:
   * - Danh sách ô hợp lệ, không rỗng
   * - Tất cả các ô nằm trong lưới 6×6
   * - Tất cả các ô đã được khai hoang
   * - Không trùng với ô đã bị chiếm dụng
   * - Không có ô trùng lặp trong chính hình khối
   */
  function canPlaceOnLinhDienGrid(unlockedGrid, occupiedMap, cells) {
    if (!Array.isArray(cells) || cells.length === 0) {
      return { ok: false, reason: "Hình khối không có ô nào để đặt." };
    }
    const seen = new Set();
    for (const [r, c] of cells) {
      const row = Number(r);
      const col = Number(c);
      if (!Number.isFinite(row) || !Number.isFinite(col) || row < 0 || row >= LINH_DIEN_GRID_SIZE || col < 0 || col >= LINH_DIEN_GRID_SIZE) {
        return { ok: false, reason: "Hình khối vượt ra ngoài lưới Linh Điền." };
      }
      if (!unlockedGrid || !unlockedGrid[row] || !unlockedGrid[row][col]) {
        return { ok: false, reason: "Ô đất chưa được khai hoang." };
      }
      if (isLinhDienCellOccupied(occupiedMap, row, col)) {
        return { ok: false, reason: "Ô đất đã có cây hoặc Trận nhãn chiếm dụng." };
      }
      const key = `${row},${col}`;
      if (seen.has(key)) {
        return { ok: false, reason: "Hình khối có ô tọa độ trùng lặp." };
      }
      seen.add(key);
    }
    return { ok: true };
  }
  // ===== src/features/linh-dien/synergy.js =====
// [Tính năng] Sinh khắc Ngũ hành kề cạnh và vùng buff Trận nhãn dục_linh trên bàn cờ Linh Điền.
// Cung cấp: LINH_DIEN_SINH_FALLBACK, LINH_DIEN_KHAC_FALLBACK, DUC_LINH_FORMATION_CONFIG, getDucLinhFormationSpec, getLinhDienPlantElements, getDucLinhAuraCells, resolveSinhKhacMaps, computePlantAdjacencyForGarden, computeGardenMetrics, getDongPhuGrowthBonus
// Phụ thuộc: LINH_DIEN_GRID_SIZE, getLinhDienItemShape, rotateLinhDienShape, translateLinhDienShape (features/linh-dien/shapes.js)

  const LINH_DIEN_SINH_FALLBACK = Object.freeze({
    moc: "hoa",
    hoa: "tho",
    tho: "kim",
    kim: "thuy",
    thuy: "moc"
  });

  const LINH_DIEN_KHAC_FALLBACK = Object.freeze({
    kim: "moc",
    moc: "tho",
    tho: "thuy",
    thuy: "hoa",
    hoa: "kim"
  });

  const DUC_LINH_FORMATION_CONFIG = Object.freeze({
    "item.tran_ban_thanh_moc_duc_linh": Object.freeze({
      size: 1,
      shape: Object.freeze([[0, 0]]),
      rangeMode: "cross",
      speedNormal: 0.30,
      speedTinhPham: 0.45,
      mutNormal: 0.05,
      mutTinhPham: 0.12,
      maxYieldBonusOnTinhPhamMut: 0
    }),
    "item.tran_ban_xuan_phong_hoa_vu": Object.freeze({
      size: 1,
      shape: Object.freeze([[0, 0]]),
      rangeMode: "chebyshev1",
      speedNormal: 0.40,
      speedTinhPham: 0.60,
      mutNormal: 0.10,
      mutTinhPham: 0.20,
      maxYieldBonusOnTinhPhamMut: 0
    }),
    "item.tran_ban_van_moc_hoi_xuan": Object.freeze({
      size: 4,
      shape: Object.freeze([
        [0, 0], [0, 1],
        [1, 0], [1, 1]
      ]),
      rangeMode: "chebyshev1",
      speedNormal: 0.55,
      speedTinhPham: 0.80,
      mutNormal: 0.18,
      mutTinhPham: 0.30,
      maxYieldBonusOnTinhPhamMut: 1
    })
  });

  /**
   * Lấy cấu hình Trận nhãn duc_linh (hỗ trợ cả bản gốc và bản _tinh_pham).
   */
  function getDucLinhFormationSpec(itemOrId) {
    if (!itemOrId) return null;
    const rawId = typeof itemOrId === "string" ? itemOrId : String(itemOrId.id || itemOrId.itemId || "");
    if (!rawId) return null;
    const isTinhPham =
      (typeof itemOrId === "object" && (itemOrId.tinhPham === true || itemOrId.pham_chat === "tinh_pham")) ||
      rawId.endsWith("_tinh_pham");
    const baseId = rawId.replace(/_tinh_pham$/, "");
    let conf = DUC_LINH_FORMATION_CONFIG[baseId];
    if (!conf && baseId.startsWith("item.tran_") && !baseId.startsWith("item.tran_ban_")) {
      conf = DUC_LINH_FORMATION_CONFIG["item.tran_ban_" + baseId.slice("item.tran_".length)];
    }
    if (!conf) return null;
    const speedBonus = isTinhPham ? conf.speedTinhPham : conf.speedNormal;
    const mutBonus = isTinhPham ? conf.mutTinhPham : conf.mutNormal;
    const maxYieldBonus = isTinhPham ? (conf.maxYieldBonusOnTinhPhamMut || 0) : 0;
    return {
      ...conf,
      id: rawId,
      baseId,
      key: baseId.replace(/^item\.(?:tran_ban_|tran_)/, ""),
      isTinhPham,
      speedBonus,
      mutBonus,
      maxYieldBonus
    };
  }

  /**
   * Tính các ô (0..5, 0..5) nằm trong vùng tỏa buff của một Trận nhãn, không chứa ô do chính Trận nhãn chiếm.
   */
  function getDucLinhAuraCells(formationPlacement) {
    if (!formationPlacement) return [];
    let cells = Array.isArray(formationPlacement.cells) ? formationPlacement.cells : null;
    const spec = getDucLinhFormationSpec(formationPlacement.itemId || formationPlacement);
    if (!spec) return [];
    if ((!cells || cells.length === 0) && formationPlacement.anchorR != null && formationPlacement.anchorC != null) {
      if (typeof translateLinhDienShape === "function") {
        cells = translateLinhDienShape(spec.shape, formationPlacement.anchorR, formationPlacement.anchorC);
      }
    }
    if (!Array.isArray(cells) || cells.length === 0) return [];

    const ownKeys = new Set(cells.map(([r, c]) => `${r},${c}`));
    const auraMap = new Map();
    const rangeMode = spec.rangeMode;

    for (let i = 0; i < cells.length; i++) {
      const [r, c] = cells[i];
      if (rangeMode === "cross") {
        const offsets = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (let k = 0; k < offsets.length; k++) {
          const nr = r + offsets[k][0];
          const nc = c + offsets[k][1];
          if (nr >= 0 && nr < LINH_DIEN_GRID_SIZE && nc >= 0 && nc < LINH_DIEN_GRID_SIZE) {
            const key = `${nr},${nc}`;
            if (!ownKeys.has(key)) {
              auraMap.set(key, [nr, nc]);
            }
          }
        }
      } else {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < LINH_DIEN_GRID_SIZE && nc >= 0 && nc < LINH_DIEN_GRID_SIZE) {
              const key = `${nr},${nc}`;
              if (!ownKeys.has(key)) {
                auraMap.set(key, [nr, nc]);
              }
            }
          }
        }
      }
    }

    return Array.from(auraMap.values());
  }

  function isValidSinhMap(m) {
    return Boolean(
      m &&
      m.moc === "hoa" &&
      m.hoa === "tho" &&
      m.tho === "kim" &&
      m.kim === "thuy" &&
      m.thuy === "moc"
    );
  }

  function isValidKhacMap(m) {
    return Boolean(
      m &&
      m.kim === "moc" &&
      m.moc === "tho" &&
      m.tho === "thuy" &&
      m.thuy === "hoa" &&
      m.hoa === "kim"
    );
  }

  /**
   * Lấy bảng Sinh và Khắc ngũ hành từ tt.core["character/kinh_mach"] với kiểm tra chuẩn Ngũ hành và fallback an toàn.
   */
  function resolveSinhKhacMaps(tt) {
    const km = tt && tt.core && tt.core["character/kinh_mach"];
    return {
      SINH: (km && isValidSinhMap(km.SINH)) ? km.SINH : LINH_DIEN_SINH_FALLBACK,
      KHAC: (km && isValidKhacMap(km.KHAC)) ? km.KHAC : LINH_DIEN_KHAC_FALLBACK
    };
  }

  function resolveLinhDienItem(itemId, itemsRepo, tt) {
    if (!itemId) return null;
    if (itemsRepo instanceof Map) {
      const it = itemsRepo.get(itemId);
      if (it) return it;
    } else if (itemsRepo && typeof itemsRepo === "object" && itemsRepo[itemId]) {
      return itemsRepo[itemId];
    }
    if (tt && tt.content && tt.content.items && tt.content.items[itemId]) {
      return tt.content.items[itemId];
    }
    return null;
  }

  function getLinhDienPlantCells(plant, itemsRepo, tt) {
    if (!plant) return [];
    if (Array.isArray(plant.cells) && plant.cells.length > 0) {
      return plant.cells;
    }
    if (plant.anchorR != null && plant.anchorC != null) {
      const item = resolveLinhDienItem(plant.itemId, itemsRepo, tt);
      const baseShape = typeof getLinhDienItemShape === "function" ? getLinhDienItemShape(item) : [[0, 0]];
      const rot = Number(plant.rot) || 0;
      const rotated = typeof rotateLinhDienShape === "function" ? rotateLinhDienShape(baseShape, rot) : baseShape;
      return typeof translateLinhDienShape === "function" ? translateLinhDienShape(rotated, plant.anchorR, plant.anchorC) : rotated;
    }
    return [];
  }

  const LINH_DIEN_ELEMENT_EQUIV = Object.freeze({
    bang: "thuy",
    am: "thuy",
    loi: "moc",
    phong: "moc",
    quang: "hoa"
  });

  function normalizeLinhDienElementToFive(he) {
    if (!he) return null;
    const key = String(he).toLowerCase();
    return LINH_DIEN_ELEMENT_EQUIV[key] || key;
  }

  /**
   * Chia đều danh sách ô của cây theo các hệ trong mảng `heArr`, giữ đúng vị trí hệ khi xoay `rot` (0..3).
   * Nếu số ô lẻ và cây có >= 2 hệ, ưu tiên số ô nhiều hơn cho hệ đầu (`Math.ceil(N/2)`).
   */
  function getLinhDienPlantCellElements(cells, heArr, rot, item) {
    if (!Array.isArray(cells) || cells.length === 0) return [];
    const list = Array.isArray(heArr) ? heArr.filter(Boolean) : (typeof heArr === "string" && heArr ? [heArr] : []);
    if (list.length === 0) return cells.map(() => "vo_sac");
    if (list.length === 1 || cells.length === 1) return cells.map(() => list[0]);

    const rTimes = ((Number(rot) || 0) % 4 + 4) % 4;
    if (rTimes !== 0 && item && typeof getLinhDienItemShape === "function") {
      const baseShape = getLinhDienItemShape(item);
      if (Array.isArray(baseShape) && baseShape.length === cells.length) {
        const firstCount = Math.ceil(baseShape.length / 2);
        const rotatedTagged = baseShape.map(([r, c], idx) => {
          const heVal = idx < firstCount ? list[0] : list[1];
          if (rTimes === 1) return { r: c, c: -r, he: heVal };
          if (rTimes === 2) return { r: -r, c: -c, he: heVal };
          return { r: -c, c: r, he: heVal };
        });
        let minRotR = Infinity;
        let minRotC = Infinity;
        for (const pt of rotatedTagged) {
          if (pt.r < minRotR) minRotR = pt.r;
          if (pt.c < minRotC) minRotC = pt.c;
        }
        const byRelKey = new Map();
        for (const pt of rotatedTagged) {
          byRelKey.set(`${pt.r - minRotR},${pt.c - minRotC}`, pt.he);
        }
        let minCellR = Infinity;
        let minCellC = Infinity;
        for (const [r, c] of cells) {
          if (r < minCellR) minCellR = r;
          if (c < minCellC) minCellC = c;
        }
        const mapped = cells.map(([r, c]) => byRelKey.get(`${r - minCellR},${c - minCellC}`));
        if (mapped.every(Boolean)) return mapped;
      }
    }

    const firstCount = Math.ceil(cells.length / 2);
    return cells.map((_, idx) => (idx < firstCount ? list[0] : list[1]));
  }

  function getLinhDienPlantElements(plant, item) {
    if (Array.isArray(plant?.he) && plant.he.length > 0) {
      return plant.he;
    }
    if (typeof plant?.he === "string" && plant.he.length > 0) {
      return [plant.he];
    }
    if (Array.isArray(item?.he) && item.he.length > 0) {
      return item.he;
    }
    if (typeof item?.he === "string" && item.he.length > 0) {
      return [item.he];
    }
    return [];
  }

  function areLinhDienCellSetsAdjacent(cellsA, cellsB) {
    if (!cellsA || !cellsB || cellsA.length === 0 || cellsB.length === 0) return false;
    for (let i = 0; i < cellsA.length; i++) {
      const [ra, ca] = cellsA[i];
      for (let j = 0; j < cellsB.length; j++) {
        const [rb, cb] = cellsB[j];
        if (Math.abs(ra - rb) + Math.abs(ca - cb) === 1) {
          return true;
        }
      }
    }
    return false;
  }

  /**
   * Tính quan hệ sinh khắc giữa các cây kề cạnh nhau.
   * Tính theo từng cặp thực thể (A, B) duy nhất, tối đa 1 liên kết Sinh mỗi chiều và 1 liên kết Khắc giữa cặp.
   */
  function computePlantAdjacencyForGarden(plants, itemsRepo, sinhKhacMaps, tt) {
    const maps = sinhKhacMaps || resolveSinhKhacMaps(tt);
    const SINH = maps.SINH || LINH_DIEN_SINH_FALLBACK;
    const KHAC = maps.KHAC || LINH_DIEN_KHAC_FALLBACK;
    const effectiveItems = itemsRepo || (tt && tt.content && tt.content.items) || null;

    const list = Array.isArray(plants) ? plants : [];
    const resultMap = new Map();

    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!p || !p.uid) continue;
      const entry = {
        uid: p.uid,
        sinhCount: 0,
        khacCount: 0,
        sinhLinks: [],
        khacLinks: []
      };
      resultMap.set(p.uid, entry);
      resultMap[p.uid] = entry;
    }

    const plantInfoList = [];
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!p || !p.uid) continue;
      const item = resolveLinhDienItem(p.itemId, effectiveItems, tt);
      const cells = getLinhDienPlantCells(p, effectiveItems, tt);
      const he = getLinhDienPlantElements(p, item);
      const cellHes = getLinhDienPlantCellElements(cells, he, p.rot, item);
      const normCellHes = cellHes.map(normalizeLinhDienElementToFive);
      plantInfoList.push({
        plant: p,
        item,
        cells,
        he,
        cellHes,
        normCellHes
      });
    }

    for (let i = 0; i < plantInfoList.length; i++) {
      for (let j = i + 1; j < plantInfoList.length; j++) {
        const infoA = plantInfoList[i];
        const infoB = plantInfoList[j];
        if (infoA.plant.uid === infoB.plant.uid) continue;

        const adjacentPairs = [];
        for (let ia = 0; ia < infoA.cells.length; ia++) {
          const [ra, ca] = infoA.cells[ia];
          for (let ib = 0; ib < infoB.cells.length; ib++) {
            const [rb, cb] = infoB.cells[ib];
            if (Math.abs(ra - rb) + Math.abs(ca - cb) === 1) {
              adjacentPairs.push([ia, ib]);
            }
          }
        }
        if (adjacentPairs.length === 0) {
          continue;
        }

        if (infoA.he.length === 0 || infoB.he.length === 0) continue;

        // Sinh: A -> B (chỉ xét đúng các cặp ô chạm cạnh nhau)
        let aSinhB = false;
        let matchedSinhA = null;
        let matchedSinhB = null;
        for (let k = 0; k < adjacentPairs.length; k++) {
          const [ia, ib] = adjacentPairs[k];
          const normA = infoA.normCellHes[ia];
          const normB = infoB.normCellHes[ib];
          const targetHe = normA ? SINH[normA] : null;
          if (targetHe && normB === targetHe) {
            aSinhB = true;
            matchedSinhA = infoA.cellHes[ia];
            matchedSinhB = infoB.cellHes[ib];
            break;
          }
        }
        if (aSinhB) {
          const entryB = resultMap.get(infoB.plant.uid);
          if (entryB) {
            entryB.sinhLinks.push({
              otherUid: infoA.plant.uid,
              fromUid: infoA.plant.uid,
              toUid: infoB.plant.uid,
              fromItem: infoA.plant.itemId,
              toItem: infoB.plant.itemId,
              fromHe: matchedSinhA,
              toHe: matchedSinhB
            });
            entryB.sinhCount = entryB.sinhLinks.length;
          }
        }

        // Sinh: B -> A
        let bSinhA = false;
        let matchedSinhBA = null;
        let matchedSinhBB = null;
        for (let k = 0; k < adjacentPairs.length; k++) {
          const [ia, ib] = adjacentPairs[k];
          const normA = infoA.normCellHes[ia];
          const normB = infoB.normCellHes[ib];
          const targetHe = normB ? SINH[normB] : null;
          if (targetHe && normA === targetHe) {
            bSinhA = true;
            matchedSinhBA = infoB.cellHes[ib];
            matchedSinhBB = infoA.cellHes[ia];
            break;
          }
        }
        if (bSinhA) {
          const entryA = resultMap.get(infoA.plant.uid);
          if (entryA) {
            entryA.sinhLinks.push({
              otherUid: infoB.plant.uid,
              fromUid: infoB.plant.uid,
              toUid: infoA.plant.uid,
              fromItem: infoB.plant.itemId,
              toItem: infoA.plant.itemId,
              fromHe: matchedSinhBA,
              toHe: matchedSinhBB
            });
            entryA.sinhCount = entryA.sinhLinks.length;
          }
        }

        // Khắc: A <-> B (chỉ xét đúng các cặp ô chạm cạnh nhau, bỏ qua nếu cùng loại cây hoặc cặp đã có liên kết Sinh)
        const sameItem = infoA.plant.itemId && infoA.plant.itemId === infoB.plant.itemId;
        let isKhac = false;
        let khacSource = null;
        let khacTarget = null;
        if (!aSinhB && !bSinhA && !sameItem) {
          for (let k = 0; k < adjacentPairs.length; k++) {
            const [ia, ib] = adjacentPairs[k];
            const normA = infoA.normCellHes[ia];
            const normB = infoB.normCellHes[ib];
            if (normA && normB && KHAC[normA] === normB) {
              isKhac = true;
              khacSource = infoA.plant.uid;
              khacTarget = infoB.plant.uid;
              break;
            }
            if (normA && normB && KHAC[normB] === normA) {
              isKhac = true;
              khacSource = infoB.plant.uid;
              khacTarget = infoA.plant.uid;
              break;
            }
          }
        }

        if (isKhac) {
          const entryA = resultMap.get(infoA.plant.uid);
          const entryB = resultMap.get(infoB.plant.uid);
          if (entryA) {
            entryA.khacLinks.push({
              otherUid: infoB.plant.uid,
              pairUid: infoB.plant.uid,
              sourceUid: khacSource,
              targetUid: khacTarget
            });
            entryA.khacCount = entryA.khacLinks.length;
          }
          if (entryB) {
            entryB.khacLinks.push({
              otherUid: infoA.plant.uid,
              pairUid: infoA.plant.uid,
              sourceUid: khacSource,
              targetUid: khacTarget
            });
            entryB.khacCount = entryB.khacLinks.length;
          }
        }
      }
    }

    return resultMap;
  }

  /**
   * Tính hệ số tăng tốc độ mọc theo loại Động phủ.
   */
  function getDongPhuGrowthBonus(dongPhuType) {
    if (!dongPhuType) return 0;
    const t = String(dongPhuType).toLowerCase();
    if (t === "son_thuy" || t === "sơn thủy" || t === "son thuy") return 0.20;
    if (t === "phe_tich" || t === "phế tích" || t === "phe tich") return 0.10;
    return 0;
  }

  function compareFormationBuffs(formA, formB) {
    if (!formA && !formB) return 0;
    if (!formA) return -1;
    if (!formB) return 1;
    const speedA = Number(formA.spec?.speedBonus) || 0;
    const speedB = Number(formB.spec?.speedBonus) || 0;
    const speedDiff = speedA - speedB;
    if (Math.abs(speedDiff) > 1e-9) {
      return speedDiff;
    }
    const mutA = Number(formA.spec?.mutBonus) || 0;
    const mutB = Number(formB.spec?.mutBonus) || 0;
    const mutDiff = mutA - mutB;
    if (Math.abs(mutDiff) > 1e-9) {
      return mutDiff;
    }
    const maxYieldA = Number(formA.spec?.maxYieldBonus) || 0;
    const maxYieldB = Number(formB.spec?.maxYieldBonus) || 0;
    return maxYieldA - maxYieldB;
  }

  /**
   * Tổng hợp chỉ số mọc và đột biến cho toàn bộ cây trong vườn:
   * speedMult = max(0.25, 1 + dongPhuBonus + min(3, sinhCount) * 0.15 - khacCount * 0.15 + bestFormation.speedBonus)
   * mutChance = clamp(0.05 + min(3, sinhCount) * 0.10 - khacCount * 0.10 + bestFormation.mutBonus + plant.mutationBonus, 0, 0.85)
   */
  function computeGardenMetrics(garden, itemsRepo, tt) {
    const plants = Array.isArray(garden?.plants) ? garden.plants : [];
    const formations = Array.isArray(garden?.formations) ? garden.formations : [];
    const dongPhuType = (garden && garden.dongPhuType) || (garden && garden.dongPhu && garden.dongPhu.kieu) || "trong";
    const dongPhuBonus = getDongPhuGrowthBonus(dongPhuType);

    const unwrappedRepo = (itemsRepo && typeof itemsRepo === "object" && "itemsRepo" in itemsRepo && typeof itemsRepo.get !== "function")
      ? itemsRepo.itemsRepo
      : itemsRepo;
    const unwrappedTt = tt || (itemsRepo && typeof itemsRepo === "object" && "tt" in itemsRepo ? itemsRepo.tt : null);
    const effectiveItems = unwrappedRepo || (unwrappedTt && unwrappedTt.content && unwrappedTt.content.items) || null;
    const sinhKhacMaps = resolveSinhKhacMaps(unwrappedTt);
    const adjMap = computePlantAdjacencyForGarden(plants, effectiveItems, sinhKhacMaps, unwrappedTt);

    const auraMap = new Map();
    for (let i = 0; i < formations.length; i++) {
      const f = formations[i];
      if (!f) continue;
      const spec = getDucLinhFormationSpec(f.itemId || f);
      if (!spec) continue;
      const auraCells = getDucLinhAuraCells(f);
      const fEntry = {
        ...f,
        spec
      };
      for (let j = 0; j < auraCells.length; j++) {
        const [r, c] = auraCells[j];
        const key = `${r},${c}`;
        if (!auraMap.has(key)) {
          const arr = [];
          auraMap.set(key, arr);
          auraMap[key] = arr;
        }
        auraMap.get(key).push(fEntry);
      }
    }

    const plantMetricsByUid = {};

    for (let i = 0; i < plants.length; i++) {
      const p = plants[i];
      if (!p || !p.uid) continue;
      const adj = adjMap.get(p.uid) || { sinhCount: 0, khacCount: 0, sinhLinks: [], khacLinks: [] };
      const rawSinhCount = adj.sinhCount;
      const effectiveSinhCount = Math.min(3, rawSinhCount);
      const khacCount = adj.khacCount;

      const pCells = getLinhDienPlantCells(p, effectiveItems, tt);
      const touchingFormationsMap = new Map();
      for (let c = 0; c < pCells.length; c++) {
        const key = `${pCells[c][0]},${pCells[c][1]}`;
        const fList = auraMap.get(key);
        if (fList) {
          for (let fIdx = 0; fIdx < fList.length; fIdx++) {
            const fe = fList[fIdx];
            const fKey = fe.uid || ("f_" + fIdx);
            if (!touchingFormationsMap.has(fKey)) {
              touchingFormationsMap.set(fKey, fe);
            }
          }
        }
      }

      let bestFormation = null;
      for (const fe of touchingFormationsMap.values()) {
        if (!bestFormation || compareFormationBuffs(fe, bestFormation) > 0) {
          bestFormation = fe;
        }
      }

      const sinhBonus = effectiveSinhCount * 0.15;
      const khacPenalty = khacCount * 0.15;
      const formationSpeedBonus = bestFormation ? (bestFormation.spec.speedBonus || 0) : 0;
      const speedMult = Math.max(0.25, 1 + dongPhuBonus + sinhBonus - khacPenalty + formationSpeedBonus);

      const sinhMut = effectiveSinhCount * 0.10;
      const khacMut = khacCount * 0.10;
      const formationMutBonus = bestFormation ? (bestFormation.spec.mutBonus || 0) : 0;
      const plantMutBonus = Number(p.mutationBonus) || 0;
      const rawMutChance = 0.05 + sinhMut - khacMut + formationMutBonus + plantMutBonus;
      const mutChance = Math.min(0.85, Math.max(0, rawMutChance));

      plantMetricsByUid[p.uid] = {
        uid: p.uid,
        itemId: p.itemId,
        rawSinhCount,
        sinhCount: effectiveSinhCount,
        sinhBonus,
        khacCount,
        khacPenalty,
        dongPhuBonus,
        formationSpeedBonus,
        formationMutBonus,
        formationMaxYieldBonus: bestFormation ? (bestFormation.spec.maxYieldBonus || 0) : 0,
        bestFormation,
        speedMult,
        mutChance,
        sinhLinks: adj.sinhLinks,
        khacLinks: adj.khacLinks
      };
    }

    return {
      plantMetricsByUid,
      auraMap
    };
  }
  // ===== src/features/linh-dien/garden.js =====
// [Tính năng] Bàn cờ mod state, tiến độ động theo run.nam, bón Yêu Đan, thu hoạch & di dời save cũ.
// Cung cấp: LINH_DIEN_BASE_YEARS, isLinhDienLongevityHerb, getLinhDienPlantBaseYears, getLinhDienYeuDanEffect, ensureLinhDienRootState, ensureDongPhuGarden, advanceGardenProgress, unlockLinhDienCellAction, plantLinhDienHerbAction, placePendingMigrationAction, reclaimPendingMigrationAction, placeDucLinhFormationAction, removeDucLinhFormationAction, relocateLinhDienItemAction, feedPlantWithYeuDanAction, harvestLinhDienPlantAction, harvestAllMatureLinhDienAction, linhDienGetItem
// Phụ thuộc: shapes.js (LINH_DIEN_GRID_SIZE, getLinhDienItemShape, rotateLinhDienShape, translateLinhDienShape, createInitialLinhDienUnlockMap, canUnlockLinhDienCell, canPlaceOnLinhDienGrid), synergy.js (computeGardenMetrics, getDucLinhFormationSpec), shop-order/index.js (getItemGrade, isLongevityOrderMaterial)

  const LINH_DIEN_BASE_YEARS = Object.freeze({
    1: 1,
    2: 2,
    3: 4,
    4: 10,
    5: 20,
    6: 45,
    7: 85
  });

  function linhDienGetItem(itemsRepo, itemId) {
    if (!itemsRepo || !itemId) return null;
    if (typeof itemsRepo.get === "function") {
      const item = itemsRepo.get(itemId);
      if (item) return item;
    }
    if (typeof itemsRepo === "object" && itemsRepo[itemId]) {
      return itemsRepo[itemId];
    }
    return null;
  }

  function isLinhDienLongevityHerb(item) {
    if (!item || typeof item !== "object") return false;
    if (Number(item.tho_nguyen) > 0) return true;
    if (typeof isLongevityOrderMaterial === "function" && isLongevityOrderMaterial(item)) return true;
    if (Array.isArray(item.dung)) {
      return item.dung.some(d => d && typeof d === "object" && Number(d.tho_nguyen) > 0);
    }
    return false;
  }

  function getLinhDienPlantBaseYears(item) {
    const grade = Math.max(1, Math.min(7, (typeof getItemGrade === "function" ? getItemGrade(item) : Number(item && (item.pham_cap ?? item.pham))) || 1));
    const base = LINH_DIEN_BASE_YEARS[grade] || 1;
    return isLinhDienLongevityHerb(item) ? base * 1.25 : base;
  }

  function getLinhDienYeuDanEffect(yeuDanItemId, targetHerbItem) {
    const rawId = (yeuDanItemId && typeof yeuDanItemId === "object") ? yeuDanItemId.id : yeuDanItemId;
    let yeuDanGiai = 0;
    if (yeuDanItemId && typeof yeuDanItemId === "object" && Number.isFinite(Number(yeuDanItemId.giai))) {
      yeuDanGiai = Math.floor(Number(yeuDanItemId.giai));
    } else if (typeof rawId === "string") {
      const match = rawId.match(/yeu_dan_(\d+)/);
      if (match) yeuDanGiai = Number(match[1]);
    }
    if (!yeuDanGiai && yeuDanItemId && typeof yeuDanItemId === "object") {
      yeuDanGiai = typeof getItemGrade === "function" ? getItemGrade(yeuDanItemId) : Number(yeuDanItemId.pham_cap || 0);
    }

    const herbGrade = Math.max(1, Math.min(7, (typeof getItemGrade === "function" ? getItemGrade(targetHerbItem) : Number(targetHerbItem && (targetHerbItem.pham_cap ?? targetHerbItem.pham))) || 1));
    const expectedGiai = Math.max(1, Math.min(5, herbGrade - 2));
    const diff = yeuDanGiai - expectedGiai;

    let mult = 0;
    let valid = false;
    if (yeuDanGiai >= 1 && yeuDanGiai <= 5 && herbGrade >= 1) {
      if (diff <= -2) {
        mult = 0;
        valid = false;
      } else if (diff === -1) {
        mult = 0.35;
        valid = true;
      } else if (diff === 0) {
        mult = 1.0;
        valid = true;
      } else if (diff === 1) {
        mult = 1.5;
        valid = true;
      } else {
        mult = 2.0;
        valid = true;
      }
    }

    const progressGain = Number((0.20 * mult).toFixed(4));
    const mutationGain = Number((0.08 * mult).toFixed(4));

    return {
      valid,
      yeuDanGiai,
      expectedGiai,
      diff,
      mult,
      progressGain,
      mutationGain
    };
  }

  function linhDienHasItemInXepTui(nhanVat, itemId) {
    if (!Array.isArray(nhanVat && nhanVat.xepTui)) return false;
    return nhanVat.xepTui.some(slotVal => (
      typeof slotVal === "string"
        ? slotVal === itemId
        : Boolean(slotVal && (slotVal.id === itemId || slotVal.item === itemId))
    ));
  }

  function linhDienClearItemFromXepTui(nhanVat, itemId) {
    if (!Array.isArray(nhanVat && nhanVat.xepTui)) return;
    for (let i = 0; i < nhanVat.xepTui.length; i++) {
      const slotVal = nhanVat.xepTui[i];
      const matches = typeof slotVal === "string"
        ? slotVal === itemId
        : Boolean(slotVal && (slotVal.id === itemId || slotVal.item === itemId));
      if (matches) nhanVat.xepTui[i] = null;
    }
  }

  function linhDienAddItemToXepTui(nhanVat, itemId) {
    if (!Array.isArray(nhanVat.xepTui)) nhanVat.xepTui = [];
    if (linhDienHasItemInXepTui(nhanVat, itemId)) return;
    const emptyIdx = nhanVat.xepTui.indexOf(null);
    if (emptyIdx !== -1) {
      nhanVat.xepTui[emptyIdx] = itemId;
    } else {
      nhanVat.xepTui.push(itemId);
    }
  }

  function linhDienResolveTuiDoMod(state, deps) {
    return (deps && deps.tuiDoMod) ||
      (state && state.deps && state.deps.tuiDoMod) ||
      (deps && deps.tt && deps.tt.core && deps.tt.core["character/tui_do"]) ||
      (typeof tt !== "undefined" && tt && tt.core && tt.core["character/tui_do"]) ||
      null;
  }

  function linhDienResolveItemsRepo(state, deps) {
    return (deps && deps.itemsRepo) ||
      (state && state.content && state.content.items) ||
      (deps && deps.tt && deps.tt.content && deps.tt.content.items) ||
      (typeof tt !== "undefined" && tt && tt.content && tt.content.items) ||
      null;
  }

  function linhDienGetAvailableBagSlots(state, nhanVat, tuiDoMod) {
    let cap = null;
    if (tuiDoMod && typeof tuiDoMod.sucChua === "function") {
      try {
        const c = Number(tuiDoMod.sucChua(nhanVat, state && state.content));
        if (Number.isFinite(c) && c > 0) cap = c;
      } catch {}
    }
    if (cap === null && Number.isFinite(Number(nhanVat && nhanVat.sucChua)) && Number(nhanVat.sucChua) > 0) {
      cap = Number(nhanVat.sucChua);
    }
    if (cap === null) return Infinity;

    let used = 0;
    if (Array.isArray(nhanVat && nhanVat.xepTui)) {
      used = nhanVat.xepTui.filter(Boolean).length;
    } else if (nhanVat && nhanVat.tuiDo && typeof nhanVat.tuiDo === "object") {
      used = Object.keys(nhanVat.tuiDo).filter(k => (Number(nhanVat.tuiDo[k]) || 0) > 0).length;
    }
    return Math.max(0, cap - used);
  }

  function linhDienCanBagFitAdditions(state, itemsToAdd, deps) {
    if (!state || !state.run || !state.run.nhanVat) return false;
    const nhanVat = state.run.nhanVat;
    const tuiDo = (nhanVat.tuiDo && typeof nhanVat.tuiDo === "object") ? nhanVat.tuiDo : {};
    const tuiDoMod = linhDienResolveTuiDoMod(state, deps);

    const neededItems = Array.isArray(itemsToAdd) ? itemsToAdd : [itemsToAdd];
    const newItems = new Set();
    for (const item of neededItems) {
      const id = typeof item === "string" ? item : (item && (item.itemId || item.id));
      if (id && (Number(tuiDo[id]) || 0) <= 0) {
        newItems.add(id);
      }
    }
    if (newItems.size === 0) return true;

    if (newItems.size === 1 && tuiDoMod && typeof tuiDoMod.conCho === "function") {
      try {
        const firstId = Array.from(newItems)[0];
        return Boolean(tuiDoMod.conCho(nhanVat, state && state.content, firstId));
      } catch {}
    }

    const availableSlots = linhDienGetAvailableBagSlots(state, nhanVat, tuiDoMod);
    return availableSlots >= newItems.size;
  }

  function linhDienTakeBagItem(state, itemId, qty = 1, deps) {
    if (!state || !state.run || !state.run.nhanVat || !itemId || qty <= 0) return false;
    const nhanVat = state.run.nhanVat;
    if (!nhanVat.tuiDo || typeof nhanVat.tuiDo !== "object") nhanVat.tuiDo = {};
    const tuiDoMod = linhDienResolveTuiDoMod(state, deps);

    const owned = Math.max(0, Math.floor(Number(nhanVat.tuiDo[itemId]) || 0));
    if (owned < qty) return false;

    let handledViaCore = false;
    if (tuiDoMod && typeof tuiDoMod.layKhoiTui === "function") {
      const tryCore = target => {
        const before = Number(nhanVat.tuiDo[itemId]) || 0;
        tuiDoMod.layKhoiTui(target, itemId, qty);
        const after = Number(nhanVat.tuiDo[itemId]) || 0;
        if (after !== before - qty) return false;
        if (after <= 0) {
          delete nhanVat.tuiDo[itemId];
          linhDienClearItemFromXepTui(nhanVat, itemId);
        }
        return true;
      };
      try {
        handledViaCore = tryCore(state) || tryCore(nhanVat);
      } catch {}
    }

    if (!handledViaCore) {
      const nextCount = owned - qty;
      if (nextCount <= 0) {
        delete nhanVat.tuiDo[itemId];
        linhDienClearItemFromXepTui(nhanVat, itemId);
      } else {
        nhanVat.tuiDo[itemId] = nextCount;
      }
    }
    return true;
  }

  function linhDienGiveBagItem(state, itemId, qty = 1, deps) {
    if (!state || !state.run || !state.run.nhanVat || !itemId || qty <= 0) return false;
    const nhanVat = state.run.nhanVat;
    if (!nhanVat.tuiDo || typeof nhanVat.tuiDo !== "object") nhanVat.tuiDo = {};
    const tuiDoMod = linhDienResolveTuiDoMod(state, deps);

    let handledViaCore = false;
    if (tuiDoMod && typeof tuiDoMod.nhanVaoTui === "function") {
      const tryCore = target => {
        const before = Number(nhanVat.tuiDo[itemId]) || 0;
        tuiDoMod.nhanVaoTui(target, itemId, qty);
        const after = Number(nhanVat.tuiDo[itemId]) || 0;
        if (after !== before + qty) return false;
        linhDienAddItemToXepTui(nhanVat, itemId);
        return true;
      };
      try {
        handledViaCore = tryCore(state) || tryCore(nhanVat);
      } catch {}
    }

    if (!handledViaCore) {
      const before = Math.max(0, Math.floor(Number(nhanVat.tuiDo[itemId]) || 0));
      nhanVat.tuiDo[itemId] = before + qty;
      linhDienAddItemToXepTui(nhanVat, itemId);
    }
    return true;
  }

  function ensureLinhDienRootState(run) {
    if (!run || typeof run !== "object") return { gardens: {} };
    if (!run.tuNgheLinhDien || typeof run.tuNgheLinhDien !== "object") {
      run.tuNgheLinhDien = { gardens: {} };
    }
    if (!run.tuNgheLinhDien.gardens || typeof run.tuNgheLinhDien.gardens !== "object") {
      run.tuNgheLinhDien.gardens = {};
    }
    return run.tuNgheLinhDien;
  }

  function linhDienGetGardenOccupiedSet(garden, ignoreUid) {
    const occupied = new Set();
    if (garden && Array.isArray(garden.plants)) {
      for (const p of garden.plants) {
        if (ignoreUid && p && p.uid === ignoreUid) continue;
        if (Array.isArray(p.cells)) {
          for (const [r, c] of p.cells) {
            occupied.add(`${r},${c}`);
          }
        }
      }
    }
    if (garden && Array.isArray(garden.formations)) {
      for (const f of garden.formations) {
        if (ignoreUid && f && f.uid === ignoreUid) continue;
        if (Array.isArray(f.cells)) {
          for (const [r, c] of f.cells) {
            occupied.add(`${r},${c}`);
          }
        }
      }
    }
    return occupied;
  }

  function linhDienFindBonusHerbCandidates(herbItem, itemsRepo) {
    if (!itemsRepo || !herbItem) return [];
    const herbGrade = Math.max(1, Math.min(7, (typeof getItemGrade === "function" ? getItemGrade(herbItem) : Number(herbItem && (herbItem.pham_cap ?? herbItem.pham))) || 1));
    const herbHe = Array.isArray(herbItem.he) ? herbItem.he : [];
    if (herbHe.length === 0) return [];

    const candidates = [];
    const targetGrade = herbGrade <= 6 ? herbGrade + 1 : 7;
    const isTargetSameGrade = (herbGrade === 7);

    const checkItem = item => {
      if (!item || typeof item !== "object") return;
      if (item.loai !== "linh_duoc") return;
      if (isLinhDienLongevityHerb(item)) return;
      const grade = typeof getItemGrade === "function" ? getItemGrade(item) : Number(item && (item.pham_cap ?? item.pham));
      if (grade !== targetGrade) return;
      if (isTargetSameGrade && item.id === herbItem.id) return;
      const he = Array.isArray(item.he) ? item.he : [];
      const sharesHe = he.some(h => herbHe.includes(h));
      if (sharesHe) candidates.push(item);
    };

    if (typeof itemsRepo.values === "function") {
      for (const item of itemsRepo.values()) {
        checkItem(item);
      }
    } else if (typeof itemsRepo === "object") {
      for (const key of Object.keys(itemsRepo)) {
        checkItem(itemsRepo[key]);
      }
    }
    return candidates;
  }

  function advanceGardenProgress(garden, currentYear, itemsRepo, tt) {
    if (!garden || !Array.isArray(garden.plants)) return;
    const curYear = Number.isFinite(Number(currentYear)) ? Number(currentYear) : 0;
    const unwrappedRepo = (itemsRepo && typeof itemsRepo === "object" && "itemsRepo" in itemsRepo && typeof itemsRepo.get !== "function")
      ? itemsRepo.itemsRepo
      : itemsRepo;
    const unwrappedTt = tt || (itemsRepo && typeof itemsRepo === "object" && "tt" in itemsRepo ? itemsRepo.tt : null);
    const effectiveItemsRepo = unwrappedRepo || (unwrappedTt && unwrappedTt.content && unwrappedTt.content.items) || null;
    const metrics = computeGardenMetrics(garden, effectiveItemsRepo, unwrappedTt);

    for (const plant of garden.plants) {
      if (!plant || typeof plant !== "object") continue;
      const lastYear = Number.isFinite(Number(plant.lastTickYear)) ? Number(plant.lastTickYear) : curYear;
      const dt = Math.max(0, curYear - lastYear);
      if (dt > 0) {
        if ((Number(plant.progress) || 0) < 1) {
          const plantM = metrics && metrics.plantMetricsByUid && metrics.plantMetricsByUid[plant.uid];
          const baseSpeedMult = (plantM && Number.isFinite(plantM.speedMult)) ? plantM.speedMult : 1.0;
const nong = tt?.state?.()?.run?.modData?.[MOD_ID]?.nong?.[String(garden.slot)];
const nongCut = (nong && !nong.dung) ? (Number(nong.pct || 0) / 100) : 0;
const rawCut = Math.max(0, 1 - (1 / baseSpeedMult)) + nongCut;
const cappedCut = Math.min(0.8, rawCut);
const speedMult = baseSpeedMult < 1
  ? Math.max(0.2, baseSpeedMult / Math.max(0.2, 1 - nongCut))
  : 1 / Math.max(0.2, 1 - cappedCut);
          const herbItem = linhDienGetItem(effectiveItemsRepo, plant.itemId) || { id: plant.itemId };
          const baseYears = getLinhDienPlantBaseYears(herbItem);
          const progressGain = (dt * speedMult) / (baseYears || 1);
          plant.progress = Math.min(1, (Number(plant.progress) || 0) + progressGain);
        }
        plant.lastTickYear = curYear;
      }
    }
  }

  function ensureDongPhuGarden(state, slot, deps) {
    if (!state || typeof state !== "object") return null;
    const run = state.run || (state.run = {});
    const root = ensureLinhDienRootState(run);
    const slotKey = String(slot !== undefined && slot !== null ? slot : "1");

    const noiSlot = (run.noiChon && run.noiChon[slotKey]) || null;
    const dongPhu = (noiSlot && noiSlot.dongPhu) || run.dongPhu || state.dongPhu || null;
    let rawType = (dongPhu && (dongPhu.kieu || dongPhu.dongPhuType || dongPhu.loai || dongPhu.ten)) || (noiSlot && (noiSlot.kieu || noiSlot.dongPhuType || noiSlot.loai)) || "trong";
    if (typeof rawType === "string") {
      const lower = rawType.toLowerCase();
      if (lower.includes("sơn thủy") || lower.includes("son_thuy") || lower.includes("son thuy")) {
        rawType = "son_thuy";
      } else if (lower.includes("phế tích") || lower.includes("phe_tich") || lower.includes("phe tich")) {
        rawType = "phe_tich";
      }
    }
    const dongPhuType = rawType;

    if (!root.gardens[slotKey]) {
      root.gardens[slotKey] = {
        slot: slotKey,
        dongPhuType,
        upgradeLevel: 0,
        unlockedGrid: createInitialLinhDienUnlockMap(),
        plants: [],
        formations: [],
        pendingMigration: []
      };
    }

    const garden = root.gardens[slotKey];
    if (dongPhuType && garden.dongPhuType !== dongPhuType) {
      garden.dongPhuType = dongPhuType;
    }
        if (!Array.isArray(garden.unlockedGrid)) {
      garden.unlockedGrid = createInitialLinhDienUnlockMap();
    }
    if (!Array.isArray(garden.plants)) garden.plants = [];
    if (!Array.isArray(garden.formations)) garden.formations = [];
        if (!Array.isArray(garden.pendingMigration)) garden.pendingMigration = [];
    if (Array.isArray(garden.unlockedGrid)) {
      while (garden.unlockedGrid.length < LINH_DIEN_GRID_SIZE) {

        garden.unlockedGrid.push(new Array(LINH_DIEN_GRID_SIZE).fill(false));
      }
      for (let r = 0; r < LINH_DIEN_GRID_SIZE; r++) {
        if (!Array.isArray(garden.unlockedGrid[r])) {
          garden.unlockedGrid[r] = new Array(LINH_DIEN_GRID_SIZE).fill(false);
        } else {
          while (garden.unlockedGrid[r].length < LINH_DIEN_GRID_SIZE) {
            garden.unlockedGrid[r].push(false);
          }
        }
      }
    }
    if (garden.upgradeLevel === undefined || garden.upgradeLevel === null || !Number.isFinite(Number(garden.upgradeLevel))) {
      garden.upgradeLevel = typeof inferLinhDienUpgradeLevel === "function" && typeof getLinhDienUnlockedCount === "function"
        ? inferLinhDienUpgradeLevel(getLinhDienUnlockedCount(garden.unlockedGrid))
        : 0;
    } else {
      const maxLvl = typeof LINH_DIEN_MAX_UPGRADE_LEVEL === "number" ? LINH_DIEN_MAX_UPGRADE_LEVEL : 5;
      garden.upgradeLevel = Math.max(0, Math.min(maxLvl, Math.floor(Number(garden.upgradeLevel))));
    }

    // Di dời dongPhu.linhDien nếu còn dữ liệu cũ
    if (dongPhu && Array.isArray(dongPhu.linhDien) && dongPhu.linhDien.length > 0) {
      const itemsRepo = linhDienResolveItemsRepo(state, deps);
      const currentYear = Number(run.nam) || 0;

      const candidateAnchors = [];
      for (let r = 1; r <= 3; r++) {
        for (let c = 1; c <= 3; c++) {
          candidateAnchors.push([r, c]);
        }
      }
      for (let r = 0; r < LINH_DIEN_GRID_SIZE; r++) {
        for (let c = 0; c < LINH_DIEN_GRID_SIZE; c++) {
          if (!(r >= 1 && r <= 3 && c >= 1 && c <= 3)) {
            candidateAnchors.push([r, c]);
          }
        }
      }

      for (let i = 0; i < dongPhu.linhDien.length; i++) {
        const oldEntry = dongPhu.linhDien[i];
        if (!oldEntry) continue;
        const itemId = typeof oldEntry === "string"
          ? oldEntry
          : (typeof oldEntry.item === "string" ? oldEntry.item : (oldEntry.item && oldEntry.item.id) || oldEntry.id || oldEntry.itemId);
        if (!itemId) continue;

        const itemDef = linhDienGetItem(itemsRepo, itemId) ||
          (typeof oldEntry.item === "object" ? oldEntry.item : null) ||
          { id: itemId, pham_cap: oldEntry.pham_cap || 1, loai: "linh_duoc" };

        let progress = 0;
        if (typeof oldEntry.progress === "number" && Number.isFinite(oldEntry.progress)) {
          progress = Math.max(0, Math.min(1, oldEntry.progress));
        } else if (Number.isFinite(oldEntry.chinNam)) {
          if (currentYear >= oldEntry.chinNam) {
            progress = 1.0;
          } else if (Number.isFinite(oldEntry.gieoNam) && oldEntry.chinNam > oldEntry.gieoNam) {
            progress = Math.max(0, Math.min(1, (currentYear - oldEntry.gieoNam) / (oldEntry.chinNam - oldEntry.gieoNam)));
          } else {
            // gieoNam vắng mặt trong save gốc: tính tiến độ dựa trên thời gian chín còn lại so với tổng thời gian chín gốc
            const remaining = Math.max(0, oldEntry.chinNam - currentYear);
            const ttInstance = (deps && deps.tt) || (typeof tt !== "undefined" ? tt : null);
            let legacyTotal = 0;
            if (ttInstance && ttInstance.core && ttInstance.core["progress/dong_phu"] && typeof ttInstance.core["progress/dong_phu"].namChinGoc === "function") {
              try {
                const ncg = Number(ttInstance.core["progress/dong_phu"].namChinGoc(itemDef));
                if (Number.isFinite(ncg) && ncg > 0) legacyTotal = ncg;
              } catch {}
            }
            if (legacyTotal <= 0 && deps && typeof deps.namChinGoc === "function") {
              try {
                const ncg = Number(deps.namChinGoc(itemDef));
                if (Number.isFinite(ncg) && ncg > 0) legacyTotal = ncg;
              } catch {}
            }
            if (legacyTotal <= 0) {
              legacyTotal = getLinhDienPlantBaseYears(itemDef);
            }
            if (legacyTotal > remaining) {
              progress = Math.min(0.99, Math.max(0, 1 - remaining / legacyTotal));
            } else {
              progress = 0;
            }
          }
        }

        const baseShape = getLinhDienItemShape(itemDef);
        let placed = false;
        const occupiedSet = linhDienGetGardenOccupiedSet(garden);

        for (let rot = 0; rot < 4; rot++) {
          const rotShape = rotateLinhDienShape(baseShape, rot);
          for (const [ar, ac] of candidateAnchors) {
            const cells = translateLinhDienShape(rotShape, ar, ac);
            const check = canPlaceOnLinhDienGrid(garden.unlockedGrid, occupiedSet, cells);
            if (check.ok) {
              garden.plants.push({
                uid: "plant_mig_" + garden.plants.length + "_" + Math.floor(Math.random() * 100000),
                itemId,
                anchorR: ar,
                anchorC: ac,
                rot,
                cells,
                progress,
                lastTickYear: currentYear,
                feedCount: 0,
                mutationBonus: 0
              });
              placed = true;
              break;
            }
          }
          if (placed) break;
        }

        if (!placed) {
          garden.pendingMigration.push({
            uid: "pending_" + (garden.pendingMigration.length + 1) + "_" + Math.floor(Math.random() * 100000),
            itemId,
            progress,
            feedCount: 0,
            mutationBonus: 0
          });
        }
      }
      dongPhu.linhDien = [];
    }

    // Di dời Trận bàn duc_linh trong dongPhu.tran / dongPhu.tran_ban / dongPhu.tranPhap / dongPhu.tran_phap nếu có
    if (dongPhu && typeof dongPhu === "object") {
      const tranFields = ["tran", "tran_ban", "tranPhap", "tran_phap"];
      for (let f = 0; f < tranFields.length; f++) {
        const field = tranFields[f];
        const val = dongPhu[field];
        if (!val) continue;

        if (Array.isArray(val)) {
          const remaining = [];
          for (let i = 0; i < val.length; i++) {
            const entry = val[i];
            const tranId = typeof entry === "string" ? entry : (entry && (entry.itemId || entry.id || entry.item));
            const spec = tranId ? getDucLinhFormationSpec(tranId) : null;
            if (spec) {
              if (linhDienCanBagFitAdditions(state, [tranId], deps)) {
                linhDienGiveBagItem(state, tranId, 1, deps);
              } else {
                garden.pendingMigration.push({
                  uid: "pending_tran_" + (garden.pendingMigration.length + 1) + "_" + Math.floor(Math.random() * 100000),
                  itemId: tranId,
                  progress: 0,
                  feedCount: 0,
                  mutationBonus: 0
                });
              }
            } else {
              remaining.push(entry);
            }
          }
          dongPhu[field] = remaining;
        } else {
          const tranId = typeof val === "string" ? val : (val && (val.itemId || val.id || val.item));
          const spec = tranId ? getDucLinhFormationSpec(tranId) : null;
          if (spec) {
            if (linhDienCanBagFitAdditions(state, [tranId], deps)) {
              linhDienGiveBagItem(state, tranId, 1, deps);
            } else {
              garden.pendingMigration.push({
                uid: "pending_tran_" + (garden.pendingMigration.length + 1) + "_" + Math.floor(Math.random() * 100000),
                itemId: tranId,
                progress: 0,
                feedCount: 0,
                mutationBonus: 0
              });
            }
            delete dongPhu[field];
          }
        }
      }
    }

    return garden;
  }

  function upgradeLinhDienFieldAction(state, slot, deps) {
    if (!state || !state.run || !state.run.nhanVat) return "Trạng thái nhân vật không hợp lệ.";
    const garden = ensureDongPhuGarden(state, slot, deps);
    if (!garden) return "Không tìm thấy bàn cờ Linh điền.";

    const itemsRepo = linhDienResolveItemsRepo(state, deps);
    const ttInstance = (deps && deps.tt) || (typeof tt !== "undefined" ? tt : null);
    advanceGardenProgress(garden, state.run.nam, itemsRepo, ttInstance);

    const maxLvl = typeof LINH_DIEN_MAX_UPGRADE_LEVEL === "number" ? LINH_DIEN_MAX_UPGRADE_LEVEL : 5;
    const currentLevel = Math.max(0, Math.min(maxLvl, Math.floor(Number(garden.upgradeLevel) || 0)));
    if (currentLevel >= maxLvl) {
      return `Linh điền đã đạt cấp tối đa (${maxLvl}/${maxLvl}).`;
    }

    const nextLevel = currentLevel + 1;
    const spec = typeof getLinhDienUpgradeSpec === "function" ? getLinhDienUpgradeSpec(nextLevel) : null;
    if (!spec) {
      return "Không tìm thấy thông tin nâng cấp Linh điền.";
    }

    const nhanVat = state.run.nhanVat;
    const currentLT = Number(nhanVat.linhThach) || 0;
    if (currentLT < spec.cost) {
      return `Cần ${spec.cost} Linh thạch để nâng cấp Linh điền lên cấp ${nextLevel}.`;
    }

    nhanVat.linhThach = currentLT - spec.cost;
    garden.upgradeLevel = nextLevel;

    if (Array.isArray(state.run.log)) {
      state.run.log.push({
        nam: state.run.nam,
        text: `Nâng cấp Linh điền lên cấp ${nextLevel}/${maxLvl}, nhận thêm ${spec.unlockGrant} lượt mở ô đất (tốn ${spec.cost} Linh thạch).`
      });
    }

    return undefined;
  }

  function unlockLinhDienCellAction(state, slot, r, c, deps) {
    if (!state || !state.run || !state.run.nhanVat) return "Trạng thái nhân vật không hợp lệ.";
    const garden = ensureDongPhuGarden(state, slot, deps);
    if (!garden) return "Không tìm thấy bàn cờ Linh điền.";

    const itemsRepo = linhDienResolveItemsRepo(state, deps);
    const ttInstance = (deps && deps.tt) || (typeof tt !== "undefined" ? tt : null);
    advanceGardenProgress(garden, state.run.nam, itemsRepo, ttInstance);

    const remainingUnlocks = typeof getLinhDienRemainingUnlocks === "function" ? getLinhDienRemainingUnlocks(garden) : 0;
    const check = canUnlockLinhDienCell(garden.unlockedGrid, r, c, remainingUnlocks);
    if (!check.ok) {
      return check.reason || "Không thể khai hoang ô này.";
    }

    garden.unlockedGrid[r][c] = true;

    if (Array.isArray(state.run.log)) {
      state.run.log.push({
        nam: state.run.nam,
        text: `Khai hoang ô đất (${r + 1}, ${c + 1}) tại Linh điền (còn ${Math.max(0, remainingUnlocks - 1)} lượt mở).`
      });
    }

    return undefined;
  }

  function plantLinhDienHerbAction(state, slot, itemId, anchorR, anchorC, rot, deps) {
    if (!state || !state.run || !state.run.nhanVat) return "Trạng thái nhân vật không hợp lệ.";
    const garden = ensureDongPhuGarden(state, slot, deps);
    if (!garden) return "Không tìm thấy bàn cờ Linh điền.";

    const itemsRepo = linhDienResolveItemsRepo(state, deps);
    const ttInstance = (deps && deps.tt) || (typeof tt !== "undefined" ? tt : null);
    advanceGardenProgress(garden, state.run.nam, itemsRepo, ttInstance);

    const nhanVat = state.run.nhanVat;
    const tuiDo = (nhanVat.tuiDo && typeof nhanVat.tuiDo === "object") ? nhanVat.tuiDo : {};
    if ((Number(tuiDo[itemId]) || 0) < 1) {
      return "Không có đủ Linh dược trong túi đồ.";
    }

    const herbItem = linhDienGetItem(itemsRepo, itemId) || { id: itemId, loai: "linh_duoc" };
    if (herbItem && herbItem.loai && herbItem.loai !== "linh_duoc") {
     if (isLinhNguFish(herbItem)) {
  return "Linh ngư phải thả ở Ao, không thể trồng trên Linh điền.";
}
 
       return "Vật phẩm không phải Linh dược để trồng.";
    }

    const baseShape = getLinhDienItemShape(herbItem);
    const rotNorm = ((rot % 4) + 4) % 4;
    const rotShape = rotateLinhDienShape(baseShape, rotNorm);
    const cells = translateLinhDienShape(rotShape, anchorR, anchorC);

    const occupiedSet = linhDienGetGardenOccupiedSet(garden);
    const check = canPlaceOnLinhDienGrid(garden.unlockedGrid, occupiedSet, cells);
    if (!check.ok) {
      return check.reason || "Vị trí đặt không hợp lệ.";
    }

    if (!linhDienTakeBagItem(state, itemId, 1, deps)) {
      return "Không thể trừ Linh dược khỏi túi đồ.";
    }

    garden.plants.push({
      uid: "plant_" + Date.now() + "_" + Math.floor(Math.random() * 100000),
      itemId,
      anchorR,
      anchorC,
      rot: rotNorm,
      cells,
      progress: 0,
      lastTickYear: Number(state.run.nam) || 0,
      feedCount: 0,
      mutationBonus: 0
    });

    return undefined;
  }

  function placePendingMigrationAction(state, slot, pendingUid, anchorR, anchorC, rot, deps) {
    if (!state || !state.run) return "Trạng thái run không hợp lệ.";
    const garden = ensureDongPhuGarden(state, slot, deps);
    if (!garden) return "Không tìm thấy bàn cờ Linh điền.";

    const itemsRepo = linhDienResolveItemsRepo(state, deps);
    const ttInstance = (deps && deps.tt) || (typeof tt !== "undefined" ? tt : null);
    advanceGardenProgress(garden, state.run.nam, itemsRepo, ttInstance);

    const pendingIdx = garden.pendingMigration.findIndex(p => p.uid === pendingUid);
    if (pendingIdx === -1) {
      return "Không tìm thấy cây trong danh sách chờ.";
    }
    const pending = garden.pendingMigration[pendingIdx];
    const itemDef = linhDienGetItem(itemsRepo, pending.itemId) || { id: pending.itemId };

    const formationSpec = getDucLinhFormationSpec(pending.itemId);
    const isFormation = Boolean(formationSpec);

    let baseShape = null;
    if (isFormation) {
      baseShape = formationSpec.size === 4 ? [[0, 0], [0, 1], [1, 0], [1, 1]] : [[0, 0]];
    } else {
      baseShape = getLinhDienItemShape(itemDef);
    }

    const rotNorm = ((rot % 4) + 4) % 4;
    const rotShape = rotateLinhDienShape(baseShape, rotNorm);
    const cells = translateLinhDienShape(rotShape, anchorR, anchorC);

    const occupiedSet = linhDienGetGardenOccupiedSet(garden);
    const check = canPlaceOnLinhDienGrid(garden.unlockedGrid, occupiedSet, cells);
    if (!check.ok) {
      return check.reason || "Vị trí đặt không hợp lệ.";
    }

    garden.pendingMigration.splice(pendingIdx, 1);

    if (isFormation) {
      garden.formations.push({
        uid: pending.uid || ("formation_" + Date.now() + "_" + Math.floor(Math.random() * 100000)),
        itemId: pending.itemId,
        anchorR,
        anchorC,
        rot: rotNorm,
        cells
      });
    } else {
      garden.plants.push({
        uid: pending.uid || ("plant_" + Date.now() + "_" + Math.floor(Math.random() * 100000)),
        itemId: pending.itemId,
        anchorR,
        anchorC,
        rot: rotNorm,
        cells,
        progress: Number(pending.progress) || 0,
        lastTickYear: Number(state.run.nam) || 0,
        feedCount: Number(pending.feedCount) || 0,
        mutationBonus: Number(pending.mutationBonus) || 0
      });
    }

    return undefined;
  }

  function reclaimPendingMigrationAction(state, slot, pendingUid, deps) {
    if (!state || !state.run) return "Trạng thái run không hợp lệ.";
    const garden = ensureDongPhuGarden(state, slot, deps);
    if (!garden) return "Không tìm thấy bàn cờ Linh điền.";

    const pendingIdx = garden.pendingMigration.findIndex(p => p.uid === pendingUid);
    if (pendingIdx === -1) {
      return "Không tìm thấy cây trong danh sách chờ.";
    }
    const pending = garden.pendingMigration[pendingIdx];

    if (!linhDienCanBagFitAdditions(state, [pending.itemId], deps)) {
      return "Túi đồ đã đầy, không đủ chỗ chứa.";
    }

    if (!linhDienGiveBagItem(state, pending.itemId, 1, deps)) {
      return "Không thể hoàn trả giống về túi đồ.";
    }

    garden.pendingMigration.splice(pendingIdx, 1);
    return undefined;
  }

  function placeDucLinhFormationAction(state, slot, itemId, anchorR, anchorC, rot, deps) {
    if (!state || !state.run || !state.run.nhanVat) return "Trạng thái nhân vật không hợp lệ.";
    const garden = ensureDongPhuGarden(state, slot, deps);
    if (!garden) return "Không tìm thấy bàn cờ Linh điền.";

    const itemsRepo = linhDienResolveItemsRepo(state, deps);
    const ttInstance = (deps && deps.tt) || (typeof tt !== "undefined" ? tt : null);
    advanceGardenProgress(garden, state.run.nam, itemsRepo, ttInstance);

    const spec = getDucLinhFormationSpec(itemId);
    if (!spec) {
      return "Vật phẩm không phải Trận nhãn Dục Linh hợp lệ.";
    }

    const nhanVat = state.run.nhanVat;
    const tuiDo = (nhanVat.tuiDo && typeof nhanVat.tuiDo === "object") ? nhanVat.tuiDo : {};
    if ((Number(tuiDo[itemId]) || 0) < 1) {
      return "Không có đủ Trận bàn trong túi đồ.";
    }

    const baseShape = spec.size === 4 ? [[0, 0], [0, 1], [1, 0], [1, 1]] : [[0, 0]];
    const rotNorm = ((rot % 4) + 4) % 4;
    const rotShape = rotateLinhDienShape(baseShape, rotNorm);
    const cells = translateLinhDienShape(rotShape, anchorR, anchorC);

    const occupiedSet = linhDienGetGardenOccupiedSet(garden);
    const check = canPlaceOnLinhDienGrid(garden.unlockedGrid, occupiedSet, cells);
    if (!check.ok) {
      return check.reason || "Vị trí đặt không hợp lệ.";
    }

    if (!linhDienTakeBagItem(state, itemId, 1, deps)) {
      return "Không thể trừ Trận bàn khỏi túi đồ.";
    }

    garden.formations.push({
      uid: "formation_" + Date.now() + "_" + Math.floor(Math.random() * 100000),
      itemId,
      anchorR,
      anchorC,
      rot: rotNorm,
      cells
    });

    return undefined;
  }

  function removeDucLinhFormationAction(state, slot, formationUid, deps) {
    if (!state || !state.run) return "Trạng thái run không hợp lệ.";
    const garden = ensureDongPhuGarden(state, slot, deps);
    if (!garden) return "Không tìm thấy bàn cờ Linh điền.";

    const itemsRepo = linhDienResolveItemsRepo(state, deps);
    const ttInstance = (deps && deps.tt) || (typeof tt !== "undefined" ? tt : null);
    advanceGardenProgress(garden, state.run.nam, itemsRepo, ttInstance);

    const formIdx = garden.formations.findIndex(f => f.uid === formationUid);
    if (formIdx === -1) {
      return "Không tìm thấy Trận nhãn trên bàn cờ.";
    }
    const form = garden.formations[formIdx];

    if (!linhDienCanBagFitAdditions(state, [form.itemId], deps)) {
      return "Túi đồ đã đầy, không đủ chỗ hoàn trả Trận nhãn.";
    }

    if (!linhDienGiveBagItem(state, form.itemId, 1, deps)) {
      return "Không thể hoàn trả Trận nhãn về túi.";
    }

    garden.formations.splice(formIdx, 1);
    return undefined;
  }

  function relocateLinhDienItemAction(state, slot, targetUid, anchorR, anchorC, rot, deps) {
    if (!state || !state.run) return "Trạng thái run không hợp lệ.";
    const garden = ensureDongPhuGarden(state, slot, deps);
    if (!garden) return "Không tìm thấy bàn cờ Linh điền.";

    const itemsRepo = linhDienResolveItemsRepo(state, deps);
    const ttInstance = (deps && deps.tt) || (typeof tt !== "undefined" ? tt : null);
    advanceGardenProgress(garden, state.run.nam, itemsRepo, ttInstance);

    const plantTarget = Array.isArray(garden.plants) ? garden.plants.find(p => p && p.uid === targetUid) : null;
    const formTarget = !plantTarget && Array.isArray(garden.formations) ? garden.formations.find(f => f && f.uid === targetUid) : null;
    const target = plantTarget || formTarget;
    if (!target) {
      return "Không tìm thấy mục tiêu cần di dời trên bàn cờ.";
    }

    let baseShape = null;
    if (formTarget) {
      const spec = getDucLinhFormationSpec(target.itemId);
      baseShape = (spec && Array.isArray(spec.shape))
        ? spec.shape
        : (spec && spec.size === 4 ? [[0, 0], [0, 1], [1, 0], [1, 1]] : [[0, 0]]);
    } else {
      const herbItem = linhDienGetItem(itemsRepo, target.itemId) || { id: target.itemId, loai: "linh_duoc" };
      baseShape = getLinhDienItemShape(herbItem);
    }

    const rotNorm = ((rot % 4) + 4) % 4;
    const rotShape = rotateLinhDienShape(baseShape, rotNorm);
    const cells = translateLinhDienShape(rotShape, anchorR, anchorC);

    const occupiedSet = linhDienGetGardenOccupiedSet(garden, target.uid);
    const check = canPlaceOnLinhDienGrid(garden.unlockedGrid, occupiedSet, cells);
    if (!check.ok) {
      return check.reason || "Vị trí đặt mới không hợp lệ.";
    }

    target.anchorR = anchorR;
    target.anchorC = anchorC;
    target.rot = rotNorm;
    target.cells = cells;

    return undefined;
  }

  function feedPlantWithYeuDanAction(state, slot, plantUid, yeuDanId, deps) {
    if (!state || !state.run || !state.run.nhanVat) return "Trạng thái nhân vật không hợp lệ.";
    const garden = ensureDongPhuGarden(state, slot, deps);
    if (!garden) return "Không tìm thấy bàn cờ Linh điền.";

    const itemsRepo = linhDienResolveItemsRepo(state, deps);
    const ttInstance = (deps && deps.tt) || (typeof tt !== "undefined" ? tt : null);
    advanceGardenProgress(garden, state.run.nam, itemsRepo, ttInstance);

    const plant = garden.plants.find(p => p.uid === plantUid);
    if (!plant) {
      return "Không tìm thấy Linh dược trên bàn cờ.";
    }

    if ((Number(plant.progress) || 0) >= 1) {
      return "Linh dược đã chín, không thể bón thêm Yêu Đan.";
    }

    if ((Number(plant.feedCount) || 0) >= 3) {
      return "Mỗi lứa chỉ có thể bón Yêu Đan tối đa 3 lần.";
    }

    const nhanVat = state.run.nhanVat;
    const tuiDo = (nhanVat.tuiDo && typeof nhanVat.tuiDo === "object") ? nhanVat.tuiDo : {};
    if ((Number(tuiDo[yeuDanId]) || 0) < 1) {
      return "Không có đủ Yêu Đan trong túi đồ.";
    }

    const herbItem = linhDienGetItem(itemsRepo, plant.itemId) || { id: plant.itemId };
    const eff = getLinhDienYeuDanEffect(yeuDanId, herbItem);
    if (!eff.valid || eff.mult <= 0) {
      return "Yêu Đan phẩm cấp quá thấp so với Linh dược, không có tác dụng bồi dưỡng.";
    }

    if (!linhDienTakeBagItem(state, yeuDanId, 1, deps)) {
      return "Không thể trừ Yêu Đan khỏi túi đồ.";
    }

    plant.progress = Math.min(1, (Number(plant.progress) || 0) + eff.progressGain);
    plant.mutationBonus = Number(((Number(plant.mutationBonus) || 0) + eff.mutationGain).toFixed(4));
    plant.feedCount = (Number(plant.feedCount) || 0) + 1;
    plant.lastTickYear = Number(state.run.nam) || 0;

    if (Array.isArray(state.run.log)) {
      const yeuDanItem = linhDienGetItem(itemsRepo, yeuDanId);
      const yeuDanName = (yeuDanItem && yeuDanItem.ten) || yeuDanId;
      const herbName = (herbItem && herbItem.ten) || plant.itemId;
      state.run.log.push({
        nam: state.run.nam,
        text: `Bón ${yeuDanName} cho ${herbName}: tiến độ +${Math.round(eff.progressGain * 100)}%, tỉ lệ đột biến +${(eff.mutationGain * 100).toFixed(1)}%.`
      });
    }

    return undefined;
  }

  function harvestLinhDienPlantAction(state, slot, plantUid, options, deps) {
    if (!state || !state.run || !state.run.nhanVat) return "Trạng thái nhân vật không hợp lệ.";
    const garden = ensureDongPhuGarden(state, slot, deps);
    if (!garden) return "Không tìm thấy bàn cờ Linh điền.";

    const itemsRepo = linhDienResolveItemsRepo(state, deps);
    const ttInstance = (deps && deps.tt) || (typeof tt !== "undefined" ? tt : null);
    advanceGardenProgress(garden, state.run.nam, itemsRepo, ttInstance);

    const plantIdx = garden.plants.findIndex(p => p.uid === plantUid);
    if (plantIdx === -1) {
      return "Không tìm thấy Linh dược trên bàn cờ.";
    }
    const plant = garden.plants[plantIdx];

    if ((Number(plant.progress) || 0) < 1) {
      return "Linh dược chưa chín, chưa thể thu hoạch.";
    }

    const herbItem = linhDienGetItem(itemsRepo, plant.itemId) || { id: plant.itemId };
    const isLongevity = isLinhDienLongevityHerb(herbItem);

    const metrics = computeGardenMetrics(garden, itemsRepo, ttInstance);
    const plantM = metrics && metrics.plantMetricsByUid && metrics.plantMetricsByUid[plant.uid];
    const mutChance = plantM ? plantM.mutChance : 0.05;

    const hasVanMocTP = Boolean(plantM && plantM.formationMaxYieldBonus > 0);
    const maxYield = isLongevity ? 3 : (hasVanMocTP ? 4 : 3);

    // Kiểm tra sức chứa túi đồ trường hợp xấu nhất trước khi roll (Review Focus #3)
    const replant = Boolean(options && options.replant);
    const mainQtyNeeded = replant ? (maxYield - 1) : maxYield;
    const nhanVat = state.run.nhanVat;
    const tuiDo = (nhanVat.tuiDo && typeof nhanVat.tuiDo === "object") ? nhanVat.tuiDo : {};
    let slotsNeeded = 0;
    const currentMainCount = Number(tuiDo[plant.itemId]) || 0;
    if (mainQtyNeeded > 0 && currentMainCount <= 0) {
      slotsNeeded += 1;
    }
    if (!isLongevity && mutChance > 0) {
      slotsNeeded += 1;
    }

    const tuiDoMod = linhDienResolveTuiDoMod(state, deps);
    const availableSlots = linhDienGetAvailableBagSlots(state, nhanVat, tuiDoMod);
    if (availableSlots < slotsNeeded) {
      return "Túi đồ không đủ chỗ chứa sản lượng tối đa khi thu hoạch.";
    }

    // Roll đột biến & sản lượng
    const rng = (options && typeof options.rng === "function") ? options.rng : Math.random;
    const isMutated = rng() < mutChance;
    let actualYield = 2;
    let bonusItemId = null;

    if (isLongevity) {
      if (isMutated) {
        const roll3 = rng() < 0.35;
        actualYield = roll3 ? 3 : 2;
      } else {
        actualYield = 2;
      }
    } else {
      if (isMutated) {
        actualYield = maxYield;

        const rollBonus = rng() < 0.20;
        if (rollBonus) {
          const candidates = linhDienFindBonusHerbCandidates(herbItem, itemsRepo);
          if (candidates.length > 0) {
            const picked = candidates[Math.floor(rng() * candidates.length)];
            bonusItemId = picked.id;
          }
        }
      } else {
        actualYield = 2;
      }
    }

    // Trao vật phẩm vào túi
    if (replant) {
      const toBagQty = actualYield - 1;
      if (toBagQty > 0) {
        linhDienGiveBagItem(state, plant.itemId, toBagQty, deps);
      }
      if (bonusItemId) {
        linhDienGiveBagItem(state, bonusItemId, 1, deps);
      }
      plant.progress = 0;
      plant.feedCount = 0;
      plant.mutationBonus = 0;
      plant.lastTickYear = Number(state.run.nam) || 0;
    } else {
      linhDienGiveBagItem(state, plant.itemId, actualYield, deps);
      if (bonusItemId) {
        linhDienGiveBagItem(state, bonusItemId, 1, deps);
      }
      garden.plants.splice(plantIdx, 1);
    }

    const herbName = (herbItem && herbItem.ten) || plant.itemId;
    const bonusItem = bonusItemId ? (linhDienGetItem(itemsRepo, bonusItemId) || { ten: bonusItemId }) : null;
    const bonusName = bonusItem ? (bonusItem.ten || bonusItemId) : "";
    const showMutLog = isLongevity ? (actualYield > 2) : isMutated;

    if (options && typeof options === "object") {
      const harvestRecord = {
        plantUid: plant.uid,
        itemId: plant.itemId,
        herbName,
        actualYield,
        toBagQty: replant ? Math.max(0, actualYield - 1) : actualYield,
        replanted: replant,
        isMutated: Boolean(showMutLog),
        bonusItemId: bonusItemId || null,
        bonusName: bonusName || ""
      };
      options.lastResult = harvestRecord;
      if (Array.isArray(options.results)) {
        options.results.push(harvestRecord);
      }
    }

    if (Array.isArray(state.run.log)) {
      state.run.log.push({
        nam: state.run.nam,
        text: `Thu hoạch ${actualYield} ${herbName}${bonusItemId ? ` và nhận thêm 1 ${bonusName}` : ""}${showMutLog ? " (Đột biến!)" : ""}.`
      });
    }

    return undefined;
  }

  function harvestAllMatureLinhDienAction(state, slot, options, deps) {
    if (!state || !state.run) return "Trạng thái run không hợp lệ.";
    const garden = ensureDongPhuGarden(state, slot, deps);
    if (!garden) return "Không tìm thấy bàn cờ Linh điền.";

    const itemsRepo = linhDienResolveItemsRepo(state, deps);
    const ttInstance = (deps && deps.tt) || (typeof tt !== "undefined" ? tt : null);
    advanceGardenProgress(garden, state.run.nam, itemsRepo, ttInstance);

    const maturePlants = garden.plants.filter(p => (Number(p.progress) || 0) >= 1);
    if (maturePlants.length === 0) {
      return "Không có Linh dược nào đã chín để thu hoạch.";
    }

    if (options && typeof options === "object" && !Array.isArray(options.results)) {
      options.results = [];
    }

    let harvestedCount = 0;
    for (let i = 0; i < maturePlants.length; i++) {
      const plant = maturePlants[i];
      const err = harvestLinhDienPlantAction(state, slot, plant.uid, options, deps);
      if (err) {
        if (harvestedCount > 0) {
          if (options && typeof options === "object") {
            options.stoppedByFullBag = true;
          }
          if (Array.isArray(state.run.log)) {
            state.run.log.push({
              nam: state.run.nam,
              text: `Đã thu hoạch ${harvestedCount} Linh dược. Túi đồ đã đầy, tạm dừng thu hoạch các cây còn lại.`
            });
          }
          return undefined;
        }
        return err;
      }
      harvestedCount++;
    }

    return undefined;
  }
  // ===== src/features/linh-dien/hooks.js =====
// [Tính năng] Hook vòng đời Động phủ, từ chối đặt trận Dục Linh ở slot cũ, điều hướng gieo trồng/thu hoạch và di dời save cũ.
// Cung cấp: hasPendingDucLinhDongPhuMigration, migrateDucLinhFromDongPhuFormations, handleBoDongPhuCheckAndRefund, runLinhDienAction, hookLinhDien
// Phụ thuộc: getDucLinhFormationSpec (features/linh-dien/synergy.js), ensureLinhDienRootState, ensureDongPhuGarden, linhDienGetItem, linhDienCanBagFitAdditions, linhDienGiveBagItem, harvestAllMatureLinhDienAction (features/linh-dien/garden.js), safeOverride (core/utils.js), installCoreModuleProxy (features/shop-price/shop-hook.js)

  function countDucLinhInDongPhu(dongPhu) {
    if (!dongPhu || typeof dongPhu !== "object") return 0;
    const fields = ["tran", "tran_ban", "tranPhap", "tran_phap"];
    let count = 0;
    for (let f = 0; f < fields.length; f++) {
      const val = dongPhu[fields[f]];
      if (!val) continue;
      if (Array.isArray(val)) {
        for (let i = 0; i < val.length; i++) {
          const entry = val[i];
          const id = typeof entry === "string" ? entry : (entry && (entry.itemId || entry.id || entry.item));
          if (id && getDucLinhFormationSpec(id)) count++;
        }
      } else {
        const id = typeof val === "string" ? val : (val && (val.itemId || val.id || val.item));
        if (id && getDucLinhFormationSpec(id)) count++;
      }
    }
    return count;
  }

  /**
   * Kiểm tra xem có Động phủ nào của người chơi còn Trận bàn duc_linh chưa di dời hay không.
   */
  function hasPendingDucLinhDongPhuMigration(stateOrRun, deps) {
    if (!stateOrRun || typeof stateOrRun !== "object") return false;
    const run = stateOrRun.run || stateOrRun;
    if (!run || typeof run !== "object") return false;
    let targetSlots = [];
    if (run.noiChon && typeof run.noiChon === "object") {
      targetSlots = Object.keys(run.noiChon);
    }
    if (run.viTri && !targetSlots.includes(String(run.viTri))) {
      targetSlots.push(String(run.viTri));
    }
    if (targetSlots.length === 0) {
      targetSlots = ["1"];
    }
    for (const sKey of targetSlots) {
      const noiSlot = run.noiChon && run.noiChon[sKey];
      const dongPhu = (noiSlot && noiSlot.dongPhu) || (sKey === String(run.viTri || "1") ? (run.dongPhu || stateOrRun.dongPhu) : null);
      if (dongPhu && countDucLinhInDongPhu(dongPhu) > 0) return true;
    }
    return false;
  }

  /**
   * Di dời toàn bộ Trận bàn duc_linh ra khỏi slot Động phủ cũ (dongPhu.tran / tran_ban / tranPhap / tran_phap)
   * Trả về túi đồ, nếu túi đầy thì chuyển vào pendingMigration của Linh Điền Đồ.
   */
  function migrateDucLinhFromDongPhuFormations(state, slot, deps) {
    if (!state || !state.run) return 0;
    const run = state.run;
    let migratedCount = 0;

    let targetSlots = [];
    if (slot !== undefined && slot !== null) {
      targetSlots = [String(slot)];
    } else {
      if (run.noiChon && typeof run.noiChon === "object") {
        targetSlots = Object.keys(run.noiChon);
      }
      if (run.viTri && !targetSlots.includes(String(run.viTri))) {
        targetSlots.push(String(run.viTri));
      }
      if (targetSlots.length === 0) {
        targetSlots = ["1"];
      }
    }

    for (const sKey of targetSlots) {
      const noiSlot = run.noiChon && run.noiChon[sKey];
      const dongPhu = (noiSlot && noiSlot.dongPhu) || (sKey === String(run.viTri || "1") ? (run.dongPhu || state.dongPhu) : null);
      if (!dongPhu || typeof dongPhu !== "object") continue;

      const count = countDucLinhInDongPhu(dongPhu);
      if (count > 0) {
        ensureDongPhuGarden(state, sKey, deps);
        migratedCount += count;
      }
    }

    return migratedCount;
  }

  /**
   * Kiểm tra điều kiện bỏ Động phủ (boDongPhu):
   * Chặn nếu bàn cờ còn Trận nhãn duc_linh và túi không đủ chỗ hoàn trả.
   * Khi đủ chỗ thì hoàn trả nguyên vẹn toàn bộ Trận nhãn và xóa garden[slotKey].
   */
  function handleBoDongPhuCheckAndRefund(state, slot, host) {
    let targetState = state;
    let targetSlot = slot;
    if (!targetState || typeof targetState !== "object" || (!targetState.run && !targetState.nhanVat)) {
      targetSlot = state;
      try {
        if (host && typeof host.state === "function") targetState = host.state();
      } catch {}
    }
    if (!targetState || !targetState.run) return true;

    const slotKey = String(targetSlot !== undefined && targetSlot !== null ? targetSlot : (targetState.run.viTri || "1"));
    const garden = targetState.run.tuNgheLinhDien && targetState.run.tuNgheLinhDien.gardens && targetState.run.tuNgheLinhDien.gardens[slotKey];
    if (!garden) return true;

    const placedFormations = (garden.formations || []).map(f => f.itemId).filter(id => Boolean(getDucLinhFormationSpec(id)));
    const pendingFormations = (garden.pendingMigration || []).map(p => p.itemId).filter(id => Boolean(getDucLinhFormationSpec(id)));
    const allFormationsToRefund = [...placedFormations, ...pendingFormations];

    if (allFormationsToRefund.length > 0) {
      if (!linhDienCanBagFitAdditions(targetState, allFormationsToRefund)) {
        const toastFn = (host && host.ui && host.ui.toast) || (typeof window !== "undefined" && window.tuTien && window.tuTien.ui && window.tuTien.ui.toast);
        const msg = "Túi đồ không đủ chỗ chứa Trận nhãn Dục Linh hoàn trả. Vui lòng dọn túi trước khi bỏ Động phủ.";
        if (toastFn) toastFn(msg);
        if (Array.isArray(targetState.run.log)) {
          targetState.run.log.push({ nam: targetState.run.nam || 0, text: msg });
        }
        return false;
      }
      for (const formId of allFormationsToRefund) {
        linhDienGiveBagItem(targetState, formId, 1);
      }
    }

    delete targetState.run.tuNgheLinhDien.gardens[slotKey];
    return true;
  }

  /**
   * Helper an toàn commit hành động Linh Điền qua actKinhMach, act, hoặc dev trên tt.game.
   */
    function runLinhDienAction(tt, actionFn, tag) {
    if (typeof actionFn !== "function") return null;
    const globalTt = typeof window !== "undefined" && window.tuTien ? window.tuTien : null;
    const game = (tt && tt.game) || (globalTt && globalTt.game) || null;
    if (!game) return null;

    const prepareState = st => {
      if (!st || typeof st !== "object") return;
      if (!st.run || typeof st.run !== "object") st.run = {};
      if (!Array.isArray(st.run.log)) st.run.log = [];
      if (!st.run.nhanVat || typeof st.run.nhanVat !== "object") st.run.nhanVat = {};
      if (!st.run.nhanVat.tuiDo || typeof st.run.nhanVat.tuiDo !== "object") st.run.nhanVat.tuiDo = {};
      if (!Array.isArray(st.run.nhanVat.xepTui)) st.run.nhanVat.xepTui = [];
      ensureLinhDienRootState(st.run);
    };

    let result = undefined;
    if (typeof game.dev === "function") {
      game.dev(state => {
        prepareState(state);
        try {
          result = actionFn(state);
        } catch (err) {
          console.error("[Linh Điền] Lỗi khi thực thi action:", tag, err);
          result = err && err.message ? err.message : String(err);
        }
      });
      return result;
    }
    if (typeof game.state === "function") {
      try {
        const st = game.state();
        prepareState(st);
        result = actionFn(st);
      } catch (err) {
        console.error("[Linh Điền] Lỗi khi thực thi action:", tag, err);
        result = err && err.message ? err.message : String(err);
      }
      return result;
    }
    return null;
  }

  /**
   * Hook hệ thống Linh Điền vào engine game:
   * - core["progress/dong_phu"].boDongPhu qua installCoreModuleProxy
   * - tt.game.placeFormation (từ chối duc_linh)
   * - tt.game.gieoLinhDien & harvestHerbs (hướng dẫn/chuyển sang Linh Điền Đồ)
   * - tt.game.boDongPhu (nếu có trên game)
   */
  function hookLinhDien(tt) {
    const globalTt = typeof window !== "undefined" && window.tuTien ? window.tuTien : null;
    let hooked = false;

    // 1. Hook core["progress/dong_phu"].boDongPhu
    const coreHolders = [];
    if (tt && tt.core && typeof tt.core === "object") coreHolders.push(tt.core);
    if (globalTt && globalTt.core && typeof globalTt.core === "object" && !coreHolders.includes(globalTt.core)) {
      coreHolders.push(globalTt.core);
    }

    for (const core of coreHolders) {
      const dpMod = core["progress/dong_phu"];
      if (dpMod && typeof dpMod === "object" && !dpMod._tuNgheLinhDienDongPhuHooked) {
        const origBoDongPhu = typeof dpMod.boDongPhu === "function" ? dpMod.boDongPhu.bind(dpMod) : null;
        if (origBoDongPhu) {
          installCoreModuleProxy(core, "progress/dong_phu", "_tuNgheLinhDienDongPhuHooked", {
            boDongPhu(state, slot, ...args) {
              const res = handleBoDongPhuCheckAndRefund(state, slot, tt);
              if (res === false) {
                return false;
              }
              return origBoDongPhu.call(this, state, slot, ...args);
            }
          });
          hooked = true;
        }
      }
    }

    // 2. Hook gameHolders: placeFormation, gieoLinhDien, harvestHerbs, boDongPhu
    const gameHolders = [];
    if (tt && tt.game && typeof tt.game === "object") gameHolders.push({ host: tt, game: tt.game });
    if (globalTt && globalTt.game && typeof globalTt.game === "object" && !gameHolders.some(h => h.game === globalTt.game)) {
      gameHolders.push({ host: globalTt, game: globalTt.game });
    }

    for (const { host, game } of gameHolders) {
      if (!game || game._tuNgheLinhDienGameHooked) continue;

      const getReadState = () => {
        try {
          if (typeof game.state === "function") return game.state();
          if (typeof host.state === "function") return host.state();
        } catch {}
        return null;
      };

      const hooks = {};

      if (typeof game.placeFormation === "function") {
        const origPlaceFormation = game.placeFormation.bind(game);
        hooks.placeFormation = function(...args) {
          let isDucLinh = false;
          for (const arg of args) {
            if (!arg) continue;
            if (typeof arg === "string" && getDucLinhFormationSpec(arg)) {
              isDucLinh = true;
              break;
            }
            if (typeof arg === "object") {
              if (arg.tran_phap && arg.tran_phap.kieu === "duc_linh") {
                isDucLinh = true;
                break;
              }
              if (getDucLinhFormationSpec(arg.itemId || arg.id || arg.item)) {
                isDucLinh = true;
                break;
              }
            }
          }
          if (isDucLinh) {
            const toastFn = (host && host.ui && host.ui.toast) || (globalTt && globalTt.ui && globalTt.ui.toast);
            const msg = "Trận bàn Dục Linh chỉ có thể đặt trực tiếp trên bàn cờ Linh Điền Đồ.";
            if (toastFn) toastFn(msg);
            const st = getReadState();
            if (st && st.run && Array.isArray(st.run.log)) {
              st.run.log.push({ nam: st.run.nam || 0, text: msg });
            }
            return false;
          }
          return origPlaceFormation.apply(this, args);
        };
      }

      if (typeof game.gieoLinhDien === "function") {
        hooks.gieoLinhDien = function(...args) {
          const toastFn = (host && host.ui && host.ui.toast) || (globalTt && globalTt.ui && globalTt.ui.toast);
          const msg = "Động phủ đã chuyển sang cơ chế xếp hình Linh Điền Đồ. Vui lòng mở giao diện Linh Điền Đồ để gieo trồng.";
          if (toastFn) toastFn(msg);
          const st = getReadState();
          if (st && st.run && Array.isArray(st.run.log)) {
            st.run.log.push({ nam: st.run.nam || 0, text: msg });
          }
          return false;
        };
      }

      if (typeof game.harvestHerbs === "function") {
        hooks.harvestHerbs = function(...args) {
          const slot = args[0];
          let harvestResult = null;
          const commitFn = typeof game.act === "function"
            ? game.act.bind(game)
            : (typeof game.dev === "function" ? game.dev.bind(game) : null);

          if (commitFn) {
            commitFn(st => {
              if (st && st.run && st.run.tuNgheLinhDien && st.run.tuNgheLinhDien.gardens) {
                const sKey = String(slot !== undefined && slot !== null ? slot : (st.run.viTri || "1"));
                if (st.run.tuNgheLinhDien.gardens[sKey]) {
                  harvestResult = harvestAllMatureLinhDienAction(st, sKey, { replant: false });
                }
              }
            });
          }
          const toastFn = (host && host.ui && host.ui.toast) || (globalTt && globalTt.ui && globalTt.ui.toast);
          if (toastFn) {
            toastFn("Động phủ đã chuyển sang cơ chế Linh Điền Đồ. Đã kiểm tra thu hoạch các cây chín.");
          }
          return harvestResult;
        };
      }

      if (typeof game.boDongPhu === "function") {
        const origGameBoDongPhu = game.boDongPhu.bind(game);
        hooks.boDongPhu = function(...args) {
          let st = getReadState();
          let slot = args[0];
          if (args[0] && typeof args[0] === "object" && (args[0].run || args[0].nhanVat)) {
            st = args[0];
            slot = args[1];
          }
          const checkRes = handleBoDongPhuCheckAndRefund(st, slot, host);
          if (checkRes === false) return false;
          return origGameBoDongPhu.apply(this, args);
        };
      }

      let installed = false;
      if (!Object.isFrozen(game) && Object.isExtensible(game)) {
        let allOk = safeOverride(game, "_tuNgheLinhDienGameHooked", true);
        for (const [key, fn] of Object.entries(hooks)) {
          if (!safeOverride(game, key, fn)) {
            allOk = false;
          }
        }
        if (allOk) {
          installed = true;
          hooked = true;
        }
      }

      if (!installed) {
        try {
          const proxyTarget = Object.create(game);
          const gameProxy = new Proxy(proxyTarget, {
            get(target, prop, receiver) {
              if (prop === "_tuNgheLinhDienGameHooked") return true;
              if (Object.prototype.hasOwnProperty.call(hooks, prop)) {
                return hooks[prop];
              }
              const val = Reflect.get(target, prop, receiver);
              return typeof val === "function" ? val.bind(game) : val;
            }
          });
          if (safeOverride(host, "game", gameProxy)) {
            hooked = true;
          }
        } catch {}
      }
    }

    return hooked;
  }
  // ===== src/features/material-recipes/index.js =====
// [Tính năng] Lập chỉ mục ngược bí phương theo nguyên liệu và định dạng tooltip danh sách bí phương cụ thể.
// Cung cấp: MATERIAL_RECIPE_MAX_DISPLAY, MATERIAL_RECIPE_PROF_LABELS, MATERIAL_RECIPE_PROF_SHORT, MATERIAL_RECIPE_GRADE_NAMES, buildMaterialRecipeIndex, countWildcardMaterialUses, getMaterialRecipesSummary, formatMaterialRecipesTooltip, getRecipePreviewData, formatRecipePreviewText
// Phụ thuộc: GRADE_NAMES_BY_GRADE (core/profession.js)

  const MATERIAL_RECIPE_MAX_DISPLAY = 8;

  const MATERIAL_RECIPE_PROF_LABELS = Object.freeze({
    luyen_dan: "Luyện đan",
    che_phu: "Chế phù",
    luyen_bao: "Luyện bảo",
    tran_phap: "Trận pháp"
  });

  const MATERIAL_RECIPE_PROF_SHORT = Object.freeze({
    luyen_dan: "Đan",
    che_phu: "Phù",
    luyen_bao: "Bảo",
    tran_phap: "Trận"
  });

  const MATERIAL_RECIPE_GRADE_NAMES = Object.freeze({
    1: "Phàm phẩm",
    2: "Hoàng phẩm",
    3: "Huyền phẩm",
    4: "Địa phẩm",
    5: "Thiên phẩm",
    6: "Tiên phẩm",
    7: "Thần phẩm"
  });

  const materialRecipeIndexCache = typeof WeakMap === "function" ? new WeakMap() : null;

  function toRepoList(repo) {
    if (!repo) return [];
    if (typeof repo.values === "function") return [...repo.values()];
    if (Array.isArray(repo)) return repo;
    if (typeof repo === "object") return Object.values(repo);
    return [];
  }

  function getRepoItem(itemsRepo, itemId) {
    if (!itemsRepo || !itemId) return null;
    if (typeof itemsRepo.get === "function") {
      try {
        return itemsRepo.get(itemId) || null;
      } catch {
        return null;
      }
    }
    if (typeof itemsRepo === "object") return itemsRepo[itemId] || null;
    return null;
  }

  /**
   * Lập chỉ mục ngược: itemId -> danh sách bí phương sử dụng nguyên liệu đó làm chủ liệu hoặc phụ liệu đích danh.
   */
  function buildMaterialRecipeIndex(dpRepo, itemsRepo) {
    if (!dpRepo) return new Map();

    if (materialRecipeIndexCache && typeof dpRepo === "object") {
      const cached = materialRecipeIndexCache.get(dpRepo);
      if (cached && cached.itemsRepo === itemsRepo) {
        return cached.index;
      }
    }

    const index = new Map();
    const recipes = toRepoList(dpRepo);

    const addEntry = (matId, recipeId, ten, nghe, pham, role, so) => {
      if (!matId) return;
      let list = index.get(matId);
      if (!list) {
        list = [];
        index.set(matId, list);
      }
      const existing = list.find(e => e.recipeId === recipeId);
      if (existing) {
        if (role === "chu" && existing.role !== "chu") {
          existing.role = "chu";
          existing.so = so;
        } else if (existing.role === role) {
          existing.so += so;
        }
        return;
      }
      list.push({
        recipeId,
        ten,
        nghe,
        pham,
        role,
        so
      });
    };

    for (const dp of recipes) {
      if (!dp || typeof dp !== "object" || !dp.id) continue;
      const outItem = dp.ra ? getRepoItem(itemsRepo, dp.ra) : null;
      const ten = dp.ten || (outItem && outItem.ten) || dp.id;
      const pham = Number(
        dp.pham ?? dp.pham_cap ?? (outItem && (outItem.pham_cap ?? outItem.pham))
      ) || 0;
      const nghe = dp.nghe || "";

      if (Array.isArray(dp.chu)) {
        for (const req of dp.chu) {
          if (!req || typeof req !== "object") continue;
          const matId = req.id || req.vat_pham;
          if (!matId) continue;
          addEntry(matId, dp.id, ten, nghe, pham, "chu", Math.max(1, Number(req.so) || 1));
        }
      }

      if (Array.isArray(dp.phu)) {
        for (const req of dp.phu) {
          if (!req || typeof req !== "object") continue;
          const matId = req.id || req.vat_pham;
          if (!matId) continue;
          addEntry(matId, dp.id, ten, nghe, pham, "phu", Math.max(1, Number(req.so) || 1));
        }
      }
    }

    if (materialRecipeIndexCache && typeof dpRepo === "object") {
      materialRecipeIndexCache.set(dpRepo, { itemsRepo, index });
    }

    return index;
  }

  /**
   * Đếm số bí phương theo từng nghề có thể dùng `item` làm phụ liệu theo hệ/loại (không đích danh ID).
   */
  function countWildcardMaterialUses(item, dpRepo) {
    const counts = { luyen_dan: 0, che_phu: 0, luyen_bao: 0, tran_phap: 0 };
    if (!item || !dpRepo) return counts;

    const itemHe = Array.isArray(item.he) ? item.he : (item.he ? [item.he] : []);
    const recipes = toRepoList(dpRepo);

    for (const dp of recipes) {
      if (!dp || typeof dp !== "object" || !Array.isArray(dp.phu)) continue;
      const nghe = dp.nghe;
      if (!nghe || !(nghe in counts)) continue;

      let matched = false;
      for (const req of dp.phu) {
        if (!req || typeof req !== "object") continue;
        if (req.id || req.vat_pham) continue;
        if (req.loai && req.loai !== item.loai) continue;
        const reqHe = Array.isArray(req.he) ? req.he : (req.he ? [req.he] : []);
        if (reqHe.length > 0 && !itemHe.some(h => reqHe.includes(h))) continue;
        if (req.loai || reqHe.length > 0) {
          matched = true;
          break;
        }
      }

      if (matched) counts[nghe]++;
    }

    return counts;
  }

  function getMaterialRecipesSummary(itemId, dpRepo, itemsRepo, nhanVat) {
    const item = getRepoItem(itemsRepo, itemId);
    const index = buildMaterialRecipeIndex(dpRepo, itemsRepo);
    const rawList = (itemId && index.get(itemId)) || [];

    const learnedSet = new Set(
      Array.isArray(nhanVat && nhanVat.donPhuong) ? nhanVat.donPhuong : []
    );

    const byProfession = { luyen_dan: 0, che_phu: 0, luyen_bao: 0, tran_phap: 0 };
    const recipes = rawList.map(entry => {
      if (entry.nghe && entry.nghe in byProfession) {
        byProfession[entry.nghe]++;
      }
      return {
        recipeId: entry.recipeId,
        ten: entry.ten,
        nghe: entry.nghe,
        pham: entry.pham,
        role: entry.role,
        so: entry.so,
        learned: learnedSet.has(entry.recipeId)
      };
    });

    recipes.sort((a, b) => {
      if (a.learned !== b.learned) return a.learned ? -1 : 1;
      if (a.role !== b.role) return a.role === "chu" ? -1 : 1;
      const gA = a.pham || 99;
      const gB = b.pham || 99;
      if (gA !== gB) return gA - gB;
      return String(a.ten).localeCompare(String(b.ten), "vi");
    });

    const learnedCount = recipes.reduce((acc, r) => acc + (r.learned ? 1 : 0), 0);
    const wildcardByProfession = countWildcardMaterialUses(item, dpRepo);

    return {
      itemId,
      item,
      total: recipes.length,
      learnedCount,
      byProfession,
      recipes,
      wildcardByProfession
    };
  }

  function formatProfessionCountParts(counts) {
    const order = ["luyen_dan", "che_phu", "luyen_bao", "tran_phap"];
    const parts = [];
    for (const ngheId of order) {
      const n = Number(counts && counts[ngheId]) || 0;
      if (n > 0) {
        parts.push(`${n} ${MATERIAL_RECIPE_PROF_SHORT[ngheId] || ngheId}`);
      }
    }
    return parts;
  }

  function formatMaterialRecipesTooltip(itemId, dpRepo, itemsRepo, nhanVat, options = {}) {
    const maxItems = Math.max(1, Number(options.maxItems) || MATERIAL_RECIPE_MAX_DISPLAY);
    const summary = getMaterialRecipesSummary(itemId, dpRepo, itemsRepo, nhanVat);
    const itemName = (summary.item && summary.item.ten) || itemId || "Nguyên liệu";
    const specificParts = formatProfessionCountParts(summary.byProfession);
    const wildcardParts = formatProfessionCountParts(summary.wildcardByProfession);

    const lines = [];
    if (summary.total > 0) {
      lines.push(`Bí phương dùng ${itemName} (${specificParts.join(" · ")}):`);
      const visible = summary.recipes.slice(0, maxItems);
      for (const r of visible) {
        const mark = r.learned ? "✓" : "○";
        const profLabel = MATERIAL_RECIPE_PROF_LABELS[r.nghe] || r.nghe || "Nghề";
        const gradeLabel =
          MATERIAL_RECIPE_GRADE_NAMES[r.pham] ||
          (typeof GRADE_NAMES_BY_GRADE !== "undefined" && GRADE_NAMES_BY_GRADE[r.pham]) ||
          (r.pham > 0 ? `Phẩm ${r.pham}` : "");
        const roleLabel = r.role === "chu" ? "Chủ liệu" : "Phụ liệu";
        const qtyText = r.so > 1 ? ` ×${r.so}` : "";
        const meta = [gradeLabel, r.learned ? "" : "chưa học"].filter(Boolean).join(" · ");
        const metaText = meta ? ` (${meta})` : "";
        lines.push(`• ${mark} [${profLabel}] ${r.ten}${metaText} · ${roleLabel}${qtyText}`);
      }
      if (summary.total > maxItems) {
        lines.push(`... và ${summary.total - maxItems} bí phương khác`);
      }
      if (wildcardParts.length > 0) {
        lines.push(`Ngoài ra làm phụ liệu theo hệ/loại: ${wildcardParts.join(" · ")}.`);
      }
    } else {
      lines.push(`Bí phương dùng ${itemName}:`);
      lines.push("• Không có bí phương dùng làm chủ liệu hoặc phụ liệu đích danh.");
      if (wildcardParts.length > 0) {
        lines.push(`• Có thể làm phụ liệu theo hệ/loại: ${wildcardParts.join(" · ")}.`);
      }
      if (summary.item && (summary.item.loai === "linh_duoc" || summary.item.loai === "yeu_tai" || summary.item.loai === "nguyen_lieu")) {
        lines.push("• Có thể dùng làm dẫn dược theo hệ.");
      }
    }

    return lines.join("\n");
  }

  const MATERIAL_KIND_LABELS = Object.freeze({
    linh_duoc: "Linh dược",
    yeu_tai: "Yêu tài",
    nguyen_lieu: "Nguyên liệu"
  });

  const MATERIAL_ELEMENT_LABELS = Object.freeze({
    kim: "Kim",
    moc: "Mộc",
    thuy: "Thủy",
    hoa: "Hỏa",
    tho: "Thổ",
    am: "Âm",
    duong: "Dương",
    loi: "Lôi",
    phong: "Phong",
    bang: "Băng"
  });

  function formatIngredientRequirement(req, itemsRepo, tuiDo) {
    if (!req || typeof req !== "object") return null;
    const need = Math.max(1, Number(req.so) || 1);
    const matId = req.id || req.vat_pham;
    if (matId) {
      const matItem = getRepoItem(itemsRepo, matId);
      const matName = (matItem && matItem.ten) || matId;
      if (tuiDo && typeof tuiDo === "object") {
        const have = Number(tuiDo[matId]) || 0;
        return `${matName} ×${need} (có ${have})`;
      }
      return `${matName} ×${need}`;
    }

    const loaiLabel = MATERIAL_KIND_LABELS[req.loai] || req.loai || "Nguyên liệu";
    const reqHe = Array.isArray(req.he) ? req.he : (req.he ? [req.he] : []);
    if (reqHe.length > 0) {
      const heText = reqHe.map(h => MATERIAL_ELEMENT_LABELS[h] || h).join("/");
      return `${loaiLabel} (hệ ${heText}) ×${need}`;
    }
    return `${loaiLabel} ×${need}`;
  }

  const STAT_LABELS = Object.freeze({
    linh_luc: "Linh lực",
    khi_huyet: "Khí huyết",
    can_cot: "Căn cốt",
    than_thuc: "Thần thức",
    ngo_tinh: "Ngộ tính",
    khi_van: "Khí vận",
    than_phap: "Thân pháp",
    giap: "Giáp",
    phong_thu: "Phòng thủ",
    giam_sat_thuong: "Giảm sát thương",
    ne_tranh: "Né tránh",
    bao_kich: "Bạo kích",
    phan_don: "Phản đòn",
    hoi_mau: "Hồi khí huyết",
    hoi_linh_luc: "Hồi linh lực"
  });

  const FORMATION_STAT_SUMMARY = Object.freeze({
    sat: "Sát trận: đòn đơn lan 30% sang 2 mục tiêu",
    ngu_hanh: "Ngũ hành: đòn đúng hệ +20% sát thương",
    pha_thuan: "Phá thuẫn: hộ thuẫn phe địch −50%",
    dan_linh: "Dẫn linh: tỉ lệ khống chế & hiệu ứng hại +15%",
    tan_linh: "Tán linh: linh lực sinh mỗi lượt của địch −25%",
    tuyet_sinh: "Tuyệt sinh: hồi khí huyết của địch −50%",
    me: "Mê trận: 20% địch đánh nhầm đồng bọn",
    duc_linh: "Dục linh: cây Linh điền chín nhanh 30%–55%",
    phong_ho: "Phòng hộ: giảm 50% bị quấy phá & mất trộm",
    tu_linh: "Tụ linh: linh khí bế quan +1 bậc",
    huyet_te: "Huyết tế: hồi 10% linh lực tối đa khi hạ địch",
    cau_hon: "Câu hồn: địch ngã đứng dậy đánh giúp 2 lượt (tối đa 2)",
    khon: "Khốn trận: chặn địch chạy trốn, tăng tỉ lệ thu phục",
    toa_linh: "Tỏa linh: chặn địch gọi thêm viện binh",
    truyen_tong: "Truyền tống: tầm dịch chuyển 4.000 dặm"
  });

  function formatStatValue(key, val) {
    const label = STAT_LABELS[key] || key;
    if (Math.abs(val) > 0 && Math.abs(val) < 1 && /giam|ne|bao|khang|phan|ti_le|he_so/i.test(key)) {
      return `${label} ${val >= 0 ? "+" : ""}${Math.round(val * 100)}%`;
    }
    return `${label} ${val >= 0 ? "+" : ""}${val}`;
  }

  function formatChieuStats(c, parts) {
    if (!c || typeof c !== "object") return;
    if (c.uy !== undefined && Number(c.uy) > 0) parts.push(`Uy lực ${c.uy}`);
    if (typeof c.controlChance === "number" && c.controlChance > 0) {
      parts.push(`Khống chế ${Math.round(c.controlChance * 100)}%`);
    }
    if (typeof c.shieldTurns === "number" && c.shieldTurns > 0) {
      parts.push(`Khiên ${c.shieldTurns} lượt`);
    }
    if (Array.isArray(c.effects) && c.effects.length > 0) {
      const effNames = c.effects.map(e => (e && (e.type || e.kind || e.id)) || "").filter(Boolean);
      if (effNames.length > 0) parts.push(`Hiệu ứng: ${effNames.join(", ")}`);
    }
  }

  function formatObjectiveItemStats(outItem) {
    if (!outItem || typeof outItem !== "object") return "";
    const parts = [];

    if (outItem.dot_pha && typeof outItem.dot_pha === "object" && typeof outItem.dot_pha.ti_le === "number") {
      parts.push(`Tỉ lệ đột phá +${Math.round(outItem.dot_pha.ti_le * 100)}%`);
    }

    if (outItem.tu_luyen && typeof outItem.tu_luyen === "object" && typeof outItem.tu_luyen.toc_do === "number") {
      const td = outItem.tu_luyen.toc_do;
      parts.push(td <= 2 ? `Tốc độ bế quan +${Math.round(td * 100)}%` : `Tốc độ bế quan ×${td}`);
    }

    if (Array.isArray(outItem.dung)) {
      for (const d of outItem.dung) {
        if (!d || typeof d !== "object") continue;
        if (typeof d.tho_nguyen === "number") parts.push(`Thọ nguyên +${d.tho_nguyen} năm`);
        if (typeof d.tu_vi === "number") parts.push(`Tu vi +${d.tu_vi} năm`);
        if (typeof d.heal === "number") parts.push(`Hồi thương thế +${d.heal}`);
        if (typeof d.tam_ma === "number") parts.push(`Tâm ma ${d.tam_ma >= 0 ? "+" : ""}${d.tam_ma}`);
        if (d.heal_breakthrough_scar !== undefined) parts.push("Vá thương tích đạo cơ");
        if (d.dinh_nhan !== undefined) parts.push("Định nhan (giữ dung mạo)");
        if (d.pha_binh_canh !== undefined) parts.push("Phá bình cảnh");
        if (typeof d.do_duong === "number") parts.push(`Dò đường ${d.do_duong} lượt`);
        if (typeof d.tranh_hiem === "number") parts.push(`Tránh hiểm ${d.tranh_hiem} lượt`);
        if (typeof d.truyen_am === "number") parts.push(`Truyền âm ${d.truyen_am} dặm`);
        if (d.dung_truyen_tong_phu && typeof d.dung_truyen_tong_phu.tam === "number") {
          parts.push(`Truyền tống ${d.dung_truyen_tong_phu.tam} dặm`);
        }
        if (d.stat && typeof d.stat === "object") {
          for (const [k, val] of Object.entries(d.stat)) {
            if (typeof val === "number") parts.push(formatStatValue(k, val));
          }
        }
      }
    }

    if (outItem.tran && typeof outItem.tran === "object") {
      const t = outItem.tran;
      if (typeof t.khi_huyet === "number") {
        parts.push(t.khi_huyet <= 1 ? `Hồi ${Math.round(t.khi_huyet * 100)}% khí huyết` : `Hồi +${t.khi_huyet} khí huyết`);
      }
      if (typeof t.linh_luc === "number") parts.push(`Hồi +${t.linh_luc} linh lực`);
      if (typeof t.bao_phat === "number") parts.push(`Bạo phát +${t.bao_phat} lượt`);
      if (typeof t.thuan === "number") {
        parts.push(t.thuan <= 1 ? `Hộ thuẫn ${Math.round(t.thuan * 100)}%` : `Hộ thuẫn ${t.thuan}`);
      }
      if (t.bo_chay === true) parts.push("Bỏ chạy khỏi trận");
      if (t.chieu && typeof t.chieu === "object") {
        formatChieuStats(t.chieu, parts);
      }
    }

    if (outItem.chieu && typeof outItem.chieu === "object") {
      formatChieuStats(outItem.chieu, parts);
    }

    if (typeof outItem.linh_luc === "number") {
      parts.push(`Linh lực +${outItem.linh_luc}`);
    }

    if (outItem.bi_dong && typeof outItem.bi_dong === "object") {
      for (const [k, val] of Object.entries(outItem.bi_dong)) {
        if (typeof val === "number") parts.push(formatStatValue(k, val));
      }
    }

    if (outItem.tran_phap && typeof outItem.tran_phap === "object") {
      const tpDesc = FORMATION_STAT_SUMMARY[outItem.tran_phap.kieu];
      if (tpDesc) parts.push(tpDesc);
    }

    if (outItem.loai === "dung_cu" || outItem.dung_cu) {
      const g = Number(outItem.pham_cap ?? outItem.pham) || 0;
      const gName = MATERIAL_RECIPE_GRADE_NAMES[g] || (g > 0 ? `Phẩm ${g}` : "");
      parts.push(`Dụng cụ luyện chế${gName ? ` (${gName})` : ""}`);
    }

    if (typeof outItem.di_lai === "number") parts.push(`Tốc độ đi lại ${outItem.di_lai}`);
    if (typeof outItem.tam === "number") parts.push(`Tầm nhìn ${outItem.tam}`);
    if (typeof outItem.tui === "number") parts.push(`Túi +${outItem.tui} ô`);
    if (typeof outItem.tru_vat === "number") parts.push(`Trữ vật ${outItem.tru_vat} ô`);

    return parts.join(" · ");
  }

  function getRecipePreviewData(recipeId, dpRepo, itemsRepo, nhanVat) {
    if (!recipeId || !dpRepo) return null;
    const dp = getRepoItem(dpRepo, recipeId) || toRepoList(dpRepo).find(r => r && r.id === recipeId) || null;
    if (!dp) return null;

    const outItem = dp.ra ? getRepoItem(itemsRepo, dp.ra) : null;
    const ten = dp.ten || (outItem && outItem.ten) || dp.id || recipeId;
    const pham = Number(
      dp.pham ?? dp.pham_cap ?? (outItem && (outItem.pham_cap ?? outItem.pham))
    ) || 0;
    const nghe = dp.nghe || "";
    const learned = Array.isArray(nhanVat && nhanVat.donPhuong) && nhanVat.donPhuong.includes(recipeId);
    const outName = outItem && outItem.ten ? String(outItem.ten).trim() : "";
    const objectiveStats = formatObjectiveItemStats(outItem);
    const moTa = String(objectiveStats || (outItem && outItem.mo_ta) || dp.mo_ta || "").trim();
    const tuiDo = nhanVat && nhanVat.tuiDo;

    const chuList = Array.isArray(dp.chu)
      ? dp.chu.map(req => formatIngredientRequirement(req, itemsRepo, tuiDo)).filter(Boolean)
      : [];
    const phuList = Array.isArray(dp.phu)
      ? dp.phu.map(req => formatIngredientRequirement(req, itemsRepo, tuiDo)).filter(Boolean)
      : [];

    return {
      recipeId,
      ten,
      outName,
      nghe,
      pham,
      learned,
      moTa,
      chuList,
      phuList
    };
  }

  function formatRecipePreviewText(recipeId, dpRepo, itemsRepo, nhanVat) {
    const data = getRecipePreviewData(recipeId, dpRepo, itemsRepo, nhanVat);
    if (!data) return "";

    const profLabel = MATERIAL_RECIPE_PROF_LABELS[data.nghe] || data.nghe || "Nghề";
    const gradeLabel =
      MATERIAL_RECIPE_GRADE_NAMES[data.pham] ||
      (typeof GRADE_NAMES_BY_GRADE !== "undefined" && GRADE_NAMES_BY_GRADE[data.pham]) ||
      (data.pham > 0 ? `Phẩm ${data.pham}` : "");
    const statusLabel = data.learned ? "Đã học" : "Chưa học";
    const meta = [gradeLabel, statusLabel].filter(Boolean).join(" · ");

    const lines = [`[${profLabel}] ${data.ten}${meta ? ` (${meta})` : ""}`];
    if (!data.learned) {
      lines.push("Chưa học bí phương này — không thể xem chi tiết công thức & công dụng.");
      return lines.join("\n");
    }
    if (data.outName && data.outName !== data.ten) {
      lines.push(`Thành phẩm: ${data.outName}`);
    }
    if (data.moTa) {
      lines.push(`Công dụng: ${data.moTa}`);
    }
    if (data.chuList.length > 0) {
      lines.push(`Chủ liệu: ${data.chuList.join(", ")}`);
    }
    if (data.phuList.length > 0) {
      lines.push(`Phụ liệu: ${data.phuList.join(", ")}`);
    }
    return lines.join("\n");
  }
  // ===== src/features/material-pins/index.js =====
// [Tính năng] Quản lý danh sách nguyên liệu được đánh dấu (ghim) theo từng run chơi trên nhân vật.
// Cung cấp: getPinnedMaterialIds, isMaterialPinned, togglePinnedMaterialInChar, setPinnedMaterialsBatchInChar, togglePinnedMaterial, setPinnedMaterialsBatch
// Phụ thuộc: (không có)

  function getPinnedMaterialIds(nhanVat) {
    if (!nhanVat || !Array.isArray(nhanVat.tuNghePinnedMaterials)) return [];
    const out = [];
    const seen = new Set();
    for (const rawId of nhanVat.tuNghePinnedMaterials) {
      const id = typeof rawId === "string" ? rawId.trim() : "";
      if (!id || seen.has(id)) continue;
      seen.add(id);
      out.push(id);
    }
    return out;
  }

  function isMaterialPinned(nhanVat, itemId) {
    const id = typeof itemId === "string" ? itemId.trim() : "";
    if (!id || !nhanVat || !Array.isArray(nhanVat.tuNghePinnedMaterials)) return false;
    return nhanVat.tuNghePinnedMaterials.includes(id);
  }

  function togglePinnedMaterialInChar(nhanVat, itemId) {
    const id = typeof itemId === "string" ? itemId.trim() : "";
    if (!nhanVat || !id) return { pinned: false, list: getPinnedMaterialIds(nhanVat) };
    const current = getPinnedMaterialIds(nhanVat);
    const idx = current.indexOf(id);
    let pinned;
    if (idx >= 0) {
      current.splice(idx, 1);
      pinned = false;
    } else {
      current.push(id);
      pinned = true;
    }
    nhanVat.tuNghePinnedMaterials = current;
    return { pinned, list: current };
  }

  function setPinnedMaterialsBatchInChar(nhanVat, itemIds, pinned = true) {
    if (!nhanVat || !Array.isArray(itemIds)) {
      return { changed: false, list: getPinnedMaterialIds(nhanVat) };
    }
    const current = getPinnedMaterialIds(nhanVat);
    const set = new Set(current);
    let changed = false;

    for (const rawId of itemIds) {
      const id = typeof rawId === "string" ? rawId.trim() : "";
      if (!id) continue;
      if (pinned) {
        if (!set.has(id)) {
          set.add(id);
          current.push(id);
          changed = true;
        }
      } else if (set.has(id)) {
        set.delete(id);
        const idx = current.indexOf(id);
        if (idx >= 0) current.splice(idx, 1);
        changed = true;
      }
    }

    if (changed || !Array.isArray(nhanVat.tuNghePinnedMaterials)) {
      nhanVat.tuNghePinnedMaterials = current;
    }
    return { changed, list: current };
  }

  function togglePinnedMaterial(tt, itemId) {
    const id = typeof itemId === "string" ? itemId.trim() : "";
    if (!tt || !id) return { pinned: false, list: [] };
    let result = { pinned: false, list: [] };
    if (tt.game && typeof tt.game.dev === "function") {
      tt.game.dev(state => {
        const nv = state && state.run && state.run.nhanVat;
        if (!nv) return;
        result = togglePinnedMaterialInChar(nv, id);
      });
      return result;
    }
    const state = typeof tt.state === "function" ? tt.state() : null;
    const nv = state && state.run && state.run.nhanVat;
    if (nv) {
      result = togglePinnedMaterialInChar(nv, id);
    }
    return result;
  }

  function setPinnedMaterialsBatch(tt, itemIds, pinned = true) {
    if (!tt || !Array.isArray(itemIds)) return { changed: false, list: [] };
    let result = { changed: false, list: [] };
    if (tt.game && typeof tt.game.dev === "function") {
      tt.game.dev(state => {
        const nv = state && state.run && state.run.nhanVat;
        if (!nv) return;
        result = setPinnedMaterialsBatchInChar(nv, itemIds, pinned);
      });
      return result;
    }
    const state = typeof tt.state === "function" ? tt.state() : null;
    const nv = state && state.run && state.run.nhanVat;
    if (nv) {
      result = setPinnedMaterialsBatchInChar(nv, itemIds, pinned);
    }
    return result;
  }
  // ===== src/api/talent-api.js =====
// [Tính năng] Quản lý và cung cấp API thao tác dữ liệu thiên phú, tay nghề và thưởng cực phẩm.
// Cung cấp: taoDuLieuMacDinh, chuanHoaGiaTri, taoAPI
// Phụ thuộc: MIN_TIEN_PHU, MAX_TIEN_PHU, NGHE, TALENT_IDS, API_VERSION (core/constants.js), isTalentData, forceCucMode (core/runtime-state.js), ensureTalent (features/talent/roll.js), syncCraftTime (features/craft-time/index.js)

  function taoDuLieuMacDinh() {
    return {
      phienBan: 1,
      thangDo: { min: MIN_TIEN_PHU, max: MAX_TIEN_PHU },
      nghe: {
        luyen_dan: 0,
        che_phu: 0,
        luyen_bao: 0,
        tran_phap: 0
      }
    };
  }

  function chuanHoaGiaTri(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) {
      throw new TypeError("Thiên phú phải là một số hữu hạn.");
    }
    return Math.max(MIN_TIEN_PHU, Math.min(MAX_TIEN_PHU, Math.round(number)));
  }

  function taoAPI(tt) {
    const listeners = new Set();
    const masteryListeners = new Set();

    function layNhanVat() {
      try {
        const st = typeof tt.state === "function" ? tt.state() : null;
        return st && st.run ? st.run.nhanVat : null;
      } catch {
        return null;
      }
    }

    function layDuLieu() {
      const nhanVat = layNhanVat();
      if (!nhanVat || !isTalentData(nhanVat.tuNgheTalent)) {
        throw new Error("Chưa có dữ liệu thiên phú của nhân vật hiện tại.");
      }
      return nhanVat.tuNgheTalent;
    }

    function ghiDuLieu(mutator) {
      if (!tt.game || typeof tt.game.dev !== "function") {
        throw new Error("Game không cung cấp API ghi state nhân vật.");
      }

      tt.game.dev(state => {
        const nhanVat = state && state.run && state.run.nhanVat;
        if (!nhanVat) {
          throw new Error("Chưa có nhân vật hiện tại.");
        }
        ensureTalent(nhanVat);
        mutator(nhanVat.tuNgheTalent);
      });
    }

    function thongBaoThayDoi() {
      const snapshot = { ...layDuLieu().nghe };
      listeners.forEach(listener => {
        try {
          listener(snapshot);
        } catch (error) {
          console.error("[Tứ Nghệ] Lỗi cập nhật giao diện:", error);
        }
      });
    }

    function thongBaoMastery() {
      let mastery;
      try {
        mastery = layNhanVat() && layNhanVat().tuNgheMastery;
      } catch {
        return;
      }
      if (!mastery) return;
      syncCraftTime(tt, mastery);
      masteryListeners.forEach(listener => {
        try {
          listener(JSON.parse(JSON.stringify(mastery)));
        } catch (error) {
          console.error("[Tứ Nghệ] Lỗi cập nhật tay nghề:", error);
        }
      });
    }

    return Object.freeze({
      phienBan: API_VERSION,
      min: MIN_TIEN_PHU,
      max: MAX_TIEN_PHU,
      danhSachNghe: NGHE,

      getAll() {
        return { ...layDuLieu().nghe };
      },

      hasData() {
        const nhanVat = layNhanVat();
        return Boolean(nhanVat && isTalentData(nhanVat.tuNgheTalent));
      },

      getMasteryAll() {
        const nhanVat = layNhanVat();
        return nhanVat && nhanVat.tuNgheMastery
          ? JSON.parse(JSON.stringify(nhanVat.tuNgheMastery))
          : null;
      },

      getBonusAll() {
        const nhanVat = layNhanVat();
        return nhanVat && nhanVat.tuNgheBonus
          ? JSON.parse(JSON.stringify(nhanVat.tuNgheBonus))
          : null;
      },

      getBonus(ngheId) {
        const nhanVat = layNhanVat();
        return nhanVat && nhanVat.tuNgheBonus && nhanVat.tuNgheBonus.nghe
          ? nhanVat.tuNgheBonus.nghe[ngheId] || null
          : null;
      },

      forceCuc(enable = true) {
        forceCucMode = Boolean(enable);
        if (typeof window !== "undefined") {
          window.__tuNgheForceCuc = forceCucMode;
        }
        console.log(`[Tứ Nghệ] Chế độ 100% Cực Phẩm: ${forceCucMode ? "ĐÃ BẬT" : "ĐÃ TẮT"}`);
        return forceCucMode;
      },

      isForceCuc() {
        return Boolean(forceCucMode || (typeof window !== "undefined" && window.__tuNgheForceCuc));
      },

      resetBonus(ngheId) {
        let done = false;
        if (tt && tt.game && typeof tt.game.dev === "function") {
          tt.game.dev(state => {
            const nhanVat = state && state.run && state.run.nhanVat;
            if (!nhanVat || !nhanVat.tuNgheBonus || !nhanVat.tuNgheBonus.nghe) return;
            if (ngheId) {
              if (nhanVat.tuNgheBonus.nghe[ngheId]) {
                nhanVat.tuNgheBonus.nghe[ngheId].count = 0;
                done = true;
              }
            } else {
              TALENT_IDS.forEach(id => {
                if (nhanVat.tuNgheBonus.nghe[id]) {
                  nhanVat.tuNgheBonus.nghe[id].count = 0;
                }
              });
              done = true;
            }
          });
        }
        thongBaoMastery();
        console.log(`[Tứ Nghệ] Đã reset lượt thưởng Cực Phẩm${ngheId ? ` cho ${ngheId}` : " cho tất cả nghề"}.`);
        return done;
      },

      get(ngheId) {
        if (!Object.prototype.hasOwnProperty.call(NGHE, ngheId)) {
          throw new Error("Nghề không hợp lệ: " + ngheId);
        }
        return layDuLieu().nghe[ngheId];
      },

      set(ngheId, value) {
        if (!Object.prototype.hasOwnProperty.call(NGHE, ngheId)) {
          throw new Error("Nghề không hợp lệ: " + ngheId);
        }
        const normalized = chuanHoaGiaTri(value);
        ghiDuLieu(talent => {
          talent.nghe[ngheId] = normalized;
        });
        thongBaoThayDoi();
        return normalized;
      },

      reset(ngheId) {
        if (ngheId === undefined) {
          ghiDuLieu(talent => {
            TALENT_IDS.forEach(id => {
              talent.nghe[id] = 0;
            });
          });
          thongBaoThayDoi();
          return this.getAll();
        }

        if (!Object.prototype.hasOwnProperty.call(NGHE, ngheId)) {
          throw new Error("Nghề không hợp lệ: " + ngheId);
        }

        ghiDuLieu(talent => {
          talent.nghe[ngheId] = 0;
        });
        thongBaoThayDoi();
        return 0;
      },

      subscribe(listener) {
        if (typeof listener !== "function") {
          throw new TypeError("subscribe cần một hàm callback.");
        }
        listeners.add(listener);
        return () => listeners.delete(listener);
      },

      notify() {
        thongBaoThayDoi();
      },

      subscribeMastery(listener) {
        if (typeof listener !== "function") {
          throw new TypeError("subscribeMastery cần một hàm callback.");
        }
        masteryListeners.add(listener);
        return () => masteryListeners.delete(listener);
      },

      notifyMastery() {
        thongBaoMastery();
      },

      snapshot() {
        return JSON.parse(JSON.stringify(layDuLieu()));
      }
    });
  }
  // ===== src/ui/tooltip-text.js =====
// [Tính năng] Định dạng văn bản tooltip cho chi tiết nghề nghiệp và thiên phú bẩm sinh.
// Cung cấp: TALENT_PROFESSION_SPECIALTY, formatProfessionDetailsTooltip, formatTalentTooltip
// Phụ thuộc: NGHE, MASTERY_BANDS, GRADE_NAMES_BY_GRADE, PROFESSION_SALE_MULTIPLIERS, CUC_PHAM_STAT_MAP, CUC_PHAM_STAT_LABELS, MASTERY_TIME_DISCOUNT (core/constants.js), professionTitle, professionMaxGrade (core/profession.js)

  const TALENT_PROFESSION_SPECIALTY = Object.freeze({
    luyen_dan: Object.freeze({
      ten: "Luyện Đan",
      dacDiem: "khống chế hỏa hầu, cảm ứng linh tính thảo dược và ngưng đan",
      loiIch: "độ ổn định của đan lò, giảm nguy cơ nổ lò và tăng tỉ lệ xuất hiện Đan Dược Tinh Phẩm (Cực Phẩm scale ×1.5 hiệu quả cốt lõi)"
    }),
    che_phu: Object.freeze({
      ten: "Chế Phù",
      dacDiem: "dẫn nhập linh lực, khắc họa phù văn và phong ấn chú thuật",
      loiIch: "độ ổn định khi hạ bút vẽ bùa, giảm nguy cơ cháy giấy phù và tăng tỉ lệ xuất hiện Phù Lục Tinh Phẩm (Cực Phẩm scale ×1.5 uy lực, khiên giáp và 100% khống chế)"
    }),
    luyen_bao: Object.freeze({
      ten: "Luyện Bảo",
      dacDiem: "dung hợp linh khoáng, rèn đúc thần binh và tôi linh pháp bảo",
      loiIch: "giảm nguy cơ nứt vỡ phôi thép, tăng tỉ lệ rèn thành Bảo Vật Tinh Phẩm (Cực Phẩm scale ×1.25−×1.5 uy lực, khiên giáp và mở rộng trần pháp lực khi vượt cảnh giới)"
    }),
    tran_phap: Object.freeze({
      ten: "Trận Pháp",
      dacDiem: "suy diễn trận văn, điều hòa linh mạch và câu thông thiên địa kết giới",
      loiIch: "giảm nguy cơ loạn văn vỡ trận bàn, tăng tỉ lệ khắc họa Trận Bàn Tinh Phẩm (Cực Phẩm scale ×1.5 toàn bộ 15 kiểu trận: sát trận lan 45%, tụ linh +50%, phá thuẫn −75%...)"
    })
  });

  function formatProfessionDetailsTooltip(ngheId, nhanVat, masteryAll) {
    const profObj = NGHE[ngheId] || { ten: "Nghề" };
    const tenNghe = profObj.ten;
    const profession = nhanVat && nhanVat.nghe && nhanVat.nghe[ngheId];
    const bac = Math.max(0, Math.min(4, Number(profession && profession.bac) || 0));
    const title = professionTitle(ngheId, bac) || tenNghe;

    const curMastery = masteryAll && masteryAll.nghe && masteryAll.nghe[ngheId];
    const cap = Math.max(0, Math.min(3, Number(curMastery && curMastery.cap) || 0));
    const capName = (MASTERY_BANDS[cap] && MASTERY_BANDS[cap].ten) || "Sơ Thành";
    const exp = Number(curMastery && curMastery.exp) || 0;
    const maxExp = (MASTERY_BANDS[cap] && MASTERY_BANDS[cap].maxExp) || 10;

    const maxGrade = professionMaxGrade(bac);
    const maxGradeName = GRADE_NAMES_BY_GRADE[maxGrade] || `Phẩm ${maxGrade}`;
    const overGradeName = GRADE_NAMES_BY_GRADE[maxGrade + 1] || `Phẩm ${maxGrade + 1}`;
    const nextTitle = bac < 4 ? professionTitle(ngheId, bac + 1) : null;

    const saleBonusPct = Math.round((PROFESSION_SALE_MULTIPLIERS[bac] - 1.0) * 100);
    const sellCapMult = PROFESSION_SELL_CAP_MULTIPLIERS[bac] || 1.0;
    const sellCapText = String(sellCapMult).replace(".", ",");
    const glutReducePct = Math.round((PROFESSION_GLUT_PENALTY_REDUCTIONS[bac] || 0) * 100);
    const statKey = CUC_PHAM_STAT_MAP[ngheId];
    const statName = (statKey && CUC_PHAM_STAT_LABELS[statKey]) || "Chỉ số";
    const timeDiscountPct = Math.round((MASTERY_TIME_DISCOUNT[cap] || 0) * 100);

    const lines = [
      `${tenNghe}: ${title} · ${capName} (${exp}/${maxExp} EXP)\n`,
      `• Cấp nghề chính (${title}): Luyện chế tối đa ${maxGradeName} (vượt tối đa 1 bậc thành ${overGradeName}). Đơn phương dưới cấp tự động nhận hiệu quả Viên Mãn và giảm 50% thời gian luyện.`,
      `• Ưu đãi thương hội: Giá bán sản phẩm được tăng +${saleBonusPct}% linh thạch (mỗi lần thăng cấp nghề chính tăng thêm +10%); hạn mức thu mua ×${sellCapText} và giảm ${glutReducePct}% mức ép giá khi bán nhiều.`,
      `• Thưởng Ngộ Đạo: Luyện ra mẻ Cực Phẩm thưởng vĩnh viễn +3 ${statName} (lượt 1) và +1 ${statName} (lượt 2) cho mỗi cấp nghề chính.`
    ];

    if (nextTitle) {
      lines.push(
        `• Khảo hạch thăng cấp ${nextTitle}: Yêu cầu tay nghề đạt tối thiểu Đại Thành trở lên (hiện tại: ${capName}). Dự thi thực chiến 3 mẻ tại Phường Thị hoặc Tông Môn (được phát đủ 3 phần nguyên liệu, chỉ cần 1 mẻ thành phẩm là đỗ ngay).`
      );
    } else {
      lines.push(`• Khảo hạch: Đã đạt cảnh giới Tối cao của nghề.`);
    }

    lines.push(
      `\n• Bậc tay nghề (${capName}): Giảm ${timeDiscountPct}% thời gian luyện chế (Tiểu Thành −10%, Đại Thành −25%, Viên Mãn −50%). Tay nghề càng cao, tỉ lệ thành công và phẩm chất càng lớn.`,
      `• EXP tay nghề: Tích lũy qua từng mẻ luyện (Hỏng 0.5 · Hạ 1 · Trung 2 · Thượng 3 · Cực 5). Chuyển bậc: Sơ Thành (10) → Tiểu Thành (25) → Đại Thành (45) → Viên Mãn (70).`
    );

    return lines.join("\n");
  }

  function formatTalentTooltip(ngheId, scoreRaw) {
    const score = Number(scoreRaw) || 0;
    const spec = TALENT_PROFESSION_SPECIALTY[ngheId] || {
      ten: "Nghề",
      dacDiem: "thao tác tinh xảo",
      loiIch: "tỉ lệ thành công và phẩm chất mẻ luyện"
    };

    let muc = "Chuẩn";
    let hieuQua = "Tỉ lệ chuẩn, cân bằng.";
    if (score < 20) {
      muc = "Kém";
      hieuQua = "−22% phẩm chất cao, +25% nguy cơ hỏng / nổ lò.";
    } else if (score < 40) {
      muc = "Bình thường / Chuẩn";
      hieuQua = "Tỉ lệ cơ bản chuẩn.";
    } else if (score < 60) {
      muc = "Khá";
      hieuQua = "+12% tỉ lệ Thượng/Cực, −15% nguy cơ hỏng lò.";
    } else if (score < 80) {
      muc = "Cao";
      hieuQua = "+22% tỉ lệ Thượng/Cực, −30% nguy cơ hỏng lò.";
    } else {
      muc = "Thiên tài xuất chúng";
      hieuQua = "+32% tỉ lệ Thượng/Cực, −45% nguy cơ hỏng lò.";
    }

    return [
      `Thiên Phú ${spec.ten}: ${score} / 100 (${muc})\n`,
      `• Tiềm năng bẩm sinh trong việc ${spec.dacDiem}.`,
      `• Tác động luyện chế: Quyết định ${spec.loiIch}.`,
      `• Hiệu lực hiện tại: ${hieuQua}\n`,
      `• Thang mốc thiên phú bẩm sinh:`,
      `  - Dưới 20: Kém (−22% phẩm chất, +25% nổ lò).`,
      `  - 20 – 39: Bình thường / Chuẩn.`,
      `  - 40 – 59: Khá (+12% phẩm chất, −15% nổ lò).`,
      `  - 60 – 79: Cao (+22% phẩm chất, −30% nổ lò).`,
      `  - 80 – 100: Thiên tài xuất chúng (+32% phẩm chất, −45% nổ lò).`
    ].join("\n");
  }
  // ===== src/ui/hover-tip.js =====
// [Tính năng] Quản lý và hiển thị custom hover tooltip dạng nổi trên DOM cho nghề và thiên phú.
// Cung cấp: activeTalentTipEl, activeCustomTipEl, setActiveCustomTipTargetEl, hideNativeProfessionTip, hideNativeMaterialRecipeTip, replaceNativeMaterialRecipeTipHint, cancelHideCustomHoverTip, scheduleHideCustomHoverTip, showCustomHoverTip, showCustomInteractiveTip, hideCustomHoverTip, showTalentHoverTip, hideTalentHoverTip, showProfessionHoverTip, hideProfessionHoverTip
// Phụ thuộc: (không có)

  let activeTalentTipEl = null;

  let activeCustomTipEl = null;
  let activeCustomTipTargetEl = null;
  let customTipOutsideBound = false;
  let hideTipTimer = null;

  function ensureCustomTipOutsideDismiss() {
    if (customTipOutsideBound || typeof document === "undefined" || typeof document.addEventListener !== "function") return;
    customTipOutsideBound = true;
    document.addEventListener("pointerdown", ev => {
      if (!activeCustomTipEl) return;
      const target = ev && ev.target;
      if (target && activeCustomTipEl && (activeCustomTipEl === target || (typeof activeCustomTipEl.contains === "function" && activeCustomTipEl.contains(target)))) {
        return;
      }
      if (target && activeCustomTipTargetEl && (activeCustomTipTargetEl === target || (typeof activeCustomTipTargetEl.contains === "function" && activeCustomTipTargetEl.contains(target)))) {
        return;
      }
      hideCustomHoverTip();
    }, true);
    document.addEventListener("keydown", ev => {
      if (ev && ev.key === "Escape" && activeCustomTipEl) {
        hideCustomHoverTip();
      }
    }, true);
  }

  function hideNativeProfessionTip() {
    if (typeof document === "undefined") return;
    const nativeTips = document.querySelectorAll(
      ".ui-hover-tip:not([data-tu-nghe-custom-tip]):not([data-tu-nghe-talent-tip]):not([data-tu-nghe-prof-tip]), [role='tooltip']:not([data-tu-nghe-custom-tip]):not([data-tu-nghe-talent-tip]):not([data-tu-nghe-prof-tip])"
    );
    for (const t of nativeTips) {
      const txt = t.textContent || "";
      if (/vượt\s+một\s+bậc|kinh\s*nghiệm\s*tính\s*riêng|Lên\s+đại\s+[^\n]+sư/i.test(txt)) {
        t.style.display = "none";
      }
    }
  }

  function hideNativeMaterialRecipeTip() {
    if (typeof document === "undefined") return;
    const nativeTips = document.querySelectorAll(
      ".ui-hover-tip:not([data-tu-nghe-custom-tip]):not([data-tu-nghe-talent-tip]):not([data-tu-nghe-prof-tip]), .ui-tip-pop:not([data-tu-nghe-custom-tip]), [role='tooltip']:not([data-tu-nghe-custom-tip]):not([data-tu-nghe-talent-tip]):not([data-tu-nghe-prof-tip])"
    );
    for (const t of nativeTips) {
      const txt = t.textContent || "";
      if (/bí\s*phương\s*·/i.test(txt)) {
        t.style.display = "none";
      }
    }
  }

  function replaceNativeMaterialRecipeTipHint() {
    if (typeof document === "undefined") return;
    const nativeTips = document.querySelectorAll(
      ".ui-hover-tip:not([data-tu-nghe-custom-tip]):not([data-tu-nghe-talent-tip]):not([data-tu-nghe-prof-tip]), .ui-tip-pop:not([data-tu-nghe-custom-tip]), [role='tooltip']:not([data-tu-nghe-custom-tip]):not([data-tu-nghe-talent-tip]):not([data-tu-nghe-prof-tip])"
    );
    for (const t of nativeTips) {
      const txt = t.textContent || "";
      if (/bí\s*phương\s*·/i.test(txt)) {
        if (activeCustomTipEl && activeCustomTipEl.getAttribute("data-tu-nghe-custom-tip") === "material-recipes") {
          t.style.display = "none";
        } else {
          t.textContent = "Bấm để xem danh sách bí phương cụ thể";
        }
      }
    }
  }

  function setActiveCustomTipTargetEl(el) {
    activeCustomTipTargetEl = el || null;
  }

  function cancelHideCustomHoverTip() {
    if (hideTipTimer !== null) {
      clearTimeout(hideTipTimer);
      hideTipTimer = null;
    }
  }

  function scheduleHideCustomHoverTip(delayMs = 150) {
    cancelHideCustomHoverTip();
    hideTipTimer = setTimeout(() => {
      hideTipTimer = null;
      hideCustomHoverTip();
    }, delayMs);
  }

  function positionHoverTip(tip, targetEl) {
    if (!tip || !targetEl || typeof targetEl.getBoundingClientRect !== "function") return;
    tip.style.transform = "none";
    tip.style.bottom = "auto";
    tip.style.right = "auto";
    const rect = targetEl.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();
    let top = rect.top;
    let left = rect.right + 10;
    const vw = (typeof window !== "undefined" && window.innerWidth) ? window.innerWidth : 0;
    const vh = (typeof window !== "undefined" && window.innerHeight) ? window.innerHeight : 0;

    if (vw > 0 && left + tipRect.width > vw - 10) {
      const leftAlt = rect.left - tipRect.width - 10;
      if (leftAlt >= 10) {
        left = leftAlt;
      } else {
        left = Math.max(10, vw - tipRect.width - 10);
        top = rect.bottom + 8;
      }
    }
    if (vh > 0 && top + tipRect.height > vh - 10) {
      const topAbove = rect.top - tipRect.height - 8;
      if (topAbove >= 10 && left < rect.right) {
        top = topAbove;
      } else {
        top = Math.max(10, vh - tipRect.height - 10);
      }
    }
    tip.style.left = `${Math.max(10, left)}px`;
    tip.style.top = `${Math.max(10, top)}px`;
    if (tip.scrollHeight > tip.clientHeight + 2) {
      tip.style.pointerEvents = "auto";
      tip.style.touchAction = "pan-y";
    }
  }

  function suppressNativeTipsForType(type) {
    if (type === "prof") {
      hideNativeProfessionTip();
      setTimeout(hideNativeProfessionTip, 16);
      setTimeout(hideNativeProfessionTip, 40);
    } else if (type === "material-recipes") {
      hideNativeMaterialRecipeTip();
      setTimeout(hideNativeMaterialRecipeTip, 16);
      setTimeout(hideNativeMaterialRecipeTip, 40);
    }
  }

  function showCustomHoverTip(targetEl, text, type = "prof") {
    cancelHideCustomHoverTip();
    hideCustomHoverTip();
    if (!targetEl || !text || typeof document === "undefined") return;
    ensureCustomTipOutsideDismiss();

    const tip = document.createElement("div");
    tip.className = "ui-hover-tip phai";
    tip.setAttribute("role", "tooltip");
    tip.setAttribute("data-tu-nghe-custom-tip", type);
    tip.style.position = "fixed";
    tip.style.zIndex = "2147483647";
    tip.style.transform = "none";
    tip.style.bottom = "auto";
    tip.style.right = "auto";
    tip.style.whiteSpace = "pre-line";
    tip.style.maxWidth = "min(380px, calc(100vw - 20px))";
    tip.style.maxHeight = "calc(100vh - 20px)";
    tip.style.overflowY = "auto";
    tip.style.overscrollBehavior = "contain";
    tip.style.lineHeight = "1.5";
    tip.style.pointerEvents = "none";
    tip.style.boxSizing = "border-box";

    const span = document.createElement("span");
    span.textContent = text;
    tip.appendChild(span);
    document.body.appendChild(tip);
    activeCustomTipEl = tip;
    activeCustomTipTargetEl = targetEl;

    positionHoverTip(tip, targetEl);
    suppressNativeTipsForType(type);
  }

  function showCustomInteractiveTip(targetEl, buildBodyFn, type = "material-recipes") {
    cancelHideCustomHoverTip();
    hideCustomHoverTip();
    if (!targetEl || typeof buildBodyFn !== "function" || typeof document === "undefined") return;
    ensureCustomTipOutsideDismiss();

    const tip = document.createElement("div");
    tip.className = "tu-nghe-interactive-tip";
    tip.setAttribute("role", "dialog");
    tip.setAttribute("data-tu-nghe-custom-tip", type);
    tip.style.position = "fixed";
    tip.style.zIndex = "2147483647";
    tip.style.maxWidth = "min(420px, calc(100vw - 20px))";
    tip.style.maxHeight = "min(72vh, 520px)";
    tip.style.overflowY = "auto";
    tip.style.lineHeight = "1.45";
    tip.style.boxSizing = "border-box";
    tip.style.background = "rgba(26, 22, 18, 0.96)";
    tip.style.color = "#f5ebd6";
    tip.style.border = "1px solid rgba(212, 184, 134, 0.35)";
    tip.style.borderRadius = "8px";
    tip.style.padding = "10px 12px";
    tip.style.boxShadow = "0 8px 24px rgba(0, 0, 0, 0.45)";
    tip.style.fontSize = "13px";
    if (typeof tip.style.setProperty === "function") {
      tip.style.setProperty("pointer-events", "auto", "important");
      tip.style.setProperty("user-select", "text");
    } else {
      tip.style.pointerEvents = "auto";
    }

    document.body.appendChild(tip);
    activeCustomTipEl = tip;
    activeCustomTipTargetEl = targetEl;

    buildBodyFn(tip, () => positionHoverTip(tip, targetEl));
    positionHoverTip(tip, targetEl);
    suppressNativeTipsForType(type);
  }

  function hideCustomHoverTip() {
    cancelHideCustomHoverTip();
    activeCustomTipTargetEl = null;
    if (!activeCustomTipEl) return;
    activeCustomTipEl.remove();
    activeCustomTipEl = null;
    if (typeof document !== "undefined") {
      document.querySelectorAll("[data-tu-nghe-custom-tip], [data-tu-nghe-talent-tip], [data-tu-nghe-prof-tip]").forEach(e => e.remove());
      const nativeTips = document.querySelectorAll(
        ".ui-hover-tip:not([data-tu-nghe-custom-tip]):not([data-tu-nghe-talent-tip]):not([data-tu-nghe-prof-tip]), .ui-tip-pop:not([data-tu-nghe-custom-tip]), [role='tooltip']:not([data-tu-nghe-custom-tip]):not([data-tu-nghe-talent-tip]):not([data-tu-nghe-prof-tip])"
      );
      for (const t of nativeTips) {
        if (t.style.display === "none") {
          t.style.display = "";
        }
      }
    }
  }

  function showTalentHoverTip(targetEl, text) {
    showCustomHoverTip(targetEl, text, "talent");
  }

  function hideTalentHoverTip() {
    hideCustomHoverTip();
  }

  function showProfessionHoverTip(targetEl, text) {
    showCustomHoverTip(targetEl, text, "prof");
  }

  function hideProfessionHoverTip() {
    hideCustomHoverTip();
  }
  // ===== src/ui/ui-state.js =====
// [Giao diện] Trạng thái giao diện và hằng số bảng thiên phú.
// Cung cấp: TEN_BANG_GOC, DATA_ATTR, customTipByOriginal, uiState
// Phụ thuộc: không có

  const TEN_BANG_GOC = "Chỉ số";
  const DATA_ATTR = "data-tu-nghe-talent-panel";
  const customTipByOriginal = new Map();
  const uiState = { dangQuet: false, activeHoveredTip: null, rafQuetId: null };
  // ===== src/ui/react-fiber.js =====
// [Giao diện] Trợ giúp đọc React fiber và thuộc tính props từ DOM của game.
// Cung cấp: getReactProps, getReactFiber, getFiberOwnText, getAllFiberTipTexts, setCustomTip, parseNumericGt
// Phụ thuộc: customTipByOriginal (ui/ui-state.js)

  function getReactProps(el) {
    if (!el || typeof el !== "object") return null;
    const key = Object.keys(el).find(k => k.startsWith("__reactProps$"));
    return key ? el[key] : null;
  }

  function getReactFiber(el) {
    if (!el || typeof el !== "object") return null;
    const key = Object.keys(el).find(k => k.startsWith("__reactFiber$"));
    const fiber = key ? el[key] : null;
    if (!fiber) return null;
    const latestProps = getReactProps(el);
    if (
      latestProps &&
      fiber.memoizedProps !== latestProps &&
      fiber.alternate &&
      fiber.alternate.memoizedProps === latestProps
    ) {
      return fiber.alternate;
    }
    return fiber;
  }

  function getFiberOwnText(el) {
    const props = getReactProps(el) || (getReactFiber(el) && getReactFiber(el).memoizedProps);
    const children = props && props.children;
    if (typeof children === "string" || typeof children === "number") {
      return String(children).trim();
    }
    if (Array.isArray(children)) {
      return children.map(c => (typeof c === "string" || typeof c === "number" ? String(c) : "")).join("").trim();
    }
    return null;
  }

  function getAllFiberTipTexts(el) {
    const tips = new Set();
    const props = getReactProps(el);
    if (props && typeof props.tip === "string" && props.tip.trim()) {
      tips.add(props.tip.trim());
    }
    const fiber = getReactFiber(el);
    for (const rootFiber of [fiber, fiber && fiber.alternate]) {
      let cur = rootFiber;
      for (let depth = 0; cur && depth < 4; depth++, cur = cur.return) {
        const t = cur.memoizedProps && cur.memoizedProps.tip;
        if (typeof t === "string" && t.trim()) {
          tips.add(t.trim());
        }
      }
    }
    return [...tips];
  }

  function setCustomTip(el, tipText) {
    if (!el || !tipText) return;
    if (el.getAttribute("data-tu-nghe-tip") !== tipText) {
      el.setAttribute("data-tu-nghe-tip", tipText);
    }
    for (const origTip of getAllFiberTipTexts(el)) {
      if (origTip !== tipText) {
        customTipByOriginal.set(origTip, tipText);
      }
    }
  }

  function parseNumericGt(rawText) {
    if (rawText === null || rawText === undefined) return 0;
    const cleaned = String(rawText).replace(/−/g, "-").trim();
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : 0;
  }
  // ===== src/ui/talent-panel.js =====
// [Giao diện] Quản lý và render bảng thiên phú 4 nghề dưới bảng Chỉ số.
// Cung cấp: ganSuKienTalentRow, taoDong, capNhatBang, describeTalentRowValue, timBangChiSo, taoBangThienPhu
// Phụ thuộc: readyApi (core/runtime-state.js), TEN_BANG_GOC, DATA_ATTR (ui/ui-state.js), showTalentHoverTip, hideTalentHoverTip (ui/hover-tip.js), formatTalentTooltip (ui/tooltip-text.js)

  function ganSuKienTalentRow(dong, ngheId) {
    if (!dong || dong._tuNgheTalentBound) return;
    dong._tuNgheTalentBound = true;
    dong.tabIndex = 0;
    dong.setAttribute("data-giai", "");
    dong.setAttribute("data-giu", "");
    const onEnter = () => {
      const score = readyApi.get(ngheId);
      showTalentHoverTip(dong, formatTalentTooltip(ngheId, score));
    };
    const onLeave = () => {
      hideTalentHoverTip();
    };
    dong.addEventListener("mouseenter", onEnter);
    dong.addEventListener("mouseleave", onLeave);
    dong.addEventListener("focus", onEnter);
    dong.addEventListener("blur", onLeave);
    dong.addEventListener("click", () => {
      if (activeCustomTipTargetEl === dong) {
        hideTalentHoverTip();
      } else {
        onEnter();
      }
    });
  }

  function taoDong(dl, ten, ngheId) {
    const dong = document.createElement("div");
    dong.tabIndex = 0;
    dong.setAttribute("data-giai", "");
    dong.setAttribute("data-giu", "");
    dong.setAttribute("data-tu-nghe-talent-row", ngheId);
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");

    dt.textContent = ten;
    dd.textContent = String(readyApi.get(ngheId));
    dd.setAttribute("data-tu-nghe-value", ngheId);

    dong.append(dt, dd);
    ganSuKienTalentRow(dong, ngheId);
    dl.appendChild(dong);
  }

  function capNhatBang(bang) {
    if (!bang || !readyApi.hasData()) return;

    const dl = bang.querySelector("dl.bnv-ds");
    if (!dl) return;

    const rows = [
      ["Luyện Đan", "luyen_dan"],
      ["Chế Phù", "che_phu"],
      ["Luyện Bảo", "luyen_bao"],
      ["Trận Pháp", "tran_phap"]
    ];

    rows.forEach(([ten, id]) => {
      let valueNode = dl.querySelector(
        '[data-tu-nghe-value="' + id + '"]'
      );

      if (!valueNode) {
        taoDong(dl, ten, id);
      } else {
        if (valueNode.textContent !== String(readyApi.get(id))) {
          valueNode.textContent = String(readyApi.get(id));
        }
        const parentDong = valueNode.closest("div") || valueNode.parentElement;
        if (parentDong) {
          ganSuKienTalentRow(parentDong, id);
        }
      }
    });
  }

  function describeTalentRowValue(score) {
    if (!Number.isFinite(score)) return { text: "—", cls: "" };
    if (score < 20) return { text: `${score} (−22% phẩm, +25% hỏng)`, cls: "chu-do" };
    if (score < 40) return { text: `${score} (Chuẩn)`, cls: "" };
    if (score < 60) return { text: `${score} (+12% phẩm, −15% hỏng)`, cls: "" };
    if (score < 80) return { text: `${score} (+22% phẩm, −30% hỏng)`, cls: "" };
    return { text: `${score} (+32% phẩm, −45% hỏng)`, cls: "" };
  }

  function timBangChiSo() {
    const panels = document.querySelectorAll(
      "aside.bnv-trai section.ui-collapse"
    );

    for (const panel of panels) {
      const title = panel.querySelector("h2 .ui-collapse-ten");

      if (title && title.textContent.trim() === TEN_BANG_GOC) {
        return panel;
      }
    }

    return null;
  }

  function taoBangThienPhu(bangChiSo) {
    let bang = document.querySelector("[" + DATA_ATTR + "]");
    if (bang) return bang;

    bang = bangChiSo.cloneNode(true);
    bang.setAttribute(DATA_ATTR, "true");
    bang.setAttribute("aria-label", "Thiên phú");

    const title = bang.querySelector("h2 .ui-collapse-ten");
    if (title) title.textContent = "Thiên phú";

    const dl = bang.querySelector("dl.bnv-ds");
    if (!dl) return null;

    bang.querySelectorAll(".bnv-ds-cot").forEach(node => node.remove());
    dl.replaceChildren();

    [
      ["Luyện Đan", "luyen_dan"],
      ["Chế Phù", "che_phu"],
      ["Luyện Bảo", "luyen_bao"],
      ["Trận Pháp", "tran_phap"]
    ].forEach(([ten, id]) => taoDong(dl, ten, id));

    bangChiSo.insertAdjacentElement("afterend", bang);

    const nut = bang.querySelector("h2 > button.ui-collapse-nut");

    if (nut) {
      nut.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();

        const isHidden =
          dl.hidden ||
          window.getComputedStyle(dl).display === "none";

        dl.hidden = !isHidden;
        nut.setAttribute("aria-expanded", String(isHidden));
      });

      nut.setAttribute("aria-controls", "tu-nghe-talent-list");
      nut.setAttribute("aria-expanded", "true");
    }

    dl.id = "tu-nghe-talent-list";
    return bang;
  }
  // ===== src/ui/can-co-panel.js =====
// [Giao diện] Cập nhật bảng Căn cơ và tooltip nghề tương ứng trên DOM.
// Cung cấp: timBangCanCo, capNhatBangCanCo, ngheTheoDanhXung
// Phụ thuộc: readyApi, readyTt (core/runtime-state.js), TALENT_IDS, MASTERY_LABELS (core/constants.js), formatMasteryProgress (features/mastery/exp.js), showProfessionHoverTip, hideProfessionHoverTip (ui/hover-tip.js), formatProfessionDetailsTooltip (ui/tooltip-text.js)

  function timBangCanCo() {
    const panels = document.querySelectorAll(
      "aside.bnv-trai section.ui-collapse"
    );
    for (const panel of panels) {
      const title = panel.querySelector("h2 .ui-collapse-ten");
      if (title && title.textContent.trim() === "Căn cơ") return panel;
    }
    return null;
  }

  function capNhatBangCanCo() {
    const bang = timBangCanCo();
    const mastery = readyApi.getMasteryAll();
    if (!bang || !mastery) return;

    for (const id of TALENT_IDS) {
      const entry = mastery.nghe[id];
      if (!entry) continue;
      const label = MASTERY_LABELS[id];
      const node = [...bang.querySelectorAll("dd")].find(item =>
        item.getAttribute("data-tu-nghe-mastery-value") === id ||
        ngheTheoDanhXung(item.textContent.split("·")[0].trim()) === id ||
        item.textContent.includes(label)
      );
      if (node) {
        let originalLabel = node.getAttribute(
          "data-tu-nghe-original-label"
        );
        if (!originalLabel) {
          const prefix = node.textContent.split("·")[0].trim();
          if (ngheTheoDanhXung(prefix) === id) {
            originalLabel = prefix;
            node.setAttribute(
              "data-tu-nghe-original-label",
              originalLabel
            );
          }
        }
        const value = formatMasteryProgress(
          id,
          mastery,
          originalLabel || label
        );
        if (node.textContent !== value) {
          node.textContent = value;
        }
        if (node.getAttribute("data-tu-nghe-mastery-value") !== id) {
          node.setAttribute("data-tu-nghe-mastery-value", id);
        }

        const row = node.closest("div[data-giai]") || node.parentElement;
        if (row) {
          row.setAttribute("data-tu-nghe-prof-row", id);
          if (!row._tuNgheProfessionHoverBound) {
            row._tuNgheProfessionHoverBound = true;
            const onEnterProf = () => {
              const curState = (readyTt && typeof readyTt.state === "function") ? readyTt.state() : null;
              const curNv =
                (curState && curState.run && curState.run.nhanVat) ||
                (readyTt && readyTt.run && readyTt.run.nhanVat) ||
                (typeof window !== "undefined" && window.tuTien && window.tuTien.run && window.tuTien.run.nhanVat);
              const masteryAll = readyApi.getMasteryAll();
              showProfessionHoverTip(row, formatProfessionDetailsTooltip(id, curNv, masteryAll));
            };
            const onLeaveProf = () => {
              hideProfessionHoverTip();
            };
            row.addEventListener("mouseenter", onEnterProf);
            row.addEventListener("mouseleave", onLeaveProf);
            row.addEventListener("focus", onEnterProf);
            row.addEventListener("blur", onLeaveProf);
            row.addEventListener("click", () => {
              if (activeCustomTipTargetEl === row) {
                hideProfessionHoverTip();
              } else {
                onEnterProf();
              }
            });
          }
        }
      }
    }
  }

  function ngheTheoDanhXung(text) {
    const value = String(text).toLowerCase();
    if (value.includes("đan")) return "luyen_dan";
    if (value.includes("phù")) return "che_phu";
    if (value.includes("bảo") || value.includes("khí")) return "luyen_bao";
    if (value.includes("trận")) return "tran_phap";
    return null;
  }
  // ===== src/ui/display-stats.js =====
// [Giao diện] Đồng bộ hiển thị chỉ số trận pháp, pháp bảo tinh phẩm và cập nhật popup tooltip.
// Cung cấp: syncFormationDisplayStats, syncGearDisplayStats, capNhatPopupTooltip
// Phụ thuộc: readyTt (core/runtime-state.js), activeCustomTipEl, hideNativeProfessionTip (ui/hover-tip.js), uiState, customTipByOriginal (ui/ui-state.js)

  function syncFormationDisplayStats() {
    if (typeof document === "undefined" || !document.body) return;

    const containers = document.querySelectorAll(
      ".ui-side-popover-scroll, .ui-popup:not(.ui-help-pop), .ui-tip-pop, [role='tooltip'], .hud-tip"
    );

    for (const pop of containers) {
      if (!pop || !pop.isConnected) continue;

      // Phân lập từng thẻ trận bàn (Mỗi món đồ trong combat chính là 1 thẻ .tran-vat-chi-tiet)
      let cards = [];
      const chiTietList = pop.querySelectorAll(".tran-vat-chi-tiet");
      if (chiTietList.length > 0) {
        cards = Array.from(chiTietList);
      } else {
        cards = [pop];
      }

      for (const card of cards) {
        if (!card || !card.isConnected) continue;
        const cardText = card.textContent || "";
        // Chỉ cập nhật nếu thẻ NÀY là món Tinh Phẩm, trận thường bỏ qua hoàn toàn
        if (!cardText.includes("(Tinh Phẩm)")) continue;

        const items = card.querySelectorAll("li, p, dt, dd");
        for (const row of items) {
          if (!row || !row.isConnected) continue;
          const txt = row.textContent || "";

          // 1. Sát trận: lan 30% -> 45%
          if (txt.includes("đòn đơn trúng một địch lan") && !txt.includes("khóa")) {
            for (const b of row.querySelectorAll(".so-ti")) {
              if (b.textContent.includes("30%")) {
                b.textContent = "45%";
              }
            }
          }

          // 2. Phòng hộ: bị quấy −50%, mất trộm −50% -> −75%
          if (txt.includes("Bế quan, đột phá bị quấy") && !txt.includes("khóa")) {
            for (const b of row.querySelectorAll(".so-ti")) {
              if (b.textContent.includes("50%")) {
                b.textContent = b.textContent.replace("50%", "75%");
              }
            }
          }

          // 3. Ngũ hành: +20% -> +30% (chỉ đổi sát thương phe bày, tuyệt đối không đụng vào dòng khóa linh lực)
          if (txt.includes("đòn đúng hệ") && !txt.includes("khóa")) {
            for (const b of row.querySelectorAll(".so-ti")) {
              if (b.textContent.includes("20%")) {
                b.textContent = "+30%";
              }
            }
          }

          // 4. Phá thuẫn: hộ thuẫn phe kia nhận −50% -> −75%
          if (txt.includes("hộ thuẫn phe kia nhận") && !txt.includes("khóa")) {
            for (const b of row.querySelectorAll(".so-ti")) {
              if (b.textContent.includes("50%")) {
                b.textContent = b.textContent.replace("50%", "75%");
              }
            }
          }

          // 5. Dẫn linh: +15% -> +22,5%
          if (txt.includes("tỉ lệ khống chế, hiệu ứng hại") && !txt.includes("khóa")) {
            for (const b of row.querySelectorAll(".so-ti")) {
              if (b.textContent.includes("15%")) {
                b.textContent = "+22,5%";
              }
            }
          }

          // 6. Tán linh: −25% -> −37,5%
          if (txt.includes("linh lực phe kia sinh mỗi lượt") && !txt.includes("khóa")) {
            for (const b of row.querySelectorAll(".so-ti")) {
              if (b.textContent.includes("25%")) {
                b.textContent = "−37,5%";
              }
            }
          }

          // 7. Tuyệt sinh: −50% -> −75%
          if (txt.includes("phe kia hồi khí huyết") && !txt.includes("khóa")) {
            for (const b of row.querySelectorAll(".so-ti")) {
              if (b.textContent.includes("50%")) {
                b.textContent = b.textContent.replace("50%", "75%");
              }
            }
          }

          // 8. Mê trận: 20% -> 30%
          if (txt.includes("đánh nhầm đồng bọn") && !txt.includes("khóa")) {
            for (const b of row.querySelectorAll(".so-ti")) {
              if (b.textContent.includes("20%")) {
                b.textContent = "30%";
              }
            }
          }

          // 9. Dục linh: 30% -> 45%
          if (txt.includes("cây gieo mới chín nhanh") && !txt.includes("khóa")) {
            for (const b of row.querySelectorAll(".so-ti")) {
              if (b.textContent.includes("30%")) {
                b.textContent = "45%";
              }
            }
          }

          // 10. Huyết tế: 10% -> 15%
          if (txt.includes("ngươi hồi") && txt.includes("linh lực tối đa") && !txt.includes("khóa")) {
            for (const b of row.querySelectorAll(".so-ti")) {
              if (b.textContent.includes("10%")) {
                b.textContent = "15%";
              }
            }
          }

          // 11. Tụ linh: Linh khí bế quan +1 bậc -> thêm buff tốc độ
          if (txt.includes("Linh khí bế quan +1 bậc") && !txt.includes("+50%")) {
            const span = document.createElement("span");
            span.textContent = " (tốc độ tu luyện +50%)";
            row.appendChild(span);
          }

          // 12. Câu hồn: 2 lượt, tối đa 2 con -> 3 lượt, tối đa 3 con
          if (txt.includes("địch ngã đứng dậy đánh cho ngươi") && txt.includes("2 lượt")) {
            row.innerHTML = row.innerHTML.replace("2 lượt, tối đa 2 con", "3 lượt, tối đa 3 con");
          }

          // 13. Tỏa linh: đè nén linh mạch
          if (txt.includes("phe kia không gọi thêm người vào sân") && !txt.includes("+30%")) {
            const span = document.createElement("span");
            span.textContent = " (địch xuất chiêu tốn thêm +30% linh lực)";
            row.appendChild(span);
          }

          // 14. Khốn trận: tỉ lệ thu phục x1.5
          if (txt.includes("hạ địch bằng đòn nào cũng xét thu") && !txt.includes("×1.5")) {
            const span = document.createElement("span");
            span.textContent = " (tỉ lệ thu phục ×1.5)";
            row.appendChild(span);
          }

          // 15. Truyền tống: 4.000 dặm -> 6.000 dặm
          if (txt.includes("4.000 dặm") && !txt.includes("6.000")) {
            row.innerHTML = row.innerHTML.replace("4.000 dặm", "6.000 dặm (phí -50%)");
          }
        }
      }
    }
  }

  function syncGearDisplayStats() {
    if (typeof document === "undefined" || !document.body) return;

    const containers = document.querySelectorAll(
      ".ui-side-popover-scroll, .ui-popup:not(.ui-help-pop), .ui-tip-pop, [role='tooltip'], .hud-tip, .hud-phu, .ui-popover, .bnv-chi-tiet, .bnv-khung"
    );

    const itemsRepo = (readyTt && readyTt.content && readyTt.content.items) ||
      (typeof window !== "undefined" && window.tuTien && window.tuTien.content && window.tuTien.content.items);

    for (const pop of containers) {
      if (!pop || !pop.isConnected) continue;
      const fullText = pop.textContent || "";
      if (!fullText.includes("(Tinh Phẩm)")) continue;

      // 1. Nhận diện chính xác hệ số từ database items hoặc từ khóa hiệu ứng
      let detectedHeSo = 1.25; // Mặc định kiếm/pháp khí tinh phẩm an toàn ở 1.25 nếu có hiệu ứng
      let matchedItem = null;
      if (itemsRepo && typeof itemsRepo.values === "function") {
        for (const it of itemsRepo.values()) {
          if (it && it.tinhPham && it.ten && fullText.includes(it.ten)) {
            matchedItem = it;
            break;
          }
        }
        if (!matchedItem) {
          for (const it of itemsRepo.values()) {
            if (it && it.ten && fullText.includes(it.ten)) {
              matchedItem = it;
              break;
            }
          }
        }
      }

      if (matchedItem) {
        const hasEff = Boolean(
          (matchedItem.tran_phap_luc_he_so === 1.25) ||
          (matchedItem.chieu && Array.isArray(matchedItem.chieu.effects) && matchedItem.chieu.effects.length > 0)
        );
        detectedHeSo = hasEff ? 1.25 : 1.5;
      } else {
        // Nhận diện theo từ khóa: nếu có bất kỳ hiệu ứng nào thì là 1.25
        const hasEff = /kiếm khí|sương hoa|bằng dực|cửu tiêu|sunder|bleed|burn|poison|chill|đông kết|băng|làm chậm|chảy máu|thiêu đốt|trúng độc|hủ thực|lôi ấn|giảm tốc|choáng|mê/i.test(fullText);
        detectedHeSo = hasEff ? 1.25 : 1.5;
      }

      const walker = document.createTreeWalker(pop, NodeFilter.SHOW_TEXT);
      const textNodes = [];
      let n;
      while ((n = walker.nextNode())) {
        if (n.nodeValue && (n.nodeValue.includes("trần pháp lực") || n.nodeValue.includes("Uy lực"))) {
          textNodes.push(n);
        }
      }

      for (const tNode of textNodes) {
        const val = tNode.nodeValue;
        if (!val || val.includes("· Tinh Phẩm") || val.includes("· Tinh phẩm")) continue;

        // Dòng: "Uy lực tối đa 42,3 (trần pháp lực 38,8)"
        const regexTran = /Uy lực tối đa\s+([\d.,]+)\s*\(trần pháp lực\s+([\d.,]+)\)/i;
        const mTran = val.match(regexTran);
        if (mTran) {
          const rawTran = parseFloat(mTran[2].replace(",", "."));
          if (Number.isFinite(rawTran)) {
            const newTran = Math.round(rawTran * detectedHeSo * 10) / 10;
            const newTranStr = String(newTran).replace(".", ",");
            const replaced = val.replace(
              regexTran,
              `Uy lực tối đa ${mTran[1]} (trần pháp lực ${newTranStr} · Tinh Phẩm)`
            );
            if (tNode.nodeValue !== replaced) {
              tNode.nodeValue = replaced;
            }
          }
          continue;
        }
      }
    }
  }

  function capNhatPopupTooltip() {
    if (typeof document === "undefined" || !document.body) return;
    replaceNativeMaterialRecipeTipHint();
    if (activeCustomTipEl) {
      const tipType = activeCustomTipEl.getAttribute("data-tu-nghe-custom-tip");
      if (tipType === "prof") {
        hideNativeProfessionTip();
      }
    }
    syncFormationDisplayStats();
    syncGearDisplayStats();
    const tagged = document.querySelectorAll("[data-tu-nghe-tooltip-box]");
    for (const pop of tagged) {
      if (!pop || !pop.isConnected) continue;
      const currentText = pop.textContent ? pop.textContent.trim() : "";
      if (!currentText) continue;
      const replacement = uiState.activeHoveredTip || customTipByOriginal.get(currentText);
      if (replacement && currentText !== replacement) {
        pop.textContent = replacement;
      }
    }

    if (customTipByOriginal.size > 0 || uiState.activeHoveredTip) {
      const tooltipContainers = document.querySelectorAll(
        ".ui-popup:not(.ui-help-pop), .ui-tip-pop, [role='tooltip'], .hud-tip"
      );
      for (const node of tooltipContainers) {
        if (node.hasAttribute("data-giai") || node.classList.contains("ui-tip")) continue;
        if (node.closest(".luyen-che") || node.closest(".ui-help-pop") || node.closest(".bnv-trai")) continue;
        if (node.tagName === "SCRIPT" || node.tagName === "STYLE") continue;

        for (const child of node.childNodes) {
          if (child.nodeType !== 3 || !child.nodeValue) continue;
          const raw = child.nodeValue.trim();
          if (!raw) continue;
          const mapped = customTipByOriginal.get(raw);
          if (mapped) {
            node.setAttribute("data-tu-nghe-tooltip-box", "true");
            const finalText = uiState.activeHoveredTip || mapped;
            if (raw !== finalText) {
              child.nodeValue = finalText;
            }
          }
        }

        if (node.children.length <= 2) {
          const fullText = node.textContent ? node.textContent.trim() : "";
          const mappedFull = fullText ? customTipByOriginal.get(fullText) : null;
          if (mappedFull) {
            node.setAttribute("data-tu-nghe-tooltip-box", "true");
            const finalText = uiState.activeHoveredTip || mappedFull;
            if (fullText !== finalText) {
              node.textContent = finalText;
            }
          }
        }
      }
    }
  }
  // ===== src/ui/luyen-che-panel.js =====
// [Tính năng] Bảng điều khiển Luyện Chế, thời gian luyện, khóa khảo hạch và popup bỏ thi.
// Cung cấp: ngheLuyenCheDangMo, activeRecipeGradeFromDOM, capNhatBangHuongDan, capNhatHienThiThoiGianLuyenChe, hienThiPopupBoThi, capNhatBangLuyenChe
// Phụ thuộc: readyTt, readyApi (core/runtime-state.js), NGHE, TALENT_IDS, MASTERY_BANDS, MASTERY_LABELS, TIME_TEST_REGEX (core/constants.js), updateTimeInText (core/utils.js), calculateRecipeTimeDiscount, syncCraftTime (features/craft-time/index.js), isRecipeUnderTier, professionTitle, professionMaxGrade, roundExp, expOfResult, masteryExpMultiplier (core/profession.js), formatMasteryProgress (features/mastery/exp.js), formatCucPhamBonusStatus (features/cuc-pham-bonus/index.js), getReactProps, getReactFiber, getFiberOwnText, setCustomTip, parseNumericGt (ui/react-fiber.js), describeTalentRowValue (ui/talent-panel.js), capNhatPopupTooltip (ui/display-stats.js), abandonExamSession (features/khao-hach/exam-session.js), ngheTheoDanhXung (ui/can-co-panel.js)

  function ngheLuyenCheDangMo() {
    const button = document.querySelector(".lc-tab button.dang-mo");
    if (!button) return null;
    const text = button.textContent.trim().toLowerCase();
    if (text.includes("luyện đan")) return "luyen_dan";
    if (text.includes("chế phù")) return "che_phu";
    if (text.includes("luyện bảo")) return "luyen_bao";
    if (text.includes("trận pháp")) return "tran_phap";
    return null;
  }

  function activeRecipeGradeFromDOM(luyenCheRoot) {
    const activeBtn = luyenCheRoot.querySelector(".lc-ds button.dang-mo");
    if (!activeBtn) return 1;
    const phamSpan = activeBtn.querySelector("[class*='pham-']");
    if (phamSpan) {
      const match = String(phamSpan.className).match(/pham-(\d+)/);
      if (match) return Number(match[1]) || 1;
    }
    return 1;
  }

  function capNhatBangHuongDan(activeNgheId) {
    const helpPop = document.querySelector(".ui-popup.ui-help-pop");
    if (!helpPop || !activeNgheId) return;
    const tenNghe = (NGHE[activeNgheId] && NGHE[activeNgheId].ten) || "Tứ Nghệ";
    const isFire = activeNgheId === "luyen_dan" || activeNgheId === "luyen_bao";
    const signature = `${activeNgheId}-v0100`;
    if (helpPop.getAttribute("data-tu-nghe-help") === signature) return;
    helpPop.setAttribute("data-tu-nghe-help", signature);

    const paragraphs = [
      `Tỉ lệ thành bại và phẩm chất mẻ luyện dựa vào Bậc tay nghề (Sơ Thành → Tiểu Thành → Đại Thành → Viên Mãn) và Thiên phú ${tenNghe} (0–100, mốc chuẩn 20–39). Cảnh giới và cấp nghề chính chỉ quyết định phẩm cấp đơn phương tối đa được phép luyện (vượt tối đa 1 phẩm).`,
      `Rút ngắn thời gian luyện chế: Đơn phương dưới cấp nghề luôn tự động giảm 50% thời gian luyện. Đơn phương cùng cấp nghề được giảm theo Bậc tay nghề: Tiểu Thành giảm 10% · Đại Thành giảm 25% · Viên Mãn giảm 50% thời gian luyện.`,
      `Dụng cụ/Lò: Đúng phẩm món luyện đạt 100% hiệu suất chuẩn. Mỗi phẩm vượt giúp giảm 5% hỏng và +5% phẩm chất; thiếu dụng cụ hoặc dùng dụng cụ thấp phẩm hơn món luyện sẽ bị phạt tăng hỏng và giảm phẩm chất.`,
      `Hỏa hầu: An toàn giảm 20% hỏng, khóa Hỏng nặng = 0% và Cực phẩm = 0%, tốn ×1.5 thời gian; Cân bằng giữ chuẩn; Mạo hiểm +24% dịch phẩm chất lên Thượng/Cực, tốn ×0.75 thời gian nhưng tăng 25% tổng hỏng (sàn hỏng ≥ 10%, tỉ trọng hỏng nặng ≥ 45%).`,
      `${isFire ? "Hỏa linh căn (−8% hỏng, +8% phẩm chất) và Dị hỏa (+12% phẩm chất, −5% nổ lò) hỗ trợ mạnh cho Đan/Khí. " : "Linh căn hợp hệ (+5% phẩm chất, −3% hỏng) hỗ trợ khi trùng hệ. "}Nơi luyện và Lửa bí phương thuận lợi giúp +5% phẩm chất, −3% hỏng. Dẫn dược cùng hệ hoặc tương sinh giúp +10% phẩm chất và −10% hỏng mỗi mẻ.`,
      `Trần Thượng / Cực đúng phẩm: Sơ Thành (8% / 0%) · Tiểu Thành (16% / 0%) · Đại Thành (26% / 4%) · Viên Mãn (36% / 12%). Vượt 1 phẩm: Cực 0%, Thượng ≤ 10%. Kinh nghiệm tay nghề: Hỏng +0.5 · Hạ +1 · Trung +2 · Thượng +3 · Cực +5.`,
      `Thưởng ngộ đạo Cực phẩm: Mỗi cấp nghề chính (Đồ, Sư, Đại sư, Tông, Thánh), khi luyện ra mẻ Cực phẩm lần đầu sẽ được thưởng vĩnh viễn chỉ số cơ bản: lần 1 +3 điểm, lần 2 +1 điểm (tối đa 2 lượt mỗi cấp nghề; chỉ khi thăng cấp nghề chính mới làm mới lại lượt thưởng). Luyện Bảo (+Căn cốt) · Luyện Đan (+Thần thức) · Chế Phù (+Thần thức) · Trận Pháp (+Ngộ tính).`,
      ...(activeNgheId === "che_phu" ? [
        `Phù Lục Tinh Phẩm: Khi chế phù ra mẻ Cực Phẩm, lá bùa tạo ra sẽ được thăng hoa thành bản Tinh Phẩm với linh văn tinh thuần, giá bán tăng gấp 3 lần và toàn bộ chỉ số hiệu quả cốt lõi (sát thương chiêu thức, lượng khiên thuẫn, hồi phục sinh cơ, xác suất khống chế, cự ly truyền tống/dò đường) đều mạnh hơn ~1.5 lần!`
      ] : [])
    ];

    let container = helpPop.querySelector(".tu-nghe-help-content");
    if (!container) {
      for (const child of helpPop.children) {
        if (!child.classList.contains("tu-nghe-help-content")) {
          child.style.display = "none";
        }
      }
      container = document.createElement("div");
      container.className = "tu-nghe-help-content";
      helpPop.appendChild(container);
    }
    container.replaceChildren();
    const b = document.createElement("b");
    b.textContent = `${tenNghe} (Tứ Nghệ Tái Cấu Trúc)`;
    container.appendChild(b);
    for (const text of paragraphs) {
      const p = document.createElement("p");
      p.textContent = text;
      container.appendChild(p);
    }
  }

  function capNhatHienThiThoiGianLuyenChe(luyenCheRoot, discount) {
    if (!luyenCheRoot) return;

    const candidates = luyenCheRoot.querySelectorAll(
      ".lc-so-me button, .lc-so-me span, .lc-so-me label, .lc-so-me dd, button, .ui-nut, .lc-dau span, .lc-ds button, .lc-ds span, dd, dt, p"
    );

    candidates.forEach(el => {
      if (
        el.closest("table.dp-nguon") ||
        el.closest(".lc-thieu-dot") ||
        el.closest(".ui-help-pop") ||
        el.closest(".lc-phan-bo")
      ) {
        return;
      }

      const currentText = el.textContent ? el.textContent.trim() : "";
      if (!currentText || !TIME_TEST_REGEX.test(currentText)) return;

      if (el.children.length > 0) {
        let childHasTime = false;
        for (const child of el.children) {
          if (child.textContent && TIME_TEST_REGEX.test(child.textContent)) {
            childHasTime = true;
            break;
          }
        }
        if (childHasTime) return;
      }

      const rendered = el.getAttribute("data-tu-nghe-rendered-time-text");
      const lastDiscount = parseFloat(el.getAttribute("data-tu-nghe-last-discount") || "-1");
      let baseText = el.getAttribute("data-tu-nghe-orig-time-text");

      if (currentText !== rendered) {
        baseText = currentText.replace(/\s*\([-−]?\d+%\)/g, "").replace(/\s*[-−]\d+%/g, "");
        el.setAttribute("data-tu-nghe-orig-time-text", baseText);
      }

      if (!baseText) return;

      if (discount <= 0) {
        if (el.textContent !== baseText) el.textContent = baseText;
        el.removeAttribute("data-tu-nghe-rendered-time-text");
        el.removeAttribute("data-tu-nghe-last-discount");
        return;
      }

      if (lastDiscount === discount && currentText === rendered) return;

      const newText = updateTimeInText(baseText, discount);
      if (el.textContent !== newText) {
        el.textContent = newText;
        el.setAttribute("data-tu-nghe-rendered-time-text", newText);
        el.setAttribute("data-tu-nghe-last-discount", String(discount));
      }
    });
  }

  function hienThiPopupBoThi(onXacNhanCo) {
    if (typeof document === "undefined") return;
    if (document.querySelector(".tu-nghe-confirm-modal")) return;

    const overlay = document.createElement("div");
    overlay.className = "tu-nghe-confirm-modal";
    overlay.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(4px);
      z-index: 999999;
      display: flex;
      align-items: center;
      justify-content: center;
    `;

    const box = document.createElement("div");
    box.className = "ui-modal-box bnv-khung";
    box.style.cssText = `
      background: #18181b;
      border: 1px solid #713f12;
      border-radius: 8px;
      padding: 22px 20px 18px;
      max-width: 440px;
      width: 90%;
      box-shadow: 0 12px 36px rgba(0, 0, 0, 0.9);
      display: flex;
      flex-direction: column;
      align-items: center;
      box-sizing: border-box;
      font-family: inherit;
    `;

    const titleEl = document.createElement("div");
    titleEl.textContent = "Từ bỏ khảo hạch";
    titleEl.className = "chu-vang";
    titleEl.style.cssText = `
      font-size: 1.05em;
      font-weight: bold;
      margin-bottom: 12px;
      text-align: center;
    `;

    const msgEl = document.createElement("div");
    msgEl.textContent = "Có muốn bỏ thi không. Bỏ thi sẽ tính là trượt và 1 năm sau mới được thi lại.";
    msgEl.style.cssText = `
      font-size: 0.95em;
      line-height: 1.6;
      color: #e4e4e7;
      text-align: center;
      margin-bottom: 22px;
    `;

    const btnRow = document.createElement("div");
    btnRow.style.cssText = `
      display: flex;
      gap: 14px;
      width: 100%;
      justify-content: center;
    `;

    // Nút "Không" (Ở lại tiếp tục làm bài thi)
    const btnKhong = document.createElement("button");
    btnKhong.className = "btn-act btn-phu";
    btnKhong.textContent = "Không";
    btnKhong.style.cssText = `
      flex: 1;
      padding: 9px 0;
      font-size: 0.95em;
      font-weight: bold;
      cursor: pointer;
      text-align: center;
      border-radius: 6px;
    `;

    // Nút "Có" (Chấp nhận trượt và thoát)
    const btnCo = document.createElement("button");
    btnCo.className = "btn-act nut-chinh";
    btnCo.textContent = "Có";
    btnCo.style.cssText = `
      flex: 1;
      padding: 9px 0;
      font-size: 0.95em;
      font-weight: bold;
      cursor: pointer;
      text-align: center;
      border-radius: 6px;
      background: #7f1d1d;
      border: 1px solid #dc2626;
      color: #fee2e2;
    `;

    const closePopup = () => {
      overlay.remove();
    };

    btnKhong.addEventListener("click", ev => {
      ev.preventDefault();
      ev.stopPropagation();
      closePopup();
    });

    btnCo.addEventListener("click", ev => {
      ev.preventDefault();
      ev.stopPropagation();
      closePopup();
      if (typeof onXacNhanCo === "function") {
        onXacNhanCo();
      }
    });

    btnRow.appendChild(btnKhong);
    btnRow.appendChild(btnCo);

    box.appendChild(titleEl);
    box.appendChild(msgEl);
    box.appendChild(btnRow);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    btnKhong.focus();
  }

  function capNhatBangLuyenChe() {
    const mastery = readyApi ? readyApi.getMasteryAll() : null;
    const activeNgheId = ngheLuyenCheDangMo();
    capNhatPopupTooltip();
    if (!mastery || !activeNgheId) return;
    capNhatBangHuongDan(activeNgheId);

    let st = null;
    try {
      st = typeof readyTt.state === "function" ? readyTt.state() : null;
    } catch {
      st = null;
    }
    const nhanVat = st && st.run && st.run.nhanVat;
    const profession = nhanVat && nhanVat.nghe && nhanVat.nghe[activeNgheId];
    const currentTitle = professionTitle(activeNgheId, profession && profession.bac);
    const talentScore = readyApi && readyApi.hasData() ? readyApi.get(activeNgheId) : null;
    const masteryEntry = mastery.nghe && mastery.nghe[activeNgheId];
    const masteryBandName = masteryEntry
      ? MASTERY_BANDS[Math.max(0, Math.min(3, masteryEntry.cap))].ten
      : null;
    const isFireCraft = activeNgheId === "luyen_dan" || activeNgheId === "luyen_bao";

    const nodes = document.querySelectorAll(
      ".luyen-che .lc-dau span.ui-tip.hud-phu"
    );
    for (const node of nodes) {
      if (!/kinh nghiệm|Sơ Thành|Tiểu Thành|Đại Thành|Viên Mãn/i.test(node.textContent)) {
        continue;
      }
      const prefix = node.textContent.split("·")[0].trim();
      const prefixNgheId = ngheTheoDanhXung(prefix);
      const label = currentTitle || (prefixNgheId === activeNgheId
        ? prefix
        : MASTERY_LABELS[activeNgheId]);
      const baseProgress = formatMasteryProgress(activeNgheId, mastery, label);
      const value = baseProgress && talentScore !== null
        ? `${baseProgress} · Thiên phú ${talentScore}`
        : baseProgress;
      if (value && node.textContent !== value) node.textContent = value;
      setCustomTip(
        node,
        `Cấp nghề chính (${label}) giới hạn phẩm đơn phương có thể luyện (vượt tối đa 1 phẩm). Bậc tay nghề (${masteryBandName || "Sơ Thành"}) và Thiên phú (${talentScore ?? 30}) quyết định trực tiếp tỉ lệ thành công, phẩm chất và rút ngắn thời gian mỗi mẻ (−10% Tiểu Thành / −25% Đại Thành / −50% Viên Mãn). EXP tay nghề: Sơ Thành (10) → Tiểu Thành (25) → Đại Thành (45) → Viên Mãn (70).`
      );
    }

    const luyenCheRoot = document.querySelector(".luyen-che");
    if (!luyenCheRoot) return;

    // Khóa phòng thi nếu có activeSession
    if (nhanVat && nhanVat.tuNgheExam && nhanVat.tuNgheExam.activeSession) {
      const session = nhanVat.tuNgheExam.activeSession;

      // 1. Thanh thông tin Khảo hạch (chuẩn phong cách giao diện tu tiên của game)
      let banner = luyenCheRoot.querySelector(".khao-hach-banner");
      if (!banner) {
        banner = document.createElement("div");
        banner.className = "khao-hach-banner hud-phu";
        banner.style.cssText = `
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 6px 12px;
          margin: 4px 8px 10px;
          background: rgba(0, 0, 0, 0.35);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-left: 3px solid #ca8a04;
          border-radius: 4px;
          font-size: 0.88em;
          box-sizing: border-box;
        `;
      }
      const lcDau = luyenCheRoot.querySelector(".lc-dau");
      if (lcDau && banner.previousElementSibling !== lcDau) {
        try {
          if (typeof lcDau.after === "function") {
            lcDau.after(banner);
          } else if (lcDau.parentNode) {
            lcDau.parentNode.insertBefore(banner, lcDau.nextSibling);
          } else {
            luyenCheRoot.prepend(banner);
          }
        } catch {
          try { luyenCheRoot.prepend(banner); } catch {}
        }
      } else if (!lcDau && !banner.parentElement) {
        try { luyenCheRoot.prepend(banner); } catch {}
      }
      const dpRepo = (readyTt && readyTt.content && readyTt.content.donPhuong) || (typeof window !== "undefined" && window.tuTien && window.tuTien.content && window.tuTien.content.donPhuong);
      const itemsRepo = (readyTt && readyTt.content && readyTt.content.items) || (typeof window !== "undefined" && window.tuTien && window.tuTien.content && window.tuTien.content.items);
      const examDp = dpRepo && typeof dpRepo.get === "function" ? dpRepo.get(session.recipeId) : null;
      let examDpName = (examDp && examDp.ten) || "";
      if (!examDpName && examDp && examDp.ra && itemsRepo && typeof itemsRepo.get === "function") {
        try {
          const it = itemsRepo.get(examDp.ra);
          if (it && it.ten) examDpName = it.ten;
        } catch {}
      }
      if (!examDpName && itemsRepo && typeof itemsRepo.get === "function") {
        try {
          const it = itemsRepo.get(String(session.recipeId).replace(/^dp\./, "item."));
          if (it && it.ten) examDpName = it.ten;
        } catch {}
      }
      if (!examDpName) examDpName = session.recipeId;
      const examGrade = Number(examDp && (examDp.pham_cap ?? examDp.pham)) || 1;

      let equippedToolGrade = 0;
      let equippedToolName = "";
      if (itemsRepo && nhanVat && nhanVat.trangBi) {
        for (const itemId of Object.values(nhanVat.trangBi)) {
          if (!itemId) continue;
          const item = itemsRepo.get ? itemsRepo.get(itemId) : null;
          if (item && item.dung_cu === session.ngheId) {
            let g = Number(item.pham_cap ?? item.pham) || 0;
            if (item.dung_cu_tinh_pham || (typeof item.id === "string" && item.id.endsWith("_tinh_pham"))) g += 1;
            if (g > equippedToolGrade) {
              equippedToolGrade = g;
              equippedToolName = item.ten || itemId;
            }
          }
        }
      }

      const remainCls = session.remainingAttempts > 1 ? "chu-luc" : "chu-do";
      const bannerHTML = `<div style="display: flex; align-items: center; gap: 6px;"><span class="chu-vang" style="font-weight: 600;">Khảo hạch thăng cấp</span><span style="opacity: 0.5;">·</span><span>Đề bài: <span style="color: #f4f4f5; font-weight: 500;">${examDpName}</span></span></div><div style="display: flex; align-items: center; gap: 6px;"><span>Lượt thi: <span class="${remainCls}" style="font-weight: 600;">${session.remainingAttempts}/3 mẻ</span></span></div>`;
      if (banner.innerHTML !== bannerHTML) banner.innerHTML = bannerHTML;
      setCustomTip(
        banner,
        `Kỳ thi khảo hạch thăng cấp ${MASTERY_LABELS[session.ngheId] || ""}: Luyện thành công ít nhất 1 mẻ (Hạ/Trung/Thượng/Cực) để thăng bậc. Nếu thất bại cả 3 mẻ hoặc bỏ thi sẽ tính là trượt và 1 năm sau mới được thi lại.`
      );

      // 2. Chuyển tab nghề và khóa các tab nghề khác
      const allTabButtons = luyenCheRoot.querySelectorAll(".lc-tab button, .lc-tabs button, .lc-dau button, [class*='lc-tab'] button");
      let myTabBtn = null;
      for (const tabBtn of allTabButtons) {
        const btnText = tabBtn.textContent.trim();
        const tabNghe = ngheTheoDanhXung(btnText) || TALENT_IDS.find(id => PROFESSION_TITLES[id] && PROFESSION_TITLES[id].some(t => btnText.includes(t)));
        if (tabNghe === session.ngheId) {
          myTabBtn = tabBtn;
          tabBtn.style.display = "";
        } else if (tabNghe) {
          tabBtn.style.display = "none";
        }
      }
      if (myTabBtn && !myTabBtn.classList.contains("dang-mo") && !myTabBtn.classList.contains("active")) {
        myTabBtn.click();
        setTimeout(() => { try { capNhatBangLuyenChe(); } catch {} }, 60);
        setTimeout(() => { try { capNhatBangLuyenChe(); } catch {} }, 180);
      }

      // 3. Khóa và chọn đúng đơn phương đề bài trong danh sách
      const allRecipeButtons = [...luyenCheRoot.querySelectorAll(".lc-ds button, [class*='lc-ds'] button, .lc-danh-sach button")];
      let examRecipeBtn = null;
      const targetRecipeId = session.recipeId;
      const cleanTargetId = String(targetRecipeId).replace(/^dp\./, "").toLowerCase();
      const targetNameLower = examDpName.toLowerCase().trim();

      for (const rBtn of allRecipeButtons) {
        let isMatch = false;

        // a. So khớp qua React Props / Fiber
        const props = getReactProps(rBtn);
        if (props) {
          if (props.dp === targetRecipeId || props.recipe === targetRecipeId || props.id === targetRecipeId) isMatch = true;
          else if (props.dp && typeof props.dp === "object" && props.dp.id === targetRecipeId) isMatch = true;
        }
        if (!isMatch) {
          const fiber = getReactFiber(rBtn);
          if (fiber) {
            for (let cur = fiber; cur && !isMatch; cur = cur.return) {
              const mp = cur.memoizedProps;
              if (mp) {
                if (mp.dp === targetRecipeId || mp.recipe === targetRecipeId || mp.id === targetRecipeId) isMatch = true;
                else if (mp.dp && typeof mp.dp === "object" && mp.dp.id === targetRecipeId) isMatch = true;
              }
              if (cur.key && String(cur.key).toLowerCase().includes(cleanTargetId)) isMatch = true;
            }
          }
        }

        // b. So khớp qua text hiển thị
        if (!isMatch) {
          const txt = (rBtn.textContent || "").toLowerCase().trim();
          if (targetNameLower && (txt.includes(targetNameLower) || targetNameLower.includes(txt))) {
            isMatch = true;
          } else if (cleanTargetId && txt.includes(cleanTargetId.replace(/_/g, " "))) {
            isMatch = true;
          }
        }

        if (isMatch) {
          examRecipeBtn = rBtn;
        }
      }

      if (examRecipeBtn) {
        for (const rBtn of allRecipeButtons) {
          if (rBtn === examRecipeBtn) {
            rBtn.style.display = "";
            rBtn.style.pointerEvents = "";
            rBtn.style.opacity = "";
            rBtn.style.outline = "2px solid #eab308";
            rBtn.style.outlineOffset = "2px";
          } else {
            rBtn.style.display = "";
            rBtn.style.pointerEvents = "none";
            rBtn.style.opacity = "0.35";
            rBtn.style.cursor = "not-allowed";
            rBtn.style.outline = "";
          }
        }
        if (!examRecipeBtn.classList.contains("dang-mo") && !examRecipeBtn.classList.contains("active")) {
          examRecipeBtn.click();
        }
      }

      // 4. Khóa số mẻ về 1 mẻ để làm bài từng lượt
      for (const bBtn of luyenCheRoot.querySelectorAll(".lc-so-me button, .lc-so-me .ui-nut")) {
        const bTxt = bBtn.textContent.trim();
        if (bTxt === "1" || /1\s*mẻ/i.test(bTxt)) {
          bBtn.style.display = "";
          if (!bBtn.classList.contains("dang-mo") && !bBtn.classList.contains("active")) {
            bBtn.click();
          }
        } else if (/\d+|tối đa/i.test(bTxt)) {
          bBtn.style.display = "none";
        }
      }

      // 5. Khóa nút Thôi / Xong / Đóng panel khi đang thi
      if (!luyenCheRoot._tuNgheExitGuardAttached) {
        luyenCheRoot._tuNgheExitGuardAttached = true;
        luyenCheRoot.addEventListener("click", ev => {
          if (luyenCheRoot._tuNgheAllowExitOnce) {
            luyenCheRoot._tuNgheAllowExitOnce = false;
            return;
          }
          const btn = ev.target && ev.target.closest ? ev.target.closest("button") : null;
          if (!btn) return;
          const txt = (btn.textContent || "").trim();
          const isExitBtn =
            txt === "Thôi" ||
            txt === "Xong" ||
            btn.classList.contains("btn-phu") ||
            btn.classList.contains("btn-dong") ||
            btn.classList.contains("ui-panel-dong") ||
            btn.matches(".lc-dong, button:has(.fa-times)");

          if (!isExitBtn) return;

          const curState = (readyTt && typeof readyTt.state === "function") ? readyTt.state() : null;
          const curNv = curState && curState.run && curState.run.nhanVat;
          if (curNv && curNv.tuNgheExam && curNv.tuNgheExam.activeSession) {
            ev.preventDefault();
            ev.stopPropagation();
            ev.stopImmediatePropagation();

            hienThiPopupBoThi(() => {
              if (readyTt && readyTt.game && typeof readyTt.game.dev === "function") {
                readyTt.game.dev(st => {
                  if (st && st.run && st.run.nhanVat) {
                    abandonExamSession(st.run, st.run.nhanVat);
                  }
                });
              }
              syncExamMuiDanSuppression(readyTt, false);
              if (readyTt && readyTt.ui && readyTt.ui.toast) {
                readyTt.ui.toast("Đã từ bỏ khảo hạch. 1 năm sau mới được thi lại tại đây.");
              }
              luyenCheRoot._tuNgheAllowExitOnce = true;
              btn.click();
            });
          }
        }, true);
      }
    } else {
      const oldBanner = luyenCheRoot.querySelector(".khao-hach-banner");
      if (oldBanner) oldBanner.remove();
      luyenCheRoot._tuNgheAllowExitOnce = false;
      for (const tabBtn of luyenCheRoot.querySelectorAll(".lc-tab button, .lc-tabs button, .lc-dau button, [class*='lc-tab'] button")) {
        tabBtn.style.display = "";
      }
      for (const rBtn of luyenCheRoot.querySelectorAll(".lc-ds button, [class*='lc-ds'] button")) {
        rBtn.style.display = "";
        rBtn.style.pointerEvents = "";
        rBtn.style.opacity = "";
      }
      for (const bBtn of luyenCheRoot.querySelectorAll(".lc-so-me button, .lc-so-me .ui-nut")) {
        bBtn.style.display = "";
      }
    }

    const sectionTitles = luyenCheRoot.querySelectorAll("section.ui-collapse h2 .ui-collapse-ten");
    for (const titleSpan of sectionTitles) {
      if (titleSpan.textContent.trim() === "Nguồn điểm") {
        titleSpan.textContent = "Yếu tố luyện chế";
      }
    }

    for (const tipNode of luyenCheRoot.querySelectorAll(".lc-lieu dt .ui-tip, .lc-so-me .ui-tip")) {
      const label = tipNode.textContent.trim();
      if (label === "Chủ liệu") {
        setCustomTip(
          tipNode,
          "Nguyên liệu bắt buộc cho mỗi mẻ. Nếu Hỏng nhẹ: giữ lại ½ chủ liệu. Nếu Hỏng nặng (nổ lò/phản phệ): mất toàn bộ nguyên liệu."
        );
      } else if (label === "Phụ liệu") {
        setCustomTip(
          tipNode,
          "Tự chọn trong túi đúng loại và phẩm yêu cầu (hỏng thì mất). Dùng phụ liệu có phẩm cấp cao hơn yêu cầu giúp +10% dịch phẩm chất lên Trung/Thượng/Cực."
        );
      } else if (label === "Dẫn dược") {
        setCustomTip(
          tipNode,
          "Không bắt buộc, tốn 1 món mỗi mẻ. Cùng hệ hoặc hệ tương sinh với món luyện giúp +10% dịch phẩm chất lên Trung/Thượng/Cực và giảm 10% tổng hỏng. Dẫn dược khắc hệ bị −10% phẩm chất."
        );
      } else if (label === "Hỏa hầu") {
        setCustomTip(
          tipNode,
          "Cách khống chế nhịp luyện: An toàn (−20% hỏng, 0% hỏng nặng, 0% Cực phẩm, tốn ×1.5 thời gian) · Cân bằng (tỉ lệ và thời gian chuẩn) · Mạo hiểm (+24% dịch phẩm chất lên Thượng/Cực, tốn ×0.75 thời gian nhưng +25% tổng hỏng và dễ hỏng nặng)."
        );
      } else if (label === "Số mẻ") {
        setCustomTip(
          tipNode,
          "Số mẻ luyện cùng lúc. Món dưới cấp tự động giảm 50% thời gian. Món cùng cấp giảm theo Bậc tay nghề: Tiểu Thành (−10%), Đại Thành (−25%), Viên Mãn (−50% thời gian)."
        );
      }
    }

    let hasDanSinhSelected = false;
    for (const chip of luyenCheRoot.querySelectorAll(".lc-lieu .ui-select .hud-phu, .ui-popup .ui-item-option .hud-phu")) {
      const t = chip.textContent.trim();
      if (/10% Hạ thành Thượng|Tương sinh/i.test(t)) {
        if (chip.closest(".lc-lieu")) hasDanSinhSelected = true;
        const nextText = "— Tương sinh (+10% phẩm, −10% hỏng)";
        if (chip.textContent !== nextText) chip.textContent = nextText;
      } else if (/\+6 điểm|Cùng hệ/i.test(t)) {
        if (chip.closest(".lc-lieu")) hasDanSinhSelected = true;
        const nextText = "— Cùng hệ (+10% phẩm, −10% hỏng)";
        if (chip.textContent !== nextText) chip.textContent = nextText;
      } else if (/[−-]15 điểm|Khắc hệ/i.test(t)) {
        const nextText = "— Khắc hệ (−10% phẩm chất)";
        if (chip.textContent !== nextText) chip.textContent = nextText;
      }
    }

    const activeRecipeGrade = activeRecipeGradeFromDOM(luyenCheRoot);
    const currentMaxGrade = professionMaxGrade(profession && profession.bac);
    const currentMasteryCap = masteryEntry ? masteryEntry.cap : 0;
    const timeDiscount = calculateRecipeTimeDiscount(activeRecipeGrade, currentMaxGrade, currentMasteryCap);
    syncCraftTime(readyTt, mastery, activeNgheId, timeDiscount);
    capNhatHienThiThoiGianLuyenChe(luyenCheRoot, timeDiscount);
    const expMult = masteryExpMultiplier(activeRecipeGrade, currentMaxGrade, currentMasteryCap);

    for (const p of luyenCheRoot.querySelectorAll("p.hud-phu")) {
      if (/Kinh nghiệm mẻ này|Kinh nghiệm tay nghề/i.test(p.textContent)) {
        const tipSpan = p.querySelector(".ui-tip");
        const fmtExp = v => String(roundExp(v * expMult));
        const multTag = expMult > 1
          ? ` (×${expMult} vượt phẩm)`
          : expMult < 1
            ? ` (×${expMult} thấp phẩm)`
            : "";
        const expSummary = expMult <= 0
          ? ": +0 (Món quá thấp phẩm so với tay nghề, không tăng thêm EXP)"
          : `: Hỏng +${fmtExp(0.5)} · Hạ +${fmtExp(1)} · Trung +${fmtExp(2)} · Thượng +${fmtExp(3)} · Cực +${fmtExp(5)}${multTag}`;
        if (tipSpan) {
          if (tipSpan.textContent !== "Kinh nghiệm tay nghề") {
            tipSpan.textContent = "Kinh nghiệm tay nghề";
          }
          setCustomTip(
            tipSpan,
            "EXP tay nghề chuẩn: Hỏng +0.5 · Hạ +1 · Trung +2 · Thượng +3 · Cực +5 (Hỏng nặng +0). Vượt 1 phẩm: ×1.5 · Đúng phẩm chuẩn: ×1.0 · Thấp hơn 1 phẩm: ×0.5 (Sơ Thành) / ×0.3 (Tiểu Thành) / ×0.2 (Đại Thành) · Thấp hơn 2 phẩm: ×0.1 (Sơ Thành) / ×0 (từ Tiểu Thành)."
          );
          const nextSibling = tipSpan.nextSibling;
          if (nextSibling && nextSibling.nodeType === 3) {
            if (nextSibling.nodeValue !== expSummary) nextSibling.nodeValue = expSummary;
            let extra = nextSibling.nextSibling;
            while (extra) {
              if (extra.nodeType === 3 && extra.nodeValue !== "") {
                extra.nodeValue = "";
              } else if (extra.nodeType === 1 && extra.style && extra.style.display !== "none") {
                extra.style.display = "none";
              }
              extra = extra.nextSibling;
            }
          }
        } else {
          const expText = `Kinh nghiệm tay nghề${expSummary}`;
          if (p.textContent !== expText) p.textContent = expText;
        }
      }
    }

    let activeHoaHau = null;
    let activeHoaLabel = null;
    const hoaButtons = [...luyenCheRoot.querySelectorAll(".lc-hoa button[role='radio']")];
    const hoaTipTexts = [
      "Chế độ An toàn: Giảm 20% tổng tỉ lệ hỏng, khóa Hỏng nặng = 0% và Cực phẩm = 0%, đổi lại giảm 10% dịch phẩm chất.",
      "Chế độ Cân bằng: Giữ nguyên tỉ lệ thành bại và phân bổ phẩm chất chuẩn theo Bậc tay nghề và Thiên phú.",
      "Chế độ Mạo hiểm: Tăng mạnh +24% dịch phẩm chất lên Thượng/Cực, nhưng tăng 25% tổng hỏng (luôn có sàn hỏng ≥ 10%, tỉ trọng hỏng nặng ≥ 45%)."
    ];
    hoaButtons.forEach((btn, idx) => {
      const btnProps = getReactProps(btn);
      const isChecked =
        (btnProps && (btnProps["aria-checked"] === true || btnProps["aria-checked"] === "true")) ||
        btn.getAttribute("aria-checked") === "true" ||
        btn.classList.contains("dang-mo");
      if (isChecked) {
        activeHoaHau = idx === 0 ? "on" : idx === 2 ? "lieu" : "thuong";
        activeHoaLabel = getFiberOwnText(btn) || btn.textContent.trim();
      }
      if (hoaTipTexts[idx]) {
        setCustomTip(btn, hoaTipTexts[idx]);
      }
    });

    const hoaTaSpan = luyenCheRoot.querySelector(".lc-dd-hoa .lc-hoa-ta");
    if (hoaTaSpan && hoaTaSpan.style.display !== "none") {
      hoaTaSpan.style.display = "none";
    }

    const bonusEntry = readyApi ? readyApi.getBonus(activeNgheId) : null;
    const curBac = profession ? profession.bac : 0;
    const statusText = formatCucPhamBonusStatus(activeNgheId, bonusEntry, curBac);

    const phanBoEl = luyenCheRoot.querySelector(".lc-phan-bo");
    if (phanBoEl) {
      let statusEl = luyenCheRoot.querySelector(".lc-cuc-bonus-status");
      if (!statusEl) {
        statusEl = document.createElement("div");
        statusEl.className = "lc-cuc-bonus-status hud-phu";
        statusEl.style.fontSize = "0.85em";
        statusEl.style.marginTop = "4px";
        statusEl.style.textAlign = "right";
        statusEl.style.opacity = "0.9";
        phanBoEl.insertAdjacentElement("afterend", statusEl);
      } else if (statusEl.previousElementSibling !== phanBoEl) {
        phanBoEl.insertAdjacentElement("afterend", statusEl);
      }
      if (statusEl.textContent !== statusText) {
        statusEl.textContent = statusText;
      }
    }

    const phanBoTips = {
      "lc-hong_nang": "Hỏng nặng (Nổ lò / Phản phệ): Mất toàn bộ nguyên liệu mẻ này, nhận 0 EXP tay nghề và có nguy cơ chịu thương thế. Chế độ An toàn hoặc Thiêu đốt thọ nguyên sẽ khóa Hỏng nặng = 0%.",
      "lc-hong": "Hỏng nhẹ: Thất bại nhưng giữ lại được ½ chủ liệu (mất phụ liệu và dẫn dược). Nhận +0.5 EXP tay nghề chuẩn.",
      "lc-ha": "Hạ phẩm: Luyện thành công ở mức cơ bản. Nhận +1 EXP tay nghề chuẩn.",
      "lc-trung": "Trung phẩm: Luyện thành công ở mức khá, sản lượng cao hơn Hạ phẩm. Nhận +2 EXP tay nghề chuẩn.",
      "lc-thuong": "Thượng phẩm: Mẻ luyện chất lượng cao. Trần tối đa đúng phẩm theo tay nghề: Sơ Thành 8% · Tiểu Thành 16% · Đại Thành 26% · Viên Mãn 36% (vượt 1 phẩm tối đa 10%). Nhận +3 EXP tay nghề chuẩn.",
      "lc-cuc": `Cực phẩm: Đỉnh cao của mẻ luyện, chỉ xuất hiện từ bậc Đại Thành (trần 4%) và Viên Mãn (trần 12%) khi luyện đúng phẩm và không dùng chế độ An toàn. Nhận +5 EXP tay nghề chuẩn. Thưởng ngộ đạo cấp ${currentTitle || "hiện tại"}: ${statusText.replace(/^Cực phẩm:\s*/, "")}.`
    };
    for (const [clsName, tipText] of Object.entries(phanBoTips)) {
      const box = luyenCheRoot.querySelector(`.lc-phan-bo .${clsName}`);
      if (box) setCustomTip(box, tipText);
    }

    const rows = [...luyenCheRoot.querySelectorAll("table.dp-nguon tbody tr")];
    rows.forEach((el, idx) => {
      if (el.children.length !== 2) return;
      const left = el.children[0];
      const right = el.children[1];
      const tipSpan = left.querySelector(".ui-tip") || left;

      const fiberTen = getFiberOwnText(tipSpan);
      if (fiberTen && !/^(Thiên phú nghề|Bậc tay nghề)$/.test(fiberTen)) {
        tipSpan.setAttribute("data-tu-nghe-orig-ten", fiberTen);
      }
      const origTen = fiberTen && !/^(Thiên phú nghề|Bậc tay nghề)$/.test(fiberTen)
        ? fiberTen
        : (tipSpan.getAttribute("data-tu-nghe-orig-ten") || tipSpan.textContent.trim());

      const fiberGt = getFiberOwnText(right);
      if (fiberGt !== null && /^[+−-]?\d+(\s*\/\s*\d+)?$/.test(fiberGt)) {
        right.setAttribute("data-tu-nghe-orig-gt", fiberGt);
      } else if (/^[+−-]?\d+(\s*\/\s*\d+)?$/.test(right.textContent.trim())) {
        right.setAttribute("data-tu-nghe-orig-gt", right.textContent.trim());
      }
      const origGt = right.getAttribute("data-tu-nghe-orig-gt") || "0";
      const gt = parseNumericGt(origGt);

      if (idx === 0 || /^Chỉ số \(/i.test(origTen)) {
        if (el.style.display === "none") el.style.display = "";
        if (tipSpan.textContent !== "Thiên phú nghề") tipSpan.textContent = "Thiên phú nghề";
        const info = describeTalentRowValue(talentScore);
        if (right.textContent !== info.text) right.textContent = info.text;
        if (right.className !== info.cls) right.className = info.cls;
        setCustomTip(
          tipSpan,
          "Thiên phú bẩm sinh của nghề (0–100). Mốc 20–39: Chuẩn · 40–59: −15% hỏng, +12% phẩm chất · 60–79: −30% hỏng, +22% phẩm chất · 80–100: −45% hỏng, +32% phẩm chất · 0–19: +25% hỏng, −22% phẩm chất."
        );
        return;
      }

      if (idx === 1 || origTen === "Cảnh giới") {
        if (el.style.display === "none") el.style.display = "";
        if (tipSpan.textContent !== "Bậc tay nghề") tipSpan.textContent = "Bậc tay nghề";
        const isUnderTierRecipe = isRecipeUnderTier(activeRecipeGrade, profession && profession.bac);
        const timeDiscount = calculateRecipeTimeDiscount(activeRecipeGrade, currentMaxGrade, currentMasteryCap);
        const timeTag = isUnderTierRecipe
          ? " (Viên Mãn dưới cấp: −50% tg, +10% phẩm, −10% hỏng)"
          : (timeDiscount > 0 ? ` (−${Math.round(timeDiscount * 100)}% thời gian)` : "");
        const displayBandName = isUnderTierRecipe ? "Viên Mãn" : (masteryBandName || "—");
        const rightVal = displayBandName + timeTag;
        if (right.textContent !== rightVal) right.textContent = rightVal;
        if (right.className !== "") right.className = "";
        setCustomTip(
          tipSpan,
          "Tay nghề tích lũy qua thực hành quyết định bảng tỉ lệ nền, trần Thượng/Cực và giảm thời gian luyện: Sơ Thành (Hỏng 36%, trần Thượng 8%) · Tiểu Thành (Hỏng 22%, trần Thượng 16%, −10% thời gian) · Đại Thành (Hỏng 13%, trần Thượng 26%, Cực 4%, −25% thời gian) · Viên Mãn (Hỏng 9%, trần Thượng 36%, Cực 12%, −50% thời gian). Đặc biệt: luyện đơn phương dưới cấp nghề tự động áp dụng tay nghề Viên Mãn (−50% thời gian, +10% phẩm chất, −10% hỏng)."
        );
        return;
      }

      if (
        idx === 2 ||
        el.classList.contains("dp-tong") ||
        /^Điểm \/ độ khó/i.test(origTen) ||
        (currentTitle && origTen === currentTitle) ||
        origTen === MASTERY_LABELS[activeNgheId]
      ) {
        if (el.style.display !== "none") el.style.display = "none";
        return;
      }

      if (el.style.display === "none") el.style.display = "";
      if (tipSpan.textContent !== origTen) tipSpan.textContent = origTen;

      if (idx === 3) {
        let toolGrade = gt > 0 ? Math.round(gt / 3) : 0;
        const isExam = Boolean(nhanVat && nhanVat.tuNgheExam && nhanVat.tuNgheExam.activeSession);
        const isSupportedByExam = isExam && toolGrade < activeRecipeGrade;
        if (isSupportedByExam) {
          toolGrade = activeRecipeGrade;
        }
        let rightVal = "Đúng phẩm (Chuẩn)";
        let cls = "";
        if (isSupportedByExam) {
          rightVal = `Chuẩn trường thi (Phẩm ${activeRecipeGrade})`;
          cls = "chu-luc";
        } else if (toolGrade <= 0) {
          rightVal = "Chưa có (+18% hỏng, −12% phẩm)";
          cls = "chu-do";
        } else if (toolGrade < activeRecipeGrade) {
          rightVal = "Thấp phẩm (+8% hỏng, −6% phẩm)";
          cls = "chu-do";
        } else if (toolGrade > activeRecipeGrade) {
          const boost = 5 * Math.min(2, toolGrade - activeRecipeGrade);
          rightVal = `+${boost}% phẩm, −${boost}% hỏng`;
        }
        if (right.textContent !== rightVal) right.textContent = rightVal;
        if (right.className !== cls) right.className = cls;
        setCustomTip(
          tipSpan,
          isSupportedByExam
            ? `Thí sinh chưa trang bị dụng cụ chuẩn nên được khảo quan hỗ trợ dụng cụ chuẩn Phẩm ${activeRecipeGrade} cho kỳ thi này. Đạt 100% hiệu suất chuẩn.`
            : "Dụng cụ/lò ngang phẩm món luyện đạt 100% hiệu suất chuẩn. Mỗi bậc phẩm vượt hơn món luyện giúp giảm 5% tổng hỏng, giảm 5% tỉ trọng hỏng nặng và +5% dịch phẩm chất. Thiếu dụng cụ hoặc dùng dụng cụ thấp phẩm hơn món luyện sẽ làm tăng hỏng và giảm phẩm chất."
        );
        return;
      }

      if (origTen === "Hỏa linh căn") {
        const rightVal = gt > 0 ? "+8% phẩm, −8% hỏng" : "0";
        if (right.textContent !== rightVal) right.textContent = rightVal;
        if (right.className !== "") right.className = "";
        setCustomTip(
          tipSpan,
          "Đặc trưng của Luyện Đan và Luyện Bảo: có Hỏa linh căn giúp giảm 8% tổng tỉ lệ hỏng và +8% dịch phẩm chất lên Trung/Thượng/Cực."
        );
        return;
      }

      if (origTen.startsWith("Linh căn hợp hệ")) {
        const rightVal = gt > 0 ? "+5% phẩm, −3% hỏng" : "0";
        if (right.textContent !== rightVal) right.textContent = rightVal;
        if (right.className !== "") right.className = "";
        setCustomTip(
          tipSpan,
          "Linh căn nhân vật trùng hệ với lá phù hoặc trận pháp đang luyện giúp giảm 3% tổng hỏng và +5% dịch phẩm chất."
        );
        return;
      }

      if (origTen === "Thương thế") {
        const stacks = gt < 0 ? Math.round(Math.abs(gt) / 5) : 0;
        const rightVal = stacks > 0 ? `+${stacks * 8}% hỏng` : "0";
        const cls = stacks > 0 ? "chu-do" : "";
        if (right.textContent !== rightVal) right.textContent = rightVal;
        if (right.className !== cls) right.className = cls;
        setCustomTip(
          tipSpan,
          "Mỗi tầng thương thế làm tăng thêm 8% tỉ lệ thất bại (tối thiểu +3% mỗi tầng) và +4% tỉ trọng hỏng nặng."
        );
        return;
      }

      if (origTen === "Luyện vượt bậc") {
        const rightVal = gt < 0 ? "Vượt 1 phẩm (Cực 0%, Thượng ≤ 10%)" : "0";
        const cls = gt < 0 ? "chu-do" : "";
        if (right.textContent !== rightVal) right.textContent = rightVal;
        if (right.className !== cls) right.className = cls;
        setCustomTip(
          tipSpan,
          "Khi luyện món cao hơn 1 phẩm so với giới hạn cấp nghề chính: áp bảng tỉ lệ vượt phẩm (nền thất bại 90% / 80% / 68% / 50% theo độ thuần thục, giảm một nửa hiệu lực giảm hỏng và có sàn hỏng tối thiểu 78% / 65% / 50% / 32%), khóa Cực phẩm = 0% và giới hạn Thượng phẩm tối đa 10%."
        );
        return;
      }

      if (origTen === "Lửa bí phương") {
        const rightVal = gt > 0 ? "+5% phẩm, −3% hỏng" : (gt < 0 ? "−5% phẩm, +3% hỏng" : "0");
        const cls = gt < 0 ? "chu-do" : "";
        if (right.textContent !== rightVal) right.textContent = rightVal;
        if (right.className !== cls) right.className = cls;
        setCustomTip(
          tipSpan,
          "Mỗi bí phương hợp với một lối khống hỏa riêng (lửa nhỏ hoặc lửa lớn). Chọn đúng hỏa hầu bí phương cần được +5% phẩm chất và −3% hỏng; chọn ngược bị −5% phẩm chất và +3% hỏng."
        );
        return;
      }

      if (origTen === "Phụ liệu phẩm cao") {
        const rightVal = gt > 0 ? "+10% phẩm" : "0";
        if (right.textContent !== rightVal) right.textContent = rightVal;
        if (right.className !== "") right.className = "";
        setCustomTip(
          tipSpan,
          "Dùng phụ liệu có phẩm cấp cao hơn yêu cầu của đơn phương giúp +10% dịch phẩm chất lên Trung/Thượng/Cực."
        );
        return;
      }

      if (origTen === "Dẫn dược") {
        let rightVal = "0";
        let cls = "";
        if (gt > 0 || hasDanSinhSelected) {
          rightVal = "+10% phẩm, −10% hỏng";
        } else if (gt < 0) {
          rightVal = "−10% phẩm";
          cls = "chu-do";
        }
        if (right.textContent !== rightVal) right.textContent = rightVal;
        if (right.className !== cls) right.className = cls;
        setCustomTip(
          tipSpan,
          "Dẫn dược cùng hệ hoặc hệ tương sinh với món luyện giúp +10% dịch phẩm chất lên Trung/Thượng/Cực và giảm 10% tổng tỉ lệ hỏng. Dẫn dược khắc hệ bị −10% phẩm chất."
        );
        return;
      }

      if (isFireCraft && idx === 4) {
        const rightVal = gt > 0 ? "+12% phẩm, −5% nổ" : "0";
        if (right.textContent !== rightVal) right.textContent = rightVal;
        if (right.className !== "") right.className = "";
        setCustomTip(
          tipSpan,
          "Đặc trưng của Luyện Đan và Luyện Bảo: trang bị Dị hỏa / Linh hỏa giúp +12% dịch phẩm chất lên Thượng/Cực và giảm 5% tỉ trọng hỏng nặng."
        );
        return;
      }

      const locIndex = isFireCraft ? 5 : 4;
      if (idx === locIndex) {
        const rightVal = gt > 0 ? "+5% phẩm, −3% hỏng" : (gt < 0 ? "−5% phẩm, +3% hỏng" : "0");
        const cls = gt < 0 ? "chu-do" : "";
        if (right.textContent !== rightVal) right.textContent = rightVal;
        if (right.className !== cls) right.className = cls;
        setCustomTip(
          tipSpan,
          "Đan phòng, khí phòng sơn môn hoặc địa mạch thuận lợi giúp giảm 3% tổng hỏng và +5% dịch phẩm chất. Nơi hoang dã bất lợi làm tăng 3% hỏng và −5% phẩm chất."
        );
        return;
      }

      const hoaHauIndex = isFireCraft ? 6 : 5;
      if (idx === hoaHauIndex) {
        if (activeHoaLabel && tipSpan.textContent !== activeHoaLabel) {
          tipSpan.textContent = activeHoaLabel;
        }
        const effectiveHoa = activeHoaHau || (gt > 0 ? "on" : gt < 0 ? "lieu" : "thuong");
        let rightVal = "Chuẩn";
        let cls = "";
        if (effectiveHoa === "on") {
          rightVal = "−20% hỏng (0% nổ, 0% Cực)";
        } else if (effectiveHoa === "lieu") {
          rightVal = "+24% phẩm, +25% hỏng";
          cls = "chu-do";
        }
        if (right.textContent !== rightVal) right.textContent = rightVal;
        if (right.className !== cls) right.className = cls;
        setCustomTip(
          tipSpan,
          "An toàn: giảm 20% hỏng, khóa Hỏng nặng = 0% và Cực = 0%, giảm 10% phẩm chất · Cân bằng: giữ tỉ lệ chuẩn · Mạo hiểm: +24% dịch phẩm chất nhưng tăng 25% tổng hỏng (sàn hỏng ≥ 10%, tỉ trọng hỏng nặng ≥ 45%)."
        );
      }
    });
  }
  // ===== src/ui/encounter-khao-hach.js =====
// [Tính năng] Cập nhật giao diện encounter khảo hạch, dọn cờ rớt, chuẩn hóa nút lựa chọn và thoại giám khảo.
// Cung cấp: capNhatEncounterKhaoHach
// Phụ thuộc: readyTt (core/runtime-state.js), TALENT_IDS, MASTERY_BANDS, KHAO_HACH_SCENE_CONFIGS, KHAO_HACH_QUOTE_REPLACEMENTS (core/constants.js), ngheTheoDanhXung (ui/can-co-panel.js), formatEncounterRequirementText (features/khao-hach/encounters.js), calculateKhaoHachFee (features/khao-hach/fees.js)

  function capNhatEncounterKhaoHach() {
    let curState = null;
    try {
      curState = (readyTt && typeof readyTt.state === "function" && readyTt.state()) ||
        (typeof window !== "undefined" && window.tuTien && typeof window.tuTien.state === "function" && window.tuTien.state());
    } catch {
      curState = null;
    }
    const run = curState && curState.run;
    const nhanVat = run && run.nhanVat;
    if (!run || !nhanVat) return;

    // 1. Tự động dọn cờ khao_hach_rot nếu đã qua >= 1 năm
    if (run.flags) {
      const viTri = run.viTri || (nhanVat && nhanVat.viTri);
      for (const ngheId of TALENT_IDS) {
        const flagKey = `khao_hach_rot.${ngheId}.${viTri}`;
        const rotNam = run.flags[flagKey];
        if (typeof rotNam === "number" && (run.nam - rotNam) >= 1) {
          delete run.flags[flagKey];
        }
      }
    }

    // 2. Quét toàn diện các leaf element trên trang có chứa "kinh nghiệm" hoặc "thi lại"
    const candidates = document.querySelectorAll(
      "p, span, em, small, div, i, b, strong, button, a, li, section"
    );
    for (const el of candidates) {
      if (el.children.length > 0) continue; // Chỉ xử lý leaf nodes
      const origText = el.textContent;
      if (!origText) continue;

      // Bắt các từ khóa xuất hiện trong chuỗi điều kiện
      if (!/kinh\s*nghiệm/i.test(origText) && !/thi\s*lại/i.test(origText)) {
        continue;
      }

      // Leo ngược lên tối đa 5 cấp cha để tìm ngữ cảnh nghề (tên nút, card, tiêu đề)
      let contextText = origText;
      let curr = el;
      for (let depth = 0; depth < 5 && curr; depth++) {
        const parentTxt = curr.textContent || "";
        if (/đan|phù|khí|bảo|trận/i.test(parentTxt)) {
          contextText = parentTxt;
          break;
        }
        curr = curr.parentElement;
      }

      const ngheId = ngheTheoDanhXung(contextText);
      if (!ngheId || !TALENT_IDS.includes(ngheId)) continue;

      const mastery = nhanVat.tuNgheMastery && nhanVat.tuNgheMastery.nghe && nhanVat.tuNgheMastery.nghe[ngheId];
      const cap = Math.max(0, Number(mastery && mastery.cap) || 0);
      const tenCap = (MASTERY_BANDS[cap] && MASTERY_BANDS[cap].ten) || `Cấp ${cap}`;

      const newText = formatEncounterRequirementText(origText, tenCap, cap);
      if (newText !== origText) {
        el.textContent = newText;
      }
    }

    // 3. Chuẩn hóa các nút lựa chọn trong scene khảo hạch (Chỉ còn "Vào thi" kèm lệ phí và "Quay ra phố")
    let activeNgheId = null;
    let activeFeeType = "linh_thach";

    const encScene = (curState && curState.enc && curState.enc.scene) ||
      (run && run.active && run.active.scene);
    if (encScene && KHAO_HACH_SCENE_CONFIGS[encScene]) {
      activeNgheId = KHAO_HACH_SCENE_CONFIGS[encScene].ngheId;
    }

    const encId = (curState && curState.enc && curState.enc.encounterId) ||
      (run && run.active && run.active.id) || "";
    if (/tong_mon/i.test(encId)) {
      activeFeeType = "cong_hien";
    }

    const choiceBtns = document.querySelectorAll(
      "button, [role='button'], .btn-act, .ui-nut, .choice-btn, .enc-choice, li, div"
    );
    for (const el of choiceBtns) {
      if (el.children.length > 2) continue;
      const raw = (el.textContent || "").trim();

      // Xác định nghề từ text nút hoặc ngữ cảnh cha nếu chưa có
      let choiceNgheId = activeNgheId;
      let choiceFeeType = activeFeeType;
      if (!choiceNgheId) {
        if (/Văn hỏa/i.test(raw)) choiceNgheId = "luyen_dan";
        else if (/Chậm bút/i.test(raw)) choiceNgheId = "che_phu";
        else if (/Nung lâu/i.test(raw)) choiceNgheId = "luyen_bao";
        else if (/Khắc chậm/i.test(raw)) choiceNgheId = "tran_phap";
        else {
          let curr = el;
          for (let depth = 0; depth < 5 && curr; depth++) {
            const parentTxt = curr.textContent || "";
            if (/đan|phù|khí|bảo|trận/i.test(parentTxt)) {
              choiceNgheId = ngheTheoDanhXung(parentTxt);
              if (/tong_mon/i.test(parentTxt) || /tông môn/i.test(parentTxt) || /cống hiến/i.test(parentTxt)) {
                choiceFeeType = "cong_hien";
              }
              break;
            }
            curr = curr.parentElement;
          }
        }
      }
      choiceNgheId = choiceNgheId || "luyen_dan";

      const fee = calculateKhaoHachFee(choiceNgheId, nhanVat, choiceFeeType);
      const feeLabel = choiceFeeType === "cong_hien" ? `${fee} Cống Hiến` : `${fee} Linh Thạch`;
      const vaoThiLabel = `Vào thi (Lệ phí: ${feeLabel})`;

      // Khớp lựa chọn thi hỏa hậu đầu tiên: "Thi, Văn hỏa" / "Thi, Chậm bút" / "Thi, Nung lâu" / "Thi, Khắc chậm" hoặc "Vào thi"
      if (
        /^(\d+\.\s*)?Thi,\s*(Văn hỏa|Chậm bút|Nung lâu|Khắc chậm)/i.test(raw) ||
        /^(\d+\.\s*)?Vào thi/i.test(raw)
      ) {
        const prefix = raw.match(/^\d+\.\s*/)?.[0] || "";
        const targetText = `${prefix}${vaoThiLabel}`;

        if (el.children.length === 0) {
          if (el.textContent !== targetText && !el.textContent.includes(feeLabel)) {
            const reasonMatch = raw.match(/\s*(\((?:cần|vừa rớt|cảnh giới|lệ phí|hiện có)[^)]*\))/i);
            const reasonSuffix = reasonMatch ? ` ${reasonMatch[1]}` : "";
            el.textContent = `${prefix}${vaoThiLabel}${reasonSuffix}`;
          }
        } else {
          const leaf = Array.from(el.querySelectorAll("*")).find(c =>
            c.children.length === 0 &&
            (/^(\d+\.\s*)?Thi,/i.test(c.textContent) || /^(\d+\.\s*)?Vào thi/i.test(c.textContent))
          );
          if (leaf && leaf.textContent !== targetText && !leaf.textContent.includes(feeLabel)) {
            const leafPrefix = leaf.textContent.match(/^\d+\.\s*/)?.[0] || prefix;
            leaf.textContent = `${leafPrefix}${vaoThiLabel}`;
          }
        }
      } else if (/^(\d+\.\s*)?Thi,\s*(Trung hỏa|Vũ hỏa|Thường bút|Một hơi|Tôi rèn|Huyết luyện|Khắc đều|Khắc gấp)/i.test(raw)) {
        // Ẩn các lựa chọn hỏa hậu / tốc độ thừa
        if (el.style.display !== "none") {
          el.style.display = "none";
        }
      } else if (/^4\.\s*Quay ra phố/i.test(raw)) {
        const newTxt = raw.replace(/^4\./, "2.");
        if (el.textContent !== newTxt) el.textContent = newTxt;
      }
    }

    // 4. Cập nhật câu thoại mô tả của giám khảo trong 4 nghề
    const descParagraphs = document.querySelectorAll("p, div, span");
    for (const p of descParagraphs) {
      if (p.children.length > 1) continue;
      const txt = p.textContent || "";
      if (txt.length > 30 && (/ám khói/i.test(txt) || /phù đường/i.test(txt) || /khí phòng/i.test(txt) || /trận đường/i.test(txt))) {
        for (const rep of KHAO_HACH_QUOTE_REPLACEMENTS) {
          if (rep.search.test(txt)) {
            p.textContent = txt.replace(rep.search, rep.replace);
            break;
          }
        }
      }
    }
  }

  // ===== src/ui/van-yeu-lau.js =====
// [Giao diện] Overlay DOM cho Vạn Yêu Lâu: ẩn thanh tab thương hội và đổi icon/nhãn Linh Thạch sang Yêu Đan theo lầu.
// Cung cấp: VAN_YEU_LAU_MODAL_CLASS, ensureVanYeuLauStyles, resolveActiveVanYeuLauModalFloor, syncVanYeuLauModalUI
// Phụ thuộc: getActiveVanYeuLauFloor (features/van-yeu-lau/hooks.js), getVanYeuLauFloorConfig (features/van-yeu-lau/catalog.js), readyTt (core/runtime-state.js)

  const VAN_YEU_LAU_MODAL_CLASS = "tu-nghe-van-yeu-lau";
  const VAN_YEU_LAU_STYLE_ID = "tu-nghe-van-yeu-lau-css";

  function ensureVanYeuLauStyles(doc) {
    if (!doc || typeof doc.getElementById !== "function" || typeof doc.createElement !== "function") return;
    if (doc.getElementById(VAN_YEU_LAU_STYLE_ID)) return;
    const target = doc.head || doc.documentElement;
    if (!target || typeof target.appendChild !== "function") return;

    const style = doc.createElement("style");
    style.id = VAN_YEU_LAU_STYLE_ID;
    if (typeof style.setAttribute === "function") {
      style.setAttribute("id", VAN_YEU_LAU_STYLE_ID);
    }
    style.textContent = [
      `.${VAN_YEU_LAU_MODAL_CLASS} .hud-chon.ui-tabs { display: none !important; }`,
      `.${VAN_YEU_LAU_MODAL_CLASS} .ui-patron-chip { display: none !important; }`
    ].join("\n");
    target.appendChild(style);
  }

  function resolveActiveVanYeuLauModalFloor(modalEl, state) {
    const active = state && state.run && state.run.active;
    if (active && active.id) {
      return getActiveVanYeuLauFloor(state);
    }
    const h1 = modalEl && typeof modalEl.querySelector === "function" ? modalEl.querySelector("h1") : null;
    const h1Text = h1 && typeof h1.textContent === "string" ? h1.textContent.trim() : "";
    const match = /^Vạn Yêu Lâu\s*·\s*Lầu\s*(\d+)/i.exec(h1Text);
    if (!match) return null;
    const cfg = getVanYeuLauFloorConfig(Number(match[1]));
    return cfg ? cfg.floor : null;
  }

  function resolveYeuDanMetaForUI(tt, floor) {
    const cfg = getVanYeuLauFloorConfig(floor);
    if (!cfg) return null;
    const itemsRepo = tt && tt.content && tt.content.items;
    const yeuDanItem = itemsRepo && typeof itemsRepo.get === "function" ? itemsRepo.get(cfg.yeuDanId) : null;
    const ten = (yeuDanItem && yeuDanItem.ten) || cfg.yeuDanId;
    let src = `/img/vat/yeu_tai/yeu_dan_${cfg.floor}.webp`;
    if (tt && tt.assets && typeof tt.assets.get === "function") {
      try {
        const resolved = tt.assets.get("item", cfg.yeuDanId);
        if (typeof resolved === "string" && resolved) src = resolved;
      } catch {}
    }
    return { id: cfg.yeuDanId, ten, src };
  }

  function syncVanYeuLauModalUI(doc, tt) {
    if (!doc || typeof doc.querySelectorAll !== "function") return false;
    const hostTt = tt || readyTt || (typeof window !== "undefined" ? window.tuTien : null);
    let state = null;
    try {
      state = hostTt && typeof hostTt.state === "function" ? hostTt.state() : null;
    } catch {
      state = null;
    }

    const modals = doc.querySelectorAll(".ui-modal.ui-trade");
    if (!modals || modals.length === 0) return false;

    let anyMatched = false;
    for (const modal of modals) {
      if (!modal || typeof modal.querySelectorAll !== "function") continue;
      const floor = resolveActiveVanYeuLauModalFloor(modal, state);
      const imgs = modal.querySelectorAll(".ui-price img.vat-anh, .linh-thach img.vat-anh, .ui-price img[src*='linh_thach'], .linh-thach img[src*='linh_thach']");
      const priceHolders = modal.querySelectorAll(".ui-price .linh-thach, .linh-thach");

      if (!floor) {
        if (modal.classList && typeof modal.classList.remove === "function") {
          modal.classList.remove(VAN_YEU_LAU_MODAL_CLASS);
        }
        for (const img of imgs) {
          if (!img || typeof img.getAttribute !== "function") continue;
          const origSrc = img.getAttribute("data-tu-nghe-orig-src");
          if (origSrc !== null) {
            img.setAttribute("src", origSrc);
            img.removeAttribute("data-tu-nghe-orig-src");
          }
          const origTitle = img.getAttribute("data-tu-nghe-orig-title");
          if (origTitle !== null) {
            if (origTitle) img.setAttribute("title", origTitle);
            else img.removeAttribute("title");
            img.removeAttribute("data-tu-nghe-orig-title");
          }
        }
        for (const holder of priceHolders) {
          if (!holder || typeof holder.removeAttribute !== "function") continue;
          if (holder.getAttribute("data-tu-nghe-yeu-dan")) {
            holder.removeAttribute("data-tu-nghe-yeu-dan");
            holder.removeAttribute("title");
            holder.removeAttribute("aria-label");
          }
        }
        continue;
      }

      anyMatched = true;
      ensureVanYeuLauStyles(doc);
      if (modal.classList && typeof modal.classList.add === "function") {
        modal.classList.add(VAN_YEU_LAU_MODAL_CLASS);
      }

      const meta = resolveYeuDanMetaForUI(hostTt, floor);
      if (!meta) continue;

      for (const img of imgs) {
        if (!img || typeof img.getAttribute !== "function" || typeof img.setAttribute !== "function") continue;
        if (img.getAttribute("data-tu-nghe-orig-src") === null) {
          img.setAttribute("data-tu-nghe-orig-src", img.getAttribute("src") || "");
        }
        if (img.getAttribute("data-tu-nghe-orig-title") === null) {
          img.setAttribute("data-tu-nghe-orig-title", img.getAttribute("title") || "");
        }
        if (img.getAttribute("src") !== meta.src) {
          img.setAttribute("src", meta.src);
        }
        if (img.getAttribute("title") !== meta.ten) {
          img.setAttribute("title", meta.ten);
        }
      }

      for (const holder of priceHolders) {
        if (!holder || typeof holder.setAttribute !== "function") continue;
        holder.setAttribute("data-tu-nghe-yeu-dan", meta.id);
        holder.setAttribute("title", meta.ten);
        holder.setAttribute("aria-label", meta.ten);
      }
    }

    return anyMatched;
  }
  // ===== src/ui/linh-dien-icons.js =====
// [Nội dung tĩnh] Icon data URL cho nút thao tác Linh Điền (tự sinh từ assets/thuhoach.png & assets/thuhoachtrong.png)
  const LINH_DIEN_HARVEST_ICONS = Object.freeze({
    harvestAll: "data:image/png;base64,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",
    harvestReplant: "data:image/png;base64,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sLCQFStWsGzZMhYvXszKlSuJxWLbxPv57rht25x77rncfffdXHrppSxZsmSbv8uyzL/+9S/+8Y9/4Pf7vXAgkUjw8MMPs3LlSr7//e9j2zbTp09nn3328YzGN7/5TR599FFvDP75z39y2223ceqpp3ohh3v85Cc/4bbbbvMk6AEv7HjyySc56qijBsXMrts8YcIE5s+fz7x58wC46KKLGDNmjOe97a3twO7zMwzDkd0LBHj33bedRrvycrLZLJFQiGzGaUGvq63FsDTenz/X7o31ikrI19ebTs75uPr/ziQB870ALFldGioMLQ8VBlF8PrupuYmqqkrKSsvIpDMeEYGua5iWlaMTd8gKP1q9FtO0QBSRFBlJdroDS4uK6Onq4u9/f5DYQMzL5No7oAv7orKx77zzDslkkn322cfLIG/Pg4jFYrS1tXmx8b333ksymaS6upprrrlmUF3XneCSJHH//fdzwgkncNZZZ/HjH/940ORvaWkZ5MY/8cQTfPTRR4N2yB0d4XCYu+66i5kzZ3L55Zdz11138d5773nqwG6Cz3XVXc/E/feaa67xvI2hSUxJkhgYGODuu+8eFMJomuZ4eorCqlWr+MUvfkFjYyMlJSXefXznO9/xynSyLOPz+Vi/fj233HIL3d3dg1z63/3ud/zyl79E13Xvtfzd+9VXX6WxsdFbzFu2bGHTpk34/X50Xef222+nr6+P6dOnc9VVV3lw7L25CuAauba2di983LBhA6qqeuIfqqIgSzKjx4whFI6wcfNGFi760JIVBcu25v7v4h+u3p0GQFj2zNxOX9j3qhgQEVRRaGprQTcMIgUR4vG4s0vJiueayrKMnHNVMpm0J2Ut2oBhEY1GCYaClBQXEw74ePnFF2lpbhqkuLO9ssgX8SDcBNK4ceOorKz0FsDQ6+nr66OrqwtBELj33nt57rnnUBSFO++8k9GjRw/qMHQX77333svVV1+NaTna8vfccw8ffvih1zzU3d09KL6trq7epploRyWx8vJyLrnkEtJpp4Ysy/I2YYG7+Gtra6mtrR3U5JTJZLZrfF2480svvcTcuXPz0KA6J598Mk888QR1dXUcc8wxLFmyhJtuuonKykpkWeb+++/n73//uwcldo2HKIqMGDHCk7aSJIm33nqLX/3qVwBUVlZy5ZVXeklU9xq7u7tJp9PePXV1ddHe3k4kEuHWW2/l6aefJhKJcMstt3g5Dbfykb+5bM+YfpGeqGGZxPr7MEyN5ubN9PX1UVpS6uVdEqkkxWVFlJeVYNs2i1YtZW3jRtEfDKAE1NduFm62OAdpdxgADxQkiPabil/uTWoJYSDeb3e0t1NXXYOqyt4gGoaJoetIooggiPh9PlKpFB2dHfj9flRFIRwMORRGgSCKoiAKAhs3rueNN15nw4Z1ZLNpbxJ/kawy7jW0trYOcpNdtz8/lgQ8duC+vj7+8pe/EI/H+eY3v8lZZ53F888/z49+9CN+85vfsHLlShRF4ZZbbuGaa64hq2WRZBkEgUwm451P13X6+/sHlRkvuOACRo8evdPipPmJxXzQkouA1HWdqVOn8cc//pGGhoZBQBafzzcoVHFr/O5rL774olclMU2TsWPH8pe//IXDDjsMRVG88qCmadi2zdy5c/n5z3/uGTOXZNUdzzFjxnggKdu2ef7554nH41RUVHDPPfdw1113cfrpp3sJSNM0Ofzww2loaPC+J5VKYds2sViMxx57DEEQuOmmmzjhhBOYNWsWN954Iw899BCdnZ07FErdG474wABdnZ3YtsXKVSuIxfqwsVB9KplMBtMymTB5ItHCKIJg8fact21EQTBMo9dSrXdzSfxPvKGdMwC5MkLSTi5Sfb55giqgGZq9es1qKisqKCoqJJVOoigyoVAQQXDLZxI+nx9BEFmyZAk+nw9FUb36smEYjoaAKFIQidDT081zzz3L8uXL6erq+kIfiDspmpubWb58+TYGYGi22k2K5bednnbaadx+++3MmTOHCy+8kNtuu43rr7+ec845h6amJm/3kiXZgRTnvttNYrmCK25MLEmSl1T7pLFxjdf+++/PgQceiKZp3rW7oJ0xY8bwxz/+kVdf/Q8HH3ywB5d1wzA3zzDUAIDThrp48eJBCcdrrrmG2tpaOjo66O7uRhRFrzVa0zRuv/12WlpavGcfDAYZN24clmVRXFzMzJkzvWtvamri9ddfx7ZtvvGNb3D66adjmiZXX301V155JVVVVRx88MHceOONhEIhL3nqYhFcOPd5553H9773PZ566inOPvtsbrnlFi688ELOPPNMz7jujSCg1pZmEok4Pd29LFq0GJ/fhygJqD4Fw9SZNnUKkydORpJk2npa+WDe+7YiCWhW9oNh04d9tDPu/84bgJx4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"
  });
  // ===== src/ui/linh-dien.js =====
// [Giao diện] Bàn cờ Xếp Hình phong cách Kinh Mạch và Tích hợp Động Phủ cho Linh Điền Đồ.
// Cung cấp: LINH_DIEN_MODAL_ID, LINH_DIEN_TRIGGER_ATTR, LINH_DIEN_STYLE_ID, LINH_DIEN_HIDDEN_CLASS, ensureLinhDienStyles, openLinhDienModal, closeLinhDienModal, renderLinhDienBoardSnapshot, syncLinhDienDongPhuUI, handleLinhDienGlobalKeydown
// Phụ thuộc: shapes.js, synergy.js, garden.js, hooks.js, readyTt (core/runtime-state.js)

  const LINH_DIEN_MODAL_ID = "tu-nghe-linh-dien-modal";
  const LINH_DIEN_TRIGGER_ATTR = "data-tu-nghe-linh-dien-trigger";
  const LINH_DIEN_STYLE_ID = "tu-nghe-linh-dien-css";
  const LINH_DIEN_HIDDEN_CLASS = "tu-nghe-linh-dien-hidden";

  let linhDienUIState = {
    isOpen: false,
    slot: null,
    selectedUid: null,
    placingItem: null,
    hoverCell: null,
    lastError: null,
    lastNotice: null,
    tt: null
  };
  let activeLinhDienUIState = linhDienUIState;
  let activeLinhDienDoc = null;

  function ensureLinhDienStyles(doc) {
    if (!doc || typeof doc.getElementById !== "function" || typeof doc.createElement !== "function") return;
    if (doc.getElementById(LINH_DIEN_STYLE_ID)) return;
    const target = doc.head || doc.documentElement;
    if (!target || typeof target.appendChild !== "function") return;

    const style = doc.createElement("style");
    style.id = LINH_DIEN_STYLE_ID;
    if (typeof style.setAttribute === "function") {
      style.setAttribute("id", LINH_DIEN_STYLE_ID);
    }
    style.textContent = [
      `.${LINH_DIEN_HIDDEN_CLASS} { display: none !important; }`,
      `.ld-modal-overlay {`,
      `  position: fixed; top: 0; left: 0; right: 0; bottom: 0;`,
      `  background: rgba(0, 0, 0, 0.55); z-index: 10000;`,
      `  display: flex; align-items: center; justify-content: center;`,
      `  padding: 12px; box-sizing: border-box; font-family: inherit;`,
      `}`,
      `.ld-modal-dialog {`,
      `  background: var(--giay, #fbf7ee); border: 1px solid rgba(43, 43, 43, 0.35); border-radius: 8px;`,
      `  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.35);`,
      `  color: var(--muc, #2b2b2b); width: 440px; max-width: 96vw; max-height: 92vh;`,
      `  display: flex; flex-direction: column; overflow-y: auto; overflow-x: hidden;`,
      `}`,
            `.ld-embedded-container {`,
      `  width: 100%; max-width: 100%; max-height: 68vh; overflow-y: auto; margin: 0; box-sizing: border-box;`,
      `  display: flex; flex-direction: column; gap: 6px; background: transparent; padding-bottom: 8px;`,
      `}`,

      `  width: 100%; max-width: 100%; margin: 0; box-sizing: border-box;`,
      `  display: flex; flex-direction: column; gap: 6px; background: transparent;`,
      `}`,
      `.ld-host-popup-rel { position: relative !important; }`,
      `.ld-host-close-x { position: absolute; top: 8px; right: 10px; z-index: 1005; width: 24px; height: 24px; padding: 0; display: flex; align-items: center; justify-content: center; border-radius: 4px; border: 1px solid rgba(43, 43, 43, 0.3); background: var(--giay, #fbf7ee); color: var(--chu-do, #991b1b); font-weight: bold; font-size: 14px; line-height: 1; cursor: pointer; pointer-events: auto !important; }`,
      `.ld-host-close-x:hover { background: rgba(179, 50, 42, 0.1); border-color: var(--chu-do, #991b1b); }`,
      `.ld-modal-header {`,
      `  display: flex; align-items: center; justify-content: space-between;`,
      `  padding: 6px 12px; border-bottom: 1px solid rgba(43, 43, 43, 0.15);`,
      `}`,
      `.ld-modal-title { font-size: 14px; font-weight: bold; color: var(--chu-do, #991b1b); display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }`,
      `.ld-modal-title-sub { font-size: 11px; font-weight: normal; color: rgba(43, 43, 43, 0.75); }`,
      `.ld-embedded-stats { width: 100%; text-align: center; padding: 2px 0; font-size: 11px; color: rgba(43, 43, 43, 0.78); }`,
      `.ld-upgrade-bar { display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: wrap; padding: 2px 6px; font-size: 11px; color: rgba(43, 43, 43, 0.85); }`,
      `.ld-upgrade-info { font-weight: 600; }`,
      `.ld-upgrade-btn { padding: 2px 8px; font-size: 11px; border-radius: 4px; border: 1px solid rgba(153, 27, 27, 0.45); background: rgba(153, 27, 27, 0.08); color: var(--chu-do, #991b1b); cursor: pointer; font-weight: 600; }`,
      `.ld-upgrade-btn:hover { background: rgba(153, 27, 27, 0.16); }`,
      `.ld-upgrade-max { font-size: 11px; font-weight: 600; color: #166534; }`,
      `.ld-modal-body {`,
      `  display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 6px 8px; width: 100%; box-sizing: border-box;`,
      `}`,
      `.ld-board-wrapper { --o: min(45px, calc((100vw - 56px) / 7)); position: relative; display: flex; flex-direction: column; align-items: center; width: 100%; }`,
      `.km-luoi.ld-grid {`,
      `  --o: min(45px, calc((100vw - 56px) / 7)); position: relative; display: grid; gap: 2px; flex: 0 0 auto; user-select: none; margin: 4px auto; justify-content: center;`,
      `  grid-template-columns: repeat(7, var(--o, 45px)); grid-template-rows: repeat(7, var(--o, 45px));`,
      `  pointer-events: auto !important; touch-action: manipulation;`,
      `}`,
      `.km-o.ld-cell {`,
      `  position: relative; width: var(--o, 45px); height: var(--o, 45px); border: 1px solid rgba(43, 43, 43, 0.25);`,
      `  box-sizing: border-box; cursor: pointer; display: flex; align-items: center; justify-content: center;`,
      `  pointer-events: auto !important; -webkit-tap-highlight-color: transparent;`,
      `}`,
      `.km-o.tt-an.ld-locked {`,
      `  background: none; border: 1px dashed rgba(43, 43, 43, 0.3); cursor: default;`,
      `}`,
      `.km-o.tt-an.mo-duoc.ld-unlockable { cursor: pointer; }`,
      `.km-o.he-vo_sac.tt-thong.ld-empty {`,
      `  background-color: var(--he-vo, rgba(148, 163, 184, 0.35));`,
      `}`,
      `.km-o.co-manh.ld-plant { border: 1.5px solid rgba(43, 43, 43, 0.85); box-sizing: border-box; }`,
      `.km-o.he-moc { background-color: var(--he-moc, #4ade80); }`,
      `.km-o.he-hoa { background-color: var(--he-hoa, #f87171); }`,
      `.km-o.he-tho { background-color: var(--he-tho, #fbbf24); }`,
      `.km-o.he-kim { background-color: var(--he-kim, #e2e8f0); }`,
      `.km-o.he-thuy { background-color: var(--he-thuy, #60a5fa); }`,
      `.km-o.he-bang { background-color: var(--he-bang, #38bdf8); }`,
      `.km-o.he-loi { background-color: var(--he-loi, #a855f7); }`,
      `.km-o.he-phong { background-color: var(--he-phong, #2dd4bf); }`,
      `.km-o.he-am { background-color: var(--he-am, #6366f1); }`,
      `.km-o.he-quang { background-color: var(--he-quang, #fde047); }`,
      `.km-o.he-vo_sac { background-color: var(--he-vo, rgba(148, 163, 184, 0.35)); }`,
      `.km-o.dan-dien.ld-formation { background: var(--giay, #fbf7ee); border: 2px solid var(--chu-do, #991b1b); cursor: default; }`,
      `.ld-aura { box-shadow: inset 0 0 8px rgba(168, 85, 247, 0.6) !important; }`,
      `.ld-cell.ld-preview-aura { box-shadow: inset 0 0 10px rgba(168, 85, 247, 0.85) !important; background-color: rgba(168, 85, 247, 0.22) !important; }`,
      `.ld-cell.ld-preview-buffed { outline: 2px solid #a855f7 !important; box-shadow: 0 0 8px rgba(168, 85, 247, 0.9) !important; z-index: 3; }`,
      `.ld-cell.ld-relocating-source { opacity: 0.45; outline: 1.5px dashed var(--chu-do, #991b1b) !important; }`,
      `.ld-item-icon { width: 100%; height: 100%; max-width: 100%; max-height: 100%; object-fit: contain; pointer-events: none; z-index: 5; }`,
      `.ld-cell.ld-selected, .km-o.dang-chon-o { box-shadow: 0 0 0 3px var(--chu-do, #991b1b) !important; z-index: 4; }`,
      `.ld-cell.ld-ghost-ok, .km-o.dang-tro.ld-ghost-ok { outline: 2px solid #22c55e !important; background-color: rgba(34, 197, 94, 0.35) !important; }`,
      `.ld-cell.ld-ghost-bad, .km-o.tt-tac.ld-ghost-bad { outline: 2px solid #ef4444 !important; background-color: rgba(239, 68, 68, 0.35) !important; }`,
      `.vien-sinh.ld-preview-sinh { outline: 2px solid #06b6d4 !important; box-shadow: 0 0 6px #06b6d4 !important; z-index: 3; }`,
      `.vien-khac.ld-preview-khac { outline: 2px solid #f43f5e !important; box-shadow: 0 0 6px #f43f5e !important; z-index: 3; }`,
      `.ld-badge-chin { position: absolute; bottom: 0; right: 0; font-size: 7px; line-height: 1.1; background: #15803d; color: #fff; padding: 0 2px; border-radius: 2px; font-weight: bold; z-index: 6; pointer-events: none; }`,
      `.ld-badge-sinh { position: absolute; top: 0; left: 0; font-size: 7px; line-height: 1.1; background: #0e7490; color: #fff; padding: 0 2px; border-radius: 2px; z-index: 6; pointer-events: none; }`,
      `.ld-badge-khac { position: absolute; top: 0; right: 0; font-size: 7px; line-height: 1.1; background: #be123c; color: #fff; padding: 0 2px; border-radius: 2px; z-index: 6; pointer-events: none; }`,
      `.ld-badge-tran { position: absolute; bottom: 0; left: 0; font-size: 7px; line-height: 1.1; background: #7e22ce; color: #fff; padding: 0 2px; border-radius: 2px; z-index: 6; pointer-events: none; }`,
      `.ld-badge-form { position: absolute; bottom: 0; right: 0; font-size: 7px; line-height: 1.1; background: #7e22ce; color: #fff; padding: 0 2px; border-radius: 2px; font-weight: bold; z-index: 6; pointer-events: none; }`,
      `.ld-badge-time { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center; font-size: 9px; line-height: 1.1; font-weight: 700; background: transparent; color: #fff; text-shadow: 0 0 2px rgba(0, 0, 0, 0.95), 0 1px 2px rgba(0, 0, 0, 0.95); padding: 0; z-index: 7; pointer-events: none; white-space: nowrap; }`,
      `.ld-cell-progress { position: absolute; bottom: 0; left: 0; height: 3px; background: #16a34a; z-index: 6; }`,
      `.ld-btn { padding: 4px 8px; border-radius: 3px; border: 1px solid rgba(43, 43, 43, 0.3) !important; background: var(--giay, #fbf7ee) !important; color: var(--muc, #2b2b2b) !important; box-shadow: none !important; cursor: pointer; font-size: 11px; line-height: 1.2; pointer-events: auto !important; }`,
      `.ld-btn:hover { background: rgba(43, 43, 43, 0.08) !important; }`,
      `.ld-btn:disabled, .ld-btn.disabled { opacity: 0.4; cursor: not-allowed; }`,
      `.ld-btn-primary { background: #0e7490 !important; border-color: #155e75 !important; color: #fff !important; }`,
      `.ld-btn-primary:hover { background: #155e75 !important; }`,
      `.ld-btn-success { background: #15803d !important; border-color: #166534 !important; color: #fff !important; }`,
      `.ld-btn-success:hover { background: #166534 !important; }`,
      `.ld-btn-harvest-img { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 56px; height: 56px; padding: 0 !important; margin: 0; background: transparent !important; border: none !important; cursor: pointer; border-radius: 50%; filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.45)); transition: transform 0.12s ease-out, filter 0.12s ease-out; flex-shrink: 0; pointer-events: auto !important; -webkit-tap-highlight-color: transparent; }`,
      `.ld-btn-harvest-img:hover { transform: scale(1.12); filter: drop-shadow(0 5px 10px rgba(0, 0, 0, 0.55)) brightness(1.1); }`,
      `.ld-btn-harvest-img:active { transform: scale(0.93); filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.4)); }`,
      `.ld-btn-harvest-img img { width: 100%; height: 100%; object-fit: contain; pointer-events: none; border-radius: 50%; }`,
      `.ld-btn-danger { background: rgba(153, 27, 27, 0.08) !important; border-color: rgba(153, 27, 27, 0.5) !important; color: var(--chu-do, #991b1b) !important; font-weight: 600; }`,
      `.ld-btn-danger:hover { background: rgba(153, 27, 27, 0.16) !important; }`,
      `.ld-yeu-dan-strip { display: flex; flex-wrap: nowrap; gap: 4px; overflow-x: auto; padding: 2px 0; margin-top: 4px; width: 100%; box-sizing: border-box; scrollbar-width: thin; -webkit-overflow-scrolling: touch; cursor: grab; }`,
      `.ld-yeu-dan-btn { position: relative; flex: 0 0 auto; margin: 0; display: flex; flex-direction: column; align-items: center; justify-content: space-between; gap: 1px; width: 56px; height: 54px; padding: 3px 2px !important; box-sizing: border-box; text-align: center; font-size: 9px !important; line-height: 1.1; white-space: nowrap; }`,
      `.ld-yd-label { width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: bold; }`,
      `.ld-yeu-dan-invalid { opacity: 0.4; cursor: not-allowed; }`,
      `.ld-toolbar { display: flex; align-items: center; justify-content: space-between; flex-wrap: nowrap; gap: 10px; width: 100%; height: auto; min-height: 58px; padding: 2px 0; overflow: visible; box-sizing: border-box; }`,
      `.ld-unlock-cost { opacity: 0; font-size: 9px; font-weight: 700; color: rgba(43, 43, 43, 0.78); pointer-events: none; transition: opacity 0.12s; }`,
      `.ld-unlockable:hover .ld-unlock-cost { opacity: 1; }`,
      `.ld-scroll-x { display: flex; gap: 6px; overflow-x: auto; padding: 4px 2px; width: 100%; box-sizing: border-box; scrollbar-width: thin; -webkit-overflow-scrolling: touch; cursor: grab; }`,
      `.ld-scroll-x.ld-dragging { cursor: grabbing; user-select: none; }`,
      `.ld-pending-section { width: 100%; background: rgba(224, 182, 44, 0.08); border: 1px solid rgba(224, 182, 44, 0.35); border-radius: 4px; padding: 6px; box-sizing: border-box; }`,
      `.ld-pending-row { flex-shrink: 0; display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 4px 6px; min-width: 80px; background: var(--giay, #fbf7ee); border: 1px solid rgba(43, 43, 43, 0.2); border-radius: 4px; font-size: 11px; }`,
      `.ld-inventory-section { width: 100%; background: transparent; border-top: 1px solid rgba(43, 43, 43, 0.15); padding-top: 6px; box-sizing: border-box; }`,
      `.ld-inv-header-row { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px; margin-bottom: 4px; }`,
      `.ld-inv-filters { display: flex; gap: 4px; }`,
      `.ld-inv-tab { padding: 2px 6px; font-size: 10px; border-radius: 3px; border: 1px solid rgba(43, 43, 43, 0.25); background: transparent; color: var(--muc, #2b2b2b); cursor: pointer; pointer-events: auto !important; }`,
      `.ld-inv-tab.active { background: var(--chu-do, #991b1b); border-color: var(--chu-do, #991b1b); color: #fff; font-weight: bold; }`,
      `.ld-inv-item { position: relative; flex-shrink: 0; display: flex; flex-direction: column; align-items: center; justify-content: space-between; gap: 2px; padding: 4px 4px; width: 74px; min-width: 74px; max-width: 74px; height: 76px; box-sizing: border-box; background: var(--giay, #fbf7ee); border: 1px solid rgba(43, 43, 43, 0.25); border-radius: 4px; cursor: pointer; user-select: none; font-size: 10px; text-align: center; pointer-events: auto !important; }`,
      `.ld-inv-name { font-weight: bold; line-height: 1.15; width: 100%; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; word-break: break-word; }`,
      `.ld-inv-item:hover { border-color: var(--chu-do, #991b1b); background: rgba(43, 43, 43, 0.05); }`,
      `.ld-inv-item.dang-chon { border: 2px solid var(--chu-do, #991b1b) !important; background: rgba(179, 50, 42, 0.08); }`,
      `.ld-inv-icon-wrap { width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; }`,
      `.ld-inv-icon-wrap img { width: 26px; height: 26px; object-fit: contain; pointer-events: none; z-index: 1; }`,
      `.ld-inv-qty { position: absolute; top: 2px; right: 3px; z-index: 10; font-size: 9px; font-weight: 700; line-height: 1; padding: 1px 3px; border-radius: 3px; background: rgba(43, 43, 43, 0.88); color: #fff; pointer-events: none; }`,
      `.ld-shape-mini { position: absolute; top: 3px; left: 3px; z-index: 10; display: inline-grid; gap: 1px; padding: 1px; border-radius: 1px; background: rgba(43, 43, 43, 0.45); pointer-events: none; line-height: 0; }`,
      `.ld-shape-dot { display: block; width: 4px; height: 4px; border: none; margin: 0; padding: 0; box-sizing: border-box; }`,
      `.ld-shape-dot.ld-shape-on { opacity: 1; }`,
      `.ld-shape-dot.ld-shape-off { background: var(--giay, #fbf7ee); opacity: 0.85; }`,
      `.ld-inv-sub { display: flex; align-items: center; justify-content: center; gap: 3px; color: rgba(43, 43, 43, 0.72); font-size: 9px; white-space: nowrap; }`,
      `.ld-inv-he-dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; border: 1px solid rgba(43, 43, 43, 0.3); }`,
      `.ld-detail-backdrop { position: absolute; inset: 0; z-index: 999; background: transparent; pointer-events: auto !important; }`,
      `.ld-detail-popup { position: absolute !important; z-index: 1000; top: 10px; left: 50%; transform: translateX(-50%); width: 90% !important; max-width: 320px !important; height: auto !important; max-height: none !important; overflow: visible !important; overflow-x: visible !important; overflow-y: visible !important; margin: 0 !important; padding: 10px 12px !important; font-size: 12px; box-sizing: border-box; pointer-events: auto !important; }`,
      `.ld-detail-popup:not(.ld-detail-cloned) { background: var(--giay, #fbf7ee); border: 2px solid rgba(43, 43, 43, 0.4); border-radius: 6px; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35); color: var(--muc, #2b2b2b); }`,
      `.ld-detail-panel { display: flex; flex-direction: column; gap: 5px; word-break: break-word; overflow-wrap: anywhere; }`,
      `.ld-hint { color: rgba(43, 43, 43, 0.6); font-style: italic; font-size: 11px; }`,
      `.ld-plant-actions { display: flex; gap: 6px; margin-top: 6px; flex-wrap: wrap; }`,
      `.ld-status-banner { position: fixed; bottom: 16px; right: 16px; z-index: 10050; margin: 0; padding: 8px 12px; border-radius: 6px; font-size: 12px; font-weight: 500; background: var(--giay, #fbf7ee); border: 1.5px solid var(--chu-do, #991b1b); color: var(--chu-do, #991b1b); box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28); display: flex; align-items: center; justify-content: space-between; gap: 10px; width: auto; max-width: min(320px, calc(100vw - 32px)); box-sizing: border-box; cursor: pointer; pointer-events: auto !important; }`,
      `.ld-harvest-banner { border-color: #15803d !important; color: #166534 !important; font-weight: 600; max-width: min(350px, calc(100vw - 32px)); }`,
      `.ld-harvest-banner.ld-harvest-mutated { background: linear-gradient(135deg, #fefce8 0%, #faf5ff 100%) !important; border: 2px solid #9333ea !important; color: #6b21a8 !important; box-shadow: 0 0 14px rgba(147, 51, 234, 0.45), 0 6px 18px rgba(0, 0, 0, 0.28) !important; }`,
      `.ld-placing-banner { margin: 0; padding: 0 8px; height: 32px; border-radius: 4px; font-size: 11px; font-weight: 600; background: rgba(179, 50, 42, 0.06); border: 1px solid rgba(153, 27, 27, 0.35); color: var(--chu-do, #991b1b); display: flex; align-items: center; justify-content: space-between; gap: 6px; width: 100%; box-sizing: border-box; }`,
      `.ld-placing-text { min-width: 0; flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }`,
      `.ld-placing-btn { height: 22px; padding: 0 8px; font-size: 11px; line-height: 1; border-radius: 3px; cursor: pointer; pointer-events: auto !important; display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; box-shadow: none !important; }`,
      `.ld-placing-btn-rot { background: var(--giay, #fbf7ee) !important; border: 1px solid rgba(43, 43, 43, 0.3) !important; color: var(--muc, #2b2b2b) !important; }`,
      `.ld-placing-btn-rot:hover { background: rgba(43, 43, 43, 0.08) !important; }`,
      `.ld-placing-btn-confirm { background: #15803d !important; border: 1px solid #166534 !important; color: #fff !important; font-weight: bold; }`,
      `.ld-placing-btn-confirm:hover { background: #166534 !important; }`,
      `.ld-placing-btn-cancel { background: var(--chu-do, #991b1b) !important; border: 1px solid var(--chu-do, #991b1b) !important; color: #fff !important; font-weight: bold; }`,
      `.ld-placing-btn-cancel:hover { opacity: 0.9; }`,
      `.tu-nghe-linh-dien-btn { margin: 6px 0; padding: 6px 12px; font-weight: bold; background: var(--giay, #fbf7ee); border: 1px solid var(--chu-do, #991b1b); color: var(--chu-do, #991b1b); border-radius: 4px; cursor: pointer; display: inline-block; }`,
      `.tu-nghe-linh-dien-btn:hover { background: rgba(179, 50, 42, 0.08); }`,
      `@media (hover: none), (pointer: coarse) {`,
      `  .ld-unlockable .ld-unlock-cost { opacity: 0.85; }`,
      `  .ld-scroll-x, .ld-yeu-dan-strip { touch-action: pan-x; }`,
      `}`,
      `@media (max-width: 520px) {`,
      `  .ld-modal-overlay { padding: 6px; }`,
      `  .ld-modal-dialog { width: 100%; max-width: 98vw; max-height: 94vh; }`,
      `  .ld-modal-body { padding: 4px; gap: 6px; }`,
      `  .ld-toolbar { height: auto; min-height: 34px; max-height: none; flex-wrap: wrap; }`,
      `  .ld-btn, .ld-placing-btn, .ld-inv-tab { min-height: 28px; }`,
      `  .ld-detail-popup { width: 96% !important; max-width: 96vw !important; padding: 10px !important; }`,
      `  .ld-status-banner { left: 12px; right: 12px; bottom: 12px; max-width: none; }`,
      `  .ld-badge-time { font-size: 8px; }`,
      `}`
    ].join("\n");
    target.appendChild(style);
  }

  function handleLinhDienGlobalKeydown(event) {
    if (!event) return;
    const cur = activeLinhDienUIState || linhDienUIState;
    const targetDoc = activeLinhDienDoc || (typeof document !== "undefined" ? document : null);
    const modalEl = targetDoc && typeof targetDoc.getElementById === "function" ? targetDoc.getElementById(LINH_DIEN_MODAL_ID) : null;
    if (!cur.isOpen && !modalEl) return;

    if (event.key === "Escape" || event.code === "Escape") {
      if (cur.selectedUid) {
        cur.selectedUid = null;
        linhDienUIState.selectedUid = null;
        if (targetDoc) {
          const hostTt = cur.tt || readyTt || (typeof window !== "undefined" ? window.tuTien : null);
          const st = hostTt && typeof hostTt.state === "function" ? hostTt.state() : null;
          renderLinhDienBoardSnapshot(targetDoc, st, cur.slot, cur, hostTt, modalEl && modalEl.classList && modalEl.classList.contains("ld-embedded-container") ? modalEl : null);
        }
      } else if (cur.placingItem) {
        cur.placingItem = null;
        cur.hoverCell = null;
        linhDienUIState.placingItem = null;
        linhDienUIState.hoverCell = null;
        if (targetDoc) {
          const hostTt = cur.tt || readyTt || (typeof window !== "undefined" ? window.tuTien : null);
          const st = hostTt && typeof hostTt.state === "function" ? hostTt.state() : null;
          renderLinhDienBoardSnapshot(targetDoc, st, cur.slot, cur, hostTt, modalEl && modalEl.classList && modalEl.classList.contains("ld-embedded-container") ? modalEl : null);
        }
      } else {
        closeLinhDienModal(targetDoc);
      }
      if (typeof event.preventDefault === "function") event.preventDefault();
      if (typeof event.stopPropagation === "function") event.stopPropagation();
    } else if (event.key === "r" || event.key === "R" || event.code === "KeyR") {
      if (cur.placingItem) {
        cur.placingItem.rot = ((cur.placingItem.rot || 0) + 1) % 4;
        linhDienUIState.placingItem = cur.placingItem;
        if (targetDoc) {
          const hostTt = cur.tt || readyTt || (typeof window !== "undefined" ? window.tuTien : null);
          const st = hostTt && typeof hostTt.state === "function" ? hostTt.state() : null;
          renderLinhDienBoardSnapshot(targetDoc, st, cur.slot, cur, hostTt, modalEl && modalEl.classList && modalEl.classList.contains("ld-embedded-container") ? modalEl : null);
        }
        if (typeof event.preventDefault === "function") event.preventDefault();
        if (typeof event.stopPropagation === "function") event.stopPropagation();
      }
    }
  }

  function openLinhDienModal(slot, tt) {
    const doc = typeof document !== "undefined" ? document : null;
    if (!doc) return;
    ensureLinhDienStyles(doc);

    const hostTt = tt || readyTt || (typeof window !== "undefined" ? window.tuTien : null);
    let state = null;
    try {
      state = hostTt && typeof hostTt.state === "function" ? hostTt.state() : null;
    } catch {
      state = null;
    }
    if (!state && hostTt && hostTt.run) {
      state = hostTt;
    }

    const sSlot = String(slot || (state && state.run && state.run.viTri) || "1");

    linhDienUIState.isOpen = true;
    linhDienUIState.slot = sSlot;
    linhDienUIState.selectedUid = null;
    linhDienUIState.placingItem = null;
    linhDienUIState.hoverCell = null;
    linhDienUIState.lastError = null;
    linhDienUIState.tt = hostTt;
    activeLinhDienUIState = linhDienUIState;
    activeLinhDienDoc = doc;

    renderLinhDienBoardSnapshot(doc, state, sSlot, linhDienUIState, hostTt);
  }

  function closeLinhDienModal(doc) {
    const targetDoc = doc || activeLinhDienDoc || (typeof document !== "undefined" ? document : null);
    linhDienUIState.isOpen = false;
    linhDienUIState.placingItem = null;
    linhDienUIState.selectedUid = null;
    linhDienUIState.hoverCell = null;
    linhDienUIState.lastError = null;
    if (activeLinhDienUIState) {
      activeLinhDienUIState.isOpen = false;
      activeLinhDienUIState.placingItem = null;
      activeLinhDienUIState.selectedUid = null;
      activeLinhDienUIState.hoverCell = null;
      activeLinhDienUIState.lastError = null;
    }

    if (targetDoc && typeof targetDoc.getElementById === "function") {
      const modal = targetDoc.getElementById(LINH_DIEN_MODAL_ID);
      if (modal) {
        if (modal.classList.contains("ld-embedded-container")) {
          const hostPopup = (modal.closest && modal.closest(".hud-popup-than, .dot-pha, .hud-popup")) || modal.parentNode;
          if (hostPopup && typeof hostPopup.querySelector === "function") {
            const closeX = hostPopup.querySelector(".ld-host-close-x");
            if (closeX && typeof closeX.click === "function") {
              closeX.click();
              return;
            }
            if (typeof hostPopup.querySelectorAll === "function") {
              for (const b of hostPopup.querySelectorAll("button")) {
                if (/^\s*xong\s*$/i.test(b.textContent || "") && typeof b.click === "function") {
                  b.click();
                  return;
                }
              }
            }
          }
          return;
        }
        if (typeof modal.remove === "function") {
          modal.remove();
        } else if (modal.parentNode && typeof modal.parentNode.removeChild === "function") {
          modal.parentNode.removeChild(modal);
        } else if (modal.classList && typeof modal.classList.add === "function") {
          modal.classList.add(LINH_DIEN_HIDDEN_CLASS);
        }
      }
    }
  }

  function formatLinhDienRemTime(remYears) {
    const y = Math.max(0, Number(remYears) || 0);
    const yearsText = Number.isInteger(y) ? String(y) : (Math.round(y * 10) / 10).toFixed(1).replace(/\.0$/, "");
    return `${yearsText} năm`;
  }

  function pickLinhDienCenterCell(cells) {
    if (!Array.isArray(cells) || cells.length === 0) return null;

    if (cells.length === 1) return cells[0];
    const cellSet = new Set(cells.map(([cr, cc]) => `${cr},${cc}`));
    let sumR = 0;
    let sumC = 0;
    for (const [cr, cc] of cells) {
      sumR += cr;
      sumC += cc;
    }
    const avgR = sumR / cells.length;
    const avgC = sumC / cells.length;
    let best = cells[0];
    let bestScore = -1;
    let bestDist = Infinity;
    for (const cell of cells) {
      const [cr, cc] = cell;
      const hasV = cellSet.has(`${cr - 1},${cc}`) || cellSet.has(`${cr + 1},${cc}`);
      const hasH = cellSet.has(`${cr},${cc - 1}`) || cellSet.has(`${cr},${cc + 1}`);
      const deg = (cellSet.has(`${cr - 1},${cc}`) ? 1 : 0)
        + (cellSet.has(`${cr + 1},${cc}`) ? 1 : 0)
        + (cellSet.has(`${cr},${cc - 1}`) ? 1 : 0)
        + (cellSet.has(`${cr},${cc + 1}`) ? 1 : 0);
      const score = (hasV && hasH ? 10 : 0) + deg;
      const dist = (cr - avgR) * (cr - avgR) + (cc - avgC) * (cc - avgC);
      if (score > bestScore || (score === bestScore && dist < bestDist)) {
        bestScore = score;
        bestDist = dist;
        best = cell;
      }
    }
    return best;
  }

  function formatLinhDienHarvestNotice(results, stoppedByFullBag) {
    if (!Array.isArray(results) || results.length === 0) return null;
    const mutatedCount = results.filter(r => r && r.isMutated).length;
    const bonusNames = results.filter(r => r && r.bonusItemId).map(r => r.bonusName || r.bonusItemId);

    if (results.length === 1) {
      const r = results[0];
      const replantNote = r.replanted ? ` (+${r.toBagQty} vào túi, 1 gieo lại)` : "";
      const bonusNote = r.bonusName ? ` · 🎁 Kỳ ngộ +1 ${r.bonusName}!` : "";
      const prefix = r.isMutated ? "⚡ ĐỘT BIẾN! " : "✦ ";
      const text = `${prefix}Thu hoạch ${r.actualYield} ${r.herbName}${replantNote}${bonusNote}${stoppedByFullBag ? " (Túi đầy)" : ""}`;
      return {
        text,
        isMutated: Boolean(r.isMutated || r.bonusItemId),
        hasBonus: Boolean(r.bonusItemId)
      };
    }

    const countsByHerb = {};
    for (const r of results) {
      if (!r) continue;
      const name = r.herbName || r.itemId || "Linh dược";
      countsByHerb[name] = (countsByHerb[name] || 0) + (Number(r.actualYield) || 0);
    }
    const herbParts = Object.entries(countsByHerb).map(([name, qty]) => `${qty} ${name}`).join(", ");
    const bonusNote = bonusNames.length > 0 ? ` · 🎁 Kỳ ngộ: +1 ${bonusNames.join(", +1 ")}!` : "";
    const prefix = (mutatedCount > 0 || bonusNames.length > 0)
      ? `⚡ ĐỘT BIẾN (${mutatedCount}/${results.length} cây)! `
      : `✦ Thu hoạch (${results.length} cây): `;
    const text = `${prefix}${herbParts}${bonusNote}${stoppedByFullBag ? " (Túi đầy, dừng sớm)" : ""}`;
    return {
      text,
      isMutated: Boolean(mutatedCount > 0 || bonusNames.length > 0),
      hasBonus: bonusNames.length > 0
    };
  }

  function buildLinhDienMiniShapeEl(doc, shape, fillColors) {
    if (!doc || typeof doc.createElement !== "function") return null;
    const normShape = Array.isArray(shape) && shape.length > 0 ? shape : [[0, 0]];
    const colorList = Array.isArray(fillColors) ? fillColors : null;
    const defaultColor = typeof fillColors === "string" ? fillColors : "";
    let maxR = 0;
    let maxC = 0;
    const onMap = new Map();
    for (let i = 0; i < normShape.length; i++) {
      const cell = normShape[i];
      if (!Array.isArray(cell) || cell.length < 2) continue;
      const r = Math.max(0, Number(cell[0]) || 0);
      const c = Math.max(0, Number(cell[1]) || 0);
      if (r > maxR) maxR = r;
      if (c > maxC) maxC = c;
      onMap.set(`${r},${c}`, (colorList && colorList[i]) || defaultColor);
    }
    const rows = maxR + 1;
    const cols = maxC + 1;
    const wrap = doc.createElement("div");
    wrap.className = "ld-shape-mini";
    if (wrap.style) {
      wrap.style.gridTemplateColumns = `repeat(${cols}, 4px)`;
      wrap.style.gridTemplateRows = `repeat(${rows}, 4px)`;
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const dot = doc.createElement("span");
        const key = `${r},${c}`;
        const isOn = onMap.has(key);
        dot.className = "ld-shape-dot " + (isOn ? "ld-shape-on" : "ld-shape-off");
        if (isOn && dot.style) {
          const cVal = onMap.get(key);
          if (cVal) dot.style.backgroundColor = cVal;
        }
        wrap.appendChild(dot);
      }
    }
    return wrap;
  }

  function renderLinhDienBoardSnapshot(doc, state, slot, uiLocalState, tt, targetMountEl) {
    if (!doc || typeof doc.createElement !== "function") return;
    ensureLinhDienStyles(doc);

    const localState = uiLocalState || activeLinhDienUIState || linhDienUIState;
    localState.isOpen = true;
    activeLinhDienUIState = localState;
    linhDienUIState = localState;
    activeLinhDienDoc = doc;

    const sSlot = String(slot || localState.slot || (state && state.run && state.run.viTri) || "1");
    localState.slot = sSlot;

    const hostTt = tt || localState.tt || readyTt || (typeof window !== "undefined" ? window.tuTien : null);
    const itemsRepo = (hostTt && hostTt.content && hostTt.content.items) || (state && state.content && state.content.items) || null;

    let liveState = state;
    if (!liveState) {
      try {
        liveState = hostTt && typeof hostTt.state === "function" ? hostTt.state() : null;
      } catch {
        liveState = null;
      }
    }
    if (!liveState && hostTt && hostTt.run) {
      liveState = hostTt;
    }

    const currentYear = (liveState && liveState.run && liveState.run.nam) || 0;
    const gardens = liveState && liveState.run && liveState.run.tuNgheLinhDien && liveState.run.tuNgheLinhDien.gardens;
    let garden = gardens ? gardens[sSlot] : null;

    if (!garden && liveState && liveState.run && typeof ensureDongPhuGarden === "function") {
      garden = ensureDongPhuGarden(liveState, sSlot, { itemsRepo, tt: hostTt });
    }

    if (garden && typeof advanceGardenProgress === "function") {
      advanceGardenProgress(garden, currentYear, itemsRepo, hostTt);
    }

    const metrics = (garden && typeof computeGardenMetrics === "function")
      ? computeGardenMetrics(garden, itemsRepo, hostTt)
      : { plantMetricsByUid: {}, auraMap: new Map() };

    let container = targetMountEl || (doc.getElementById ? doc.getElementById(LINH_DIEN_MODAL_ID) : null);
    const isEmbedded = Boolean(targetMountEl || (container && container.classList.contains("ld-embedded-container")));

    if (!container) {
      container = doc.createElement("div");
      container.id = LINH_DIEN_MODAL_ID;
      container.className = isEmbedded ? "ld-embedded-container" : "ld-modal-overlay";
      if (doc.body && typeof doc.body.appendChild === "function") {
        doc.body.appendChild(container);
      }
    }

    container._renderedSlot = sSlot;
    container._renderedNam = currentYear;

    const rerender = () => {
      let curState = null;
      try {
        curState = hostTt && typeof hostTt.state === "function" ? hostTt.state() : null;
      } catch {
        curState = null;
      }
      if (!curState && hostTt && hostTt.run) curState = hostTt;
      renderLinhDienBoardSnapshot(doc, curState || liveState, sSlot, localState, hostTt, isEmbedded ? container : null);
    };

    const executeAction = (actionFn, tag) => {
      localState.lastError = null;
      let res = null;
      try {
        if (typeof runLinhDienAction === "function") {
          res = runLinhDienAction(hostTt, actionFn, tag);
        } else if (liveState) {
          res = actionFn(liveState);
        }
      } catch (err) {
        res = err && err.message ? err.message : String(err);
      }
      if (typeof res === "string" && res.trim().length > 0) {
        localState.lastError = res;
        const toastFn = (hostTt && hostTt.ui && hostTt.ui.toast) || (typeof window !== "undefined" && window.tuTien && window.tuTien.ui && window.tuTien.ui.toast);
        if (typeof toastFn === "function") {
          try { toastFn(res); } catch {}
        }
        return false;
      }
      return true;
    };

    const unlockedGrid = (garden && garden.unlockedGrid) || (typeof createInitialLinhDienUnlockMap === "function" ? createInitialLinhDienUnlockMap() : [
      [false, false, false, false, false, false],
      [false, true,  true,  true,  false, false],
      [false, true,  true,  true,  false, false],
      [false, true,  true,  true,  false, false],
      [false, false, false, false, false, false],
      [false, false, false, false, false, false]
    ]);

    const gridSize = typeof LINH_DIEN_GRID_SIZE === "number" ? LINH_DIEN_GRID_SIZE : 7;
    let unlockedCount = 0;
    for (let r = 0; r < gridSize; r++) for (let c = 0; c < gridSize; c++) if (unlockedGrid[r] && unlockedGrid[r][c]) unlockedCount++;
    const plantsList = (garden && Array.isArray(garden.plants)) ? garden.plants : [];
    const matureCount = plantsList.filter(p => (p.progress || 0) >= 1.0).length;

    const maxUpgradeLevel = typeof LINH_DIEN_MAX_UPGRADE_LEVEL === "number" ? LINH_DIEN_MAX_UPGRADE_LEVEL : 5;
    const upgradeLevel = (garden && Number.isFinite(Number(garden.upgradeLevel)))
      ? Math.max(0, Math.min(maxUpgradeLevel, Math.floor(Number(garden.upgradeLevel))))
      : (typeof inferLinhDienUpgradeLevel === "function" ? inferLinhDienUpgradeLevel(unlockedCount) : 0);
    const remainingUnlocks = (garden && typeof getLinhDienRemainingUnlocks === "function")
      ? getLinhDienRemainingUnlocks(garden)
      : 0;
    const nextUpgradeSpec = typeof getLinhDienUpgradeSpec === "function"
      ? getLinhDienUpgradeSpec(upgradeLevel + 1)
      : null;

    const cellOccupation = new Map();
    if (garden) {
      for (const plant of garden.plants || []) {
        for (const [r, c] of plant.cells || []) {
          cellOccupation.set(`${r},${c}`, { type: "plant", data: plant });
        }
      }
      for (const form of garden.formations || []) {
        for (const [r, c] of form.cells || []) {
          cellOccupation.set(`${r},${c}`, { type: "formation", data: form });
        }
      }
    }

    const auraSet = new Set();
    if (metrics && metrics.auraMap && typeof metrics.auraMap.keys === "function") {
      for (const key of metrics.auraMap.keys()) {
        auraSet.add(key);
      }
    }
    if (garden && Array.isArray(garden.formations)) {
      for (const form of garden.formations) {
        if (typeof getDucLinhAuraCells === "function") {
          const cells = getDucLinhAuraCells(form);
          for (const [ar, ac] of cells) {
            auraSet.add(`${ar},${ac}`);
          }
        }
      }
    }

    const mainWrap = doc.createElement("div");
    mainWrap.className = isEmbedded ? "ld-embedded-container" : "ld-modal-dialog";

    if (typeof mainWrap.addEventListener === "function") {
      mainWrap.addEventListener("contextmenu", ev => {
        if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
        if (localState.placingItem) {
          localState.placingItem.rot = ((localState.placingItem.rot || 0) + 1) % 4;
          rerender();
        } else if (localState.selectedUid) {
          localState.selectedUid = null;
          rerender();
        }
      });
    }

    const buildUpgradeBar = () => {
      const bar = doc.createElement("div");
      bar.className = "ld-upgrade-bar";
      const info = doc.createElement("span");
      info.className = "ld-upgrade-info";
      info.textContent = `Cấp Linh điền: ${upgradeLevel}/${maxUpgradeLevel} · Lượt mở: ${remainingUnlocks}`;
      bar.appendChild(info);

      if (nextUpgradeSpec && typeof upgradeLinhDienFieldAction === "function") {
        const upBtn = doc.createElement("button");
        upBtn.setAttribute("type", "button");
        upBtn.className = "ld-upgrade-btn";
        upBtn.textContent = `Nâng cấp (+${nextUpgradeSpec.unlockGrant} ô · ${nextUpgradeSpec.cost} LT)`;
        upBtn.addEventListener("click", () => {
          executeAction(st => upgradeLinhDienFieldAction(st, sSlot), "upgrade_field");
          rerender();
        });
        bar.appendChild(upBtn);
      } else if (upgradeLevel >= maxUpgradeLevel) {
        const maxBadge = doc.createElement("span");
        maxBadge.className = "ld-upgrade-max";
        maxBadge.textContent = "Tối đa";
        bar.appendChild(maxBadge);
      }
      return bar;
    };

    if (!isEmbedded) {
      const header = doc.createElement("div");
      header.className = "ld-modal-header";
      const titleEl = doc.createElement("div");
      titleEl.className = "ld-modal-title";

      const titleMain = doc.createElement("span");
      titleMain.textContent = "Linh Điền Đồ";
      titleEl.appendChild(titleMain);

      const titleSub = doc.createElement("span");
      titleSub.className = "ld-modal-title-sub";
      titleSub.textContent = `(Ô mở: ${unlockedCount}/${gridSize * gridSize} · Đang trồng: ${plantsList.length} · Chín: ${matureCount})`;
      titleEl.appendChild(titleSub);

      const closeBtn = doc.createElement("button");
      closeBtn.setAttribute("type", "button");
      closeBtn.className = "ld-btn ld-btn-danger";
      closeBtn.textContent = "[X] Đóng";
      closeBtn.addEventListener("click", () => closeLinhDienModal(doc));

      header.appendChild(titleEl);
      header.appendChild(closeBtn);
      mainWrap.appendChild(header);
      mainWrap.appendChild(buildUpgradeBar());
    } else {
      mainWrap.appendChild(buildUpgradeBar());
      const embeddedStats = doc.createElement("div");
      embeddedStats.className = "ld-embedded-stats";
      embeddedStats.textContent = `Ô mở: ${unlockedCount}/${gridSize * gridSize} · Đang trồng: ${plantsList.length} · Chín: ${matureCount}`;
      mainWrap.appendChild(embeddedStats);
    }

    if (localState._errTimer) {
      clearTimeout(localState._errTimer);
      localState._errTimer = null;
    }
    if (localState.lastError) {
      const banner = doc.createElement("div");
      banner.className = "ld-status-banner ld-error-banner";
      banner.setAttribute("title", "Bấm để đóng");
      const msgSpan = doc.createElement("span");
      msgSpan.textContent = localState.lastError;
      banner.appendChild(msgSpan);

      const dismissBtn = doc.createElement("span");
      dismissBtn.textContent = "×";
      dismissBtn.style.fontWeight = "bold";
      dismissBtn.style.opacity = "0.75";
      banner.appendChild(dismissBtn);

      banner.addEventListener("click", ev => {
        if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
        localState.lastError = null;
        rerender();
      });
      mainWrap.appendChild(banner);

      const errMsgSnapshot = localState.lastError;
      const tId = setTimeout(() => {
        if (localState.lastError === errMsgSnapshot) {
          localState.lastError = null;
          if (banner.parentNode && typeof banner.parentNode.removeChild === "function") {
            banner.parentNode.removeChild(banner);
          }
        }
      }, 3500);
      if (tId && typeof tId.unref === "function") tId.unref();
      localState._errTimer = tId;
    }

    if (localState._noticeTimer) {
      clearTimeout(localState._noticeTimer);
      localState._noticeTimer = null;
    }
    if (localState.lastNotice && localState.lastNotice.text && !localState.lastError) {
      const notice = localState.lastNotice;
      const nBanner = doc.createElement("div");
      nBanner.className = "ld-status-banner ld-harvest-banner" + (notice.isMutated ? " ld-harvest-mutated" : "");
      nBanner.setAttribute("title", "Bấm để đóng");
      const msgSpan = doc.createElement("span");
      msgSpan.textContent = notice.text;
      nBanner.appendChild(msgSpan);

      const dismissBtn = doc.createElement("span");
      dismissBtn.textContent = "×";
      dismissBtn.style.fontWeight = "bold";
      dismissBtn.style.opacity = "0.75";
      nBanner.appendChild(dismissBtn);

      nBanner.addEventListener("click", ev => {
        if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
        localState.lastNotice = null;
        rerender();
      });
      mainWrap.appendChild(nBanner);

      const noticeSnapshot = localState.lastNotice;
      const nId = setTimeout(() => {
        if (localState.lastNotice === noticeSnapshot) {
          localState.lastNotice = null;
          if (nBanner.parentNode && typeof nBanner.parentNode.removeChild === "function") {
            nBanner.parentNode.removeChild(nBanner);
          }
        }
      }, 4500);
      if (nId && typeof nId.unref === "function") nId.unref();
      localState._noticeTimer = nId;
    }

    const body = doc.createElement("div");
    body.className = "ld-modal-body";

    // --- PHẦN 1: BÀN CỜ 6x6 PHONG CÁCH KINH MẠCH ---
    const boardWrapper = doc.createElement("div");
    boardWrapper.className = "ld-board-wrapper km-than";

    const grid = doc.createElement("div");
    grid.className = "km-luoi ld-grid" + (localState.placingItem ? " dang-cam" : "");

    const buildEffectiveOccupiedSet = placing => {
      const relocUid = (placing && placing.isRelocating && placing.relocateUid) ? placing.relocateUid : null;
      const occupiedSet = new Set();
      for (const [k, occVal] of cellOccupation.entries()) {
        if (relocUid && occVal && occVal.data && occVal.data.uid === relocUid) continue;
        occupiedSet.add(k);
      }
      return occupiedSet;
    };

    const updateGhostPreview = (hoverR, hoverC) => {
      const allCells = grid.querySelectorAll(".ld-cell");
      for (const c of allCells) {
        if (c.classList && typeof c.classList.remove === "function") {
          c.classList.remove("dang-tro", "tt-tac", "ld-ghost-ok", "ld-ghost-bad", "vien-sinh", "ld-preview-sinh", "vien-khac", "ld-preview-khac", "ld-preview-aura", "ld-preview-buffed");
        }
      }
      if (hoverR === null || hoverC === null || !localState.placingItem) return;

      const placing = localState.placingItem;
      const placingItemObj = placing.item || (typeof linhDienGetItem === "function" ? linhDienGetItem(itemsRepo, placing.itemId) : null);
      if (!placingItemObj) return;

      const rawShape = typeof getLinhDienItemShape === "function" ? getLinhDienItemShape(placingItemObj) : [[0, 0]];
      const rotShape = typeof rotateLinhDienShape === "function" ? rotateLinhDienShape(rawShape, placing.rot || 0) : rawShape;
      const transCells = typeof translateLinhDienShape === "function" ? translateLinhDienShape(rotShape, hoverR, hoverC) : rotShape;

      const occupiedSet = buildEffectiveOccupiedSet(placing);
      const canPlace = typeof canPlaceOnLinhDienGrid === "function"
        ? canPlaceOnLinhDienGrid(unlockedGrid, occupiedSet, transCells)
        : { ok: false };

      for (const [cr, cc] of transCells) {
        const target = grid.querySelector(`.ld-cell[data-r="${cr}"][data-c="${cc}"]`);
        if (target && target.classList && typeof target.classList.add === "function") {
          if (canPlace.ok) {
            target.classList.add("dang-tro", "ld-ghost-ok");
          } else {
            target.classList.add("tt-tac", "ld-ghost-bad");
          }
        }
      }

      const isDucLinhForm = placingItemObj.loai === "tran_ban" || (typeof getDucLinhFormationSpec === "function" && Boolean(getDucLinhFormationSpec(placingItemObj.id || placingItemObj)));
      if (isDucLinhForm && typeof getDucLinhAuraCells === "function") {
        const previewAuraCells = getDucLinhAuraCells({ itemId: placing.itemId || placingItemObj.id, cells: transCells }) || [];
        const previewAuraSet = new Set();
        for (const [ar, ac] of previewAuraCells) {
          previewAuraSet.add(`${ar},${ac}`);
          const auraEl = grid.querySelector(`.ld-cell[data-r="${ar}"][data-c="${ac}"]`);
          if (auraEl && auraEl.classList && typeof auraEl.classList.add === "function") {
            auraEl.classList.add("ld-preview-aura");
          }
        }
        if (canPlace.ok && garden && Array.isArray(garden.plants)) {
          for (const plant of garden.plants) {
            if (placing.isRelocating && placing.relocateUid === plant.uid) continue;
            const receivesAura = (plant.cells || []).some(([pr, pc]) => previewAuraSet.has(`${pr},${pc}`));
            if (receivesAura) {
              for (const [pr, pc] of plant.cells || []) {
                const pEl = grid.querySelector(`.ld-cell[data-r="${pr}"][data-c="${pc}"]`);
                if (pEl && pEl.classList && typeof pEl.classList.add === "function") {
                  pEl.classList.add("ld-preview-buffed");
                }
              }
            }
          }
        }
      } else if (canPlace.ok && placingItemObj.loai === "linh_duoc" && !isDucLinhForm) {
        const placingHeArr = Array.isArray(placingItemObj.he) ? placingItemObj.he : [];
        if (placingHeArr.length > 0 && garden && Array.isArray(garden.plants)) {
          const sinhKhac = typeof resolveSinhKhacMaps === "function" ? resolveSinhKhacMaps(hostTt) : { SINH: {}, KHAC: {} };
          const SINH = sinhKhac.SINH || {};
          const KHAC = sinhKhac.KHAC || {};
          const toFive = typeof normalizeLinhDienElementToFive === "function" ? normalizeLinhDienElementToFive : (x => x);
          const placingCellHes = typeof getLinhDienPlantCellElements === "function"
            ? getLinhDienPlantCellElements(transCells, placingHeArr, placing.rot || 0, placingItemObj)
            : transCells.map(() => placingHeArr[0]);

          for (const plant of garden.plants) {
            if (placing.isRelocating && placing.relocateUid === plant.uid) continue;
            const neighborItem = typeof linhDienGetItem === "function" ? linhDienGetItem(itemsRepo, plant.itemId) : null;
            const neighborHeArr = (neighborItem && Array.isArray(neighborItem.he)) ? neighborItem.he : [];
            if (neighborHeArr.length === 0) continue;

            const nCells = plant.cells || [];
            const neighborCellHes = typeof getLinhDienPlantCellElements === "function"
              ? getLinhDienPlantCellElements(nCells, neighborHeArr, plant.rot || 0, neighborItem)
              : nCells.map(() => neighborHeArr[0]);

            const adjPairs = [];
            for (let ia = 0; ia < transCells.length; ia++) {
              const [ra, ca] = transCells[ia];
              for (let ib = 0; ib < nCells.length; ib++) {
                const [rb, cb] = nCells[ib];
                if (Math.abs(ra - rb) + Math.abs(ca - cb) === 1) {
                  adjPairs.push([ia, ib]);
                }
              }
            }

            if (adjPairs.length > 0) {
              const sameItem = placingItemObj.id && plant.itemId && placingItemObj.id === plant.itemId;
              let isKhac = false;
              let isSinh = false;

              for (const [ia, ib] of adjPairs) {
                const hA = toFive(placingCellHes[ia]);
                const hB = toFive(neighborCellHes[ib]);
                if (hA && hB && (SINH[hA] === hB || SINH[hB] === hA)) {
                  isSinh = true;
                  break;
                }
              }

              if (!isSinh && !sameItem) {
                for (const [ia, ib] of adjPairs) {
                  const hA = toFive(placingCellHes[ia]);
                  const hB = toFive(neighborCellHes[ib]);
                  if (hA && hB && (KHAC[hA] === hB || KHAC[hB] === hA)) {
                    isKhac = true;
                    break;
                  }
                }
              }

              let cls = null;
              if (isSinh) {
                cls = "vien-sinh";
              } else if (isKhac) {
                cls = "vien-khac";
              }

              if (cls) {
                for (const [pr, pc] of nCells) {
                  const el = grid.querySelector(`.ld-cell[data-r="${pr}"][data-c="${pc}"]`);
                  if (el && el.classList && typeof el.classList.add === "function") {
                    el.classList.add(cls);
                    el.classList.add(cls === "vien-sinh" ? "ld-preview-sinh" : "ld-preview-khac");
                  }
                }
              }
            }
          }
        }
      }
    };

    const isTouchPlacementMode = () => {
      if (localState._lastPointerType === "touch") return true;
      if (localState._lastPointerType === "mouse") return false;
      return Boolean(typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(hover: none)").matches);
    };

    const confirmPlaceAtCell = (targetR, targetC) => {
      if (!localState.placingItem) return;
      const placing = localState.placingItem;
      const placingItemObj = placing.item || (typeof linhDienGetItem === "function" ? linhDienGetItem(itemsRepo, placing.itemId) : null);
      if (!placingItemObj) return;

      const rawShape = typeof getLinhDienItemShape === "function" ? getLinhDienItemShape(placingItemObj) : [[0, 0]];
      const rotShape = typeof rotateLinhDienShape === "function" ? rotateLinhDienShape(rawShape, placing.rot || 0) : rawShape;
      const transCells = typeof translateLinhDienShape === "function" ? translateLinhDienShape(rotShape, targetR, targetC) : rotShape;
      const occupiedSet = buildEffectiveOccupiedSet(placing);
      const canPlace = typeof canPlaceOnLinhDienGrid === "function"
        ? canPlaceOnLinhDienGrid(unlockedGrid, occupiedSet, transCells)
        : { ok: false };

      if (canPlace.ok) {
        let actionOk = false;
        if (placing.isRelocating) {
          if (typeof relocateLinhDienItemAction === "function") {
            actionOk = executeAction(st => relocateLinhDienItemAction(st, sSlot, placing.relocateUid, targetR, targetC, placing.rot || 0), "relocate_item");
          }
          if (actionOk) {
            localState.placingItem = null;
            localState.hoverCell = null;
          }
        } else if (placing.isPending) {
          if (typeof placePendingMigrationAction === "function") {
            actionOk = executeAction(st => placePendingMigrationAction(st, sSlot, placing.pendingUid, targetR, targetC, placing.rot || 0), "place_pending");
          }
          if (actionOk) {
            localState.placingItem = null;
            localState.hoverCell = null;
          }
        } else {
          if (placingItemObj.loai === "tran_ban") {
            if (typeof placeDucLinhFormationAction === "function") {
              actionOk = executeAction(st => placeDucLinhFormationAction(st, sSlot, placing.itemId, targetR, targetC, placing.rot || 0), "place_formation");
            }
          } else {
            if (typeof plantLinhDienHerbAction === "function") {
              actionOk = executeAction(st => plantLinhDienHerbAction(st, sSlot, placing.itemId, targetR, targetC, placing.rot || 0), "plant_herb");
            }
          }
          if (actionOk) {
            let nextState = liveState;
            try {
              if (hostTt && typeof hostTt.state === "function") {
                nextState = hostTt.state() || liveState;
              }
            } catch {
              nextState = liveState;
            }
            const nextTui = (nextState && nextState.run && nextState.run.nhanVat && nextState.run.nhanVat.tuiDo) || {};
            const remainQty = nextTui[placing.itemId] || 0;
            if (remainQty <= 0) {
              localState.placingItem = null;
              localState.hoverCell = null;
            }
          }
        }
        rerender();
      } else {
        localState.lastError = canPlace.reason || "Vị trí không hợp lệ hoặc đã bị chiếm.";
        rerender();
      }
    };

    grid.addEventListener("pointerdown", ev => {
      if (ev && ev.pointerType) {
        localState._lastPointerType = ev.pointerType;
      }
    });
    grid.addEventListener("touchstart", () => {
      localState._lastPointerType = "touch";
    }, { passive: true });

    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        const cellEl = doc.createElement("div");
        cellEl.className = "km-o ld-cell";
        cellEl.setAttribute("data-r", String(r));
        cellEl.setAttribute("data-c", String(c));

        const isUnlocked = Boolean(unlockedGrid[r] && unlockedGrid[r][c]);
        const occ = cellOccupation.get(`${r},${c}`);
        if (localState.placingItem && localState.placingItem.isRelocating && occ && occ.data && occ.data.uid === localState.placingItem.relocateUid) {
          cellEl.classList.add("ld-relocating-source");
        }

        if (!isUnlocked) {
          cellEl.classList.add("tt-an", "ld-locked");
          const unlockCheck = typeof canUnlockLinhDienCell === "function"
            ? canUnlockLinhDienCell(unlockedGrid, r, c, remainingUnlocks)
            : { ok: false, cost: 0 };
          if (unlockCheck.ok) {
            cellEl.classList.add("mo-duoc", "ld-unlockable");
            cellEl.setAttribute("title", `Khai hoang miễn phí (còn ${remainingUnlocks} lượt mở)`);
            const costSpan = doc.createElement("span");
            costSpan.className = "ld-unlock-cost";
            costSpan.textContent = "+";
            cellEl.appendChild(costSpan);
          } else {
            cellEl.setAttribute("title", unlockCheck.reason || "Chưa thể khai hoang");
          }
        } else if (!occ) {
          cellEl.classList.add("he-vo_sac", "tt-thong", "ld-empty");
        } else if (occ.type === "plant") {
          const plant = occ.data;
          cellEl.classList.add("co-manh", "ld-plant");
          cellEl.setAttribute("data-uid", plant.uid);
          const pItem = typeof linhDienGetItem === "function" ? linhDienGetItem(itemsRepo, plant.itemId) : null;
          const pHeArr = (pItem && Array.isArray(pItem.he) && pItem.he.length > 0) ? pItem.he : ["vo_sac"];
          const pCellHes = typeof getLinhDienPlantCellElements === "function"
            ? getLinhDienPlantCellElements(plant.cells || [[r, c]], pHeArr, plant.rot || 0, pItem)
            : [pHeArr[0]];
          const cellIdx = (plant.cells || []).findIndex(([pr, pc]) => pr === r && pc === c);
          const cellHe = pCellHes[cellIdx >= 0 ? cellIdx : 0] || pHeArr[0] || "vo_sac";
          cellEl.classList.add("he-" + cellHe);
          cellEl.classList.add("ld-he-" + (cellHe === "vo_sac" ? "vo" : cellHe));

          if (localState.selectedUid === plant.uid) {
            cellEl.classList.add("dang-chon-o", "ld-selected");
          }

          const manhEl = doc.createElement("div");
          manhEl.className = "km-manh pham-" + ((pItem && pItem.pham_cap) || 1);

          const centerCell = pickLinhDienCenterCell(plant.cells);
          const isLabelCell = Boolean(centerCell && centerCell[0] === r && centerCell[1] === c);
          const iconSrc = (hostTt && hostTt.assets && typeof hostTt.assets.get === "function" ? hostTt.assets.get("item", plant.itemId) : null) || (pItem && pItem.icon) || "";
          if (iconSrc) {
            const img = doc.createElement("img");
            img.className = "km-icon ld-item-icon";
            img.setAttribute("src", iconSrc);
            img.setAttribute("alt", (pItem && pItem.ten) || plant.itemId);
            manhEl.appendChild(img);
          }
          cellEl.appendChild(manhEl);

          const pMetric = metrics.plantMetricsByUid && metrics.plantMetricsByUid[plant.uid];
          if ((plant.progress || 0) >= 1.0) {
            if (isLabelCell) {
              const badgeChin = doc.createElement("span");
              badgeChin.className = "ld-badge-chin";
              badgeChin.textContent = "Chín";
              cellEl.appendChild(badgeChin);
            }
          } else if (isLabelCell) {
            const baseSpeed = (pMetric && pMetric.speedMult) || 1;
const nong = liveState?.run?.modData?.[MOD_ID]?.nong?.[sSlot];
const nongCut = (nong && !nong.dung) ? (Number(nong.pct || 0) / 100) : 0;
const rawCut = Math.max(0, 1 - (1 / baseSpeed)) + nongCut;
const cappedCut = Math.min(0.8, rawCut);
const speed = baseSpeed < 1
  ? Math.max(0.2, baseSpeed / Math.max(0.2, 1 - nongCut))
  : 1 / Math.max(0.2, 1 - cappedCut);
            const baseYears = typeof getLinhDienPlantBaseYears === "function" ? getLinhDienPlantBaseYears(pItem) : 10;
            const remYears = Math.max(0, (1 - (plant.progress || 0)) * baseYears / speed);
                       const timeBadge = doc.createElement("span");
            timeBadge.className = "ld-badge-time";
            timeBadge.textContent = formatLinhDienRemTime(remYears);
            cellEl.appendChild(timeBadge);
          }
          if (isLabelCell) {
            if (pMetric && pMetric.sinhCount > 0) {
              const b = doc.createElement("span");
              b.className = "ld-badge-sinh";
              b.textContent = `S+${pMetric.sinhCount}`;
              b.setAttribute("title", `Tương Sinh +${pMetric.sinhCount}`);
              cellEl.appendChild(b);
            }
            if (pMetric && pMetric.khacCount > 0) {
              const b = doc.createElement("span");
              b.className = "ld-badge-khac";
              b.textContent = `K-${pMetric.khacCount}`;
              b.setAttribute("title", `Tương Khắc -${pMetric.khacCount}`);
              cellEl.appendChild(b);
            }
            if (pMetric && pMetric.bestFormation) {
              const b = doc.createElement("span");
              b.className = "ld-badge-tran";
              b.textContent = "✦";
              b.setAttribute("title", "Đang nhận buff Trận Nhãn");
              cellEl.appendChild(b);
            }
          }

          if (Array.isArray(plant.cells)) {
            if (plant.cells.some(([pr, pc]) => pr === r - 1 && pc === c)) cellEl.style.borderTop = "none";
            if (plant.cells.some(([pr, pc]) => pr === r + 1 && pc === c)) cellEl.style.borderBottom = "none";
            if (plant.cells.some(([pr, pc]) => pr === r && pc === c - 1)) cellEl.style.borderLeft = "none";
            if (plant.cells.some(([pr, pc]) => pr === r && pc === c + 1)) cellEl.style.borderRight = "none";
          }
        } else if (occ.type === "formation") {
          const form = occ.data;
          cellEl.classList.add("dan-dien", "co-manh", "ld-formation");
          cellEl.setAttribute("data-formation-uid", form.uid);
          if (localState.selectedUid === form.uid) {
            cellEl.classList.add("dang-chon-o", "ld-selected");
          }

          const formItem = typeof linhDienGetItem === "function" ? linhDienGetItem(itemsRepo, form.itemId) : null;
          const formSpec = typeof getDucLinhFormationSpec === "function" ? getDucLinhFormationSpec(form.itemId) : null;
          const manhEl = doc.createElement("div");
          manhEl.className = "km-manh";

          const formCenterCell = pickLinhDienCenterCell(form.cells);
          const isLabelFormCell = Boolean(formCenterCell && formCenterCell[0] === r && formCenterCell[1] === c);
          const iconSrc = (hostTt && hostTt.assets && typeof hostTt.assets.get === "function" ? hostTt.assets.get("item", form.itemId) : null) || (formItem && formItem.icon) || "";
          let hasFormIcon = false;
          if (iconSrc) {
            const img = doc.createElement("img");
            img.className = "km-icon ld-item-icon";
            img.setAttribute("src", iconSrc);
            img.setAttribute("alt", (formItem && formItem.ten) || form.itemId);
            manhEl.appendChild(img);
            hasFormIcon = true;
          }
          if (!hasFormIcon && isLabelFormCell) {
            const danSpan = doc.createElement("span");
            danSpan.className = "km-dan";
            danSpan.textContent = "Trận";
            manhEl.appendChild(danSpan);
          }
          cellEl.appendChild(manhEl);

          if (isLabelFormCell && formSpec) {
            const fBadge = doc.createElement("span");
            fBadge.className = "ld-badge-form";
            fBadge.textContent = `${formSpec.isTinhPham ? "★" : ""}+${Math.round((formSpec.speedBonus || 0) * 100)}%`;
            fBadge.setAttribute("title", `Trận Nhãn: Tốc độ +${Math.round((formSpec.speedBonus || 0) * 100)}%, Đột biến +${Math.round((formSpec.mutBonus || 0) * 100)}%`);
            cellEl.appendChild(fBadge);
          }

          if (Array.isArray(form.cells)) {
            if (form.cells.some(([fr, fc]) => fr === r - 1 && fc === c)) cellEl.style.borderTop = "none";
            if (form.cells.some(([fr, fc]) => fr === r + 1 && fc === c)) cellEl.style.borderBottom = "none";
            if (form.cells.some(([fr, fc]) => fr === r && fc === c - 1)) cellEl.style.borderLeft = "none";
            if (form.cells.some(([fr, fc]) => fr === r && fc === c + 1)) cellEl.style.borderRight = "none";
          }
        }

        if (auraSet.has(`${r},${c}`)) {
          cellEl.classList.add("ld-aura");
        }

        cellEl.addEventListener("pointerenter", () => {
          localState.hoverCell = [r, c];
          updateGhostPreview(r, c);
        });

        cellEl.addEventListener("contextmenu", ev => {
          if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
          if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
          if (localState.placingItem) {
            localState.placingItem.rot = ((localState.placingItem.rot || 0) + 1) % 4;
            updateGhostPreview(r, c);
            rerender();
          }
        });

        cellEl.addEventListener("click", () => {
          if (localState.placingItem) {
            if (isTouchPlacementMode()) {
              const sameCell = Array.isArray(localState.hoverCell) && localState.hoverCell[0] === r && localState.hoverCell[1] === c;
              if (!sameCell) {
                localState.hoverCell = [r, c];
                localState.lastError = null;
                rerender();
                return;
              }
            }
            confirmPlaceAtCell(r, c);
            return;
          }

          if (!isUnlocked) {
            const unlockCheck = typeof canUnlockLinhDienCell === "function"
              ? canUnlockLinhDienCell(unlockedGrid, r, c, remainingUnlocks)
              : { ok: false };
            if (!unlockCheck.ok) {
              localState.lastError = unlockCheck.reason || "Chưa thể khai hoang ô này.";
              rerender();
              return;
            }
            if (typeof unlockLinhDienCellAction === "function") {
              executeAction(st => unlockLinhDienCellAction(st, sSlot, r, c), "unlock_cell");
              rerender();
            }
            return;
          }

          localState.lastError = null;
          if (occ && occ.type === "plant") {
            localState.selectedUid = (localState.selectedUid === occ.data.uid) ? null : occ.data.uid;
            rerender();
          } else if (occ && occ.type === "formation") {
            localState.selectedUid = (localState.selectedUid === occ.data.uid) ? null : occ.data.uid;
            rerender();
          } else if (!occ) {
            // Click ô đất trống khi chưa cầm giống: hướng dẫn chọn giống bên dưới
            const tuiItems = Object.keys(tuiDo).filter(id => (tuiDo[id] || 0) > 0);
            if (tuiItems.length > 0) {
              localState.lastError = "Bấm chọn một cây trong Túi Giống bên dưới để gieo vào ô này.";
            } else {
              localState.lastError = "Trong túi hiện không có hạt giống hay Trận nhãn Dục Linh nào.";
            }
            rerender();
          } else {
            localState.selectedUid = null;
            rerender();
          }
        });

        grid.appendChild(cellEl);
      }
    }

    grid.addEventListener("wheel", ev => {
  if (!localState.placingItem) return;
  if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
  if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
  const delta = Number(ev?.deltaY) || 0;
  if (delta === 0) return;
  const step = delta > 0 ? 1 : 3;
  localState.placingItem.rot = ((localState.placingItem.rot || 0) + step) % 4;
  rerender();
}, { passive: false });

    if (localState.placingItem && Array.isArray(localState.hoverCell)) {
      updateGhostPreview(localState.hoverCell[0], localState.hoverCell[1]);
    }

    boardWrapper.appendChild(grid);

    // --- POPUP CHI TIẾT Ô / CÂY / TRẬN ĐANG CHỌN (Nảy ra khi nhấn vào item) ---
    const selPlant = garden && Array.isArray(garden.plants) ? garden.plants.find(p => p.uid === localState.selectedUid) : null;
    const selForm = garden && Array.isArray(garden.formations) ? garden.formations.find(f => f.uid === localState.selectedUid) : null;

    const tuiDo = (liveState && liveState.run && liveState.run.nhanVat && liveState.run.nhanVat.tuiDo) || {};

    if (selPlant || selForm || localState.selectedUid) {
      const backdropEl = doc.createElement("div");
      backdropEl.className = "ld-detail-backdrop";
      backdropEl.addEventListener("click", ev => {
        if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
        localState.selectedUid = null;
        rerender();
      });
      boardWrapper.appendChild(backdropEl);

      const popupEl = doc.createElement("div");
      const hostPopupFrame = (container && typeof container.closest === "function" && container.closest(".hud-popup-than, .dot-pha")) || null;
      if (hostPopupFrame && hostPopupFrame.className) {
        popupEl.className = `${hostPopupFrame.className} ld-detail-popup ld-detail-cloned`;
      } else {
        popupEl.className = "ld-detail-popup";
      }

      const popCloseBtn = doc.createElement("button");
      popCloseBtn.setAttribute("type", "button");
      popCloseBtn.className = "ld-btn ld-btn-danger";
      popCloseBtn.style.position = "absolute";
      popCloseBtn.style.top = "6px";
      popCloseBtn.style.right = "6px";
      popCloseBtn.style.padding = "2px 6px";
      popCloseBtn.textContent = "×";
      popCloseBtn.addEventListener("click", () => {
        localState.selectedUid = null;
        rerender();
      });
      popupEl.appendChild(popCloseBtn);

      const detailPanel = doc.createElement("div");
      detailPanel.className = "ld-detail-panel";

      if (selPlant) {
        const pItem = typeof linhDienGetItem === "function" ? linhDienGetItem(itemsRepo, selPlant.itemId) : null;
        const pMetric = metrics.plantMetricsByUid && metrics.plantMetricsByUid[selPlant.uid];

        const HE_LABELS = {
          moc: "Mộc", hoa: "Hỏa", tho: "Thổ", kim: "Kim", thuy: "Thủy",
          bang: "Băng", loi: "Lôi", phong: "Phong", am: "Ám", quang: "Quang", vo_sac: "Vô sắc"
        };
        const pHeArr = (pItem && Array.isArray(pItem.he) && pItem.he.length > 0) ? pItem.he : [];
        const heText = pHeArr.length > 0 ? ` · Hệ: ${pHeArr.map(h => HE_LABELS[h] || h).join(" / ")}` : "";

        const pTitle = doc.createElement("div");
        pTitle.style.fontWeight = "bold";
        pTitle.style.fontSize = "14px";
        pTitle.style.color = "var(--chu-do, #991b1b)";
        pTitle.style.paddingRight = "26px";
        pTitle.textContent = `${pItem ? pItem.ten : selPlant.itemId} (Phẩm ${pItem ? pItem.pham_cap : 1})${heText}`;
        detailPanel.appendChild(pTitle);

        const progPct = Math.floor((selPlant.progress || 0) * 100);
        const isMature = (selPlant.progress || 0) >= 1.0;

        const progInfo = doc.createElement("div");
        progInfo.style.margin = "2px 0";
        if (isMature) {
          progInfo.textContent = `Tiến độ: 100% (Đã chín!)`;
          progInfo.style.color = "#16a34a";
          progInfo.style.fontWeight = "bold";
                } else {
          const baseSpeed = pMetric ? pMetric.speedMult : 1;
          const nong = liveState?.run?.modData?.[MOD_ID]?.nong?.[sSlot];
          const nongCut = (nong && !nong.dung) ? (Number(nong.pct || 0) / 100) : 0;
          const rawCut = Math.max(0, 1 - (1 / baseSpeed)) + nongCut;
          const cappedCut = Math.min(0.8, rawCut);
          const speed = baseSpeed < 1
            ? Math.max(0.2, baseSpeed / Math.max(0.2, 1 - nongCut))
            : 1 / Math.max(0.2, 1 - cappedCut);
          const baseYears = typeof getLinhDienPlantBaseYears === "function" ? getLinhDienPlantBaseYears(pItem) : 10;
          const rem = Math.max(0, (1 - (selPlant.progress || 0)) * baseYears / speed).toFixed(1);
          const remYears = Math.max(0, (1 - (selPlant.progress || 0)) * baseYears / speed);
progInfo.textContent = `Tiến độ: ${progPct}% | Còn ~${formatLinhDienRemTime(remYears)} (${speed.toFixed(2)}x)`;

        }
        detailPanel.appendChild(progInfo);

        if (pMetric) {
          const baseSpeed = pMetric.speedMult || 1;
          const nong = liveState?.run?.modData?.[MOD_ID]?.nong?.[sSlot];
          const nongCut = (nong && !nong.dung) ? (Number(nong.pct || 0) / 100) : 0;
          const rawCut = Math.max(0, 1 - (1 / baseSpeed)) + nongCut;
          const cappedCut = Math.min(0.8, rawCut);
          const effSpeed = baseSpeed < 1
            ? Math.max(0.2, baseSpeed / Math.max(0.2, 1 - nongCut))
            : 1 / Math.max(0.2, 1 - cappedCut);

          const buffDiv = doc.createElement("div");
          buffDiv.style.margin = "2px 0";
          buffDiv.style.lineHeight = "1.35";
          buffDiv.style.fontSize = "11px";
          const dongPhuBonus = typeof getDongPhuGrowthBonus === "function" ? getDongPhuGrowthBonus(garden.dongPhuType) : 0;
          const buffParts = [];
          if (dongPhuBonus > 0) buffParts.push(`Động phủ +${(dongPhuBonus * 100).toFixed(0)}%`);
          if (pMetric.sinhCount > 0) buffParts.push(`Sinh +${pMetric.sinhCount} (+${pMetric.sinhCount * 15}%)`);
          if (pMetric.khacCount > 0) buffParts.push(`Khắc -${pMetric.khacCount} (-${pMetric.khacCount * 15}%)`);
          if (pMetric.formationSpeedBonus > 0) buffParts.push(`Trận +${(pMetric.formationSpeedBonus * 100).toFixed(0)}%`);
          if (nongCut > 0) buffParts.push(`Linh nông -${Math.round(nongCut * 100)}%`);
          const buffSummary = buffParts.length > 0 ? buffParts.join(", ") : "Chưa có cộng hưởng";
          buffDiv.innerHTML = [
            `<div>Tốc độ: <b>${effSpeed.toFixed(2)}x</b> | Đột biến: <b>${(pMetric.mutChance * 100).toFixed(1)}%</b></div>`,
            `<div style="color: rgba(43,43,43,0.68);">Buff: ${buffSummary}</div>`
          ].join("");
          detailPanel.appendChild(buffDiv);
        }

        if (!isMature) {
          const feedSec = doc.createElement("div");
          feedSec.style.marginTop = "4px";
          feedSec.style.paddingTop = "4px";
          feedSec.style.borderTop = "1px solid rgba(43, 43, 43, 0.15)";

          const feedCount = selPlant.feedCount || 0;
          const feedHeader = doc.createElement("div");
          feedHeader.style.fontWeight = "bold";
          feedHeader.style.fontSize = "11px";
          feedHeader.textContent = feedCount >= 3 ? `Bón Yêu Đan (3/3 - Đã tối đa)` : `Bón Yêu Đan (${feedCount}/3 lần)`;
          feedSec.appendChild(feedHeader);

          if (feedCount < 3) {
            const expectedGiai = Math.min(5, Math.max(1, ((pItem && pItem.pham_cap) || 1) - 2));
            const feedGrid = doc.createElement("div");
            feedGrid.className = "ld-yeu-dan-strip";
            enableHorizontalDragScroll(feedGrid, doc);

            for (let g = 1; g <= 5; g++) {
              const ydId = "item.yeu_dan_" + g;
              const ydItem = typeof linhDienGetItem === "function" ? linhDienGetItem(itemsRepo, ydId) : null;
              const ydCount = (tuiDo && tuiDo[ydId]) || 0;
              const eff = typeof getLinhDienYeuDanEffect === "function"
                ? getLinhDienYeuDanEffect(ydId, pItem)
                : { valid: g - expectedGiai >= -1, mult: 1, diff: g - expectedGiai };
              const diff = g - expectedGiai;
              if (diff <= -2 || !eff.valid) continue;

              const btn = doc.createElement("button");
              btn.setAttribute("type", "button");
              btn.setAttribute("data-feed-yeu-dan", ydId);
              btn.className = "ld-btn ld-yeu-dan-btn";

              const ydTen = (ydItem && ydItem.ten) || `Yêu Đan ${g}`;
              const multStr = (eff.mult === 0.35 ? "0.35x" : Number(eff.mult).toFixed(1) + "x");
              const ydIconSrc = (hostTt && hostTt.assets && typeof hostTt.assets.get === "function" ? hostTt.assets.get("item", ydId) : null) || (ydItem && ydItem.icon) || "";

              const iconWrap = doc.createElement("div");
              iconWrap.className = "ld-inv-icon-wrap";
              if (ydIconSrc) {
                const img = doc.createElement("img");
                img.className = "vat-anh ld-item-icon";
                img.setAttribute("src", ydIconSrc);
                img.setAttribute("alt", ydTen);
                iconWrap.appendChild(img);
              } else {
                iconWrap.textContent = `B${g}`;
              }
              btn.appendChild(iconWrap);

              const qtyBadge = doc.createElement("span");
              qtyBadge.className = "ld-inv-qty";
              qtyBadge.textContent = `×${ydCount}`;
              btn.appendChild(qtyBadge);

              const labelEl = doc.createElement("div");
              labelEl.className = "ld-yd-label";
              labelEl.textContent = `B${g}·${multStr}`;
              btn.appendChild(labelEl);

              btn.setAttribute("title", `Bón ${ydTen} (${multStr}, hiện có: ${ydCount})`);
              if (ydCount <= 0) {
                btn.setAttribute("disabled", "true");
                btn.classList.add("disabled");
              } else {
                btn.addEventListener("click", () => {
                  if (typeof feedPlantWithYeuDanAction === "function") {
                    executeAction(st => feedPlantWithYeuDanAction(st, sSlot, selPlant.uid, ydId), "feed_yeu_dan");
                    rerender();
                  }
                });
              }
              feedGrid.appendChild(btn);
            }
            feedSec.appendChild(feedGrid);
          }
          detailPanel.appendChild(feedSec);
        }

        const actSec = doc.createElement("div");
        actSec.className = "ld-plant-actions";

        const movePlantBtn = doc.createElement("button");
        movePlantBtn.setAttribute("type", "button");
        movePlantBtn.setAttribute("data-relocate-uid", selPlant.uid);
        movePlantBtn.className = "ld-btn";
        movePlantBtn.textContent = "Di dời";
        movePlantBtn.setAttribute("title", "Nhấc cây sang vị trí hoặc góc xoay khác (giữ nguyên tiến độ & Yêu Đan đã bón)");
        movePlantBtn.addEventListener("click", () => {
          localState.placingItem = {
            item: pItem || { id: selPlant.itemId, loai: "linh_duoc" },
            itemId: selPlant.itemId,
            isPending: false,
            isRelocating: true,
            relocateUid: selPlant.uid,
            rot: selPlant.rot || 0
          };
          localState.selectedUid = null;
          localState.lastError = null;
          rerender();
        });

        if (isMature) {
          const hBtn = doc.createElement("button");
          hBtn.setAttribute("type", "button");
          hBtn.className = "ld-btn-harvest-img";
          hBtn.setAttribute("title", "Thu hoạch vào túi đồ");
          hBtn.setAttribute("aria-label", "Thu hoạch");
          const harvestIconUrl = (typeof LINH_DIEN_HARVEST_ICONS !== "undefined" && LINH_DIEN_HARVEST_ICONS.harvestAll) || "";
          if (harvestIconUrl) {
            const iconImg = doc.createElement("img");
            iconImg.setAttribute("src", harvestIconUrl);
            iconImg.setAttribute("alt", "Thu hoạch");
            hBtn.appendChild(iconImg);
          }
          hBtn.addEventListener("click", () => {
            if (typeof harvestLinhDienPlantAction === "function") {
              const harvestOpts = { replant: false, results: [] };
              const ok = executeAction(st => harvestLinhDienPlantAction(st, sSlot, selPlant.uid, harvestOpts), "harvest_plant");
              if (ok && harvestOpts.results.length > 0) {
                localState.lastNotice = formatLinhDienHarvestNotice(harvestOpts.results, false);
                const toastFn = (hostTt && hostTt.ui && hostTt.ui.toast) || (typeof window !== "undefined" && window.tuTien && window.tuTien.ui && window.tuTien.ui.toast);
                if (typeof toastFn === "function" && localState.lastNotice) {
                  try { toastFn(localState.lastNotice.text); } catch {}
                }
              }
              localState.selectedUid = null;
              rerender();
            }
          });
          actSec.appendChild(hBtn);

          const repBtn = doc.createElement("button");
          repBtn.setAttribute("type", "button");
          repBtn.className = "ld-btn-harvest-img";
          repBtn.setAttribute("title", "Thu hoạch & Tái gieo trồng lại cây");
          repBtn.setAttribute("aria-label", "Thu & Trồng lại");
          const replantIconUrl = (typeof LINH_DIEN_HARVEST_ICONS !== "undefined" && LINH_DIEN_HARVEST_ICONS.harvestReplant) || "";
          if (replantIconUrl) {
            const iconImg = doc.createElement("img");
            iconImg.setAttribute("src", replantIconUrl);
            iconImg.setAttribute("alt", "Thu & Trồng lại");
            repBtn.appendChild(iconImg);
          }
          repBtn.addEventListener("click", () => {
            if (typeof harvestLinhDienPlantAction === "function") {
              const harvestOpts = { replant: true, results: [] };
              const ok = executeAction(st => harvestLinhDienPlantAction(st, sSlot, selPlant.uid, harvestOpts), "replant_plant");
              if (ok && harvestOpts.results.length > 0) {
                localState.lastNotice = formatLinhDienHarvestNotice(harvestOpts.results, false);
                const toastFn = (hostTt && hostTt.ui && hostTt.ui.toast) || (typeof window !== "undefined" && window.tuTien && window.tuTien.ui && window.tuTien.ui.toast);
                if (typeof toastFn === "function" && localState.lastNotice) {
                  try { toastFn(localState.lastNotice.text); } catch {}
                }
              }
              rerender();
            }
          });
          actSec.appendChild(repBtn);
          actSec.appendChild(movePlantBtn);
        } else {
          actSec.appendChild(movePlantBtn);

          const uprootBtn = doc.createElement("button");
          uprootBtn.setAttribute("type", "button");
          uprootBtn.className = "ld-btn ld-btn-danger";
          uprootBtn.textContent = "Nhổ bỏ";
          uprootBtn.addEventListener("click", () => {
            executeAction(st => {
              const g = st.run && st.run.tuNgheLinhDien && st.run.tuNgheLinhDien.gardens && st.run.tuNgheLinhDien.gardens[sSlot];
              if (g && Array.isArray(g.plants)) {
                g.plants = g.plants.filter(p => p.uid !== selPlant.uid);
              }
            }, "uproot_plant");
            localState.selectedUid = null;
            rerender();
          });
          actSec.appendChild(uprootBtn);
        }
        detailPanel.appendChild(actSec);
      } else if (selForm) {
        const fItem = typeof linhDienGetItem === "function" ? linhDienGetItem(itemsRepo, selForm.itemId) : null;
        const spec = typeof getDucLinhFormationSpec === "function" ? getDucLinhFormationSpec(selForm.itemId) : null;

        const fTitle = doc.createElement("div");
        fTitle.style.fontWeight = "bold";
        fTitle.style.fontSize = "14px";
        fTitle.style.color = "var(--chu-do, #991b1b)";
        fTitle.style.paddingRight = "26px";
        fTitle.textContent = `${(fItem && fItem.ten) || selForm.itemId} (Trận Nhãn)`;
        detailPanel.appendChild(fTitle);

        if (spec) {
          const specDiv = doc.createElement("div");
          specDiv.style.margin = "4px 0";
          specDiv.style.lineHeight = "1.4";
          specDiv.style.fontSize = "11px";
          specDiv.textContent = `Vùng buff: ${spec.rangeMode} | Tốc độ: +${(spec.speedBonus * 100).toFixed(0)}% | Đột biến: +${(spec.mutBonus * 100).toFixed(0)}%`;
          detailPanel.appendChild(specDiv);
        }

        const formActSec = doc.createElement("div");
        formActSec.className = "ld-plant-actions";

        const moveFormBtn = doc.createElement("button");
        moveFormBtn.setAttribute("type", "button");
        moveFormBtn.setAttribute("data-relocate-uid", selForm.uid);
        moveFormBtn.className = "ld-btn ld-btn-primary";
        moveFormBtn.textContent = "Di dời";
        moveFormBtn.setAttribute("title", "Nhấc Trận nhãn sang vị trí khác trên bàn cờ");
        moveFormBtn.addEventListener("click", () => {
          localState.placingItem = {
            item: fItem || { id: selForm.itemId, loai: "tran_ban" },
            itemId: selForm.itemId,
            isPending: false,
            isRelocating: true,
            relocateUid: selForm.uid,
            rot: selForm.rot || 0
          };
          localState.selectedUid = null;
          localState.lastError = null;
          rerender();
        });
        formActSec.appendChild(moveFormBtn);

        const unplaceBtn = doc.createElement("button");
        unplaceBtn.setAttribute("type", "button");
        unplaceBtn.className = "ld-btn ld-btn-danger";
        unplaceBtn.textContent = "Gỡ Trận nhãn";
        unplaceBtn.addEventListener("click", () => {
          if (typeof removeDucLinhFormationAction === "function") {
            executeAction(st => removeDucLinhFormationAction(st, sSlot, selForm.uid), "remove_formation");
            localState.selectedUid = null;
            rerender();
          }
        });
        formActSec.appendChild(unplaceBtn);
        detailPanel.appendChild(formActSec);
      } else {
        const hint = doc.createElement("div");
        hint.className = "ld-hint";
        hint.textContent = "Chọn một ô cây hoặc Trận nhãn trên bàn cờ để xem chi tiết hoặc bón Yêu Đan.";
        detailPanel.appendChild(hint);
      }

      popupEl.appendChild(detailPanel);
      boardWrapper.appendChild(popupEl);
    }

    body.appendChild(boardWrapper);

    // --- PHẦN 2: THANH CHỨC NĂNG DỌC & CÁC DẢI ITEM VUỐT NGANG ---
    const toolbar = doc.createElement("div");
    toolbar.className = "ld-toolbar";

    if (localState.placingItem) {
      const placing = localState.placingItem;
      const pIt = placing.item || (typeof linhDienGetItem === "function" ? linhDienGetItem(itemsRepo, placing.itemId) : null);
      const placingBanner = doc.createElement("div");
      placingBanner.className = "ld-placing-banner";

      const pText = doc.createElement("span");
      pText.className = "ld-placing-text";
      const actionVerb = placing.isRelocating ? "Đang di dời" : "Đang gieo";
      pText.textContent = `${actionVerb}: ${(pIt && pIt.ten) || placing.itemId}`;
      pText.setAttribute("title", "Chuột phải hoặc bấm R để xoay, Esc để hủy");
      placingBanner.appendChild(pText);

      const actWrap = doc.createElement("div");
      actWrap.style.display = "flex";
      actWrap.style.gap = "4px";
      actWrap.style.flexShrink = "0";

      const rotBtn = doc.createElement("button");
      rotBtn.setAttribute("type", "button");
      rotBtn.className = "ld-placing-btn ld-placing-btn-rot";
      rotBtn.textContent = "Xoay";
      rotBtn.addEventListener("click", () => {
        localState.placingItem.rot = ((localState.placingItem.rot || 0) + 1) % 4;
        rerender();
      });
      actWrap.appendChild(rotBtn);

      if (Array.isArray(localState.hoverCell) && isTouchPlacementMode()) {
        const confirmBtn = doc.createElement("button");
        confirmBtn.setAttribute("type", "button");
        confirmBtn.className = "ld-placing-btn ld-placing-btn-confirm";
        confirmBtn.textContent = "Đặt";
        confirmBtn.addEventListener("click", () => {
          if (Array.isArray(localState.hoverCell)) {
            confirmPlaceAtCell(localState.hoverCell[0], localState.hoverCell[1]);
          }
        });
        actWrap.appendChild(confirmBtn);
      }

      const cancelBtn = doc.createElement("button");
      cancelBtn.setAttribute("type", "button");
      cancelBtn.className = "ld-placing-btn ld-placing-btn-cancel";
      cancelBtn.textContent = "Hủy";
      cancelBtn.addEventListener("click", () => {
        localState.placingItem = null;
        localState.hoverCell = null;
        rerender();
      });
      actWrap.appendChild(cancelBtn);

      placingBanner.appendChild(actWrap);
      toolbar.appendChild(placingBanner);
    } else {
      if (matureCount > 0) {
        const harvestBtnWrap = doc.createElement("div");
        harvestBtnWrap.style.display = "inline-flex";
        harvestBtnWrap.style.alignItems = "center";
        harvestBtnWrap.style.gap = "10px";
        harvestBtnWrap.style.margin = "0 auto";

        // 1. Nút Thu hoạch tất cả (thuhoach.png)
        const harvestAllBtn = doc.createElement("button");
        harvestAllBtn.setAttribute("type", "button");
        harvestAllBtn.className = "ld-btn-harvest-img";
        harvestAllBtn.setAttribute("title", `Thu hoạch tất cả (${matureCount} cây)`);
        harvestAllBtn.setAttribute("aria-label", "Thu hoạch tất cả");
        const harvestIconUrl = (typeof LINH_DIEN_HARVEST_ICONS !== "undefined" && LINH_DIEN_HARVEST_ICONS.harvestAll) || "";
        if (harvestIconUrl) {
          const iconImg = doc.createElement("img");
          iconImg.setAttribute("src", harvestIconUrl);
          iconImg.setAttribute("alt", "Thu hoạch tất cả");
          harvestAllBtn.appendChild(iconImg);
        }

        harvestAllBtn.addEventListener("click", () => {
          if (typeof harvestAllMatureLinhDienAction === "function") {
            const harvestOpts = { replant: false, results: [] };
            const ok = executeAction(st => harvestAllMatureLinhDienAction(st, sSlot, harvestOpts), "harvest_all");
            if (ok && harvestOpts.results.length > 0) {
              localState.lastNotice = formatLinhDienHarvestNotice(harvestOpts.results, Boolean(harvestOpts.stoppedByFullBag));
              const toastFn = (hostTt && hostTt.ui && hostTt.ui.toast) || (typeof window !== "undefined" && window.tuTien && window.tuTien.ui && window.tuTien.ui.toast);
              if (typeof toastFn === "function" && localState.lastNotice) {
                try { toastFn(localState.lastNotice.text); } catch {}
              }
            }
            localState.selectedUid = null;
            rerender();
          }
        });
        harvestBtnWrap.appendChild(harvestAllBtn);

        // 2. Nút Thu hoạch & Trồng lại (thuhoachtrong.png)
        const harvestReplantBtn = doc.createElement("button");
        harvestReplantBtn.setAttribute("type", "button");
        harvestReplantBtn.className = "ld-btn-harvest-img";
        harvestReplantBtn.setAttribute("title", `Thu hoạch & Trồng lại (${matureCount} cây)`);
        harvestReplantBtn.setAttribute("aria-label", "Thu & Trồng lại");
        const replantIconUrl = (typeof LINH_DIEN_HARVEST_ICONS !== "undefined" && LINH_DIEN_HARVEST_ICONS.harvestReplant) || "";
        if (replantIconUrl) {
          const iconImg = doc.createElement("img");
          iconImg.setAttribute("src", replantIconUrl);
          iconImg.setAttribute("alt", "Thu & Trồng lại");
          harvestReplantBtn.appendChild(iconImg);
        }

        harvestReplantBtn.addEventListener("click", () => {
          if (typeof harvestAllMatureLinhDienAction === "function") {
            const harvestOpts = { replant: true, results: [] };
            const ok = executeAction(st => harvestAllMatureLinhDienAction(st, sSlot, harvestOpts), "harvest_replant_all");
            if (ok && harvestOpts.results.length > 0) {
              localState.lastNotice = formatLinhDienHarvestNotice(harvestOpts.results, Boolean(harvestOpts.stoppedByFullBag));
              const toastFn = (hostTt && hostTt.ui && hostTt.ui.toast) || (typeof window !== "undefined" && window.tuTien && window.tuTien.ui && window.tuTien.ui.toast);
              if (typeof toastFn === "function" && localState.lastNotice) {
                try { toastFn(localState.lastNotice.text); } catch {}
              }
            }
            localState.selectedUid = null;
            rerender();
          }
        });
        harvestBtnWrap.appendChild(harvestReplantBtn);

        toolbar.appendChild(harvestBtnWrap);
      }
    }

    body.appendChild(toolbar);

    // 2.1 Dải Cây chờ xếp lại (nếu có từ save cũ) - vuốt ngang
    const pendingList = (garden && Array.isArray(garden.pendingMigration)) ? garden.pendingMigration : [];
    if (pendingList.length > 0) {
      const pendingSec = doc.createElement("div");
      pendingSec.className = "ld-pending-section";
      
      const pHeader = doc.createElement("div");
      pHeader.style.fontWeight = "bold";
      pHeader.style.marginBottom = "4px";
      pHeader.style.color = "var(--chu-do, #991b1b)";
      pHeader.textContent = `Cây chờ xếp lại (${pendingList.length}) [Vuốt ngang]:`;
      pendingSec.appendChild(pHeader);

      const scrollRow = doc.createElement("div");
      scrollRow.className = "ld-scroll-x";
      enableHorizontalDragScroll(scrollRow, doc);

      for (const pen of pendingList) {
        const penRow = doc.createElement("div");
        penRow.className = "ld-pending-row";
        const penItem = typeof linhDienGetItem === "function" ? linhDienGetItem(itemsRepo, pen.itemId) : null;
        const penTen = (penItem && penItem.ten) || pen.itemId;
        const progPct = Math.floor((pen.progress || 0) * 100);

        const label = doc.createElement("span");
        label.textContent = `${penTen} (${progPct}%)`;
        penRow.appendChild(label);

        const btnWrap = doc.createElement("div");
        btnWrap.style.display = "flex";
        btnWrap.style.gap = "4px";

        const placeBtn = doc.createElement("button");
        placeBtn.setAttribute("type", "button");
        placeBtn.className = "ld-btn ld-btn-primary";
        placeBtn.textContent = "Đặt";
        placeBtn.addEventListener("click", () => {
          localState.placingItem = { item: penItem, itemId: pen.itemId, isPending: true, pendingUid: pen.uid, rot: 0 };
          localState.selectedUid = null;
          rerender();
        });
        btnWrap.appendChild(placeBtn);

        const reclaimBtn = doc.createElement("button");
        reclaimBtn.setAttribute("type", "button");
        reclaimBtn.className = "ld-btn";
        reclaimBtn.textContent = "Thu hồi";
        reclaimBtn.addEventListener("click", () => {
          if (typeof reclaimPendingMigrationAction === "function") {
            executeAction(st => reclaimPendingMigrationAction(st, sSlot, pen.uid), "reclaim_pending");
            rerender();
          }
        });
        btnWrap.appendChild(reclaimBtn);

        penRow.appendChild(btnWrap);
        scrollRow.appendChild(penRow);
      }
      pendingSec.appendChild(scrollRow);
      body.appendChild(pendingSec);
    }

    // 2.2 Dải Túi Giống & Trận Nhãn - vuốt ngang
    const invSec = doc.createElement("div");
    invSec.className = "ld-inventory-section";

    const invFilter = localState.invFilter || "all";
    const invHeaderRow = doc.createElement("div");
    invHeaderRow.className = "ld-inv-header-row";

    const invHeader = doc.createElement("div");
    invHeader.style.fontWeight = "bold";
    invHeader.textContent = "Túi Giống & Trận Nhãn:";
    invHeaderRow.appendChild(invHeader);

    const filterGroup = doc.createElement("div");
    filterGroup.className = "ld-inv-filters";
    const filterDefs = [
      { key: "all", label: "Tất cả" },
      { key: "herb", label: "Linh dược" },
      { key: "form", label: "Trận nhãn" }
    ];
    for (const fDef of filterDefs) {
      const tabBtn = doc.createElement("button");
      tabBtn.setAttribute("type", "button");
      tabBtn.className = "ld-inv-tab" + (invFilter === fDef.key ? " active" : "");
      tabBtn.textContent = fDef.label;
      tabBtn.addEventListener("click", ev => {
        if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
        localState.invFilter = fDef.key;
        rerender();
      });
      filterGroup.appendChild(tabBtn);
    }
    invHeaderRow.appendChild(filterGroup);
    invSec.appendChild(invHeaderRow);

    function enableHorizontalDragScroll(el, targetDoc) {
      if (!el || typeof el.addEventListener !== "function") return;
      let isDown = false;
      let startX = 0;
      let startScrollLeft = 0;
      let moved = false;
      let suppressClick = false;

      el.addEventListener("wheel", ev => {
        if (el.scrollWidth <= el.clientWidth) return;
        if (ev && ev.deltaY) {
          if (typeof ev.preventDefault === "function") ev.preventDefault();
          el.scrollLeft += ev.deltaY;
        }
      }, { passive: false });

      el.addEventListener("click", ev => {
        if (suppressClick) {
          suppressClick = false;
          if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
          if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
        }
      }, true);

      el.addEventListener("mousedown", ev => {
        if (!ev || ev.button !== 0) return;
        isDown = true;
        moved = false;
        suppressClick = false;
        startX = ev.clientX;
        startScrollLeft = el.scrollLeft;

        const onMove = moveEv => {
          if (!isDown) return;
          const dx = moveEv.clientX - startX;
          if (!moved && Math.abs(dx) > 4) {
            moved = true;
            if (el.classList) el.classList.add("ld-dragging");
          }
          if (moved) {
            el.scrollLeft = startScrollLeft - dx;
          }
        };

        const onUp = () => {
          if (!isDown) return;
          isDown = false;
          if (el.classList) el.classList.remove("ld-dragging");
          if (moved) {
            suppressClick = true;
            setTimeout(() => { suppressClick = false; }, 0);
          }
          if (targetDoc && typeof targetDoc.removeEventListener === "function") {
            targetDoc.removeEventListener("mousemove", onMove);
            targetDoc.removeEventListener("mouseup", onUp);
          }
        };

        if (targetDoc && typeof targetDoc.addEventListener === "function") {
          targetDoc.addEventListener("mousemove", onMove);
          targetDoc.addEventListener("mouseup", onUp);
        }
      });
    }

    const invScrollRow = doc.createElement("div");
    invScrollRow.className = "ld-scroll-x";
    enableHorizontalDragScroll(invScrollRow, doc);

    const HE_DOT_COLORS = {
      moc: "var(--he-moc, #4ade80)",
      hoa: "var(--he-hoa, #f87171)",
      tho: "var(--he-tho, #fbbf24)",
      kim: "var(--he-kim, #e2e8f0)",
      thuy: "var(--he-thuy, #60a5fa)",
      bang: "var(--he-bang, #38bdf8)",
      loi: "var(--he-loi, #a855f7)",
      phong: "var(--he-phong, #2dd4bf)",
      am: "var(--he-am, #6366f1)",
      quang: "var(--he-quang, #fde047)",
      vo_sac: "var(--he-vo, #94a3b8)"
    };

    const invEntries = [];
    for (const itemId of Object.keys(tuiDo)) {
      const qty = tuiDo[itemId] || 0;
      if (qty <= 0) continue;
      const it = typeof linhDienGetItem === "function" ? linhDienGetItem(itemsRepo, itemId) : null;
      if (!it) continue;
      const isHerb = it.loai === "linh_duoc" && !isLinhNguFish(it);

      const isDucLinh = it.loai === "tran_ban" && typeof getDucLinhFormationSpec === "function" && Boolean(getDucLinhFormationSpec(itemId));
      if (!isHerb && !isDucLinh) continue;
      if (invFilter === "herb" && !isHerb) continue;
      if (invFilter === "form" && !isDucLinh) continue;
      const grade = (typeof getItemGrade === "function" ? getItemGrade(it) : Number(it.pham_cap ?? it.pham ?? it.cap)) || 1;
      const isTinhPham = Boolean(it.tinhPham || it.pham_chat === "tinh_pham" || itemId.endsWith("_tinh_pham"));
      invEntries.push({ itemId, qty, it, isHerb, isDucLinh, grade, isTinhPham });
    }
    invEntries.sort((a, b) => {
      if (b.grade !== a.grade) return b.grade - a.grade;
      if (a.isHerb !== b.isHerb) return a.isHerb ? -1 : 1;
      if (a.isTinhPham !== b.isTinhPham) return a.isTinhPham ? -1 : 1;
      return String(a.it.ten || a.itemId).localeCompare(String(b.it.ten || b.itemId), "vi");
    });

    let invItemCount = 0;
    for (const entry of invEntries) {
      const { itemId, qty, it, isHerb } = entry;

      invItemCount++;
      const itemTile = doc.createElement("div");
      itemTile.className = "ld-inv-item";
      if (localState.placingItem && localState.placingItem.itemId === itemId) {
        itemTile.classList.add("dang-chon");
      }

      const shape = typeof getLinhDienItemShape === "function" ? getLinhDienItemShape(it) : [[0, 0]];
      const sizeStr = `${shape.length}ô`;
      const primaryHe = (Array.isArray(it.he) && it.he[0]) || "vo_sac";
      let shapeColor;
      if (isHerb && typeof getLinhDienPlantCellElements === "function") {
        const cellHes = getLinhDienPlantCellElements(shape, it.he, 0, it);
        shapeColor = cellHes.map(h => HE_DOT_COLORS[h] || HE_DOT_COLORS.vo_sac);
      } else {
        shapeColor = isHerb ? (HE_DOT_COLORS[primaryHe] || HE_DOT_COLORS.vo_sac) : "#a855f7";
      }
      const miniShapeEl = buildLinhDienMiniShapeEl(doc, shape, shapeColor);
      if (miniShapeEl) {
        itemTile.appendChild(miniShapeEl);
      }

      const iconWrap = doc.createElement("div");
      iconWrap.className = "ld-inv-icon-wrap";
      const iconSrc = (hostTt && hostTt.assets && typeof hostTt.assets.get === "function" ? hostTt.assets.get("item", itemId) : null) || it.icon || "";
      if (iconSrc) {
        const iconEl = doc.createElement("img");
        iconEl.className = "vat-anh ld-item-icon";
        iconEl.setAttribute("src", iconSrc);
        iconEl.setAttribute("alt", it.ten || it.id);
        iconWrap.appendChild(iconEl);
      }
      const qtyBadge = doc.createElement("span");
      qtyBadge.className = "ld-inv-qty";
      qtyBadge.textContent = `×${qty}`;
      itemTile.appendChild(iconWrap);
      itemTile.appendChild(qtyBadge);

      itemTile.setAttribute("title", it.ten || it.id);
      const nameEl = doc.createElement("div");
      nameEl.className = "ld-inv-name";
      nameEl.textContent = it.ten || it.id;
      itemTile.appendChild(nameEl);

      const infoSpan = doc.createElement("div");
      infoSpan.className = "ld-inv-sub";
      if (isHerb) {
        const rawHeList = Array.isArray(it.he) && it.he.length > 0 ? it.he : [primaryHe];
        const seenHe = new Set();
        for (const h of rawHeList) {
          const heKey = h || "vo_sac";
          if (seenHe.has(heKey)) continue;
          seenHe.add(heKey);
          const heDot = doc.createElement("span");
          heDot.className = "ld-inv-he-dot";
          heDot.style.backgroundColor = HE_DOT_COLORS[heKey] || HE_DOT_COLORS.vo_sac;
          infoSpan.appendChild(heDot);
        }
        const baseYears = typeof getLinhDienPlantBaseYears === "function" ? getLinhDienPlantBaseYears(it) : 1;
        const txt = doc.createElement("span");
        txt.textContent = `${sizeStr} · ${baseYears} năm`;
        infoSpan.appendChild(txt);
      } else {
        const txt = doc.createElement("span");
        txt.textContent = `Trận · ${sizeStr}`;
        infoSpan.appendChild(txt);
      }
      itemTile.appendChild(infoSpan);

      itemTile.addEventListener("click", ev => {
        if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
        if (localState.placingItem && localState.placingItem.itemId === it.id) {
          localState.placingItem = null;
          localState.hoverCell = null;
        } else {
          localState.placingItem = { item: it, itemId: it.id, isPending: false, rot: 0 };
          localState.selectedUid = null;
          localState.lastError = null;
        }
        rerender();
      });

      invScrollRow.appendChild(itemTile);
    }

    if (invItemCount === 0) {
      const emptyInv = doc.createElement("div");
      emptyInv.className = "ld-hint";
      emptyInv.textContent = "Không có hạt giống hoặc Trận nhãn Dục Linh trong túi.";
      invScrollRow.appendChild(emptyInv);
    }

    invSec.appendChild(invScrollRow);
    body.appendChild(invSec);

    mainWrap.appendChild(body);

    if (typeof container.replaceChildren === "function") {
      container.replaceChildren(mainWrap);
    } else {
      while (container.firstChild) container.removeChild(container.firstChild);
      container.appendChild(mainWrap);
    }
  }

  const UNRELATED_DONG_PHU_SECTIONS_REGEX = /(kho|nâng cấp|nang cap|bế quan|be quan|trận pháp|tran phap|nhân việc|nhan viec)/i;

  function isExcludedFromLinhDienCleanup(el) {
    if (!el || !el.tagName) return true;
    if (el.id === LINH_DIEN_MODAL_ID || (el.closest && el.closest("#" + LINH_DIEN_MODAL_ID))) return true;
    if (el.getAttribute && el.getAttribute(LINH_DIEN_TRIGGER_ATTR)) return true;
    if (el.matches && (el.matches(".log, .nhat-ky, .ui-log") || el.closest(".log, .nhat-ky, .ui-log"))) return true;
    if (el.closest && (el.closest(".log") || el.closest(".nhat-ky") || el.closest(".ui-log"))) return true;
    return false;
  }

  function isElementOrDescendantContained(child, ancestor) {
    if (!child || !ancestor) return false;
    if (typeof ancestor.contains === "function") {
      try { return ancestor.contains(child); } catch {}
    }
    let cur = child.parentNode;
    while (cur) {
      if (cur === ancestor) return true;
      cur = cur.parentNode;
    }
    return false;
  }

  function syncLinhDienDongPhuUI(doc, tt) {
    if (!doc || typeof doc.querySelectorAll !== "function") return false;
    const hostTt = tt || readyTt || (typeof window !== "undefined" ? window.tuTien : null);
    let state = null;
    try {
      state = hostTt && typeof hostTt.state === "function" ? hostTt.state() : null;
    } catch {
      state = null;
    }
    if (!state && hostTt && hostTt.run) {
      state = hostTt;
    }
    if (!state || !state.run) return false;

    const viTri = String(state.run.viTri || "");
    const place = state.run.noiChon && state.run.noiChon[viTri];
       const isPlayerDongPhu = Boolean(
      place && place.dongPhu && (place.chuNhan === "nguoi_choi" || place.chuNhan === undefined || place.mua === true || place.loai === "nha" || place.loai === "tu_trach")
    );

    const existingTriggers = doc.querySelectorAll("[" + LINH_DIEN_TRIGGER_ATTR + "]");

    if (!isPlayerDongPhu) {
      for (const tr of existingTriggers) {
        if (typeof tr.remove === "function") {
          tr.remove();
        } else if (tr.classList && typeof tr.classList.add === "function") {
          tr.classList.add(LINH_DIEN_HIDDEN_CLASS);
        }
      }
      const hiddenByMod = doc.querySelectorAll("[data-tu-nghe-linh-dien-hidden-by-mod]");
      for (const el of hiddenByMod) {
        if (el.classList && typeof el.classList.remove === "function") {
          el.classList.remove(LINH_DIEN_HIDDEN_CLASS);
        }
        if (typeof el.removeAttribute === "function") {
          el.removeAttribute("data-tu-nghe-linh-dien-hidden-by-mod");
        }
      }
      return false;
    }

    const gardens = state.run.tuNgheLinhDien && state.run.tuNgheLinhDien.gardens;
    const garden = gardens ? gardens[viTri] : null;
    const plants = (garden && Array.isArray(garden.plants)) ? garden.plants : [];
    const plantedCount = plants.length;
    const matureCount = plants.filter(p => (p.progress || 0) >= 1.0).length;
    const triggerText = `Mở Linh Điền Đồ (${plantedCount} cây / ${matureCount} chín)`;

    // 1. KIỂM TRA POPUP SƠN TRANG / ĐỘNG PHỦ / NHÀ Ở THÀNH (.estate-modal)
    const popupThanList = Array.from(doc.querySelectorAll(".estate-modal, .hud-popup-than, .dot-pha, .hud-popup"));
    let targetPopupThan = null;
    for (const p of popupThanList) {
      const h1 = p.querySelector ? p.querySelector("h1, h2, legend") : null;
      const titleText = (h1 && h1.textContent) || p.getAttribute?.("aria-label") || p.textContent || "";
      if (/linh điền|linh dien|sơn trang|son trang|tư trạch|phủ đệ|động phủ/i.test(titleText)) {
        targetPopupThan = p;
        break;
      }
    }

    if (targetPopupThan) {
      const tabBtns = Array.from(targetPopupThan.querySelectorAll(".estate-tabs [role='tab'], .hud-chon [role='tab'], .ui-tabs [role='tab'], button[role='tab']"));
      const ldTab = tabBtns.find(b => /linh điền/i.test((b.textContent || "").trim()));
      const isLdActive = !ldTab ||
        ldTab.getAttribute("data-ui") === "tab_active" ||
        ldTab.getAttribute("aria-selected") === "true" ||
        ldTab.classList.contains("dang-chon") ||
        ldTab.classList.contains("dang-mo") ||
        ldTab.classList.contains("active");

      const emb = targetPopupThan.querySelector("#" + LINH_DIEN_MODAL_ID);
      const estateBody = targetPopupThan.querySelector(".estate-body");
      const estateFoot = targetPopupThan.querySelector(".estate-foot");

      if (!isLdActive) {
        if (emb) emb.classList.add(LINH_DIEN_HIDDEN_CLASS);
        for (const el of targetPopupThan.querySelectorAll("[data-tu-nghe-linh-dien-hidden-by-mod]")) {
          el.classList.remove(LINH_DIEN_HIDDEN_CLASS);
          el.removeAttribute("data-tu-nghe-linh-dien-hidden-by-mod");
        }
        return false;
      }

      if (targetPopupThan.classList && typeof targetPopupThan.classList.remove === "function") {
        targetPopupThan.classList.remove(LINH_DIEN_HIDDEN_CLASS);
      }

      const toHide = [
        ...(estateBody ? [estateBody] : []),
        ...(estateFoot ? [estateFoot] : []),
        ...Array.from(targetPopupThan.querySelectorAll("fieldset.dp-chon, .dp-chon, .dp-nang"))
      ];
      for (const ol of toHide) {
        if (ol.closest && ol.closest(".estate-tabs, .hud-chon, .ui-tabs")) continue;
        if (ol.classList && typeof ol.classList.add === "function") {
          ol.classList.add(LINH_DIEN_HIDDEN_CLASS);
          if (typeof ol.setAttribute === "function") ol.setAttribute("data-tu-nghe-linh-dien-hidden-by-mod", "true");
        }
      }

      const mountHost = (estateBody && estateBody.parentNode) || targetPopupThan.querySelector(".ui-modal-body") || targetPopupThan;
      let embeddedContainer = targetPopupThan.querySelector("#" + LINH_DIEN_MODAL_ID);
      const curYear = (state.run && state.run.nam) || 0;
      const uiSt = activeLinhDienUIState || linhDienUIState;
      uiSt.isOpen = true;
      uiSt.slot = viTri;
      uiSt.tt = hostTt;
      activeLinhDienUIState = uiSt;
      activeLinhDienDoc = doc;

      if (!embeddedContainer) {
        embeddedContainer = doc.createElement("div");
        embeddedContainer.id = LINH_DIEN_MODAL_ID;
        embeddedContainer.className = "ld-embedded-container";
        if (estateBody && estateBody.parentNode) {
          estateBody.parentNode.insertBefore(embeddedContainer, estateBody);
        } else {
          mountHost.appendChild(embeddedContainer);
        }
        renderLinhDienBoardSnapshot(doc, state, viTri, uiSt, hostTt, embeddedContainer);
      } else {
        embeddedContainer.classList.remove(LINH_DIEN_HIDDEN_CLASS);
        if (embeddedContainer._renderedSlot !== viTri || embeddedContainer._renderedNam !== curYear) {
          renderLinhDienBoardSnapshot(doc, state, viTri, uiSt, hostTt, embeddedContainer);
        }
      }

      return true;
    }

    // 2. NẾU POPUP CHƯA MỞ, GIỮ TRIGGER TRÊN MÀN HÌNH ĐỘNG PHỦ
    const dongPhuRoot = doc.querySelector(".ui-dong-phu, .dong-phu, .ui-place, .ui-noi-chon, [data-noi-chon]");
    const explicitCandidates = Array.from((dongPhuRoot || doc).querySelectorAll(".linh-dien, .linh-dien-cu, .ui-linh-dien, [data-linh-dien]"));
    if (!dongPhuRoot && explicitCandidates.length === 0) {
      return false;
    }
    const searchRoot = dongPhuRoot || doc;
    const allDivs = Array.from(searchRoot.querySelectorAll("div, section, .panel"));
    const textMatchedCandidates = allDivs.filter(d => {
      if (d.classList && d.classList.contains(LINH_DIEN_HIDDEN_CLASS)) return false;
      if (typeof d.childElementCount === "number" && d.childElementCount > 25) return false;
      const txt = (d.textContent || "").toLowerCase();
      return (txt.includes("linh điền") || txt.includes("linh dien")) &&
             (txt.includes("gieo") || txt.includes("thu hoạch") || txt.includes("thu hoach"));
    });

    const combinedCandidates = Array.from(new Set([...explicitCandidates, ...textMatchedCandidates]));
    const validCandidates = combinedCandidates.filter(el => {
      if (isExcludedFromLinhDienCleanup(el)) return false;
      const txt = el.textContent || "";
      if (UNRELATED_DONG_PHU_SECTIONS_REGEX.test(txt)) return false;
      return true;
    });

    const innermostContainers = validCandidates.filter(c => {
      return !validCandidates.some(other => other !== c && isElementOrDescendantContained(other, c));
    });

    for (const div of innermostContainers) {
      if (div.classList && typeof div.classList.add === "function") {
        div.classList.add(LINH_DIEN_HIDDEN_CLASS);
        if (typeof div.setAttribute === "function") div.setAttribute("data-tu-nghe-linh-dien-hidden-by-mod", "true");
      }
    }

    const buttons = searchRoot.querySelectorAll("button, .btn, .ui-btn");
    for (const b of buttons) {
      if (b.classList && b.classList.contains(LINH_DIEN_HIDDEN_CLASS)) continue;
      if (isExcludedFromLinhDienCleanup(b)) continue;
      const txt = b.textContent ? b.textContent.trim() : "";
      if (UNRELATED_DONG_PHU_SECTIONS_REGEX.test(txt)) continue;
      if (txt === "Gieo" || txt === "Gieo hạt" || txt === "Gieo linh điền" || txt === "Thu hoạch" || txt === "Thu hoạch nhanh") {
        if (b.classList && typeof b.classList.add === "function") {
          b.classList.add(LINH_DIEN_HIDDEN_CLASS);
          if (typeof b.setAttribute === "function") b.setAttribute("data-tu-nghe-linh-dien-hidden-by-mod", "true");
        }
      }
    }

    let triggerBtn = existingTriggers.length > 0 ? existingTriggers[0] : null;
    if (!triggerBtn) {
      triggerBtn = doc.createElement("button");
      triggerBtn.setAttribute("type", "button");
      triggerBtn.setAttribute(LINH_DIEN_TRIGGER_ATTR, "true");
      triggerBtn.className = "btn ui-btn tu-nghe-linh-dien-btn";
      triggerBtn.textContent = triggerText;
      triggerBtn.addEventListener("click", () => {
        openLinhDienModal(viTri, hostTt);
      });

      const mountContainer =
        dongPhuRoot ||
        (innermostContainers[0] && innermostContainers[0].parentNode) ||
        null;

      if (!mountContainer) {
        return false;
      }

      if (innermostContainers[0] && innermostContainers[0].parentNode && innermostContainers[0].parentNode !== mountContainer) {
        innermostContainers[0].parentNode.appendChild(triggerBtn);
      } else if (typeof mountContainer.appendChild === "function") {
        mountContainer.appendChild(triggerBtn);
      }
    } else {
      if (triggerBtn.textContent !== triggerText) {
        triggerBtn.textContent = triggerText;
      }
      if (triggerBtn.classList && typeof triggerBtn.classList.remove === "function") {
        triggerBtn.classList.remove(LINH_DIEN_HIDDEN_CLASS);
      }
    }

    return true;
  }
  // ===== src/ui/material-pins.js =====
// [Giao diện] Highlight các ô/dòng chứa nguyên liệu đã đánh dấu và hỗ trợ Ctrl+Click / Alt+Click để ghim nhanh.
// Cung cấp: MATERIAL_PIN_ATTR, MATERIAL_PIN_ID_ATTR, MATERIAL_PIN_STYLE_ID, ensureMaterialPinStyles, extractItemIdFromSlotElement, syncPinnedMaterialSlots, ensurePinnedMaterialClickHandler
// Phụ thuộc: readyTt (core/runtime-state.js), getReactProps, getReactFiber (ui/react-fiber.js), getPinnedMaterialIds, togglePinnedMaterial (features/material-pins/index.js)

  const MATERIAL_PIN_ATTR = "data-tu-nghe-pinned";
  const MATERIAL_PIN_IMG_ATTR = "data-tu-nghe-pinned-img";
  const MATERIAL_PIN_ID_ATTR = "data-tu-nghe-pinned-id";
  const MATERIAL_PIN_STYLE_ID = "tu-nghe-material-pin-style";
  const MATERIAL_ITEM_PIN_BTN_ID = "tu-nghe-item-pin-btn";
  let materialPinClickBound = false;

  function ensureMaterialPinStyles(doc = typeof document !== "undefined" ? document : null) {
    if (!doc || !doc.head || typeof doc.getElementById !== "function") return;
    if (doc.getElementById(MATERIAL_PIN_STYLE_ID)) return;
    const style = doc.createElement("style");
    style.id = MATERIAL_PIN_STYLE_ID;
    style.textContent = `
      [${MATERIAL_PIN_ATTR}="1"] {
        position: relative !important;
        outline: 2px solid #c62828 !important;
        outline-offset: -2px !important;
        box-shadow: inset 0 0 0 2px #c62828, inset 0 0 0 3px rgba(251, 247, 238, 0.85), 0 0 8px rgba(198, 40, 40, 0.45) !important;
      }
      [${MATERIAL_PIN_ATTR}="badge"] {
        position: relative !important;
      }
      [${MATERIAL_PIN_IMG_ATTR}="1"] {
        outline: 2px solid #c62828 !important;
        outline-offset: -2px !important;
        box-shadow: 0 0 6px rgba(198, 40, 40, 0.4) !important;
      }
      [${MATERIAL_PIN_ATTR}="1"]:not(tr)::after,
      [${MATERIAL_PIN_ATTR}="badge"]:not(tr)::after {
        content: "★";
        position: absolute;
        top: 1px;
        left: 2px;
        font-size: 11px;
        font-weight: 700;
        line-height: 1;
        padding: 1px 3px;
        background: #c62828;
        color: #fbf7ee;
        border: 1px solid rgba(251, 247, 238, 0.85);
        border-radius: 0;
        pointer-events: none;
        z-index: 99;
      }
    `;
    doc.head.appendChild(style);
  }

  function extractItemIdFromPinProps(props) {
    if (!props || typeof props !== "object") return null;
    const objKeys = ["item", "vatPham", "mon", "vat", "vp", "it", "data", "entry", "slot", "node"];
    for (const key of objKeys) {
      const val = props[key];
      if (val && typeof val === "object" && typeof val.id === "string" && val.id) {
        return val.id;
      }
    }
    if (props.offer && typeof props.offer === "object") {
      if (props.offer.item && typeof props.offer.item === "object" && typeof props.offer.item.id === "string" && props.offer.item.id) {
        return props.offer.item.id;
      }
      if (typeof props.offer.itemId === "string" && props.offer.itemId) {
        return props.offer.itemId;
      }
      if (typeof props.offer.id === "string" && props.offer.id.startsWith("item.")) {
        return props.offer.id;
      }
    }
    if (typeof props.itemId === "string" && props.itemId) {
      return props.itemId;
    }
    if (typeof props.id === "string" && props.id.startsWith("item.")) {
      return props.id;
    }
    return null;
  }

  function extractItemIdFromSlotElement(el, maxDepth = 5) {
    if (!el) return null;
    if (typeof el.getAttribute === "function") {
      const attrId = el.getAttribute("data-item-id");
      if (attrId) return attrId;
    }

    const directProps = getReactProps(el);
    const directId = extractItemIdFromPinProps(directProps);
    if (directId) return directId;

    const fiber = getReactFiber(el);
    for (const rootFiber of [fiber, fiber && fiber.alternate]) {
      let cur = rootFiber;
      for (let depth = 0; cur && depth <= maxDepth; depth++, cur = cur.return) {
        const found = extractItemIdFromPinProps(cur.memoizedProps);
        if (found) return found;
      }
    }
    return null;
  }

  function buildPinnedNameToIdMap(itemsRepo, pinnedIds) {
    const map = new Map();
    if (!itemsRepo || !Array.isArray(pinnedIds) || pinnedIds.length === 0) return map;
    for (const id of pinnedIds) {
      const it = typeof itemsRepo.get === "function"
        ? itemsRepo.get(id)
        : (itemsRepo && typeof itemsRepo === "object" ? itemsRepo[id] : null);
      if (it && it.ten) {
        const name = String(it.ten).trim();
        if (name && !map.has(name)) {
          map.set(name, id);
        }
      }
    }
    return map;
  }

  function matchPinnedIdByElementTextOrImg(el, pinnedNameMap) {
    if (!el || !pinnedNameMap || pinnedNameMap.size === 0) return null;
    if (el.tagName === "IMG") {
      const alt = typeof el.getAttribute === "function" ? (el.getAttribute("alt") || el.getAttribute("title") || "") : (el.alt || el.title || "");
      const cleanAlt = String(alt).trim();
      if (cleanAlt && pinnedNameMap.has(cleanAlt)) {
        return pinnedNameMap.get(cleanAlt);
      }
      return null;
    }
    if (typeof el.querySelector === "function") {
      const img = el.querySelector("img.vat-anh, img[alt]");
      if (img) {
        const alt = typeof img.getAttribute === "function" ? (img.getAttribute("alt") || img.getAttribute("title") || "") : (img.alt || img.title || "");
        const cleanAlt = String(alt).trim();
        if (cleanAlt && pinnedNameMap.has(cleanAlt)) {
          return pinnedNameMap.get(cleanAlt);
        }
      }
    }
    const rawText = el.textContent ? String(el.textContent).trim() : "";
    if (rawText && rawText.length <= 64) {
      if (pinnedNameMap.has(rawText)) return pinnedNameMap.get(rawText);
      const firstLine = rawText.split(/\r?\n/)[0].trim();
      if (firstLine && pinnedNameMap.has(firstLine)) return pinnedNameMap.get(firstLine);
      for (const [name, id] of pinnedNameMap.entries()) {
        if (rawText === name || rawText.startsWith(`${name} `) || rawText.startsWith(`${name}×`) || rawText.startsWith(`${name} (`)) {
          return id;
        }
      }
    }
    return null;
  }

  function isPriceOrCurrencyImg(img) {
    if (!img) return false;
    if (typeof img.closest === "function" && img.closest(".ui-price, .linh-thach, [class*='price']")) {
      return true;
    }
    const src = typeof img.getAttribute === "function" ? (img.getAttribute("src") || "") : (img.src || "");
    if (src && /linh_thach/i.test(src)) return true;
    const alt = typeof img.getAttribute === "function" ? (img.getAttribute("alt") || "") : (img.alt || "");
    if (alt && /^linh\s*thạch$/i.test(String(alt).trim())) return true;
    return false;
  }

  function hasVatAnhDescendant(el) {
    if (!el) return false;
    if (el.tagName === "IMG") return !isPriceOrCurrencyImg(el);
    if (typeof el.querySelectorAll === "function") {
      const imgs = el.querySelectorAll("img.vat-anh, img[alt]");
      for (const img of imgs) {
        if (!isPriceOrCurrencyImg(img)) return true;
      }
      return false;
    }
    if (typeof el.querySelector === "function") {
      const img = el.querySelector("img.vat-anh, img[alt]");
      return Boolean(img && !isPriceOrCurrencyImg(img));
    }
    return false;
  }

  function isDetailPanelImageBox(el) {
    if (!el || el.tagName === "BUTTON") return false;
    const parent = el.parentElement;
    if (!parent) return false;
    const txt = parent.textContent ? String(parent.textContent) : "";
    if (/Dùng trong:|Dùng vật|Tiệm còn|Trong túi:/i.test(txt)) {
      return true;
    }
    return false;
  }

  function isSlotHostCandidate(el) {
    if (!el) return false;
    if (typeof el.hasAttribute === "function" && el.hasAttribute("data-item-id")) return true;
    if (typeof el.closest === "function" && el.closest(".ui-item-option")) return true;
    if (el.tagName === "TR") return true;
    if (hasVatAnhDescendant(el)) {
      if (el.tagName === "BUTTON" || (typeof el.getAttribute === "function" && el.getAttribute("role") === "button")) {
        return true;
      }
      if (isDetailPanelImageBox(el)) return false;
      const parent = el.parentElement;
      if (parent && parent.children && parent.children.length >= 2) {
        return true;
      }
    }
    return false;
  }

  function shouldIgnorePinElement(el) {
    if (!el || el.tagName === "BODY" || el.tagName === "HTML") return true;
    if (el.id === "tu-nghe-material-recipes-modal" || el.id === "tu-nghe-linh-dien-modal" || el.id === MATERIAL_ITEM_PIN_BTN_ID) return true;
    if (typeof el.closest === "function") {
      if (el.closest("#tu-nghe-material-recipes-modal, #tu-nghe-linh-dien-modal, .ui-hover-tip, .ui-tip-pop, [role='tooltip'], .tu-nghe-interactive-tip, .ui-side-popover-scroll, .ui-popover, .ui-card, .ui-price, .linh-thach")) {
        return true;
      }
      if (el.closest(".ui-popup") && !el.closest(".ui-item-option")) {
        return true;
      }
    }
    if (!isSlotHostCandidate(el)) {
      return true;
    }
    if (typeof el.getBoundingClientRect === "function") {
      const rect = el.getBoundingClientRect();
      if (rect && rect.width > 420 && rect.height > 200) {
        return true;
      }
    }
    return false;
  }

  function resolvePinVisualTarget(el) {
    if (!el || el.tagName === "TR") return { target: el, badgeOnly: false, img: null };
    if (typeof el.querySelector === "function" && typeof el.getBoundingClientRect === "function") {
      const rect = el.getBoundingClientRect();
      const img = el.querySelector("img.vat-anh, img[alt]");
      const imgRect = img && typeof img.getBoundingClientRect === "function" ? img.getBoundingClientRect() : null;
      const isTallerThanSquare = rect && rect.width > 0 && (
        rect.height > rect.width + 4 ||
        (imgRect && imgRect.height > 0 && rect.height > imgRect.height + 10)
      );
      if (isTallerThanSquare && img) {
        const box = img.parentElement;
        if (box && box !== el && (typeof el.contains !== "function" || el.contains(box)) && typeof box.getBoundingClientRect === "function") {
          const bRect = box.getBoundingClientRect();
          const boxIsTight = bRect && bRect.width >= 24 && bRect.height >= 24 &&
            bRect.height <= bRect.width + 4 &&
            (!imgRect || imgRect.height <= 0 || bRect.height <= imgRect.height + 8);
          if (boxIsTight) {
            return { target: box, badgeOnly: false, img: null };
          }
        }
        return { target: el, badgeOnly: true, img };
      }
    }
    return { target: el, badgeOnly: false, img: null };
  }

  function clearPinnedMark(el) {
    if (!el || typeof el.removeAttribute !== "function") return;
    el.removeAttribute(MATERIAL_PIN_ATTR);
    el.removeAttribute(MATERIAL_PIN_ID_ATTR);
    el.removeAttribute(MATERIAL_PIN_IMG_ATTR);
  }

  function syncPinnedMaterialSlots(doc = typeof document !== "undefined" ? document : null, tt = null) {
    if (!doc || typeof doc.querySelectorAll !== "function") return;
    const hostTt = tt || readyTt || (typeof window !== "undefined" ? window.tuTien : null);
    const state = hostTt && typeof hostTt.state === "function" ? hostTt.state() : null;
    const nhanVat = state && state.run && state.run.nhanVat;
    const pinnedIds = getPinnedMaterialIds(nhanVat);
    const pinnedSet = new Set(pinnedIds);

    syncItemPinButton(doc, hostTt, nhanVat);

    if (pinnedSet.size === 0) {
      const existing = doc.querySelectorAll(`[${MATERIAL_PIN_ATTR}], [${MATERIAL_PIN_IMG_ATTR}]`);
      for (const el of existing) {
        clearPinnedMark(el);
      }
      return;
    }

    ensureMaterialPinStyles(doc);
    const itemsRepo = hostTt && hostTt.content && hostTt.content.items;
    const pinnedNameMap = buildPinnedNameToIdMap(itemsRepo, pinnedIds);

    const slotSelector = [
      "[data-item-id]",
      ".ui-item-option",
      ".ui-tip-wrap",
      "button",
      "[role='button']",
      "li",
      "tr",
      "[class*='slot']",
      "[class*='tui']",
      "[class*='ke-hang']",
      "[class*='vat-pham']",
      "[class*='item']",
      "[class*='o-vat']",
      "[class*='vat-o']"
    ].join(", ");

    const candidates = [...doc.querySelectorAll(slotSelector)];
    const vatImgs = doc.querySelectorAll("img.vat-anh, img[alt]");
    for (const img of vatImgs) {
      if (!img || isPriceOrCurrencyImg(img)) continue;
      const host = (typeof img.closest === "function" &&
        img.closest("button, [role='button'], .ui-item-option, [data-item-id], [class*='slot'], [class*='tui'], [class*='item'], [class*='vat-pham']")) ||
        img.parentElement;
      if (host && !shouldIgnorePinElement(host) && !candidates.includes(host)) {
        candidates.push(host);
      }
    }

    const markedSet = new Set();

    for (const el of candidates) {
      if (shouldIgnorePinElement(el)) {
        if (typeof el.hasAttribute === "function" && el.hasAttribute(MATERIAL_PIN_ATTR)) {
          clearPinnedMark(el);
        }
        continue;
      }

      let itemId = extractItemIdFromSlotElement(el, 5);
      if ((!itemId || !pinnedSet.has(itemId)) && pinnedNameMap.size > 0) {
        const byName = matchPinnedIdByElementTextOrImg(el, pinnedNameMap);
        if (byName) itemId = byName;
      }

      if (!itemId || !pinnedSet.has(itemId)) {
        if (typeof el.hasAttribute === "function" && el.hasAttribute(MATERIAL_PIN_ATTR)) {
          clearPinnedMark(el);
        }
        continue;
      }

      const visual = resolvePinVisualTarget(el);
      const targetEl = visual.target;
      const parentPinned = targetEl.parentElement && typeof targetEl.parentElement.closest === "function"
        ? targetEl.parentElement.closest(`[${MATERIAL_PIN_ATTR}]`)
        : null;
      if (parentPinned && parentPinned.getAttribute(MATERIAL_PIN_ID_ATTR) === itemId) {
        clearPinnedMark(targetEl);
        continue;
      }

      if (targetEl !== el && typeof el.hasAttribute === "function" && el.hasAttribute(MATERIAL_PIN_ATTR)) {
        clearPinnedMark(el);
      }
      targetEl.setAttribute(MATERIAL_PIN_ATTR, visual.badgeOnly ? "badge" : "1");
      targetEl.setAttribute(MATERIAL_PIN_ID_ATTR, itemId);
      markedSet.add(targetEl);
      if (visual.img && typeof visual.img.setAttribute === "function") {
        visual.img.setAttribute(MATERIAL_PIN_IMG_ATTR, "1");
        markedSet.add(visual.img);
      }
    }

    const oldMarked = doc.querySelectorAll(`[${MATERIAL_PIN_ATTR}], [${MATERIAL_PIN_IMG_ATTR}]`);
    for (const el of oldMarked) {
      if (!markedSet.has(el)) {
        clearPinnedMark(el);
      }
    }
  }

  function resolveSlotItemIdFromTarget(target) {
    let cur = target;
    for (let depth = 0; cur && depth < 6; depth++, cur = cur.parentElement) {
      if (shouldIgnorePinElement(cur)) return null;
      const itemId = extractItemIdFromSlotElement(cur);
      if (itemId) return itemId;
    }
    return null;
  }

  function ensurePinnedMaterialClickHandler(doc = typeof document !== "undefined" ? document : null, tt = null) {
    if (materialPinClickBound || !doc || typeof doc.addEventListener !== "function") return;
    materialPinClickBound = true;
    doc.addEventListener("click", ev => {
      if (!ev || (!ev.ctrlKey && !ev.altKey)) return;
      const itemId = resolveSlotItemIdFromTarget(ev.target);
      if (!itemId) return;
      const hostTt = tt || readyTt || (typeof window !== "undefined" ? window.tuTien : null);
      if (!hostTt) return;
      togglePinnedMaterial(hostTt, itemId);
      syncPinnedMaterialSlots(doc, hostTt);
      if (typeof ev.preventDefault === "function") ev.preventDefault();
      if (typeof ev.stopPropagation === "function") ev.stopPropagation();
    }, true);
  }

  function resolveItemIdFromInfoCard(card, itemsRepo) {
    if (!card) return null;

    // 1. Thử lấy từ React props/fiber trên card hoặc phần tử con gắn tip bí phương
    const directId = extractItemIdFromSlotElement(card);
    if (directId) return directId;

    if (typeof card.querySelector === "function") {
      const tipChild = card.querySelector("[data-tu-nghe-material-id]");
      if (tipChild) {
        const attrId = tipChild.getAttribute("data-tu-nghe-material-id");
        if (attrId) return attrId;
      }
      const titleNode = card.querySelector("h1, h2, h3, h4, .ten, [class*='ten'], [class*='title']");
      if (titleNode) {
        const titleId = extractItemIdFromSlotElement(titleNode);
        if (titleId) return titleId;
      }
    }

    // 2. Fallback: dò theo tên vật phẩm trên tiêu đề thẻ
    if (!itemsRepo || typeof card.querySelectorAll !== "function") return null;
    const titleEls = card.querySelectorAll("h1, h2, h3, h4, strong, b, .ten, [class*='ten'], [class*='title']");
    const titleTexts = [];
    for (const el of titleEls) {
      const t = el && el.textContent ? el.textContent.trim() : "";
      if (t) titleTexts.push(t);
    }
    if (titleTexts.length === 0) return null;

    const itemsList = typeof itemsRepo.values === "function"
      ? [...itemsRepo.values()]
      : Array.isArray(itemsRepo)
        ? itemsRepo
        : typeof itemsRepo === "object"
          ? Object.values(itemsRepo)
          : [];

    const materialKinds = new Set(["linh_duoc", "yeu_tai", "nguyen_lieu"]);
    for (const t of titleTexts) {
      for (const it of itemsList) {
        if (!it || !it.id || !it.ten || String(it.id).endsWith("_tinh_pham")) continue;
        if (!materialKinds.has(it.loai)) continue;
        if (String(it.ten).trim() === t) {
          return it.id;
        }
      }
    }
    return null;
  }

  function removeItemPinButton(doc) {
    if (!doc || typeof doc.getElementById !== "function") return;
    const existing = doc.getElementById(MATERIAL_ITEM_PIN_BTN_ID);
    if (existing && typeof existing.remove === "function") {
      existing.remove();
    }
  }

  function syncItemPinButton(doc = typeof document !== "undefined" ? document : null, tt = null, nhanVat = null) {
    if (!doc || !doc.body || typeof doc.querySelectorAll !== "function") return;
    const hostTt = tt || readyTt || (typeof window !== "undefined" ? window.tuTien : null);
    const itemsRepo = hostTt && hostTt.content && hostTt.content.items;
    const curNv = nhanVat || (hostTt && typeof hostTt.state === "function" && hostTt.state() && hostTt.state().run && hostTt.state().run.nhanVat);

    const cards = doc.querySelectorAll(".ui-side-popover-scroll, .ui-popup:not(.ui-help-pop), .ui-popover, .ui-card, [role='dialog']");
    let matchedCard = null;
    let matchedRect = null;
    let matchedItemId = null;

    for (const card of cards) {
      if (!card || card.id === "tu-nghe-material-recipes-modal" || card.id === "tu-nghe-linh-dien-modal") continue;
      if (typeof card.closest === "function" && card.closest("#tu-nghe-material-recipes-modal, #tu-nghe-linh-dien-modal, .tu-nghe-vyl-modal")) continue;
      if (typeof card.getBoundingClientRect !== "function") continue;
      const rect = card.getBoundingClientRect();
      if (!rect || rect.width < 150 || rect.width > 500 || rect.height < 60) continue;

      const foundId = resolveItemIdFromInfoCard(card, itemsRepo);
      if (foundId) {
        matchedCard = card;
        matchedRect = rect;
        matchedItemId = foundId;
      }
    }

    if (!matchedCard || !matchedItemId || !matchedRect) {
      removeItemPinButton(doc);
      return;
    }

    let btn = typeof doc.getElementById === "function" ? doc.getElementById(MATERIAL_ITEM_PIN_BTN_ID) : null;
    if (!btn) {
      btn = doc.createElement("button");
      btn.id = MATERIAL_ITEM_PIN_BTN_ID;
      btn.type = "button";
      btn.style.position = "fixed";
      btn.style.zIndex = "2147483646";
      btn.style.borderRadius = "0";
      btn.style.cursor = "pointer";
      btn.style.fontFamily = "inherit";
      btn.style.fontSize = "12px";
      btn.style.fontWeight = "600";
      btn.style.lineHeight = "1";
      btn.style.padding = "4px 8px";
      btn.style.whiteSpace = "nowrap";
      btn.style.boxShadow = "0 2px 6px rgba(43, 30, 18, 0.2)";
      if (typeof btn.style.setProperty === "function") {
        btn.style.setProperty("pointer-events", "auto", "important");
      } else {
        btn.style.pointerEvents = "auto";
      }
      btn.addEventListener("click", ev => {
        if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
        const targetId = btn.getAttribute("data-item-id");
        if (!targetId) return;
        const activeTt = readyTt || (typeof window !== "undefined" ? window.tuTien : null) || hostTt;
        if (!activeTt) return;
        togglePinnedMaterial(activeTt, targetId);
        syncPinnedMaterialSlots(doc, activeTt);
      });
      doc.body.appendChild(btn);
    }

    btn.setAttribute("data-item-id", matchedItemId);
    const pinned = isMaterialPinned(curNv, matchedItemId);
    btn.textContent = pinned ? "★ Đã ghim" : "☆ Ghim";
    btn.setAttribute("aria-pressed", pinned ? "true" : "false");
    if (pinned) {
      btn.style.background = "var(--chu-do, #991b1b)";
      btn.style.border = "1px solid var(--chu-do, #991b1b)";
      btn.style.color = "var(--giay, #fbf7ee)";
    } else {
      btn.style.background = "var(--giay, #fbf7ee)";
      btn.style.border = "1px solid rgba(43, 43, 43, 0.45)";
      btn.style.color = "var(--muc, #2b2b2b)";
    }

    const vw = (typeof window !== "undefined" && window.innerWidth) ? window.innerWidth : 0;
    const vh = (typeof window !== "undefined" && window.innerHeight) ? window.innerHeight : 0;
    const btnW = btn.offsetWidth || 86;
    const top = matchedRect.top >= 30
      ? matchedRect.top - 26
      : (vh > 0 ? Math.min(vh - 30, matchedRect.bottom + 4) : matchedRect.bottom + 4);
    const rawLeft = matchedRect.right - btnW;
    const left = vw > 0
      ? Math.max(8, Math.min(vw - btnW - 8, rawLeft))
      : Math.max(8, rawLeft);

    btn.style.top = `${Math.round(top)}px`;
    btn.style.left = `${Math.round(left)}px`;
  }
  // ===== src/ui/hold-repeat.js =====
// [Giao diện] Hỗ trợ nhấn giữ tăng tốc (từ từ -> nhanh dần -> rất nhanh) cho nút +/- số lượng và Shift + giữ ô vật phẩm trong Shop.
// Cung cấp: HOLD_INITIAL_DELAY_MS, computeHoldRepeatStep, isQuantityStepButton, isShopShiftHoldSlot, ensureHoldRepeatHandlers
// Phụ thuộc: (không có)

  const HOLD_INITIAL_DELAY_MS = 350;
  let holdRepeatBound = false;
  let activeHoldSession = null;
  let shiftKeyPressed = false;

  function computeHoldRepeatStep(elapsedMs) {
    const elapsed = Math.max(0, Number(elapsedMs) || 0);
    if (elapsed < 1100) {
      return { delayMs: 150, repeatCount: 1 };
    }
    if (elapsed < 2200) {
      return { delayMs: 80, repeatCount: 1 };
    }
    if (elapsed < 3500) {
      return { delayMs: 45, repeatCount: 2 };
    }
    return { delayMs: 35, repeatCount: 5 };
  }

  function isQuantityStepButton(el) {
    if (!el || el.tagName !== "BUTTON") return false;
    if (el.disabled || (typeof el.getAttribute === "function" && el.getAttribute("aria-disabled") === "true")) {
      return false;
    }
    const text = el.textContent ? String(el.textContent).trim() : "";
    if (text !== "+" && text !== "-" && text !== "−") return false;

    const parent = el.parentElement;
    if (!parent || typeof parent.querySelectorAll !== "function") return true;
    const siblingBtns = parent.querySelectorAll("button");
    for (const b of siblingBtns) {
      if (b === el) continue;
      const t = b && b.textContent ? String(b.textContent).trim() : "";
      if (t === "+" || t === "-" || t === "−" || t === "Min" || t === "Tối đa") {
        return true;
      }
    }
    return false;
  }

  function isShopShiftHoldSlot(el) {
    if (!el || typeof el.closest !== "function" || !el.closest(".ui-modal.ui-trade")) {
      return false;
    }
    if (el.disabled || (typeof el.getAttribute === "function" && el.getAttribute("aria-disabled") === "true")) {
      return false;
    }
    const isClickable =
      el.tagName === "BUTTON" ||
      (typeof el.getAttribute === "function" && el.getAttribute("role") === "button") ||
      (typeof getReactProps === "function" && getReactProps(el) && typeof getReactProps(el).onClick === "function");
    if (!isClickable) return false;
    if (typeof el.querySelector === "function") {
      const imgs = el.querySelectorAll ? el.querySelectorAll("img.vat-anh, img[alt]") : [el.querySelector("img.vat-anh, img[alt]")];
      for (const img of imgs) {
        if (!img) continue;
        if (typeof img.closest === "function" && img.closest(".ui-price, .linh-thach")) continue;
        return true;
      }
    }
    return false;
  }

  function resolveShopShiftHoldTarget(target) {
    let cur = target;
    for (let depth = 0; cur && depth < 6; depth++, cur = cur.parentElement) {
      if (isShopShiftHoldSlot(cur)) return cur;
    }
    return null;
  }

  function stopActiveHoldSession() {
    if (!activeHoldSession) return;
    if (activeHoldSession.timerId !== null) {
      clearTimeout(activeHoldSession.timerId);
      activeHoldSession.timerId = null;
    }
    activeHoldSession.cancelled = true;
    activeHoldSession = null;
  }

  function dispatchHoldClick(target, useShift) {
    if (!target || target.disabled) return;
    if (useShift && typeof MouseEvent === "function" && typeof target.dispatchEvent === "function") {
      target.dispatchEvent(new MouseEvent("click", {
        bubbles: true,
        cancelable: true,
        shiftKey: true,
        view: typeof window !== "undefined" ? window : undefined
      }));
      return;
    }
    if (typeof target.click === "function") {
      target.click();
    }
  }

  function startHoldRepeatSession(btn, requireShift) {
    stopActiveHoldSession();
    const session = {
      btn,
      requireShift: Boolean(requireShift),
      startAt: Date.now(),
      timerId: null,
      cancelled: false
    };
    activeHoldSession = session;

    const runStep = () => {
      if (session.cancelled || activeHoldSession !== session) return;
      if (!session.btn || session.btn.isConnected === false || session.btn.disabled) {
        stopActiveHoldSession();
        return;
      }
      if (session.requireShift && !shiftKeyPressed) {
        stopActiveHoldSession();
        return;
      }

      const elapsed = Date.now() - session.startAt;
      const { delayMs, repeatCount } = computeHoldRepeatStep(elapsed);
      const count = session.requireShift ? Math.min(3, repeatCount) : repeatCount;

      for (let i = 0; i < count; i++) {
        if (session.cancelled || !session.btn || session.btn.isConnected === false || session.btn.disabled) {
          stopActiveHoldSession();
          return;
        }
        dispatchHoldClick(session.btn, session.requireShift);
      }

      session.timerId = setTimeout(runStep, delayMs);
    };

    session.timerId = setTimeout(runStep, HOLD_INITIAL_DELAY_MS);
  }

  function ensureHoldRepeatHandlers(doc = typeof document !== "undefined" ? document : null) {
    if (holdRepeatBound || !doc || typeof doc.addEventListener !== "function") return;
    holdRepeatBound = true;

    doc.addEventListener("keydown", ev => {
      if (ev && ev.key === "Shift") shiftKeyPressed = true;
    }, true);

    doc.addEventListener("keyup", ev => {
      if (ev && ev.key === "Shift") {
        shiftKeyPressed = false;
        if (activeHoldSession && activeHoldSession.requireShift) {
          stopActiveHoldSession();
        }
      }
    }, true);

    doc.addEventListener("pointerdown", ev => {
      if (!ev || (typeof ev.button === "number" && ev.button !== 0)) return;
      if (ev.shiftKey) shiftKeyPressed = true;
      const target = ev.target;
      if (!target) return;

      const btn = typeof target.closest === "function" ? target.closest("button") : null;
      if (btn && isQuantityStepButton(btn)) {
        startHoldRepeatSession(btn, false);
        return;
      }
      if (ev.shiftKey) {
        const shopSlot = resolveShopShiftHoldTarget(target);
        if (shopSlot) {
          startHoldRepeatSession(shopSlot, true);
        }
      }
    }, true);

    doc.addEventListener("pointerup", stopActiveHoldSession, true);
    doc.addEventListener("pointercancel", stopActiveHoldSession, true);

    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("blur", () => {
        shiftKeyPressed = false;
        stopActiveHoldSession();
      });
    }
  }
  // ===== src/ui/material-recipes-tip.js =====
// [Giao diện] Gắn popup danh sách bí phương cụ thể vào dòng "Dùng trong: ..." của mô tả nguyên liệu.
// Cung cấp: resolveMaterialIdFromTipElement, openMaterialRecipesModal, closeMaterialRecipesModal, syncMaterialRecipeTips
// Phụ thuộc: readyTt (core/runtime-state.js), getReactFiber, getReactProps (ui/react-fiber.js), replaceNativeMaterialRecipeTipHint (ui/hover-tip.js), MATERIAL_RECIPE_MAX_DISPLAY, MATERIAL_RECIPE_PROF_LABELS, MATERIAL_RECIPE_PROF_SHORT, MATERIAL_RECIPE_GRADE_NAMES, getMaterialRecipesSummary, formatMaterialRecipesTooltip, formatRecipePreviewText (features/material-recipes/index.js)

  const MATERIAL_RECIPES_MODAL_ID = "tu-nghe-material-recipes-modal";
  const MATERIAL_RECIPES_STYLE_ID = "tu-nghe-material-recipes-style";
  let materialRecipesEscBound = false;
  let materialRecipesOutsideBound = false;
  let activeMaterialAnchorEl = null;

  function ensureMaterialRecipesStyles() {
    if (typeof document === "undefined" || !document.head) return;
    if (document.getElementById(MATERIAL_RECIPES_STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = MATERIAL_RECIPES_STYLE_ID;
    style.textContent = `
      .tu-nghe-recipe-wheel::-webkit-scrollbar { display: none; }
      .tu-nghe-recipe-wheel { scrollbar-width: none; -ms-overflow-style: none; }
    `;
    document.head.appendChild(style);
  }

  function extractItemIdFromProps(props) {
    if (!props || typeof props !== "object") return null;
    if (props.item && typeof props.item === "object" && typeof props.item.id === "string") {
      return props.item.id;
    }
    if (props.vatPham && typeof props.vatPham === "object" && typeof props.vatPham.id === "string") {
      return props.vatPham.id;
    }
    if (typeof props.itemId === "string" && props.itemId) {
      return props.itemId;
    }
    if (typeof props.id === "string" && props.id.startsWith("item.")) {
      return props.id;
    }
    return null;
  }

  function resolveMaterialIdFromTipElement(tipEl, itemsRepo) {
    if (!tipEl) return null;

    // 1. Thử đọc trực tiếp từ React props / fiber
    const directProps = getReactProps(tipEl);
    const directId = extractItemIdFromProps(directProps);
    if (directId) return directId;

    const fiber = getReactFiber(tipEl);
    for (const rootFiber of [fiber, fiber && fiber.alternate]) {
      let cur = rootFiber;
      for (let depth = 0; cur && depth < 15; depth++, cur = cur.return) {
        const found = extractItemIdFromProps(cur.memoizedProps);
        if (found) return found;
      }
    }

    // 2. Fallback: dò tên nguyên liệu trong thẻ/popup chứa dòng "Dùng trong:"
    if (!itemsRepo) return null;
    const card = (typeof tipEl.closest === "function" &&
      tipEl.closest(".ui-side-popover-scroll, .ui-popup, .ui-popover, .ui-card, [role='dialog']")) ||
      tipEl.parentElement;
    if (!card) return null;

    const candidateTexts = [];
    if (typeof card.querySelectorAll === "function") {
      const titleEls = card.querySelectorAll("h1, h2, h3, h4, strong, b, .ten, [class*='ten'], [class*='title']");
      for (const el of titleEls) {
        const t = el && el.textContent ? el.textContent.trim() : "";
        if (t) candidateTexts.push(t);
      }
    }
    const cardLines = String(card.textContent || "")
      .split(/\r?\n/)
      .map(s => s.trim())
      .filter(Boolean);
    for (const line of cardLines) {
      candidateTexts.push(line);
    }

    const itemsList = typeof itemsRepo.values === "function"
      ? [...itemsRepo.values()]
      : Array.isArray(itemsRepo)
        ? itemsRepo
        : typeof itemsRepo === "object"
          ? Object.values(itemsRepo)
          : [];

    const materialKinds = new Set(["linh_duoc", "yeu_tai", "nguyen_lieu"]);
    let bestMatch = null;
    let bestScore = -1;

    for (const it of itemsList) {
      if (!it || !it.id || !it.ten || String(it.id).endsWith("_tinh_pham")) continue;
      if (!materialKinds.has(it.loai)) continue;
      const name = String(it.ten).trim();
      if (!name) continue;

      for (let i = 0; i < candidateTexts.length; i++) {
        const text = candidateTexts[i];
        if (text === name) {
          const score = 1000 + name.length - i;
          if (score > bestScore) {
            bestScore = score;
            bestMatch = it.id;
          }
          break;
        }
        if (text.includes(name)) {
          const score = name.length - i;
          if (score > bestScore) {
            bestScore = score;
            bestMatch = it.id;
          }
        }
      }
    }

    return bestMatch;
  }

  function closeMaterialRecipesModal() {
    activeMaterialAnchorEl = null;
    if (typeof document === "undefined") return;
    const existing = document.getElementById(MATERIAL_RECIPES_MODAL_ID);
    if (existing) existing.remove();
  }

  function ensureMaterialRecipesGlobalHandlers() {
    if (typeof document === "undefined" || typeof document.addEventListener !== "function") return;
    if (!materialRecipesEscBound) {
      materialRecipesEscBound = true;
      document.addEventListener("keydown", ev => {
        if (ev && ev.key === "Escape") {
          closeMaterialRecipesModal();
        }
      }, true);
    }
    if (!materialRecipesOutsideBound) {
      materialRecipesOutsideBound = true;
      document.addEventListener("pointerdown", ev => {
        const modal = document.getElementById(MATERIAL_RECIPES_MODAL_ID);
        if (!modal) return;
        const target = ev && ev.target;
        if (target && (modal === target || (typeof modal.contains === "function" && modal.contains(target)))) {
          return;
        }
        if (target && activeMaterialAnchorEl && (activeMaterialAnchorEl === target || (typeof activeMaterialAnchorEl.contains === "function" && activeMaterialAnchorEl.contains(target)))) {
          return;
        }
        closeMaterialRecipesModal();
      }, true);
    }
  }

  function positionFloatingMaterialPopup(box, anchorEl) {
    if (!box) return;
    const vw = typeof window !== "undefined" && window.innerWidth ? window.innerWidth : 0;
    const vh = typeof window !== "undefined" && window.innerHeight ? window.innerHeight : 0;

    if (!anchorEl || typeof anchorEl.getBoundingClientRect !== "function" || (vw > 0 && vw < 640)) {
      box.style.left = "50%";
      box.style.top = "50%";
      box.style.transform = "translate(-50%, -50%)";
      return;
    }

    box.style.transform = "";
    const rect = anchorEl.getBoundingClientRect();
    const boxRect = box.getBoundingClientRect();
    let left = rect.right + 12;
    let top = rect.top - 8;

    if (vw > 0 && left + boxRect.width > vw - 10) {
      const leftAlt = rect.left - boxRect.width - 12;
      if (leftAlt >= 10) {
        left = leftAlt;
      } else {
        left = Math.max(10, vw - boxRect.width - 10);
        top = rect.bottom + 8;
      }
    }
    if (vh > 0 && top + boxRect.height > vh - 10) {
      top = Math.max(10, vh - boxRect.height - 10);
    }
    box.style.left = `${Math.max(10, left)}px`;
    box.style.top = `${Math.max(10, top)}px`;
  }

  function openMaterialRecipesModal(itemId, tt, anchorEl = null) {
    if (typeof document === "undefined" || !document.body || !itemId) return;
    const hostTt = tt || readyTt || (typeof window !== "undefined" ? window.tuTien : null);
    const dpRepo = hostTt && hostTt.content && hostTt.content.donPhuong;
    const itemsRepo = hostTt && hostTt.content && hostTt.content.items;
    const state = hostTt && typeof hostTt.state === "function" ? hostTt.state() : null;
    const nhanVat = state && state.run && state.run.nhanVat;
    if (!dpRepo || !itemsRepo) return;

    closeMaterialRecipesModal();
    ensureMaterialRecipesStyles();
    ensureMaterialRecipesGlobalHandlers();
    activeMaterialAnchorEl = anchorEl || null;

    const summary = getMaterialRecipesSummary(itemId, dpRepo, itemsRepo, nhanVat);
    const itemName = (summary.item && summary.item.ten) || itemId;
    const order = ["luyen_dan", "che_phu", "luyen_bao", "tran_phap"];
    const profParts = [];
    for (const ngheId of order) {
      const n = Number(summary.byProfession && summary.byProfession[ngheId]) || 0;
      if (n > 0) profParts.push(`${n} ${MATERIAL_RECIPE_PROF_SHORT[ngheId] || ngheId}`);
    }

    const box = document.createElement("div");
    box.id = MATERIAL_RECIPES_MODAL_ID;
    box.setAttribute("role", "dialog");
    box.style.position = "fixed";
    box.style.zIndex = "2147483647";
    box.style.width = "min(420px, calc(100vw - 20px))";
    box.style.maxHeight = "min(78vh, 540px)";
    box.style.overflowY = "auto";
    box.style.background = "var(--giay, #fbf7ee)";
    box.style.color = "var(--muc, #2b2b2b)";
    box.style.border = "1px solid rgba(43, 43, 43, 0.45)";
    box.style.borderRadius = "0";
    box.style.padding = "10px 12px";
    box.style.boxShadow = "0 4px 16px rgba(43, 30, 18, 0.22)";
    box.style.fontFamily = "inherit";
    box.style.fontSize = "13px";
    box.style.lineHeight = "1.45";
    box.style.boxSizing = "border-box";
    if (typeof box.style.setProperty === "function") {
      box.style.setProperty("pointer-events", "auto", "important");
    } else {
      box.style.pointerEvents = "auto";
    }

    // Header
    const headerRow = document.createElement("div");
    headerRow.style.display = "flex";
    headerRow.style.justifyContent = "space-between";
    headerRow.style.alignItems = "flex-start";
    headerRow.style.gap = "10px";
    headerRow.style.marginBottom = "7px";
    headerRow.style.paddingBottom = "6px";
    headerRow.style.borderBottom = "1px solid rgba(43, 43, 43, 0.16)";

    const title = document.createElement("div");
    title.style.fontWeight = "700";
    title.style.fontSize = "13.5px";
    title.style.color = "var(--chu-do, #991b1b)";
    title.textContent = summary.total > 0
      ? `Bí phương dùng ${itemName} (${profParts.join(" · ")})`
      : `Bí phương dùng ${itemName}`;
    headerRow.appendChild(title);

    const headerActions = document.createElement("div");
    headerActions.style.display = "flex";
    headerActions.style.alignItems = "center";
    headerActions.style.gap = "6px";
    headerActions.style.flexShrink = "0";

    const getCurNhanVat = () => {
      const st = hostTt && typeof hostTt.state === "function" ? hostTt.state() : null;
      return (st && st.run && st.run.nhanVat) || nhanVat;
    };

    const pinBtn = document.createElement("button");
    pinBtn.type = "button";
    pinBtn.style.borderRadius = "0";
    pinBtn.style.cursor = "pointer";
    pinBtn.style.fontWeight = "600";
    pinBtn.style.fontSize = "12px";
    pinBtn.style.lineHeight = "1";
    pinBtn.style.padding = "4px 7px";
    pinBtn.style.whiteSpace = "nowrap";

    const refreshPinBtn = () => {
      const pinned = isMaterialPinned(getCurNhanVat(), itemId);
      pinBtn.textContent = pinned ? "★ Đã ghim" : "☆ Ghim";
      pinBtn.setAttribute("aria-pressed", pinned ? "true" : "false");
      if (pinned) {
        pinBtn.style.background = "var(--chu-do, #991b1b)";
        pinBtn.style.border = "1px solid var(--chu-do, #991b1b)";
        pinBtn.style.color = "var(--giay, #fbf7ee)";
      } else {
        pinBtn.style.background = "var(--giay, #fbf7ee)";
        pinBtn.style.border = "1px solid rgba(43, 43, 43, 0.3)";
        pinBtn.style.color = "var(--muc, #2b2b2b)";
      }
    };
    refreshPinBtn();
    let onPinStateChanged = null;
    pinBtn.addEventListener("click", () => {
      togglePinnedMaterial(hostTt, itemId);
      refreshPinBtn();
      syncPinnedMaterialSlots(document, hostTt);
      if (typeof onPinStateChanged === "function") {
        onPinStateChanged();
      }
    });
    headerActions.appendChild(pinBtn);

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.textContent = "×";
    closeBtn.setAttribute("aria-label", "Đóng");
    closeBtn.style.background = "var(--giay, #fbf7ee)";
    closeBtn.style.border = "1px solid rgba(43, 43, 43, 0.3)";
    closeBtn.style.borderRadius = "0";
    closeBtn.style.color = "var(--chu-do, #991b1b)";
    closeBtn.style.cursor = "pointer";
    closeBtn.style.fontWeight = "700";
    closeBtn.style.fontSize = "14px";
    closeBtn.style.lineHeight = "1";
    closeBtn.style.padding = "2px 7px";
    closeBtn.addEventListener("click", closeMaterialRecipesModal);
    headerActions.appendChild(closeBtn);
    headerRow.appendChild(headerActions);
    box.appendChild(headerRow);

    if (summary.total === 0) {
      const emptyEl = document.createElement("div");
      emptyEl.style.whiteSpace = "pre-line";
      emptyEl.textContent = formatMaterialRecipesTooltip(itemId, dpRepo, itemsRepo, nhanVat)
        .split("\n")
        .slice(1)
        .join("\n");
      box.appendChild(emptyEl);
    } else {
      const ROW_H = 30;
      const wheelWrap = document.createElement("div");
      wheelWrap.style.position = "relative";
      wheelWrap.style.height = `${ROW_H * 3}px`;
      wheelWrap.style.overflow = "hidden";
      wheelWrap.style.borderRadius = "0";

      const centerBand = document.createElement("div");
      centerBand.style.position = "absolute";
      centerBand.style.left = "0";
      centerBand.style.right = "0";
      centerBand.style.top = `${ROW_H}px`;
      centerBand.style.height = `${ROW_H}px`;
      centerBand.style.pointerEvents = "none";
      centerBand.style.background = "rgba(153, 27, 27, 0.08)";
      centerBand.style.borderTop = "1px solid rgba(153, 27, 27, 0.28)";
      centerBand.style.borderBottom = "1px solid rgba(153, 27, 27, 0.28)";
      centerBand.style.boxSizing = "border-box";
      wheelWrap.appendChild(centerBand);

      const wheelEl = document.createElement("div");
      wheelEl.className = "tu-nghe-recipe-wheel";
      wheelEl.style.height = `${ROW_H * 3}px`;
      wheelEl.style.overflowY = "auto";
      wheelEl.style.scrollSnapType = "y mandatory";
      wheelEl.style.position = "relative";

      const topSpacer = document.createElement("div");
      topSpacer.style.height = `${ROW_H}px`;
      topSpacer.style.flexShrink = "0";
      wheelEl.appendChild(topSpacer);

      const previewBox = document.createElement("div");
      previewBox.style.border = "1px solid rgba(43, 43, 43, 0.14)";
      previewBox.style.marginTop = "8px";
      previewBox.style.padding = "7px 9px";
      previewBox.style.minHeight = "62px";
      previewBox.style.fontSize = "12.5px";
      previewBox.style.color = "var(--muc, #2b2b2b)";
      previewBox.style.background = "rgba(43, 43, 43, 0.04)";
      previewBox.style.borderRadius = "0";
      previewBox.style.display = "flex";
      previewBox.style.flexDirection = "column";
      previewBox.style.gap = "2px";

      const counterEl = document.createElement("div");
      counterEl.style.marginTop = "4px";
      counterEl.style.textAlign = "right";
      counterEl.style.fontSize = "11.5px";
      counterEl.style.color = "var(--muc, #2b2b2b)";
      counterEl.style.opacity = "0.62";

      const allRecipes = summary.recipes;
      const rowEls = [];
      let currentIdx = -1;
      let suppressScrollSyncUntil = 0;

      const renderPreviewLines = text => {
        previewBox.textContent = "";
        const lines = String(text || "").split("\n").filter(Boolean);
        for (let idx = 0; idx < lines.length; idx++) {
          const line = lines[idx];
          const lineEl = document.createElement("div");
          if (idx === 0) {
            lineEl.style.fontWeight = "600";
            lineEl.style.color = "var(--chu-do, #991b1b)";
            lineEl.textContent = line;
          } else {
            const colonIdx = line.indexOf(":");
            if (colonIdx > 0 && colonIdx <= 14) {
              const lbl = document.createElement("strong");
              lbl.style.fontWeight = "600";
              lbl.textContent = line.slice(0, colonIdx + 1);
              lineEl.appendChild(lbl);
              lineEl.appendChild(document.createTextNode(line.slice(colonIdx + 1)));
            } else {
              lineEl.textContent = line;
            }
          }
          previewBox.appendChild(lineEl);
        }
      };

      const renderPreviewForRecipe = recipeId => {
        const curNv = getCurNhanVat();
        const text = formatRecipePreviewText(recipeId, dpRepo, itemsRepo, curNv);
        renderPreviewLines(text);

        const data = getRecipePreviewData(recipeId, dpRepo, itemsRepo, curNv);
        if (!data || !data.learned) return;

        const ingIds = [];
        const ingSeen = new Set();
        for (const list of [data.chuList, data.phuList]) {
          if (!Array.isArray(list)) continue;
          for (const ing of list) {
            if (!ing || !ing.id || ing.isWildcard || ingSeen.has(ing.id)) continue;
            ingSeen.add(ing.id);
            ingIds.push(ing.id);
          }
        }
        if (ingIds.length === 0) return;

        const pinBar = document.createElement("div");
        pinBar.style.display = "flex";
        pinBar.style.flexWrap = "wrap";
        pinBar.style.alignItems = "center";
        pinBar.style.gap = "4px";
        pinBar.style.marginTop = "4px";
        pinBar.style.paddingTop = "4px";
        pinBar.style.borderTop = "1px dashed rgba(43, 43, 43, 0.16)";

        const allPinned = ingIds.every(id => isMaterialPinned(curNv, id));
        const batchBtn = document.createElement("button");
        batchBtn.type = "button";
        batchBtn.textContent = allPinned ? "★ Bỏ ghim bộ" : "☆ Ghim đủ bộ";
        batchBtn.style.background = allPinned ? "var(--chu-do, #991b1b)" : "var(--giay, #fbf7ee)";
        batchBtn.style.color = allPinned ? "var(--giay, #fbf7ee)" : "var(--chu-do, #991b1b)";
        batchBtn.style.border = "1px solid rgba(153, 27, 27, 0.4)";
        batchBtn.style.borderRadius = "0";
        batchBtn.style.cursor = "pointer";
        batchBtn.style.fontSize = "11.5px";
        batchBtn.style.fontWeight = "600";
        batchBtn.style.padding = "2px 6px";
        batchBtn.addEventListener("click", () => {
          setPinnedMaterialsBatch(hostTt, ingIds, !allPinned);
          refreshPinBtn();
          syncPinnedMaterialSlots(document, hostTt);
          renderPreviewForRecipe(recipeId);
        });
        pinBar.appendChild(batchBtn);
        previewBox.appendChild(pinBar);
      };

      onPinStateChanged = () => {
        const activeRecipe = allRecipes[currentIdx];
        if (activeRecipe) {
          renderPreviewForRecipe(activeRecipe.recipeId);
        }
      };

      const applyActiveIndex = idx => {
        const clamped = Math.max(0, Math.min(allRecipes.length - 1, idx));
        if (currentIdx === clamped) return;
        currentIdx = clamped;

        for (let i = 0; i < rowEls.length; i++) {
          const r = allRecipes[i];
          const el = rowEls[i];
          const isCenter = i === clamped;
          if (isCenter) {
            el.style.opacity = r.learned ? "1" : "0.78";
            el.style.fontWeight = "600";
            el.style.color = r.learned ? "var(--muc, #2b2b2b)" : "#5c4d3c";
          } else {
            el.style.opacity = r.learned ? "0.45" : "0.28";
            el.style.fontWeight = "400";
            el.style.color = "var(--muc, #2b2b2b)";
          }
        }

        const activeRecipe = allRecipes[clamped];
        if (activeRecipe) {
          renderPreviewForRecipe(activeRecipe.recipeId);
          counterEl.textContent = `${clamped + 1} / ${allRecipes.length} · cuộn để xem tất cả`;
        }
      };

      const scrollToIndex = idx => {
        const clamped = Math.max(0, Math.min(allRecipes.length - 1, idx));
        const targetTop = clamped * ROW_H;
        suppressScrollSyncUntil = Date.now() + 240;
        applyActiveIndex(clamped);
        if (typeof wheelEl.scrollTo === "function") {
          wheelEl.scrollTo({ top: targetTop, behavior: "smooth" });
        } else {
          wheelEl.scrollTop = targetTop;
        }
      };

      for (let i = 0; i < allRecipes.length; i++) {
        const r = allRecipes[i];
        const row = document.createElement("div");
        row.style.height = `${ROW_H}px`;
        row.style.lineHeight = `${ROW_H}px`;
        row.style.padding = "0 8px";
        row.style.cursor = "pointer";
        row.style.whiteSpace = "nowrap";
        row.style.overflow = "hidden";
        row.style.textOverflow = "ellipsis";
        row.style.scrollSnapAlign = "center";
        row.style.boxSizing = "border-box";
        row.style.transition = "opacity 0.14s ease, transform 0.14s ease, color 0.14s ease";

        const mark = r.learned ? "✓" : "○";
        const profLabel = MATERIAL_RECIPE_PROF_LABELS[r.nghe] || r.nghe || "Nghề";
        const gradeLabel = MATERIAL_RECIPE_GRADE_NAMES[r.pham] || (r.pham > 0 ? `Phẩm ${r.pham}` : "");
        const roleLabel = r.role === "chu" ? "Chủ liệu" : "Phụ liệu";
        const qtyText = r.so > 1 ? ` ×${r.so}` : "";
        const meta = [gradeLabel, r.learned ? "" : "chưa học"].filter(Boolean).join(" · ");
        const metaText = meta ? ` (${meta})` : "";

        row.textContent = `${mark} [${profLabel}] ${r.ten}${metaText} · ${roleLabel}${qtyText}`;
        row.setAttribute("title", row.textContent);
        row.addEventListener("click", () => scrollToIndex(i));

        wheelEl.appendChild(row);
        rowEls.push(row);
      }

      const bottomSpacer = document.createElement("div");
      bottomSpacer.style.height = `${ROW_H}px`;
      bottomSpacer.style.flexShrink = "0";
      wheelEl.appendChild(bottomSpacer);

      wheelEl.addEventListener("scroll", () => {
        if (Date.now() < suppressScrollSyncUntil) return;
        const idx = Math.round((Number(wheelEl.scrollTop) || 0) / ROW_H);
        applyActiveIndex(idx);
      });

      let wheelAccum = 0;
      let lastWheelStepAt = 0;
      wheelEl.addEventListener("wheel", ev => {
        if (!ev) return;
        if (typeof ev.preventDefault === "function") ev.preventDefault();
        if (typeof ev.stopPropagation === "function") ev.stopPropagation();
        const dy = Number(ev.deltaY) || 0;
        if (dy === 0) return;

        const now = Date.now();
        if (Math.abs(dy) >= 40) {
          if (now - lastWheelStepAt < 70) return;
          lastWheelStepAt = now;
          wheelAccum = 0;
          scrollToIndex((currentIdx >= 0 ? currentIdx : 0) + (dy > 0 ? 1 : -1));
          return;
        }

        wheelAccum += dy;
        if (Math.abs(wheelAccum) >= 28) {
          const step = wheelAccum > 0 ? 1 : -1;
          wheelAccum = 0;
          lastWheelStepAt = now;
          scrollToIndex((currentIdx >= 0 ? currentIdx : 0) + step);
        }
      }, { passive: false });

      wheelWrap.appendChild(wheelEl);
      box.appendChild(wheelWrap);
      box.appendChild(counterEl);

      const wildcardParts = [];
      for (const ngheId of order) {
        const n = Number(summary.wildcardByProfession && summary.wildcardByProfession[ngheId]) || 0;
        if (n > 0) wildcardParts.push(`${n} ${MATERIAL_RECIPE_PROF_SHORT[ngheId] || ngheId}`);
      }
      if (wildcardParts.length > 0) {
        const wild = document.createElement("div");
        wild.style.marginTop = "4px";
        wild.style.opacity = "0.78";
        wild.style.fontSize = "12px";
        wild.textContent = `Ngoài ra làm phụ liệu theo hệ/loại: ${wildcardParts.join(" · ")}.`;
        box.appendChild(wild);
      }

      box.appendChild(previewBox);
      if (allRecipes.length > 0) {
        applyActiveIndex(0);
      }
    }

    document.body.appendChild(box);
    positionFloatingMaterialPopup(box, anchorEl);
  }

  function bindMaterialRecipeTipElement(tipEl, tt) {
    if (!tipEl || tipEl._tuNgheMatRecipeBound) return;
    tipEl._tuNgheMatRecipeBound = true;
    tipEl.setAttribute("data-tu-nghe-material-tip", "true");
    if (tipEl.style) {
      tipEl.style.cursor = "pointer";
    }
    if (typeof tipEl.setAttribute === "function") {
      tipEl.setAttribute("title", "Bấm để xem danh sách bí phương cụ thể");
    }

    const onOpen = ev => {
      if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
      const existing = typeof document !== "undefined" ? document.getElementById(MATERIAL_RECIPES_MODAL_ID) : null;
      if (existing && activeMaterialAnchorEl === tipEl) {
        closeMaterialRecipesModal();
        return;
      }
      const itemId = tipEl._tuNgheMaterialId;
      if (!itemId) return;
      openMaterialRecipesModal(itemId, tt, tipEl);
    };

    tipEl.addEventListener("mouseenter", () => {
      replaceNativeMaterialRecipeTipHint();
      if (typeof setTimeout === "function") {
        setTimeout(replaceNativeMaterialRecipeTipHint, 0);
        setTimeout(replaceNativeMaterialRecipeTipHint, 16);
      }
    });
    tipEl.addEventListener("click", onOpen);
    tipEl.addEventListener("keydown", ev => {
      if (ev && (ev.key === "Enter" || ev.key === " ")) {
        if (typeof ev.preventDefault === "function") ev.preventDefault();
        onOpen(ev);
      }
    });
  }

  function syncMaterialRecipeTips(doc, tt) {
    const targetDoc = doc || (typeof document !== "undefined" ? document : null);
    if (!targetDoc || typeof targetDoc.querySelectorAll !== "function") return;

    const hostTt = tt || readyTt || (typeof window !== "undefined" ? window.tuTien : null);
    const dpRepo = hostTt && hostTt.content && hostTt.content.donPhuong;
    const itemsRepo = hostTt && hostTt.content && hostTt.content.items;
    if (!dpRepo || !itemsRepo) return;

    const tipEls = targetDoc.querySelectorAll(".ui-tip");
    for (const tipEl of tipEls) {
      if (!tipEl || !tipEl.isConnected) continue;
      const txt = tipEl.textContent ? tipEl.textContent.trim() : "";
      if (!/^Dùng\s+trong\s*:/i.test(txt)) continue;

      const itemId = resolveMaterialIdFromTipElement(tipEl, itemsRepo);
      if (!itemId) continue;

      tipEl._tuNgheMaterialId = itemId;
      bindMaterialRecipeTipElement(tipEl, hostTt);
    }
  }
  // ===== src/ui/scanner.js =====
// [Tính năng] Quét DOM định kỳ và theo MutationObserver để gắn các bảng và đồng bộ UI.
// Cung cấp: quetVaGanBang, scheduleQuet
// Phụ thuộc: readyTt, readyApi, uiState (core/runtime-state.js, ui/ui-state.js), DATA_ATTR (ui/ui-state.js), hookCombatFormations, hookCombatGearSkills, hookCoreCeilingFunctions (features/tinh-pham/combat-hooks.js), applyProfessionDynamicPriceGetters (features/shop-price/pricing.js), needsDrugRepair, repairCorruptedDrugCounts, ensureSharedDrugResistance (features/drug-resistance/index.js), needsKinhNghiemSync, syncProfessionKinhNghiem (features/mastery/sync.js), syncTinhPhamSlotElements (features/tinh-pham/star-badge.js), syncFormationDisplayStats, syncGearDisplayStats, capNhatPopupTooltip (ui/display-stats.js), patchKhaoHachEncounters (features/khao-hach/encounters.js), capNhatEncounterKhaoHach (ui/encounter-khao-hach.js), timBangChiSo, taoBangThienPhu, capNhatBang (ui/talent-panel.js), capNhatBangCanCo (ui/can-co-panel.js), capNhatBangLuyenChe (ui/luyen-che-panel.js)

  function quetVaGanBang() {
    if (uiState.dangQuet) return;

    uiState.dangQuet = true;

    try {
      if (readyTt && typeof readyTt.state === "function" && readyTt.game && typeof readyTt.game.dev === "function") {
        const curState = readyTt.state();
        if (curState && curState.run) {
          if (curState.run.tran) {
            hookCombatFormations(curState.run.tran);
            hookCombatGearSkills(curState.run.tran, readyTt.content && readyTt.content.items);
          }
          hookCoreCeilingFunctions(readyTt || window.tuTien, readyTt && readyTt.content && readyTt.content.items);
          applyProfessionDynamicPriceGetters(readyTt && readyTt.content && readyTt.content.items);
          if (curState.run.nhanVat) {
            if (needsDrugRepair(curState.run.nhanVat)) {
              readyTt.game.dev(state => {
                if (state && state.run && state.run.nhanVat) {
                  repairCorruptedDrugCounts(state.run.nhanVat);
                  ensureSharedDrugResistance(state.run.nhanVat);
                }
              });
            } else {
              ensureSharedDrugResistance(curState.run.nhanVat);
            }
            if (needsKinhNghiemSync(curState.run.nhanVat)) {
              readyTt.game.dev(state => {
                if (state && state.run && state.run.nhanVat) {
                  syncProfessionKinhNghiem(state.run.nhanVat);
                }
              });
            }
          }
        }
      }
      syncTinhPhamSlotElements();
      syncFormationDisplayStats();
      syncGearDisplayStats();
      if (readyTt && readyTt.content && readyTt.content.encounters) {
        patchKhaoHachEncounters(readyTt.content.encounters);
      }
      if (typeof document !== "undefined") {
        const curTt = readyTt || (typeof window !== "undefined" ? window.tuTien : null);
        syncVanYeuLauModalUI(document, curTt);
        syncLinhDienDongPhuUI(document, curTt);
        syncMaterialRecipeTips(document, curTt);
        ensurePinnedMaterialClickHandler(document, curTt);
        ensureHoldRepeatHandlers(document);
        syncPinnedMaterialSlots(document, curTt);
      }
      capNhatPopupTooltip();
      capNhatEncounterKhaoHach();
      const bangChiSo = timBangChiSo();
      if (!bangChiSo) {
        capNhatBangLuyenChe();
        return;
      }

      let bang = document.querySelector("[" + DATA_ATTR + "]");

      if (!bang || !bang.isConnected) {
        bang = taoBangThienPhu(bangChiSo);
      } else if (bang.previousElementSibling !== bangChiSo) {
        bangChiSo.insertAdjacentElement("afterend", bang);
      }

      capNhatBang(bang);
      capNhatBangCanCo();
      capNhatBangLuyenChe();
    } finally {
      uiState.dangQuet = false;
    }
  }

  function scheduleQuet() {
    if (uiState.rafQuetId !== null) return;
    if (typeof requestAnimationFrame === "function") {
      uiState.rafQuetId = requestAnimationFrame(() => {
        uiState.rafQuetId = null;
        quetVaGanBang();
      });
    } else {
      uiState.rafQuetId = setTimeout(() => {
        uiState.rafQuetId = null;
        quetVaGanBang();
      }, 16);
    }
  }
  // ===== src/exports.js =====
// [Tính năng] Xuất module.exports cho Node.js / test harness và gán test exports lên window trong trình duyệt.
// Cung cấp: module.exports, window.__tuNgheTaiCauTrucTestExports
// Phụ thuộc: các hàm và hằng số được export từ core, features, ui

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      PROFESSION_ITEM_KINDS,
      PROFESSION_SALE_MULTIPLIERS,
      PROFESSION_SELL_CAP_MULTIPLIERS,
      PROFESSION_GLUT_PENALTY_REDUCTIONS,
      getProfessionForItem,
      getProfessionSaleMultiplier,
      getProfessionSellCapMultiplier,
      getProfessionGlutPenaltyReduction,
      computeAdjustedGlutTiers,
      computeAdjustedGlutPrices,
      withEconomyGlutParams,
      withProfessionEconomyGlut,
      withSellingPriceContext,
      needsMarketGlutTierSync,
      syncMarketGlutTiersInState,
      calculateItemSaleBonus,
      isSellingContext,
      applyProfessionDynamicPriceGetters,
      hookShopTrade,
      ORDER_UNLOCK_MATERIAL_KINDS,
      ORDER_PROFESSION_IDS,
      SHOP_ORDER_MATERIAL_CONFIG,
      SHOP_ORDER_MATERIAL_MAX_QTY_OVERRIDES,
      SHOP_ORDER_MID_GRADE_MATERIAL_RATES,
      SHOP_ORDER_LONGEVITY_CONFIG,
      SHOP_ORDER_RECIPE_CONFIG,
      SHOP_ORDER_OFFER_RESET_YEARS,
      getMaxProfessionBac,
      getMaxUnlockedOrderMaterialGrade,
      getBoostedMaterialMaxQty,
      getMidGradeMaterialRates,
      getOrderOfferResetYears,
      applyMaterialQtyBoostToBaseOptions,
      isLongevityOrderMaterial,
      isShopOrderModEligibleItem,
      buildModShopOrderOptions,
      placeModShopOrder,
      hookShopOrder,
      VAN_YEU_LAU_FLOORS,
      VAN_YEU_LAU_PRICE_MULT,
      VAN_YEU_LAU_POOL_LIMITS,
      getVanYeuLauFloorConfig,
      getVanYeuLauFloorCycle,
      isVanYeuLauYeuDanItem,
      isVanYeuLauEligibleItem,
      computeVanYeuLauUnitPrice,
      getVanYeuLauItemMaxStock,
      selectVanYeuLauAnnualPool,
      ensureVanYeuLauState,
      getVanYeuLauRemainingStock,
      buildVanYeuLauOffers,
      buildVanYeuLauShopView,
      quoteVanYeuLauBuy,
      executeVanYeuLauBuy,
      KINH_THANH_MUA_BAN_HUBS,
      getKinhThanhHubConfig,
      resolveKinhThanhHubSubItems,
      buildKinhThanhHubEncounterDefs,
      buildKinhThanhHubEncounterView,
      groupKinhThanhMuaBanActivities,
      VAN_YEU_LAU_ENCOUNTER_ID,
      VAN_YEU_LAU_FLOOR_ENCOUNTER_PREFIX,
      getActiveVanYeuLauFloor,
      buildVanYeuLauEncounterDefs,
      registerVanYeuLauEncounters,
      hasStrayVanYeuLauEncounters,
      sanitizeVanYeuLauStrayEncounters,
      patchKinhThanhNoiView,
      hookVanYeuLau,
      VAN_YEU_LAU_MODAL_CLASS,
      ensureVanYeuLauStyles,
      resolveActiveVanYeuLauModalFloor,
      syncVanYeuLauModalUI,
      patchKhaoHachEncounters,
      KHAO_HACH_SCENE_CONFIGS,
      KHAO_HACH_QUOTE_REPLACEMENTS,
      formatEncounterRequirementText,
      checkThieuDeKhaoHach,
      resolveKhaoHachDeBai,
      capPhatNguyenLieuThi,
      processExamCraftBatch,
      abandonExamSession,
      MUI_DAN_ENCOUNTER_IDS,
      hasActiveExamSession,
      isMuiDanEncounterId,
      syncExamMuiDanSuppression,
      hookKhaoHachCore,
      syncProfessionKinhNghiem,
      needsKinhNghiemSync,
      BAC_NGHE_TABLE,
      KHAO_HACH_FEE_TABLE,
      calculateKhaoHachFee,
      rollOneTalent,
      rollTalent,
      ensureTalent,
      expOfResult,
      masteryExpMultiplier,
      masteryBand,
      addMasteryExp,
      parseCraftPayload,
      ensureMastery,
      formatMasteryProgress,
      professionTitle,
      CRAFT_OUTCOMES,
      buildCraftDistribution,
      distributionTotal,
      craftContextFromState,
      professionMaxGrade,
      isRecipeUnderTier,
      parseOriginalDistribution,
      extractNguonModifiers,
      craftDistributionDiagnostic,
      craftDistributionFromHook,
      BASE_HE_SO_NAM,
      MASTERY_TIME_DISCOUNT,
      calculateRecipeTimeDiscount,
      craftTimeMultiplier,
      calculateCraftTime,
      formatDiscountedTime,
      updateTimeInText,
      syncCraftTime,
      CRAFT_TU_VI_RESULT_MULT,
      formatTuViSoPhay,
      recordCraftBatchHoaHau,
      resolveCraftBatchYears,
      craftTuViGradeMultiplier,
      calculateCraftTuViEffectInput,
      applyCraftTuViReward,
      mergeTuViIntoLastBatch,
      CUC_PHAM_STAT_MAP,
      CUC_PHAM_STAT_LABELS,
      CUC_PHAM_BONUS_AMOUNTS,
      ensureBonusData,
      applyStatBonus,
      processCucPhamBonus,
      formatCucPhamBonusStatus,
      scaleTalisman,
      shouldCloneElixir,
      scaleElixir,
      scaleFormation,
      scaleGear,
      hookCombatFormations,
      getBaseSpellPowerCeiling,
      calculateCeilingBonusRatio,
      hookCombatGearSkills,
      hookCoreCeilingFunctions,
      repairCorruptedDrugCounts,
      needsDrugRepair,
      syncSharedDrugProperties,
      ensureSharedDrugResistance,
      registerCraftableItems,
      registerCraftableTalismans,
      swapCraftedItemToTinhPham,
      hideTinhPhamFromItemsMap,
      hasWorldTinhPhamItems,
      sanitizeWorldTinhPhamItems,
      TINH_PHAM_STAR_URL,
      prepareStarImageData,
      compositeItemWithStarBadge,
      setTinhPhamItemAsset,
      formatProfessionDetailsTooltip,
      formatTalentTooltip,
      LINH_DIEN_GRID_SIZE,
      LINH_DIEN_INITIAL_BOUNDS,
      LINH_DIEN_UPGRADE_LEVELS,
      LINH_DIEN_MAX_UPGRADE_LEVEL,
      getLinhDienPlantSize,
      getLinhDienItemShape,
      normalizeLinhDienShape,
      rotateLinhDienShape,
      translateLinhDienShape,
      getLinhDienUnlockRing,
      getLinhDienUpgradeSpec,
      getLinhDienTotalGrantedForLevel,
      getLinhDienUnlockedCount,
      inferLinhDienUpgradeLevel,
      getLinhDienRemainingUnlocks,
      createInitialLinhDienUnlockMap,
      canUnlockLinhDienCell,
      canPlaceOnLinhDienGrid,
      LINH_DIEN_SINH_FALLBACK,
      LINH_DIEN_KHAC_FALLBACK,
      LINH_DIEN_ELEMENT_EQUIV,
      normalizeLinhDienElementToFive,
      getLinhDienPlantCellElements,
      DUC_LINH_FORMATION_CONFIG,
      getDucLinhFormationSpec,
      getLinhDienPlantElements,
      getDucLinhAuraCells,
      resolveSinhKhacMaps,
      computePlantAdjacencyForGarden,
      computeGardenMetrics,
      getDongPhuGrowthBonus,
      LINH_DIEN_BASE_YEARS,
      isLinhDienLongevityHerb,
      getLinhDienPlantBaseYears,
      getLinhDienYeuDanEffect,
      ensureLinhDienRootState,
      ensureDongPhuGarden,
      advanceGardenProgress,
      upgradeLinhDienFieldAction,
      unlockLinhDienCellAction,
      plantLinhDienHerbAction,
      placePendingMigrationAction,
      reclaimPendingMigrationAction,
      placeDucLinhFormationAction,
      removeDucLinhFormationAction,
      relocateLinhDienItemAction,
      feedPlantWithYeuDanAction,
      harvestLinhDienPlantAction,
      harvestAllMatureLinhDienAction,
      linhDienGetItem,
      getFormationTinhPhamDesc,
      hasPendingDucLinhDongPhuMigration,
      migrateDucLinhFromDongPhuFormations,
      handleBoDongPhuCheckAndRefund,
      runLinhDienAction,
      hookLinhDien,
      LINH_DIEN_MODAL_ID,
      LINH_DIEN_TRIGGER_ATTR,
      LINH_DIEN_STYLE_ID,
      LINH_DIEN_HIDDEN_CLASS,
      ensureLinhDienStyles,
      openLinhDienModal,
      closeLinhDienModal,
      renderLinhDienBoardSnapshot,
      syncLinhDienDongPhuUI,
      handleLinhDienGlobalKeydown,
      MATERIAL_RECIPE_MAX_DISPLAY,
      MATERIAL_RECIPE_PROF_LABELS,
      MATERIAL_RECIPE_PROF_SHORT,
      MATERIAL_RECIPE_GRADE_NAMES,
      buildMaterialRecipeIndex,
      countWildcardMaterialUses,
      getMaterialRecipesSummary,
      formatMaterialRecipesTooltip,
      getRecipePreviewData,
      formatRecipePreviewText,
      resolveMaterialIdFromTipElement,
      openMaterialRecipesModal,
      closeMaterialRecipesModal,
      syncMaterialRecipeTips,
      getPinnedMaterialIds,
      isMaterialPinned,
      togglePinnedMaterialInChar,
      setPinnedMaterialsBatchInChar,
      togglePinnedMaterial,
      setPinnedMaterialsBatch,
      MATERIAL_PIN_ATTR,
      MATERIAL_PIN_ID_ATTR,
      MATERIAL_PIN_STYLE_ID,
      MATERIAL_ITEM_PIN_BTN_ID,
      ensureMaterialPinStyles,
      extractItemIdFromSlotElement,
      resolveItemIdFromInfoCard,
      syncItemPinButton,
      syncPinnedMaterialSlots,
      ensurePinnedMaterialClickHandler,
      HOLD_INITIAL_DELAY_MS,
      computeHoldRepeatStep,
      isQuantityStepButton,
      isShopShiftHoldSlot,
      ensureHoldRepeatHandlers,
      setForceCucMode: val => {
        forceCucMode = Boolean(val);
      }
    };
    return;
  }

  if (typeof window !== "undefined") {
      window.__tuNgheTaiCauTrucTestExports = {
  computeGardenMetrics,
      scaleGear,
      hookCombatFormations,
      hookCombatGearSkills,
      hookCoreCeilingFunctions,
      calculateCeilingBonusRatio,
      getBaseSpellPowerCeiling,
      formatProfessionDetailsTooltip,
      formatTalentTooltip,
      getReadyApi: () => readyApi
    };
        window.tuNgheHookCombatGearSkills = hookCombatGearSkills;

    window.tuNgheScaleGear = scaleGear;
  }
  // ===== src/platform/dom-guard.js =====
// [Tính năng] Bảo vệ Node.prototype.removeChild khỏi ngoại lệ NotFoundError trong môi trường DOM trình duyệt.
// Cung cấp: window.__tuNgheRemoveGuardInstalled
// Phụ thuộc: (không có)

  if (typeof Node !== "undefined" && Node.prototype && typeof window !== "undefined" && !window.__tuNgheRemoveGuardInstalled) {
    window.__tuNgheRemoveGuardInstalled = true;
    const origRemoveChild = Node.prototype.removeChild;
    Node.prototype.removeChild = function(child) {
      if (child && child.parentNode !== this) {
        return child;
      }
      return origRemoveChild.apply(this, arguments);
    };
  }
  // ===== src/bootstrap/events.js =====
// [Tính năng] Xử lý các sự kiện vòng đời và chế tạo (runStart, craft).
// Cung cấp: onRunStart, onCraft
// Phụ thuộc: readyApi (core/runtime-state.js), registerCraftableItems, swapCraftedItemToTinhPham (features/tinh-pham/registry.js), applyProfessionDynamicPriceGetters (features/shop-price/pricing.js), hookShopTrade (features/shop-price/shop-hook.js), sanitizeWorldTinhPhamItems (features/tinh-pham/world-sanitize.js), ensureSharedDrugResistance (features/drug-resistance/index.js), isTalentData, ensureTalent (features/talent/roll.js), ensureMastery (features/mastery/exp.js), syncProfessionKinhNghiem (features/mastery/sync.js), ensureBonusData, processCucPhamBonus (features/cuc-pham-bonus/index.js), syncCraftTime (features/craft-time/index.js), resolveCraftBatchYears, applyCraftTuViReward, mergeTuViIntoLastBatch (features/craft-tu-vi/index.js), parseCraftPayload (features/crafting-formula/context.js), hasActiveExamSession, processExamCraftBatch, syncExamMuiDanSuppression (features/khao-hach/exam-session.js), shouldCloneElixir, scaleElixir (features/tinh-pham/scale-elixir.js), scaleFormation (features/tinh-pham/scale-formation.js), scaleGear (features/tinh-pham/scale-gear.js), scaleTalisman (features/tinh-pham/scale-talisman.js), setTinhPhamItemAsset (features/tinh-pham/star-badge.js), professionMaxGrade, masteryExpMultiplier, addMasteryExp, roundExp, expOfResult, professionTitle (core/profession.js), ensureLinhDienRootState (features/linh-dien/garden.js), migrateDucLinhFromDongPhuFormations, hookLinhDien (features/linh-dien/hooks.js)

  let pendingLastBatchTuViEntries = [];
  let lastBatchTuViFlushTimer = null;

  function scheduleFlushLastBatchTuVi(tt) {
    if (pendingLastBatchTuViEntries.length === 0) return;
    if (lastBatchTuViFlushTimer !== null) return;
    const scheduleFn = typeof setTimeout === "function" ? setTimeout : null;
    if (!scheduleFn) return;
    lastBatchTuViFlushTimer = scheduleFn(() => {
      lastBatchTuViFlushTimer = null;
      const entries = pendingLastBatchTuViEntries.splice(0);
      if (!entries.some(Boolean) || !tt || !tt.game || typeof tt.game.dev !== "function") return;
      try {
        tt.game.dev(state => {
          const waitingData = state && state.run && state.run.active && state.run.active.waiting && state.run.active.waiting.data;
          if (!waitingData || !Array.isArray(waitingData.lastBatch) || waitingData.lastBatch.length === 0) return;
          const merged = mergeTuViIntoLastBatch(waitingData.lastBatch, entries);
          if (merged !== waitingData.lastBatch) {
            waitingData.lastBatch = merged;
          }
        });
      } catch {}
    }, 0);
  }

  function onRunStart(tt, api, mod) {
    api = api || readyApi;
    let created = false;
    let masteryCreated = false;

    if (!tt.game || typeof tt.game.dev !== "function") {
      throw new Error("Game không cung cấp API ghi state nhân vật.");
    }

    try {
      const dpRepo = (tt && tt.content && tt.content.donPhuong) || (window.tuTien && window.tuTien.content && window.tuTien.content.donPhuong);
      const itemsRepo = (tt && tt.content && tt.content.items) || (window.tuTien && window.tuTien.content && window.tuTien.content.items);
      const assetsRepo = (tt && tt.assets) || (window.tuTien && window.tuTien.assets);
      registerCraftableItems(dpRepo, itemsRepo, assetsRepo);
    applyProfessionDynamicPriceGetters(itemsRepo);
      hookShopTrade(tt, mod);
      const encRepo = (tt && tt.content && tt.content.encounters) || (typeof window !== "undefined" && window.tuTien && window.tuTien.content && window.tuTien.content.encounters);
      registerVanYeuLauEncounters(encRepo);
      hookVanYeuLau(tt);
      hookLinhDien(tt);
    } catch {}

    let examActive = false;
    tt.game.dev(state => {
      if (state && state.run) {
        ensureLinhDienRootState(state.run);
        sanitizeWorldTinhPhamItems(state.run);
        sanitizeVanYeuLauStrayEncounters(state.run);
        migrateDucLinhFromDongPhuFormations(state);
      }
      const nhanVat = state && state.run && state.run.nhanVat;
      if (!nhanVat) return;
      ensureSharedDrugResistance(nhanVat);
      if (!isTalentData(nhanVat.tuNgheTalent)) {
        ensureTalent(nhanVat);
        created = true;
      }
      if (!nhanVat.tuNgheMastery) {
        ensureMastery(nhanVat);
        masteryCreated = true;
      }
      syncProfessionKinhNghiem(nhanVat);
      if (!nhanVat.tuNgheBonus) {
        ensureBonusData(nhanVat);
      }
      if (!nhanVat.tuNgheExam) {
        nhanVat.tuNgheExam = { deBai: {}, activeSession: null };
      }
      examActive = hasActiveExamSession(nhanVat);
      syncMarketGlutTiersInState(tt, state);
    });

    if (created) {
      api.notify();
    }
    if (masteryCreated) api.notifyMastery();
    syncCraftTime(tt, api.getMasteryAll());
    syncExamMuiDanSuppression(tt, examActive);
  }

  function onCraft(tt, payload, api) {
    api = api || readyApi;
    const parsed = parseCraftPayload(
      payload,
      tt.content && tt.content.donPhuong,
      tt.content && tt.content.items
    );
    if (!parsed || !tt.game || typeof tt.game.dev !== "function") return;

    let bonusResult = null;
    let tinhPhamSwapResult = null;
    let examResult = null;
    let examActiveAfter = false;
    let tuViResult = null;
    tt.game.dev(state => {
      const nhanVat = state && state.run && state.run.nhanVat;
      if (!nhanVat) return;
      ensureBonusData(nhanVat);
      ensureSharedDrugResistance(nhanVat);
      const wasExamBatch = hasActiveExamSession(nhanVat);
      if (nhanVat.tuNgheExam && nhanVat.tuNgheExam.activeSession && nhanVat.tuNgheExam.activeSession.ngheId === parsed.ngheId) {
        examResult = processExamCraftBatch(state.run, nhanVat, parsed.ketQua);
        if (examResult && examResult.passed) {
          syncMarketGlutTiersInState(tt, state);
        }
      }
      examActiveAfter = hasActiveExamSession(nhanVat);
      if (parsed.ketQua === "cuc") {
        bonusResult = processCucPhamBonus(nhanVat, parsed.ngheId);
        if (parsed.ngheId === "che_phu" || parsed.ngheId === "luyen_dan" || parsed.ngheId === "tran_phap" || parsed.ngheId === "luyen_bao") {
          const dpRepo = (tt && tt.content && tt.content.donPhuong) || (state && state.content && state.content.donPhuong);
          const itemsRepo = (tt && tt.content && tt.content.items) || (state && state.content && state.content.items);
          const assetsRepo = (tt && tt.assets) || (state && state.assets) || (typeof window !== "undefined" && window.tuTien && window.tuTien.assets);
          let recipe = null;
          if (dpRepo && typeof dpRepo.get === "function") {
            try {
              recipe = dpRepo.get(payload.recipe);
            } catch {
              recipe = null;
            }
          }
          if (recipe && recipe.ra) {
            const baseItemId = recipe.ra;
            const baseItem = itemsRepo && typeof itemsRepo.get === "function" ? itemsRepo.get(baseItemId) : null;
            const isElixir = parsed.ngheId === "luyen_dan";
            const isFormation = parsed.ngheId === "tran_phap";
            const isGear = parsed.ngheId === "luyen_bao";
            if (baseItem && (!isElixir || shouldCloneElixir(baseItem))) {
              const tinhPhamId = baseItemId + "_tinh_pham";
              const loai = (baseItem && baseItem.loai) || (isElixir ? "dan_duoc" : isFormation ? "tran_ban" : isGear ? "phap_khi" : "phu_luc");
              const cleanId = String(baseItemId).replace(/^item\./, "");
              const starPos = (isGear || loai === "phap_khi") ? "top-left" : "top-right";
              setTinhPhamItemAsset(assetsRepo, tinhPhamId, `/img/vat/${loai}/${cleanId}.webp`, starPos);
              if (itemsRepo && typeof itemsRepo.get === "function" && (!itemsRepo.has || !itemsRepo.has(tinhPhamId))) {
                const scaled = isElixir
                  ? scaleElixir(baseItem)
                  : isFormation
                  ? scaleFormation(baseItem)
                  : isGear
                  ? scaleGear(baseItem)
                  : scaleTalisman(baseItem);
                if (scaled && typeof itemsRepo.set === "function") {
                  itemsRepo.set(tinhPhamId, scaled);
                }
              }
              const raCucId = recipe.ra_cuc || recipe._tuNgheOrigRaCuc;
              let swapped = swapCraftedItemToTinhPham(nhanVat, baseItemId, tinhPhamId);
              if (!swapped && raCucId) {
                swapped = swapCraftedItemToTinhPham(nhanVat, raCucId, tinhPhamId);
              }
              if (swapped) {
                if (isElixir) {
                  ensureSharedDrugResistance(nhanVat);
                }
                const tinhItem = itemsRepo && typeof itemsRepo.get === "function" ? itemsRepo.get(tinhPhamId) : null;
                tinhPhamSwapResult = {
                  tinhPhamId,
                  ten: (tinhItem && tinhItem.ten) || (isElixir ? "Đan Dược (Tinh Phẩm)" : isFormation ? "Trận Bàn (Tinh Phẩm)" : isGear ? "Bảo Vật (Tinh Phẩm)" : "Phù Lục (Tinh Phẩm)")
                };
              }
            }
          }
        }
      }
      const mastery = ensureMastery(nhanVat);
      const current = mastery.nghe[parsed.ngheId];
      const profession = nhanVat.nghe && nhanVat.nghe[parsed.ngheId];
      const currentMaxGrade = professionMaxGrade(profession && profession.bac);
      const recipeGrade = parsed.pham || currentMaxGrade;
      const mult = masteryExpMultiplier(
        recipeGrade,
        currentMaxGrade,
        current && current.cap
      );
      mastery.nghe[parsed.ngheId] = addMasteryExp(
        current,
        roundExp(expOfResult(parsed.ketQua) * mult)
      );
      syncProfessionKinhNghiem(nhanVat);

      const craftYears = resolveCraftBatchYears(
        payload && payload.recipe,
        {
          state,
          tt,
          ngheId: parsed.ngheId,
          recipeGrade,
          masteryCap: current && current.cap
        }
      );
      tuViResult = applyCraftTuViReward(tt, state, {
        ngheId: parsed.ngheId,
        result: parsed.ketQua,
        realYears: craftYears,
        recipeGrade,
        currentMaxGrade,
        isExam: wasExamBatch
      });
    });

    if (examResult && !examActiveAfter) {
      syncExamMuiDanSuppression(tt, false);
    }

    pendingLastBatchTuViEntries.push(tuViResult && tuViResult.logText ? tuViResult.logText : null);
    scheduleFlushLastBatchTuVi(tt);

    const toastFn = (tt && tt.ui && typeof tt.ui.toast === "function")
      ? tt.ui.toast
      : (typeof window !== "undefined" && window.tuTien && window.tuTien.ui && typeof window.tuTien.ui.toast === "function")
        ? window.tuTien.ui.toast
        : null;

    if (toastFn) {
      const tuViNote = tuViResult && tuViResult.tuViDelta > 0
        ? ` (+${Math.round(tuViResult.tuViDelta * 100) / 100} Tu Vi)`
        : "";
      if (tinhPhamSwapResult && bonusResult) {
        const title = professionTitle(parsed.ngheId, bonusResult.bac) || "Nghề";
        toastFn(`Cực phẩm xuất thế: ${tinhPhamSwapResult.ten}! Ngộ đạo: +${bonusResult.amount} ${bonusResult.statLabel} (${title} lượt ${bonusResult.count}/${bonusResult.maxCount})${tuViNote}`);
      } else if (tinhPhamSwapResult) {
        toastFn(`Cực phẩm xuất thế: ${tinhPhamSwapResult.ten}!${tuViNote}`);
      } else if (bonusResult) {
        const title = professionTitle(parsed.ngheId, bonusResult.bac) || "Nghề";
        toastFn(`Cực phẩm xuất thế! Ngộ đạo: +${bonusResult.amount} ${bonusResult.statLabel} (${title} lượt ${bonusResult.count}/${bonusResult.maxCount})${tuViNote}`);
      }
      if (examResult) {
        if (examResult.passed) {
          const newTitle = professionTitle(parsed.ngheId, examResult.bac) || "Bậc mới";
          toastFn(`Khảo hạch thành công rực rỡ! Bạn đã thăng cấp thành ${newTitle}!`);
          try {
            if (tt && typeof tt.emit === "function") {
              tt.emit("professionPromoted", { profession: parsed.ngheId, rank: examResult.bac });
            }
          } catch {}
        } else if (examResult.finished) {
          toastFn(`Đã hết 3 mẻ mà không có thành phẩm. Rớt khảo hạch! 1 năm sau mới được thi lại.`);
        } else {
          toastFn(`Mẻ thi thất bại! Bạn còn lại ${examResult.remainingAttempts} mẻ để vượt khảo hạch.`);
        }
      }
    }
    api.notifyMastery();
  }
  // ===== src/bootstrap/register.js =====
// [Tính năng] Đăng ký mod vào window.tuTienMods với các hook vòng đời boot và ready.
// Cung cấp: registry
// Phụ thuộc: MOD_ID (core/constants.js), readyTt, readyApi, uiState (core/runtime-state.js, ui/ui-state.js), hookKhaoHachCore, patchKhaoHachEncounters (features/khao-hach/core-hook.js, features/khao-hach/encounters.js), craftDistributionFromHook, craftDistributionDiagnostic (features/crafting-formula/hook-adapter.js), taoAPI (api/talent-api.js), syncCraftTime (features/craft-time/index.js), registerCraftableItems (features/tinh-pham/registry.js), applyProfessionDynamicPriceGetters (features/shop-price/pricing.js), hookCoreCeilingFunctions (features/tinh-pham/combat-hooks.js), hookShopTrade (features/shop-price/shop-hook.js), hookShopOrder (features/shop-order/index.js), hasWorldTinhPhamItems, sanitizeWorldTinhPhamItems (features/tinh-pham/world-sanitize.js), needsDrugRepair, repairCorruptedDrugCounts, ensureSharedDrugResistance (features/drug-resistance/index.js), needsKinhNghiemSync, syncProfessionKinhNghiem (features/mastery/sync.js), onRunStart, onCraft (bootstrap/events.js), ngheTheoDanhXung (ui/can-co-panel.js), formatProfessionDetailsTooltip (ui/tooltip-text.js), showProfessionHoverTip, hideProfessionHoverTip (ui/hover-tip.js), capNhatPopupTooltip (ui/display-stats.js), quetVaGanBang, scheduleQuet (ui/scanner.js), DATA_ATTR (ui/ui-state.js), capNhatBang (ui/talent-panel.js), capNhatBangCanCo (ui/can-co-panel.js), capNhatBangLuyenChe (ui/luyen-che-panel.js), capNhatEncounterKhaoHach (ui/encounter-khao-hach.js), hookLinhDien, hasPendingDucLinhDongPhuMigration, migrateDucLinhFromDongPhuFormations (features/linh-dien/hooks.js), ensureLinhDienRootState (features/linh-dien/garden.js)

  const registry = window.tuTienMods || (window.tuTienMods = []);

  if (registry.some(entry => entry && entry.id === MOD_ID)) {
    console.warn("[Tứ Nghệ] Mod đã được đăng ký, bỏ qua đăng ký trùng.");
    return;
  }

  registry.push({
    id: MOD_ID,

    boot(tt, mod) {
      console.log("[Tứ Nghệ] Mod handle:", mod);
      hookKhaoHachCore(tt, mod);
      try {
        const encRepo = (tt && tt.content && tt.content.encounters) || (typeof window !== "undefined" && window.tuTien && window.tuTien.content && window.tuTien.content.encounters);
        patchKhaoHachEncounters(encRepo);
        registerVanYeuLauEncounters(encRepo);
        hookVanYeuLau(tt);
        hookLinhDien(tt);
      } catch {}

      mod.modify("craftDistribution", hook => {
        if (!readyTt) return hook && hook.value;
        let state = null;
        try {
          state = typeof readyTt.state === "function" ? readyTt.state() : null;
        } catch {
          return hook && hook.value;
        }
        if (!state) return hook && hook.value;

        const distribution = craftDistributionFromHook(hook, state, readyTt);

        if (hook && hook.kind === "batch" && distribution !== hook.value) {
          console.info("[Tứ Nghệ] craftDistribution", {
            original: hook.value,
            ...craftDistributionDiagnostic(hook, state, distribution, readyTt)
          });
        }

        return distribution;
      });
    },

    ready(tt, mod) {
      readyTt = tt;
      const api = taoAPI(tt);
      readyApi = api;
      window.tuNgheTalent = api;
      syncCraftTime(tt, api.getMasteryAll());

      try {
        const dpRepo = (tt && tt.content && tt.content.donPhuong) || (window.tuTien && window.tuTien.content && window.tuTien.content.donPhuong);
        const itemsRepo = (tt && tt.content && tt.content.items) || (window.tuTien && window.tuTien.content && window.tuTien.content.items);
        const assetsRepo = (tt && tt.assets) || (window.tuTien && window.tuTien.assets);
        registerCraftableItems(dpRepo, itemsRepo, assetsRepo);
        applyProfessionDynamicPriceGetters(itemsRepo);
        const encRepo = (tt && tt.content && tt.content.encounters) || (window.tuTien && window.tuTien.content && window.tuTien.content.encounters);
        patchKhaoHachEncounters(encRepo);
        registerVanYeuLauEncounters(encRepo);
        hookCoreCeilingFunctions(tt, itemsRepo);
        hookKhaoHachCore(tt, mod);
        hookShopTrade(tt, mod);
        hookShopOrder(tt, mod);
        hookVanYeuLau(tt);
        hookLinhDien(tt);
        if (typeof window !== "undefined" && window.tuTien) {
          hookCoreCeilingFunctions(window.tuTien, itemsRepo);
          hookKhaoHachCore(window.tuTien, mod);
          hookShopTrade(window.tuTien, mod);
          hookShopOrder(window.tuTien, mod);
          hookVanYeuLau(window.tuTien);
          hookLinhDien(window.tuTien);
        }
        if (tt && typeof tt.state === "function" && tt.game && typeof tt.game.dev === "function") {
          const curState = tt.state();
          if (curState && curState.run) {
            if (hasWorldTinhPhamItems(curState.run) || hasStrayVanYeuLauEncounters(curState.run) || hasPendingDucLinhDongPhuMigration(curState, { tt })) {
              tt.game.dev(state => {
                if (state && state.run) {
                  ensureLinhDienRootState(state.run);
                  sanitizeWorldTinhPhamItems(state.run);
                  sanitizeVanYeuLauStrayEncounters(state.run);
                  migrateDucLinhFromDongPhuFormations(state, null, { tt });
                }
              });
            }
            if (curState.run.nhanVat) {
              if (needsDrugRepair(curState.run.nhanVat)) {
                tt.game.dev(state => {
                  if (state && state.run && state.run.nhanVat) {
                    repairCorruptedDrugCounts(state.run.nhanVat);
                    ensureSharedDrugResistance(state.run.nhanVat);
                  }
                });
              } else {
                ensureSharedDrugResistance(curState.run.nhanVat);
              }
                if (needsKinhNghiemSync(curState.run.nhanVat)) {
                tt.game.dev(state => {
                  if (state && state.run && state.run.nhanVat) syncProfessionKinhNghiem(state.run.nhanVat);
                });
              }
              syncExamMuiDanSuppression(tt, hasActiveExamSession(curState));
              if (needsMarketGlutTierSync(tt, curState)) {
                tt.game.dev(state => {
                  syncMarketGlutTiersInState(tt, state);
                });
              }
            }
          }
        }
      } catch (err) {
        console.warn("[Tứ Nghệ] Lỗi đăng ký Phù Lục & Đan Dược Tinh Phẩm lúc ready:", err);
      }

      tt.on("runStart", () => onRunStart(tt, api, mod));
      tt.on("craft", payload => onCraft(tt, payload, api));

      if (typeof document !== "undefined" && !window.__tuNgheLinhDienKeyListenerAttached) {
        window.__tuNgheLinhDienKeyListenerAttached = true;
        document.addEventListener("keydown", event => {
          if (typeof handleLinhDienGlobalKeydown === "function") {
            handleLinhDienGlobalKeydown(event);
          }
        }, true);
      }

      if (typeof document !== "undefined" && !window.__tuNgheTipListenerAttached) {
        window.__tuNgheTipListenerAttached = true;
        const onEnter = event => {
          const target = event.target && event.target.closest ? event.target.closest("[data-tu-nghe-tip]") : null;
          uiState.activeHoveredTip = target ? target.getAttribute("data-tu-nghe-tip") : null;

          const profRow = event.target && event.target.closest ? event.target.closest("aside.bnv-trai [data-tu-nghe-prof-row], aside.bnv-trai [data-giai]") : null;
          if (profRow) {
            const dt = profRow.querySelector("dt");
            if (dt && /nghề/i.test(dt.textContent)) {
              const dd = profRow.querySelector("dd");
              const val = dd ? (dd.getAttribute("data-tu-nghe-mastery-value") || dd.textContent) : "";
              const id = ngheTheoDanhXung(val) || "luyen_dan";
              const curState = (readyTt && typeof readyTt.state === "function") ? readyTt.state() : null;
              const curNv = (curState && curState.run && curState.run.nhanVat) || (readyTt && readyTt.run && readyTt.run.nhanVat) || (typeof window !== "undefined" && window.tuTien && window.tuTien.run && window.tuTien.run.nhanVat);
              showProfessionHoverTip(profRow, formatProfessionDetailsTooltip(id, curNv, api.getMasteryAll()));
            } else {
              hideProfessionHoverTip();
            }
          } else {
            hideProfessionHoverTip();
          }

          if (uiState.activeHoveredTip) {
            if (typeof requestAnimationFrame === "function") requestAnimationFrame(capNhatPopupTooltip);
            setTimeout(capNhatPopupTooltip, 0);
            setTimeout(capNhatPopupTooltip, 16);
            setTimeout(capNhatPopupTooltip, 40);
          }
        };
        const onLeave = event => {
          const target = event.target && event.target.closest ? event.target.closest("[data-tu-nghe-tip]") : null;
          if (target) uiState.activeHoveredTip = null;
          const profRow = event.target && event.target.closest ? event.target.closest("aside.bnv-trai [data-tu-nghe-prof-row], aside.bnv-trai [data-giai]") : null;
          if (profRow) hideProfessionHoverTip();
        };
        const onAction = event => {
          const inPopup = event.target && event.target.closest ? event.target.closest(".luyen-che, .ui-popup") : null;
          if (inPopup) {
            if (typeof requestAnimationFrame === "function") requestAnimationFrame(quetVaGanBang);
            setTimeout(quetVaGanBang, 16);
            setTimeout(quetVaGanBang, 50);
          }
        };
        ["pointerover", "mouseover", "focusin"].forEach(ev => document.addEventListener(ev, onEnter, true));
        ["pointerout", "mouseout", "focusout"].forEach(ev => document.addEventListener(ev, onLeave, true));
        ["click", "change", "pointerdown", "mousedown"].forEach(ev => document.addEventListener(ev, onAction, true));
      }

      api.subscribe(() => {
        capNhatBang(document.querySelector("[" + DATA_ATTR + "]"));
        capNhatBangLuyenChe();
      });
      api.subscribeMastery(capNhatBangCanCo);
      api.subscribeMastery(capNhatBangLuyenChe);

      scheduleQuet();

      if (typeof setInterval !== "undefined") {
        setInterval(() => {
          try { capNhatEncounterKhaoHach(); } catch {}
        }, 200);
      }

      if (document.documentElement && typeof MutationObserver !== "undefined") {
        const observer = new MutationObserver(scheduleQuet);
        observer.observe(document.documentElement, { childList: true, subtree: true });
      }

      console.info("[Tứ Nghệ] API thiên phú đã sẵn sàng.", { coDuLieuNhanVat: api.hasData() });
      console.info("[Tứ Nghệ] Đã bật bảng Thiên phú dưới bảng Chỉ số; dữ liệu được lưu trên nhân vật hiện tại.");
    }
  });
  // ===== src/_epilogue.js =====
})();
// ===== TÍCH HỢP LINH ĐIỀN QUẢN GIA CHO BÀN CỜ 7x7 =====
(() => {
  'use strict';
  const MOD_ID = 'tu_nghe_tai_cau_truc';
  const CANH_GIOI = new Array('Phàm nhân', 'Luyện khí', 'Trúc cơ', 'Kết đan', 'Nguyên anh', 'Hóa thần');
  const PHAM = new Array('', 'Phàm', 'Hoàng', 'Huyền', 'Địa', 'Thiên', 'Tiên', 'Thần', 'Nghịch Thiên');
  const PCT = {
    1: new Array(0, 20),
    2: new Array(5, 30),
    3: new Array(10, 35),
    4: new Array(15, 40),
    5: new Array(20, 50),
  };
  const LUONG = { 1: 5, 2: 20, 3: 40, 4: 70, 5: 100 };
  const NAM_TRA_TRUOC = { 1: 2, 2: 5, 3: 10, 4: 20, 5: 50 };
  const NAM_CHO_GIA_HAN = { 1: 5, 2: 10, 3: 30, 4: 50, 5: 100 };
  const GIAM_TOI_DA = 0.8;
  const SO_UNG_VIEN = 5;
  const VONG_TOI_DA = 100000;
  const EPS = 1e-9;

  const LD_BASE_YEARS = { 1: 1, 2: 2, 3: 4, 4: 10, 5: 20, 6: 45, 7: 85 };
  const HO = new Array('Lý', 'Trương', 'Vương', 'Triệu', 'Lưu', 'Trần', 'Dương', 'Hoàng', 'Chu', 'Ngô', 'Tôn', 'Mạc', 'Lâm', 'Tần', 'Hàn', 'Tô');
  const TEN = new Array('Thanh Hòa', 'Mộc Sinh', 'Điền Phúc', 'Xuân Lâm', 'Bá Thảo', 'Lão Canh', 'Vân Cốc', 'Thu Thực', 'Đức Nông', 'Tiểu Mạ', 'Hạ Vũ', 'Linh Tú', 'Tam Thủy', 'Ngọc Lộc', 'Quế Hương', 'Phong Niên');

  const phamToiDa = (cg) => cg + 2;
  const lamTron = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
  const phiThue = (cg) => LUONG[cg] * NAM_TRA_TRUOC[cg];

  function structuredCloneSafe(v) {
    return typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v));
  }

  const docData = (h) => {
    const raw = (typeof h?.data === 'function' ? h.data() : null) ?? {};
    const d = structuredCloneSafe(raw);
    d.nong ??= {};
    d.ungVien ??= {};
    return d;
  };

  function getExports() {
    return (typeof window !== 'undefined' && window.__tuNgheTaiCauTrucTestExports) || {};
  }

  function isLongHerb(it) {
    if (!it || typeof it !== 'object') return false;
    if (Number(it.tho_nguyen) > 0) return true;
    if (Array.isArray(it.dung)) return it.dung.some((d) => d && typeof d === 'object' && Number(d.tho_nguyen) > 0);
    return false;
  }

  function baseYears7x7(G, it) {
    const g = Math.max(1, Math.min(7, G.phamSo(it) || 1));
    const base = LD_BASE_YEARS[g] || 1;
    return isLongHerb(it) ? base * 1.25 : base;
  }

  const LINH_NGU_IDS_QG = new Set([
  'item.ngan_tuyen_ngu', 'item.truc_diep_ngu', 'item.hoang_ne_thu',
  'item.tien_thoa_ngu', 'item.bat_tu_niem', 'item.bang_tam_ngu',
  'item.bich_huyet_ngu', 'item.loi_van_thien', 'item.thien_tri_ngu'
]);

function trongDuoc(G, ctx, f, id) {
  const it = G.item(ctx, id);
  if (!it || it.loai !== 'linh_duoc') return false;
  if (LINH_NGU_IDS_QG.has(it.id)) return false;
  const tags = Array.isArray(it.tag) ? it.tag : (typeof it.tag === 'string' ? it.tag.split('|') : []);
  if (tags.some((t) => /^ca_(ho|song|dam|hiem)$/.test(String(t).trim()))) return false;
  return G.phamSo(it) <= phamToiDa(f.cg);
}

  function calcPlant7x7Info(G, ctx, garden, plant, f) {
    const ex = getExports();
    const pItem = G.item(ctx, plant.itemId) || { id: plant.itemId };
    const baseYears = baseYears7x7(G, pItem);
    let tuNgheSpeed = 1.0;
    let mutChance = 0.05;
    let maxYieldBonus = 0;

    if (typeof ex.computeGardenMetrics === 'function') {
      const m = ex.computeGardenMetrics(garden, ctx.content?.items, window.tuTien);
      const pm = m?.plantMetricsByUid?.[plant.uid];
      if (pm) {
        tuNgheSpeed = pm.speedMult || 1.0;
        mutChance = pm.mutChance ?? 0.05;
        maxYieldBonus = pm.formationMaxYieldBonus || 0;
      }
    }

    const nongCut = f && !f.dung ? (f.pct / 100) : 0;
    const tuNgheYears = baseYears / tuNgheSpeed;
    const rawCut = Math.max(0, 1 - (1 / tuNgheSpeed)) + nongCut;
    const cappedCut = Math.min(GIAM_TOI_DA, rawCut);
    const finalYears = tuNgheSpeed < 1
      ? Math.max(baseYears * (1 - GIAM_TOI_DA), tuNgheYears * (1 - nongCut))
      : baseYears * (1 - cappedCut);
    const effectiveSpeed = baseYears / Math.max(0.01, finalYears);

    return { pItem, baseYears, effectiveSpeed, mutChance, maxYieldBonus, chamTran: rawCut > GIAM_TOI_DA };
  }
  function findBonusHerb(G, ctx, herbItem) {
    const g = G.phamSo(herbItem) || 1;
    const hHe = Array.isArray(herbItem.he) ? herbItem.he : new Array();
    if (!hHe.length) return new Array();
    const targetG = g <= 6 ? g + 1 : 7;
    const out = new Array();
    const items = ctx.content?.items;
    const list = typeof items?.values === 'function' ? Array.from(items.values()) : Object.values(items || {});
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (!it || it.loai !== 'linh_duoc' || isLongHerb(it)) continue;
      if ((G.phamSo(it) || 1) !== targetG) continue;
      if (g === 7 && it.id === herbItem.id) continue;
      const he = Array.isArray(it.he) ? it.he : new Array();
      if (he.some((h) => hHe.includes(h))) out.push(it);
    }
    return out;
  }

  function thuVaTrongLai7x7(G, ctx, slot, f, dp, garden, plantIdx, t) {
    const plant = garden.plants[plantIdx];
    const info = calcPlant7x7Info(G, ctx, garden, plant, f);
    const pItem = info.pItem;
    if (!trongDuoc(G, ctx, f, plant.itemId)) return false;

    if (!G.khoConCho(dp, plant.itemId)) {
      if (!f.khoDay) {
        f.khoDay = true;
        G.log(ctx, 'Linh nông ' + f.ten + ' ở ' + G.tenNoi(ctx, slot) + ': kho động phủ đã đầy, ngừng thu hoạch.', slot);
      }
      return false;
    }

    const isLong = isLongHerb(pItem);
    const isMut = Math.random() < info.mutChance;
    let actualYield = 2;
    let bonusId = null;
    if (isLong) {
      if (isMut && Math.random() < 0.35) actualYield = 3;
    } else if (isMut) {
      actualYield = 3 + info.maxYieldBonus;
      if (Math.random() < 0.20) {
        const cands = findBonusHerb(G, ctx, pItem);
        if (cands.length) bonusId = cands[Math.floor(Math.random() * cands.length)].id;
      }
    }

    let coGiong = false;
    if ((dp.kho[plant.itemId] ?? 0) > 0) {
      dp.kho[plant.itemId] -= 1;
      if (!dp.kho[plant.itemId]) delete dp.kho[plant.itemId];
      coGiong = true;
    } else if ((ctx.run.nhanVat?.tuiDo?.[plant.itemId] ?? 0) > 0) {
      ctx.run.nhanVat.tuiDo[plant.itemId] -= 1;
      if (ctx.run.nhanVat.tuiDo[plant.itemId] <= 0) {
        delete ctx.run.nhanVat.tuiDo[plant.itemId];
        if (Array.isArray(ctx.run.nhanVat.xepTui)) {
          const xi = ctx.run.nhanVat.xepTui.indexOf(plant.itemId);
          if (xi !== -1) ctx.run.nhanVat.xepTui[xi] = null;
        }
      }
      coGiong = true;
    }

    dp.kho[plant.itemId] = (dp.kho[plant.itemId] ?? 0) + actualYield;
    if (bonusId && G.khoConCho(dp, bonusId)) {
      dp.kho[bonusId] = (dp.kho[bonusId] ?? 0) + 1;
    }
    f.daThu = (f.daThu ?? 0) + actualYield;
    f.khoDay = false;

    if (coGiong) {
      plant.progress = 0;
      plant.feedCount = 0;
      plant.mutationBonus = 0;
      plant.lastTickYear = t;
      f.hetGiong = false;
    } else {
      garden.plants.splice(plantIdx, 1);
      if (!f.hetGiong) {
        f.hetGiong = true;
        G.log(ctx, 'Linh nông ' + f.ten + ' ở ' + G.tenNoi(ctx, slot) + ': đã thu hoạch ' + (pItem.ten ?? plant.itemId) + ' vào kho nhưng hết giống trồng lại.', slot);
      }
    }
    return true;
  }

  function chamMot7x7(G, ctx, slot, f) {
    const dp = G.dp(ctx, slot);
    if (!dp) {
      G.log(ctx, 'Linh nông ' + f.ten + ': động phủ không còn, đã rời đi.', slot);
      return false;
    }
    const nam = ctx.run.nam;
    let t = Math.min(f.namXuLy ?? nam, nam);
    const garden = ctx.run?.tuNgheLinhDien?.gardens?.[String(slot)];

    if (garden && Array.isArray(garden.plants)) {
      for (let i = 0; i < garden.plants.length; i++) {
        const p = garden.plants[i];
        if (p.lastTickYear == null || p.lastTickYear < t) p.lastTickYear = t;
      }
      const boQua = new Set();

      for (let vong = 0; vong < VONG_TOI_DA; vong++) {
        const namMoi = Math.floor(t + EPS) + 1;
        let idxChin = -1;
        let lucChin = Infinity;

        if (!f.dung) {
          garden.plants.forEach((p, i) => {
            if (boQua.has(p) || !trongDuoc(G, ctx, f, p.itemId)) return;
            if ((p.progress ?? 0) >= 1) {
              if (t < lucChin) { lucChin = t; idxChin = i; }
              return;
            }
            const info = calcPlant7x7Info(G, ctx, garden, p, f);
            const moc = t + (1 - (p.progress ?? 0)) * (info.baseYears / info.effectiveSpeed);
            if (moc < lucChin) { lucChin = moc; idxChin = i; }
          });
        }

        const nextT = Math.min(nam, namMoi, idxChin >= 0 ? lucChin : Infinity);
        const dt = Math.max(0, nextT - t);

        if (dt > 0) {
          for (let i = 0; i < garden.plants.length; i++) {
            const p = garden.plants[i];
            if ((p.progress ?? 0) < 1) {
              const info = calcPlant7x7Info(G, ctx, garden, p, f);
              p.progress = Math.min(1, (p.progress ?? 0) + (dt * info.effectiveSpeed) / info.baseYears);
            }
            p.lastTickYear = nextT;
          }
          t = nextT;
        }

        if (idxChin >= 0 && Math.abs(t - lucChin) <= EPS && t <= nam + EPS) {
          const p = garden.plants[idxChin];
          if (!thuVaTrongLai7x7(G, ctx, slot, f, dp, garden, idxChin, t)) boQua.add(p);
          continue;
        }

        if (t >= nam - EPS && namMoi > nam + EPS) break;

        if (Math.abs(t - namMoi) <= EPS && namMoi <= nam + EPS) {
          if (f.dung) {
            if (t > f.dung.han + EPS) break;
            continue;
          }
          if (t <= (f.traDen ?? 0) + EPS) continue;
          const luongNam = LUONG[f.cg];
          if ((dp.formationFund ?? 0) >= luongNam) {
            dp.formationFund -= luongNam;
            f.traDen = t;
            f.daTra = (f.daTra ?? 0) + luongNam;
          } else {
            f.dung = { tu: t, han: t + NAM_CHO_GIA_HAN[f.cg] };
            G.log(ctx, 'Linh nông ' + f.ten + ' ở ' + G.tenNoi(ctx, slot) + ': quỹ trận nhãn thiếu ' + luongNam + ' linh thạch lương năm nay, ngừng việc chờ gia hạn trước năm ' + Math.floor(f.dung.han) + '.', slot);
          }
        }
      }
    }

    f.namXuLy = nam;
    if (f.dung && nam > f.dung.han + EPS) {
      G.log(ctx, 'Linh nông ' + f.ten + ' chờ gia hạn quá ' + NAM_CHO_GIA_HAN[f.cg] + ' năm, đã rời đi.', slot);
      return false;
    }
    return true;
  }

  function taoUngVien(rand, cgNguoiChoi) {
    const cgMax = Math.max(1, Math.min(5, cgNguoiChoi));
    const pick = (a) => a[Math.floor(rand() * a.length) % a.length];
    return Array.from({ length: SO_UNG_VIEN }, () => {
      const cg = 1 + (Math.floor(rand() * cgMax) % cgMax);
      const range = PCT[cg];
      return { ten: pick(HO) + ' ' + pick(TEN), cg, pct: Math.round(range[0] + rand() * (range[1] - range[0])) };
    });
  }

  function taoG(tt) {
    const C = tt.core;
    const DP = C['progress/dong_phu'];
    const P = C['character/pham'];
    const K = C['kernel/context'];
    const N = C['world/noi'];
    return {
      item: (ctx, id) => ctx.content.items.get(id),
      phamSo: (it) => P.phamSo(it),
      dp: (ctx, slot) => DP.dongPhuTai(ctx, slot),
      khoConCho: (dp, id) => DP.khoConCho(dp, id),
      khoSucChua: (dp) => DP.khoSucChua(dp),
      tenNoi: (ctx, slot) => N.tenNoi(ctx, ctx.run, slot),
      log: (ctx, text, slot) => { try { K.log(ctx, text, 'system', undefined, { group: 'nha', slot }); } catch {} },
      loi: (msg) => new K.LoiNguoiChoi(msg),
    };
  }
  const existingMod = (window.tuTienMods ??= new Array()).find((m) => m && m.id === MOD_ID);
  if (existingMod) {
    const origBoot = existingMod.boot?.bind(existingMod);
    const origReady = existingMod.ready?.bind(existingMod);

    existingMod.boot = function (tt, mod) {
      if (origBoot) origBoot(tt, mod);
      let G;
      const g = () => (G ??= taoG(tt));
      const canDungTai = (G, ctx, slot) => {
        if (!slot || ctx.run.viTri !== slot || !G.dp(ctx, slot)) throw G.loi('Phải đứng trong động phủ đó mới làm được việc này.');
        return G.dp(ctx, slot);
      };

      mod.addAction('ldqg_cham', (ctx, _a, h) => {
        const d = docData(h);
        if (!Object.keys(d.nong).length) return 'khong_tick';
        for (const slot of Object.keys(d.nong)) {
          if (!chamMot7x7(g(), ctx, slot, d.nong[slot])) delete d.nong[slot];
        }
        h.setData(d);
        return 'khong_tick';
      });

      mod.addAction('ldqg_roll', (ctx, { slot }, h) => {
        canDungTai(g(), ctx, slot);
        const d = docData(h);
        if (d.nong[slot]) throw g().loi('Động phủ này đã có linh nông.');
        const nv = ctx.run.nhanVat;
        const phi = Number(mod.options?.phi_roll ?? 20);
        if (d.ungVien[slot] && phi > 0) {
          if (nv.linhThach < phi) throw g().loi('Thiếu ' + (phi - nv.linhThach) + ' linh thạch để tìm người khác.');
          nv.linhThach -= phi;
        }
        d.ungVien[slot] = taoUngVien(() => h.random(), nv.canhGioi);
        h.setData(d);
        return 'khong_tick';
      });

      mod.addAction('ldqg_thue', (ctx, { slot, idx }, h) => {
        canDungTai(g(), ctx, slot);
        const d = docData(h);
        if (d.nong[slot]) throw g().loi('Động phủ này đã có linh nông.');
        const uv = d.ungVien[slot]?.[idx];
        if (!uv) throw g().loi('Không còn ứng viên này.');
        const phi = phiThue(uv.cg);
        const nv = ctx.run.nhanVat;
        if (nv.linhThach < phi) throw g().loi('Thiếu ' + (phi - nv.linhThach) + ' linh thạch tiền thuê.');
        nv.linhThach -= phi;
        const nam = ctx.run.nam;
        const f = { ...uv, namThue: nam, traDen: nam + NAM_TRA_TRUOC[uv.cg], namXuLy: nam };
        d.nong[slot] = f;
        delete d.ungVien[slot];
        g().log(ctx, 'Linh nông ' + f.ten + ' (' + CANH_GIOI[f.cg] + ') nhận chăm bàn cờ Linh Điền 7×7, đã trả trước ' + NAM_TRA_TRUOC[uv.cg] + ' năm lương (' + phi + ' linh thạch).', slot);
        chamMot7x7(g(), ctx, slot, f);
        h.setData(d);
        return 'khong_tick';
      });

      mod.addAction('ldqg_gia_han', (ctx, { slot }, h) => {
        const dp = canDungTai(g(), ctx, slot);
        const d = docData(h);
        const f = d.nong[slot];
        if (!f?.dung) throw g().loi('Linh nông không chờ gia hạn.');
        const nam = ctx.run.nam;
        if (nam > f.dung.han + EPS) throw g().loi('Đã quá hạn, linh nông đã đi.');
        const soNam = Math.max(1, Math.floor(nam + EPS) - f.dung.tu + 1);
        const no = soNam * LUONG[f.cg];
        if ((dp.formationFund ?? 0) < no) throw g().loi('Quỹ trận nhãn cần ' + no + ' linh thạch, mới có ' + Math.floor(dp.formationFund ?? 0) + '.');
        dp.formationFund -= no;
        f.daTra = (f.daTra ?? 0) + no;
        f.traDen = Math.floor(nam + EPS);
        f.dung = undefined;
        f.namXuLy = nam;
        g().log(ctx, 'Linh nông ' + f.ten + ' nhận ' + no + ' linh thạch lương còn nợ, làm tiếp.', slot);
        chamMot7x7(g(), ctx, slot, f);
        h.setData(d);
        return 'khong_tick';
      });

      mod.addAction('ldqg_duoi', (ctx, { slot }, h) => {
        canDungTai(g(), ctx, slot);
        const d = docData(h);
        const f = d.nong[slot];
        if (!f) return 'khong_tick';
        delete d.nong[slot];
        g().log(ctx, 'Cho linh nông ' + f.ten + ' nghỉ việc.', slot);
        h.setData(d);
        return 'khong_tick';
      });

      mod.addEffect('tu_nghe_tai_cau_truc_mo_quan_gia', (_v, ctx) => {
        try { tt.core['world/teleport']?.keepOpenQuietly?.(ctx); } catch {}
        setTimeout(() => { try { mod.ui.openPanel('quan_gia'); } catch {} }, 0);
      });

      mod.patchContent({
        'ev.dong_phu': {
          choices: {
            $append: new Array({ text: 'Linh nông', effects: new Array({ tu_nghe_tai_cau_truc_mo_quan_gia: true }) }),
          },
        },
      });
    };

    existingMod.ready = function (tt, mod) {
      if (origReady) origReady(tt, mod);
      const act = (ten, args) => {
        try { tt.game.modAction(MOD_ID, ten, args ?? {}); return true; } catch (e) { tt.ui.toast(String(e?.message ?? e)); return false; }
      };
      const coNong = () => Object.keys(tt.state().run?.modData?.[MOD_ID]?.nong ?? {}).length > 0;
      let henCham = false;
      const cham = () => {
        if (henCham) return;
        henCham = true;
        setTimeout(() => {
          henCham = false;
          if (!coNong()) return;
          try { tt.game.modAction(MOD_ID, 'ldqg_cham', {}); } catch {}
        }, 0);
      };
      tt.on('timePass', cham);
      tt.on('notice', ({ text }) => { if (typeof text === 'string' && text.startsWith('Linh nông')) tt.ui.toast(text); });
      cham();

      mod.ui.addPanel({
        id: 'quan_gia',
        title: 'Linh Điền Quản Gia (Bàn cờ 7×7)',
        mount(el, tt) {
          const kit = tt.ui.kit;
          const G = taoG(tt);
          const tenVat = (ctx, id) => G.item(ctx, id)?.ten ?? id;

          function moThue(slot) {
            const d0 = tt.state().run?.modData?.[MOD_ID] ?? {};
            if (!d0.ungVien?.[slot] && !act('ldqg_roll', { slot })) return;
            const phi = Number(mod.options?.phi_roll ?? 20);
            let h;
            h = kit.modal({
              title: 'Thuê linh nông',
              size: 'md',
              mount(el) {
                const ve = () => {
                  el.replaceChildren();
                  const d = tt.state().run?.modData?.[MOD_ID] ?? {};
                  const ds = d.ungVien?.[slot] ?? new Array();
                  el.append(kit.richText({ text: 'Linh thạch trong túi: ' + (tt.state().run?.nhanVat.linhThach ?? 0) + '. Tiền thuê = trả trước lương nhiều năm.' }));
                  ds.forEach((uv, idx) => {
                    const hang = document.createElement('div');
                    hang.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0';
                    const mo = document.createElement('div');
                    mo.append(kit.richText({
                      text: uv.ten + ' · ' + CANH_GIOI[uv.cg] + ' · rút ngắn ' + uv.pct + '% · tới phẩm ' + PHAM[phamToiDa(uv.cg)] + ' · lương ' + LUONG[uv.cg] + '/năm · chờ gia hạn ' + NAM_CHO_GIA_HAN[uv.cg] + ' năm',
                    }));
                    hang.append(mo);
                    hang.append(kit.button({
                      text: 'Thuê (' + phiThue(uv.cg) + ' linh thạch, ' + NAM_TRA_TRUOC[uv.cg] + ' năm)', kind: 'chinh',
                      onClick: () => { if (act('ldqg_thue', { slot, idx }) && tt.state().run?.modData?.[MOD_ID]?.nong?.[slot]) h?.close(); },
                    }));
                    el.append(hang);
                  });
                  el.append(kit.button({ text: 'Tìm người khác (' + phi + ' linh thạch)', kind: 'phu', onClick: () => { act('ldqg_roll', { slot }); ve(); } }));
                };
                ve();
              },
              buttons: new Array({ text: 'Đóng' }),
            });
          }

          function ve() {
            el.replaceChildren();
            const s = tt.state();
            if (!s.run) { el.append(kit.empty({ text: 'Chưa vào kiếp.' })); return; }
            const ctx = tt.game.readCtx();
            if (!ctx) return;
            const d = s.run.modData?.[MOD_ID] ?? {};
            const slot = G.dp(ctx, ctx.run.viTri) ? String(ctx.run.viTri) : undefined;
            if (!slot) {
              el.append(kit.richText({ text: 'Đứng trong động phủ của mình để thuê và quản lý linh nông.' }));
              return;
            }
            const dp = G.dp(ctx, slot);
            const f = d.nong?.[slot];
            const garden = ctx.run?.tuNgheLinhDien?.gardens?.[slot];

            el.append(kit.section({ title: G.tenNoi(ctx, slot) }));
            if (!f) {
              el.append(kit.richText({ text: 'Chưa có linh nông. Thuê linh nông để tự động thu hoạch cây chín trên bàn cờ 7×7 vào kho và gieo lại đúng vị trí cũ.' }));
              el.append(kit.button({ text: 'Thuê linh nông', kind: 'chinh', onClick: () => moThue(slot) }));
              return;
            }
            el.append(kit.row({ label: 'Linh nông', value: f.ten + ' · ' + CANH_GIOI[f.cg] }));
            el.append(kit.row({ label: 'Hiệu suất & Phẩm cấp', value: 'Rút ngắn ' + f.pct + '% · trồng tới ' + PHAM[phamToiDa(f.cg)] }));
            el.append(kit.row({ label: 'Lương & Quỹ trận nhãn', value: LUONG[f.cg] + ' LT/năm (trả tới năm ' + Math.floor(f.traDen) + ') · Quỹ hiện có ' + Math.floor(dp.formationFund ?? 0) + ' LT' }));
            if (f.dung) {
              el.append(kit.badge({ text: 'Ngừng việc: chờ gia hạn trước năm ' + Math.floor(f.dung.han), tone: 'red' }));
              el.append(kit.button({ text: 'Gia hạn (trả lương nợ từ quỹ)', kind: 'chinh', onClick: () => act('ldqg_gia_han', { slot }) }));
            } else if (f.khoDay) {
              el.append(kit.badge({ text: 'Kho động phủ đầy, ngừng thu', tone: 'red' }));
            } else {
              el.append(kit.badge({ text: 'Đang đồng bộ Bàn cờ 7×7 (Đã thu ' + (f.daThu ?? 0) + ' cây)', tone: 'green' }));
            }

            if (garden && Array.isArray(garden.plants) && garden.plants.length) {
              el.append(kit.section({ title: 'Cây đang chăm sóc trên Bàn cờ 7×7' }));
              for (let i = 0; i < garden.plants.length; i++) {
                const p = garden.plants[i];
const info = calcPlant7x7Info(G, ctx, garden, p, f.dung ? null : f);
const conNam = Math.max(0, (1 - (p.progress ?? 0)) * (info.baseYears / info.effectiveSpeed));

const ok = trongDuoc(G, ctx, f, p.itemId);
el.append(kit.row({
label: tenVat(ctx, p.itemId) + ' (' + (p.cells?.length || 1) + ' ô)' + (ok ? '' : ' [vượt phẩm]'),
value: (p.progress ?? 0) >= 1
  ? 'đã chín'
  : ('còn ' + (Number.isInteger(conNam) ? String(conNam) : lamTron(conNam, 1).toFixed(1).replace(/\.0$/, '')) + ' năm (' + lamTron(info.effectiveSpeed, 2) + 'x' + (info.chamTran ? ' · trần 80%' : '') + ')'),


}));
}
} else {
el.append(kit.richText({ text: 'Bàn cờ 7×7 chưa có cây. Vào Sơn trang → Linh điền để xếp hình cây, linh nông sẽ tự chăm sóc.' }));
}
el.append(kit.button({
text: 'Cho nghỉ việc', kind: 'phu',
onClick: async () => {
const ok = await tt.ui.confirm({ title: 'Cho nghỉ việc', text: f.ten + ' sẽ rời đi, tiền lương đã trả không hoàn lại.', ok: 'Cho nghỉ' });
if (ok) act('ldqg_duoi', { slot });
},
}));
}
ve();
let khoaCu = '';
const huy = tt.subscribe((s) => {
const r = s.run;
const k = r ? [r.nam, r.viTri, r.nhanVat.linhThach, JSON.stringify(r.modData?.[MOD_ID] ?? null), JSON.stringify(r.tuNgheLinhDien?.gardens?.[r.viTri]?.plants ?? null)].join('_') : '';
if (k !== khoaCu) { khoaCu = k; ve(); }
});
return () => huy?.();
},
});
};
}
})();