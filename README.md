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

所有接口均为 JSON（上传为 `multipart/form-data`）。会员端通过请求头 `x-user-id` 标识身份，管理端通过 `x-admin-token` 鉴权。

- **鉴权**：`POST /api/admin/login`、`POST /api/admin/logout`、`POST /api/admin/password`、`GET /api/admin/me`、`POST /api/user/login`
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

All endpoints accept and return JSON (uploads use `multipart/form-data`). Members are identified by the `x-user-id` request header; admins are authenticated with `x-admin-token`.

- **Auth**: `POST /api/admin/login`, `POST /api/admin/logout`, `POST /api/admin/password`, `GET /api/admin/me`, `POST /api/user/login`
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

すべてのエンドポイントは JSON を受け取り返します（アップロードは `multipart/form-data`）。メンバーは `x-user-id` ヘッダーで識別され、管理者は `x-admin-token` で認証されます。

- **認証**：`POST /api/admin/login`、`POST /api/admin/logout`、`POST /api/admin/password`、`GET /api/admin/me`、`POST /api/user/login`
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

Все эндпоинты принимают и возвращают JSON (загрузка файлов — `multipart/form-data`). Сотрудники идентифицируются заголовком `x-user-id`, администраторы аутентифицируются через `x-admin-token`.

- **Аутентификация**: `POST /api/admin/login`, `POST /api/admin/logout`, `POST /api/admin/password`, `GET /api/admin/me`, `POST /api/user/login`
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
