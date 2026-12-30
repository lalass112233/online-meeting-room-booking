const express = require("express");
const multer = require("multer");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs");
const QRCode = require("qrcode");
const { v4: uuidv4 } = require("uuid");
const nodemailer = require("nodemailer");

const app = express();
const PORT = Number(process.env.PORT) || 3456;
const DATA_DIR = path.join(__dirname, "data");
const UPLOADS_DIR = path.join(__dirname, "public", "uploads");
const DB_FILE = path.join(DATA_DIR, "db.json");
const INITIAL_ADMIN_FILE = path.join(DATA_DIR, "initial-admin-password.txt");
const INITIAL_MEMBER_FILE = path.join(DATA_DIR, "initial-member-password.txt");
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

[DATA_DIR, UPLOADS_DIR].forEach(d => { if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true }); });

const FACILITIES = [
  "投影仪", "投影幕布", "智能电视", "麦克风", "激光笔", "黑板",
  "饮水机", "视频会议", "LED大屏", "白板", "音响", "无线投屏"
];
const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

// ---------- Utilities ----------
function pad(n) { return String(n).padStart(2, "0"); }
function fmtDate(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function parseDate(s) { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); }
function addDays(dateStr, n) { const d = parseDate(dateStr); d.setDate(d.getDate() + n); return fmtDate(d); }
function nowTime() { const d = new Date(); return pad(d.getHours()) + ":" + pad(d.getMinutes()); }
function minToTime(m) { return pad(Math.floor(m / 60)) + ":" + pad(m % 60); }
function timeToMin(t) { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; }
function nowMin() { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
function durationHours(start, end) { return Math.round(((timeToMin(end) - timeToMin(start)) / 60) * 100) / 100; }
function maskPhone(phone) {
  if (!phone) return "";
  const s = String(phone);
  return s.length >= 7 ? s.slice(0, 3) + "****" + s.slice(-4) : s;
}
// 前端回填的脱敏手机号（含 * 或与当前掩码一致）视为「不修改」，避免掩码覆盖真实号码
function isMaskedPhone(v, current) {
  const s = String(v == null ? "" : v).trim();
  return s.includes("*") || !!(current && s === maskPhone(current));
}
function isValidDateStr(v) {
  const s = String(v || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return fmtDate(parseDate(s)) === s;
}
function isValidTimeStr(v) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || ""));
}
function parseAttendees(v) {
  if (v === undefined || v === null || String(v).trim() === "") return null;
  const n = Number(v);
  return Number.isInteger(n) ? n : NaN;
}
function validateAttendees(v, room) {
  const n = parseAttendees(v);
  if (n === null) return "";
  const cap = Number(room && room.capacity) || 0;
  if (!Number.isInteger(n) || n < 1 || (cap && n > cap)) {
    return "参会人数需为 1 - " + (cap || 1) + " 之间的整数";
  }
  return "";
}
function escHtml(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function uid(prefix) { return prefix + uuidv4().slice(0, 10); }

// ---------- Password hashing & one-time initial credentials ----------
function hashPassword(pwd) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(pwd), salt, 64).toString("hex");
  return "scrypt$" + salt + "$" + hash;
}
function isPasswordHash(v) {
  return typeof v === "string" && /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/.test(v);
}
function verifyPassword(pwd, stored) {
  if (!isPasswordHash(stored)) return false;
  const parts = String(stored).split("$");
  const calc = crypto.scryptSync(String(pwd == null ? "" : pwd), parts[1], 64);
  const expected = Buffer.from(parts[2], "hex");
  return calc.length === expected.length && crypto.timingSafeEqual(calc, expected);
}
function sha256(v) { return crypto.createHash("sha256").update(String(v)).digest("hex"); }
function randomToken() { return crypto.randomBytes(32).toString("hex"); }
function removeFileQuietly(fp) { try { if (fs.existsSync(fp)) fs.unlinkSync(fp); } catch (e) {} }
function issueInitialPassword(db, key) {
  const envKey = key === "adminPassword" ? "INITIAL_ADMIN_PASSWORD" : "INITIAL_MEMBER_PASSWORD";
  const initFile = key === "adminPassword" ? INITIAL_ADMIN_FILE : INITIAL_MEMBER_FILE;
  const label = key === "adminPassword" ? "管理员登录密码" : "员工统一登录密码";
  let pwd = String(process.env[envKey] || "");
  if (pwd && (pwd.length < 8 || !/[A-Za-z]/.test(pwd) || !/\d/.test(pwd))) {
    console.warn("[安全] " + envKey + " 不符合强度要求（至少 8 位且含字母和数字），已忽略并使用随机密码");
    pwd = "";
  }
  if (!pwd) pwd = crypto.randomBytes(9).toString("base64url");
  db.settings[key] = hashPassword(pwd);
  try { fs.writeFileSync(initFile, pwd + "\n", { encoding: "utf-8", mode: 0o600 }); }
  catch (e) { console.error("写入初始密码文件失败:", e.message); }
  console.log("[安全] 已生成" + label + "，请查看 " + initFile + "（首次登录后请修改密码并删除该文件）");
}
// 只接受 scrypt 哈希；旧库中的明文口令或缺失口令一律重置为随机初始密码并写出一次性密码文件
function ensurePasswordStorage(db) {
  let changed = false;
  ["adminPassword", "memberPassword"].forEach(key => {
    if (isPasswordHash(db.settings[key])) return;
    issueInitialPassword(db, key);
    changed = true;
  });
  return changed;
}
// 补齐会话集合；旧版明文管理员令牌一次性转为 SHA-256 哈希存储（客户端原令牌仍有效）
function migrateTokenBindings(db) {
  let changed = false;
  if (!Array.isArray(db.sessions)) { db.sessions = []; changed = true; }
  if (!Array.isArray(db.adminTokens)) { db.adminTokens = []; changed = true; }
  const fallbackAdmin = db.users.find(u => u.id === "u1" && u.role === "admin") || db.users.find(u => u.role === "admin");
  db.adminTokens.forEach(t => {
    if (!t.userId && fallbackAdmin) { t.userId = fallbackAdmin.id; changed = true; }
    if (t.token) {
      if (!t.tokenHash) t.tokenHash = sha256(t.token);
      delete t.token;
      changed = true;
    }
  });
  return changed;
}

const PLAN_NAME = "企业版";
const MAX_CAROUSEL = 5;

function defaultSmtp() {
  return { host: "", port: 465, secure: true, user: "", pass: "", fromName: "", fromEmail: "", reminderMinutes: 15 };
}

function defaultSettings() {
  return {
    orgName: "星云科技",
    plan: PLAN_NAME,
    planExpire: "长期有效",
    siteName: "在线会议室预定系统",
    siteLogo: "",
    inviteCode: "demo88",
    maxRooms: 999,
    bookDaysAhead: 30,
    timeStart: "08:00",
    timeEnd: "19:00",
    slotMinutes: 30,
    requireApproval: false,
    approvalMode: "none",
    approver1: "u1",
    approver2: "u1",
    emailReminder: false,
    contactEmail: "",
    approvalEmail: true,
    showAllTopics: true,
    preLockMinutes: 0,
    enableFeedback: true,
    guestBooking: false,
    notice: "企业版已开通：会议室、员工、物品与邮件提醒均不限量，支持按天/按周周期预定、两级审批与会后反馈。会议室可在规定时间进行预订，如因个人原因未准时使用会议室，将视为已使用。",
    smtp: defaultSmtp()
  };
}

function defaultDepartments() {
  return [{ id: "d1", name: "综合部", createdAt: new Date().toISOString() }];
}

function defaultItems() {
  return [
    { id: "i1", name: "无线麦克风", type: "设备", category: "音视频设备", brand: "", serial: "", quantity: 4, lowStock: 2, location: "前台储物柜", status: "可借用", createdAt: new Date().toISOString() },
    { id: "i2", name: "激光笔", type: "耗材", category: "会议耗材", brand: "", serial: "", quantity: 6, lowStock: 2, location: "前台储物柜", status: "可借用", createdAt: new Date().toISOString() },
    { id: "i3", name: "移动白板", type: "设备", category: "会议家具", brand: "", serial: "", quantity: 2, lowStock: 1, location: "二楼走廊", status: "可借用", createdAt: new Date().toISOString() }
  ];
}

function defaultCarousel() {
  return [
    { id: "c1", title: "智慧会议 · 高效协作", subtitle: "在线预约，随时掌握会议室使用状态", image: "", active: true, createdAt: new Date().toISOString() }
  ];
}

function defaultUsers() {
  const now = new Date().toISOString();
  return [
    { id: "u1", name: "张明", phone: "13800000001", email: "", role: "admin", department: "运营管理部", avatarColor: "#4F6EF7", createdAt: now },
    { id: "u2", name: "李华", phone: "13800000002", email: "", role: "member", department: "项目部", avatarColor: "#00A896", createdAt: now },
    { id: "u3", name: "王敏", phone: "13800000003", email: "", role: "member", department: "行政部", avatarColor: "#F59E0B", createdAt: now }
  ];
}

function migrateRoom(r, idx) {
  const equipList = Array.isArray(r.equipment)
    ? r.equipment
    : String(r.equipment || "").split(/[·,，、\s]+/).filter(Boolean);
  // Map legacy text labels to the facility checklist used by the detail view
  const normalized = equipList.map(e => {
    const map = { "电视": "智能电视", "大屏": "LED大屏", "视频会议": "视频会议", "白板": "白板", "投影仪": "投影仪" };
    return map[e] || e;
  });
  if (r.name === "启航会议室" || r.name === "星辰会议室") {
    ["智能电视", "激光笔", "黑板"].forEach(x => { if (!normalized.includes(x)) normalized.push(x); });
  }
  return {
    id: r.id,
    name: r.name,
    capacity: Number(r.capacity) || 10,
    location: r.location || "星云科技",
    description: r.description || "",
    equipment: normalized.filter(x => FACILITIES.includes(x)),
    equipmentText: normalized.join("·"),
    cover: r.cover || null,
    status: r.status || "active",
    sortOrder: r.sortOrder != null ? r.sortOrder : idx,
    createdAt: r.createdAt || new Date().toISOString()
  };
}

function bookingStatus(b, settings) {
  if (b.status === "cancelled") return "cancelled";
  const today = fmtDate(new Date());
  const t = nowTime();
  // 待审核预约到达开始时间仍未审批 → 自动视为已过期，不再占用时段/待办
  if (b.status === "pending") {
    if (b.date < today || (b.date === today && t >= b.start)) return "expired";
    return "pending";
  }
  if (b.date > today || (b.date === today && t < b.start)) return "upcoming";
  if (b.date === today && t >= b.start && t < b.end) return "ongoing";
  return "ended";
}

// 是否仍生效（未取消、且非过期未审核），用于冲突判断、统计与排期展示
function isActiveBooking(b, settings) {
  if (!b || b.status === "cancelled") return false;
  if (b.status === "pending" && bookingStatus(b, settings || {}) === "expired") return false;
  return true;
}

const STATUS_LABELS = { pending: "待审核", upcoming: "未开始", ongoing: "进行中", ended: "已结束", cancelled: "已取消", expired: "已过期" };

function enrichBooking(b, settings, isAdmin, currentUser) {
  const status = bookingStatus(b, settings);
  const isOwner = !!(currentUser && b.bookerId && b.bookerId === currentUser.id);
  const canSeeDetail = isAdmin || !!settings.showAllTopics || isOwner;
  return Object.assign({}, b, {
    status,
    statusLabel: STATUS_LABELS[status],
    durationHours: durationHours(b.start, b.end),
    weekday: WEEKDAYS[parseDate(b.date).getDay()],
    title: canSeeDetail ? b.title : "已占用",
    note: canSeeDetail ? b.note : "",
    phone: isAdmin || isOwner ? b.phone : maskPhone(b.phone),
    // 仅待审核/未开始的预约可取消；进行中与已结束均不可取消
    canCancel: (status === "pending" || status === "upcoming") && (isAdmin || isOwner)
  });
}

function generateSlots(start, end, stepMin) {
  const out = [];
  const s = timeToMin(start), e = timeToMin(end);
  for (let m = s; m < e; m += stepMin) out.push(minToTime(m) + "-" + minToTime(Math.min(m + stepMin, e)));
  return out;
}

