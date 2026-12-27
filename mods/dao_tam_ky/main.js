// Đạo Tâm Ký — sổ tay tu tiên QoL cho Vạn Kiếp Tu Tiên 0.3.5j.
// Chỉ đọc trạng thái game để nhắc việc; không hook, không content, không balance,
// không ghi state game. Dữ liệu riêng lưu localStorage theo từng kiếp.
const ID = 'dao_tam_ky';
const REALMS = ['Phàm Nhân', 'Luyện Khí', 'Trúc Cơ', 'Kết Đan', 'Nguyên Anh', 'Hóa Thần'];
const STAGES = ['Sơ kỳ', 'Trung kỳ', 'Hậu kỳ', 'Đại viên mãn'];
const LIFESPAN_FALLBACK = [80, 150, 300, 600, 1200, 2500];

const GOAL_TEMPLATES = [
  'Đột phá cảnh giới tiếp theo',
  'Tìm một viên đan đột phá',
  'Vào một tông môn',
  'Kết giao một đạo hữu đáng tin',
  'Tìm đạo lữ',
  'Học một công pháp hợp linh căn',
  'Luyện một pháp bảo bản mệnh',
  'Tích đủ linh thạch cho mười năm bế quan',
  'Khám phá một bí cảnh',
  'Săn một yêu thú cùng cảnh giới',
  'Học luyện đan',
  'Học trận pháp hoặc phù lục',
  'Trả một món nợ ân tình',
  'Báo một mối thù cũ',
  'Thu một đệ tử',
  'Lập một gia tộc hoặc thế lực riêng',
  'Tìm linh mạch để bế quan dài hạn',
  'Viết lại tâm nguyện cho kiếp sau',
];

const BREAKTHROUGH_CHECKLIST = [
  ['dan', 'Đan đột phá / vật phụ trợ đã sẵn trong túi'],
  ['ho_phap', 'Có hộ pháp hoặc nơi vắng người qua lại'],
  ['linh_khi', 'Nơi bế quan đủ linh khí'],
  ['tam_ma', 'Tâm ma đã lắng, đạo tâm vững'],
  ['tho', 'Thọ nguyên dự phòng nếu xung kích thất bại'],
  ['trang_bi', 'Trang bị và pháp bảo đã sửa soạn'],
  ['linh_thach', 'Linh thạch dự phòng cho phí tổn phát sinh'],
  ['duong_lui', 'Đã nghĩ đường lui nếu đột phá hỏng'],
];

const REALM_ADVICE = [
  'Phàm nhân chi thân, trước hết hãy sống sót và tìm đường nhập đạo: học chữ, kết giao, dành dụm linh thạch, đừng dây vào tu sĩ cao cảnh giới.',
  'Luyện Khí là lúc đặt nền: chọn công pháp hợp linh căn, đừng ham đan dược quá đà kẻo dược kháng, và nhớ ải đỉnh Luyện Khí cần chuẩn bị kỹ.',
  'Trúc Cơ đã thoát phàm thai: hãy vào tông môn hoặc tìm sư phụ, luyện một pháp bảo bản mệnh và bắt đầu tích lũy cho Kết Đan.',
  'Kết Đan là cột mốc thọ nguyên: phẩm kim đan quyết định đường dài, đừng xung kích khi tâm chưa vững; hãy lo đan dược và hộ pháp từ sớm.',
  'Nguyên Anh có thể nguyên anh xuất khiếu: giữ thân thể an toàn khi đi xa, kết giao thế lực, và bắt đầu nghĩ tới hóa thần chi lộ.',
  'Hóa Thần là đỉnh nhân giới: mỗi bước đi đều động tới thế cục. Hãy giữ đạo tâm, lo hậu sự cho tông môn/gia tộc và đừng coi thường thiên kiếp.',
];

