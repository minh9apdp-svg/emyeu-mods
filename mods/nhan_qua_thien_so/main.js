// Nhân Quả Thiên Sổ 1.0.0 — hệ thống Công Đức / Nghiệp Lực cho Vạn Kiếp Tu Tiên.
// Thiên Đạo có một cuốn sổ: thiện ác đều ghi, nợ nhân gian phải trả cho nhân gian.
// Không patch hàm core, không content YAML: state phẳng trong run.flags,
// buff qua modifier chính thức (playerSheet / statFactor / breakthroughChance),
// lựa chọn qua panel + tab Nhân vật bằng ui.kit. Đổi luật, khóa Tỉ thí.
(() => {
  'use strict';
  const MOD_ID = 'nhan_qua_thien_so';
  const VERSION = '1.0.0';
  const F = (k) => `${MOD_ID}_${k}`;

  const REALMS = ['Phàm Nhân', 'Luyện Khí', 'Trúc Cơ', 'Kết Đan', 'Nguyên Anh', 'Hóa Thần'];
  const CAP = [20, 40, 70, 110, 160, 220]; // trần điểm mỗi thước theo cảnh giới
  const THRESH = [10, 35, 70, 120, 180]; // ngưỡng tầng I..V
  const CD_TIER = ['Chưa thành đường', 'Tích Thiện', 'Kim Quang Sơ Hiện', 'Công Đức Kim Luân', 'Vạn Dân Hương Hỏa', 'Công Đức Kim Thân'];
  const NL_TIER = ['Chưa thành đường', 'Nghiệp Khí Quấn Thân', 'Huyết Sát Sơ Thành', 'Ma Tâm Sơ Thành', 'Vạn Hồn Nghiệp Hỏa', 'Nghiệp Ma Kim Thân'];
  // Buff tổng theo tầng (thay thế, không cộng dồn). Khiêm tốn ngang một nội tại tốt của base.
  const CD_BUFF = [ // ngo_tinh, khi_van, maxHp%, spellPower%, đột phá+
    { ngo: 0, van: 0, hp: 0, sp: 0, bt: 0 },
    { ngo: 1, van: 0, hp: 0.02, sp: 0, bt: 0.005 },
    { ngo: 2, van: 1, hp: 0.03, sp: 0.01, bt: 0.01 },
    { ngo: 3, van: 1, hp: 0.05, sp: 0.02, bt: 0.015 },
    { ngo: 4, van: 2, hp: 0.06, sp: 0.03, bt: 0.02 },
    { ngo: 5, van: 2, hp: 0.08, sp: 0.04, bt: 0.03 },
  ];
  const NL_BUFF = [
    { ngo: 0, van: 0, hp: 0, sp: 0, bt: 0 },
    { ngo: 0, van: -1, hp: 0, sp: 0.03, bt: 0 },
    { ngo: 0, van: -1, hp: 0, sp: 0.05, bt: -0.005 },
    { ngo: 0, van: -2, hp: 0.02, sp: 0.07, bt: -0.01 },
    { ngo: 0, van: -2, hp: 0.04, sp: 0.09, bt: -0.015 },
    { ngo: 0, van: -3, hp: 0.06, sp: 0.11, bt: -0.02 },
  ];
  const TRAM_BUFF = { ngo: 3, van: 0, hp: 0.03, sp: 0.03, bt: 0.015 };
  const COST = [5, 20, 60, 180, 500, 1500]; // linh thạch: giá một việc thiện xứng tầm cảnh giới

  // ---- Sự kiện cốt truyện: mỗi cảnh giới một trang sổ ----
  // choice: { text, cd, nl, stones (âm = tốn, dương = nhận, theo bội số COST), flag, ket }
  const STORY = [
    {
      title: 'Trang I — Lão Ăn Mày Bên Cầu Đá',
      text: 'Đêm qua ngươi mộng thấy Tam Sinh Thạch và một cuốn sổ bìa đen không đề tên. Một giọng nói không già không trẻ vang lên: "Thiên đạo vô tình, nhân quả hữu sổ. Thiện ác của một đời, không sót một dòng." Tỉnh dậy, bên cầu đá đầu làng có một lão ăn mày mù xin một bữa cơm, trong tay áo rách lộ ra nửa miếng ngọc bội ôn nhuận. Lão ngẩng đầu về phía ngươi như nhìn thấy được: "Thiện ác hữu báo, chỉ là sớm hay muộn. Tiểu hữu, cho lão xin một miếng cơm, được chăng?"',
      choices: [
        { text: 'Chia nửa phần lương khô, dìu lão qua cầu', cd: 8, stones: -1, flag: 'ngoc_boi', ket: 'Lão ăn mày để lại miếng ngọc bội và một câu: "Sổ đã mở trang đầu, là phúc hay họa do ngươi viết." Công Đức ghi sổ.' },
        { text: 'Mặc kệ, đi tiếp con đường của mình', nl: 3, ket: 'Đêm ấy ngươi mộng lại cuốn sổ: một dòng mực đen vừa hiện, nét chữ lạnh như băng. Nghiệp Lực ghi sổ.' },
        { text: 'Đoạt miếng ngọc bội, bỏ lão lại bên cầu', nl: 10, stones: 2, flag: 'oan_khi', ket: 'Ngọc bội vào tay thì lạnh buốt. Từ hôm đó, thỉnh thoảng ngươi nghe tiếng khóc rất xa trong gió. Nghiệp Lực ghi sổ, oán khí bám thân.' },
      ],
    },
    {
      title: 'Trang II — Tán Tu Bị Truy Sát',
      text: 'Một tán tu trọng thương ôm túi trữ vật chạy trốn hai kẻ truy sát, ngã ngay trước mặt ngươi, máu nhuộm đỏ cỏ. Hắn thều thào: "Đạo hữu cứu ta, túi này chia đôi..." Hai kẻ truy sát đã gần tới, kiếm khí lạnh gáy.',
      choices: [
        { text: 'Ra tay cứu người, chia nhau túi trữ vật', cd: 10, stones: 1, flag: 'thien_duyen', ket: 'Ngươi đánh lui hai kẻ truy sát, dìu tán tu vào hang dưỡng thương. Hắn ghi nhớ ân này, nói ngày sau ắt báo. Công Đức ghi sổ.' },
        { text: 'Cứu người, nhưng lấy hết túi trữ vật làm thù lao', cd: 4, nl: 4, stones: 3, ket: 'Người được cứu, túi về tay ngươi. Hắn cúi đầu cảm tạ, nhưng ánh mắt lúc quay đi lạnh hơn cả kiếm. Ân oán lẫn lộn, sổ ghi cả hai dòng.' },
        { text: 'Chờ lưỡng bại câu thương rồi cướp sạch', nl: 12, stones: 4, flag: 'truy_sat', ket: 'Ba người gục xuống, túi trữ vật và pháp khí đều về tay ngươi. Chỉ là một kẻ truy sát chưa chết hẳn, hắn đã nhớ kỹ mặt ngươi. Nghiệp Lực ghi sổ.' },
        { text: 'Tránh xa thị phi, lặng lẽ rút đi', nl: 2, ket: 'Ngươi quay lưng. Sau lưng vang lên tiếng kiếm chém vào thịt. Sổ ghi một dòng ngắn: thấy chết không cứu.' },
      ],
    },
    {
      title: 'Trang III — Linh Dược Trong Bí Cảnh',
      text: 'Trong bí cảnh, đồng đội tạm thời của ngươi bị yêu thú quấn lấy, gào thét cầu cứu ngay cạnh gốc linh dược quý sắp chín. Hái dược cần thời gian; cứu người thì dược sẽ bị yêu thú nuốt mất. Sổ trên trời, lặng lẽ chờ ngươi viết.',
      choices: [
        { text: 'Cứu người, bỏ linh dược', cd: 12, stones: -1, flag: 'bao_an_lon', ket: 'Linh dược vào bụng yêu thú, đồng đội sống sót, quỳ xuống thề nợ ngươi một mạng. Công Đức ghi sổ, ân cứu mạng nặng như núi.' },
        { text: 'Hái dược trước, quay lại cứu sau', cd: 2, nl: 8, stones: 3, ket: 'Dược hái xong, đồng đội cũng tàn phế một tay. Hắn cười khổ: "Đạo hữu tính toán thật giỏi." Sổ ghi: lợi mình hại người.' },
        { text: 'Dụ yêu thú về phía đồng đội để rảnh tay hái dược', nl: 15, stones: 4, flag: 'oan_hon', ket: 'Tiếng gào tắt dần sau lưng, linh dược nằm gọn trong tay. Từ đêm đó, có một bóng người đứng ở cuối giường mỗi khi ngươi nhập định. Nghiệp Lực ghi sổ, oán hồn bám theo.' },
      ],
    },
    {
      title: 'Trang IV — Mộng Du Địa Phủ, Phán Quan Mở Sổ',
      text: 'Hồn phách ngươi mộng du Địa Phủ. Phán Quan ngồi sau án, mở đúng trang sổ của ngươi, đọc to từng dòng thiện ác đã ghi, giọng đều đều như đọc sổ hộ khẩu. Đọc xong, ông ta ngẩng lên: "Sổ chưa khép. Ta cho ngươi một cơ hội sửa một dòng. Ngươi chọn thế nào?"',
      choices: [
        { text: 'Nhận tội, nguyện tu thiện bù nghiệp', cd: 6, nl: -15, stones: -2, ket: 'Phán Quan gạch bớt một phần nghiệp, đóng dấu son: "Thiện nguyện đã lập." Từ nay việc thiện tìm đến ngươi nhiều hơn, và từ chối sẽ đắt giá. Sổ ghi: biết sai mà sửa.' },
        { text: 'Cãi lý: "Ta tu tiên là nghịch thiên, thiện ác do ta định"', nl: 6, ket: 'Phán Quan không giận, chỉ ghi thêm một dòng đỏ: "Cuồng vọng." Ý chí ngươi càng thêm cứng rắn, mà sổ cũng càng thêm dày. Nghiệp Lực ghi sổ.' },
        { text: 'Dâng miếng ngọc bội của lão ăn mày năm xưa', cd: 8, needFlag: 'ngoc_boi', clearFlag: 'oan_hon', ket: 'Phán Quan cầm miếng ngọc, lặng đi một lúc: "Cố nhân..." Ông ta xóa một món oán nợ trong sổ của ngươi, không hỏi thêm. Công Đức ghi sổ.' },
      ],
    },
    {
      title: 'Trang V — Một Thành Trì Và Vạn Hồn Phiên',
      text: 'Tà tu luyện Vạn Hồn Phiên sắp thành, còn thiếu hồn phách một thành trì nhỏ. Chính đạo các tông đang tập hợp thảo phạt nhưng chậm một bước; ngươi là người đến trước. Dưới chân núi, khói bếp thành trì vẫn bay lên bình yên, không ai biết tai họa sắp giáng.',
      choices: [
        { text: 'Đứng ra hộ thành, đánh trận sinh tử với tà tu', cd: 18, stones: -3, flag: 'huong_hoa', ket: 'Trận chiến rung chuyển cả ngọn núi, Vạn Hồn Phiên vỡ nát. Dân thành lập miếu thờ ngươi, hương hỏa ngày đêm không tắt. Công Đức ghi sổ, một trang rực rỡ.' },
        { text: 'Giúp tà tu một tay, đổi lấy một nửa thành quả', nl: 20, stones: 6, ket: 'Thành trì đồ thán trong một đêm, oán khí ngút trời. Bảo vật vào tay, nhưng mỗi lần nhập định ngươi đều nghe vạn hồn gào khóc. Nghiệp Lực ghi sổ, thiên phạt bắt đầu đếm ngược.' },
        { text: 'Cướp Vạn Hồn Phiên chưa thành rồi bỏ chạy', nl: 10, stones: 3, ket: 'Phiên tàn phẩm nằm trong túi trữ vật, thỉnh thoảng tự rung lên như có thứ gì muốn thoát ra. Sổ ghi: tham bảo vật của ma, nợ của ma.' },
        { text: 'Báo tin cho chính đạo rồi rút lui', cd: 6, ket: 'Chính đạo đến kịp cứu nửa thành trì. Không ai biết tên ngươi, sổ thì biết. Công Đức ghi sổ.' },
      ],
    },
    {
      title: 'Trang VI — Thiên Đạo Thanh Toán, Phi Thăng Chi Môn',
      text: 'Thiên kiếp Hóa Thần không chỉ là lôi kiếp. Cuốn sổ lật tới trang cuối, mọi ân oán một đời cùng lúc tìm đến: người từng được cứu đến hộ pháp, kẻ từng bị hại hóa oán hồn đến đòi nợ. Phán Quan đứng giữa lôi vân, bút son trong tay: "Trang cuối, ngươi tự viết."',
      choices: [
        { text: 'Theo con đường đã chọn, nhận lấy kết cục của mình', cd: 0, nl: 0, ket: 'Sổ khép lại một nửa. Kim quang hay nghiệp hỏa, đều là do ngươi từng dòng viết nên. Thiên Đạo không thiên vị ai, chỉ ghi sổ cho công bằng.' },
        { text: 'Trảm Nhân Quả, Tự Tại Tiêu Dao (giữ cân bằng thiện ác cả đời)', tram: true, ket: 'Ngươi vung tay chém đứt sợi dây nhân quả quấn quanh thân. Không thành tiên phật, không thành ma, chỉ thành chính mình. Sổ hóa thành tro, gió cuốn đi. Tự tại tiêu dao.' },
      ],
    },
  ];

  // ---- Sự kiện nhân quả nhỏ (xoay vòng, cooldown theo năm, giới hạn mỗi cảnh giới) ----
  const SMALL = [
    { title: 'Linh thú bị thương', text: 'Một con linh thú non bị bẫy kẹp chân, kêu thảm bên đường, nội đan của nó cũng đáng giá ít linh thạch.', good: 'Gỡ bẫy, chữa thương rồi phóng sinh', evil: 'Giết lấy nội đan bán lấy linh thạch', avoid: 'Mặc kệ, đi tiếp' },
    { title: 'Nạn dân mất mùa', text: 'Làng quê mất mùa, dân đói kéo đến xin bố thí. Trong túi ngươi linh thạch không thiếu.', good: 'Mở kho bố thí, cứu đói cả làng', evil: 'Cho vay nặng lãi, siết nợ ruộng đất', avoid: 'Đóng cửa tu luyện, không nghe không thấy' },
    { title: 'Kẻ thù đã bại', text: 'Kẻ thù cũ bại dưới tay ngươi, quỳ xuống xin tha mạng, thề từ nay cải tà quy chính.', good: 'Tha mạng, cho một con đường sống', evil: 'Trảm thảo trừ căn, diệt cả nhà hắn', avoid: 'Phế tu vi rồi bỏ mặc hắn tự sinh tự diệt' },
    { title: 'Túi trữ vật của người chết', text: 'Bên đường có thi thể một tu sĩ vô danh, túi trữ vật còn nguyên, trong đó có thư nhà chưa gửi.', good: 'Chôn cất tử tế, tìm trả túi cho thân nhân', evil: 'Lấy sạch túi trữ vật, bỏ mặc thi thể', avoid: 'Chỉ lấy phần vô chủ, chôn cất qua loa' },
    { title: 'Đạo hữu cầu đan', text: 'Một đạo hữu bị thương nặng, cầu ngươi một viên đan cứu mạng, hứa ngày sau báo đáp gấp bội.', good: 'Tặng đan cứu mạng, không hỏi thù lao', evil: 'Bán đan giá gấp mười, không mua thì chết', avoid: 'Từ chối, đan của ta ta còn cần' },
    { title: 'Yêu thú quấy làng', text: 'Yêu thú đêm đêm xuống làng bắt người, dân làng quỳ xin ngươi ra tay.', good: 'Ra tay diệt yêu, bảo vệ dân làng', evil: 'Thu phí bảo kê thật cao mới ra tay', avoid: 'Mặc kệ, việc phàm nhân không liên quan' },
    { title: 'Bí kíp tà pháp', text: 'Một cuốn bí kíp tà pháp rơi vào tay ngươi: tu luyện nhanh gấp bội, nhưng phải lấy máu người làm dẫn.', good: 'Đốt bỏ bí kíp, không để hại người', evil: 'Tu luyện tà pháp, sức mạnh tăng vọt', avoid: 'Bán bí kíp cho tà tu lấy linh thạch' },
    { title: 'Lời thề năm xưa', text: 'Lời thề ngươi lập năm xưa đến hạn: giữ lời thì tốn kém lớn, bội ước thì chẳng ai biết ngoài trời đất.', good: 'Giữ lời thề, dù tốn kém', evil: 'Bội ước, lợi ích về tay', avoid: 'Trì hoãn, giả vờ quên mất' },
    { title: 'Kẻ yếu bị bắt nạt', text: 'Giữa chợ, một tán tu yếu thế bị đám người ỷ mạnh bắt nạt, cướp mất pháp khí.', good: 'Đứng ra can thiệp, đòi lại công bằng', evil: 'Nhân cơ hội ép mua pháp khí giá rẻ', avoid: 'Đứng xem rồi bỏ đi' },
    { title: 'Mộ cổ vô chủ', text: 'Ngươi phát hiện một ngôi mộ cổ vô chủ, trong mộ chắc chắn có bảo vật chôn theo.', good: 'Bái tế tử tế rồi mới lấy phần được phép', evil: 'Đào trộm mộ, lấy sạch bảo vật', avoid: 'Bỏ đi, không động vào người chết' },
    { title: 'Ân oán tìm đến', text: 'Một người quen cũ sa cơ đến cầu cứu, hoặc một kẻ thù cũ sa cơ đến xin tha — nhân quả xoay vòng, hôm nay đến lượt ngươi quyết.', good: 'Giúp người lúc hoạn nạn, xóa bỏ ân oán', evil: 'Thừa nước đục thả câu, đòi nợ gấp bội', avoid: 'Đóng cửa không tiếp' },
    { title: 'Dịch bệnh hoành hành', text: 'Dịch bệnh lan khắp vùng, dược liệu khan hiếm. Ngươi có nghề, có dược, có lựa chọn.', good: 'Luyện đan cứu dân, tốn thời gian tu luyện', evil: 'Tích trữ dược liệu bán giá cắt cổ', avoid: 'Bế quan tránh họa, chờ dịch qua' },
  ];

  // ---- State ----
  let cache = { cd: 0, nl: 0, realm: 0, tram: false };
  const num = (flags, k, d) => (flags && Number.isFinite(flags[F(k)]) ? flags[F(k)] : d);
  function readState(flags) {
    return {
      v: num(flags, 'v', 0),
      cd: Math.max(0, num(flags, 'cd', 0)),
      nl: Math.max(0, num(flags, 'nl', 0)),
      story: Math.max(0, Math.trunc(num(flags, 'story', 0))), // bitmask trang đã viết
      smallTotal: Math.max(0, Math.trunc(num(flags, 'small_total', 0))),
      smallRealm: Math.trunc(num(flags, 'small_realm', -1)),
      smallCount: Math.max(0, Math.trunc(num(flags, 'small_count', 0))),
      lastSmallYear: num(flags, 'last_small_year', -9999),
      settle: Math.trunc(num(flags, 'settle', -1)), // cảnh giới đang chờ thanh toán
      tram: num(flags, 'tram', 0) === 1,
    };
  }
  function writeState(run, s) {
    run.flags ??= {};
    run.flags[F('v')] = 1;
    run.flags[F('cd')] = s.cd;
    run.flags[F('nl')] = s.nl;
    run.flags[F('story')] = s.story;
    run.flags[F('small_total')] = s.smallTotal;
    run.flags[F('small_realm')] = s.smallRealm;
    run.flags[F('small_count')] = s.smallCount;
    run.flags[F('last_small_year')] = s.lastSmallYear;
    run.flags[F('settle')] = s.settle;
    run.flags[F('tram')] = s.tram ? 1 : 0;
  }
  const realmOf = (run) => {
    const r = run?.nhanVat?.canhGioi;
    return Number.isFinite(r) ? Math.max(0, Math.min(5, Math.trunc(r))) : 0;
  };
  const tierOf = (pts) => THRESH.reduce((t, th, i) => (pts >= th ? i + 1 : t), 0);
  function pathOf(s) {
    if (s.tram) return { kind: 'tram', tier: 0 };
    const diff = s.cd - s.nl;
    if (s.cd >= 70 && s.nl >= 70 && Math.abs(diff) < 30) return { kind: 'giang_co', tier: 0 };
    if (diff >= 15) return { kind: 'cd', tier: tierOf(s.cd) };
    if (diff <= -15) return { kind: 'nl', tier: tierOf(s.nl) };
    // Trung dung: chỉ hưởng tầng thấp (tối đa II) của thước cao hơn
    const hi = Math.max(s.cd, s.nl);
    return { kind: 'trung_dung', tier: Math.min(2, tierOf(hi)), side: s.cd >= s.nl ? 'cd' : 'nl' };
  }
  function buffOf(s) {
    const p = pathOf(s);
    if (p.kind === 'tram') return TRAM_BUFF;
    if (p.kind === 'giang_co') return { ngo: 0, van: 0, hp: 0, sp: -0.03, bt: -0.01 };
    if (p.kind === 'cd') return CD_BUFF[p.tier];
    if (p.kind === 'nl') return NL_BUFF[p.tier];
    return (p.side === 'cd' ? CD_BUFF : NL_BUFF)[p.tier];
  }
  function summary(s, realm) {
    const p = pathOf(s);
    if (p.kind === 'tram') return 'Đã Trảm Nhân Quả — tự tại tiêu dao';
    if (p.kind === 'giang_co') return `Công Đức ${s.cd} · Nghiệp Lực ${s.nl} · Nhân Quả Giằng Co`;
    const name = p.kind === 'cd' ? CD_TIER[p.tier] : p.kind === 'nl' ? NL_TIER[p.tier] : 'Trung Dung';
    return `Công Đức ${s.cd} · Nghiệp Lực ${s.nl} · ${name} (trần ${REALMS[realm]}: ${CAP[realm]})`;
  }
  function refreshCache(run) {
    const s = readState(run?.flags);
    cache = { cd: s.cd, nl: s.nl, realm: realmOf(run), tram: s.tram, state: s };
    return s;
  }

  // Áp điểm + linh thạch, kẹp trần cảnh giới. Trả dòng nhật ký cho panel/toast.
  function applyChoice(run, s, realm, ch) {
    const cap = CAP[realm];
    const before = { cd: s.cd, nl: s.nl };
    if (!s.tram) {
      s.cd = Math.max(0, Math.min(cap, s.cd + (ch.cd || 0)));
      s.nl = Math.max(0, Math.min(cap, s.nl + (ch.nl || 0)));
    }
    if (ch.stones && run.nhanVat && Number.isFinite(run.nhanVat.linhThach)) {
      run.nhanVat.linhThach = Math.max(0, run.nhanVat.linhThach + ch.stones * COST[realm]);
    }
    if (ch.flag) { run.flags ??= {}; run.flags[F(`flag_${ch.flag}`)] = 1; }
    if (ch.clearFlag) { run.flags ??= {}; run.flags[F(`flag_${ch.clearFlag}`)] = 0; }
    if (ch.tram) { s.tram = true; s.cd = 0; s.nl = 0; }
    writeState(run, s);
    const parts = [];
    if (s.cd !== before.cd) parts.push(`Công Đức ${s.cd > before.cd ? '+' : ''}${s.cd - before.cd} → ${s.cd}`);
    if (s.nl !== before.nl) parts.push(`Nghiệp Lực ${s.nl > before.nl ? '+' : ''}${s.nl - before.nl} → ${s.nl}`);
    return parts.join(' · ');
  }

  (window.tuTienMods ??= []).push({
    id: MOD_ID,
    name: 'Nhân Quả Thiên Sổ',
    version: VERSION,
    boot(tt, mod) {
      mod.modify('playerSheet', ({ value }) => {
        if (!value) return value;
        const b = buffOf(cache.state || readState(null));
        const out = { ...value };
        if (Number.isFinite(out.maxHp)) out.maxHp = Math.max(1, out.maxHp * (1 + b.hp));
        if (Number.isFinite(out.spellPower)) out.spellPower = Math.max(0, out.spellPower * (1 + b.sp));
        if (Number.isFinite(out.bodyPower)) out.bodyPower = Math.max(0, out.bodyPower * (1 + b.sp));
        return out;
      });
      mod.modify('statFactor', ({ stat, value }) => {
        const b = buffOf(cache.state || readState(null));
        if (stat === 'ngo_tinh') return value + b.ngo;
        if (stat === 'khi_van') return value + b.van;
        return value;
      });
      mod.modify('breakthroughChance', ({ value }) => {
        const b = buffOf(cache.state || readState(null));
        return Math.max(0, Math.min(1, value + b.bt));
      });
      mod.modify('statTooltip', ({ stat, value }) => {
        if (stat !== 'spellPower' || !Array.isArray(value)) return value;
        const s = cache.state || readState(null);
        return [...value, `Nhân Quả Thiên Sổ: ${summary(s, cache.realm || 0)}`];
      });
      mod.modify('characterStats', ({ value }) => {
        if (!Array.isArray(value)) return value;
        const s = cache.state || readState(null);
        return [...value, { key: 'nhan_qua', label: 'Nhân Quả', value: summary(s, cache.realm || 0) }];
      });

      // Đồng bộ cache + mở thanh toán khi lên cảnh giới (idempotent, không log rác).
      mod.addAction('dong_bo', (ctx) => {
        const run = ctx.run;
        if (!run?.nhanVat) return 'khong_tick';
        const s = readState(run.flags);
        const realm = realmOf(run);
        if (s.v === 0) {
          // Cài giữa kiếp: các trang cảnh giới dưới coi như đã qua, không farm bù.
          for (let r = 0; r < realm; r++) s.story |= 1 << r;
          s.lastSmallYear = Number.isFinite(run.nam) ? run.nam : 0;
          writeState(run, s);
        }
        refreshCache(run);
        return 'khong_tick';
      });

      // Viết một trang cốt truyện (choice index theo STORY[realm]).
      mod.addAction('viet_trang', (ctx, args) => {
        const run = ctx.run;
        if (!run?.nhanVat) return 'khong_tick';
        const realm = realmOf(run);
        const s = readState(run.flags);
        if (s.story & (1 << realm)) return 'khong_tick';
        const ev = STORY[realm];
        const ch = ev?.choices?.[args?.choice];
        if (!ch) return 'khong_tick';
        if (ch.needFlag && num(run.flags, `flag_${ch.needFlag}`, 0) !== 1) return 'khong_tick';
        if (ch.tram && !(realm === 5 && ((s.cd < 70 && s.nl < 70) || (Math.abs(s.cd - s.nl) < 15 && s.cd + s.nl >= 100)))) return 'khong_tick';
        if (ch.stones < 0 && (run.nhanVat.linhThach || 0) < -ch.stones * COST[realm]) return 'khong_tick';
        s.story |= 1 << realm;
        const line = applyChoice(run, s, realm, ch);
        refreshCache(run);
        mod.log(`【Nhân Quả Thiên Sổ】 ${ev.title} — ${line || 'sổ ghi một dòng'}. ${summary(s, realm)}`);
        return 'khong_tick';
      });

      // Sự kiện nhân quả nhỏ: kind = good | evil | avoid
      mod.addAction('nhan_qua_nho', (ctx, args) => {
        const run = ctx.run;
        if (!run?.nhanVat) return 'khong_tick';
        const realm = realmOf(run);
        const s = readState(run.flags);
        const year = Number.isFinite(run.nam) ? run.nam : 0;
        if (s.smallRealm !== realm) { s.smallRealm = realm; s.smallCount = 0; }
        if (s.smallCount >= 4 || year - s.lastSmallYear < 4) return 'khong_tick';
        const ev = SMALL[s.smallTotal % SMALL.length];
        const kind = args?.kind;
        let ch;
        if (kind === 'good') ch = { cd: 4 + realm, stones: -1 };
        else if (kind === 'evil') ch = { nl: 4 + realm, stones: 2 };
        else if (kind === 'avoid') ch = { nl: 1 };
        else return 'khong_tick';
        if (ch.stones < 0 && (run.nhanVat.linhThach || 0) < -ch.stones * COST[realm]) return 'khong_tick';
        s.smallTotal += 1;
        s.smallCount += 1;
        s.lastSmallYear = year;
        const line = applyChoice(run, s, realm, ch);
        refreshCache(run);
        mod.log(`【Nhân Quả Thiên Sổ】 ${ev.title} — ${line || 'sổ ghi một dòng'}.`);
        return 'khong_tick';
      });

      // Thanh toán khi đột phá: mode = pay | endure | merit
      mod.addAction('thanh_toan', (ctx, args) => {
        const run = ctx.run;
        if (!run?.nhanVat) return 'khong_tick';
        const realm = realmOf(run);
        const s = readState(run.flags);
        if (s.settle !== realm) return 'khong_tick';
        let ch;
        if (args?.mode === 'pay') ch = { nl: -15, stones: -3 };
        else if (args?.mode === 'endure') ch = { nl: -5, stones: -1 };
        else if (args?.mode === 'merit') ch = { cd: 8, stones: -2 };
        else if (args?.mode === 'decline') ch = { cd: -10 };
        else return 'khong_tick';
        if (ch.stones < 0 && (run.nhanVat.linhThach || 0) < -ch.stones * COST[realm]) return 'khong_tick';
        s.settle = -1;
        const line = applyChoice(run, s, realm, ch);
        refreshCache(run);
        mod.log(`【Nhân Quả Thiên Sổ】 Thanh toán ${REALMS[realm]} — ${line || 'sổ ghi một dòng'}.`);
        return 'khong_tick';
      });

      // Đánh dấu chờ thanh toán sau đột phá thành công.
      mod.addAction('mo_thanh_toan', (ctx) => {
        const run = ctx.run;
        if (!run?.nhanVat) return 'khong_tick';
        const realm = realmOf(run);
        const s = readState(run.flags);
        if (realm > 0 && Math.abs(s.cd - s.nl) >= 20 && !s.tram) {
          s.settle = realm;
          writeState(run, s);
        }
        refreshCache(run);
        return 'khong_tick';
      });
    },

    ready(tt, mod) {
      const sync = () => { try { tt.game.modAction(MOD_ID, 'dong_bo', {}); } catch (e) { /* guard */ } };
      tt.on('runStart', sync);
      tt.on('timePass', sync);
      tt.on('breakthrough', ({ success }) => {
        if (!success) return;
        try {
          tt.game.modAction(MOD_ID, 'dong_bo', {});
          tt.game.modAction(MOD_ID, 'mo_thanh_toan', {});
          const run = tt.state()?.run;
          const realm = realmOf(run);
          tt.ui.toast(`【Nhân Quả Thiên Sổ】 Trang ${REALMS[realm]} đã mở. Vào nút Mod hoặc tab Nhân vật để viết tiếp cuốn sổ.`);
        } catch (e) { /* guard */ }
      });
      try {
        tt.subscribe((st) => { try { refreshCache(st?.run); } catch (e) { /* giữ cache */ } });
      } catch (e) { /* không subscribe được */ }

      const mount = (el, tt2) => {
        const kit = tt2.ui.kit;
        const draw = () => {
          try {
            const run = tt2.state()?.run;
            const s = readState(run?.flags);
            const realm = realmOf(run);
            const stones = run?.nhanVat?.linhThach ?? 0;
            const year = Number.isFinite(run?.nam) ? run.nam : 0;
            el.textContent = '';
            el.append(kit.section({ title: 'Nhân Quả Thiên Sổ' }));
            el.append(kit.text({ text: 'Thiên đạo vô tình, nhân quả hữu sổ. Thiện ác của một đời, không sót một dòng.', variant: 'hint', block: true }));
            el.append(kit.row({ label: 'Công Đức', value: `${s.cd} / trần ${CAP[realm]}` }));
            el.append(kit.progress({ value: Math.min(s.cd, 180), max: 180, label: CD_TIER[tierOf(s.cd)], showValue: true, tone: 'gold' }));
            el.append(kit.row({ label: 'Nghiệp Lực', value: `${s.nl} / trần ${CAP[realm]}` }));
            el.append(kit.progress({ value: Math.min(s.nl, 180), max: 180, label: NL_TIER[tierOf(s.nl)], showValue: true, tone: 'red' }));
            el.append(kit.text({ text: summary(s, realm), block: true }));
            const b = buffOf(s);
            el.append(kit.text({
              text: `Hiệu quả hiện tại: ngộ tính ${b.ngo >= 0 ? '+' : ''}${b.ngo}, khí vận ${b.van >= 0 ? '+' : ''}${b.van}, khí huyết ${Math.round(b.hp * 100)}%, pháp lực ${Math.round(b.sp * 100)}%, đột phá ${b.bt >= 0 ? '+' : ''}${Math.round(b.bt * 1000) / 10}%. Ngưỡng tầng: ${THRESH.join(' · ')}.`,
              variant: 'muted', block: true,
            }));

            if (s.tram) {
              el.append(kit.text({ text: 'Sổ đã hóa tro. Không thành tiên phật, không thành ma, chỉ thành chính mình.', block: true }));
              return;
            }

            // Thanh toán đột phá
            if (s.settle === realm && realm > 0) {
              el.append(kit.section({ title: `Thanh toán khi lên ${REALMS[realm]}` }));
              if (s.nl - s.cd >= 20) {
                el.append(kit.text({ text: 'Nghiệp nặng hơn đức, thiên kiếp vừa qua chỉ là lời nhắc. Phán Quan chờ ngươi trả nợ.', block: true }));
                el.append(kit.button({ text: `Trả nghiệp bằng linh thạch (${3 * COST[realm]} linh thạch, Nghiệp Lực -15)`, kind: 'flat', block: true, disabled: stones < 3 * COST[realm], onClick: () => tt2.game.modAction(MOD_ID, 'thanh_toan', { mode: 'pay' }) }));
                el.append(kit.button({ text: `Cứng rắn chống thiên kiếp (${COST[realm]} linh thạch hộ thân, Nghiệp Lực -5)`, kind: 'flat', block: true, disabled: stones < COST[realm], onClick: () => tt2.game.modAction(MOD_ID, 'thanh_toan', { mode: 'endure' }) }));
              } else if (s.cd - s.nl >= 20) {
                el.append(kit.text({ text: 'Công đức hộ thân, đột phá thuận lợi. Nhưng kim quang càng sáng, gánh nặng thiên mệnh càng tìm đến tận cửa.', block: true }));
                el.append(kit.button({ text: `Nhận gánh nặng thiên mệnh (${2 * COST[realm]} linh thạch cứu người, Công Đức +8)`, kind: 'flat', block: true, disabled: stones < 2 * COST[realm], onClick: () => tt2.game.modAction(MOD_ID, 'thanh_toan', { mode: 'merit' }) }));
                el.append(kit.button({ text: 'Từ chối gánh nặng, chỉ tu thân mình (Công Đức -10)', kind: 'flat', block: true, onClick: () => tt2.game.modAction(MOD_ID, 'thanh_toan', { mode: 'decline' }) }));
              }
            }

            // Trang cốt truyện của cảnh giới hiện tại
            if (!(s.story & (1 << realm))) {
              const ev = STORY[realm];
              el.append(kit.section({ title: ev.title }));
              el.append(kit.text({ text: ev.text, block: true }));
              ev.choices.forEach((ch, i) => {
                if (ch.needFlag && num(run?.flags, `flag_${ch.needFlag}`, 0) !== 1) return;
                if (ch.tram && !((s.cd < 70 && s.nl < 70) || (Math.abs(s.cd - s.nl) < 15 && s.cd + s.nl >= 100))) return;
                const cost = ch.stones < 0 ? -ch.stones * COST[realm] : 0;
                const gain = ch.stones > 0 ? ch.stones * COST[realm] : 0;
                const suffix = `${cost ? ` (tốn ${cost} linh thạch)` : ''}${gain ? ` (nhận ${gain} linh thạch)` : ''}`;
                el.append(kit.button({
                  text: ch.text + suffix, kind: 'flat', block: true,
                  disabled: stones < cost,
                  onClick: () => { tt2.game.modAction(MOD_ID, 'viet_trang', { choice: i }); tt2.ui.toast(ch.ket); },
                }));
              });
            } else {
              el.append(kit.text({ text: `Trang ${REALMS[realm]} đã viết xong. Đột phá cảnh giới mới để mở trang tiếp theo.`, variant: 'muted', block: true }));
            }

            // Sự kiện nhân quả nhỏ
            const smallCount = s.smallRealm === realm ? s.smallCount : 0;
            const waitYears = 4 - (year - s.lastSmallYear);
            if (smallCount < 4 && waitYears <= 0) {
              const ev = SMALL[s.smallTotal % SMALL.length];
              el.append(kit.section({ title: `Nhân quả thường ngày — ${ev.title}` }));
              el.append(kit.text({ text: ev.text, block: true }));
              el.append(kit.button({ text: `${ev.good} (tốn ${COST[realm]} linh thạch, Công Đức +${4 + realm})`, kind: 'flat', block: true, disabled: stones < COST[realm], onClick: () => tt2.game.modAction(MOD_ID, 'nhan_qua_nho', { kind: 'good' }) }));
              el.append(kit.button({ text: `${ev.evil} (nhận ${2 * COST[realm]} linh thạch, Nghiệp Lực +${4 + realm})`, kind: 'flat', block: true, onClick: () => tt2.game.modAction(MOD_ID, 'nhan_qua_nho', { kind: 'evil' }) }));
              el.append(kit.button({ text: `${ev.avoid} (Nghiệp Lực +1)`, kind: 'flat', block: true, onClick: () => tt2.game.modAction(MOD_ID, 'nhan_qua_nho', { kind: 'avoid' }) }));
            } else if (smallCount >= 4) {
              el.append(kit.text({ text: 'Nhân quả thường ngày ở cảnh giới này đã ghi đủ. Lên cảnh giới mới, sổ lại mở thêm dòng.', variant: 'muted', block: true }));
            } else {
              el.append(kit.text({ text: `Nhân quả chưa đến lúc: khoảng ${waitYears} năm nữa sổ mới ghi thêm một việc thường ngày.`, variant: 'muted', block: true }));
            }
          } catch (e) {
            el.textContent = 'Nhân Quả Thiên Sổ đang chờ nhân vật của ngươi.';
          }
        };
        draw();
        try { return tt2.subscribe(draw); } catch (e) { return undefined; }
      };

      mod.ui.addPanel({ id: 'thien_so', title: 'Nhân Quả Thiên Sổ', mount });
      mod.ui.addSlot('characterTab', { id: 'thien_so', title: 'Thiên Sổ', mount });
      sync();
    },
  });
})();