// 时间段合法性：格式、先后顺序、开放时段、粒度（POST 与 PUT 共用）
function validateBookingTime(s, start, end) {
  if (!isValidTimeStr(start) || !isValidTimeStr(end)) return "请选择有效的时间段";
  const sm = timeToMin(start), em = timeToMin(end);
  if (em <= sm) return "结束时间必须晚于开始时间";
  if (sm < timeToMin(s.timeStart) || em > timeToMin(s.timeEnd)) {
    return "预定时间需在 " + s.timeStart + " - " + s.timeEnd + " 之间";
  }
  const step = Number(s.slotMinutes) || 30;
  if ((sm - timeToMin(s.timeStart)) % step !== 0 || (em - sm) % step !== 0) {
    return "时间段需按 " + step + " 分钟为单位选择";
  }
  return "";
}

// 完整校验（PUT 改期用）：日期范围、锁定时间、会议室冲突、锁定时段冲突
function validateBookingSlot(db, opts) {
  const s = db.settings;
  const date = String(opts.date || ""), start = String(opts.start || ""), end = String(opts.end || "");
  if (!isValidDateStr(date)) return { status: 400, error: "日期格式不正确" };
  const timeErr = validateBookingTime(s, start, end);
  if (timeErr) return { status: 400, error: timeErr };
  const today = fmtDate(new Date());
  if (date < today) return { status: 400, error: "不能预定过去的日期" };
  const maxDate = addDays(today, Number(s.bookDaysAhead) - 1);
  if (date > maxDate) return { status: 400, error: "当前账号最多可预约未来 " + s.bookDaysAhead + " 天" };
  const preLock = Number(s.preLockMinutes) || 0;
  if (opts.enforcePreLock !== false && preLock > 0 && date === today && timeToMin(start) < nowMin() + preLock) {
    return { status: 400, error: "会议开始前 " + preLock + " 分钟已锁定" };
  }
  if (bookingConflict(db, { id: opts.excludeId || "", date, roomId: opts.roomId, start, end })) {
    return { status: 409, error: "该时段已被预约" };
  }
  if (lockConflict(db, opts.roomId, date, start, end)) {
    return { status: 409, error: "该时段已被锁定，无法预约" };
  }
  return null;
}

function saveDB(db) {
  const tmp = DB_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf-8");
  fs.renameSync(tmp, DB_FILE);
}

function loadDB() {
  let raw = {};
  if (fs.existsSync(DB_FILE)) {
    try { raw = JSON.parse(fs.readFileSync(DB_FILE, "utf-8")); }
    catch (e) { console.error("数据库读取失败，使用空库:", e.message); raw = {}; }
  }
  if (raw.version !== 2) {
    const settings = Object.assign(defaultSettings(), raw.settings || {});
    const rooms = (raw.rooms || []).map(migrateRoom);
    const users = raw.users && raw.users.length ? raw.users : defaultUsers();
    const bookings = (raw.bookings || []).map(b => {
      if (!b.start || !b.end) {
        const slots = Array.isArray(b.slots) ? b.slots.slice().sort() : [];
        const start = slots.length ? slots[0].split("-")[0] : "09:00";
        const end = slots.length ? slots[slots.length - 1].split("-")[1] : "10:00";
        return Object.assign({}, b, { start, end, slots, status: b.status || "confirmed", phone: b.phone || "" });
      }
      return b;
    });
    const db = {
      version: 2,
      settings,
      rooms,
      users,
      bookings,
      locks: raw.locks || [],
      departments: raw.departments && raw.departments.length ? raw.departments : defaultDepartments(),
      feedbacks: (raw.feedbacks || []).map(f => Object.assign({ photo: "", status: "待处理", reply: "" }, f, { kind: f.kind || (f.bookingId ? "booking" : "general") })),
      items: raw.items && raw.items.length ? raw.items : defaultItems(),
      borrows: Array.isArray(raw.borrows) ? raw.borrows : [],
      carousel: raw.carousel || defaultCarousel(),
      adminTokens: raw.adminTokens || [],
      sessions: Array.isArray(raw.sessions) ? raw.sessions : []
    };
    // Seed one demonstration booking for today so every view has meaningful content on first launch
    const today = fmtDate(new Date());
    if (db.bookings.length === 0 && db.rooms.length > 0) {
      const demoRoom = db.rooms.find(r => r.name === "启航会议室") || db.rooms[0];
      db.bookings.push({
        id: "bdemo001",
        roomId: demoRoom.id,
        roomName: demoRoom.name,
        date: today,
        start: "11:00",
        end: "12:00",
        slots: generateSlots("11:00", "12:00", settings.slotMinutes),
        title: "项目沟通例会",
        booker: "张明",
        bookerId: "u1",
        phone: "13800000001",
        attendees: 8,
        note: "",
        status: "confirmed",
        createdAt: new Date().toISOString()
      });
    }
    ensurePasswordStorage(db);
    migrateTokenBindings(db);
    saveDB(db);
    return db;
  }
  if (!raw.settings) raw.settings = defaultSettings();
  else {
    const wasEnterprise = raw.settings.plan === PLAN_NAME;
    raw.settings = Object.assign(defaultSettings(), raw.settings);
    // 解锁会员：旧的基础版数据一次性升级为企业版（额度不限、企业功能全部开放）
    if (!wasEnterprise) {
      raw.settings.plan = PLAN_NAME;
      raw.settings.planExpire = "长期有效";
      raw.settings.maxRooms = 999;
      raw.settings.bookDaysAhead = Math.max(30, Number(raw.settings.bookDaysAhead) || 30);
      raw.settings.showAllTopics = true;
      raw.settings.enableFeedback = true;
      raw.settings.approvalMode = raw.settings.requireApproval ? (raw.settings.approvalMode && raw.settings.approvalMode !== "none" ? raw.settings.approvalMode : "one") : "none";
      raw.settings.approver1 = raw.settings.approver1 || "u1";
      raw.settings.approver2 = raw.settings.approver2 || "u1";
      raw.settings.approvalEmail = raw.settings.approvalEmail !== false;
      raw.settings.planMigratedAt = new Date().toISOString();
      if (!raw.settings.notice || /基础版|最多可预约未来/.test(raw.settings.notice)) raw.settings.notice = defaultSettings().notice;
    }
    raw.settings.plan = PLAN_NAME;
    raw.settings.planExpire = raw.settings.planExpire || "长期有效";
    raw.settings.maxRooms = Math.max(999, Number(raw.settings.maxRooms) || 999);
    if (!raw.settings.approvalMode) raw.settings.approvalMode = raw.settings.requireApproval ? "one" : "none";
    raw.settings.requireApproval = raw.settings.approvalMode !== "none";
  }
  raw.settings.smtp = Object.assign(defaultSmtp(), raw.settings.smtp || {});
  if (!raw.mailLog) raw.mailLog = [];
  if (!raw.items) raw.items = defaultItems();
  else raw.items = raw.items.map(i => Object.assign({ type: "设备", category: "", brand: "", serial: "", lowStock: 2, status: "可借用" }, i));
  if (!raw.carousel) raw.carousel = defaultCarousel();
  else raw.carousel = raw.carousel.map((c, i) => Object.assign({ sortOrder: i, active: true }, c));
  if (!raw.users) raw.users = defaultUsers();
  raw.users = raw.users.map(u => Object.assign({ email: "", emailReminder: true }, u));
  if (!raw.departments) raw.departments = defaultDepartments();
  if (!raw.feedbacks) raw.feedbacks = [];
  else raw.feedbacks = raw.feedbacks.map(f => Object.assign({ photo: "", status: "待处理", reply: "" }, f, { kind: f.kind || (f.bookingId ? "booking" : "general") }));
  if (!Array.isArray(raw.borrows)) raw.borrows = [];
  else raw.borrows = raw.borrows.map(r => Object.assign({ quantity: 1, status: "borrowed", returnedAt: "", borrowerId: "", borrowerName: "", itemName: "", category: "" }, r));
  if (!raw.locks) raw.locks = [];
  if (!raw.adminTokens) raw.adminTokens = [];
  if (!Array.isArray(raw.sessions)) raw.sessions = [];
  const tokenChanged = migrateTokenBindings(raw);
  const pwdChanged = ensurePasswordStorage(raw);
  if (tokenChanged || pwdChanged) saveDB(raw);
  return raw;
}

