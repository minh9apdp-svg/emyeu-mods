// Tông chủ di tông 2.2.0 — Tông chủ Vạn Thú Sơn Trang.
//
// - Xuất thân origin.tong_chu_di_tong_tong_chu (content/player), pool bốc gốc,
//   điểm xuất phát lọc loại "rung" nên game bốc một khu rừng ngẫu nhiên.
// - Bọc core/kernel/run.createRun: công tắc đảm bảo bật thì ép xuất thân
//   (trừ mã kiếp). Sau khi game tạo kiếp, nếu đúng xuất thân này thì gọi
//   hàm lập tông GỐC core/admin/found.foundPlayerSect(ctx, 'wild',
//   { name: 'Vạn Thú Sơn Trang', invite: [] }): tông môn mới hoàn toàn
//   (lớp phủ origin 'player', đời FOUND_P, người chơi ngồi leader.0, quản lý
//   createAdmin, kho khởi đầu theo luật gốc), không kế thừa tông cũ nào.
// - Bỏ điều kiện lập tông chỉ cho lần khởi tạo này (setBalance chỉ dùng
//   được ở pha boot nên không dùng): bọc core/admin/found.foundBlock và
//   canFoundSect bằng cờ nội bộ dangLapSonTrang — cờ bật mới trả không
//   chặn (bỏ Nguyên Anh, khoảng cách, vị trí, linh thạch), ngoài ra gọi
//   hàm gốc nguyên trạng. Chi phí/năm dựng: tạm hạ FOUND_COST.wild và
//   FOUND_YEARS.wild trong bảng cân bằng rồi khôi phục, kèm hoàn lại mọi
//   linh thạch bị trừ và trừ tuổi đã trôi nếu bảng bị đóng băng.
// - Vạn Thú Ngự Ấn (gộp từ mod van_thu_ngu, giữ nguyên id/hiệu ứng) trao
//   thẳng vào túi người chơi qua applyEffects add_item: bảo vật cá nhân của
//   tông chủ, không vào kho tông môn, không cấp đệ tử, cờ sở hữu lưu trong
//   run.flags theo nhân vật/kiếp, không theo ID tông môn.
// - Chết là sơn trang tan theo chủ: sự kiện lifeEnd xóa Vạn Thú Sơn Trang
//   khỏi thế giới (finishDestroy gốc + dọn sạch bản ghi lớp phủ), kiếp sau
//   lập mới tinh. Lưới đỡ: lúc tạo kiếp mới bằng xuất thân này, nếu sơn
//   trang cũ còn sót thì xóa trước khi lập. Nhận diện theo TÊN (kể cả hậu
//   tố Nhị/Tam... do bản cũ lập nhầm): tên này không có trong dữ liệu tông
//   gốc của game (đã kiểm CSV the_luc 0.3.5k) nên mọi thế lực mang tên này
//   đều do mod tạo — bản 2.1.1 lọc thêm origin 'player' nên nhận diện hụt
//   dữ liệu thật, sinh ra "Vạn Thú Sơn Trang Nhị". Tải save giữa kiếp
//   không xóa/lập lại.
(() => {
  'use strict';
  const MOD_ID = 'tong_chu_di_tong';
  const ORIGIN_SHORT = 'tong_chu_di_tong_tong_chu';
  const SECT_NAME = 'Vạn Thú Sơn Trang';
  const ITEM_ID = 'item.van_thu_ngu_an';
  const EGG_ID = 'item.tong_chu_di_tong_trung_linh_mieu';
  const LS_KEY = 'tong_chu_di_tong:dam-bao';
  const FLAG_SECT = 'tong_chu_di_tong_sect';
  const FLAG_SEAL = 'tong_chu_di_tong_an';
  const FLAG_EGG = 'tong_chu_di_tong_trung';
  let dangLapSonTrang = false; // cờ bỏ chặn lập tông, chỉ bật lúc khởi tạo sơn trang

  const guaranteeOn = () => {
    try { return localStorage.getItem(LS_KEY) === '1'; } catch (e) { return false; }
  };
  const setGuarantee = (on) => {
    try { localStorage.setItem(LS_KEY, on ? '1' : '0'); } catch (e) { /* bỏ qua */ }
  };

  function makeCtx(tt, env, meta, run) {
    const Rng = tt.core['kernel/rng'].Rng;
    const seed = String(run.seed || 'tong_chu_di_tong');
    return {
      ...env,
      run,
      meta,
      rng: Rng.fromSeed(seed + ':tong_chu_di_tong'),
      rngFor: (key) => Rng.fromSeed(seed + ':' + key),
    };
  }

  function foundSect(tt, mod, env, meta, run, name) {
    const found = tt.core['admin/found'];
    const bal = tt.core['balance/admin'] || {};
    const ctx = makeCtx(tt, env, meta, run);
    const nv = run.nhanVat;
    const stonesBefore = nv.linhThach || 0;
    const tuoiBefore = nv.tuoi || 0;
    // Tạm hạ chi phí/năm dựng đường wild (khôi phục ngay sau); nếu bảng
    // cân bằng bị đóng băng thì phần hoàn linh thạch/tuổi bên dưới đỡ.
    const costTbl = bal.FOUND_COST || null;
    const yearsTbl = bal.FOUND_YEARS || null;
    const costOld = costTbl ? costTbl.wild : undefined;
    const yearsOld = yearsTbl ? yearsTbl.wild : undefined;
    let result;
    dangLapSonTrang = true;
    try {
      try { if (costTbl) costTbl.wild = 0; } catch (e) { /* đóng băng */ }
      try { if (yearsTbl) yearsTbl.wild = 0; } catch (e) { /* đóng băng */ }
      // Đủ linh thạch cho tổng lập tông để hàm gốc không trừ âm.
      try {
        const total = typeof found.foundTotal === 'function' ? found.foundTotal('wild') : 0;
        if (total > (nv.linhThach || 0)) {
          tt.core['kernel/effects'].addStones(ctx, total - (nv.linhThach || 0));
        }
      } catch (e) { /* foundBlock đã được bỏ chặn, cứ gọi tiếp */ }
      result = found.foundPlayerSect(ctx, 'wild', { name: name || SECT_NAME, invite: [] });
    } finally {
      dangLapSonTrang = false;
      try { if (costTbl && costOld !== undefined) costTbl.wild = costOld; } catch (e) { /* bỏ qua */ }
      try { if (yearsTbl && yearsOld !== undefined) yearsTbl.wild = yearsOld; } catch (e) { /* bỏ qua */ }
      // Hoàn linh thạch đã bị trừ và tuổi đã trôi trong lúc dựng.
      try {
        const spent = stonesBefore - (nv.linhThach || 0);
        if (spent > 0) tt.core['kernel/effects'].addStones(ctx, spent);
      } catch (e) { mod.log('Hoàn linh thạch lập tông lỗi: ' + e.message); }
      if ((nv.tuoi || 0) > tuoiBefore) nv.tuoi = tuoiBefore;
    }
    if (result && result.key) {
      run.flags[FLAG_SECT] = result.key;
      mod.log('Đã lập ' + (name || SECT_NAME) + ' (khóa ' + result.key + '), người chơi là tông chủ.');
      return true;
    }
    mod.log('Chưa lập được ' + (name || SECT_NAME) + ': ' + ((result && result.why) || 'không rõ lý do'));
    return false;
  }


  // Sơn trang do mod tạo còn trong thế giới: nhận diện theo tên, kể cả
  // hậu tố đời (Nhị/Tam/.../số) do bản cũ lập nhầm. Tên gốc không thuộc
  // dữ liệu tông môn của game nên không sợ xóa nhầm tông NPC.
  const SECT_NAME_RE = /^Vạn Thú Sơn Trang( (Nhị|Tam|Tứ|Ngũ|Lục|Thất|Bát|Cửu|\d+))?$/;
  function ownSects(run, mod) {
    const ov = run.factionOverlay || {};
    const found = [];
    for (const k of Object.keys(ov)) {
      const e = ov[k];
      if (!e || typeof e.name !== 'string') continue;
      if (e.name.includes('Sơn Trang')) {
        if (mod) mod.log('Quét sơn trang: khóa ' + k + ', tên "' + e.name
          + '", kind ' + (e.kind || '?') + ', origin ' + (e.origin || '?')
          + ', slot ' + (e.slot || '?') + '.');
      }
      if (SECT_NAME_RE.test(e.name.trim())) found.push({ key: k, slot: e.slot, name: e.name });
    }
    if (mod && !found.length) mod.log('Quét sơn trang: không thấy thế lực nào mang tên Vạn Thú Sơn Trang trong lớp phủ.');
    return found;
  }

  // Xóa hẳn một sơn trang khỏi thế giới: finishDestroy gốc xử lý diệt vong
  // (bỏ quan hệ/chuyện đang diễn, thành viên thật thành dư đảng mất ghế,
  // nơi chốn thành phế tích), rồi dọn mọi bản ghi còn lại để không sót
  // tham chiếu hỏng. Đệ tử/thành viên cũ thành tán tu (gỡ theLuc).
  function deleteSect(tt, mod, ctx, run, key, slot) {
    let members = 0;
    try {
      const life = tt.core['world/faction_life'];
      if (life && typeof life.finishDestroy === 'function'
        && !(run.factionLive && run.factionLive[key] && run.factionLive[key].fallen)) {
        life.finishDestroy(ctx, key, undefined, true);
      }
    } catch (e) { mod.log('finishDestroy sơn trang lỗi: ' + e.message); }
    const del = (obj, k) => { if (obj && k in obj) delete obj[k]; };
    const delPairKeys = (obj) => {
      if (!obj) return;
      for (const k of Object.keys(obj)) {
        if (k.split('|').includes(key)) delete obj[k];
      }
    };
    del(run.factionOverlay, key);
    del(run.factionLive, key);
    del(run.factionSeats, key);
    del(run.admin, key);
    del(run.adminLeft, key);
    del(run.factionTitles, key);
    del(run.diploRefused, key);
    delPairKeys(run.factionRel);
    delPairKeys(run.truces);
    delPairKeys(run.marriageLinks);
    if (run.holdingChanges) {
      for (const k of Object.keys(run.holdingChanges)) {
        if (run.holdingChanges[k] === key) delete run.holdingChanges[k];
      }
    }
    if (Array.isArray(run.destroyedSects)) {
      run.destroyedSects = run.destroyedSects.filter((d) => d && d.slot !== slot && d.slot !== key);
    }
    if (slot) {
      if (run.noiChon && run.noiChon[slot]) delete run.noiChon[slot].biDiet;
      del(run.sectScale, slot);
      del(run.tournamentWinners, slot);
      if (Array.isArray(run.factionRealized)) {
        run.factionRealized = run.factionRealized.filter((x) => x !== slot);
      }
    }
    if (run.leftSect && run.leftSect.key === key) delete run.leftSect;
    if (run.lostSect && (run.lostSect.sect === key || run.lostSect.sect === slot)) delete run.lostSect;
    // Thành viên cũ: gỡ thuộc tông, thành tán tu, không tham chiếu tông đã xóa.
    const npcs = run.npcs || run.npc || {};
    for (const id of Object.keys(npcs)) {
      const n = npcs[id];
      if (n && (n.theLuc === key || (slot && n.theLuc === slot))) {
        delete n.theLuc;
        members++;
      }
    }
    // Tư cách thành viên của người chơi nếu còn trỏ vào sơn trang đã xóa.
    if (run.tongMon && slot && run.tongMon.slot === slot) delete run.tongMon;
    if (run.flags && slot && run.flags.mon_phai === slot) delete run.flags.mon_phai;
    try {
      const fs = tt.core['world/faction_state'];
      if (fs && typeof fs.invalidateOverlayIndex === 'function') fs.invalidateOverlayIndex(run);
    } catch (e) { /* chỉ mục dựng lại lười */ }
    try {
      const f = tt.core['world/faction'];
      if (f && typeof f.resetFactionChains === 'function') f.resetFactionChains(key);
    } catch (e) { /* bỏ qua */ }
    mod.log('Đã xóa sơn trang cũ khỏi thế giới (khóa ' + key
      + '); ' + members + ' thành viên cũ thành tán tu.');
    return members;
  }

  function deleteOwnSects(tt, mod, ctx, run) {
    let n = 0;
    for (const s of ownSects(run, mod)) { deleteSect(tt, mod, ctx, run, s.key, s.slot); n++; }
    return n;
  }

  // Tên lập tông: còn thế lực NPC sống trùng tên thì thêm hậu tố đời.
  function freeSectName(tt, ctx, run, mod0) {
    const found = tt.core['admin/found'];
    const taken = (name) => {
      try {
        if (found && typeof found.nameTaken === 'function') return found.nameTaken(ctx, name);
      } catch (e) { /* xét tay bên dưới */ }
      const ov = run.factionOverlay || {};
      return Object.keys(ov).some((k) => ov[k] && ov[k].name === name
        && !(run.factionLive && run.factionLive[k] && run.factionLive[k].fallen));
    };
    if (!taken(SECT_NAME)) return SECT_NAME;
    // Tên vẫn bị giữ dù đã dọn lớp phủ: ghi chẩn đoán để lần sau biết ngay
    // bản ghi cũ nằm ở đâu (nameTaken xét cả tông gốc lẫn lớp phủ).
    try { ownSects(run, mod0); } catch (e) { /* bỏ qua */ }
    const suffixes = [' Nhị', ' Tam', ' Tứ', ' Ngũ', ' Lục', ' Thất', ' Bát', ' Cửu'];
    for (const suf of suffixes) {
      if (!taken(SECT_NAME + suf)) return SECT_NAME + suf;
    }
    for (let i = 10; i < 100; i++) {
      if (!taken(SECT_NAME + ' ' + i)) return SECT_NAME + ' ' + i;
    }
    return SECT_NAME;
  }


  // Gỡ nhân vật kiếp mới khỏi mọi thế lực cũ trước khi lập sơn trang.
  // Thế giới sống giữ ghế PLAYER_SEAT ('player') trong factionSeats và
  // tongMon/mon_phai qua các kiếp: tông người chơi tự lập kiếp trước
  // (ví dụ Thái Long Phái) vẫn trỏ ghế Trưởng lão vào nhân vật mới.
  // Chỉ gỡ nhân vật khỏi tông cũ — tông cũ sống tiếp với NPC, ghế trống
  // ghi { resumeYear } để chuỗi người ảo nối lại theo luật gốc.
  function detachFromOldFactions(tt, mod, ctx, run) {
    const nameOf = (key) => {
      const ov = (run.factionOverlay || {})[key];
      return (ov && ov.name) || key;
    };
    let detached = false;
    const ranks = ['Tạp dịch', 'Ngoại môn', 'Nội môn', 'Chân truyền', 'Trưởng lão'];
    if (run.tongMon) {
      mod.log('Vào kiếp còn dính tông cũ: ' + nameOf(run.tongMon.slot)
        + ' (slot ' + run.tongMon.slot + ', bậc '
        + (ranks[run.tongMon.capBac] || run.tongMon.capBac) + '). Đang gỡ…');
      try {
        const tm = tt.core['progress/tong_mon'];
        if (tm && typeof tm.roiMonPhai === 'function') tm.roiMonPhai(ctx, true);
      } catch (e) { mod.log('roiMonPhai lỗi: ' + e.message); }
      if (run.tongMon) delete run.tongMon;
      detached = true;
    }
    if (run.flags && run.flags.mon_phai) {
      mod.log('Gỡ cờ mon_phai cũ: ' + run.flags.mon_phai + '.');
      delete run.flags.mon_phai;
    }
    let seats = 0;
    const fs = run.factionSeats || {};
    for (const key of Object.keys(fs)) {
      const table = fs[key] || {};
      for (const seat of Object.keys(table)) {
        if (table[seat] === 'player') {
          table[seat] = { resumeYear: run.nam || 0 };
          seats++;
          mod.log('Gỡ ghế ' + seat + ' của người chơi tại ' + nameOf(key)
            + ' (khóa ' + key + '); tông cũ sống tiếp, ghế chờ người khác lấp.');
        }
      }
    }
    // Quyền quản lý thế lực cũ (admin = người chơi đứng đầu) cũng gỡ,
    // để chỉ còn ghế tông chủ sơn trang mới sau khi lập.
    if (run.admin) {
      for (const key of Object.keys(run.admin)) {
        mod.log('Gỡ quyền quản lý thế lực cũ: ' + nameOf(key) + ' (khóa ' + key + ').');
        delete run.admin[key];
      }
    }
    if (!seats && !detached) mod.log('Kiểm tra quan hệ cũ: nhân vật sạch, không dính thế lực nào.');
    return seats;
  }

  function grantSeal(tt, mod, env, meta, run) {
    if (run.flags[FLAG_SEAL]) return;
    const ctx = makeCtx(tt, env, meta, run);
    tt.core['kernel/effects'].applyEffects([{ add_item: ITEM_ID }], ctx);
    run.flags[FLAG_SEAL] = 'player'; // sở hữu theo nhân vật, không theo tông môn
    mod.log('Đã trao Vạn Thú Ngự Ấn cho tông chủ (bảo vật cá nhân).');
  }

  function grantEgg(tt, mod, env, meta, run) {
    if (run.flags[FLAG_EGG]) return;
    const ctx = makeCtx(tt, env, meta, run);
    tt.core['kernel/effects'].applyEffects([{ add_item: EGG_ID }], ctx);
    run.flags[FLAG_EGG] = 'player'; // bảo vật cá nhân như Ấn
    mod.log('Đã trao Trứng Linh Miêu cho tông chủ (ấp nở bằng cơ chế ngự linh gốc).');
  }

  function initLife(tt, mod, env, meta, run) {
    if (!run || !run.nhanVat || run.nhanVat.xuatThan !== ORIGIN_SHORT) return;
    run.flags = run.flags || {};
    try {
      if (!run.flags[FLAG_SECT]) {
        // Lưới đỡ: sơn trang kiếp trước còn sót thì xóa sạch, lập mới tinh.
        const ctx = makeCtx(tt, env, meta, run);
        detachFromOldFactions(tt, mod, ctx, run);
        if (deleteOwnSects(tt, mod, ctx, run) > 0) {
          mod.log('Sơn trang kiếp trước đã tan theo chủ cũ; lập lại từ đầu.');
        }
        foundSect(tt, mod, env, meta, run, freeSectName(tt, ctx, run, mod));
      }
    } catch (e) {
      mod.log('Lập ' + SECT_NAME + ' lỗi: ' + e.message);
    } finally {
      // Ấn trao độc lập: lập tông lỗi vẫn nhận Ấn đúng 1 lần.
      try { grantSeal(tt, mod, env, meta, run); }
      catch (e) { mod.log('Trao Vạn Thú Ngự Ấn lỗi: ' + e.message); }
      try { grantEgg(tt, mod, env, meta, run); }
      catch (e) { mod.log('Trao Trứng Linh Miêu lỗi: ' + e.message); }
    }
  }

  // ── Cốt truyện "Di tông phục hưng" ─────────────────────────────────────
  // Tiến trình lưu run.flags (theo kiếp, chết/đầu thai reset): stage 0..11,
  // lua (an_nhan/phuc_thu), ket (thang/thua/hoa), nam bắt đầu, cho_den (năm
  // hết hạn câu giờ). Mốc nối theo tiến triển thật: cảnh giới, số thành
  // viên sơn trang, uy danh tông, linh miêu nở/tiến hóa, năm trôi; mọi mốc
  // đều có đường dự phòng theo năm/cảnh giới để không chặn tiến trình.
  const FLAG_STORY = 'tong_chu_di_tong_story_stage';
  const FLAG_STORY_LUA = 'tong_chu_di_tong_story_lua';
  const FLAG_STORY_KET = 'tong_chu_di_tong_story_ket';
  const FLAG_STORY_NAM = 'tong_chu_di_tong_story_nam';
  const FLAG_STORY_CHO = 'tong_chu_di_tong_story_cho_den';
  let storyMod = null;
  let storyLastTry = -999;

  function storyMembers(run) {
    const key = run.flags && run.flags[FLAG_SECT];
    const slot = key && run.factionOverlay && run.factionOverlay[key]
      ? run.factionOverlay[key].slot : null;
    let n = 0;
    const npcs = run.npc || {};
    for (const id of Object.keys(npcs)) {
      const p = npcs[id];
      if (p && (p.theLuc === key || (slot && p.theLuc === slot))) n++;
    }
    return n;
  }
  function storyPrestige(run) {
    const key = run.flags && run.flags[FLAG_SECT];
    const a = key && run.admin ? run.admin[key] : null;
    return a && typeof a.prestige === 'number' ? a.prestige : 0;
  }
  function storyCat(run) {
    const fams = (run.nhanVat && run.nhanVat.familiars) || [];
    return fams.find((f) => f && typeof f.template === 'string'
      && f.template.includes('linh_mieu')) || fams[0] || null;
  }
  const STORY_BEATS = [
    null,
    { id: 'ev.tong_chu_di_tong_dung_son_mon', chuong: 'Chương 1 · Dựng lại sơn môn',
      muc: 'Sống sót qua những năm đầu hoặc bước vào Luyện Khí, rồi dựng lại sơn môn.' },
    { id: 'ev.tong_chu_di_tong_de_tu_dau', chuong: 'Chương 2 · Đệ tử đầu tiên',
      muc: 'Thu nhận đệ tử/thành viên đầu tiên cho Vạn Thú Sơn Trang.' },
    { id: 'ev.tong_chu_di_tong_mieu_ky_uc', chuong: 'Chương 3 · Ký ức của linh miêu',
      muc: 'Ấp nở Trứng Linh Miêu để nó cho thấy ký ức đêm diệt môn.' },
    { id: 'ev.tong_chu_di_tong_lan_can', chuong: 'Chương 4 · Tông lân cận dòm ngó',
      muc: 'Gây dựng sơn trang (thành viên, uy danh) hoặc đạt Trúc Cơ.' },
    { id: 'ev.tong_chu_di_tong_manh_moi', chuong: 'Chương 5 · Lệnh bài sắt đen',
      muc: 'Đạt Trúc Cơ để lần theo manh mối kẻ diệt môn.' },
    { id: 'ev.tong_chu_di_tong_gian_te', chuong: 'Chương 6 · Gian tế trong sơn trang',
      muc: 'Mở rộng sơn trang hoặc đạt Kết Đan; Hắc Thiết Môn sẽ ra tay dò xét.' },
    { id: 'ev.tong_chu_di_tong_an_thuc_tinh', chuong: 'Chương 7 · Ấn thức tỉnh',
      muc: 'Nuôi linh miêu tiến hóa hoặc đạt Kết Đan để Ấn nhận chủ.' },
    { id: 'ev.tong_chu_di_tong_chuan_bi', chuong: 'Chương 8 · Trước ngày phục thù',
      muc: 'Đạt Kết Đan và có đệ tử, hoặc Nguyên Anh, để nhận chiến thư.' },
    { id: 'ev.tong_chu_di_tong_quyet_chien', chuong: 'Chương 9 · Quyết chiến phục thù',
      muc: 'Quyết chiến với Hắc Thiết Môn trước sơn môn.' },
    null, null,
  ];
  function storyBeat(run) {
    if (!run || !run.nhanVat || run.nhanVat.xuatThan !== ORIGIN_SHORT) return null;
    if (!run.flags || !run.flags[FLAG_SECT]) return null;
    const stage = run.flags[FLAG_STORY] || 0;
    if (stage >= 11) return { done: true, chuong: 'Di tông phục hưng · Đã hoàn thành',
      muc: 'Cốt truyện kiếp này đã khép lại. Sơn trang vẫn chờ ngươi gây dựng tiếp.' };
    if (stage === 0) return { cutscene: true, chuong: 'Mở đầu · Đêm diệt môn',
      muc: 'Xem cutscene mở đầu và chọn con đường của truyền nhân.' };
    if (stage === 10) {
      const ket = run.flags[FLAG_STORY_KET] || 'hoa';
      return { id: 'ev.tong_chu_di_tong_ket_' + ket,
        chuong: 'Kết cục · Di tông phục hưng', muc: 'Khép lại cốt truyện.' };
    }
    const nv = run.nhanVat;
    const realm = nv.canhGioi || 0;
    const years = (run.nam || 0) - (run.flags[FLAG_STORY_NAM] || run.nam || 0);
    const members = storyMembers(run);
    const cat = storyCat(run);
    const ready = [
      false,
      years >= 2 || realm >= 1,
      members >= 1 || realm >= 2 || years >= 15,
      !!cat || realm >= 2 || years >= 25,
      members >= 3 || storyPrestige(run) >= 20 || realm >= 2,
      realm >= 2 || years >= 40,
      members >= 5 || realm >= 3,
      (cat && (cat.realm || 0) >= 1) || realm >= 3,
      (realm >= 3 && members >= 3) || realm >= 4,
      true,
    ][stage];
    const beat = STORY_BEATS[stage];
    if (!beat) return null;
    if ((run.flags[FLAG_STORY_CHO] || 0) > (run.nam || 0)) {
      return { ...beat, waiting: true,
        muc: beat.muc + ' (đang câu giờ tới năm ' + run.flags[FLAG_STORY_CHO] + ')' };
    }
    return ready ? beat : { ...beat, waiting: true };
  }
  function applyStory(value, ctx) {
    const run = ctx.run;
    const nv = run.nhanVat;
    run.flags = run.flags || {};
    if (typeof value.stage === 'number') run.flags[FLAG_STORY] = value.stage;
    if (value.ket) run.flags[FLAG_STORY_KET] = value.ket;
    if (value.cho_nam) run.flags[FLAG_STORY_CHO] = (run.nam || 0) + value.cho_nam;
    if (value.stones) nv.linhThach = Math.max(0, (nv.linhThach || 0) + value.stones);
    if (value.tu_vi) nv.tuVi = (nv.tuVi || 0) + value.tu_vi;
    nv.chiSo = nv.chiSo || {};
    for (const k of ['dao_tam', 'khi_van', 'than_thuc']) {
      if (value[k]) nv.chiSo[k] = (nv.chiSo[k] || 0) + value[k];
    }
    if (value.prestige) {
      const key = run.flags[FLAG_SECT];
      const a = key && run.admin ? run.admin[key] : null;
      if (a && typeof a.prestige === 'number') a.prestige = Math.max(0, a.prestige + value.prestige);
    }
  }

  // Cutscene visual novel: overlay tranh thủy mặc, bấm tiếp tục, bỏ qua
  // được (bỏ qua = chọn ẩn nhẫn mặc định để không kẹt tiến trình).
  const STORY_CSS = '.tcdt-overlay{position:fixed;inset:0;z-index:99999;background:radial-gradient(ellipse at 50% 35%,#3a4356 0%,#1c2230 55%,#0b0e14 100%);overflow:hidden;'
    + 'font-family:"Noto Serif","Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#f5eedd;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}'
    + '.tcdt-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;'
    + 'animation:tcdt-zoom 16s ease-in-out infinite alternate}'
    + '@keyframes tcdt-zoom{from{transform:scale(1)}to{transform:scale(1.06)}}'
    + '.tcdt-veil{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 35%,rgba(5,8,14,.6) 100%);pointer-events:none}'
    + '.tcdt-top{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:14px 16px}'
    + '.tcdt-title{font-size:15px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#e8d9b0;text-shadow:0 1px 6px #000}'
    + '.tcdt-btn{background:rgba(20,16,10,.55);color:#f5eedd;border:1px solid rgba(232,217,176,.55);border-radius:999px;padding:8px 16px;cursor:pointer;font-family:inherit;font-size:14px}'
    + '.tcdt-box{position:absolute;left:50%;transform:translateX(-50%);bottom:max(18px,env(safe-area-inset-bottom));'
    + 'width:min(860px,calc(100% - 28px));box-sizing:border-box;cursor:pointer;'
    + 'background:linear-gradient(rgba(16,13,9,.85),rgba(16,13,9,.94));border:1px solid rgba(232,217,176,.45);'
    + 'border-radius:14px;padding:18px 22px 14px;box-shadow:0 10px 40px rgba(0,0,0,.6)}'
    + '.tcdt-name{color:#e9c46a;font-size:15px;font-weight:600;letter-spacing:.04em;margin-bottom:6px}'
    + '.tcdt-text{font-size:clamp(16px,2.6vw,20px);line-height:1.65;min-height:3.3em;text-shadow:0 1px 3px rgba(0,0,0,.8)}'
    + '.tcdt-hint{text-align:right;font-size:13px;color:#cbbd93;margin-top:8px}'
    + '.tcdt-choices{display:flex;flex-direction:column;gap:10px;margin-top:14px}'
    + '.tcdt-choice{text-align:left;background:rgba(232,217,176,.08);color:#f5eedd;border:1px solid rgba(232,217,176,.5);'
    + 'border-radius:10px;padding:12px 16px;font-size:clamp(15px,2.4vw,18px);cursor:pointer;font-family:inherit;line-height:1.5}';
  function openStoryCutscene(tt, opts) {
    if (!storyMod || typeof document === 'undefined') return false;
    if (document.querySelector('.tcdt-overlay')) return false;
    if (!document.getElementById('tcdt-css')) {
      const style = document.createElement('style');
      style.id = 'tcdt-css';
      style.textContent = STORY_CSS;
      document.head.append(style);
    }
    const replay = !!(opts && opts.replay);
    const nodes = [
      { name: '', text: 'Mười mấy năm trước, một đêm mưa. Vạn Thú Sơn Trang, đại tông ngự thú, cháy đỏ cả một sườn núi. Cờ đen không chữ dựng dưới sơn môn, xích sắt kéo lê trên bậc đá.' },
      { name: 'Lão tông chủ', text: '“Đừng khóc. Nghe cho kỹ. Đêm nay sơn trang không giữ được nữa, nhưng di tông chưa chết, chừng nào còn một người nhớ tên nó.”' },
      { name: '', text: 'Lão tông chủ quỳ xuống trước ngươi, hai tay nâng Vạn Thú Ngự Ấn, ấn ngọc kỳ lân còn ấm, tua vàng đẫm nước mưa. Bên chân ngươi là quả trứng linh miêu đen như mực.' },
      { name: 'Lão tông chủ', text: '“Ấn này là trấn tông chi bảo, cũng là tội chứng kẻ thù muốn cướp. Trứng linh miêu là huyết mạch cuối cùng của hộ sơn thần thú. Cả hai, giao cho ngươi.”' },
      { name: '', text: 'Ấn ngọc đặt vào tay ngươi, nặng hơn mọi thứ ngươi từng cầm. Phía sau, điện đài sụp xuống trong lửa, đàn thú gào lên rồi tản vào rừng sâu.' },
      { name: 'Lão tông chủ', text: '“Sống sót. Dựng lại sơn trang. Rồi một ngày, giơ ấn này lên trước kẻ diệt môn, cho chúng biết di tông đã trở về.”' },
      { name: '', text: 'Ngươi ôm ấn và trứng chạy vào mưa, không người thân, không tông môn, chỉ còn một cái tên phải dựng lại từ tro tàn: Vạn Thú Sơn Trang.',
        choices: [
          { text: 'Giữ ấn ẩn nhẫn, sống sót trước, phục hưng sau (đạo tâm +1)', lua: 'an_nhan' },
          { text: 'Thề trước lửa cháy: thù diệt môn, nhất định phải trả (khí vận +1)', lua: 'phuc_thu' },
        ] },
    ];
    const overlay = document.createElement('div');
    overlay.className = 'tcdt-overlay';
    const img = document.createElement('img');
    img.className = 'tcdt-img';
    img.alt = '';
    img.onerror = () => { img.style.display = 'none'; };
    try { img.src = storyMod.assetUrl('img/cot_truyen/trao_an.webp'); } catch (e) { img.style.display = 'none'; }
    const veil = document.createElement('div'); veil.className = 'tcdt-veil';
    const top = document.createElement('div'); top.className = 'tcdt-top';
    const title = document.createElement('div'); title.className = 'tcdt-title';
    title.textContent = 'Di tông phục hưng · Đêm diệt môn';
    const skip = document.createElement('button'); skip.className = 'tcdt-btn';
    skip.textContent = 'Bỏ qua ✕';
    top.append(title, skip);
    const box = document.createElement('div'); box.className = 'tcdt-box';
    const nameEl = document.createElement('div'); nameEl.className = 'tcdt-name';
    const textEl = document.createElement('div'); textEl.className = 'tcdt-text';
    const choicesEl = document.createElement('div'); choicesEl.className = 'tcdt-choices';
    const hint = document.createElement('div'); hint.className = 'tcdt-hint';
    box.append(nameEl, textEl, choicesEl, hint);
    overlay.append(img, veil, top, box);
    document.body.append(overlay);
    let idx = 0;
    let done = false;
    const finish = (lua) => {
      if (done) return;
      done = true;
      overlay.remove();
      if (!replay) {
        try { tt.game.modAction(MOD_ID, 'ghi_lua_dau', { lua: lua || 'an_nhan' }); }
        catch (e) { if (storyMod) storyMod.log('Ghi lựa chọn mở đầu lỗi: ' + e.message); }
      }
    };
    const show = () => {
      const node = nodes[idx];
      nameEl.textContent = node.name || '';
      nameEl.style.display = node.name ? '' : 'none';
      textEl.textContent = node.text;
      choicesEl.innerHTML = '';
      if (node.choices) {
        hint.style.display = 'none';
        for (const c of node.choices) {
          const b = document.createElement('button');
          b.className = 'tcdt-choice';
          b.textContent = c.text;
          b.addEventListener('click', (e) => { e.stopPropagation(); finish(c.lua); });
          choicesEl.append(b);
        }
      } else {
        hint.style.display = '';
        hint.textContent = 'Chạm để tiếp tục ▾';
      }
    };
    skip.addEventListener('click', (e) => { e.stopPropagation(); finish('an_nhan'); });
    box.addEventListener('click', () => {
      if (nodes[idx].choices) return;
      if (idx < nodes.length - 1) { idx++; show(); }
    });
    show();
    return true;
  }
  function openFinaleCutscene(tt, then) {
    if (!storyMod || typeof document === 'undefined') { then(); return; }
    if (document.querySelector('.tcdt-overlay')) return;
    if (!document.getElementById('tcdt-css')) {
      const style = document.createElement('style');
      style.id = 'tcdt-css';
      style.textContent = STORY_CSS;
      document.head.append(style);
    }
    const overlay = document.createElement('div');
    overlay.className = 'tcdt-overlay';
    const img = document.createElement('img');
    img.className = 'tcdt-img'; img.alt = '';
    img.onerror = () => { img.style.display = 'none'; };
    try { img.src = storyMod.assetUrl('img/cot_truyen/phuc_thu.webp'); } catch (e) { img.style.display = 'none'; }
    const veil = document.createElement('div'); veil.className = 'tcdt-veil';
    const box = document.createElement('div'); box.className = 'tcdt-box';
    const nameEl = document.createElement('div'); nameEl.className = 'tcdt-name';
    nameEl.textContent = 'Quyết chiến phục thù';
    const textEl = document.createElement('div'); textEl.className = 'tcdt-text';
    const choicesEl = document.createElement('div'); choicesEl.className = 'tcdt-choices';
    const hint = document.createElement('div'); hint.className = 'tcdt-hint';
    box.append(nameEl, textEl, choicesEl, hint);
    overlay.append(img, veil, box);
    document.body.append(overlay);
    const lines = [
      'Bình minh. Cờ đen Hắc Thiết Môn dựng dưới chân núi, xích sắt loảng xoảng trong sương sớm.',
      'Sau lưng ngươi là sơn môn mới dựng, đệ tử, đàn thú, và linh miêu đen ngồi trên bậc đá. Ấn ngọc ấm lên trong tay.',
      'Mười mấy năm trước ngươi ôm ấn chạy vào mưa. Hôm nay, ngươi giơ ấn lên trước kẻ diệt môn.',
    ];
    let idx = 0;
    const show = () => {
      textEl.textContent = lines[idx];
      choicesEl.innerHTML = '';
      if (idx === lines.length - 1) {
        hint.style.display = 'none';
        const b = document.createElement('button');
        b.className = 'tcdt-choice';
        b.textContent = 'Nghênh chiến';
        b.addEventListener('click', (e) => {
          e.stopPropagation(); overlay.remove(); then();
        });
        choicesEl.append(b);
      } else {
        hint.style.display = '';
        hint.textContent = 'Chạm để tiếp tục ▾';
      }
    };
    box.addEventListener('click', () => {
      if (idx < lines.length - 1) { idx++; show(); }
    });
    show();
  }
  function tryAdvanceStory(tt, manual) {
    try {
      const s = tt.state();
      const run = s && s.run;
      const beat = storyBeat(run);
      if (!beat) return 'none';
      if (beat.done || beat.waiting) return 'waiting';
      if (beat.cutscene) { openStoryCutscene(tt, {}); return 'cutscene'; }
      if (beat.id === 'ev.tong_chu_di_tong_quyet_chien' && !manual) return 'waiting';
      const open = () => {
        try { tt.game.modAction(MOD_ID, 'mo_cot_truyen', {}); }
        catch (e) { if (storyMod) storyMod.log('Mở mốc cốt truyện lỗi: ' + e.message); }
      };
      if (beat.id === 'ev.tong_chu_di_tong_quyet_chien') openFinaleCutscene(tt, open);
      else open();
      return 'opened';
    } catch (e) {
      if (storyMod) storyMod.log('Kiểm mốc cốt truyện lỗi: ' + e.message);
      return 'error';
    }
  }

  (window.tuTienMods = window.tuTienMods || []).push({
    id: MOD_ID,
    name: 'Tông chủ di tông',
    version: '2.2.0',
    overrides: [ITEM_ID],
    boot(tt, mod) {
      storyMod = mod;
      mod.addEffect('tong_chu_di_tong_story', (value, ctx) => applyStory(value || {}, ctx), {
        validate: (v) => (v && typeof v === 'object' ? undefined : 'cần object mốc cốt truyện'),
      });
      mod.addAction('ghi_lua_dau', (ctx, args) => {
        const run = ctx.run;
        run.flags = run.flags || {};
        if (!run.flags[FLAG_STORY]) {
          const lua = args && args.lua === 'phuc_thu' ? 'phuc_thu' : 'an_nhan';
          run.flags[FLAG_STORY] = 1;
          run.flags[FLAG_STORY_LUA] = lua;
          run.flags[FLAG_STORY_NAM] = run.nam || 0;
          const nv = run.nhanVat;
          nv.chiSo = nv.chiSo || {};
          if (lua === 'phuc_thu') nv.chiSo.khi_van = (nv.chiSo.khi_van || 0) + 1;
          else nv.chiSo.dao_tam = (nv.chiSo.dao_tam || 0) + 1;
          mod.log('Cốt truyện Di tông phục hưng bắt đầu: '
            + (lua === 'phuc_thu' ? 'thề phục thù.' : 'giữ ấn ẩn nhẫn.'));
        }
        return 'khong_tick';
      });
      mod.addAction('mo_cot_truyen', (ctx, args, h) => {
        const beat = storyBeat(ctx.run);
        if (!beat || beat.done || beat.waiting || beat.cutscene || !beat.id) {
          throw new tt.core['kernel/context'].LoiNguoiChoi(
            beat && beat.muc ? 'Mục tiêu hiện tại: ' + beat.muc : 'Chưa tới mốc cốt truyện.');
        }
        let opened = false;
        try { opened = h.openEncounter(beat.id, {}); }
        catch (e) { mod.log('mo_cot_truyen lỗi: ' + e.message); }
        if (!opened) {
          throw new tt.core['kernel/context'].LoiNguoiChoi(
            'Chưa mở được lúc này (đang có sự kiện hoặc trận đấu đang mở).');
        }
        return 'khong_tick';
      });
      // Bỏ chặn lập tông chỉ khi cờ dangLapSonTrang bật (lúc khởi tạo sơn
      // trang); ngoài ra gọi hàm gốc nguyên trạng.
      mod.patch('core/admin/found', 'foundBlock', (goc) => (ctx, route, skipCost) =>
        dangLapSonTrang ? undefined : goc(ctx, route, skipCost));
      mod.patch('core/admin/found', 'canFoundSect', (goc) => (ctx, route) =>
        dangLapSonTrang ? true : goc(ctx, route));
      mod.patch('core/kernel/run', 'createRun', (goc) => (env, meta, opts) => {
        let o = opts || {};
        if (guaranteeOn() && !o.fromCode) {
          o = { ...o, xuatThan: ORIGIN_SHORT };
          delete o.slot;
        }
        const run = goc(env, meta, o);
        try { initLife(tt, mod, env, meta, run); }
        catch (e) { mod.log('Khởi tạo Vạn Thú Sơn Trang lỗi: ' + e.message); }
        return run;
      });

      // Chết là sơn trang tan theo chủ: xóa ngay khi hết kiếp. Nếu lúc
      // này không gọi được action (đã chuyển màn luân hồi), lưới đỡ lúc
      // createRun kiếp sau vẫn xóa trước khi lập mới.
      mod.addAction('xoa_son_trang', (ctx) => {
        if (ctx && ctx.run) deleteOwnSects(tt, mod, ctx, ctx.run);
        return 'khong_tick';
      });
      try {
        tt.on('lifeEnd', () => {
          try { tt.game.modAction(MOD_ID, 'xoa_son_trang', {}); }
          catch (e) { mod.log('Xóa sơn trang khi hết kiếp chưa được: ' + e.message); }
        });
      } catch (e) { mod.log('Đăng ký lifeEnd lỗi: ' + e.message); }

      // Nhận lại Ấn nếu lỡ mất (bảo vật cá nhân của tông chủ).
      mod.addAction('nhan_an', (ctx) => {
        try {
          tt.core['kernel/effects'].applyEffects([{ add_item: ITEM_ID }], ctx);
        } catch (e) {
          mod.log('nhan_an lỗi: ' + e.message);
          throw new tt.core['kernel/context'].LoiNguoiChoi('Chưa nhận được lúc này. Kiểm tra log Mods.');
        }
        return 'khong_tick';
      });

      mod.addAction('nhan_trung', (ctx) => {
        try {
          tt.core['kernel/effects'].applyEffects([{ add_item: EGG_ID }], ctx);
        } catch (e) {
          mod.log('nhan_trung lỗi: ' + e.message);
          throw new tt.core['kernel/context'].LoiNguoiChoi('Chưa nhận được lúc này. Kiểm tra log Mods.');
        }
        return 'khong_tick';
      });

      mod.ui.addPanel({
        id: MOD_ID,
        title: 'Tông chủ di tông',
        mount(el) {
          const draw = () => {
            const on = guaranteeOn();
            el.innerHTML = '';
            const box = document.createElement('div');
            box.style.cssText = 'font:14px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,"Be Vietnam Pro",Arial,sans-serif;padding:4px 2px';
            box.innerHTML =
              '<p style="margin:0 0 8px">Xuất thân <b>Tông chủ di tông</b>: bắt đầu kiếp mới '
              + 'với tư cách tông chủ <b>Vạn Thú Sơn Trang</b> — tông môn mới lập giữa rừng, '
              + 'kèm bảo vật cá nhân <b>Vạn Thú Ngự Ấn</b> và <b>Trứng Linh Miêu</b> trong túi đồ. Chết là sơn trang tan theo chủ, kiếp sau lập mới tinh.</p>'
              + '<p style="margin:0 0 10px;opacity:.85">Tắt: xuất thân nằm trong pool bốc ngẫu nhiên như thường. '
              + 'Bật: kiếp mới tiếp theo luôn nhận xuất thân này. Không đổi save đang chơi. '
              + 'Đã gộp sẵn Vạn Thú Ngự Ấn — hãy tắt mod Vạn Thú Ngự Ấn riêng để hết cảnh báo đè vật phẩm.</p>';
            const label = document.createElement('label');
            label.style.cssText = 'display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:600';
            const input = document.createElement('input');
            input.type = 'checkbox';
            input.checked = on;
            input.style.cssText = 'width:18px;height:18px;cursor:pointer';
            input.onchange = () => { setGuarantee(input.checked); draw(); };
            label.append(input, document.createTextNode('Đảm bảo nhận xuất thân này'));
            const state = document.createElement('div');
            state.style.cssText = 'margin-top:8px;opacity:.85';
            state.textContent = on
              ? 'Đang bật: kiếp mới sẽ là tông chủ Vạn Thú Sơn Trang.'
              : 'Đang tắt: bốc xuất thân ngẫu nhiên như game gốc.';
            const btn = document.createElement('button');
            btn.textContent = 'Nhận lại Vạn Thú Ngự Ấn';
            btn.style.cssText = 'margin-top:10px;padding:6px 12px;cursor:pointer';
            btn.onclick = () => {
              try { tt.game.modAction(MOD_ID, 'nhan_an', {}); }
              catch (e) { state.textContent = 'Lỗi: ' + e.message; }
            };
            const btn2 = document.createElement('button');
            btn2.textContent = 'Nhận lại Trứng Linh Miêu';
            btn2.style.cssText = 'margin-top:10px;margin-left:8px;padding:6px 12px;cursor:pointer';
            btn2.onclick = () => {
              try { tt.game.modAction(MOD_ID, 'nhan_trung', {}); }
              catch (e) { state.textContent = 'Lỗi: ' + e.message; }
            };
            const storyBox = document.createElement('div');
            storyBox.style.cssText = 'margin-top:14px;padding-top:10px;border-top:1px solid rgba(128,128,128,.35)';
            let beat = null;
            try { beat = storyBeat(tt.state().run); } catch (e) { beat = null; }
            const storyTitle = document.createElement('div');
            storyTitle.style.cssText = 'font-weight:700';
            storyTitle.textContent = 'Cốt truyện · Di tông phục hưng';
            const storyText = document.createElement('p');
            storyText.style.cssText = 'margin:6px 0;opacity:.9';
            storyText.textContent = beat
              ? beat.chuong + ' — Mục tiêu: ' + beat.muc
              : 'Bắt đầu kiếp bằng xuất thân Tông chủ di tông để mở cốt truyện.';
            const btnStory = document.createElement('button');
            btnStory.textContent = 'Tiếp tục cốt truyện';
            btnStory.style.cssText = 'margin-top:6px;padding:6px 12px;cursor:pointer';
            btnStory.onclick = () => {
              const r = tryAdvanceStory(tt, true);
              if (r === 'waiting' || r === 'none') {
                storyText.textContent = beat
                  ? beat.chuong + ' — Mục tiêu: ' + beat.muc
                  : 'Chưa tới mốc cốt truyện.';
              }
            };
            const btnCut = document.createElement('button');
            btnCut.textContent = 'Xem lại cutscene mở đầu';
            btnCut.style.cssText = 'margin-top:6px;margin-left:8px;padding:6px 12px;cursor:pointer';
            btnCut.onclick = () => openStoryCutscene(tt, { replay: true });
            storyBox.append(storyTitle, storyText, btnStory, btnCut);
            box.append(label, state, btn, btn2, storyBox);
            el.append(box);
          };
          draw();
        },
      });
    },
    ready(tt, mod) {
      storyMod = mod || storyMod;
      const auto = () => {
        try {
          const run = tt.state().run;
          if (!run || (run.nam || 0) === storyLastTry) return;
          storyLastTry = run.nam || 0;
          setTimeout(() => tryAdvanceStory(tt, false), 600);
        } catch (e) { /* chưa vào kiếp */ }
      };
      tt.on('timePass', auto);
      tt.on('runStart', () => setTimeout(() => tryAdvanceStory(tt, false), 900));
      tt.on('breakthrough', () => setTimeout(() => tryAdvanceStory(tt, false), 600));
      tt.on('itemGained', (e) => {
        if (e && e.id === ITEM_ID) tt.ui.toast('Đã nhận Vạn Thú Ngự Ấn vào túi đồ.');
        if (e && e.id === EGG_ID) tt.ui.toast('Đã nhận Trứng Linh Miêu vào túi đồ.');
      });
    },
  });
})();
