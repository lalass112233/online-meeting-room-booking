/* 在线会议室预定系统 · 企业管理后台（对齐 在线会议室预定系统 Web 版） */
const $ = s => document.querySelector(s);
const h = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const WEEK = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
const STATUS = [["all", "全部"], ["pending", "待审核"], ["upcoming", "未开始"], ["ongoing", "进行中"], ["ended", "已结束"], ["expired", "已过期"], ["cancelled", "已取消"]];
const MENU = [
  { id: "home", icon: "home", label: "首页" },
  { id: "overview", icon: "overview", label: "会议总览" },
  { id: "space", icon: "calendar", label: "会议室预定", children: [
    ["area", "list", "会议室列表"], ["reservation", "checklist", "预定记录"]
  ]},
  { id: "equipment", icon: "package", label: "物品管理", children: [
    ["myItems", "bag", "我的物品"], ["allItems", "layers", "全部物品"], ["stockAlerts", "alert", "库存预警中心"]
  ]},
  { id: "auth", icon: "shield", label: "组织管理", children: [
    ["contacts", "users", "企业通讯录"], ["emailReminder", "mail", "邮件提醒"]
  ]},
  { id: "organization", icon: "settings", label: "企业设置", children: [
    ["membership", "star", "会员设置"], ["feedbacks", "chat", "意见反馈"], ["banner", "image", "轮播图设置"]
  ]},
  { id: "profile", icon: "user", label: "个人中心" }
];
const TITLES = {
  home: "首页", overview: "会议总览", area: "会议室列表", areaDetail: "会议室详情",
  reservation: "预定记录", reservationDetail: "预约详情", myItems: "我的物品", allItems: "全部物品",
  stockAlerts: "库存预警中心", contacts: "企业通讯录", emailReminder: "邮件提醒",
  membership: "会员设置", feedbacks: "意见反馈", banner: "轮播图设置", profile: "个人中心"
};
const APPROVAL_MODES = [["none", "无需审核"], ["one", "一级审核"], ["two", "两级审核"]];
function approvalModeLabel(s) {
  const m = (s && s.approvalMode) || ((s && s.requireApproval) ? "one" : "none");
  const hit = APPROVAL_MODES.find(x => x[0] === m);
  return hit ? hit[1] : "无需审核";
}
function userName(id) { const u = (state.users || []).find(x => x.id === id); return u ? u.name : ""; }

function todayStr(d) { d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function addDays(ds, n) { const [y, m, d] = ds.split("-").map(Number); const dt = new Date(y, m - 1, d); dt.setDate(dt.getDate() + n); return todayStr(dt); }
function fmtCN(ds) { const [y, m, d] = ds.split("-"); return Number(y) + "年" + Number(m) + "月" + Number(d) + "日"; }
function fmtShort(ds) { return ds.slice(5, 7) + "月" + Number(ds.slice(8)) + "日"; }
function weekOf(ds) { const [y, m, d] = ds.split("-"); return WEEK[new Date(y, m - 1, d).getDay()]; }
function weekCN(ds) { const [y, m, d] = ds.split("-").map(Number); return ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"][new Date(y, m - 1, d).getDay()]; }
function toMin(t) { const [a, b] = String(t).split(":").map(Number); return a * 60 + b; }
function toTime(m) { return pad(Math.floor(m / 60)) + ":" + pad(m % 60); }
function overlaps(a1, a2, b1, b2) { return a1 < b2 && a2 > b1; }
function fmtDuration(mins) { return (Math.round((mins / 60) * 10) / 10) + "小时"; }
/* ISO 时间 → 本地 "YYYY-MM-DD HH:mm" / 带秒 "YYYY-MM-DD HH:mm:ss" */
function fmtDT(iso, sec) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso).replace("T", " ").slice(0, sec ? 19 : 16);
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()) + (sec ? ":" + pad(d.getSeconds()) : "");
}
/* 内联线性图标 */
const ICO = {
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  share: '<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.3M8.3 13.2l7.4 4.3"/>',
  print: '<path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7" rx="1"/>',
  download: '<path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14"/>',
  reset: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8M20 4v4h-4M20 12a8 8 0 0 1-13.7 5.6L4 16M4 20v-4h4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6h.01"/>',
  building: '<path d="M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M15 9h3a2 2 0 0 1 2 2v10M8 7h3M8 11h3M8 15h3M3 21h18"/>',
  calx: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18M10 14l4 4M14 14l-4 4"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  overview: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  package: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3.3 8.3 12 13l8.7-4.7M12 13v9"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  checklist: '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0"/>',
  layers: '<path d="M12 2 2 7l10 5 10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
  monitor: '<rect x="2" y="3" width="20" height="13" rx="2"/><path d="M8 21h8M12 16v5"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="M8.5 12.3l2.4 2.4 4.6-4.9"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  play: '<path d="M7 4v16l13-8z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14h1M14 20h1M18 18h3v3h-3z"/>',
  userPlus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  sort: '<path d="M7 4v16M7 4l-3 3M7 4l3 3M17 20V4M17 20l-3-3M17 20l3-3"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  chevronRight: '<path d="M9 6l6 6-6 6"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'
};
const ic = (name, sz) => `<svg class="ic" viewBox="0 0 24 24" width="${sz || 13}" height="${sz || 13}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[name] || ""}</svg>`;

const state = {
  token: localStorage.getItem("admin_token") || sessionStorage.getItem("admin_token") || "",
  page: "home", openGroups: { space: true, equipment: false, auth: false, organization: true },
  config: null, rooms: [], bookings: [], stats: null, items: [], borrows: [], carousel: [], users: [], settings: null, locks: [], departments: [], feedbacks: [],
  weekStart: todayStr(), weekRoom: "", multiRoom: "", overviewTab: "single", dayDate: todayStr(),
  areaDetailId: "", areaDetailTab: "schedule", areaDetailStart: todayStr(),
  areaFilter: { tab: "all", from: "", to: "", keyword: "" }, areaPage: 1, areaPageSize: 10, areaSort: "default", roomPage: 1,
  recordScope: "all", recordTab: "all", recordFilter: { roomId: "", from: "", to: "", keyword: "" },
  recordPage: 1, recordPageSize: 10, feedbackTab: "all", adminMe: null,
  bookingDetailId: "", selected: new Set(), schedule: null
};

// 当前登录管理员（由 /api/admin/me 返回，避免写死默认管理员）
function currentAdmin() {
  return state.adminMe || (state.users || []).find(u => u.role === "admin") || {};
}
// 仍生效的预约：排除已取消与过期未审核
function activeBooking(b) { return !!(b && b.status !== "cancelled" && b.status !== "expired"); }

