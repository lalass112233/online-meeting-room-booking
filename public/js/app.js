/* 在线会议室预定系统 · 用户端 */
const $ = s => document.querySelector(s);
const h = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const WEEK = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
const NAV = [
  { id: "home", label: "首页", icon: "home" },
  { id: "book", label: "立即预约", icon: "calendar" },
  { id: "overview", label: "会议总览", icon: "grid" },
  { id: "mine", label: "我的", icon: "user" }
];

const state = {
  view: "home", prevView: "home", sub: "",
  config: null, rooms: [], bookings: [], stats: null, user: null,
  items: [], borrows: [],
  sessionToken: localStorage.getItem("session_token") || "",
  adminToken: localStorage.getItem("admin_token") || "",
  userId: "",
  pendingNav: null, loginPhone: "", loginPwd: "",
  selectedDate: todayStr(),
  roomQuery: "", overviewTab: "byRoom", overviewRoom: "", overviewDate: "today", overviewKw: "",
  dayViewDate: todayStr(), singleRoomId: "", singleStart: todayStr(),
  detailRoomId: "", detailDate: todayStr(), selStart: "", selEnd: "",
  bookingEditId: "", bookingBatch: false, bdId: "", editDate: "", editStart: "", editEnd: "", hist: [], _navIdx: 0,
  recordsTab: "all", recordsTitle: "会议室预定记录", recordsSelected: new Set(), recordsMine: false,
  heroIdx: 0
};

