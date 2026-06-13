// ============================================================
//  Google Drive Index — Cloudflare Worker (Final Version)
//  UI: Dark (Netflix-style) | Dedicated Player View | Auto-Rotate
// ============================================================

const environment = 'production';

const serviceaccounts = [];
const randomserviceaccount = serviceaccounts[Math.floor(Math.random() * serviceaccounts.length)];
const domains_for_dl = [''];
const domain_for_dl = domains_for_dl[Math.floor(Math.random() * domains_for_dl.length)];
const blocked_region = [''];
const blocked_asn = [];

const authConfig = {
  "siteName": "Nyawit Cloud",
  "client_id": "435651297607-s04ve9cirdc3nf5ieebpfsbjc28ol6a0.apps.googleusercontent.com",
  "client_secret": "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",
  "refresh_token": "1//04AH43u1-fzW6CgYIARAAGAQSNwF-L9IrTIYubXp4dO1rK7pmJ2TBsUFtGK4bzl03GU-Bq7NI9fD9c4NkdeEK4HL5TJwZkz2pfDU",
  "service_account": false,
  "service_account_json": randomserviceaccount,
  "files_list_page_size": 100,
  "search_result_list_page_size": 100,
  "enable_cors_file_down": false,
  "enable_password_file_verify": false,
  "direct_link_protection": false,
  "disable_anonymous_download": true,
  "file_link_expiry": 7,
  "search_all_drives": false,
  "enable_login": false,
  "enable_signup": false,
  "enable_social_login": false,
  "google_client_id_for_login": "",
  "google_client_secret_for_login": "",
  "redirect_domain": "",
  "login_database": "Local",
  "login_days": 7,
  "enable_ip_lock": false,
  "single_session": false,
  "ip_changed_action": false,
  "users_list": [
    { "username": "admin", "password": "minad" },
    { "username": "admin1", "password": "minad1" }
  ],
  "roots": [
    {
      "id": "1AD7Mqd_mBYWBQlaxpaJW_JB_53NoYYU1",
      "name": "Nyawit ",
      "protect_file_link": false
  },
  {
      "id": "13Wo95G_G3EsxHvQMBKr5zSA9GAqhq-rY",
      "name": "ConvertedVideos ",
      "protect_file_link": false
  },
  ]
};

const crypto_base_key  = "3225f86e99e205347b4310e437253bfd";
const hmac_base_key    = "4d1fbf294186b82d74fff2494c04012364200263d6a36123db0bd08d6be1423c";
const encrypt_iv       = new Uint8Array([247,254,106,195,32,148,131,244,222,133,26,182,20,138,215,81]);

// ─────────────────────────────────────────────
//  HTML TEMPLATES & CSS
// ─────────────────────────────────────────────