/* ---------- 站点品牌（后台可配置） ---------- */
const DEFAULT_SITE_NAME = "在线会议室预定系统";
function siteName() { return (state.config && state.config.site && state.config.site.name) || DEFAULT_SITE_NAME; }
function applyBrand(site) {
  const name = (site && site.name) || DEFAULT_SITE_NAME;
  const logo = (site && site.logo) || "";
  document.title = name + " · 管理后台";
  document.querySelectorAll(".lb-name").forEach(el => { el.textContent = name; });
  document.querySelectorAll(".login-copy").forEach(el => { el.textContent = "© 2026 " + name + " · 会议室预定管理平台"; });
  document.querySelectorAll(".login-mb-brand > span:last-child").forEach(el => { el.textContent = name; });
  document.querySelectorAll(".sidebar .brand-name").forEach(el => { el.textContent = name; });
  const svg = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  document.querySelectorAll(".lb-logo, .sidebar .brand .logo").forEach(el => {
    if (logo) { el.classList.add("has-img"); el.innerHTML = '<img src="' + String(logo).replace(/"/g, "&quot;") + '" alt="">'; }
    else { el.classList.remove("has-img"); el.innerHTML = svg; }
  });
}
function siteLogoBoxHtml() {
  const u = (state.settings && state.settings.siteLogo) || "";
  return `<div class="site-logo-row"><div class="site-logo-prev">${u ? `<img src="${h(u)}" alt="Logo">` : `<span class="site-logo-def">会</span>`}</div><div class="site-logo-meta"><b>${u ? "自定义 Logo" : "默认 Logo"}</b><small>${u ? "建议使用正方形透明底 PNG，显示更清晰" : "上传后替换顶部与登录页的「会」字图标"}</small></div>${u ? `<button type="button" class="btn btn-ghost btn-sm" onclick="resetSiteLogo()">恢复默认</button>` : ""}</div>`;
}
async function uploadSiteLogo(input) {
  const f = input.files && input.files[0];
  if (!f) return;
  if (!/\.(jpg|jpeg|png|gif|webp)$/i.test(f.name)) { toast("请选择 JPG / PNG / GIF / WEBP 图片", "error"); input.value = ""; return; }
  if (f.size > 2 * 1024 * 1024) { toast("Logo 图片不能超过 2MB", "error"); input.value = ""; return; }
  const fd = new FormData(); fd.append("logo", f);
  try {
    const r = await fetch("/api/settings/logo", { method: "POST", headers: { "x-admin-token": state.token }, body: fd });
    let d; try { d = await r.json(); } catch (e) { d = { error: "上传失败" }; }
    if (!r.ok) throw new Error(d.error || "上传失败");
    if (state.settings) state.settings.siteLogo = d.siteLogo;
    if (state.config && state.config.site) state.config.site.logo = d.siteLogo;
    const box = document.getElementById("siteLogoBox"); if (box) box.innerHTML = siteLogoBoxHtml();
    input.value = "";
    applyBrand({ name: (state.settings && state.settings.siteName) || siteName(), logo: d.siteLogo });
    toast("网站 Logo 已更新", "success");
  } catch (e) { toast(e.message, "error"); input.value = ""; }
}
async function resetSiteLogo() {
  if (!confirm("确定恢复为默认 Logo 吗？")) return;
  try {
    const d = await api("/api/settings/logo", { method: "DELETE" });
    if (state.settings) state.settings.siteLogo = "";
    if (state.config && state.config.site) state.config.site.logo = "";
    const box = document.getElementById("siteLogoBox"); if (box) box.innerHTML = siteLogoBoxHtml();
    applyBrand({ name: (state.settings && state.settings.siteName) || siteName(), logo: "" });
    toast("已恢复默认 Logo", "success");
  } catch (e) { toast(e.message, "error"); }
}

async function api(url, opts = {}) {
  opts.headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
  if (state.token) opts.headers["x-admin-token"] = state.token;
  const res = await fetch(url, opts);
  let d; try { d = await res.json(); } catch (e) { d = { error: "服务返回异常" }; }
  if (!res.ok) throw new Error(d.error || "请求失败");
  return d;
}
let toastTimer;
function toast(msg, type) {
  const t = $("#toast"); t.textContent = msg; t.className = "toast" + (type ? " " + type : "");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add("hidden"), 2600);
}
function openModal(html, wide) {
  $("#modalRoot").innerHTML = `<div class="modal-mask" onclick="if(event.target===this)closeModal()"><div class="modal ${wide ? "wide" : ""}" onclick="event.stopPropagation()">${html}</div></div>`;
}
function closeModal() { $("#modalRoot").innerHTML = ""; }

function clearAdminToken() {
  state.token = "";
  localStorage.removeItem("admin_token");
  sessionStorage.removeItem("admin_token");
}
function togglePwd(btn) {
  const inp = $("#adminPwd");
  if (!inp) return;
  inp.type = inp.type === "password" ? "text" : "password";
  btn.classList.toggle("on", inp.type === "text");
}
function forgotPwd() {
  toast("请联系企业管理员重置密码", "error");
}
async function login() {
  const phone = ($("#adminPhone") ? $("#adminPhone").value : "").trim();
  const pwd = $("#adminPwd") ? $("#adminPwd").value : "";
  if (!/^1\d{10}$/.test(phone)) { toast("请输入正确的手机号", "error"); return; }
  if (!pwd) { toast("请输入密码", "error"); return; }
  const btn = $("#loginBtn");
  if (btn) { btn.disabled = true; btn.textContent = "登录中..."; }
  try {
    const r = await api("/api/admin/login", { method: "POST", body: JSON.stringify({ phone, password: pwd }) });
    clearAdminToken();
    state.token = r.token;
    const remember = $("#rememberMe") ? $("#rememberMe").checked : true;
    (remember ? localStorage : sessionStorage).setItem("admin_token", r.token);
    await enterApp();
  } catch (e) { toast(e.message, "error"); }
  finally { if (btn) { btn.disabled = false; btn.textContent = "登 录"; } }
}
async function logout() {
  if (!confirm("确定退出登录吗？")) return;
  try { await api("/api/admin/logout", { method: "POST" }); } catch (e) {}
  clearAdminToken();
  if ($("#adminPwd")) $("#adminPwd").value = "";
  state.page = "home";
  $("#appLayout").classList.add("hidden"); $("#loginPage").classList.remove("hidden");
  window.scrollTo(0, 0);
}
async function enterApp() {
  try {
    await api("/api/admin/check");
    $("#loginPage").classList.add("hidden"); $("#appLayout").classList.remove("hidden");
    await loadData();
  } catch (e) {
    clearAdminToken();
    $("#appLayout").classList.add("hidden"); $("#loginPage").classList.remove("hidden");
  }
}
async function loadData() {
  try {
    const [cfg, rooms, bookings, stats, items, borrows, carousel, users, settings, locks, departments, feedbacks, adminMe] = await Promise.all([
      api("/api/config"), api("/api/rooms"), api("/api/bookings"), api("/api/stats"),
      api("/api/items"), api("/api/borrows?scope=all"), api("/api/carousel"), api("/api/users"), api("/api/settings"), api("/api/locks"),
      api("/api/departments"), api("/api/feedbacks"), api("/api/admin/me")
    ]);
    Object.assign(state, { config: cfg, rooms, bookings, stats, items, borrows, carousel, users, settings, locks, departments, feedbacks, adminMe });
    applyBrand(cfg.site);
    if (!state.weekRoom && rooms.length) state.weekRoom = rooms[0].id;
    if (!state.areaDetailId && rooms.length) state.areaDetailId = rooms[0].id;
    $("#orgName").textContent = settings.orgName;
    const me = adminMe || users.find(u => u.role === "admin") || {};
    if ($("#userNameTop")) $("#userNameTop").textContent = me.name || "管理员";
    if ($("#userAva")) $("#userAva").textContent = (me.name || "管").slice(0, 1);
    render();
  } catch (e) { toast("加载失败：" + e.message, "error"); }
}
function groupOfPage(page) {
  for (const m of MENU) {
    if (!m.children) continue;
    if (m.children.some(c => c[0] === page || (page === "areaDetail" && c[0] === "area") || (page === "reservationDetail" && c[0] === "reservation"))) return m.id;
  }
  return "";
}
function go(page, opts = {}) {
  state.page = page;
  const g = groupOfPage(page);
  if (g) state.openGroups[g] = true;
  if (page === "reservation" && !opts.recordTab) { state.recordTab = "all"; state.recordScope = opts.recordScope || "all"; }
  if (opts.overviewTab) state.overviewTab = opts.overviewTab;
  if (opts.recordTab) state.recordTab = opts.recordTab;
  if (opts.recordScope) state.recordScope = opts.recordScope;
  if (opts.roomId) {
    if (opts.roomId !== state.areaDetailId) { state.areaFilter = { tab: "all", from: "", to: "", keyword: "" }; state.areaPage = 1; }
    state.areaDetailId = opts.roomId;
  }
  if (opts.areaTab) state.areaDetailTab = opts.areaTab;
  if (opts.bookingId) state.bookingDetailId = opts.bookingId;
  state.selected.clear();
  closeSidebar();
  render();
  window.scrollTo(0, 0);
}
function toggleSidebar() {
  const sb = document.getElementById("sidebar");
  sb.classList.toggle("open");
  document.body.classList.toggle("nav-open", sb.classList.contains("open"));
}
function closeSidebar() {
  const sb = document.getElementById("sidebar");
  if (sb) sb.classList.remove("open");
  document.body.classList.remove("nav-open");
}
function toggleGroup(id) { state.openGroups[id] = !state.openGroups[id]; render(); }

/* ---------- 顶栏下拉菜单（当前组织 / 账号） ---------- */
function closeMenus() {
  ["orgMenu", "userMenu"].forEach(id => { const el = document.getElementById(id); if (el) el.classList.remove("show"); });
  ["orgPill", "userPill"].forEach(id => { const el = document.getElementById(id); if (el) el.classList.remove("open"); });
}
function toggleOrgMenu(ev) {
  ev.stopPropagation();
  const menu = $("#orgMenu"), pill = $("#orgPill");
  const willShow = !menu.classList.contains("show");
  closeMenus();
  if (!willShow) return;
  const s = state.settings || {};
  menu.innerHTML = `
    <div class="dd-head"><span class="dd-ico">${ic("building", 16)}</span><div><div class="dd-sub">当前组织</div><b>${h(s.orgName || "未命名组织")}</b></div><span class="dd-badge">${h(s.plan || "企业版")}</span></div>
    <div class="dd-divider"></div>
    <button type="button" class="dd-item" onclick="closeMenus();openOrgNameEditor()"><span>${ic("edit", 15)}</span>修改组织名称</button>
    <button type="button" class="dd-item" onclick="closeMenus();openSettingsEditor()"><span>${ic("settings", 15)}</span>预约规则与组织信息</button>
    <button type="button" class="dd-item" onclick="closeMenus();go('contacts')"><span>${ic("users", 15)}</span>企业通讯录</button>
    <button type="button" class="dd-item" onclick="closeMenus();go('membership')"><span>${ic("star", 15)}</span>会员设置</button>`;
  menu.classList.add("show"); pill.classList.add("open");
}
function toggleUserMenu(ev) {
  ev.stopPropagation();
  const menu = $("#userMenu"), pill = $("#userPill");
  const willShow = !menu.classList.contains("show");
  closeMenus();
  if (!willShow) return;
  const u = currentAdmin();
  const name = u.name || "管理员";
  menu.innerHTML = `
    <div class="dd-head"><span class="dd-ava">${h(name.slice(0, 1))}</span><div><b>${h(name)}</b><div class="dd-sub">管理员 · ${h((state.settings || {}).orgName || "")}</div></div></div>
    <div class="dd-divider"></div>
    <button type="button" class="dd-item" onclick="closeMenus();go('profile')"><span>${ic("user", 15)}</span>个人中心</button>
    <button type="button" class="dd-item" onclick="closeMenus();openProfileEditor()"><span>${ic("edit", 15)}</span>修改个人信息</button>
    <button type="button" class="dd-item" onclick="closeMenus();openPasswordEditor()"><span>${ic("lock", 15)}</span>设置登录密码</button>
    <button type="button" class="dd-item" onclick="closeMenus();window.open('/','_blank')"><span>${ic("monitor", 15)}</span>PC 端入口</button>
    <div class="dd-divider"></div>
    <button type="button" class="dd-item danger" onclick="closeMenus();logout()"><span>${ic("logout", 15)}</span>退出登录</button>`;
  menu.classList.add("show"); pill.classList.add("open");
}
function openOrgNameEditor() {
  const s = state.settings || {};
  openModal(`<div class="modal-hd"><h3>修改组织名称</h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-bd"><form onsubmit="saveOrgName(event)">
      <div class="field"><label>组织名称 *</label><input class="input" name="orgName" value="${h(s.orgName || "")}" maxlength="30" required placeholder="请输入组织/公司名称"></div>
      <p class="muted">修改后将同步展示在管理端顶栏、工作台概况、员工端首页与邀请信息中。</p>
      <div class="modal-ft" style="padding:12px 0 0"><button type="button" class="btn btn-ghost" onclick="closeModal()">取消</button><button class="btn btn-primary" type="submit">保存名称</button></div>
    </form></div>`);
  setTimeout(() => { const i = document.querySelector('#modalRoot input[name="orgName"]'); if (i) { i.focus(); i.select(); } }, 30);
}
async function saveOrgName(ev) {
  ev.preventDefault();
  const name = String(new FormData(ev.target).get("orgName") || "").trim();
  if (!name) { toast("请输入组织名称", "error"); return; }
  try {
    await api("/api/settings", { method: "PUT", body: JSON.stringify({ orgName: name }) });
    closeModal(); toast("组织名称已修改", "success"); await loadData();
  } catch (e) { toast(e.message, "error"); }
}
document.addEventListener("click", e => { if (!e.target.closest(".dd-wrap")) closeMenus(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenus(); });

function isNavActive(id) {
  if (state.page === id) return true;
  if (state.page === "areaDetail" && id === "area") return true;
  if (state.page === "reservationDetail" && id === "reservation") return true;
  return false;
}
function renderNav() {
  $("#sideNav").innerHTML = MENU.map(m => {
    if (!m.children) {
      return `<div class="nav-item ${state.page === m.id ? "active" : ""}" role="button" tabindex="0" onclick="go('${m.id}')" onkeydown="if(event.key==='Enter')go('${m.id}')"><span class="ico">${ic(m.icon, 17)}</span><span class="nav-txt">${m.label}</span></div>`;
    }
    const open = !!state.openGroups[m.id];
    return `<div class="nav-group ${open ? "open" : ""}">
      <div class="nav-item ${open ? "open" : ""}" role="button" tabindex="0" aria-expanded="${open}" onclick="toggleGroup('${m.id}')" onkeydown="if(event.key==='Enter')toggleGroup('${m.id}')"><span class="ico">${ic(m.icon, 17)}</span><span class="nav-txt">${m.label}</span><span class="arrow">${ic("chevron", 13)}</span></div>
      <div class="nav-sub ${open ? "show" : ""}">${m.children.map(([id, icoName, label]) => `<div class="nav-item ${isNavActive(id) ? "active" : ""}" role="button" tabindex="0" onclick="go('${id}')" onkeydown="if(event.key==='Enter')go('${id}')"><span class="ico">${ic(icoName, 15)}</span><span class="nav-txt">${label}</span></div>`).join("")}</div>
    </div>`;
  }).join("");
}
function crumbOf(page) {
  for (const m of MENU) {
    if (!m.children) { if (m.id === page) return { parent: "", title: m.label }; continue; }
    for (const [cid, , label] of m.children) {
      if (cid === page) return { parent: m.label, title: label };
      if (page === "areaDetail" && cid === "area") return { parent: m.label, title: "会议室详情" };
      if (page === "reservationDetail" && cid === "reservation") return { parent: m.label, title: "预约详情" };
    }
  }
  return { parent: "", title: TITLES[page] || "首页" };
}
function renderTopbar() {
  const c = crumbOf(state.page);
  const parentEl = $("#crumbParent"), crumbTitle = $("#crumbTitle");
  if (parentEl) parentEl.textContent = c.parent || "";
  if (crumbTitle) crumbTitle.textContent = c.title;
  const badge = $("#bellBadge");
  if (badge) {
    const n = state.bookings.filter(b => b.status === "pending").length;
    badge.textContent = n > 99 ? "99+" : String(n);
    badge.classList.toggle("show", n > 0);
  }
}
function render() {
  renderNav();
  renderTopbar();
  const map = {
    home: viewHome, overview: viewOverview, area: viewAreaList, areaDetail: viewAreaDetail,
    reservation: viewReservationList, reservationDetail: viewReservationDetail,
    myItems: () => viewItems("my"), allItems: () => viewItems("all"), stockAlerts: () => viewItems("alerts"),
    contacts: viewContacts, emailReminder: viewEmailReminder,
    membership: viewMembership, feedbacks: viewFeedbacks, banner: viewBanner,
    profile: viewProfile
  };
  $("#page").innerHTML = (map[state.page] || viewHome)();
}

/* ---------- 首页 / 工作台 ---------- */
function viewHome() {
  const s = state.settings || {}, st = state.stats || {};
  const today = todayStr();
  const trend = st.trend7 || [];
  const maxV = Math.max(2, ...trend.map(x => x.count));
  const W = 680, H = 170, pl = 32, pr = 16, pt = 16, pb = 26;
  const pts = trend.map((x, i) => [pl + i * ((W - pl - pr) / 6), pt + (1 - x.count / maxV) * (H - pt - pb)]);
  const path = pts.map((p, i) => (i ? "L" : "M") + p[0] + "," + p[1]).join(" ");
  const area = path + ` L${pts[pts.length - 1][0]},${H - pb} L${pts[0][0]},${H - pb} Z`;
  const todayList = state.bookings.filter(b => b.date === today && activeBooking(b)).sort((a, b) => a.start.localeCompare(b.start));
  const kpis = [
    ["users", st.employeeCount || 0, "员工人数", "当前组织成员", "bg-teal"],
    ["building", state.rooms.length, "会议室数量", "已配置会议室", "bg-blue"],
    ["chart", st.statusCounts ? st.statusCounts.all : 0, "累计预约", "历史累计", "bg-purple"],
    ["calendar", st.todayCount || 0, "今日预约", fmtCN(today) + " " + weekOf(today), "bg-orange"]
  ];
  return `
    <div class="page-hd">
      <div><h1>工作台</h1><div class="desc">${h(s.orgName)} · 预约管理总览</div></div>
      <div class="hd-right">
        <span class="invite-mini">员工邀请码 <b>${h(s.inviteCode)}</b> <button class="link" onclick="copyText('${h(s.inviteCode)}')">复制</button></span>
        <button class="btn btn-outline btn-sm" onclick="openInvitePoster()">${ic("userPlus")} 员工邀请海报</button>
      </div>
    </div>
    <div class="kpi-grid">${kpis.map(([icoName, v, l, sub, cl]) => `<div class="kpi">
      <div class="k-ico ${cl}">${ic(icoName, 20)}</div><div><div class="k-v">${v}</div><div class="k-l">${l}</div><div class="k-sub">${sub}</div></div>
    </div>`).join("")}</div>
    <div class="banner-soft"><span style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap">${ic("mail", 15)} <b>邮件提醒</b> · ${s.contactEmail ? `已绑定 ${h(s.contactEmail)}` : `<span class="orange">未绑定邮箱</span> · <span class="link" onclick="go('emailReminder')">去绑定</span>`}</span><span class="link" onclick="go('emailReminder')">提醒设置 →</span></div>
    <div class="dash-grid">
      <div class="card">
        <div class="card-hd"><h2>近 7 日预约趋势</h2><div class="flex" style="font-size:11px;color:var(--text-3)"><span class="teal">━ 近 7 日</span><span>○ 前 7 日</span></div></div>
        <div class="card-bd" style="padding:10px 14px 4px"><div class="muted" style="margin-bottom:6px">每日预约场次与前 7 日对比</div>
          <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:180px">
            <defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#316C72" stop-opacity=".16"/><stop offset="100%" stop-color="#316C72" stop-opacity="0"/></linearGradient></defs>
            <line x1="${pl}" y1="${pt}" x2="${W - pr}" y2="${pt}" stroke="#EEF1F4"/><line x1="${pl}" y1="${H - pb}" x2="${W - pr}" y2="${H - pb}" stroke="#E5E9EE"/>
            <path d="${area}" fill="url(#tg)"/><path d="${path}" fill="none" stroke="#316C72" stroke-width="2"/>
            ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="#fff" stroke="#316C72" stroke-width="2"/>
              <text x="${p[0]}" y="${H - 7}" text-anchor="middle" font-size="10" fill="#94A3B8">${trend[i].date.slice(5)}</text>`).join("")}
          </svg>
        </div>
      </div>
      <div class="card">
        <div class="card-hd"><h2>企业概况</h2><span class="badge idle">${h(s.plan || "企业版")} · 已解锁</span></div>
        <div class="card-bd">
          <div class="flex" style="gap:10px;margin-bottom:14px"><span class="k-ico bg-teal" style="width:36px;height:36px;border-radius:8px;display:flex;align-items:center;justify-content:center;color:#2E7D6B">${ic("building", 18)}</span><div><div class="muted">组织名称</div><b>${h(s.orgName)}</b></div></div>
          <div class="info-list">
            <div class="info-line"><span class="k">到期时间</span><span class="v">${h(s.planExpire || "长期有效")}</span></div>
            <div class="info-line"><span class="k">员工人数</span><span class="v">${st.employeeCount || 0} 人 · 不限</span></div>
            <div class="info-line"><span class="k">会议室数量</span><span class="v">已创建 ${state.rooms.length} 间 · 不限</span></div>
            <div class="info-line"><span class="k">本月邮件</span><span class="v">不限量</span></div>
          </div>
          <div class="flex" style="margin-top:16px;gap:8px">
            <button class="btn btn-ghost" style="flex:1" onclick="go('membership')">查看企业版权益</button>
            <button class="btn btn-ghost" style="flex:1" onclick="openSettingsEditor()">预约规则设置</button>
          </div>
        </div>
      </div>
    </div>
    <div class="dash-bottom">
      <div class="card">
        <div class="card-hd"><h2>今日会议日程 <span class="sub">${today} · 共 ${todayList.length} 场会议</span></h2><span class="link" onclick="go('reservation')">查看全部 →</span></div>
        <div class="table-wrap"><table class="tbl"><thead><tr><th>时间</th><th>会议室</th><th>会议主题</th><th>预约人</th><th>状态</th><th>操作</th></tr></thead><tbody>
          ${todayList.length ? todayList.map(b => `<tr><td>${b.start} – ${b.end}<div class="muted">${b.durationHours}小时</div></td><td>${h(b.roomName)}</td><td>${h(b.title)}</td><td>${h(b.booker)}</td><td><span class="badge ${b.status}">${h(b.statusLabel)}</span></td><td><span class="link" onclick="go('reservationDetail',{bookingId:'${b.id}'})">查看</span></td></tr>`).join("") : `<tr><td colspan="6"><div class="empty">今天暂无会议安排</div></td></tr>`}
        </tbody></table></div>
      </div>
      <div>
        <div class="card">
          <div class="card-hd"><h2>待办与审批</h2><span class="orange" style="font-size:12px;font-weight:700">${st.todoCount || 0} 项待处理</span></div>
          <div class="card-bd"><div class="muted" style="margin-bottom:6px">需要您处理的事项</div>${(st.todoCount || 0) === 0
            ? `<div class="todo-empty"><div class="ico" style="color:#2E9E7C">${ic("checkCircle", 32)}</div>暂时没有待处理事项<br><span class="muted">需要您审批的预约会显示在这里</span></div>`
            : `<div>${state.bookings.filter(b => b.status === "pending").map(b => `<div class="row-between" style="padding:8px 0;border-bottom:1px solid var(--line)"><div><b>${h(b.title)}</b><div class="muted">${h(b.roomName)} · ${b.date} ${b.start}-${b.end}</div></div><button class="btn btn-primary btn-sm" onclick="approve('${b.id}','approve')">通过</button></div>`).join("")}</div>`}
          </div>
        </div>
        <div class="card">
          <div class="card-hd"><h2>会议室占用排行</h2><span class="sub">今日累计占用时长</span><span class="link" style="font-size:12px" onclick="go('overview')">全部 →</span></div>
          <div class="card-bd" style="padding:8px 16px">
            ${st.roomUsage && st.roomUsage.length ? st.roomUsage.map((r, i) => `<div class="rank-row"><span class="rank-num">${pad(i + 1)}</span><span>${h(r.name)}</span><span class="rank-val">${(st.todayBookings.filter(b => b.roomId === r.id).reduce((sum, b) => sum + b.durationHours, 0)).toFixed(1)}h</span></div>`).join("") : `<div class="empty">暂无数据</div>`}
          </div>
        </div>
      </div>
    </div>`;
}

/* ---------- 会议总览 ---------- */
function weekDates() { return Array.from({ length: 7 }, (_, i) => addDays(state.weekStart, i)); }
function viewOverview() {
  const s = state.settings, days = weekDates();
  const st = state.stats || {};
  const tabs = [["single", "单会议室周表"], ["multi", "多会议室周表"], ["day", "日视图"], ["byRoom", "按会议室"]];
  const todayCount = st.todayCount || 0, ongoing = st.statusCounts ? st.statusCounts.ongoing : 0;
  const body = state.overviewTab === "single" ? weekSingleGrid(days, s)
    : state.overviewTab === "multi" ? weekMultiGrid(days, s)
    : state.overviewTab === "day" ? dayGrid(s) : overviewByRoom(todayStr());
  return `
    <div class="page-hd">
      <div><h1>会议总览</h1><div class="desc">查看各会议室的预约与空闲时段</div></div>
      <div class="hd-right">
        <div class="seg-tabs">${tabs.map(([id, l]) => `<button class="seg-tab ${state.overviewTab === id ? "active" : ""}" onclick="state.overviewTab='${id}';render()">${l}</button>`).join("")}</div>
      </div>
    </div>
    <div class="stat-strip">
      <div class="stat-mini"><span class="ico">${ic("calendar", 15)}</span><div>今日预约 <b>${pad(todayCount)}</b>场</div></div>
      <div class="stat-mini"><span class="ico">${ic("play", 13)}</span><div>正在进行 <b>${pad(ongoing)}</b>场</div></div>
      <div class="stat-mini"><span class="ico">${ic("building", 15)}</span><div>可用会议室 <b>${pad(state.rooms.length)}</b>间</div></div>
    </div>
    ${state.overviewTab !== "byRoom" && state.overviewTab !== "multi" && state.overviewTab !== "day" ? `<div class="underline-tabs" style="margin-bottom:12px">
      ${state.rooms.map(r => `<button class="underline-tab ${state.weekRoom === r.id ? "active" : ""}" onclick="state.weekRoom='${r.id}';render()">${h(r.name)}</button>`).join("")}
    </div>` : ""}
    <div class="row-between" style="margin-bottom:12px;flex-wrap:wrap;gap:10px">
      <div class="flex" style="gap:10px;flex-wrap:wrap">
        ${state.overviewTab === "multi" ? `<select class="select" style="width:160px" onchange="state.multiRoom=this.value;render()">
          <option value="" ${!state.multiRoom ? "selected" : ""}>全部会议室</option>
          ${state.rooms.map(r => `<option value="${r.id}" ${state.multiRoom === r.id ? "selected" : ""}>${h(r.name)}</option>`).join("")}
        </select>` : ""}
        ${state.overviewTab === "day" ? `<div class="day-nav">
            <button class="day-arrow" onclick="shiftDay(-1)" title="前一天">‹</button>
            <label class="day-pick"><span style="display:inline-flex;align-items:center;gap:6px">${ic("calendar", 14)} ${fmtCN(state.dayDate)} ${weekCN(state.dayDate)}</span><input type="date" value="${state.dayDate}" onchange="state.dayDate=this.value;render()"></label>
            <button class="day-arrow" onclick="shiftDay(1)" title="后一天">›</button>
            <button class="btn btn-ghost btn-sm" onclick="state.dayDate=todayStr();render()">今天</button>
          </div>`
        : state.overviewTab === "byRoom"
          ? `<div class="date-nav"><button onclick="shiftWeek(-7)">‹</button><input type="date" value="${state.weekStart}" onchange="state.weekStart=this.value;render()"><button onclick="shiftWeek(7)">›</button></div>`
          : `<div class="date-nav"><button onclick="shiftWeek(-7)">‹</button>${ic("calendar", 13)} <input type="date" value="${state.weekStart}" onchange="state.weekStart=this.value;render()"><span>${fmtCN(days[0])}–${fmtCN(days[6])}</span><button onclick="shiftWeek(7)">›</button></div>`}
      </div>
      ${state.overviewTab === "day" ? "" : `<div class="flex">
        <button class="btn btn-ghost btn-sm" onclick="exportWeekImage()">${ic("image")} 导出图片</button>
        <button class="btn btn-ghost btn-sm" onclick="exportExcel()">${ic("download")} 导出 Excel</button>
      </div>`}
    </div>
    ${body}`;
}
function shiftWeek(n) { state.weekStart = addDays(state.weekStart, n); state.dayDate = addDays(state.dayDate, n); render(); }
function shiftDay(n) { state.dayDate = addDays(state.dayDate, n); render(); }

function weekSingleGrid(days, s) {
  const start = toMin(s.timeStart), end = toMin(s.timeEnd), step = s.slotMinutes || 30;
  const rows = []; for (let m = start; m < end; m += step) rows.push(m);
  const bs = state.bookings.filter(b => activeBooking(b) && days.includes(b.date) && (!state.weekRoom || b.roomId === state.weekRoom));
  const ls = state.locks.filter(l => days.includes(l.date) && (!state.weekRoom || l.roomId === state.weekRoom));
  const today = todayStr();
  const span = end - start;
  const blockStyle = (date, a, b) => {
    const di = Math.max(0, days.indexOf(date));
    return `left:calc(86px + ${di} * ((100% - 86px) / 7) + 2px);width:calc((100% - 86px) / 7 - 4px);top:calc(${((a - start) / span) * 100}% + 2px);height:calc(${((b - a) / span) * 100}% - 4px)`;
  };
  return `<div class="card">
    <div class="card-hd"><h2><span class="h2-ico">${ic("clock", 15)}</span>预约时段 <span class="sub">${s.timeStart}–${s.timeEnd}</span></h2><span class="muted">${bs.length} 场预约</span></div>
    <div class="week-grid-wrap"><div class="week-grid">
      <div class="wg-head"><div class="wg-corner">时间</div><div class="wg-days">${days.map(d => `<div class="wg-day ${d === today ? "today" : ""}"><b>${d.slice(5, 7)}/${Number(d.slice(8))}</b><span>${weekOf(d)}</span></div>`).join("")}</div></div>
      <div class="wg-body">
        ${rows.map((m, ri) => `<div class="wg-row"><div class="wg-time">${ri % 2 === 0 ? toTime(m) : ""}</div><div class="wg-track">
          ${days.map(d => `<div class="wg-cell" onclick="quickBook('${d}',${m})"></div>`).join("")}
        </div></div>`).join("")}
        ${bs.map(x => `<div class="wg-block" style="${blockStyle(x.date, toMin(x.start), toMin(x.end))}" onclick="go('reservationDetail',{bookingId:'${x.id}'})"><strong>${x.start}-${x.end}</strong>${h(x.title)}<br>${h(x.booker)}</div>`).join("")}
        ${ls.map(x => `<div class="wg-block lock" style="${blockStyle(x.date, toMin(x.start), toMin(x.end))}" title="${h(x.reason)}">${ic("lock", 11)} ${h(x.reason || "锁定时段")}</div>`).join("")}
      </div>
    </div></div>
    <div class="row-between" style="padding:9px 14px;color:var(--text-3);font-size:11px"><span>每格 ${step} 分钟 · 上下滚动查看预约时段</span><span>点击预约查看详情</span></div>
  </div>`;
}

function weekMultiGrid(days, s) {
  const bs = state.bookings.filter(b => activeBooking(b) && days.includes(b.date) && (!state.multiRoom || b.roomId === state.multiRoom));
  const periods = [["上午", "08:00-12:00", 480, 720], ["下午", "12:00-19:00", 720, 1140]];
  return `<div class="card">
    <div class="card-hd"><h2>一周会议安排 <span class="sub">共 ${bs.length} 场</span></h2></div>
    <div class="week-grid-wrap"><div class="week-grid">
      <div class="wg-head"><div class="wg-corner">时段</div><div class="wg-days">${days.map(d => `<div class="wg-day ${d === todayStr() ? "today" : ""}"><b>${Number(d.slice(5, 7))}/${Number(d.slice(8))}</b><span>${weekOf(d)}</span></div>`).join("")}</div></div>
      ${periods.map(([label, range, a, b]) => `<div class="multi-row"><div class="wg-time">${label}<br><span style="font-weight:400">${range}</span></div><div class="multi-cells">
        ${days.map(d => {
          const list = bs.filter(x => x.date === d && overlaps(a, b, toMin(x.start), toMin(x.end)));
          return `<div class="multi-cell">${list.map(x => `<div class="wg-block" onclick="go('reservationDetail',{bookingId:'${x.id}'})"><strong>${x.start}-${x.end}</strong>${h(x.title)}<br>${h(x.roomName)} · ${h(x.booker)}</div>`).join("")}</div>`;
        }).join("")}
      </div></div>`).join("")}
    </div></div>
    <div class="row-between" style="padding:9px 14px;color:var(--text-3);font-size:11px"><span>格子内为整体预约安排</span><span>点击预约查看详情</span></div>
  </div>`;
}

function dayGrid(s) {
  const d = state.dayDate, today = todayStr(), now = nowMin();
  const openA = toMin(s.timeStart), openB = toMin(s.timeEnd), span = Math.max(60, openB - openA);
  const hours = []; for (let m = openA; m < openB; m += 60) hours.push(m);
  const bs = state.bookings.filter(b => b.date === d && activeBooking(b));
  const ls = state.locks.filter(l => l.daily || l.date === d);
  const pct = v => Math.max(0, Math.min(100, ((v - openA) / span) * 100));
  const nowPct = (now - openA) / span;
  const showNow = d === today && now >= openA && now <= openB;
  const nowLeft = `calc(${(110 * (1 - nowPct)).toFixed(1)}px + ${(nowPct * 100).toFixed(2)}%)`;
  return `<div class="card day-card">
    <div class="card-hd"><h2><span class="day-ico">${ic("clock", 12)}</span> 当前显示 <span class="day-range">${s.timeStart}–${s.timeEnd}</span></h2><span class="muted">共 ${bs.length} 场预约</span></div>
    <div class="day-scroll"><div class="day-grid">
      <div class="day-head">
        <div class="day-corner">会议室</div>
        <div class="day-hours">${hours.map(m => `<div class="day-hour">${toTime(m)}</div>`).join("")}<span class="day-hour-end">${toTime(openB)}</span></div>
      </div>
      <div class="day-body">
        ${state.rooms.map(r => {
          const roomBs = bs.filter(x => x.roomId === r.id);
          const roomLs = ls.filter(x => x.roomId === r.id);
          return `<div class="day-row">
            <div class="day-room"><b title="${h(r.name)}">${h(r.name)}</b><span class="sub">会议室</span><span class="sub">容纳 ${r.capacity} 人</span></div>
            <div class="day-track">
              <div class="day-cells">${hours.map(m => `<div class="day-cell" onclick="quickBook('${d}',${m},'${r.id}')"></div>`).join("")}</div>
              ${roomBs.map(b => {
                const l = pct(toMin(b.start)), rr = pct(toMin(b.end));
                return `<div class="day-block ${b.status === "pending" ? "pending" : ""}" style="left:${l.toFixed(2)}%;width:${Math.max(2, rr - l).toFixed(2)}%" onclick="event.stopPropagation();go('reservationDetail',{bookingId:'${b.id}'})"><strong>${h(b.title)}</strong><span>${h(b.booker)}${b.attendees ? " · " + b.attendees + "人" : ""}</span></div>`;
              }).join("")}
              ${roomLs.map(l => {
                const lf = pct(toMin(l.start)), rr = pct(toMin(l.end));
                return `<div class="day-block lock" style="left:${lf.toFixed(2)}%;width:${Math.max(2, rr - lf).toFixed(2)}%" title="${h(l.reason || "锁定时段")}">${ic("lock", 11)} ${h(l.reason || "锁定时段")}</div>`;
              }).join("")}
            </div>
          </div>`;
        }).join("") || `<div class="empty">暂无会议室</div>`}
        ${showNow ? `<div class="day-now" style="left:${nowLeft}"><span class="day-now-tag">${toTime(now)}</span></div>` : ""}
      </div>
    </div></div>
    <div class="row-between" style="padding:9px 14px;color:var(--text-3);font-size:11px"><span>表格内显示全部预约</span><span>点击会议块查看预约详情</span></div>
  </div>`;
}

function overviewByRoom(date) {
  const bs = state.bookings.filter(b => b.date === date && activeBooking(b));
  return `<div class="room-grid">${state.rooms.map(r => {
    const list = bs.filter(b => b.roomId === r.id);
    return `<div class="room-tile" style="cursor:default"><div class="body">
      <div class="row-between"><h3>${h(r.name)}</h3><span class="orange" style="font-weight:700">${list.length} 个预约</span></div>
      ${list.length ? list.map(b => `<div style="padding:8px 0;border-top:1px solid #F1F4F7;cursor:pointer" onclick="go('reservationDetail',{bookingId:'${b.id}'})"><b>${h(b.booker)}</b> <span class="muted">${b.start}-${b.end}</span><div>${h(b.title)}</div></div>`).join("") : `<div class="muted" style="padding:12px 0">暂无预约</div>`}
      <button class="btn btn-outline btn-sm" style="width:100%;margin-top:8px" onclick="go('areaDetail',{roomId:'${r.id}'})">查看会议室</button>
    </div></div>`;
  }).join("")}</div>`;
}

/* ---------- 会议室列表 ---------- */
function viewAreaList() {
  const sort = state.areaSort || "default";
  const rooms = state.rooms.map((r, i) => ({ r, i }));
  if (sort === "capacity") rooms.sort((a, b) => b.r.capacity - a.r.capacity || a.i - b.i);
  else if (sort === "name") rooms.sort((a, b) => String(a.r.name).localeCompare(String(b.r.name), "zh"));
  const isDefault = sort === "default";
  const pageSize = 9;
  const pages = Math.max(1, Math.ceil(rooms.length / pageSize));
  const curPage = Math.min(Math.max(1, state.roomPage || 1), pages);
  state.roomPage = curPage;
  const pageRooms = rooms.slice((curPage - 1) * pageSize, curPage * pageSize);
  let roomNums = "";
  for (let i = 1; i <= pages; i++) roomNums += `<button class="pg-btn ${i === curPage ? "cur" : ""}" onclick="setRoomPage(${i})">${i}</button>`;
  return `<div class="page-hd">
    <div><h1>会议室预定 <span class="muted" style="font-weight:400">/ 会议室列表</span></h1></div>
    <div class="hd-right">
      <select class="select" style="height:32px" aria-label="排序方式" onchange="state.areaSort=this.value;state.roomPage=1;render()">
        <option value="default" ${sort === "default" ? "selected" : ""}>默认顺序</option>
        <option value="capacity" ${sort === "capacity" ? "selected" : ""}>按容纳人数</option>
        <option value="name" ${sort === "name" ? "selected" : ""}>按名称</option>
      </select>
      <button class="btn btn-primary btn-sm" onclick="openRoomEditor()">${ic("plus")} 新建会议室</button>
    </div>
  </div>
  <div class="filter-tabs" style="margin-bottom:12px"><button class="filter-tab active">会议室</button></div>
  <div class="room-grid">${pageRooms.map(({ r, i }) => `<div class="room-tile" tabindex="0" role="button" aria-label="查看 ${h(r.name)} 详情" onclick="go('areaDetail',{roomId:'${r.id}'})" onkeydown="if(event.key==='Enter'){go('areaDetail',{roomId:'${r.id}'})}">
    <div class="cover">${r.cover ? `<img src="/uploads/${h(r.cover)}" alt="${h(r.name)}">` : `<div class="ph">${ic("building", 40)}</div>`}<div class="cover-mask"><span class="mask-btn">查看详情</span></div></div>
    <div class="body"><div class="row-between"><div><h3>${h(r.name)}</h3><div class="cap" style="display:flex;align-items:center;gap:5px">${ic("users", 13)} ${r.capacity}人</div></div>${isDefault ? `<div class="flex tile-acts"><button class="btn btn-ghost btn-sm" title="上移" ${i === 0 ? "disabled" : ""} onclick="event.stopPropagation();moveRoom(${i},-1)">↑</button><button class="btn btn-ghost btn-sm" title="下移" ${i === state.rooms.length - 1 ? "disabled" : ""} onclick="event.stopPropagation();moveRoom(${i},1)">↓</button></div>` : ""}</div></div>
  </div>`).join("")}</div>
  <div class="pager area-pager"><span>共 ${state.rooms.length} 间会议室</span>
    <button class="pg-btn" ${curPage <= 1 ? "disabled" : ""} onclick="setRoomPage(${curPage - 1})" aria-label="上一页">‹</button>${roomNums}<button class="pg-btn" ${curPage >= pages ? "disabled" : ""} onclick="setRoomPage(${curPage + 1})" aria-label="下一页">›</button>
    <span class="muted">${pageSize} / 页</span></div>`;
}
function setRoomPage(p) { state.roomPage = p; render(); }

/* ---------- 会议室详情 ---------- */
function viewAreaDetail() {
  const r = state.rooms.find(x => x.id === state.areaDetailId) || state.rooms[0];
  if (!r) return `<div class="empty">暂无会议室</div>`;
  const s = state.settings;
  const today = todayStr(), now = nowMin();
  const count = state.bookings.filter(b => b.roomId === r.id && activeBooking(b)).length;
  const busy = state.bookings.some(b => b.roomId === r.id && b.date === today && activeBooking(b) && toMin(b.start) <= now && now < toMin(b.end));
  const days = Array.from({ length: 7 }, (_, i) => addDays(state.areaDetailStart, i));
  const start = toMin(s.timeStart), end = toMin(s.timeEnd), step = s.slotMinutes || 30;
  const cols = []; for (let m = start; m < end; m += step) cols.push(m);
  const bs = state.bookings.filter(b => b.roomId === r.id && activeBooking(b) && days.includes(b.date));
  const ls = state.locks.filter(l => l.roomId === r.id && (l.daily || days.includes(l.date)));
  return `
    <div class="row-between" style="margin-bottom:12px;flex-wrap:wrap;gap:10px">
      <button class="btn btn-ghost btn-sm" onclick="go('area')">← 返回</button>
      <div class="flex" style="flex-wrap:wrap">
        <button class="btn btn-ghost btn-sm" onclick="showPoster('${r.id}')">${ic("qr")} 会议室二维码海报</button>
        <button class="btn btn-ghost btn-sm" onclick="openLockEditor('${r.id}')">${ic("lock")} 锁定时段</button>
        <button class="btn btn-outline btn-sm" onclick="openRoomEditor('${r.id}')">${ic("edit")} 编辑</button>
        <button class="btn btn-danger-outline btn-sm" onclick="deleteRoom('${r.id}')">${ic("trash")} 删除</button>
      </div>
    </div>
    <div class="card detail-hd">
      <div class="cover">${r.cover ? `<img src="/uploads/${h(r.cover)}">` : `<div class="ph">${ic("building", 40)}</div>`}</div>
      <div class="info">
        <div class="room-kicker">会议室</div>
        <h2>${h(r.name)} <span class="badge ${busy ? "inuse" : "idle"}">${busy ? "会议中" : "空闲"}</span></h2>
        <div class="metrics">
          <div class="metric"><span class="m-ico">${ic("user", 16)}</span><div><div class="m-v">${r.capacity}</div><div class="m-l">容纳人数</div></div></div>
          <div class="metric"><span class="m-ico">${ic("calendar", 16)}</span><div><div class="m-v">${count}</div><div class="m-l">全部预约</div></div></div>
        </div>
        <div class="muted" style="margin-bottom:6px">会议室设备</div>
        <div class="equip-tags">${(r.equipment || []).map(x => `<span>${h(x)}</span>`).join("") || `<span>暂无设备</span>`}</div>
      </div>
    </div>
    <div class="filter-tabs" style="margin-bottom:12px">
      <button class="filter-tab ${state.areaDetailTab === "schedule" ? "active" : ""}" onclick="state.areaDetailTab='schedule';render()">预订时间表</button>
      <button class="filter-tab ${state.areaDetailTab === "records" ? "active" : ""}" onclick="state.areaDetailTab='records';render()">预订记录</button>
    </div>
    ${state.areaDetailTab === "records" ? areaBookingList(r) : areaScheduleMatrix(r, days, cols, bs, ls, start, step)}`;
}
function areaScheduleMatrix(r, days, cols, bs, ls, start, step) {
  const today = todayStr(), now = nowMin();
  return `<div class="card">
    <div class="card-hd">
      <div class="flex">
        <div class="date-nav"><button onclick="state.areaDetailStart='${addDays(state.areaDetailStart,-7)}';render()">‹</button><input type="date" value="${state.areaDetailStart}" onchange="state.areaDetailStart=this.value;render()"><button onclick="state.areaDetailStart='${addDays(state.areaDetailStart,7)}';render()">›</button></div>
      </div>
      <div class="m-legend"><span><i class="legend-free"></i>可预约</span><span><i class="legend-booked"></i>已预订</span><span><i class="legend-locked"></i>锁定时段</span><span><i class="legend-past"></i>已过时间</span></div>
    </div>
    <div class="matrix-wrap"><table class="matrix-tbl" onmousedown="matrixDown(event)" onmouseover="matrixOver(event)" onselectstart="return false"><thead><tr>
      <th style="min-width:96px;padding:7px 8px!important">星期　时间</th>
      ${cols.map(m => `<th class="m-th-slot">${toTime(m)}<br>${toTime(m + step)}</th>`).join("")}
    </tr></thead><tbody>
      ${days.map(d => `<tr>
        <td class="m-day-head ${weekOf(d) === "周六" || weekOf(d) === "周日" ? "weekend" : ""}"><b>${weekOf(d)}</b><br><b>${fmtShort(d)}</b></td>
        ${cols.map(m => {
          const a = m, b = m + step;
          const past = d < today || (d === today && a <= now);
          const bk = bs.find(x => x.date === d && overlaps(a, b, toMin(x.start), toMin(x.end)));
          const lk = ls.find(x => (x.daily || x.date === d) && overlaps(a, b, toMin(x.start), toMin(x.end)));
          if (bk) {
            if (toMin(bk.start) !== a) return ""; // covered by colspan to the left
            const rs = Math.max(1, Math.round((toMin(bk.end) - toMin(bk.start)) / step));
            return `<td class="m-cell booked" colspan="${rs}" onclick="go('reservationDetail',{bookingId:'${bk.id}'})">${h(bk.title)}<br>${h(bk.booker)} ${bk.attendees || ""}人</td>`;
          }
          if (lk) {
            if (toMin(lk.start) !== a) return "";
            const rs = Math.max(1, Math.round((toMin(lk.end) - toMin(lk.start)) / step));
            return `<td class="m-cell locked" colspan="${rs}" title="${h(lk.reason)}">${ic("lock", 12)}</td>`;
          }
          return `<td class="m-cell ${past ? "past" : "free"}" data-d="${d}" data-a="${a}" data-room="${r.id}"></td>`;
        }).join("")}
      </tr>`).join("")}
    </tbody></table></div>
    <div class="row-between" style="padding:9px 14px;color:var(--text-3);font-size:11px"><span>按住鼠标拖动可连续选择时段，松开后创建预约</span><span>点击会议块查看预约详情</span></div></div>`;
}
/* 时间表拖动选时段 */
let _matrixDrag = null;
function matrixDown(ev) {
  if (ev.button !== 0) return;
  const td = ev.target.closest && ev.target.closest("td.m-cell.free");
  if (!td || _matrixDrag) return;
  ev.preventDefault();
  const step = state.settings.slotMinutes || 30;
  const date = td.dataset.d, anchor = Number(td.dataset.a);
  const slots = new Set([...document.querySelectorAll("td.m-cell.free")].filter(x => x.dataset.d === date).map(x => Number(x.dataset.a)));
  let lo = anchor, hi = anchor + step;
  while (slots.has(lo - step)) lo -= step;
  while (slots.has(hi)) hi += step;
  _matrixDrag = { date, roomId: td.dataset.room, anchor, cur: anchor, lo, hi, moved: false, step, x: ev.clientX, y: ev.clientY };
  document.body.classList.add("matrix-dragging");
  paintMatrixDrag();
}
function matrixOver(ev) {
  if (!_matrixDrag) return;
  const td = ev.target.closest && ev.target.closest("td.m-cell.free");
  if (!td) return;
  _matrixDrag.x = ev.clientX; _matrixDrag.y = ev.clientY;
  if (td.dataset.d !== _matrixDrag.date) return;
  const a = Number(td.dataset.a);
  if (a < _matrixDrag.lo || a >= _matrixDrag.hi) return;
  if (a !== _matrixDrag.cur) { _matrixDrag.cur = a; _matrixDrag.moved = _matrixDrag.moved || a !== _matrixDrag.anchor; }
  paintMatrixDrag();
}
function paintMatrixDrag() {
  const dg = _matrixDrag; if (!dg) return;
  const step = dg.step;
  const lo = Math.min(dg.anchor, dg.cur), hi = Math.max(dg.anchor, dg.cur) + step;
  document.querySelectorAll("td.m-cell.pick").forEach(td => td.classList.remove("pick"));
  document.querySelectorAll("td.m-cell.free").forEach(td => {
    if (td.dataset.d !== dg.date) return;
    const a = Number(td.dataset.a);
    if (a >= lo && a < hi) td.classList.add("pick");
  });
  let tip = document.getElementById("dragTip");
  if (!tip) { tip = document.createElement("div"); tip.id = "dragTip"; tip.className = "drag-tip"; document.body.appendChild(tip); }
  tip.textContent = toTime(lo) + "–" + toTime(hi) + " · 松开创建预约";
  tip.style.left = (dg.x + 14) + "px"; tip.style.top = (dg.y + 16) + "px";
}
function matrixDragCleanup() {
  document.querySelectorAll("td.m-cell.pick").forEach(td => td.classList.remove("pick"));
  document.body.classList.remove("matrix-dragging");
  const tip = document.getElementById("dragTip"); if (tip) tip.remove();
}
function matrixUp() {
  const dg = _matrixDrag; if (!dg) return;
  _matrixDrag = null;
  matrixDragCleanup();
  const startMin = Math.min(dg.anchor, dg.cur);
  const endMin = Math.max(dg.anchor, dg.cur) + dg.step;
  quickBook(dg.date, startMin, dg.roomId, endMin);
}
document.addEventListener("mouseup", matrixUp);
/* ---------- 会议室详情 · 预订记录（列表，对齐参考站） ---------- */
function areaSetTab(k) { state.areaFilter.tab = k; state.areaPage = 1; render(); }
function resetAreaFilter() { state.areaFilter = { tab: "all", from: "", to: "", keyword: "" }; state.areaPage = 1; render(); }
async function downloadAdminExport(query, filename, okMsg) {
  const res = await fetch("/api/bookings/export?" + query, { headers: { "x-admin-token": state.token } });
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
async function exportRoomExcel(roomId) {
  const f = state.areaFilter, q = new URLSearchParams({ format: "xls", roomId });
  if (f.tab !== "all") q.set("status", f.tab);
  if (f.from) q.set("from", f.from);
  if (f.to) q.set("to", f.to);
  if (String(f.keyword || "").trim()) q.set("keyword", String(f.keyword).trim());
  try { await downloadAdminExport(q.toString(), "会议室预定记录.xls"); } catch (e) { toast(e.message, "error"); }
}
function areaPager(total) {
  const size = state.areaPageSize || 10;
  const pages = Math.max(1, Math.ceil(total / size));
  const cur = Math.min(Math.max(1, state.areaPage), pages);
  let nums = "";
  if (pages <= 7) {
    for (let i = 1; i <= pages; i++) nums += `<button class="pg-btn ${i === cur ? "cur" : ""}" onclick="state.areaPage=${i};render()">${i}</button>`;
  } else {
    nums += `<button class="pg-btn ${cur === 1 ? "cur" : ""}" onclick="state.areaPage=1;render()">1</button>`;
    if (cur > 3) nums += `<span class="pg-gap">…</span>`;
    for (let i = Math.max(2, cur - 1); i <= Math.min(pages - 1, cur + 1); i++) nums += `<button class="pg-btn ${i === cur ? "cur" : ""}" onclick="state.areaPage=${i};render()">${i}</button>`;
    if (cur < pages - 2) nums += `<span class="pg-gap">…</span>`;
    nums += `<button class="pg-btn ${cur === pages ? "cur" : ""}" onclick="state.areaPage=${pages};render()">${pages}</button>`;
  }
  return `<div class="pager area-pager">
    <span>共 ${total} 条</span>
    <button class="pg-btn" ${cur <= 1 ? "disabled" : ""} onclick="state.areaPage=${cur - 1};render()" aria-label="上一页">‹</button>
    ${nums}
    <button class="pg-btn" ${cur >= pages ? "disabled" : ""} onclick="state.areaPage=${cur + 1};render()" aria-label="下一页">›</button>
    <select class="select pg-size" onchange="state.areaPageSize=Number(this.value);state.areaPage=1;render()">${[10, 20, 50].map(n => `<option value="${n}" ${n === size ? "selected" : ""}>${n} / 页</option>`).join("")}</select>
  </div>`;
}
function areaBookingList(r) {
  const f = state.areaFilter;
  const all = state.bookings.filter(b => b.roomId === r.id);
  const counts = { all: all.length };
  STATUS.slice(1).forEach(([k]) => { counts[k] = all.filter(b => b.status === k).length; });
  let list = all.slice();
  if (f.tab !== "all") list = list.filter(b => b.status === f.tab);
  if (f.from) list = list.filter(b => b.date >= f.from);
  if (f.to) list = list.filter(b => b.date <= f.to);
  const kw = String(f.keyword || "").trim().toLowerCase();
  if (kw) list = list.filter(b => [b.title, b.booker, b.phone].some(x => String(x || "").toLowerCase().includes(kw)));
  list.sort((a, b) => (b.date + b.start + (b.createdAt || "")).localeCompare(a.date + a.start + (a.createdAt || "")));
  const size = state.areaPageSize || 10;
  const pages = Math.max(1, Math.ceil(list.length / size));
  if (state.areaPage > pages) state.areaPage = pages;
  if (state.areaPage < 1) state.areaPage = 1;
  const pageList = list.slice((state.areaPage - 1) * size, state.areaPage * size);
  return `<div class="card area-list-card">
    <div class="area-list-top">
      <div class="pill-tabs area-pills">${STATUS.map(([k, l]) => `<button class="pill-tab ${f.tab === k ? "active" : ""}" onclick="areaSetTab('${k}')">${l}<b>${counts[k] || 0}</b></button>`).join("")}</div>
      <div class="info-banner">${ic("info", 14)}<span>企业版已解锁：可导出该会议室全部预约记录，支持按状态与时间范围筛选</span></div>
      <div class="area-filter">
        <span class="af-label">日期范围</span>
        <input class="input af-date" type="date" value="${h(f.from)}" aria-label="开始日期" onchange="state.areaFilter.from=this.value;state.areaPage=1;render()">
        <span class="af-sep">→</span>
        <input class="input af-date" type="date" value="${h(f.to)}" aria-label="结束日期" onchange="state.areaFilter.to=this.value;state.areaPage=1;render()">
        <span class="af-label" style="margin-left:4px">姓名/电话</span>
        <input class="input af-kw" placeholder="请输入姓名/电话" value="${h(f.keyword)}" oninput="state.areaFilter.keyword=this.value" onkeydown="if(event.key==='Enter'){state.areaPage=1;render()}">
        <span class="spacer"></span>
        <button class="btn btn-soft btn-sm" onclick="exportRoomExcel('${r.id}')">${ic("download")} 导出</button>
        <button class="btn btn-soft btn-sm" onclick="resetAreaFilter()">${ic("reset")} 重置</button>
        <button class="btn btn-primary btn-sm" onclick="state.areaPage=1;render()">${ic("search")} 搜索</button>
      </div>
    </div>
    <div class="table-wrap area-tbl-wrap"><table class="tbl area-tbl"><thead><tr><th>场地名称</th><th>会议主题</th><th>预订人</th><th>电话</th><th>使用日期</th><th>开始时间</th><th>结束时间</th><th>状态</th><th>创建时间</th><th>操作</th></tr></thead><tbody>
      ${pageList.length ? pageList.map(b => `<tr>
        <td>${h(b.roomName)}</td><td>${h(b.title)}${b.seriesId ? `<div class="muted" style="font-size:11px">周期 ${b.repeatIndex}/${b.repeatTotal}</div>` : ""}</td><td>${h(b.booker)}</td><td>${h(b.phone || "-")}</td>
        <td>${b.date}</td><td>${b.start}</td><td>${b.end}</td>
        <td><span class="st-txt ${b.status}">${h(b.statusLabel)}</span></td>
        <td>${fmtDT(b.createdAt, true)}</td>
        <td><button class="btn btn-primary btn-sm" onclick="go('reservationDetail',{bookingId:'${b.id}'})">详情</button></td>
      </tr>`).join("") : `<tr><td colspan="10"><div class="empty">暂无符合条件的预订记录</div></td></tr>`}
    </tbody></table></div>
    ${areaPager(list.length)}
  </div>`;
}

/* ---------- 预定记录 ---------- */
function reservationFilteredList() {
  const f = state.recordFilter;
  let list = state.bookings.slice();
  if (state.recordScope === "mine") {
    const me = currentAdmin();
    list = list.filter(b => me.id && (b.bookerId ? b.bookerId === me.id : (!b.bookerId && b.booker === me.name)));
  }
  if (state.recordTab !== "all") list = list.filter(b => b.status === state.recordTab);
  if (f.roomId) list = list.filter(b => b.roomId === f.roomId);
  if (f.from) list = list.filter(b => b.date >= f.from);
  if (f.to) list = list.filter(b => b.date <= f.to);
  if (f.keyword) { const k = f.keyword.toLowerCase(); list = list.filter(b => [b.title, b.booker, b.phone].some(x => String(x || "").toLowerCase().includes(k))); }
  list.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")) || String(b.date + b.start).localeCompare(String(a.date + a.start)));
  return list;
}
function reservationResultsHtml() {
  const list = reservationFilteredList();
  state._visibleIds = list.map(b => b.id);
  const size = state.recordPageSize || 10;
  const pages = Math.max(1, Math.ceil(list.length / size));
  if (state.recordPage > pages) state.recordPage = pages;
  if (state.recordPage < 1) state.recordPage = 1;
  const pageList = list.slice((state.recordPage - 1) * size, state.recordPage * size);
  state._visiblePageIds = pageList.map(b => b.id);
  return `<div class="card">
      <div class="card-hd"><h2>预约记录 <span class="sub">共 ${list.length} 条 · 按提交时间倒序</span></h2>
        <label class="check-line"><input type="checkbox" onchange="toggleAll(this.checked)"> 全选本页</label>
      </div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th style="width:34px"></th><th>场地名称</th><th>会议主题</th><th>预订人</th><th>电话</th><th>使用日期</th><th>开始时间</th><th>结束时间</th><th>状态</th><th>创建时间</th><th>操作</th></tr></thead><tbody>
        ${pageList.length ? pageList.map(b => `<tr>
          <td><input type="checkbox" ${state.selected.has(b.id) ? "checked" : ""} onchange="toggleSel('${b.id}',this.checked)"></td>
          <td><b>${h(b.roomName)}</b>${b.seriesId ? `<div class="muted" style="font-size:11px">周期 ${b.repeatIndex}/${b.repeatTotal}</div>` : ""}</td><td>${h(b.title)}</td><td>${h(b.booker)}</td><td>${h(b.phone || "-")}</td>
          <td>${b.date}</td><td>${b.start}</td><td>${b.end}</td><td><span class="badge ${b.status}">${h(b.statusLabel)}</span>${b.status === "pending" && b.approvalStep === 2 ? `<div class="muted" style="font-size:11px">待第二审核人</div>` : ""}</td>
          <td>${fmtDT(b.createdAt, true)}</td>
          <td><div class="acts">${b.status === "pending" ? `<button class="btn btn-primary btn-sm" onclick="approve('${b.id}','approve')">通过</button><button class="btn btn-danger-outline btn-sm" onclick="approve('${b.id}','reject')">拒绝</button>` : ""}
            ${b.canCancel && b.status !== "pending" ? `<button class="btn btn-danger btn-sm" onclick="cancelBooking('${b.id}')">取消</button>` : ""}
            <button class="btn btn-outline btn-sm" onclick="go('reservationDetail',{bookingId:'${b.id}'})">详情</button></div></td>
        </tr>`).join("") : `<tr><td colspan="11"><div class="empty">暂无符合条件的预定记录</div></td></tr>`}
      </tbody></table></div>
      ${recordPager(list.length)}
    </div>`;
}
function recordPager(total) {
  const size = state.recordPageSize || 10;
  const pages = Math.max(1, Math.ceil(total / size));
  const cur = Math.min(Math.max(1, state.recordPage || 1), pages);
  let nums = "";
  if (pages <= 7) {
    for (let i = 1; i <= pages; i++) nums += `<button class="pg-btn ${i === cur ? "cur" : ""}" onclick="setRecordPage(${i})">${i}</button>`;
  } else {
    nums += `<button class="pg-btn ${cur === 1 ? "cur" : ""}" onclick="setRecordPage(1)">1</button>`;
    if (cur > 3) nums += `<span class="pg-gap">…</span>`;
    for (let i = Math.max(2, cur - 1); i <= Math.min(pages - 1, cur + 1); i++) nums += `<button class="pg-btn ${i === cur ? "cur" : ""}" onclick="setRecordPage(${i})">${i}</button>`;
    if (cur < pages - 2) nums += `<span class="pg-gap">…</span>`;
    nums += `<button class="pg-btn ${cur === pages ? "cur" : ""}" onclick="setRecordPage(${pages})">${pages}</button>`;
  }
  return `<div class="pager area-pager">
    <span>共 ${total} 条</span>
    <button class="pg-btn" ${cur <= 1 ? "disabled" : ""} onclick="setRecordPage(${cur - 1})" aria-label="上一页">‹</button>
    ${nums}
    <button class="pg-btn" ${cur >= pages ? "disabled" : ""} onclick="setRecordPage(${cur + 1})" aria-label="下一页">›</button>
    <select class="select pg-size" aria-label="每页条数" onchange="state.recordPageSize=Number(this.value);state.recordPage=1;refreshReservationResults()">${[10, 20, 50].map(n => `<option value="${n}" ${n === size ? "selected" : ""}>${n} / 页</option>`).join("")}</select>
  </div>`;
}
function refreshReservationResults() {
  const box = document.getElementById("reservationResults");
  if (box) box.innerHTML = reservationResultsHtml();
}
function setRecordPage(p) { state.recordPage = p; refreshReservationResults(); }
function onRecordKeyword(el) {
  state.recordFilter.keyword = el.value;
  state.recordPage = 1;
  refreshReservationResults();
}
function viewReservationList() {
  const f = state.recordFilter;
  const counts = state.stats ? state.stats.statusCounts : {};
  const selectedPending = state.bookings.filter(b => state.selected.has(b.id) && b.status === "pending").length;
  return `
    <div class="page-hd"><div><h1>会议室预定 <span class="muted" style="font-weight:400">/ 预定记录</span></h1></div></div>
    <div class="filter-tabs" style="margin-bottom:12px">
      <button class="filter-tab ${state.recordScope === "mine" ? "active" : ""}" onclick="state.recordScope='mine';state.recordPage=1;render()">我的申请</button>
      <button class="filter-tab ${state.recordScope === "all" ? "active" : ""}" onclick="state.recordScope='all';state.recordPage=1;render()">全部申请</button>
    </div>
    <div class="pill-tabs" style="margin-bottom:10px">${STATUS.map(([k, l]) => `<button class="pill-tab ${state.recordTab === k ? "active" : ""}" onclick="state.recordTab='${k}';state.selected.clear();state.recordPage=1;render()">${l}<b>${counts[k] || 0}</b></button>`).join("")}</div>
    <div class="banner-soft" style="justify-content:flex-start;gap:8px">${ic("checkCircle", 15)}<span>企业版已解锁：可导出全部预约记录，支持批量通过/拒绝与批量取消</span></div>
    <div class="toolbar">
      <select class="select" onchange="state.recordFilter.roomId=this.value;state.recordPage=1;render()"><option value="">请选择会议室</option>${state.rooms.map(r => `<option value="${r.id}" ${f.roomId === r.id ? "selected" : ""}>${h(r.name)}</option>`).join("")}</select>
      <span class="muted">日期范围</span><input class="input" type="date" value="${h(f.from)}" onchange="state.recordFilter.from=this.value;state.recordPage=1;render()"><span class="muted">→</span><input class="input" type="date" value="${h(f.to)}" onchange="state.recordFilter.to=this.value;state.recordPage=1;render()">
      <input class="input" placeholder="姓名/电话" value="${h(f.keyword)}" oninput="onRecordKeyword(this)" style="width:150px">
      <span class="spacer"></span>
      ${state.selected.size ? `${selectedPending ? `<button class="btn btn-primary btn-sm" onclick="batchApprove('approve')">批量通过 (${selectedPending})</button><button class="btn btn-danger-outline btn-sm" onclick="batchApprove('reject')">批量拒绝 (${selectedPending})</button>` : ""}<button class="btn btn-danger-outline btn-sm" onclick="batchCancel()">批量取消 (${state.selected.size})</button>` : ""}
      <button class="btn btn-ghost btn-sm" onclick="exportExcel()">${ic("download")} 导出</button>
      <button class="btn btn-ghost btn-sm" onclick="state.recordFilter={roomId:'',from:'',to:'',keyword:''};state.recordPage=1;state.selected.clear();render()">重置</button>
      <button class="btn btn-primary btn-sm" onclick="state.recordPage=1;render()">搜索</button>
    </div>
    <div id="reservationResults">${reservationResultsHtml()}</div>`;
}
function toggleSel(id, ck) { if (ck) state.selected.add(id); else state.selected.delete(id); render(); }
function toggleAll(ck) { state.selected = ck ? new Set(state._visiblePageIds || state._visibleIds || []) : new Set(); render(); }
async function cancelBooking(id) {
  const reason = prompt("请输入取消原因（选填）：\n如：会议室临时占用 / 设备故障 / 时间调整 / 其他", "");
  if (reason === null) return;
  try { await api("/api/bookings/" + id, { method: "DELETE", body: JSON.stringify({ reason }) }); toast("已取消预约", "success"); loadData(); }
  catch (e) { toast(e.message, "error"); }
}
async function batchCancel() {
  if (!state.selected.size) return;
  const pending = state.bookings.filter(b => state.selected.has(b.id) && b.status === "pending").length;
  const reason = prompt("批量取消 " + state.selected.size + " 条预约" + (pending ? "（含待审核 " + pending + " 条）" : "") + "\n请输入取消原因（选填）：\n如：会议室临时占用 / 设备故障 / 时间调整 / 其他", "");
  if (reason === null) return;
  try {
    const r = await api("/api/bookings/cancel-batch", { method: "POST", body: JSON.stringify({ ids: [...state.selected], reason }) });
    const fail = (r.failed || []).length;
    toast("已取消 " + (r.cancelled || 0) + " 条预约" + (fail ? "，" + fail + " 条未能取消：" + r.failed[0].error : ""), fail ? "error" : "success");
    state.selected.clear(); loadData();
  } catch (e) { toast(e.message, "error"); }
}
async function approve(id, action) {
  let reason = "";
  if (action === "reject") { const r = prompt("请输入拒绝原因：", "该时段暂不可用"); if (r === null) return; reason = r; }
  try {
    const res = await api("/api/bookings/" + id + "/approve", { method: "POST", body: JSON.stringify({ action, reason }) });
    toast(action === "reject" ? "已拒绝该预约" : (res.approvalStage === "second" ? "已通过第一级审核，等待第二审核人通过" : "已通过审核"), "success");
    loadData();
  } catch (e) { toast(e.message, "error"); }
}
async function batchApprove(action) {
  const ids = state.bookings.filter(b => state.selected.has(b.id) && b.status === "pending").map(b => b.id);
  if (!ids.length) { toast("请先选择待审核的预约", "error"); return; }
  let reason = "";
  if (action === "reject") { const r = prompt("批量拒绝 " + ids.length + " 条预约\n请输入拒绝原因：", "该时段暂不可用"); if (r === null) return; reason = r; }
  else if (!confirm("确定批量通过选中的 " + ids.length + " 条待审核预约吗？")) return;
  try {
    const r = await api("/api/bookings/approve-batch", { method: "POST", body: JSON.stringify({ ids, action, reason }) });
    const fail = (r.failed || []).length;
    state.selected.clear();
    toast((action === "reject" ? "已拒绝 " + r.succeeded + " 条" : "已通过 " + r.succeeded + " 条") + (fail ? "，" + fail + " 条失败：" + r.failed[0].error : ""), fail ? "error" : "success");
    loadData();
  } catch (e) { toast(e.message, "error"); }
}

/* ---------- 预约详情 ---------- */
function bookingDept(b) {
  const u = (state.users || []).find(x => x.id === b.bookerId || x.name === b.booker);
  return b.department || (u && u.department) || "综合部";
}
function forwardStatus(b) {
  if (b.status === "pending") return "待审核";
  if (b.status === "expired") return "已过期";
  if (b.status === "cancelled") return b.rejectReason ? "已拒绝" : "已撤销";
  return "已同意";
}
function forwardRows(b) {
  return [
    ["申请人", b.booker], ["所属部门", bookingDept(b)], ["会议室", b.roomName], ["会议主题", b.title],
    ["预约日期", b.date], ["预约时间", b.start + " - " + b.end], ["预约时长", b.durationHours + "小时"],
    ["参会人数", b.attendees ? b.attendees + " 人" : "-"], ["状态", forwardStatus(b)]
  ];
}
function forwardPlainText(b) { return "会议室预定\n" + forwardRows(b).map(([k, v]) => k + "：" + v).join("\n"); }

function viewReservationDetail() {
  const b = state.bookings.find(x => x.id === state.bookingDetailId) || state.bookings[0];
  if (!b) return `<div class="empty">暂无预约详情</div>`;
  const s = state.settings || {};
  const r = state.rooms.find(x => x.id === b.roomId);
  const createdMs = b.createdAt ? new Date(b.createdAt).getTime() : Date.now();
  const elapsed = Math.max(0, Math.floor((Date.now() - createdMs) / 60000));
  const elapsedText = elapsed >= 60 ? `${Math.floor(elapsed / 60)}小时${elapsed % 60}分钟` : `${elapsed}分钟`;
  const rows = [
    ["会议室名称", b.roomName], ["容纳人数", r ? r.capacity + "人" : "-"],
    ["会议主题", b.title], ["预定日期", b.date],
    ["使用时段", b.start + " - " + b.end], ["预定时长", b.durationHours + "小时"],
    ["参会人数", b.attendees ? b.attendees + "人" : "-"], ["预订人", b.booker],
    ["联系电话", b.phone || "-"], ["单位/部门", bookingDept(b)],
    ["申请时间", fmtDT(b.createdAt, false)]
  ];
  if (b.seriesId) rows.push(["周期预定", (b.repeatMode === "day" ? "按天" : "按周") + "重复 · 第 " + b.repeatIndex + " / " + b.repeatTotal + " 次"]);
  if (b.status === "pending") rows.push(["审批进度", b.approvalStep === 2 ? "第一级已通过，待第二审核人审批" : "待第一审核人审批"]);
  if (b.rejectReason) rows.push(["拒绝/取消原因", b.rejectReason]);
  if (b.cancelReason) rows.push(["取消原因", b.cancelReason]);
  const email = String(s.contactEmail || "").trim();
  const remindTitle = !email ? "尚未绑定提醒邮箱" : (s.emailReminder ? "会议开始提醒已开启" : "会议开始提醒未开启");
  const remindSub = !email ? "请先绑定邮箱，再开启会议开始提醒。" : (s.emailReminder ? `会议开始前会向绑定邮箱 ${email} 发送提醒。` : `提醒邮箱 ${email} 已绑定，开启后将在会议开始前发送提醒。`);
  const canCancel = !!b.canCancel;
  return `
    <div class="rd-top no-print">
      <button class="btn btn-ghost btn-sm" onclick="go('reservation')">← 返回</button>
      <div class="flex rd-acts">
        <button class="btn btn-soft btn-sm" onclick="copyForwardText('${b.id}')">${ic("copy")} 复制转发文字</button>
        <button class="btn btn-soft btn-sm" onclick="showPoster(null,'${b.id}')">${ic("share")} 海报分享</button>
        <button class="btn btn-primary btn-sm" onclick="window.print()">${ic("print")} 打印</button>
      </div>
    </div>
    <div class="card rd-status">
      <span class="rd-ava">${ic("building", 22)}</span>
      <div>
        <span class="rd-badge ${b.status}">${h(b.statusLabel)}</span>
        <div class="rd-elapsed">总用时: ${elapsedText}</div>
      </div>
    </div>
    <div class="card"><div class="card-hd"><h2>预定信息</h2></div><div class="card-bd">
      <div class="rd-info">${rows.map(([k, v]) => `<div class="rd-row"><span class="rd-k">${k}</span><span class="rd-v">${h(v)}</span></div>`).join("")}</div>
    </div></div>
    <div class="rd-remind no-print">
      <div class="rr-line"><span class="rr-ico">${ic("mail", 14)}</span><b>${remindTitle}</b><span class="link rr-go" onclick="go('emailReminder')">去设置 ›</span></div>
      <div class="rr-sub">${h(remindSub)}</div>
    </div>
    <div class="rd-cancel no-print">
      <button class="btn btn-warn" ${canCancel ? `onclick="cancelBooking('${b.id}')"` : `disabled title="该预约当前不可取消"`}>${ic("calx", 14)} 取消预约</button>
    </div>`;
}
/* 转发文字：一键复制 + 弹窗展示（对齐参考站） */
function legacyCopy(text) {
  try {
    const ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;padding:0;border:0;opacity:0;font-size:16px";
    document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    ta.remove(); return ok;
  } catch (e) { return false; }
}
async function copyToClipboard(text) {
  text = String(text == null ? "" : text);
  try { if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; } } catch (e) {}
  return legacyCopy(text);
}
function openForwardModal(b, tipText) {
  openModal(`<div class="modal-hd"><h3>转发文字</h3><button class="modal-close" onclick="closeModal()" aria-label="关闭">×</button></div>
    <div class="modal-bd fw-bd">
      <p class="fw-tip" id="fwTip">${tipText}</p>
      <div class="fw-box"><b class="fw-title">会议室预定</b>
        ${forwardRows(b).map(([k, v]) => `<div class="fw-row"><span class="fw-k">${k}：</span><span class="fw-v">${h(v)}</span></div>`).join("")}
      </div>
      <div class="modal-ft" style="padding:16px 0 0"><button type="button" class="btn btn-outline" onclick="recopyForward('${b.id}')">复制</button><button type="button" class="btn btn-primary" onclick="closeModal()">关闭</button></div>
    </div>`);
}
function fwApplyTip(ok) {
  const tip = document.getElementById("fwTip");
  if (ok) { if (tip) tip.textContent = "文字已复制，可手动关闭弹窗"; toast("转发文字已复制", "success"); }
  else { if (tip) tip.textContent = "自动复制失败，请点“复制”重试或手动选择文字复制"; toast("复制失败，请点“复制”重试或手动选择文字", "error"); }
}
async function copyForwardText(id) {
  const b = state.bookings.find(x => x.id === id);
  if (!b) return;
  openForwardModal(b, "正在复制文字…");
  fwApplyTip(await copyToClipboard(forwardPlainText(b)));
}
async function recopyForward(id) {
  const b = state.bookings.find(x => x.id === id);
  if (!b) return;
  fwApplyTip(await copyToClipboard(forwardPlainText(b)));
}
function copyBookingText(id) { copyForwardText(id); }

/* ---------- 物品 / 组织 / 设置 ---------- */
function viewItems(mode) {
  const low = state.items.filter(i => Number(i.quantity) <= (Number(i.lowStock) || 2));
  const activeBorrows = (state.borrows || []).filter(r => r.status === "borrowed");
  const myId = (state.adminMe && state.adminMe.id) || (state.config && state.config.currentUser && state.config.currentUser.id) || "";
  const myBorrows = activeBorrows.filter(r => r.borrowerId === myId);
  const list = mode === "my" ? myBorrows : mode === "alerts" ? low : state.items;
  let body;
  if (mode === "my") {
    body = list.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>物品名称</th><th>分类</th><th>数量</th><th>借用时间</th><th>操作</th></tr></thead><tbody>${list.map(x => `<tr><td><b>${h(x.itemName || x.name)}</b></td><td>${h(x.category || "-")}</td><td>${x.quantity || 1}</td><td>${h(fmtDT(x.borrowedAt))}</td><td><button class="btn btn-outline btn-sm" onclick="returnAdminItem('${x.id}')">归还</button></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty"><div class="ico">${ic("bag", 34)}</div>暂无借用物品</div>`;
  } else {
    const typeFilter = state.itemType || "";
    const shown = mode === "alerts" ? list.filter(i => Number(i.quantity) <= (Number(i.lowStock) || 2)) : typeFilter ? list.filter(i => i.type === typeFilter) : list;
    body = `<div class="toolbar"><span class="muted">共 ${shown.length} 件${mode === "alerts" ? "库存预警" : "物品"}</span>
      ${mode === "all" ? `<div class="underline-tabs" style="margin-left:10px;border:0"><button class="underline-tab ${!typeFilter ? "active" : ""}" onclick="state.itemType='';render()">全部物品</button><button class="underline-tab ${typeFilter === "设备" ? "active" : ""}" onclick="state.itemType='设备';render()">设备</button><button class="underline-tab ${typeFilter === "耗材" ? "active" : ""}" onclick="state.itemType='耗材';render()">耗材/办公用品</button></div>` : ""}
      <span class="spacer"></span>${mode === "all" ? `<button class="btn btn-primary btn-sm" onclick="openItemEditor()">${ic("plus")} 新增物品</button>` : ""}</div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>编号</th><th>物品名称</th><th>类型</th><th>品牌/序列号</th><th>库存数量</th><th>存放位置</th><th>状态</th>${mode === "all" ? "<th>操作</th>" : ""}</tr></thead><tbody>
      ${shown.length ? shown.map(i => `<tr><td class="muted">${h(i.code || "-")}</td><td><b>${h(i.name)}</b></td><td>${h(i.type || "设备")}</td><td class="muted">${h([i.brand, i.serial].filter(Boolean).join(" / ") || "-")}</td><td class="${Number(i.quantity) <= (Number(i.lowStock) || 2) ? "orange" : ""}"><b>${i.quantity}</b></td><td>${h(i.location)}</td><td><span class="badge ${Number(i.quantity) <= (Number(i.lowStock) || 2) ? "pending" : "idle"}">${Number(i.quantity) <= (Number(i.lowStock) || 2) ? "库存预警" : "正常"}</span></td>${mode === "all" ? `<td><div class="acts"><button class="btn btn-outline btn-sm" onclick="openItemEditor('${i.id}')">编辑</button><button class="btn btn-danger-outline btn-sm" onclick="deleteItem('${i.id}')">删除</button></div></td>` : ""}</tr>`).join("") : `<tr><td colspan="8"><div class="empty">暂无数据</div></td></tr>`}
      </tbody></table></div>`;
  }
  const title = mode === "my" ? "我的物品" : mode === "alerts" ? "库存预警中心" : "全部物品";
  const borrowCards = mode === "all" ? `<div class="card"><div class="card-hd"><h2>可借用清单</h2></div><div class="card-bd"><div class="flex" style="flex-wrap:wrap;gap:10px">${state.items.map(i => {
    const stock = Number(i.quantity) || 0;
    const mine = activeBorrows.some(r => r.borrowerId === myId && r.itemId === i.id);
    const disabled = stock <= 0 || mine;
    return `<button class="btn btn-outline btn-sm" ${disabled ? "disabled" : ""} onclick="borrowAdminItem('${i.id}')">${ic("package", 13)} ${mine ? "已借用" : stock <= 0 ? "已借完" : "借用"} ${h(i.name)}（余 ${stock}）</button>`;
  }).join("")}</div></div></div>
  <div class="card"><div class="card-hd"><h2>借用记录 <span class="sub">${activeBorrows.length} 件在用</span></h2></div><div class="card-bd">${activeBorrows.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>物品名称</th><th>数量</th><th>借用人</th><th>借用时间</th><th>操作</th></tr></thead><tbody>${activeBorrows.map(r => `<tr><td><b>${h(r.itemName || "")}</b></td><td>${r.quantity || 1}</td><td>${h(r.borrowerName || "")}</td><td>${h(fmtDT(r.borrowedAt))}</td><td><button class="btn btn-outline btn-sm" onclick="returnAdminItem('${r.id}')">归还</button></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">暂无借用中记录</div>`}</div></div>` : "";
  return `<div class="page-hd"><div><h1>物品管理 <span class="muted" style="font-weight:400">/ ${title}</span></h1></div>${mode === "my" ? `<button class="btn btn-primary btn-sm" onclick="go('allItems')">去借用物品</button>` : ""}</div>
    <div class="underline-tabs" style="margin-bottom:12px"><button class="underline-tab ${mode === "my" ? "active" : ""}" onclick="go('myItems')">我的物品</button><button class="underline-tab ${mode === "all" ? "active" : ""}" onclick="go('allItems')">全部物品</button><button class="underline-tab ${mode === "alerts" ? "active" : ""}" onclick="go('stockAlerts')">库存预警中心</button></div>
    ${mode === "all" ? `<div class="kpi-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:12px">
      <div class="kpi" style="padding:12px 14px"><div><div class="k-v">${state.items.length}</div><div class="k-l">物品总数</div></div></div>
      <div class="kpi" style="padding:12px 14px"><div><div class="k-v">${activeBorrows.length}</div><div class="k-l">在用</div></div></div>
      <div class="kpi" style="padding:12px 14px"><div><div class="k-v">${state.items.filter(i => Number(i.quantity) > 0).length}</div><div class="k-l">可借</div></div></div>
      <div class="kpi" style="padding:12px 14px"><div><div class="k-v orange">${low.length}</div><div class="k-l">预警数</div></div></div>
    </div>` : ""}
    <div class="card">${body}</div>
    ${borrowCards}`;
}
async function borrowAdminItem(id) {
  const i = state.items.find(x => x.id === id); if (!i) return;
  if ((Number(i.quantity) || 0) <= 0) { toast("该物品已借完", "error"); return; }
  try {
    await api("/api/borrows", { method: "POST", body: JSON.stringify({ itemId: id, quantity: 1 }) });
    toast("已登记借用", "success");
    await loadData();
  } catch (e) { toast(e.message, "error"); }
}
async function returnAdminItem(recId) {
  try {
    await api("/api/borrows/" + recId + "/return", { method: "POST" });
    toast("已归还", "success");
    await loadData();
  } catch (e) { toast(e.message, "error"); }
}
function openItemEditor(id) {
  const i = id ? state.items.find(x => x.id === id) : { name: "", type: "设备", category: "会议耗材", brand: "", serial: "", quantity: 1, lowStock: 2, location: "" };
  openModal(`<div class="modal-hd"><h3>${id ? "编辑物品" : "新增物品"}</h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-bd"><form onsubmit="saveItem(event,'${id || ""}')">
      <div class="form-grid">
        <div class="field"><label>物品类型</label><select class="select" name="type"><option value="设备" ${i.type === "设备" ? "selected" : ""}>设备</option><option value="耗材" ${i.type === "耗材" ? "selected" : ""}>耗材/办公用品</option></select></div>
        <div class="field"><label>物品名称 *</label><input class="input" name="name" value="${h(i.name)}" required></div>
        <div class="field"><label>存放位置 *</label><input class="input" name="location" value="${h(i.location)}" required></div>
        <div class="field"><label>物品类别</label><input class="input" name="category" value="${h(i.category)}"></div>
        <div class="field"><label>品牌型号</label><input class="input" name="brand" value="${h(i.brand || "")}"></div>
        <div class="field"><label>序列号</label><input class="input" name="serial" value="${h(i.serial || "")}"></div>
        <div class="field"><label>库存数量</label><input class="input" type="number" name="quantity" min="0" value="${i.quantity}"></div>
        <div class="field"><label>库存预警值</label><input class="input" type="number" name="lowStock" min="0" value="${i.lowStock || 2}"></div>
      </div>
      <p class="muted">保存后自动生成物品编号，可在库存预警中心查看低库存物品。</p>
      <div class="modal-ft" style="padding:12px 0 0"><button type="button" class="btn btn-ghost" onclick="closeModal()">取消</button><button class="btn btn-primary" type="submit">保存</button></div>
    </form></div>`, true);
}
async function saveItem(ev, id) {
  ev.preventDefault();
  const body = Object.fromEntries(new FormData(ev.target).entries()); body.quantity = parseInt(body.quantity) || 0; body.lowStock = parseInt(body.lowStock) || 2;
  try { await api(id ? "/api/items/" + id : "/api/items", { method: id ? "PUT" : "POST", body: JSON.stringify(body) }); closeModal(); toast("已保存", "success"); loadData(); }
  catch (e) { toast(e.message, "error"); }
}
function deleteItem(id) { if (!confirm("确定删除该物品吗？")) return; api("/api/items/" + id, { method: "DELETE" }).then(() => { toast("已删除", "success"); loadData(); }); }