// ---------- Mail push (SMTP via nodemailer) ----------
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function smtpPublic(m) {
  m = m || {};
  const port = Number(m.port) || 465;
  return {
    host: m.host || "", port, secure: m.secure !== false,
    user: m.user || "", passSet: !!m.pass,
    fromName: m.fromName || "", fromEmail: m.fromEmail || "",
    reminderMinutes: Math.max(1, Math.min(240, Number(m.reminderMinutes) || 15)),
    configured: !!(m.host && m.user && m.pass && (m.fromEmail || m.user))
  };
}
function pushMailLog(entry) {
  try {
    const db = loadDB();
    db.mailLog = db.mailLog || [];
    db.mailLog.push(Object.assign({ at: new Date().toISOString() }, entry));
    if (db.mailLog.length > 100) db.mailLog = db.mailLog.slice(-100);
    saveDB(db);
  } catch (e) { console.error("mailLog error:", e.message); }
}
async function sendMail(mail) {
  const db = loadDB();
  const s = db.settings;
  const m = s.smtp || {};
  const to = [...new Set((Array.isArray(mail.to) ? mail.to : [mail.to]).filter(x => x && EMAIL_RE.test(String(x).trim())).map(x => String(x).trim()))];
  if (!to.length) return { ok: false, error: "无有效收件人" };
  if (!smtpPublic(m).configured) {
    pushMailLog({ to: to.join(","), subject: mail.subject, ok: false, type: mail.type || "", error: "SMTP 未配置" });
    return { ok: false, error: "SMTP 未配置" };
  }
  const fromAddr = m.fromEmail || m.user;
  const fromName = m.fromName || s.siteName || s.orgName || "会议室预定系统";
  const transporter = nodemailer.createTransport({
    host: m.host, port: Number(m.port) || 465, secure: m.secure !== false,
    auth: { user: m.user, pass: m.pass },
    connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000
  });
  try {
    await transporter.sendMail({
      from: '"' + String(fromName).replace(/"/g, "'") + '" <' + fromAddr + '>',
      to: to.join(", "), subject: mail.subject, text: mail.text || "", html: mail.html || undefined
    });
    pushMailLog({ to: to.join(","), subject: mail.subject, ok: true, type: mail.type || "" });
    return { ok: true, to };
  } catch (e) {
    const msg = (e && e.message) || String(e);
    pushMailLog({ to: to.join(","), subject: mail.subject, ok: false, type: mail.type || "", error: msg });
    return { ok: false, error: msg };
  }
}
function mailRow(label, value) {
  return '<tr><td style="padding:7px 0;color:#7C8794;font-size:13px;width:86px;vertical-align:top">' + escHtml(label) + '</td><td style="padding:7px 0;color:#1B2430;font-size:14px;font-weight:600">' + escHtml(value) + '</td></tr>';
}
function mailHtml(db, title, intro, rows, tip) {
  const s = db.settings;
  const brand = s.siteName || "在线会议室预定系统";
  const rowsHtml = (rows || []).map(r => mailRow(r[0], r[1])).join("");
  return '<div style="margin:0;padding:24px 12px;background:#EEF6F4;font-family:\'Microsoft YaHei\',\'PingFang SC\',Arial,sans-serif">' +
    '<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #DCEDE9">' +
    '<div style="padding:20px 24px;background:linear-gradient(135deg,#0FA8A0,#0A7873);color:#fff">' +
    '<div style="font-size:12px;opacity:.85;letter-spacing:1px">' + escHtml(brand) + '</div>' +
    '<div style="font-size:21px;font-weight:700;margin-top:6px">' + escHtml(title) + '</div></div>' +
    '<div style="padding:22px 24px">' +
    (intro ? '<p style="margin:0 0 14px;color:#475467;font-size:14px;line-height:1.7">' + escHtml(intro) + '</p>' : '') +
    '<table style="width:100%;border-collapse:collapse;border-top:1px solid #EDF1F4;border-bottom:1px solid #EDF1F4">' + rowsHtml + '</table>' +
    (tip ? '<p style="margin:14px 0 0;color:#8A94A3;font-size:12px;line-height:1.7">' + escHtml(tip) + '</p>' : '') +
    '</div><div style="padding:12px 24px;background:#F7FBFA;color:#8A94A3;font-size:12px">本邮件由 ' + escHtml(brand) + ' 自动发送，请勿直接回复。</div></div></div>';
}
function bookingMailRows(b) {
  return [
    ["会议主题", b.title || "-"],
    ["会议室", (b.roomName || "-") + (b.date ? "" : "")],
    ["会议时间", b.date + " " + WEEKDAYS[parseDate(b.date).getDay()] + " " + b.start + "-" + b.end],
    ["预定人", b.booker || "-"]
  ];
}
function bookingLineText(b) {
  return b.date + " " + WEEKDAYS[parseDate(b.date).getDay()] + " " + b.start + "-" + b.end + " · " + (b.roomName || "") + " · " + (b.title || "");
}
function bookerEmailOf(db, b) {
  if (!b || !b.bookerId) return "";
  const u = db.users.find(x => x.id === b.bookerId);
  if (u && u.email && u.emailReminder !== false && EMAIL_RE.test(u.email)) return u.email;
  return "";
}
function approverEmailsOf(db, step) {
  const s = db.settings;
  const mode = s.approvalMode || (s.requireApproval ? "one" : "none");
  const ids = mode === "two" ? (Number(step) >= 2 ? [s.approver2] : [s.approver1]) : [s.approver1];
  const out = [];
  ids.filter(Boolean).forEach(id => {
    const u = db.users.find(x => x.id === id || x.name === id);
    if (u && u.email && EMAIL_RE.test(u.email)) out.push(u.email);
  });
  if (!out.length && s.contactEmail && EMAIL_RE.test(s.contactEmail)) out.push(s.contactEmail);
  return [...new Set(out)];
}
async function notifyBookingsCreated(db, created) {
  try {
    if (!created || !created.length || !smtpPublic(db.settings.smtp).configured) return;
    const s = db.settings;
    const first = created[0];
    const pending = created.filter(b => b.status === "pending");
    const okList = created.filter(b => b.status !== "pending");
    // 1) 通知预定人
    const be = bookerEmailOf(db, first);
    if (be) {
      if (pending.length) {
        const rows = [["预定人", first.booker], ["审核流程", "提交后需管理员审批，通过后将再次邮件通知"]];
        const lines = pending.map(b => b.date + " " + WEEKDAYS[parseDate(b.date).getDay()] + " " + b.start + "-" + b.end + " · " + (b.roomName || "") + " · " + (b.title || "")).join("\n");
        await sendMail({
          to: be, type: "submit",
          subject: "【" + (s.siteName || "会议室预定") + "】预约已提交，等待审核",
          text: first.booker + "，您好：\n\n您提交的会议室预约已进入审批流程：\n" + lines + "\n\n审批通过后系统会再次邮件通知您。",
          html: mailHtml(db, "预约已提交，等待审核", first.booker + "，您好！您提交的会议室预约已进入审批流程：", rows.concat(pending.map(b => ["预约时段", bookingLineText(b)])), "审批通过后将再次邮件通知，请留意邮箱。")
        });
      }
      if (okList.length) {
        const rows = [["预定人", first.booker]].concat(okList.map(b => ["预约时段", bookingLineText(b)]));
        const lines = okList.map(bookingLineText).join("\n");
        await sendMail({
          to: be, type: "confirmed",
          subject: "【" + (s.siteName || "会议室预定") + "】会议预约成功",
          text: first.booker + "，您好：\n\n您的会议室预约已确认：\n" + lines + "\n\n请按时参会，如需取消请提前在系统中操作。",
          html: mailHtml(db, "会议预约成功", first.booker + "，您好！您的会议室预约已确认：", rows, "请准时参会；如需取消或修改，请进入系统「我的预约」操作。")
        });
      }
    }
    // 2) 通知审批人
    if (pending.length && s.approvalEmail !== false) {
      const to = approverEmailsOf(db, 1);
      if (to.length) {
        const lines = pending.map(b => bookingLineText(b) + " · 申请人 " + (b.booker || "")).join("\n");
        await sendMail({
          to, type: "approval",
          subject: "【" + (s.siteName || "会议室预定") + "】有 " + pending.length + " 条预约待您审批",
          text: "您好：\n\n以下会议室预约等待您审批：\n" + lines + "\n\n请登录后台「预定记录」处理。",
          html: mailHtml(db, "有新的预约待审批", "以下会议室预约等待您审批：", pending.map(b => ["待审批预约", bookingLineText(b) + " · 申请人 " + (b.booker || "")]), "请登录管理后台「预定记录」进行审批。")
        });
      }
    }
  } catch (e) { console.error("notifyBookingsCreated error:", e.message); }
}
async function notifyApprovalResult(db, b, result) {
  try {
    if (!b || !smtpPublic(db.settings.smtp).configured) return;
    const s = db.settings;
    if (result && result.stage === "second") {
      const to = approverEmailsOf(db, 2);
      if (to.length) {
        await sendMail({
          to, type: "approval",
          subject: "【" + (s.siteName || "会议室预定") + "】有预约待您进行第二级审批",
          text: "您好：\n\n以下预约已通过第一级审批，等待您进行第二级审批：\n" + bookingLineText(b) + " · 申请人 " + (b.booker || "") + "\n\n请登录后台「预定记录」处理。",
          html: mailHtml(db, "有预约待第二级审批", "以下预约已通过第一级审批，等待您处理：", [["待审批预约", bookingLineText(b) + " · 申请人 " + (b.booker || "")]], "请登录管理后台「预定记录」进行审批。")
        });
      }
      return;
    }
    const be = bookerEmailOf(db, b);
    if (!be) return;
    const rejected = b.status === "cancelled";
    if (rejected) {
      await sendMail({
        to: be, type: "rejected",
        subject: "【" + (s.siteName || "会议室预定") + "】预约未通过审批",
        text: (b.booker || "") + "，您好：\n\n很抱歉，您的会议室预约未通过审批：\n" + bookingLineText(b) + "\n原因：" + (b.rejectReason || "未说明") + "\n\n请调整时间后重新预约。",
        html: mailHtml(db, "预约未通过审批", (b.booker || "") + "，您好！很抱歉，您的会议室预约未通过审批。", [["预约时段", bookingLineText(b)], ["审批结果", "未通过"], ["原因", b.rejectReason || "未说明"]], "您可以调整时间后重新预约。")
      });
    } else {
      await sendMail({
        to: be, type: "approved",
        subject: "【" + (s.siteName || "会议室预定") + "】预约已通过审批",
        text: (b.booker || "") + "，您好：\n\n您的会议室预约已通过审批：\n" + bookingLineText(b) + "\n\n请按时参会。",
        html: mailHtml(db, "预约已通过审批", (b.booker || "") + "，您好！您的会议室预约已通过审批：", [["预约时段", bookingLineText(b)], ["审批结果", "已通过"]], "请准时参会；如需取消或修改，请进入系统「我的预约」操作。")
      });
    }
  } catch (e) { console.error("notifyApprovalResult error:", e.message); }
}
async function notifyCancelled(db, list, by) {
  try {
    if (!list || !list.length || !smtpPublic(db.settings.smtp).configured) return;
    const s = db.settings;
    const groups = {};
    list.forEach(b => { const em = bookerEmailOf(db, b); if (em) (groups[em] = groups[em] || []).push(b); });
    for (const em of Object.keys(groups)) {
      const arr = groups[em];
      const lines = arr.map(b => bookingLineText(b) + (b.cancelReason ? "（原因：" + b.cancelReason + "）" : "")).join("\n");
      await sendMail({
        to: em, type: "cancelled",
        subject: "【" + (s.siteName || "会议室预定") + "】预约已取消",
        text: (arr[0].booker || "") + "，您好：\n\n以下会议室预约已取消：\n" + lines + (by ? "\n操作人：" + by : "") + "\n\n如非本人操作，请联系管理员。",
        html: mailHtml(db, "预约已取消", (arr[0].booker || "") + "，您好！以下会议室预约已取消：", arr.map(b => ["已取消预约", bookingLineText(b) + (b.cancelReason ? "（原因：" + b.cancelReason + "）" : "")]), (by ? "操作人：" + by + "。" : "") + "如非本人操作，请联系管理员。")
      });
    }
  } catch (e) { console.error("notifyCancelled error:", e.message); }
}

// 定时提醒：每分钟扫描即将开始的预约，向预定人邮箱（及组织提醒邮箱）发送会议开始提醒
let reminderBusy = false;
async function runReminderTick() {
  if (reminderBusy) return;
  reminderBusy = true;
  try {
    const db = loadDB();
    const s = db.settings;
    const m = s.smtp || {};
    if (!smtpPublic(m).configured) return;
    const lead = Math.max(1, Math.min(240, Number(m.reminderMinutes) || 15));
    const now = Date.now();
    const due = db.bookings.filter(b => {
      if (!b || b.remindedAt || b.status === "cancelled" || b.status === "pending") return false;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || "") || !/^\d{1,2}:\d{2}$/.test(b.start || "")) return false;
      const st = parseDate(b.date); const [hh, mm] = b.start.split(":").map(Number); st.setHours(hh, mm, 0, 0);
      const diff = st.getTime() - now;
      return diff > -60000 && diff <= lead * 60000;
    }).slice(0, 20);
    for (const b of due) {
      const to = [];
      const ue = bookerEmailOf(db, b); if (ue) to.push(ue);
      if (s.emailReminder && s.contactEmail && EMAIL_RE.test(s.contactEmail)) to.push(s.contactEmail);
      const uniq = [...new Set(to)];
      if (!uniq.length) continue;
      const mins = Math.max(0, Math.round((parseDate(b.date).setHours(Number(b.start.split(":")[0]), Number(b.start.split(":")[1]), 0, 0) - Date.now()) / 60000));
      const r = await sendMail({
        to: uniq, type: "reminder",
        subject: "【会议提醒】" + (b.title || "会议") + " 将于 " + b.start + " 开始",
        text: (b.booker || "") + "，您好：\n\n您预订的会议即将开始：\n" + bookingLineText(b) + "\n\n距离开始约 " + mins + " 分钟，请提前到场。",
        html: mailHtml(db, "会议即将开始", "您预订的会议即将开始，请提前到场：", bookingMailRows(b).concat([["剩余时间", "约 " + mins + " 分钟"]]), "请提前到达会议室并检查设备。")
      });
      if (r.ok) {
        const fresh = loadDB();
        const fb = fresh.bookings.find(x => x.id === b.id);
        if (fb) { fb.remindedAt = new Date().toISOString(); saveDB(fresh); }
      }
    }
  } catch (e) { console.error("reminder tick error:", e.message); }
  finally { reminderBusy = false; }
}
const reminderTimer = setInterval(runReminderTick, 60 * 1000);
if (reminderTimer.unref) reminderTimer.unref();

// Multer for cover / carousel / feedback image upload
const IMAGE_EXT_RE = /\.(jpg|jpeg|png|gif|webp|bmp)$/i;
const IMAGE_MIME_RE = /^image\/(jpeg|png|gif|webp|bmp)$/i;
function safeImageExt(file) {
  const ext = path.extname((file && file.originalname) || "").toLowerCase();
  return IMAGE_EXT_RE.test(ext) ? ext : "";
}
function isAllowedImage(file) {
  return !!safeImageExt(file) && IMAGE_MIME_RE.test(String((file && file.mimetype) || ""));
}
const storage = multer.diskStorage({
  destination: UPLOADS_DIR,
  filename: (req, file, cb) => {
    const ext = safeImageExt(file) || ".jpg";
    cb(null, "cover_" + uuidv4() + ext);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!isAllowedImage(file)) return cb(new Error("仅支持 JPG / PNG / GIF / WEBP 图片"));
    cb(null, true);
  }
});
// 站点 Logo：单独存储前缀，限制 2MB 的常见位图格式
const logoStorage = multer.diskStorage({
  destination: UPLOADS_DIR,
  filename: (req, file, cb) => {
    const ext = safeImageExt(file) || ".png";
    cb(null, "logo_" + uuidv4() + ext);
  }
});
const logoUpload = multer({
  storage: logoStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!isAllowedImage(file) || !/^image\/(jpeg|png|gif|webp)$/i.test(String((file && file.mimetype) || ""))) {
      return cb(new Error("仅支持 JPG / PNG / GIF / WEBP 图片"));
    }
    cb(null, true);
  }
});
function removeLogoFile(url) {
  if (!url || !/^\/uploads\/logo_[\w.\-]+$/.test(url)) return;
  const fp = path.join(UPLOADS_DIR, path.basename(url));
  try { if (fs.existsSync(fp)) fs.unlinkSync(fp); } catch (e) {}
}

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "same-origin");
  next();
});
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