const DARK_STYLES = `
  :root {
    --bg-base:   #0a0a0a;
    --bg-card:   #141414;
    --bg-hover:  #1e1e1e;
    --bg-modal:  #181818;
    --accent:    #e50914;
    --accent2:   #f40612;
    --text-prim: #e5e5e5;
    --text-sec:  #999;
    --text-dim:  #555;
    --border:    #2a2a2a;
    --border2:   #333;
    --radius:    6px;
    --font:      'Inter', system-ui, sans-serif;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { background: var(--bg-base); color: var(--text-prim); font-family: var(--font); min-height: 100vh; }
  a { color: inherit; text-decoration: none; }
  button { cursor: pointer; font-family: var(--font); }
  input, select { font-family: var(--font); }

  /* ── HEADER ── */
  #header {
    position: fixed; top: 0; left: 0; right: 0; z-index: 100;
    height: 60px; padding: 0 24px;
    display: flex; align-items: center; gap: 16px;
    background: linear-gradient(180deg, rgba(0,0,0,.95) 0%, rgba(10,10,10,.85) 100%);
    backdrop-filter: blur(12px);
    border-bottom: 1px solid var(--border);
  }
  #header .logo {
    font-size: 22px; font-weight: 800; letter-spacing: -0.5px;
    color: var(--accent); flex-shrink: 0; text-shadow: 0 0 20px rgba(229,9,20,.4);
  }
  #search-wrap {
    flex: 1; max-width: 420px; position: relative;
  }
  #search-wrap input {
    width: 100%; padding: 8px 16px 8px 38px;
    background: var(--bg-card); border: 1px solid var(--border2);
    border-radius: 20px; color: var(--text-prim); font-size: 14px;
    outline: none; transition: border .2s, box-shadow .2s;
  }
  #search-wrap input:focus {
    border-color: var(--accent); box-shadow: 0 0 0 2px rgba(229,9,20,.15);
  }
  #search-wrap .ico {
    position: absolute; left: 12px; top: 50%; transform: translateY(-50%);
    color: var(--text-dim); pointer-events: none; font-size: 14px;
  }
  .header-right { margin-left: auto; display: flex; align-items: center; gap: 10px; }
  .btn-logout {
    padding: 6px 14px; border-radius: var(--radius);
    background: transparent; border: 1px solid var(--border2);
    color: var(--text-sec); font-size: 13px; transition: all .2s;
  }
  .btn-logout:hover { border-color: var(--accent); color: var(--accent); }

  /* ── BREADCRUMB ── */
  #breadcrumb {
    position: fixed; top: 60px; left: 0; right: 0; z-index: 99;
    height: 44px; padding: 0 24px;
    display: flex; align-items: center; gap: 6px;
    background: var(--bg-base); border-bottom: 1px solid var(--border);
    font-size: 13px; color: var(--text-sec);
    overflow-x: auto; white-space: nowrap;
  }
  #breadcrumb a { color: var(--text-sec); transition: color .15s; }
  #breadcrumb a:hover { color: var(--text-prim); }
  #breadcrumb .sep { color: var(--text-dim); }
  #breadcrumb .current { color: var(--text-prim); font-weight: 500; }

  /* ── MAIN ── */
  #main { padding-top: 116px; padding-bottom: 60px; min-height: 100vh; }
  #container { max-width: 960px; margin: 0 auto; padding: 0 16px; }

  /* ── TOOLBAR ── */
  #toolbar {
    display: flex; align-items: center; gap: 10px;
    padding: 12px 0; border-bottom: 1px solid var(--border);
    margin-bottom: 4px;
  }
  #toolbar .count { font-size: 13px; color: var(--text-dim); margin-right: auto; }
  .btn-sm {
    padding: 5px 12px; border-radius: var(--radius);
    background: var(--bg-card); border: 1px solid var(--border2);
    color: var(--text-sec); font-size: 12px; transition: all .15s;
    display: flex; align-items: center; gap: 5px;
  }
  .btn-sm:hover { background: var(--bg-hover); color: var(--text-prim); border-color: #444; }
  .btn-sm.active { background: var(--accent); border-color: var(--accent); color: #fff; }

  /* ── FILE LIST ── */
  #file-list { display: flex; flex-direction: column; }

  .file-row {
    display: flex; align-items: center; gap: 12px;
    padding: 9px 12px; border-radius: var(--radius);
    cursor: pointer; transition: background .12s;
    border-bottom: 1px solid transparent;
    position: relative;
  }
  .file-row:hover { background: var(--bg-hover); }
  .file-row.selected { background: rgba(229,9,20,.08); }

  .file-check {
    width: 16px; height: 16px; flex-shrink: 0;
    accent-color: var(--accent); cursor: pointer;
  }
  .file-icon { width: 36px; height: 36px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; border-radius: 8px; font-size: 18px; }
  .file-icon.folder { background: rgba(229,9,20,.12); color: var(--accent); }
  .file-icon.video  { background: rgba(99,102,241,.12); color: #818cf8; }
  .file-icon.audio  { background: rgba(16,185,129,.12); color: #34d399; }
  .file-icon.image  { background: rgba(245,158,11,.12); color: #fbbf24; }
  .file-icon.doc    { background: rgba(59,130,246,.12); color: #60a5fa; }
  .file-icon.arch   { background: rgba(168,85,247,.12); color: #c084fc; }
  .file-icon.other  { background: rgba(100,116,139,.12); color: #94a3b8; }

  .file-info { flex: 1; min-width: 0; }
  .file-name { font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--text-prim); }
  .file-meta { font-size: 12px; color: var(--text-sec); margin-top: 2px; }
  .file-size { font-size: 13px; color: var(--text-sec); flex-shrink: 0; min-width: 70px; text-align: right; }
  .file-date { font-size: 12px; color: var(--text-dim); flex-shrink: 0; min-width: 90px; text-align: right; }

  .file-actions { display: flex; gap: 6px; opacity: 0; transition: opacity .15s; }
  .file-row:hover .file-actions { opacity: 1; }
  .btn-action {
    width: 28px; height: 28px; border-radius: 6px;
    background: var(--bg-card); border: 1px solid var(--border2);
    color: var(--text-sec); display: flex; align-items: center; justify-content: center;
    font-size: 13px; transition: all .15s;
  }
  .btn-action:hover { background: var(--accent); border-color: var(--accent); color: #fff; }

  /* ── BULK BAR ── */
  #bulk-bar {
    display: none; position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%);
    background: var(--bg-modal); border: 1px solid var(--border2);
    border-radius: 12px; padding: 12px 20px;
    box-shadow: 0 8px 32px rgba(0,0,0,.6);
    align-items: center; gap: 12px; z-index: 200;
    font-size: 14px; color: var(--text-prim);
  }
  #bulk-bar.show { display: flex; }
  #bulk-bar .btn-dl {
    padding: 7px 16px; border-radius: var(--radius);
    background: var(--accent); border: none; color: #fff;
    font-size: 13px; font-weight: 600; transition: background .15s;
  }
  #bulk-bar .btn-dl:hover { background: var(--accent2); }
  #bulk-bar .btn-cancel {
    padding: 7px 12px; border-radius: var(--radius);
    background: transparent; border: 1px solid var(--border2);
    color: var(--text-sec); font-size: 13px;
  }

  /* ── PAGINATION ── */
  #pagination { display: flex; justify-content: center; gap: 8px; padding: 24px 0; }
  .btn-page {
    padding: 7px 16px; border-radius: var(--radius);
    background: var(--bg-card); border: 1px solid var(--border2);
    color: var(--text-sec); font-size: 13px; transition: all .15s;
  }
  .btn-page:hover { border-color: var(--accent); color: var(--accent); }
  .btn-page:disabled { opacity: .3; cursor: not-allowed; }

  /* ── EMPTY / LOADING ── */
  .state-center { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 80px 0; gap: 12px; color: var(--text-dim); font-size: 15px; }
  .spinner { width: 32px; height: 32px; border: 3px solid var(--border2); border-top-color: var(--accent); border-radius: 50%; animation: spin .7s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }

  /* ── MEDIA PLAYER MODAL ── */
  #player-modal {
    display: none; position: fixed; inset: 0; z-index: 500;
    background: rgba(0,0,0,.92); backdrop-filter: blur(4px);
    align-items: center; justify-content: center; padding: 20px;
  }
  #player-modal.open { display: flex; }
  #player-wrap {
    width: 100%; max-width: 940px; background: #000;
    border-radius: 12px; overflow: hidden; position: relative;
    box-shadow: 0 24px 80px rgba(0,0,0,.8);
  }
  #player-header {
    position: absolute; top: 0; left: 0; right: 0; z-index: 10;
    padding: 14px 16px; display: flex; align-items: center; gap: 10px;
    background: linear-gradient(180deg, rgba(0,0,0,.8) 0%, transparent 100%);
  }
  #player-title { font-size: 14px; font-weight: 600; flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #fff; }
  #player-close {
    width: 32px; height: 32px; border-radius: 50%;
    background: rgba(255,255,255,.1); border: none; color: #fff;
    font-size: 18px; display: flex; align-items: center; justify-content: center;
    transition: background .15s;
  }
  #player-close:hover { background: var(--accent); }
  #artplayer-wrap { width: 100%; aspect-ratio: 16/9; }

  /* ── IMAGE VIEWER ── */
  #img-modal {
    display: none; position: fixed; inset: 0; z-index: 500;
    background: rgba(0,0,0,.95);
    align-items: center; justify-content: center;
    padding: 20px;
  }
  #img-modal.open { display: flex; flex-direction: column; gap: 12px; }
  #img-modal img { max-width: 100%; max-height: 80vh; border-radius: 8px; object-fit: contain; }
  #img-modal .img-name { color: var(--text-sec); font-size: 14px; }
  .modal-close-btn {
    position: fixed; top: 20px; right: 20px;
    width: 36px; height: 36px; border-radius: 50%;
    background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.2);
    color: #fff; font-size: 20px; display: flex; align-items: center; justify-content: center;
    cursor: pointer; transition: background .15s; z-index: 600;
  }
  .modal-close-btn:hover { background: var(--accent); }

  /* ── AUDIO PLAYER ── */
  #audio-bar {
    display: none; position: fixed; bottom: 0; left: 0; right: 0; z-index: 300;
    height: 72px; padding: 0 24px;
    background: var(--bg-modal); border-top: 1px solid var(--border2);
    align-items: center; gap: 14px;
    backdrop-filter: blur(16px);
  }
  #audio-bar.open { display: flex; }
  #audio-bar .art { width: 44px; height: 44px; border-radius: 8px; background: var(--bg-card); display: flex; align-items: center; justify-content: center; color: var(--accent); font-size: 20px; flex-shrink: 0; }
  #audio-bar .audio-info { flex: 1; min-width: 0; }
  #audio-bar .audio-title { font-size: 13px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  #audio-bar .audio-sub { font-size: 11px; color: var(--text-sec); }
  #audio-bar audio { flex: 1; max-width: 380px; height: 36px; }
  audio { accent-color: var(--accent); }
  .btn-audio-close {
    width: 30px; height: 30px; border-radius: 50%;
    background: transparent; border: 1px solid var(--border2);
    color: var(--text-sec); display: flex; align-items: center; justify-content: center;
    font-size: 14px; transition: all .15s;
  }
  .btn-audio-close:hover { background: var(--accent); border-color: var(--accent); color: #fff; }

  /* ── LOGIN PAGE ── */
  #login-page {
    min-height: 100vh; display: flex; align-items: center; justify-content: center;
    background: var(--bg-base);
  }
  .login-card {
    width: 100%; max-width: 380px; padding: 40px 36px;
    background: var(--bg-card); border: 1px solid var(--border2);
    border-radius: 12px; box-shadow: 0 24px 64px rgba(0,0,0,.5);
  }
  .login-logo { font-size: 28px; font-weight: 800; color: var(--accent); margin-bottom: 6px; }
  .login-sub { font-size: 14px; color: var(--text-sec); margin-bottom: 28px; }
  .form-group { margin-bottom: 14px; }
  .form-group label { display: block; font-size: 12px; color: var(--text-sec); margin-bottom: 6px; text-transform: uppercase; letter-spacing: .5px; }
  .form-group input {
    width: 100%; padding: 10px 14px;
    background: var(--bg-hover); border: 1px solid var(--border2);
    border-radius: var(--radius); color: var(--text-prim); font-size: 14px; outline: none;
    transition: border .2s, box-shadow .2s;
  }
  .form-group input:focus { border-color: var(--accent); box-shadow: 0 0 0 2px rgba(229,9,20,.15); }
  .btn-login {
    width: 100%; padding: 11px; margin-top: 6px;
    background: var(--accent); border: none; border-radius: var(--radius);
    color: #fff; font-size: 15px; font-weight: 700; letter-spacing: .3px;
    transition: background .15s; cursor: pointer;
  }
  .btn-login:hover { background: var(--accent2); }
  .login-err { color: #ff6b6b; font-size: 13px; margin-top: 10px; display: none; }

  /* ── SCROLLBAR ── */
  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: #333; border-radius: 3px; }
  ::-webkit-scrollbar-thumb:hover { background: #555; }

  /* ── RESPONSIVE ── */
  @media (max-width: 640px) {
    #header { padding: 0 14px; }
    #container { padding: 0 10px; }
    .file-date { display: none; }
    .file-size { min-width: 55px; }
  }
`;

