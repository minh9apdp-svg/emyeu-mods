// Chiến Luyện Tăng Công 1.0.0 — đánh xong 1 trận (thắng hoặc thua)
// pháp lực (spellPower) +3 vĩnh viễn trong kiếp, cộng dồn không giới hạn.
// Bỏ chạy không tính. Bộ đếm lưu bền trong run.flags, nạp lại khi runStart.
const MOD_ID = 'chien_luyen_tang_cong';
const FLAG_BONUS = 'chien_luyen_tang_cong_bonus';
const BONUS_PER_BATTLE = 3;

let bonus = 0;

(window.tuTienMods ??= []).push({
  id: MOD_ID,
  boot(tt, mod) {
    // Cộng bonus vào pháp lực chiến đấu; modifier pure, chỉ đọc biến bonus.
    mod.modify('playerSheet', ({ value }) => {
      if (bonus > 0 && value && Number.isFinite(value.spellPower)) {
        return { ...value, spellPower: value.spellPower + bonus };
      }
      return value;
    });

    // Hiện nguồn cộng trong tooltip dòng pháp lực ở panel Nhân vật.
    mod.modify('statTooltip', ({ stat, value }) => {
      if (stat === 'spellPower' && bonus > 0 && Array.isArray(value)) {
        return [...value, `Chiến Luyện Tăng Công: +${bonus} pháp lực (${bonus / BONUS_PER_BATTLE} trận)`];
      }
      return value;
    });

    // Nạp lại bộ đếm từ save khi bắt đầu kiếp / tải game.
    mod.addAction('nap_bonus', (ctx) => {
      const saved = ctx.run?.flags?.[FLAG_BONUS];
      bonus = Number.isFinite(saved) && saved > 0 ? saved : 0;
      if (bonus > 0) {
        mod.log(`Chiến Luyện Tăng Công: nạp lại +${bonus} pháp lực (${bonus / BONUS_PER_BATTLE} trận đã đánh).`);
      }
      return 'khong_tick';
    });

    // Đánh xong 1 trận thắng/thua: +3, ghi bền vào flags.
    mod.addAction('cong_bonus', (ctx, args) => {
      const result = args?.result;
      if (result !== 'win' && result !== 'lose') return 'khong_tick';
      if (!ctx.run) return 'khong_tick';
      ctx.run.flags ??= {};
      const saved = ctx.run.flags[FLAG_BONUS];
      bonus = (Number.isFinite(saved) && saved > 0 ? saved : 0) + BONUS_PER_BATTLE;
      ctx.run.flags[FLAG_BONUS] = bonus;
      mod.log(`Chiến Luyện Tăng Công: +${BONUS_PER_BATTLE} pháp lực, tổng +${bonus} (${bonus / BONUS_PER_BATTLE} trận).`);
      return 'khong_tick';
    });
  },
  ready(tt, mod) {
    tt.on('runStart', () => {
      tt.game.modAction(MOD_ID, 'nap_bonus', {});
    });

    tt.on('combatEnd', ({ result }) => {
      tt.game.modAction(MOD_ID, 'cong_bonus', { result });
    });
  },
});