// ---------- 身份解析：只认服务端签发的令牌，不信任前端自报的 x-user-id / query.userId ----------
function findAdminToken(db, token) {
  if (!token) return null;
  const h = sha256(token);
  return (db.adminTokens || []).find(t => t.tokenHash === h) || null;
}
// 管理员令牌必须绑定到仍存在且角色为 admin 的账号，不回退到默认管理员
function adminActor(req, db) {
  db = db || loadDB();
  const found = findAdminToken(db, req.headers["x-admin-token"]);
  if (!found) return null;
  const u = db.users.find(x => x.id === found.userId);
  return u && u.role === "admin" ? u : null;
}
function sessionTokenOf(req) {
  const h = req.headers["x-session-token"];
  if (h) return String(h);
  const m = /^Bearer\s+(.+)$/i.exec(String(req.headers["authorization"] || ""));
  return m ? m[1].trim() : "";
}
function findSession(db, token) {
  if (!token) return null;
  const h = sha256(token);
  const now = Date.now();
  const s = (db.sessions || []).find(x => x.tokenHash === h);
  if (!s || !s.expiresAt || new Date(s.expiresAt).getTime() <= now) return null;
  return s;
}
function sessionActor(req, db) {
  db = db || loadDB();
  const s = findSession(db, sessionTokenOf(req));
  if (!s) return null;
  return db.users.find(u => u.id === s.userId) || null;
}
// 匿名/无头请求没有任何身份，不再回退为管理员
function currentUser(req) {
  const db = loadDB();
  return sessionActor(req, db) || adminActor(req, db);
}
function isStaff(u) { return !!(u && u.role === "admin"); }
function requestActor(req) {
  const db = loadDB();
  return sessionActor(req, db) || adminActor(req, db);
}
function explicitUser(req, db) {
  db = db || loadDB();
  return sessionActor(req, db) || adminActor(req, db);
}
function adminTokenValid(req, db) {
  db = db || loadDB();
  return !!findAdminToken(db, req.headers["x-admin-token"]);
}
function hasAdmin(req) { return !!adminActor(req); }
function requireLogin(req, res, next) {
  const actor = requestActor(req);
  if (!actor) return res.status(401).json({ error: "请先登录" });
  req.actor = actor;
  next();
}
function requireAdmin(req, res, next) {
  const token = req.headers["x-admin-token"];
  if (!token) return res.status(401).json({ error: "未登录" });
  const db = loadDB();
  const found = findAdminToken(db, token);
  if (!found) return res.status(401).json({ error: "登录已过期" });
  const actor = db.users.find(u => u.id === found.userId);
  if (!actor || actor.role !== "admin") return res.status(403).json({ error: "无管理员权限" });
  found.lastAccess = new Date().toISOString();
  saveDB(db);
  req.adminActor = actor;
  req.isAdmin = true;
  next();
}
function issueSession(db, userId) {
  const token = randomToken();
  db.sessions.push({
    tokenHash: sha256(token), userId,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString()
  });
  return token;
}
function issueAdminToken(db, userId) {
  const token = randomToken();
  db.adminTokens.push({ tokenHash: sha256(token), userId: userId || "", createdAt: new Date().toISOString() });
  return token;
}
function cleanupSession(db, req) {
  const token = sessionTokenOf(req);
  if (!token) return false;
  const h = sha256(token);
  const before = (db.sessions || []).length;
  db.sessions = (db.sessions || []).filter(s => s.tokenHash !== h);
  return db.sessions.length !== before;
}
function cleanTokens(db) {
  const now = Date.now();
  db.adminTokens = (db.adminTokens || []).filter(t => now - new Date(t.createdAt).getTime() < 7 * 24 * 60 * 60 * 1000);
  db.sessions = (db.sessions || []).filter(s => s.expiresAt && new Date(s.expiresAt).getTime() > now);
}

// ---------- Auth & Config ----------
app.post("/api/admin/login", (req, res) => {
  const db = loadDB();
  const { password } = req.body || {};
  const pwd = String(password == null ? "" : password);
  const phone = String((req.body || {}).phone || "").trim();
  let adminUser = null;
  if (phone) {
    const u = db.users.find(x => x.phone === phone);
    if (!u || u.role !== "admin" || !verifyPassword(pwd, db.settings.adminPassword)) {
      return res.status(403).json({ error: "手机号或密码错误" });
    }
    adminUser = u;
  } else if (!verifyPassword(pwd, db.settings.adminPassword)) {
    return res.status(403).json({ error: "密码错误" });
  } else {
    adminUser = db.users.find(u => u.id === "u1" && u.role === "admin") || db.users.find(u => u.role === "admin") || null;
  }
  if (!adminUser) return res.status(403).json({ error: "未找到可用的管理员账号" });
  cleanTokens(db);
  const token = issueAdminToken(db, adminUser.id);
  saveDB(db);
  res.json({ token, user: { id: adminUser.id, name: adminUser.name } });
});

// 组织成员登录（手机号 + 统一密码）；管理员账号必须使用管理员密码，避免共享成员密码提权
app.post("/api/user/login", (req, res) => {
  const db = loadDB();
  const phone = String((req.body || {}).phone || "").trim();
  const password = String((req.body || {}).password || "");
  if (!/^1\d{10}$/.test(phone)) return res.status(400).json({ error: "请输入正确的手机号" });
  const u = db.users.find(x => x.phone === phone);
  if (!u) return res.status(404).json({ error: "该手机号尚未注册，请先用邀请码加入企业" });
  const stored = u.role === "admin" ? db.settings.adminPassword : (db.settings.memberPassword || db.settings.adminPassword);
  if (!verifyPassword(password, stored)) return res.status(403).json({ error: "密码错误" });
  cleanTokens(db);
  const token = issueSession(db, u.id);
  saveDB(db);
  res.json({
    token,
    user: {
      id: u.id, name: u.name, role: u.role, department: u.department,
      avatarColor: u.avatarColor, phone: maskPhone(u.phone), email: u.email
    }
  });
});

app.post("/api/auth/logout", (req, res) => {
  const db = loadDB();
  if (cleanupSession(db, req)) saveDB(db);
  res.json({ ok: true });
});

app.post("/api/admin/logout", requireAdmin, (req, res) => {
  const db = loadDB();
  const h = sha256(req.headers["x-admin-token"]);
  db.adminTokens = (db.adminTokens || []).filter(t => t.tokenHash !== h);
  saveDB(db);
  res.json({ ok: true });
});

app.get("/api/admin/check", requireAdmin, (req, res) => res.json({ ok: true }));

app.get("/api/admin/me", requireAdmin, (req, res) => {
  const db = loadDB();
  const u = req.adminActor || adminActor(req, db);
  if (!u) return res.status(404).json({ error: "未找到管理员账号" });
  res.json({
    id: u.id, name: u.name, role: u.role, department: u.department || "",
    phone: u.phone || "", email: u.email || "", avatarColor: u.avatarColor || ""
  });
});

app.post("/api/admin/password", requireAdmin, (req, res) => {
  const db = loadDB();
  const { oldPassword, newPassword, target } = req.body || {};
  const pwd = String(newPassword == null ? "" : newPassword);
  if (pwd.length < 8 || !/[A-Za-z]/.test(pwd) || !/\d/.test(pwd)) {
    return res.status(400).json({ error: "新密码至少 8 位，且需同时包含字母和数字" });
  }
  // 员工统一登录密码与管理员登录密码相互独立，避免改管理密码把全体成员锁在门外
  if (target === "member") {
    db.settings.memberPassword = hashPassword(pwd);
    removeFileQuietly(INITIAL_MEMBER_FILE);
    saveDB(db);
    return res.json({ ok: true, target: "member" });
  }
  if (!oldPassword || !verifyPassword(String(oldPassword), db.settings.adminPassword)) {
    return res.status(403).json({ error: "原密码不正确" });
  }
  db.settings.adminPassword = hashPassword(pwd);
  // 改密后吊销其他终端的管理员登录，仅保留当前会话
  const curHash = sha256(req.headers["x-admin-token"]);
  db.adminTokens = (db.adminTokens || []).filter(t => t.tokenHash === curHash);
  removeFileQuietly(INITIAL_ADMIN_FILE);
  saveDB(db);
  res.json({ ok: true, target: "admin" });
});

app.get("/api/config", (req, res) => {
  const db = loadDB();
  const s = db.settings;
  const viaSession = sessionActor(req, db);
  const viaAdmin = adminActor(req, db);
  const viewer = viaSession || viaAdmin;
  res.json({
    authVia: viaSession ? "session" : (viaAdmin ? "admin" : ""),
    adminAuthed: !!viaAdmin,
    site: { name: s.siteName || "在线会议室预定系统", logo: s.siteLogo || "" },
    org: {
      name: s.orgName, plan: s.plan, planExpire: s.planExpire,
      // 邀请码仅对已登录成员/管理员返回，避免匿名访问即可拿到邀请码自助注册
      inviteCode: viewer ? s.inviteCode : "",
      maxRooms: s.maxRooms, contactEmail: s.contactEmail, emailReminder: s.emailReminder,
      notice: s.notice, requireApproval: s.requireApproval, approvalMode: s.approvalMode,
      approver1: s.approver1, approver2: s.approver2, approvalEmail: s.approvalEmail,
      bookDaysAhead: s.bookDaysAhead, timeStart: s.timeStart, timeEnd: s.timeEnd,
      slotMinutes: s.slotMinutes, showAllTopics: s.showAllTopics,
      preLockMinutes: s.preLockMinutes, enableFeedback: s.enableFeedback,
      guestBooking: !!s.guestBooking,
      reminderMinutes: Math.max(1, Math.min(240, Number(s.smtp && s.smtp.reminderMinutes) || 15)),
      mailConfigured: smtpPublic(s.smtp).configured,
      maxCarousel: MAX_CAROUSEL, enterprise: true
    },
    facilities: FACILITIES,
    departments: db.departments,
    currentUser: viewer,
    users: db.users.map(u => ({
      id: u.id, name: u.name, role: u.role, department: u.department,
      avatarColor: u.avatarColor, phone: maskPhone(u.phone), email: u.email, emailReminder: u.emailReminder !== false
    })),
    carousel: db.carousel.filter(c => c.active).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
  });
});

function safeSettings(s) {
  const { adminPassword, memberPassword, smtp, ...rest } = s;
  return Object.assign({}, rest, { smtp: smtpPublic(smtp) });
}

app.get("/api/settings", requireAdmin, (req, res) => {
  const db = loadDB();
  res.json(safeSettings(db.settings));
});

app.put("/api/settings", requireAdmin, (req, res) => {
  const db = loadDB();
  const body = req.body || {};
  if (body.siteName !== undefined) {
    const sn = String(body.siteName).trim();
    if (!sn) return res.status(400).json({ error: "网站名称不能为空" });
    if (sn.length > 24) return res.status(400).json({ error: "网站名称不能超过 24 个字" });
    db.settings.siteName = sn;
  }
  const allowed = ["orgName", "inviteCode", "bookDaysAhead", "timeStart", "timeEnd", "slotMinutes", "requireApproval", "approvalMode", "approver1", "approver2", "approvalEmail", "emailReminder", "contactEmail", "notice", "showAllTopics", "preLockMinutes", "enableFeedback", "guestBooking"];
  allowed.forEach(k => { if (body[k] !== undefined) db.settings[k] = body[k]; });
  if (body.approvalMode !== undefined) {
    db.settings.approvalMode = ["none", "one", "two"].includes(body.approvalMode) ? body.approvalMode : "none";
  } else if (body.requireApproval !== undefined) {
    db.settings.approvalMode = body.requireApproval ? (db.settings.approvalMode && db.settings.approvalMode !== "none" ? db.settings.approvalMode : "one") : "none";
  }
  if (body.guestBooking !== undefined) db.settings.guestBooking = body.guestBooking === true || body.guestBooking === "true" || body.guestBooking === "on" || body.guestBooking === 1;
  if (!["none", "one", "two"].includes(db.settings.approvalMode)) db.settings.approvalMode = "none";
  db.settings.requireApproval = db.settings.approvalMode !== "none";
  // 会员已解锁：套餐锁定为企业版，额度不限
  db.settings.plan = PLAN_NAME;
  db.settings.planExpire = "长期有效";
  db.settings.maxRooms = 999;
  db.settings.bookDaysAhead = Math.max(1, Math.min(365, parseInt(db.settings.bookDaysAhead) || 30));
  db.settings.slotMinutes = [15, 30, 60].includes(Number(db.settings.slotMinutes)) ? Number(db.settings.slotMinutes) : 30;
  db.settings.preLockMinutes = Math.max(0, Math.min(240, parseInt(db.settings.preLockMinutes) || 0));
  saveDB(db);
  res.json(safeSettings(db.settings));
});

