// Tông chủ di tông 2.1.3 — Tông chủ Vạn Thú Sơn Trang.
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

  (window.tuTienMods = window.tuTienMods || []).push({
    id: MOD_ID,
    name: 'Tông chủ di tông',
    version: '2.1.3',
    overrides: [ITEM_ID],
    boot(tt, mod) {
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
            box.style.cssText = 'font:14px/1.5 system-ui,sans-serif;padding:4px 2px';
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
            box.append(label, state, btn, btn2);
            el.append(box);
          };
          draw();
        },
      });
    },
    ready(tt) {
      tt.on('itemGained', (e) => {
        if (e && e.id === ITEM_ID) tt.ui.toast('Đã nhận Vạn Thú Ngự Ấn vào túi đồ.');
        if (e && e.id === EGG_ID) tt.ui.toast('Đã nhận Trứng Linh Miêu vào túi đồ.');
      });
    },
  });
})();
