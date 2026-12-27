// Ngũ Cảnh Chân Tiên: cửa ải cuối Độ Kiếp -> Chân Tiên cần ý cảnh viên mãn (pháp tắc chi lực).
// Chỉ chặn người chơi, NPC vẫn tiến bình thường; ý cảnh viên mãn là điều kiện có đường đạt được trong game.
(window.tuTienMods ??= []).push({
  id: 'ngu_canh_chan_tien',
  boot(tt, mod) {
    mod.modify('breakthroughBlock', ({ realmFrom, npc, value }) => {
      if (realmFrom !== 9) return value; // chỉ bước Độ Kiếp -> Chân Tiên
      if (npc) return value;
      const nv = tt.state().run?.nhanVat;
      const intent = nv && tt.core['progress/intent'].activeIntent(nv);
      return intent && intent.tier >= 4 ? value : 'Ý cảnh chưa viên mãn, chưa lĩnh ngộ được pháp tắc chi lực để đả thông tiên khiếu';
    });
    mod.log('Ngũ Cảnh Chân Tiên: Luyện Hư -> Hợp Thể -> Đại Thừa -> Độ Kiếp -> Chân Tiên');
  },
});