// ---------- 邮件推送设置（SMTP） ----------
app.get("/api/settings/smtp", requireAdmin, (req, res) => {
  const db = loadDB();
  res.json({ smtp: smtpPublic(db.settings.smtp), logs: (db.mailLog || []).slice(-12).reverse() });
});
app.put("/api/settings/smtp", requireAdmin, (req, res) => {
  const db = loadDB();
  const body = req.body || {};
  const cur = Object.assign(defaultSmtp(), db.settings.smtp || {});
  const host = String(body.host !== undefined ? body.host : cur.host).trim();
  const port = parseInt(body.port !== undefined ? body.port : cur.port);
  if (host && !/^[a-zA-Z0-9.\-_]+$/.test(host)) return res.status(400).json({ error: "SMTP 服务器地址格式不正确" });
  if (!Number.isInteger(port) || port < 1 || port > 65535) return res.status(400).json({ error: "端口需在 1 - 65535 之间" });
  const user = String(body.user !== undefined ? body.user : cur.user).trim();
  const fromEmail = String(body.fromEmail !== undefined ? body.fromEmail : cur.fromEmail).trim();
  if (fromEmail && !EMAIL_RE.test(fromEmail)) return res.status(400).json({ error: "发件邮箱格式不正确" });
  if (user && !EMAIL_RE.test(user)) return res.status(400).json({ error: "SMTP 账号需为邮箱地址" });
  const next = {
    host, port, secure: body.secure !== undefined ? (body.secure === true || body.secure === "true" || body.secure === "on" || body.secure === 1) : cur.secure !== false,
    user, pass: cur.pass,
    fromName: String(body.fromName !== undefined ? body.fromName : cur.fromName).trim(),
    fromEmail,
    reminderMinutes: Math.max(1, Math.min(240, parseInt(body.reminderMinutes !== undefined ? body.reminderMinutes : cur.reminderMinutes) || 15))
  };
  const pass = body.pass !== undefined ? String(body.pass) : "";
  if (body.clearPass === true || body.clearPass === "true") next.pass = "";
  else if (pass !== "") next.pass = pass;
  db.settings.smtp = next;
  saveDB(db);
  res.json({ smtp: smtpPublic(db.settings.smtp) });
});
app.post("/api/settings/smtp/test", requireAdmin, async (req, res) => {
  const db = loadDB();
  const m = db.settings.smtp || {};
  if (!smtpPublic(m).configured) return res.status(400).json({ error: "请先填写并保存完整的 SMTP 配置（服务器、账号、授权码、发件邮箱）" });
  const to = String((req.body && req.body.to) || "").trim() || m.fromEmail || m.user;
  if (!EMAIL_RE.test(to)) return res.status(400).json({ error: "请填写有效的收件邮箱" });
  const s = db.settings;
  const r = await sendMail({
    to, type: "test",
    subject: "【" + (s.siteName || "会议室预定") + "】SMTP 测试邮件",
    text: "这是一封来自 " + (s.siteName || "会议室预定系统") + " 的测试邮件。\n如您收到本邮件，说明后台 SMTP 邮件推送配置成功。",
    html: mailHtml(db, "SMTP 测试邮件", "这是一封测试邮件。如您收到本邮件，说明后台 SMTP 邮件推送配置成功。", [["发件邮箱", m.fromEmail || m.user], ["SMTP 服务器", m.host + ":" + m.port + (m.secure !== false ? "（SSL/TLS）" : "（STARTTLS/明文）")], ["发送时间", new Date().toLocaleString("zh-CN", { hour12: false })]], "邮件系统会在预约成功、审批、取消及会议开始前自动发送通知。")
  });
  if (!r.ok) return res.status(502).json({ error: "发送失败：" + (r.error || "未知错误") });
  res.json({ ok: true, to });
});

// ---------- 站点 Logo ----------
app.post("/api/settings/logo", requireAdmin, (req, res) => {
  logoUpload.single("logo")(req, res, err => {
    if (err) return res.status(400).json({ error: "Logo 上传失败：请选择 2MB 以内的 JPG / PNG / GIF / WEBP 图片" });
    if (!req.file) return res.status(400).json({ error: "请选择 Logo 图片（JPG / PNG / GIF / WEBP，最大 2MB）" });
    const db = loadDB();
    removeLogoFile(db.settings.siteLogo);
    db.settings.siteLogo = "/uploads/" + req.file.filename;
    saveDB(db);
    res.json({ siteLogo: db.settings.siteLogo, site: { name: db.settings.siteName || "在线会议室预定系统", logo: db.settings.siteLogo } });
  });
});

app.delete("/api/settings/logo", requireAdmin, (req, res) => {
  const db = loadDB();
  removeLogoFile(db.settings.siteLogo);
  db.settings.siteLogo = "";
  saveDB(db);
  res.json({ siteLogo: "", site: { name: db.settings.siteName || "在线会议室预定系统", logo: "" } });
});

// ---------- Stats ----------
app.get("/api/stats", (req, res) => {
  const db = loadDB();
  const s = db.settings;
  const today = fmtDate(new Date());
  const valid = db.bookings.filter(b => isActiveBooking(b, s));
  const totalHours = valid.reduce((sum, b) => sum + durationHours(b.start, b.end), 0);
  const enriched = db.bookings.map(b => enrichBooking(b, s, hasAdmin(req) || isStaff(currentUser(req)), currentUser(req)));
  const todayBookings = enriched.filter(b => b.date === today);
  res.json({
    employeeCount: db.users.length,
    roomCount: db.rooms.length,
    totalHours: Math.round(totalHours * 10) / 10,
    todayCount: todayBookings.length,
    statusCounts: {
      all: enriched.length,
      pending: enriched.filter(b => b.status === "pending").length,
      upcoming: enriched.filter(b => b.status === "upcoming").length,
      ongoing: enriched.filter(b => b.status === "ongoing").length,
      ended: enriched.filter(b => b.status === "ended").length,
      cancelled: enriched.filter(b => b.status === "cancelled").length,
      expired: enriched.filter(b => b.status === "expired").length
    },
    todayBookings,
    todoCount: enriched.filter(b => b.status === "pending").length,
    trend7: Array.from({ length: 7 }, (_, i) => {
      const d = addDays(today, i - 6);
      return { date: d, count: enriched.filter(b => b.date === d && b.status !== "cancelled" && b.status !== "expired").length };
    }),
    roomUsage: db.rooms.map(r => ({
      id: r.id, name: r.name,
      todayCount: todayBookings.filter(b => b.roomId === r.id).length,
      totalHours: Math.round(valid.filter(b => b.roomId === r.id).reduce((sum, b) => sum + durationHours(b.start, b.end), 0) * 10) / 10
    }))
  });
});

// ---------- Schedule (week grid) ----------
app.get("/api/schedule", (req, res) => {
  const db = loadDB();
  const s = db.settings;
  const start = /^\d{4}-\d{2}-\d{2}$/.test(req.query.start || "") ? req.query.start : fmtDate(new Date());
  const days = Math.max(1, Math.min(14, parseInt(req.query.days) || 7));
  const end = addDays(start, days - 1);
  const roomId = req.query.roomId || "";
  const inRange = x => x.date >= start && x.date <= end && (!roomId || x.roomId === roomId);
  const lockInRange = x => (x.daily || inRange(x)) && (!roomId || x.roomId === roomId);
  res.json({
    start, end, days,
    timeStart: s.timeStart, timeEnd: s.timeEnd, slotMinutes: s.slotMinutes,
    rooms: db.rooms.map(publicRoom),
    bookings: db.bookings.filter(b => inRange(b) && isActiveBooking(b, s)).map(b => enrichBooking(b, s, hasAdmin(req) || isStaff(currentUser(req)), currentUser(req))),
    locks: db.locks.filter(lockInRange)
  });
});

// ---------- Locked slots ----------
app.get("/api/locks", (req, res) => {
  const db = loadDB();
  let list = db.locks.slice();
  if (req.query.roomId) list = list.filter(x => x.roomId === req.query.roomId);
  if (req.query.from) list = list.filter(x => x.daily || x.date >= req.query.from);
  if (req.query.to) list = list.filter(x => x.daily || x.date <= req.query.to);
  res.json(list.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)));
});

app.post("/api/locks", requireAdmin, (req, res) => {
  const db = loadDB();
  const { roomId, date, start, end, reason, daily } = req.body || {};
  const room = db.rooms.find(r => r.id === roomId);
  if (!room || (!daily && !date) || !start || !end || timeToMin(end) <= timeToMin(start)) {
    return res.status(400).json({ error: "请填写有效的会议室、日期与时段" });
  }
  const lock = {
    id: uid("l"), roomId, roomName: room.name, date: daily ? "" : date, daily: !!daily, start, end,
    reason: reason || "管理员锁定时段", createdAt: new Date().toISOString()
  };
  db.locks.push(lock);
  saveDB(db);
  res.json(lock);
});

app.delete("/api/locks/:id", requireAdmin, (req, res) => {
  const db = loadDB();
  db.locks = db.locks.filter(l => l.id !== req.params.id);
  saveDB(db);
  res.json({ ok: true });
});

// ---------- Users / Employees ----------
app.get("/api/users", requireAdmin, (req, res) => {
  const db = loadDB();
  res.json(db.users.map(u => Object.assign({}, u, { phone: maskPhone(u.phone) })));
});

app.post("/api/users/join", (req, res) => {
  const db = loadDB();
  const { inviteCode, name, phone, department } = req.body || {};
  if (!String(inviteCode || "").trim() || String(inviteCode).trim().toLowerCase() !== String(db.settings.inviteCode).trim().toLowerCase()) {
    return res.status(400).json({ error: "员工邀请码无效，请向管理员确认" });
  }
  const nm = String(name || "").trim();
  if (!nm) return res.status(400).json({ error: "请填写姓名" });
  const ph = String(phone || "").trim();
  if (!/^1\d{10}$/.test(ph)) return res.status(400).json({ error: "请输入正确的 11 位手机号" });
  if (db.users.some(x => x.phone === ph)) return res.status(400).json({ error: "该手机号已加入组织，请直接登录" });
  const colors = ["#4F6EF7", "#00A896", "#F59E0B", "#EC4899", "#8B5CF6"];
  const u = {
    id: uid("u"), name: nm, phone: ph,
    email: "", emailReminder: true, role: "member", department: String(department || "").trim() || "未分组",
    avatarColor: colors[db.users.length % colors.length], createdAt: new Date().toISOString()
  };
  db.users.push(u);
  cleanTokens(db);
  const token = issueSession(db, u.id);
  saveDB(db);
  res.json({ id: u.id, name: u.name, role: u.role, department: u.department, avatarColor: u.avatarColor, phone: maskPhone(u.phone), token });
});

app.post("/api/users", requireAdmin, (req, res) => {
  const db = loadDB();
  const { name, phone, role, department, email } = req.body || {};
  if (!name) return res.status(400).json({ error: "请填写姓名" });
  const colors = ["#4F6EF7", "#00A896", "#F59E0B", "#EC4899", "#8B5CF6"];
  const u = {
    id: uid("u"), name: String(name).trim(), phone: String(phone || "").trim(),
    email: String(email || "").trim(), emailReminder: true, role: role === "admin" ? "admin" : "member",
    department: department || "未分组",
    avatarColor: colors[db.users.length % colors.length], createdAt: new Date().toISOString()
  };
  db.users.push(u);
  saveDB(db);
  res.json(Object.assign({}, u, { phone: maskPhone(u.phone) }));
});

// 成员自助修改个人资料（必须携带服务端签发的有效会话令牌）
app.put("/api/users/me", (req, res) => {
  const db = loadDB();
  const actor = sessionActor(req, db) || adminActor(req, db);
  const u = actor && db.users.find(x => x.id === actor.id);
  if (!u) return res.status(401).json({ error: "请先登录" });
  const { name, phone, department, email } = req.body || {};
  if (name !== undefined) {
    const nm = String(name).trim();
    if (!nm) return res.status(400).json({ error: "请填写姓名" });
    u.name = nm;
  }
  if (department !== undefined) u.department = String(department).trim() || "未分组";
  if (email !== undefined) {
    const em = String(email).trim();
    if (em && !EMAIL_RE.test(em)) return res.status(400).json({ error: "请输入正确的邮箱地址" });
    u.email = em;
  }
  if ((req.body || {}).emailReminder !== undefined) {
    const v = req.body.emailReminder;
    u.emailReminder = v === true || v === "true" || v === "on" || v === 1;
  } else if (u.emailReminder === undefined) u.emailReminder = true;
  if (phone !== undefined) {
    const ph = String(phone).trim();
    if (ph && !isMaskedPhone(ph, u.phone) && ph !== u.phone) {
      if (!/^1\d{10}$/.test(ph)) return res.status(400).json({ error: "请输入正确的 11 位手机号" });
      if (db.users.some(x => x.id !== u.id && x.phone === ph)) return res.status(400).json({ error: "该手机号已被其他成员使用" });
      u.phone = ph;
    }
  }
  saveDB(db);
  res.json({ id: u.id, name: u.name, role: u.role, department: u.department, avatarColor: u.avatarColor, phone: maskPhone(u.phone), email: u.email, emailReminder: u.emailReminder !== false });
});

