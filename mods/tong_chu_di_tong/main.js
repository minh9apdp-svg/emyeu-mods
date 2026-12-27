// Tông chủ di tông — xuất thân bắt đầu tại phế tích tông môn giữa rừng.
//
// Cách hoạt động:
// - Xuất thân khai báo ở content/player/tong_chu_di_tong.yaml, tham gia pool
//   bốc gốc (xuatThanCoThe/createRun), điểm xuất phát lọc theo loại địa danh
//   "rung" (xuat_phat_theo) nên game tự bốc một khu rừng ngẫu nhiên làm quê.
// - Mod bọc core/kernel/run.createRun: nếu công tắc đảm bảo đang bật thì ép
//   opts.xuatThan về xuất thân này (trừ kiếp vào bằng mã kiếp); sau khi game
//   tạo xong kiếp, nếu xuất thân là Tông chủ di tông thì chuyển đúng slot
//   quê (một khu rừng) thành phế tích: thêm thế lực lớp phủ kind 'sect' đã
//   diệt (factionLive.fallen) + noiChon[slot].biDiet, để placeKind ra
//   noi.phe_tich và core/admin/found.ruinAt nhận diện, mở đường lập tông
//   'ruin' gốc. Không tự viết lập tông, không bỏ điều kiện/chi phí gốc.
// - Chỉ chạy lúc tạo kiếp mới; tải save cũ không đụng gì (cờ trong run.flags
//   chống tạo lại). Trạng thái công tắc lưu localStorage của trình duyệt.
(() => {
  'use strict';
  const MOD_ID = 'tong_chu_di_tong';
  const ORIGIN_SHORT = 'tong_chu_di_tong_tong_chu'; // nhanVat.xuatThan không tiền tố origin.
  const LS_KEY = 'tong_chu_di_tong:dam-bao';
  const FLAG = 'tong_chu_di_tong_ruin';
  const SECT_NAMES = ['Thanh Mộc', 'Vân Tùng', 'Tùng Hạc', 'Lâm Tuyền', 'Mộc Hoa', 'Tùng Vân', 'Thanh Lâm', 'Hạc Lâm'];

  const guaranteeOn = () => {
    try { return localStorage.getItem(LS_KEY) === '1'; } catch (e) { return false; }
  };
  const setGuarantee = (on) => {
    try { localStorage.setItem(LS_KEY, on ? '1' : '0'); } catch (e) { /* bỏ qua */ }
  };

  function nextOverlayKey(run) {
    let max = -1;
    for (const key of Object.keys(run.factionOverlay || {})) {
      const m = /^new:(\d+)$/.exec(key);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    }
    return 'new:' + (max + 1);
  }

  // Chuyển slot quê (rừng) thành phế tích của một tông đã diệt.
  function makeRuin(tt, mod, env, meta, run) {
    if (!run || !run.nhanVat || run.nhanVat.xuatThan !== ORIGIN_SHORT) return;
    run.flags = run.flags || {};
    if (run.flags[FLAG]) return; // mỗi kiếp một phế tích, không tạo lại
    const slot = run.xuatPhat;
    if (!slot) return;
    const year = typeof run.nam === 'number' ? run.nam : 1000;
    const foundedYear = year - 120;
    const fallenYear = year - 37;
    let hash = 0;
    const seedText = String(run.seed || slot);
    for (let i = 0; i < seedText.length; i++) hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0;
    const name = SECT_NAMES[hash % SECT_NAMES.length] + ' tông';

    run.factionOverlay = run.factionOverlay || {};
    run.factionLive = run.factionLive || {};
    const key = nextOverlayKey(run);
    run.factionOverlay[key] = {
      kind: 'sect',
      name,
      chinhMa: 'chinh',
      slot,
      origin: 'founded',
      year: foundedYear,
    };
    run.factionLive[key] = {
      p: 0,
      traits: [],
      fallen: fallenYear,
      annals: [[foundedYear, 'founded'], [fallenYear, 'war_lose']],
    };
    if (Array.isArray(run.destroyedSects) && !run.destroyedSects.includes(key)) {
      run.destroyedSects.push(key);
    }
    run.noiChon = run.noiChon || {};
    run.noiChon[slot] = { ...(run.noiChon[slot] || {}), biDiet: fallenYear };
    run.flags[FLAG] = slot;

    // Kiểm chứng bằng chính hàm gốc: ruinAt phải nhận diện phế tích này.
    try {
      const found = tt && tt.core && tt.core['admin/found'];
      if (found && found.ruinAt) {
        const ruin = found.ruinAt({ ...env, run, meta }, slot);
        mod.log(ruin
          ? 'Phế tích ' + ruin.name + ' tại ' + slot + ' (diệt năm ' + ruin.fallen + '), lập tông đường ruin sẵn sàng.'
          : 'CẢNH BÁO: ruinAt chưa nhận diện phế tích tại ' + slot + '.');
      }
    } catch (e) {
      mod.log('Không kiểm chứng được ruinAt: ' + e.message);
    }
  }

  (window.tuTienMods = window.tuTienMods || []).push({
    id: MOD_ID,
    name: 'Tông chủ di tông',
    version: '1.0.0',
    boot(tt, mod) {
      mod.patch('core/kernel/run', 'createRun', (goc) => (env, meta, opts) => {
        let o = opts || {};
        if (guaranteeOn() && !o.fromCode) {
          o = { ...o, xuatThan: ORIGIN_SHORT };
          delete o.slot; // bỏ quê tự chọn, để game bốc rừng theo xuất thân
        }
        const run = goc(env, meta, o);
        try { makeRuin(tt, mod, env, meta, run); }
        catch (e) { mod.log('Tạo phế tích lỗi: ' + e.message); }
        return run;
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
              '<p style="margin:0 0 8px">Xuất thân <b>Tông chủ di tông</b>: bắt đầu tại phế tích '
              + 'một tông môn đã diệt vong giữa rừng, lập lại sơn môn bằng cơ chế lập tông gốc.</p>'
              + '<p style="margin:0 0 10px;opacity:.85">Tắt: xuất thân nằm trong pool bốc ngẫu nhiên như thường. '
              + 'Bật: kiếp mới tiếp theo luôn nhận xuất thân này. Không đổi save đang chơi.</p>';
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
              ? 'Đang bật: kiếp mới sẽ là Tông chủ di tông.'
              : 'Đang tắt: bốc xuất thân ngẫu nhiên như game gốc.';
            box.append(label, state);
            el.append(box);
          };
          draw();
        },
      });
    },
  });
})();
