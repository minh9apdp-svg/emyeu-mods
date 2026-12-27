// Hub Vạn Thú Ngự Ấn: nút trong bảng Mod (nút Mod ở góc phải dưới), bấm là đưa vật phẩm vào túi đồ.
// id phải trùng với id trong mod.yaml.
const ITEM_ID = 'item.van_thu_ngu_an';

(window.tuTienMods ??= []).push({
  id: 'van_thu_ngu',

  // Hook và action đăng ký trong boot
  boot(tt, mod) {
    mod.addAction('nhan_an', (ctx, args, h) => {
      // Mở sự kiện ev.van_thu_ngu_nhan: bấm Nhận sẽ thêm vật phẩm qua hiệu ứng add_item của game.
      // openEncounter ném lỗi khi đang có sự kiện/trận mở (docs/api/hooks.md);
      // bắt lỗi và báo kiểu "chưa làm được" để mod không bị tắt vì lỗi code.
      // Trao thẳng trong action qua applyEffects (docs/api/events.md): không phụ thuộc
      // registry sự kiện — bản 1.0.1 mở encounter bị lỗi "không có encounter" khi
      // content section bị loại vì lỗi nội dung của mod khác.
      try {
        tt.core['kernel/effects'].applyEffects([{ add_item: ITEM_ID }], ctx);
      } catch (e) {
        mod.log(`nhan_an: khong trao duoc vat pham (${e?.message ?? e})`);
        throw new tt.core['kernel/context'].LoiNguoiChoi(
          'Chưa nhận được lúc này. Kiểm tra log Mods xem nội dung mod có bị loại không.'
        );
      }
      return 'khong_tick'; // không tốn thời gian trong thế giới
    });
  },

  // Giao diện và xác nhận kết quả đăng ký trong ready
  ready(tt, mod) {
    let cho = false; // đang chờ xác nhận sau khi bấm nút
    let nhan = false; // đã thấy sự kiện nhận vật phẩm

    // Chỉ báo thành công khi game thật sự phát sự kiện nhận vật phẩm
    tt.on('itemGained', (e) => {
      if (e?.id === ITEM_ID) {
        nhan = true;
        cho = false;
        mod.log(`itemGained ${ITEM_ID} x${e.count ?? 1} (${e.source ?? '?'})`);
        tt.ui.toast('Đã nhận Vạn Thú Ngự Ấn vào túi đồ.');
      }
    });

    mod.ui.addPanel({
      id: 'hub',
      title: 'Vạn Thú Hub',
      mount(el, tt) {
        el.innerHTML = `
          <p>Bấm nút dưới đây để nhận <b>Vạn Thú Ngự Ấn</b> thẳng vào túi đồ.</p>
          <p class="van-thu-trang-thai"></p>
        `;
        const trangThai = el.querySelector('.van-thu-trang-thai');
        const btn = mod.ui.kit.button({
          text: 'Nhận Vạn Thú Ngự Ấn',
          onClick: () => {
            nhan = false;
            cho = true;
            trangThai.textContent = '';
            try {
              tt.game.modAction('van_thu_ngu', 'nhan_an', {});
            } catch (e) {
              cho = false;
              mod.log(`nhan_an loi: ${e?.message ?? e}`);
              trangThai.textContent = `Lỗi: ${e?.message ?? e} (xem mod log)`;
              return;
            }
            // Nếu sau 1 giây vẫn chưa có sự kiện nhận, báo cho người chơi kiểm tra
            setTimeout(() => {
              if (cho && !nhan) {
                cho = false;
                mod.log(`Khong co su kien itemGained cho ${ITEM_ID}`);
                trangThai.textContent = 'Chưa thấy vật phẩm vào túi. Xem mod log để biết chi tiết.';
              }
            }, 1000);
          },
        });
        el.insertBefore(btn, trangThai);
      },
    });
  },
});