app.put("/api/users/:id", requireAdmin, (req, res) => {
  const db = loadDB();
  const u = db.users.find(x => x.id === req.params.id);
  if (!u) return res.status(404).json({ error: "员工不存在" });
  const body = req.body || {};
  if (body.name !== undefined) {
    const nm = String(body.name).trim();
    if (!nm) return res.status(400).json({ error: "请填写姓名" });
    u.name = nm;
  }
  if (body.phone !== undefined) {
    const ph = String(body.phone || "").trim();
    // 空值或前端回填的脱敏手机号（如 138****8001）一律视为「不修改」，不覆盖真实号码
    if (ph && !isMaskedPhone(ph, u.phone)) {
      if (!/^1\d{10}$/.test(ph)) return res.status(400).json({ error: "请输入正确的 11 位手机号" });
      if (db.users.some(x => x.id !== u.id && x.phone === ph)) return res.status(400).json({ error: "该手机号已被其他成员使用" });
      u.phone = ph;
    }
  }
  if (body.email !== undefined) {
    const em = String(body.email || "").trim();
    if (em && !EMAIL_RE.test(em)) return res.status(400).json({ error: "请输入正确的邮箱地址" });
    u.email = em;
  }
  if (body.role !== undefined) {
    const role = body.role === "admin" ? "admin" : "member";
    if (u.role === "admin" && role !== "admin" && db.users.filter(x => x.role === "admin").length <= 1) {
      return res.status(400).json({ error: "至少需要保留一名管理员" });
    }
    u.role = role;
    if (role !== "admin") db.adminTokens = (db.adminTokens || []).filter(t => t.userId !== u.id);
  }
  if (body.department !== undefined) u.department = String(body.department || "").trim() || "未分组";
  if (body.avatarColor !== undefined) u.avatarColor = body.avatarColor;
  saveDB(db);
  res.json(Object.assign({}, u, { phone: maskPhone(u.phone) }));
});

app.delete("/api/users/:id", requireAdmin, (req, res) => {
  const db = loadDB();
  if (req.params.id === "u1") return res.status(400).json({ error: "不能删除默认管理员" });
  const idx = db.users.findIndex(x => x.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "员工不存在" });
  db.users.splice(idx, 1);
  db.sessions = (db.sessions || []).filter(s => s.userId !== req.params.id);
  db.adminTokens = (db.adminTokens || []).filter(t => t.userId !== req.params.id);
  saveDB(db);
  res.json({ ok: true });
});

// ---------- Rooms ----------
function publicRoom(r) {
  return {
    id: r.id, name: r.name, capacity: r.capacity, location: r.location,
    description: r.description, equipment: r.equipment || [],
    equipmentText: (r.equipment || []).join("·"),
    cover: r.cover, status: r.status, sortOrder: r.sortOrder, createdAt: r.createdAt
  };
}

app.get("/api/rooms", (req, res) => {
  const db = loadDB();
  const rooms = db.rooms.slice().sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)).map(publicRoom);
  res.json(rooms);
});

app.post("/api/rooms", requireAdmin, (req, res) => {
  const db = loadDB();
  const { name, capacity, location, description, equipment, cover } = req.body || {};
  if (!name || !capacity) return res.status(400).json({ error: "名称和容量必填" });
  const equip = Array.isArray(equipment) ? equipment.filter(x => FACILITIES.includes(x))
    : String(equipment || "").split(/[·,，、\s]+/).filter(x => FACILITIES.includes(x));
  const room = {
    id: uid("r"), name: String(name).trim(), capacity: parseInt(capacity),
    location: location || db.settings.orgName, description: description || "",
    equipment: equip, equipmentText: equip.join("·"), cover: cover || null,
    status: "active", sortOrder: db.rooms.length, createdAt: new Date().toISOString()
  };
  db.rooms.push(room);
  saveDB(db);
  res.json(publicRoom(room));
});

app.put("/api/rooms/:id", requireAdmin, (req, res) => {
  const db = loadDB();
  const room = db.rooms.find(r => r.id === req.params.id);
  if (!room) return res.status(404).json({ error: "会议室不存在" });
  const { name, capacity, location, description, equipment, status, sortOrder } = req.body || {};
  if (name !== undefined) room.name = String(name).trim();
  if (capacity !== undefined) room.capacity = parseInt(capacity);
  if (location !== undefined) room.location = location;
  if (description !== undefined) room.description = description;
  if (equipment !== undefined) {
    room.equipment = Array.isArray(equipment) ? equipment.filter(x => FACILITIES.includes(x))
      : String(equipment).split(/[·,，、\s]+/).filter(x => FACILITIES.includes(x));
    room.equipmentText = room.equipment.join("·");
  }
  if (status !== undefined) room.status = status;
  if (sortOrder !== undefined) room.sortOrder = parseInt(sortOrder);
  saveDB(db);
  res.json(publicRoom(room));
});

app.delete("/api/rooms/:id", requireAdmin, (req, res) => {
  const db = loadDB();
  const idx = db.rooms.findIndex(r => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "会议室不存在" });
  const room = db.rooms[idx];
  if (room.cover) {
    const p = path.join(UPLOADS_DIR, room.cover);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }
  db.bookings = db.bookings.filter(b => b.roomId !== req.params.id);
  db.rooms.splice(idx, 1);
  saveDB(db);
  res.json({ ok: true });
});

app.post("/api/rooms/:id/cover", requireAdmin, upload.single("cover"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "请选择图片" });
  const db = loadDB();
  const room = db.rooms.find(r => r.id === req.params.id);
  if (!room) return res.status(404).json({ error: "会议室不存在" });
  if (room.cover) {
    const old = path.join(UPLOADS_DIR, room.cover);
    if (fs.existsSync(old)) fs.unlinkSync(old);
  }
  room.cover = req.file.filename;
  saveDB(db);
  res.json({ cover: room.cover });
});

app.get("/api/rooms/:id/qrcode", async (req, res) => {
  try {
    const db = loadDB();
    const room = db.rooms.find(r => r.id === req.params.id);
    if (!room) return res.status(404).json({ error: "会议室不存在" });
    const url = req.protocol + "://" + req.get("host") + "/?room=" + encodeURIComponent(room.id);
    const dataUrl = await QRCode.toDataURL(url, {
      width: 360, margin: 1,
      color: { dark: "#0F2345", light: "#FFFFFF" },
      errorCorrectionLevel: "M"
    });
    res.json({ dataUrl, url, room: publicRoom(room) });
  } catch (e) { res.status(500).json({ error: "二维码生成失败" }); }
});

app.get("/api/qrcode", async (req, res) => {
  try {
    const text = String(req.query.text || req.protocol + "://" + req.get("host"));
    const dataUrl = await QRCode.toDataURL(text, { width: 260, margin: 1, color: { dark: "#0F2345", light: "#FFFFFF" } });
    res.json({ dataUrl, text });
  } catch (e) { res.status(500).json({ error: "二维码生成失败" }); }
});

app.get("/api/bookings/:id/qrcode", async (req, res) => {
  try {
    const db = loadDB();
    const b = db.bookings.find(x => x.id === req.params.id);
    if (!b) return res.status(404).json({ error: "预定不存在" });
    const url = req.protocol + "://" + req.get("host") + "/?booking=" + encodeURIComponent(b.id);
    const dataUrl = await QRCode.toDataURL(url, {
      width: 420, margin: 0,
      color: { dark: "#1F4A42", light: "#FFFFFF" },
      errorCorrectionLevel: "M"
    });
    res.json({ dataUrl, url });
  } catch (e) { res.status(500).json({ error: "二维码生成失败" }); }
});

// ---------- Bookings ----------
function filterBookings(db, query, user, isAdmin) {
  const s = db.settings;
  let list = db.bookings.slice();
  if (query.date) list = list.filter(b => b.date === query.date);
  if (query.from) list = list.filter(b => b.date >= query.from);
  if (query.to) list = list.filter(b => b.date <= query.to);
  if (query.roomId) list = list.filter(b => b.roomId === query.roomId);
  if (query.booker) list = list.filter(b => b.booker.includes(query.booker));
  if (query.keyword) {
    const kw = String(query.keyword).toLowerCase();
    list = list.filter(b => [b.title, b.booker, b.phone, b.roomName, b.note].some(v => String(v || "").toLowerCase().includes(kw)));
  }
  if (query.status) list = list.filter(b => bookingStatus(b, s) === query.status);
  if (query.mine === "1" && user) list = list.filter(b => b.bookerId === user.id);
  list.sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
  return list.map(b => enrichBooking(b, s, isAdmin, user));
}

app.get("/api/bookings", (req, res) => {
  const db = loadDB();
  const user = currentUser(req);
  const admin = hasAdmin(req) || isStaff(user);
  if (!user && !admin && !db.settings.guestBooking) return res.json([]);
  res.json(filterBookings(db, req.query, user, admin));
});

