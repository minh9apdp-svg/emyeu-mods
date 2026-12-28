// Emyeu Hub — cài / cập nhật các mod của emyeu từ một repo GitHub công khai.
// Cơ chế học từ Vạn Kiếp Hub của Kdarknessk (cảm ơn ý tưởng): đọc manifest.json trên
// GitHub, so phiên bản, tải từng file rời của mod, kiểm SHA-256 từng file, ghi gói vào kho mod của game
// (IndexedDB "tu-tien-mods", store "mods") đúng như khi người chơi tự bấm "Cài mod",
// rồi báo service worker và tải lại trang. Hub không tự cài ngầm: chỉ báo, bạn bấm mới cài.
(() => {
  'use strict';

  // ══ CẤU HÌNH NGUỒN ══ Repo GitHub công khai chứa manifest.json ở thư mục gốc
  // và mỗi mod là một thư mục file rời trong mods/<id>/ (không dùng zip).
  // Người chơi cũng đổi được nguồn ngay trong panel (lưu ở trình duyệt của họ).
  const GITHUB_OWNER = 'minh9apdp-svg';
  const GITHUB_REPO = 'emyeu-mods';
  const GITHUB_BRANCH = 'main';

  const HUB_ID = 'emyeu_hub';
  const HUB_VERSION = '1.0.8';
  const DB_NAME = 'tu-tien-mods';
  const STORE = 'mods';
  const LS_SRC = 'emyeu_hub:source';
  const LS_SEEN = 'emyeu_hub:seen-versions';
  const LS_GAME_SETTINGS = 'tu-tien:mods';

  // ── nguồn tải ──────────────────────────────────────────────────────────────
  function source() {
    try {
      const saved = JSON.parse(localStorage.getItem(LS_SRC) || 'null');
      if (saved && saved.owner && saved.repo) return saved;
    } catch (e) { /* dùng mặc định */ }
    return { owner: GITHUB_OWNER, repo: GITHUB_REPO, branch: GITHUB_BRANCH };
  }
  const isConfigured = () => { const s = source(); return !!(s.owner && s.repo); };
  function fileUrl(path) {
    const s = source();
    const clean = path.split('/').map(encodeURIComponent).join('/');
    return 'https://raw.githubusercontent.com/' + s.owner + '/' + s.repo + '/' + (s.branch || 'main') + '/' + clean;
  }
  async function download(path, attempt) {
    // Ba nguồn luân phiên: GitHub API, raw, jsDelivr. Nguồn nào cũng có lúc
    // giữ bản cũ vài phút (CDN) hoặc chạm giới hạn (API), nên khi mã kiểm
    // không khớp hub tự tải lại từ nguồn khác.
    const src = source();
    const clean = path.split('/').map(encodeURIComponent).join('/');
    const urls = [
      'https://api.github.com/repos/' + src.owner + '/' + src.repo + '/contents/' + clean
        + '?ref=' + encodeURIComponent(src.branch || 'main') + '&t=' + Date.now(),
      fileUrl(path) + '?t=' + Date.now(),
      'https://cdn.jsdelivr.net/gh/' + src.owner + '/' + src.repo + '@' + (src.branch || 'main')
        + '/' + clean + '?t=' + Date.now(),
    ];
    const start = attempt || 0;
    let lastErr = null;
    for (let i = 0; i < urls.length; i++) {
      const url = urls[(start + i) % urls.length];
      try {
        const headers = url.includes('api.github.com') ? { Accept: 'application/vnd.github.raw+json' } : {};
        const res = await fetch(url, { cache: 'no-store', headers });
        if (res.ok) return new Uint8Array(await res.arrayBuffer());
        lastErr = new Error('HTTP ' + res.status);
      } catch (e) { lastErr = e; }
    }
    throw new Error('Không tải được ' + path + ' (' + (lastErr ? lastErr.message : 'mạng') + ').');
  }
  async function loadManifest() {
    if (!isConfigured()) throw new Error('Chưa cấu hình nguồn GitHub. Điền owner/repo ở mục Nguồn bên dưới.');
    const bytes = await download('manifest.json');
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || !Array.isArray(data.mods)) throw new Error('manifest.json sai định dạng (thiếu mảng mods).');
    return data;
  }

  // ── phiên bản ──────────────────────────────────────────────────────────────
  function compareVersion(a, b) {
    const pa = String(a || '0').split(/[.\-_]/), pb = String(b || '0').split(/[.\-_]/);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const d = (parseInt(pa[i], 10) || 0) - (parseInt(pb[i], 10) || 0);
      if (d !== 0) return d > 0 ? 1 : -1;
    }
    return 0;
  }

  // ── file rời + kiểm mã ────────────────────────────────────────────────────
  // Mỗi mod trên repo là thư mục file rời; file nhị phân (ảnh) lưu dạng text
  // base64 với đuôi .b64, manifest ghi encoding:'base64' và sha256 của byte gốc.
  function decodeBase64(text) {
    const bin = atob(text.replace(/\s+/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  async function sha256Hex(bytes) {
    if (!window.crypto || !crypto.subtle) return '';
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  // ── kho mod của game (IndexedDB) ───────────────────────────────────────────
  function openDb() {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Kho mod của game không trả lời.')), 5000);
      const req = indexedDB.open(DB_NAME);
      req.onsuccess = () => {
        clearTimeout(timer);
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) { db.close(); reject(new Error('Chưa thấy kho mod của game (bản game lạ?).')); }
        else resolve(db);
      };
      req.onerror = () => { clearTimeout(timer); reject(req.error); };
      req.onupgradeneeded = () => { /* để game tự tạo kho, hub không tạo thay */ };
    });
  }
  async function listInstalled() {
    const db = await openDb();
    try {
      return await new Promise((resolve, reject) => {
        const req = db.transaction(STORE).objectStore(STORE).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    } finally { db.close(); }
  }
  async function writeStore(action) {
    const db = await openDb();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        action(tx.objectStore(STORE));
        tx.oncomplete = () => resolve();
        tx.onerror = tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  }
  // Cài đặt bật/tắt + thứ tự mod game giữ ở localStorage "tu-tien:mods".
  function gameSettings(mutator) {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(LS_GAME_SETTINGS) || 'null'); } catch (e) { s = null; }
    s = {
      order: Array.isArray(s && s.order) ? s.order : [],
      enabled: (s && s.enabled) || {},
      options: (s && s.options) || {},
    };
    if (mutator) { mutator(s); localStorage.setItem(LS_GAME_SETTINGS, JSON.stringify(s)); }
    return s;
  }
  function notifyServiceWorker(id) {
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: 'mod-changed', id });
      }
    } catch (e) { /* không sao, tải lại trang vẫn áp dụng */ }
  }

  // ── cài / gỡ ───────────────────────────────────────────────────────────────
  function yamlField(text, field) {
    const m = text.match(new RegExp('^' + field + ':\\s*(.+)$', 'm'));
    return m ? m[1].trim().replace(/^["']|["']$/g, '') : '';
  }
  async function checkSha(entry, label, bytes, expected) {
    if (!expected) return;
    const actual = await sha256Hex(bytes);
    if (actual && actual !== String(expected).toLowerCase()) {
      throw new Error(entry.name + ': ' + label + ' không khớp mã kiểm SHA-256. Đợi vài phút rồi thử lại.');
    }
  }
  // File lớn trên repo được chia khúc: manifest ghi parts:[{path,sha256},...]
  // theo thứ tự; hub tải đủ khúc, kiểm mã từng khúc, ghép lại rồi kiểm mã
  // SHA-256 của file hoàn chỉnh (item.sha256) trước khi ghi vào kho mod.
  async function downloadFile(entry, item, progress) {
    if (Array.isArray(item.parts) && item.parts.length) {
      const chunks = [];
      let total = 0;
      for (let i = 0; i < item.parts.length; i++) {
        if (progress) progress('Đang tải ' + entry.name + ' — ' + item.pack + ' khúc ' + (i + 1) + '/' + item.parts.length + '…');
        const chunk = await download(item.parts[i].path);
        await checkSha(entry, item.pack + ' khúc ' + (i + 1), chunk, item.parts[i].sha256);
        chunks.push(chunk); total += chunk.length;
      }
      const bytes = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
      await checkSha(entry, item.pack, bytes, item.sha256);
      return bytes;
    }
    for (let attempt = 0; attempt < 3; attempt++) {
      let bytes = await download(item.path, attempt);
      if (item.encoding === 'base64') bytes = decodeBase64(new TextDecoder().decode(bytes));
      try { await checkSha(entry, item.pack, bytes, item.sha256); return bytes; }
      catch (e) { if (attempt === 2) throw e; }
    }
  }
  async function install(entry, progress) {
    if (!Array.isArray(entry.files) || !entry.files.length) {
      throw new Error(entry.name + ': manifest thiếu danh sách files.');
    }
    const files = new Map();
    for (const item of entry.files) {
      files.set(item.pack, await downloadFile(entry, item, progress));
    }
    const yamlBytes = files.get('mod.yaml') || files.get('mod.yml');
    if (!yamlBytes) throw new Error(entry.name + ': gói không có mod.yaml.');
    const yaml = new TextDecoder().decode(yamlBytes);
    const id = yamlField(yaml, 'id');
    if (!/^[a-z0-9_]{1,40}$/.test(id)) throw new Error(entry.name + ': id trong mod.yaml không hợp lệ.');
    if (id !== entry.id) throw new Error(entry.name + ': id trong gói (' + id + ') khác manifest (' + entry.id + ').');
    const version = yamlField(yaml, 'version') || entry.version;
    const name = yamlField(yaml, 'name') || entry.name;
    const previous = (await listInstalled()).find((r) => r.id === id);
    const now = Date.now();
    const src = source();
    const url = 'https://github.com/' + src.owner + '/' + src.repo + '/tree/' + (src.branch || 'main') + '/mods/' + id;
    const record = {
      id, name, version,
      source: 'url',
      url,
      label: url,
      files: Object.fromEntries([...files].map(([path, data]) => [path, data.slice().buffer])),
      addedAt: previous ? previous.addedAt : now,
      updatedAt: now,
    };
    await writeStore((store) => store.put(record));
    gameSettings((s) => {
      if (!previous) s.enabled[id] = true;
      if (!s.order.includes(id)) s.order.push(id);
    });
    notifyServiceWorker(id);
    return { version, fresh: !previous };
  }
  async function uninstall(id) {
    await writeStore((store) => store.delete(id));
    gameSettings((s) => {
      delete s.enabled[id];
      delete s.options[id];
      s.order = s.order.filter((x) => x !== id);
    });
    notifyServiceWorker(id);
  }

  // ── trạng thái ─────────────────────────────────────────────────────────────
  const state = { manifest: null, installed: {}, error: '', busy: '', changed: false, picked: new Set(), expanded: new Set(), log: [] };
  let redrawPanel = () => {};
  const entries = () => (state.manifest ? [state.manifest.hub, ...state.manifest.mods].filter(Boolean) : []);
  function statusOf(entry) {
    const rec = state.installed[entry.id];
    if (!rec) return { kind: 'new', text: 'Chưa cài' };
    if (compareVersion(entry.version, rec.version) > 0) return { kind: 'up', text: 'Có bản mới ' + rec.version + ' → ' + entry.version };
    return { kind: 'ok', text: 'Đã cài ' + rec.version };
  }
  const pendingUpdates = () => entries().filter((e) => state.installed[e.id] && statusOf(e).kind === 'up');
  async function refresh(checkOnline) {
    try {
      const records = await listInstalled();
      state.installed = Object.fromEntries(records.map((r) => [r.id, r]));
    } catch (e) { state.error = 'Không đọc được kho mod: ' + e.message; }
    if (checkOnline) {
      try { state.manifest = await loadManifest(); state.error = ''; }
      catch (e) { state.error = e.message; }
    }
  }

  // ── giao diện ──────────────────────────────────────────────────────────────
  const CSS = `
.eh{font:14px/1.45 system-ui,sans-serif;color:#fef3c7;position:relative;overflow:hidden;box-sizing:border-box;max-width:100%;padding:16px 12px 12px;border:2px solid #d4af37;border-radius:14px;background:radial-gradient(ellipse 90px 26px at 12% 6%,rgba(254,243,199,.10) 0 55%,transparent 70%),radial-gradient(ellipse 120px 30px at 86% 14%,rgba(254,243,199,.08) 0 55%,transparent 70%),radial-gradient(ellipse 100px 28px at 70% 92%,rgba(212,175,55,.10) 0 55%,transparent 70%),radial-gradient(ellipse 80px 24px at 8% 84%,rgba(254,243,199,.07) 0 55%,transparent 70%),linear-gradient(160deg,#0d3b2e,#14532d);box-shadow:inset 0 0 0 1px rgba(212,175,55,.35),inset 0 0 34px rgba(0,0,0,.45)}
.eh::before{content:"";position:absolute;top:0;left:0;right:0;height:9px;background:repeating-linear-gradient(90deg,#d4af37 0 9px,transparent 9px 13px,rgba(212,175,55,.55) 13px 22px,transparent 22px 26px),repeating-linear-gradient(90deg,transparent 0 4px,rgba(212,175,55,.8) 4px 6px,transparent 6px 17px,rgba(212,175,55,.8) 17px 19px,transparent 19px 26px);opacity:.9}
.eh h3{margin:.25em 0 .45em;font-size:17px;text-align:center;color:#f5d76e;letter-spacing:.06em}
.eh h3::before{content:"¾6 ¨0¨0 ";color:#d4af37;font-size:13px;vertical-align:2px}
.eh h3::after{content:" ¨0¨0 ¾6";color:#d4af37;font-size:13px;vertical-align:2px}
.eh .bar{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.eh button{font:inherit;padding:5px 11px;border-radius:8px;border:1px solid rgba(212,175,55,.75);background:rgba(13,59,46,.55);color:#fef3c7;cursor:pointer}
.eh button:hover:not(:disabled){border-color:#d4af37;background:rgba(212,175,55,.18)}
.eh button.main{background:linear-gradient(180deg,#e8c766,#d4af37);border-color:#d4af37;color:#0d3b2e;font-weight:700}
.eh button.main:hover:not(:disabled){background:linear-gradient(180deg,#f5d76e,#e0bc4a)}
.eh button:disabled{opacity:.45;cursor:default}
.eh .card{position:relative;border:1px solid rgba(212,175,55,.45);border-radius:10px;padding:9px 11px;margin:7px 0;background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 1px rgba(254,243,199,.05)}
.eh .card:hover{border-color:rgba(212,175,55,.9)}
.eh .card::before{content:"¾6";position:absolute;top:2px;right:7px;color:#d4af37;opacity:.55;font-size:11px;pointer-events:none}
.eh .card::after{content:"¾6";position:absolute;bottom:2px;left:7px;color:#d4af37;opacity:.4;font-size:11px;pointer-events:none}
.eh .head{display:flex;gap:8px;align-items:flex-start}
.eh .name{font-weight:700;color:#fff7dd}
.eh .ver{display:inline-block;font-size:12px;font-weight:700;padding:0 7px;border-radius:9px;background:#d4af37;color:#0d3b2e;margin-left:2px}
.eh .tag{display:inline-block;font-size:12px;font-weight:600;padding:0 8px;border-radius:10px;border:1px solid currentColor;margin-left:4px}
.eh .new{background:#b45309;border-color:#f59e0b;color:#fff7dd}
.eh .up{background:#b91c1c;border-color:#f87171;color:#fff7dd}
.eh .ok{background:#0f766e;border-color:#2dd4bf;color:#ecfdf5}
.eh .rules{background:rgba(212,175,55,.22);border-color:#d4af37;color:#f5d76e}
.eh .desc{font-size:13px;opacity:.92;margin:3px 0;overflow-wrap:anywhere}
.eh .credit{font-size:12px;line-height:1.4;opacity:.75;margin:2px 0;overflow-wrap:anywhere}
.eh .changes{font-size:13px;margin:4px 0 0 4px}
.eh .changes b{display:block;margin-top:4px;color:#f5d76e}
.eh .changes ul{margin:2px 0 4px 18px;padding:0}
.eh .error{color:#fca5a5;margin:6px 0}
.eh .note{margin:6px 0;padding:7px 9px;border-radius:8px;border:1px solid rgba(212,175,55,.5);background:rgba(212,175,55,.14)}
.eh input[type=text]{font:inherit;padding:4px 6px;box-sizing:border-box;background:rgba(6,32,24,.75);color:#fef3c7;border:1px solid rgba(212,175,55,.6);border-radius:6px}
.eh input[type=checkbox]{accent-color:#d4af37;width:16px;height:16px;flex:none;margin-top:2px}
`;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function mountPanel(el, tt) {
    const style = document.createElement('style'); style.textContent = CSS;
    const root = document.createElement('div'); root.className = 'eh';
    el.appendChild(style); el.appendChild(root);

    const draw = () => {
      const list = entries();
      const updates = pendingUpdates();
      const src = source();
      let html = '<h3>Emyeu Hub <span style="font-weight:400;opacity:.7">' + HUB_VERSION + '</span></h3>'
        + '<div class="desc">Tick mod muốn dùng rồi bấm <b>Cài / cập nhật</b>, xong tải lại trang. '
        + 'Mỗi mod hiện riêng trong Cấu hình → Mods. Mod gắn nhãn <span class="tag rules">Đổi luật</span> khóa Tỉ thí khi đang bật.</div>';
      if (state.error) html += '<div class="error">' + esc(state.error) + '</div>';
      if (state.busy) html += '<div class="note">' + esc(state.busy) + '</div>';
      if (state.log.length) html += '<div class="note">' + state.log.map(esc).join('<br>') + '</div>';
      if (state.changed) html += '<div class="note"><b>Đã thay đổi mod.</b> Tải lại trang để áp dụng. <button class="main" id="eh-reload">Tải lại ngay</button></div>';
      html += '<div class="bar">'
        + '<button class="main" id="eh-install" ' + (state.busy || !state.picked.size ? 'disabled' : '') + '>Cài / cập nhật mục đã chọn (' + state.picked.size + ')</button>'
        + '<button id="eh-update-all" ' + (state.busy || !updates.length ? 'disabled' : '') + '>Cập nhật tất cả (' + updates.length + ')</button>'
        + '<button id="eh-check" ' + (state.busy ? 'disabled' : '') + '>Kiểm lại</button></div>';
      if (!state.manifest && !state.error) html += '<div class="desc">Đang đọc danh sách mod từ GitHub…</div>';
      for (const entry of list) {
        const status = statusOf(entry);
        const isHub = entry.id === HUB_ID;
        const checkbox = status.kind !== 'ok'
          ? '<input type="checkbox" data-pick="' + esc(entry.id) + '"' + (state.picked.has(entry.id) ? ' checked' : '') + ' aria-label="Chọn ' + esc(entry.name) + '">'
          : '<span style="width:13px;display:inline-block"></span>';
        const changes = entry.changes || [];
        html += '<div class="card"><div class="head">' + checkbox + '<div style="flex:1">'
          + '<span class="name">' + esc(entry.name) + '</span> <span class="ver">' + esc(entry.version) + '</span>'
          + '<span class="tag ' + status.kind + '">' + esc(status.text) + '</span>'
          + (entry.rules ? '<span class="tag rules">Đổi luật</span>' : '')
          + (isHub ? '<span class="tag">Hub</span>' : '')
          + (entry.desc ? '<div class="desc">' + esc(entry.desc) + '</div>' : '')
          + (entry.credit ? '<div class="credit">' + esc(entry.credit) + '</div>' : '')
          + '<div class="bar">'
          + (changes.length ? '<button data-changes="' + esc(entry.id) + '">' + (state.expanded.has(entry.id) ? 'Ẩn' : 'Xem') + ' nội dung cập nhật</button>' : '')
          + (state.installed[entry.id] && !isHub ? '<button data-remove="' + esc(entry.id) + '"' + (state.busy ? ' disabled' : '') + '>Gỡ</button>' : '')
          + '</div>'
          + (state.expanded.has(entry.id)
            ? '<div class="changes">' + changes.map((c) => '<b>' + esc(c.v) + (c.d ? ' · ' + esc(c.d) : '') + '</b><ul>' + (Array.isArray(c.notes) ? c.notes : [c.notes].filter(Boolean)).map((n) => '<li>' + esc(n) + '</li>').join('') + '</ul>').join('') + '</div>'
            : '')
          + '</div></div></div>';
      }
      if (state.manifest && state.manifest.updated) {
        html += '<div class="desc">Danh sách cập nhật ngày ' + esc(state.manifest.updated) + '. Nguồn: github.com/' + esc(src.owner) + '/' + esc(src.repo) + '</div>';
      }
      html += '<div class="card"><div class="name">Nguồn GitHub</div>'
        + '<div class="desc">Repo công khai chứa manifest.json và mỗi mod trong mods/&lt;id&gt;/. Đổi nguồn chỉ lưu ở trình duyệt này.</div>'
        + '<div class="bar"><input type="text" id="eh-owner" placeholder="owner" value="' + esc(src.owner) + '" style="flex:1;min-width:90px">'
        + '<input type="text" id="eh-repo" placeholder="repo" value="' + esc(src.repo) + '" style="flex:1;min-width:90px">'
        + '<input type="text" id="eh-branch" placeholder="main" value="' + esc(src.branch || 'main') + '" style="width:80px">'
        + '<button id="eh-save-src">Lưu nguồn</button></div></div>';
      root.innerHTML = html;

      const q = (sel) => root.querySelector(sel);
      root.querySelectorAll('[data-pick]').forEach((box) => {
        box.onchange = () => { box.checked ? state.picked.add(box.dataset.pick) : state.picked.delete(box.dataset.pick); draw(); };
      });
      root.querySelectorAll('[data-changes]').forEach((btn) => {
        btn.onclick = () => { const id = btn.dataset.changes; state.expanded.has(id) ? state.expanded.delete(id) : state.expanded.add(id); draw(); };
      });
      root.querySelectorAll('[data-remove]').forEach((btn) => {
        btn.onclick = async () => {
          const id = btn.dataset.remove;
          const entry = list.find((x) => x.id === id);
          const label = entry ? entry.name : id;
          const ok = tt && tt.ui && tt.ui.confirm
            ? await tt.ui.confirm({ tieuDe: 'Gỡ ' + label + '?', noiDung: 'Gỡ khỏi game. Mod đổi luật có thể để lại dữ liệu trong save.', dongY: 'Gỡ', nguy: true })
            : confirm('Gỡ ' + label + '?');
          if (!ok) return;
          try { await uninstall(id); state.changed = true; state.log = ['Đã gỡ ' + label + '.']; }
          catch (e) { state.error = e.message; }
          await refresh(false); draw();
        };
      });
      const runInstall = async (ids) => {
        state.busy = 'Đang cài…'; state.log = []; state.error = ''; draw();
        for (const id of ids) {
          const entry = list.find((x) => x.id === id);
          if (!entry) continue;
          state.busy = 'Đang tải ' + entry.name + ' ' + entry.version + '…'; draw();
          try {
            const result = await install(entry, (text) => { state.busy = text; draw(); });
            state.log.push((result.fresh ? 'Đã cài ' : 'Đã cập nhật ') + entry.name + ' ' + result.version + '.');
            state.changed = true;
            state.picked.delete(id);
          } catch (e) { state.log.push('Lỗi ' + entry.name + ': ' + e.message); }
        }
        state.busy = '';
        await refresh(false); draw();
        rememberSeen();
      };
      if (q('#eh-install')) q('#eh-install').onclick = () => runInstall([...state.picked]);
      if (q('#eh-update-all')) q('#eh-update-all').onclick = () => runInstall(pendingUpdates().map((e) => e.id));
      if (q('#eh-check')) q('#eh-check').onclick = async () => { state.busy = 'Đang kiểm…'; draw(); await refresh(true); state.busy = ''; draw(); };
      if (q('#eh-reload')) q('#eh-reload').onclick = () => location.reload();
      if (q('#eh-save-src')) q('#eh-save-src').onclick = async () => {
        const owner = q('#eh-owner').value.trim(), repo = q('#eh-repo').value.trim(), branch = q('#eh-branch').value.trim() || 'main';
        if (!owner || !repo) { state.error = 'Điền đủ owner và repo.'; draw(); return; }
        try { localStorage.setItem(LS_SRC, JSON.stringify({ owner, repo, branch })); } catch (e) { /* bỏ qua */ }
        state.manifest = null; state.busy = 'Đang kiểm nguồn mới…'; draw();
        await refresh(true); state.busy = ''; draw();
      };
    };
    redrawPanel = draw;
    draw();
    refresh(true).then(draw);
  }

  function rememberSeen() {
    try {
      localStorage.setItem(LS_SEEN, JSON.stringify(Object.fromEntries(entries().map((e) => [e.id, e.version]))));
    } catch (e) { /* bỏ qua */ }
  }

  (window.tuTienMods = window.tuTienMods || []).push({
    id: HUB_ID,
    name: 'Emyeu Hub',
    version: HUB_VERSION,
    boot(tt, mod) {
      mod.ui.addPanel({ id: HUB_ID, title: 'Emyeu Hub', mount: (el, t) => mountPanel(el, t || tt) });
      try {
        if (!document.getElementById('emyeu-hub-float')) {
          const btn = document.createElement('button');
          btn.id = 'emyeu-hub-float';
          btn.title = 'Emyeu Hub (kéo để di chuyển)';
          let iconUrl = '';
          try { iconUrl = mod.assetUrl('img/emyeu.webp'); } catch (e) { /* dùng chữ */ }
          btn.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:99998;width:48px;height:48px;'
            + 'border-radius:50%;border:2px solid #d4af37;background:#0d3b2e center/cover no-repeat;'
            + 'color:#fef3c7;font:600 11px system-ui,sans-serif;cursor:grab;'
            + 'box-shadow:0 0 0 3px rgba(20,83,45,.55),0 0 14px rgba(212,175,55,.75),0 2px 8px rgba(0,0,0,.4);padding:0;touch-action:none;user-select:none';
          if (iconUrl) btn.style.backgroundImage = 'url("' + iconUrl + '")';
          else btn.textContent = 'Hub';
          try {
            const pos = JSON.parse(localStorage.getItem('emyeu_hub:float-pos') || 'null');
            if (pos && isFinite(pos.x) && isFinite(pos.y)) {
              btn.style.left = Math.max(0, Math.min(innerWidth - 48, pos.x)) + 'px';
              btn.style.top = Math.max(0, Math.min(innerHeight - 48, pos.y)) + 'px';
              btn.style.bottom = 'auto';
            }
          } catch (e) { /* vị trí mặc định */ }
          let drag = null;
          btn.addEventListener('pointerdown', (ev) => {
            const r = btn.getBoundingClientRect();
            drag = { dx: ev.clientX - r.left, dy: ev.clientY - r.top, moved: false };
            btn.setPointerCapture(ev.pointerId);
          });
          btn.addEventListener('pointermove', (ev) => {
            if (!drag) return;
            const x = Math.max(0, Math.min(innerWidth - 48, ev.clientX - drag.dx));
            const y = Math.max(0, Math.min(innerHeight - 48, ev.clientY - drag.dy));
            if (Math.abs(ev.movementX) + Math.abs(ev.movementY) > 0) drag.moved = drag.moved
              || Math.hypot(x - btn.getBoundingClientRect().left, y - btn.getBoundingClientRect().top) > 4;
            btn.style.left = x + 'px'; btn.style.top = y + 'px'; btn.style.bottom = 'auto';
          });
          btn.addEventListener('pointerup', () => {
            if (!drag) return;
            const r = btn.getBoundingClientRect();
            try { localStorage.setItem('emyeu_hub:float-pos', JSON.stringify({ x: r.left, y: r.top })); } catch (e) { /* bỏ qua */ }
            const wasDrag = drag.moved; drag = null;
            if (!wasDrag) { try { mod.ui.openPanel(HUB_ID); } catch (e) { /* bỏ qua */ } }
          });
          document.body.appendChild(btn);
        }
      } catch (e) { /* không gắn được nút nổi thì thôi */ }
      try {
        mod.ui.addDock({
          id: HUB_ID,
          title: 'Emyeu Hub',
          mount: (el) => {
            const updates = pendingUpdates();
            el.innerHTML = '<div style="font-size:13px;margin:2px 0 6px">'
              + (updates.length
                ? 'Có bản mới: ' + updates.map((e) => esc(e.name) + ' ' + esc(e.version)).join(', ')
                : 'Các mod của emyeu đã cài đều mới nhất.')
              + '</div><button style="font:inherit;padding:4px 10px;cursor:pointer">Mở Emyeu Hub</button>';
            el.querySelector('button').onclick = () => { try { mod.ui.openPanel(HUB_ID); } catch (e) { /* bỏ qua */ } };
          },
        });
      } catch (e) { /* bản game không có dock thì thôi */ }
    },
    ready(tt) {
      refresh(true).then(() => {
        redrawPanel();
        const updates = pendingUpdates();
        if (!updates.length) return;
        let seen = {};
        try { seen = JSON.parse(localStorage.getItem(LS_SEEN) || '{}') || {}; } catch (e) { seen = {}; }
        const fresh = updates.filter((e) => seen[e.id] !== e.version);
        if (!fresh.length) return;
        try {
          localStorage.setItem(LS_SEEN, JSON.stringify(Object.assign(seen, Object.fromEntries(fresh.map((e) => [e.id, e.version])))));
        } catch (e) { /* bỏ qua */ }
        try {
          tt.ui.toast('Emyeu Hub: có bản mới — ' + fresh.map((e) => e.name + ' ' + e.version).join(', ') + '. Mở bảng Emyeu Hub để cập nhật.');
        } catch (e) { /* bỏ qua */ }
      }).catch(() => {});
    },
  });
})();
