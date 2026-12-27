// Tông chủ di tông 2.13.0 — Tông chủ Vạn Thú Sơn Trang.
//
// - Xuất thân origin.tong_chu_di_tong_tong_chu (content/player), pool bốc gốc,
//   điểm xuất phát lọc loại "rung" nên game bốc một khu rừng ngẫu nhiên.
// - Bọc core/kernel/run.createRun: công tắc đảm bảo bật thì ép xuất thân
//   (trừ mã kiếp). Sau khi game tạo kiếp, nếu đúng xuất thân này thì gọi
//   hàm lập tông GỐC core/admin/found.foundPlayerSect(ctx, 'wild',
//   { name: 'Vạn Thú Sơn Trang', school: 'ngu_thu', invite: [] }): tông môn mới hoàn toàn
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
  const EGG_ID = 'item.tong_chu_di_tong_trung_an_tam_ky_lan';
  const MANUAL_ID = 'item.duong_thu_quyet'; // Dưỡng Thú Quyết gốc, phẩm 2, cảnh giới 0
  const PILL_ID = 'item.thong_than_dan'; // Thông Thần Đan gốc: thần thức +12 = ngự lực +3
  const LS_KEY = 'tong_chu_di_tong:dam-bao';
  const FLAG_SECT = 'tong_chu_di_tong_sect';
  const FLAG_SEAL = 'tong_chu_di_tong_an';
  const FLAG_EGG = 'tong_chu_di_tong_trung';
  const FLAG_MANUAL = 'tong_chu_di_tong_tam_phap';
  const FLAG_PILL = 'tong_chu_di_tong_thong_than_dan';

  // ── Ấn Tâm Kỳ Lân bản mệnh thánh huyết ──────────────────────────────
  // 6 cấp ứng cảnh giới chủ Phàm Nhân..Hóa Thần, tự tiến hóa không điều
  // kiện; máu + công thường chuẩn hóa = 2,5x người chơi lúc dựng trận.
  const FLAG_KY_LAN = 'tong_chu_di_tong_ky_lan_id';
  const KY_LAN_TIERS = [
    { template: 'enemy.tong_chu_di_tong_an_tam_au_lan', ten: 'Thánh Huyết Ấu Lân', canh: 'Phàm Nhân', img: 'img/ky_lan/cap1.webp', skillSlots: 2, traitSlots: 1,
      skills: ['chieu.tong_chu_di_tong_an_tam_giac', 'chieu.tong_chu_di_tong_tuong_thuy_nhan_duc'],
      line: 'Trứng nứt, thánh huyết ấu lân bước ra, ấn văn mờ sáng trên trán. Từ nay nó là bản mệnh linh thú của ngươi, ngươi lên cảnh giới nào nó theo cảnh giới ấy.' },
    { template: 'enemy.tong_chu_di_tong_thanh_ngoc_ky_lan', ten: 'Thanh Ngọc Linh Lân', canh: 'Luyện Khí', img: 'img/ky_lan/cap2.webp', skillSlots: 3, traitSlots: 1,
      skills: ['chieu.tong_chu_di_tong_an_tam_giac', 'chieu.tong_chu_di_tong_ngoc_lan_ho_the', 'chieu.tong_chu_di_tong_tuong_thuy_nhan_duc'],
      line: 'Ngươi bước vào Luyện Khí, kỳ lân rùng mình lớn lên thành Thanh Ngọc Linh Lân, bờm vàng như tơ lửa, khói linh quấn quanh móng.' },
    { template: 'enemy.tong_chu_di_tong_van_thu_ky_lan', ten: 'Sơn Hà Trấn Sơn Lân', canh: 'Trúc Cơ', img: 'img/ky_lan/cap3.webp', skillSlots: 4, traitSlots: 2,
      skills: ['chieu.tong_chu_di_tong_an_tam_giac', 'chieu.tong_chu_di_tong_ngoc_lan_ho_the', 'chieu.tong_chu_di_tong_van_thu_trieu_bai', 'chieu.tong_chu_di_tong_tuong_thuy_nhan_duc'],
      line: 'Trúc Cơ thành, một tiếng gầm vang khắp sơn môn. Sơn Hà Trấn Sơn Lân đứng trên cổng, đàn thú trong mười dặm cúi đầu triều bái.' },
    { template: 'enemy.tong_chu_di_tong_an_tam_ky_lan', ten: 'Ấn Tâm Hộ Sơn Kỳ Lân', canh: 'Kết Đan', img: 'img/ky_lan/cap4.webp', skillSlots: 4, traitSlots: 2,
      skills: ['chieu.tong_chu_di_tong_an_tam_giac', 'chieu.tong_chu_di_tong_ngoc_lan_ho_the', 'chieu.tong_chu_di_tong_son_ha_tran_ap', 'chieu.tong_chu_di_tong_tuong_thuy_nhan_duc'],
      line: 'Kim đan kết thành, sừng kỳ lân sáng như ấn tín. Ấn Tâm Hộ Sơn Kỳ Lân trấn giữ sơn môn, tà khí không dám bén mảng.' },
    { template: 'enemy.tong_chu_di_tong_ho_son_ky_lan', ten: 'Cửu Thiên Hộ Quốc Kỳ Lân', canh: 'Nguyên Anh', img: 'img/ky_lan/cap5.webp', skillSlots: 4, traitSlots: 3,
      skills: ['chieu.tong_chu_di_tong_an_tam_giac', 'chieu.tong_chu_di_tong_ngoc_lan_ho_the', 'chieu.tong_chu_di_tong_son_ha_tran_ap', 'chieu.tong_chu_di_tong_tuong_thuy_nhan_duc'],
      line: 'Nguyên Anh xuất thế, kỳ lân đạp mây cửu thiên, thánh huyết sôi như sông ngọc. Cửu Thiên Hộ Quốc Kỳ Lân đã thành.' },
    { template: 'enemy.tong_chu_di_tong_ky_lan_vuong', ten: 'Thánh Huyết Ấn Tâm Kỳ Lân Vương', canh: 'Hóa Thần', img: 'img/ky_lan/cap6.webp', skillSlots: 4, traitSlots: 3,
      skills: ['chieu.tong_chu_di_tong_ky_lan_vuong_an', 'chieu.tong_chu_di_tong_ngoc_lan_ho_the', 'chieu.tong_chu_di_tong_son_ha_tran_ap', 'chieu.tong_chu_di_tong_tuong_thuy_nhan_duc'],
      line: 'Hóa Thần! Ấn văn vàng rực khắp thân kỳ lân, mây trời mở ra. Thánh Huyết Ấn Tâm Kỳ Lân Vương triều bái cùng bách thú, di tông đã trở về.' },
  ];
  const KY_LAN_TEMPLATES = new Set(KY_LAN_TIERS.map((t) => t.template));
  function findKyLan(run) {
    const fams = (run && run.nhanVat && run.nhanVat.familiars) || [];
    const id = run && run.flags ? run.flags[FLAG_KY_LAN] : null;
    return fams.find((f) => f && id && f.id === id)
      || fams.find((f) => f && KY_LAN_TEMPLATES.has(f.template)) || null;
  }
  function kyLanTierOf(run) {
    const realm = run && run.nhanVat ? (run.nhanVat.canhGioi || 0) : 0;
    return Math.max(0, Math.min(5, realm));
  }
  // Đồng bộ trong transaction (action): đổi khuôn/cảnh giới theo chủ.
  function syncKyLanRun(run, mod) {
    const nv = run && run.nhanVat;
    if (!nv) return -1;
    const f = findKyLan(run);
    if (!f) return -1;
    run.flags = run.flags || {};
    run.flags[FLAG_KY_LAN] = f.id;
    const tier = kyLanTierOf(run);
    const def = KY_LAN_TIERS[tier];
    const stage = nv.tieuCanhGioi || 0;
    const changed = f.template !== def.template;
    f.kind = 'linh_thu';
    f.template = def.template;
    if (f.realm !== tier || f.stage !== stage) { f.realm = tier; f.stage = stage; f.exp = 0; }
    f.element = 'moc';
    f.aptitude = 6; // Thánh huyết đúng bậc huyết mạch game (aptitude 6, x2); máu/công vẫn chuẩn hóa 2,5x chủ lúc dựng trận, không cộng dồn
    // Dòng độc nhất nhân đức hộ chủ: bảo đảm một dòng hộ chủ phẩm Tiên,
    // bỏ dòng Huyết mạch đã hết tác dụng khi đã Thánh huyết, tối đa 4 dòng.
    f.passives = (f.passives || []).filter((x) => x && x.id !== 'bloodline' && x.id !== 'guardian');
    const badIds = ['timid', 'frail', 'sluggish', 'fragile', 'unruly', 'picky', 'slow_heal', 'dull'];
    while (f.passives.length >= 4) {
      const badIdx = f.passives.findIndex((x) => badIds.includes(x.id));
      f.passives.splice(badIdx >= 0 ? badIdx : f.passives.length - 1, 1);
    }
    f.passives.push({ id: 'guardian', tier: 4 });
    f.bond = 100;
    if (!f.bondTrait) f.bondTrait = 'ho_chu';
    f.skillSlots = Math.max(f.skillSlots || 0, def.skillSlots);
    f.traitSlots = Math.max(f.traitSlots || 0, def.traitSlots);
    const keep = (f.skills || []).filter((id) => !def.skills.includes(id));
    f.skills = [...def.skills, ...keep].slice(0, Math.max(def.skillSlots, def.skills.length));
    delete f.feedElements;
    delete f.replacing;
    if (tier >= 4) { f.transformed = true; f.beastForm = true; }
    if (Array.isArray(nv.familiarSlots)) {
      nv.familiarSlots = nv.familiarSlots.map((id) => (id === f.id ? null : id));
    }
    nv.petSlot = f.id;
    if (changed && mod) mod.log('Ấn Tâm Kỳ Lân tiến hóa thành ' + def.ten + ' (cấp ' + (tier + 1) + '/6, ' + def.canh + '), bản mệnh đồng bộ cảnh giới chủ.');
    return changed ? tier : -2;
  }
  let kyLanCutShown = -1;
  function trySyncKyLan(tt, showCut) {
    try {
      const run = tt.state() && tt.state().run;
      if (!run || !run.nhanVat) return;
      const f = findKyLan(run);
      if (!f) return;
      const tier = kyLanTierOf(run);
      const def = KY_LAN_TIERS[tier];
      const lệch = f.template !== def.template || f.realm !== tier
        || f.stage !== (run.nhanVat.tieuCanhGioi || 0) || f.kind !== 'linh_thu'
        || f.aptitude !== 6
        || !(f.passives || []).some((x) => x && x.id === 'guardian' && x.tier === 4)
        || !def.skills.every((id) => (f.skills || []).includes(id))
        || run.nhanVat.petSlot !== f.id;
      if (!lệch) return;
      const lênCấp = f.template !== def.template;
      tt.game.modAction(MOD_ID, 'dong_bo_ky_lan', {});
      if (lênCấp && showCut !== false && kyLanCutShown !== tier) {
        kyLanCutShown = tier;
        setTimeout(() => openKyLanCutscene(tt, tier), 700);
      }
    } catch (e) { /* chưa vào kiếp / đang bận, trigger sau thử lại */ }
  }
  function openKyLanCutscene(tt, tier) {
    const def = KY_LAN_TIERS[tier];
    if (!def || !storyMod || typeof document === 'undefined') return;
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
    try { img.src = storyMod.assetUrl(def.img); } catch (e) { img.style.display = 'none'; }
    const veil = document.createElement('div'); veil.className = 'tcdt-veil';
    const top = document.createElement('div'); top.className = 'tcdt-top';
    const title = document.createElement('div'); title.className = 'tcdt-title';
    title.textContent = 'Ấn Tâm Kỳ Lân · Cấp ' + (tier + 1) + '/6 · ' + def.canh;
    const skip = document.createElement('button'); skip.className = 'tcdt-btn';
    skip.textContent = 'Bỏ qua ✕';
    top.append(title, skip);
    const box = document.createElement('div'); box.className = 'tcdt-box';
    storyCorner(box, def.img);
    const nameEl = document.createElement('div'); nameEl.className = 'tcdt-name';
    nameEl.textContent = def.ten;
    const textEl = document.createElement('div'); textEl.className = 'tcdt-text';
    textEl.textContent = def.line;
    const choicesEl = document.createElement('div'); choicesEl.className = 'tcdt-choices';
    const b = document.createElement('button');
    b.className = 'tcdt-choice';
    b.textContent = 'Bản mệnh tương liên';
    b.addEventListener('click', (e) => { e.stopPropagation(); overlay.remove(); });
    choicesEl.append(b);
    box.append(nameEl, textEl, choicesEl);
    overlay.append(img, veil, top, box);
    document.body.append(overlay);
    skip.addEventListener('click', (e) => { e.stopPropagation(); overlay.remove(); });
  }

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
      result = found.foundPlayerSect(ctx, 'wild', { name: name || SECT_NAME, school: 'ngu_thu', invite: [] });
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
      ganNhanNguThu(run, mod);
      mod.log('Đã lập ' + (name || SECT_NAME) + ' (khóa ' + result.key + '), người chơi là tông chủ, phái ngự thú.');
      return true;
    }
    mod.log('Chưa lập được ' + (name || SECT_NAME) + ': ' + ((result && result.why) || 'không rõ lý do'));
    return false;
  }



  // Nhãn ngự thú tông: phái 'ngu_thu' (school.ngu_thu gốc) trên bản ghi
  // lớp phủ quyết định Tàng Kinh Các/bảo khố phát công pháp ngự thú, trứng
  // thú, liệu ngự linh (sectHandsOut: liệu ngự linh chỉ tông đúng phái mới
  // có) và bảo khố nhận yêu tài; nét thế lực 'thu' (the_luc.net.thu "Ngự
  // thú") trong factionLive.traits. Lập mới truyền school ngay từ đầu;
  // save cũ gắn lại khi tải, giữ tên/tông chủ/dữ liệu, tông khác không đổi.
  function ganNhanNguThu(run, mod) {
    const key = run && run.flags ? run.flags[FLAG_SECT] : null;
    const e = key && run.factionOverlay ? run.factionOverlay[key] : null;
    if (!e || e.kind !== 'sect' || !SECT_NAME_RE.test(String(e.name || '').trim())) return false;
    let changed = false;
    if (e.phai !== 'ngu_thu') { e.phai = 'ngu_thu'; changed = true; }
    const live = run.factionLive ? run.factionLive[key] : null;
    if (live && Array.isArray(live.traits) && !live.traits.includes('thu')) {
      live.traits.push('thu'); changed = true;
    }
    if (changed && mod) mod.log('Đã gắn nhãn ngự thú tông cho Vạn Thú Sơn Trang (phái ngu_thu, nét thu): Tàng Kinh Các/bảo khố hiện công pháp ngự thú, trứng thú và liệu ngự linh.');
    return changed;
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
    mod.log('Đã trao Trứng Ấn Tâm Kỳ Lân cho tông chủ (ấp nở bằng cơ chế ngự linh gốc).');
  }

  function grantManual(tt, mod, env, meta, run) {
    if (run.flags[FLAG_MANUAL]) return;
    const ctx = makeCtx(tt, env, meta, run);
    tt.core['kernel/effects'].applyEffects([{ add_item: MANUAL_ID }], ctx);
    run.flags[FLAG_MANUAL] = 'player';
    mod.log('Đã trao Dưỡng Thú Quyết cho tông chủ (tâm pháp ngự thú gốc, học được từ Phàm Nhân).');
  }

  function grantPill(tt, mod, env, meta, run) {
    if (run.flags[FLAG_PILL]) return;
    const ctx = makeCtx(tt, env, meta, run);
    tt.core['kernel/effects'].applyEffects([{ add_item: PILL_ID }], ctx);
    run.flags[FLAG_PILL] = 'player';
    mod.log('Đã trao Thông Thần Đan cho tông chủ (thần thức +12, ngự lực +3, đủ đeo kỳ lân 29).');
  }

  const initedRuns = new WeakSet();
  function initLife(tt, mod, env, meta, run) {
    if (!run || !run.nhanVat || run.nhanVat.xuatThan !== ORIGIN_SHORT) return;
    if (initedRuns.has(run)) return; // createRun gọi hai lần trên cùng kiếp: bỏ qua
    initedRuns.add(run);
    run.flags = run.flags || {};
    try {
      const sectAlive = run.flags[FLAG_SECT] && run.factionOverlay
        && run.factionOverlay[run.flags[FLAG_SECT]];
      const storyStarted = (run.flags[FLAG_STORY] || 0) >= 1;
      if (!sectAlive && !storyStarted) {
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
      catch (e) { mod.log('Trao Trứng Ấn Tâm Kỳ Lân lỗi: ' + e.message); }
      try { grantManual(tt, mod, env, meta, run); }
      catch (e) { mod.log('Trao Dưỡng Thú Quyết lỗi: ' + e.message); }
      try { grantPill(tt, mod, env, meta, run); }
      catch (e) { mod.log('Trao Thông Thần Đan lỗi: ' + e.message); }
    }
  }

  // ── Cốt truyện "Di tông phục hưng" 2.8.0 ─────────────────────────────
  // Gọn còn 4 mốc: mở đầu gộp dựng sơn môn (sáu năm sau) -> đệ tử đầu
  // tiên (Luyện Khí, sự kiện Trước mắt) -> lên Nguyên Anh nghe đồn kẻ
  // diệt tông là đại tu sĩ Hóa Thần sơ kỳ, qua nhân mạch biết danh tính
  // (NPC thật, tên/mọi thứ ngẫu nhiên, chỉ cố định Hóa Thần sơ kỳ, gắn
  // nhãn tử thù) -> quyết chiến phục thù -> kết cục.
  // stage: 0 mở đầu, 2 đệ tử, 3 chờ Nguyên Anh/nghe đồn, 4 quyết chiến,
  // 5 kết cục, 6 xong. Save cũ 2.4.x (stage 3..9 chương cũ) chuyển về 3,
  // stage 10 -> 5, >=11 -> 6, một lần nhờ cờ FLAG_V250.
  const FLAG_STORY = 'tong_chu_di_tong_story_stage';
  const FLAG_STORY_LUA = 'tong_chu_di_tong_story_lua';
  const FLAG_STORY_KET = 'tong_chu_di_tong_story_ket';
  const FLAG_STORY_NAM = 'tong_chu_di_tong_story_nam';
  const FLAG_STORY_CHO = 'tong_chu_di_tong_story_cho_den';
  const FLAG_DE_TU_HAN = 'tong_chu_di_tong_story_de_tu_han';
  const FLAG_DE_TU_ID = 'tong_chu_di_tong_story_de_tu_id';
  const FLAG_DE_TU_TEN = 'tong_chu_di_tong_story_de_tu_ten';
  const FLAG_KE_THU_ID = 'tong_chu_di_tong_story_ke_thu_id';
  const FLAG_KE_THU_TEN = 'tong_chu_di_tong_story_ke_thu_ten';
  const FLAG_V250 = 'tong_chu_di_tong_story_v250';
  const DE_TU_EV = 'ev.tong_chu_di_tong_de_tu_dau';
  function sectSlot(run) {
    const key = run.flags && run.flags[FLAG_SECT];
    return key && run.factionOverlay && run.factionOverlay[key]
      ? run.factionOverlay[key].slot : null;
  }
  function discipleName(run) {
    const f = (run && run.flags) || {};
    const id = f[FLAG_DE_TU_ID];
    const n = id && run.npc ? run.npc[id] : null;
    return (n && n.ten) || f[FLAG_DE_TU_TEN] || 'đệ tử đầu tiên của ngươi';
  }
  function enemyName(run) {
    const f = (run && run.flags) || {};
    const id = f[FLAG_KE_THU_ID];
    const n = id && run.npc ? run.npc[id] : null;
    return (n && n.ten) || f[FLAG_KE_THU_TEN] || 'đại tu sĩ Hóa Thần sơ kỳ';
  }
  let storyMod = null;
  let storyLastTry = -999;

  function migrateStory(run) {
    run.flags = run.flags || {};
    if (run.flags[FLAG_V250]) return;
    const stage = run.flags[FLAG_STORY] || 0;
    if (stage >= 11) run.flags[FLAG_STORY] = 6;
    else if (stage === 10) run.flags[FLAG_STORY] = 5;
    else if (stage >= 3) run.flags[FLAG_STORY] = 3;
    if (stage >= 1) run.flags[FLAG_V250] = 1;
  }
  const STORY_BEATS = {
    2: { id: DE_TU_EV, chuong: 'Đệ tử đầu tiên',
      muc: 'Đạt Luyện Khí, rồi về sơn môn xem mục Trước mắt: có cô bé mười hai tuổi dắt nai què tới xin ở lại.' },
    3: { id: 'ev.tong_chu_di_tong_nghe_don', chuong: 'Nghe đồn kẻ diệt tông',
      muc: 'Tu luyện tới Nguyên Anh; khi ấy nhân mạch sẽ lần ra kẻ diệt tông năm xưa.' },
    4: { id: 'ev.tong_chu_di_tong_quyet_chien', chuong: 'Quyết chiến phục thù',
      muc: 'Quyết chiến sinh tử với kẻ diệt tông, đại tu sĩ Hóa Thần sơ kỳ: thắng đạo tâm +30, thua chết vào luân hồi. Hắn không tự tìm tới gây chiến, chỉ ngươi chủ động bấm Tiếp tục cốt truyện mới đánh.' },
    5: { id: null, chuong: 'Kết cục · Di tông phục hưng', muc: 'Khép lại cốt truyện.' },
  };
  function storyBeat(run) {
    if (!run || !run.nhanVat || run.nhanVat.xuatThan !== ORIGIN_SHORT) return null;
    if (!run.flags || !run.flags[FLAG_SECT]) return null;
    migrateStory(run);
    const stage = run.flags[FLAG_STORY] || 0;
    if (stage >= 6) return { done: true, chuong: 'Di tông phục hưng · Đã hoàn thành',
      muc: 'Cốt truyện kiếp này đã khép lại. Sơn trang vẫn chờ ngươi gây dựng tiếp.' };
    if (stage === 0) return { cutscene: true, chuong: 'Mở đầu · Đêm diệt môn',
      muc: 'Xem cutscene mở đầu và chọn con đường của truyền nhân.' };
    if (stage === 5) {
      const ket = run.flags[FLAG_STORY_KET] === 'thua' ? 'thua' : 'thang';
      return { id: 'ev.tong_chu_di_tong_ket_' + ket,
        chuong: 'Kết cục · Di tông phục hưng', muc: 'Khép lại cốt truyện.' };
    }
    const beat = STORY_BEATS[stage] || STORY_BEATS[2];
    const realm = run.nhanVat.canhGioi || 0;
    if (stage <= 2) {
      const han = run.flags[FLAG_DE_TU_HAN];
      const muc = realm >= 1
        ? 'Về sơn môn, mở mục Trước mắt và bấm "Đệ tử đầu tiên"'
          + (han ? ' (sự kiện biến mất sau năm ' + han + ')' : ' (sự kiện chờ chừng 5 năm)') + '.'
        : beat.muc;
      return { ...beat, waiting: true, muc };
    }
    if ((run.flags[FLAG_STORY_CHO] || 0) > (run.nam || 0)) {
      return { ...beat, waiting: true,
        muc: beat.muc + ' (đang lui binh hẹn tới năm ' + run.flags[FLAG_STORY_CHO] + ')' };
    }
    if (stage === 3) {
      return realm >= 4 ? beat
        : { ...beat, waiting: true,
            muc: 'Gây dựng sơn trang và tu luyện tới Nguyên Anh để lần ra kẻ diệt tông (hiện cảnh giới ' + realm + '/4).' };
    }
    if (stage === 4) {
      return { ...beat,
        muc: 'Kẻ diệt tông là ' + enemyName(run)
          + ', đại tu sĩ Hóa Thần sơ kỳ, đã gắn nhãn tử thù trong Nhân mạch. '
          + 'Bấm Tiếp tục cốt truyện để quyết chiến khi đã sẵn sàng.' };
    }
    return beat;
  }
  function applyStory(value, ctx, h) {
    const run = ctx.run;
    const nv = run.nhanVat;
    run.flags = run.flags || {};
    if (typeof value.stage === 'number') run.flags[FLAG_STORY] = value.stage;
    if (value.ket) run.flags[FLAG_STORY_KET] = value.ket;
    if (value.cho_nam) run.flags[FLAG_STORY_CHO] = (run.nam || 0) + value.cho_nam;
    if (value.chon) run.flags['tong_chu_di_tong_story_' + value.chon] = 1;
    if (value.stones) nv.linhThach = Math.max(0, (nv.linhThach || 0) + value.stones);
    if (value.tu_vi) nv.tuVi = (nv.tuVi || 0) + value.tu_vi;
    nv.chiSo = nv.chiSo || {};
    for (const k of ['dao_tam', 'khi_van', 'than_thuc']) {
      if (value[k]) nv.chiSo[k] = (nv.chiSo[k] || 0) + value[k];
    }
    if (value.chet) {
      // Thua quyết chiến = chết thật, vào luân hồi (sau cutscene sơn
      // trang bị diệt + encounter kết cục). endRun gốc đặt run.ketThuc,
      // lifeEnd xóa sơn trang tan theo chủ.
      run.flags[FLAG_STORY] = 6;
      try {
        storyTt.core['kernel/time'].endRun(ctx,
          'tử chiến phục thù trước sơn môn Vạn Thú Sơn Trang', enemyName(run));
      } catch (e) {
        if (storyMod) storyMod.log('endRun lỗi, dùng thương thế chí mạng: ' + e.message);
        try { storyTt.core['kernel/effects'].applyEffects([{ injury: 3 }, { injury: 1 }], ctx); } catch (e2) {}
      }
      return;
    }
    if (value.de_tu) createStoryDisciple(ctx, h, value.de_tu);
    if (value.ke_thu) createStoryEnemy(ctx, h);
    if (value.prestige || value.power) {
      const key = run.flags[FLAG_SECT];
      const a = key && run.admin ? run.admin[key] : null;
      if (a && value.prestige && typeof a.prestige === 'number') a.prestige = Math.max(0, a.prestige + value.prestige);
      // power = Thế lực/Nhân đinh của tông (nhân sự)
      if (a && value.power && typeof a.power === 'number') a.power = Math.max(0, a.power + value.power);
    }
  }



  // ── Bảng nhân sự khớp ghế thật ─────────────────────────────────────
  // Bảng phải của màn Nhân sự là SectScale (hạn ngạch theo tầng tông:
  // trưởng lão 1, đại đệ tử 1) trong khi sơ đồ đếm ghế thật; tông tự lập
  // ghế cao chỉ người thật ngồi nên hạn ngạch lệch thực tế. Đếm ghế thật
  // còn sống cho hai bậc cao để bảng khớp sơ đồ.
  function ownSeatTable(run) {
    if (!run || !run.factionSeats) return null;
    const key = run.flags && run.flags[FLAG_SECT];
    if (key && run.factionSeats[key]) return run.factionSeats[key];
    const slot = sectSlot(run);
    if (slot && run.factionSeats[slot]) return run.factionSeats[slot];
    for (const k of Object.keys(run.factionSeats)) {
      const t = run.factionSeats[k] || {};
      if (Object.values(t).includes('player')) return t;
    }
    return null;
  }
  function countRealSeats(run, rank) {
    const t = ownSeatTable(run);
    if (!t) return 0;
    let n = 0;
    for (const seat of Object.keys(t)) {
      if (!seat.startsWith(rank + '.')) continue;
      const v = t[seat];
      if (typeof v !== 'string' || v === 'player') continue;
      const npc = run.npc && run.npc[v];
      if (npc && npc.song === false) continue;
      n++;
    }
    return n;
  }
  // Dọn ghế sơn trang (save đang chơi tự sửa khi tải lại): đệ tử đầu tiên
  // lỡ ngồi ghế thừa (core_disciple.1) trong khi ghế gốc .0 còn chờ
  // { resumeYear } thì chuyển về ghế gốc, bỏ ghế thừa; ghế cao trống bỏ
  // { resumeYear } như normalizeSeats gốc để không sinh người ảo thừa.
  function repairOwnSeats(run) {
    const t = ownSeatTable(run);
    if (!t) return false;
    let changed = false;
    const deTuId = run.flags && run.flags[FLAG_DE_TU_ID];
    if (deTuId) {
      const cur = Object.keys(t).find((seat) => t[seat] === deTuId);
      if (cur) {
        const rank = cur.slice(0, cur.lastIndexOf('.'));
        let i = 0;
        while (typeof t[rank + '.' + i] === 'string') i++;
        const target = rank + '.' + i;
        if (target !== cur && parseInt(cur.slice(cur.lastIndexOf('.') + 1), 10) > i) {
          t[target] = deTuId;
          delete t[cur];
          const n = run.npc && run.npc[deTuId];
          if (n) { n.seat = target; n.factionRank = rank; }
          changed = true;
        }
      }
    }
    for (const seat of Object.keys(t)) {
      if ((seat.startsWith('elder.') || seat.startsWith('core_disciple.'))
        && t[seat] && typeof t[seat] === 'object') {
        delete t[seat];
        changed = true;
      }
    }
    return changed;
  }

  // Đệ tử đầu tiên vào tông THẬT: NPC sinh bằng h.createNpc (tên ngẫu
  // nhiên theo khuôn npc.tre_linh_can), thiên linh căn một hệ, theLuc =
  // slot sơn môn, ghế trong bảng factionSeats của sơn trang, danh phận
  // de_tu + master 'player' (nhân mạch sư đồ), hảo cảm cao khởi đầu.
  function createStoryDisciple(ctx, h, mode) {
    const run = ctx.run;
    run.flags = run.flags || {};
    const oldId = run.flags[FLAG_DE_TU_ID];
    if (oldId && run.npc && run.npc[oldId] && run.npc[oldId].song) return;
    if (!h || typeof h.createNpc !== 'function') return;
    const slot = sectSlot(run) || run.viTri;
    const gender = 'nu'; // đệ tử đầu tiên cố định nữ 12 tuổi
    const id = h.createNpc({ realm: 0, gender, place: slot, template: 'npc.tre_linh_can' });
    const n = run.npc && run.npc[id];
    if (!n) return;
    n.gioiTinh = 'nu';
    n.namSinh = (run.nam || 0) - 12; // tuổi NPC = năm hiện tại - namSinh
    const heList = ['kim', 'moc', 'thuy', 'hoa', 'tho'];
    n.spiritRoot = { pham: 'thien', he: [heList[Math.floor(h.random() * heList.length)]] };
    n.phamChat = 'thien_kieu';
    n.rootProbed = true;
    n.theLuc = slot;
    n.home = slot; n.que = slot; n.noiGap = slot;
    n.haoCam = Math.max(n.haoCam || 0, mode === 'than' ? 80 : 55);
    n.pinned = true;
    // Thu đồ đệ bằng hàm gốc nếu được (danh phận, hành trang, biên niên).
    try {
      const disc = storyTt && storyTt.core['character/disciple'];
      if (disc && typeof disc.takeDisciple === 'function') disc.takeDisciple(ctx, id, true);
    } catch (e) { /* gán tay bên dưới */ }
    n.gioiTinh = 'nu'; n.namSinh = (run.nam || 0) - 12;
    n.danhPhan = 'de_tu';
    n.namDanhPhan = run.nam || 0;
    n.master = 'player';
    n.theLuc = slot;
    n.home = slot;
    n.haoCam = Math.max(n.haoCam || 0, mode === 'than' ? 80 : 55);
    // Ghế chức vụ trong bảng ghế của sơn trang (bảng chứa ghế 'player').
    const rank = mode === 'than' ? 'core_disciple' : 'inner_disciple';
    run.factionSeats = run.factionSeats || {};
    let table = null;
    for (const k of Object.keys(run.factionSeats)) {
      const t = run.factionSeats[k] || {};
      if (Object.values(t).includes('player')) { table = t; break; }
    }
    if (!table) { table = run.factionSeats[slot] = run.factionSeats[slot] || {}; }
    // Lấy ghế gốc đang chờ { resumeYear } trước, không nhảy qua nó để
    // tạo ghế thừa (sơ đồ hiện 2 đại đệ tử trong khi bảng đếm 1).
    let i = 0;
    while (typeof table[rank + '.' + i] === 'string') i++;
    table[rank + '.' + i] = id;
    n.seat = rank + '.' + i;
    n.factionRank = rank;
    run.flags[FLAG_DE_TU_ID] = id;
    run.flags[FLAG_DE_TU_TEN] = n.ten || '';
    if (storyMod) storyMod.log('Đệ tử đầu tiên ' + (n.ten || id)
      + ' (nữ, 12 tuổi, thiên linh căn) đã nhập Vạn Thú Sơn Trang, ghế ' + n.seat
      + ', hảo cảm ' + n.haoCam + '.');
  }

  // Kẻ diệt tông: NPC riêng của xuất thân này, sinh bằng h.createNpc lúc
  // mốc Nguyên Anh (trước đó người chơi chưa biết danh tính). Tên, giới
  // tính, hệ linh căn, tính cách, phẩm chất đều ngẫu nhiên theo khuôn
  // gốc; chỉ cố định cảnh giới Hóa Thần sơ kỳ (canhGioi 5, tieuCanhGioi
  // 0). Gắn nhãn tử thù trong Nhân mạch: danhPhan 'tu_thu', hảo cảm -100,
  // ghim không phai. Không thuộc tông người chơi (gỡ theLuc nếu khuôn
  // gán). Nơi ở ngẫu nhiên một địa danh thật khác sơn môn.
  function createStoryEnemy(ctx, h) {
    const run = ctx.run;
    run.flags = run.flags || {};
    const oldId = run.flags[FLAG_KE_THU_ID];
    if (oldId && run.npc && run.npc[oldId] && run.npc[oldId].song) return oldId;
    if (!h || typeof h.createNpc !== 'function') return null;
    const gender = h.random() < 0.5 ? 'nam' : 'nu';
    const mySlot = sectSlot(run);
    const places = Object.keys(run.noiChon || {}).filter((k) => k !== mySlot);
    const place = places.length
      ? places[Math.floor(h.random() * places.length)]
      : (run.viTri || mySlot);
    const id = h.createNpc({ realm: 5, subRealm: 0, gender, place });
    const n = run.npc && run.npc[id];
    if (!n) return null;
    n.canhGioi = 5; // Hóa Thần
    n.tieuCanhGioi = 0; // sơ kỳ
    delete n.theLuc;
    delete n.seat;
    delete n.factionRank;
    n.danhPhan = 'tu_thu'; // tử thù: nhãn kẻ thù diệt tông trong Nhân mạch
    n.namDanhPhan = run.nam || 0;
    n.haoCam = -100;
    n.pinned = true;
    n.chuaGap = false;
    // Kẻ diệt tông KHÔNG chủ động gây chiến: giữ nhãn tử thù/hảo cảm -100
    // trong Nhân mạch, nhưng reserveNpc giữ hắn yên một chỗ và các patch
    // huntsPlayer/keThuChuDong/scanFoes bên dưới loại hắn khỏi danh sách
    // kẻ thù tự tìm tới/truy sát. Chỉ người chơi bấm quyết chiến mới đánh.
    try { if (h.reserveNpc) h.reserveNpc(id, { label: 'Kẻ diệt tông' }); } catch (e) { /* patch vẫn chặn */ }
    run.flags[FLAG_KE_THU_ID] = id;
    run.flags[FLAG_KE_THU_TEN] = n.ten || '';
    if (storyMod) storyMod.log('Kẻ diệt tông lộ diện qua nhân mạch: ' + (n.ten || id)
      + ', đại tu sĩ Hóa Thần sơ kỳ, đã gắn nhãn tử thù trong Nhân mạch.');
    return id;
  }
  let storyTt = null;

  // Câu nhắc hệ quả lựa chọn cũ chèn vào cutscene (không để biến chưa
  // khai báo trong text encounter, validator sẽ loại).
  function storyConsequence(stage, run) {
    const f = (run && run.flags) || {};
    const lua = f[FLAG_STORY_LUA] === 'phuc_thu'
      ? 'Lời thề trước lửa cháy năm xưa vẫn nóng trong ngực ngươi.'
      : 'Ngươi đã chọn ẩn nhẫn: sống sót, gây dựng, rồi mới tính món nợ cũ.';
    const tenDeTu = discipleName(run);
    const deTu = f.tong_chu_di_tong_story_de_tu_than
      ? tenDeTu + ', thân truyền đệ tử thiên linh căn, nay đã là trụ cột của sơn trang.'
      : f.tong_chu_di_tong_story_de_tu_thu
        ? tenDeTu + ' qua ba tháng thử thách năm ấy, từ đó gọi sơn trang là nhà, gọi ngươi là sư phụ không chút do dự.'
        : f.tong_chu_di_tong_story_de_tu_lo
          ? 'Cô bé thiên linh căn năm ấy đã rời núi khi không ai mở sơn môn đón nàng. Sơn trang vẫn chỉ mình ngươi, và một cơ duyên đã lỡ.'
          : '';
    const map = { 3: [deTu, lua].filter(Boolean).join(' '),
      4: lua, 5: lua };
    return map[stage] || '';
  }
  const STORY_CUTS = {
    2: { img: 'img/cot_truyen/de_tu.webp', btn: 'Nhận đệ tử',
      lines: ['Một buổi sớm sương, trước sơn môn có cô bé mồ côi mười hai tuổi dắt con nai què, áo vải vá chằng vá đụp, mắt sáng như thú hoang.',
        '“Con không có nhà. Thú ở đây không cắn con. Cho con ở lại trông thú, con ăn ít lắm.”',
        'Ngươi đặt tay lên cổ tay nàng trắc linh căn, rồi lặng đi: một hệ thuần khiết, sáng như ngọc. Thiên linh căn, trăm năm khó gặp.',
        'Lão tông chủ từng nói: tông môn không nằm ở điện đài, nằm ở người còn nhớ nó.'] },
    3: { img: 'img/cot_truyen/nghe_don.webp', btn: 'Dò hỏi nhân mạch',
      lines: ['Nguyên Anh đã thành. Đêm ấy ngươi ngồi trên sơn môn, thần thức quét qua trăm dặm núi rừng, chợt nghe tiếng đồn cũ vọng lại từ quán trà dưới trấn.',
        '“Vạn Thú Sơn Trang năm xưa đâu phải thua một tông môn. Nghe nói chỉ một người ra tay, một đại tu sĩ Hóa Thần sơ kỳ, một đêm san bằng cả sơn môn.”',
        'Mười mấy năm, kẻ thù chỉ là bóng đen trong mưa. Nay ngươi đã là Nguyên Anh, nhân mạch khắp vùng đủ sức lần ra một cái tên.',
        'Ấn ngọc ấm lên trong tay. Đã đến lúc biết kẻ diệt tông là ai.'] },
    4: { img: 'img/cot_truyen/quyet_chien.webp', btn: 'Nghênh chiến',
      lines: ['Bình minh trên sơn môn. Sau lưng ngươi là biển "Vạn Thú Sơn Trang", {de_tu} và đệ tử, đàn thú, Mặc Ngọc trên bậc đá.',
        'Trước mặt là {ke_thu}, đại tu sĩ Hóa Thần sơ kỳ, kẻ một đêm diệt cả sơn trang năm xưa. Uy áp Hóa Thần đè xuống như núi.',
        'Mười mấy năm trước ngươi ôm ấn chạy vào mưa. Hôm nay ngươi giơ ấn lên, đường đường chính chính đòi lại món nợ diệt tông.'] },
    5: { img: 'img/cot_truyen/ket_cuc.webp', btn: 'Khép lại cốt truyện',
      lines: ['Khói trận tan dần trên sườn núi. Sơn môn vẫn đứng đó, biển gỗ vẫn treo, đàn thú trở về thú viên.',
        'Ngươi đặt tay lên biển sơn môn, nhớ lời lão tông chủ: di tông chưa chết, chừng nào còn một người nhớ tên nó.',
        'Giờ thì cả vùng núi này đều nhớ.'] },
    // Thắng: hồi tưởng 4 tranh (dạy ngự thú, thịnh thời, đêm cháy, phục hưng)
    thang: { img: 'img/cot_truyen/hoi_tuong_day_thu.webp', btn: 'Đạo tâm viên mãn (+30)',
      lines: [
        { img: 'img/cot_truyen/hoi_tuong_day_thu.webp', text: 'Ký ức ùa về. Sân thú viên năm xưa, lão tông chủ Tạ Vân Sơn nắm tay đứa trẻ là ngươi, dạy cách lắng nghe tiếng thở của linh thú: “Ngự thú không phải cưỡi lên lưng chúng, là để chúng nguyện đi cùng ngươi.”' },
        { img: 'img/cot_truyen/hoi_tuong_thinh_thoi.webp', text: 'Vạn Thú Sơn Trang thịnh thời: điện đài san sát sườn núi, hạc trắng bay qua biển sơn môn, đệ tử trăm người luyện thú trong sương sớm. Một đại tông ngự thú, ai đi qua cũng phải ngước nhìn.' },
        { img: 'img/cot_truyen/hoi_tuong_dem_chay.webp', text: 'Rồi đêm mưa ấy. Lửa đỏ cả sườn núi, lão tông chủ quay lưng đi vào biển lửa giữ cổng, để đứa trẻ ôm ấn chạy thoát. Mười mấy năm, hình bóng ấy chưa từng rời khỏi giấc mơ ngươi.' },
        { img: 'img/cot_truyen/ket_cuc.webp', text: 'Nay sơn môn lại đứng vững, kẻ diệt tông đã bại dưới tay truyền nhân. Ngươi đặt tay lên biển gỗ, khẽ nói: “Sư phụ, di tông đã về nhà.” Đạo tâm thông suốt như gương sáng.' },
      ] },
    // Thua: 1 tranh sơn trang bị diệt, rồi chết vào luân hồi
    thua: { img: 'img/cot_truyen/son_trang_bi_diet.webp', btn: 'Nhắm mắt, vào luân hồi',
      lines: [
        { img: 'img/cot_truyen/son_trang_bi_diet.webp', text: 'Uy áp Hóa Thần nghiền nát sơn môn. Biển "Vạn Thú Sơn Trang" gãy đôi trong khói lửa, đệ tử tản vào rừng, Mặc Ngọc gào lên một tiếng rồi lặng dần. Ngươi ngã xuống bậc đá, ấn ngọc tuột khỏi tay. Di tông, lại một lần nữa, tan theo chủ.' },
      ] },
  };

  // Cutscene visual novel: overlay tranh thủy mặc, bấm tiếp tục, bỏ qua
  // được (bỏ qua = chọn ẩn nhẫn mặc định để không kẹt tiến trình).
  const STORY_CSS = '.tcdt-overlay{position:fixed;inset:0;z-index:99999;background:radial-gradient(ellipse at 50% 35%,#3a4356 0%,#1c2230 55%,#0b0e14 100%);overflow:hidden;'
    + 'font-family:"Noto Serif","Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#f5eedd;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}'
    + '.tcdt-img{position:absolute;inset:0;z-index:0;width:100%;height:100%;object-fit:cover;'
    + 'animation:tcdt-zoom 16s ease-in-out infinite alternate}'
    + '@keyframes tcdt-zoom{from{transform:scale(1)}to{transform:scale(1.06)}}'
    + '.tcdt-veil{position:absolute;inset:0;z-index:2;background:radial-gradient(ellipse at center,transparent 58%,rgba(5,8,14,.32) 100%);pointer-events:none}'
    + '.tcdt-top{position:absolute;z-index:5;top:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:14px 16px}'
    + '.tcdt-title{font-size:15px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#e8d9b0;text-shadow:0 1px 6px #000}'
    + '.tcdt-btn{background:rgba(20,16,10,.55);color:#f5eedd;border:1px solid rgba(232,217,176,.55);border-radius:999px;padding:8px 16px;cursor:pointer;font-family:inherit;font-size:14px}'
    // Khối chữ gọn ở góc trống của tranh (mặc định dưới phải; tranh chủ thể
    // bên phải thì thêm .tcdt-left để chữ sang góc dưới trái), nền mờ
    // gradient trong suốt để tranh hiện gần như toàn bộ.
    + '.tcdt-box{position:absolute;z-index:3;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));'
    + 'width:min(520px,45vw);max-height:calc(100% - 92px);overflow-y:auto;box-sizing:border-box;cursor:pointer;'
    + 'background:linear-gradient(160deg,rgba(10,12,16,.14),rgba(10,12,16,.68) 55%,rgba(10,12,16,.8));'
    + '-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);'
    + 'border-top:1px solid rgba(232,217,176,.35);border-left:1px solid rgba(232,217,176,.18);'
    + 'border-radius:12px;padding:14px 16px 10px;text-shadow:0 1px 4px rgba(0,0,0,.9),0 0 14px rgba(0,0,0,.55)}'
    + '.tcdt-box.tcdt-left{right:auto;left:max(16px,env(safe-area-inset-left));'
    + 'background:linear-gradient(200deg,rgba(10,12,16,.14),rgba(10,12,16,.68) 55%,rgba(10,12,16,.8));'
    + 'border-left:none;border-right:1px solid rgba(232,217,176,.18)}'
    + '@media (max-width:700px){.tcdt-box{width:min(80vw,440px);right:10px;bottom:max(10px,env(safe-area-inset-bottom));padding:12px 14px 8px}'
    + '.tcdt-box.tcdt-left{left:10px}}'
    + '.tcdt-name{color:#e9c46a;font-size:14px;font-weight:600;letter-spacing:.04em;margin-bottom:6px}'
    + '.tcdt-text{font-size:clamp(15px,1.9vw,18px);line-height:1.6}'
    + '.tcdt-hint{text-align:right;font-size:12px;color:#d8c99e;margin-top:6px}'
    + '.tcdt-choices{display:flex;flex-direction:column;gap:8px;margin-top:10px}'
    + '.tcdt-choice{text-align:left;background:rgba(16,14,10,.45);color:#f5eedd;border:1px solid rgba(232,217,176,.5);'
    + 'border-radius:10px;padding:9px 12px;font-size:clamp(14px,1.8vw,16px);cursor:pointer;font-family:inherit;line-height:1.45}'
    + '.tcdt-scene{position:absolute;inset:0;z-index:0;opacity:0;transition:opacity 1.4s ease}'
    + '.tcdt-scene.on{opacity:1}'
    + '.tcdt-scene img,.tcdt-scene video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}'
    + '.tcdt-kb1 img{animation:tcdt-kb1 9s ease-out forwards}.tcdt-kb2 img{animation:tcdt-kb2 9s ease-out forwards}'
    + '.tcdt-kb3 img{animation:tcdt-kb3 9s ease-out forwards}.tcdt-kb4 img{animation:tcdt-kb4 9s ease-out forwards}'
    + '@keyframes tcdt-kb1{from{transform:scale(1.12) translate(1.5%,1%)}to{transform:scale(1.02) translate(-1%,0)}}'
    + '@keyframes tcdt-kb2{from{transform:scale(1.03) translate(-1.5%,0)}to{transform:scale(1.13) translate(1%,-1.5%)}}'
    + '@keyframes tcdt-kb3{from{transform:scale(1.14) translate(0,1.5%)}to{transform:scale(1.04) translate(0,-.5%)}}'
    + '@keyframes tcdt-kb4{from{transform:scale(1.04) translate(1.5%,0)}to{transform:scale(1.14) translate(-1.5%,-1%)}}'
    + '.tcdt-rain{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:.55}'
    + '.tcdt-smoke{position:absolute;z-index:1;left:-20%;width:140%;height:38%;pointer-events:none;filter:blur(28px);opacity:.5;'
    + 'background:radial-gradient(ellipse at 30% 60%,rgba(40,42,48,.75),transparent 60%),radial-gradient(ellipse at 70% 40%,rgba(60,55,50,.65),transparent 62%);animation:tcdt-smoke 11s ease-in-out infinite alternate}'
    + '@keyframes tcdt-smoke{from{transform:translateX(-3%) translateY(0)}to{transform:translateX(3%) translateY(-4%)}}'
    + '.tcdt-fire{position:absolute;inset:0;z-index:1;pointer-events:none;mix-blend-mode:screen;'
    + 'background:radial-gradient(ellipse at 62% 72%,rgba(255,120,30,.34),transparent 55%),radial-gradient(ellipse at 38% 82%,rgba(255,70,10,.22),transparent 50%);animation:tcdt-fire .9s ease-in-out infinite alternate}'
    + '@keyframes tcdt-fire{from{opacity:.45}to{opacity:1}}'
    + '.tcdt-caption{position:absolute;max-width:min(620px,86vw);pointer-events:none;z-index:3}'
    + '.tcdt-caption.tl{top:9%;left:5%}.tcdt-caption.tr{top:9%;right:5%;text-align:right}'
    + '.tcdt-caption.bl{bottom:8%;left:5%}.tcdt-caption.br{bottom:8%;right:5%;text-align:right}'
    + '.tcdt-line{font-size:clamp(17px,2.4vw,24px);line-height:1.65;font-weight:600;color:#fff7e0;opacity:0;transform:translateY(8px);transition:opacity 1.1s ease,transform 1.1s ease;'
    + 'text-shadow:0 2px 3px #000,0 0 18px rgba(0,0,0,.95),0 0 42px rgba(0,0,0,.8);margin:0 0 .45em}'
    + '.tcdt-line.on{opacity:1;transform:none}'
    + '.tcdt-line.who{color:#e9c46a;font-size:clamp(14px,1.7vw,17px);letter-spacing:.05em}'
    + '.tcdt-auto-choices{position:absolute;left:50%;bottom:7%;transform:translateX(-50%);z-index:4;display:flex;flex-direction:column;gap:10px;width:min(640px,90vw)}'
    + '.tcdt-auto-choices .tcdt-choice{background:rgba(12,10,8,.62);backdrop-filter:blur(4px);font-size:clamp(15px,2vw,18px);text-align:center}'
    + '.tcdt-ctrl{display:flex;gap:8px}'
    + '@media (prefers-reduced-motion:reduce){.tcdt-scene img,.tcdt-smoke,.tcdt-fire{animation:none!important}.tcdt-line{transition:none}}';

  // Tranh chủ thể nằm bên phải (trao Ấn, giơ Ấn phục thù, chiến thư) thì
  // khối chữ sang góc dưới trái; còn lại góc dưới phải vốn trống núi mây.
  const STORY_LEFT = ['trao_an'];
  function storyCorner(box, imgPath) {
    const left = STORY_LEFT.some((k) => String(imgPath || '').includes(k));
    box.classList.toggle('tcdt-left', left);
  }

  // Cutscene động mở đầu: 4 tranh tự chiếu như video, mưa/khói/lửa,
  // chữ in thẳng lên tranh hiện dần, không khung hộp thoại.
  function openStoryCutscene(tt, opts) {
    if (!storyMod || typeof document === 'undefined') return false;
    if (document.querySelector('.tcdt-overlay')) return false;
    if (!document.getElementById('tcdt-css')) {
      const style = document.createElement('style');
      style.id = 'tcdt-css'; style.textContent = STORY_CSS;
      document.head.append(style);
    }
    const replay = !!(opts && opts.replay);
    const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const scenes = [
      { img: 'img/cot_truyen/mo_dau_1.webp', video: 'img/cot_truyen/mo_dau_1.mp4', audio: 'audio/thuyet_minh_1.mp3', pos: 'tl', kb: 1, dur: 12700, lines: [
        'Mười mấy năm trước, một đêm mưa.',
        'Vạn Thú Sơn Trang, đại tông ngự thú, cháy đỏ cả một sườn núi.',
        'Cờ đen không chữ dựng dưới sơn môn. Xích sắt kéo lê trên bậc đá.'] },
      { img: 'img/cot_truyen/mo_dau_2.webp', video: 'img/cot_truyen/mo_dau_2.mp4', audio: 'audio/thuyet_minh_2.mp3', pos: 'tr', kb: 2, dur: 12000, lines: [
        { who: 'Lão tông chủ Tạ Vân Sơn' },
        '“Đừng khóc. Nghe cho kỹ.”',
        '“Đêm nay sơn trang không giữ được nữa, nhưng di tông chưa chết, chừng nào còn một người nhớ tên nó.”'] },
      { img: 'img/cot_truyen/mo_dau_3.webp', video: 'img/cot_truyen/mo_dau_3.mp4', audio: 'audio/thuyet_minh_3.mp3', pos: 'tl', kb: 3, dur: 24100, lines: [
        'Lão tông chủ quỳ xuống, hai tay nâng Vạn Thú Ngự Ấn còn ấm, tua vàng đẫm nước mưa.',
        'Bên cạnh là trứng Ấn Tâm Kỳ Lân ngọc bích vân vảy vàng, thánh huyết khẽ rung theo nhịp tim ngươi.',
        '“Ấn là trấn tông chi bảo. Kỳ lân là bản mệnh của ngươi: ngươi sống nó sống, ngươi lên cảnh nào nó theo cảnh ấy. Cả hai, giao cho ngươi.”'] },
      { img: 'img/cot_truyen/mo_dau_4.webp', video: 'img/cot_truyen/mo_dau_4.mp4', audio: 'audio/thuyet_minh_4.mp3', pos: 'tl', kb: 4, dur: 17600, lines: [
        'Ngươi ôm ấn và trứng kỳ lân chạy vào mưa.',
        'Sau lưng, sơn trang sụp xuống trong lửa. Lão tông chủ quay lưng đi vào biển cháy giữ cổng.',
        'Không người thân, không tông môn. Chỉ còn một cái tên phải dựng lại từ tro tàn: Vạn Thú Sơn Trang.'],
        choices: [
          { text: 'Giữ ấn ẩn nhẫn, sống sót trước, phục hưng sau (đạo tâm +1)', lua: 'an_nhan' },
          { text: 'Thề trước lửa cháy: thù diệt môn, nhất định phải trả (khí vận +1)', lua: 'phuc_thu' } ] },
      { img: 'img/cot_truyen/son_mon.webp', audio: 'audio/thuyet_minh_5.mp3', pos: 'bl', kb: 1, dur: 10500, lines: [
        'Sáu năm sau.',
        'Sơn trang giữa rừng đã có mái tranh, sân phơi dược, thú viên rào tre.',
        'Chỉ còn thiếu một sơn môn cho ra dáng tông môn.'] },
      { img: 'img/cot_truyen/son_mon.webp', audio: 'audio/thuyet_minh_6.mp3', pos: 'br', kb: 2, dur: 10800, lines: [
        'Đêm đêm ngươi vẫn mơ thấy cổng đá xưa cháy đỏ trong mưa.',
        'Hôm nay, dựng lại sơn môn. Dựng lại cái tên đã bị chôn cùng đêm diệt môn.'],
        choices: [
          { text: 'Tự tay khắc biển “Vạn Thú Sơn Trang”, dựng cổng gỗ (uy danh +10, linh thạch +300, đạo tâm +1)', sonMon: 'go' },
          { text: 'Thuê thợ dựng cổng đá cho xứng di tông (−80 linh thạch, uy danh +10, linh thạch +300, nhân sự +5)', sonMon: 'da' } ] },
    ];
    const overlay = document.createElement('div'); overlay.className = 'tcdt-overlay';
    const stage = document.createElement('div'); stage.style.cssText = 'position:absolute;inset:0';
    const veil = document.createElement('div'); veil.className = 'tcdt-veil';
    const top = document.createElement('div'); top.className = 'tcdt-top'; top.style.zIndex = '5';
    const title = document.createElement('div'); title.className = 'tcdt-title';
    title.textContent = 'Di tông phục hưng · Đêm diệt môn';
    const ctrl = document.createElement('div'); ctrl.className = 'tcdt-ctrl';
    const soundBtn = document.createElement('button'); soundBtn.className = 'tcdt-btn'; soundBtn.textContent = 'Tắt tiếng';
    const pauseBtn = document.createElement('button'); pauseBtn.className = 'tcdt-btn'; pauseBtn.textContent = 'Tạm dừng';
    const skip = document.createElement('button'); skip.className = 'tcdt-btn'; skip.textContent = 'Bỏ qua ✕';
    ctrl.append(soundBtn, pauseBtn, skip); top.append(title, ctrl);
    overlay.append(stage, veil, top);
    document.body.append(overlay);
    let raf = 0;
    let idx = 0, done = false, paused = false, luaChon = 'an_nhan';
    let soundOn = true; try { soundOn = localStorage.getItem('tong_chu_di_tong:thuyet-minh') !== 'off'; } catch (e) {}
    const narration = document.createElement('audio'); narration.preload = 'auto';
    let advanceFn = null, sceneStart = 0, sceneDur = 0, remainingMs = 0, advanced = false;
    const stopNarration = () => { try { narration.pause(); narration.removeAttribute('src'); narration.load(); } catch (e) {} };
    const playNarration = () => {
      if (!soundOn || paused || done) return;
      const pr = narration.play();
      if (pr && pr.catch) pr.catch(() => { soundBtn.textContent = 'Bật thuyết minh'; });
    };
    soundBtn.textContent = soundOn ? 'Tắt tiếng' : 'Bật thuyết minh';
    soundBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!soundOn || narration.paused) { soundOn = true; soundBtn.textContent = 'Tắt tiếng'; playNarration(); }
      else { soundOn = false; soundBtn.textContent = 'Bật thuyết minh'; narration.pause(); }
      try { localStorage.setItem('tong_chu_di_tong:thuyet-minh', soundOn ? 'on' : 'off'); } catch (err) {}
    });
    let timers = [];
    const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
    const finish = (lua, sonMon) => {
      if (done) return; done = true; clearTimers(); cancelAnimationFrame(raf); stopNarration(); overlay.remove();
      if (!replay) {
        try { tt.game.modAction(MOD_ID, 'ghi_lua_dau', { lua: lua || luaChon || 'an_nhan', sonMon: sonMon || 'go' }); }
        catch (e) { if (storyMod) storyMod.log('Ghi lựa chọn mở đầu lỗi: ' + e.message); }
      }
    };
    const showScene = () => {
      if (done) return;
      clearTimers();
      const sc = scenes[idx];
      overlay.querySelectorAll('.tcdt-caption,.tcdt-auto-choices').forEach((el) => el.remove());
      stage.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'tcdt-scene tcdt-kb' + sc.kb;
      const img = document.createElement('img'); img.alt = '';
      let vid = null;
      if (sc.video && !reduced) {
        vid = document.createElement('video');
        vid.muted = true; vid.loop = true; vid.autoplay = true; vid.playsInline = true;
        vid.setAttribute('muted',''); vid.setAttribute('playsinline','');
        try { vid.poster = storyMod.assetUrl(sc.img); } catch (e) {}
        vid.onerror = () => { try { storyMod.log('Cutscene: không phát được video ' + sc.video + ', dùng tranh tĩnh.'); } catch (e) {} vid.remove(); };
        try { vid.src = storyMod.assetUrl(sc.video); } catch (e) { vid = null; }
      }
      // Tranh mới có thể thiếu trong gói đã cài (cache/cập nhật dở):
      // lỗi tải thì log rõ và dự phòng tranh trao Ấn cũ luôn có trong gói.
      let daDuPhong = false;
      const duPhong = (ly) => {
        if (daDuPhong) { img.style.display = 'none'; return; }
        daDuPhong = true;
        try { storyMod.log('Cutscene: không tải được tranh ' + sc.img + ' (' + ly + '), dùng tranh dự phòng trao_an. Hãy cập nhật lại mod trong Emyeu Hub rồi tải lại trang.'); } catch (e) {}
        try { img.src = storyMod.assetUrl('img/cot_truyen/trao_an.webp'); }
        catch (e) { img.style.display = 'none'; }
      };
      img.onerror = () => duPhong('lỗi tải ảnh');
      try { img.src = storyMod.assetUrl(sc.img); } catch (e) { duPhong(e.message); }
      wrap.append(img); if (vid) wrap.append(vid); stage.append(wrap);
      if (vid) { const pr = vid.play(); if (pr && pr.catch) pr.catch(() => {}); }
      // Hiện tranh ngay, không phụ thuộc requestAnimationFrame
      wrap.classList.add('on');
      const cap = document.createElement('div');
      cap.className = 'tcdt-caption ' + sc.pos;
      const lineEls = sc.lines.map((l) => {
        const p = document.createElement('p');
        p.className = 'tcdt-line' + (typeof l === 'object' ? ' who' : '');
        p.textContent = typeof l === 'object' ? l.who : l;
        cap.append(p); return p;
      });
      overlay.append(cap);
      const lens = sc.lines.map((l) => Math.max(8, String(typeof l === 'object' ? l.who : l).length));
      const totalLen = lens.reduce((a, b) => a + b, 0); let acc = 0;
      lineEls.forEach((el, i) => { const at = reduced ? 0 : 400 + (acc / totalLen) * (sc.dur - 1800); acc += lens[i]; later(() => el.classList.add('on'), at); });
      advanced = false; sceneDur = sc.dur; sceneStart = Date.now(); remainingMs = sc.dur;
      if (sc.audio) {
        try { narration.src = storyMod.assetUrl(sc.audio); narration.currentTime = 0; } catch (e) { try { storyMod.log('Cutscene: không tải được thuyết minh ' + sc.audio); } catch (err) {} }
        narration.onerror = () => { try { storyMod.log('Cutscene: lỗi phát thuyết minh ' + sc.audio); } catch (e) {} };
        narration.onended = () => { if (!paused && !advanced) later(() => advanceFn && advanceFn(), 900); };
        playNarration();
      }
      const advance = () => {
        if (advanced) return; advanced = true; narration.pause();
        cap.remove();
        if (sc.choices) {
          const box = document.createElement('div'); box.className = 'tcdt-auto-choices';
          for (const c of sc.choices) {
            const b = document.createElement('button'); b.className = 'tcdt-choice'; b.textContent = c.text;
            b.addEventListener('click', (e) => {
              e.stopPropagation(); box.remove();
              if (c.lua) { luaChon = c.lua; idx++; showScene(); }
              else finish(luaChon, c.sonMon);
            });
            box.append(b);
          }
          overlay.append(box);
        } else if (idx < scenes.length - 1) { idx++; showScene(); }
        else finish(luaChon, 'go');
      };
      if (!paused) later(advance, sc.dur);
      overlay._tcdtAdvance = advance; advanceFn = advance;
      overlay._tcdtCap = cap;
    };
    pauseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      paused = !paused;
      pauseBtn.textContent = paused ? 'Chiếu tiếp' : 'Tạm dừng';
      overlay.querySelectorAll('.tcdt-scene video').forEach((v) => { if (paused) v.pause(); else v.play().catch(() => {}); });
      overlay.querySelectorAll('.tcdt-scene img').forEach((el) => { el.style.animationPlayState = paused ? 'paused' : ''; });
      if (paused) { remainingMs = Math.max(600, sceneDur - (Date.now() - sceneStart)); clearTimers(); narration.pause(); }
      else { sceneStart = Date.now() - (sceneDur - remainingMs); later(() => advanceFn && advanceFn(), remainingMs); playNarration(); }
    });
    skip.addEventListener('click', (e) => { e.stopPropagation(); finish(luaChon, 'go'); });
    showScene();
    return true;
  }
  function openChapterCutscene(tt, beat, stage, run, then) {
    const ket = run && run.flags ? run.flags[FLAG_STORY_KET] : null;
    const cut = stage === 5 && (ket === 'thang' || ket === 'thua') ? STORY_CUTS[ket] : STORY_CUTS[stage];
    if (!cut || !storyMod || typeof document === 'undefined') { then(); return; }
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
    try { img.src = storyMod.assetUrl(cut.img); } catch (e) { img.style.display = 'none'; }
    const veil = document.createElement('div'); veil.className = 'tcdt-veil';
    const top = document.createElement('div'); top.className = 'tcdt-top';
    const title = document.createElement('div'); title.className = 'tcdt-title';
    title.textContent = beat.chuong;
    const skip = document.createElement('button'); skip.className = 'tcdt-btn';
    skip.textContent = 'Bỏ qua ✕';
    top.append(title, skip);
    const box = document.createElement('div'); box.className = 'tcdt-box';
    storyCorner(box, cut.img);
    const nameEl = document.createElement('div'); nameEl.className = 'tcdt-name';
    nameEl.textContent = beat.chuong;
    const textEl = document.createElement('div'); textEl.className = 'tcdt-text';
    const choicesEl = document.createElement('div'); choicesEl.className = 'tcdt-choices';
    const hint = document.createElement('div'); hint.className = 'tcdt-hint';
    box.append(nameEl, textEl, choicesEl, hint);
    overlay.append(img, veil, top, box);
    document.body.append(overlay);
    const consequence = storyConsequence(stage, run);
    const tenDeTu = discipleName(run);
    const rawLines = consequence ? [consequence, ...cut.lines] : cut.lines;
    const tenKeThu = enemyName(run);
    const lines = rawLines.map((l) => { const t = typeof l === 'string' ? l : l.text; return { img: typeof l === 'string' ? null : l.img, text: t.split('{de_tu}').join(tenDeTu).split('{ke_thu}').join(tenKeThu) }; });
    let idx = 0;
    let done = false;
    const finish = () => { if (done) return; done = true; overlay.remove(); then(); };
    skip.addEventListener('click', (e) => { e.stopPropagation(); finish(); });
    const show = () => {
      textEl.textContent = lines[idx].text;
      if (lines[idx].img) { img.style.display = ''; storyCorner(box, lines[idx].img); try { img.src = storyMod.assetUrl(lines[idx].img); } catch (e) { img.style.display = 'none'; } }
      choicesEl.innerHTML = '';
      if (idx === lines.length - 1) {
        hint.style.display = 'none';
        const b = document.createElement('button');
        b.className = 'tcdt-choice';
        b.textContent = cut.btn;
        b.addEventListener('click', (e) => { e.stopPropagation(); finish(); });
        choicesEl.append(b);
      } else {
        hint.style.display = '';
        hint.textContent = 'Chạm để tiếp tục ▾';
      }
    };
    overlay.addEventListener('click', () => {
      if (idx < lines.length - 1) { idx++; show(); }
    });
    show();
  }
  let storyQueued = false;      // mốc sẵn sàng nhưng encounter/trận đang mở
  let storyOpeningStage = -1;   // chương đang mở/đang chờ đóng, chống mở trùng
  function tryAdvanceStory(tt, manual) {
    try {
      const s = tt.state();
      const run = s && s.run;
      const beat = storyBeat(run);
      if (!beat) return 'none';
      const stage = (run.flags && run.flags[FLAG_STORY]) || 0;
      if (stage >= 1 && stage <= 2 && !beat.done) {
        // Chương đệ tử chờ ở Trước mắt: chỉ ghi hạn/xét hết hạn, không popup.
        try { tt.game.modAction(MOD_ID, 'kiem_de_tu', {}); } catch (e) { /* chưa ghi được */ }
        return 'waiting';
      }
      if (beat.done || beat.waiting) return 'waiting';
      if (storyOpeningStage === stage) return 'queued'; // đã mở chương này, chờ đóng
      if (run.active) { storyQueued = true; return 'queued'; } // đang có encounter/trận: xếp hàng, không spam
      if (beat.cutscene) { storyOpeningStage = 0; openStoryCutscene(tt, {}); return 'cutscene'; }
      if (stage === 4 && !manual) return 'waiting';
      storyOpeningStage = stage;
      storyQueued = false;
      const open = () => {
        try { tt.game.modAction(MOD_ID, 'mo_cot_truyen', {}); }
        catch (e) { storyOpeningStage = -1; storyQueued = true; }
      };
      openChapterCutscene(tt, beat, stage, run, open);
      return 'opened';
    } catch (e) {
      return 'error';
    }
  }
  function storyRetry(tt) {
    storyOpeningStage = -1;
    if (storyQueued) { storyQueued = false; setTimeout(() => tryAdvanceStory(tt, false), 800); }
    else setTimeout(() => tryAdvanceStory(tt, false), 800);
  }

  (window.tuTienMods = window.tuTienMods || []).push({
    id: MOD_ID,
    name: 'Tông chủ di tông',
    version: '2.11.2',
    overrides: [ITEM_ID],
    boot(tt, mod) {
      storyMod = mod;
      storyTt = tt;
      // Chân dung ngự linh từng cấp: khóa portrait familiar.<khuôn>.<dạng>
      // (au/truong/dai/hoa) + ảnh khuôn địch, tranh ngọc bích sừng vàng
      // thay tranh mực đen mặc định của game.
      try {
        KY_LAN_TIERS.forEach((def, i) => {
          const url = mod.assetUrl('img/ky_lan/chan_dung_cap' + (i + 1) + '.webp');
          for (const form of ['au', 'truong', 'dai', 'hoa']) {
            tt.assets.set('portrait', 'familiar.' + def.template + '.' + form, url);
          }
          tt.assets.set('enemy', def.template, url);
        });
      } catch (e) { mod.log('Đăng ký chân dung kỳ lân lỗi: ' + e.message); }
      // Chương đệ tử đầu tiên hiện ở mục Trước mắt của sơn môn như sự
      // kiện/cơ duyên thường (modifier placeActivities chính thức):
      // đạt Luyện Khí mới hiện, hết hạn 5 năm thì biến mất.
      mod.modify('placeActivities', ({ slot, value }) => {
        try {
          const run = tt.state() && tt.state().run;
          if (!run || !run.nhanVat || run.nhanVat.xuatThan !== ORIGIN_SHORT) return value;
          const stage = (run.flags && run.flags[FLAG_STORY]) || 0;
          if (stage < 1 || stage > 2) return value;
          if ((run.nhanVat.canhGioi || 0) < 1) return value;
          if (slot !== sectSlot(run)) return value;
          const han = run.flags[FLAG_DE_TU_HAN];
          if (han && (run.nam || 0) > han) return value;
          if (value.some((a) => a && a.id === DE_TU_EV)) return value;
          return [...value, { id: DE_TU_EV, kind: 'su_kien' }];
        } catch (e) { return value; }
      });
      mod.addAction('dong_bo_ky_lan', (ctx) => {
        try { syncKyLanRun(ctx.run, mod); } catch (e) { mod.log('Đồng bộ kỳ lân lỗi: ' + e.message); }
        return 'khong_tick';
      });
      // Thánh huyết: máu + công thường kỳ lân = 2,5x người chơi thật.
      try {
        mod.patch('core/combat/familiar', 'buildFamiliarUnit', (goc) => (content, nv, f) => {
          const u = goc(content, nv, f);
          if (!u || !f || !KY_LAN_TEMPLATES.has(f.template)) return u;
          try {
            const sheet = tt.core['combat/sheet'].playerSheet(nv, content);
            const hpRatio = u.khiHuyetToiDa > 0 ? u.khiHuyet / u.khiHuyetToiDa : 1;
            u.khiHuyetToiDa = Math.round(2.5 * sheet.maxHp);
            u.khiHuyet = Math.max(1, Math.round(u.khiHuyetToiDa * hpRatio));
            u.khiHuyetThapNhat = u.khiHuyet;
            const targetPower = 2.5 * sheet.spellPower;
            const ratio = u.spellPower > 0 ? targetPower / u.spellPower : 1;
            u.spellPower = targetPower;
            if (u.bodyPower) u.bodyPower = 2.5 * (sheet.bodyPower || sheet.spellPower);
            for (const c of u.chieu || []) {
              if (c.dang === 'cong' || c.dang === 'khong_che') c.uy *= ratio;
            }
          } catch (e) { /* giữ đơn vị gốc */ }
          return u;
        });
      } catch (e) { mod.log('Patch kỳ lân thánh huyết lỗi: ' + e.message); }
      // Ngự lực: kỳ lân Thánh huyết giá gốc 29, ngân sách cơ bản ~26.
      // Không giảm giá nữa: tông chủ được cấp Thông Thần Đan gốc
      // (thần thức +12 = ngự lực +3) nên hiển thị đúng 29/29 từ Phàm Nhân.
      mod.addEffect('tong_chu_di_tong_story', (value, ctx, effect, h) => applyStory(value || {}, ctx, h), {
        validate: (v) => (v && typeof v === 'object' ? undefined : 'cần object mốc cốt truyện'),
      });
      mod.addAction('ghi_lua_dau', (ctx, args) => {
        const run = ctx.run;
        run.flags = run.flags || {};
        if (!run.flags[FLAG_STORY]) {
          const lua = args && args.lua === 'phuc_thu' ? 'phuc_thu' : 'an_nhan';
          const sonMon = args && args.sonMon === 'da' ? 'da' : 'go';
          run.flags[FLAG_STORY] = 2; // mở đầu đã gộp dựng sơn môn (sáu năm sau)
          run.flags[FLAG_V250] = 1;
          run.flags[FLAG_STORY_LUA] = lua;
          run.flags[FLAG_STORY_NAM] = run.nam || 0;
          run.flags['tong_chu_di_tong_story_son_mon_' + sonMon] = 1;
          const nv = run.nhanVat;
          nv.chiSo = nv.chiSo || {};
          if (lua === 'phuc_thu') nv.chiSo.khi_van = (nv.chiSo.khi_van || 0) + 1;
          else nv.chiSo.dao_tam = (nv.chiSo.dao_tam || 0) + 1;
          const key = run.flags[FLAG_SECT];
          const adm = key && run.admin ? run.admin[key] : null;
          // Dựng lại sơn môn: uy danh tông môn +10, linh thạch +300 (cả hai cách)
          nv.linhThach = (nv.linhThach || 0) + 300;
          if (adm && typeof adm.prestige === 'number') adm.prestige += 10;
          if (sonMon === 'da') {
            nv.linhThach = Math.max(0, nv.linhThach - 80);
            if (adm && typeof adm.power === 'number') adm.power += 5;
          } else {
            nv.chiSo.dao_tam = (nv.chiSo.dao_tam || 0) + 1;
          }
          mod.log('Cốt truyện Di tông phục hưng bắt đầu: '
            + (lua === 'phuc_thu' ? 'thề phục thù' : 'giữ ấn ẩn nhẫn')
            + '; sáu năm sau dựng sơn môn ' + (sonMon === 'da' ? 'cổng đá.' : 'cổng gỗ khắc tay.'));
        }
        storyOpeningStage = -1;
        return 'khong_tick';
      });
      mod.addAction('kiem_de_tu', (ctx) => {
        const run = ctx.run;
        run.flags = run.flags || {};
        const stage = run.flags[FLAG_STORY] || 0;
        if (stage >= 1 && stage <= 2 && run.nhanVat) {
          const realm = run.nhanVat.canhGioi || 0;
          const years = (run.nam || 0) - (run.flags[FLAG_STORY_NAM] || run.nam || 0);
          if (realm >= 1 && !run.flags[FLAG_DE_TU_HAN]) {
            run.flags[FLAG_DE_TU_HAN] = (run.nam || 0) + 5;
            mod.log('Cô bé thiên linh căn mười hai tuổi đã tới sơn môn: sự kiện "Đệ tử đầu tiên" '
              + 'ở mục Trước mắt, biến mất sau năm ' + run.flags[FLAG_DE_TU_HAN] + '.');
          }
          const han = run.flags[FLAG_DE_TU_HAN];
          if ((han && (run.nam || 0) > han) || (realm < 1 && years >= 15)) {
            run.flags[FLAG_STORY] = 3;
            run.flags.tong_chu_di_tong_story_de_tu_lo = 1;
            mod.log('Cơ duyên đệ tử đầu tiên đã lỡ: cô bé thiên linh căn rời núi. '
              + 'Cốt truyện đi tiếp chương sau.');
          }
        }
        return 'khong_tick';
      });
      mod.addAction('mo_cot_truyen', (ctx, args, h) => {
        // Quyết chiến mà NPC kẻ thù đã mất/chết: sinh lại đúng Hóa Thần sơ kỳ.
        try {
          if ((ctx.run.flags[FLAG_STORY] || 0) === 4) createStoryEnemy(ctx, h);
        } catch (e) { mod.log('Sinh kẻ diệt tông lỗi: ' + e.message); }
        const beat = storyBeat(ctx.run);
        if (!beat || beat.done || beat.waiting || beat.cutscene || !beat.id) return 'khong_tick';
        if (ctx.run.active) { storyQueued = true; return 'khong_tick'; }
        let opened = false;
        try { opened = h.openEncounter(beat.id); }
        catch (e) { storyQueued = true; }
        if (!opened) storyQueued = true;
        return 'khong_tick';
      });
      // Kẻ diệt tông không thể gây chiến trước: loại NPC này khỏi mọi
      // cơ chế kẻ thù chủ động tìm tới/truy sát của game. Nhãn tử thù và
      // hảo cảm -100 trong Nhân mạch giữ nguyên; chỉ người chơi bấm
      // quyết chiến trong panel mới có trận đánh.
      const laKeDietTong = (run, n) => {
        const id = run && run.flags ? run.flags[FLAG_KE_THU_ID] : null;
        return !!(id && n && run.npc && run.npc[id] === n);
      };
      try {
        mod.patch('core/character/npc', 'huntsPlayer', (goc) => (run, n) =>
          laKeDietTong(run, n) ? false : goc(run, n));
        mod.patch('core/character/npc', 'scanFoes', (goc) => (run) =>
          goc(run).filter(([id]) => id !== (run.flags && run.flags[FLAG_KE_THU_ID])));
        mod.patch('core/character/npc', 'keThuChuDong', (goc) => (ctx) =>
          goc(ctx).filter((id) => id !== (ctx.run.flags && ctx.run.flags[FLAG_KE_THU_ID])));
      } catch (e) { mod.log('Chặn kẻ diệt tông gây chiến lỗi: ' + e.message); }
      // Bỏ chặn lập tông chỉ khi cờ dangLapSonTrang bật (lúc khởi tạo sơn
      // trang); ngoài ra gọi hàm gốc nguyên trạng.
      mod.patch('core/admin/found', 'foundBlock', (goc) => (ctx, route, skipCost) =>
        dangLapSonTrang ? undefined : goc(ctx, route, skipCost));
      mod.patch('core/admin/found', 'canFoundSect', (goc) => (ctx, route) =>
        dangLapSonTrang ? true : goc(ctx, route));
      // Bảng nhân sự: trưởng lão/đại đệ tử hiện số ghế thật của sơn trang
      // thay vì hạn ngạch tầng tông (không trưởng lão thì 0).
      try {
        mod.patch('core/world/faction', 'sectScale', (goc) => (ctx, slot) => {
          const scale = goc(ctx, slot);
          try {
            const run = ctx && ctx.run;
            if (!run || !run.flags || !run.flags[FLAG_SECT]) return scale;
            if (slot !== run.flags[FLAG_SECT] && slot !== sectSlot(run)) return scale;
            return { ...scale, elder: countRealSeats(run, 'elder'),
              coreDisciple: countRealSeats(run, 'core_disciple') };
          } catch (e) { return scale; }
        });
      } catch (e) { mod.log('Vá bảng nhân sự lỗi: ' + e.message); }
      mod.addAction('gan_nhan_ngu_thu', (ctx) => {
        try { if (ctx && ctx.run) ganNhanNguThu(ctx.run, mod); }
        catch (e) { mod.log('Gắn nhãn ngự thú lỗi: ' + e.message); }
        return 'khong_tick';
      });
      mod.addAction('don_ghe', (ctx) => {
        try {
          if (ctx && ctx.run && repairOwnSeats(ctx.run)) {
            const key = ctx.run.flags && ctx.run.flags[FLAG_SECT];
            try {
              const self = tt.core['admin/self_sect'];
              if (self && typeof self.normalizeSeats === 'function' && key) self.normalizeSeats(ctx, key);
            } catch (e) { /* đã dọn tay ở trên */ }
            mod.log('Đã dọn ghế sơn trang: bảng nhân sự khớp ghế thật.');
          }
        } catch (e) { mod.log('Dọn ghế lỗi: ' + e.message); }
        return 'khong_tick';
      });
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

      // Save cũ đang chơi chưa có tâm pháp: cấp bổ sung đúng 1 lần.
      mod.addAction('cap_tam_phap', (ctx) => {
        try {
          const run = ctx && ctx.run;
          if (run && run.nhanVat && run.nhanVat.xuatThan === ORIGIN_SHORT) {
            run.flags = run.flags || {};
            if (!run.flags[FLAG_MANUAL]) {
              tt.core['kernel/effects'].applyEffects([{ add_item: MANUAL_ID }], ctx);
              run.flags[FLAG_MANUAL] = 'player';
              mod.log('Đã cấp bổ sung Dưỡng Thú Quyết cho tông chủ (tâm pháp ngự thú gốc).');
            }
          }
        } catch (e) { mod.log('Cấp Dưỡng Thú Quyết lỗi: ' + e.message); }
        return 'khong_tick';
      });
      mod.addAction('nhan_tam_phap', (ctx) => {
        try {
          tt.core['kernel/effects'].applyEffects([{ add_item: MANUAL_ID }], ctx);
        } catch (e) {
          mod.log('nhan_tam_phap lỗi: ' + e.message);
          throw new tt.core['kernel/context'].LoiNguoiChoi('Chưa nhận được lúc này. Kiểm tra log Mods.');
        }
        return 'khong_tick';
      });

      // Save cũ chưa có đan: cấp bổ sung đúng 1 lần (chống farm thần thức).
      mod.addAction('cap_ngu_luc', (ctx) => {
        try {
          const run = ctx && ctx.run;
          if (run && run.nhanVat && run.nhanVat.xuatThan === ORIGIN_SHORT) {
            run.flags = run.flags || {};
            if (!run.flags[FLAG_PILL]) {
              tt.core['kernel/effects'].applyEffects([{ add_item: PILL_ID }], ctx);
              run.flags[FLAG_PILL] = 'player';
              mod.log('Đã cấp bổ sung Thông Thần Đan cho tông chủ (thần thức +12, ngự lực +3).');
            }
          }
        } catch (e) { mod.log('Cấp Thông Thần Đan lỗi: ' + e.message); }
        return 'khong_tick';
      });
      mod.addAction('nhan_ngu_luc', (ctx) => {
        const run = ctx && ctx.run;
        run.flags = (run && run.flags) || {};
        if (run.flags[FLAG_PILL]) {
          throw new tt.core['kernel/context'].LoiNguoiChoi('Đã nhận Thông Thần Đan kiếp này rồi (mỗi kiếp một viên).');
        }
        try {
          tt.core['kernel/effects'].applyEffects([{ add_item: PILL_ID }], ctx);
          run.flags[FLAG_PILL] = 'player';
        } catch (e) {
          if (e && e.name === 'LoiNguoiChoi') throw e;
          mod.log('nhan_ngu_luc lỗi: ' + e.message);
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
              + 'kèm bảo vật cá nhân <b>Vạn Thú Ngự Ấn</b>, <b>Trứng Ấn Tâm Kỳ Lân</b>  tâm pháp ngự thú gốc <b>Dưỡng Thú Quyết</b> (học được từ Phàm Nhân) và <b>Thông Thần Đan</b> (thần thức +12, ngự lực +3, đủ đeo kỳ lân 29) trong túi đồ. Chết là sơn trang tan theo chủ, kiếp sau lập mới tinh.</p>'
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
            btn2.textContent = 'Nhận lại Trứng Ấn Tâm Kỳ Lân';
            btn2.style.cssText = 'margin-top:10px;margin-left:8px;padding:6px 12px;cursor:pointer';
            btn2.onclick = () => {
              try { tt.game.modAction(MOD_ID, 'nhan_trung', {}); }
              catch (e) { state.textContent = 'Lỗi: ' + e.message; }
            };
            const btn3 = document.createElement('button');
            btn3.textContent = 'Nhận lại Dưỡng Thú Quyết';
            btn3.style.cssText = 'margin-top:10px;margin-left:8px;padding:6px 12px;cursor:pointer';
            btn3.onclick = () => {
              try { tt.game.modAction(MOD_ID, 'nhan_tam_phap', {}); }
              catch (e) { state.textContent = 'Lỗi: ' + e.message; }
            };
            const btn4 = document.createElement('button');
            btn4.textContent = 'Nhận Thông Thần Đan (+3 ngự lực)';
            btn4.style.cssText = 'margin-top:10px;margin-left:8px;padding:6px 12px;cursor:pointer';
            btn4.onclick = () => {
              try { tt.game.modAction(MOD_ID, 'nhan_ngu_luc', {}); }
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
            const kyBox = document.createElement('div');
            kyBox.style.cssText = 'margin-top:14px;padding-top:10px;border-top:1px solid rgba(128,128,128,.35)';
            const kyTitle = document.createElement('div');
            kyTitle.style.cssText = 'font-weight:700';
            kyTitle.textContent = 'Ấn Tâm Kỳ Lân · Bản mệnh thánh huyết';
            const kyText = document.createElement('p');
            kyText.style.cssText = 'margin:6px 0;opacity:.9';
            try {
              const runNow = tt.state() && tt.state().run;
              const fNow = runNow ? findKyLan(runNow) : null;
              if (fNow) {
                const tNow = kyLanTierOf(runNow);
                const defNow = KY_LAN_TIERS[tNow];
                kyText.textContent = 'Cấp ' + (tNow + 1) + '/6 · ' + defNow.ten + ' (' + defNow.canh
                  + ') — máu và công thường gấp 2,5 lần ngươi, cảnh giới đồng bộ theo ngươi, tự tiến hóa không cần điều kiện.';
                const kyImg = document.createElement('img');
                kyImg.alt = defNow.ten;
                kyImg.style.cssText = 'width:100%;max-width:520px;border-radius:8px;display:block';
                kyImg.onerror = () => { kyImg.style.display = 'none'; };
                try { kyImg.src = mod.assetUrl(defNow.img); } catch (e) { kyImg.style.display = 'none'; }
                kyBox.append(kyTitle, kyText, kyImg);
              } else {
                kyText.textContent = 'Ấp nở Trứng Ấn Tâm Kỳ Lân để nhận bản mệnh linh thú 6 cấp, đồng bộ cảnh giới Phàm Nhân tới Hóa Thần.';
                kyBox.append(kyTitle, kyText);
              }
            } catch (e) { kyText.textContent = 'Ấn Tâm Kỳ Lân bản mệnh thánh huyết 6 cấp.'; kyBox.append(kyTitle, kyText); }
            storyBox.append(storyTitle, storyText, btnStory, btnCut);
            box.append(label, state, btn, btn2, btn3, btn4, kyBox, storyBox);
            el.append(box);
          };
          draw();
        },
      });
    },
    ready(tt, mod) {
      storyMod = mod || storyMod;
      storyTt = tt;
      setTimeout(() => { try { tt.game.modAction(MOD_ID, 'gan_nhan_ngu_thu', {}); tt.game.modAction(MOD_ID, 'don_ghe', {}); tt.game.modAction(MOD_ID, 'cap_tam_phap', {}); tt.game.modAction(MOD_ID, 'cap_ngu_luc', {}); } catch (e) {} trySyncKyLan(tt); }, 900);
      const auto = () => {
        try {
          const run = tt.state().run;
          if (!run || (run.nam || 0) === storyLastTry) return;
          storyLastTry = run.nam || 0;
          setTimeout(() => { trySyncKyLan(tt); tryAdvanceStory(tt, false); }, 600);
        } catch (e) { /* chưa vào kiếp */ }
      };
      tt.on('timePass', auto);
      tt.on('encounterStart', (e) => {
        if (e && e.id === DE_TU_EV) {
          try {
            const run = tt.state().run;
            const beat = storyBeat(run);
            if (beat) openChapterCutscene(tt, beat, 2, run, () => {});
          } catch (err) { /* encounter vẫn mở bình thường */ }
        }
      });
      tt.on('encounterEnd', () => { trySyncKyLan(tt); storyRetry(tt); });
      tt.on('combatEnd', () => { trySyncKyLan(tt); storyRetry(tt); });
      setInterval(() => { if (storyQueued) tryAdvanceStory(tt, false); }, 4000);
      tt.on('runStart', () => setTimeout(() => { try { tt.game.modAction(MOD_ID, 'gan_nhan_ngu_thu', {}); tt.game.modAction(MOD_ID, 'don_ghe', {}); tt.game.modAction(MOD_ID, 'cap_tam_phap', {}); tt.game.modAction(MOD_ID, 'cap_ngu_luc', {}); } catch (e) {} trySyncKyLan(tt); tryAdvanceStory(tt, false); }, 900));
      tt.on('breakthrough', () => setTimeout(() => { trySyncKyLan(tt); tryAdvanceStory(tt, false); }, 600));
      tt.on('itemGained', (e) => {
        if (e && e.id === ITEM_ID) tt.ui.toast('Đã nhận Vạn Thú Ngự Ấn vào túi đồ.');
        if (e && e.id === EGG_ID) tt.ui.toast('Đã nhận Trứng Ấn Tâm Kỳ Lân vào túi đồ.');
        if (e && e.id === MANUAL_ID) tt.ui.toast('Đã nhận Dưỡng Thú Quyết vào túi đồ.');
        if (e && e.id === PILL_ID) tt.ui.toast('Đã nhận Thông Thần Đan vào túi đồ (ngự lực +3).');
      });
    },
  });
})();