function viewContacts() {
  return `<div class="page-hd"><div><h1>组织管理 <span class="muted" style="font-weight:400">/ 企业通讯录</span></h1><div class="desc">按部门查看企业成员与联系方式</div></div>
    <div class="hd-right"><button class="btn btn-ghost btn-sm" onclick="exportEmployees()">${ic("download")} 导出员工</button><button class="btn btn-primary btn-sm" onclick="openDeptEditor()">${ic("plus")} 新建部门</button></div></div>
    <div class="underline-tabs" style="margin-bottom:12px"><button class="underline-tab active">企业通讯录</button><button class="underline-tab" onclick="go('emailReminder')">邮件提醒</button></div>
    <div class="banner-soft"><span>员工邀请码 <b style="font-family:ui-monospace,Menlo,monospace;color:var(--text);letter-spacing:1px">${h(state.settings.inviteCode)}</b> <button class="link" onclick="copyText('${h(state.settings.inviteCode)}')">复制</button> · 员工可扫码加入公司</span><button class="btn btn-outline btn-sm" onclick="openInvitePoster()">员工邀请海报</button></div>
    <div class="card"><div class="card-hd"><h2>部门架构 <span class="sub">${state.departments.length} 个部门 · ${state.users.length} 名成员</span></h2></div><div class="card-bd" style="display:flex;gap:10px;flex-wrap:wrap">
      ${state.departments.map(d => { const on = state.userDeptFilter === d.name; return `<div class="card dept-card ${on ? "on" : ""}" style="margin:0;padding:12px 16px;min-width:180px"><div class="row-between"><b>${h(d.name)}</b><span class="teal">${d.memberCount || 0} 名员工</span></div><div style="margin-top:8px;display:flex;gap:6px"><button class="btn ${on ? "btn-primary" : "btn-ghost"} btn-sm" onclick="toggleDeptFilter('${h(d.name)}')">${on ? "全部成员" : "查看成员"}</button><button class="btn btn-danger-outline btn-sm" onclick="deleteDept('${d.id}')">删除</button></div></div>`; }).join("")}
    </div></div>
    <div class="card"><div class="card-hd"><h2>成员列表${state.userDeptFilter ? ` <span class="sub">部门：${h(state.userDeptFilter)}</span>` : ""}</h2><div class="flex">${state.userDeptFilter ? `<button class="btn btn-ghost btn-sm" onclick="state.userDeptFilter='';render()">显示全部</button>` : ""}<button class="btn btn-primary btn-sm" onclick="openUserEditor()">${ic("plus")} 添加员工</button></div></div><div class="table-wrap"><table class="tbl"><thead><tr><th>姓名</th><th>角色</th><th>部门</th><th>手机号</th><th>邮箱</th><th>操作</th></tr></thead><tbody>
    ${state.users.filter(u => !state.userDeptFilter || u.department === state.userDeptFilter).map(u => `<tr><td><b>${h(u.name)}</b></td><td><span class="badge ${u.role === "admin" ? "idle" : "ended"}">${u.role === "admin" ? "管理员" : "员工"}</span></td><td>${h(u.department || "-")}</td><td>${h(u.phone || "-")}</td><td>${h(u.email || "-")}</td><td>${u.id === "u1" ? `<span class="muted">默认管理员</span>` : `<div class="acts"><button class="btn btn-outline btn-sm" onclick="openUserEditor('${u.id}')">编辑</button><button class="btn btn-danger-outline btn-sm" onclick="deleteUser('${u.id}')">删除</button></div>`}</td></tr>`).join("")}
    </tbody></table></div></div>`;
}
function toggleDeptFilter(name) { state.userDeptFilter = state.userDeptFilter === name ? "" : name; render(); }
function openDeptEditor() {
  openModal(`<div class="modal-hd"><h3>新增部门</h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-bd"><form onsubmit="saveDept(event)"><div class="field"><label>部门名称 *</label><input class="input" name="name" maxlength="30" required placeholder="请输入部门名称"></div>
      <div class="modal-ft" style="padding:12px 0 0"><button type="button" class="btn btn-ghost" onclick="closeModal()">取消</button><button class="btn btn-primary" type="submit">确定</button></div></form></div>`);
}
async function saveDept(ev) {
  ev.preventDefault();
  try { await api("/api/departments", { method: "POST", body: JSON.stringify({ name: new FormData(ev.target).get("name") }) }); closeModal(); toast("部门已创建", "success"); loadData(); }
  catch (e) { toast(e.message, "error"); }
}
function deleteDept(id) {
  if (!confirm("确定删除该部门吗？")) return;
  api("/api/departments/" + id, { method: "DELETE" }).then(() => { toast("已删除部门", "success"); state.userDeptFilter = ""; loadData(); });
}
function exportEmployees() {
  const rows = [["姓名", "角色", "部门", "手机号", "邮箱"]].concat(state.users.map(u => [u.name, u.role === "admin" ? "管理员" : "员工", u.department || "", u.phone || "", u.email || ""]));
  const csv = "\ufeff" + rows.map(r => r.map(x => '"' + String(x).replace(/"/g, '""') + '"').join(",")).join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = "企业员工.csv";
  document.body.appendChild(a); a.click(); a.remove(); toast("已导出员工", "success");
}
function openUserEditor(id) {
  const u = id ? state.users.find(x => x.id === id) : { name: "", phone: "", department: "", role: "member", email: "" };
  openModal(`<div class="modal-hd"><h3>${id ? "编辑员工" : "添加员工"}</h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-bd"><form onsubmit="saveUser(event,'${id || ""}')">
      <div class="form-grid"><div class="field"><label>姓名 *</label><input class="input" name="name" value="${h(u.name)}" required></div><div class="field"><label>手机号</label><input class="input" name="phone" value="" placeholder="${id ? (u.phone ? "当前：" + h(u.phone) + "，留空不修改" : "请输入 11 位手机号") : "请输入 11 位手机号"}"></div>
      <div class="field"><label>部门</label><input class="input" name="department" value="${h(u.department || "")}"></div><div class="field"><label>邮箱</label><input class="input" name="email" value="${h(u.email || "")}"></div>
      <div class="field full"><label>角色</label><select class="select" name="role"><option value="member" ${u.role === "member" ? "selected" : ""}>员工</option><option value="admin" ${u.role === "admin" ? "selected" : ""}>管理员</option></select></div></div>
      <div class="modal-ft" style="padding:12px 0 0"><button type="button" class="btn btn-ghost" onclick="closeModal()">取消</button><button class="btn btn-primary" type="submit">保存</button></div>
    </form></div>`);
}
async function saveUser(ev, id) {
  ev.preventDefault();
  const body = Object.fromEntries(new FormData(ev.target).entries());
  try { await api(id ? "/api/users/" + id : "/api/users", { method: id ? "PUT" : "POST", body: JSON.stringify(body) }); closeModal(); toast("已保存", "success"); loadData(); }
  catch (e) { toast(e.message, "error"); }
}
function deleteUser(id) { if (!confirm("确定删除该员工吗？")) return; api("/api/users/" + id, { method: "DELETE" }).then(() => { toast("已删除", "success"); loadData(); }); }

function smtpLogsHtml() {
  const logs = state.smtpLogs || [];
  if (!logs.length) return `<p class="muted" style="margin:0;font-size:12px">暂无发送记录</p>`;
  return logs.map(l => `<div style="display:flex;gap:10px;align-items:flex-start;padding:6px 0;border-bottom:1px solid var(--line);font-size:12px">
    <span style="flex:0 0 8px;height:8px;border-radius:50%;margin-top:5px;background:${l.ok ? "#1E9E5A" : "#DC3D3D"}"></span>
    <div style="flex:1;min-width:0"><div style="font-weight:600">${h(l.subject || "（无主题）")}</div>
      <div class="muted">${h(l.to || "")}${l.ok ? "" : " · " + h(l.error || "发送失败")}</div></div>
    <span class="muted" style="flex:none">${h(new Date(l.at).toLocaleString("zh-CN", { hour12: false }))}</span>
  </div>`).join("");
}
function loadSmtpLogs() {
  api("/api/settings/smtp").then(r => {
    state.smtpLogs = r.logs || [];
    const el = document.getElementById("smtpLogs");
    if (el) el.innerHTML = smtpLogsHtml();
  }).catch(() => {});
}
async function saveSmtp(ev) {
  ev.preventDefault();
  const f = new FormData(ev.target);
  const body = {
    host: String(f.get("host") || "").trim(), port: Number(f.get("port")),
    secure: f.get("secure") === "true", user: String(f.get("user") || "").trim(),
    fromName: String(f.get("fromName") || "").trim(), fromEmail: String(f.get("fromEmail") || "").trim(),
    reminderMinutes: Number(f.get("reminderMinutes"))
  };
  const pass = String(f.get("pass") || "");
  if (pass) body.pass = pass;
  if (f.get("clearPass") === "on") body.clearPass = true;
  try {
    const r = await api("/api/settings/smtp", { method: "PUT", body: JSON.stringify(body) });
    state.settings.smtp = r.smtp;
    toast("SMTP 配置已保存", "success");
    render();
  } catch (e) { toast(e.message, "error"); }
}
async function testSmtp() {
  const inp = document.getElementById("smtpTestTo");
  const btn = document.getElementById("smtpTestBtn");
  const to = inp ? inp.value.trim() : "";
  if (btn) { btn.disabled = true; btn.textContent = "发送中…"; }
  try {
    const r = await api("/api/settings/smtp/test", { method: "POST", body: JSON.stringify({ to }) });
    toast("测试邮件已发送至 " + r.to + "，请查收", "success");
  } catch (e) { toast(e.message, "error"); }
  finally { if (btn) { btn.disabled = false; btn.textContent = "发送测试邮件"; } loadSmtpLogs(); }
}

function viewEmailReminder() {
  const s = state.settings;
  const mode = s.approvalMode || (s.requireApproval ? "one" : "none");
  const approvers = [s.approver1, ...(mode === "two" ? [s.approver2] : [])].filter(Boolean);
  const approverUsers = [...new Set(approvers)].map(id => state.users.find(u => u.id === id)).filter(Boolean);
  const missingEmail = approverUsers.filter(u => !u.email);
  const m = s.smtp || {};
  const configured = !!m.configured;
  setTimeout(loadSmtpLogs, 60);
  const grid = "display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px";
  return `<div class="page-hd"><div><h1>组织管理 <span class="muted" style="font-weight:400">/ 邮件提醒</span></h1></div></div>
    <div class="filter-tabs" style="margin-bottom:12px"><button class="filter-tab" onclick="go('contacts')">企业通讯录</button><button class="filter-tab active">邮件提醒</button></div>
    <div class="card"><div class="card-hd"><h2>邮件推送系统（SMTP）</h2><span style="font-size:12px;padding:2px 9px;border-radius:10px;background:${configured ? "#E7F7EF" : "#FEF3E2"};color:${configured ? "#1E9E5A" : "#C07A12"}">${configured ? "已配置 · 可自动发信" : "未配置"}</span></div><div class="card-bd">
      <p class="muted" style="margin:0 0 14px;font-size:12.5px;line-height:1.7">配置后系统自动发送：预约成功 / 待审批 / 审批结果 / 预约取消通知，以及会议开始前提醒。QQ 邮箱示例：服务器 <b>smtp.qq.com</b>，端口 <b>465</b>，加密选 <b>SSL/TLS</b>，账号为完整邮箱，密码填邮箱 <b>授权码</b>（非登录密码）。</p>
      <form onsubmit="saveSmtp(event)">
        <div style="${grid}">
          <div class="field"><label>SMTP 服务器 *</label><input class="input" name="host" value="${h(m.host || "")}" placeholder="smtp.qq.com" required></div>
          <div class="field"><label>端口 *</label><input class="input" type="number" name="port" min="1" max="65535" value="${h(String(m.port || 465))}" required></div>
          <div class="field"><label>加密方式 *</label><select class="input" name="secure"><option value="true" ${m.secure !== false ? "selected" : ""}>SSL/TLS（常用端口 465）</option><option value="false" ${m.secure === false ? "selected" : ""}>STARTTLS / 不加密（常用端口 587 / 25）</option></select></div>
          <div class="field"><label>SMTP 账号（邮箱） *</label><input class="input" name="user" value="${h(m.user || "")}" placeholder="name@qq.com" required></div>
          <div class="field"><label>授权码 / 密码 ${m.passSet ? "（已保存）" : ""}</label><input class="input" type="password" name="pass" autocomplete="new-password" placeholder="${m.passSet ? "已保存，留空表示不修改" : "请输入邮箱授权码"}" ${m.passSet ? "" : ""}></div>
          <div class="field"><label>发件人邮箱</label><input class="input" type="email" name="fromEmail" value="${h(m.fromEmail || "")}" placeholder="默认与 SMTP 账号相同"></div>
          <div class="field"><label>发件人名称</label><input class="input" name="fromName" value="${h(m.fromName || "")}" placeholder="${h(s.siteName || "在线会议室预定系统")}"></div>
          <div class="field"><label>会议开始前提醒（分钟）</label><input class="input" type="number" name="reminderMinutes" min="1" max="240" value="${h(String(m.reminderMinutes || 15))}"></div>
        </div>
        ${m.passSet ? `<label class="check-line" style="margin:4px 0 0;font-size:12.5px"><input type="checkbox" name="clearPass"> 清除已保存的授权码</label>` : ""}
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:14px">
          <button class="btn btn-primary" type="submit">保存 SMTP 配置</button>
          <input class="input" id="smtpTestTo" type="email" placeholder="测试收件邮箱（默认发件邮箱）" value="${h(m.fromEmail || m.user || "")}" style="flex:1;min-width:200px;max-width:320px">
          <button type="button" class="btn btn-outline" id="smtpTestBtn" onclick="testSmtp()">发送测试邮件</button>
        </div>
        <p class="muted" style="margin:10px 0 0;font-size:12px">保存后建议先发一封测试邮件确认配置；测试邮件由当前 SMTP 直接发送，不影响已有预约。</p>
      </form>
      <div style="margin-top:16px"><b style="font-size:13px">最近发送记录</b><div id="smtpLogs" style="margin-top:6px">${smtpLogsHtml()}</div></div>
    </div></div>
    <div class="card"><div class="card-hd"><h2>组织提醒邮箱</h2><span class="badge idle">企业版 · 不限量</span></div><div class="card-bd" style="max-width:560px"><form onsubmit="saveEmail(event)">
      <div class="field"><label>组织提醒邮箱（可选，同时接收全部会议开始提醒）</label><input class="input" type="email" name="contactEmail" value="${h(s.contactEmail || "")}" placeholder="name@company.com"></div>
      <div class="field"><label class="check-line"><input type="checkbox" name="emailReminder" ${s.emailReminder ? "checked" : ""}> 会议开始提醒同时抄送组织提醒邮箱</label></div>
      <div class="field"><label class="check-line"><input type="checkbox" name="approvalEmail" ${s.approvalEmail !== false ? "checked" : ""}> 审批邮件提醒：新预约待审批时，向审核人发送邮件</label></div>
      <button class="btn btn-primary" type="submit">保存组织提醒设置</button>
      <p class="muted" style="margin:10px 0 0;font-size:12px">员工个人提醒邮箱由员工在用户端「我的 → 邮箱提醒」自行绑定；此处为组织级公共邮箱，可选。</p>
    </form></div></div>
    <div class="card"><div class="card-hd"><h2>审批提醒收件邮箱</h2><span class="sub">当前审核模式：${approvalModeLabel(s)}</span></div><div class="card-bd">
      ${mode === "none" ? `<p class="muted">当前未开启预约审核，如需审批邮件提醒请在 <span class="link" onclick="openSettingsEditor()">预约规则设置</span> 中开启。</p>`
        : approverUsers.length ? approverUsers.map(u => `<div class="row-between" style="padding:8px 0;border-bottom:1px solid var(--line)"><span><b>${h(u.name)}</b> <span class="muted">${h(u.department || "")}</span></span><span style="display:inline-flex;align-items:center;gap:5px">${u.email ? `<span style="color:#1E9E5A;display:inline-flex">${ic("checkCircle", 14)}</span> ${h(u.email)}` : `<span class="orange">尚未绑定邮箱</span> <span class="link" onclick="go('contacts')">去通讯录设置</span>`}</span></div>`).join("")
        : `<div class="empty">尚未选择审核人</div>`}
      ${mode === "none" ? "" : `<p class="muted" style="margin-top:10px">审核人需先在 <span class="link" onclick="go('contacts')">企业通讯录</span> 中维护邮箱；${missingEmail.length ? `<span class="orange">尚未绑定邮箱的审核人：${missingEmail.map(u => h(u.name)).join("、")}</span>` : "当前已选审核人均已绑定邮箱，审批邮件默认发送。"}</p>`}
    </div></div>`;
}
async function saveEmail(ev) {
  ev.preventDefault();
  const f = new FormData(ev.target);
  try { await api("/api/settings", { method: "PUT", body: JSON.stringify({ contactEmail: f.get("contactEmail"), emailReminder: f.get("emailReminder") === "on", approvalEmail: f.get("approvalEmail") === "on" }) }); toast("已保存邮箱设置", "success"); loadData(); }
  catch (e) { toast(e.message, "error"); }
}

function enterpriseBenefits(s) {
  const items = [
    ["会议室 / 员工 / 物品", "不限量"],
    ["周期预定", "按天或按周重复，最多 60 次"],
    ["会议室审批", approvalModeLabel(s) + (s.approvalMode && s.approvalMode !== "none" ? (s.approver1 ? " · 第一审核人 " + (userName(s.approver1) || "未指定") : "") + (s.approvalMode === "two" ? " / 第二审核人 " + (userName(s.approver2) || "未指定") : "") : "")],
    ["会议室时段锁定", "每日固定时段 / 指定日期"],
    ["轮播图管理", "最多 5 张 · 拖动排序 · 预览"],
    ["预约记录导出", "全部记录导出 Excel"],
    ["邮件提醒", "不限量 · 支持审批邮件提醒"],
    ["会员设置", "展示全部会议主题 / 开放时间 / 预约前锁定 / 会后反馈"],
    ["会后使用反馈", "评分、文字、照片，管理端可处理"]
  ];
  return `<div class="card"><div class="card-hd"><h2>企业版权益 <span class="sub">全部功能已解锁</span></h2><span class="badge idle">${h(s.plan || "企业版")} · ${h(s.planExpire || "长期有效")}</span></div>
    <div class="card-bd" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px">
      ${items.map(([k, v]) => `<div style="display:flex;gap:8px;align-items:flex-start;padding:10px 12px;border:1px solid var(--line);border-radius:10px"><span class="teal" style="font-weight:800">✓</span><div><b style="font-size:13px">${k}</b><div class="muted" style="margin-top:2px">${h(v)}</div></div></div>`).join("")}
    </div></div>`;
}

function viewMembership() {
  const s = state.settings;
  const low = state.items.filter(i => Number(i.quantity) <= (Number(i.lowStock) || 2)).length;
  return `<div class="page-hd"><div><h1>企业设置 <span class="muted" style="font-weight:400">/ 会员设置</span></h1></div></div>
    ${settingsTabs("membership")}
    <div class="card"><div class="card-hd"><h2>当前套餐：<span class="teal">${h(s.plan || "企业版")}</span></h2><span class="badge idle">已解锁 · ${h(s.planExpire || "长期有效")}</span></div><div class="card-bd">
      <div class="info-list" style="max-width:560px;margin-bottom:16px">
        <div class="info-line"><span class="k">会议室额度</span><span class="v">不限（已创建 ${state.rooms.length} 间）</span></div>
        <div class="info-line"><span class="k">员工人数</span><span class="v">不限（当前 ${state.users.length} 人）</span></div>
        <div class="info-line"><span class="k">物品登记</span><span class="v">不限（当前 ${state.items.length} 件${low ? "，预警 " + low + " 件" : ""}）</span></div>
        <div class="info-line"><span class="k">轮播图</span><span class="v">最多 5 张（当前 ${state.carousel.length} 张）</span></div>
        <div class="info-line"><span class="k">可预约未来天数</span><span class="v">${s.bookDaysAhead} 天</span></div>
        <div class="info-line"><span class="k">预约审核</span><span class="v">${approvalModeLabel(s)}${s.approvalMode && s.approvalMode !== "none" ? "（第一审核人：" + h(userName(s.approver1) || "未指定") + (s.approvalMode === "two" ? "；第二审核人：" + h(userName(s.approver2) || "未指定") : "") + "）" : ""}</span></div>
        <div class="info-line"><span class="k">展示全部会议主题</span><span class="v">${s.showAllTopics ? "已开启" : "未开启"}</span></div>
        <div class="info-line"><span class="k">开放预约时段</span><span class="v">${h(s.timeStart)} - ${h(s.timeEnd)}</span></div>
        <div class="info-line"><span class="k">预约前锁定时间</span><span class="v">${s.preLockMinutes ? s.preLockMinutes + " 分钟" : "关闭"}</span></div>
        <div class="info-line"><span class="k">会后使用反馈</span><span class="v">${s.enableFeedback ? "已开启" : "未开启"}</span></div>
        <div class="info-line"><span class="k">邮件提醒</span><span class="v">不限量 · ${s.emailReminder ? "已开启" : "未开启"}</span></div>
      </div>
      <div class="flex" style="flex-wrap:wrap"><button class="btn btn-primary btn-sm" onclick="openSettingsEditor()">修改预约规则</button><button class="btn btn-outline btn-sm" onclick="go('feedbacks')">查看反馈 (${state.feedbacks.length})</button><button class="btn btn-outline btn-sm" onclick="go('banner')">轮播图管理</button></div>
    </div></div>
    ${enterpriseBenefits(s)}`;
}
function settingsTabs(active) {
  return `<div class="filter-tabs" style="margin-bottom:12px"><button class="filter-tab ${active === "membership" ? "active" : ""}" onclick="go('membership')">会员设置</button><button class="filter-tab ${active === "banner" ? "active" : ""}" onclick="go('banner')">轮播图设置</button></div>`;
}
function openSettingsEditor() {
  const s = state.settings;
  const mode = s.approvalMode || (s.requireApproval ? "one" : "none");
  const userOpts = sel => state.users.map(u => `<option value="${u.id}" ${sel === u.id ? "selected" : ""}>${h(u.name)}（${h(u.department || "员工")}）</option>`).join("");
  openModal(`<div class="modal-hd"><h3>预约规则设置 <span class="muted" style="font-weight:400;font-size:12px">企业版 · 全部可配置</span></h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-bd"><form onsubmit="saveSettings(event)">
      <div class="form-grid">
        <div class="field"><label>企业名称</label><input class="input" name="orgName" value="${h(s.orgName)}"></div>
        <div class="field"><label>网站名称（显示在用户端顶部、登录页与浏览器标题，最多 24 字）</label><input class="input" name="siteName" maxlength="24" required value="${h(s.siteName || (state.config.site && state.config.site.name) || DEFAULT_SITE_NAME)}"></div>
        <div class="field full"><label>网站 Logo（JPG / PNG / GIF / WEBP，建议正方形，最大 2MB）</label><div class="site-logo-box" id="siteLogoBox">${siteLogoBoxHtml()}</div><input type="file" class="input" accept="image/png,image/jpeg,image/gif,image/webp" onchange="uploadSiteLogo(this)" style="margin-top:8px;padding:7px"></div>
        <div class="field"><label>员工邀请码</label><input class="input" name="inviteCode" value="${h(s.inviteCode)}"></div>
        <div class="field"><label>最多预约未来天数</label><input class="input" type="number" min="1" max="365" name="bookDaysAhead" value="${s.bookDaysAhead}"></div>
        <div class="field"><label>会议室 / 员工 / 物品额度</label><input class="input" value="企业版不限量" disabled></div>
        <div class="field"><label>开放开始时间</label><input class="input" type="time" name="timeStart" value="${s.timeStart}"></div>
        <div class="field"><label>开放结束时间</label><input class="input" type="time" name="timeEnd" value="${s.timeEnd}"></div>
        <div class="field"><label>预约前锁定时间（分钟，0 为关闭）</label><input class="input" type="number" min="0" max="240" name="preLockMinutes" value="${s.preLockMinutes || 0}"></div>
        <div class="field"><label>预约时段粒度</label><select class="select" name="slotMinutes">${[15, 30, 60].map(n => `<option value="${n}" ${Number(s.slotMinutes) === n ? "selected" : ""}>${n} 分钟</option>`).join("")}</select></div>
        <div class="field"><label>会议室审批</label><select class="select" name="approvalMode" onchange="document.getElementById('approver1Field').style.display=this.value==='none'?'none':'block';document.getElementById('approver2Field').style.display=this.value==='two'?'block':'none'">${APPROVAL_MODES.map(([k, l]) => `<option value="${k}" ${mode === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <div class="field" id="approver1Field" style="display:${mode === "none" ? "none" : "block"}"><label>第一审核人</label><select class="select" name="approver1">${userOpts(s.approver1 || "u1")}</select></div>
        <div class="field" id="approver2Field" style="display:${mode === "two" ? "block" : "none"}"><label>第二审核人</label><select class="select" name="approver2">${userOpts(s.approver2 || "u1")}</select></div>
        <div class="field full"><label class="check-line"><input type="checkbox" name="approvalEmail" ${s.approvalEmail !== false ? "checked" : ""}> 审批邮件提醒（新预约待审批时向审核人发送邮件）</label></div>
        <div class="field full"><label class="check-line"><input type="checkbox" name="showAllTopics" ${s.showAllTopics ? "checked" : ""}> 展示全部会议主题（关闭后普通员工仅看到“已占用”）</label></div>
        <div class="field full"><label class="check-line"><input type="checkbox" name="enableFeedback" ${s.enableFeedback ? "checked" : ""}> 开启会后使用反馈（评分、文字与照片）</label></div>
        <div class="field full"><label class="check-line"><input type="checkbox" name="guestBooking" ${s.guestBooking ? "checked" : ""}> 开放访客预约（未登录/未注册访客可查看全部会议室预定情况并直接预约，预约时需填写姓名和手机号）</label></div>
        <div class="field full"><label>预定须知</label><textarea class="textarea" name="notice">${h(s.notice || "")}</textarea></div>
      </div>
      <div class="modal-ft" style="padding:12px 0 0"><button type="button" class="btn btn-ghost" onclick="closeModal()">取消</button><button class="btn btn-primary" type="submit">保存</button></div>
    </form></div>`, true);
}
async function saveSettings(ev) {
  ev.preventDefault();
  const f = new FormData(ev.target), body = Object.fromEntries(f.entries());
  body.showAllTopics = f.get("showAllTopics") === "on";
  body.enableFeedback = f.get("enableFeedback") === "on";
  body.approvalEmail = f.get("approvalEmail") === "on";
  body.guestBooking = f.get("guestBooking") === "on";
  body.siteName = String(body.siteName || "").trim();
  if (!body.siteName) { toast("请填写网站名称", "error"); return; }
  body.bookDaysAhead = parseInt(body.bookDaysAhead);
  body.preLockMinutes = parseInt(body.preLockMinutes) || 0;
  body.slotMinutes = parseInt(body.slotMinutes) || 30;
  body.approvalMode = body.approvalMode || "none";
  if (body.approvalMode === "none") { delete body.approver1; delete body.approver2; }
  if (body.approvalMode === "one") delete body.approver2;
  try { await api("/api/settings", { method: "PUT", body: JSON.stringify(body) }); closeModal(); toast("设置已保存", "success"); loadData(); }
  catch (e) { toast(e.message, "error"); }
}
function viewBanner() {
  const list = state.carousel || [];
  const max = (state.settings && state.settings.maxCarousel) || 5;
  return `<div class="page-hd"><div><h1>企业设置 <span class="muted" style="font-weight:400">/ 轮播图设置</span></h1><div class="desc">轮播图管理 · 拖动卡片调整首页显示顺序（${list.length} / ${max}）</div></div>
    <div class="hd-right"><button class="btn btn-ghost btn-sm" onclick="openBannerPreview()">${ic("eye")} 轮播图预览</button><button class="btn btn-primary btn-sm" onclick="openBannerEditor()" ${list.length >= max ? "disabled" : ""}>${ic("plus")} 新增轮播图</button></div></div>
    ${settingsTabs("banner")}
    <div class="banner-soft" style="justify-content:flex-start;gap:7px">${list.length >= max ? `${ic("info", 14)}<span>轮播图最多 ${max} 张，已达上限；可拖动卡片调整顺序</span>` : `${ic("info", 14)}<span>拖动卡片调整顺序，松开后自动保存并同步到用户端首页（最多 ${max} 张）</span>`}</div>
    <div class="room-grid">${list.length ? list.map((c, idx) => `<div class="card" style="margin:0;cursor:grab" draggable="true" ondragstart="bannerDragStart(event,${idx})" ondragover="event.preventDefault()" ondrop="bannerDrop(event,${idx})">
      <div style="height:120px;background:linear-gradient(125deg,#316C72,#1E4B50);color:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative">${c.image ? `<img src="/uploads/${h(c.image)}" style="width:100%;height:100%;object-fit:cover">` : `<span style="opacity:.75">${ic("image", 32)}</span>`}<span style="position:absolute;left:8px;top:8px;background:rgba(0,0,0,.45);color:#fff;font-size:11px;padding:2px 8px;border-radius:10px">第 ${idx + 1} 张 · 可拖动</span></div>
      <div class="card-bd"><h3>${h(c.title)}</h3><p class="muted">${h(c.subtitle)}</p><div class="flex" style="margin-top:10px"><span class="badge ${c.active ? "idle" : "ended"}">${c.active ? "显示中" : "已隐藏"}</span><span class="spacer" style="flex:1"></span><button class="btn btn-outline btn-sm" onclick="openBannerEditor('${c.id}')">编辑</button><button class="btn btn-danger-outline btn-sm" onclick="deleteBanner('${c.id}')">删除</button></div></div>
    </div>`).join("") : `<div class="empty" style="grid-column:1/-1"><div class="ico">${ic("image", 34)}</div>暂无轮播图，点击右上角新增</div>`}</div>`;
}
let _bannerDragIdx = -1;
function bannerDragStart(ev, idx) {
  _bannerDragIdx = idx;
  ev.dataTransfer.effectAllowed = "move";
  try { ev.dataTransfer.setData("text/plain", String(idx)); } catch (e) {}
}
async function bannerDrop(ev, idx) {
  ev.preventDefault();
  const from = _bannerDragIdx;
  _bannerDragIdx = -1;
  if (from < 0 || from === idx) return;
  const arr = state.carousel.slice();
  const moved = arr.splice(from, 1)[0];
  arr.splice(idx, 0, moved);
  state.carousel = arr;
  try { await api("/api/carousel/reorder", { method: "POST", body: JSON.stringify({ ids: arr.map(c => c.id) }) }); toast("轮播图顺序已保存", "success"); loadData(); }
  catch (e) { toast(e.message, "error"); }
}
function openBannerPreview(idx) {
  const list = state.carousel || [];
  if (!list.length) { toast("暂无可预览的轮播图", "error"); return; }
  state._bpIdx = idx || 0;
  renderBannerPreview();
}
function renderBannerPreview() {
  const list = state.carousel || [];
  if (!list.length) { closeModal(); return; }
  const i = Math.max(0, Math.min(list.length - 1, state._bpIdx || 0));
  const c = list[i];
  openModal(`<div class="modal-hd"><h3>轮播图预览</h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-bd" style="text-align:center">
      <div style="height:190px;border-radius:12px;overflow:hidden;background:linear-gradient(125deg,#316C72,#1E4B50);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative">
        ${c.image ? `<img src="/uploads/${h(c.image)}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.72">` : ""}
        <div style="position:relative;padding:0 16px;text-shadow:0 1px 6px rgba(0,0,0,.35)"><h3 style="font-size:18px">${h(c.title)}</h3><p style="opacity:.92;margin-top:6px;font-size:13px">${h(c.subtitle)}</p></div>
      </div>
      <div class="row-between" style="margin-top:12px">
        <button class="btn btn-ghost btn-sm" onclick="state._bpIdx=${(i - 1 + list.length) % list.length};renderBannerPreview()">‹ 上一张</button>
        <span class="muted">第 ${i + 1} 张，共 ${list.length} 张 · ${c.active ? "显示中" : "已隐藏"}</span>
        <button class="btn btn-ghost btn-sm" onclick="state._bpIdx=${(i + 1) % list.length};renderBannerPreview()">下一张 ›</button>
      </div>
    </div>`);
}
function openBannerEditor(id) {
  const c = id ? state.carousel.find(x => x.id === id) : { title: "", subtitle: "", active: true };
  openModal(`<div class="modal-hd"><h3>${id ? "编辑轮播图" : "新增轮播图"}</h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-bd"><form onsubmit="saveBanner(event,'${id || ""}')">
      <div class="field"><label>标题 *</label><input class="input" name="title" value="${h(c.title)}" required></div>
      <div class="field"><label>副标题</label><input class="input" name="subtitle" value="${h(c.subtitle)}"></div>
      <div class="field"><label>图片</label><input class="input" type="file" name="image" accept="image/*"></div>
      <label class="check-line"><input type="checkbox" name="active" ${c.active ? "checked" : ""}> 首页显示</label>
      <div class="modal-ft" style="padding:16px 0 0"><button type="button" class="btn btn-ghost" onclick="closeModal()">取消</button><button class="btn btn-primary" type="submit">保存</button></div>
    </form></div>`);
}
async function saveBanner(ev, id) {
  ev.preventDefault();
  const f = new FormData(ev.target), body = { title: f.get("title"), subtitle: f.get("subtitle"), active: f.get("active") === "on" };
  try {
    if (!id && f.get("image") && f.get("image").size) {
      const fd = new FormData(); Object.entries(body).forEach(([k, v]) => fd.append(k, v)); fd.append("image", f.get("image"));
      await fetch("/api/carousel", { method: "POST", headers: { "x-admin-token": state.token }, body: fd });
    } else await api(id ? "/api/carousel/" + id : "/api/carousel", { method: id ? "PUT" : "POST", body: JSON.stringify(body) });
    closeModal(); toast("已保存", "success"); loadData();
  } catch (e) { toast(e.message, "error"); }
}
function deleteBanner(id) { if (!confirm("确定删除该轮播图吗？")) return; api("/api/carousel/" + id, { method: "DELETE" }).then(() => { toast("已删除", "success"); loadData(); }); }

function viewProfile() {
  const s = state.settings, u = currentAdmin();
  return `<div class="page-hd"><h1>个人中心</h1></div>
    <div class="card"><div class="card-hd"><h2>${h(s.plan || "企业版")}</h2><span class="teal">额度不限 · ${h(s.planExpire || "长期有效")}</span></div><div class="card-bd"><span class="muted">已创建 ${state.rooms.length} 间会议室（不限量）。周期预定、两级审批、时段锁定、轮播图管理与会后反馈等企业版功能已全部解锁。</span> <span class="link" onclick="go('membership')">查看详情</span></div></div>
    <div class="card"><div class="card-hd"><h2>个人信息</h2><div class="flex"><button class="btn btn-ghost btn-sm" onclick="openPasswordEditor()">设置登录密码</button><button class="btn btn-primary btn-sm" onclick="openProfileEditor()">修改个人信息</button></div></div>
      <div class="card-bd" style="max-width:560px"><div class="flex" style="margin-bottom:16px"><span class="ava" style="width:44px;height:44px;border-radius:50%;background:#E8F4F2;color:var(--primary);display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700">${h((u.name || "管").slice(0, 1))}</span><div><b style="font-size:15px">${h(u.name || "管理员")}</b><div class="muted">管理员 · ${h(s.orgName)}</div></div></div>
      <div class="info-list">
        <div class="info-line"><span class="k">姓名</span><span class="v">${h(u.name || "管理员")}</span></div>
        <div class="info-line"><span class="k">公司名称</span><span class="v">${h(s.orgName)}</span></div>
        <div class="info-line"><span class="k">部门</span><span class="v">${h(u.department || "未分组")}</span></div>
        <div class="info-line"><span class="k">角色</span><span class="v">管理员</span></div>
        <div class="info-line"><span class="k">手机号</span><span class="v">${h(u.phone || "--")}</span></div>
        <div class="info-line"><span class="k">邮箱</span><span class="v">${h(u.email || s.contactEmail || "--")}</span></div>
      </div>
      <div style="margin-top:18px"><button class="btn btn-danger-outline btn-sm" onclick="logout()">退出登录</button></div>
    </div></div>`;
}
function openProfileEditor() {
  const u = currentAdmin();
  openModal(`<div class="modal-hd"><h3>修改个人信息</h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-bd"><form onsubmit="saveProfileInfo(event)">
      <div class="field"><label>组织/公司</label><input class="input" value="${h(state.settings.orgName)}" disabled></div>
      <div class="form-grid"><div class="field"><label>姓名 *</label><input class="input" name="name" value="${h(u.name || "")}" required></div><div class="field"><label>联系方式 *</label><input class="input" name="phone" value="${h(u.phone || "")}" required></div>
      <div class="field"><label>邮箱</label><input class="input" name="email" value="${h(u.email || "")}" placeholder="请输入邮箱（选填）"></div><div class="field"><label>单位/部门 *</label><input class="input" name="department" value="${h(u.department || "")}" required></div></div>
      <div class="modal-ft" style="padding:12px 0 0"><button type="button" class="btn btn-ghost" onclick="closeModal()">取消</button><button class="btn btn-primary" type="submit">提交信息</button></div>
    </form></div>`);
}
async function saveProfileInfo(ev) {
  ev.preventDefault();
  const me = currentAdmin();
  if (!me.id) { toast("未获取到当前管理员信息，请刷新后重试", "error"); return; }
  const body = Object.fromEntries(new FormData(ev.target).entries());
  try { await api("/api/users/" + encodeURIComponent(me.id), { method: "PUT", body: JSON.stringify(body) }); closeModal(); toast("个人信息已更新", "success"); loadData(); }
  catch (e) { toast(e.message, "error"); }
}
function openPasswordEditor() {
  openModal(`<div class="modal-hd"><h3>设置登录密码</h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-bd"><form onsubmit="saveAdminPwd(event)">
      <div class="field"><label>修改对象</label><select class="select" name="target"><option value="admin">管理员登录密码（本后台）</option><option value="member">员工统一登录密码（用户端）</option></select></div>
      <div class="field"><label>当前管理员密码</label><input class="input" type="password" name="oldPassword" autocomplete="current-password" placeholder="修改管理员密码时必填"></div>
      <div class="field"><label>新密码 *</label><input class="input" type="password" name="newPassword" minlength="8" required placeholder="至少 8 位，需同时包含字母和数字"></div>
      <div class="field"><label>确认密码 *</label><input class="input" type="password" name="confirmPassword" minlength="8" required placeholder="请再次输入新密码"></div>
      <p class="muted">两类密码相互独立：修改管理员密码不会影响员工登录；员工在用户端使用「员工统一登录密码」登录。修改管理员密码后，其他设备的管理后台登录会自动失效。</p>
      <div class="modal-ft" style="padding:12px 0 0"><button type="button" class="btn btn-ghost" onclick="closeModal()">取消</button><button class="btn btn-primary" type="submit">设置密码</button></div>
    </form></div>`);
}
async function saveAdminPwd(ev) {
  ev.preventDefault();
  const f = new FormData(ev.target);
  const newPassword = String(f.get("newPassword") || "");
  const target = f.get("target") === "member" ? "member" : "admin";
  if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) { toast("新密码至少 8 位，且需同时包含字母和数字", "error"); return; }
  if (newPassword !== f.get("confirmPassword")) { toast("两次输入的密码不一致", "error"); return; }
  if (target === "admin" && !f.get("oldPassword")) { toast("请输入当前管理员密码", "error"); return; }
  try { await api("/api/admin/password", { method: "POST", body: JSON.stringify({ oldPassword: f.get("oldPassword") || "", newPassword, target }) }); closeModal(); toast(target === "member" ? "员工统一登录密码已设置" : "管理员登录密码已设置", "success"); }
  catch (e) { toast(e.message, "error"); }
}
function feedbackCardHtml(f) {
  const general = f.kind === "general" || !f.bookingId;
  const head = general ? `${h(f.author || "员工")} · 意见反馈` : `${h(f.author || "员工")} · ${"★".repeat(f.rating || 5)}`;
  const meta = general ? "意见反馈" : `${h(f.roomName || "")}${f.date ? " · " + h(f.date) + " " + h(f.start || "") + "-" + h(f.end || "") : ""}`;
  const fid = h(f.id);
  return `<div style="padding:12px 0;border-bottom:1px solid var(--line)">
    <div class="row-between"><b>${head}</b><span class="badge ${f.status === "已处理" ? "idle" : "pending"}">${h(f.status || "待处理")}</span></div>
    <div class="muted" style="margin-top:2px">${meta} · ${fmtDT(f.createdAt, false)}</div>
    <p style="margin-top:6px">${h(f.content)}</p>
    ${f.photo ? `<img src="${h(f.photo)}" style="margin-top:8px;max-width:160px;max-height:120px;border-radius:8px;object-fit:cover;border:1px solid var(--line)">` : ""}
    <div class="flex" style="margin-top:8px;gap:8px">
      <input class="input" id="fbReply-${fid}" maxlength="500" placeholder="填写处理备注/回复（选填）" value="${h(f.reply || "")}" style="flex:1;min-width:180px">
      <button class="btn btn-outline btn-sm" onclick="saveFeedbackReply('${fid}')">保存备注</button>
    </div>
    <div style="margin-top:8px"><button class="btn ${f.status === "已处理" ? "btn-ghost" : "btn-outline"} btn-sm" onclick="toggleFeedbackStatus('${fid}','${f.status === "已处理" ? "待处理" : "已处理"}')">${f.status === "已处理" ? "重新标记为待处理" : "标记为已处理"}</button></div>
  </div>`;
}
function refreshFeedbackView() {
  if (state.page === "feedbacks") { render(); return; }
  const root = document.getElementById("modalRoot");
  if (root && root.innerHTML.trim()) openFeedbackList();
}
function setFeedbackTab(t) { state.feedbackTab = t; render(); }
function viewFeedbacks() {
  const tab = state.feedbackTab || "all";
  const all = state.feedbacks || [];
  const pendingCount = all.filter(f => f.status !== "已处理").length;
  const doneCount = all.length - pendingCount;
  const list = tab === "pending" ? all.filter(f => f.status !== "已处理") : tab === "done" ? all.filter(f => f.status === "已处理") : all;
  return `<div class="page-hd"><div><h1>意见反馈 <span class="muted" style="font-weight:400">/ 反馈中心</span></h1><div class="desc">查看员工意见与会后使用反馈，填写处理备注并标记处理状态</div></div></div>
    <div class="pill-tabs" style="margin-bottom:12px">
      <button class="pill-tab ${tab === "all" ? "active" : ""}" onclick="setFeedbackTab('all')">全部<b>${all.length}</b></button>
      <button class="pill-tab ${tab === "pending" ? "active" : ""}" onclick="setFeedbackTab('pending')">待处理<b>${pendingCount}</b></button>
      <button class="pill-tab ${tab === "done" ? "active" : ""}" onclick="setFeedbackTab('done')">已处理<b>${doneCount}</b></button>
    </div>
    <div class="card"><div class="card-bd">${list.length ? list.map(feedbackCardHtml).join("") : `<div class="empty"><div class="ico">${ic("chat", 34)}</div>暂无反馈</div>`}</div></div>`;
}
function openFeedbackList() {
  openModal(`<div class="modal-hd"><h3>反馈中心（${state.feedbacks.length}）</h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-bd" style="max-height:70vh;overflow:auto">${state.feedbacks.length ? state.feedbacks.map(feedbackCardHtml).join("") : `<div class="empty"><div class="ico">${ic("chat", 34)}</div>暂无反馈</div>`}</div>`);
}
async function toggleFeedbackStatus(id, status) {
  try { await api("/api/feedbacks/" + id, { method: "PUT", body: JSON.stringify({ status }) }); toast("反馈状态已更新", "success"); await loadData(); refreshFeedbackView(); }
  catch (e) { toast(e.message, "error"); }
}
async function saveFeedbackReply(id) {
  const el = document.getElementById("fbReply-" + id);
  const reply = el ? el.value.trim() : "";
  if (reply.length > 500) { toast("处理备注不能超过 500 字", "error"); return; }
  try { await api("/api/feedbacks/" + encodeURIComponent(id), { method: "PUT", body: JSON.stringify({ reply }) }); toast("处理备注已保存", "success"); await loadData(); refreshFeedbackView(); }
  catch (e) { toast(e.message, "error"); }
}

/* ---------- Modals & Actions ---------- */
function openRoomEditor(id) {
  const r = id ? state.rooms.find(x => x.id === id) : { name: "", capacity: 10, location: state.settings.orgName, equipment: [] };
  const facilities = state.config.facilities || [];
  openModal(`<div class="modal-hd"><h3>${id ? "编辑会议室" : "新建会议室"}</h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-bd"><form onsubmit="saveRoom(event,'${id || ""}')">
      <div class="form-grid">
        <div class="field"><label>会议室名称 *</label><input class="input" name="name" value="${h(r.name)}" required></div>
        <div class="field"><label>容纳人数 *</label><input class="input" type="number" min="1" name="capacity" value="${r.capacity}" required></div>
        <div class="field"><label>所在位置</label><input class="input" name="location" value="${h(r.location || "")}"></div>
        <div class="field"><label>封面图片</label><input class="input" type="file" name="coverFile" accept="image/*"></div>
        <div class="field full"><label>会议室设备</label><div class="chk-grid">${facilities.map(f => `<label><input type="checkbox" name="equipment" value="${h(f)}" ${(r.equipment || []).includes(f) ? "checked" : ""}>${h(f)}</label>`).join("")}</div></div>
      </div>
      <div class="modal-ft" style="padding:12px 0 0"><button type="button" class="btn btn-ghost" onclick="closeModal()">取消</button><button class="btn btn-primary" type="submit">保存</button></div>
    </form></div>`, true);
}
async function saveRoom(ev, id) {
  ev.preventDefault();
  const f = new FormData(ev.target);
  const payload = { name: f.get("name"), capacity: parseInt(f.get("capacity")), location: f.get("location"), equipment: f.getAll("equipment") };
  try {
    const room = id ? await api("/api/rooms/" + id, { method: "PUT", body: JSON.stringify(payload) }) : await api("/api/rooms", { method: "POST", body: JSON.stringify(payload) });
    const file = f.get("coverFile");
    if (file && file.size) {
      const fd = new FormData(); fd.append("cover", file);
      await fetch("/api/rooms/" + room.id + "/cover", { method: "POST", headers: { "x-admin-token": state.token }, body: fd });
    }
    closeModal(); toast("会议室已保存", "success"); loadData();
  } catch (e) { toast(e.message, "error"); }
}
function deleteRoom(id) {
  if (!confirm("确定删除该会议室及相关预约吗？")) return;
  api("/api/rooms/" + id, { method: "DELETE" }).then(() => { toast("已删除", "success"); go("area"); loadData(); }).catch(e => toast(e.message, "error"));
}
async function moveRoom(idx, delta) {
  const target = idx + delta;
  if (target < 0 || target >= state.rooms.length) return;
  const arr = state.rooms.slice();
  [arr[idx], arr[target]] = [arr[target], arr[idx]];
  try {
    await Promise.all(arr.map((r, i) => api("/api/rooms/" + r.id, { method: "PUT", body: JSON.stringify({ sortOrder: i }) })));
    toast("排序已保存", "success"); loadData();
  } catch (e) { toast(e.message, "error"); }
}
function quickBook(date, startMin, roomId, endMin) {
  const s = state.settings;
  const me = currentAdmin();
  const step = s.slotMinutes || 30;
  const end = toTime(Math.min(Math.max(startMin + step, endMin || (startMin + step)), toMin(s.timeEnd)));
  openModal(`<div class="modal-hd"><h3>新建预约</h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-bd"><form onsubmit="saveBooking(event)">
      <div class="form-grid">
        <div class="field"><label>会议室 *</label><select class="select" name="roomId" required>${state.rooms.map(r => `<option value="${r.id}" ${roomId === r.id ? "selected" : ""}>${h(r.name)}（${r.capacity}人）</option>`).join("")}</select></div>
        <div class="field"><label>日期 *</label><input class="input" type="date" name="date" value="${date}" required></div>
        <div class="field"><label>开始时间</label><input class="input" type="time" name="start" value="${toTime(startMin)}" required></div>
        <div class="field"><label>结束时间</label><input class="input" type="time" name="end" value="${end}" required></div>
        <div class="field full"><label>会议主题 *</label><input class="input" name="title" required placeholder="请输入会议主题"></div>
        <div class="field"><label>预定人 *</label><input class="input" name="booker" value="${h(me.name || "")}" required></div>
        <div class="field"><label>联系电话</label><input class="input" name="phone" value="${h(me.phone || "")}"></div>
        <div class="field"><label>参会人数</label><input class="input" type="number" name="attendees"></div>
        <div class="field"><label>周期预定（企业版）</label><select class="select" name="repeatMode" onchange="document.getElementById('repeatCountField').style.display=this.value==='none'?'none':'block'"><option value="none">不重复</option><option value="week">按周重复</option><option value="day">按天重复</option></select></div>
        <div class="field" id="repeatCountField" style="display:none"><label>重复次数（含首次，最多 60 次）</label><input class="input" type="number" name="repeatCount" min="2" max="60" value="2"></div>
        <div class="field"><label>是否需要审批</label><input class="input" value="${approvalModeLabel(state.settings)}" disabled></div>
        <div class="field full"><label>备注</label><textarea class="textarea" name="note"></textarea></div>
      </div>
      <div class="modal-ft" style="padding:12px 0 0"><button type="button" class="btn btn-ghost" onclick="closeModal()">取消</button><button class="btn btn-primary" type="submit">保存预约</button></div>
    </form></div>`, true);
}
async function saveBooking(ev) {
  ev.preventDefault();
  const body = Object.fromEntries(new FormData(ev.target).entries());
  if (body.repeatMode === "none") { body.repeatMode = "week"; body.repeatCount = 1; }
  body.repeatCount = parseInt(body.repeatCount) || 1;
  try {
    const r = await api("/api/bookings", { method: "POST", body: JSON.stringify(body) });
    const n = (r.booked || []).length;
    const fail = (r.errors || []).length;
    toast("已创建 " + n + " 条预约" + (fail ? "，" + fail + " 条因冲突或超出范围未创建" : ""), fail ? "error" : "success");
    closeModal(); loadData();
  } catch (e) { toast(e.message, "error"); }
}
function openLockEditor(roomId) {
  const locks = state.locks.filter(l => l.roomId === roomId);
  openModal(`<div class="modal-hd"><h3>会议室时段锁定</h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-bd">
      <p class="muted" style="margin-bottom:12px">按每天固定时段或指定日期锁定，锁定后该会议室在对应时段不可预约。</p>
      <form onsubmit="saveLock(event,'${roomId}')">
        <div class="form-grid">
          <div class="field full"><label class="check-line"><input type="checkbox" name="daily" onchange="document.getElementById('lockDateField').style.display=this.checked?'none':'block'"> 每天固定时段重复锁定</label></div>
          <div class="field" id="lockDateField"><label>指定日期 *</label><input class="input" type="date" name="date" value="${todayStr()}"></div>
          <div class="field"><label>原因</label><input class="input" name="reason" placeholder="如：设备维护"></div>
          <div class="field"><label>开始时间 *</label><input class="input" type="time" name="start" value="14:00" required></div>
          <div class="field"><label>结束时间 *</label><input class="input" type="time" name="end" value="16:00" required></div>
        </div>
        <button class="btn btn-primary btn-sm" type="submit">+ 添加时段</button>
      </form>
      <div style="margin-top:14px;border-top:1px solid var(--line);padding-top:12px">
        <b>已锁定时段（${locks.length}）</b>
        ${locks.length ? locks.map(l => `<div class="row-between" style="padding:7px 0;border-bottom:1px solid #F1F4F7"><span>${l.daily ? "每日" : l.date} ${l.start}-${l.end} · ${h(l.reason)}</span><button class="btn btn-danger-outline btn-sm" onclick="deleteLock('${l.id}','${roomId}')">解锁</button></div>`).join("") : `<p class="muted" style="padding:8px 0">尚未设置锁定时段</p>`}
      </div>
    </div>`);
}
async function saveLock(ev, roomId) {
  ev.preventDefault();
  const f = new FormData(ev.target);
  const body = Object.assign({ roomId, daily: f.get("daily") === "on" }, Object.fromEntries(f.entries()));
  try { await api("/api/locks", { method: "POST", body: JSON.stringify(body) }); toast("已保存锁定时段", "success"); closeModal(); loadData(); }
  catch (e) { toast(e.message, "error"); }
}
async function deleteLock(id, roomId) {
  try { await api("/api/locks/" + id, { method: "DELETE" }); toast("已解锁", "success"); loadData(); openLockEditor(roomId); }
  catch (e) { toast(e.message, "error"); }
}

async function showPoster(roomId, bookingId) {
  if (roomId) {
    try {
      const r = await api("/api/rooms/" + roomId + "/qrcode");
      state._qr = r.dataUrl;
      openModal(`<div class="modal-hd"><h3>会议室二维码海报</h3><button class="modal-close" onclick="closeModal()">×</button></div>
        <div class="modal-bd" style="text-align:center">
          <div style="background:linear-gradient(160deg,#12386E,#0B2550);border-radius:12px;padding:22px 16px;color:#fff">
            <div style="width:80px;height:2px;background:#E5C16B;margin:0 auto 10px"></div>
            <h3 style="font-size:20px;letter-spacing:2px">会议室预定</h3><div style="font-size:10px;opacity:.75;letter-spacing:2px">MEETING ROOM BOOKING</div>
            <div style="background:#fff;border-radius:10px;margin-top:14px;padding:14px;color:var(--text)">
              <b style="font-size:16px;color:#12386E">${h(r.room.name)}</b><div class="muted">容量：${r.room.capacity} 人间</div>
              <img src="${r.dataUrl}" style="width:180px;height:180px;margin:12px auto;display:block">
              <div class="muted">长按图片扫描二维码立即预约会议</div>
            </div>
          </div>
          <button class="btn btn-primary" style="margin-top:14px" onclick="downloadQR()">保存海报二维码</button>
        </div>`);
    } catch (e) { toast(e.message, "error"); }
  } else {
    const b = state.bookings.find(x => x.id === bookingId);
    if (!b) return;
    openModal(`<div class="modal-hd"><h3>海报分享</h3><button class="modal-close" onclick="closeModal()" aria-label="关闭">×</button></div>
      <div class="modal-bd poster-bd">
        <div class="poster-loading" id="posterBox"><span class="mini-spin"></span><span>正在准备海报图片…</span></div>
        <div class="poster-ft"><button type="button" class="btn btn-outline" id="posterDl" disabled onclick="downloadPoster()">下载海报</button><button type="button" class="btn btn-primary" onclick="closeModal()">关闭</button></div>
      </div>`);
    const modal = document.querySelector("#modalRoot .modal");
    if (modal) modal.classList.add("poster-modal");
    try {
      const qr = await api("/api/bookings/" + b.id + "/qrcode");
      const dataUrl = await renderBookingPoster(b, qr.dataUrl);
      state._poster = dataUrl;
      const box = document.getElementById("posterBox");
      if (box) box.outerHTML = `<div class="poster-wrap" id="posterBox"><img src="${dataUrl}" alt="会议室预定邀请海报"></div>`;
      const dl = document.getElementById("posterDl"); if (dl) dl.disabled = false;
    } catch (e) {
      const box = document.getElementById("posterBox");
      if (box) box.innerHTML = `<span class="muted">海报生成失败：${h(e.message)}</span>`;
      toast("海报生成失败：" + e.message, "error");
    }
  }
}
function downloadPoster() {
  if (!state._poster) return;
  const a = document.createElement("a"); a.href = state._poster; a.download = "会议海报.png";
  document.body.appendChild(a); a.click(); a.remove();
  toast("海报已保存", "success");
}

/* ---------- 预约分享海报（Canvas 绘制，对齐参考站样式） ---------- */
function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function loadImage(src) { return new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = () => reject(new Error("二维码加载失败")); img.src = src; }); }
function fitText(ctx, text, maxW) {
  let t = String(text == null ? "" : text);
  if (ctx.measureText(t).width <= maxW) return t;
  while (t.length > 1 && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1);
  return t + "…";
}
/* ---------- 预约分享海报（与用户端会议海报保持同一版式） ---------- */
async function renderBookingPoster(b, qrDataUrl) {
  const room = (state.rooms || []).find(x => x.id === b.roomId);
  const orgName = (state.config && state.config.org && state.config.org.name) || (state.settings && state.settings.orgName) || "";
  const qrImg = await loadImage(qrDataUrl);
  const W = 690, H = 1220, S = 2;
  const cv = document.createElement("canvas"); cv.width = W * S; cv.height = H * S;
  const ctx = cv.getContext("2d"); ctx.scale(S, S);
  const F = '"Microsoft YaHei", "PingFang SC", sans-serif';
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#E7F7F4"); bg.addColorStop(1, "#F7FBFA");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.shadowColor = "rgba(12,90,84,.18)"; ctx.shadowBlur = 28; ctx.shadowOffsetY = 10;
  ctx.fillStyle = "#fff"; roundRectPath(ctx, 34, 34, W - 68, H - 68, 30); ctx.fill(); ctx.restore();
  ctx.save(); roundRectPath(ctx, 34, 34, W - 68, 310, 30); ctx.clip();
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
  ctx.fillText(fitText(ctx, orgName + " · 可容纳 " + (room ? room.capacity : "-") + " 人", W - 140), 70, 232);
  ctx.font = "500 22px " + F; ctx.fillStyle = "rgba(255,255,255,.78)";
  ctx.fillText("会 议 邀 请", 70, 292);
  ctx.fillStyle = "#8A94A3"; ctx.font = "400 24px " + F; ctx.fillText("会议时间", 70, 406);
  ctx.fillStyle = "#16202B"; ctx.font = "700 36px " + F; ctx.fillText(b.date + " " + weekOf(b.date), 70, 456);
  ctx.fillStyle = "#0C8F89"; ctx.font = "800 58px " + F; ctx.fillText(b.start + " - " + b.end, 70, 528);
  const durTx = b.durationHours + " 小时";
  ctx.font = "600 24px " + F;
  const dw = ctx.measureText(durTx).width + 36;
  ctx.fillStyle = "#E3F6F4"; roundRectPath(ctx, W - 70 - dw, 480, dw, 46, 23); ctx.fill();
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
  ctx.strokeStyle = "#E3EBEF"; ctx.lineWidth = 1.5; roundRectPath(ctx, qx - 8, qy - 8, qs + 16, qs + 16, 14); ctx.stroke();
  ctx.drawImage(qrImg, qx, qy, qs, qs);
  ctx.fillStyle = "#7C8794"; ctx.font = "400 22px " + F; ctx.textAlign = "center";
  ctx.fillText("长按或扫描二维码查看会议详情", W / 2, qy + qs + 42);
  ctx.fillStyle = "#0FA8A0"; ctx.font = "600 20px " + F;
  ctx.fillText(fitText(ctx, siteName() + " · " + orgName, W - 120), W / 2, H - 56);
  ctx.textAlign = "left";
  return cv.toDataURL("image/png");
}
function openInvitePoster() {
  openModal(`<div class="modal-hd"><h3>员工邀请海报</h3><button class="modal-close" onclick="closeModal()">×</button></div>
    <div class="modal-bd" style="text-align:center">
      <div style="background:linear-gradient(135deg,#EAF3F2,#F7FBFA);border:1px solid #D7EAE7;border-radius:12px;padding:26px 18px">
        <div style="color:var(--primary);display:flex;justify-content:center">${ic("building", 34)}</div><h3 style="margin:8px 0">加入 ${h(state.settings.orgName)}</h3>
        <p class="muted">邀请码 <b style="font-size:20px;color:var(--primary);letter-spacing:2px">${h(state.settings.inviteCode)}</b></p>
        <p class="muted" style="margin-top:8px">打开网站，输入邀请码即可加入企业</p>
      </div>
      <button class="btn btn-primary" style="margin-top:14px" onclick="copyText('${h(state.settings.inviteCode)}')">复制邀请码</button>
    </div>`);
}
function downloadQR() {
  const a = document.createElement("a"); a.href = state._qr; a.download = "会议室预定二维码.png";
  document.body.appendChild(a); a.click(); a.remove();
}
async function exportExcel() {
  const f = state.recordFilter, q = new URLSearchParams({ format: "xls" });
  if (f.roomId) q.set("roomId", f.roomId);
  if (f.from) q.set("from", f.from);
  if (f.to) q.set("to", f.to);
  if (f.keyword) q.set("keyword", f.keyword);
  try { await downloadAdminExport(q.toString(), "预约记录.xls"); } catch (e) { toast(e.message, "error"); }
}
function exportWeekImage() {
  const days = weekDates(), s = state.settings;
  const bs = state.bookings.filter(b => activeBooking(b) && days.includes(b.date) && (!state.weekRoom || b.roomId === state.weekRoom));
  const c = document.createElement("canvas"); c.width = 1100; c.height = 620;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#316C72"; ctx.font = "bold 20px sans-serif";
  ctx.fillText(siteName() + " · 预约时间轴 " + s.timeStart + "-" + s.timeEnd, 24, 36);
  ctx.fillStyle = "#F8FAFB"; ctx.fillRect(0, 56, c.width, 42);
  ctx.fillStyle = "#1F2937"; ctx.font = "13px sans-serif";
  ctx.fillText("时间", 20, 82);
  days.forEach((d, i) => ctx.fillText(d.slice(5) + " " + weekOf(d), 100 + i * 142, 82));
  for (let i = 0; i <= 11; i++) {
    const y = 98 + i * 42;
    ctx.strokeStyle = "#EEF1F4"; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(c.width, y); ctx.stroke();
    ctx.fillStyle = "#94A3B8"; ctx.fillText(toTime(toMin(s.timeStart) + i * 60), 20, y + 20);
  }
  days.forEach((d, di) => bs.filter(b => b.date === d).forEach(b => {
    const y = 98 + ((toMin(b.start) - toMin(s.timeStart)) / 60) * 42;
    const hh = Math.max(20, ((toMin(b.end) - toMin(b.start)) / 60) * 42 - 4);
    ctx.fillStyle = "#FFF1DE"; ctx.fillRect(100 + di * 142 + 2, y + 2, 138, hh);
    ctx.fillStyle = "#FF9500"; ctx.fillRect(100 + di * 142 + 2, y + 2, 4, hh);
    ctx.fillStyle = "#9A4B00"; ctx.font = "12px sans-serif";
    ctx.fillText(b.start + "-" + b.end, 110 + di * 142, y + 18);
    ctx.fillText(b.title.slice(0, 10), 110 + di * 142, y + 34);
  }));
  const a = document.createElement("a"); a.href = c.toDataURL("image/png"); a.download = "会议室预定时间轴.png";
  document.body.appendChild(a); a.click(); a.remove();
  toast("已导出时间轴图片", "success");
}
function copyText(text) {
  text = String(text == null ? "" : text);
  copyToClipboard(text).then(ok => {
    if (ok) toast("已复制：" + text, "success");
    else toast("复制失败，请手动选择复制", "error");
  });
}
function nowMin() { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }

(async function bootAdmin() {
  try {
    const r = await fetch("/api/config");
    if (r.ok) { const cfg = await r.json(); applyBrand(cfg.site); }
  } catch (e) {}
  enterApp();
})();
