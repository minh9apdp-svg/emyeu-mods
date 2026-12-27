// Chân Linh Khắc — hiệu lực của 8 dòng khắc mới ở Bến Vong Xuyên.
// Content (content/meta/chan_linh_khac.yaml) khai báo dòng khắc để game hiện
// ở bến và trừ điểm luân hồi; hiệu lực áp bằng modifier chính thức, đọc nấc
// đã khắc từ meta.moKhoa (MetaState.moKhoa: id -> nấc).
(() => {
  'use strict';
  const P = 'mo_khoa.chan_linh_khac_';
  let levels = {};
  const lv = (key) => levels[P + key] || 0;

  function refresh(tt) {
    try {
      const s = tt.state();
      const mk = (s && s.meta && s.meta.moKhoa) || {};
      levels = { ...mk };
    } catch (e) { /* giữ cache cũ */ }
  }

  (window.tuTienMods = window.tuTienMods || []).push({
    id: 'chan_linh_khac',
    name: 'Chân Linh Khắc',
    version: '1.0.0',
    boot(tt, mod) {
      // Chỉ số nền: Khí vận / Ngộ tính / Thần thức +nấc
      mod.modify('statFactor', ({ stat, value }) => {
        if (stat === 'khi_van') return value + lv('khi_van');
        if (stat === 'ngo_tinh') return value + lv('ngo_dao');
        if (stat === 'than_thuc') return value + lv('than_thuc');
        return value;
      });
      // Thương duyên: mua rẻ, bán đắt
      mod.modify('price', ({ side, value }) => {
        const pct = [0, 0.03, 0.06, 0.10][lv('thuong_duyen')] || 0;
        if (!pct) return value;
        return side === 'buy' ? value * (1 - pct) : value * (1 + pct);
      });
      // Phúc duyên: tỉ lệ rơi vật hiếm
      mod.modify('dropChance', ({ value }) => {
        const mult = [1, 1.10, 1.20, 1.35][lv('phuc_duyen')] || 1;
        return Math.min(1, value * mult);
      });
      // Chiến ý: sát thương của người chơi
      mod.modify('damage', ({ attacker, value }) => {
        if (!attacker || attacker.ma !== 'ta') return value;
        const mult = [1, 1.03, 1.06, 1.10][lv('chien_y')] || 1;
        return value * mult;
      });
      // Thủ nghệ: chuyển một phần mẻ hỏng (nặng + thường) sang thượng/cực
      mod.modify('craftDistribution', ({ value }) => {
        const share = [0, 0.20, 0.35, 0.50][lv('thu_nghe')] || 0;
        if (!share || !value) return value;
        const out = { ...value };
        const bad = (out.hong_nang || 0) + (out.hong || 0);
        const moved = bad * share;
        if (bad > 0) {
          out.hong_nang = (out.hong_nang || 0) * (1 - share);
          out.hong = (out.hong || 0) * (1 - share);
          out.thuong = (out.thuong || 0) + moved * 0.7;
          out.cuc = (out.cuc || 0) + moved * 0.3;
        }
        return out;
      });
      // Tầm nhìn: sương tan rộng hơn quanh nơi đứng
      mod.modify('fogRadius', ({ value }) => value + ([0, 8, 16, 28][lv('tam_nhin')] || 0));
    },
    ready(tt) {
      refresh(tt);
      try { tt.subscribe(() => refresh(tt)); } catch (e) { /* không subscribe được thì cache lúc ready */ }
    },
  });
})();
