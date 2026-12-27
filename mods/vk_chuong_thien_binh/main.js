// Vạn Kiếp Chưởng Thiên Bình (vk_chuong_thien_binh) 1.1.1 — Tác giả: Kdarknessk.
// Mod nhỏ đứng riêng: thêm dị bảo Nghịch Thiên "Chưởng Thiên Bình" (pháp khí theo kiếp, nội tại tăng tốc linh điền)
// và một nơi gặp ngoài hoang dã để nhặt được bình, theo khuôn nơi gặp dị bảo của game (thử thời cơ bằng relic_chance).
(() => {
const CTB_ID = 'vk_chuong_thien_binh';
const CTB_VER = '1.1.1';
// tùy chọn cach_nhan: 'su_kien' (mặc định, nhặt ở sự kiện bên suối) | 'vao_tui' (không sự kiện, vào kiếp là bình nằm sẵn trong túi,
// mỗi kiếp tặng một lần, đã có thì thôi). Đọc ở boot; đổi tùy chọn xong tải lại trang.
let TANG_TUI = false;
const KEY = 'chuong_thien_binh';
const ITEM_ID = `item.${CTB_ID}_${KEY}`;
// game tự đặt cờ này khi người chơi nhận một món tag di_bao (core/progress/relics: di_bao_xong_<id bỏ "item.">)
const TAKEN = `di_bao_xong_${CTB_ID}_${KEY}`;
const ITEM = {
  id: ITEM_ID, ten: 'Chưởng Thiên Bình', loai: 'phap_khi', pham_cap: 8, canh_gioi: 0, he: ['vo_sac'], hinh: ['X', 'X'],
  chieu: { ten: 'Lục Dịch Hồi Xuân', phi: 8, hoi: 1, uy: 1.15, dang: 'hoi_phuc', effects: [{ kind: 'regen', turns: 3, ratio: 0.4, chance: 1 }] },
  noi_tai: { linh_dien_toc: 0.15 }, tag: ['di_bao'], theo_kiep: true, gia: 8000,
  mo_ta: 'Chiếc bình nhỏ màu lục, thân khắc vân lá, trông chẳng khác đồ chơi trẻ con. Đêm đặt ngoài trời, bình hút ánh sao rồi đọng thành giọt lục dịch; nhỏ vào linh điền thì cây lớn vượt mấy mùa, nhỏ lên vết thương thì da thịt liền lại. Bình theo hồn chủ qua cầu, đời sau vẫn tìm về.',
  goi_y: 'Kẻ phàm nhân nhặt được một chiếc bình xanh bên suối, đêm đêm thấy nó sáng lên dưới trời sao.',
};
const EVENT = {
  id: `ev.${CTB_ID}_suoi_sao`, kind: 'su_kien', ten: 'Bình xanh bên suối',
  tags: { noi: ['hoang_da'], dia_hinh: ['ho_nuoc', 'rung_ram', 'son_mach'], canh_gioi: [0, 5], tinh_chat: ['co_duyen'] },
  weight: 1, limits: { hoi_chieu_nam: 30 }, requires: { not_flag: TAKEN },
  text: 'Giữa hai hòn đá rêu bên một con suối nhỏ có chiếc bình xanh to bằng nắm tay mắc kẹt, thân khắc vân lá, trông như đồ chơi trẻ con ai đánh rơi. Nước suối chảy qua miệng bình mà không lọt vào giọt nào. Người tiều phu đi ngang bảo đêm nào trời trong, chỗ này lại le lói ánh xanh.\n',
  choices: [
    { text: 'Đợi tới đêm, ngồi canh dưới trời sao', check: { chi_so: 'ngo_tinh', do_kho: '+8', ti_le_toi_da: 0.6 },
      success: [
        { time: 0.01 },
        { log: 'Sao lên kín trời. Chiếc bình hút từng sợi ánh sao, miệng bình đọng dần một giọt nước xanh biếc.' },
        { flag: { ten: 'duoc_bao', pham_vi: 'node' }, if: { relic_chance: 0.2 } },
        { add_item: ITEM_ID, if: 'duoc_bao' },
        { log: 'Ngươi chìa tay, giọt lục dịch rơi vào lòng bàn tay rồi cả chiếc bình nhẹ nhàng lăn theo. Bình đã nhận chủ.', if: 'duoc_bao' },
        { ket_qua: 'Không thu hoạch', if: { not_node_flag: 'duoc_bao' } },
        { log: 'Giọt nước xanh vừa đọng đã tan. Lúc trời hửng sáng, giữa hai hòn đá chỉ còn nước suối chảy qua.', if: { not_node_flag: 'duoc_bao' } },
      ],
      partial: [{ time: 0.01 }, { log: 'Nửa đêm mây kéo kín trời. Ánh xanh trong bình tắt dần, sáng ra bình đã trôi đi đâu mất.' }],
      failure: [{ time: 0.02 }, { injury: 1 }, { log: 'Ngươi ngủ gục bên bờ, sương đêm ngấm lạnh vào xương. Tỉnh dậy thì bình đã không còn.' }] },
    { text: 'Nhặt bình lên ngay', effects: [
      { log: 'Tay vừa chạm vào, chiếc bình đã trơn tuột như cá, lăn theo dòng suối rồi chìm khuất giữa đám đá. Có lẽ phải đợi lúc khác.' }] },
    { text: 'Đi tiếp', effects: [] },
  ],
};
// sổ tay cho tab "Wiki mod" của Trợ lý Vạn Kiếp
const GUIDE_TUI = ['Tùy chọn **Cách nhận bình = Vào thẳng túi**: vào kiếp (hoặc bật mod giữa kiếp) là bình nằm sẵn trong túi, mỗi kiếp một lần; đã có bình thì không tặng thêm. Túi đầy thì chờ có ô trống. Kiểu này không có sự kiện bên suối.'];
const CTB_GUIDE = {
  ten: 'Vạn Kiếp Chưởng Thiên Bình', tac_gia: 'Kdarknessk', ver: CTB_VER,
  tom_tat: 'Thêm dị bảo Nghịch Thiên Chưởng Thiên Bình (pháp khí theo kiếp, chiêu hồi phục, cây linh điền chín nhanh) và một nơi gặp bên suối để nhặt bình.',
  muc: [
    { t: 'Chọn cách nhận bình', d: ['Cấu hình → Mods → Vạn Kiếp Chưởng Thiên Bình → **Cách nhận bình**, đổi xong tải lại trang.', '**Nhặt ở sự kiện bên suối** (mặc định) hoặc **Vào thẳng túi** khi vào kiếp.'] },
    { t: 'Nhặt ở sự kiện bên suối', d: ['Sự kiện **Bình xanh bên suối** ngoài hoang dã (hồ nước, rừng rậm, sơn mạch), từ Phàm Nhân tới Hóa Thần, 30 năm gặp lại một lần.', 'Chọn **Đợi tới đêm, ngồi canh dưới trời sao** (thử Ngộ tính). Qua thử thì có cơ duyên nhận bình theo luật dị bảo của game: khoảng 20%, gấp đôi nếu chưa từng có dị bảo theo kiếp. Trượt thì lần sau gặp lại thử tiếp.', 'Đã có bình thì sự kiện không hiện nữa. Game cũng có thể rơi bình ở những chỗ rơi dị bảo ngẫu nhiên.'] },
    { t: 'Vào thẳng túi', d: ['Vào kiếp (hoặc bật mod khi đang ở kiếp) là bình nằm sẵn trong túi, mỗi kiếp một lần.', 'Đã có bình ở túi, chợ, kho tông môn hay động phủ thì không tặng thêm. Túi đầy thì chờ có ô trống.', 'Kiểu này không có sự kiện bên suối.'] },
    { t: 'Chỉ số', d: ['Pháp khí phẩm 8 (Nghịch Thiên), hệ Vô sắc, khuôn 1×2 dọc, theo kiếp (đời sau vẫn còn), giá 8000.', 'Chiêu **Lục Dịch Hồi Xuân**: hồi phục, phí 8, hồi 1 lượt, uy 1,15, hồi máu 3 lượt (40%).', 'Nội tại: cây gieo lúc đang mang bình chỉ cần 15% số năm để chín — đặt bình lên kinh mạch trước khi gieo linh điền.'] },
    { t: 'Lưu ý', d: ['Chưởng Thiên Bình từng nhập bằng Tạo mới của Đa Năng là món khác (mã khác); muốn dùng bản của mod thì xóa bản Tạo mới để khỏi trùng tên.', 'Tắt hoặc gỡ mod thì game dọn bình khỏi save.'] },
  ],
};
const GUIDE_SK = CTB_GUIDE.muc[0].d;
// ── kiểu vào túi ──
const ctbCore = (tt, name) => { const c = (tt && tt.core) || (window.tuTien && window.tuTien.core); if (!c) return null; if (c[name]) return c[name]; const k = Object.keys(c).find((x) => x.replace(/^(\.\.\/)*core\//, '').replace(/\.ts$/, '') === name); return k ? c[k] : null; };
let CTB_TT = null;
function ctbCo(run, C) { // đã có bình: trong túi, chợ, kho tông môn, động phủ (như heldRelics của game)
  const nv = run.nhanVat; if (nv && nv.tuiDo && nv.tuiDo[ITEM_ID] > 0) return true;
  try { const R = ctbCore(CTB_TT, 'progress/relics'); if (R && typeof R.heldRelics === 'function') return R.heldRelics(run, C).includes(ITEM_ID); } catch {}
  return false;
}
function ctbTang(ctx, h) {
  const run = ctx.run; if (!run || run.ketThuc || run.tran) return;
  const d = (h && h.data && h.data()) || {}; if (d.daTang) return;
  const done = () => { if (h && h.setData) h.setData({ ...JSON.parse(JSON.stringify(d)), daTang: 1 }); };
  if (ctbCo(run, ctx.content)) return done();
  const inv = ctbCore(CTB_TT, 'character/tui_do'); if (!inv || typeof inv.nhanVaoTui !== 'function') return;
  if (typeof inv.conCho === 'function' && !inv.conCho(run.nhanVat, ctx.content, ITEM_ID)) return; // túi đầy: lần sau thử lại
  if (inv.nhanVaoTui(ctx, ITEM_ID, 1, 'other')) done();
}
function ctbHenTang(tt) {
  CTB_TT = tt; let cho = false;
  const thu = () => { cho = false; try { const g = tt.game || window.game, r = g && g.state && g.state.run; if (!r || r.ketThuc || r.tran) return;
    const d = r.modData && r.modData[CTB_ID]; if (d && d.daTang) return; g.modAction(CTB_ID, 'tang', {}); if (g.state && g.state.error && g.clearError) g.clearError(); } catch {} };
  const hen = () => { if (!cho) { cho = true; setTimeout(thu, 300); } };
  try { tt.on('runStart', hen); } catch {}
  try { tt.subscribe(() => { try { const r = (tt.game || window.game).state.run; if (r && !r.ketThuc && !r.tran && !(r.modData && r.modData[CTB_ID] && r.modData[CTB_ID].daTang)) hen(); } catch {} }); } catch {}
  hen();
}
if (typeof window !== 'undefined') {
  (window.tuTienMods ??= []).push({
    id: CTB_ID, name: 'Vạn Kiếp Chưởng Thiên Bình', version: CTB_VER,
    boot(tt, mod) {
      try { TANG_TUI = !!(mod.options && mod.options.cach_nhan === 'vao_tui'); } catch {}
      try { CTB_GUIDE.muc[0].d = TANG_TUI ? GUIDE_TUI : GUIDE_SK; } catch {}
      try { (window.__vkModGuide ??= {})[CTB_ID] = CTB_GUIDE; } catch {}
      mod.addContent(TANG_TUI ? { [`items/${CTB_ID}.yaml`]: [ITEM] } : { [`items/${CTB_ID}.yaml`]: [ITEM], [`encounters/${CTB_ID}.yaml`]: [EVENT] });
      mod.addAction('tang', (ctx, a, h) => { if (TANG_TUI) ctbTang(ctx, h); return 'khong_tick'; });
    },
    ready(tt, mod) {
      try {
        if (!tt.assets) return;
        let u = null; try { u = typeof mod.assetUrl === 'function' && mod.assetUrl(`img/${KEY}.webp`); } catch {}
        tt.assets.set('item', ITEM_ID, u || `/mods/${CTB_ID}/img/${KEY}.webp`);
      } catch {}
      if (TANG_TUI) ctbHenTang(tt);
    },
  });
}
})();