// 预定记录导出（含预定人联系电话）仅限管理员
app.get("/api/bookings/export", requireAdmin, (req, res) => {
  const db = loadDB();
  const rows = filterBookings(db, req.query, null, true);
  const header = ["会议室", "会议主题", "预定人", "联系电话", "日期", "星期", "开始时间", "结束时间", "时长(小时)", "状态", "备注"];
  const lines = [header.join(",")].concat(rows.map(b => [
    b.roomName, b.title, b.booker, b.phone, b.date, b.weekday, b.start, b.end,
    b.durationHours, b.statusLabel, b.note
  ].map(v => '"' + escHtml(v).replace(/"/g, '""') + '"').join(",")));
  const isXls = req.query.format === "xls";
  res.setHeader("Content-Type", isXls ? "application/vnd.ms-excel; charset=utf-8" : "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="bookings-' + fmtDate(new Date()) + (isXls ? ".xls" : ".csv") + '"');
  if (isXls) {
    res.send('<html><head><meta charset="utf-8"></head><body><table border="1"><tr>' +
      header.map(x => "<th>" + escHtml(x) + "</th>").join("") + "</tr>" +
      rows.map(b => "<tr>" + [b.roomName, b.title, b.booker, b.phone, b.date, b.weekday, b.start, b.end, b.durationHours, b.statusLabel, b.note]
        .map(v => "<td>" + escHtml(v) + "</td>").join("") + "</tr>").join("") +
      "</table></body></html>");
  } else {
    res.send("\ufeff" + lines.join("\r\n"));
  }
});

app.post("/api/bookings", (req, res) => {
  const db = loadDB();
  const s = db.settings;
  const user = currentUser(req);
  const guest = !user;
  const body = req.body || {};
  if (guest && !s.guestBooking) return res.status(403).json({ error: "请先登录后再预约会议室" });
  // 登录用户由服务端确定预定人与联系电话，忽略前端传入值，防止冒名下单/掩码手机号入库；管理员代订可保留所填预定人
  const actorIsAdmin = !guest && (hasAdmin(req) || isStaff(user));
  const clientBooker = String(body.booker || "").trim();
  const booker = guest ? clientBooker : (actorIsAdmin && clientBooker ? clientBooker : String(user.name || "").trim());
  const clientPhone = String(body.phone || "").trim();
  const phone = guest ? clientPhone : (actorIsAdmin && clientPhone && !isMaskedPhone(clientPhone, user.phone) ? clientPhone : String(user.phone || ""));
  let { date, roomId, title, note, repeatWeeks, repeatMode, repeatCount } = body;
  let start = body.start, end = body.end;
  const slots = body.slots;

  if (!date || !roomId || !title || !booker) return res.status(400).json({ error: "会议室、日期、会议主题和" + (guest ? "姓名" : "预定人") + "必填" });
  if (guest) {
    if (!booker) return res.status(400).json({ error: "请填写姓名" });
    if (!/^1\d{10}$/.test(phone)) return res.status(400).json({ error: "请填写正确的 11 位手机号" });
  }
  if (!isValidDateStr(date)) return res.status(400).json({ error: "日期格式不正确" });
  const room = db.rooms.find(r => r.id === roomId);
  if (!room) return res.status(404).json({ error: "会议室不存在" });

  if ((!start || !end) && Array.isArray(slots) && slots.length) {
    const sorted = slots.map(String).filter(x => /^\d{2}:\d{2}-\d{2}:\d{2}$/.test(x)).sort();
    if (sorted.length) { start = sorted[0].split("-")[0]; end = sorted[sorted.length - 1].split("-")[1]; }
  }
  const timeErr = validateBookingTime(s, start, end);
  if (timeErr) return res.status(400).json({ error: timeErr });
  const step = Number(s.slotMinutes) || 30;
  const attErr = validateAttendees(body.attendees, room);
  if (attErr) return res.status(400).json({ error: attErr });
  const attendeesVal = parseAttendees(body.attendees);

  const today = fmtDate(new Date());
  const maxDate = addDays(today, Number(s.bookDaysAhead) - 1);
  if (date < today) return res.status(400).json({ error: "不能预定过去的日期" });

  // 企业版周期预定：按天或按周重复，最多 60 次（兼容旧版 repeatWeeks 连续 N 周）
  const stepDays = repeatMode === "day" ? 1 : 7;
  const weeks = guest ? 1 : Math.max(1, Math.min(60, parseInt(repeatCount) || parseInt(repeatWeeks) || 1));
  const approvalMode = s.approvalMode || (s.requireApproval ? "one" : "none");
  const needApproval = approvalMode !== "none";
  const seriesId = weeks > 1 ? uid("s") : "";
  const allNew = [], created = [], errors = [];
  for (let w = 0; w < weeks; w++) {
    const weekDate = addDays(date, w * stepDays);
    if (weekDate > maxDate) { errors.push({ week: w + 1, date: weekDate, reason: "超出可预约天数" }); continue; }
    const conflict = bookingConflict(db, { id: "", date: weekDate, roomId, start, end });
    const preLockUntil = weekDate === today ? nowMin() + (Number(s.preLockMinutes) || 0) : nowMin();
    if (weekDate === today && timeToMin(start) < preLockUntil && Number(s.preLockMinutes) > 0) {
      errors.push({ week: w + 1, date: weekDate, reason: "会议开始前 " + s.preLockMinutes + " 分钟已锁定" });
      continue;
    }
    const lockConflictItem = lockConflict(db, roomId, weekDate, start, end);
    if (conflict || lockConflictItem) {
      errors.push({ week: w + 1, date: weekDate, conflicts: conflict
        ? [{ start: conflict.start, end: conflict.end, booker: conflict.booker }]
        : [{ start: lockConflictItem.start, end: lockConflictItem.end, booker: "锁定时段" }] });
      continue;
    }
    const b = {
      id: uid("b"), seriesId, repeatMode: weeks > 1 ? (repeatMode === "day" ? "day" : "week") : "none",
      repeatIndex: w + 1, repeatTotal: weeks,
      date: weekDate, roomId, roomName: room.name,
      start, end, slots: generateSlots(start, end, step),
      title: String(title).trim(), booker, bookerId: user ? user.id : "",
      guest: guest, phone,
      attendees: attendeesVal,
      note: String(note || "").trim(),
      status: needApproval ? "pending" : "confirmed",
      approver1: needApproval ? (s.approver1 || "") : "",
      approver2: needApproval && approvalMode === "two" ? (s.approver2 || "") : "",
      approvalStep: needApproval ? 1 : 0,
      rejectReason: "",
      createdAt: new Date().toISOString()
    };
    db.bookings.push(b);
    created.push(b);
    allNew.push(enrichBooking(b, s, true, user));
  }
  if (allNew.length === 0) {
    return res.status(409).json({ error: "所选时段已被预约或超出可预约范围", errors });
  }
  saveDB(db);
  res.json({ booked: allNew, errors: errors.length ? errors : undefined, totalWeeks: weeks, repeatMode: stepDays === 1 ? "day" : "week" });
  setImmediate(() => notifyBookingsCreated(db, created));
});

app.put("/api/bookings/:id", (req, res) => {
  const db = loadDB();
  const s = db.settings;
  const b = db.bookings.find(x => x.id === req.params.id);
  if (!b) return res.status(404).json({ error: "预定不存在" });
  const actor = requestActor(req);
  const admin = hasAdmin(req) || isStaff(actor);
  if (!actor && !admin) return res.status(401).json({ error: "请先登录" });
  if (!admin && (!actor || b.bookerId !== actor.id)) return res.status(403).json({ error: "无权修改他人的预定" });
  const { title, note, phone, attendees, start, end, date } = req.body || {};
  const nDate = date !== undefined ? String(date) : b.date;
  const nStart = start !== undefined ? String(start) : b.start;
  const nEnd = end !== undefined ? String(end) : b.end;
  const slotChanged = nDate !== b.date || nStart !== b.start || nEnd !== b.end;
  // 改期与新建共用同一套校验：日期格式/过去日期/可约天数/开放时段/粒度/锁定时间/冲突/锁定时段
  if (slotChanged) {
    const err = validateBookingSlot(db, { roomId: b.roomId, date: nDate, start: nStart, end: nEnd, excludeId: b.id });
    if (err) return res.status(err.status).json({ error: err.error });
  }
  const attErr = validateAttendees(attendees, db.rooms.find(r => r.id === b.roomId));
  if (attErr) return res.status(400).json({ error: attErr });
  let nTitle;
  if (title !== undefined) {
    nTitle = String(title).trim();
    if (!nTitle) return res.status(400).json({ error: "会议主题不能为空" });
  }
  if (slotChanged) {
    b.date = nDate; b.start = nStart; b.end = nEnd;
    b.slots = generateSlots(b.start, b.end, Number(s.slotMinutes) || 30);
    b.remindedAt = "";
  }
  if (nTitle !== undefined) b.title = nTitle;
  if (note !== undefined) b.note = String(note).trim();
  if (phone !== undefined) {
    const ph = String(phone).trim();
    if (ph && !isMaskedPhone(ph, b.phone)) b.phone = ph;
  }
  if (attendees !== undefined) b.attendees = parseAttendees(attendees);
  saveDB(db);
  res.json(enrichBooking(b, s, true, actor));
});

function bookingConflict(db, b) {
  return db.bookings.find(x =>
    x.id !== b.id && x.date === b.date && x.roomId === b.roomId && isActiveBooking(x, db.settings) &&
    timeToMin(b.start) < timeToMin(x.end) && timeToMin(b.end) > timeToMin(x.start)
  );
}

function lockConflict(db, roomId, date, start, end) {
  return db.locks.find(l =>
    (l.daily || l.date === date) && l.roomId === roomId &&
    timeToMin(start) < timeToMin(l.end) && timeToMin(end) > timeToMin(l.start)
  );
}

// 审批一步：根据审核模式（一级/两级）推进或结束审批
function applyApproval(db, b, action, reason) {
  if (b.status !== "pending") return { ok: false, error: "仅待审核的预约可以审批" };
  if (bookingStatus(b, db.settings) === "expired") return { ok: false, error: "该预约已过期，无法审批" };
  if (action === "reject") {
    b.status = "cancelled";
    b.rejectReason = String(reason || "").trim() || "管理员拒绝";
    b.cancelledAt = new Date().toISOString();
    b.cancelledBy = "管理员审批拒绝";
    return { ok: true };
  }
  const conflict = bookingConflict(db, b);
  if (conflict) return { ok: false, error: "该时段已被其他预约占用，无法通过" };
  const mode = db.settings.approvalMode || (db.settings.requireApproval ? "one" : "none");
  const step = Number(b.approvalStep) || 1;
  if (mode === "two" && step < 2) {
    b.approvalStep = 2;
    b.firstApprovedAt = new Date().toISOString();
    return { ok: true, stage: "second" };
  }
  b.status = "confirmed";
  b.approvalStep = 0;
  b.approvedAt = new Date().toISOString();
  return { ok: true, stage: "done" };
}

app.post("/api/bookings/:id/approve", requireAdmin, (req, res) => {
  const db = loadDB();
  const b = db.bookings.find(x => x.id === req.params.id);
  if (!b) return res.status(404).json({ error: "预定不存在" });
  const action = req.body && req.body.action === "reject" ? "reject" : "approve";
  const result = applyApproval(db, b, action, req.body && req.body.reason);
  if (!result.ok) return res.status(409).json({ error: result.error });
  saveDB(db);
  res.json(Object.assign(enrichBooking(b, db.settings, true, currentUser(req)), { approvalStage: result.stage }));
  setImmediate(() => notifyApprovalResult(db, b, result));
});

app.post("/api/bookings/approve-batch", requireAdmin, (req, res) => {
  const db = loadDB();
  const ids = Array.isArray(req.body && req.body.ids) ? req.body.ids : [];
  const action = req.body && req.body.action === "reject" ? "reject" : "approve";
  const reason = (req.body && req.body.reason) || "";
  if (!ids.length) return res.status(400).json({ error: "请先选择待审核的预约" });
  const succeeded = [], failed = [];
  ids.forEach(id => {
    const b = db.bookings.find(x => x.id === id);
    if (!b || b.status !== "pending") { failed.push({ id, roomName: b ? b.roomName : "", title: b ? b.title : "", error: "仅待审核的预约可批量操作" }); return; }
    const r = applyApproval(db, b, action, reason);
    if (r.ok) succeeded.push({ id, stage: r.stage || "done" }); else failed.push({ id, roomName: b.roomName, title: b.title, error: r.error });
  });
  if (succeeded.length) {
    saveDB(db);
    succeeded.forEach(it => {
      const bb = db.bookings.find(x => x.id === it.id);
      if (bb) setImmediate(() => notifyApprovalResult(db, bb, { stage: it.stage }));
    });
  }
  res.json({ ok: true, succeeded: succeeded.length, failed, succeededItems: succeeded });
});

function cancelOne(b, reason, by, settings) {
  // 以实时状态为准（库中只存 confirmed/pending/cancelled，没有 ended/ongoing）
  const status = bookingStatus(b, settings || {});
  if (status !== "pending" && status !== "upcoming") return false;
  b.status = "cancelled";
  b.cancelledAt = new Date().toISOString();
  if (reason) b.cancelReason = String(reason).trim();
  if (by) b.cancelledBy = by;
  return true;
}

app.delete("/api/bookings/:id", (req, res) => {
  const db = loadDB();
  const b = db.bookings.find(x => x.id === req.params.id);
  if (!b) return res.status(404).json({ error: "预定不存在" });
  const actor = requestActor(req);
  const admin = hasAdmin(req) || isStaff(actor);
  if (!actor && !admin) return res.status(401).json({ error: "请先登录" });
  if (!admin && b.bookerId !== actor.id) return res.status(403).json({ error: "无权取消他人的预定" });
  if (!cancelOne(b, req.query.reason || (req.body && req.body.reason), "", db.settings)) {
    return res.status(409).json({ error: "该预约已结束、进行中或已取消，无法取消" });
  }
  saveDB(db);
  res.json({ ok: true });
  setImmediate(() => notifyCancelled(db, [b], admin ? "管理员" : (actor ? actor.name : "")));
});

app.post("/api/bookings/cancel-batch", (req, res) => {
  const db = loadDB();
  const actor = requestActor(req);
  const admin = hasAdmin(req) || isStaff(actor);
  if (!actor && !admin) return res.status(401).json({ error: "请先登录" });
  const ids = new Set((req.body && req.body.ids) || []);
  const reason = (req.body && req.body.reason) || "";
  if (!ids.size) return res.status(400).json({ error: "请指定要取消的预定" });
  const failed = [];
  const cancelled = [];
  let count = 0;
  ids.forEach(id => {
    const b = db.bookings.find(x => x.id === id);
    if (!b) { failed.push({ id, roomName: "", title: "", error: "预约不存在" }); return; }
    // 普通成员只能批量取消自己的预约；管理员可取消全部
    if (!admin && b.bookerId !== actor.id) { failed.push({ id, roomName: b.roomName, title: b.title, error: "无权取消他人的预定" }); return; }
    if (!cancelOne(b, reason, admin ? "管理员取消" : (actor.name + "取消"), db.settings)) { failed.push({ id, roomName: b.roomName, title: b.title, error: "该预约当前不可取消" }); return; }
    count++;
    cancelled.push(b);
  });
  if (count) saveDB(db);
  res.json({ ok: true, cancelled: count, failed });
  if (cancelled.length) setImmediate(() => notifyCancelled(db, cancelled, admin ? "管理员" : actor.name));
});

// ---------- Items (物品管理) ----------
app.get("/api/items", (req, res) => {
  const db = loadDB();
  res.json(db.items);
});
app.post("/api/items", requireAdmin, (req, res) => {
  const db = loadDB();
  const { name, type, category, brand, serial, quantity, lowStock, location, status } = req.body || {};
  if (!name) return res.status(400).json({ error: "请填写物品名称" });
  const item = {
    id: uid("i"), code: "EQ-" + String(db.items.length + 1).padStart(4, "0"),
    name: String(name).trim(), type: type || "设备", category: category || "其他",
    brand: brand || "", serial: serial || "",
    quantity: parseInt(quantity) || 1, lowStock: parseInt(lowStock) || 2,
    location: location || "", status: status || "正常",
    createdAt: new Date().toISOString()
  };
  db.items.push(item);
  saveDB(db);
  res.json(item);
});
app.put("/api/items/:id", requireAdmin, (req, res) => {
  const db = loadDB();
  const item = db.items.find(i => i.id === req.params.id);
  if (!item) return res.status(404).json({ error: "物品不存在" });
  ["name", "type", "category", "brand", "serial", "quantity", "lowStock", "location", "status"].forEach(k => { if (req.body[k] !== undefined) item[k] = req.body[k]; });
  saveDB(db);
  res.json(item);
});
app.delete("/api/items/:id", requireAdmin, (req, res) => {
  const db = loadDB();
  if ((db.borrows || []).some(r => r.itemId === req.params.id && r.status === "borrowed")) {
    return res.status(400).json({ error: "该物品有未归还的借用记录，暂不能删除" });
  }
  db.items = db.items.filter(i => i.id !== req.params.id);
  saveDB(db);
  res.json({ ok: true });
});

// ---------- Borrows (物品借用) ----------
app.get("/api/borrows", (req, res) => {
  const db = loadDB();
  const actor = explicitUser(req, db);
  if (!actor) return res.status(401).json({ error: "请先登录" });
  const scope = req.query.scope === "all" ? "all" : "mine";
  if (scope === "all" && actor.role !== "admin") {
    return res.status(403).json({ error: "无权查看全部借用记录" });
  }
  const list = scope === "all" ? db.borrows : db.borrows.filter(r => r.borrowerId === actor.id);
  res.json(list.slice().sort((a, b) => String(b.borrowedAt || "").localeCompare(String(a.borrowedAt || ""))));
});

app.post("/api/borrows", (req, res) => {
  const db = loadDB();
  const actor = explicitUser(req, db);
  if (!actor) return res.status(401).json({ error: "请先登录" });
  const body = req.body || {};
  const item = db.items.find(i => i.id === body.itemId);
  if (!item) return res.status(404).json({ error: "物品不存在" });
  const quantity = body.quantity === undefined ? 1 : parseInt(body.quantity);
  if (!Number.isFinite(quantity) || quantity < 1) return res.status(400).json({ error: "借用数量不正确" });
  const active = db.borrows.find(r => r.itemId === item.id && r.borrowerId === actor.id && r.status === "borrowed");
  if (active) return res.status(400).json({ error: "您已借用该物品，请归还后再借" });
  const stock = Number(item.quantity) || 0;
  if (stock <= 0) return res.status(400).json({ error: "库存不足，该物品已借完" });
  if (quantity > stock) return res.status(400).json({ error: "库存不足，当前可借 " + stock + " 件" });
  item.quantity = stock - quantity;
  const rec = {
    id: uid("br"), itemId: item.id, itemName: item.name, category: item.category || "",
    borrowerId: actor.id, borrowerName: actor.name, quantity,
    status: "borrowed", borrowedAt: new Date().toISOString(), returnedAt: ""
  };
  db.borrows.push(rec);
  saveDB(db);
  res.json({ ok: true, borrow: rec, item });
});

app.post("/api/borrows/:id/return", (req, res) => {
  const db = loadDB();
  const actor = explicitUser(req, db);
  if (!actor) return res.status(401).json({ error: "请先登录" });
  const rec = db.borrows.find(r => r.id === req.params.id);
  if (!rec) return res.status(404).json({ error: "借用记录不存在" });
  if (rec.status !== "borrowed") return res.status(400).json({ error: "该借用记录已归还" });
  if (rec.borrowerId !== actor.id && actor.role !== "admin") return res.status(403).json({ error: "无权归还他人的借用物品" });
  rec.status = "returned";
  rec.returnedAt = new Date().toISOString();
  rec.returnedBy = actor.name;
  const item = db.items.find(i => i.id === rec.itemId);
  if (item) item.quantity = (Number(item.quantity) || 0) + (Number(rec.quantity) || 1);
  saveDB(db);
  res.json({ ok: true, borrow: rec, item: item || null });
});

// ---------- Carousel (首页轮播图 · 企业版最多 5 张，支持拖动排序) ----------
function sortedCarousel(list) {
  return list.slice().sort((a, b) => (a.sortOrder != null ? a.sortOrder : 0) - (b.sortOrder != null ? b.sortOrder : 0));
}
app.get("/api/carousel", (req, res) => res.json(sortedCarousel(loadDB().carousel)));
app.post("/api/carousel", requireAdmin, upload.single("image"), (req, res) => {
  const db = loadDB();
  if (db.carousel.length >= MAX_CAROUSEL) return res.status(400).json({ error: "轮播图最多上传 " + MAX_CAROUSEL + " 张" });
  const maxOrder = db.carousel.reduce((m, c) => Math.max(m, Number(c.sortOrder) || 0), -1);
  const item = {
    id: uid("c"), title: req.body.title || "轮播图", subtitle: req.body.subtitle || "",
    image: req.file ? req.file.filename : "", active: req.body.active !== "false",
    sortOrder: maxOrder + 1, createdAt: new Date().toISOString()
  };
  db.carousel.push(item);
  saveDB(db);
  res.json(item);
});
app.post("/api/carousel/reorder", requireAdmin, (req, res) => {
  const db = loadDB();
  const ids = Array.isArray(req.body && req.body.ids) ? req.body.ids : [];
  ids.forEach((id, i) => { const c = db.carousel.find(x => x.id === id); if (c) c.sortOrder = i; });
  saveDB(db);
  res.json({ ok: true, carousel: sortedCarousel(db.carousel) });
});
app.put("/api/carousel/:id", requireAdmin, (req, res) => {
  const db = loadDB();
  const item = db.carousel.find(c => c.id === req.params.id);
  if (!item) return res.status(404).json({ error: "轮播图不存在" });
  ["title", "subtitle", "image", "active", "sortOrder"].forEach(k => { if (req.body[k] !== undefined) item[k] = req.body[k]; });
  saveDB(db);
  res.json(item);
});
app.delete("/api/carousel/:id", requireAdmin, (req, res) => {
  const db = loadDB();
  db.carousel = db.carousel.filter(c => c.id !== req.params.id);
  saveDB(db);
  res.json({ ok: true });
});

// ---------- Upload (会后反馈照片等，需登录且仅限图片) ----------
app.post("/api/upload", requireLogin, (req, res) => {
  upload.single("file")(req, res, err => {
    if (err) {
      const msg = err.code === "LIMIT_FILE_SIZE" ? "图片不能超过 10MB" : (err.message || "图片上传失败");
      return res.status(400).json({ error: msg });
    }
    if (!req.file) return res.status(400).json({ error: "请选择 JPG / PNG 图片（最大 10MB）" });
    res.json({ url: "/uploads/" + req.file.filename, filename: req.file.filename });
  });
});

// ---------- Departments ----------
app.get("/api/departments", (req, res) => {
  const db = loadDB();
  res.json(db.departments.map(d => Object.assign({}, d, { memberCount: db.users.filter(u => u.department === d.name).length })));
});
app.post("/api/departments", requireAdmin, (req, res) => {
  const db = loadDB();
  const name = String(req.body.name || "").trim();
  if (!name) return res.status(400).json({ error: "请输入部门名称" });
  if (db.departments.some(d => d.name === name)) return res.status(409).json({ error: "部门已存在" });
  const dep = { id: uid("d"), name, createdAt: new Date().toISOString(), memberCount: 0 };
  db.departments.push(dep);
  saveDB(db);
  res.json(dep);
});
app.delete("/api/departments/:id", requireAdmin, (req, res) => {
  const db = loadDB();
  const dep = db.departments.find(d => d.id === req.params.id);
  if (!dep) return res.status(404).json({ error: "部门不存在" });
  // 删除部门时将成员迁至「未分组」，避免留下指向已删部门的孤儿成员
  const members = db.users.filter(u => u.department === dep.name);
  members.forEach(u => { u.department = "未分组"; });
  db.departments = db.departments.filter(d => d.id !== req.params.id);
  saveDB(db);
  res.json({ ok: true, movedMembers: members.length });
});

// ---------- Feedback (意见反馈 / 会后使用反馈) ----------
app.get("/api/feedbacks", requireAdmin, (req, res) => {
  const db = loadDB();
  const bookings = new Map(db.bookings.map(b => [b.id, b]));
  res.json(db.feedbacks.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(f => {
    const b = bookings.get(f.bookingId);
    return Object.assign({ status: "待处理", kind: f.kind || (f.bookingId ? "booking" : "general") }, f, {
      roomName: b ? b.roomName : "", date: b ? b.date : "", start: b ? b.start : "", end: b ? b.end : "",
      bookingTitle: b ? b.title : ""
    });
  }));
});
app.post("/api/feedbacks", (req, res) => {
  const db = loadDB();
  const actor = explicitUser(req, db);
  if (!actor) return res.status(401).json({ error: "请先登录" });
  const { bookingId, rating, content, photo } = req.body || {};
  const text = String(content == null ? "" : content).trim();
  if (!text) return res.status(400).json({ error: "请填写反馈内容" });
  if (text.length > 1000) return res.status(400).json({ error: "反馈内容不能超过 1000 字" });
  let booking = null;
  if (bookingId) {
    booking = db.bookings.find(b => b.id === bookingId);
    if (!booking) return res.status(404).json({ error: "预约不存在" });
    if (actor.role !== "admin" && booking.bookerId !== actor.id) return res.status(403).json({ error: "只能对自己预约的会议提交反馈" });
  }
  const rawRating = parseInt(rating);
  const rate = booking ? (Number.isFinite(rawRating) ? Math.min(5, Math.max(1, rawRating)) : 5) : 0;
  const fb = {
    id: uid("f"), kind: booking ? "booking" : "general", bookingId: booking ? booking.id : "",
    rating: rate, content: text, photo: typeof photo === "string" ? photo.trim().slice(0, 500) : "",
    roomName: booking ? booking.roomName : "", date: booking ? booking.date : "",
    authorId: actor.id, author: actor.name,
    status: "待处理", reply: "",
    createdAt: new Date().toISOString()
  };
  db.feedbacks.push(fb);
  saveDB(db);
  res.json(fb);
});
app.put("/api/feedbacks/:id", requireAdmin, (req, res) => {
  const db = loadDB();
  const fb = db.feedbacks.find(x => x.id === req.params.id);
  if (!fb) return res.status(404).json({ error: "反馈不存在" });
  if (req.body.status !== undefined) fb.status = req.body.status === "已处理" ? "已处理" : "待处理";
  if (req.body.reply !== undefined) {
    const reply = String(req.body.reply || "").trim();
    if (reply.length > 500) return res.status(400).json({ error: "处理备注不能超过 500 字" });
    fb.reply = reply;
  }
  fb.handledAt = fb.status === "已处理" ? new Date().toISOString() : "";
  saveDB(db);
  res.json(fb);
});

app.use((err, req, res, next) => {
  if (err && (err instanceof multer.MulterError || /仅支持/.test(String(err.message || "")))) {
    const msg = err.code === "LIMIT_FILE_SIZE" ? "图片大小超出限制" : (err.message || "图片上传失败");
    return res.status(400).json({ error: msg });
  }
  console.error(err);
  res.status(500).json({ error: err.message || "服务器错误" });
});

app.listen(PORT, "0.0.0.0", () => {
  const db = loadDB();
  console.log("在线会议室预定系统已启动: http://localhost:" + PORT);
  console.log("企业管理后台: http://localhost:" + PORT + "/admin.html");
  if (fs.existsSync(INITIAL_ADMIN_FILE)) console.log("管理员初始密码：请查看 " + INITIAL_ADMIN_FILE + "（首次登录后请尽快修改）");
  if (fs.existsSync(INITIAL_MEMBER_FILE)) console.log("员工统一初始密码：请查看 " + INITIAL_MEMBER_FILE + "（可在后台修改）");
  console.log("SMTP 邮件推送: " + (smtpPublic(db.settings.smtp).configured ? "已配置（" + db.settings.smtp.host + ":" + db.settings.smtp.port + "）" : "未配置，请在后台「邮件提醒」中设置"));
  runReminderTick();
});