function num(v, d = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
}
function fmt(n) {
  return Math.round(num(n)).toLocaleString('vi-VN');
}
function realmName(tt, cg, tieu) {
  try {
    const f = tt?.core?.['kernel/realms']?.tenCanhGioi;
    if (typeof f === 'function') {
      const s = f(cg, tieu);
      if (s) return s;
    }
  } catch (_) { /* fallback dưới */ }
  const base = REALMS[cg] ?? `Cảnh giới ${cg}`;
  return cg === 0 ? base : `${base} ${STAGES[tieu] ?? ''}`.trim();
}
function lifespanMax(tt, nv) {
  try {
    const f = tt?.core?.['character/character']?.thoNguyenToiDa;
    if (typeof f === 'function') {
      const v = num(f(nv), 0);
      if (v > 0) return v;
    }
  } catch (_) { /* fallback dưới */ }
  return (LIFESPAN_FALLBACK[nv.canhGioi] ?? 2500) + num(nv.thoNguyenThem);
}
function tuViNeed(tt, cg, tieu) {
  try {
    const f = tt?.core?.['kernel/realms']?.tuViCan;
    if (typeof f === 'function') {
      const v = num(f(cg, tieu), 0);
      if (v > 0) return v;
    }
  } catch (_) { /* không rõ trần tu vi */ }
  return 0;
}

function storageKey(run) {
  return `mod:${ID}:${run?.seed ?? 'khong-seed'}:${run?.kiep ?? 0}`;
}
function loadData(run) {
  try {
    const raw = localStorage.getItem(storageKey(run));
    const d = raw ? JSON.parse(raw) : null;
    if (d && typeof d === 'object') {
      return {
        goals: Array.isArray(d.goals) ? d.goals : [],
        journal: Array.isArray(d.journal) ? d.journal : [],
        checklist: d.checklist && typeof d.checklist === 'object' ? d.checklist : {},
        settings: { toast: d.settings?.toast !== false },
        alerted: d.alerted && typeof d.alerted === 'object' ? d.alerted : {},
      };
    }
  } catch (_) { /* localStorage hỏng thì bắt đầu lại */ }
  return { goals: [], journal: [], checklist: {}, settings: { toast: true }, alerted: {} };
}
function saveData(run, data) {
  try {
    localStorage.setItem(storageKey(run), JSON.stringify(data));
  } catch (_) { /* hết quota: bỏ qua, không làm sập panel */ }
}

function snapshot(tt) {
  const run = tt?.state?.()?.run ?? null;
  const nv = run?.nhanVat ?? null;
  if (!run || !nv) return null;
  const maxLife = lifespanMax(tt, nv);
  const age = num(nv.tuoi);
  const lifeLeft = Math.max(0, maxLife - age);
  const need = tuViNeed(tt, num(nv.canhGioi), num(nv.tieuCanhGioi));
  return {
    run, nv, maxLife, age, lifeLeft,
    lifeRatio: maxLife > 0 ? lifeLeft / maxLife : 1,
    tuVi: num(nv.tuVi), need,
    realm: num(nv.canhGioi), stage: num(nv.tieuCanhGioi),
  };
}

function adviceList(s) {
  const out = [];
  const nv = s.nv;
  if (s.lifeRatio <= 0.05) out.push({ tone: 'red', text: `Thọ nguyên chỉ còn khoảng ${fmt(s.lifeLeft)} năm. Hãy lo đan tăng thọ, đột phá ngay nếu đủ điều kiện, hoặc chuẩn bị hậu sự và luân hồi.` });
  else if (s.lifeRatio <= 0.15) out.push({ tone: 'gold', text: `Thọ nguyên còn khoảng ${fmt(s.lifeLeft)} năm, đã vào vùng phải tính toán. Đừng bế quan dài vô định; hãy chốt kế hoạch đột phá hoặc tăng thọ.` });
  if (nv.pendingEnlightenment) out.push({ tone: 'gold', text: 'Đạo chướng vừa phá, đang chờ chọn ngộ. Hãy chọn ngộ hợp đường tu của mình trước khi đi tiếp.' });
  else if (nv.obstacle) out.push({ tone: 'gold', text: 'Đang mang đạo chướng trong lòng. Đi lại, gặp người, gặp việc hợp chướng mới phá được; bế quan một chỗ khó qua ải này.' });
  if (s.need > 0 && s.tuVi >= s.need) out.push({ tone: 'green', text: 'Tu vi đã đầy tiểu cảnh giới. Đây là lúc cân nhắc xung kích, nhưng hãy mở tab Chuẩn bị đột phá kiểm tra một lượt trước.' });
  else if (s.need > 0 && s.tuVi / s.need >= 0.8) out.push({ tone: 'plain', text: `Tu vi đã đạt ${Math.round((s.tuVi / s.need) * 100)}% tiểu cảnh giới. Sắp tới ngưỡng, nên chuẩn bị đan dược và nơi bế quan từ bây giờ.` });
  if (num(nv.thuongThe) > 0) out.push({ tone: 'red', text: 'Thân thể đang mang thương thế. Dưỡng thương trước khi đánh nhau hoặc xung kích, kẻo thương càng thêm thương.' });
  if (nv.lichLuyen !== undefined && num(nv.lichLuyen) <= 0) out.push({ tone: 'gold', text: 'Lịch luyện đã cạn, tu luyện dễ ngưng trệ. Hãy ra ngoài lịch luyện, gặp cơ duyên và người mới.' });
  if (num(nv.linhThach) < 50 && s.realm >= 1) out.push({ tone: 'plain', text: 'Linh thạch trong túi đã mỏng. Nhận nhiệm vụ, bán vật liệu thừa hoặc vào phường thị một chuyến trước khi bế quan dài.' });
  out.push({ tone: 'plain', text: REALM_ADVICE[Math.min(s.realm, REALM_ADVICE.length - 1)] });
  return out;
}

