const MOD_ID = 'the_tu';
const ITEM_TAM_PHAP_ID = 'item.thiet_bo_sam';
const ITEM_PHAP_KHI_ID = 'item.nguu_bi_ho_uyen';
const THE_CHAT_ID = 'the_chat.thiet_cot';

(window.tuTienMods ??= []).push({
  id: MOD_ID,
  boot(tt, mod) {
    const options = mod.options ?? {};

    if (options.thien_linh_can_tho) {
      mod.patchContent({
        'linh_can.thien': {
          ti_le_nac: [1000000, 1000000, 1000000, 1000000, 1000000],
        },
      });
      mod.patch('core/character/spirit_root', 'rollElements',
        (current) => (rng, def, chosenElement, prefer) => {
          if (def?.id === 'linh_can.thien') {
            return current(rng, def, 'tho', prefer);
          }
          return current(rng, def, chosenElement, prefer);
        }
      );
    }

    if (options.thiet_cot) {
      mod.patchContent({
        [THE_CHAT_ID]: {
          ti_le: 1000000,
        },
      });
    }

    if (options.can_bang_the_tu) {
      mod.setBalance({
        'combat.PUNCH_SPELL_RATIO': 0.5,
        'combat.BODY_POWER_EXPONENT': 0.2,
        'combat.BODY_POWER_BASE': 1.5,
        'combat.HO_THE_MAX': 1,
        'combat.GUARD_CAPACITY_BODY': 0.8,
        'combat.HP_CAPACITY_BODY': 6,
      });
    }

    mod.addAction('khoi_tao_nhan_vat', (ctx) => {
      const nv = ctx.run?.nhanVat;
      if (!nv) return 'khong_tick';

      if (options.trang_bi_khoi_dau) {
        nv.tuiDo ??= {};
        nv.tuiDo[ITEM_TAM_PHAP_ID] = Math.max(1, nv.tuiDo[ITEM_TAM_PHAP_ID] ?? 0);
        nv.tuiDo[ITEM_PHAP_KHI_ID] = Math.max(1, nv.tuiDo[ITEM_PHAP_KHI_ID] ?? 0);
      }

      mod.log('Đã áp dụng tùy chọn Thể Tu:', {
        thuongChienDau: !!options.thuong_chien_dau,
        trangBiKhoiDau: !!options.trang_bi_khoi_dau,
        canBangTheTu: !!options.can_bang_the_tu,
        thienLinhCanTho: !!options.thien_linh_can_tho,
        thietCot: !!options.thiet_cot,
      });
      return 'khong_tick';
    });

    if (options.thuong_chien_dau) {
      mod.addAction('thuong_chien_dau', (ctx, args) => {
        const nv = ctx.run?.nhanVat;
        if (!nv?.chiSo) return 'khong_tick';
        const result = args?.result;
        if (result === 'win' || result === 'lose') {
          nv.chiSo.can_cot = (nv.chiSo.can_cot ?? 0) + 10;
        }
        if (result === 'win' || result === 'flee') {
          nv.chiSo.than_phap = (nv.chiSo.than_phap ?? 0) + 10;
        }
        return 'khong_tick';
      });
    }
  },
  ready(tt, mod) {
    tt.on('runStart', () => {
      tt.game.modAction(MOD_ID, 'khoi_tao_nhan_vat', {});
    });

    if (mod.options?.thuong_chien_dau) {
      tt.on('combatEnd', ({ result }) => {
        tt.game.modAction(MOD_ID, 'thuong_chien_dau', { result });
      });
    }
  },
});
