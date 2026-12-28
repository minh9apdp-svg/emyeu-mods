// Chỉnh Cảnh Giới — công cụ test: đặt cảnh giới/tiểu cảnh giới nhân vật hiện tại.
// Đổi luật (khóa Tỉ thí). Sao lưu save trước khi dùng.
(function () {
  var MOD_ID = 'chinh_canh_gioi';
  var REALMS = ['Phàm Nhân', 'Luyện Khí', 'Trúc Cơ', 'Kết Đan', 'Nguyên Anh', 'Hóa Thần'];
  var STAGES = ['Sơ kỳ', 'Trung kỳ', 'Hậu kỳ', 'Đại viên mãn'];
  var LIFESPAN = [80, 150, 300, 600, 1200, 2500];

  function clamp(v, lo, hi) { v = Math.round(Number(v) || 0); return Math.max(lo, Math.min(hi, v)); }

  (window.tuTienMods = window.tuTienMods || []).push({
    id: MOD_ID,
    name: 'Chỉnh Cảnh Giới',
    version: '1.0.0',
    author: 'emyeu',
    apiVersion: 1,

    boot(tt, mod) {
      mod.addAction('dat_canh_gioi', function (ctx, args) {
        var run = ctx && ctx.run;
        var nv = run && run.nhanVat;
        if (!nv) throw new Error('Chưa vào kiếp.');
        var cg = clamp(args && args.canhGioi, 0, 5);
        var tieu = cg === 0 ? 0 : clamp(args && args.tieuCanhGioi, 0, 3);
        nv.canhGioi = cg;
        nv.tieuCanhGioi = tieu;
        nv.tuVi = 0;
        nv.peakStage = tieu;
        if (cg >= 2) nv.peakCleared = true;
        // Thọ nguyên: lấy bảng gốc nếu đọc được, không để tuổi vượt thọ gây chết ngay.
        var tho = LIFESPAN[cg];
        try {
          var bang = tt.core['kernel/realms'].CANH_GIOI;
          if (bang && bang[cg] && bang[cg].thoNguyen) tho = bang[cg].thoNguyen;
        } catch (e) { /* dùng bảng dự phòng */ }
        var tuoi = Number(nv.tuoi) || 0;
        var them = Number(nv.thoNguyenThem) || 0;
        if (tuoi >= tho + them) nv.thoNguyenThem = tuoi - tho + 10;
        if (mod && mod.log) mod.log('Chỉnh cảnh giới: ' + REALMS[cg] + (cg ? ' ' + STAGES[tieu] : '') + ', tu vi về 0.');
        return 'khong_tick';
      });
    },

    ready(tt, mod) {
      mod.ui.addPanel({
        id: 'chinh_canh_gioi',
        title: 'Chỉnh Cảnh Giới',
        mount: function (el) {
          var selCg = 5, selTieu = 0;
          function draw() {
            el.innerHTML = '';
            var run = tt.state() && tt.state().run;
            var nv = run && run.nhanVat;
            var cur = document.createElement('div');
            cur.style.cssText = 'margin-bottom:10px;line-height:1.55';
            cur.textContent = nv
              ? 'Hiện tại: ' + REALMS[clamp(nv.canhGioi, 0, 5)] + (nv.canhGioi ? ' ' + STAGES[clamp(nv.tieuCanhGioi, 0, 3)] : '') + ' · tuổi ' + (nv.tuoi || 0)
              : 'Chưa vào kiếp.';
            el.appendChild(cur);

            var lab1 = document.createElement('div'); lab1.textContent = 'Cảnh giới'; lab1.style.fontWeight = '700';
            el.appendChild(lab1);
            var row1 = document.createElement('div');
            row1.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px';
            REALMS.forEach(function (ten, i) {
              var b = document.createElement('button');
              b.textContent = ten;
              b.style.cssText = 'min-height:34px;padding:4px 10px;cursor:pointer;' + (i === selCg ? 'font-weight:800;outline:2px solid currentColor' : '');
              b.onclick = function () { selCg = i; if (i === 0) selTieu = 0; draw(); };
              row1.appendChild(b);
            });
            el.appendChild(row1);

            var lab2 = document.createElement('div'); lab2.textContent = 'Tiểu cảnh giới'; lab2.style.fontWeight = '700';
            el.appendChild(lab2);
            var row2 = document.createElement('div');
            row2.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 12px';
            STAGES.forEach(function (ten, i) {
              var b = document.createElement('button');
              b.textContent = ten;
              b.disabled = selCg === 0;
              b.style.cssText = 'min-height:34px;padding:4px 10px;cursor:pointer;' + (i === selTieu ? 'font-weight:800;outline:2px solid currentColor' : '');
              b.onclick = function () { selTieu = i; draw(); };
              row2.appendChild(b);
            });
            el.appendChild(row2);

            var apply = document.createElement('button');
            apply.textContent = 'Áp dụng ' + REALMS[selCg] + (selCg ? ' ' + STAGES[selTieu] : '');
            apply.style.cssText = 'min-height:38px;padding:6px 14px;font-weight:800;cursor:pointer';
            var msg = document.createElement('div');
            msg.style.cssText = 'margin-top:8px;line-height:1.55';
            apply.onclick = function () {
              try {
                tt.game.modAction(MOD_ID, 'dat_canh_gioi', { canhGioi: selCg, tieuCanhGioi: selTieu });
                msg.textContent = 'Đã áp dụng. Tải lại trang nếu giao diện chưa cập nhật.';
                setTimeout(draw, 300);
              } catch (e) { msg.textContent = 'Lỗi: ' + e.message; }
            };
            el.appendChild(apply);
            el.appendChild(msg);
            var warn = document.createElement('div');
            warn.style.cssText = 'margin-top:10px;opacity:.8;line-height:1.55';
            warn.textContent = 'Công cụ test, đổi luật khóa Tỉ thí. Tu vi về 0, thọ nguyên bù nếu tuổi vượt thọ cảnh giới mới. Sao lưu save trước khi dùng.';
            el.appendChild(warn);
          }
          draw();
          return tt.subscribe(function () { /* giữ lựa chọn, không vẽ lại liên tục */ });
        },
      });
    },
  });
})();