function todayStr(d) { d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function addDays(ds, n) { const [y, m, d] = ds.split("-").map(Number); const dt = new Date(y, m - 1, d); dt.setDate(dt.getDate() + n); return todayStr(dt); }
function fmtCN(ds) { const [y, m, d] = ds.split("-"); return Number(y) + "年" + Number(m) + "月" + Number(d) + "日"; }
function weekOf(ds) { const [y, m, d] = ds.split("-"); return WEEK[new Date(y, m - 1, d).getDay()]; }
function nowMin() { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
function toMin(t) { const [a, b] = String(t).split(":").map(Number); return a * 60 + b; }
function toTime(m) { return pad(Math.floor(m / 60)) + ":" + pad(m % 60); }
function overlaps(a1, a2, b1, b2) { return a1 < b2 && a2 > b1; }
function isAdminUser() { return !!(state.user && state.user.role === "admin"); }
function canApproveBooking(b) { return !!(b && b.status === "pending" && isAdminUser()); }
function activeBooking(b) { return !!(b && b.status !== "cancelled" && b.status !== "expired"); }
function slotStep() {
  const v = Number(state.config && state.config.org && state.config.org.slotMinutes);
  return [15, 30, 60].includes(v) ? v : 30;
}
// 按开放时间起点与后台粒度生成可预约时段（支持非整点开放时间）
function daySlots() {
  const org = state.config && state.config.org;
  if (!org) return [];
  const step = slotStep();
  const start = toMin(org.timeStart), end = toMin(org.timeEnd);
  const out = [];
  for (let m = start; m + step <= end; m += step) out.push({ start: m, end: m + step });
  return out;
}
function fmtBorrowTime(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
}
function maskPhone(p) { const s = String(p || ""); return s.length >= 7 ? s.slice(0, 3) + "****" + s.slice(-4) : s; }
function avatarColor(name) { const cs = ["#4F6EF7", "#00A896", "#F59E0B", "#EC4899", "#8B5CF6"]; let n = 0; for (const c of String(name || "")) n += c.charCodeAt(0); return cs[n % cs.length]; }
function initial(name) { return String(name || "?").slice(0, 1); }
function coverImg(room, cls) {
  return room && room.cover
    ? `<img src="/uploads/${h(room.cover)}" alt="${h(room.name)}">`
    : `<div class="${cls || ""}" style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:36px;background:linear-gradient(135deg,#D7F3EE,#BCE8E0)">🏢</div>`;
}
function icon(name) {
  const p = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-7h6v7"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/><path d="M8 14h2M14 14h2M8 18h2"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v3M14 20h3M20 20h1"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 1.8"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M2.6 20c0-3.5 2.8-5.6 6.4-5.6s6.4 2.1 6.4 5.6"/><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M18 14.8c2.2.7 3.5 2.5 3.5 5.2"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    chevL: '<path d="M15 5l-7 7 7 7"/>',
    chevR: '<path d="M9 5l7 7-7 7"/>',
    building: '<path d="M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M15 9h3a2 2 0 0 1 2 2v10M8 7h3M8 11h3M8 15h3M3 21h18"/>',
    box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3.3 8.3 12 13l8.7-4.7M12 13v9"/>',
    monitor: '<rect x="2" y="3" width="20" height="13" rx="2"/><path d="M8 21h8M12 16v5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    megaphone: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>',
    login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5M15 12H3"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    eye: '<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p[name] || ""}</svg>`;
}

/* ---------- 站点品牌（后台可配置） ---------- */
const DEFAULT_SITE_NAME = "在线会议室预定系统";
function siteName() { return (state.config && state.config.site && state.config.site.name) || DEFAULT_SITE_NAME; }
function siteLogo() { return (state.config && state.config.site && state.config.site.logo) || ""; }
function brandLogo(cls) {
  const u = siteLogo();
  return u ? `<span class="${cls} has-img"><img src="${h(u)}" alt=""></span>` : `<span class="${cls}">会</span>`;
}
function authBrandLogo() {
  const u = siteLogo();
  if (u) return `<span class="lg-logo has-img"><img src="${h(u)}" alt=""></span>`;
  return `<span class="lg-logo"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>`;
}

function authHeaders() {
  const h = {};
  if (state.sessionToken) h["x-session-token"] = state.sessionToken;
  if (state.adminToken) h["x-admin-token"] = state.adminToken;
  return h;
}
function clearAuthLocal() {
  state.sessionToken = "";
  state.adminToken = "";
  state.userId = "";
  state.user = null;
  try {
    localStorage.removeItem("session_token");
    localStorage.removeItem("admin_token");
    localStorage.removeItem("current_user_id");
    localStorage.removeItem("auth_logged_out");
  } catch (e) {}
}
async function api(url, opts = {}) {
  opts.headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
  if (state.sessionToken) opts.headers["x-session-token"] = state.sessionToken;
  else if (!state.adminToken) opts.headers["x-guest"] = "1";
  if (state.adminToken) opts.headers["x-admin-token"] = state.adminToken;
  const res = await fetch(url, opts);
  let data;
  try { data = await res.json(); } catch (e) { data = { error: "服务返回异常" }; }
  if (res.status === 401) {
    if (state.sessionToken) {
      state.sessionToken = ""; state.userId = ""; state.user = null;
      try { localStorage.removeItem("session_token"); } catch (e) {}
    }
    if (!state.sessionToken && state.adminToken) {
      state.adminToken = "";
      try { localStorage.removeItem("admin_token"); } catch (e) {}
    }
  }
  if (!res.ok) throw new Error(data.error || "请求失败");
  return data;
}

let toastTimer;
function toast(msg, type) {
  const t = $("#toast");
  t.textContent = msg;
  t.className = "toast" + (type ? " " + type : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("hidden"), 2600);
}

function openModal(html, center = false, sheet = false) {
  $("#modalRoot").innerHTML = `<div class="modal-mask ${center ? "center" : ""} ${sheet ? "sheet-mask" : ""}" onclick="if(event.target===this)closeModal()">${html}</div>`;
  document.body.style.overflow = "hidden";
}
function closeModal() { $("#modalRoot").innerHTML = ""; document.body.style.overflow = ""; }

async function loadAll() {
  try {
    const [cfg, rooms, bookings, stats, items] = await Promise.all([
      api("/api/config"), api("/api/rooms"), api("/api/bookings"), api("/api/stats"), api("/api/items")
    ]);
    state.config = cfg;
    document.title = siteName();
    state.user = cfg.currentUser || null;
    // 仅保留服务端确认有效的令牌：会话失效清 session_token，管理员令牌失效清 admin_token
    if (state.sessionToken && cfg.authVia !== "session") {
      state.sessionToken = "";
      try { localStorage.removeItem("session_token"); } catch (e) {}
    }
    if (state.adminToken && !cfg.adminAuthed) {
      state.adminToken = "";
      try { localStorage.removeItem("admin_token"); } catch (e) {}
    }
    state.userId = (state.sessionToken && state.user) ? state.user.id : "";
    state.rooms = rooms;
    state.bookings = mergeGuestBookings(bookings);
    state.stats = stats;
    state.items = items;
    try { state.borrows = (state.sessionToken || state.adminToken) ? await api("/api/borrows?mine=1") : []; } catch (e) { state.borrows = []; }
    if (state.overviewRoom && !rooms.some(r => r.id === state.overviewRoom)) state.overviewRoom = "";
    if (!state.singleRoomId || !rooms.some(r => r.id === state.singleRoomId)) state.singleRoomId = rooms[0] ? rooms[0].id : "";
    if (!state.detailRoomId && rooms.length) state.detailRoomId = rooms[0].id;
    render();
  } catch (e) {
    $("#page").innerHTML = `<div class="empty-state"><div class="ico">⚠️</div><p>加载失败：${h(e.message)}</p><button class="btn btn-primary" onclick="loadAll()">重试</button></div>`;
  }
}

function isLoggedIn() { return !!(state.sessionToken && state.user); }
function guestAllowed() { return !!(state.config && state.config.org && state.config.org.guestBooking); }
const GUEST_VIEWS = ["book", "detail", "overview", "booking", "bookingDetail"];
function canOpen(view) { return isLoggedIn() || ["home", "mine", "login", "register"].includes(view) || (guestAllowed() && GUEST_VIEWS.includes(view)); }

/* ---------- History API（手机返回键/N 返回上一屏，而不是直接退出站点） ---------- */
const HIST_KEYS = ["view", "prevView", "sub", "detailRoomId", "detailDate", "selStart", "selEnd", "bookingEditId", "bookingBatch", "editDate", "editStart", "editEnd", "bdId", "recordsTab", "recordsTitle", "recordsMine", "selectedDate", "roomQuery", "overviewTab", "overviewRoom", "overviewDate", "overviewKw", "dayViewDate", "singleRoomId", "singleStart"];
function historySnapshot() {
  const snap = {};
  HIST_KEYS.forEach(k => { snap[k] = state[k]; });
  snap.hist = state.hist.slice();
  snap.recordsSelected = Array.from(state.recordsSelected || []);
  snap.pendingNav = state.pendingNav || null;
  snap.bfDraft = state._bfDraft ? Object.assign({}, state._bfDraft) : null;
  return snap;
}
function restoreHistorySnapshot(snap) {
  if (!snap) return;
  HIST_KEYS.forEach(k => { if (Object.prototype.hasOwnProperty.call(snap, k)) state[k] = snap[k]; });
  state.hist = Array.isArray(snap.hist) ? snap.hist.slice() : [];
  state.recordsSelected = new Set(snap.recordsSelected || []);
  state.pendingNav = snap.pendingNav || null;
  state._bfDraft = snap.bfDraft || null;
}
function replaceHistoryState() {
  try {
    if (window.history && history.replaceState) history.replaceState({ mr: 1, idx: state._navIdx || 0, snap: historySnapshot() }, "");
  } catch (e) {}
}
function pushHistoryState() {
  state._navIdx = (state._navIdx || 0) + 1;
  try {
    if (window.history && history.pushState) history.pushState({ mr: 1, idx: state._navIdx, snap: historySnapshot() }, "");
  } catch (e) {}
}
function onPopState(ev) {
  const st = ev.state;
  if (!st || !st.mr) return;
  state._navIdx = Number(st.idx) || 0;
  restoreHistorySnapshot(st.snap);
  render();
  window.scrollTo(0, 0);
}

function go(view, opts = {}) {
  if (!canOpen(view)) {
    state.pendingNav = { view, opts };
    state.view = "login";
    pushHistoryState();
    render();
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }
  if (NAV.some(n => n.id === view)) state.hist = [];
  else if (state.view !== view) state.hist.push(state.view);
  state.prevView = state.hist.length ? state.hist[state.hist.length - 1] : (NAV.some(n => n.id === view) ? view : "home");
  state.view = view;
  if (opts.sub !== undefined) state.sub = opts.sub;
  if (opts.roomId) state.detailRoomId = opts.roomId;
  if (opts.date) state.detailDate = opts.date;
  if (opts.selStart) { state.selStart = opts.selStart; state.selEnd = opts.selEnd; }
  else if (view === "detail") { state.selStart = ""; state.selEnd = ""; }
  if (view === "booking") {
    if (opts.editId) state.bookingEditId = opts.editId;
    else { state.bookingEditId = ""; state.bookingBatch = false; state._bfDraft = null; }
  }
  if (opts.bookingId) state.bdId = opts.bookingId;
  if (opts.recordsTab) state.recordsTab = opts.recordsTab;
  if (opts.recordsTitle) state.recordsTitle = opts.recordsTitle;
  state.recordsSelected = new Set();
  state.recordsMine = !!opts.mine;
  pushHistoryState();
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function back() {
  if (state.view === "booking" && state.bookingEditId) { state.bookingEditId = ""; state.bookingBatch = false; state._bfDraft = null; }
  if ((state._navIdx || 0) > 0) { history.back(); return; }
  const to = state.hist.length ? state.hist.pop() : "home";
  state.view = to;
  state.prevView = state.hist.length ? state.hist[state.hist.length - 1] : "home";
  state.sub = "";
  render(); window.scrollTo(0, 0);
}

function render() {
  if (!canOpen(state.view)) { state.view = "login"; state.hist = []; }
  const shell = document.querySelector(".app-shell");
  if (shell) {
    shell.classList.toggle("auth-mode", state.view === "login" || state.view === "register");
    shell.classList.toggle("no-nav", state.view === "booking" || state.view === "bookingDetail");
  }
  renderTopbar();
  renderBottomNav();
  const page = $("#page");
  switch (state.view) {
    case "home": page.innerHTML = viewHome(); break;
    case "book": page.innerHTML = viewBook(); break;
    case "overview": page.innerHTML = viewOverview(); break;
    case "mine": page.innerHTML = viewMine(); break;
    case "detail": page.innerHTML = viewDetail(); break;
    case "booking": page.innerHTML = viewBooking(); break;
    case "bookingDetail": page.innerHTML = viewBookingDetail(); break;
    case "records": page.innerHTML = viewRecords(); break;
    case "sub": page.innerHTML = viewSub(); break;
    case "login": page.innerHTML = viewLogin(); break;
    case "register": page.innerHTML = viewRegister(); break;
    default: page.innerHTML = viewHome();
  }
  afterRender();
  replaceHistoryState();
}

function afterRender() {
  if (state.view !== "overview" || !state.config) return;
  const start = toMin(state.config.org.timeStart);
  if (state.overviewTab === "day" && state.dayViewDate === todayStr()) {
    const sc = document.getElementById("dayScroll");
    if (sc) sc.scrollLeft = Math.max(0, ((nowMin() - start) / 60) * 96 - 196);
  }
  if (state.overviewTab === "single") {
    const sc = document.getElementById("wkScroll");
    if (sc) sc.scrollTop = Math.max(0, ((nowMin() - start) / 30) * 32 - 130);
  }
}

function renderTopbar() {
  const titles = { home: "首页", book: "会议室列表", overview: "会议总览", mine: "我的", detail: "会议室详情", booking: state.bookingEditId ? "修改预定" : "会议室预约", bookingDetail: "会议室预约详情", records: state.recordsTitle, sub: subTitle(state.sub) };
  const isSub = ["detail", "booking", "bookingDetail", "records", "sub"].includes(state.view);
  $("#topbar").innerHTML = `
    ${isSub ? `<button class="back-btn mobile-only" onclick="back()" aria-label="返回">${icon("back")}</button>` : ""}
    <div class="brand">${brandLogo("logo")}<span>${h(siteName())}</span></div>
    <div class="title">${h(titles[state.view] || "")}</div>
    <nav class="desktop-nav">${NAV.map(n => `<button class="${state.view === n.id ? "active" : ""}" onclick="go('${n.id}')">${n.label}</button>`).join("")}</nav>
    <div class="top-actions">
      ${isSub ? `<button class="back-btn" onclick="back()" aria-label="返回">${icon("back")}</button>` : ""}
      <button type="button" class="i18n-top-btn" data-i18n-picker aria-label="语言" title="语言">${icon("globe")}</button>
      <span class="mini-pill">${h(state.config ? state.config.org.name : "星云科技")}</span>
    </div>`;
}

function renderBottomNav() {
  $("#bottomNav").innerHTML = NAV.map(n => `
    <button class="nav-item ${state.view === n.id ? "active" : ""}" onclick="go('${n.id}')">
      ${icon(n.icon)}<span>${n.label}</span>
    </button>`).join("");
}

function roomById(id) { return state.rooms.find(r => r.id === id); }
function bookingsFor(roomId, date) { return state.bookings.filter(b => b.roomId === roomId && b.date === date && activeBooking(b)); }
function isRoomBusyNow(roomId) {
  const t = nowMin(), today = todayStr();
  return state.bookings.some(b => b.roomId === roomId && b.date === today && activeBooking(b) && toMin(b.start) <= t && t < toMin(b.end));
}


/* ---------- Home shared (hero / date pill) ---------- */
function homeSlides() {
  const cfg = state.config || { carousel: [] };
  const rooms = state.rooms || [];
  const carousel = (cfg.carousel || []).filter(c => c.active !== false);
  let slides = carousel.filter(c => c.image).map(c => ({ img: c.image, title: c.title || "" }));
  if (!slides.length) slides = rooms.filter(r => r.cover).map(r => ({ img: "/uploads/" + r.cover, title: r.name }));
  if (!slides.length) slides = [{ img: "", title: siteName() }];
  return slides;
}
function homeHero(slides) {
  const idx = state.heroIdx % slides.length;
  const cur = slides[idx];
  return `<div class="gh-hero ${cur.img ? "" : "gh-hero-ph"}">
      ${cur.img ? `<img src="${h(cur.img)}" alt="${h(cur.title)}">` : `<span>${icon("building")}</span>`}
      ${slides.length > 1 ? `<div class="gh-dots">${slides.map((_, i) => `<i class="${i === idx ? "on" : ""}" onclick="event.stopPropagation();state.heroIdx=${i};render()"></i>`).join("")}</div>` : ""}
    </div>`;
}
function datePill(today) {
  return `<div class="gh-date"><b>${pad(Number(today.slice(5, 7))) + "." + today.slice(8, 10)}</b><span>${weekOf(today)}</span></div>`;
}
function openAdminBackend() { window.open("/admin.html", "_blank"); }
function openUserPc() { window.open("/", "_blank"); }
function myBookings() {
  const u = state.user || {};
  return (state.bookings || []).filter(b => b.bookerId === u.id || (b.bookerId == null && b.booker === u.name));
}
function upcomingMine() {
  const today = todayStr(), now = nowMin();
  return myBookings()
    .filter(b => activeBooking(b) && (b.date > today || (b.date === today && toMin(b.end) > now)))
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
}

/* ---------- Guest (not logged in) ---------- */
function guestPcEntry() {
  openModal(`<div class="modal cf-sheet pc-sheet" onclick="event.stopPropagation()">
    <div class="cf-ico pc-ico">${icon("monitor")}</div>
    <h3>PC 端预约</h3>
    <p>在电脑浏览器打开以下地址，即可在 PC 端预约会议室、查看会议周表</p>
    <div class="pc-url">${h(location.origin)}/</div>
    <div class="cf-btns"><button class="btn btn-outline" onclick="closeModal()">关闭</button><button class="btn btn-primary" onclick="openUserPc()">打开 PC 端</button></div>
  </div>`, false, true);
}
function viewGuestHome() {
  const today = todayStr();
  const slides = homeSlides();
  return `
    <div class="gh">
      ${homeHero(slides)}
      <button type="button" class="gh-notice" onclick="go('login')">
        <span class="gh-notice-ico">${icon("megaphone")}</span>
        <span class="gh-notice-txt">会议周表已支持导出图片和 Excel</span>
        <span class="gh-notice-go">查看周表 ›</span>
      </button>
      <div class="gh-card gh-greet">
        <div class="gh-greet-top">
          <span class="gh-ava">${icon("user")}</span>
          <div class="gh-hello">
            <h3>嗨，欢迎回来</h3>
            <span class="gh-pill">登录后查看所属公司</span>
          </div>
          ${datePill(today)}
        </div>
        <div class="gh-quote"><span>${icon("spark")}</span>预约会议，掌控时间的艺术</div>
      </div>
      <div class="gh-big">
        <button type="button" class="gh-bigcard" onclick="go('book')">
          <h3>预约会议室</h3><p>一键预约，轻松开会</p>
          <span class="gh-bigico">${icon("building")}</span>
        </button>
        <button type="button" class="gh-bigcard" onclick="go('sub',{sub:'items'})">
          <h3>我的物品</h3><p>查看自己领用的物品</p>
          <span class="gh-bigico">${icon("box")}</span>
        </button>
      </div>
      <div class="gh-small">
        <button type="button" class="gh-smallcard" onclick="go('sub',{sub:'pc'})">${icon("monitor")}<span>PC端预约</span></button>
        <button type="button" class="gh-smallcard" onclick="go('sub',{sub:'email'})">${icon("mail")}<span>邮件提醒</span></button>
      </div>
      <div class="gh-sec-hd"><h3>我的预约</h3><button type="button" onclick="go('records',{recordsTab:'all',recordsTitle:'会议室预定记录'})">查看全部</button></div>
      <div class="gh-card gh-mybook">
        <span class="gh-empico">${icon("calendar")}</span>
        <h4>登录后查看您的预约</h4>
        <p>登录后即可进入所属公司的会议室</p>
        <button type="button" class="gh-login-btn" onclick="go('login')">${icon("login")} 立即登录</button>
        <button type="button" class="gh-reg-link" onclick="go('register')">还没有账号？用邀请码注册 / 加入企业 ›</button>
      </div>
    </div>`;
}
function viewGuestMine() {
  const cfg = state.config || { org: { name: "星云科技", plan: "企业版" } };
  const org = cfg.org || {};
  return `
    <div class="gm">
      <div class="gm-card gm-login-card">
        <button type="button" class="gm-login-btn" onclick="go('login')">立即登录</button>
        <p>登录后进入你所在组织的会议室</p>
        <button type="button" class="gh-reg-link" onclick="go('register')">没有账号？用邀请码注册 / 加入企业 ›</button>
      </div>
      <div class="gm-card gm-list">
        <button type="button" class="gm-row" onclick="guestPcEntry()">
          <span class="gm-ico">${icon("monitor")}</span>
          <span class="gm-txt"><b>PC端预约</b><small>在电脑上预约会议室</small></span>
          <span class="gm-chev">${icon("chevR")}</span>
        </button>
        <button type="button" class="gm-row" onclick="openAdminBackend()">
          <span class="gm-ico gm-ico-admin">${icon("grid")}</span>
          <span class="gm-txt"><b>管理员入口</b><small>进入企业管理后台（仅管理员）</small></span>
          <span class="gm-chev">${icon("chevR")}</span>
        </button>
        <button type="button" class="gm-row" data-i18n-picker>
          <span class="gm-ico">${icon("globe")}</span>
          <span class="gm-txt"><b>语言</b></span>
          <span class="gm-val" data-i18n-native>${I18N.native()}</span>
          <span class="gm-chev">${icon("chevR")}</span>
        </button>
      </div>
      <div class="gm-foot">${h(siteName())} · ${h(org.plan || "企业版")}</div>
    </div>`;
}
function toggleUserPwd(btn) {
  const inp = document.getElementById("lgPwd");
  if (!inp) return;
  inp.type = inp.type === "password" ? "text" : "password";
  btn.classList.toggle("on", inp.type === "text");
}
function viewLogin() {
  const org = (state.config && state.config.org) || {};
  return `
    <div class="lg">
      <div class="lg-top">
        <div class="lg-brand">${authBrandLogo()}<span>${h(siteName())}</span></div>
        <h1>欢迎回来</h1>
        <p>登录后进入${h(org.name || "所属组织")}的会议室</p>
      </div>
      <form class="lg-form" onsubmit="loginUser(event)">
        <div class="lg-field">
          <label for="lgPhone">手机号</label>
          <input id="lgPhone" type="tel" maxlength="11" inputmode="numeric" placeholder="请输入手机号" autocomplete="username">
        </div>
        <div class="lg-field">
          <label for="lgPwd">密码</label>
          <div class="lg-pwd"><input id="lgPwd" type="password" placeholder="请输入密码" autocomplete="current-password"><button type="button" class="lg-eye" onclick="toggleUserPwd(this)" aria-label="显示或隐藏密码">${icon("eye")}</button></div>
        </div>
        <button class="lg-submit" type="submit">登 录</button>
        <div class="lg-alt">还没有账号？<button type="button" class="lg-alt-link" onclick="go('register')">用邀请码注册 / 加入企业 ›</button></div>
        <button class="lg-skip" type="button" onclick="go('home')">暂不登录，先看看</button>
      </form>
      <div class="lg-foot"><a class="lg-admin-link" href="/admin.html">我是管理员，前往管理后台登录 ›</a><span>${h(org.name || siteName())} · ${h(org.plan || "企业版")}</span></div>
    </div>`;
}

/* ---------- Register / Join by invite code ---------- */
function viewRegister() {
  const org = (state.config && state.config.org) || {};
  const depts = (state.config && state.config.departments) || [];
  return `
    <div class="lg rg">
      <div class="lg-top">
        <div class="lg-brand">${authBrandLogo()}<span>${h(siteName())}</span></div>
        <h1>加入${h(org.name || "企业")}</h1>
        <p>填写员工邀请码与个人信息，注册后即可预约会议室</p>
      </div>
      <form class="lg-form" onsubmit="registerUser(event)">
        <div class="lg-field">
          <label for="rgCode">员工邀请码 <i class="req">*</i></label>
          <input id="rgCode" maxlength="20" placeholder="请向管理员获取 6 位邀请码" autocomplete="off" value="${h(state.regCode || "")}">
        </div>
        <div class="lg-field">
          <label for="rgName">姓名 <i class="req">*</i></label>
          <input id="rgName" maxlength="20" placeholder="请输入真实姓名" autocomplete="name">
        </div>
        <div class="lg-field">
          <label for="rgPhone">手机号 <i class="req">*</i></label>
          <input id="rgPhone" type="tel" maxlength="11" inputmode="numeric" placeholder="11 位手机号，将作为登录账号" autocomplete="tel">
        </div>
        <div class="lg-field">
          <label for="rgDept">部门（选填）</label>
          <input id="rgDept" maxlength="20" list="rgDeptList" placeholder="如：项目部">
          <datalist id="rgDeptList">${depts.map(d => `<option value="${h(d.name)}"></option>`).join("")}</datalist>
        </div>
        <button class="lg-submit rg-submit" type="submit">注册并加入企业</button>
        <p class="lg-tip">加入后手机号即为登录账号，登录密码为组织统一密码（请向管理员获取，可在管理后台修改）</p>
      </form>
      <div class="lg-foot"><button type="button" class="lg-admin-link lg-plain" onclick="go('login')">已有账号？返回登录 ›</button><span>${h(org.name || siteName())} · ${h(org.plan || "企业版")}</span></div>
    </div>`;
}
async function registerUser(ev) {
  ev.preventDefault();
  const g = id => ((document.getElementById(id) || {}).value || "").trim();
  const inviteCode = g("rgCode"), name = g("rgName"), phone = g("rgPhone"), department = g("rgDept");
  if (!inviteCode) { toast("请填写员工邀请码", "error"); return; }
  if (!name) { toast("请填写姓名", "error"); return; }
  if (!/^1\d{10}$/.test(phone)) { toast("请输入正确的 11 位手机号", "error"); return; }
  const btn = ev.target.querySelector(".rg-submit");
  if (btn) { btn.disabled = true; btn.textContent = "正在加入…"; }
  try {
    const u = await api("/api/users/join", { method: "POST", body: JSON.stringify({ inviteCode, name, phone, department }) });
    if (!u.token) throw new Error("注册成功但未返回登录会话，请重新登录");
    state.sessionToken = u.token;
    state.userId = u.id;
    state.regCode = "";
    localStorage.setItem("session_token", u.token);
    localStorage.removeItem("current_user_id");
    localStorage.removeItem("auth_logged_out");
    toast("注册成功，已自动登录，欢迎 " + u.name, "success");
    const pd = state.pendingNav;
    state.pendingNav = null;
    state.view = "home"; state.hist = [];
    await loadAll();
    if (pd && pd.view && !["login", "register", "home"].includes(pd.view)) go(pd.view, pd.opts || {});
    else render();
  } catch (e) {
    if (btn) { btn.disabled = false; btn.textContent = "注册并加入企业"; }
    toast(e.message, "error");
  }
}

/* ---------- Home · 工作台首页（登录后） ---------- */
function viewHome() {
  if (!isLoggedIn() && !guestAllowed()) return viewGuestHome();
  const s = state.config ? state.config.org : { name: "星云科技", bookDaysAhead: 7, timeStart: "08:00", timeEnd: "19:00" };
  const carousel = (state.config && state.config.carousel) || [];
  const slide = carousel.length ? carousel[state.heroIdx % carousel.length] : { title: "智慧会议 · 高效协作", subtitle: "在线预约，随时掌握会议室使用状态" };
  const todayBookings = state.bookings.filter(b => b.date === todayStr() && activeBooking(b)).sort((a, b) => a.start.localeCompare(b.start));
  const dots = carousel.length > 1 ? `<div class="hero-dots">${carousel.map((_, i) => `<i class="${i === state.heroIdx % carousel.length ? "on" : ""}" onclick="state.heroIdx=${i};render()"></i>`).join("")}</div>` : "";

  return `
    <div class="hero">
      <div class="eyebrow">${h(s.name)} · ${h(s.plan || "企业版")}</div>
      <h1>${h(slide.title)}</h1>
      <p>${h(slide.subtitle)}</p>
      <button class="hero-btn" onclick="go('book')">立即预约会议室 →</button>
    </div>${dots}
    <button type="button" class="gh-notice home-notice" onclick="go('overview')">
      <span class="gh-notice-ico">${icon("megaphone")}</span>
      <span class="gh-notice-txt">会议周表已支持导出图片和 Excel</span>
      <span class="gh-notice-go">查看周表 ›</span>
    </button>
    <div class="stat-grid">
      <div class="stat-box"><div class="v">${state.stats ? state.stats.todayCount : 0}</div><div class="l">今日预约</div></div>
      <div class="stat-box"><div class="v">${state.rooms.length}</div><div class="l">会议室</div></div>
      <div class="stat-box"><div class="v">${state.stats ? state.stats.employeeCount : 0}</div><div class="l">员工数量</div></div>
      <div class="stat-box"><div class="v">${state.stats ? state.stats.totalHours : 0}<small>小时</small></div><div class="l">预约总时长</div></div>
    </div>
    <div class="section-hd"><h2>今日会议</h2><span class="link" onclick="go('overview')">查看总览 ›</span></div>
    <div class="card">
      ${todayBookings.length ? todayBookings.map(b => `
        <div class="meeting-item" onclick="openBookingDetail('${b.id}')">
          <span class="avatar" style="background:${avatarColor(b.booker)}">${h(initial(b.booker))}</span>
          <div class="info">
            <h4>${h(b.title)}</h4>
            <p>${h(b.roomName)} · ${b.start}-${b.end}</p>
            <div class="sub">${h(b.booker)} · ${h(b.phone ? maskPhone(b.phone) : "")}</div>
          </div>
          <div class="right"><span class="badge ${b.status}">${h(b.statusLabel)}</span></div>
        </div>`).join("") : `<div class="empty-state"><div class="ico">📋</div><p>今天还没有预约会议</p><button class="btn btn-outline btn-sm" onclick="go('book')">立即预约</button></div>`}
    </div>
    <div class="section-hd"><h2>会议室</h2><span class="link" onclick="go('book')">全部 ${state.rooms.length} 间 ›</span></div>
    <div class="quick-grid">
      ${state.rooms.map(r => `
        <div class="quick-room" onclick="go('detail',{roomId:'${r.id}',date:'${todayStr()}'})">
          <div class="thumb">${coverImg(r)}<span class="badge ${isRoomBusyNow(r.id) ? "busy" : "idle"}">${isRoomBusyNow(r.id) ? "使用中" : "空闲中"}</span></div>
          <div class="meta"><h4>${h(r.name)}</h4><p>👥 ${r.capacity}人 · ${h(r.location || "")}</p></div>
        </div>`).join("")}
    </div>
    <div class="no-more">没有更多数据了</div>`;
}

/* ---------- 个人中心模块（放在「我的」页） ---------- */
function personalMineBlocks() {
  const u = state.user || { name: "访客", role: "member" };
  const org = (state.config && state.config.org) || {};
  const today = todayStr();
  const mine = upcomingMine();
  const limit = 3;
  const shown = mine.slice(0, limit);
  const mineUrlArgs = "{recordsTab:'all',recordsTitle:'我的预约记录',mine:true}";
  const mineEmpty = `
      <div class="gh-card gh-mybook">
        <span class="gh-empico">${icon("calendar")}</span>
        <h4>您还没有会议预约</h4>
        <p>去预约会议室开始高效协作</p>
        <button type="button" class="gh-login-btn" onclick="go('book')">${icon("calendar")} 立即预约</button>
      </div>`;
  const mineList = shown.length ? `
      <div class="gh-card gh-bk-list">
        ${shown.map(b => `
        <button type="button" class="gh-bk" onclick="openBookingDetail('${b.id}')">
          <span class="gh-bk-date"><b>${Number(b.date.slice(8, 10))}</b><i>${Number(b.date.slice(5, 7))}月 ${weekOf(b.date)}</i></span>
          <span class="gh-bk-info"><b>${h(b.title)}</b><small>${h(b.roomName)} · ${b.start}-${b.end}</small></span>
          <span class="badge ${b.status}">${h(b.statusLabel)}</span>
        </button>`).join("")}
        ${mine.length > limit ? `<button type="button" class="gh-bk-more" onclick="go('records',${mineUrlArgs})">还有 ${mine.length - limit} 条预约，查看全部 ›</button>` : ""}
      </div>` : mineEmpty;
  return `
    <div class="gh gh-mine">
      <div class="gh-big">
        <button type="button" class="gh-bigcard" onclick="go('book')">
          <h3>预约会议室</h3><p>一键预约，轻松开会</p>
          <span class="gh-bigico">${icon("building")}</span>
        </button>
        <button type="button" class="gh-bigcard" onclick="go('sub',{sub:'items'})">
          <h3>我的物品</h3><p>查看自己领用的物品</p>
          <span class="gh-bigico">${icon("box")}</span>
        </button>
      </div>
      <div class="gh-small gh-small-3">
        <button type="button" class="gh-smallcard" onclick="go('sub',{sub:'pc'})">${icon("monitor")}<span>PC端预约</span></button>
        <button type="button" class="gh-smallcard" onclick="go('sub',{sub:'email'})">${icon("mail")}<span>邮件提醒</span></button>
        <button type="button" class="gh-smallcard" onclick="go('sub',{sub:'invite'})">${icon("users")}<span>邀请员工</span></button>
      </div>
      <div class="gh-sec-hd"><h3>我的预约</h3><button type="button" onclick="go('records',${mineUrlArgs})">查看全部</button></div>
      ${mineList}
    </div>`;
}

/* ---------- Book (Room List) ---------- */
function bookFilteredRooms() {
  const q = state.roomQuery.trim().toLowerCase();
  return state.rooms.filter(r => !q || r.name.toLowerCase().includes(q) || String(r.equipmentText || "").toLowerCase().includes(q));
}
function roomListHtml() {
  const list = bookFilteredRooms();
  const today = todayStr(), now = nowMin(), slots = daySlots();
  return list.length ? list.map(r => {
    const bs = bookingsFor(r.id, state.selectedDate).sort((a, b) => a.start.localeCompare(b.start));
    const busy = isRoomBusyNow(r.id);
    let cells = "";
    for (const sl of slots) {
      const booked = bs.some(b => overlaps(sl.start, sl.end, toMin(b.start), toMin(b.end)));
      const past = state.selectedDate === today && sl.start <= now;
      const label = sl.start % 60 === 0 ? String(Math.floor(sl.start / 60)) : "";
      cells += `<button class="hcell ${booked ? "on" : ""} ${past && !booked ? "past" : ""}" onclick="event.stopPropagation();go('detail',{roomId:'${r.id}',date:'${state.selectedDate}',selStart:'${toTime(sl.start)}',selEnd:'${toTime(sl.end)}'})"><span>${label}</span><i></i></button>`;
    }
    return `<div class="rb-card" onclick="go('detail',{roomId:'${r.id}',date:'${state.selectedDate}'})">
      <div class="rb-cover">${coverImg(r)}</div>
      <div class="rb-body">
        <div class="rb-title"><h3>${h(r.name)}</h3><span class="rstat ${busy ? "busy" : "idle"}">${busy ? "使用中" : "空闲中"}</span></div>
        <div class="rb-meta">
          <span class="mi">${icon("users")}${r.capacity}人间</span>
          ${bs.length ? `<span class="mi">${icon("file")}累计${bs.length}次预定</span>` : ""}
        </div>
        <div class="rb-hours">${cells}</div>
      </div>
    </div>`;
  }).join("") : `<div class="empty-state"><div class="ico">🔍</div><p>没有找到匹配的会议室</p></div>`;
}
function onRoomQuery(el) {
  state.roomQuery = el.value;
  const box = document.getElementById("roomList");
  if (box) box.innerHTML = roomListHtml();
}
function viewBook() {
  const s = state.config.org;
  const days = [];
  for (let i = 0; i < Math.min(s.bookDaysAhead, 14); i++) days.push(addDays(todayStr(), i));

  return `
    <div class="msearch rb-search">${icon("search")}<input type="text" placeholder="搜索会议室" value="${h(state.roomQuery)}" oninput="onRoomQuery(this)"></div>
    <div class="date-strip m-dates">${days.map(d => {
      const has = state.bookings.some(b => b.date === d && activeBooking(b));
      return `<button class="date-chip ${d === state.selectedDate ? "active" : ""} ${has ? "has-book" : ""}" onclick="state.selectedDate='${d}';render()">
        <div class="d">${Number(d.slice(8))}</div><div class="w">${weekOf(d)}</div></button>`;
    }).join("")}</div>
    <div class="rb-list" id="roomList">${roomListHtml()}</div>
    <div class="no-more">没有更多数据了</div>`;
}

/* ---------- Room Detail ---------- */
function viewDetail() {
  const room = roomById(state.detailRoomId) || state.rooms[0];
  if (!room) return `<div class="empty-state"><p>暂无会议室</p></div>`;
  const s = state.config.org;
  const facilities = state.config.facilities || [];
  const date = state.detailDate, today = todayStr(), now = nowMin();
  const days = [];
  for (let i = 0; i < Math.min(s.bookDaysAhead, 14); i++) days.push(addDays(today, i));
  if (!days.includes(date)) days.unshift(date);

  const bs = bookingsFor(room.id, date);
  let slots = "";
  for (const sl of daySlots()) {
    const booked = bs.some(b => overlaps(sl.start, sl.end, toMin(b.start), toMin(b.end)));
    const past = date === today && sl.start <= now;
    const sel = state.selStart && state.selStart === toTime(sl.start) && state.selEnd === toTime(sl.end);
    const withSel = state.selStart && overlaps(sl.start, sl.end, toMin(state.selStart), toMin(state.selEnd));
    const cls = booked ? "booked" : past ? "past" : (sel || withSel) ? "selected" : "free";
    const handler = (!booked && !past) ? `onclick="pickSlot(${sl.start},${sl.end})"` : "";
    slots += `<button class="slot-cell ${cls}" ${handler}>${booked
      ? `<span style="font-size:10px;opacity:.7">${toTime(sl.start)}</span><span class="lock">🔒</span>`
      : toTime(sl.start)}</button>`;
  }
  const dur = state.selStart ? Math.round((toMin(state.selEnd) - toMin(state.selStart)) / 6) / 10 : 0;
  const dayRecords = state.bookings.filter(b => b.roomId === room.id && b.date === today).sort((a, b) => a.start.localeCompare(b.start));

  return `
    <div class="card">
      <div class="detail-cover">${coverImg(room)}</div>
      <div class="detail-head">
        <div>
          <h2>${h(room.name)}</h2>
          <div class="meta"><span>🏢 ${h(room.location || s.name)}</span><span>👥 ${room.capacity}人间</span></div>
        </div>
        <button class="qr-entry" onclick="openQRModal('${room.id}')">
          <span class="qr-ico">${icon("qr")}</span>预约二维码
        </button>
      </div>
    </div>
    <div class="block-title">设备服务</div>
    <div class="card"><div class="facility-list">
      ${facilities.map(f => {
        const has = (room.equipment || []).includes(f);
        return `<div class="facility-item ${has ? "has" : ""}"><span class="mk">${has ? "✓" : "×"}</span>${h(f)}</div>`;
      }).join("")}
    </div></div>
    <div class="block-title">预定时间 <span class="teal" style="margin-left:auto;font-size:12px;font-weight:600">${date}</span></div>
    <div class="card">
      <div class="date-strip" style="padding:12px 14px 8px">
        ${days.map(d => `<button class="date-chip ${d === date ? "active" : ""}" onclick="state.detailDate='${d}';state.selStart='';state.selEnd='';render()">
          <div class="d"><span class="mon">${Number(d.slice(5, 7))}月</span><b>${Number(d.slice(8))}</b></div><div class="w">${d === today ? "今天" : weekOf(d)}</div></button>`).join("")}
      </div>
      <div class="slot-grid">${slots}</div>
      <div class="slot-legend">
        <span><i class="free"></i>可预定</span><span><i class="booked"></i>不可预约</span>
        <span><i class="now"></i>预约中</span><span><i class="sel"></i>已选择</span>
      </div>
      <div class="notice-box" style="text-align:center;color:var(--text-3)">点击开始和结束时间，选择连续时段</div>
    </div>
    <div class="block-title">预定须知</div>
    <div class="card card-pad" style="font-size:12px;color:var(--text-2);line-height:1.9">${h(s.notice)}</div>
    <div class="block-title">预订记录 <span class="muted" style="margin-left:auto;font-size:11px">${state.user && state.user.role === "admin" ? "您是管理员，展示 " + today + " 的预定记录和联系方式" : ""} 共 ${dayRecords.length} 条</span></div>
    <div class="card">
      ${dayRecords.length ? dayRecords.map(b => `
        <div class="meeting-item" onclick="openBookingDetail('${b.id}')" style="border-left:3px solid var(--primary)">
          <div class="info">
            <div class="row-between" style="margin-bottom:4px"><b>${b.start} - ${b.end} <span class="muted">${b.durationHours}小时</span></b><span class="badge ${b.status}">${h(b.statusLabel)}</span></div>
            <p>${h(b.booker)} · ${h(b.phone || "")}</p>
            <div class="sub">会议主题：${h(b.title)}</div>
          </div>
        </div>`).join("") : `<div class="empty-state" style="padding:22px"><p>当日暂无预订记录</p></div>`}
    </div>
    <div class="detail-bar">
      <div class="dur">预定时长 <b>${dur}</b> 小时</div>
      <button class="btn btn-primary" ${dur ? "" : "disabled"} onclick="go('booking')">确认预定</button>
    </div>`;
}

function pickSlot(st, en) {
  const start = toTime(st), end = toTime(en);
  if (!state.selStart) { state.selStart = start; state.selEnd = end; render(); return; }
  if (state.selStart === start && state.selEnd === end) { state.selStart = ""; state.selEnd = ""; render(); return; }
  const ns = Math.min(toMin(state.selStart), st), ne = Math.max(toMin(state.selEnd), en);
  const room = roomById(state.detailRoomId), bs = bookingsFor(room.id, state.detailDate);
  const blocked = bs.some(b => overlaps(ns, ne, toMin(b.start), toMin(b.end)));
  if (blocked || ne - ns > 6 * 60) { state.selStart = start; state.selEnd = end; toast("已重新选择时段"); }
  else { state.selStart = toTime(ns); state.selEnd = toTime(ne); }
  render();
}

/* ---------- Overview ---------- */
function emptyClip() {
  return `<svg class="empty-clip" viewBox="0 0 48 48" width="40" height="40" fill="none" aria-hidden="true">
    <rect x="9" y="9" width="30" height="35" rx="4" fill="#F5E4D2" stroke="#DDB48F" stroke-width="1.4"/>
    <rect x="15" y="6" width="18" height="9" rx="2.5" fill="#E8A96B"/>
    <rect x="16" y="19" width="16" height="2.2" rx="1.1" fill="#CFA079"/>
    <rect x="16" y="25" width="16" height="2.2" rx="1.1" fill="#CFA079"/>
    <rect x="16" y="31" width="11" height="2.2" rx="1.1" fill="#CFA079"/>
  </svg>`;
}

function viewOverview() {
  const tabs = [["single", "单会议室周表"], ["multi", "多会议室周表"], ["day", "日视图"], ["byRoom", "按会议室"]];
  if (!tabs.some(t => t[0] === state.overviewTab)) state.overviewTab = "byRoom";
  return `
    <div class="ov-tabs">${tabs.map(([id, label]) => `<button class="ov-tab ${state.overviewTab === id ? "on" : ""}" onclick="state.overviewTab='${id}';render()">${label}</button>`).join("")}</div>
    ${state.overviewTab === "byRoom" ? overviewByRoom()
      : state.overviewTab === "day" ? overviewDay()
      : state.overviewTab === "multi" ? overviewMulti()
      : overviewSingle()}`;
}

function overviewByRoom() {
  const dateOpts = [["today", "今天"], ["tomorrow", "明天"], ["week", "未来7天"], ["all", "全部日期"]];
  const selRoom = state.overviewRoom ? state.rooms.find(r => r.id === state.overviewRoom) : null;
  const dateLabel = (dateOpts.find(x => x[0] === state.overviewDate) || dateOpts[0])[1];
  return `
    <div class="ov-card ov-search-card">
      <div class="msearch">${icon("search")}<input type="text" placeholder="搜索会议主题/预约人/手机号" value="${h(state.overviewKw || "")}" oninput="onOverviewKw(this)"></div>
      <div class="ov-filters">
        <label class="ovf ovf-room"><span class="ovf-t">${h(selRoom ? selRoom.name : "全部会议室")}<i>▾</i></span>
          <select onchange="state.overviewRoom=this.value;render()"><option value="">全部会议室</option>${state.rooms.map(r => `<option value="${r.id}" ${state.overviewRoom === r.id ? "selected" : ""}>${h(r.name)}</option>`).join("")}</select></label>
        <label class="ovf ovf-date"><span class="ovf-t">${dateLabel}<i>▾</i></span>
          <select onchange="state.overviewDate=this.value;render()">${dateOpts.map(([v, l]) => `<option value="${v}" ${state.overviewDate === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      </div>
    </div>
    <div class="ov-rooms" id="ovRooms">${overviewRoomsHtml()}</div>
    <div class="no-more">没有更多数据了</div>`;
}
function onOverviewKw(el) {
  state.overviewKw = el.value;
  const box = document.getElementById("ovRooms");
  if (box) box.innerHTML = overviewRoomsHtml();
}
function overviewRoomsHtml() {
  const today = todayStr(), tomorrow = addDays(today, 1);
  const kw = (state.overviewKw || "").trim().toLowerCase();
  const rooms = state.rooms.filter(r => !state.overviewRoom || r.id === state.overviewRoom);
  return rooms.map(r => {
    let bs = state.bookings.filter(b => b.roomId === r.id && activeBooking(b));
    if (state.overviewDate === "today") bs = bs.filter(b => b.date === today);
    else if (state.overviewDate === "tomorrow") bs = bs.filter(b => b.date === tomorrow);
    else if (state.overviewDate === "week") bs = bs.filter(b => b.date >= today && b.date <= addDays(today, 6));
    if (kw) bs = bs.filter(b => [b.title, b.booker, b.phone, b.roomName].some(x => String(x || "").toLowerCase().includes(kw)));
    bs.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    return `<div class="ov-room">
      <div class="ov-room-hd"><h3>${h(r.name)}</h3><span class="ov-count"><i>${bs.length}</i>个预约</span></div>
      ${bs.length ? bs.map(b => `
        <div class="ov-bk" onclick="openBookingDetail('${b.id}')">
          <div class="ov-bk-who"><span class="avatar" style="background:${b.avatarColor || avatarColor(b.booker)}">${h(initial(b.booker))}</span><b>${h(b.booker)}</b></div>
          <div class="ov-bk-info">
            <div class="ov-bk-date"><em>${weekOf(b.date)}</em><strong>${Number(b.date.slice(5, 7))}月${Number(b.date.slice(8))}日</strong></div>
            <div class="ov-bk-line">${b.start}-${b.end} ${b.durationHours}小时</div>
            <div class="ov-bk-line">会议主题：${h(b.title)}</div>
            <div class="ov-bk-line">联系电话 ${h(b.phone || "-")}</div>
          </div>
          <span class="ov-bk-chev">›</span>
        </div>`).join("")
      : `<div class="ov-empty">${emptyClip()}<h4>暂无预约</h4><p>还没有人预约这间会议室</p><button class="ov-empty-btn" onclick="go('detail',{roomId:'${r.id}',date:'${today}'})">立即预约</button></div>`}
    </div>`;
  }).join("");
}

function overviewDay() {
  const s = state.config.org;
  const d = state.dayViewDate, today = todayStr();
  const start = toMin(s.timeStart), end = toMin(s.timeEnd), span = end - start;
  const hours = [];
  for (let m = start; m < end; m += 60) hours.push(toTime(m));
  const run = Math.max(0, Math.min(100, ((nowMin() - start) / span) * 100));
  const showNow = d === today && nowMin() >= start && nowMin() <= end;
  const nowStr = toTime(nowMin());
  return `
    <div class="ov-card day-card">
      <div class="day-ctl">
        <label class="day-date"><span>日期：</span><b>${d}</b><i>▾</i><input type="date" value="${d}" onchange="state.dayViewDate=this.value;render()"></label>
        <div class="day-seg">
          <button class="${d === addDays(today, -1) ? "on" : ""}" onclick="state.dayViewDate='${addDays(today, -1)}';render()">昨天</button>
          <button class="${d === today ? "on" : ""}" onclick="state.dayViewDate='${today}';render()">今天</button>
          <button class="${d === addDays(today, 1) ? "on" : ""}" onclick="state.dayViewDate='${addDays(today, 1)}';render()">明天</button>
        </div>
      </div>
      <div class="day-inner">
        <div class="day-hd"><span class="day-ico">${icon("clock")}</span><b>全天时间轴 ${s.timeStart}–${s.timeEnd}</b></div>
        <div class="day-scroll" id="dayScroll">
          <div class="day-grid">
            <div class="day-row day-head">
              <div class="day-stick day-corner">会议室</div>
              <div class="day-hours">${hours.map(t => `<div class="day-hour">${t}</div>`).join("")}${showNow ? `<span class="day-now-tag" style="left:${run}%">${nowStr}</span>` : ""}</div>
            </div>
            ${state.rooms.map(r => {
              const bs = state.bookings.filter(b => b.roomId === r.id && b.date === d && activeBooking(b)).sort((a, b) => a.start.localeCompare(b.start));
              return `<div class="day-row">
                <div class="day-stick day-room">
                  <h4>${h(r.name)}</h4>
                  <p>${h(s.name)}</p>
                  <p>容纳 ${r.capacity} 人</p>
                  <div class="day-cnt"><b>${bs.length}</b> 个预约</div>
                </div>
                <div class="day-track">
                  ${hours.map(() => `<div class="day-cell"></div>`).join("")}
                  ${bs.map(b => {
                    const left = ((toMin(b.start) - start) / span) * 100;
                    const width = ((toMin(b.end) - toMin(b.start)) / span) * 100;
                    return `<div class="day-blk" style="left:${left}%;width:${width}%" onclick="openBookingDetail('${b.id}')">
                      <b>${b.start}–${b.end}</b><span>${h(b.title)}</span>
                    </div>`;
                  }).join("")}
                  ${showNow ? `<span class="day-now-line" style="left:${run}%"></span>` : ""}
                </div>
              </div>`;
            }).join("")}
          </div>
        </div>
        <div class="day-foot"><span>左右滑动查看全天</span><span>点击预约查看详情</span></div>
      </div>
    </div>`;
}

function overviewMulti() {
  const today = todayStr(), days = [];
  for (let i = 0; i < 7; i++) days.push(addDays(today, i));
  return `
    <div class="ov-card wk-card">
      <div class="wk-inner">
        <div class="wk-top"><span class="wk-hours"><span class="wk-hico">${icon("clock")}</span><b>多会议室周表</b></span><span class="wk-hint">${Number(days[0].slice(5, 7))}/${Number(days[0].slice(8))} – ${Number(days[6].slice(5, 7))}/${Number(days[6].slice(8))}</span></div>
        <div class="mx-wrap"><table class="mx-tbl">
          <thead><tr><th class="mx-corner">会议室</th>${days.map(d => `<th class="${d === today ? "today" : ""}"><b>${Number(d.slice(5, 7))}/${Number(d.slice(8))}</b><span>${weekOf(d)}</span></th>`).join("")}</tr></thead>
          <tbody>${state.rooms.map(r => `<tr><td class="mx-room">${h(r.name)}</td>${days.map(d => {
            const bs = bookingsFor(r.id, d).sort((a, b) => a.start.localeCompare(b.start));
            return `<td>${bs.length ? bs.map(b => `<span class="mx-blk" onclick="state.dayViewDate='${d}';state.overviewTab='day';render()"><b>${b.start}</b>${h(b.title)}</span>`).join("") : `<span class="mx-empty">空闲</span>`}</td>`;
          }).join("")}</tr>`).join("")}</tbody>
        </table></div>
        <div class="day-foot"><span>左右滑动查看整周</span><span>点击预约查看当日时间轴</span></div>
      </div>
    </div>`;
}

function shiftSingle(n) { state.singleStart = addDays(state.singleStart || todayStr(), n); render(); }

function overviewSingle() {
  const s = state.config.org;
  const r = roomById(state.singleRoomId) || state.rooms[0];
  if (!r) return `<div class="empty-state"><p>暂无会议室</p></div>`;
  const start0 = state.singleStart || todayStr();
  const today = todayStr();
  const days = [];
  for (let i = 0; i < 7; i++) days.push(addDays(start0, i));
  const from = days[0], to = days[6];
  const start = toMin(s.timeStart), end = toMin(s.timeEnd), step = 30, rowH = 32;
  const slots = [];
  for (let m = start; m < end; m += step) slots.push(m);
  const bs = state.bookings.filter(b => b.roomId === r.id && b.date >= from && b.date <= to && activeBooking(b));
  const rangeLabel = `${Number(from.slice(5, 7))}/${Number(from.slice(8))} – ${Number(to.slice(5, 7))}/${Number(to.slice(8))}`;
  return `
    <div class="ov-card wk-card">
      <div class="wk-rooms">${state.rooms.map(x => `<button class="wk-rtab ${x.id === r.id ? "on" : ""}" onclick="state.singleRoomId='${x.id}';render()">${h(x.name)}</button>`).join("")}</div>
      <div class="wk-ctl">
        <button class="wk-arrow" onclick="shiftSingle(-7)" aria-label="上一周">${icon("chevL")}</button>
        <label class="wk-range">${icon("calendar")}<b>${rangeLabel}</b><i>▾</i><input type="date" value="${start0}" onchange="if(this.value){state.singleStart=this.value;render()}"></label>
        <button class="wk-arrow" onclick="shiftSingle(7)" aria-label="下一周">${icon("chevR")}</button>
        <span class="sp"></span>
        <button class="wk-exp" onclick="exportSingleWeekImage()">导出图片</button>
        <button class="wk-exp" onclick="exportSingleWeekExcel()">导出 Excel</button>
      </div>
      <div class="wk-inner">
        <div class="wk-top"><span class="wk-hours"><span class="wk-hico">${icon("clock")}</span><b>${s.timeStart}–${s.timeEnd}</b></span><span class="wk-hint">上下滑动看时段 · 左右滑动看整周 · 点击预约看详情</span></div>
        <div class="wk-scroll" id="wkScroll">
          <div class="wk-grid" style="--rh:${rowH}px">
            <div class="wk-th wk-corner">时间</div>
            ${days.map(d => `<div class="wk-th wk-day ${d === today ? "today" : ""}"><b>${Number(d.slice(5, 7))}/${Number(d.slice(8))}</b><span>${weekOf(d)}</span></div>`).join("")}
            <div class="wk-times">${slots.map(m => `<div class="wk-time">${toTime(m)}</div>`).join("")}</div>
            ${days.map(d => {
              const dayBs = bs.filter(b => b.date === d);
              return `<div class="wk-col">
                ${slots.map(() => `<div class="wk-cell"></div>`).join("")}
                ${dayBs.map(b => {
                  const top = ((toMin(b.start) - start) / step) * rowH + 1;
                  const hgt = Math.max(rowH - 2, ((toMin(b.end) - toMin(b.start)) / step) * rowH - 2);
                  return `<div class="wk-blk" style="top:${top}px;height:${hgt}px" onclick="openBookingDetail('${b.id}')">
                    <span>${b.start}–${b.end}</span><b>${h(b.title)}</b><em>${h(b.roomName)}</em></div>`;
                }).join("")}
              </div>`;
            }).join("")}
          </div>
        </div>
      </div>
    </div>`;
}

function roundRect(ctx, x, y, w, hh, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + hh, r);
  ctx.arcTo(x + w, y + hh, x, y + hh, r);
  ctx.arcTo(x, y + hh, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

async function downloadExport(query, filename, okMsg) {
  const res = await fetch("/api/bookings/export?" + query, { headers: authHeaders() });
  if (!res.ok) {
    let d = {};
    try { d = await res.json(); } catch (e) {}
    throw new Error(d.error || "导出失败");
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 1000);
  toast(okMsg || "正在导出 Excel", "success");
}
async function exportSingleWeekExcel() {
  const r = roomById(state.singleRoomId) || state.rooms[0];
  if (!r) return;
  if (!await ensureAdmin()) return;
  const start0 = state.singleStart || todayStr();
  const q = new URLSearchParams({ format: "xls", roomId: r.id, from: start0, to: addDays(start0, 6) });
  try { await downloadExport(q.toString(), r.name + "-周预定表.xls"); } catch (e) { toast(e.message, "error"); }
}

function exportSingleWeekImage() {
  const s = state.config.org, r = roomById(state.singleRoomId) || state.rooms[0];
  if (!r) return;
  const start0 = state.singleStart || todayStr();
  const days = [];
  for (let i = 0; i < 7; i++) days.push(addDays(start0, i));
  const start = toMin(s.timeStart), end = toMin(s.timeEnd), step = 30, rh = 30;
  const rows = Math.ceil((end - start) / step);
  const x0 = 76, colW = 142, top = 108;
  const W = x0 + colW * 7 + 16, H = top + rh * rows + 26;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#16202B"; ctx.font = "bold 20px 'Microsoft YaHei',sans-serif";
  ctx.fillText(s.name + " · " + r.name + " 周预定表", 20, 34);
  ctx.fillStyle = "#8A94A3"; ctx.font = "13px 'Microsoft YaHei',sans-serif";
  ctx.fillText(days[0] + " 至 " + days[6] + "（" + s.timeStart + "–" + s.timeEnd + "）", 20, 58);
  ctx.fillStyle = "#EFF5F6"; ctx.fillRect(0, 76, W, 44);
  ctx.fillStyle = "#7C8794"; ctx.font = "12px 'Microsoft YaHei',sans-serif";
  ctx.fillText("时间", 14, 103);
  days.forEach((d, i) => {
    const cx = x0 + colW * i + colW / 2;
    ctx.textAlign = "center";
    ctx.fillStyle = d === todayStr() ? "#0FA8A0" : "#1B2430";
    ctx.font = "bold 15px 'Microsoft YaHei',sans-serif";
    ctx.fillText(Number(d.slice(5, 7)) + "/" + Number(d.slice(8)), cx, 95);
    ctx.fillStyle = "#7C8794"; ctx.font = "11px 'Microsoft YaHei',sans-serif";
    ctx.fillText(weekOf(d), cx, 112);
    ctx.textAlign = "left";
  });
  for (let i = 0; i <= rows; i++) {
    const y = top + i * rh;
    ctx.strokeStyle = "#E9EDF0"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke();
    if (i < rows) { ctx.fillStyle = "#3E4A57"; ctx.font = "11px 'Microsoft YaHei',sans-serif"; ctx.fillText(toTime(start + i * step), 12, y + 19); }
  }
  for (let i = 0; i <= 7; i++) { const x = x0 + i * colW; ctx.beginPath(); ctx.moveTo(x + 0.5, 76); ctx.lineTo(x + 0.5, top + rows * rh); ctx.stroke(); }
  days.forEach((d, di) => state.bookings.filter(b => b.roomId === r.id && b.date === d && activeBooking(b)).forEach(b => {
    const y = top + ((toMin(b.start) - start) / step) * rh + 2;
    const hh = Math.max(20, ((toMin(b.end) - toMin(b.start)) / step) * rh - 4);
    const x = x0 + di * colW + 3;
    ctx.fillStyle = "#FFE6CF"; roundRect(ctx, x, y, colW - 6, hh, 6); ctx.fill();
    ctx.fillStyle = "#8A4A12"; ctx.font = "bold 11px 'Microsoft YaHei',sans-serif";
    ctx.fillText(b.start + "–" + b.end, x + 8, y + 15);
    ctx.font = "bold 12px 'Microsoft YaHei',sans-serif";
    ctx.fillText(String(b.title || "").slice(0, 9), x + 8, y + 31);
  }));
  const a = document.createElement("a");
  a.href = c.toDataURL("image/png");
  a.download = r.name + "-周预定表.png";
  document.body.appendChild(a); a.click(); a.remove();
  toast("已导出周表图片", "success");
}

/* ---------- Mine · 普通用户个人中心 ---------- */
function viewMine() {
  if (!isLoggedIn()) return viewGuestMine();
  const u = state.user || { name: "访客", role: "member" };
  const org = state.config.org;
  const isAdmin = u.role === "admin";
  const svc = [
    ["扫一扫", "📷", "svc-blue", "go('sub',{sub:'scan'})"],
    ["意见反馈", "💬", "svc-purple", "go('sub',{sub:'feedback'})"],
    ["数据导出", "⬇️", "svc-purple", "exportCSV()"],
    ["会员权益", "⭐", "svc-teal", "go('sub',{sub:'membership'})"]
  ];
  const grid = arr => arr.map(([label, ico, cl, fn]) => `<div class="service-item" onclick="${fn}"><span class="s-ico ${cl}">${ico}</span><span>${label}</span></div>`).join("");
  return `
    <div class="mine-page">
      <div class="mine-hero">
        <div class="mine-profile">
          <span class="avatar" style="background:${u.avatarColor || avatarColor(u.name)}">${h(initial(u.name))}</span>
          <div class="mine-who"><h2>${h(u.name)} ${isAdmin ? '<span class="role-tag">管理员</span>' : ""}</h2><p>${h(org.name)} · ${h(u.department || "员工")}</p></div>
          <div class="mine-side">
            ${datePill(todayStr())}
            <span class="edit-link" onclick="go('sub',{sub:'profile'})">个人信息 ›</span>
          </div>
        </div>
        <div class="invite-bar">
          <span class="code">员工邀请码 <b>${h(org.inviteCode)}</b><button class="copy-ico" onclick="copyText('${h(org.inviteCode)}')">${icon("copy")}</button></span>
          <button class="btn btn-primary btn-sm" onclick="go('sub',{sub:'invite'})">邀请员工</button>
        </div>
        <div class="mine-quote"><span>${icon("spark")}</span>预约会议，掌控时间的艺术</div>
      </div>
      ${personalMineBlocks()}
      <div class="section-hd"><h2>我的服务</h2></div>
      <div class="card"><div class="service-grid">${grid(svc)}</div></div>
      <div class="section-hd"><h2>我的设置</h2></div>
      <div class="gm-card gm-list">
        <button type="button" class="gm-row" onclick="go('sub',{sub:'profile'})">
          <span class="gm-ico">${icon("user")}</span>
          <span class="gm-txt"><b>个人资料</b><small>姓名、手机号、部门</small></span>
          <span class="gm-chev">${icon("chevR")}</span>
        </button>
        <button type="button" class="gm-row" data-i18n-picker>
          <span class="gm-ico">${icon("globe")}</span>
          <span class="gm-txt"><b>语言</b></span>
          <span class="gm-val" data-i18n-native>${I18N.native()}</span>
          <span class="gm-chev">${icon("chevR")}</span>
        </button>
        ${isAdmin ? `<button type="button" class="gm-row gm-row-admin" onclick="openAdminBackend()">
          <span class="gm-ico gm-ico-admin">${icon("grid")}</span>
          <span class="gm-txt"><b>管理后台 <i class="adm-tag">管理员</i></b><small>会议室、员工、审批与统计</small></span>
          <span class="gm-go">进入 ›</span>
        </button>` : ""}
      </div>
      <button class="logout-btn" onclick="logout()">退出登录</button>
      <div class="foot-note">${h(org.name)} · ${h(org.plan || "企业版")}</div>
    </div>`;
}

function subTitle(sub) {
  const m = {
    scan: "扫一扫", pc: "PC端预约", feedback: "意见反馈", items: "我的物品",
    manageItems: "物品管理", manageRooms: "会议室管理", contacts: "企业通讯录",
    carousel: "首页轮播图", membership: "会员功能", invite: "邀请员工",
    profile: "个人信息", email: "绑定邮箱", settings: "系统设置"
  };
  return m[sub] || "详情";
}

/* ---------- Records ---------- */
function viewRecords() {
  const tabs = [["all", "全部"], ["pending", "待审核"], ["upcoming", "未开始"], ["ongoing", "进行中"], ["ended", "已结束"], ["expired", "已过期"], ["cancelled", "已取消"]];
  const myUid = state.userId;
  const src = state.recordsMine ? state.bookings.filter(b => b.bookerId === myUid) : state.bookings;
  let counts = {};
  if (state.recordsMine) { counts.all = src.length; src.forEach(b => { counts[b.status] = (counts[b.status] || 0) + 1; }); }
  else counts = state.stats ? state.stats.statusCounts : {};
  const list = src.filter(b => state.recordsTab === "all" || b.status === state.recordsTab);
  const selCount = state.recordsSelected.size;
  return `
    <div class="status-tabs">${tabs.map(([k, l]) => `<button class="status-tab ${state.recordsTab === k ? "active" : ""}" onclick="state.recordsTab='${k}';state.recordsSelected.clear();render()"><span class="n">${counts[k] || 0}</span>${l}</button>`).join("")}</div>
    <div class="records-toolbar">
      <span class="muted">共 ${list.length} 条${state.recordsMine ? "我的预约" : "预约"} · 按时间倒序</span>
      ${selCount ? `<button class="btn btn-danger-outline btn-sm" onclick="batchCancel()">批量取消 (${selCount})</button>` : ""}
      <button class="btn btn-ghost btn-sm" onclick="exportCSV()">⬇ 导出预约记录</button>
    </div>
    ${list.length ? list.map(b => {
      const r = roomById(b.roomId);
      return `<div class="record-card">
        <div class="record-top">
          <div><h4>${h(b.roomName)}</h4><p>${h(b.title)}</p></div>
          <span class="badge ${b.status}">${h(b.statusLabel)}</span>
        </div>
        <div class="record-main">
          <div class="record-thumb">${r && r.cover ? `<img src="/uploads/${h(r.cover)}" alt="">` : `<div class="ph">🏢</div>`}</div>
          <div class="record-info">
            <div>🗓 ${h(b.date)} ${weekOf(b.date)}</div>
            <div>🕐 ${b.start} - ${b.end} <span class="dur">${b.durationHours}小时</span></div>
            <div>👤 ${h(b.booker)} · ${h(b.phone || "-")}</div>
          </div>
        </div>
        <div class="record-actions">
          ${b.canCancel ? `<label class="check-inline" style="margin-right:auto"><input type="checkbox" ${state.recordsSelected.has(b.id) ? "checked" : ""} onchange="toggleRecordSel('${b.id}',this.checked)">选择</label>` : ""}
          ${canApproveBooking(b) ? `<button class="btn btn-primary btn-sm" onclick="approveBooking('${b.id}','approve')">通过</button><button class="btn btn-ghost btn-sm" onclick="approveBooking('${b.id}','reject')">拒绝</button>` : ""}
          ${b.canCancel ? `<button class="btn btn-ghost btn-sm" onclick="cancelBooking('${b.id}')">取消预订</button>` : ""}
          <button class="btn btn-primary btn-sm" onclick="openBookingDetail('${b.id}')">查看详情</button>
        </div>
      </div>`;
    }).join("") : `<div class="empty-state"><div class="ico">🗂️</div><p>暂无预约记录</p><button class="btn btn-outline btn-sm" onclick="go('book')">去预约</button></div>`}
    <div class="no-more">没有更多数据了</div>`;
}

function toggleRecordSel(id, checked) {
  if (checked) state.recordsSelected.add(id); else state.recordsSelected.delete(id);
  render();
}
async function cancelBooking(id) {
  if (!confirm("确定要取消这条预定吗？")) return;
  try { await api("/api/bookings/" + id, { method: "DELETE" }); toast("已取消预定", "success"); closeModal(); loadAll(); }
  catch (e) { toast(e.message, "error"); }
}
async function batchCancel() {
  if (!state.recordsSelected.size) return;
  if (!confirm("确定批量取消选中的 " + state.recordsSelected.size + " 条预定吗？")) return;
  try { await api("/api/bookings/cancel-batch", { method: "POST", body: JSON.stringify({ ids: [...state.recordsSelected] }) }); state.recordsSelected.clear(); toast("批量取消成功", "success"); loadAll(); }
  catch (e) { toast(e.message, "error"); }
}
async function approveBooking(id, action) {
  let reason = "";
  if (action === "reject") { const r = prompt("请输入拒绝原因：", "该时段暂不可用"); if (r === null) return; reason = r; }
  if (!await ensureAdmin()) return;
  try {
    const res = await api("/api/bookings/" + id + "/approve", { method: "POST", body: JSON.stringify({ action, reason }) });
    toast(action === "reject" ? "已拒绝" : (res.approvalStage === "second" ? "已通过第一级审核，等待第二审核人" : "已通过审核"), "success");
    closeModal(); loadAll();
  } catch (e) { toast(e.message, "error"); }
}
async function exportCSV() {
  if (!await ensureAdmin()) return;
  try { await downloadExport("", "预约记录.csv", "正在导出预约记录"); } catch (e) { toast(e.message, "error"); }
}

/* ---------- Sub pages ---------- */
function viewSub() {
  switch (state.sub) {
    case "manageRooms": return subManageRooms();
    case "manageItems": return subManageItems();
    case "items": return subMyItems();
    case "contacts": return subContacts();
    case "carousel": return subCarousel();
    case "membership": return subMembership();
    case "settings": return subSettings();
    case "invite": return subInvite();
    case "profile": return subProfile();
    case "email": return subEmail();
    case "scan": return subScan();
    case "pc": return subPC();
    case "feedback": return subFeedback();
    default: return `<div class="empty-state"><p>页面不存在</p></div>`;
  }
}

function subManageRooms() {
  return `
    <div class="row-between" style="margin-bottom:10px"><b>共 ${state.rooms.length} 间会议室</b><button class="btn btn-primary btn-sm" onclick="openRoomEditor()">+ 新增会议室</button></div>
    ${state.rooms.map(r => `<div class="manage-card">
      <div class="manage-row">
        <div class="thumb">${coverImg(r)}</div>
        <div class="info"><h4>${h(r.name)}</h4><p>👥 ${r.capacity}人 · ${h(r.location || "")}</p><p>设备：${h(r.equipmentText || "无")}</p></div>
      </div>
      <div class="row-between" style="margin-top:10px">
        <button class="btn btn-ghost btn-sm" onclick="openQRModal('${r.id}')">预约二维码</button>
        <div class="flex">
          <button class="btn btn-ghost btn-sm" onclick="openRoomEditor('${r.id}')">编辑</button>
          <button class="btn btn-danger-outline btn-sm" onclick="deleteRoom('${r.id}')">删除</button>
        </div>
      </div>
    </div>`).join("")}`;
}

function subContacts() {
  const users = state.config ? state.config.users : [];
  return `
    <div class="row-between" style="margin-bottom:10px"><b>企业通讯录（${users.length} 人）</b><button class="btn btn-primary btn-sm" onclick="openUserEditor()">+ 添加员工</button></div>
    <div class="card">${users.map(u => `<div class="meeting-item" style="cursor:default">
      <span class="avatar" style="background:${u.avatarColor || avatarColor(u.name)}">${h(initial(u.name))}</span>
      <div class="info"><h4>${h(u.name)} ${u.role === "admin" ? '<span class="badge idle">管理员</span>' : ""}</h4><p>${h(u.department || "员工")} · ${h(u.phone || "")}</p></div>
      ${u.id !== "u1" ? `<button class="btn btn-danger-outline btn-sm" onclick="deleteUser('${u.id}')">删除</button>` : ""}
    </div>`).join("")}</div>`;
}

function subManageItems() {
  return `<div class="row-between" style="margin-bottom:10px"><b>物品管理</b><button class="btn btn-primary btn-sm" onclick="openItemEditor()">+ 新增物品</button></div>
    <div class="card">${(state.items || []).map(i => `<div class="meeting-item" style="cursor:default">
      <span class="s-ico svc-teal" style="width:38px;height:38px;display:flex;align-items:center;justify-content:center;border-radius:9px">📦</span>
      <div class="info"><h4>${h(i.name)} × ${i.quantity}</h4><p>${h(i.category || "")} · ${h(i.location || "")}</p></div>
      <button class="btn btn-ghost btn-sm" onclick="openItemEditor('${i.id}')">编辑</button>
      <button class="btn btn-danger-outline btn-sm" onclick="deleteItem('${i.id}')">删除</button>
    </div>`).join("")}</div>`;
}

function subMyItems() {
  const borrowed = (state.borrows || []).filter(x => x.status === "borrowed");
  const mineIds = new Set(borrowed.map(x => x.itemId));
  return `<div class="section-hd"><h2>我的借用物品</h2></div>
    <div class="card">${borrowed.length ? borrowed.map(x => `<div class="meeting-item" style="cursor:default"><div class="info"><h4>${h(x.itemName || x.name)}${Number(x.quantity) > 1 ? " × " + x.quantity : ""}</h4><p>借用时间：${h(fmtBorrowTime(x.borrowedAt))}</p></div><button class="btn btn-ghost btn-sm" onclick="returnItem('${x.id}')">归还</button></div>`).join("") : `<div class="empty-state"><div class="ico">📦</div><p>暂无借用物品</p></div>`}</div>
    <div class="section-hd"><h2>可借用物品</h2></div>
    <div class="card">${(state.items || []).map(i => {
      const stock = Number(i.quantity) || 0;
      const mine = mineIds.has(i.id);
      const disabled = stock <= 0 || mine;
      const label = mine ? "已借用" : stock <= 0 ? "已借完" : "借用";
      return `<div class="meeting-item" style="cursor:default"><div class="info"><h4>${h(i.name)}</h4><p>${h(i.category)} · 库存 ${stock} · ${h(i.location)}</p></div><button class="btn btn-outline btn-sm" ${disabled ? "disabled" : ""} onclick="borrowItem('${i.id}')">${label}</button></div>`;
    }).join("") || `<div class="empty-state"><p>暂无可借用物品</p></div>`}</div>`;
}

function subCarousel() {
  return `<div class="row-between" style="margin-bottom:10px"><b>首页轮播图</b><button class="btn btn-primary btn-sm" onclick="openCarouselEditor()">+ 新增轮播图</button></div>
    ${(state.config ? state.config.carouselAll || [] : []).map(c => `<div class="manage-card"><div class="manage-row">
      <div class="thumb" style="background:linear-gradient(135deg,#00A896,#007E85);color:#fff;display:flex;align-items:center;justify-content:center">${c.image ? `<img src="/uploads/${h(c.image)}">` : "🖼️"}</div>
      <div class="info"><h4>${h(c.title)}</h4><p>${h(c.subtitle)} · ${c.active ? "显示中" : "已隐藏"}</p></div>
      <button class="btn btn-ghost btn-sm" onclick="openCarouselEditor('${c.id}')">编辑</button>
      <button class="btn btn-danger-outline btn-sm" onclick="deleteCarousel('${c.id}')">删除</button>
    </div></div>`).join("")}`;
}

function subMembership() {
  const o = state.config.org;
  const modeLabel = { none: "无需审核", one: "一级审核", two: "两级审核" }[o.approvalMode || (o.requireApproval ? "one" : "none")] || "无需审核";
  const perks = [
    ["会议室 / 员工 / 物品", "不限量"],
    ["周期预定", "按天或按周重复，最多 60 次"],
    ["会议室审批", modeLabel],
    ["会议室时段锁定", "每日固定时段 / 指定日期"],
    ["轮播图管理", "最多 5 张 · 拖动排序"],
    ["预约记录导出", "导出全部记录"],
    ["邮件提醒", "不限量 · 审批邮件提醒"],
    ["会员设置", "主题展示 / 开放时段 / 预约前锁定 / 会后反馈"],
    ["会后使用反馈", "评分、文字与照片"]
  ];
  return `<div class="card card-pad">
    <div class="row-between" style="margin-bottom:14px"><h3>⭐ ${h(o.plan || "企业版")}</h3><span class="badge idle">已解锁 · ${h(o.planExpire || "长期有效")}</span></div>
    <div class="mine-stats" style="margin:0 0 14px">
      <div class="mine-stat"><div class="v">不限</div><div class="l">会议室</div></div>
      <div class="mine-stat"><div class="v">${o.bookDaysAhead}</div><div class="l">可预约天数</div></div>
      <div class="mine-stat"><div class="v">${modeLabel.replace("审核", "") || "免审核"}</div><div class="l">预约审批</div></div>
    </div>
    <div style="font-size:12px;color:var(--text-3);margin-bottom:8px">企业版权益（全部已解锁）</div>
    <div style="display:grid;gap:8px;margin-bottom:16px">
      ${perks.map(([k, v]) => `<div class="row-between" style="font-size:13px;padding-bottom:6px;border-bottom:1px dashed var(--line)"><span>${k}</span><span style="color:var(--primary-dark);font-weight:600">${h(v)}</span></div>`).join("")}
    </div>
    <button class="btn btn-primary btn-block" onclick="go('sub',{sub:'settings'})">修改系统设置</button>
  </div>`;
}

function subSettings() {
  const o = state.config.org;
  const mode = o.approvalMode || (o.requireApproval ? "one" : "none");
  return `<div class="card card-pad"><form onsubmit="saveSettings(event)">
    <div class="field"><label>网站名称（最多 24 字，显示在顶部品牌与页面标题）</label><input class="input" name="siteName" maxlength="24" value="${h(siteName())}"></div>
    <div class="field"><label>企业名称</label><input class="input" name="orgName" value="${h(o.name)}"></div>
    <div class="field"><label>员工邀请码</label><input class="input" name="inviteCode" value="${h(o.inviteCode)}"></div>
    <div class="field"><label>最多可预约未来天数</label><input class="input" type="number" min="1" max="365" name="bookDaysAhead" value="${o.bookDaysAhead}"></div>
    <div class="field"><label>开放时间（企业版可自由设置）</label><div class="flex"><input class="input" type="time" name="timeStart" value="${o.timeStart}"><span>至</span><input class="input" type="time" name="timeEnd" value="${o.timeEnd}"></div></div>
    <div class="field"><label>预约前锁定时间（分钟，0 为关闭）</label><input class="input" type="number" min="0" max="240" name="preLockMinutes" value="${o.preLockMinutes || 0}"></div>
    <div class="field"><label>会议室审批</label><select class="select" name="approvalMode"><option value="none" ${mode === "none" ? "selected" : ""}>无需审核</option><option value="one" ${mode === "one" ? "selected" : ""}>一级审核</option><option value="two" ${mode === "two" ? "selected" : ""}>两级审核</option></select></div>
    <div class="field"><label>预定须知</label><textarea class="textarea" name="notice">${h(o.notice)}</textarea></div>
    <div class="field"><label class="check-inline"><input type="checkbox" name="showAllTopics" ${o.showAllTopics ? "checked" : ""}> 展示全部会议主题</label></div>
    <div class="field"><label class="check-inline"><input type="checkbox" name="enableFeedback" ${o.enableFeedback ? "checked" : ""}> 开启会后使用反馈</label></div>
    <div class="field"><label class="check-inline"><input type="checkbox" name="guestBooking" ${o.guestBooking ? "checked" : ""}> 允许未登录访客查看全部预定并预约（需填写姓名和手机号）</label></div>
    <button class="btn btn-primary btn-block" type="submit">保存设置</button>
  </form></div>`;
}

function subInvite() {
  const o = state.config.org;
  return `<div class="card card-pad" style="text-align:center;padding:24px 18px">
    <div style="font-size:42px;margin-bottom:8px">🔗</div>
    <h3>邀请员工加入 ${h(o.name)}</h3>
    <p class="muted" style="margin:6px 0 16px">将邀请码发送给员工，员工填写后即可加入企业通讯录并参与会议室预定</p>
    <div style="background:var(--primary-soft);border-radius:12px;padding:16px;margin-bottom:16px">
      <div class="muted">员工邀请码</div>
      <div style="font-size:28px;font-weight:800;letter-spacing:3px;color:var(--primary-dark);font-family:ui-monospace,Menlo,monospace;margin:4px 0 10px">${h(o.inviteCode)}</div>
      <button class="btn btn-primary btn-sm" onclick="copyText('${h(o.inviteCode)}')">复制邀请码</button>
    </div>
    <button class="btn btn-outline btn-block" onclick="openJoinModal()">我也要用邀请码加入</button>
  </div>`;
}

function subProfile() {
  const u = state.user || {};
  return `<div class="card card-pad"><form onsubmit="saveProfile(event)">
    <div class="field"><label>姓名</label><input class="input" name="name" value="${h(u.name)}"></div>
    <div class="field"><label>手机号</label><input class="input" name="phone" value="" placeholder="${u.phone ? "当前：" + h(u.phone) + "（留空表示不修改）" : "请输入 11 位手机号"}"></div>
    <div class="field"><label>部门</label><input class="input" name="department" value="${h(u.department || "")}"></div>
    <button class="btn btn-primary btn-block" type="submit">保存个人信息</button>
  </form></div>`;
}

function subEmail() {
  const u = state.user || {};
  return `<div class="card card-pad"><form onsubmit="saveEmail(event)">
    <div class="field"><label>绑定邮箱（用于会议提醒）</label><input class="input" type="email" name="email" value="${h(u.email || "")}" placeholder="name@company.com"></div>
    <label class="check-inline" style="margin-bottom:14px"><input type="checkbox" name="emailReminder" ${u.emailReminder !== false ? "checked" : ""}> 开启邮件提醒</label>
    <p class="muted" style="margin:-4px 0 14px;font-size:12px;line-height:1.6">绑定后将接收：预约成功/取消通知、待审批提醒，以及会议开始前 ${h(String((state.config && state.config.org && state.config.org.reminderMinutes) || 15))} 分钟的会议提醒。</p>
    <button class="btn btn-primary btn-block" type="submit">保存绑定</button>
  </form></div>`;
}

function subScan() {
  return `<div class="card card-pad" style="text-align:center;padding:26px 18px">
    <div style="font-size:44px;margin-bottom:8px">📷</div><h3>扫一扫</h3>
    <p class="muted" style="margin:6px 0 16px">扫描会议室门口的预约二维码即可快速预定</p>
    <button class="btn btn-primary" onclick="openQRModal(state.rooms[0] ? state.rooms[0].id : '')">查看示例会议室二维码</button>
  </div>`;
}

function subPC() {
  const url = window.location.origin + "/";
  return `<div class="card card-pad" style="text-align:center;padding:26px 18px">
    <div style="font-size:44px;margin-bottom:8px">💻</div><h3>PC 端预约</h3>
    <p class="muted" style="margin:6px 0 14px">在电脑浏览器打开以下地址，即可在 PC 端预约会议室、查看会议周表和我的预约</p>
    <div class="summary-box" style="text-align:left;word-break:break-all">${h(url)}</div>
    <div class="flex" style="justify-content:center"><button class="btn btn-outline" onclick="copyText('${h(url)}')">复制地址</button><a class="btn btn-primary" href="/" target="_blank">打开 PC 端</a></div>
    <p class="muted" style="margin-top:14px;font-size:11.5px">如需管理会议室、员工与审批，请由管理员前往独立的「管理后台」</p>
  </div>`;
}

function subFeedback() {
  return `<div class="card card-pad"><div class="field"><label>意见与建议</label><textarea class="textarea" id="fbText" maxlength="1000" placeholder="请描述您遇到的问题或建议"></textarea></div>
    <button class="btn btn-primary btn-block" id="fbSubmit" onclick="submitGeneralFeedback()">提交反馈</button></div>`;
}
async function submitGeneralFeedback() {
  const el = document.getElementById("fbText");
  const content = ((el && el.value) || "").trim();
  if (!content) { toast("请填写反馈内容", "error"); return; }
  const btn = document.getElementById("fbSubmit");
  if (btn) btn.disabled = true;
  try {
    await api("/api/feedbacks", { method: "POST", body: JSON.stringify({ content }) });
    toast("感谢反馈，我们会尽快处理", "success");
    back();
  } catch (e) {
    toast(e.message, "error");
    if (btn) btn.disabled = false;
  }
}

/* ---------- Modals ---------- */
/* ---------- 预约页（会议室预约） ---------- */
function guestFullMap() {
  try { return JSON.parse(sessionStorage.getItem("guest_booking_full") || "{}"); } catch (e) { return {}; }
}
function rememberGuestBooking(b) {
  if (!b || !b.id) return;
  const m = guestFullMap();
  m[b.id] = { title: b.title, note: b.note || "", phone: b.phone || "", booker: b.booker || "" };
  try { sessionStorage.setItem("guest_booking_full", JSON.stringify(m)); } catch (e) {}
}
function mergeGuestBookings(list) {
  if (isLoggedIn()) return list;
  const m = guestFullMap();
  return (list || []).map(b => {
    const f = m[b.id];
    return f ? Object.assign({}, b, { title: f.title, note: f.note, phone: f.phone, booker: f.booker, guest: true }) : b;
  });
}
function syncEditDuration() {
  const s = state.editStart || "00:00", e = state.editEnd || "00:00";
  const dur = Math.max(0, Math.round((toMin(e) - toMin(s)) / 6) / 10);
  const b = document.querySelector(".bk-bar .dur b"); if (b) b.textContent = dur;
}
function toggleBookingBatch(el) {
  const f = document.getElementById("bookingForm");
  if (f) {
    const val = n => { const x = f.elements.namedItem(n); return x ? String(x.value || "") : ""; };
    state._bfDraft = { title: val("title"), note: val("note"), attendees: val("attendees") };
  }
  state.bookingBatch = !!(el && el.checked);
  render();
}
function startEditBooking(id) {
  const b = state.bookings.find(x => x.id === id);
  if (!b) { toast("预定不存在", "error"); return; }
  state.editDate = b.date; state.editStart = b.start; state.editEnd = b.end;
  go("booking", { editId: id });
}
function viewBooking() {
  const guest = !isLoggedIn();
  const s = state.config.org;
  const editId = state.bookingEditId;
  const eb = editId ? state.bookings.find(x => x.id === editId) : null;
  if (editId && !eb) return `<div class="empty-state"><div class="ico">📄</div><p>预定不存在或已被取消</p><button class="btn btn-primary" onclick="go('records')">查看预定记录</button></div>`;
  const room = roomById(eb ? eb.roomId : state.detailRoomId);
  if (!room) return `<div class="empty-state"><div class="ico">🏢</div><p>请先选择会议室</p><button class="btn btn-primary" onclick="go('book')">去选择会议室</button></div>`;
  const date = eb ? (state.editDate || eb.date) : state.detailDate;
  const start = eb ? (state.editStart || eb.start) : state.selStart;
  const end = eb ? (state.editEnd || eb.end) : state.selEnd;
  if (!date || !start || !end) return `<div class="empty-state"><div class="ico">🕐</div><p>请先选择预定时间</p><button class="btn btn-primary" onclick="go('detail',{roomId:'${room.id}'})">返回选择时间</button></div>`;
  const dur = Math.round((toMin(end) - toMin(start)) / 6) / 10;
  let editHtml = "";
  if (eb) {
    const days = [];
    for (let i = 0; i < Math.min(s.bookDaysAhead, 60); i++) days.push(addDays(todayStr(), i));
    if (!days.includes(date)) days.unshift(date);
    const times = [];
    for (const sl of daySlots()) {
      if (!times.length) times.push(toTime(sl.start));
      times.push(toTime(sl.end));
    }
    editHtml = `<div class="bk-card">
      <h3 class="bk-h">预定时间</h3>
      <div class="bk-time-edit">
        <select class="select" onchange="state.editDate=this.value">${days.map(d => `<option value="${d}" ${d === date ? "selected" : ""}>${fmtCN(d)} ${weekOf(d)}</option>`).join("")}</select>
        <div class="bk-te-row">
          <select class="select" onchange="state.editStart=this.value;syncEditDuration()">${times.slice(0, -1).map(t => `<option value="${t}" ${t === start ? "selected" : ""}>${t}</option>`).join("")}</select>
          <span>至</span>
          <select class="select" onchange="state.editEnd=this.value;syncEditDuration()">${times.slice(1).map(t => `<option value="${t}" ${t === end ? "selected" : ""}>${t}</option>`).join("")}</select>
        </div>
      </div>
    </div>`;
  }
  const batchOn = !eb && !guest && state.bookingBatch;
  const draft = eb ? null : (state._bfDraft || {});
  return `
    <div class="bk-room">
      <div class="bk-cover">${coverImg(room)}</div>
      <div class="bk-info"><h2>${h(room.name)}</h2><p>${h(room.location || s.name)}</p><p>可容纳 ${room.capacity} 人</p></div>
    </div>
    ${eb ? editHtml : `<div class="bk-when"><span class="d">${Number(date.slice(5, 7))}月${Number(date.slice(8))}日</span><span>${start}<span class="arrow"> → </span>${end}</span><span>${dur} 小时</span></div>`}
    <form id="bookingForm" onsubmit="submitBooking(event)">
      <div class="bk-card">
        <h3 class="bk-h">预定信息</h3>
        ${guest ? `
        <div class="bk-row"><label>姓名 <i>*</i></label><input name="booker" required maxlength="20" autocomplete="name" placeholder="请输入您的姓名"></div>
        <div class="bk-row"><label>手机号 <i>*</i></label><input name="phone" type="tel" maxlength="11" inputmode="numeric" required placeholder="请输入 11 位手机号"></div>` : ""}
        <div class="bk-row"><label>会议主题 <i>*</i></label><input name="title" required maxlength="60" placeholder="请输入会议主题" value="${h(eb ? eb.title : (draft.title || ""))}"></div>
        <div class="bk-row"><label>备注</label><input name="note" maxlength="200" placeholder="请输入备注(选填)" value="${h(eb ? eb.note : (draft.note || ""))}"></div>
        <div class="bk-row"><label>参会人数</label><span class="bk-in"><input name="attendees" type="number" min="1" max="${room.capacity}" inputmode="numeric" placeholder="请输入参会人数(选填)" value="${eb ? (eb.attendees || "") : (draft.attendees || "")}"><em>人</em></span></div>
        ${guest ? `<div class="bk-guest-tip">您当前未登录，访客预约请填写真实姓名和手机号，提交后即预定成功；如需取消或修改请联系管理员。</div>` : ""}
      </div>
      ${eb ? "" : `<div class="bk-card bk-batch">
        <div class="bk-batch-hd">
          <div><h3 class="bk-h" style="margin-bottom:0">批量预定</h3><p class="bk-sub">${guest ? "登录后可设置预定周期（按周 / 按天重复）" : "可设置预定周期（按周 / 按天重复，最多 60 次）"}</p></div>
          <label class="switch"><input type="checkbox" ${batchOn ? "checked" : ""} ${guest ? "disabled" : ""} onchange="toggleBookingBatch(this)"><span></span></label>
        </div>
        ${batchOn ? `<div class="bk-batch-body">
          <div class="bk-row"><label>重复方式</label><select name="repeatMode" style="border:none;text-align:right;padding-right:0;background:transparent;max-width:190px"><option value="week">按周重复（每 7 天）</option><option value="day">按天重复（每天）</option></select></div>
          <div class="bk-row"><label>重复次数</label><span class="bk-in"><input name="repeatCount" type="number" min="2" max="60" inputmode="numeric" value="2"><em>次（含本次）</em></span></div>
        </div>` : ""}
      </div>`}
    </form>
    <div class="bk-hint">需补充预约字段？<a onclick="toast('请联系管理员添加预约字段')">联系管理员</a></div>
    <div class="bk-bar">
      <div class="dur">预定时长 <b>${dur}</b> 小时</div>
      <button class="bk-submit" type="submit" form="bookingForm">${eb ? "保存修改" : "立即预定"}</button>
    </div>`;
}

async function submitBooking(ev) {
  ev.preventDefault();
  const f = new FormData(ev.target);
  const guest = !isLoggedIn();
  const editId = state.bookingEditId;
  const title = String(f.get("title") || "").trim();
  if (!title) { toast("请输入会议主题", "error"); return; }
  const note = String(f.get("note") || "").trim();
  const attendees = f.get("attendees") ? parseInt(f.get("attendees")) : null;
  if (editId) {
    const eb = state.bookings.find(x => x.id === editId);
    if (!eb) { toast("预定不存在", "error"); return; }
    const date = state.editDate || eb.date, start = state.editStart || eb.start, end = state.editEnd || eb.end;
    if (toMin(end) <= toMin(start)) { toast("结束时间必须晚于开始时间", "error"); return; }
    try {
      await api("/api/bookings/" + editId, { method: "PUT", body: JSON.stringify({ title, note, attendees, date, start, end }) });
      state.bookingEditId = ""; state.bookingBatch = false; state._bfDraft = null;
      if (state.hist[state.hist.length - 1] === "bookingDetail") state.hist.pop();
      state.bdId = editId; state.prevView = state.hist.length ? state.hist[state.hist.length - 1] : "home"; state.view = "bookingDetail";
      toast("预定修改成功", "success");
      await loadAll();
    } catch (e) { toast(e.message, "error"); }
    return;
  }
  const booker = guest ? String(f.get("booker") || "").trim() : ((state.user && state.user.name) || "");
  const phone = guest ? String(f.get("phone") || "").trim() : ((state.user && state.user.phone) || "");
  if (guest) {
    if (!booker) { toast("请填写姓名", "error"); return; }
    if (!/^1\d{10}$/.test(phone)) { toast("请填写正确的 11 位手机号", "error"); return; }
  }
  const batch = !guest && state.bookingBatch;
  const rMode = batch ? (f.get("repeatMode") || "week") : "week";
  const body = {
    date: state.detailDate, roomId: state.detailRoomId,
    start: state.selStart, end: state.selEnd,
    title, booker, phone, attendees, note,
    repeatMode: rMode === "day" ? "day" : "week",
    repeatCount: batch ? (parseInt(f.get("repeatCount")) || 2) : 1
  };
  try {
    const res = await api("/api/bookings", { method: "POST", body: JSON.stringify(body) });
    const list = res.booked || [];
    const errN = (res.errors || []).length;
    if (!list.length) { toast("预定失败，请重试", "error"); return; }
    if (guest) list.forEach(rememberGuestBooking);
    const first = list[0];
    state.selStart = ""; state.selEnd = ""; state.bookingBatch = false; state._bfDraft = null;
    state.bdId = first.id; state.prevView = state.hist.length ? state.hist[state.hist.length - 1] : "detail"; state.view = "bookingDetail";
    toast("预定成功" + (list.length > 1 ? "，共创建 " + list.length + " 条周期预约" : "") + (errN ? "，" + errN + " 次因冲突或超出范围未创建" : "") + (guest ? "，请凭姓名和手机号使用会议室" : ""), errN ? "error" : "success");
    await loadAll();
  } catch (e) { toast(e.message, "error"); }
}

function openFeedbackForm(bookingId) {
  const b = state.bookings.find(x => x.id === bookingId);
  openModal(`
    <div class="modal" onclick="event.stopPropagation()">
      <div class="modal-hd"><h3>会后使用反馈</h3><button class="modal-close" onclick="closeModal()">×</button></div>
      <div class="modal-body"><form onsubmit="submitFeedback(event,'${bookingId}')">
        ${b ? `<div class="summary-box" style="margin-bottom:12px">📍 ${h(b.roomName)} · ${h(b.date)} ${b.start}-${b.end}</div>` : ""}
        <div class="form-group"><label>满意度</label><select class="select" name="rating"><option value="5">★★★★★ 非常满意</option><option value="4">★★★★ 满意</option><option value="3">★★★ 一般</option><option value="2">★★ 待改进</option><option value="1">★ 不满意</option></select></div>
        <div class="form-group"><label>反馈内容 *</label><textarea class="textarea" name="content" required placeholder="会议室设备、环境卫生等使用感受"></textarea></div>
        <div class="form-group"><label>现场照片（选填）</label><input class="input" type="file" name="photo" accept="image/*"></div>
        <button class="btn btn-primary btn-block" type="submit">提交反馈</button>
      </form></div>
    </div>`, true);
}
async function submitFeedback(ev, bookingId) {
  ev.preventDefault();
  const form = ev.target;
  const f = new FormData(form);
  const body = { bookingId, rating: f.get("rating"), content: f.get("content"), photo: "" };
  try {
    const file = f.get("photo");
    if (file && file.size) {
      const fd = new FormData(); fd.append("file", file);
      const up = await fetch("/api/upload", { method: "POST", headers: authHeaders(), body: fd });
      const upData = await up.json();
      if (!up.ok) throw new Error(upData.error || "照片上传失败");
      body.photo = upData.url;
    }
    await api("/api/feedbacks", { method: "POST", body: JSON.stringify(body) });
    closeModal(); toast("感谢您的反馈", "success");
  } catch (e) { toast(e.message, "error"); }
}

function bookingDept(b) {
  const users = (state.config && state.config.users) || [];
  const u = users.find(x => x.id === b.bookerId) || users.find(x => x.name === b.booker);
  return b.department || (u && u.department) || (state.config ? state.config.org.name : "");
}

/* ---------- 预约详情页（会议室预约详情） ---------- */
function openBookingDetail(id) {
  go("bookingDetail", { bookingId: id });
}
function copySilent(text, okMsg) {
  const done = () => toast(okMsg || "已复制", "success");
  text = String(text == null ? "" : text);
  if (window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, okMsg || "已复制", "复制失败，请长按手动复制"));
  } else fallbackCopy(text, okMsg || "已复制", "复制失败，请长按手动复制");
}
function bookingShareText(b, withLink) {
  const room = roomById(b.roomId);
  const lines = [
    "【" + siteName() + " · 会议预定】",
    "会议主题：" + (b.title || "-"),
    "会议室：" + (b.roomName || (room && room.name) || "-"),
    "会议时间：" + b.date + " " + weekOf(b.date) + " " + b.start + "-" + b.end + "（" + b.durationHours + "小时）",
    "预定人：" + b.booker + (b.phone ? " " + b.phone : "")
  ];
  if (b.attendees) lines.push("参会人数：" + b.attendees + "人");
  if (b.note) lines.push("备注：" + b.note);
  if (withLink) lines.push("查看详情：" + location.origin + "/?booking=" + encodeURIComponent(b.id));
  return lines.join("\n");
}
function bookingFullText(b) {
  const room = roomById(b.roomId);
  const lines = [
    "【会议预约信息】",
    "会议主题：" + (b.title || "-"),
    "会议室：" + (b.roomName || (room && room.name) || "-"),
    "容纳人数：" + (room ? room.capacity : "-") + "人",
    "预定日期：" + b.date + " " + weekOf(b.date),
    "使用时段：" + b.start + " - " + b.end,
    "预定时长：" + b.durationHours + "小时",
    "参会人数：" + (b.attendees ? b.attendees + "人" : "-"),
    "预定人：" + b.booker,
    "联系电话：" + (b.phone || "-"),
    "单位/部门：" + (bookingDept(b) || "-")
  ];
  if (b.note) lines.push("备注：" + b.note);
  return lines.join("\n");
}
function copyBookingInfo(id) {
  const b = state.bookings.find(x => x.id === id);
  if (!b) return;
  copySilent(bookingFullText(b), "预约信息已复制");
}
function copyBookingUrl() { copySilent(location.origin + "/", "网址已复制"); }
function openShareSheet(id) {
  openModal(`<div class="share-sheet" onclick="event.stopPropagation()">
    <button class="share-opt primary" onclick="copyShareText('${id}')">复制转发文字</button>
    <button class="share-opt" onclick="openSharePoster('${id}')">海报分享</button>
    <button class="share-opt dark" onclick="forwardWebsite('${id}')">转发网站</button>
    <button class="share-opt cancel" onclick="closeModal()">取消</button>
  </div>`);
}
function copyShareText(id) {
  const b = state.bookings.find(x => x.id === id);
  if (!b) return;
  closeModal();
  copySilent(bookingShareText(b, true), "转发文字已复制，可粘贴发送给好友");
}
function forwardWebsite(id) {
  const b = state.bookings.find(x => x.id === id);
  if (!b) return;
  const url = location.origin + "/?booking=" + encodeURIComponent(b.id);
  closeModal();
  if (navigator.share) {
    navigator.share({ title: (b.title || "会议预定"), text: bookingShareText(b, false), url }).catch(() => copySilent(url, "会议链接已复制，可粘贴转发给好友"));
  } else {
    copySilent(url, "会议链接已复制，可在微信中粘贴转发给好友");
  }
}
function loadImage(src) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error("图片加载失败")); im.src = src; });
}
function fitText(ctx, text, maxW) {
  let t = String(text || "");
  if (ctx.measureText(t).width <= maxW) return t;
  while (t.length > 1 && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1);
  return t + "…";
}
async function openSharePoster(id) {
  const b = state.bookings.find(x => x.id === id);
  if (!b) return;
  closeModal();
  toast("海报生成中…");
  try {
    const qr = await api("/api/bookings/" + id + "/qrcode");
    const room = roomById(b.roomId);
    const qrImg = await loadImage(qr.dataUrl);
    const W = 690, H = 1220, S = 2;
    const cv = document.createElement("canvas"); cv.width = W * S; cv.height = H * S;
    const ctx = cv.getContext("2d"); ctx.scale(S, S);
    const F = '"Microsoft YaHei", "PingFang SC", sans-serif';
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#E7F7F4"); bg.addColorStop(1, "#F7FBFA");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.shadowColor = "rgba(12,90,84,.18)"; ctx.shadowBlur = 28; ctx.shadowOffsetY = 10;
    ctx.fillStyle = "#fff"; roundRect(ctx, 34, 34, W - 68, H - 68, 30); ctx.fill(); ctx.restore();
    ctx.save(); roundRect(ctx, 34, 34, W - 68, 310, 30); ctx.clip();
    const hd = ctx.createLinearGradient(34, 34, W - 34, 344); hd.addColorStop(0, "#0FA8A0"); hd.addColorStop(1, "#0A7873");
    ctx.fillStyle = hd; ctx.fillRect(34, 34, W - 68, 310);
    ctx.fillStyle = "rgba(255,255,255,.08)"; ctx.beginPath(); ctx.arc(W - 80, 90, 130, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(100, 360, 100, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
    ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.font = "600 22px " + F;
    ctx.fillText(fitText(ctx, siteName(), W - 140), 70, 96);
    ctx.fillStyle = "#fff"; ctx.font = "700 46px " + F;
    const rn = b.roomName || (room && room.name) || "会议室";
    ctx.fillText(fitText(ctx, rn, W - 140), 70, 180);
    ctx.font = "400 24px " + F; ctx.fillStyle = "rgba(255,255,255,.86)";
    ctx.fillText(fitText(ctx, (state.config.org.name || "") + " · 可容纳 " + (room ? room.capacity : "-") + " 人", W - 140), 70, 232);
    ctx.font = "500 22px " + F; ctx.fillStyle = "rgba(255,255,255,.78)";
    ctx.fillText("会 议 邀 请", 70, 292);
    ctx.fillStyle = "#8A94A3"; ctx.font = "400 24px " + F; ctx.fillText("会议时间", 70, 406);
    ctx.fillStyle = "#16202B"; ctx.font = "700 36px " + F; ctx.fillText(b.date + " " + weekOf(b.date), 70, 456);
    ctx.fillStyle = "#0C8F89"; ctx.font = "800 58px " + F; ctx.fillText(b.start + " - " + b.end, 70, 528);
    const durTx = b.durationHours + " 小时";
    ctx.font = "600 24px " + F;
    const dw = ctx.measureText(durTx).width + 36;
    ctx.fillStyle = "#E3F6F4"; roundRect(ctx, W - 70 - dw, 480, dw, 46, 23); ctx.fill();
    ctx.fillStyle = "#0C8F89"; ctx.fillText(durTx, W - 70 - dw + 18, 511);
    ctx.strokeStyle = "#EDF1F4"; ctx.lineWidth = 1; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(70, 568); ctx.lineTo(W - 70, 568); ctx.stroke(); ctx.setLineDash([]);
    const dept = bookingDept(b) || "-";
    const rows = [["会议主题", b.title || "-"], ["预定人", b.booker + (b.phone ? "  " + b.phone : "")], ["参会人数", b.attendees ? b.attendees + " 人" : "-"], ["单位/部门", dept]];
    let y = 618;
    rows.forEach(([k, v]) => {
      ctx.fillStyle = "#8A94A3"; ctx.font = "400 25px " + F; ctx.fillText(k, 70, y);
      ctx.fillStyle = "#1B2430"; ctx.font = "500 26px " + F;
      ctx.fillText(fitText(ctx, v, W - 250), 220, y);
      y += 50;
    });
    if (b.note) {
      ctx.fillStyle = "#8A94A3"; ctx.font = "400 25px " + F; ctx.fillText("备注", 70, y);
      ctx.fillStyle = "#1B2430"; ctx.font = "500 26px " + F; ctx.fillText(fitText(ctx, b.note, W - 250), 220, y);
      y += 50;
    }
    const qs = 208, qx = (W - qs) / 2, qy = Math.max(y + 10, 850);
    ctx.strokeStyle = "#E3EBEF"; ctx.lineWidth = 1.5; roundRect(ctx, qx - 8, qy - 8, qs + 16, qs + 16, 14); ctx.stroke();
    ctx.drawImage(qrImg, qx, qy, qs, qs);
    ctx.fillStyle = "#7C8794"; ctx.font = "400 22px " + F; ctx.textAlign = "center";
    ctx.fillText("长按或扫描二维码查看会议详情", W / 2, qy + qs + 42);
    ctx.fillStyle = "#0FA8A0"; ctx.font = "600 20px " + F;
    ctx.fillText(fitText(ctx, siteName() + " · " + (state.config.org.name || ""), W - 120), W / 2, H - 56);
    ctx.textAlign = "left";
    state._posterData = cv.toDataURL("image/png");
    openModal(`<div class="poster-modal" onclick="event.stopPropagation()">
      <div class="poster-hd"><h3>会议海报</h3><button class="modal-close" onclick="closeModal()">×</button></div>
      <div class="poster-img"><img src="${state._posterData}" alt="会议海报"></div>
      <div class="poster-tip">长按图片可保存或转发给好友</div>
      <button class="btn btn-primary btn-block" onclick="savePoster('${h(room ? room.name : "会议")}')">保存海报</button>
    </div>`, true);
  } catch (e) { toast(e.message || "海报生成失败", "error"); }
}
function savePoster(name) {
  if (!state._posterData) return;
  const a = document.createElement("a");
  a.href = state._posterData; a.download = name + "-会议海报.png";
  document.body.appendChild(a); a.click(); a.remove();
  toast("海报已保存", "success");
}

function viewBookingDetail() {
  const b = state.bookings.find(x => x.id === state.bdId);
  if (!b) return `<div class="empty-state"><div class="ico">📄</div><p>预定不存在或已被删除</p><button class="btn btn-primary" onclick="go('records')">查看预定记录</button></div>`;
  const room = roomById(b.roomId);
  const org = state.config.org || {};
  const canModify = isLoggedIn() && b.canCancel;
  const rows = [
    { k: "会议主题", v: b.title || "-" },
    { k: "会议室", html: h(b.roomName || (room && room.name) || "-") + (canModify ? `<button class="bd-modify" onclick="startEditBooking('${b.id}')">修改预定</button>` : "") },
    { k: "容纳人数", v: (room ? room.capacity : "-") + "人" },
    { k: "备注", v: b.note || "-" },
    { k: "预定日期", v: b.date },
    { k: "使用时段", v: b.start + " - " + b.end },
    { k: "预定时长", v: b.durationHours + "小时" },
    { k: "参会人数", v: b.attendees ? b.attendees + "人" : "-" },
    { k: "预定人", v: b.booker },
    { k: "联系电话", v: b.phone || "-" },
    { k: "单位/部门", v: bookingDept(b) || "-" }
  ];
  if (b.seriesId) rows.push({ k: "周期预定", v: (b.repeatMode === "day" ? "按天" : "按周") + "重复 · 第 " + b.repeatIndex + "/" + b.repeatTotal + " 次" });
  if (b.rejectReason) rows.push({ k: "拒绝原因", v: b.rejectReason });
  if (b.cancelReason) rows.push({ k: "取消原因", v: b.cancelReason });
  const acts = [
    canApproveBooking(b) ? `<button class="btn btn-primary btn-sm" onclick="approveBooking('${b.id}','approve')">通过审核</button><button class="btn btn-danger-outline btn-sm" onclick="approveBooking('${b.id}','reject')">拒绝</button>` : "",
    isLoggedIn() && org.enableFeedback && (b.status === "ended" || b.status === "ongoing") ? `<button class="btn btn-outline btn-sm" onclick="openFeedbackForm('${b.id}')">填写会后反馈</button>` : "",
    b.canCancel ? `<button class="btn btn-danger-outline btn-sm" onclick="cancelBooking('${b.id}')">取消预定</button>` : ""
  ].filter(Boolean).join("");
  let mail = "";
  if (isLoggedIn()) {
    const me = state.user || {};
    const personal = !!(me.email && me.emailReminder !== false);
    const orgBound = !!(org.emailReminder && org.contactEmail);
    const bound = personal || orgBound;
    const addr = personal ? me.email : (orgBound ? org.contactEmail : "");
    mail = `<div class="bd-mail ${bound ? "bound" : ""}">
      <span class="bd-mail-ico">${icon("mail")}</span>
      <div class="bd-mail-tx"><b>${bound ? "会议提醒已开启" : "尚未绑定提醒邮箱"}</b><p>${bound ? "会议开始前将提醒至 " + h(addr) : "请先绑定邮箱，再开启会议开始提醒。"}</p></div>
      <button class="bd-mail-go" onclick="go('sub',{sub:'email'})">去设置 ›</button>
    </div>`;
  }
  return `
    ${mail}
    <div class="bd-card">
      <div class="bd-card-hd"><h3>预定信息</h3><span class="bd-tag ${b.status}">${h(b.statusLabel)}</span></div>
      <div class="bd-rows">${rows.map(r => `<div class="bd-row"><span>${r.k}</span><b>${r.html !== undefined ? r.html : h(r.v)}</b></div>`).join("")}</div>
      ${acts ? `<div class="bd-acts">${acts}</div>` : ""}
    </div>
    <div class="bd-pc">
      <span class="bd-pc-ico">${icon("monitor")}</span>
      <div class="bd-pc-tx"><b>电脑端也可以管理预约</b><p>使用电脑浏览器访问</p><span class="bd-pc-url">${h(location.host)}</span></div>
      <button class="bd-pc-btn" onclick="copyBookingUrl()">复制网址 ›</button>
    </div>
    <div class="bd-bar">
      <button class="bd-copy" onclick="copyBookingInfo('${b.id}')">复制预约信息</button>
      <button class="bd-share" onclick="openShareSheet('${b.id}')">分享会议</button>
    </div>`;
}

async function openQRModal(roomId) {
  const room = roomById(roomId);
  if (!room) return;
  try {
    const res = await api("/api/rooms/" + roomId + "/qrcode");
    state._qrDataUrl = res.dataUrl;
    openModal(`
      <div class="modal qr-modal" onclick="event.stopPropagation()">
        <div class="qr-sheet">
          <div class="qr-sheet-hd"><h3>会议室预定二维码</h3><button class="modal-close" onclick="closeModal()">×</button></div>
          <div class="qr-card">
            <div class="qr-line"></div>
            <h4>会议室预定</h4><div class="en">MEETING ROOM BOOKING</div>
            <div class="qr-white">
              <div class="qr-room">${h(room.name)}</div>
              <div class="qr-cap">容量：${room.capacity} 人间</div>
              <div class="qr-img-wrap"><img id="qrImg" src="${res.dataUrl}" alt="预约二维码"></div>
              <div class="qr-tip">长按图片扫描二维码立即预约会议</div>
            </div>
          </div>
          <button class="qr-save" onclick="saveQR('${h(room.name)}')">保存到相册</button>
        </div>
      </div>`, true);
  } catch (e) { toast(e.message, "error"); }
}

function saveQR(name) {
  const a = document.createElement("a");
  a.href = state._qrDataUrl; a.download = name + "-预约二维码.png";
  document.body.appendChild(a); a.click(); a.remove();
  toast("二维码已保存", "success");
}

function cancelAdminLogin() {
  closeModal();
  if (state._adminResolve) { const r = state._adminResolve; state._adminResolve = null; r(false); }
}
function ensureAdmin() {
  if (state.adminToken) return Promise.resolve(true);
  return new Promise(resolve => {
    state._adminResolve = resolve;
    openModal(`<div class="modal" onclick="event.stopPropagation()">
      <div class="modal-hd"><h3>管理员验证</h3><button class="modal-close" onclick="cancelAdminLogin()">×</button></div>
      <div class="modal-body"><form onsubmit="adminLogin(event)">
        <div class="field"><label>请输入管理密码</label><input class="input" type="password" name="password" placeholder="请输入管理密码" required autofocus></div>
        <button class="btn btn-primary btn-block" type="submit">验证并继续</button>
      </form></div></div>`, true);
  });
}

async function adminLogin(ev) {
  ev.preventDefault();
  const pwd = new FormData(ev.target).get("password");
  try {
    const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pwd }) });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error || "登录失败");
    state.adminToken = d.token;
    localStorage.setItem("admin_token", d.token);
    closeModal();
    toast("管理员验证通过", "success");
    if (state._adminResolve) { const r = state._adminResolve; state._adminResolve = null; r(true); }
    loadAll();
  } catch (e) { toast(e.message, "error"); }
}

async function ensureAdminAction(fn) {
  if (!await ensureAdmin()) return;
  try {
    await fn();
    await loadAll();
    state.items = await api("/api/items");
    state.config.carouselAll = await api("/api/carousel");
    render();
  } catch (e) { toast(e.message, "error"); }
}

function openRoomEditor(id) {
  const r = id ? roomById(id) : { name: "", capacity: 8, location: state.config.org.name, equipment: [] };
  const facilities = state.config.facilities || [];
  openModal(`<div class="modal" onclick="event.stopPropagation()">
    <div class="modal-hd"><h3>${id ? "编辑会议室" : "新增会议室"}</h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-body"><form onsubmit="saveRoom(event,'${id || ""}')">
      <div class="field"><label>会议室名称 *</label><input class="input" name="name" value="${h(r.name)}" required></div>
      <div class="field"><label>容纳人数 *</label><input class="input" type="number" name="capacity" min="1" value="${r.capacity}" required></div>
      <div class="field"><label>所在位置</label><input class="input" name="location" value="${h(r.location || "")}"></div>
      <div class="field"><label>设备服务</label><div class="chk-grid">${facilities.map(f => `<label><input type="checkbox" name="equipment" value="${h(f)}" ${(r.equipment || []).includes(f) ? "checked" : ""}>${h(f)}</label>`).join("")}</div></div>
      <div class="field"><label>封面图片</label><input class="input" type="file" name="coverFile" accept="image/*"></div>
      <button class="btn btn-primary btn-block" type="submit">保存会议室</button>
    </form></div></div>`);
}

async function saveRoom(ev, id) {
  ev.preventDefault();
  const f = new FormData(ev.target);
  const payload = {
    name: f.get("name"), capacity: parseInt(f.get("capacity")),
    location: f.get("location"), equipment: f.getAll("equipment")
  };
  await ensureAdminAction(async () => {
    const room = id ? await api("/api/rooms/" + id, { method: "PUT", body: JSON.stringify(payload) })
      : await api("/api/rooms", { method: "POST", body: JSON.stringify(payload) });
    const file = f.get("coverFile");
    if (file && file.size) {
      const fd = new FormData(); fd.append("cover", file);
      await fetch("/api/rooms/" + room.id + "/cover", { method: "POST", headers: { "x-admin-token": state.adminToken }, body: fd });
    }
    closeModal(); toast("已保存", "success");
  });
}

function deleteRoom(id) {
  if (!confirm("确定删除该会议室及其全部预约吗？")) return;
  ensureAdminAction(() => api("/api/rooms/" + id, { method: "DELETE" }));
}

function openUserEditor() {
  openModal(`<div class="modal" onclick="event.stopPropagation()">
    <div class="modal-hd"><h3>添加员工</h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-body"><form onsubmit="saveUser(event)">
      <div class="field"><label>姓名 *</label><input class="input" name="name" required></div>
      <div class="field"><label>手机号</label><input class="input" name="phone"></div>
      <div class="field"><label>部门</label><input class="input" name="department"></div>
      <div class="field"><label>角色</label><select class="select" name="role"><option value="member">员工</option><option value="admin">管理员</option></select></div>
      <button class="btn btn-primary btn-block" type="submit">添加</button>
    </form></div></div>`, true);
}
async function saveUser(ev) {
  ev.preventDefault();
  const f = new FormData(ev.target);
  await ensureAdminAction(async () => {
    await api("/api/users", { method: "POST", body: JSON.stringify(Object.fromEntries(f.entries())) });
    closeModal(); toast("已添加员工", "success");
  });
}
function deleteUser(id) {
  if (!confirm("确定删除该员工吗？")) return;
  ensureAdminAction(() => api("/api/users/" + id, { method: "DELETE" }));
}

function openJoinModal() {
  openModal(`<div class="modal" onclick="event.stopPropagation()">
    <div class="modal-hd"><h3>使用邀请码加入</h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-body"><form onsubmit="joinByCode(event)">
      <div class="field"><label>员工邀请码</label><input class="input" name="inviteCode" placeholder="${h(state.config.org.inviteCode)}" required></div>
      <div class="field"><label>姓名</label><input class="input" name="name" required></div>
      <div class="field"><label>手机号</label><input class="input" name="phone"></div>
      <button class="btn btn-primary btn-block" type="submit">加入企业</button>
    </form></div></div>`, true);
}
async function joinByCode(ev) {
  ev.preventDefault();
  const body = Object.fromEntries(new FormData(ev.target).entries());
  try { const u = await api("/api/users/join", { method: "POST", body: JSON.stringify(body) }); closeModal(); toast("加入成功，欢迎 " + u.name, "success"); loadAll(); }
  catch (e) { toast(e.message, "error"); }
}

function openItemEditor(id) {
  const i = id ? (state.items || []).find(x => x.id === id) : { name: "", category: "会议耗材", quantity: 1, location: "", status: "可借用" };
  openModal(`<div class="modal" onclick="event.stopPropagation()">
    <div class="modal-hd"><h3>${id ? "编辑物品" : "新增物品"}</h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-body"><form onsubmit="saveItem(event,'${id || ""}')">
      <div class="field"><label>物品名称 *</label><input class="input" name="name" value="${h(i.name)}" required></div>
      <div class="field"><label>分类</label><input class="input" name="category" value="${h(i.category)}"></div>
      <div class="field"><label>数量</label><input class="input" type="number" name="quantity" value="${i.quantity}"></div>
      <div class="field"><label>存放位置</label><input class="input" name="location" value="${h(i.location)}"></div>
      <button class="btn btn-primary btn-block" type="submit">保存</button>
    </form></div></div>`, true);
}
async function saveItem(ev, id) {
  ev.preventDefault();
  const body = Object.fromEntries(new FormData(ev.target).entries());
  body.quantity = parseInt(body.quantity) || 1;
  await ensureAdminAction(async () => {
    await api(id ? "/api/items/" + id : "/api/items", { method: id ? "PUT" : "POST", body: JSON.stringify(body) });
    closeModal(); toast("已保存", "success");
  });
}
function deleteItem(id) { if (confirm("确定删除该物品吗？")) ensureAdminAction(() => api("/api/items/" + id, { method: "DELETE" })); }

async function borrowItem(id) {
  const i = (state.items || []).find(x => x.id === id);
  if (!i) return;
  if ((Number(i.quantity) || 0) <= 0) { toast("该物品已借完", "error"); return; }
  try {
    await api("/api/borrows", { method: "POST", body: JSON.stringify({ itemId: id, quantity: 1 }) });
    toast("已登记借用：" + i.name, "success");
    await loadAll();
  } catch (e) { toast(e.message, "error"); }
}
async function returnItem(recId) {
  try {
    await api("/api/borrows/" + recId + "/return", { method: "POST" });
    toast("已归还", "success");
    await loadAll();
  } catch (e) { toast(e.message, "error"); }
}

function openCarouselEditor(id) {
  const c = id ? (state.config.carouselAll || []).find(x => x.id === id) : { title: "", subtitle: "", active: true };
  openModal(`<div class="modal" onclick="event.stopPropagation()">
    <div class="modal-hd"><h3>${id ? "编辑轮播图" : "新增轮播图"}</h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-body"><form onsubmit="saveCarousel(event,'${id || ""}')">
      <div class="field"><label>标题</label><input class="input" name="title" value="${h(c.title)}" required></div>
      <div class="field"><label>副标题</label><input class="input" name="subtitle" value="${h(c.subtitle)}"></div>
      <div class="field"><label>图片（选填）</label><input class="input" type="file" name="image" accept="image/*"></div>
      <div class="field"><label class="check-inline"><input type="checkbox" name="active" ${c.active ? "checked" : ""}> 首页显示</label></div>
      <button class="btn btn-primary btn-block" type="submit">保存</button>
    </form></div></div>`, true);
}
async function saveCarousel(ev, id) {
  ev.preventDefault();
  const f = new FormData(ev.target);
  const body = { title: f.get("title"), subtitle: f.get("subtitle"), active: f.get("active") === "on" };
  await ensureAdminAction(async () => {
    if (!id && f.get("image") && f.get("image").size) {
      const fd = new FormData(); fd.append("title", body.title); fd.append("subtitle", body.subtitle); fd.append("active", body.active); fd.append("image", f.get("image"));
      await fetch("/api/carousel", { method: "POST", headers: { "x-admin-token": state.adminToken }, body: fd });
    } else {
      await api(id ? "/api/carousel/" + id : "/api/carousel", { method: id ? "PUT" : "POST", body: JSON.stringify(body) });
    }
    closeModal(); toast("已保存", "success");
  });
}
function deleteCarousel(id) { if (confirm("确定删除该轮播图吗？")) ensureAdminAction(() => api("/api/carousel/" + id, { method: "DELETE" })); }

async function saveSettings(ev) {
  ev.preventDefault();
  const f = new FormData(ev.target);
  const body = Object.fromEntries(f.entries());
  body.showAllTopics = f.get("showAllTopics") === "on";
  body.enableFeedback = f.get("enableFeedback") === "on";
  body.guestBooking = f.get("guestBooking") === "on";
  body.bookDaysAhead = parseInt(body.bookDaysAhead);
  body.preLockMinutes = parseInt(body.preLockMinutes) || 0;
  body.approvalMode = body.approvalMode || "none";
  body.siteName = String(body.siteName || "").trim();
  if (!body.siteName) { toast("请填写网站名称", "error"); return; }
  await ensureAdminAction(async () => { await api("/api/settings", { method: "PUT", body: JSON.stringify(body) }); closeModal(); toast("设置已保存", "success"); loadAll(); });
}
async function saveEmail(ev) {
  ev.preventDefault();
  const f = new FormData(ev.target);
  const email = String(f.get("email") || "").trim();
  const emailReminder = f.get("emailReminder") === "on";
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast("请输入正确的邮箱地址", "error"); return; }
  if (emailReminder && !email) { toast("请先填写要绑定的邮箱", "error"); return; }
  try {
    const r = await api("/api/users/me", { method: "PUT", body: JSON.stringify({ email, emailReminder }) });
    if (state.user) { state.user.email = r.email; state.user.emailReminder = r.emailReminder; }
    toast(email ? "邮箱绑定成功" : "已解除邮箱绑定", "success");
    back(); loadAll();
  } catch (e) { toast(e.message, "error"); }
}
async function saveProfile(ev) {
  ev.preventDefault();
  const f = new FormData(ev.target);
  try {
    const r = await api("/api/users/me", { method: "PUT", body: JSON.stringify({
      name: f.get("name"), phone: f.get("phone"), department: f.get("department")
    }) });
    toast("个人信息已更新", "success");
    await loadAll();
  } catch (e) { toast(e.message, "error"); }
}
function logout() {
  openModal(`<div class="modal cf-sheet" onclick="event.stopPropagation()">
    <div class="cf-ico">${icon("logout")}</div>
    <h3>退出登录</h3>
    <p>退出后需要重新登录才能查看和预约会议室</p>
    <div class="cf-btns"><button class="btn btn-outline" onclick="closeModal()">取消</button><button class="btn btn-danger" onclick="doLogout()">确认退出</button></div>
  </div>`, false, true);
}
async function doLogout() {
  closeModal();
  try { if (state.sessionToken) await api("/api/auth/logout", { method: "POST" }); } catch (e) {}
  try {
    if (state.adminToken) await fetch("/api/admin/logout", { method: "POST", headers: { "x-admin-token": state.adminToken } });
  } catch (e) {}
  clearAuthLocal();
  state.view = "home"; state.sub = ""; state.hist = [];
  toast("已退出登录", "success");
  await loadAll();
}
async function loginUser(ev) {
  if (ev) ev.preventDefault();
  const phone = ((document.getElementById("lgPhone") || {}).value || "").trim();
  const password = ((document.getElementById("lgPwd") || {}).value || "");
  if (!/^1\d{10}$/.test(phone)) { toast("请输入正确的手机号", "error"); return; }
  if (!password) { toast("请输入密码", "error"); return; }
  try {
    const r = await api("/api/user/login", { method: "POST", body: JSON.stringify({ phone, password }) });
    if (!r.token) throw new Error("登录失败：未返回登录会话");
    state.sessionToken = r.token;
    state.userId = r.user.id;
    localStorage.setItem("session_token", r.token);
    localStorage.removeItem("current_user_id");
    localStorage.removeItem("auth_logged_out");
    toast("登录成功", "success");
    const pd = state.pendingNav;
    state.pendingNav = null;
    state.view = "home"; state.hist = [];
    await loadAll();
    if (pd && pd.view && !["login", "home"].includes(pd.view)) go(pd.view, pd.opts || {});
    else render();
  } catch (e) { toast(e.message, "error"); }
}
function fallbackCopy(text, okMsg, failMsg) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;padding:0;border:0;opacity:0;font-size:16px";
  document.body.appendChild(ta);
  ta.focus(); ta.select();
  try { ta.setSelectionRange(0, text.length); } catch (e) {}
  let ok = false;
  try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
  ta.remove();
  if (ok) { toast(okMsg || ("已复制：" + text), "success"); return true; }
  toast(failMsg || "复制失败，请长按手动复制", "error");
  return false;
}
function copyText(text) {
  text = String(text == null ? "" : text);
  if (window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => toast("已复制：" + text, "success")).catch(() => fallbackCopy(text, "已复制：" + text));
  } else fallbackCopy(text, "已复制：" + text);
}

// Load items & all carousel as part of init
async function init() {
  state._navIdx = 0;
  try { localStorage.removeItem("current_user_id"); localStorage.removeItem("auth_logged_out"); } catch (e) {}
  replaceHistoryState();
  window.addEventListener("popstate", onPopState);
  await loadAll();
  try {
    state.config.carouselAll = await api("/api/carousel");
    render();
  } catch (e) {}
  const params = new URLSearchParams(location.search);
  const room = params.get("room");
  if (room && state.rooms.some(r => r.id === room)) go("detail", { roomId: room, date: todayStr() });
  const bid = params.get("booking");
  if (bid && canOpen("bookingDetail")) go("bookingDetail", { bookingId: bid });
}
init();