function el(tag, text, style) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (style) e.setAttribute('style', style);
  return e;
}
const BOX = 'border:1px solid var(--vien-trong,#ccc);border-radius:8px;padding:10px 12px;margin:8px 0;background:var(--nen-hud,transparent)';
const MUTED = 'color:var(--muc-nhat,#666);font-size:calc(12px * var(--co-chu,1))';

function mountPanel(host, tt) {
  const kit = tt.ui.kit;
  let tab = 'tong_quan';
  let unsub = null;

  function render() {
    host.innerHTML = '';
    const s = snapshot(tt);
    if (!s) {
      host.append(kit.empty({ text: 'Chưa vào kiếp nào. Hãy bắt đầu một kiếp rồi mở lại Đạo Tâm Ký.' }));
      return;
    }
    const data = loadData(s.run);
    const save = () => saveData(s.run, data);

    host.append(kit.text({ text: 'Đạo Tâm Ký', variant: 'title', block: true }));
    host.append(el('div', `${s.nv.ten ?? 'Vô danh'} · ${realmName(tt, s.realm, s.stage)} · Kiếp ${s.run.kiep ?? '?'} · Năm ${fmt(s.run.nam)}`, MUTED));

    const tabs = kit.tabs({
      value: tab,
      tabs: [
        { id: 'tong_quan', title: 'Tổng quan', mount: (h) => renderOverview(h, s, data, save) },
        { id: 'muc_tieu', title: 'Mục tiêu', mount: (h) => renderGoals(h, s, data, save, render) },
        { id: 'dot_pha', title: 'Chuẩn bị đột phá', mount: (h) => renderChecklist(h, s, data, save) },
        { id: 'nhat_ky', title: 'Nhật ký', mount: (h) => renderJournal(h, s, data, save, render) },
      ],
      onChange: (id) => { tab = id; },
    });
    host.append(tabs);

    host.append(kit.toggle({
      label: 'Nhắc bằng thông báo khi thọ nguyên nguy hiểm / lên cảnh giới',
      checked: data.settings.toast,
      onChange: (on) => { data.settings.toast = !!on; save(); },
    }));
  }

  function renderOverview(h, s, data, save) {
    const kit2 = tt.ui.kit;
    h.append(kit2.section({ title: 'Thọ nguyên' }));
    h.append(kit2.progress({
      value: Math.max(0, s.maxLife - s.lifeLeft), max: Math.max(1, s.maxLife),
      label: `Tuổi ${fmt(s.age)} / thọ nguyên ${fmt(s.maxLife)} — còn khoảng ${fmt(s.lifeLeft)} năm`,
      showValue: false, tone: s.lifeRatio <= 0.15 ? 'red' : s.lifeRatio <= 0.35 ? 'gold' : 'green',
    }));
    h.append(kit2.section({ title: 'Tu vi' }));
    if (s.need > 0) {
      h.append(kit2.progress({
        value: Math.min(s.tuVi, s.need), max: s.need,
        label: `Tu vi ${fmt(s.tuVi)} / ${fmt(s.need)} của tiểu cảnh giới hiện tại`,
        showValue: true, tone: 'gold',
      }));
    } else {
      h.append(el('div', `Tu vi hiện tại: ${fmt(s.tuVi)}`, MUTED));
    }
    const rows = [
      ['Linh thạch', fmt(s.nv.linhThach)],
      ['Cống hiến tông môn', fmt(s.nv.congHien)],
      ['Thương thế', num(s.nv.thuongThe) > 0 ? 'Đang mang thương' : 'Không'],
      ['Vị trí', String(s.run.viTri ?? '—')],
      ['Mục tiêu chưa xong', String(data.goals.filter((g) => !g.done).length)],
    ];
    for (const [k, v] of rows) h.append(kit2.row({ label: k, value: v }));

    h.append(kit2.section({ title: 'Lời nhắc đạo tâm' }));
    for (const a of adviceList(s)) {
      const box = el('div', null, BOX);
      box.append(kit2.text({ text: a.text, tone: a.tone === 'plain' ? 'plain' : a.tone, block: true }));
      h.append(box);
    }
    void save;
  }

  function renderGoals(h, s, data, save, rerender) {
    const kit2 = tt.ui.kit;
    h.append(kit2.section({ title: 'Tâm nguyện kiếp này' }));
    if (!data.goals.length) h.append(kit2.empty({ text: 'Chưa đặt mục tiêu nào. Chọn một tâm nguyện bên dưới hoặc tự viết.' }));
    data.goals.forEach((g, i) => {
      const box = el('div', null, BOX);
      box.append(kit2.checkbox({
        label: g.text, checked: !!g.done,
        hint: g.done ? 'Đã viên mãn' : `Đặt năm ${fmt(g.year)}`,
        onChange: (on) => { g.done = !!on; save(); rerender(); },
      }));
      box.append(kit2.button({
        text: 'Xóa', kind: 'ghost', size: 'sm',
        onClick: () => { data.goals.splice(i, 1); save(); rerender(); },
      }));
      h.append(box);
    });

    let draft = '';
    h.append(kit2.input({
      placeholder: 'Tự viết một mục tiêu…', maxLength: 120,
      onChange: (v) => { draft = String(v ?? ''); },
      onEnter: (v) => addGoal(String(v ?? draft)),
    }));
    h.append(kit2.button({
      text: 'Thêm mục tiêu tự viết', kind: 'primary',
      onClick: () => addGoal(draft),
    }));
    function addGoal(text) {
      const t = text.trim();
      if (!t) return;
      data.goals.push({ text: t.slice(0, 120), done: false, year: num(s.run.nam) });
      save(); rerender();
    }

    h.append(kit2.section({ title: 'Tâm nguyện mẫu' }));
    for (const t of GOAL_TEMPLATES) {
      if (data.goals.some((g) => g.text === t)) continue;
      h.append(kit2.button({
        text: `+ ${t}`, kind: 'flat', size: 'sm', block: true,
        onClick: () => addGoal(t),
      }));
    }
  }

  function renderChecklist(h, s, data, save) {
    const kit2 = tt.ui.kit;
    h.append(kit2.section({ title: 'Trước khi xung kích' }));
    h.append(el('div', 'Tích đủ tám mục này rồi hãy bế quan xung kích. Danh sách lưu riêng cho kiếp hiện tại.', MUTED));
    let done = 0;
    for (const [key, label] of BREAKTHROUGH_CHECKLIST) {
      if (data.checklist[key]) done += 1;
      h.append(kit2.checkbox({
        label, checked: !!data.checklist[key],
        onChange: (on) => { data.checklist[key] = !!on; save(); render(); },
      }));
    }
    h.append(kit2.progress({ value: done, max: BREAKTHROUGH_CHECKLIST.length, label: `Đã chuẩn bị ${done}/${BREAKTHROUGH_CHECKLIST.length}`, showValue: true, tone: done === BREAKTHROUGH_CHECKLIST.length ? 'green' : 'gold' }));
    if (done === BREAKTHROUGH_CHECKLIST.length) {
      h.append(kit2.text({ text: 'Vạn sự sẵn sàng. Đạo tâm vững, cứ xung kích.', tone: 'green', block: true }));
    }
    h.append(kit2.button({
      text: 'Đặt lại danh sách', kind: 'ghost', size: 'sm',
      onClick: () => { data.checklist = {}; save(); render(); },
    }));
    void s;
  }

  function renderJournal(h, s, data, save, rerender) {
    const kit2 = tt.ui.kit;
    h.append(kit2.section({ title: 'Nhật ký đạo tâm' }));
    let draft = '';
    h.append(kit2.textarea({
      placeholder: 'Hôm nay đạo tâm thế nào? Gặp ai, ngộ ra điều gì…', rows: 3, maxLength: 500,
      onChange: (v) => { draft = String(v ?? ''); },
    }));
    h.append(kit2.button({
      text: 'Ghi vào sổ', kind: 'primary',
      onClick: () => {
        const t = draft.trim();
        if (!t) return;
        data.journal.unshift({ text: t.slice(0, 500), year: num(s.run.nam), realm: realmName(tt, s.realm, s.stage) });
        data.journal = data.journal.slice(0, 200);
        save(); rerender();
      },
    }));
    if (!data.journal.length) h.append(kit2.empty({ text: 'Sổ còn trắng. Kiếp này chưa ghi dòng nào.' }));
    data.journal.forEach((j, i) => {
      const box = el('div', null, BOX);
      box.append(el('div', `Năm ${fmt(j.year)} · ${j.realm ?? ''}`, MUTED));
      box.append(kit2.text({ text: j.text, block: true }));
      box.append(kit2.button({
        text: 'Xóa dòng này', kind: 'ghost', size: 'sm',
        onClick: () => { data.journal.splice(i, 1); save(); rerender(); },
      }));
      h.append(box);
    });
  }

  render();
  unsub = tt.subscribe(() => render());
  return () => { if (unsub) unsub(); };
}

