# 在线会议室预定系统

**简体中文** ｜ [English](#english) ｜ [日本語](#日本語) ｜ [Русский](#русский)

一个轻量、开箱即用的**会议室预定与管理系统**：Node.js + Express 后端，JSON 文件存储，前端是零构建的原生 JS 单页应用（用户端 H5 + 管理后台两套界面）。无需数据库、无需打包工具，`npm start` 即可运行。

> 仓库内的组织名、姓名、手机号、邀请码、预约记录与图片**全部为虚构演示数据**，可直接用于二次开发或演示部署。


## 界面预览

![公开版主页截图（桌面端）](docs/screenshots/home-desktop.png)

<p align="center">
  <img src="docs/screenshots/home-mobile.png" width="320" alt="公开版主页截图（移动端）">
</p>

## 功能特性

### 多语言界面（简体中文 / English / 日本語 / Русский）
- **一键切换**：用户端顶栏右侧的地球图标、管理后台登录页右上角与侧边栏底部均可打开语言选择卡，四种语言即时切换（无需刷新），当前语言会高亮显示
- **按系统语言自动识别**：首次访问读取浏览器 / 操作系统语言（`navigator.languages`），`zh-*` → 简体中文、`ja-*` → 日本語、`ru-*` → Русский、`en-*` 及其他语言 → English
- **记忆选择**：手动切换后写入 `localStorage.lang`，下次访问沿用；也可通过 URL 参数指定，如 `/?lang=ja`、`/admin.html?lang=ru`
- **全面覆盖**：按钮、表单、弹窗、提示消息、`alert/confirm/prompt` 对话框、Canvas 绘制的会议海报与导出图片文字、`placeholder/title/aria-label` 等均参与翻译；日文 / 俄文缺少词条时自动回退英文

### 用户端（`/`）
- **未登录态**：浏览轮播 / 公告、查看入口介绍；点「预约会议室」自动引导登录
- **站点品牌自定义**：管理后台「预约规则与组织信息」可修改网站名称（最多 24 字）并上传 Logo（JPG/PNG/GIF/WEBP，≤2MB），用户端顶栏、登录/注册页、浏览器标题及管理端登录页、侧边栏同步生效；可随时恢复默认「会」字 Logo
- **访客预约（可开关）**：管理后台「预约规则与组织信息」可开启「开放访客预约」，未登录/未注册访客即可查看全部会议室预定情况并直接预约，预约时必填姓名与 11 位手机号（记录标记 `guest: true`，手机号对访客脱敏），默认关闭
- **注册 / 加入企业**：凭员工邀请码 + 姓名 + 手机号自助注册，注册成功自动登录并回跳原目标页面
- **登录**：手机号 + 组织统一密码（服务端会话令牌鉴权，不信任客户端自报身份）
- **工作台首页**：轮播、通知条、统计卡（今日预约 / 会议室 / 员工数 / 预约总时长）、今日会议、会议室宫格
- **会议室列表**：7 天日期条、搜索、封面卡、空闲/使用中状态胶囊、按后台开放时间与时段粒度（15/30/60 分钟）生成的可预约时段条（点时段直接预填，支持非整点开放时间）
- **会议室详情**：设备清单、时段选择（点选 / 拖动，粒度跟随后台配置）、7 天预订记录、会议室二维码
- **会议总览**：按会议室 / 日视图时间轴 / 单会议室周表 / 多会议室矩阵，支持导出图片与 Excel、切换周次
- **邮件推送（SMTP）**：后台「组织管理 → 邮件提醒」可配置 SMTP 服务器/端口/加密/账号/授权码/发件人，支持发送测试邮件与查看最近发送记录；配置后自动发送预约成功、待审批、审批结果、预约取消通知及会议开始前提醒（默认提前 15 分钟，可调），员工在用户端「我的 → 邮箱提醒」绑定个人邮箱。
- **预约流程**：会议室详情页选好连续时段点「确认预定」→ 独立「会议室预约」页（会议室卡片、日期/时段/时长条、会议主题/备注/参会人数；访客需另填姓名与手机号；批量预定开关支持按天/按周周期）→「立即预定」后进入「会议室预约详情」页：邮箱提醒条、状态标签、完整预定信息（会议室处可「修改预定」改期/改内容）、电脑端地址复制、底部「复制预约信息 / 分享会议」（复制转发文字、生成会议海报并保存、转发链接/系统分享），支持 `/?booking=<id>` 深链直达
- **我的**：个人信息卡、邀请码、预约 / 物品入口、我的预约、我的服务、我的设置、退出登录；管理员额外可见「管理后台」入口
- **会议室预定记录**：全部 / 待审核 / 未开始 / 进行中 / 已结束 / 已过期 / 已取消，仅显示本人预约
- **其它**：物品领用（借用/归还实时扣减库存并留存借用记录）、意见反馈（意见反馈与会后使用反馈均保存到服务端，后台可填写处理备注）、邮件提醒、邀请员工、会员权益、个人资料修改

### 管理后台（`/admin.html`）
- **登录**：左右分屏登录页（手机号 + 密码、记住我）
- **工作台**：核心指标、7 日趋势、企业概况、今日日程、待办与审批
- **会议总览**：单/多会议室周表、日视图时间轴（含当前时间线）、按会议室视图；导出图片 / Excel；每日固定时段锁定
- **会议室管理**：列表（悬停显示「查看详情」）、排序、新增/编辑、封面 | 会议详情：7 天 × 30 分钟时间轴（**拖动连续选时段**直接建预约）、预订记录列表（筛选 / 分页 / 导出 / 转发文字 / 海报分享（与用户端同款会议海报，可下载 PNG）/ 打印）
- **预约管理**：全部预约、待审核、批量通过/拒绝（含拒绝原因）、取消、新建预约；列表真分页（10 / 20 / 50 条每页），待审核预约超过开始时间自动标记为「已过期」
- **物品管理**：台账字段（类型 / 编号 / 品牌 / 序列号 / 低库存预警 / 状态）；支持后台借用 / 归还，查看借用记录与在用数量
- **组织管理**：通讯录、部门架构、员工导出、邀请海报
- **企业设置**：组织信息、预约规则（可预约天数 / 时段 / 粒度 / 预锁定时长）、三级审批模式（none / one / two）、会员设置、轮播图（最多 5 张、拖动排序、预览）、邮件提醒、会后反馈处理、意见反馈（独立页面，支持全部 / 待处理 / 已处理筛选与处理备注）
- **顶栏**：组织下拉（改名等）、账号下拉（个人中心 / 改资料 / 改密码 / PC 端 / 退出）

## 快速开始

环境要求：**Node.js ≥ 18**

```bash
git clone https://github.com/lalass112233/online-meeting-room-booking.git
cd online-meeting-room-booking
npm install
npm start
```

- 用户端：<http://localhost:3456/>
- 管理后台：<http://localhost:3456/admin.html>
- 默认端口 `3456`，可用环境变量 `PORT` 覆盖：`PORT=3000 npm start`

### 演示账号

| 角色 | 姓名 | 手机号 | 密码 |
|---|---|---|---|
| 管理员 | 张明 | `13800000001` | `Demo@123456` |
| 成员 | 李华 | `13800000002` | `Demo@123456` |
| 成员 | 王敏 | `13800000003` | `Demo@123456` |

- 员工邀请码：`demo88`（可在后台「企业设置」中修改）
- 演示数据固定使用演示密码 `Demo@123456`。生产部署请删除演示数据，由服务首次启动时生成随机初始密码（写入 `data/initial-admin-password.txt` 与 `data/initial-member-password.txt`），或用环境变量 `INITIAL_ADMIN_PASSWORD` / `INITIAL_MEMBER_PASSWORD` 预设；密码以 scrypt 加盐哈希存储，成员密码与管理员密码相互独立，可在后台分别修改。

> 第一次部署？请直接看下方 [初次部署使用引导](#初次部署使用引导)，包含初始密码、首次登录配置与备份恢复。

## 初次部署使用引导

第一次把项目跑起来，按下面步骤操作即可（约 3 分钟）。

### 1. 准备环境
- 安装 **Node.js ≥ 18**（自带 `npm`），执行 `node -v` 确认版本
- 获取代码：`git clone https://github.com/lalass112233/online-meeting-room-booking.git`；或在 GitHub 页面点击 **Code → Download ZIP** 解压后进入目录
- 安装依赖（仅首次需要）：`npm install`

### 2. 首次启动
```bash
npm start          # Windows 也可双击 start.bat；Linux / macOS 可运行 ./start.sh
```
- 默认地址：用户端 <http://localhost:3456/>，管理后台 <http://localhost:3456/admin.html>
- 更换端口：`PORT=3000 npm start`（Windows PowerShell：`$env:PORT=3000; npm start`）
- 无需手工建库：`data/db.json` 会在首次启动时自动创建 / 迁移；生成初始密码时，控制台会打印密码文件路径
- `start.bat` / `start.sh` 欢迎信息里的「演示账号」只对应仓库自带演示数据；空库首次启动请以 `data/initial-*.txt` 中的密码为准

### 3. 体验 / 演示模式（保留仓库自带数据）
仓库自带含演示数据的 `data/db.json`，启动后直接用上方「演示账号」登录即可（密码 `Demo@123456`，邀请码 `demo88`）。适合先体验功能；**正式对外使用前请按第 4 步改掉公开密码**。

### 4. 正式部署：不要继续使用公开的演示密码
`Demo@123456` 是公开密码，正式部署必须更换。以下三种方式任选其一：

**方式 A：保留演示数据，登录后立即改密**
用 `13800000001` / `Demo@123456` 登录管理后台，进入「设置登录密码」，分别修改**管理员密码**与**员工统一登录密码**。改完后 `Demo@123456` 立即失效；演示用的会议室、账号与预约会保留，可后续再编辑或删除。

**方式 B：从空库启动，自动生成随机初始密码（推荐正式部署）**
1. 备份并删除 `data/db.json`（同时删除已有的 `data/initial-*.txt`）
2. 执行 `npm start`，服务会创建全新数据库并生成两个随机初始密码：
   - `data/initial-admin-password.txt`：管理员登录密码
   - `data/initial-member-password.txt`：员工统一登录密码
3. 启动日志会显示密码文件路径；这两个文件只生成一次，**对应密码修改成功后会自动删除**

**方式 C：用环境变量预设初始密码（仅空库首次启动生效）**
删除 `data/db.json`（或全新部署）后，在首次启动前设置环境变量。密码至少 8 位且同时包含字母和数字，否则会被忽略并改用随机密码：
```bash
# Linux / macOS
INITIAL_ADMIN_PASSWORD='Admin@2026' INITIAL_MEMBER_PASSWORD='Staff@2026' npm start
# Windows PowerShell
$env:INITIAL_ADMIN_PASSWORD='Admin@2026'; $env:INITIAL_MEMBER_PASSWORD='Staff@2026'; npm start
```
环境变量只在数据库中还没有有效密码哈希时生效（首次启动或重置数据库后）。

> **修改默认管理员手机号**：从空库启动时，默认管理员账号 `u1` 的手机号仍为演示号 `13800000001`。登录管理后台后进入「个人中心 → 修改个人信息」，把「联系方式」改为自己的 11 位手机号并提交即可（姓名、邮箱、部门也可同时修改）。修改立即生效：当前登录不中断，下次登录需使用新手机号，原 `13800000001` 不能再登录；手机号不能与其他成员重复。修改手机号不会重置密码，密码请在「设置登录密码」中修改。

### 5. 首次登录后的 5 件必做事项
1. 打开 <http://localhost:3456/admin.html>，用手机号 `13800000001` 登录：空库模式填写 `data/initial-admin-password.txt` 里的密码，演示模式填 `Demo@123456`
2. 进入「设置登录密码」，修改**管理员密码**，再修改**员工统一登录密码**（修改成功后对应的 `data/initial-*.txt` 会自动删除）
3. 在「企业设置 → 组织信息」修改组织名称、网站名称与邀请码（替换默认的 `demo88`），按需配置预约规则、审批模式与 SMTP 邮件提醒
4. 在「组织管理 → 通讯录」将默认演示账号改为真实员工或删除多余演示账号；新员工用新邀请码在用户端「注册 / 加入企业」自行注册
5. 在「会议室管理」新增或调整会议室与封面（空库启动时会议室列表为空）

### 6. 日常运行、备份与找回密码
- 数据只有两处：`data/db.json`（全部业务数据与密码哈希）和 `public/uploads/`（上传图片）；定期备份这两处即可迁移或恢复
- 停止服务：终端按 `Ctrl + C`；长期运行可用 `pm2 start server.js --name meeting-room` 或 systemd
- 忘记密码 / 初始密码文件丢失：先备份 `data/db.json`，删除其中 `settings.adminPassword`、`settings.memberPassword` 两个字段后重启服务，会重新生成随机初始密码并写入 `data/initial-*.txt`（若怀疑令牌泄露，同时清空 `adminTokens` 与 `sessions`）；也可以直接用备份恢复

## 目录结构

```
.
├── server.js              # 全部后端逻辑（鉴权、预约、审批、导出、上传、二维码等）
├── data/db.json           # 数据文件：设置 / 会议室 / 用户 / 预约 / 物品 / 轮播图 / 部门 / 反馈
├── public/
│   ├── index.html         # 用户端入口
│   ├── admin.html         # 管理后台入口
│   ├── css/app.css        # 用户端样式（移动优先 + 桌面适配）
│   ├── css/admin.css      # 管理后台样式
│   ├── js/app.js          # 用户端逻辑
│   ├── js/admin.js        # 管理后台逻辑
│   ├── js/i18n.js         # 多语言内核（语言检测、DOM 实时翻译、语言选择卡）
│   ├── js/i18n/           # 语言词典：en.js / ja.js / ru.js（键为中文原文）
│   ├── img/login-bg.jpg   # 登录页背景（程序生成的抽象渐变图）
│   └── uploads/           # 会议室封面等上传文件（当前为程序生成的占位图）
├── start.sh               # Linux / macOS 启动脚本
├── start.bat              # Windows 启动脚本
└── LICENSE
```

## 主要接口

所有接口均为 JSON（上传为 `multipart/form-data`）。会员端通过服务端签发的会话令牌标识身份（请求头 `x-session-token`，或 `Authorization: Bearer <token>`），管理端通过 `x-admin-token` 鉴权。

- **鉴权**：`POST /api/admin/login`、`POST /api/admin/logout`、`POST /api/admin/password`、`GET /api/admin/me`、`POST /api/user/login`、`POST /api/auth/logout`
- **配置**：`GET /api/config`、`GET/PUT /api/settings`、`GET /api/stats`、`GET /api/schedule`
- **成员**：`GET/POST /api/users`、`POST /api/users/join`（邀请码注册）、`PUT /api/users/me`、`PUT/DELETE /api/users/:id`、`GET/POST/DELETE /api/departments`
- **会议室**：`GET/POST /api/rooms`、`PUT/DELETE /api/rooms/:id`、`POST /api/rooms/:id/cover`、`GET/POST /api/locks`、`DELETE /api/locks/:id`
- **预约**：`GET/POST /api/bookings`、`PUT/DELETE /api/bookings/:id`、`POST /api/bookings/:id/approve`、`POST /api/bookings/approve-batch`、`POST /api/bookings/cancel-batch`、`GET /api/bookings/export`、`GET /api/bookings/:id/qrcode`
- **其它**：`GET/POST /api/items`、`GET /api/borrows?mine=1`、`GET/POST /api/borrows`、`POST /api/borrows/:id/return`、`GET/POST /api/carousel`、`POST /api/carousel/reorder`、`POST /api/upload`、`GET/POST /api/feedbacks`、`PUT /api/feedbacks/:id`

## 部署提示

- 修改端口：`PORT=8080 npm start`
- 后台常驻：`pm2 start server.js --name meeting-room` 或配置 systemd
- Nginx 反向代理时建议 `client_max_body_size 50m;`（上传封面 / 反馈照片）
- 数据都在 `data/db.json` 与 `public/uploads/`，定期备份即可迁移

## 说明

- 本项目为独立实现的演示 / 学习项目，界面风格参考了同类会议室预定产品，但未使用其源码与素材；登录背景与会议室封面均为程序生成的抽象插画。
- 数据存储为单文件 JSON，适合中小团队或演示场景；高并发生产环境建议替换为数据库存储。

## License

[MIT](./LICENSE)

---

## English

**Online Meeting Room Booking System**

A lightweight, ready-to-run **meeting room booking & management system** built with Node.js + Express, JSON-file storage, and zero-build vanilla JavaScript single-page front-ends (a user H5 app and an admin console). No database or bundler required — just run `npm start`.

> All organization names, people, phone numbers, invite codes, bookings and images in this repository are **fictional demo data**, ready for secondary development or showcase deployments.

### Screenshots

![Home page of the public edition (desktop)](docs/screenshots/home-desktop.png)

<p align="center">
  <img src="docs/screenshots/home-mobile.png" width="320" alt="Home page of the public edition (mobile)">
</p>

### Features

#### Multilingual UI (简体中文 / English / 日本語 / Русский)
- **One-tap switch**: the globe button in the user app top bar, and the language dropdowns on the admin login page and sidebar, open a language picker — all four languages switch instantly without reloading, with the active one highlighted.
- **Automatic OS language detection**: on first visit the browser/OS language (`navigator.languages`) is used — `zh-*` → Simplified Chinese, `ja-*` → Japanese, `ru-*` → Russian, `en-*` and any other language → English.
- **Remembered choice**: a manual pick is stored in `localStorage.lang` for later visits; you can also force a language via URL, e.g. `/?lang=ja` or `/admin.html?lang=ru`.
- **Full coverage**: buttons, forms, modals, toasts, `alert/confirm/prompt` dialogs, Canvas-drawn conference posters and exported images, plus `placeholder/title/aria-label` attributes. Missing Japanese/Russian entries fall back to English.

#### User app (`/`)
- **Guest state**: browse the carousel and announcements, view the landing intro; tapping "Book a Room" prompts sign-in.
- **Custom branding**: admins can change the site name (up to 24 characters) and upload a logo (JPG/PNG/GIF/WEBP, ≤ 2 MB) under *Booking Rules & Organization*. The brand applies to the top bar, sign-in/sign-up pages, browser title, admin login and sidebar; the default "会" text logo can be restored anytime.
- **Guest booking (toggleable)**: an *Open Guest Booking* switch lets unauthenticated visitors browse all room bookings and book directly. Name and an 11-digit phone number are required (`guest: true`; phone numbers are masked for guests). Off by default.
- **Sign up / join organization**: self-register with an employee invite code + name + phone number; signs in automatically and redirects back.
- **Sign in**: phone number + organization-wide password (server-side session tokens; the server never trusts a client-supplied user id).
- **Home dashboard**: carousel, notice bar, stat cards (today's bookings / rooms / employees / total booked hours), today's meetings and a room grid.
- **Room list**: 7-day date strip, search, cover cards, free/in-use status pills, and a slot bar generated from the configured opening hours and slot granularity (15/30/60 min; click a slot to prefill, non-whole-hour opening times supported).
- **Room detail**: equipment list, slot picker (click or drag, aligned to the configured granularity), 7-day booking list and a room QR code.
- **Schedule overview**: by room, day timeline, single-room weekly grid or multi-room matrix; export to image / Excel; switch weeks.
- **Email notifications (SMTP)**: configure host, port, encryption, account, authorization code and sender under *Organization → Email Reminders*; send a test email and review recent deliveries. Once configured, the system automatically sends booking confirmations, pending-approval notices, approval results, cancellation notices and pre-meeting reminders (default 15 minutes ahead, configurable). Employees bind their personal email under *Me → Email Reminder*.
- **Booking flow**: select contiguous slots on the room detail page → dedicated booking page (room card, date/time/duration strip, title/notes/attendee count; guests additionally fill in name and phone; a batch-booking switch supports daily/weekly recurrence) → *Book Now* opens the booking detail page with an email-reminder banner, status tag and complete booking info (with *Modify Booking* on the room row), a copyable desktop link, and bottom actions *Copy Booking Info* / *Share Meeting* (copy text, generate and save a meeting poster as PNG, forward link / system share). Deep links via `/?booking=<id>` are supported.
- **Me**: profile card, invite code, bookings/items shortcuts, my bookings, my services, settings and sign out; admins also see the Admin Console entry.
- **My bookings**: All / Pending Approval / Upcoming / Ongoing / Ended / Expired / Cancelled — own bookings only.
- **Others**: item checkout (borrow/return updates stock in real time and keeps borrowing records), feedback (general feedback and post-meeting ratings are stored server-side and can be replied to by admins), email reminders, invite employees, membership benefits and profile editing.

#### Admin console (`/admin.html`)
- **Login**: split-screen sign-in (phone + password, remember me).
- **Dashboard**: key metrics, 7-day trend, organization overview, today's schedule, to-dos and approvals.
- **Schedule overview**: single/multi-room weekly grids, day timeline with a current-time indicator, per-room view; image / Excel export; lock recurring daily time slots.
- **Rooms**: list (hover for details), reorder, create/edit and cover upload. Room detail offers a 7-day × 30-minute timeline — **drag across contiguous slots to create a booking directly** — plus a booking list (filter / paginate / export / forward text / share poster, the same meeting poster as the user app, downloadable as PNG / print).
- **Bookings**: all bookings, pending approval, batch approve/reject (with rejection reason), cancel and create booking; real pagination (10 / 20 / 50 per page) and pending bookings automatically marked Expired once their start time passes.
- **Items**: asset register fields (type / code / brand / serial number / low-stock alert / status); borrow/return actions with borrowing records and in-use counts.
- **Organization**: directory, departments, employee export and invite poster.
- **Settings**: organization info, booking rules (days ahead, time range, slot granularity, pre-lock minutes), approval modes (`none` / `one` / `two` levels), membership, carousel (up to 5 images, drag to reorder, preview), email reminders, post-meeting feedback handling and a dedicated Feedback page (All / Pending / Resolved filters with admin reply notes).
- **Top bar**: organization dropdown (rename, etc.) and account dropdown (profile / edit profile / change password / PC view / sign out).

### Quick start

Requirement: **Node.js ≥ 18**

```bash
git clone https://github.com/lalass112233/online-meeting-room-booking.git
cd online-meeting-room-booking
npm install
npm start
```

- User app: <http://localhost:3456/>
- Admin console: <http://localhost:3456/admin.html>
- Default port is `3456`; override it with the `PORT` environment variable: `PORT=3000 npm start`

#### Demo accounts

| Role | Name | Phone | Password |
|---|---|---|---|
| Admin | Zhang Ming (张明) | `13800000001` | `Demo@123456` |
| Member | Li Hua (李华) | `13800000002` | `Demo@123456` |
| Member | Wang Min (王敏) | `13800000003` | `Demo@123456` |

- Employee invite code: `demo88` (editable in Admin → Settings).
- Demo data uses the fixed demo password `Demo@123456`. For production, remove the demo data and let the server generate random initial passwords (written to `data/initial-admin-password.txt` and `data/initial-member-password.txt`), or preset them with `INITIAL_ADMIN_PASSWORD` / `INITIAL_MEMBER_PASSWORD`. Passwords are stored as salted scrypt hashes; the member password is independent of the admin password and both can be changed in the admin console.

> First deployment? Jump to the [First-time deployment guide](#first-time-deployment-guide) below for initial passwords, first-login setup and backup/recovery.

### First-time deployment guide

Follow these steps to get the project running for the first time (about 3 minutes).

#### 1. Prerequisites
- Install **Node.js ≥ 18** (includes `npm`) and check it with `node -v`.
- Get the code: `git clone https://github.com/lalass112233/online-meeting-room-booking.git`, or click **Code → Download ZIP** on GitHub and extract it.
- Install dependencies (first time only): `npm install`.

#### 2. First start
```bash
npm start          # or double-click start.bat on Windows, or run ./start.sh on Linux / macOS
```
- Default URLs: user app <http://localhost:3456/>, admin console <http://localhost:3456/admin.html>
- Change the port: `PORT=3000 npm start` (Windows PowerShell: `$env:PORT=3000; npm start`)
- No manual database setup: `data/db.json` is created / migrated automatically on first start; when initial passwords are generated, the console prints the password file paths.
- The demo account shown in the `start.bat` / `start.sh` banner belongs to the bundled demo data only; on a fresh empty database use the passwords from `data/initial-*.txt`.

#### 3. Trial / demo mode (keep the bundled data)
The repository ships with `data/db.json` containing demo data. Start the server and sign in with the demo accounts above (password `Demo@123456`, invite code `demo88`). This is the fastest way to explore the features. **Before exposing the service to real users, change the public passwords as described in step 4.**

#### 4. Production: stop using the public demo password
`Demo@123456` is public, so a production deployment must not keep it. Choose one of the following:

**Option A — keep the demo data, change both passwords right after signing in**
Sign in at `/admin.html` with `13800000001` / `Demo@123456`, open *Login passwords* (设置登录密码) and change the **admin password** and the **organization-wide member password**. Once changed, `Demo@123456` no longer works. The demo rooms, users and bookings remain — edit or remove them later.

**Option B — start from an empty database (recommended for production)**
1. Back up and delete `data/db.json` (also delete any existing `data/initial-*.txt`).
2. Run `npm start`. The server creates a fresh database and generates two random initial passwords:
   - `data/initial-admin-password.txt` — admin login password
   - `data/initial-member-password.txt` — organization-wide member password
3. The startup log shows the file paths; the files are generated only once and **deleted automatically after the matching password is changed**.

**Option C — preset initial passwords with environment variables (empty database only)**
After deleting `data/db.json` (or on a fresh deployment), set these variables before the first start. Each password must be at least 8 characters and contain both letters and digits; otherwise it is ignored and a random password is generated instead:
```bash
# Linux / macOS
INITIAL_ADMIN_PASSWORD='Admin@2026' INITIAL_MEMBER_PASSWORD='Staff@2026' npm start
# Windows PowerShell
$env:INITIAL_ADMIN_PASSWORD='Admin@2026'; $env:INITIAL_MEMBER_PASSWORD='Staff@2026'; npm start
```
These variables only take effect while the database has no valid password hash yet (first start or after resetting the database).

> **Changing the default admin phone number**: With an empty database the default admin account `u1` keeps the demo phone number `13800000001`. After signing in to the admin console, open *Profile → Edit profile* (个人中心 → 修改个人信息), replace *Contact phone* (联系方式) with your own 11-digit mobile number and submit (name, email and department can be edited there too). The change takes effect immediately: the current session stays signed in, future logins must use the new number, and the old `13800000001` no longer works; the number must not duplicate another member's. Changing the phone number does not reset passwords — change passwords under *Login passwords* (设置登录密码).

#### 5. First-login checklist
1. Open <http://localhost:3456/admin.html> and sign in with `13800000001`: use the password from `data/initial-admin-password.txt` on an empty database, or `Demo@123456` in demo mode.
2. Open *Login passwords* (设置登录密码), change the **admin password**, then the **organization-wide member password** (the matching `data/initial-*.txt` files are deleted automatically after a successful change).
3. In *Settings → Organization* change the organization name, site name and invite code (replace the default `demo88`); configure booking rules, approval mode and SMTP email reminders as needed.
4. In *Organization → Directory* replace the default demo users with real staff or delete the extra demo accounts; new staff can self-register on the user app with the new invite code.
5. In *Rooms* create or adjust meeting rooms and covers (an empty database starts with no rooms).

#### 6. Daily operation, backup and recovery
- All state lives in two places: `data/db.json` (business data and password hashes) and `public/uploads/` (uploaded images). Back up these two paths to migrate or restore.
- Stop the server with `Ctrl + C`; for long-running deployments use `pm2 start server.js --name meeting-room` or systemd.
- Forgot the password / lost the initial password file: back up `data/db.json`, delete the `settings.adminPassword` and `settings.memberPassword` fields from it and restart the server — new random initial passwords are generated and written to `data/initial-*.txt` (if you suspect token leakage, also clear `adminTokens` and `sessions`). Alternatively restore from a backup.

### Project structure

```
.
├── server.js              # All backend logic (auth, bookings, approvals, export, upload, QR codes, SMTP mail, etc.)
├── data/db.json           # Data file: settings / rooms / users / bookings / items / carousel / departments / feedback
├── public/
│   ├── index.html         # User app entry
│   ├── admin.html         # Admin console entry
│   ├── css/app.css        # User app styles (mobile-first with desktop adaptation)
│   ├── css/admin.css      # Admin console styles
│   ├── js/app.js          # User app logic
│   ├── js/admin.js        # Admin console logic
│   ├── js/i18n.js         # i18n engine (language detection, live DOM translation, language picker)
│   ├── js/i18n/           # Dictionaries: en.js / ja.js / ru.js (keys are the original Chinese strings)
│   ├── img/login-bg.jpg   # Login background (procedurally generated abstract gradient)
│   └── uploads/           # Uploaded files such as room covers (procedurally generated placeholders by default)
├── docs/screenshots/      # README preview screenshots
├── start.sh               # Startup script for Linux / macOS
├── start.bat              # Startup script for Windows
└── LICENSE
```

### Main API endpoints

All endpoints accept and return JSON (uploads use `multipart/form-data`). Members are authenticated with server-issued session tokens (request header `x-session-token`, or `Authorization: Bearer <token>`); admins are authenticated with `x-admin-token`.

- **Auth**: `POST /api/admin/login`, `POST /api/admin/logout`, `POST /api/admin/password`, `GET /api/admin/me`, `POST /api/user/login`, `POST /api/auth/logout`
- **Config**: `GET /api/config`, `GET/PUT /api/settings`, `GET /api/stats`, `GET /api/schedule`
- **Users**: `GET/POST /api/users`, `POST /api/users/join` (invite-code registration), `PUT /api/users/me`, `PUT/DELETE /api/users/:id`, `GET/POST/DELETE /api/departments`
- **Rooms**: `GET/POST /api/rooms`, `PUT/DELETE /api/rooms/:id`, `POST /api/rooms/:id/cover`, `GET/POST /api/locks`, `DELETE /api/locks/:id`
- **Bookings**: `GET/POST /api/bookings`, `PUT/DELETE /api/bookings/:id`, `POST /api/bookings/:id/approve`, `POST /api/bookings/approve-batch`, `POST /api/bookings/cancel-batch`, `GET /api/bookings/export`, `GET /api/bookings/:id/qrcode`
- **Email & branding**: `GET/PUT /api/settings/smtp`, `POST /api/settings/smtp/test`, `POST /api/settings/logo`, `DELETE /api/settings/logo`
- **Others**: `GET/POST /api/items`, `GET /api/borrows?mine=1`, `GET/POST /api/borrows`, `POST /api/borrows/:id/return`, `GET/POST /api/carousel`, `POST /api/carousel/reorder`, `POST /api/upload`, `GET/POST /api/feedbacks`, `PUT /api/feedbacks/:id`

### Deployment notes

- Change the port: `PORT=8080 npm start`
- Run in the background: `pm2 start server.js --name meeting-room` or configure systemd.
- Behind Nginx, set `client_max_body_size 50m;` (for cover and feedback photo uploads).
- All data lives in `data/db.json` and `public/uploads/` — back them up regularly to migrate.

### Notes

- This is an independent demo / learning project. Its UI style is inspired by similar meeting-room booking products, but no third-party source code or assets are used; the login background and room covers are procedurally generated illustrations.
- Storage is a single JSON file, which suits small teams and demos; for high-concurrency production use, replace it with a database.

### License

[MIT](./LICENSE)

---

## 日本語

**オンライン会議室予約システム**

Node.js + Express で構築した、軽量ですぐに使える**会議室予約・管理システム**です。データは JSON ファイルに保存し、フロントエンドはビルド不要のバニラ JavaScript によるシングルページアプリ（ユーザー向け H5 アプリと管理コンソールの 2 種類）。データベースもバンドラーも不要で、`npm start` だけで起動できます。

> リポジトリ内の組織名、氏名、電話番号、招待コード、予約データ、画像は**すべて架空のデモデータ**です。二次開発やデモ公開にそのまま利用できます。

### スクリーンショット

![公開版ホーム画面（デスクトップ）](docs/screenshots/home-desktop.png)

<p align="center">
  <img src="docs/screenshots/home-mobile.png" width="320" alt="公開版ホーム画面（モバイル）">
</p>

### 機能

#### 多言語対応（简体中文 / English / 日本語 / Русский）
- **ワンタップ切替**：ユーザーアプリのトップバー右側の地球アイコン、管理画面のログイン画面右上とサイドバー下部から言語選択カードを開けます。4 言語をリロードなしで即時切替でき、現在の言語がハイライト表示されます。
- **OS 言語の自動判定**：初回アクセス時はブラウザ / OS の言語（`navigator.languages`）を読み取り、`zh-*` → 簡体字中国語、`ja-*` → 日本語、`ru-*` → ロシア語、`en-*` とその他の言語 → English に振り分けます。
- **選択の記憶**：手動で切り替えると `localStorage.lang` に保存され、次回以降も引き継がれます。URL パラメータでも指定可能です（例：`/?lang=ja`、`/admin.html?lang=ru`）。
- **幅広いカバー**：ボタン、フォーム、モーダル、トースト、`alert/confirm/prompt` ダイアログ、Canvas で描画する会議ポスターや書き出し画像、`placeholder/title/aria-label` 属性まで翻訳します。日本語 / ロシア語で未登録の文言は英語へフォールバックします。

#### ユーザーアプリ（`/`）
- **ゲスト状態**：カルーセルやお知らせを閲覧し、紹介画面を確認できます。「会議室を予約」を押すとログインへ案内されます。
- **サイトブランドのカスタマイズ**：管理画面の「予約ルール・組織情報」でサイト名（最大 24 文字）を変更し、ロゴ（JPG/PNG/GIF/WEBP、2 MB 以下）をアップロードできます。トップバー、ログイン/登録画面、ブラウザのタイトル、管理画面のログイン・サイドバーに反映され、デフォルトの「会」ロゴへいつでも戻せます。
- **ゲスト予約（切替可能）**：「ゲスト予約を開放」を有効にすると、未ログインの訪問者でも全会議室の予約状況を閲覧し、直接予約できます。予約時は氏名と 11 桁の携帯番号が必須（`guest: true`、ゲストには番号をマスク表示）。デフォルトは無効です。
- **新規登録 / 組織への参加**：社員招待コード + 氏名 + 携帯番号でセルフ登録。登録後は自動ログインし、元の画面へ戻ります。
- **ログイン**：携帯番号 + 組織共通パスワード（サーバー側セッショントークンで認証し、クライアント申告のユーザーIDは信頼しません）。
- **ホームダッシュボード**：カルーセル、お知らせバー、統計カード（本日の予約 / 会議室 / 社員数 / 予約合計時間）、本日の会議、会議室グリッド。
- **会議室一覧**：7 日分の日付バー、検索、カバーカード、空き/使用中のステータスピル、管理画面の開室時間と時間帯の粒度（15/30/60 分）から生成される時間バー（クリックで時間帯を自動入力、正時以外の開室時間にも対応）。
- **会議室詳細**：設備リスト、時間帯選択（クリック / ドラッグ、粒度は管理画面の設定に従う）、7 日間の予約一覧、会議室 QR コード。
- **予約概要**：会議室別 / 日別タイムライン / 単一会議室の週表示 / 複数会議室マトリクス。画像・Excel 書き出し、週の切替に対応。
- **メール通知（SMTP）**：管理画面「組織管理 → メールリマインダー」で SMTP サーバー/ポート/暗号化/アカウント/認証コード/送信元を設定でき、テスト送信と直近の送信履歴を確認できます。設定後は予約確定、承認待ち、承認結果、予約キャンセル、会議開始前リマインダー（デフォルト 15 分前、変更可能）を自動送信。社員はユーザーアプリ「マイ → メールリマインダー」で個人メールを登録します。
- **予約フロー**：会議室詳細で連続した時間帯を選択 → 専用の予約ページ（会議室カード、日付/時間帯/所要時間バー、会議タイトル/メモ/参加人数。ゲストは氏名と携帯番号も入力。まとめて予約スイッチで日次/週次の繰り返し予約）→「今すぐ予約」で予約詳細ページへ。メールリマインダーバー、ステータスタグ、予約内容の詳細（会議室行の「予約を変更」で日時や内容を変更可能）、PC 用リンクのコピー、下部の「予約情報をコピー / 会議を共有」（転送テキストのコピー、会議ポスターを生成して PNG 保存、リンク転送 / システム共有）を備え、`/?booking=<id>` のディープリンクにも対応します。
- **マイ**：プロフィールカード、招待コード、予約/備品へのショートカット、自分の予約、マイサービス、設定、ログアウト。管理者には「管理画面」入口も表示されます。
- **自分の予約**：すべて / 承認待ち / 開始前 / 開催中 / 終了 / 期限切れ / キャンセル済み。自分の予約のみ表示されます。
- **その他**：備品貸出（貸出/返却で在庫を即時反映し、貸出履歴を保存）、フィードバック（通常の意見と会議後評価をサーバーに保存し、管理画面から対応メモを記入可能）、メールリマインダー、社員招待、会員特典、プロフィール編集。

#### 管理画面（`/admin.html`）
- **ログイン**：左右分割レイアウトのログイン画面（携帯番号 + パスワード、ログイン状態を保持）。
- **ダッシュボード**：主要指標、7 日間の推移、組織概要、本日の予定、タスクと承認。
- **予約概要**：単一/複数会議室の週表示、現在時刻ライン付きの日別タイムライン、会議室別ビュー。画像 / Excel 書き出し、毎日の固定時間帯ロック。
- **会議室管理**：一覧（ホバーで「詳細を表示」）、並び替え、新規作成/編集、カバー画像。会議室詳細では 7 日 × 30 分のタイムライン上を**ドラッグして連続選択し、予約を直接作成**できるほか、予約一覧（絞り込み / ページング / 書き出し / 転送テキスト / ポスター共有（ユーザーアプリと同じ会議ポスター、PNG ダウンロード可）/ 印刷）も利用できます。
- **予約管理**：すべての予約、承認待ち、一括承認/却下（却下理由付き）、キャンセル、新規予約。一覧は実ページング（10/20/50 件）に対応し、承認待ちのまま開始時刻を過ぎた予約は自動的に「期限切れ」と表示されます。
- **備品管理**：台帳項目（種別 / 番号 / ブランド / シリアル / 在庫不足アラート / 状態）。管理画面から貸出/返却でき、貸出履歴と貸出中の数量を確認できます。
- **組織管理**：連絡先ディレクトリ、部署構成、社員書き出し、招待ポスター。
- **設定**：組織情報、予約ルール（予約可能日数 / 時間帯 / 粒度 / 事前ロック時間）、承認モード（`none` / `one` / `two`）、会員設定、カルーセル（最大 5 枚、ドラッグ並び替え、プレビュー）、メールリマインダー、会議後フィードバック対応、意見フィードバック（専用ページ、すべて / 未対応 / 対応済みの絞り込みと対応メモ）。
- **トップバー**：組織ドロップダウン（名称変更など）、アカウントドロップダウン（プロフィール / 編集 / パスワード変更 / PC 表示 / ログアウト）。

### クイックスタート

必要環境：**Node.js ≥ 18**

```bash
git clone https://github.com/lalass112233/online-meeting-room-booking.git
cd online-meeting-room-booking
npm install
npm start
```

- ユーザーアプリ：<http://localhost:3456/>
- 管理画面：<http://localhost:3456/admin.html>
- デフォルトポートは `3456`。環境変数 `PORT` で変更できます：`PORT=3000 npm start`

#### デモアカウント

| 役割 | 氏名 | 携帯番号 | パスワード |
|---|---|---|---|
| 管理者 | 張明（Zhang Ming） | `13800000001` | `Demo@123456` |
| メンバー | 李華（Li Hua） | `13800000002` | `Demo@123456` |
| メンバー | 王敏（Wang Min） | `13800000003` | `Demo@123456` |

- 社員招待コード：`demo88`（管理画面の「設定」で変更可能）
- デモデータのパスワードは `Demo@123456` です。本番運用ではデモデータを削除し、初回起動時に自動生成されるランダムな初期パスワード（`data/initial-admin-password.txt` と `data/initial-member-password.txt`）を確認するか、環境変数 `INITIAL_ADMIN_PASSWORD` / `INITIAL_MEMBER_PASSWORD` で指定してください。パスワードは scrypt のソルト付きハッシュで保存され、メンバー共通パスワードと管理者パスワードは独立して管理画面で変更できます。

> 初めてデプロイする場合は、下の [初回デプロイガイド](#初回デプロイガイド) をご覧ください（初期パスワード、初回ログイン設定、バックアップと復旧）。

### 初回デプロイガイド

初めて起動する場合は、次の手順で進めてください（約 3 分）。

#### 1. 環境の準備
- **Node.js ≥ 18**（`npm` 同梱）をインストールし、`node -v` で確認します
- コードを取得します：`git clone https://github.com/lalass112233/online-meeting-room-booking.git`、または GitHub の **Code → Download ZIP** からダウンロードして解凍します
- 依存関係をインストールします（初回のみ）：`npm install`

#### 2. 初回起動
```bash
npm start          # Windows は start.bat をダブルクリック、Linux / macOS は ./start.sh でも起動できます
```
- 既定の URL：ユーザーアプリ <http://localhost:3456/>、管理画面 <http://localhost:3456/admin.html>
- ポート変更：`PORT=3000 npm start`（Windows PowerShell：`$env:PORT=3000; npm start`）
- データベースの手動作成は不要です。`data/db.json` は初回起動時に自動作成 / 移行され、初期パスワードを生成した場合はコンソールにファイルのパスが表示されます
- `start.bat` / `start.sh` のバナーに表示されるデモアカウントは同梱のデモデータ用です。空のデータベースで初回起動した場合は `data/initial-*.txt` のパスワードを使用してください

#### 3. 体験 / デモモード（同梱データをそのまま使用）
リポジトリにはデモデータ入りの `data/db.json` が同梱されています。起動後、上記のデモアカウント（パスワード `Demo@123456`、招待コード `demo88`）でログインできます。まず機能を試す場合はこのまま利用してください。**実際の運用に公開する前に、必ず手順 4 でパスワードを変更してください。**

#### 4. 本番運用：公開されているデモパスワードをやめる
`Demo@123456` は公開されているため、本番環境では使い続けないでください。次のいずれかを選びます。

**方法 A：デモデータを残したまま、ログイン後すぐに両方のパスワードを変更する**
管理画面 `/admin.html` に `13800000001` / `Demo@123456` でログインし、「ログインパスワード設定」（设置登录密码）で**管理者パスワード**と**社員共通パスワード**を変更します。変更後は `Demo@123456` は使えなくなります。デモの会議室・ユーザー・予約は残るため、必要に応じて後から編集・削除してください。

**方法 B：空のデータベースから開始する（本番運用におすすめ）**
1. `data/db.json` をバックアップして削除します（既存の `data/initial-*.txt` も削除します）
2. `npm start` を実行します。サーバーは新しいデータベースを作成し、ランダムな初期パスワードを 2 つ生成します：
   - `data/initial-admin-password.txt`：管理者ログインパスワード
   - `data/initial-member-password.txt`：社員共通ログインパスワード
3. 起動ログにファイルのパスが表示されます。ファイルは一度だけ生成され、**対応するパスワードの変更に成功すると自動的に削除されます**

**方法 C：環境変数で初期パスワードを指定する（空のデータベースの初回起動のみ有効）**
`data/db.json` を削除した後（または新規デプロイ時）、初回起動前に環境変数を設定します。パスワードは 8 文字以上で英字と数字を両方含める必要があります（条件を満たさない場合は無視され、ランダムなパスワードが生成されます）：
```bash
# Linux / macOS
INITIAL_ADMIN_PASSWORD='Admin@2026' INITIAL_MEMBER_PASSWORD='Staff@2026' npm start
# Windows PowerShell
$env:INITIAL_ADMIN_PASSWORD='Admin@2026'; $env:INITIAL_MEMBER_PASSWORD='Staff@2026'; npm start
```
これらの環境変数は、データベースに有効なパスワードハッシュがまだない場合（初回起動時またはデータベース初期化後）にのみ有効です。

> **既定の管理者携帯番号を変更する**：空のデータベースから開始した場合、既定の管理者アカウント `u1` の携帯番号はデモ用の `13800000001` のままです。管理画面にログイン後、「マイページ → プロフィール編集」（个人中心 → 修改个人信息）を開き、「連絡先」（联系方式）をご自身の 11 桁の携帯番号に変更して保存します（氏名・メール・部署も同時に変更できます）。変更はすぐに反映され、現在のログインは継続されますが、次回からのログインは新しい番号が必要になり、元の `13800000001` は使用できなくなります。番号は他のメンバーと重複できません。携帯番号を変更してもパスワードはリセットされません。パスワードは「ログインパスワード設定」（设置登录密码）で変更してください。

#### 5. 初回ログイン後のチェックリスト
1. <http://localhost:3456/admin.html> を開き、`13800000001` でログインします（空のデータベースでは `data/initial-admin-password.txt` のパスワード、デモモードでは `Demo@123456`）
2. 「ログインパスワード設定」（设置登录密码）で**管理者パスワード**を変更し、続けて**社員共通パスワード**を変更します（変更に成功すると、対応する `data/initial-*.txt` は自動的に削除されます）
3. 「設定 → 組織情報」で組織名・サイト名・招待コードを変更します（既定の `demo88` を置き換えます）。必要に応じて予約ルール・承認モード・SMTP メール通知を設定します
4. 「組織管理 → 連絡先」で既定のデモユーザーを実在の社員に変更するか、不要なデモアカウントを削除します。新しい社員は新しい招待コードでユーザーアプリから自己登録できます
5. 「会議室管理」で会議室とカバー画像を追加・調整します（空のデータベースでは会議室は 0 件です）

#### 6. 日々の運用・バックアップ・復旧
- データは `data/db.json`（業務データとパスワードハッシュ）と `public/uploads/`（アップロード画像）の 2 か所だけです。この 2 つを定期バックアップすれば移行・復元できます
- 停止は `Ctrl + C`。常時稼働には `pm2 start server.js --name meeting-room` または systemd を使用します
- パスワードを忘れた / 初期パスワードファイルを紛失した場合：`data/db.json` をバックアップしたうえで `settings.adminPassword` と `settings.memberPassword` の 2 つのフィールドを削除して再起動すると、新しいランダムな初期パスワードが生成され `data/initial-*.txt` に書き出されます（トークン漏洩が疑われる場合は `adminTokens` と `sessions` もクリアしてください）。バックアップから復元する方法でも構いません

### ディレクトリ構成

```
.
├── server.js              # バックエンドの全処理（認証、予約、承認、書き出し、アップロード、QR コード、SMTP メールなど）
├── data/db.json           # データファイル：設定 / 会議室 / ユーザー / 予約 / 備品 / カルーセル / 部署 / フィードバック
├── public/
│   ├── index.html         # ユーザーアプリの入口
│   ├── admin.html         # 管理画面の入口
│   ├── css/app.css        # ユーザーアプリのスタイル（モバイルファースト + デスクトップ対応）
│   ├── css/admin.css      # 管理画面のスタイル
│   ├── js/app.js          # ユーザーアプリのロジック
│   ├── js/admin.js        # 管理画面のロジック
│   ├── js/i18n.js         # i18n エンジン（言語判定、DOM のリアルタイム翻訳、言語選択カード）
│   ├── js/i18n/           # 辞書：en.js / ja.js / ru.js（キーは中国語の原文）
│   ├── img/login-bg.jpg   # ログイン背景（プログラムで生成した抽象グラデーション）
│   └── uploads/           # 会議室カバーなどのアップロードファイル（初期値は生成されたプレースホルダー）
├── docs/screenshots/      # README 用のプレビュー画像
├── start.sh               # Linux / macOS 用起動スクリプト
├── start.bat              # Windows 用起動スクリプト
└── LICENSE
```

### 主な API エンドポイント

すべてのエンドポイントは JSON を受け取り返します（アップロードは `multipart/form-data`）。メンバーはサーバー発行のセッショントークン（ヘッダー `x-session-token` または `Authorization: Bearer <token>`）で認証され、管理者は `x-admin-token` で認証されます。

- **認証**：`POST /api/admin/login`、`POST /api/admin/logout`、`POST /api/admin/password`、`GET /api/admin/me`、`POST /api/user/login`、`POST /api/auth/logout`
- **設定**：`GET /api/config`、`GET/PUT /api/settings`、`GET /api/stats`、`GET /api/schedule`
- **ユーザー**：`GET/POST /api/users`、`POST /api/users/join`（招待コード登録）、`PUT /api/users/me`、`PUT/DELETE /api/users/:id`、`GET/POST/DELETE /api/departments`
- **会議室**：`GET/POST /api/rooms`、`PUT/DELETE /api/rooms/:id`、`POST /api/rooms/:id/cover`、`GET/POST /api/locks`、`DELETE /api/locks/:id`
- **予約**：`GET/POST /api/bookings`、`PUT/DELETE /api/bookings/:id`、`POST /api/bookings/:id/approve`、`POST /api/bookings/approve-batch`、`POST /api/bookings/cancel-batch`、`GET /api/bookings/export`、`GET /api/bookings/:id/qrcode`
- **メール・ブランド**：`GET/PUT /api/settings/smtp`、`POST /api/settings/smtp/test`、`POST /api/settings/logo`、`DELETE /api/settings/logo`
- **その他**：`GET/POST /api/items`、`GET /api/borrows?mine=1`、`GET/POST /api/borrows`、`POST /api/borrows/:id/return`、`GET/POST /api/carousel`、`POST /api/carousel/reorder`、`POST /api/upload`、`GET/POST /api/feedbacks`、`PUT /api/feedbacks/:id`

### デプロイのヒント

- ポート変更：`PORT=8080 npm start`
- バックグラウンド実行：`pm2 start server.js --name meeting-room`、または systemd を設定
- Nginx のリバースプロキシ時は `client_max_body_size 50m;` を推奨（カバー画像やフィードバック写真のアップロード用）
- データは `data/db.json` と `public/uploads/` に集約されています。定期的にバックアップすれば移行できます

### 補足

- 本プロジェクトは独自実装のデモ / 学習用プロジェクトです。UI のスタイルは類似の会議室予約製品を参考にしていますが、そのソースコードや素材は使用していません。ログイン背景と会議室カバーはプログラムで生成した抽象イラストです。
- データ保存は単一の JSON ファイルであり、小〜中規模チームやデモに適しています。高並列の本番環境ではデータベースの利用を推奨します。

### ライセンス

[MIT](./LICENSE)

---

## Русский

**Система бронирования переговорных комнат**

Лёгкая и готовая к запуску **система бронирования и управления переговорными комнатами** на Node.js + Express с хранением данных в JSON-файле и фронтендом на чистом JavaScript без сборки (мобильное веб-приложение для пользователей и административная консоль — два одностраничных приложения). Не требует базы данных и сборщика — достаточно выполнить `npm start`.

> Все названия организаций, имена, телефонные номера, коды приглашения, бронирования и изображения в репозитории — **вымышленные демонстрационные данные**. Их можно использовать для доработки и демонстрации.

### Скриншоты

![Главная страница публичной версии (десктоп)](docs/screenshots/home-desktop.png)

<p align="center">
  <img src="docs/screenshots/home-mobile.png" width="320" alt="Главная страница публичной версии (мобильная версия)">
</p>

### Возможности

#### Мультиязычный интерфейс (简体中文 / English / 日本語 / Русский)
- **Переключение в один клик**: значок глобуса в верхней панели приложения и выпадающие списки на странице входа администратора и в боковой панели открывают карточку выбора языка — все четыре языка переключаются мгновенно, без перезагрузки, активный выделяется.
- **Автоопределение языка ОС**: при первом посещении определяется язык браузера/ОС (`navigator.languages`): `zh-*` → китайский (упрощённый), `ja-*` → японский, `ru-*` → русский, `en-*` и все остальные → English.
- **Запоминание выбора**: ручной выбор сохраняется в `localStorage.lang` и используется при следующих визитах; язык можно задать и через URL, например `/?lang=ja` или `/admin.html?lang=ru`.
- **Полный охват**: кнопки, формы, модальные окна, уведомления, диалоги `alert/confirm/prompt`, текст на Canvas (постеры конференций и экспортируемые изображения), а также атрибуты `placeholder/title/aria-label`. Отсутствующие японские/русские строки автоматически заменяются английскими.

#### Пользовательское приложение (`/`)
- **Гостевой режим**: просмотр карусели и объявлений, ознакомление с приветственным экраном; при нажатии «Забронировать» предлагается войти.
- **Настройка бренда**: администратор может изменить название сайта (до 24 символов) и загрузить логотип (JPG/PNG/GIF/WEBP, ≤ 2 МБ) в разделе «Правила бронирования и организация». Бренд применяется к верхней панели, страницам входа и регистрации, заголовку браузера, странице входа администратора и боковой панели; логотип «会» по умолчанию можно восстановить в любой момент.
- **Гостевое бронирование (переключатель)**: при включении *Открыть гостевой доступ* незарегистрированные посетители могут просматривать все бронирования и бронировать переговорные. Обязательно указываются имя и 11-значный номер телефона (`guest: true`; номера скрыты от гостей). По умолчанию отключено.
- **Регистрация / присоединение к организации**: самостоятельная регистрация по коду приглашения, имени и номеру телефона; автоматический вход и возврат на исходную страницу.
- **Вход**: номер телефона + общий пароль организации (аутентификация по серверным токенам сессий; сервер не доверяет переданному клиентом ID пользователя).
- **Главная панель**: карусель, строка уведомлений, карточки статистики (бронирования за сегодня / переговорные / сотрудники / всего часов), встречи на сегодня и сетка переговорных.
- **Список переговорных**: полоса дат на 7 дней, поиск, карточки с обложками, статусы «свободна / занята», шкала интервалов, формируемая по настроенному времени работы и шагу слотов (15/30/60 мин; клик предзаполняет интервал, поддерживается время открытия не только на целый час).
- **Карточка переговорной**: список оборудования, выбор интервалов (клик или перетаскивание, шаг берётся из настроек), бронирования на 7 дней, QR-код переговорной.
- **Обзор расписания**: по переговорным, таймлайн по дням, недельная сетка одной переговорной или матрица нескольких переговорных; экспорт в изображение и Excel; переключение недель.
- **Уведомления по почте (SMTP)**: в разделе «Организация → Напоминания по почте» настраиваются сервер SMTP, порт, шифрование, аккаунт, код авторизации и отправитель; доступны отправка тестового письма и журнал последних отправок. После настройки автоматически отправляются подтверждение бронирования, уведомление о необходимости согласования, результат согласования, уведомление об отмене и напоминание перед началом встречи (по умолчанию за 15 минут, настраивается). Сотрудники привязывают личную почту в разделе «Профиль → Напоминания по почте».
- **Процесс бронирования**: выбор непрерывных интервалов в карточке переговорной → отдельная страница бронирования (карточка переговорной, дата/время/длительность, тема, заметки, число участников; гостям нужно указать имя и телефон; переключатель пакетного бронирования для ежедневного/еженедельного повторения) → «Забронировать» открывает страницу деталей бронирования: баннер напоминания, статус, полная информация (в строке переговорной — «Изменить бронирование»), копирование ссылки для ПК и нижние действия «Копировать информацию / Поделиться встречей» (копирование текста, создание и сохранение постера встречи в PNG, отправка ссылки / системный шаринг). Поддерживаются прямые ссылки `/?booking=<id>`.
- **Профиль**: карточка пользователя, код приглашения, быстрые переходы к бронированиям и инвентарю, мои бронирования, мои сервисы, настройки, выход; администратор дополнительно видит вход в панель управления.
- **Мои бронирования**: все / ожидают согласования / предстоящие / идут сейчас / завершённые / просроченные / отменённые — только собственные.
- **Прочее**: получение инвентаря (выдача/возврат сразу меняют остаток и сохраняют историю), обратная связь (обычные отзывы и оценки после встреч хранятся на сервере, администратор может оставить комментарий), напоминания по почте, приглашение сотрудников, преимущества участника, редактирование профиля.

#### Панель администратора (`/admin.html`)
- **Вход**: экран входа с разделением на две части (телефон + пароль, «запомнить меня»).
- **Панель управления**: ключевые показатели, динамика за 7 дней, обзор организации, расписание на сегодня, задачи и согласования.
- **Обзор расписания**: недельные сетки одной/нескольких переговорных, таймлайн по дням с индикатором текущего времени, вид по переговорным; экспорт в изображение / Excel; блокировка постоянных ежедневных интервалов.
- **Управление переговорными**: список (подробности при наведении), сортировка, создание/редактирование, загрузка обложки. В карточке переговорной — таймлайн 7 дней × 30 минут: **проведите мышью по непрерывным интервалам, чтобы сразу создать бронирование**, а также список бронирований (фильтр / страницы / экспорт / текст для пересылки / постер (такой же постер встречи, как в приложении, PNG) / печать).
- **Управление бронированиями**: все бронирования, ожидающие согласования, массовое подтверждение/отклонение (с причиной), отмена, создание бронирования; список с постраничным выводом (10/20/50 строк), а ожидающие согласования бронирования по истечении времени начала автоматически помечаются как «просрочено».
- **Управление инвентарём**: поля учёта (тип / код / бренд / серийный номер / предупреждение о низком остатке / статус); доступны выдача/возврат из панели, история выдач и количество выданного.
- **Организация**: справочник контактов, структура подразделений, экспорт сотрудников, постер с приглашением.
- **Настройки**: информация об организации, правила бронирования (дней вперёд / время работы / шаг слотов / время предварительной блокировки), режимы согласования (`none` / `one` / `two`), настройки участников, карусель (до 5 изображений, перетаскивание, предпросмотр), напоминания по почте, работа с отзывами после встреч, отдельная страница «Обратная связь» (фильтры все / в ожидании / обработано и комментарий администратора).
- **Верхняя панель**: меню организации (переименование и др.) и меню аккаунта (профиль / редактирование / смена пароля / ПК-версия / выход).

### Быстрый старт

Требование: **Node.js ≥ 18**

```bash
git clone https://github.com/lalass112233/online-meeting-room-booking.git
cd online-meeting-room-booking
npm install
npm start
```

- Приложение для пользователей: <http://localhost:3456/>
- Панель администратора: <http://localhost:3456/admin.html>
- Порт по умолчанию — `3456`, изменяется переменной окружения `PORT`: `PORT=3000 npm start`

#### Демо-аккаунты

| Роль | Имя | Телефон | Пароль |
|---|---|---|---|
| Администратор | Чжан Мин (张明) | `13800000001` | `Demo@123456` |
| Сотрудник | Ли Хуа (李华) | `13800000002` | `Demo@123456` |
| Сотрудник | Ван Минь (王敏) | `13800000003` | `Demo@123456` |

- Код приглашения сотрудника: `demo88` (можно изменить в «Настройках» панели администратора).
- В демо-данных используется фиксированный пароль `Demo@123456`. Для рабочей эксплуатации удалите демо-данные и используйте случайные начальные пароли, создаваемые при первом запуске (`data/initial-admin-password.txt` и `data/initial-member-password.txt`), либо задайте их переменными окружения `INITIAL_ADMIN_PASSWORD` / `INITIAL_MEMBER_PASSWORD`. Пароли хранятся как хеши scrypt с солью; общий пароль сотрудников не зависит от пароля администратора, оба можно изменить в панели управления.

> Впервые развёртываете проект? Смотрите [Руководство по первому развёртыванию](#руководство-по-первому-развёртыванию) ниже: начальные пароли, настройка после первого входа, резервное копирование и восстановление.

### Руководство по первому развёртыванию

Чтобы впервые запустить проект, выполните шаги ниже (около 3 минут).

#### 1. Подготовка окружения
- Установите **Node.js ≥ 18** (вместе с `npm`) и проверьте: `node -v`
- Получите код: `git clone https://github.com/lalass112233/online-meeting-room-booking.git` или нажмите **Code → Download ZIP** на GitHub и распакуйте архив
- Установите зависимости (только в первый раз): `npm install`

#### 2. Первый запуск
```bash
npm start          # или двойной клик по start.bat в Windows, либо ./start.sh в Linux / macOS
```
- Адреса по умолчанию: пользовательское приложение <http://localhost:3456/>, панель администратора <http://localhost:3456/admin.html>
- Смена порта: `PORT=3000 npm start` (Windows PowerShell: `$env:PORT=3000; npm start`)
- Создавать базу вручную не нужно: `data/db.json` автоматически создаётся / мигрируется при первом запуске; при генерации начальных паролей в консоли выводятся пути к файлам
- Демо-аккаунт в баннере `start.bat` / `start.sh` относится только к встроенным демо-данным; при запуске на пустой базе используйте пароли из `data/initial-*.txt`

#### 3. Режим ознакомления / демо (использовать встроенные данные)
В репозитории уже есть `data/db.json` с демо-данными. Запустите сервер и войдите под демо-аккаунтами выше (пароль `Demo@123456`, код приглашения `demo88`). Это самый быстрый способ познакомиться с функциями. **Перед реальной эксплуатацией обязательно смените пароли, как описано в разделе 4.**

#### 4. Рабочая эксплуатация: отказаться от публичного демо-пароля
Пароль `Demo@123456` общедоступен, поэтому в рабочей среде его нельзя оставлять. Выберите один из вариантов:

**Вариант A — оставить демо-данные, но сразу сменить оба пароля**
Войдите в `/admin.html` как `13800000001` / `Demo@123456`, откройте «Пароль для входа» (设置登录密码) и смените **пароль администратора** и **общий пароль сотрудников**. После смены `Demo@123456` перестанет работать. Демо-переговорные, пользователи и бронирования останутся — при необходимости отредактируйте или удалите их позже.

**Вариант B — начать с пустой базы данных (рекомендуется для рабочей эксплуатации)**
1. Сделайте резервную копию и удалите `data/db.json` (а также существующие `data/initial-*.txt`)
2. Выполните `npm start`. Сервер создаст новую базу и сгенерирует два случайных начальных пароля:
   - `data/initial-admin-password.txt` — пароль администратора
   - `data/initial-member-password.txt` — общий пароль сотрудников
3. В логе запуска будут указаны пути к файлам; файлы создаются один раз и **автоматически удаляются после смены соответствующего пароля**

**Вариант C — задать начальные пароли переменными окружения (только для пустой базы)**
После удаления `data/db.json` (или при новом развёртывании) задайте переменные перед первым запуском. Пароль должен быть не короче 8 символов и содержать и буквы, и цифры; иначе он игнорируется и генерируется случайный пароль:
```bash
# Linux / macOS
INITIAL_ADMIN_PASSWORD='Admin@2026' INITIAL_MEMBER_PASSWORD='Staff@2026' npm start
# Windows PowerShell
$env:INITIAL_ADMIN_PASSWORD='Admin@2026'; $env:INITIAL_MEMBER_PASSWORD='Staff@2026'; npm start
```
Переменные действуют только тогда, когда в базе ещё нет действительного хеша пароля, то есть при первом запуске или после сброса базы.

> **Смена номера телефона администратора по умолчанию**: при старте с пустой базы за администратором `u1` сохраняется демо-номер `13800000001`. После входа в панель управления откройте «Личный кабинет → Редактировать профиль» (个人中心 → 修改个人信息), замените «Контактный телефон» (联系方式) на свой 11-значный номер и сохраните (имя, email и отдел можно изменить там же). Изменение действует сразу: текущий вход сохраняется, для следующих входов нужен новый номер, а старый `13800000001` перестаёт работать; номер не должен совпадать с номером другого сотрудника. Смена номера не сбрасывает пароли — пароли меняются в разделе «Пароль для входа» (设置登录密码).

#### 5. Что сделать после первого входа
1. Откройте <http://localhost:3456/admin.html> и войдите как `13800000001`: на пустой базе — с паролем из `data/initial-admin-password.txt`, в демо-режиме — с `Demo@123456`.
2. Откройте «Пароль для входа» (设置登录密码), смените **пароль администратора**, затем **общий пароль сотрудников** (после успешной смены соответствующие файлы `data/initial-*.txt` удаляются автоматически).
3. В разделе «Настройки → Организация» измените название организации, название сайта и код приглашения (замените `demo88`); при необходимости настройте правила бронирования, режим согласования и SMTP-уведомления.
4. В разделе «Организация → Справочник» замените демо-пользователей на реальных сотрудников или удалите лишние демо-аккаунты; новые сотрудники могут сами зарегистрироваться в пользовательском приложении по новому коду приглашения.
5. В разделе «Переговорные» создайте или настройте переговорные комнаты и обложки (в пустой базе список переговорных пуст).

#### 6. Повседневная работа, резервное копирование и восстановление
- Все данные находятся в двух местах: `data/db.json` (бизнес-данные и хеши паролей) и `public/uploads/` (загруженные изображения); регулярно копируйте эти два пути, чтобы переносить или восстанавливать систему.
- Остановка — `Ctrl + C`; для постоянной работы используйте `pm2 start server.js --name meeting-room` или systemd.
- Забыли пароль / потеряли файл начального пароля: сделайте копию `data/db.json`, удалите из него поля `settings.adminPassword` и `settings.memberPassword` и перезапустите сервер — он сгенерирует новые случайные начальные пароли и запишет их в `data/initial-*.txt` (если есть подозрение на утечку токенов, также очистите `adminTokens` и `sessions`). Либо восстановите резервную копию.

### Структура проекта

```
.
├── server.js              # Вся серверная логика (авторизация, бронирование, согласование, экспорт, загрузка, QR-коды, SMTP-почта и др.)
├── data/db.json           # Файл данных: настройки / переговорные / пользователи / бронирования / инвентарь / карусель / подразделения / отзывы
├── public/
│   ├── index.html         # Точка входа пользовательского приложения
│   ├── admin.html         # Точка входа панели администратора
│   ├── css/app.css        # Стили приложения (mobile-first с адаптацией под десктоп)
│   ├── css/admin.css      # Стили панели администратора
│   ├── js/app.js          # Логика пользовательского приложения
│   ├── js/admin.js        # Логика панели администратора
│   ├── js/i18n.js         # Ядро i18n (определение языка, перевод DOM в реальном времени, выбор языка)
│   ├── js/i18n/           # Словари: en.js / ja.js / ru.js (ключи — исходные строки на китайском)
│   ├── img/login-bg.jpg   # Фон страницы входа (программно сгенерированный абстрактный градиент)
│   └── uploads/           # Загруженные файлы, например обложки переговорных (по умолчанию сгенерированные заглушки)
├── docs/screenshots/      # Скриншоты для README
├── start.sh               # Скрипт запуска для Linux / macOS
├── start.bat              # Скрипт запуска для Windows
└── LICENSE
```

### Основные эндпоинты API

Все эндпоинты принимают и возвращают JSON (загрузка файлов — `multipart/form-data`). Сотрудники аутентифицируются серверными токенами сессий (заголовок `x-session-token` или `Authorization: Bearer <token>`), администраторы — через `x-admin-token`.

- **Аутентификация**: `POST /api/admin/login`, `POST /api/admin/logout`, `POST /api/admin/password`, `GET /api/admin/me`, `POST /api/user/login`, `POST /api/auth/logout`
- **Конфигурация**: `GET /api/config`, `GET/PUT /api/settings`, `GET /api/stats`, `GET /api/schedule`
- **Пользователи**: `GET/POST /api/users`, `POST /api/users/join` (регистрация по коду приглашения), `PUT /api/users/me`, `PUT/DELETE /api/users/:id`, `GET/POST/DELETE /api/departments`
- **Переговорные**: `GET/POST /api/rooms`, `PUT/DELETE /api/rooms/:id`, `POST /api/rooms/:id/cover`, `GET/POST /api/locks`, `DELETE /api/locks/:id`
- **Бронирования**: `GET/POST /api/bookings`, `PUT/DELETE /api/bookings/:id`, `POST /api/bookings/:id/approve`, `POST /api/bookings/approve-batch`, `POST /api/bookings/cancel-batch`, `GET /api/bookings/export`, `GET /api/bookings/:id/qrcode`
- **Почта и брендинг**: `GET/PUT /api/settings/smtp`, `POST /api/settings/smtp/test`, `POST /api/settings/logo`, `DELETE /api/settings/logo`
- **Прочее**: `GET/POST /api/items`, `GET /api/borrows?mine=1`, `GET/POST /api/borrows`, `POST /api/borrows/:id/return`, `GET/POST /api/carousel`, `POST /api/carousel/reorder`, `POST /api/upload`, `GET/POST /api/feedbacks`, `PUT /api/feedbacks/:id`

### Развёртывание

- Смена порта: `PORT=8080 npm start`
- Запуск в фоне: `pm2 start server.js --name meeting-room` или настройка systemd.
- За Nginx рекомендуется указать `client_max_body_size 50m;` (для загрузки обложек и фотографий к отзывам).
- Все данные находятся в `data/db.json` и `public/uploads/` — регулярно делайте резервные копии, чтобы переносить систему.

### Примечания

- Это самостоятельный демонстрационный / учебный проект. Стиль интерфейса вдохновлён похожими продуктами для бронирования переговорных, но исходный код и материалы третьих лиц не используются; фон страницы входа и обложки переговорных — программно сгенерированные абстрактные иллюстрации.
- Хранение в одном JSON-файле подходит для небольших команд и демонстраций; для высоконагруженной эксплуатации рекомендуется использовать базу данных.

### Лицензия

[MIT](./LICENSE)
