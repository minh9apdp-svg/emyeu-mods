// Icon SVG riêng cho từng lõi (80/80, không trùng hình) — vẽ tay dạng nét, viewBox 64x64,
// nền trong suốt, một vật thể trung tâm theo iconDesc trong cores.js. Không dùng asset TFT.
// 1.2.0 (Ninh duyệt UI 5 + Icon 3): glyph riêng từng lõi đặt trong thủy tinh
// phát sáng, hình khối theo bậc — Đồng tam giác, Bạc tứ giác, Vàng ngũ giác,
// Kim Cương lục giác. Lõi cùng bậc dùng chung một concept màu thủy tinh;
// Kim Cương prismatic nhiều màu + tia sáng lấp lánh hơn hẳn.
const S = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
export const ICONS = {
  // 1-6 Tu luyện / Đột phá / Thọ
  tu_linh_can: `<path d="M32 46 V30" stroke="#3f9e63" stroke-width="3.5" ${S}/><path d="M32 32 C24 32 19 26 19 18 C27 18 32 23 32 32Z" fill="#57c785" opacity=".85"/><path d="M32 28 C40 28 45 22 45 14 C37 14 32 19 32 28Z" fill="#2e7d52" opacity=".9"/><path d="M14 50 a18 8 0 1 0 36 0 a13 6 0 1 1 -26 0" stroke="#35b6a5" stroke-width="3" ${S}/><circle cx="20" cy="14" r="2" fill="#ffd970"/><circle cx="46" cy="10" r="1.7" fill="#ffd970"/>`,
  duyen_tho_so_ket: `<circle cx="32" cy="38" r="13" fill="#f6a8b8"/><path d="M32 25 C34 19 40 16 45 17 C44 23 39 26 32 25Z" fill="#57c785"/><path d="M18 20 C26 12 38 12 46 20 C38 27 26 27 18 20Z" stroke="#c62828" stroke-width="3.5" ${S}/><path d="M14 14 q6 8 12 6 M50 14 q-6 8-12 6" stroke="#e53935" stroke-width="3" ${S}/>`,
  pha_canh_chi_tam: `<path d="M14 54 L26 14 L38 20 L46 10 L50 54Z" fill="#8d99ae" opacity=".8"/><path d="M32 44 L26 30 L36 26 L30 14" stroke="#ffd970" stroke-width="3.5" ${S}/><path d="M12 52 L44 20" stroke="#dfe6ee" stroke-width="4" ${S}/><path d="M44 20 l8-8 M40 14 l4 8" stroke="#ffd970" stroke-width="3" ${S}/>`,
  truong_sinh_dao_the: `<path d="M30 54 C28 44 36 38 32 28" stroke="#7a4a2b" stroke-width="5" ${S}/><path d="M32 30 C20 30 14 22 16 14 C26 12 34 18 32 30Z" fill="#1e6b4a"/><path d="M32 24 C42 24 48 17 47 9 C38 8 31 14 32 24Z" fill="#2e8b62"/><path d="M16 56 h32 l-5-6 H22Z" fill="#9aa3ad"/><ellipse cx="32" cy="36" rx="19" ry="7" stroke="#ffd970" stroke-width="2.5" ${S}/>`,
  nghich_tho_xung_quan: `<path d="M20 8 h24 M20 56 h24" stroke="#d4af37" stroke-width="4" ${S}/><path d="M23 8 C23 24 41 24 41 32 C41 40 23 40 23 56 M41 8 C41 24 23 24 23 32 C23 40 41 40 41 56" stroke="#b8860b" stroke-width="3" ${S}/><path d="M32 30 C27 22 34 18 31 10 C39 16 40 25 32 30Z" fill="#f26522"/><path d="M32 44 q5 6 0 9 q-5-3 0-9Z" fill="#c62828"/>`,
  khai_thien_mach: `<circle cx="32" cy="14" r="6" fill="#22304a"/><path d="M32 20 C24 26 20 36 14 46 M32 20 C40 26 44 36 50 46 M14 46 q18 8 36 0" stroke="#22304a" stroke-width="5" ${S}/><path d="M32 8 V44 M22 28 L42 28 M24 40 L40 40" stroke="#7fd4e6" stroke-width="2.5" ${S}/><circle cx="32" cy="8" r="3" fill="#bff1ff"/><circle cx="22" cy="28" r="2.4" fill="#7fd4e6"/><circle cx="42" cy="28" r="2.4" fill="#7fd4e6"/><circle cx="32" cy="40" r="2.8" fill="#fff"/>`,
  // 7-12 Chiến đấu / Phòng thủ
  khi_huyet_doi_dao: `<circle cx="32" cy="36" r="17" fill="#a41623"/><path d="M20 30 q12-10 24 0 M21 43 q11 8 22 0 M32 20 v32" stroke="#ffd970" stroke-width="2.5" ${S}/><path d="M32 6 q6 8 0 12 q-6-4 0-12Z" fill="#e53935"/>`,
  sinh_co_dat_dao: `<path d="M32 50 V32" stroke="#3f9e63" stroke-width="3.5" ${S}/><path d="M32 34 C22 34 16 27 16 18 C26 18 32 24 32 34Z" fill="#7ed6a5"/><path d="M32 30 C42 30 48 23 48 14 C38 14 32 20 32 30Z" fill="#35b6a5"/><path d="M10 52 q11-7 22 0 q11 7 22 0" stroke="#4aa3df" stroke-width="3.5" ${S}/>`,
  chien_y: `<path d="M32 6 L37 34 L32 52 L27 34Z" fill="#f6c453"/><path d="M18 20 L30 42 M46 20 L34 42" stroke="#f26522" stroke-width="3.5" ${S}/><path d="M24 52 h16" stroke="#8d5524" stroke-width="4" ${S}/><path d="M32 56 v4" stroke="#5b3a1e" stroke-width="4" ${S}/>`,
  kim_cuong_bat_hoai: `<path d="M18 50 C18 30 24 16 32 12 C40 16 46 30 46 50Z" fill="#d4af37"/><path d="M14 50 h36" stroke="#b8860b" stroke-width="5" ${S}/><path d="M32 22 l7 9-7 9-7-9Z" stroke="#fff3c4" stroke-width="3" ${S}/><circle cx="32" cy="10" r="3.5" fill="#b8860b"/>`,
  sat_phat_lieu_than: `<path d="M14 50 C26 44 44 30 50 10 C36 16 20 32 14 50Z" fill="#2b2b33"/><path d="M20 44 C30 36 40 26 46 16" stroke="#e53935" stroke-width="3" ${S}/><path d="M14 50 l-4 6 M18 46 l6 6" stroke="#7a4a2b" stroke-width="4" ${S}/><path d="M48 38 q5 7 0 10 q-5-3 0-10Z" fill="#c62828"/>`,
  bat_tu_chi_khu: `<path d="M32 34 C22 26 12 24 8 12 C18 14 26 20 30 28 C30 18 34 10 42 6 C42 16 38 24 34 28 C40 20 48 15 56 14 C52 26 42 32 32 34Z" fill="#f0a832"/><path d="M32 34 C28 42 28 50 32 58 C36 50 36 42 32 34Z" fill="#e53935"/><circle cx="32" cy="44" r="9" stroke="#7fd4e6" stroke-width="3" ${S}/>`,
  // 13-18 Nghề
  lo_am: `<path d="M18 26 h28 l-3 20 H21Z" fill="#b87333"/><path d="M16 26 q16-12 32 0" stroke="#8c5a2b" stroke-width="4" ${S}/><circle cx="32" cy="24" r="6" fill="#ffd970"/><path d="M22 46 l-3 8 M42 46 l3 8 M32 46 v8" stroke="#8c5a2b" stroke-width="4" ${S}/><path d="M26 12 q6-6 0-10 M38 12 q6-6 0-10" stroke="#9aa3ad" stroke-width="3" ${S}/>`,
  net_but_deu: `<rect x="22" y="10" width="20" height="44" rx="3" fill="#f2c94c"/><path d="M32 16 v32 M26 24 h12 M26 34 h12" stroke="#c62828" stroke-width="3" ${S}/><path d="M12 52 L40 16 l6 5 L20 56 l-9 3Z" fill="#5b3a1e"/><path d="M12 52 l-1 7 9-3Z" fill="#2b2b33"/>`,
  tiet_kiem_phoi: `<path d="M14 40 h30 l6-12 H24Z" fill="#9aa3ad"/><path d="M44 40 l8 6 h-14Z" fill="#c0c6ce"/><path d="M38 12 l12 14 M44 8 l8 8-6 6-8-8Z" fill="#7a4a2b"/><path d="M18 52 h24" stroke="#5b6770" stroke-width="3.5" ${S}/>`,
  song_dan: `<path d="M20 34 h24 l-3 16 H23Z" fill="#8c5a2b"/><circle cx="16" cy="22" r="9" fill="#f6c453"/><circle cx="48" cy="22" r="9" fill="#e8a33d"/><path d="M25 22 q7-8 14 0 q-7 8-14 0" stroke="#fff3c4" stroke-width="3" ${S}/><path d="M26 54 l-2 5 M38 54 l2 5" stroke="#8c5a2b" stroke-width="4" ${S}/>`,
  hoa_lieu: `<path d="M18 28 h28 l-3 22 H21Z" fill="#6e4a2f"/><path d="M32 28 L28 40 L36 46 L31 54" stroke="#f26522" stroke-width="3.5" ${S}/><path d="M32 26 C24 16 30 10 27 4 C37 9 40 19 32 26Z" fill="#e53935"/><circle cx="32" cy="20" r="5" fill="#ffd970"/>`,
  van_lo_quy_nguyen: `<circle cx="32" cy="32" r="21" stroke="#d4af37" stroke-width="3" ${S}/><circle cx="32" cy="16" r="7" fill="#f6c453"/><rect x="12" y="36" width="13" height="18" rx="2" fill="#f2c94c" transform="rotate(-14 18 45)"/><path d="M46 36 L52 54 M42 44 h10" stroke="#c0c6ce" stroke-width="4" ${S}/>`,
  // 19-24 Trận / Ngự thú
  tu_linh_ho_tran: `<circle cx="32" cy="32" r="23" stroke="#b87333" stroke-width="3" ${S}/><path d="M32 16 l13 8 v16 l-13 8-13-8V24Z" fill="#35b6a5" opacity=".75"/><circle cx="32" cy="9" r="2.6" fill="#ffd970"/><circle cx="55" cy="32" r="2.6" fill="#ffd970"/><circle cx="32" cy="55" r="2.6" fill="#ffd970"/><circle cx="9" cy="32" r="2.6" fill="#ffd970"/>`,
  dan_thu_quy_tam: `<ellipse cx="32" cy="40" rx="11" ry="9" fill="#b87333"/><circle cx="17" cy="29" r="5" fill="#b87333"/><circle cx="27" cy="23" r="5.5" fill="#b87333"/><circle cx="38" cy="23" r="5.5" fill="#b87333"/><circle cx="48" cy="29" r="5" fill="#b87333"/><path d="M10 54 q11-8 22 0 q11 8 22 0" stroke="#e53935" stroke-width="3" ${S}/>`,
  bat_quai_hoi_sinh_tran: `<circle cx="32" cy="32" r="22" stroke="#9aa3ad" stroke-width="3.5" ${S}/><path d="M32 18 a14 14 0 0 1 0 28 a7 7 0 0 1 0-14 a7 7 0 0 0 0-14Z" fill="#2b2b33"/><circle cx="32" cy="25" r="3" fill="#fff"/><circle cx="32" cy="39" r="3" fill="#2b2b33"/><path d="M32 44 C26 44 22 39 22 34 C28 34 32 38 32 44Z" fill="#57c785" opacity=".9"/>`,
  van_thu_cong_minh: `<path d="M14 38 L20 22 L27 34 L21 44Z" fill="#8d99ae"/><path d="M32 14 q10 4 8 14 q-8 2-14-4Z" fill="#4aa3df"/><path d="M46 44 q8-12 2-20 q10 6 6 18Z" fill="#57c785"/><path d="M14 52 a20 10 0 0 0 36 0 M20 58 a14 7 0 0 0 24 0" stroke="#c0c6ce" stroke-width="3" ${S}/>`,
  huyet_te_sat_tran: `<circle cx="32" cy="34" r="21" stroke="#d4af37" stroke-width="3.5" ${S}/><path d="M32 14 L37 38 L32 50 L27 38Z" fill="#dfe6ee"/><path d="M32 4 q6 8 0 12 q-6-4 0-12Z" fill="#c62828"/><path d="M14 48 l8-6 M50 48 l-8-6" stroke="#c62828" stroke-width="3" ${S}/>`,
  chu_thien_tinh_dau_tran: `<ellipse cx="32" cy="26" rx="25" ry="13" stroke="#14b8a6" stroke-width="3" ${S} transform="rotate(-14 32 26)"/><path d="M14 34 L24 18 L34 26 L44 14 L52 24" stroke="#7fd4e6" stroke-width="2.5" ${S}/><circle cx="14" cy="34" r="3" fill="#fff"/><circle cx="24" cy="18" r="3" fill="#bff1ff"/><circle cx="34" cy="26" r="3" fill="#fff"/><circle cx="44" cy="14" r="3" fill="#bff1ff"/><circle cx="52" cy="24" r="3" fill="#fff"/><path d="M20 56 q4-10 12-10 q9 0 12 8 l4 4 h-6 l-2-4 H26 l-2 4 h-6Z" fill="#22304a"/>`,
  // 25-30 Kinh tế / Khí vận
  tui_linh_thach_ven_duong: `<path d="M22 26 q10-8 20 0 l4 24 a6 6 0 0 1-6 7 H24 a6 6 0 0 1-6-7Z" fill="#8c5a2b"/><path d="M22 26 q10 6 20 0" stroke="#c62828" stroke-width="4" ${S}/><path d="M26 18 l5-8 5 8-5 5Z" fill="#35e0c8"/><path d="M38 20 l4-6 4 6-4 4Z" fill="#14b8a6"/>`,
  phuc_tinh_chieu_menh: `<path d="M32 8 l5 17 17 7-17 7-5 17-5-17-17-7 17-7Z" fill="#f6c453"/><circle cx="32" cy="32" r="6" fill="#fff3c4"/><path d="M8 52 q8-6 16 0 M40 52 q8-6 16 0" stroke="#9fd8e8" stroke-width="3.5" ${S}/>`,
  thuong_khach_lao_luyen: `<rect x="12" y="16" width="34" height="34" rx="4" stroke="#7a4a2b" stroke-width="4" ${S}/><path d="M12 32 h34" stroke="#7a4a2b" stroke-width="3" ${S}/><circle cx="20" cy="24" r="4" fill="#35e0c8"/><circle cx="32" cy="24" r="4" fill="#14b8a6"/><circle cx="25" cy="41" r="4" fill="#35e0c8"/><circle cx="38" cy="41" r="4" fill="#0e8a7a"/><circle cx="53" cy="46" r="8" stroke="#d4af37" stroke-width="3.5" ${S}/><rect x="50" y="43" width="6" height="6" fill="#d4af37"/>`,
  tham_phuc_bai_tai: `<path d="M14 26 q18-14 34-4 q-4 12-18 13 q-12 0-16-9Z" fill="#f0a832"/><path d="M44 20 l10-8-2 13Z" fill="#e8890c"/><circle cx="22" cy="24" r="2.6" fill="#2b2b33"/><circle cx="36" cy="30" r="6" fill="#bff1d8" stroke="#57c785" stroke-width="2.5"/><path d="M22 46 q10-6 20 0 l3 10 H19Z" fill="#8c5a2b"/><path d="M32 52 l4 6 M40 58 l3 4" stroke="#35e0c8" stroke-width="3.5" ${S}/>`,
  kho_linh_mach_sinh_lai: `<path d="M12 30 h40 v24 H12Z" fill="#6e4a2f"/><path d="M12 30 q20-16 40 0" fill="#8c5a2b"/><rect x="27" y="36" width="10" height="12" rx="2" fill="#d4af37"/><path d="M8 22 q24-14 48 0 M10 60 q22 6 44 0" stroke="#35e0c8" stroke-width="3" ${S}/>`,
  thien_co_doat_phuc: `<circle cx="32" cy="34" r="21" stroke="#d4af37" stroke-width="3.5" ${S}/><path d="M32 13 v42 M11 34 h42 M18 20 l28 28 M46 20 L18 48" stroke="#b8860b" stroke-width="2" ${S}/><path d="M32 34 L44 16" stroke="#c62828" stroke-width="4" ${S}/><path d="M44 8 l3 9-9-3Z" fill="#ffd970"/><path d="M12 56 L30 44" stroke="#9aa3ad" stroke-width="3" ${S} opacity=".7"/>`,
  // 31-40
  linh_khi_theo_than: `<path d="M18 44 q-4-16 12-20 q18-3 18 12 q0 12-14 13 q-12 0-16-5Z" fill="#8d99ae"/><path d="M10 54 a24 10 0 1 0 44-6 M16 58 a17 7 0 1 0 30-4" stroke="#35b6a5" stroke-width="3" ${S}/><circle cx="30" cy="32" r="3" fill="#bff1ff"/><circle cx="42" cy="14" r="2.2" fill="#ffd970"/>`,
  thanh_tam_so_dinh: `<path d="M22 44 C22 28 26 18 32 15 C38 18 42 28 42 44Z" fill="#b87333"/><path d="M18 44 h28" stroke="#8c5a2b" stroke-width="5" ${S}/><path d="M32 15 V8 M26 8 h12" stroke="#8c5a2b" stroke-width="3.5" ${S}/><path d="M32 50 q5 6 0 9 q-5-3 0-9Z" fill="#4aa3df"/><path d="M12 30 a22 22 0 0 1 6-12 M52 30 a22 22 0 0 0-6-12" stroke="#c0c6ce" stroke-width="2.5" ${S}/>`,
  hop_dan_ho_quan: `<path d="M32 8 C48 20 52 40 32 56 C12 40 16 20 32 8Z" fill="#2e8b62"/><path d="M32 14 V50 M32 30 L20 22 M32 30 L44 22" stroke="#bff1d8" stroke-width="2.5" ${S}/><circle cx="32" cy="32" r="8" fill="#f4f1e6" stroke="#d4af37" stroke-width="2.5"/>`,
  hau_tich_bac_phat: `<path d="M10 54 h14 V42 h14 V30 h14" stroke="#8d99ae" stroke-width="6" ${S}/><path d="M17 47 q3-4 6 0 M31 35 q3-4 6 0" stroke="#ffd970" stroke-width="3" ${S}/><path d="M52 30 V10 M52 10 l10 4-10 5" stroke="#c62828" stroke-width="3.5" ${S}/>`,
  tho_theo_canh: `<path d="M8 54 C22 44 18 34 30 26 C40 20 44 14 56 10" stroke="#4aa3df" stroke-width="5" ${S}/><path d="M16 48 v-12 M12 36 h8 M30 38 V22 M25 22 h10 M46 28 V8 M40 8 h12" stroke="#8d99ae" stroke-width="3.5" ${S}/><circle cx="56" cy="10" r="3" fill="#ffd970"/>`,
  mach_lo_mo_rong: `<rect x="14" y="8" width="36" height="48" rx="6" fill="#f4ead2"/><path d="M24 16 v32 M40 16 v32 M24 26 h16 M24 40 h16" stroke="#c62828" stroke-width="3" ${S}/><circle cx="24" cy="16" r="3.5" fill="#d4af37"/><circle cx="40" cy="26" r="3.5" fill="#35b6a5"/><circle cx="24" cy="40" r="3.5" fill="#d4af37"/><circle cx="40" cy="48" r="3.5" fill="#c62828"/>`,
  kho_tu_doan_duc: `<path d="M20 34 h24 l-3 18 H23Z" fill="#5b6770"/><path d="M16 26 h32 M20 26 l12 14 M44 26 L32 40" stroke="#2b2b33" stroke-width="4" ${S}/><path d="M18 18 q14-10 28 0 l-3 8 H21Z" fill="#f4ead2"/><path d="M26 20 h12" stroke="#d4af37" stroke-width="3" ${S}/>`,
  pham_canh_thang_hoa: `<circle cx="32" cy="22" r="13" fill="#f6c453"/><path d="M23 18 a10 10 0 0 1 18 0 M24 27 a9 9 0 0 0 16 0" stroke="#b8860b" stroke-width="2.5" ${S}/><path d="M14 54 h12 V46 h12 V38 h12" stroke="#8d99ae" stroke-width="6" ${S}/><path d="M32 38 v6" stroke="#ffd970" stroke-width="3" ${S}/>`,
  rua_tho_tich_nien: `<path d="M14 44 a19 13 0 0 1 36 0Z" fill="#4a7c59"/><path d="M22 36 q10-7 20 0 M32 31 v13" stroke="#2e5c3e" stroke-width="3" ${S}/><circle cx="54" cy="42" r="6" fill="#6fae7e"/><path d="M20 52 h-6 M44 52 h6" stroke="#4a7c59" stroke-width="5" ${S}/><path d="M32 30 L32 12 M20 18 h24" stroke="#d4af37" stroke-width="3" ${S}/><path d="M32 18 L46 30" stroke="#8d99ae" stroke-width="3" ${S} opacity=".8"/>`,
  dao_co_bat_diet: `<path d="M32 50 C20 42 14 32 16 20 C24 26 28 24 32 16 C36 24 40 26 48 20 C50 32 44 42 32 50Z" fill="#e8a8c8"/><path d="M20 30 L28 38 L24 46 M44 28 L37 37" stroke="#d4af37" stroke-width="3" ${S}/><circle cx="32" cy="32" r="24" stroke="#7fd4e6" stroke-width="3" ${S}/>`,
  // 41-50
  tien_phong_than_phap: `<path d="M14 44 q16 2 24-8 l12-4 q6 8-2 12 l-20 8 q-10 2-14-8Z" fill="#e8e2d4"/><path d="M28 38 q-2-12 8-18 q2 10-4 18Z" fill="#fff"/><path d="M8 24 q12-6 20 0 M6 34 q10-5 16 0" stroke="#9fd8e8" stroke-width="3.5" ${S}/>`,
  the_phach_pha_quan: `<path d="M22 54 V34 q-8-4-6-14 q1-8 10-8 h12 q9 0 10 8 q2 10-6 14 v20Z" fill="#8d99ae"/><path d="M16 26 h32 M20 36 h24" stroke="#c62828" stroke-width="5" ${S}/><path d="M32 12 L28 24 L36 30" stroke="#ffd970" stroke-width="3" ${S}/>`,
  ngung_tam_khang_hieu: `<circle cx="32" cy="32" r="20" fill="#b87333"/><circle cx="32" cy="32" r="14" fill="#d9a05b"/><path d="M14 14 L26 26 M50 14 L38 26 M14 50 L26 38" stroke="#f26522" stroke-width="3.5" ${S}/><path d="M50 50 q-8-2-12-10" stroke="#4aa3df" stroke-width="3.5" ${S}/>`,
  dan_dien_sung_man: `<path d="M26 12 h12 l-2 8 q12 6 10 20 q-2 16-14 16 q-12 0-14-16 q-2-14 10-20Z" fill="#35b6a5"/><circle cx="27" cy="38" r="2.4" fill="#fff"/><circle cx="37" cy="44" r="2" fill="#ffd970"/><circle cx="33" cy="30" r="1.8" fill="#fff"/><path d="M28 8 q4-5 8 0" stroke="#bff1ff" stroke-width="3" ${S}/>`,
  di_hieu_phu_the: `<path d="M22 14 q10 12 0 24 q-10-12 0-24Z" fill="#f26522"/><path d="M44 14 q10 12 0 24 q-10-12 0-24Z" fill="#4aa3df"/><path d="M33 30 q10 12 0 24 q-10-12 0-24Z" fill="#9b5de5"/>`,
  xuyen_giap_than_cham: `<path d="M12 48 a22 16 0 0 1 40 0Z" fill="#4a7c59"/><path d="M20 40 q12-8 24 0 M32 32 v16" stroke="#2e5c3e" stroke-width="3" ${S}/><path d="M14 12 L44 42" stroke="#dfe6ee" stroke-width="4" ${S}/><path d="M44 42 l8 8 M38 34 l10 2-2 10" stroke="#ffd970" stroke-width="3" ${S}/>`,
  khai_tran_ho_thuan: `<path d="M12 44 a20 20 0 0 1 40 0Z" fill="#9fd8e8" opacity=".65"/><path d="M32 44 V22 M32 22 l12 5-12 6" stroke="#c62828" stroke-width="3.5" ${S}/><ellipse cx="32" cy="50" rx="22" ry="6" stroke="#d4af37" stroke-width="3" ${S}/>`,
  sat_y_bao_kich: `<path d="M6 32 q13-16 26-16 q13 0 26 16 q-13 16-26 16 q-13 0-26-16Z" fill="#f4ead2"/><circle cx="32" cy="32" r="10" fill="#c62828"/><circle cx="32" cy="32" r="4" fill="#2b2b33"/><path d="M32 6 v8 M12 12 l6 6 M52 12 l-6 6 M12 52 l6-6 M52 52 l-6-6" stroke="#ffd970" stroke-width="3.5" ${S}/>`,
  khang_phap_kim_than: `<path d="M32 8 l16 6 v16 q0 16-16 26 q-16-10-16-26V14Z" fill="#2e8b8b"/><path d="M22 24 q5 5 10 0 q5 5 10 0 M22 34 q5 5 10 0 q5 5 10 0" stroke="#bff1d8" stroke-width="3" ${S}/><path d="M8 16 l8 10 M56 16 l-8 10" stroke="#9b5de5" stroke-width="3.5" ${S}/>`,
  niet_ban_nhat_menh: `<path d="M32 52 C18 42 16 28 24 20 q8-6 8 4 q0-10 8-4 q8 8-8 32Z" fill="#f6c453"/><path d="M14 18 q-6 18 4 32 M50 18 q6 18-4 32" stroke="#e8e2d4" stroke-width="4" ${S}/><circle cx="32" cy="32" r="26" stroke="#7fd4e6" stroke-width="2.5" ${S} stroke-dasharray="5 6"/>`,
  // 51-60
  linh_dien_sung_tuc: `<path d="M16 30 h32 l-5 26 H21Z" fill="#c49a5c"/><path d="M16 38 h32 M20 48 h24" stroke="#8c5a2b" stroke-width="3" ${S}/><path d="M24 30 C20 20 24 14 20 8 C28 12 30 20 28 30 M40 30 C36 20 40 14 36 8 C44 12 46 20 44 30" fill="#57c785"/><path d="M32 28 V10" stroke="#ffd970" stroke-width="3.5" ${S}/><path d="M32 10 q5 6 0 9 q-5-3 0-9Z" fill="#9fd8e8"/>`,
  tay_nghe_thuan_thuc: `<path d="M14 12 q9-5 18 0 v40 q-9-5-18 0Z" fill="#f4ead2"/><path d="M50 12 q-9-5-18 0 v40 q9-5 18 0Z" fill="#e8dcc0"/><path d="M20 22 h7 M20 30 h7 M37 22 h7 M37 30 h7" stroke="#5b6770" stroke-width="2.5" ${S}/><path d="M20 40 h14" stroke="#c62828" stroke-width="3.5" ${S}/>`,
  mat_tho_tim_mach: `<circle cx="32" cy="30" r="21" stroke="#b8860b" stroke-width="3.5" ${S}/><path d="M16 30 q8-10 16-10 q8 0 16 10 q-8 10-16 10 q-8 0-16-10Z" fill="#f4ead2"/><circle cx="32" cy="30" r="6" fill="#2b2b33"/><path d="M38 44 L52 58" stroke="#7a4a2b" stroke-width="5" ${S}/><path d="M44 52 l5-9 5 9-5 4Z" fill="#35e0c8"/>`,
  vot_phe_hoan_lieu: `<path d="M14 44 q18 14 36 0 l-4 10 q-14 6-28 0Z" fill="#e8c39e"/><path d="M20 42 l8-10 8 6-6 8Z" fill="#5b6770"/><path d="M38 40 l6-12 8 8-8 8Z" fill="#8d99ae"/><path d="M32 22 l5-9 5 9-5 5Z" fill="#ffd970"/>`,
  phu_tam_thong_suot: `<rect x="10" y="20" width="14" height="34" rx="3" fill="#f2c94c" transform="rotate(-18 17 37)"/><rect x="25" y="14" width="14" height="36" rx="3" fill="#f6c453"/><rect x="40" y="20" width="14" height="34" rx="3" fill="#e8a33d" transform="rotate(18 47 37)"/><circle cx="32" cy="34" r="8" fill="#35b6a5" stroke="#bff1d8" stroke-width="2.5"/><path d="M32 28 v12" stroke="#c62828" stroke-width="3" ${S}/>`,
  cap_toc_khai_lo: `<path d="M36 30 h20 l-3 20 H39Z" fill="#8c5a2b"/><path d="M46 28 C40 18 47 12 44 5 C53 10 55 20 46 28Z" fill="#f26522"/><path d="M14 8 h16 M14 56 h16 M17 8 C17 22 27 22 27 32 C27 42 17 42 17 56 M27 8 C27 22 17 22 17 32 C17 42 27 42 27 56" stroke="#9aa3ad" stroke-width="3" ${S}/><path d="M22 34 l6 10" stroke="#ffd970" stroke-width="3.5" ${S}/>`,
  phu_kho_tich_tru: `<path d="M12 32 h40 v24 H12Z" fill="#a41623"/><path d="M12 32 q20-14 40 0" fill="#c62828"/><rect x="24" y="12" width="16" height="26" rx="3" fill="#f2c94c" transform="rotate(10 32 25)"/><path d="M32 18 v14" stroke="#c62828" stroke-width="3" ${S}/><circle cx="32" cy="44" r="5" fill="#d4af37"/>`,
  thuong_hieu_tong_su: `<path d="M16 34 h32 v20 H16Z" fill="#6e4a2f"/><path d="M16 34 q16-10 32 0" fill="#8c5a2b"/><rect x="24" y="12" width="16" height="16" rx="3" fill="#d4af37"/><path d="M28 20 h8 M32 15 v10" stroke="#a41623" stroke-width="3" ${S}/><path d="M18 58 h9 M30 58 h9 M42 58 h9" stroke="#35e0c8" stroke-width="4" ${S}/>`,
  ban_menh_huyet_duong: `<circle cx="32" cy="34" r="22" stroke="#9b5de5" stroke-width="3" ${S}/><path d="M32 8 L37 36 L32 52 L27 36Z" fill="#dfe6ee"/><path d="M24 44 h16" stroke="#d4af37" stroke-width="4" ${S}/><path d="M32 52 q5 6 0 9 q-5-3 0-9Z" fill="#c62828"/><path d="M32 18 V40" stroke="#e53935" stroke-width="2.5" ${S}/>`,
  bach_nghe_quy_tong: `<rect x="26" y="6" width="12" height="30" rx="5" fill="#f4ead2" transform="rotate(-24 32 21)"/><rect x="26" y="6" width="12" height="30" rx="5" fill="#e8dcc0" transform="rotate(24 32 21)"/><rect x="26" y="24" width="12" height="32" rx="5" fill="#f6c453"/><circle cx="32" cy="36" r="9" fill="#a41623"/><path d="M27 36 h10 M32 31 v10" stroke="#ffd970" stroke-width="3" ${S}/><path d="M18 52 q14 8 28 0" stroke="#c62828" stroke-width="3.5" ${S}/>`,
  // 61-70
  than_thuc_khai_an: `<rect x="20" y="14" width="24" height="30" rx="4" fill="#a41623"/><path d="M25 29 q7-8 14 0 q-7 8-14 0Z" fill="#f4ead2"/><circle cx="32" cy="29" r="4" fill="#2b2b33"/><path d="M14 54 q6-8 12-6 M50 54 q-6-8-12-6 M32 58 q0-8 0-12" stroke="#7fd4e6" stroke-width="3" ${S}/><circle cx="14" cy="55" r="3" fill="#22304a"/><circle cx="50" cy="55" r="3" fill="#22304a"/>`,
  khac_tran_thuan_thuc: `<circle cx="30" cy="38" r="19" fill="#35b6a5" opacity=".8"/><circle cx="30" cy="38" r="12" stroke="#bff1d8" stroke-width="3" ${S}/><path d="M30 26 v24 M18 38 h24" stroke="#fff" stroke-width="2.5" ${S}/><path d="M38 30 L56 10 l5 5 L44 34Z" fill="#8d99ae"/><circle cx="48" cy="46" r="2.2" fill="#bff1d8"/><circle cx="54" cy="38" r="1.8" fill="#bff1d8"/>`,
  tich_cong_mon_phai: `<rect x="22" y="8" width="20" height="36" rx="9" fill="#57c785"/><path d="M27 20 h10 M32 15 v16 M27 32 h10" stroke="#14532d" stroke-width="3" ${S}/><path d="M32 44 v8 M26 52 q6 5 12 0" stroke="#c62828" stroke-width="3.5" ${S}/><circle cx="18" cy="56" r="5" stroke="#d4af37" stroke-width="3" ${S}/><circle cx="32" cy="58" r="5" stroke="#d4af37" stroke-width="3" ${S}/><circle cx="46" cy="56" r="5" stroke="#d4af37" stroke-width="3" ${S}/>`,
  thuan_thu_so_quyet: `<ellipse cx="32" cy="42" rx="11" ry="9" fill="#8c5a2b"/><circle cx="18" cy="31" r="5" fill="#8c5a2b"/><circle cx="27" cy="25" r="5.5" fill="#8c5a2b"/><circle cx="38" cy="25" r="5.5" fill="#8c5a2b"/><circle cx="47" cy="31" r="5" fill="#8c5a2b"/><path d="M12 18 a24 14 0 0 1 40 0" stroke="#35b6a5" stroke-width="3.5" ${S}/><circle cx="52" cy="20" r="5" fill="#d4af37"/><path d="M52 25 v6" stroke="#d4af37" stroke-width="3" ${S}/>`,
  tran_the_luan_chuyen: `<circle cx="32" cy="14" r="7" fill="#57c785"/><circle cx="50" cy="27" r="7" fill="#e53935"/><circle cx="43" cy="48" r="7" fill="#f6c453"/><circle cx="21" cy="48" r="7" fill="#c0c6ce"/><circle cx="14" cy="27" r="7" fill="#4aa3df"/><path d="M32 14 L50 27 L43 48 L21 48 L14 27Z" stroke="#9aa3ad" stroke-width="2.5" ${S}/><circle cx="32" cy="33" r="7" fill="#6e4a2f"/>`,
  su_do_dong_tam: `<path d="M14 34 q10-12 20-8 q8 3 4 12 q-12 8-24-4Z" fill="#e8c39e"/><path d="M50 42 q-10 10-20 6 q-8-4-3-12 q12-6 23 6Z" fill="#d9a87e"/><path d="M18 52 q14-6 28 0" stroke="#c62828" stroke-width="3.5" ${S}/><path d="M22 14 q10-5 20 0 v10 q-10-5-20 0Z" fill="#f4ead2"/>`,
  am_duong_hoa_hop: `<circle cx="32" cy="32" r="22" fill="#f4ead2"/><path d="M32 10 a22 22 0 0 1 0 44 a11 11 0 0 1 0-22 a11 11 0 0 0 0-22Z" fill="#2b2b33"/><circle cx="32" cy="21" r="4" fill="#f4ead2"/><circle cx="32" cy="43" r="4" fill="#2b2b33"/><path d="M10 56 q11-7 22 0 q11 7 22 0" stroke="#f6a8b8" stroke-width="3.5" ${S}/>`,
  huyet_mach_thuc_tinh: `<path d="M18 52 C14 34 22 18 34 14 C48 18 54 34 48 52Z" fill="#f4ead2"/><path d="M24 30 L32 40 L28 52 M40 26 L34 38 L42 50" stroke="#c62828" stroke-width="3" ${S}/><circle cx="33" cy="24" r="9" fill="#f0a832"/><path d="M27 18 l-3-7 M39 18 l3-7" stroke="#8c5a2b" stroke-width="3.5" ${S}/><path d="M14 54 h38" stroke="#d4af37" stroke-width="3.5" ${S}/>`,
  tran_nhan_bat_diet: `<circle cx="32" cy="32" r="23" stroke="#d4af37" stroke-width="3.5" ${S}/><path d="M14 32 q9-13 18-13 q9 0 18 13 q-9 13-18 13 q-9 0-18-13Z" fill="#f4ead2"/><circle cx="32" cy="32" r="9" fill="#f6c453"/><circle cx="32" cy="32" r="4" fill="#2b2b33"/><path d="M10 54 l10-8 M54 54 l-10-8" stroke="#9aa3ad" stroke-width="4" ${S}/><path d="M46 50 l6 6" stroke="#e53935" stroke-width="3.5" ${S}/>`,
  van_phap_quy_tong: `<path d="M10 30 L32 14 L54 30" stroke="#2b2b33" stroke-width="6" ${S}/><path d="M18 30 v22 M46 30 v22 M14 52 h36" stroke="#6e4a2f" stroke-width="5" ${S}/><rect x="27" y="34" width="10" height="18" fill="#a41623"/><ellipse cx="32" cy="24" rx="26" ry="10" stroke="#7fd4e6" stroke-width="2.5" ${S}/><path d="M8 56 q5-8 10-6 M56 56 q-5-8-10-6" stroke="#22304a" stroke-width="4" ${S}/>`,
  // 71-80
  tien_thuong_san_yeu: `<path d="M22 28 q10-8 20 0 l4 22 a6 6 0 0 1-6 7 H24 a6 6 0 0 1-6-7Z" fill="#6e4a2f"/><path d="M22 28 q10 6 20 0" stroke="#c62828" stroke-width="4" ${S}/><path d="M32 8 C38 16 38 26 32 34 C26 26 26 16 32 8Z" fill="#f4ead2"/>`,
  dan_phu_gia_mem: `<circle cx="22" cy="30" r="12" fill="#f6c453"/><rect x="38" y="16" width="15" height="32" rx="3" fill="#f2c94c"/><path d="M45 22 v20" stroke="#c62828" stroke-width="3" ${S}/><path d="M14 52 q18 8 36 0" stroke="#8c5a2b" stroke-width="3" ${S}/><circle cx="32" cy="56" r="5" stroke="#d4af37" stroke-width="3" ${S}/>`,
  tran_phap_uu_dai: `<circle cx="32" cy="30" r="21" stroke="#14b8a6" stroke-width="4" ${S}/><path d="M32 14 v32 M18 30 h28" stroke="#7fd4e6" stroke-width="3" ${S}/><path d="M24 52 l5 7 5-7-5-4Z" fill="#35e0c8"/><path d="M40 54 l4 6 4-6-4-3Z" fill="#14b8a6"/>`,
  bong_loc_thang_canh: `<rect x="14" y="22" width="36" height="20" rx="9" fill="#f6c453"/><path d="M14 28 q18 8 36 0 M14 36 q18-8 36 0" stroke="#b8860b" stroke-width="3" ${S}/><circle cx="32" cy="32" r="7" fill="#a41623"/><path d="M18 50 h9 M28 54 h9 M38 50 h9" stroke="#35e0c8" stroke-width="4.5" ${S}/>`,
  ky_tran_duoc_gia: `<path d="M32 44 V54 M18 58 h28" stroke="#b8860b" stroke-width="4" ${S}/><path d="M12 22 h40 M32 14 v8" stroke="#d4af37" stroke-width="4" ${S}/><path d="M12 22 l-7 14 h14Z M52 22 l-7 14 h14Z" fill="#f6c453"/><path d="M45 12 l6-7 6 7-6 6Z" fill="#35e0c8"/>`,
  yeu_tai_day_tui: `<path d="M18 28 q14-9 28 0 l4 24 a6 6 0 0 1-6 6 H20 a6 6 0 0 1-6-6Z" fill="#7a4a2b"/><path d="M24 24 q-6-10 2-16 q4 8 2 16 M40 24 q6-10-2-16 q-4 8-2 16" fill="#f4ead2"/><path d="M30 22 l5-8 5 8-5 5Z" fill="#9aa3ad"/>`,
  bi_canh_mo_kho: `<path d="M14 56 V30 q0-18 18-22 q18 4 18 22 v26Z" fill="#5b6770"/><path d="M32 14 q10 8 9 42 H32Z" fill="#ffd970"/><path d="M24 52 l5-7 5 7-5 4Z" fill="#35e0c8"/><path d="M10 58 h44" stroke="#3d454d" stroke-width="4" ${S}/>`,
  quy_thi_quy_khach: `<path d="M18 12 q14-7 28 0 q4 24-14 38 q-18-14-14-38Z" fill="#f4ead2"/><path d="M22 16 l-6-9 M42 16 l6-9" stroke="#c62828" stroke-width="4" ${S}/><circle cx="25" cy="28" r="3.5" fill="#2b2b33"/><circle cx="39" cy="28" r="3.5" fill="#2b2b33"/><circle cx="32" cy="44" r="8" stroke="#d4af37" stroke-width="3.5" ${S}/><rect x="29" y="41" width="6" height="6" fill="#d4af37"/>`,
  van_bao_kim_bai: `<rect x="20" y="12" width="24" height="40" rx="8" fill="#d4af37"/><path d="M26 30 h12 M32 22 v16 M26 42 h12" stroke="#8c5a2b" stroke-width="3.5" ${S}/><path d="M42 18 l10-8 4 6-10 7Z" fill="#6e4a2f"/><path d="M32 52 v6 M26 60 q6 4 12 0" stroke="#c62828" stroke-width="3.5" ${S}/>`,
  thien_dao_uu_ai: `<path d="M10 44 q6-14 20-14 l14 4 q8 2 6 9 q-2 8-14 8 H20 q-10 0-10-7Z" fill="#f4ead2"/><path d="M34 6 l3.5 10 10 3.5-10 3.5L34 33l-3.5-10-10-3.5 10-3.5Z" fill="#ffd970"/><path d="M12 58 L34 46" stroke="#9aa3ad" stroke-width="3.5" ${S} opacity=".65"/>`,
};