function buildMainHtml(order, model = {}) {
  const siteName = authConfig.siteName;
  const roots = authConfig.roots;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${siteName}</title>
<meta name="robots" content="noindex">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>${DARK_STYLES}</style>
<script>
window.SITE = ${JSON.stringify({
  order,
  siteName,
  roots: roots.map(r => ({ id: r.id, name: r.name })),
  model,
  enable_login: authConfig.enable_login,
  show_logout: authConfig.enable_login,
})};
</script>
</head>
<body>

<div id="header">
  <div class="logo">${siteName}</div>
  <div id="search-wrap">
    <span class="ico">&#128269;</span>
    <input type="text" id="search-input" placeholder="Search files…" autocomplete="off">
  </div>
  <div class="header-right">
    ${authConfig.enable_login ? '<button class="btn-logout" onclick="location.href=\'/logout\'">Logout</button>' : ''}
  </div>
</div>

<div id="breadcrumb">
  <a href="/">Home</a>
</div>

<div id="main">
  <div id="container">
    <div id="toolbar">
      <span class="count" id="item-count">Loading…</span>
      <button class="btn-sm" id="btn-sel-all" onclick="toggleSelectAll()">&#9744; Select All</button>
      <button class="btn-sm" id="btn-sort" onclick="cycleSortMode()">Sort: Name</button>
    </div>
    <div id="file-list">
      <div class="state-center"><div class="spinner"></div></div>
    </div>
    <div id="pagination"></div>
  </div>
</div>

<div id="bulk-bar">
  <span id="sel-count">0 selected</span>
  <button class="btn-dl" onclick="bulkDownload()">&#8659; Download All</button>
  <button class="btn-cancel" onclick="clearSelection()">Cancel</button>
</div>

<div id="player-modal" onclick="closePlayerIfBg(event)">
  <div id="player-wrap">
    <div id="player-header">
      <span id="player-title"></span>
      <button id="player-close" onclick="closePlayer()">&#10005;</button>
    </div>
    <div id="artplayer-wrap"></div>
  </div>
</div>

<div id="img-modal" onclick="closeImgIfBg(event)">
  <button class="modal-close-btn" onclick="closeImg()">&#10005;</button>
  <img id="img-el" src="" alt="">
  <span class="img-name" id="img-name"></span>
</div>

<div id="audio-bar">
  <div class="art">&#9835;</div>
  <div class="audio-info">
    <div class="audio-title" id="audio-title">-</div>
    <div class="audio-sub">Audio</div>
  </div>
  <audio id="audio-el" controls></audio>
  <button class="btn-audio-close" onclick="closeAudio()">&#10005;</button>
</div>

<script src="https://cdnjs.cloudflare.com/ajax/libs/artplayer/5.1.7/artplayer.js"></script>

<script>
(function() {
  // ── State ──
  let currentPath = '/';
  let driveOrder  = window.SITE.order;
  let pageToken   = null;
  let pageIndex   = 0;
  let prevTokens  = [];
  let sortMode    = 0; // 0=name 1=size 2=date
  let sortModes   = ['Name','Size','Date'];
  let allFiles    = [];
  let selected    = new Set();
  let artInstance = null;
  let searchTimer = null;

  // ── Routing ──
  function getPathFromUrl() {
    const p = location.pathname;
    const m = p.match(/^\\/\\d+:(\\/.*)/);
    return m ? m[1] : '/';
  }

  function setPageTitle(path) {
    const parts = path.split('/').filter(Boolean);
    const last  = parts.length ? decodeURIComponent(parts[parts.length - 1]) : window.SITE.siteName;
    document.title = last + ' — ' + window.SITE.siteName;
  }

  // ── Breadcrumb ──
  function renderBreadcrumb(path) {
    const bc   = document.getElementById('breadcrumb');
    const parts = path.split('/').filter(Boolean);
    let html   = '<a href="/">Home</a>';
    let built  = '';
    parts.forEach((p, i) => {
      built += '/' + p;
      const snap = built;
      if (i < parts.length - 1) {
        html += '<span class="sep"> / </span><a href="/' + driveOrder + ':' + snap + '/">' + decodeURIComponent(p) + '</a>';
      } else {
        html += '<span class="sep"> / </span><span class="current">' + decodeURIComponent(p) + '</span>';
      }
    });
    bc.innerHTML = html;
  }

  // ── File type helpers ──
  function fileCategory(name, mime) {
    if (mime === 'application/vnd.google-apps.folder') return 'folder';
    const ext = (name.split('.').pop() || '').toLowerCase();
    const vid = ['mp4','mkv','webm','avi','mov','m4v','ts','flv','wmv','3gp','ogv'];
    const aud = ['mp3','flac','aac','ogg','wav','m4a','opus','wma'];
    const img = ['jpg','jpeg','png','gif','webp','svg','bmp','avif'];
    const doc = ['pdf','doc','docx','xls','xlsx','ppt','pptx','txt','md','json','xml','csv'];
    const arc = ['zip','rar','7z','tar','gz','bz2','xz'];
    if (vid.includes(ext)) return 'video';
    if (aud.includes(ext)) return 'audio';
    if (img.includes(ext)) return 'image';
    if (doc.includes(ext)) return 'doc';
    if (arc.includes(ext)) return 'arch';
    return 'other';
  }

  const ICONS = {
    folder: '📁',
    video:  '🎬',
    audio:  '🎵',
    image:  '🖼️',
    doc:    '📄',
    arch:   '🗜️',
    other:  '📎',
  };

  function fmtSize(bytes) {
    if (!bytes || bytes == 0) return '—';
    const b = parseInt(bytes, 10);
    if (b < 1024)         return b + ' B';
    if (b < 1048576)      return (b/1024).toFixed(1) + ' KB';
    if (b < 1073741824)   return (b/1048576).toFixed(1) + ' MB';
    return (b/1073741824).toFixed(2) + ' GB';
  }

  function fmtDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { year:'numeric', month:'short', day:'numeric' });
  }

  // ── Render file list ──
  function renderFiles(files) {
    const list = document.getElementById('file-list');
    if (!files || files.length === 0) {
      list.innerHTML = '<div class="state-center">📂<span>This folder is empty</span></div>';
      document.getElementById('item-count').textContent = '0 items';
      return;
    }

    // Sort
    let sorted = [...files];
    if (sortMode === 1) sorted.sort((a,b) => (parseInt(b.size)||0) - (parseInt(a.size)||0));
    else if (sortMode === 2) sorted.sort((a,b) => (b.modifiedTime||'').localeCompare(a.modifiedTime||''));
    else sorted.sort((a,b) => {
      const af = a.mimeType === 'application/vnd.google-apps.folder' ? 0 : 1;
      const bf = b.mimeType === 'application/vnd.google-apps.folder' ? 0 : 1;
      if (af !== bf) return af - bf;
      return a.name.localeCompare(b.name);
    });

    allFiles = sorted;
    const folders = sorted.filter(f => f.mimeType === 'application/vnd.google-apps.folder');
    const items   = sorted.filter(f => f.mimeType !== 'application/vnd.google-apps.folder');
    document.getElementById('item-count').textContent =
      folders.length + ' folder' + (folders.length !== 1 ? 's' : '') + ', ' +
      items.length + ' file' + (items.length !== 1 ? 's' : '');

    list.innerHTML = sorted.map(file => {
      const cat   = fileCategory(file.name, file.mimeType);
      const isDir = cat === 'folder';
      const enc   = encodeURIComponent(file.name);
      const dlUrl = file.link || '#';
      const sel   = selected.has(file.id) ? 'selected' : '';

      return \`<div class="file-row \${sel}" data-id="\${file.id}" data-cat="\${cat}" data-link="\${dlUrl}" data-name="\${escHtml(file.name)}" onclick="rowClick(event, this)">
        <input type="checkbox" class="file-check" \${selected.has(file.id)?'checked':''} onclick="toggleCheck(event,this,'\${file.id}')" title="Select">
        <div class="file-icon \${cat}">\${ICONS[cat]}</div>
        <div class="file-info">
          <div class="file-name">\${escHtml(file.name)}</div>
          \${!isDir ? '<div class="file-meta">' + (file.fileExtension || cat).toUpperCase() + '</div>' : ''}
        </div>
        <div class="file-size">\${isDir ? '—' : fmtSize(file.size)}</div>
        <div class="file-date">\${fmtDate(file.modifiedTime)}</div>
        <div class="file-actions" onclick="e=>e.stopPropagation()">
          \${!isDir ? \`<button class="btn-action" title="Download" onclick="event.stopPropagation();dlFile('\${dlUrl}','\${escHtml(file.name)}')">&#8659;</button>\` : ''}
          \${!isDir && (cat==='video') ? \`<button class="btn-action" title="View Details Page" onclick="event.stopPropagation();location.href=location.pathname + (location.pathname.endsWith('/') ? '' : '/') + encodeURIComponent('\${file.name}') + '?a=view'">&#9654;</button>\` : ''}
          \${!isDir && (cat==='audio') ? \`<button class="btn-action" title="Play" onclick="event.stopPropagation();openMedia(this.closest('.file-row'))">&#9654;</button>\` : ''}
        </div>
      </div>\`;
    }).join('');
  }

  function escHtml(s) {
    return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }

  // ── Load folder ──
  async function loadFolder(path, pt, pi) {
    renderLoading();
    pageToken = pt || null;
    pageIndex = pi || 0;
    try {
      const res  = await fetch('/' + driveOrder + ':' + path, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ page_token: pageToken, page_index: pageIndex })
      });
      const data = await res.json();
      const files = (data.data && data.data.files) ? data.data.files : [];
      renderFiles(files);
      renderPagination(data.nextPageToken, data.curPageIndex);
      renderBreadcrumb(path);
      setPageTitle(path);
    } catch(e) {
      document.getElementById('file-list').innerHTML =
        '<div class="state-center">❌<span>Failed to load: ' + e.message + '</span></div>';
    }
  }

  function renderLoading() {
    document.getElementById('file-list').innerHTML =
      '<div class="state-center"><div class="spinner"></div></div>';
    document.getElementById('item-count').textContent = 'Loading…';
  }

  // ── Pagination ──
  function renderPagination(nextToken, curIndex) {
    const pg = document.getElementById('pagination');
    const hasPrev = prevTokens.length > 0;
    const hasNext = !!nextToken;
    if (!hasPrev && !hasNext) { pg.innerHTML = ''; return; }
    pg.innerHTML =
      (hasPrev ? '<button class="btn-page" onclick="goPrev()">← Previous</button>' : '') +
      (hasNext ? '<button class="btn-page" onclick="goNext(\\'' + nextToken + '\\',' + (curIndex+1) + ')">Next →</button>' : '');
  }

  window.goPrev = function() {
    const tok = prevTokens.pop();
    loadFolder(currentPath, tok, pageIndex - 1);
  };
  window.goNext = function(tok, idx) {
    prevTokens.push(pageToken);
    loadFolder(currentPath, tok, idx);
  };

  // ── Row click ──
  window.rowClick = function(e, el) {
    if (e.target.type === 'checkbox') return;
    const cat  = el.dataset.cat;
    const name = el.dataset.name;
    const link = el.dataset.link;

    if (cat === 'folder') {
      const newPath = currentPath.replace(/\\/$/, '') + '/' + encodeURIComponent(name) + '/';
      history.pushState({}, '', '/' + driveOrder + ':' + newPath);
      currentPath = newPath;
      prevTokens  = [];
      loadFolder(newPath);
    } else if (cat === 'video') {
      location.href = location.pathname + (location.pathname.endsWith('/') ? '' : '/') + encodeURIComponent(name) + '?a=view';
    } else if (cat === 'audio') {
      openAudio(name, link);
    } else if (cat === 'image') {
      openImage(link, name);
    } else {
      dlFile(link, name);
    }
  };

  // ── Selection ──
  window.toggleCheck = function(e, cb, id) {
    e.stopPropagation();
    if (cb.checked) selected.add(id);
    else selected.delete(id);
    cb.closest('.file-row').classList.toggle('selected', cb.checked);
    updateBulkBar();
  };
  window.toggleSelectAll = function() {
    const all = allFiles.length;
    if (selected.size === all) {
      selected.clear();
    } else {
      allFiles.forEach(f => selected.add(f.id));
    }
    reRenderCheckboxes();
    updateBulkBar();
  };
  function reRenderCheckboxes() {
    document.querySelectorAll('.file-row').forEach(row => {
      const id = row.dataset.id;
      const cb = row.querySelector('.file-check');
      const on = selected.has(id);
      if (cb) cb.checked = on;
      row.classList.toggle('selected', on);
    });
  }
  function updateBulkBar() {
    const bar = document.getElementById('bulk-bar');
    const cnt = document.getElementById('sel-count');
    if (selected.size > 0) {
      bar.classList.add('show');
      cnt.textContent = selected.size + ' selected';
    } else {
      bar.classList.remove('show');
    }
  }
  window.clearSelection = function() {
    selected.clear();
    reRenderCheckboxes();
    updateBulkBar();
  };
  window.bulkDownload = function() {
    allFiles.filter(f => selected.has(f.id) && f.link).forEach((f, i) => {
      setTimeout(() => dlFile(f.link, f.name), i * 300);
    });
  };

  // ── Download ──
  window.dlFile = function(url, name) {
    const a = document.createElement('a');
    a.href = url; a.download = name; a.target = '_blank';
    document.body.appendChild(a); a.click();
    setTimeout(() => a.remove(), 200);
  };

  // ── Sort ──
  window.cycleSortMode = function() {
    sortMode = (sortMode + 1) % 3;
    document.getElementById('btn-sort').textContent = 'Sort: ' + sortModes[sortMode];
    renderFiles(allFiles);
  };

  // ── Video player (ArtPlayer) ──
  window.openMedia = function(el) {
    const url  = el.dataset.link;
    const name = el.dataset.name;
    if (!url || url === '#') return;
    document.getElementById('player-title').textContent = name;
    document.getElementById('player-modal').classList.add('open');
    document.body.style.overflow = 'hidden';

    if (artInstance) { artInstance.destroy(); artInstance = null; }

    const wrap = document.getElementById('artplayer-wrap');
    wrap.innerHTML = '';

    artInstance = new Artplayer({
      container: wrap,
      url: url,
      title: name,
      volume: 0.8,
      autoplay: true,
      pip: true,
      autoMini: false,
      screenshot: false,
      setting: true,
      playbackRate: true,
      aspectRatio: true,
      fullscreen: true,
      fullscreenWeb: true,
      subtitleOffset: true,
      miniProgressBar: true,
      mutex: true,
      backdrop: false,
      playsInline: true,
      autoPlayback: true,
      airplay: true,
      theme: '#e50914',
      lang: navigator.language.substring(0, 2),
      moreVideoAttr: {
        crossOrigin: 'anonymous',
      },
      controls: [
        {
          position: 'right',
          html: '<span style="font-size:12px;opacity:.7">HD</span>',
          tooltip: 'Quality',
          style: { padding: '0 6px' },
        }
      ],
      icons: {
        loading: '<div style="width:32px;height:32px;border:3px solid rgba(229,9,20,.3);border-top-color:#e50914;border-radius:50%;animation:spin .7s linear infinite"></div>',
      },
    });

    // --- FITUR AUTO ROTATE LANDSCAPE (MOBILE) ---
    artInstance.on('fullscreen', (state) => {
      if (state) {
        if (screen.orientation && screen.orientation.lock) {
          screen.orientation.lock('landscape').catch((err) => console.log('Orientasi gagal dikunci:', err));
        }
      } else {
        if (screen.orientation && screen.orientation.unlock) {
          screen.orientation.unlock();
        }
      }
    });
  };

  window.closePlayer = function() {
    if (artInstance) { artInstance.pause(); artInstance.destroy(); artInstance = null; }
    document.getElementById('player-modal').classList.remove('open');
    document.body.style.overflow = '';
  };
  window.closePlayerIfBg = function(e) {
    if (e.target === document.getElementById('player-modal')) closePlayer();
  };

  // ── Audio ──
  window.openAudio = function(name, url) {
    const bar = document.getElementById('audio-bar');
    document.getElementById('audio-title').textContent = name;
    const ael = document.getElementById('audio-el');
    ael.src = url;
    ael.play();
    bar.classList.add('open');
  };
  window.closeAudio = function() {
    const ael = document.getElementById('audio-el');
    ael.pause(); ael.src = '';
    document.getElementById('audio-bar').classList.remove('open');
  };

  // ── Image ──
  window.openImage = function(url, name) {
    document.getElementById('img-el').src = url;
    document.getElementById('img-name').textContent = name;
    document.getElementById('img-modal').classList.add('open');
    document.body.style.overflow = 'hidden';
  };
  window.closeImg = function() {
    document.getElementById('img-modal').classList.remove('open');
    document.body.style.overflow = '';
  };
  window.closeImgIfBg = function(e) {
    if (e.target === document.getElementById('img-modal')) closeImg();
  };

  // ── Search ──
  document.getElementById('search-input').addEventListener('input', function() {
    const q = this.value.trim();
    clearTimeout(searchTimer);
    if (!q) {
      history.pushState({}, '', '/' + driveOrder + ':' + currentPath);
      loadFolder(currentPath);
      return;
    }
    searchTimer = setTimeout(() => doSearch(q), 400);
  });

  document.getElementById('search-input').addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
      const q = this.value.trim();
      if (q) { clearTimeout(searchTimer); doSearch(q); }
    }
  });

  async function doSearch(q) {
    renderLoading();
    document.getElementById('item-count').textContent = 'Searching…';
    try {
      const res  = await fetch('/' + driveOrder + ':search?q=' + encodeURIComponent(q), {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ q, page_token: null, page_index: 0 })
      });
      const data = await res.json();
      const files = (data.data && data.data.files) ? data.data.files : [];
      renderFiles(files);
      document.getElementById('pagination').innerHTML = '';
      document.getElementById('breadcrumb').innerHTML =
        '<a href="/">Home</a><span class="sep"> / </span><span class="current">Search: ' + escHtml(q) + '</span>';
    } catch(e) {
      document.getElementById('file-list').innerHTML =
        '<div class="state-center">❌<span>Search failed</span></div>';
    }
  }

  // ── Keyboard ──
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') { closePlayer(); closeImg(); }
  });

  // ── popstate ──
  window.addEventListener('popstate', function() {
    const np = getPathFromUrl();
    currentPath = np;
    prevTokens  = [];
    loadFolder(np);
  });

  // ── Init ──
  currentPath = getPathFromUrl();
  loadFolder(currentPath);

})();
</script>
</body>
</html>`;
}

// ─────────────────────────────────────────────
//  DEDICATED LANDING DETAILS VIEW HTML
// ─────────────────────────────────────────────
function buildViewHtml(file, downloadUrl, order) {
  const siteName = authConfig.siteName;
  const sizeMb = file.size ? (parseInt(file.size) / 1048576).toFixed(2) + ' MB' : '—';
  
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${file.name} — ${siteName}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
  ${DARK_STYLES}
  .view-container { max-width: 940px; margin: 90px auto 40px auto; padding: 0 16px; }
  .view-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: 8px; overflow: hidden; box-shadow: 0 12px 48px rgba(0,0,0,.7); }
  .view-banner { background: #f04141; color: #fff; padding: 12px 16px; text-align: center; font-weight: 700; font-size: 14px; line-height: 1.5; word-break: break-all; }
  .view-banner span { font-size: 12px; opacity: 0.9; font-weight: 500; display: block; margin-top: 2px; }
  .view-title-box { padding: 20px; border-bottom: 1px solid var(--border); background: rgba(255,255,255,0.01); }
  .view-title { font-size: 18px; font-weight: 700; color: var(--text-prim); margin-bottom: 4px; word-break: break-all; }
  .view-subtitle { font-size: 12px; color: var(--text-dim); font-weight: 500; }
  .view-player-wrap { width: 100%; aspect-ratio: 16/9; background: #000; position: relative; border-bottom: 1px solid var(--border); }
  .view-footer { padding: 20px; display: flex; flex-direction: column; gap: 14px; background: rgba(0,0,0,0.2); }
  .view-input-wrap { display: flex; width: 100%; }
  .view-input { flex: 1; padding: 12px 14px; background: #0a0a0a; border: 1px solid var(--border2); border-radius: var(--radius); color: var(--text-sec); font-size: 13px; outline: none; text-overflow: ellipsis; }
  .view-buttons { display: flex; gap: 12px; justify-content: center; }
  .btn-blue { background: #1a73e8; color: #fff; border: none; padding: 10px 24px; border-radius: var(--radius); font-size: 14px; font-weight: 700; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; transition: background 0.15s; cursor: pointer; }
  .btn-blue:hover { background: #1557b0; }
  .btn-green { background: #28a745; color: #fff; border: none; padding: 10px 24px; border-radius: var(--radius); font-size: 14px; font-weight: 700; cursor: pointer; transition: background 0.15s; display: inline-flex; align-items: center; justify-content: center; }
  .btn-green:hover { background: #218838; }
</style>
</head>
<body>

<div id="header">
  <div class="logo">${siteName}</div>
  <div class="header-right">
    <button class="btn-logout" onclick="location.href='/'">🏠 Home</button>
  </div>
</div>

<div class="view-container">
  <div class="view-card">
    <div class="view-banner">
      ${file.name}
      <span>${sizeMb}</span>
    </div>
    <div class="view-title-box">
      <div class="view-title">${file.name}</div>
      <div class="view-subtitle">Powered by Google Drive Index</div>
    </div>
    <div class="view-player-wrap" id="artplayer-view"></div>
    <div class="view-footer">
      <input type="text" class="view-input" id="link-str" value="${downloadUrl}" readonly>
      <div class="view-buttons">
        <button class="btn-blue" onclick="window.open('${downloadUrl}', '_blank')">Download</button>
        <button class="btn-green" onclick="copyViewLink()">Copy</button>
      </div>
    </div>
  </div>
</div>

<script src="https://cdnjs.cloudflare.com/ajax/libs/artplayer/5.1.7/artplayer.js"></script>
<script>
  const art = new Artplayer({
    container: '#artplayer-view',
    url: '${downloadUrl}',
    title: '${file.name.replace(/'/g, "\\'")}',
    volume: 0.8,
    autoplay: false,
    pip: true,
    setting: true,
    playbackRate: true,
    aspectRatio: true,
    fullscreen: true,
    fullscreenWeb: true,
    mutex: true,
    theme: '#e50914',
    moreVideoAttr: { crossOrigin: 'anonymous' },
    icons: {
      loading: '<div style="width:32px;height:32px;border:3px solid rgba(229,9,20,.3);border-top-color:#e50914;border-radius:50%;animation:spin .7s linear infinite"></div>',
    }
  });

  // --- FITUR AUTO ROTATE LANDSCAPE (MOBILE) ---
  art.on('fullscreen', (state) => {
    if (state) {
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').catch((err) => console.log('Orientasi gagal dikunci:', err));
      }
    } else {
      if (screen.orientation && screen.orientation.unlock) {
        screen.orientation.unlock();
      }
    }
  });

  function copyViewLink() {
    const input = document.getElementById('link-str');
    input.select();
    input.setSelectionRange(0, 99999);
    document.execCommand('copy');
    alert('Link stream berhasil disalin!');
  }
</script>
</body>
</html>`;
}

// ─────────────────────────────────────────────
//  LOGIN HTML
// ─────────────────────────────────────────────
const LOGIN_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Sign in — ${authConfig.siteName}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;800&display=swap" rel="stylesheet">
<style>${DARK_STYLES}</style>
</head>
<body>
<div id="login-page">
  <div class="login-card">
    <div class="login-logo">${authConfig.siteName}</div>
    <div class="login-sub">Sign in to continue</div>
    <div class="form-group">
      <label>Username</label>
      <input id="u" type="text" autocomplete="username" placeholder="Enter username">
    </div>
    <div class="form-group">
      <label>Password</label>
      <input id="p" type="password" autocomplete="current-password" placeholder="Enter password">
    </div>
    <button class="btn-login" id="btn-login">Sign In</button>
    <div class="login-err" id="login-err"></div>
  </div>
</div>
<script>
document.getElementById('btn-login').onclick = async function() {
  const u = document.getElementById('u').value.trim();
  const pw= document.getElementById('p').value;
  if (!u || !pw) return;
  this.textContent = 'Signing in…';
  const fd = new URLSearchParams();
  fd.append('username', u); fd.append('password', pw);
  const res = await fetch('/login', { method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body: fd.toString() });
  const data= await res.json();
  if (data.ok) { location.reload(); }
  else {
    document.getElementById('login-err').style.display = 'block';
    document.getElementById('login-err').textContent = 'Invalid username or password';
    document.getElementById('btn-login').textContent = 'Sign In';
  }
};
document.addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('btn-login').click(); });
</script>
</body>
</html>`;

// ─────────────────────────────────────────────
//  HELPER: 404 / BLOCKED / DIRECT-LINK
// ─────────────────────────────────────────────
const NOT_FOUND_HTML = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>404</title><style>body{background:#0a0a0a;color:#e5e5e5;font-family:Inter,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;flex-direction:column;gap:12px}h1{font-size:72px;font-weight:800;color:#e50914}p{color:#999}</style></head><body><h1>404</h1><p>File not found</p></body></html>`;
const BLOCKED_HTML   = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Access Denied</title><style>body{background:#0a0a0a;color:#e5e5e5;font-family:Inter,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;flex-direction:column;gap:12px}h1{font-size:48px;font-weight:800;color:#e50914}p{color:#999}</style></head><body><h1>Access Denied</h1><p>Your region or network is blocked.</p></body></html>`;

// ─────────────────────────────────────────────
//  CRYPTO HELPERS
// ─────────────────────────────────────────────
async function encryptString(string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(crypto_base_key), 'AES-CBC', false, ['encrypt']);
  const enc = await crypto.subtle.encrypt({ name:'AES-CBC', iv: encrypt_iv }, key, new TextEncoder().encode(string));
  return btoa(Array.from(new Uint8Array(enc), b => String.fromCharCode(b)).join(''));
}
async function decryptString(s) {
  const key   = await crypto.subtle.importKey('raw', new TextEncoder().encode(crypto_base_key), 'AES-CBC', false, ['decrypt']);
  const bytes = Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const dec   = await crypto.subtle.decrypt({ name:'AES-CBC', iv: encrypt_iv }, key, bytes);
  return new TextDecoder().decode(dec);
}
async function genIntegrity(data, key = hmac_base_key) {
  const enc = new TextEncoder();
  const k   = await crypto.subtle.importKey('raw', enc.encode(key), { name:'HMAC', hash:'SHA-256' }, false, ['sign']);
  const buf = await crypto.subtle.sign('HMAC', k, enc.encode(data));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('');
}
async function checkintegrity(t1, t2) { return t1 === t2; }

function login() {
  return new Response(LOGIN_HTML, { status:401, headers:{'Content-Type':'text/html; charset=utf-8'} });
}

// ─────────────────────────────────────────────
//  LINK / TOKEN GENERATION
// ─────────────────────────────────────────────
async function generateLink(file_id, user_ip) {
  const encrypted_id     = await encryptString(file_id);
  const expiry           = Date.now() + 1000 * 60 * 60 * 24 * authConfig.file_link_expiry;
  const encrypted_expiry = await encryptString(expiry.toString());
  let url;
  if (authConfig.enable_ip_lock && user_ip) {
    const integrity = await genIntegrity(`${file_id}|${expiry}|${user_ip}`);
    url = `/download.aspx?file=${encodeURIComponent(encrypted_id)}&expiry=${encodeURIComponent(encrypted_expiry)}&ip=${encodeURIComponent(await encryptString(user_ip))}&mac=${encodeURIComponent(integrity)}`;
  } else {
    const integrity = await genIntegrity(`${file_id}|${expiry}`);
    url = `/download.aspx?file=${encodeURIComponent(encrypted_id)}&expiry=${encodeURIComponent(encrypted_expiry)}&mac=${encodeURIComponent(integrity)}`;
  }
  return url;
}

function enQuery(data) {
  return Object.entries(data).map(([k,v]) => encodeURIComponent(k)+'='+encodeURIComponent(v)).join('&');
}

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

// ─────────────────────────────────────────────
//  ACCESS TOKEN
// ─────────────────────────────────────────────
async function getAccessToken() {
  if (authConfig.expires == null || authConfig.expires < Date.now()) {
    const obj = await fetchAccessToken();
    if (obj.access_token) {
      authConfig.accessToken = obj.access_token;
      authConfig.expires     = Date.now() + 3500 * 1000;
    }
  }
  return authConfig.accessToken;
}

async function fetchAccessToken() {
  const url  = 'https://www.googleapis.com/oauth2/v4/token';
  const body = enQuery({
    client_id:     authConfig.client_id,
    client_secret: authConfig.client_secret,
    refresh_token: authConfig.refresh_token,
    grant_type:    'refresh_token',
  });
  let res;
  for (let i = 0; i < 3; i++) {
    res = await fetch(url, { method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body });
    if (res.ok) break;
    await sleep(800 * (i+1));
  }
  return res.json();
}

// ─────────────────────────────────────────────
//  googleDrive CLASS
// ─────────────────────────────────────────────
const DriveFixedTerms = {
  default_file_fields: 'parents,id,name,mimeType,modifiedTime,createdTime,fileExtension,size',
  gd_root_type: { user_drive: 0, share_drive: 1 },
  folder_mime_type: 'application/vnd.google-apps.folder',
};

class googleDrive {
  constructor(authConfig, order) {
    this.order    = order;
    this.root     = authConfig.roots[order];
    this.root.protect_file_link = this.root.protect_file_link || false;
    this.url_path_prefix = `/${order}:`;
    this.authConfig = authConfig;
    this.paths    = {};
    this.files    = {};
    this.passwords= {};
    this.paths['/'] = this.root.id;
  }

  async init() {
    await getAccessToken();
    if (authConfig.user_drive_real_root_id) return;
    const obj = await this.findItemById('root');
    if (obj && obj.id) authConfig.user_drive_real_root_id = obj.id;
  }

  async initRootType() {
    const id    = this.root.id;
    const types = DriveFixedTerms.gd_root_type;
    this.root_type = (id === 'root' || id === authConfig.user_drive_real_root_id)
      ? types.user_drive : types.share_drive;
  }

  async requestOptions(headers = {}, method = 'GET') {
    headers['authorization'] = 'Bearer ' + await getAccessToken();
    return { method, headers };
  }

  async fetch200(url, opt) {
    let res;
    for (let i = 0; i < 3; i++) {
      res = await fetch(url, opt);
      if (res.ok) break;
      await sleep(800*(i+1));
    }
    return res;
  }

  async findItemById(id) {
    const ud  = this.root_type === DriveFixedTerms.gd_root_type.user_drive;
    const url = `https://www.googleapis.com/drive/v3/files/${id}?fields=${DriveFixedTerms.default_file_fields}${ud?'':'&supportsAllDrives=true'}`;
    const res = await this.fetch200(url, await this.requestOptions());
    return res.json();
  }

  async _findDirId(parent, name) {
    name = decodeURIComponent(name).replace(/'/g, "\\'");
    if (!parent) return null;
    let url = 'https://www.googleapis.com/drive/v3/files?' + enQuery({
      includeItemsFromAllDrives: true, supportsAllDrives: true,
      q: `'${parent}' in parents and mimeType='application/vnd.google-apps.folder' and name='${name}' and trashed=false`,
      fields: 'nextPageToken,files(id,name,mimeType)',
    });
    const res = await this.fetch200(url, await this.requestOptions());
    const obj = await res.json();
    return obj.files[0]?.id || null;
  }

  async findPathId(path) {
    let c_path = '/';
    let c_id   = this.paths[c_path];
    for (const name of path.replace(/^\/|\/$/g, '').split('/')) {
      if (!name) continue;
      c_path += name + '/';
      if (this.paths[c_path] == null) this.paths[c_path] = await this._findDirId(c_id, name);
      c_id = this.paths[c_path];
      if (!c_id) break;
    }
    return this.paths[path];
  }

  async get_single_file(path) {
    if (this.files[path] == null) this.files[path] = await this._get_single_file_api(path);
    return this.files[path];
  }

  async _get_single_file_api(path) {
    const arr    = path.split('/');
    const name   = decodeURIComponent(arr.pop()).replace(/'/g, "\\'");
    const dir    = arr.join('/') + '/';
    const parent = await this.findPathId(dir);
    const url    = 'https://www.googleapis.com/drive/v3/files?' + enQuery({
      includeItemsFromAllDrives: true, supportsAllDrives: true,
      q: `'${parent}' in parents and name='${name}' and trashed=false and mimeType!='application/vnd.google-apps.shortcut'`,
      fields: 'files(id,name,mimeType,size,createdTime,modifiedTime,iconLink,thumbnailLink,driveId,fileExtension)',
    });
    const res = await this.fetch200(url, await this.requestOptions());
    const obj = await res.json();
    return obj.files[0];
  }

  async _list_gdrive_files(parent, page_token = null, page_index = 0) {
    if (!parent) return null;
    const params = {
      includeItemsFromAllDrives: true, supportsAllDrives: true,
      q: `'${parent}' in parents and trashed=false AND name!='.password' and mimeType!='application/vnd.google-apps.shortcut' and mimeType!='application/vnd.google-apps.document' and mimeType!='application/vnd.google-apps.spreadsheet' and mimeType!='application/vnd.google-apps.form' and mimeType!='application/vnd.google-apps.site'`,
      orderBy: 'folder,name,modifiedTime desc',
      fields: 'nextPageToken,files(id,name,mimeType,size,modifiedTime,driveId,kind,fileExtension)',
      pageSize: this.authConfig.files_list_page_size,
    };
    if (page_token) params.pageToken = page_token;
    const url = 'https://www.googleapis.com/drive/v3/files?' + enQuery(params);
    const res = await this.fetch200(url, await this.requestOptions());
    const obj = await res.json();
    return { nextPageToken: obj.nextPageToken || null, curPageIndex: page_index, data: obj };
  }

  async request_list_of_files(path, page_token = null, page_index = 0) {
    if (!this.path_children_cache) this.path_children_cache = {};
    const cache = this.path_children_cache;
    if (cache[path] && cache[path][page_index]?.data) {
      const c = cache[path][page_index];
      return { nextPageToken: c.nextPageToken || null, curPageIndex: page_index, data: c.data };
    }
    const id  = await this.findPathId(path);
    const res = await this._list_gdrive_files(id, page_token, page_index);
    if (res && res.nextPageToken && res.data.files) {
      if (!Array.isArray(cache[path])) cache[path] = [];
      cache[path][res.curPageIndex] = { nextPageToken: res.nextPageToken, data: res.data };
    }
    return res;
  }

  async searchFilesinDrive(keyword, page_token = null, page_index = 0) {
    const kw = keyword.replace(/(!=)|['"=<>\/\\:]/g, '').replace(/[,，|(){}]/g, ' ').trim();
    if (!kw) return { nextPageToken:null, curPageIndex:page_index, data:null };
    const words  = kw.split(/\s+/);
    const nameQ  = words.map(w => `name contains '${w}'`).join(' AND ');
    const is_sd  = this.root_type === DriveFixedTerms.gd_root_type.share_drive;
    const params = {
      includeItemsFromAllDrives: true, supportsAllDrives: true,
      q: `trashed=false AND mimeType!='application/vnd.google-apps.shortcut' AND name!='.password' AND (${nameQ})`,
      fields: 'nextPageToken,files(id,driveId,name,mimeType,size,modifiedTime)',
      pageSize: this.authConfig.search_result_list_page_size,
      orderBy: 'folder,name,modifiedTime desc',
    };
    if (is_sd) { params.corpora = 'drive'; params.driveId = this.root.id; }
    else        { params.corpora = 'user'; }
    if (page_token) params.pageToken = page_token;
    const url = 'https://www.googleapis.com/drive/v3/files?' + enQuery(params);
    const res = await this.fetch200(url, await this.requestOptions());
    const obj = await res.json();
    return { nextPageToken: obj.nextPageToken||null, curPageIndex: page_index, data: obj };
  }

  async findParentFilesRecursion(child_id) {
    const gd_root_id    = this.root.id;
    const ud_real_root  = authConfig.user_drive_real_root_id;
    const is_user_drive = this.root_type === DriveFixedTerms.gd_root_type.user_drive;
    const drive_list    = authConfig.roots.map(r => r.id);
    const parent_files  = [];
    let meet_top = false;
    let drive_index_no = 0;

    const addParent = async (file) => {
      if (!file || !file.parents || file.parents.length === 0) return;
      const pid = file.parents[0];
      if (drive_list.includes(pid)) { meet_top = true; drive_index_no = drive_list.indexOf(pid); return; }
      const pf = await this.findItemById(pid);
      if (pf && pf.id) { parent_files.push(pf); await addParent(pf); }
    };

    const child = await this.findItemById(child_id);
    parent_files.push(child);
    await addParent(child);
    return meet_top ? [parent_files, drive_index_no] : null;
  }

  async findPathById(child_id) {
    let result;
    try { result = await this.findParentFilesRecursion(child_id); } catch(e) { return null; }
    if (!result) return null;
    const [p_files, drive_index_no] = result;
    if (!p_files || p_files.length === 0) return '';
    const is_folder = p_files[0].mimeType === DriveFixedTerms.folder_mime_type;
    let path = '/' + p_files.slice(0).map(f => encodeURIComponent(f.name)).reverse().join('/');
    if (is_folder) path += '/';
    return [path, drive_index_no];
  }
}

// ─────────────────────────────────────────────
//  DOWNLOAD HELPER
// ─────────────────────────────────────────────
var gds = [];
const _drive = new googleDrive(authConfig, 0);

async function download(id, range, inline) {
  const url  = `https://www.googleapis.com/drive/v3/files/${id}?alt=media`;
  const opt  = await _drive.requestOptions();
  if (range) opt.headers['Range'] = range;

  const file = await _drive.findItemById(id);
  if (!file || !file.name) {
    return new Response(JSON.stringify({error:'File not found'}), {
      status:500, headers:{'Content-Type':'application/json','Cache-Control':'max-age=3600'}
    });
  }

  let res;
  for (let i = 0; i < 3; i++) {
    res = await fetch(url, opt);
    if (res.ok) break;
    await sleep(800*(i+1));
  }

  if (res.ok) {
    const r = new Response(res.body, res);
    r.headers.set('Content-Disposition', inline ? 'inline' : `attachment; filename="${file.name}"`);
    r.headers.set('Content-Length', file.size || '');
    if (authConfig.enable_cors_file_down) r.headers.append('Access-Control-Allow-Origin','*');
    return r;
  }
  if (res.status === 404) return new Response(NOT_FOUND_HTML, { status:404, headers:{'Content-Type':'text/html'} });
  return new Response(await res.text(), { status: res.status });
}

// ─────────────────────────────────────────────
//  API REQUEST HANDLER
// ─────────────────────────────────────────────
async function apiRequest(request, gd, user_ip) {
  const url  = new URL(request.url);
  const path = url.pathname.replace(gd.url_path_prefix, '') || '/';

  if (path.endsWith('/')) {
    const body        = await request.json();
    const list_result = await gd.request_list_of_files(path, body.page_token || null, Number(body.page_index) || 0);
    list_result.data.files = await Promise.all(list_result.data.files.map(async file => {
      const { driveId, id, mimeType, ...rest } = file;
      return {
        ...rest, mimeType,
        id:      await encryptString(id),
        driveId: await encryptString(driveId || ''),
        link:    mimeType !== DriveFixedTerms.folder_mime_type ? await generateLink(id, user_ip) : null,
      };
    }));
    return new Response(JSON.stringify(list_result), {
      headers:{'Content-Type':'application/json;charset=UTF-8','Access-Control-Allow-Origin':'*'}
    });
  } else {
    const file = await gd.get_single_file(path);
    const { driveId, id, ...rest } = file;
    const out = { ...rest, id: await encryptString(id), driveId: await encryptString(driveId||''), link: await generateLink(id, user_ip) };
    return new Response(JSON.stringify(out), {
      headers:{'Content-Type':'application/json;charset=UTF-8','Access-Control-Allow-Origin':'*'}
    });
  }
}

async function handleSearch(request, gd, user_ip) {
  const body   = await request.json();
  const result = await gd.searchFilesinDrive(body.q || '', body.page_token || null, Number(body.page_index) || 0);
  if (result.data && result.data.files) {
    result.data.files = await Promise.all(result.data.files.map(async file => {
      const { driveId, id, ...rest } = file;
      return {
        ...rest, id: await encryptString(id), driveId: await encryptString(driveId||''),
        link: await generateLink(id, user_ip),
      };
    }));
  }
  return new Response(JSON.stringify(result), { headers:{'Content-Type':'application/json;charset=UTF-8','Access-Control-Allow-Origin':'*'} });
}

// ─────────────────────────────────────────────
//  MAIN REQUEST HANDLER
// ─────────────────────────────────────────────
async function handleRequest(request, event) {
  const region    = request.headers.get('cf-ipcountry') || '';
  const asn       = request.cf?.asn;
  const user_ip   = request.headers.get('CF-Connecting-IP') || '';
  const url       = new URL(request.url);
  const path      = url.pathname;

  // Block by region / ASN
  if (blocked_region.includes(region.toUpperCase()) || blocked_asn.includes(asn)) {
    return new Response(BLOCKED_HTML, { status:403, headers:{'Content-Type':'text/html'} });
  }

  // Logout
  if (path === '/logout') {
    const r = new Response('', {});
    r.headers.set('Set-Cookie', 'session=; HttpOnly; Secure; SameSite=Lax;');
    r.headers.set('Refresh', '1; url=/');
    return r;
  }

  // Login system
  if (authConfig.enable_login) {
    if (request.method === 'POST' && path === '/login') {
      const fd  = await request.formData();
      const u   = fd.get('username'), pw = fd.get('password');
      let found = false;
      for (const usr of authConfig.users_list) {
        if (usr.username === u && usr.password === pw) { found = true; break; }
      }
      if (!found) return new Response(JSON.stringify({ok:false}), { status:200, headers:{'Content-Type':'application/json'} });
      const exp = Date.now() + 86400000 * authConfig.login_days;
      const ses = `${await encryptString(u)}|${await encryptString(pw)}|${await encryptString(exp.toString())}`;
      return new Response(JSON.stringify({ok:true}), {
        status:200,
        headers:{
          'Content-Type':'application/json',
          'Set-Cookie':`session=${ses}; path=/; HttpOnly; Secure; SameSite=Lax`,
        }
      });
    }

    if (request.method === 'GET') {
      const cookie = request.headers.get('cookie') || '';
      if (!cookie.includes('session=')) return login();
      const ses = cookie.split('session=').pop().split(';').shift().trim();
      if (!ses || ses === 'null') return login();
      try {
        const exp = await decryptString(ses.split('|')[2]);
        if (Number(exp) < Date.now()) {
          const r = new Response('Session expired', {});
          r.headers.set('Set-Cookie','session=; HttpOnly; Secure; SameSite=Lax;');
          r.headers.set('Refresh','1; url=/');
          return r;
        }
      } catch(e) { return login(); }
    }
  }

  // Init drives
  if (gds.length === 0) {
    for (let i = 0; i < authConfig.roots.length; i++) {
      const gd = new googleDrive(authConfig, i);
      await gd.init();
      gds.push(gd);
    }
    await Promise.all(gds.map(g => g.initRootType()));
  }

  // Home → redirect to first drive
  if (path === '/') {
    return new Response('', { status:307, headers:{'Location':`${url.origin}/0:/`} });
  }

  // download.aspx
  if (path === '/download.aspx') {
    try {
      const file_enc   = url.searchParams.get('file');
      const expiry_enc = url.searchParams.get('expiry');
      const mac        = url.searchParams.get('mac');
      const file_id    = await decryptString(file_enc);
      const expiry     = await decryptString(expiry_enc);
      const ok = authConfig.enable_ip_lock && user_ip
        ? await checkintegrity(mac, await genIntegrity(`${file_id}|${expiry}|${user_ip}`))
        : await checkintegrity(mac, await genIntegrity(`${file_id}|${expiry}`));
      if (!ok) return new Response('Invalid Request', { status:401 });
      if (Number(expiry) < Date.now()) return new Response('Link expired', { status:410 });
      return download(file_id, request.headers.get('Range') || '', url.searchParams.get('inline') === 'true');
    } catch(e) {
      return new Response('Bad Request', { status:400 });
    }
  }

  // Drive routes: /0:command or /0:/path/
  const cmd_reg    = /^\/(\d+):([a-zA-Z0-9]+)(\/.*)?$/;
  const common_reg = /^\/\d+:\/.*$/;
  const cmdMatch   = cmd_reg.exec(path);

  if (cmdMatch) {
    const order   = Number(cmdMatch[1]);
    const command = cmdMatch[2];
    const gd      = (order >= 0 && order < gds.length) ? gds[order] : gds[0];

    if (command === 'search') {
      if (request.method === 'POST') return handleSearch(request, gd, user_ip);
      return new Response(buildMainHtml(gd.order, { is_search_page:true, root_type: gd.root_type }), {
        headers:{'Content-Type':'text/html; charset=utf-8'}
      });
    }
    if (command === 'findpath' && request.method === 'GET') {
      const id  = url.searchParams.get('id');
      try {
        const [fp, idx] = await gd.findPathById(id) || [];
        if (!fp) return new Response('Not found', { status:404 });
        return Response.redirect(`https://${url.hostname}/${idx}:${fp}`, 302);
      } catch(e) {
        return new Response('Error: ' + e.message, { status:500 });
      }
    }
  }

  if (path.match(common_reg)) {
    const order = Number(path.split('/')[1].replace(':',''));
    const gd    = (order >= 0 && order < gds.length) ? gds[order] : gds[0];

    if (request.method === 'POST') return apiRequest(request, gd, user_ip);

    const action = url.searchParams.get('a');

    // ── FEATURE: DEDICATED PLAYER LANDING VIEW PAGE ──
    if (action === 'view') {
      const filePath = path.slice(3);
      const file     = await gd.get_single_file(filePath);
      if (!file || !file.id) return new Response(NOT_FOUND_HTML, { status:404, headers:{'Content-Type':'text/html'} });
      
      const directDlPath = await generateLink(file.id, user_ip);
      const fullStreamUrl = url.origin + directDlPath + "&inline=true";
      
      return new Response(buildViewHtml(file, fullStreamUrl, gd.order), {
        headers:{'Content-Type':'text/html; charset=utf-8'}
      });
    }

    if (path.endsWith('/') || action != null) {
      return new Response(buildMainHtml(gd.order, { root_type: gd.root_type }), {
        headers:{'Content-Type':'text/html; charset=utf-8'}
      });
    }

    // Serve single file
    const filePath = path.slice(3);
    const file     = await gd.get_single_file(filePath);
    if (!file || !file.id) return new Response(NOT_FOUND_HTML, { status:404, headers:{'Content-Type':'text/html'} });
    return download(file.id, request.headers.get('Range') || '', url.searchParams.get('inline') === 'true');
  }

  return new Response('', { status:307, headers:{'Location':`${url.origin}/0:/`} });
}

// ─────────────────────────────────────────────
//  STRING PROTOTYPE PATCH
// ─────────────────────────────────────────────
String.prototype.trim = function(char) {
  if (char) {
      return this.replace(new RegExp('^\\'+char+'+|\\'+char+'+$', 'g'), '');
  }
  return this.replace(/^\s+|\s+$/g, '');
};

// ─────────────────────────────────────────────
//  ENTRY POINT
// ─────────────────────────────────────────────
addEventListener('fetch', event => {
  event.respondWith(
    handleRequest(event.request, event).catch(
      err => new Response('Worker Error: ' + err.stack, { status: 500 })
    )
  );
});
