// Hub test Tán Tu Di Sản 1.0.1: nhận thẳng 15 vật phẩm di sản vào túi đồ để kiểm tra.
// Nhận miễn phí phá cân bằng — chỉ để test, test xong nên tắt/gỡ hub (cài lại bản 1.0.0).
const ITEMS = [
  {
    "id": "item.tan_tu_di_san_thanh_mang_kiem",
    "name": "Thanh Mang Kiếm",
    "type": "Pháp khí",
    "realm": 0,
    "event": "ev.tan_tu_di_san_hub_thanh_mang_kiem"
  },
  {
    "id": "item.tan_tu_di_san_tan_tu_nhap_mon_quyet",
    "name": "Tán Tu Nhập Môn Quyết",
    "type": "Công pháp",
    "realm": 0,
    "event": "ev.tan_tu_di_san_hub_tan_tu_nhap_mon_quyet"
  },
  {
    "id": "item.tan_tu_di_san_duong_khi_tan",
    "name": "Dưỡng Khí Tán",
    "type": "Đan dược",
    "realm": 0,
    "event": "ev.tan_tu_di_san_hub_duong_khi_tan"
  },
  {
    "id": "item.tan_tu_di_san_han_thuy_cham",
    "name": "Hàn Thủy Châm",
    "type": "Pháp khí",
    "realm": 1,
    "event": "ev.tan_tu_di_san_hub_han_thuy_cham"
  },
  {
    "id": "item.tan_tu_di_san_ngu_thuy_tan_quyet",
    "name": "Ngự Thủy Tán Quyết",
    "type": "Công pháp",
    "realm": 1,
    "event": "ev.tan_tu_di_san_hub_ngu_thuy_tan_quyet"
  },
  {
    "id": "item.tan_tu_di_san_truc_co_du_tan",
    "name": "Trúc Cơ Dư Tán",
    "type": "Đan dược",
    "realm": 1,
    "event": "ev.tan_tu_di_san_hub_truc_co_du_tan"
  },
  {
    "id": "item.tan_tu_di_san_xich_diem_phien",
    "name": "Xích Diễm Phiên",
    "type": "Pháp khí",
    "realm": 2,
    "event": "ev.tan_tu_di_san_hub_xich_diem_phien"
  },
  {
    "id": "item.tan_tu_di_san_phan_tam_quyet",
    "name": "Phần Tâm Quyết",
    "type": "Công pháp",
    "realm": 2,
    "event": "ev.tan_tu_di_san_hub_phan_tam_quyet"
  },
  {
    "id": "item.tan_tu_di_san_ket_dan_tan_dan",
    "name": "Kết Đan Tàn Đan",
    "type": "Đan dược",
    "realm": 2,
    "event": "ev.tan_tu_di_san_hub_ket_dan_tan_dan"
  },
  {
    "id": "item.tan_tu_di_san_co_kiem_tan_phien",
    "name": "Cổ Kiếm Tàn Phiến",
    "type": "Pháp khí",
    "realm": 3,
    "event": "ev.tan_tu_di_san_hub_co_kiem_tan_phien"
  },
  {
    "id": "item.tan_tu_di_san_kiem_tam_tan_quyet",
    "name": "Kiếm Tâm Tán Quyết",
    "type": "Công pháp",
    "realm": 3,
    "event": "ev.tan_tu_di_san_hub_kiem_tam_tan_quyet"
  },
  {
    "id": "item.tan_tu_di_san_nguyen_anh_duong_than_dan",
    "name": "Nguyên Anh Dưỡng Thần Đan",
    "type": "Đan dược",
    "realm": 3,
    "event": "ev.tan_tu_di_san_hub_nguyen_anh_duong_than_dan"
  },
  {
    "id": "item.tan_tu_di_san_huyen_tho_an",
    "name": "Huyền Thổ Ấn",
    "type": "Pháp khí",
    "realm": 4,
    "event": "ev.tan_tu_di_san_hub_huyen_tho_an"
  },
  {
    "id": "item.tan_tu_di_san_hau_tho_tan_quyet",
    "name": "Hậu Thổ Tán Quyết",
    "type": "Công pháp",
    "realm": 4,
    "event": "ev.tan_tu_di_san_hub_hau_tho_tan_quyet"
  },
  {
    "id": "item.tan_tu_di_san_hoa_than_tan_dan",
    "name": "Hóa Thần Tàn Đan",
    "type": "Đan dược",
    "realm": 4,
    "event": "ev.tan_tu_di_san_hub_hoa_than_tan_dan"
  }
];
const REALMS = ["Luyện Khí", "Trúc Cơ", "Kết Đan", "Nguyên Anh", "Hóa Thần"];
const ALL_EVENT = 'ev.tan_tu_di_san_hub_tat_ca';
const HUB_EVENTS = new Set([...ITEMS.map((x) => x.event), ALL_EVENT]);
const ITEM_IDS = new Set(ITEMS.map((x) => x.id));

(window.tuTienMods ??= []).push({
  id: 'tan_tu_di_san',

  boot(tt, mod) {
    mod.addAction('hub_nhan', (ctx, args, h) => {
      const eventId = args?.event;
      if (!HUB_EVENTS.has(eventId)) {
        throw new tt.core['kernel/context'].LoiNguoiChoi('Sự kiện hub không hợp lệ.');
      }
      let opened = false;
      try {
        opened = h.openEncounter(eventId, {});
      } catch (e) {
        mod.log(`hub_nhan: khong mo duoc su kien (${e?.message ?? e})`);
      }
      if (!opened) {
        throw new tt.core['kernel/context'].LoiNguoiChoi(
          'Chưa nhận được lúc này (đang có sự kiện hoặc trận đấu đang mở).'
        );
      }
      return 'khong_tick';
    });
  },

  ready(tt, mod) {
    tt.on('itemGained', (e) => {
      if (ITEM_IDS.has(e?.id)) {
        mod.log(`itemGained ${e.id} x${e.count ?? 1} (${e.source ?? '?'})`);
      }
    });

    mod.ui.addPanel({
      id: 'hub_test',
      title: 'Di Sản — Hub Test',
      mount(el, tt) {
        el.innerHTML = `
          <p><b>Hub test:</b> bấm nút để nhận vật phẩm di sản thẳng vào túi đồ.
          Nhận miễn phí nên <b>phá cân bằng</b> — chỉ dùng để test, test xong nên tắt/gỡ hub.</p>
          <p class="di-san-hub-trang-thai"></p>
        `;
        const trangThai = el.querySelector('.di-san-hub-trang-thai');
        const nhan = (eventId, label) => {
          trangThai.textContent = '';
          try {
            tt.game.modAction('tan_tu_di_san', 'hub_nhan', { event: eventId });
          } catch (e) {
            mod.log(`hub_nhan loi: ${e?.message ?? e}`);
            trangThai.textContent = `Chưa nhận được ${label}: ${e?.message ?? e}`;
          }
        };
        const themNut = (text, eventId, label) => {
          const btn = mod.ui.kit.button({ text, onClick: () => nhan(eventId, label) });
          el.insertBefore(btn, trangThai);
        };
        themNut('Nhận tất cả 15 vật phẩm', ALL_EVENT, 'cả 15 vật phẩm');
        for (let realm = 0; realm < REALMS.length; realm++) {
          const h = document.createElement('h4');
          h.textContent = `Cảnh giới ${REALMS[realm]}`;
          el.insertBefore(h, trangThai);
          for (const it of ITEMS.filter((x) => x.realm === realm)) {
            themNut(`Nhận ${it.name} (${it.type})`, it.event, it.name);
          }
        }
      },
    });
  },
});