// Concept màu thủy tinh theo bậc: mọi lõi cùng bậc dùng chung tông này.
const TIER_ART = {
  dong: { sides: 3, hi: '#ffc98a', facets: ['#e09a52', '#b87333', '#8c5220', '#cd843f'], deep: '#4a2408', edge: '#f2b26b', glow: '#e8a35c', spark: '#ffe3b3' },
  bac: { sides: 4, hi: '#ffffff', facets: ['#c3d3e2', '#93a9bc', '#6d8296', '#aebfd0'], deep: '#2c3a47', edge: '#e8f2fa', glow: '#b9d4ea', spark: '#ffffff' },
  vang: { sides: 5, hi: '#fff6c8', facets: ['#f2cd5c', '#d4af37', '#a87e14', '#e8c24a', '#c49a24'], deep: '#5c4303', edge: '#ffe89a', glow: '#ffd970', spark: '#fff3c4' },
  // Kim Cương: prismatic tím-xanh-hồng, mỗi mặt một sắc cầu vồng.
  kim_cuong: { sides: 6, hi: '#ffffff', facets: ['#8be9ff', '#7aa8ff', '#b48cff', '#ff8fd6', '#ffd28f', '#8ff5c8'], deep: '#241a4d', edge: '#cfe9ff', glow: '#a8c8ff', spark: '#ffffff' },
};
let iconSeq = 0;
function hashId(id) { let h = 2166136261; for (const ch of String(id)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const pt = (cx, cy, r, a) => `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
export function iconSvg(id, size = 72, rarity = 'dong') {
  const inner = ICONS[id] || '<path d="M32 8 L52 32 L32 56 L12 32Z" fill="none" stroke="#9aa3ad" stroke-width="3.5"/>';
  const t = TIER_ART[rarity] || TIER_ART.dong;
  const uid = `lcn${++iconSeq}`;
  const h = hashId(id);
  const diamond = rarity === 'kim_cuong';
  // Đỉnh đầu tiên hướng lên; tam giác nới rộng đáy, tứ giác là hình thoi đứng.
  const R = t.sides === 3 ? 30 : 29;
  const verts = Array.from({ length: t.sides }, (_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / t.sides;
    return [32 + R * Math.cos(a), 32 + R * Math.sin(a)];
  });
  const poly = verts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  // Mặt cắt thủy tinh: quạt từ tâm tới từng cạnh, xen kẽ sắc độ của concept bậc.
  const facets = verts.map(([x, y], i) => {
    const [nx, ny] = verts[(i + 1) % t.sides];
    return `<polygon points="32,32 ${x.toFixed(1)},${y.toFixed(1)} ${nx.toFixed(1)},${ny.toFixed(1)}" fill="${t.facets[i % t.facets.length]}" opacity="${diamond ? 0.82 : 0.78}"/>`;
  }).join('');
  // Mặt trong nhỏ hơn, sáng hơn — lớp thủy tinh thứ hai.
  const innerPoly = verts.map(([x, y]) => `${(32 + (x - 32) * 0.72).toFixed(1)},${(32 + (y - 32) * 0.72).toFixed(1)}`).join(' ');
  // Vệt sáng chéo quét qua mặt thủy tinh (Kim Cương quét liên tục bằng SMIL).
  const shine = diamond
    ? `<polygon points="-14,64 8,0 24,0 2,64" fill="#ffffff" opacity=".34"><animateTransform attributeName="transform" type="translate" from="-16 0" to="76 0" dur="2.8s" repeatCount="indefinite"/></polygon>`
    : `<polygon points="6,64 30,0 42,0 18,64" fill="#ffffff" opacity=".16"/>`;
  // Tia sáng: vị trí riêng theo id; Kim Cương nhiều + nhấp nháy.
  const nSpark = diamond ? 6 : 3;
  const sparks = Array.from({ length: nSpark }, (_, i) => {
    const a = ((h >> (i * 5)) % 360) * Math.PI / 180;
    const r = 24 + ((h >> (i * 3 + 2)) % 6);
    const x = 32 + r * Math.cos(a), y = 32 + r * Math.sin(a);
    const s = (diamond ? 3.4 : 2.6) - i * 0.32;
    const anim = diamond ? `<animate attributeName="opacity" values="1;.25;1" dur="${(1.4 + i * 0.23).toFixed(2)}s" repeatCount="indefinite"/>` : '';
    return `<path d="M${x.toFixed(1)} ${(y - s).toFixed(1)} L${(x + s * 0.3).toFixed(1)} ${(y - s * 0.3).toFixed(1)} L${(x + s).toFixed(1)} ${y.toFixed(1)} L${(x + s * 0.3).toFixed(1)} ${(y + s * 0.3).toFixed(1)} L${x.toFixed(1)} ${(y + s).toFixed(1)} L${(x - s * 0.3).toFixed(1)} ${(y + s * 0.3).toFixed(1)} L${(x - s).toFixed(1)} ${y.toFixed(1)} L${(x - s * 0.3).toFixed(1)} ${(y - s * 0.3).toFixed(1)}Z" fill="${t.spark}" opacity="${0.95 - i * 0.1}">${anim}</path>`;
  }).join('');
  // Glyph thu nhỏ vừa lòng thủy tinh; tam giác hẹp đỉnh nên glyph nhỏ + thấp hơn.
  const gs = t.sides === 3 ? 0.54 : t.sides === 4 ? 0.7 : 0.76;
  const gy = t.sides === 3 ? 3 : 0;
  const glyph = `<g transform="translate(32 ${32 + gy}) scale(${gs}) translate(-32 -32)" style="filter:saturate(.62) brightness(1.28) drop-shadow(0 1.6px 1.6px rgba(10,6,24,.55))">${inner}</g>`;
  const edgeGrad = diamond
    ? `<linearGradient id="${uid}e" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8be9ff"/><stop offset="35%" stop-color="#b48cff"/><stop offset="65%" stop-color="#ff8fd6"/><stop offset="100%" stop-color="#ffd28f"/></linearGradient>`
    : `<linearGradient id="${uid}e" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${t.hi}"/><stop offset="55%" stop-color="${t.edge}"/><stop offset="100%" stop-color="${t.deep}"/></linearGradient>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}" role="img" aria-hidden="true">`
    + `<defs>${edgeGrad}<clipPath id="${uid}c"><polygon points="${poly}"/></clipPath></defs>`
    + `<polygon points="${poly}" fill="${t.deep}"/>`
    + `<g clip-path="url(#${uid}c)">${facets}`
    + `<polygon points="${innerPoly}" fill="${t.hi}" opacity="${diamond ? 0.3 : 0.22}"/>`
    + `<polygon points="${verts[0][0].toFixed(1)},${verts[0][1].toFixed(1)} 32,32 ${verts[1][0].toFixed(1)},${verts[1][1].toFixed(1)}" fill="#ffffff" opacity=".38"/>`
    + shine + `</g>`
    + glyph
    + `<polygon points="${poly}" fill="none" stroke="url(#${uid}e)" stroke-width="${diamond ? 2.6 : 2.2}" stroke-linejoin="round"/>`
    + `<polygon points="${innerPoly}" fill="none" stroke="${t.hi}" stroke-width=".9" opacity=".55" stroke-linejoin="round"/>`
    + sparks + `</svg>`;
}
