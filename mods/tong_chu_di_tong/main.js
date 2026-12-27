// Tông chủ di tông 2.0.0 — Tông chủ Vạn Thú Sơn Trang.
//
// - Xuất thân origin.tong_chu_di_tong_tong_chu (content/player), pool bốc gốc,
//   điểm xuất phát lọc loại "rung" nên game bốc một khu rừng ngẫu nhiên.
// - Bọc core/kernel/run.createRun: công tắc đảm bảo bật thì ép xuất thân
//   (trừ mã kiếp). Sau khi game tạo kiếp, nếu đúng xuất thân này thì gọi
//   hàm lập tông GỐC core/admin/found.foundPlayerSect(ctx, 'wild',
//   { name: 'Vạn Thú Sơn Trang', invite: [] }): tông môn mới hoàn toàn
//   (lớp phủ origin 'player', đời FOUND_P, người chơi ngồi leader.0, quản lý
//   createAdmin, kho khởi đầu theo luật gốc), không kế thừa tông cũ nào.
// - Chỉ riêng lúc khởi tạo này, tạm hạ các hằng cân bằng lập tông
//   (FOUND_REALM, FOUND_GAP, FOUND_COST.wild, FOUND_YEARS.wild) bằng
//   mod.setBalance rồi khôi phục ngay sau khi gọi, để không cần Nguyên Anh,
//   không tốn linh thạch/năm dựng; xuất thân khác và lần lập tông thường
//   không bị ảnh hưởng.
// - Vạn Thú Ngự Ấn (gộp từ mod van_thu_ngu, giữ nguyên id/hiệu ứng) trao
//   thẳng vào túi người chơi qua applyEffects add_item: bảo vật cá nhân của
//   tông chủ, không vào kho tông môn, không cấp đệ tử, cờ sở hữu lưu trong
//   run.flags theo nhân vật/kiếp, không theo ID tông môn.
// - Chỉ chạy lúc tạo kiếp mới; cờ run.flags chống tạo lại khi tải save.
(() => {
  'use strict';
  const MOD_ID = 'tong_chu_di_tong';
  const ORIGIN_SHORT = 'tong_chu_di_tong_tong_chu';
  const SECT_NAME = 'Vạn Thú Sơn Trang';
  const ITEM_ID = 'item.van_thu_ngu_an';
  const LS_KEY = 'tong_chu_di_tong:dam-bao';
  const FLAG_SECT = 'tong_chu_di_tong_sect';
  const FLAG_SEAL = 'tong_chu_di_tong_an';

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

  function foundSect(tt, mod, env, meta, run) {
    const found = tt.core['admin/found'];
    const bal = tt.core['balance/admin'] || {};
    const ctx = makeCtx(tt, env, meta, run);
    const saved = {
      'admin.FOUND_REALM': bal.FOUND_REALM,
      'admin.FOUND_GAP': bal.FOUND_GAP,
      'admin.FOUND_COST.wild': bal.FOUND_COST && bal.FOUND_COST.wild,
      'admin.FOUND_YEARS.wild': bal.FOUND_YEARS && bal.FOUND_YEARS.wild,
    };
    let result;
    try {
      mod.setBalance({
        'admin.FOUND_REALM': 0,
        'admin.FOUND_GAP': 0,
        'admin.FOUND_COST.wild': 0,
        'admin.FOUND_YEARS.wild': 0,
      });
      result = found.foundPlayerSect(ctx, 'wild', { name: SECT_NAME, invite: [] });
    } finally {
      const restore = {};
      for (const [k, v] of Object.entries(saved)) if (v !== undefined) restore[k] = v;
      try { mod.setBalance(restore); } catch (e) { mod.log('Khôi phục cân bằng lập tông lỗi: ' + e.message); }
    }
    if (result && result.key) {
      run.flags[FLAG_SECT] = result.key;
      mod.log('Đã lập ' + SECT_NAME + ' (khóa ' + result.key + '), người chơi là tông chủ.');
      return true;
    }
    mod.log('Chưa lập được ' + SECT_NAME + ': ' + ((result && result.why) || 'không rõ lý do'));
    return false;
  }

  function grantSeal(tt, mod, env, meta, run) {
    if (run.flags[FLAG_SEAL]) return;
    const ctx = makeCtx(tt, env, meta, run);
    tt.core['kernel/effects'].applyEffects([{ add_item: ITEM_ID }], ctx);
    run.flags[FLAG_SEAL] = 'player'; // sở hữu theo nhân vật, không theo tông môn
    mod.log('Đã trao Vạn Thú Ngự Ấn cho tông chủ (bảo vật cá nhân).');
  }

  function initLife(tt, mod, env, meta, run) {
    if (!run || !run.nhanVat || run.nhanVat.xuatThan !== ORIGIN_SHORT) return;
    run.flags = run.flags || {};
    if (!run.flags[FLAG_SECT]) foundSect(tt, mod, env, meta, run);
    grantSeal(tt, mod, env, meta, run);
  }

  (window.tuTienMods = window.tuTienMods || []).push({
    id: MOD_ID,
    name: 'Tông chủ di tông',
    version: '2.0.0',
    overrides: [ITEM_ID],
    boot(tt, mod) {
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
              + 'kèm bảo vật cá nhân <b>Vạn Thú Ngự Ấn</b> trong túi đồ.</p>'
              + '<p style="margin:0 0 10px;opacity:.85">Tắt: xuất thân nằm trong pool bốc ngẫu nhiên như thường. '
              + 'Bật: kiếp mới tiếp theo luôn nhận xuất thân này. Không đổi save đang chơi. '
              + 'Đã gộp sẵn Vạn Thú Ngự Ấn, không cần bật mod Vạn Thú Ngự Ấn riêng.</p>';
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
            box.append(label, state, btn);
            el.append(box);
          };
          draw();
        },
      });
    },
    ready(tt) {
      tt.on('itemGained', (e) => {
        if (e && e.id === ITEM_ID) tt.ui.toast('Đã nhận Vạn Thú Ngự Ấn vào túi đồ.');
      });
    },
  });
})();