(window.tuTienMods ??= []).push({
  id: ID,
  name: 'Đạo Tâm Ký',
  version: '1.0.0',
  author: 'emyeu',
  apiVersion: 1,

  ready(tt, mod) {
    mod.ui.addPanel({ id: 'dao_tam_ky', title: 'Đạo Tâm Ký', mount: (host) => mountPanel(host, tt) });

    const dock = mod.ui.addDock({
      id: 'dao_tam_ky_dock', title: 'Đạo Tâm',
      mount(el2) {
        const draw = () => {
          const s = snapshot(tt);
          el2.textContent = s ? `Thọ còn ~${fmt(s.lifeLeft)} năm` : 'Chưa vào kiếp';
        };
        draw();
        return tt.subscribe(draw);
      },
    });
    tt.subscribe(() => {
      const s = snapshot(tt);
      try { dock.setValue(s ? `~${fmt(s.lifeLeft)} năm` : ''); } catch (_) { /* dock chưa sẵn */ }
    });

    mod.ui.addSlot('characterStats', {
      id: 'dao_tam_ky_stats',
      mount(el2) {
        const draw = () => {
          const s = snapshot(tt);
          if (!s) { el2.textContent = ''; return; }
          el2.textContent = s.lifeRatio <= 0.15
            ? `Đạo Tâm Ký: thọ nguyên còn khoảng ${fmt(s.lifeLeft)} năm — hãy lo đột phá hoặc tăng thọ.`
            : `Đạo Tâm Ký: thọ nguyên còn khoảng ${fmt(s.lifeLeft)} năm.`;
        };
        draw();
        return tt.subscribe(draw);
      },
    });

    // Toast nhắc mốc quan trọng, chống nhắc lặp theo từng kiếp.
    let prevRealm = null;
    tt.subscribe(() => {
      const s = snapshot(tt);
      if (!s) return;
      const data = loadData(s.run);
      if (!data.settings.toast) { prevRealm = s.realm; return; }
      let changed = false;
      if (prevRealm !== null && s.realm > prevRealm) {
        tt.ui.toast(`Đạo Tâm Ký: chúc mừng đột phá ${realmName(tt, s.realm, s.stage)}. Hãy ghi một dòng vào nhật ký.`);
      }
      prevRealm = s.realm;
      const marks = [[0.05, 'm5'], [0.15, 'm15']];
      for (const [ratio, key] of marks) {
        if (s.lifeRatio <= ratio && !data.alerted[key]) {
          data.alerted[key] = true; changed = true;
          tt.ui.toast(`Đạo Tâm Ký: thọ nguyên còn khoảng ${fmt(s.lifeLeft)} năm. Đừng để đạo tâm lỡ nhịp.`);
        }
        if (s.lifeRatio > ratio + 0.05 && data.alerted[key]) { delete data.alerted[key]; changed = true; }
      }
      if (changed) saveData(s.run, data);
    });
  },
});
