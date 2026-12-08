"use strict";
const tg = window.Telegram ? window.Telegram.WebApp : null;
/* Telegram-mos dialoglar: iOS WebView'da window.confirm/prompt ishonchsiz */
/* animatsiyali ochilish (admin.html dagi CSS/SVG) */
function udSplashEnd() {
  const c = document.getElementById("udCurtain");
  if (!c || c.classList.contains("out")) return;
  c.classList.add("out");
  let gone = false;
  const rm = () => { if (gone) return; gone = true; try { c.remove(); } catch (_) {} };
  c.addEventListener("transitionend", e => { if (e.target === c) rm(); });
  setTimeout(rm, 750);
}
function udConfirm(msg) {
  return new Promise(res => {
    try { if (tg && tg.showConfirm && tg.isVersionAtLeast && tg.isVersionAtLeast("6.2")) { tg.showConfirm(String(msg).slice(0, 250), ok => res(!!ok)); return; } } catch (e) {}
    try { res(window.confirm(msg)); } catch (e) { res(false); }
  });
}
function udPrompt(title, placeholder) {
  return new Promise(res => {
    openModal(`<h3 style="font-size:15px;margin-bottom:10px">${esc(title)}</h3>
      <input id="udPromptIn" placeholder="${esc(placeholder || "")}" style="margin-bottom:10px">
      <div style="display:flex;gap:8px"><button class="btn" id="udPromptOk">✅ OK</button><button class="btn-sm btn-err" id="udPromptNo">Bekor</button></div>`);
    const inp = el("udPromptIn");
    setTimeout(() => inp && inp.focus(), 60);
    el("udPromptOk").onclick = () => { const v = inp.value; closeModal(); res(v); };
    el("udPromptNo").onclick = () => { closeModal(); res(null); };
    inp.onkeydown = e => { if (e.key === "Enter") el("udPromptOk").click(); };
  });
}
const params = new URLSearchParams(location.search);
// Self-hosted (own HTTPS origin, e.g. <ip>.sslip.io): the API is same-origin. github.io mirror keeps the old tunnel/localStorage logic.
const SELF_HOSTED = location.protocol === "https:" && !/(^|\.)github\.io$/i.test(location.hostname);
let API_BASE = (params.get("api") || (SELF_HOSTED ? location.origin : localStorage.getItem("ud_api_base")) || "").replace(/\/+$/, "");
if (params.get("api")) localStorage.setItem("ud_api_base", API_BASE);

let token = localStorage.getItem("ud_admin_token") || "";
let adminInfo = JSON.parse(localStorage.getItem("ud_admin_info") || "null");
let curTab = "stats";
let statsSub = "sales"; // sales | kpi | reviews
let sysSub = "team"; // team | store | promos | topics
let statPeriod = "month"; // today | week | month | year | custom
let statFrom = "";
let statTo = "";
let statCat = "all";
let prodQ = "";
let prodFilter = "all";
let prodLimit = 40;
let orderFilter = "all";
let payPeriod = "all"; // all | today | week | month | 3month | year | custom
let payFrom = "";
let payTo = "";
let payStatus = "all"; // all | pending | approved | refunded | rejected
let payQuery = "";
let expandedOrders = new Set();
let admCalcMode = "plintus";
let activeChatUid = 0;
let chatFilterStaff = "";
let cache = { stats: null, analytics: null, staffKpi: [], staffAccounts: [], botUsers: [], products: [], categories: [], orders: [], payments: [], chats: [], departments: [], drivers: [], stickers: null, news: [], storeSettings: {}, topics: {}, promos: [] };
let pendingImg = null;

const el = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmtSum = n => Math.round(n || 0).toLocaleString("ru-RU").replace(/[\s\u00A0,]+/g, " ") + " so'm";
const isOwner = () => !adminInfo || (adminInfo.role || "owner") === "owner";
const isDriver = () => Boolean(adminInfo && adminInfo.role === "driver");
/* ─── Rol matritsasi (server /api/me dan keladi) ─── */
const ROLE_LABELS = { owner: "Bosh Admin", manager: "Menejer", sales: "Sotuvchi", accountant: "Hisobchi", warehouse: "Omborchi" };
const ROLE_ICONS = { owner: "👑", manager: "🧭", sales: "🛒", accountant: "🧾", warehouse: "📦" };
const SALES_PERMS = ["self","stats.view","products.view","orders.view","orders.update","payments.view","payments.review","drivers.view","news.view","settings.view","password","kpi.view","chats.view","chats.reply","promo.share","calc.use"];
let myPerms = null, mySrole = "sales";
const can = p => isOwner() || (myPerms || SALES_PERMS).includes(p);
const myRoleKey = () => isOwner() ? "owner" : (mySrole || "sales");
async function loadMyPerms() {
  if (isOwner() || isDriver()) return;
  try {
    const r = await api("/api/me");
    myPerms = r.perms || null; mySrole = r.srole || "sales";
    if (adminInfo) adminInfo.srole = mySrole;
    renderRoleNav();
    const sub = el("hdrSub");
    if (sub && adminInfo) udSetHdrSub(ROLE_ICONS[mySrole] || "👤", ROLE_LABELS[mySrole] || "Hodim", adminInfo.full_name || adminInfo.username);
    if (!navAllowed(curTab)) goTab(firstAllowedTab());
  } catch (_) {}
}
const NAV_PERM = { orders: "orders.view", payments: "payments.view", chats: "chats.view", products: "products.view", calc: "calc.use" };
const navAllowed = t => isOwner() || t === "driver" || !NAV_PERM[t] || can(NAV_PERM[t]);
const firstAllowedTab = () => ["orders", "payments", "chats", "products", "calc"].find(navAllowed) || "calc";

const TAB_TITLES = { stats: "Nazorat", chats: "Mijoz Chatlari", products: "Katalog", orders: "Zakazlar", payments: "To'lov cheklari", depts: "Tizim", calc: "Kalkulyator" };
const STATUS_META = {
  new: ["🆕 Yangi", "b-new"],
  accepted: ["✅ Qabul qilindi", "b-ok"],
  shipping: ["🚚 Yo'lda", "b-warn"],
  pending_client: ["⏳ Mijoz kutilmoqda", "b-warn"],
  done: ["🏁 Yetkazildi", "b-ok"],
  cancelled: ["❌ Bekor", "b-err"],
};

/* ═══ v40 · Ikonkalar: emoji "stikerlar" o'rniga chiziqli SVG + tungi rejim ═══
   Emoji matnlar runtime'da almashtiriladi (MutationObserver). Foydalanuvchi matnlari
   (chat, mijoz ismi, mahsulot nomi, sharh, yangilik matni...) [data-raw] ichida — tegilmaydi. */
const UD_IC = {
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  hourglass: '<path d="M6 2.5h12M6 21.5h12M7.5 2.5v3.7a2 2 0 0 0 .6 1.4L12 11.5l3.9-3.9a2 2 0 0 0 .6-1.4V2.5M7.5 21.5v-3.7a2 2 0 0 1 .6-1.4l3.9-3.9 3.9 3.9a2 2 0 0 1 .6 1.4v3.7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="m5.7 5.7 12.6 12.6"/>',
  dot: '<circle cx="12" cy="12" r="4.5" fill="currentColor" stroke="none"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21v-1a5.5 5.5 0 0 1 5.5-5.5h4a5.5 5.5 0 0 1 5.5 5.5v1"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20v-.5A5 5 0 0 1 7.5 14.5h3a5 5 0 0 1 5 5v.5M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.7a5 5 0 0 1 3 4.6v.7"/>',
  "user-check": '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20v-.5A5 5 0 0 1 7.5 14.5h3a5 5 0 0 1 5 5v.5M15.5 10.5l2 2 4-4"/>',
  heart: '<path d="M19.5 13.6C21 12 22 10.6 22 8.6A5 5 0 0 0 17 3.6c-1.9 0-3.2.7-5 2.5-1.8-1.8-3.1-2.5-5-2.5a5 5 0 0 0-5 5c0 2 1 3.4 2.5 5L12 21z"/>',
  package: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8M7.5 5.5l9 5"/>',
  truck: '<path d="M14 17V6H2v11h2.5M9.5 17h5M19.5 17H22v-4.5L18.5 9H14"/><circle cx="7" cy="17" r="2.2"/><circle cx="17" cy="17" r="2.2"/>',
  car: '<path d="M5 10.5 6.6 6.3A2 2 0 0 1 8.5 5h7a2 2 0 0 1 1.9 1.3l1.6 4.2"/><rect x="3" y="10.5" width="18" height="7" rx="2"/><path d="M7 14h.01M17 14h.01M6 17.5V20M18 17.5V20"/>',
  trash: '<path d="M3.5 6h17M9 6V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V6M18.5 6l-.8 13.1a2 2 0 0 1-2 1.9H8.3a2 2 0 0 1-2-1.9L5.5 6M10 10.5v6M14 10.5v6"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6.5 15h4"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8M17.5 5.5l3 3M14.5 8.5l2 2"/>',
  message: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2.5 21.5z"/>',
  star: '<path d="M12 3l2.47 6.2 6.66.43-5.14 4.27 1.65 6.47L12 16.8l-5.64 3.57 1.65-6.47-5.14-4.27 6.66-.43z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  camera: '<path d="M14.5 4h-5L7.5 7H4.5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h15a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3.5"/>',
  megaphone: '<path d="M3 10v4l14 5.5v-15zM7 15.4v.9a2.7 2.7 0 0 0 5.4 0v-.5M20.5 9.5v5"/>',
  wallet: '<path d="M18 7V5a1.5 1.5 0 0 0-1.5-1.5H5A2 2 0 0 0 3 5.5v13A2 2 0 0 0 5 20.5h14a2 2 0 0 0 2-2v-9A2 2 0 0 0 19 7.5H5A2 2 0 0 1 3 5.5"/><path d="M16.5 14h.01"/>',
  banknote: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  dollar: '<path d="M12 2.5v19M16.5 6H10a3 3 0 0 0 0 6h4a3 3 0 0 1 0 6H6.5"/>',
  crown: '<path d="m3 7.5 4.5 4L12 5l4.5 6.5 4.5-4-2 9.5H5z"/><path d="M5 20.5h14"/>',
  flag: '<path d="M5 21.5V4M5 15s1.2-1 4-1 4.5 2 7 2 3-.7 3-.7V4.3s-.8.7-3 .7-4.5-2-7-2-4 1-4 1"/>',
  chart: '<path d="M3.5 3.5v15a2 2 0 0 0 2 2h15M8.5 16.5v-4M13 16.5V8M17.5 16.5v-6"/>',
  "trend-up": '<path d="m21.5 7-8 8-5-5-6 6"/><path d="M15.5 7h6v6"/>',
  "trend-down": '<path d="m21.5 17-8-8-5 5-6-6"/><path d="M15.5 17h6v-6"/>',
  calendar: '<rect x="3.5" y="4.5" width="17" height="16.5" rx="2"/><path d="M16 2.5v4M8 2.5v4M3.5 10h17"/>',
  clipboard: '<rect x="8.5" y="2.5" width="7" height="4" rx="1"/><path d="M15.5 4.5h2a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2h2M9 12h6M9 16h4"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  download: '<path d="M20.5 15v3.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V15M7.5 10.5l4.5 4.5 4.5-4.5M12 15V3.5"/>',
  upload: '<path d="M20.5 15v3.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V15M16.5 8 12 3.5 7.5 8M12 3.5V15"/>',
  mail: '<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="m3 6.5 9 6.5 9-6.5"/>',
  eraser: '<path d="m7 21-4.3-4.3a1.5 1.5 0 0 1 0-2.1L13.6 3.7a1.5 1.5 0 0 1 2.1 0l4.6 4.6a1.5 1.5 0 0 1 0 2.1L11 21zM21 21H7M8.5 9.5l6 6"/>',
  receipt: '<path d="M5 2.5h14v19l-2.3-1.4-2.4 1.4-2.3-1.4-2.3 1.4-2.4-1.4L5 21.5z"/><path d="M9 7.5h6M9 11.5h6M9 15.5h3.5"/>',
  sparkle: '<path d="M12 3.5l1.7 5a2 2 0 0 0 1.3 1.3l5 1.7-5 1.7a2 2 0 0 0-1.3 1.3l-1.7 5-1.7-5A2 2 0 0 0 9 13.2L4 11.5l5-1.7a2 2 0 0 0 1.3-1.3z"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  "eye-off": '<path d="M10.6 5.1Q11.3 5 12 5c6.4 0 10 7 10 7a17 17 0 0 1-2.4 3.3M6.7 6.7C3.7 8.6 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.3-1.7"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18"/>',
  phone: '<path d="M5 3h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 5.1 5.1l1.4-2.3 4.5 1.8V17a2 2 0 0 1-2 2A15 15 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  briefcase: '<rect x="2.5" y="7" width="19" height="13.5" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2.5 13h19"/>',
  pin: '<path d="M19.5 10c0 5-7.5 11.5-7.5 11.5S4.5 15 4.5 10a7.5 7.5 0 0 1 15 0z"/><circle cx="12" cy="10" r="2.8"/>',
  landmark: '<path d="M3 21h18M5 18h14M6.5 18v-7M10.2 18v-7M13.8 18v-7M17.5 18v-7M12 3l8 5H4z"/>',
  pen: '<path d="M12 20.5h8.5M16.4 3.6a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  flask: '<path d="M9 3h6M10 3v6.2L4.6 18.5A1.7 1.7 0 0 0 6.1 21h11.8a1.7 1.7 0 0 0 1.5-2.5L14 9.2V3M7.3 15h9.4"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  pencil: '<path d="M16.5 3.5a2.5 2.5 0 0 1 3.5 3.5L7.5 19.5 3 21l1.5-4.5z"/><path d="m14.5 5.5 4 4"/>',
  file: '<path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z"/><path d="M14 2.5V8h5.5M8.5 13h7M8.5 17h4.5"/>',
  send: '<path d="M21.5 2.5 10.5 13.5M21.5 2.5l-7 19-4-8-8-4z"/>',
  droplet: '<path d="M12 2.7 6.3 8.4a8 8 0 1 0 11.4 0z"/>',
  ticket: '<path d="M2.5 9a3 3 0 0 0 0 6v2a2 2 0 0 0 2 2h15a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2h-15a2 2 0 0 0-2 2z"/><path d="M13.5 5v2M13.5 11v2M13.5 17v2"/>',
  shield: '<path d="M12 21.5s8-3.5 8-10V5l-8-3-8 3v6.5c0 6.5 8 10 8 10z"/>',
  unlock: '<rect x="3.5" y="11" width="17" height="10.5" rx="2"/><path d="M7.5 11V7a4.5 4.5 0 0 1 8.8-1.3"/>',
  lock: '<rect x="3.5" y="11" width="17" height="10.5" rx="2"/><path d="M7.5 11V7a4.5 4.5 0 0 1 9 0v4"/>',
  cart: '<circle cx="9" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/><path d="M2.5 3h2.6l2.4 11.2a2 2 0 0 0 2 1.6h8a2 2 0 0 0 2-1.5L21 7H6"/>',
  gear: '<path d="M18.74 9.46 21.41 10.09V13.91L18.74 14.54 18.56 14.97 20 17.3 17.3 20 14.97 18.56 14.54 18.74 13.91 21.41H10.09L9.46 18.74 9.03 18.56 6.7 20 4 17.3 5.44 14.97 5.26 14.54 2.59 13.91V10.09L5.26 9.46 5.44 9.03 4 6.7 6.7 4 9.03 5.44 9.46 5.26 10.09 2.59H13.91L14.54 5.26 14.97 5.44 17.3 4 20 6.7 18.56 9.03z"/><circle cx="12" cy="12" r="3"/>',
  calculator: '<rect x="4.5" y="2.5" width="15" height="19" rx="2"/><path d="M8 6.5h8M8 11h.01M12 11h.01M16 11h.01M8 14.5h.01M12 14.5h.01M16 14.5h.01M8 18h.01M12 18h.01M16 18h.01"/>',
  newspaper: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h5v4H7zM15 8.5h2M15 11.5h2M7 16h10"/>',
  tag: '<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><circle cx="7.5" cy="7.5" r="1.3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.5-4.5"/>',
  store: '<path d="M4 4h16l1 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M5 11.5V20h14v-8.5M10 20v-5h4v5"/>',
  hash: '<path d="M4.5 9h15M4.5 15h15M10 3.5 8 20.5M16 3.5l-2 17"/>',
  idcard: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16a3 3 0 0 1 6 0M14.5 10h4M14.5 14h3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="m10 8.5 5.5 3.5-5.5 3.5z"/>',
  award: '<circle cx="12" cy="8.5" r="5.5"/><path d="M8.5 13 7.5 21.5l4.5-2.7 4.5 2.7-1-8.5"/>',
  bell: '<path d="M6 8.5a6 6 0 0 1 12 0c0 6.5 2.5 8.5 2.5 8.5h-17S6 15 6 8.5"/><path d="M10.3 20.5a1.9 1.9 0 0 0 3.4 0"/>',
  "bell-off": '<path d="M8.7 3.4A6 6 0 0 1 18 8.5c0 2 .3 3.6.7 4.8M17 17H3.5S6 15 6 8.5c0-.7.1-1.3.3-1.9M10.3 20.5a1.9 1.9 0 0 0 3.4 0M3 3l18 18"/>',
  ruler: '<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.4 2.4 0 0 1 0-3.4l2.6-2.6a2.4 2.4 0 0 1 3.4 0z"/><path d="m14.5 12.5 2-2M11.5 9.5l2-2M8.5 6.5l2-2M17.5 15.5l2-2"/>',
  bricks: '<rect x="3" y="3.5" width="18" height="17" rx="2"/><path d="M3 9.2h18M3 14.8h18M12 3.5v5.7M7.5 9.2v5.6M16.5 9.2v5.6M12 14.8v5.7"/>',
  slats: '<rect x="4" y="3" width="3.2" height="18" rx="1"/><rect x="10.4" y="3" width="3.2" height="18" rx="1"/><rect x="16.8" y="3" width="3.2" height="18" rx="1"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-7.5H7V21M7 3v4.5h7.5"/>',
  bag: '<path d="M6 2.5 3.5 6v13.5a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2V6L18 2.5z"/><path d="M3.5 6h17M16 10a4 4 0 0 1-8 0"/>',
  book: '<path d="M2.5 4.5h6a3.5 3.5 0 0 1 3.5 3.5v12.5a2.5 2.5 0 0 0-2.5-2.5h-7zM21.5 4.5h-6A3.5 3.5 0 0 0 12 8v12.5a2.5 2.5 0 0 1 2.5-2.5h7z"/>',
  refresh: '<path d="M20.5 12a8.5 8.5 0 0 0-14.8-5.7L3.5 8.5M3.5 3.5v5h5M3.5 12a8.5 8.5 0 0 0 14.8 5.7l2.2-2.2M20.5 20.5v-5h-5"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5s1.3 1.8 3.5 1.8 3.5-1.8 3.5-1.8M9 9.5h.01M15 9.5h.01"/>',
  map: '<path d="M9 3.5 3 6v14.5l6-2.5 6 2.5 6-2.5V3.5L15 6z"/><path d="M9 3.5V18M15 6v14.5"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  rotate: '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6L3.5 8.5"/><path d="M3.5 3.5v5h5"/>',
  "arrow-left": '<path d="M19 12H5M11.5 18.5 5 12l6.5-6.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16.5v-5M12 7.8h.01"/>',
  moon: '<path d="M20.5 13.4A8.5 8.5 0 1 1 10.6 3.5a6.6 6.6 0 0 0 9.9 9.9z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  "circle-check": '<circle cx="12" cy="12" r="9"/><path d="m8.3 12.2 2.5 2.5 4.9-5.2"/>',
  "circle-x": '<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>',
};
/* emoji -> [ikonka, holat rangi]. Ro'yxatda yo'q emoji shunchaki olib tashlanadi. */
const UD_EMO = {
  "✅": ["check", "ok"], "✔": ["check", "ok"], "☑": ["check", "ok"], "❌": ["x", "err"], "❎": ["x", "err"], "✖": ["x"],
  "⚠": ["alert", "warn"], "⏳": ["hourglass", "warn"], "⌛": ["hourglass", "warn"], "⏰": ["clock"], "⏱": ["clock"], "🕒": ["clock"],
  "⛔": ["ban", "err"], "🚫": ["ban", "err"], "🟢": ["dot", "ok"], "🔴": ["dot", "err"], "🟡": ["dot", "warn"], "🟠": ["dot", "warn"],
  "🔵": ["dot", "info"], "⚪": ["dot"], "⚫": ["dot"], "ℹ": ["info", "info"],
  "👤": ["user"], "👨": ["user"], "👩": ["user"], "🧑": ["user"], "👥": ["users"], "🙋": ["user-check"], "🙏": ["heart"], "❤": ["heart"],
  "📦": ["package"], "🚚": ["truck"], "🚛": ["truck"], "🚕": ["car"], "🚗": ["car"], "🚙": ["car"], "🗑": ["trash"], "💳": ["card"],
  "↩": ["undo"], "🔑": ["key"], "🗝": ["key"], "💬": ["message"], "🗨": ["message"], "⭐": ["star", "gold"], "🌟": ["star", "gold"],
  "➕": ["plus"], "➖": ["minus"], "📸": ["camera"], "📷": ["camera"], "📣": ["megaphone"], "📢": ["megaphone"], "💰": ["banknote"],
  "💵": ["banknote"], "💸": ["banknote"], "💲": ["dollar"], "👑": ["crown"], "🏁": ["flag"], "🚩": ["flag"], "📊": ["chart"],
  "📈": ["trend-up"], "📉": ["trend-down"], "📅": ["calendar"], "📆": ["calendar"], "🗓": ["calendar"], "📋": ["clipboard"],
  "🖼": ["image"], "📥": ["download"], "📤": ["upload"], "📩": ["mail"], "📨": ["mail"], "✉": ["mail"], "📧": ["mail"],
  "🧹": ["eraser"], "🧾": ["receipt"], "🆕": ["sparkle"], "✨": ["sparkle"], "👁": ["eye"], "👀": ["eye"], "📞": ["phone"],
  "☎": ["phone"], "📱": ["phone"], "🤝": ["briefcase"], "💼": ["briefcase"], "📍": ["pin"], "📌": ["pin"], "🏛": ["landmark"],
  "📝": ["pen"], "🧪": ["flask"], "🧭": ["compass"], "🗂": ["folder"], "📁": ["folder"], "📂": ["folder"], "✏": ["pencil"],
  "🖊": ["pencil"], "📄": ["file"], "📃": ["file"], "🚀": ["send"], "✈": ["send"], "➤": ["send"], "🧴": ["droplet"],
  "🎟": ["ticket"], "🎫": ["ticket"], "🎭": ["shield"], "🛡": ["shield"], "🔓": ["unlock"], "🔒": ["lock"], "🔐": ["lock"],
  "🛒": ["cart"], "⚙": ["gear"], "🛠": ["gear"], "🧮": ["calculator"], "📰": ["newspaper"], "🏷": ["tag"], "🔍": ["search"],
  "🔎": ["search"], "🏪": ["store"], "🏬": ["store"], "🧵": ["hash"], "🆔": ["idcard"], "🌐": ["globe"], "🎬": ["play"],
  "▶": ["play"], "🏆": ["award"], "🥇": ["award"], "🔔": ["bell"], "🔕": ["bell-off"], "📐": ["ruler"], "📏": ["ruler"],
  "🧱": ["bricks"], "🪵": ["slats"], "💾": ["save"], "🛍": ["bag"], "📖": ["book"], "📚": ["book"], "🔄": ["refresh"],
  "🔁": ["refresh"], "🎨": ["smile"], "🗺": ["map"], "▸": ["chevron"], "↺": ["rotate"], "←": ["arrow-left"],
};
const UD_KEEP = new Set(["©", "®", "™", "★", "☆"]);
let UD_EMO_SRC, UD_EMO_FL = "gu";
try {
  UD_EMO_SRC = "\\p{Regional_Indicator}{2}|[#*0-9]\\uFE0F?\\u20E3|\\p{Extended_Pictographic}[\\uFE0E\\uFE0F]?\\p{Emoji_Modifier}?(?:\\u200D\\p{Extended_Pictographic}[\\uFE0E\\uFE0F]?\\p{Emoji_Modifier}?)*[\\u{E0020}-\\u{E007F}]*|[\\u27A4\\u25B8\\u21BA\\u2190\\uFE0E\\uFE0F]";
  new RegExp(UD_EMO_SRC, UD_EMO_FL);
} catch (_) { /* eski WebView: \p{...} yo'q */
  UD_EMO_FL = "g";
  UD_EMO_SRC = "(?:[\\u2194-\\u2199\\u21A9\\u21AA\\u2300-\\u23FF\\u2600-\\u2604\\u2607-\\u27BF\\u2B00-\\u2BFF]|[\\uD83C-\\uD83E][\\uDC00-\\uDFFF])[\\uFE0E\\uFE0F]?(?:\\uD83C[\\uDFFB-\\uDFFF])?(?:\\u200D(?:[\\u2600-\\u27BF]|[\\uD83C-\\uD83E][\\uDC00-\\uDFFF])[\\uFE0E\\uFE0F]?)*|[\\u25B8\\u21BA\\u2190\\uFE0E\\uFE0F]";
}
const UD_EMO_RE = new RegExp(UD_EMO_SRC, UD_EMO_FL);
const UD_EMO_T = new RegExp(UD_EMO_SRC, UD_EMO_FL.replace("g", ""));
const UD_LEAD_RE = new RegExp("^\\s*(?:(?:" + UD_EMO_SRC + ")\\s*)+", UD_EMO_FL.replace("g", ""));
const udIcoSvg = (name, st) => `<svg class="ui-i ui-${name}${st ? " s-" + st : ""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${UD_IC[name] || ""}</svg>`;
const _udTpl = {};
function udIcoNode(name, st) {
  const k = name + "|" + (st || "");
  if (!_udTpl[k]) { const d = document.createElement("div"); d.innerHTML = udIcoSvg(name, st); _udTpl[k] = d.firstChild; }
  return _udTpl[k].cloneNode(true);
}
function udEmoInfo(tok) {
  const k = tok.replace(/[︎️]/g, "");
  if (!k) return null;
  return UD_EMO[k] || UD_EMO[String.fromCodePoint(k.codePointAt(0))] || null;
}
const udStripEmo = s => String(s).replace(UD_EMO_RE, t => (UD_KEEP.has(t) ? t : "")).replace(/[ \t]{2,}/g, " ").trim();
const UD_RAW_SEL = "[data-raw],svg,textarea,script,style,code,pre,[contenteditable]";
function udFixText(tn) {
  const s = tn.nodeValue;
  if (!s || !UD_EMO_T.test(s)) return;
  const p = tn.parentNode;
  if (!p || p.nodeType !== 1 || p.closest(UD_RAW_SEL)) return;
  const tag = p.nodeName;
  if (tag === "OPTION" || tag === "OPTGROUP" || tag === "TITLE") {
    if (tag === "OPTION" && !p.hasAttribute("value")) p.setAttribute("value", p.value); // select.value o'zgarmasin
    const ns = udStripEmo(s);
    if (ns !== s) tn.nodeValue = ns;
    return;
  }
  const out = []; let buf = "", i = 0, m, changed = false;
  UD_EMO_RE.lastIndex = 0;
  while ((m = UD_EMO_RE.exec(s))) {
    const tok = m[0];
    buf += s.slice(i, m.index); i = m.index + tok.length;
    if (UD_KEEP.has(tok)) { buf += tok; continue; }
    changed = true;
    const info = udEmoInfo(tok);
    if (info) { if (buf) out.push(buf); buf = ""; out.push(info); }
    else if (!buf && !out.length || /\s$/.test(buf)) { while (s[i] === " ") i++; } // olib tashlangan emojidan keyingi bo'sh joy
  }
  if (!changed) return;
  buf += s.slice(i);
  if (buf) out.push(buf);
  const frag = document.createDocumentFragment();
  for (const o of out) frag.appendChild(typeof o === "string" ? document.createTextNode(o) : udIcoNode(o[0], o[1]));
  p.replaceChild(frag, tn);
}
const UD_ATTRS = ["placeholder", "title", "aria-label"];
function udFixAttrs(n) {
  for (const a of UD_ATTRS) {
    const v = n.getAttribute(a);
    if (v && UD_EMO_T.test(v) && !n.closest("[data-raw]")) n.setAttribute(a, udStripEmo(v));
  }
}
function udScan(root) {
  if (!root) return;
  if (root.nodeType === 3) { udFixText(root); return; }
  if (root.nodeType !== 1) return;
  if (UD_EMO_T.test(root.textContent || "")) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
    while (w.nextNode()) list.push(w.currentNode);
    list.forEach(udFixText);
  }
  udFixAttrs(root);
  if (root.firstElementChild) root.querySelectorAll("[placeholder],[title],[aria-label]").forEach(udFixAttrs);
}
let udIconMO = null;
try {
  udScan(document.body);
  udIconMO = new MutationObserver(recs => {
    for (const r of recs) {
      if (r.type === "characterData") { if (r.target.isConnected) udFixText(r.target); }
      else for (const n of r.addedNodes) if (n.isConnected) udScan(n);
    }
    udIconMO.takeRecords(); // o'zimiz qo'ygan SVG'lar qayta ishlanmasin
  });
  udIconMO.observe(document.body, { childList: true, subtree: true, characterData: true });
} catch (_) {}
function udSetHdrSub(icon, label, name) {
  const sub = el("hdrSub");
  if (sub) sub.innerHTML = `${icon} ${esc(label)} · <span data-raw>${esc(name)}</span>`;
}

/* ─── Tungi rejim (to'q ko'k): localStorage ud_admin_theme = "dark" | "light" ─── */
const udInTg = () => Boolean(tg && (tg.initData || (tg.platform && tg.platform !== "unknown")));
function udThemeWanted() {
  let s = null;
  try { s = localStorage.getItem("ud_admin_theme"); } catch (_) {}
  if (s === "dark" || s === "light") return s === "dark";
  if (udInTg()) return tg.colorScheme === "dark";
  try { return window.matchMedia("(prefers-color-scheme: dark)").matches; } catch (_) { return false; }
}
function udApplyTheme(dark) {
  document.documentElement.classList.toggle("dark", dark);
  const b = el("themeBtn");
  if (b) {
    const lbl = dark ? "Kunduzgi rejim" : "Tungi rejim";
    b.innerHTML = udIcoSvg(dark ? "sun" : "moon");
    b.setAttribute("aria-label", lbl); b.setAttribute("title", lbl); b.setAttribute("aria-pressed", dark ? "true" : "false");
  }
  const mt = document.querySelector('meta[name="theme-color"]');
  if (mt) mt.setAttribute("content", dark ? "#06182B" : "#0B253E");
  if (tg) {
    try {
      if (tg.isVersionAtLeast && tg.isVersionAtLeast("6.1")) {
        tg.setHeaderColor(dark ? "#06182B" : "#0B253E");
        tg.setBackgroundColor(dark ? "#091524" : "#F6F2EA");
      }
      if (tg.setBottomBarColor && tg.isVersionAtLeast && tg.isVersionAtLeast("7.10")) tg.setBottomBarColor(dark ? "#102136" : "#FFFFFF");
    } catch (_) {}
  }
}
function udToggleTheme() {
  const dark = !document.documentElement.classList.contains("dark");
  try { localStorage.setItem("ud_admin_theme", dark ? "dark" : "light"); } catch (_) {}
  udApplyTheme(dark);
}
function udThemeAutoSync() {
  let s = null;
  try { s = localStorage.getItem("ud_admin_theme"); } catch (_) {}
  if (s !== "dark" && s !== "light") udApplyTheme(udThemeWanted());
}
try { if (tg && tg.onEvent) tg.onEvent("themeChanged", udThemeAutoSync); } catch (_) {}
try {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const fn = () => { if (!udInTg()) udThemeAutoSync(); };
  if (mq.addEventListener) mq.addEventListener("change", fn); else if (mq.addListener) mq.addListener(fn);
} catch (_) {}

const UD_TOAST_IC = { "✅": ["circle-check", "ok"], "❌": ["circle-x", "err"], "⚠": ["alert", "warn"], "⏳": ["hourglass", "warn"], "⛔": ["ban", "err"], "🚫": ["ban", "err"] };
function toast(msg) {
  const t = el("toast");
  let s = String(msg ?? ""), ic = null;
  const lead = s.match(UD_LEAD_RE);
  if (lead) {
    UD_EMO_RE.lastIndex = 0;
    const first = (UD_EMO_RE.exec(lead[0]) || [""])[0];
    ic = UD_TOAST_IC[first.replace(/[\uFE0E\uFE0F]/g, "")] || udEmoInfo(first);
    s = s.slice(lead[0].length);
  }
  t.innerHTML = (ic ? udIcoSvg(ic[0], ic[1] || "gold") : "") + `<span>${esc(s)}</span>`;
  t.classList.add("on");
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove("on"), 2500);
}

function syncAdminBackBtn() {
  try {
    if (!tg || !tg.BackButton) return;
    const modOpen = el("modOv") && el("modOv").classList.contains("on");
    const homeTab = isOwner() ? "stats" : "orders";
    if (modOpen || curTab !== homeTab) tg.BackButton.show();
    else tg.BackButton.hide();
  } catch (e) {}
}

function openModal(html) { pendingImg = null; el("modBox").innerHTML = html; el("modOv").classList.add("on"); syncAdminBackBtn(); }
function closeModal() { pendingImg = null; el("modOv").classList.remove("on"); setTimeout(() => { if (!el("modOv").classList.contains("on")) el("modBox").innerHTML = ""; }, 240); syncAdminBackBtn(); }

function readCompressedImage(fileInput, previewId) {
  const file = fileInput.files && fileInput.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    const img = new Image();
    img.onload = () => {
      const maxD = 900;
      let w = img.width, h = img.height;
      if (w > maxD || h > maxD) {
        if (w >= h) { h = Math.round(h * maxD / w); w = maxD; }
        else { w = Math.round(w * maxD / h); h = maxD; }
      }
      const cvs = document.createElement("canvas");
      cvs.width = w; cvs.height = h;
      cvs.getContext("2d").drawImage(img, 0, 0, w, h);
      const b64 = cvs.toDataURL("image/jpeg", 0.85);
      pendingImg = { b64, ext: "jpg" };
      const pv = el(previewId);
      if (pv) { pv.src = b64; pv.style.display = "block"; }
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

async function refreshApiBaseFromStore() {
  if (SELF_HOSTED) {
    // same-origin API: a stale ?api= tunnel URL falls back to our own origin, nothing to fetch
    if (API_BASE !== location.origin) { API_BASE = location.origin; return true; }
    return false;
  }
  try {
    const r = await fetch("store_extra.json?t=" + Date.now(), { cache: "no-store" });
    if (!r.ok) return false;
    const extra = await r.json();
    const fresh = String(extra?.api_url || "").replace(/\/+$/, "");
    if (fresh && fresh !== API_BASE) {
      API_BASE = fresh;
      localStorage.setItem("ud_api_base", API_BASE);
      return true;
    }
  } catch (e) {}
  return false;
}

async function api(path, opts = {}) {
  if (!API_BASE) await refreshApiBaseFromStore();
  if (!API_BASE) throw new Error("API manzili topilmadi (/panel orqali oching)");
  const headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
  if (token) headers["Authorization"] = "Bearer " + token;
  if (tg && tg.initData) headers["X-TG-Init-Data"] = tg.initData;
  let r;
  try {
    r = await fetch(API_BASE + path, { ...opts, headers });
  } catch (err) {
    if (!opts._retried && await refreshApiBaseFromStore()) {
      return api(path, { ...opts, _retried: true });
    }
    throw new Error("Serverga ulanib bo'lmadi. Botda /panel buyrug'ini qayta yuboring");
  }
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== "/api/login" && path !== "/api/auth/setup") {
    logout();
    throw new Error("Sessiya tugadi, qayta kiring");
  }
  if (!r.ok || data.ok === false) throw new Error(data.error || ("HTTP " + r.status));
  return data;
}

/* ─── AUTH ─── */
function renderSetup(isReset = false, curUsername = "") {
  el("bnav").style.display = "none";
  el("logoutBtn").style.display = "none";
  el("refreshBtn").style.display = "none";
  el("hdrTitle").textContent = "Universal Decor";
  el("hdrSub").textContent = isReset ? "Parolni tiklash" : "Birinchi kirish";
  el("app").innerHTML = `
    <div class="login-wrap">
      <div class="card login-card">
        <div class="login-ic">${isReset ? "🔑" : "🆕"}</div>
        <h2 style="font-size:18px;margin-bottom:4px">${isReset ? "Yangi login va parol" : "Birinchi kirish"}</h2>
        <p style="font-size:12px;color:var(--fg-m);margin-bottom:16px">${isReset ? "Yangi login va parol o'rnating" : "O'zingizga qulay login va parol o'rnating — keyin shu bilan kirasiz"}</p>
        <div class="field"><label>Login (kamida 3 belgi)</label><input id="sUser" value="${esc(curUsername)}" autocomplete="username" placeholder="Masalan: sardor"></div>
        <div class="field"><label>Parol (kamida 4 belgi)</label><input id="sPass" type="password" autocomplete="new-password" placeholder="••••••••"></div>
        <div class="field"><label>Parolni tasdiqlang</label><input id="sPass2" type="password" autocomplete="new-password" placeholder="••••••••"></div>
        <button class="btn" id="setupBtn" onclick="doSetup()">Saqlash va kirish</button>
        ${isReset ? `<button class="btn-sm" style="margin-top:10px;background:transparent;color:var(--fg-m);width:100%" onclick="renderLogin()">← Kirishga qaytish</button>` : ""}
        <div class="err-txt" id="sErr"></div>
      </div>
    </div>`;
}

async function doSetup() {
  const username = el("sUser").value.trim(), password = el("sPass").value, password2 = el("sPass2").value;
  if (username.length < 3) { el("sErr").textContent = "Login kamida 3 ta belgi bo'lsin"; return; }
  if (password.length < 4) { el("sErr").textContent = "Parol kamida 4 ta belgi bo'lsin"; return; }
  if (password !== password2) { el("sErr").textContent = "Parollar mos kelmadi"; return; }
  el("setupBtn").disabled = true; el("sErr").textContent = "";
  try {
    const res = await api("/api/auth/setup", { method: "POST", body: JSON.stringify({ username, password, initData: tg ? tg.initData : "" }) });
    token = res.token; adminInfo = res.admin;
    localStorage.setItem("ud_admin_token", token);
    localStorage.setItem("ud_admin_info", JSON.stringify(adminInfo));
    toast("✅ Saqlandi!");
    enterPanel();
  } catch (e) { el("sErr").textContent = e.message; }
  finally { if (el("setupBtn")) el("setupBtn").disabled = false; }
}

function renderLogin(err = "", suggestedUser = "", loginRole = "owner") {
  el("bnav").style.display = "none";
  el("logoutBtn").style.display = "none";
  el("refreshBtn").style.display = "none";
  const isStaffLogin = loginRole === "staff";
  const isDrvLogin = loginRole === "driver";
  el("hdrTitle").textContent = "Universal Decor";
  el("hdrSub").textContent = isStaffLogin ? "Hodim kirishi" : (isDrvLogin ? "Haydovchi kirishi" : "Admin kirish");
  const cardIcon = isStaffLogin ? "👤" : (isDrvLogin ? "🚚" : "🔐");
  const cardTitle = isStaffLogin ? "Hodim Paneli" : (isDrvLogin ? "Haydovchi Paneli" : "Admin Panel");
  el("app").innerHTML = `
    <div class="login-wrap">
      <div class="card login-card">
        <div class="login-ic">${cardIcon}</div>
        <h2 style="font-size:18px;margin-bottom:4px">${cardTitle}</h2>
        <p style="font-size:12px;color:var(--fg-m);margin-bottom:16px">Login va parolingizni kiriting</p>
        <div class="field"><label>Login</label><input id="lUser" value="${esc(suggestedUser)}" autocomplete="username" placeholder="Loginingiz"></div>
        <div class="field"><label>Parol</label><input id="lPass" type="password" autocomplete="current-password" placeholder="••••••••"></div>
        <button class="btn" id="loginBtn" onclick="doLogin()">Kirish</button>
        ${loginRole === "owner" ? `<button class="btn-sm" style="margin-top:10px;background:transparent;color:var(--gold-t);width:100%" onclick="renderSetup(true,'${esc(suggestedUser)}')">🔑 Parolni unutdingizmi?</button>` : ""}
        <div class="err-txt" id="lErr">${esc(err)}</div>
      </div>
    </div>`;
}

async function doLogin() {
  const username = el("lUser").value.trim(), password = el("lPass").value;
  if (!username || !password) { el("lErr").textContent = "Login va parolni kiriting"; return; }
  el("loginBtn").disabled = true; el("lErr").textContent = "";
  try {
    const res = await api("/api/login", { method: "POST", body: JSON.stringify({ username, password, initData: tg ? tg.initData : "" }) });
    token = res.token; adminInfo = res.admin;
    localStorage.removeItem("ud_manual_logout");
    sessionStorage.removeItem("ud_staff_logout");
    localStorage.removeItem("ud_owner_backup");
    localStorage.setItem("ud_admin_token", token);
    localStorage.setItem("ud_admin_info", JSON.stringify(adminInfo));
    const curTgUid = tg?.initDataUnsafe?.user?.id || adminInfo?.tg_user_id;
    if (curTgUid) localStorage.setItem("ud_last_tg_uid", String(curTgUid));
    enterPanel();
  } catch (e) { el("lErr").textContent = e.message; }
  finally { if (el("loginBtn")) el("loginBtn").disabled = false; }
}

function logout() {
  clearInterval(window._udAutoTimer); window._udAutoTimer = null;
  const prevRole = (adminInfo && adminInfo.role) || "owner";
  token = ""; adminInfo = null;
  curTab = "stats"; statsSub = "sales";
  if (prevRole === "owner") localStorage.setItem("ud_manual_logout", "1");
  else sessionStorage.setItem("ud_staff_logout", "1");
  localStorage.removeItem("ud_owner_backup");
  localStorage.removeItem("ud_admin_token");
  localStorage.removeItem("ud_admin_info");
  renderLogin("", "", prevRole);
}

function updateNavBadges(stats) {
  if (!stats) return;
  const bo = el("bdgOrd");
  if (bo && "orders_new" in stats) {
    const oc = Number(stats.orders_new || 0);
    bo.textContent = oc; bo.style.display = oc > 0 ? "grid" : "none";
  }
  const bp = el("bdgPay");
  if (bp && "pay_pending" in stats) {
    const c = Number(stats.pay_pending || 0);
    bp.textContent = c; bp.style.display = c > 0 ? "grid" : "none";
  }
  const bc = el("bdgChat");
  if (bc && "chat_unread" in stats) {
    const cu = Number(stats.chat_unread || 0);
    bc.textContent = cu; bc.style.display = cu > 0 ? "grid" : "none";
  }
}

function renderRoleNav() {
  const nav = el("bnav");
  if (!nav) return;
  if (isDriver()) {
    nav.innerHTML = `<button class="nb on" data-t="driver" onclick="goTab('driver')"><i>🚚</i><span>Mening Reyslarim</span></button>`;
    return;
  }
  const tabs = isOwner()
    ? [["stats", "📊", "Nazorat"], ["chats", "💬", "Chatlar"], ["products", "📦", "Katalog"], ["orders", "🧾", "Zakazlar"], ["payments", "💳", "Cheklar"], ["depts", "⚙️", "Tizim"]]
    : [["orders", "🧾", "Zakazlar"], ["payments", "💳", "Cheklar"], ["chats", "💬", "Chat"], [ "products", (can("products.stock") || can("products.price")) ? "📦" : "📣", (can("products.stock") || can("products.price")) ? "Katalog" : "Reklama"], ["calc", "🧮", "Hisob"]].filter(x => navAllowed(x[0]));
  nav.innerHTML = tabs.map(([t, ic, lbl]) => `
    <button class="nb${curTab === t ? " on" : ""}" data-t="${t}" onclick="goTab('${t}')">
      <i>${ic}</i><span>${lbl}</span>
      ${t === "chats" ? `<span class="nb-bdg" id="bdgChat" style="display:none">0</span>` : ""}
      ${t === "orders" ? `<span class="nb-bdg" id="bdgOrd" style="display:none">0</span>` : ""}
      ${t === "payments" ? `<span class="nb-bdg" id="bdgPay" style="display:none">0</span>` : ""}
    </button>`).join("");
}

function enterPanel() {
  renderRoleNav();
  el("bnav").style.display = "flex";
  el("logoutBtn").style.display = "block";
  el("refreshBtn").style.display = "block";
  const uName = adminInfo ? (adminInfo.full_name || adminInfo.username) : "Admin";
  if (isDriver()) udSetHdrSub("🚚", "Haydovchi", uName + (adminInfo.car ? " (" + adminInfo.car + ")" : ""));
  else if (isOwner()) udSetHdrSub("👑", "Bosh Admin", uName);
  else udSetHdrSub(ROLE_ICONS[myRoleKey()] || "👤", ROLE_LABELS[myRoleKey()] || "Hodim", uName);
  if (isDriver()) curTab = "driver";
  else if (!isOwner() && (curTab === "depts" || curTab === "stats")) curTab = "orders";
  if (!window._udAutoTimer) window._udAutoTimer = setInterval(silentAutoRefresh, 10000);
  goTab(curTab);
  loadMyPerms();
}

async function silentAutoRefresh() {
  if (!token) return;
  if (el("modOv")?.classList.contains("on")) return;
  if (isDriver()) {
    try { await loadDriverDashboard(true); } catch (_) {}
    return;
  }
  if (curTab === "chats" && activeChatUid > 0) {
    try { await refreshActiveChatMessages(true); } catch (_) {}
    return;
  }
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  try {
    if (curTab === "chats") await loadChats(true);
    else if (curTab === "orders") await loadOrders();
    else if (curTab === "payments") await loadPayments();
    else if (curTab === "stats") await loadStats();
    else {
      const sRes = await api("/api/stats");
      if (sRes?.stats) updateNavBadges(sRes.stats);
    }
  } catch (_) {}
}

async function goTab(tab) {
  if (isDriver()) tab = "driver";
  else if (!isOwner() && (tab === "depts" || tab === "stats")) tab = "orders";
  if (tab !== "chats") activeChatUid = 0;
  curTab = tab;
  { const ap = el("app"); ap.classList.add("anim"); clearTimeout(window._animT); window._animT = setTimeout(() => ap.classList.remove("anim"), 900); }
  syncAdminBackBtn();
  el("hdrTitle").textContent = isDriver()
    ? "Haydovchi Paneli"
    : (isOwner() ? (TAB_TITLES[tab] || "Admin") : ({ chats: "Mijoz Chatlari", products: "Katalog & Reklama", orders: "Zakazlar", payments: "Cheklar", calc: "Kalkulyator" }[tab] || "Hodim"));
  document.querySelectorAll(".nb").forEach(b => b.classList.toggle("on", b.dataset.t === tab));
  el("app").innerHTML = `<div class="wrap"><div class="card" style="text-align:center;color:var(--fg-m);padding:28px">Yuklanmoqda...</div></div>`;
  try {
    if (tab === "driver") await loadDriverDashboard();
    if (tab === "stats") await loadStats();
    if (tab === "chats") await loadChats();
    if (tab === "products") await loadProducts();
    if (tab === "orders") await loadOrders();
    if (tab === "payments") await loadPayments();
    if (tab === "depts") await loadDepts();
    if (tab === "calc") await loadCalcTab();
  } catch (e) {
    el("app").innerHTML = `<div class="wrap"><div class="card" style="color:var(--err)">❌ ${esc(e.message)}</div></div>`;
  }
}

/* ─── 1. BOSHQARUV (STATISTIKA + ANALITIKA + YANGILIKLAR) ─── */
const CHART_COLORS = ["#C6A36A", "#10B981", "#3B82F6", "#F59E0B", "#8B5CF6", "#EC4899"];

function statQuery() {
  const p = new URLSearchParams({ period: statPeriod, cat: statCat || "all" });
  if (statPeriod === "custom") {
    if (statFrom) p.set("from", statFrom);
    if (statTo) p.set("to", statTo);
  }
  return p.toString();
}

function setStatPeriod(p) {
  statPeriod = p;
  if (p === "custom" && !statTo) {
    const now = new Date();
    const dTo = now.toISOString().slice(0, 10);
    const dFrom = new Date(now.getTime() - 29 * 86400000).toISOString().slice(0, 10);
    if (!statFrom) statFrom = dFrom;
    statTo = dTo;
  }
  loadStats();
}

function applyCustomStatRange() {
  const f = el("stFrom")?.value || "";
  const t = el("stTo")?.value || "";
  if (f && t) {
    const diffDays = Math.abs((new Date(t) - new Date(f)) / 86400000);
    if (diffDays > 365) toast("⚠️ Maksimal oraliq 1 yil (365 kun) bilan cheklandi");
  }
  statPeriod = "custom";
  statFrom = f;
  statTo = t;
  loadStats();
}

function buildDonutSvg(slices, centerMain, centerSub, centerCls) {
  const R = 52, C = 2 * Math.PI * R;
  const active = slices.filter(x => x.pct > 0);
  if (!active.length) {
    return `
      <div class="donut-svg">
        <svg viewBox="0 0 140 140" width="136" height="136">
          <circle cx="70" cy="70" r="${R}" fill="none" stroke="var(--surf2)" stroke-width="18"></circle>
        </svg>
        <div class="donut-ctr"><b style="font-size:15px">${esc(centerMain)}</b><span style="font-size:10px;color:var(--fg-m)">${esc(centerSub)}</span></div>
      </div>`;
  }
  let offset = 0;
  const segs = active.map((sl, i) => {
    const len = (sl.pct / 100) * C;
    const seg = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${CHART_COLORS[i % CHART_COLORS.length]}" stroke-width="18" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 70 70)"></circle>`;
    offset += len;
    return seg;
  }).join("");
  return `
    <div class="donut-svg">
      <svg viewBox="0 0 140 140" width="136" height="136">${segs}</svg>
      <div class="donut-ctr">
        <b class="${centerCls}" style="font-size:15px;padding:2px 6px;border-radius:8px">${esc(centerMain)}</b>
        <span style="font-size:10px;color:var(--fg-m);margin-top:2px">${esc(centerSub)}</span>
      </div>
    </div>`;
}

async function loadStats() {
  const reqs = [api("/api/stats?" + statQuery()), api("/api/news")];
  if (isOwner() && statsSub === "reviews") reqs.push(api("/api/orders"));
  const [sRes, nRes, oRes] = await Promise.all(reqs);
  const s = sRes.stats;
  const an = sRes.analytics || {};
  cache.stats = s;
  cache.analytics = an;
  cache.staffKpi = sRes.staff_kpi || [];
  if (sRes.categories) cache.categories = sRes.categories;
  cache.news = nRes.news || [];
  if (oRes?.orders) cache.orders = oRes.orders;
  updateNavBadges(s);

  if (!isOwner()) {
    goTab("orders");
    return;
  }
  if (statsSub === "kpi") statsSub = "sales";

  const segHtml = `
    <div class="seg">
      <button class="${statsSub === "sales" ? "on" : ""}" onclick="statsSub='sales';loadStats()">📈 Sotuv</button>
      <button class="${statsSub === "reviews" ? "on" : ""}" onclick="statsSub='reviews';loadStats()">⭐ Sharh & Yangilik</button>
    </div>`;

  if (statsSub === "reviews") {
    const revOrders = (cache.orders || []).filter(o => Number(o.client_confirmed) === 1);
    const revHtml = revOrders.map(o => `
      <div class="row" style="align-items:flex-start">
        <div style="flex:1;min-width:0">
          <div style="font-size:12.5px;font-weight:700">${"⭐".repeat(Math.max(1, o.client_rating || 5))} №${esc(o.order_id)} · <span data-raw>${esc(o.customer_name)}</span></div>
          <div style="font-size:12px;color:var(--fg-m);margin:2px 0" data-raw>"${esc(o.client_feedback || "Fikr yozilmagan")}"</div>
          <div style="font-size:10px;color:var(--fg-m)">${o.handled_by ? "Mas'ul: @" + esc(o.handled_by) + " · " : ""}${esc(o.client_confirmed_at || o.created_at)}</div>
        </div>
        <button class="btn-sm ${o.review_published ? "btn-ok" : "btn-gold"}" onclick="toggleReviewPublish('${esc(o.order_id)}',${!o.review_published})">${o.review_published ? "📢 Do'konda" : "Chop etish"}</button>
      </div>`).join("") || `<div style="font-size:12px;color:var(--fg-m)">Hali tasdiqlangan sharhlar yo'q</div>`;
    const newsHtml = cache.news.map(n => `
      <div class="row" style="align-items:flex-start">
        <div style="flex:1;min-width:0">
          <div style="font-weight:700;font-size:13px">✨ <span data-raw>${esc(n.title)}</span></div>
          <div style="font-size:12px;color:var(--fg-m)" data-raw>${esc(n.body)}</div>
          <div style="font-size:10px;color:var(--fg-m);margin-top:2px">📅 ${esc(n.created_at)} · 📢 ${n.sent_count || 0} mijoz</div>
        </div>
        <button class="btn-sm btn-err" onclick="delNews(${n.id})">🗑</button>
      </div>`).join("") || `<div style="font-size:12px;color:var(--fg-m)">Hozircha yangiliklar yo'q</div>`;
    el("app").innerHTML = `
      <div class="wrap">
        ${segHtml}
        <div class="card"><b style="display:block;margin-bottom:8px">⭐ Mijozlar fikrlari (${revOrders.length})</b>${revHtml}</div>
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <b>📰 Yangiliklar va Aksiyalar (Hodimlar reklamasi uchun)</b>
            <button class="btn-sm btn-gold" onclick="openNewsModal()">➕ Joylash</button>
          </div>
          ${newsHtml}
        </div>
      </div>`;
    return;
  }

  const gPct = Number(an.growth_pct || 0);
  const gCls = gPct > 0 ? "gr-up" : (gPct < 0 ? "gr-dn" : "gr-fl");
  const gTxt = (gPct > 0 ? "📈 +" : (gPct < 0 ? "📉 " : "➖ ")) + gPct + "%";
  const periodBtns = [
    ["today", "Bugun"], ["week", "7 kun"], ["month", "30 kun"], ["3month", "3 oy"], ["year", "1 Yil"], ["custom", "📅 Oraliq"],
  ].map(([k, l]) => `<button class="chip${statPeriod === k ? " on" : ""}" onclick="setStatPeriod('${k}')">${l}</button>`).join("");

  const catOpts = `<option value="all"${statCat === "all" ? " selected" : ""}>🗂 Barcha kategoriyalar</option>` +
    (cache.categories || []).map(c => `<option value="${esc(c.id)}"${statCat === c.id ? " selected" : ""}>${esc(c.name)}</option>`).join("");

  const customRow = statPeriod === "custom" ? `
    <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:6px;margin-top:8px;align-items:end">
      <div><label style="font-size:10px;color:var(--fg-m)">Dan</label><input id="stFrom" type="date" value="${esc(statFrom || an.date_from || "")}"></div>
      <div><label style="font-size:10px;color:var(--fg-m)">Gacha</label><input id="stTo" type="date" value="${esc(statTo || an.date_to || "")}"></div>
      <button class="btn-sm btn-gold" style="padding:10px 12px" onclick="applyCustomStatRange()">OK</button>
    </div>` : "";

  const slices = (an.cat_breakdown && an.cat_breakdown.length && statCat === "all")
    ? an.cat_breakdown.map(c => ({ label: c.name, raw: 1, pct: c.pct, sub: `${c.count} ta · ${fmtSum(c.equiv_uzs)}` }))
    : (an.status_breakdown || []).filter(x => x.count > 0).map(st => ({ label: st.label, pct: st.pct, sub: `${st.count} ta (${st.pct}%)` }));

  const donutHtml = buildDonutSvg(slices, gTxt, `${an.orders_count || 0} zakaz`, gCls);
  const legHtml = slices.length
    ? slices.map((sl, i) => `
      <div class="leg-row">
        <div style="display:flex;align-items:center;gap:6px;min-width:0"><span class="leg-dot" style="background:${CHART_COLORS[i % CHART_COLORS.length]}"></span><span${sl.raw ? " data-raw" : ""} style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(sl.label)}</span></div>
        <div style="text-align:right;white-space:nowrap"><b>${sl.pct}%</b> <span style="font-size:10px;color:var(--fg-m)">${esc(sl.sub)}</span></div>
      </div>`).join("")
    : `<div style="font-size:12px;color:var(--fg-m)">Tanlangan davrda zakazlar topilmadi</div>`;

  const trend = an.trend || [];
  const maxTrend = Math.max(...trend.map(x => x.equiv_uzs || x.count || 0), 1);
  const barsHtml = trend.length ? `
    <div class="trend-box">${trend.map(b => {
      const val = b.equiv_uzs || 0;
      const pct = val > 0 ? Math.max(Math.round((val / maxTrend) * 100), 8) : (b.count > 0 ? 12 : 4);
      return `<div class="tbar-col" title="${esc(b.label)}: ${b.count} ta · ${fmtSum(val)}"><div class="tbar-fill" style="height:${pct}%;${val === 0 && b.count === 0 ? "opacity:.2" : ""}"></div></div>`;
    }).join("")}</div>
    <div class="tbar-lbls"><span>${esc(trend[0]?.label || "")}</span><span>${esc(trend[Math.floor(trend.length / 2)]?.label || "")}</span><span>${esc(trend[trend.length - 1]?.label || "")}</span></div>` : "";

  const topHtml = (an.top_products && an.top_products.length)
    ? `<div style="margin-top:12px;border-top:1px solid var(--brd);padding-top:10px"><b style="font-size:12px;display:block;margin-bottom:6px">🏆 Eng ko'p sotilganlar</b>` +
      an.top_products.map((tp, idx) => `<div class="row" style="padding:5px 0"><span style="font-size:12px">${idx + 1}. <span data-raw>${esc(tp.name)}</span></span><span style="font-size:12px;font-weight:700;color:var(--gold-t)">${tp.qty} dona</span></div>`).join("") +
      `</div>` : "";

  el("app").innerHTML = `
    <div class="wrap">
      ${segHtml}
      <div class="grid2">
        <div class="kpi"><b>${an.orders_count ?? s.orders_today} / ${s.orders_total}</b><span>📦 Zakaz (bugun ${s.orders_today} · jami)</span></div>
        <div class="kpi"><b>${fmtSum(an.sum_uzs ?? s.sum_uzs)}</b><span>💰 So'm tushum ${an.sum_usd ? `(+ ${an.sum_usd}$)` : ""}</span></div>
        <div class="kpi"><b>${an.orders_shipping ?? (s.orders_shipping || 0)} / ${an.orders_done ?? s.orders_done}</b><span>🚚 Yo'lda / Yetkazildi</span></div>
        <div class="kpi"><b>${s.pay_pending} / ${s.users || 0}</b><span>💳 Chek kutmoqda / 👥 Mijoz</span></div>
      </div>

      <div class="card">
        <div class="an-hdr">
          <b style="font-size:13px">📅 Davr & Kategoriya (max 1 yil)</b>
          <span style="font-size:11px;color:var(--fg-m)">${esc(an.date_from || "")} → ${esc(an.date_to || "")}</span>
        </div>
        <div class="chips" style="margin-bottom:6px">${periodBtns}</div>
        ${customRow}
        <div style="display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:8px">
          <select id="stCat" onchange="statCat=this.value;loadStats()">${catOpts}</select>
          <button class="btn-sm btn-navy" style="padding:0 12px;white-space:nowrap" onclick="exportOrdersCsv()">📥 Excel CSV</button>
        </div>
      </div>

      <div class="card">
        <div class="an-hdr">
          <div>
            <b>📊 Sotuv Analitikasi</b>
            <div style="font-size:11px;color:var(--fg-m)">Oldingi teng davrga nisbatan (${esc(an.prev_from || "")}..${esc(an.prev_to || "")})</div>
          </div>
          <span class="gr-badge ${gCls}">${esc(gTxt)} (${an.orders_count || 0} vs ${an.prev_orders_count || 0} ta)</span>
        </div>
        <div class="donut-wrap">
          ${donutHtml}
          <div class="donut-leg">${legHtml}</div>
        </div>
        <div style="font-size:11px;color:var(--fg-m);display:flex;justify-content:space-between">
          <span>📈 ${an.bucket_mode === "month" ? "Oylik dinamika" : "Kunlik dinamika"}</span>
          <span>O'rtacha chek: <b>${fmtSum(an.avg_check_uzs || 0)}</b></span>
        </div>
        ${barsHtml}
        ${topHtml}
      </div>
    </div>`;
}

function renderStaffDashboard() {
  const uname = (adminInfo?.username || "").toLowerCase();
  const me = (cache.staffKpi || []).find(k => k.username.toLowerCase() === uname) || {
    orders_today: 0, done_today: 0, uzs_today: 0, usd_today: 0, pays_today: 0,
    orders_period: 0, done_period: 0, equiv_period: 0, pays_period: 0, avg_rating: 0,
  };
  const promoNews = (cache.news || []).map(n => `
    <div class="row" style="align-items:flex-start">
      <div style="flex:1;min-width:0">
        <b style="font-size:12.5px">✨ <span data-raw>${esc(n.title)}</span></b>
        <div style="font-size:12px;color:var(--fg-m)" data-raw>${esc(n.body)}</div>
      </div>
      <button class="btn-sm btn-gold" onclick="copyPlainText(${JSON.stringify(n.title + "\n" + n.body)})">📋</button>
    </div>`).join("") || `<div style="font-size:12px;color:var(--fg-m)">Hozircha aksiyalar yo'q — Reklama bo'limidan istalgan mahsulotni ulashing!</div>`;

  el("app").innerHTML = `
    <div class="wrap">
      ${localStorage.getItem("ud_owner_backup") ? `<div class="card" style="background:rgba(198,163,106,.18);border-color:var(--gold);display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 12px"><span style="font-size:12px"><b>👁 Hodim rejimida ko'ryapsiz</b></span><button class="btn-sm btn-navy" onclick="exitImpersonate()">👑 Adminga qaytish</button></div>` : ""}
      <div class="card" style="background:linear-gradient(135deg,var(--navy),#1B2A44);color:#fff;border-color:var(--gold)">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div>
            <div style="font-size:11px;color:var(--gold2);font-weight:700">MENING NATIJALARIM (${me.orders_today} / 30 KUN)</div>
            <b style="font-size:17px">👋 <span data-raw>${esc(adminInfo?.full_name || adminInfo?.username || "Hodim")}</span></b>
          </div>
          <button class="hdr-btn" onclick="openSelfPwdModal()">🔑 Parol</button>
        </div>
      </div>
      <div class="grid2">
        <div class="kpi"><b>${me.orders_today} ta</b><span>📦 Bugungi zakazlarim</span></div>
        <div class="kpi"><b>${fmtSum(me.uzs_today)}</b><span>💰 Bugungi tushum</span></div>
        <div class="kpi"><b>${me.orders_period} / ${me.done_period}</b><span>📊 30 kunlik zakaz / yetkazilgan</span></div>
        <div class="kpi"><b>${me.pays_today} / ⭐${me.avg_rating || "—"}</b><span>💳 Bugun chek / Mijoz bahosi</span></div>
      </div>
      <div class="grid3">
        <button class="btn" style="padding:10px 6px;font-size:12px" onclick="goTab('chats')">💬 Chatlar</button>
        <button class="btn btn-gold" style="padding:10px 6px;font-size:12px" onclick="goTab('products')">📣 Reklama</button>
        <button class="btn btn-navy" style="padding:10px 6px;font-size:12px" onclick="goTab('calc')">🧮 Hisob</button>
      </div>
      <div class="card">
        <b style="display:block;margin-bottom:6px">📢 Tayyor aksiya va reklama matnlari</b>
        ${promoNews}
      </div>
    </div>`;
}

function copyPlainText(txt) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => toast("📋 Nusxa olindi!")).catch(() => toast("📋 Tayyor"));
  } else {
    const ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); toast("📋 Nusxa olindi!"); } catch (_) {}
    ta.remove();
  }
}

function openSelfPwdModal() {
  openModal(`
    <h3 style="font-size:16px;margin-bottom:10px">🔑 Parolimni o'zgartirish</h3>
    <input id="oldPwd" type="password" placeholder="Eski parol" style="margin-bottom:8px">
    <input id="newPwd" type="password" placeholder="Yangi parol (kamida 4 belgi)" style="margin-bottom:10px">
    <div style="display:flex;gap:8px"><button class="btn" onclick="changePwd(true)">Saqlash</button><button class="btn-sm btn-err" onclick="closeModal()">Bekor</button></div>
  `);
}

function openNewsModal() {
  openModal(`
    <h3 style="font-size:16px;margin-bottom:10px">📰 Yangilik yoki Aksiya</h3>
    <div class="field"><label>Sarlavha *</label><input id="nwTitle" placeholder="Masalan: 3D Panellarga 15% chegirma!"></div>
    <div class="field"><label>Matn *</label><textarea id="nwBody" rows="3" placeholder="Batafsil ma'lumot..."></textarea></div>
    <label class="chk"><input type="checkbox" id="nwActive" checked> Do'kon bosh sahifasida ko'rinsin</label>
    <label class="chk"><input type="checkbox" id="nwBroadcast"> Barcha mijozlarga Telegram'da yuborish</label>
    <div style="display:flex;gap:8px;margin-top:10px">
      <button class="btn" id="nwBtn" onclick="publishNews()">📢 Joylash</button>
      <button class="btn-sm btn-err" onclick="closeModal()">Bekor</button>
    </div>
  `);
}

async function publishNews() {
  const title = el("nwTitle").value.trim(), body = el("nwBody").value.trim();
  if (!title || !body) { toast("Sarlavha va matnni kiriting"); return; }
  el("nwBtn").disabled = true;
  try {
    const res = await api("/api/news", { method: "POST", body: JSON.stringify({ title, body, active: el("nwActive").checked, broadcast: el("nwBroadcast").checked }) });
    closeModal();
    toast(res.sent_count ? `📢 Joylandi (${res.sent_count} mijozga ketdi)` : "✅ Do'konga joylandi!");
    await loadStats();
  } catch (e) { toast("❌ " + e.message); if (el("nwBtn")) el("nwBtn").disabled = false; }
}

async function delNews(id) {
  try { await api(`/api/news/${id}`, { method: "DELETE" }); toast("🗑 O'chirildi"); await loadStats(); }
  catch (e) { toast("❌ " + e.message); }
}

function downloadCsvB64(csvB64, filename) {
  if (!csvB64) return;
  const bin = atob(csvB64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const blob = new Blob([bytes], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || "universal_decor.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function exportOrdersCsv() {
  try {
    toast("⏳ Excel CSV tayyorlanmoqda...");
    const res = await api("/api/orders/export?" + statQuery() + "&send_tg=1");
    if (res.sent_tg) {
      toast(`📩 Excel CSV hodim/admin bot chatingizga yuborildi! (${res.count || 0} ta)`);
    } else {
      if (res.csv_b64) downloadCsvB64(res.csv_b64, res.filename || "universal_decor_orders.csv");
      toast(`📥 Excel (CSV) yuklandi (${res.count || 0} ta). Botda olish uchun hodim botida /start bosing`);
    }
  } catch (e) { toast("❌ " + e.message); }
}

/* ─── 2. MAHSULOTLAR (RASMLI RO'YXAT + TO'LIQ TAHRIR) ─── */
async function loadProducts() {
  const [res, stRes] = await Promise.all([api("/api/products"), api("/api/store-settings")]);
  cache.categories = res.categories;
  cache.products = res.products;
  if (stRes?.settings) cache.storeSettings = stRes.settings;
  renderProducts();
}

function renderProducts() {
  let list = cache.products;
  if (prodFilter === "unpriced") list = list.filter(p => typeof p.price !== "number" && typeof p.usd !== "number");
  else if (prodFilter === "oos") list = list.filter(p => p.stock === false || (typeof p.stock_qty === "number" && p.stock_qty <= 0));
  else if (prodFilter === "lowstk") list = list.filter(p => typeof p.stock_qty === "number" && p.stock_qty <= 5);
  else if (prodFilter !== "all") list = list.filter(p => p.cat === prodFilter);
  if (prodQ) {
    const q = prodQ.toLowerCase();
    list = list.filter(p => p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q));
  }

  const own = isOwner();
  const chips = [
    `<button class="chip${prodFilter === "all" ? " on" : ""}" onclick="prodFilter='all';prodLimit=40;renderProducts()">Barchasi (${cache.products.length})</button>`,
    ...(own ? [`<button class="chip${prodFilter === "unpriced" ? " on" : ""}" onclick="prodFilter='unpriced';prodLimit=40;renderProducts()">Narxsiz</button>`] : []),
    `<button class="chip${prodFilter === "lowstk" ? " on" : ""}" onclick="prodFilter='lowstk';prodLimit=40;renderProducts()">📦 Kam qoldiq</button>`,
    `<button class="chip${prodFilter === "oos" ? " on" : ""}" onclick="prodFilter='oos';prodLimit=40;renderProducts()">🔴 Tugagan</button>`,
    ...cache.categories.map(c => `<button class="chip${prodFilter === c.id ? " on" : ""}" onclick="prodFilter='${c.id}';prodLimit=40;renderProducts()"><span data-raw>${esc(c.name)}</span></button>`),
  ].join("");

  const usdRate = Number((cache.storeSettings || {}).usdRate || 0);
  const shown = list.slice(0, prodLimit);
  const rows = shown.map(p => {
    const inStock = p.stock !== false && !(typeof p.stock_qty === "number" && p.stock_qty <= 0);
    const pTxt = typeof p.price === "number" ? fmtSum(p.price) : (typeof p.usd === "number" ? (p.usd + " $" + (usdRate > 0 ? ` (~${fmtSum(p.usd * usdRate)})` : "")) : "Kelishiladi");
    const sqBadge = typeof p.stock_qty === "number" ? ` · <span style="color:${p.stock_qty <= 5 ? "var(--warn)" : "var(--ok)"};font-weight:700">📦 ${p.stock_qty}</span>` : "";
    const fb = p.img && p.img.startsWith("img/custom_") ? ` onerror="this.onerror=null;this.src='${API_BASE}/api/uploads/${esc(p.img.slice(4))}'"` : "";
    const thumbHtml = p.img ? `<img class="thumb" src="${esc(p.img)}"${fb} alt="">` : `<div class="thumb">🏛</div>`;
    const actsHtml = own
      ? `<button class="btn-sm btn-gold" title="Tahrirlash" onclick="openEditProductModal('${esc(p.id)}')">✏️</button>
         <button class="btn-sm ${inStock ? "btn-ok" : "btn-err"}" onclick="toggleStock('${esc(p.id)}',${!inStock})">${inStock ? "Bor" : "Tugadi"}</button>
         <button class="btn-sm btn-err" title="O'chirish" onclick="deleteProduct('${esc(p.id)}','${esc(p.name)}')">🗑</button>`
      : `${can("products.price") ? `<button class="btn-sm btn-gold" title="Narx" onclick="quickPrice('${esc(p.id)}')">💲</button>` : ""}
         ${can("products.stock") ? `<button class="btn-sm ${inStock ? "btn-ok" : "btn-err"}" onclick="toggleStock('${esc(p.id)}',${!inStock})">${inStock ? "Bor" : "Tugadi"}</button>` : ""}
         ${can("promo.share") ? `<button class="btn-sm btn-gold" onclick="openStaffPromoModal('${esc(p.id)}')">📣 Reklama</button>` : ""}`;
    return `
      <div class="row">
        ${thumbHtml}
        <div style="flex:1;min-width:0">
          <div style="font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${inStock ? "🟢" : "🔴"} <span data-raw>${esc(p.name)}</span></div>
          <div style="font-size:11px;color:var(--fg-m)"><b>${esc(pTxt)}</b>${p.unit ? " / " + esc(p.unit) : ""}${sqBadge} ${p.tag ? "· 🏷 <span data-raw>" + esc(p.tag) + "</span>" : ""}</div>
        </div>
        <div style="display:flex;gap:5px">${actsHtml}</div>
      </div>`;
  }).join("") || `<div style="text-align:center;color:var(--fg-m);padding:16px">Hech narsa topilmadi</div>`;

  const activeCat = own ? cache.categories.find(c => c.id === prodFilter) : null;
  const catBar = activeCat ? `<div class="row" style="margin-bottom:8px;background:var(--surf2);padding:8px 10px;border-radius:10px"><span style="font-size:12px"><b data-raw>${esc(activeCat.name)}</b></span><button class="btn-sm btn-err" onclick="deleteCategory('${esc(activeCat.id)}','${esc(activeCat.name)}')">🗑 Kategoriyani o'chirish</button></div>` : "";
  const moreBtn = list.length > prodLimit ? `<button class="btn-sm btn-navy" style="width:100%;margin-top:8px;padding:10px" onclick="prodLimit+=40;renderProducts()">Yana ko'rish (${list.length - prodLimit} ta qoldi)</button>` : "";
  const topBlock = own
    ? `<div class="grid3" style="margin-bottom:10px">
         <button class="btn" style="padding:10px 6px;font-size:12px" onclick="openNewProductModal()">➕ Mahsulot</button>
         <button class="btn btn-navy" style="padding:10px 6px;font-size:12px" onclick="openNewCategoryModal()">🗂 Kategoriya</button>
         <button class="btn btn-gold" style="padding:10px 6px;font-size:12px" onclick="openBulkExcelModal()">📊 Excel narx</button>
       </div>`
    : `<div class="card" style="background:rgba(198,163,106,.14);border-color:var(--gold);padding:10px 12px;font-size:12px">🔒 <b>Katalog & Reklama (Faqat ko'rish):</b> narxlarni faqat Bosh Admin o'zgartira oladi. Istalgan mahsulotda <b>📣 Reklama</b> tugmasini bosib mijozga rasm va post yuboring!</div>`;

  el("app").innerHTML = `
    <div class="wrap">
      ${topBlock}
      <div class="card">
        <input placeholder="🔍 Nomi yoki kodi bilan qidirish..." value="${esc(prodQ)}" oninput="prodQ=this.value;prodLimit=40;renderProducts()" style="margin-bottom:9px">
        <div class="chips">${chips}</div>
        ${catBar}
        ${rows}
        ${moreBtn}
      </div>
    </div>`;
}

async function openStaffPromoModal(pid) {
  const p = cache.products.find(x => x.id === pid);
  if (!p) return;
  const imgUrl = `${API_BASE}/api/staff/promo-asset/${encodeURIComponent(pid)}?fmt=png&token=${encodeURIComponent(token)}&t=${Date.now()}`;
  openModal(`
    <h3 style="font-size:16px;margin-bottom:8px">📣 Universal Decor Reklama · <span data-raw>${esc(p.name)}</span></h3>
    <img class="promo-prev" src="${esc(imgUrl)}" alt="Reklama poster">
    <textarea id="spText" rows="5" style="font-size:11.5px;margin-bottom:8px">Yuklanmoqda...</textarea>
    <div class="grid2" style="margin-bottom:8px">
      <button class="btn-sm btn-gold" style="padding:9px" onclick="downloadPromoAsset('${esc(pid)}','png')">🖼 Rasm yuklash</button>
      <button class="btn-sm btn-navy" style="padding:9px" onclick="downloadPromoAsset('${esc(pid)}','pdf')">📄 PDF yuklash</button>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn" style="flex:1" onclick="copyPlainText(el('spText').value)">📋 Matn nusxa</button>
      <button class="btn btn-navy" style="flex:1" id="spTgBtn" onclick="sendStaffPromoTg('${esc(pid)}')">🚀 Botga (Rasm+PDF)</button>
    </div>
    <button class="btn-sm" style="width:100%;margin-top:8px;background:transparent;color:var(--fg-m)" onclick="closeModal()">Yopish</button>
  `);
  try {
    const res = await api(`/api/staff/share-promo/${encodeURIComponent(pid)}`, { method: "POST" });
    if (el("spText")) el("spText").value = res.promo_text || "";
    if (res.sent_tg) toast("🚀 Dizaynli rasm va PDF botingizga yuborildi!");
  } catch (e) { if (el("spText")) el("spText").value = "❌ " + e.message; }
}

async function downloadPromoAsset(pid, fmt) {
  try {
    toast("⏳ Tayyorlanmoqda...");
    const r = await fetch(`${API_BASE}/api/staff/promo-asset/${encodeURIComponent(pid)}?fmt=${fmt}&dl=1`, {
      headers: { Authorization: "Bearer " + token },
    });
    if (!r.ok) throw new Error("Yuklab bo'lmadi");
    const blob = await r.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `UniversalDecor_${pid}.${fmt}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
    toast(fmt === "pdf" ? "📄 PDF yuklandi!" : "🖼 Rasm yuklandi!");
  } catch (e) { toast("❌ " + e.message); }
}

async function sendStaffPromoTg(pid) {
  if (el("spTgBtn")) el("spTgBtn").disabled = true;
  try {
    const res = await api(`/api/staff/share-promo/${encodeURIComponent(pid)}`, { method: "POST" });
    toast(res.sent_tg ? "✅ Rasm va PDF bot chatingizga yuborildi!" : "⚠️ Telegram ID ulanmagan (yuqoridan yuklab oling)");
  } catch (e) { toast("❌ " + e.message); }
  finally { if (el("spTgBtn")) el("spTgBtn").disabled = false; }
}

function openBulkExcelModal() {
  openModal(`
    <h3 style="font-size:16px;margin-bottom:6px">📊 Excel (CSV) orqali narx va ombor</h3>
    <p style="font-size:12px;color:var(--fg-m);margin-bottom:10px">Katalogni yuklab oling, Excel'da narx/qoldiqni yozib saqlang va pastdan yuklang (yoki jadvaldan nusxalab tashlang).</p>
    <div class="grid2" style="margin-bottom:10px">
      <button class="btn-sm btn-navy" style="padding:10px" onclick="downloadCatalogCsv('unpriced')">📥 Narxsizlar CSV</button>
      <button class="btn-sm btn-gold" style="padding:10px" onclick="downloadCatalogCsv('all')">📥 Barchasi CSV</button>
    </div>
    <div class="field"><label>CSV faylni tanlash (.csv)</label><input type="file" accept=".csv,.txt" onchange="loadCsvFileIntoBox(this)"></div>
    <div class="field"><label>Yoki Excel'dan ko'chirib tashlang (ID, Narx, Qoldiq)</label><textarea id="bulkCsvTxt" rows="5" placeholder="ID,Kategoriya,Nomi,Narx,Birlik,Qoldiq&#10;p1,,3D Panel,45000,dona,120"></textarea></div>
    <div style="display:flex;gap:8px">
      <button class="btn" id="bulkImpBtn" onclick="submitBulkCsv()">🚀 Yangilash</button>
      <button class="btn-sm btn-err" onclick="closeModal()">Yopish</button>
    </div>
  `);
}

function loadCsvFileIntoBox(inp) {
  const f = inp.files && inp.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = ev => { if (el("bulkCsvTxt")) el("bulkCsvTxt").value = String(ev.target.result || ""); };
  r.readAsText(f, "utf-8");
}

async function downloadCatalogCsv(only) {
  try {
    toast("⏳ Katalog tayyorlanmoqda...");
    const res = await api(`/api/products/export?only=${encodeURIComponent(only)}&send_tg=1`);
    if (res.sent_tg) toast(`📩 ${res.count} ta mahsulot hodim/admin bot chatingizga yuborildi!`);
    else {
      if (res.csv_b64) downloadCsvB64(res.csv_b64, res.filename || "UniversalDecor_Katalog.csv");
      toast(`📥 ${res.count} ta mahsulot CSV yuklandi`);
    }
  } catch (e) { toast("❌ " + e.message); }
}

async function submitBulkCsv() {
  const csv_text = (el("bulkCsvTxt")?.value || "").trim();
  if (!csv_text) { toast("CSV matn yoki fayl kiriting"); return; }
  el("bulkImpBtn").disabled = true;
  try {
    const res = await api("/api/products/bulk-import", { method: "POST", body: JSON.stringify({ csv_text }) });
    closeModal();
    const errNote = (res.errors && res.errors.length) ? ` (${res.errors.length} ta xato)` : "";
    toast(`✅ ${res.updated} ta mahsulot yangilandi${errNote}`);
    await loadProducts();
  } catch (e) { toast("❌ " + e.message); if (el("bulkImpBtn")) el("bulkImpBtn").disabled = false; }
}

function openNewCategoryModal() {
  openModal(`
    <h3>🗂 Yangi kategoriya</h3>
    <div class="grid2">
      <div class="field"><label>Emoji</label><input id="cEm" value="✨" placeholder="🏛" data-raw></div>
      <div class="field"><label>Nomi (O'zbekcha) *</label><input id="cName" placeholder="Masalan: Dekor panellar"></div>
    </div>
    <div class="field"><label>Ruscha nomi (ixtiyoriy)</label><input id="cRu" placeholder="Декор панели"></div>
    <div class="field"><label>Rasm (ixtiyoriy)</label><input type="file" accept="image/*" onchange="readCompressedImage(this,'cPrev')"><img id="cPrev" class="img-prev"></div>
    <div class="mod-actions">
      <button class="btn btn-navy" onclick="closeModal()">Bekor</button>
      <button class="btn" onclick="saveNewCategory()">Saqlash</button>
    </div>`);
}

async function saveNewCategory() {
  const name = el("cName").value.trim(), em = el("cEm").value.trim() || "✨", ru = el("cRu").value.trim();
  if (!name) { toast("Kategoriya nomini kiriting"); return; }
  try {
    const body = { name, em, ru };
    if (pendingImg) { body.image_b64 = pendingImg.b64; body.image_ext = pendingImg.ext; }
    const res = await api("/api/categories", { method: "POST", body: JSON.stringify(body) });
    closeModal();
    toast(res.sync_ok ? "✅ Kategoriya GitHub'ga qo'shildi" : "✅ Kategoriya qo'shildi");
    await loadProducts();
  } catch (e) { toast("❌ " + e.message); }
}

async function deleteCategory(cid, name) {
  if (!(await udConfirm(`"${name}" kategoriyasini o'chirilsinmi?`))) return;
  try {
    await api(`/api/categories/${encodeURIComponent(cid)}`, { method: "DELETE" });
    prodFilter = "all";
    toast("🗑 Kategoriya o'chirildi");
    await loadProducts();
  } catch (e) { toast("❌ " + e.message); }
}

function catOptionsHtml(sel) {
  return cache.categories.map(c => `<option value="${esc(c.id)}"${c.id === sel ? " selected" : ""}>${esc(c.name)}</option>`).join("");
}

function openNewProductModal() {
  openModal(`
    <h3 style="font-size:16px;margin-bottom:10px">➕ Yangi mahsulot</h3>
    <div class="field"><label>Kategoriya</label><select id="npCat">${catOptionsHtml("plintus")}</select></div>
    <div class="field"><label>Mahsulot nomi *</label><input id="npName" placeholder="Masalan: Dekor Karniz K-10"></div>
    <div class="grid2" style="margin-bottom:0">
      <div class="field"><label>Narx (25000, 18$ yoki 0)</label><input id="npPrice" placeholder="25000"></div>
      <div class="field"><label>Birlik</label><input id="npUnit" value="dona" placeholder="metr / dona / kv.m"></div>
      <div class="field"><label>Belgi (ixtiyoriy)</label><input id="npTag" placeholder="NEW / HIT"></div>
      <div class="field"><label>Ombor qoldig'i (soni)</label><input id="npStockQty" type="number" min="0" placeholder="Cheksiz (bo'sh)"></div>
    </div>
    <div class="field"><label>Kod (ixtiyoriy)</label><input id="npId" placeholder="Avto"></div>
    <div class="field"><label>O'lcham / tavsif</label><textarea id="npSpecs" rows="2" placeholder="Eni: 80 mm&#10;Uzunligi: 2 m"></textarea></div>
    <div class="field"><label>Rasm yuklash</label><input type="file" accept="image/*" onchange="readCompressedImage(this,'npPrev')"><img id="npPrev" style="display:none;width:90px;height:90px;object-fit:cover;border-radius:10px;margin-top:6px"></div>
    <div style="display:flex;gap:8px;margin-top:10px"><button class="btn" id="npSaveBtn" onclick="saveNewProduct()">Saqlash</button><button class="btn-sm btn-err" onclick="closeModal()">Bekor</button></div>
  `);
}

async function saveNewProduct() {
  const name = el("npName").value.trim();
  if (!name) { toast("Mahsulot nomini kiriting"); return; }
  el("npSaveBtn").disabled = true;
  try {
    const res = await api("/api/products", {
      method: "POST",
      body: JSON.stringify({
        cat: el("npCat").value, name, id: el("npId").value.trim(),
        raw_price: el("npPrice").value.trim() || "0", unit: el("npUnit").value.trim() || "dona",
        tag: el("npTag").value.trim(), stock_qty: el("npStockQty")?.value.trim() || "", specs: el("npSpecs").value.trim(),
        ...(pendingImg ? { img_b64: pendingImg.b64, img_ext: pendingImg.ext } : {}),
      }),
    });
    closeModal(); toast(res.sync_ok ? "✅ Yangi mahsulot GitHub'ga qo'shildi" : "✅ Qo'shildi"); await loadProducts();
  } catch (e) { toast("❌ " + e.message); if (el("npSaveBtn")) el("npSaveBtn").disabled = false; }
}

function openEditProductModal(pid) {
  const p = cache.products.find(x => x.id === pid); if (!p) return;
  const curPrice = typeof p.price === "number" ? String(p.price) : (typeof p.usd === "number" ? (p.usd + "$") : (p.priceText || "0"));
  const specsTxt = (p.specs || []).map(s => s.join(": ")).join("\n");
  openModal(`
    <h3 style="font-size:16px;margin-bottom:10px">✏️ <span data-raw>${esc(p.name)}</span></h3>
    <div class="field"><label>Kategoriya</label><select id="epCat">${catOptionsHtml(p.cat)}</select></div>
    <div class="field"><label>Nomi</label><input id="epName" value="${esc(p.name)}"></div>
    <div class="grid2" style="margin-bottom:0">
      <div class="field"><label>Narx (25000, 18$ yoki 0)</label><input id="epPrice" value="${esc(curPrice)}"></div>
      <div class="field"><label>Birlik</label><input id="epUnit" value="${esc(p.unit || "")}"></div>
    </div>
    <div class="grid2" style="margin-bottom:0">
      <div class="field"><label>Belgi (HIT, NEW)</label><input id="epTag" value="${esc(p.tag || "")}"></div>
      <div class="field"><label>Ombor qoldig'i (soni)</label><input id="epStockQty" type="number" min="0" value="${p.stock_qty ?? ""}" placeholder="Cheksiz"></div>
    </div>
    <div class="field"><label>O'lchamlar</label><textarea id="epSpecs" rows="2">${esc(specsTxt)}</textarea></div>
    <div class="field"><label>Yangi rasm (ixtiyoriy)</label><input type="file" accept="image/*" onchange="readCompressedImage(this,'epPrev')"><img id="epPrev" style="display:none;width:90px;height:90px;object-fit:cover;border-radius:10px;margin-top:6px"></div>
    <div style="display:flex;gap:6px;margin-top:10px">
      <button class="btn" id="epSaveBtn" onclick="saveEditProduct('${esc(p.id)}')">Saqlash</button>
      <button class="btn-sm btn-err" onclick="deleteProduct('${esc(p.id)}')">🗑</button>
      <button class="btn-sm btn-navy" onclick="closeModal()">Yopish</button>
    </div>
  `);
}

async function saveEditProduct(pid) {
  el("epSaveBtn").disabled = true;
  try {
    const res = await api(`/api/products/${encodeURIComponent(pid)}`, {
      method: "POST",
      body: JSON.stringify({
        cat: el("epCat").value, name: el("epName").value.trim(),
        raw_price: el("epPrice").value.trim(), unit: el("epUnit").value.trim(),
        tag: el("epTag").value.trim(), stock_qty: el("epStockQty")?.value.trim() ?? "", specs: el("epSpecs").value.trim(),
        ...(pendingImg ? { img_b64: pendingImg.b64, img_ext: pendingImg.ext } : {}),
      }),
    });
    closeModal(); toast(res.sync_ok ? "✅ Yangilandi" : "✅ Saqlandi"); await loadProducts();
  } catch (e) { toast("❌ " + e.message); if (el("epSaveBtn")) el("epSaveBtn").disabled = false; }
}

async function deleteProduct(pid, pName = "") {
  const label = pName ? `"${pName}"` : pid;
  if (!(await udConfirm(`${label} mahsulotini butunlay o'chirasizmi?`))) return;
  try {
    const res = await api(`/api/products/${encodeURIComponent(pid)}`, { method: "DELETE" });
    cache.products = (cache.products || []).filter(x => x.id !== pid);
    closeModal();
    toast(res.sync_ok ? "🗑 Mahsulot o'chirildi (Do'konda ~30s da yangilanadi)" : "🗑 Mahsulot serverdan o'chirildi");
    await loadProducts();
  } catch (e) { toast("❌ " + e.message); }
}
async function quickPrice(pid) {
  const v = await udPrompt("💲 Yangi narx", "25000, 18$ yoki 0 = kelishiladi");
  if (v === null) return;
  try { await api(`/api/products/${encodeURIComponent(pid)}/price`, { method: "POST", body: JSON.stringify({ raw_price: v }) }); toast("💲 Narx yangilandi"); await loadProducts(); }
  catch (e) { toast("❌ " + e.message); }
}

async function toggleStock(pid, stock) {
  try { await api(`/api/products/${encodeURIComponent(pid)}/stock`, { method: "POST", body: JSON.stringify({ stock }) }); toast(stock ? "🟢 Bor" : "🔴 Tugagan"); await loadProducts(); }
  catch (e) { toast("❌ " + e.message); }
}

/* ─── 3. ZAKAZLAR (O'ZBEK STATUSLAR + BUYURTMA TARKIBI) ─── */
async function loadOrders() {
  const [res, dres] = await Promise.all([api("/api/orders"), api("/api/drivers")]);
  cache.orders = res.orders || []; cache.drivers = dres.drivers || [];
  updateNavBadges({ orders_new: cache.orders.filter(o => o.status === "new").length });
  renderOrders();
}

function toggleOrderDet(oid) {
  if (expandedOrders.has(oid)) expandedOrders.delete(oid); else expandedOrders.add(oid);
  renderOrders();
}

function renderOrders() {
  const filters = [["all", "Barchasi"], ["new", "🆕 Yangi"], ["accepted", "✅ Qabul"], ["shipping", "🚚 Yo'lda"], ["pending_client", "⏳ Mijoz tasdiqi"], ["done", "🏁 Yetkazildi"], ["cancelled", "❌ Bekor"]];
  const chips = filters.map(([k, l]) => `<button class="chip${orderFilter === k ? " on" : ""}" onclick="orderFilter='${k}';renderOrders()">${l}</button>`).join("");
  const list = orderFilter === "all" ? cache.orders : cache.orders.filter(o => o.status === orderFilter);

  const rows = list.map(o => {
    const [stLbl, stCls] = STATUS_META[o.status] || [o.status, "b-warn"];
    const showDet = expandedOrders.has(o.order_id);
    const payBdg = o.pay_status === "approved" ? `<span class="badge b-ok">💳 To'langan</span>`
      : (o.pay_status === "refunded" ? `<span class="badge b-err">↩️ Vozvrat</span>`
      : (o.pay_status === "pending" ? `<span class="badge b-warn">💳 Chek kutmoqda</span>`
      : (o.pay_status === "rejected" ? `<span class="badge b-err">💳 Rad</span>` : "")));
    const cc = Number(o.client_confirmed || 0);
    const clientBox = cc === 1
      ? `<div style="font-size:11px;background:rgba(16,185,129,.12);color:var(--ok);border-radius:9px;padding:6px 9px;margin-bottom:7px"><b>✅ Mijoz tasdiqladi · ${"⭐".repeat(Math.max(1, o.client_rating || 5))} (${o.client_rating || 5}/5)</b>${o.client_feedback ? `<br>💬 <i data-raw>"${esc(o.client_feedback)}"</i>` : ""}</div>`
      : (cc === -1
        ? `<div style="font-size:11px;background:rgba(239,68,68,.12);color:var(--err);border-radius:9px;padding:6px 9px;margin-bottom:7px"><b>⚠️ Mijoz muammo bildirdi:</b> <i data-raw>${esc(o.client_feedback || "")}</i></div>`
        : (o.status === "pending_client" ? `<div style="font-size:11px;color:var(--warn);margin-bottom:6px">⏳ Mijoz GUI orqali tasdiqlashi kutilmoqda...</div>` : ""));
    const finishBtn = o.status !== "done" && o.status !== "cancelled"
      ? (cc === 1
        ? `<button class="btn-sm btn-ok" onclick="setOrderStatus('${esc(o.order_id)}','done')">🏁 Yakuniy tasdiqlash</button>`
        : `<button class="btn-sm btn-navy" onclick="setOrderStatus('${esc(o.order_id)}','pending_client')">${o.status === "pending_client" ? "🔔 Qayta so'rash" : "📦 Mijozdan tasdiq so'rash"}</button>`)
      : "";
    const pubBtn = isOwner() && cc === 1 && o.client_feedback
      ? `<button class="btn-sm ${o.review_published ? "btn-ok" : "btn-gold"}" onclick="toggleReviewPublish('${esc(o.order_id)}',${!o.review_published})">${o.review_published ? "📢 Do'konda" : "⭐ Do'konga chiqarish"}</button>`
      : "";
    const unclaimed = !o.handled_by && o.status === "new";
    const needClaimFirst = !isOwner() && !o.handled_by;
    const actionsHtml = needClaimFirst
      ? `<button class="btn-sm btn-ok" onclick="claimOrder('${esc(o.order_id)}')">🙋‍♂️ Qabul qilish</button>`
      : `${o.status === "new" ? `<button class="btn-sm btn-ok" onclick="setOrderStatus('${esc(o.order_id)}','accepted')">✅ Qabul</button>` : ""}
         ${o.status !== "done" && o.status !== "cancelled" ? `<button class="btn-sm btn-gold" onclick="dispatchYandex('${esc(o.order_id)}')">🚕 Yandex</button><button class="btn-sm btn-gold" onclick="dispatchPrivate('${esc(o.order_id)}')">🚚 Xususiy</button>` : ""}
         ${finishBtn}
         ${pubBtn}
         ${can("orders.assign") ? `<button class="btn-sm btn-gold" onclick="openAssignModal('order','${esc(o.order_id)}','${esc(o.handled_by || "")}')">👤 ${o.handled_by ? "@" + esc(o.handled_by) : "Hodim"}</button>` : ""}
         <button class="btn-sm btn-navy" onclick="openMsgModal('${esc(o.order_id)}')">💬 Xabar</button>
         ${o.status !== "cancelled" && o.status !== "done" ? `<button class="btn-sm btn-err" onclick="setOrderStatus('${esc(o.order_id)}','cancelled')">❌</button>` : ""}`;
    return `
      <div class="card"${unclaimed ? ` style="border-color:rgba(16,185,129,.55)"` : ""}>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;cursor:pointer;gap:6px" onclick="toggleOrderDet('${esc(o.order_id)}')">
          <b>${o.kind === "delivery" || o.kind === "usta" ? "🚚" : "📦"} №${esc(o.order_id)} · <span data-raw>${esc(o.customer_name)}</span></b>
          <div style="display:flex;gap:4px;flex-wrap:wrap">${payBdg}<span class="badge ${stCls}">${stLbl}</span></div>
        </div>
        <div style="font-size:12px;color:var(--fg-m);margin-bottom:6px">📞 ${esc(o.phone)} · 💰 <b>${esc(o.total)}</b> · ${esc(o.created_at)}${o.handled_by ? ` · 👤 <b>@${esc(o.handled_by)}</b>` : ` · <b style="color:var(--gold-t)">Yangi (qabul qilinmagan)</b>`}</div>
        ${o.delivery_info ? `<div style="font-size:12px;color:var(--gold-t);font-weight:600;margin-bottom:6px">${esc(o.delivery_info)}</div>` : ""}
        ${(o.pickup_photo || o.delivery_photo) ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">${o.pickup_photo ? `<button class="btn-sm btn-navy" onclick="zoomReceipt('${API_BASE}/api/uploads/${esc(o.pickup_photo)}')">📸 Yuk olingan</button>` : ""}${o.delivery_photo ? `<button class="btn-sm btn-ok" onclick="zoomReceipt('${API_BASE}/api/uploads/${esc(o.delivery_photo)}')">📸 Topshirilgan</button>` : ""}</div>` : ""}
        ${clientBox}
        ${showDet && o.details_text ? `<div class="ord-det" data-raw>${esc(o.details_text)}</div>` : `<div style="font-size:11px;color:var(--gold-t);margin-bottom:7px;cursor:pointer" onclick="toggleOrderDet('${esc(o.order_id)}')">▸ Tarkibini ko'rish</div>`}
        <div style="display:flex;gap:5px;flex-wrap:wrap">${actionsHtml}</div>
      </div>`;
  }).join("") || `<div class="card" style="text-align:center;color:var(--fg-m)">Buyurtmalar yo'q</div>`;
  const staffBar = !isOwner()
    ? `${localStorage.getItem("ud_owner_backup") ? `<div class="card" style="background:rgba(198,163,106,.18);border-color:var(--gold);display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 12px"><span style="font-size:12px"><b>👁 Hodim rejimida ko'ryapsiz</b></span><button class="btn-sm btn-navy" onclick="exitImpersonate()">👑 Adminga qaytish</button></div>` : `<div style="display:flex;justify-content:flex-end;margin-bottom:6px"><button class="btn-sm btn-navy" onclick="openSelfPwdModal()">🔑 Parolni o'zgartirish</button></div>`}`
    : "";
  el("app").innerHTML = `<div class="wrap">${staffBar}<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px"><div class="chips" style="flex:1">${chips}</div>${isOwner() ? `<button class="btn-sm btn-err" style="white-space:nowrap;flex-shrink:0" onclick="openCleanupModal('orders')">🧹 Tozalash</button>` : ""}</div>${rows}</div>`;
}

function openMsgModal(oid) {
  const o = cache.orders.find(x => x.order_id === oid) || {};
  openModal(`<h3 style="font-size:16px;margin-bottom:8px">💬 <span data-raw>${esc(o.customer_name || "Mijoz")}</span> (№${esc(oid)})</h3><textarea id="mCustTxt" rows="3" placeholder="Mijozga xabar yozing..."></textarea><div style="display:flex;gap:8px;margin-top:10px"><button class="btn" onclick="sendCustMsg('${esc(oid)}')">Yuborish</button><button class="btn-sm btn-err" onclick="closeModal()">Bekor</button></div>`);
}
async function sendCustMsg(oid) {
  const text = el("mCustTxt").value.trim(); if (!text) return;
  try { await api(`/api/orders/${encodeURIComponent(oid)}/message`, { method: "POST", body: JSON.stringify({ text }) }); closeModal(); toast("💬 Xabar yuborildi"); }
  catch (e) { toast("❌ " + e.message); }
}

function dispatchYandex(oid) {
  openModal(`<h3 style="font-size:16px;margin-bottom:10px">🚕 Yandex orqali (№${esc(oid)})</h3><div class="field"><label>Mashina markasi va raqami *</label><input id="mYCar" placeholder="Cobalt 01A777AA"></div><div class="field"><label>Yandex kuzatuv silkasi</label><input id="mYLink" placeholder="https://taxi.yandex.uz/..."></div><div style="display:flex;gap:8px"><button class="btn" onclick="saveYandexModal('${esc(oid)}')">Yuborish</button><button class="btn-sm btn-err" onclick="closeModal()">Bekor</button></div>`);
}
async function saveYandexModal(oid) {
  const car = el("mYCar").value.trim(), link = el("mYLink").value.trim();
  if (!car) { toast("Mashina raqamini kiriting"); return; }
  try { await api(`/api/orders/${encodeURIComponent(oid)}/delivery`, { method: "POST", body: JSON.stringify({ delivery_type: "yandex", car, link }) }); closeModal(); toast("🚕 Yandex yo'lga chiqdi!"); await loadOrders(); }
  catch (e) { toast("❌ " + e.message); }
}

function dispatchPrivate(oid) {
  openModal(`<h3 style="font-size:16px;margin-bottom:10px">🚚 Kuryer / Yetkazish (№${esc(oid)})</h3><div class="field"><label>Haydovchi / Kuryer ismi *</label><input id="mDName" placeholder="Ali"></div><div class="field"><label>Telefon (+998 ...) *</label><input id="mDPhone" type="tel" value="+998 " placeholder="+998 90 123 45 67"></div><div class="field"><label>Mashina markasi / raqami</label><input id="mDCar" placeholder="Labo 01B123BB"></div><div style="display:flex;gap:8px"><button class="btn" onclick="savePrivateModal('${esc(oid)}')">Yuborish</button><button class="btn-sm btn-err" onclick="closeModal()">Bekor</button></div>`);
}
async function pickSavedDriver(oid, driver_id) {
  try { await api(`/api/orders/${encodeURIComponent(oid)}/delivery`, { method: "POST", body: JSON.stringify({ delivery_type: "private", driver_id }) }); closeModal(); toast("🚚 Yo'lga chiqdi!"); await loadOrders(); }
  catch (e) { toast("❌ " + e.message); }
}
async function savePrivateModal(oid) {
  const driver_name = el("mDName").value.trim(), driver_phone = el("mDPhone").value.trim(), car = el("mDCar").value.trim();
  if (!driver_name || !driver_phone) { toast("Ism va telefon kiriting"); return; }
  try { await api(`/api/orders/${encodeURIComponent(oid)}/delivery`, { method: "POST", body: JSON.stringify({ delivery_type: "private", driver_name, driver_phone, car }) }); closeModal(); toast("🚚 Yo'lga chiqdi!"); await loadOrders(); }
  catch (e) { toast("❌ " + e.message); }
}
async function claimOrder(oid) {
  try { await api(`/api/orders/${encodeURIComponent(oid)}/claim`, { method: "POST", body: "{}" }); toast("🙋‍♂️ Buyurtma sizga biriktirildi!"); await loadOrders(); }
  catch (e) { toast("❌ " + e.message); await loadOrders(); }
}
async function setOrderStatus(oid, status) {
  try { await api(`/api/orders/${encodeURIComponent(oid)}/status`, { method: "POST", body: JSON.stringify({ status }) }); toast("✅ Status yangilandi"); await loadOrders(); }
  catch (e) { toast("❌ " + e.message); }
}
async function toggleReviewPublish(oid, published) {
  try {
    const res = await api(`/api/orders/${encodeURIComponent(oid)}/review-publish`, { method: "POST", body: JSON.stringify({ published }) });
    toast(published ? (res.sync_ok ? "📢 Fikr do'konga chiqarildi!" : "✅ Chop etildi") : "🔒 Do'kondan yashirildi");
    if (curTab === "stats") await loadStats(); else await loadOrders();
  } catch (e) { toast("❌ " + e.message); }
}

/* ─── 4. CHEKLAR (JONLI RASM KO'RISH BILAN) ─── */
function zoomReceipt(url) {
  openModal(`<img src="${esc(url)}" style="width:100%;border-radius:10px;max-height:74vh;object-fit:contain"><button class="btn-sm btn-navy" style="width:100%;margin-top:10px" onclick="closeModal()">Yopish</button>`);
}

function payQueryString() {
  const qs = new URLSearchParams({ period: payPeriod, status: payStatus, limit: "300" });
  if (payPeriod === "custom") {
    if (payFrom) qs.set("from", payFrom);
    if (payTo) qs.set("to", payTo);
  }
  if (payQuery.trim()) qs.set("q", payQuery.trim());
  return qs.toString();
}

function setPayPeriod(p) {
  payPeriod = p;
  if (p === "custom" && !payFrom && !payTo) {
    const todayIso = new Date().toISOString().slice(0, 10);
    payFrom = todayIso;
    payTo = todayIso;
  }
  loadPayments();
}

function applySinglePayDate(val) {
  const d = String(val || "").trim().slice(0, 10);
  if (!d) return;
  payPeriod = "custom";
  payFrom = d;
  payTo = d;
  loadPayments();
}

function applyCustomPayRange() {
  const f = (el("payFromIn")?.value || "").trim().slice(0, 10);
  const t = (el("payToIn")?.value || "").trim().slice(0, 10);
  payPeriod = "custom";
  payFrom = f || t;
  payTo = t || f;
  loadPayments();
}

function applyPaySearch() {
  payQuery = (el("paySearchIn")?.value || "").trim();
  loadPayments();
}

function resetPayFilters() {
  payPeriod = "all";
  payFrom = "";
  payTo = "";
  payStatus = "all";
  payQuery = "";
  loadPayments();
}

async function loadPayments() {
  const res = await api("/api/payments?" + payQueryString());
  cache.payments = res.payments || [];
  const pendingCnt = typeof res.pending_count === "number"
    ? res.pending_count
    : cache.payments.filter(p => p.status === "pending").length;
  updateNavBadges({ pay_pending: pendingCnt });
  renderPayments();
}

function renderPayments() {
  const list = cache.payments || [];
  const periodBtns = [
    ["all", "Barchasi"], ["today", "Bugun"], ["week", "7 kun"], ["month", "1 oy"], ["3month", "3 oy"], ["year", "1 yil"], ["custom", "📅 Sana"],
  ].map(([k, l]) => `<button class="chip${payPeriod === k ? " on" : ""}" onclick="setPayPeriod('${k}')">${l}</button>`).join("");

  const statusBtns = [
    ["all", "Hammasi"], ["pending", "⏳ Jarayonda"], ["approved", "✅ Tasdiq"], ["refunded", "↩️ Vozvrat"], ["rejected", "❌ Rad"],
  ].map(([k, l]) => `<button class="chip${payStatus === k ? " on" : ""}" onclick="payStatus='${k}';loadPayments()">${l}</button>`).join("");

  const exactVal = (payPeriod === "custom" && payFrom && payFrom === payTo) ? payFrom : "";
  const customDateBox = payPeriod === "custom" ? `
    <div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border)">
      <div style="display:grid;grid-template-columns:1fr auto;gap:6px;align-items:end;margin-bottom:6px">
        <div><label style="font-size:10px;color:var(--fg-m)">📅 Aniq kun (masalan, 3 oy oldingi sana)</label><input id="paySingleIn" type="date" value="${esc(exactVal)}" onchange="applySinglePayDate(this.value)"></div>
        <button class="btn-sm btn-gold" style="padding:10px 12px" onclick="applySinglePayDate(el('paySingleIn')?.value)">Shu kun</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:6px;align-items:end">
        <div><label style="font-size:10px;color:var(--fg-m)">Dan</label><input id="payFromIn" type="date" value="${esc(payFrom)}"></div>
        <div><label style="font-size:10px;color:var(--fg-m)">Gacha</label><input id="payToIn" type="date" value="${esc(payTo)}"></div>
        <button class="btn-sm btn-navy" style="padding:10px 12px" onclick="applyCustomPayRange()">Oraliq</button>
      </div>
    </div>` : "";

  const filterCard = `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">
        <b style="font-size:13px">📅 Sana va Holat bo'yicha tanlash (${list.length} ta)</b>
        <div style="display:flex;gap:5px;align-items:center">
          ${(payPeriod !== "all" || payStatus !== "all" || payQuery) ? `<button class="btn-sm btn-navy" onclick="resetPayFilters()">Tozalash ↺</button>` : ""}
          ${isOwner() ? `<button class="btn-sm btn-err" onclick="openCleanupModal('payments')">🧹 O'chirish</button>` : ""}
        </div>
      </div>
      <div class="chips" style="margin-bottom:6px">${periodBtns}</div>
      <div style="display:flex;gap:6px;margin-bottom:6px">
        <input id="paySearchIn" value="${esc(payQuery)}" placeholder="🔍 Zakaz №, chek №, mijoz, telefon..." onkeydown="if(event.key==='Enter')applyPaySearch()">
        <button class="btn-sm btn-gold" style="white-space:nowrap;padding:0 12px" onclick="applyPaySearch()">Izlash</button>
      </div>
      <div class="chips" style="margin-bottom:0">${statusBtns}</div>
      ${customDateBox}
    </div>`;

  const rows = list.map(p => {
    const cls = p.status === "approved" ? "b-ok" : ((p.status === "rejected" || p.status === "refunded") ? "b-err" : "b-warn");
    const lbl = p.status === "approved" ? "✅ Tasdiqlandi" : (p.status === "refunded" ? "↩️ Vozvrat" : (p.status === "rejected" ? "❌ Rad etildi" : "⏳ Jarayonda"));
    const fUrl = `${API_BASE}/api/payments/${encodeURIComponent(p.pay_id)}/file?token=${encodeURIComponent(token)}`;
    const mediaHtml = p.file_kind === "photo"
      ? `<img class="pay-img" src="${fUrl}" onclick="zoomReceipt('${fUrl}')" alt="Chek">`
      : `<a class="btn-sm btn-gold" style="display:inline-block;margin-bottom:8px;text-decoration:none" href="${fUrl}" target="_blank">📄 Chek faylini ochish</a>`;
    const refundBox = p.status === "refunded"
      ? `<div style="font-size:11px;background:rgba(239,68,68,.12);color:var(--err);border-radius:8px;padding:7px 9px;margin-top:4px"><b>↩️ Vozvrat qilingan</b> · ${esc(p.refunded_by || "—")} · ${esc(p.refunded_at || "")}${p.refund_reason ? `<br>📝 Sabab: <i data-raw>${esc(p.refund_reason)}</i>` : ""}</div>`
      : "";
    const actionsRow = p.status === "pending"
      ? `<div style="display:flex;gap:8px"><button class="btn-sm btn-ok" style="flex:1;padding:10px" onclick="reviewPay('${esc(p.pay_id)}','approved')">✅ Tasdiqlash</button><button class="btn-sm btn-err" style="flex:1;padding:10px" onclick="reviewPay('${esc(p.pay_id)}','rejected')">❌ Rad etish</button></div>`
      : (p.status === "approved"
        ? `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="font-size:11px;color:var(--fg-m)">Tekshirdi: ${esc(p.reviewed_by || "—")}</span><button class="btn-sm btn-err" onclick="openRefundModal('${esc(p.pay_id)}','${esc(p.order_id || "")}','${esc(p.customer_name || "")}')">↩️ Vozvrat</button></div>`
        : `<div style="font-size:11px;color:var(--fg-m)">Tekshirdi: ${esc(p.reviewed_by || "—")}</div>`);
    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <b>💳 №${esc(p.pay_id)} ${p.order_id ? "(Zakaz №" + esc(p.order_id) + ")" : ""}</b>
          <span class="badge ${cls}">${lbl}</span>
        </div>
        <div style="font-size:12px;color:var(--fg-m);margin-bottom:6px">👤 <span data-raw>${esc(p.customer_name)}</span> (${esc(p.username)})${p.phone ? " · " + esc(p.phone) : ""} · ${esc(p.created_at)}${p.assigned_to ? ` · 👨‍💼 <b>@${esc(p.assigned_to)}</b>` : ""}</div>
        ${p.order_total ? `<div style="font-size:12px;font-weight:700;color:var(--gold-t);margin-bottom:6px">💰 Buyurtma summasi: ${esc(p.order_total)}</div>` : ""}
        ${mediaHtml}
        ${can("payments.assign") && p.status === "pending" ? `<button class="btn-sm btn-gold" style="width:100%;margin-bottom:7px;padding:8px" onclick="openAssignModal('payment','${esc(p.pay_id)}','${esc(p.assigned_to || "")}')">👤 Hodimga biriktirish ${p.assigned_to ? "(@" + esc(p.assigned_to) + ")" : ""}</button>` : ""}
        ${actionsRow}
        ${refundBox}
      </div>`;
  }).join("") || `<div class="card" style="text-align:center;color:var(--fg-m)">Tanlangan sana yoki filtrlarda cheklar topilmadi</div>`;
  el("app").innerHTML = `<div class="wrap">${filterCard}${rows}</div>`;
}
async function reviewPay(payId, decision) {
  try { await api(`/api/payments/${encodeURIComponent(payId)}/review`, { method: "POST", body: JSON.stringify({ decision }) }); toast(decision === "approved" ? "✅ Chek tasdiqlandi" : "❌ Rad etildi"); await loadPayments(); }
  catch (e) { toast("❌ " + e.message); }
}
function openRefundModal(payId, orderId = "", custName = "") {
  openModal(`
    <h3 style="font-size:16px;margin-bottom:6px">↩️ Chekni vozvrat qilish</h3>
    <div style="font-size:12px;color:var(--fg-m);margin-bottom:10px">Chek <b>№${esc(payId)}</b>${orderId ? ` · Zakaz <b>№${esc(orderId)}</b>` : ""}${custName ? ` · 👤 <span data-raw>${esc(custName)}</span>` : ""}</div>
    <div class="field"><label>Vozvrat sababi</label><textarea id="rfReason" rows="2" placeholder="Masalan: Mijoz mahsulotni qaytardi / summa qaytarildi"></textarea></div>
    <label style="display:flex;align-items:center;gap:8px;font-size:12px;margin-bottom:8px;cursor:pointer"><input id="rfStock" type="checkbox" checked style="width:auto"> 📦 Ombordagi mahsulot qoldig'ini qayta tiklash</label>
    <label style="display:flex;align-items:center;gap:8px;font-size:12px;margin-bottom:12px;cursor:pointer"><input id="rfCancel" type="checkbox" checked style="width:auto"> ❌ Zakazni bekor qilingan (Vozvrat) ga o'tkazish</label>
    <div style="display:flex;gap:8px"><button class="btn" id="rfBtn" style="background:var(--err-solid);color:#fff" onclick="submitRefund('${esc(payId)}')">↩️ Vozvratni tasdiqlash</button><button class="btn-sm btn-navy" onclick="closeModal()">Bekor</button></div>
  `);
}
async function submitRefund(payId) {
  const reason = (el("rfReason")?.value || "").trim();
  const restore_stock = !!el("rfStock")?.checked;
  const cancel_order = !!el("rfCancel")?.checked;
  if (el("rfBtn")) el("rfBtn").disabled = true;
  try {
    const res = await api(`/api/payments/${encodeURIComponent(payId)}/refund`, {
      method: "POST",
      body: JSON.stringify({ reason, restore_stock, cancel_order }),
    });
    closeModal();
    toast(res.stock_restored ? "↩️ Vozvrat qilindi va ombor tiklandi!" : "↩️ Vozvrat rasmiylashtirildi!");
    await loadPayments();
  } catch (e) {
    toast("❌ " + e.message);
    if (el("rfBtn")) el("rfBtn").disabled = false;
  }
}

/* ─── PRO SMETA KALKULYATOR (HODIM & ADMIN) ─── */
async function loadCalcTab() {
  if (!cache.products.length) {
    const [res, stRes] = await Promise.all([api("/api/products"), api("/api/store-settings")]);
    cache.products = res.products || [];
    cache.categories = res.categories || [];
    if (stRes?.settings) cache.storeSettings = stRes.settings;
  }
  renderAdminCalc();
}

function renderAdminCalc() {
  const modeBtns = [["plintus", "📐 Plintus"], ["panel", "🧱 Panel / Polibeton"], ["reyka", "🪵 Reyka"]].map(([k, l]) =>
    `<button class="${admCalcMode === k ? "on" : ""}" onclick="admCalcMode='${k}';renderAdminCalc()">${l}</button>`
  ).join("");
  const prodOpts = `<option value="">— Mahsulot (smeta narxi) —</option>` +
    cache.products.slice(0, 90).map(p => {
      const pt = typeof p.price === "number" ? fmtSum(p.price) : (typeof p.usd === "number" ? p.usd + "$" : "Kelishiladi");
      return `<option value="${esc(p.id)}">${esc(p.name)} (${esc(pt)})</option>`;
    }).join("");

  let form = "";
  if (admCalcMode === "plintus") {
    form = `
      <div class="grid2"><div class="field"><label>Xona uzunligi (m)</label><input id="acL" value="5"></div><div class="field"><label>Xona eni (m)</label><input id="acW" value="4"></div></div>
      <div class="grid2"><div class="field"><label>Eshiklar ayrish (m)</label><input id="acDoor" value="0.9"></div><div class="field"><label>Profil uzunligi (m)</label><select id="acPl"><option value="2">2.0 m</option><option value="2.4">2.4 m</option><option value="2.9">2.9 m</option><option value="3">3.0 m</option></select></div></div>
      <div class="field"><label>Mahsulot</label><select id="acPid" data-raw>${prodOpts}</select></div>
      <button class="btn" onclick="calcAdminRun('plintus')">Hisoblash</button>`;
  } else if (admCalcMode === "panel") {
    form = `
      <div class="grid2"><div class="field"><label>Devor eni (m)</label><input id="acWw" value="4"></div><div class="field"><label>Balandligi (m)</label><input id="acWh" value="2.8"></div></div>
      <div class="grid2"><div class="field"><label>Oyna/eshik ayrish (m²)</label><input id="acDed" value="0"></div><div class="field"><label>O'lchami</label><select id="acPs"><option value="0.72">60×120 sm</option><option value="0.36">60×60 sm</option><option value="0.25">50×50 sm</option><option value="3.36">120×280 Polibeton</option></select></div></div>
      <div class="field"><label>Mahsulot</label><select id="acPid" data-raw>${prodOpts}</select></div>
      <button class="btn" onclick="calcAdminRun('panel')">Hisoblash</button>`;
  } else {
    form = `
      <div class="grid2"><div class="field"><label>Devor eni (sm)</label><input id="acRw" value="320"></div><div class="field"><label>Reyka + bo'shliq (sm)</label><input id="acRs" value="12"></div></div>
      <div class="grid2"><div class="field"><label>Devor bo'yi (sm)</label><input id="acRh" value="280"></div><div class="field"><label>Reyka uzunligi (sm)</label><input id="acRl" value="290"></div></div>
      <div class="field"><label>Mahsulot</label><select id="acPid" data-raw>${prodOpts}</select></div>
      <button class="btn" onclick="calcAdminRun('reyka')">Hisoblash</button>`;
  }

  el("app").innerHTML = `
    <div class="wrap">
      <div class="seg">${modeBtns}</div>
      <div class="card">${form}<div id="acRes"></div></div>
    </div>`;
}

function calcAdminRun(mode) {
  const n = id => parseFloat(String(el(id)?.value || "0").replace(",", ".")) || 0;
  let qty = 0, note = "", unitLbl = "dona";
  if (mode === "plintus") {
    const per = Math.max(0.5, 2 * (n("acL") + n("acW")) - n("acDoor"));
    const pl = n("acPl") || 2;
    qty = Math.ceil((per * 1.1) / pl);
    note = `Perimetr: ${per.toFixed(1)}m (+10%) · 🧴 Kley ≈ ${Math.max(1, Math.ceil(per / 12))} dona`;
    unitLbl = `dona (${pl} m)`;
  } else if (mode === "panel") {
    const area = Math.max(0.1, n("acWw") * n("acWh") - n("acDed"));
    const pa = n("acPs") || 0.72;
    qty = Math.ceil((area * 1.1) / pa);
    note = `Maydon: ${area.toFixed(1)} m² (+10%) · 🧴 Kley ≈ ${Math.max(1, Math.ceil(area / 8))} dona`;
  } else {
    const cols = Math.ceil(n("acRw") / Math.max(1, n("acRs")));
    qty = Math.ceil((cols * n("acRh") * 1.05) / Math.max(10, n("acRl")));
    note = `${cols} qator · 🧴 Kley ≈ ${Math.max(1, Math.ceil((n("acRw") * n("acRh") / 10000) / 7))} dona`;
  }
  const pid = el("acPid")?.value || "";
  const p = cache.products.find(x => x.id === pid);
  const usdRate = Number((cache.storeSettings || {}).usdRate || 0);
  let cost = "";
  if (p) {
    if (typeof p.price === "number") cost = fmtSum(p.price * qty);
    else if (typeof p.usd === "number") {
      const u = Number((p.usd * qty).toFixed(2));
      cost = `${u} $` + (usdRate > 0 ? ` (~${fmtSum(u * usdRate)})` : "");
    } else cost = "Narx kelishiladi";
  }
  const quote = `🏛 Universal Decor Smeta\n📦 Kerakli miqdor: ${qty} ${unitLbl}\n${note}` + (p ? `\n🏷 ${p.name}\n💰 Taxminiy summa: ${cost}` : "");
  window._admQuote = quote;
  el("acRes").innerHTML = `
    <div class="calc-res-box">
      <div style="font-size:28px;font-weight:800;color:var(--gold2)">${qty} ${esc(unitLbl)}</div>
      <div style="font-size:11px;opacity:.85;margin-top:4px">${esc(note)}</div>
      ${cost ? `<div style="margin-top:8px;color:var(--gold2);font-weight:700;font-size:13px">💰 <span data-raw>${esc(p.name)}</span>: ${esc(cost)}</div>` : ""}
      <button class="btn-sm btn-gold" style="margin-top:10px" onclick="copyPlainText(window._admQuote||'')">📋 Mijozga smetani nusxa olish</button>
    </div>`;
}

/* ─── 5. TIZIM (ROLLAR, XODIMLAR, DO'KON, PROMO, GURUH) ─── */
const STICKER_EVENT_LABELS = {
  welcome: "👋 Salomlashish (/start)", new_order: "🆕 Yangi zakaz", accepted: "✅ Qabul qilindi",
  delivery_yandex: "🚕 Yandex ketdi", delivery_private: "🚚 Xususiy dostavka",
  done: "🏁 Yetkazildi (guruh)", thanks: "🙏 Rahmat! (mijozga)", pay_pending: "🧾 Chek tushdi",
  pay_approved: "💳 To'lov tasdiqlandi", cancelled: "❌ Bekor qilindi",
};

async function loadDepts() {
  const [res, sAccRes, buRes, tres, dres, sres, prRes, stRes] = await Promise.all([
    api("/api/departments"), api("/api/staff-accounts"), api("/api/bot-users").catch(() => ({ users: [] })),
    api("/api/topics"), api("/api/drivers"), api("/api/stickers"), api("/api/promos"), api("/api/store-settings"),
  ]);
  cache.departments = res.departments || [];
  cache.staffAccounts = (sAccRes && sAccRes.accounts) || [];
  cache.botUsers = (buRes && buRes.users) || [];
  cache.topics = tres.topics || {};
  cache.drivers = dres.drivers || [];
  cache.stickers = sres || {};
  cache.promos = (prRes && prRes.promos) || [];
  cache.storeSettings = (stRes && stRes.settings) || {};
  renderSystemTab();
}

function renderSystemTab() {
  const subTabs = [
    ["team", "👥 Jamoa & Rollar"], ["store", "🏪 Do'kon & Stiker"], ["promos", "🎟 Promokodlar"], ["bc", "📣 Xabarlar"], ["works", "🖼 Ishlar"], ["partners", "🤝 Hamkorlar"], ["topics", "🧵 Guruh & Parol"],
  ];
  const chips = subTabs.map(([k, l]) => `<button class="chip${sysSub === k ? " on" : ""}" onclick="sysSub='${k}';renderSystemTab()">${l}</button>`).join("");

  let body = "";
  if (sysSub === "team") {
    const accRows = (cache.staffAccounts || []).map(sa => `
      <div class="row">
        <div style="flex:1;min-width:0">
          <div style="font-weight:700;font-size:13px">👤 <span data-raw>${esc(sa.full_name)}</span> · <span style="color:var(--gold-t)">@${esc(sa.username)}</span> <span class="badge b-new" style="cursor:pointer" title="Rolni o'zgartirish" onclick="openStaffRoleModal(${sa.id})">${ROLE_ICONS[sa.perm_role || "sales"] || "👤"} ${ROLE_LABELS[sa.perm_role || "sales"] || "Sotuvchi"}</span></div>
          <div style="font-size:11px;color:var(--fg-m)">Bo'lim: ${esc(sa.dept_name)} ${sa.tg_user_id ? "· TG ID: " + sa.tg_user_id : "· (TG ID yo'q)"}</div>
        </div>
        <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;flex-shrink:0">
          ${sa.active ? `<button class="btn-sm btn-gold" title="Hodim paneliga kirish" onclick="impersonateStaff(${sa.id})">👁 Kirish</button>` : ""}
          <button class="btn-sm btn-navy" title="Telegram ID ulash" onclick="openStaffTgModal(${sa.id})">🆔 TG</button>
          <button class="btn-sm ${sa.active ? "btn-ok" : "btn-err"}" onclick="toggleStaffAcc(${sa.id},${!sa.active})">${sa.active ? "Faol" : "Blok"}</button>
          <button class="btn-sm btn-gold" onclick="resetStaffAccPwd(${sa.id},'${esc(sa.username)}')">🔑</button>
          <button class="btn-sm btn-err" onclick="delStaffAcc(${sa.id})">🗑</button>
        </div>
      </div>`).join("") || `<div style="font-size:12px;color:var(--fg-m)">Hozircha hodim akkauntlari ochilmagan</div>`;

    const drvRows = (cache.drivers || []).map(d => `
      <div class="row">
        <div style="flex:1;min-width:0">
          <div style="font-weight:700;font-size:13px">🚚 <span data-raw>${esc(d.name)} ${d.car ? "· " + esc(d.car) : ""}</span></div>
          <div style="font-size:11px;color:var(--fg-m)">📞 ${esc(d.phone || "—")} ${d.tg_user_id ? "· TG ID: " + d.tg_user_id : "· (TG ID ulanmagan)"}</div>
        </div>
        <button class="btn-sm btn-err" onclick="delDriver(${d.id})">🗑</button>
      </div>`).join("") || `<div style="font-size:12px;color:var(--fg-m)">Hozircha haydovchilar qo'shilmagan</div>`;

    body = `
      <div class="card">
        <b style="display:block;margin-bottom:4px">🛡 Rollar Matritsasi</b>
        <table class="rmat">
          <tr><th>Imkoniyat</th><th>👑 Admin</th><th>👤 Hodim</th><th>🚚 Haydovchi</th></tr>
          <tr><td>Zakaz & Dostavka / Cheklar</td><td>✅</td><td>✅</td><td>❌</td></tr>
          <tr><td>Haydovchi Paneli (Xarita + Foto)</td><td>✅</td><td>—</td><td>✅ O'z reysi</td></tr>
          <tr><td>Mijozga Reklama & Kalkulyator</td><td>✅</td><td>✅</td><td>❌</td></tr>
          <tr><td>Mahsulot narxi / Ombor / Excel</td><td>✅</td><td>❌ Taqiq</td><td>❌</td></tr>
          <tr><td>Tizim / Tozalash / Analitika</td><td>✅</td><td>❌ Taqiq</td><td>❌</td></tr>
        </table>
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <b>👤 Hodimlar (${(cache.staffAccounts || []).length})</b>
          <button class="btn-sm btn-gold" onclick="openNewStaffModal()">➕ Yangi hodim</button>
        </div>
        ${accRows}
      </div>
      <div class="card">
        <b style="display:block;margin-bottom:8px">🚚 Haydovchilar (${(cache.drivers || []).length})</b>
        ${drvRows}
        <div style="border-top:1px solid var(--line);margin-top:10px;padding-top:10px">
          <div style="font-size:12px;font-weight:700;margin-bottom:6px">➕ Yangi haydovchi qo'shish (Yandex-uslubidagi panel uchun)</div>
          <div class="field" style="margin-bottom:6px">
            <select data-raw onchange="pickBotUserForStaff(this,'drvTg','drvName')">${_botUsersOptionsHtml(false)}</select>
          </div>
          <div class="grid2" style="margin-bottom:6px">
            <input id="drvName" placeholder="Haydovchi ismi *">
            <input id="drvPhone" placeholder="+998 90 ... *">
            <input id="drvCar" placeholder="Mashina (Labo 01B123BB)">
            <input id="drvTg" placeholder="Telegram ID yoki @username">
          </div>
          <button class="btn" onclick="addDriver()">➕ Haydovchi qo'shish</button>
        </div>
      </div>`;
  } else if (sysSub === "promos") {
    const pRows = (cache.promos || []).map(p => {
      const badge = p.active ? `<span class="badge b-ok">Faol</span>` : `<span class="badge b-err">Tugagan</span>`;
      const lim = p.max_uses ? ` / ${p.max_uses}` : "";
      return `
        <div class="row">
          <div style="flex:1;min-width:0">
            <div style="font-weight:800;font-size:13px">🎟 ${esc(p.code)} · <span style="color:var(--gold-t)">-${p.discount_pct}%</span> ${badge}</div>
            <div style="font-size:11px;color:var(--fg-m)">Min: ${fmtSum(p.min_sum || 0)} · Ishlatildi: ${p.used_count || 0}${lim}</div>
          </div>
          <button class="btn-sm btn-err" onclick="delPromo('${esc(p.code)}')">🗑</button>
        </div>`;
    }).join("") || `<div style="font-size:12px;color:var(--fg-m)">Hozircha promokodlar yo'q</div>`;
    body = `
      <div class="card">
        <b style="display:block;margin-bottom:8px">➕ Yangi promokod yaratish</b>
        <div class="grid2" style="margin-bottom:8px">
          <div class="field"><label>Kod *</label><input id="prCode" placeholder="BAHOR10" style="text-transform:uppercase"></div>
          <div class="field"><label>Chegirma (%) *</label><input id="prPct" type="number" min="1" max="90" placeholder="10"></div>
          <div class="field"><label>Min. buyurtma (so'm)</label><input id="prMin" type="number" min="0" placeholder="500000"></div>
          <div class="field"><label>Maks. ishlatish (0=cheksiz)</label><input id="prMax" type="number" min="0" placeholder="0"></div>
        </div>
        <button class="btn" onclick="addPromo()">➕ Promokod qo'shish</button>
      </div>
      <div class="card"><b style="display:block;margin-bottom:8px">🎟 Mavjud promokodlar (${(cache.promos || []).length})</b>${pRows}</div>`;
  } else if (sysSub === "store") {
    const ss = cache.storeSettings || {};
    const stk = cache.stickers || {};
    const stickerOpts = fid => `<option value="">— O'chirilgan —</option>` + (stk.stickers || []).map(s => `<option value="${esc(s.file_id)}"${s.file_id === fid ? " selected" : ""}>#${s.slot_idx + 1} ${esc(s.emoji)}</option>`).join("");
    const stkPreviewStrip = (stk.stickers || []).length ? `<div class="chips" style="margin-bottom:8px">${stk.stickers.map(s => `<div style="text-align:center;flex-shrink:0"><img src="${API_BASE}/api/stickers/file/${s.slot_idx}?token=${encodeURIComponent(token)}" style="width:44px;height:44px;object-fit:contain;border-radius:8px;background:var(--surf2)"><div style="font-size:10px;color:var(--fg-m)" data-raw>#${s.slot_idx + 1} ${esc(s.emoji)}</div></div>`).join("")}</div>` : "";
    const stkRows = (stk.stickers || []).length ? Object.entries(STICKER_EVENT_LABELS).map(([k, lbl]) => {
      const cur = (stk.events && stk.events[k] && stk.events[k].file_id) || "";
      return `<div class="row"><span style="font-size:12px">${lbl}</span><select data-raw style="width:130px;padding:6px" onchange="mapSticker('${k}',this)">${stickerOpts(cur)}</select></div>`;
    }).join("") : `<div style="font-size:12px;color:var(--fg-m);margin-top:6px">Paket linkini kiriting:</div>`;

    body = `
      <div class="card">
        <b style="display:block;margin-bottom:8px">🏪 Umumiy do'kon sozlamalari</b>
        <div class="grid2" style="margin-bottom:6px">
          <div class="field"><label>Telefon</label><input id="ssPhone" value="${esc(ss.phone || "+998 91 797 58 58")}"></div>
          <div class="field"><label>Menejer</label><input id="ssPayTg" value="${esc(ss.payTg || "@universaldecorcall")}"></div>
          <div class="field"><label>Ish vaqti</label><input id="ssHours" value="${esc(ss.hours || "Har kuni 9:00 – 19:00")}"></div>
          <div class="field"><label>Manzil</label><input id="ssAddr" value="${esc(ss.addr || "Intilish 19, Qibray tumani")}"></div>
          <div class="field"><label>Telegram kanal</label><input id="ssChan" value="${esc(ss.channelName || "@Universaldecoruzb")}"></div>
          <div class="field"><label>Instagram</label><input id="ssIg" value="${esc(ss.igName || "universaldecor.uz")}"></div>
          <div class="field"><label>💵 Dollar kursi (so'm)</label><input id="ssUsdRate" type="number" min="0" value="${esc(ss.usdRate || "")}" placeholder="12900"></div>
        </div>
        <div class="field"><label>Bosh sahifa sarlavha</label><input id="ssHeroH" value="${esc(ss.heroH || "")}" placeholder="Interyeringizga nafislik"></div>
        <label class="chk"><input type="checkbox" id="ssQuiet"${ss.quietMode === "1" ? " checked" : ""}> 🔕 Adminni bezovta qilmaslik (Sokin nazorat)</label>
        <button class="btn" onclick="saveStoreSettings()">Saqlash (GitHub)</button>
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <b>🎨 Brend Stikerlari (${esc(stk.set_name || "ulanmagan")})</b>
          <button class="btn-sm ${stk.enabled ? "btn-ok" : "btn-err"}" onclick="toggleStickers(${!stk.enabled})">${stk.enabled ? "🟢 Yoqilgan" : "🔴 O'chirilgan"}</button>
        </div>
        <div style="display:flex;gap:6px;margin-bottom:8px"><input id="stkSetIn" value="${esc(stk.set_name || "")}" placeholder="t.me/addstickers/..."><button class="btn-sm btn-gold" onclick="loadStickerPack()">🔄 Yuklash</button></div>
        ${stkPreviewStrip}
        ${stkRows}
      </div>`;
  } else if (sysSub === "bc") {
    if (!cache.bc && !cache._bcLoading) { cache._bcLoading = true; loadBc(); }
    body = renderBcHtml();
  } else if (sysSub === "partners") {
    if (!cache.partners && !cache._ptLoading) { cache._ptLoading = true; loadPartners(); }
    body = renderPartnersHtml();
  } else if (sysSub === "works") {
    if (!cache.works && !cache._wkLoading) { cache._wkLoading = true; loadWorks(); }
    body = renderWorksHtml();
  } else {
    const tp = cache.topics || {};
    body = `
      <div class="card">
        <b style="display:block;margin-bottom:6px">🧵 Telegram guruh va mavzular (Topic ID)</b>
        <div class="field"><label>Guruh Chat ID (-100...)</label><input id="tpGroup" value="${esc(tp.admin_group_id || "")}" placeholder="-1003207684987"></div>
        <div class="grid2" style="margin-bottom:8px">
          <div><label style="font-size:11px;color:var(--fg-m)">Buyurtmalar Topic</label><input id="tpOrder" value="${esc(tp.topic_order)}" placeholder="278"></div>
          <div><label style="font-size:11px;color:var(--fg-m)">Dostavka Topic</label><input id="tpUsta" value="${esc(tp.topic_usta)}" placeholder="304"></div>
          <div><label style="font-size:11px;color:var(--fg-m)">Cheklar Topic</label><input id="tpPay" value="${esc(tp.topic_pay)}" placeholder="278"></div>
          <div><label style="font-size:11px;color:var(--fg-m)">Hammasi (zaxira)</label><input id="tpAll" value="${esc(tp.topic_all)}" placeholder=""></div>
        </div>
        <button class="btn" onclick="saveTopics()">Guruh & Mavzularni saqlash</button>
      </div>
      <div class="card">
        <b style="display:block;margin-bottom:8px">📖 Yangi guruhni 0 dan ulash yo'riqnomasi</b>
        <div class="guide-box">
          1. Yangi guruh oching va sozlamada <b>Topics (Mavzular)</b> ni yoqing.<br>
          2. <b>@universal_decorbot</b> ni guruhga qo'shib <b>Admin</b> qiling.<br>
          3. Guruh ichida <b>/setgroup</b> (yoki <b>/ulash</b>) yozing — guruh avtomatik ulanadi!<br>
          4. Har bir ochgan mavzungiz ichiga kirib <b>/myid</b> yozing va chiqqan Topic ID larni yuqoridagi kataklarga saqlang.<br>
          5. Sotuvchilar uchun <b>👥 Jamoa & Rollar</b> dan login/parol oching — ular <b>/panel</b> orqali alohida Hodim oynasida ishlaydi!
        </div>
      </div>
      <div class="card">
        <b style="display:block;margin-bottom:8px">🔑 Admin parolini o'zgartirish</b>
        <input id="oldPwd" type="password" placeholder="Eski parol" style="margin-bottom:8px">
        <input id="newPwd" type="password" placeholder="Yangi parol (kamida 4 belgi)" style="margin-bottom:8px">
        <button class="btn" onclick="changePwd()">Parolni saqlash</button>
      </div>
      <div class="card" style="border-color:rgba(239,68,68,.4)">
        <b style="display:block;margin-bottom:4px;color:var(--err)">🧹 Bazani tozalash (Zakazlar / Cheklar / Chatlar)</b>
        <div style="font-size:11.5px;color:var(--fg-m);margin-bottom:10px">Faqat adminning registratsiya parolini kiritish orqali tasdiqlanadi. Mahsulot katalogi va hodimlar saqlanib qoladi.</div>
        <button class="btn" style="background:var(--err-solid);color:#fff" onclick="openCleanupModal('all')">🧹 Barchasini tozalash</button>
      </div>`;
  }

  el("app").innerHTML = `<div class="wrap"><div class="chips">${chips}</div>${body}</div>`;
}

/* ─── 📣 Xabarlar (aksiya / yangilik) ─── */
const BC_STATUS = { draft: ["📝 Qoralama", "b-warn"], scheduled: ["⏰ Rejalashtirilgan", "b-new"], sending: ["📤 Yuborilmoqda", "b-warn"], done: ["✅ Yuborildi", "b-ok"], error: ["❌ Xato", "b-err"] };
async function loadBc() {
  try { cache.bc = await api("/api/broadcasts"); } catch (e) { toast("❌ " + e.message); cache.bc = { items: [], segments: {}, counts: {} }; }
  cache._bcLoading = false;
  if (curTab === "depts" && sysSub === "bc") renderSystemTab();
}
function renderBcHtml() {
  const d = cache.bc;
  if (!d) return `<div class="card" style="text-align:center;color:var(--fg-m)">Yuklanmoqda...</div>`;
  const segOpts = Object.entries(d.segments || {}).map(([k, l]) => `<option value="${k}">${esc(l)} (${(d.counts || {})[k] ?? 0} ta)</option>`).join("");
  const rows = (d.items || []).map(b => {
    const st = BC_STATUS[b.status] || [b.status, "b-new"];
    return `<div class="row" style="align-items:flex-start">
      <div style="flex:1;min-width:0">
        <div style="font-weight:700;font-size:13px"><span data-raw>${esc(b.title || b.body.slice(0, 40))}</span> <span class="badge ${st[1]}">${st[0]}</span></div>
        <div style="font-size:11px;color:var(--fg-m);margin:2px 0">${esc((d.segments || {})[b.segment] || b.segment)} · ${esc(b.run_at_tash || "")}${b.status === "done" || b.status === "sending" ? ` · ✅ ${b.sent || 0}/${b.total || 0}${b.failed ? " · 🚫 " + b.failed : ""}` : ""}</div>
        <div style="font-size:11.5px;color:var(--fg-d);white-space:nowrap;overflow:hidden;text-overflow:ellipsis" data-raw>${esc(b.body)}</div>
      </div>
      <div style="display:flex;gap:4px;flex-direction:column;flex-shrink:0">
        <button class="btn-sm btn-navy" onclick="bcTest(${b.id})">🧪 Sinov</button>
        ${b.status === "draft" ? `<button class="btn-sm btn-ok" onclick="bcStart(${b.id})">📤 Yuborish</button>` : ""}
        ${b.status !== "sending" ? `<button class="btn-sm btn-err" onclick="bcDel(${b.id})">🗑</button>` : ""}
      </div></div>`;
  }).join("") || `<div style="font-size:12px;color:var(--fg-m)">Hozircha xabarlar yo'q</div>`;
  return `
    <div class="card">
      <b style="display:block;margin-bottom:4px">📣 Yangi aksiya / yangilik xabari</b>
      <div style="font-size:11.5px;color:var(--fg-m);margin-bottom:10px">Botdan mijozlarga yuboriladi. Pastiga avtomatik «🛍 Do'konni ochish» tugmasi qo'shiladi. Qalin yozish uchun <code>**matn**</code>.</div>
      <div class="field"><label>Sarlavha (ixtiyoriy)</label><input id="bcTitle" placeholder="🔥 Dekabr aksiyasi"></div>
      <div class="field"><label>Xabar matni *</label><textarea id="bcBody" rows="5" placeholder="Barcha 3D panellarga -10% chegirma! Aksiya 15-dekabrgacha."></textarea></div>
      <div class="grid2" style="margin-bottom:8px">
        <div class="field" style="margin:0"><label>Kimlarga</label><select id="bcSeg">${segOpts}</select></div>
        <div class="field" style="margin:0"><label>Yuborish vaqti (bo'sh = hozir)</label><input id="bcAt" type="datetime-local"></div>
      </div>
      <div class="field"><label>Rasm (ixtiyoriy)</label><input type="file" accept="image/*" onchange="readCompressedImage(this,'bcPrev')"><img id="bcPrev" style="display:none;width:120px;border-radius:10px;margin-top:6px"></div>
      <div style="display:flex;gap:8px"><button class="btn" onclick="bcCreate(false)">📤 Yuborish / Rejalashtirish</button><button class="btn" style="background:var(--navy);color:#fff" onclick="bcCreate(true)">🧪 Avval qoralama</button></div>
    </div>
    <div class="card"><b style="display:block;margin-bottom:8px">📋 So'nggi xabarlar</b>${rows}</div>
    <div class="card">
      <b style="display:block;margin-bottom:6px">📊 Kunlik hisobot (PDF + Excel)</b>
      <div style="font-size:11.5px;color:var(--fg-m);margin-bottom:8px">Har kuni soat 20:00 da ikkala adminga avtomatik keladi. Botda <code>/hisobot</code> deb ham so'rash mumkin.</div>
      <div style="display:flex;gap:8px"><button class="btn" onclick="sendReportNow(true)">📥 Menga yuborish</button><button class="btn" style="background:var(--navy);color:#fff" onclick="sendReportNow(false)">📨 Ikkala adminga</button></div>
    </div>`;
}
async function bcCreate(draft) {
  const body = (el("bcBody")?.value || "").trim();
  if (body.length < 3) { toast("Xabar matnini yozing"); return; }
  const at = el("bcAt")?.value || "";
  if (!draft && !(await udConfirm(at ? "Xabar rejalashtirilsinmi?" : "Xabar hoziroq yuborilsinmi?"))) return;
  try {
    const r = await api("/api/broadcasts", { method: "POST", body: JSON.stringify({
      title: (el("bcTitle")?.value || "").trim(), body, segment: el("bcSeg")?.value || "all", run_at: at, draft,
      ...(pendingImg ? { img_b64: pendingImg.b64 } : {}),
    }) });
    pendingImg = null;
    toast(draft ? "📝 Qoralama saqlandi — «🧪 Sinov» bilan o'zingizga yuboring" : `✅ Qabul qilindi (${r.recipients} ta mijoz)`);
    cache.bc = null; await loadBc();
  } catch (e) { toast("❌ " + e.message); }
}
async function bcTest(id) { try { await api(`/api/broadcasts/${id}/test`, { method: "POST", body: "{}" }); toast("🧪 Sinov xabari sizga yuborildi"); } catch (e) { toast("❌ " + e.message); } }
async function bcStart(id) { if (!(await udConfirm("Barcha tanlangan mijozlarga yuborilsinmi?"))) return; try { await api(`/api/broadcasts/${id}/start`, { method: "POST", body: "{}" }); toast("📤 Yuborish boshlanadi"); cache.bc = null; await loadBc(); } catch (e) { toast("❌ " + e.message); } }
async function bcDel(id) { if (!(await udConfirm("O'chirilsinmi?"))) return; try { await api(`/api/broadcasts/${id}`, { method: "DELETE" }); cache.bc = null; await loadBc(); } catch (e) { toast("❌ " + e.message); } }
async function sendReportNow(me) {
  try { toast("📊 Tayyorlanmoqda..."); const r = await api("/api/report/send" + (me ? "?me=1" : ""), { method: "POST", body: "{}" }); toast(`✅ Yuborildi (${r.sent} ta)`); }
  catch (e) { toast("❌ " + e.message); }
}

/* ─── 🖼 Bizning ishlar (galereya) ─── */
async function loadWorks() {
  try { const r = await api("/api/works"); cache.works = r.works || []; } catch (e) { toast("❌ " + e.message); cache.works = []; }
  cache._wkLoading = false;
  if (curTab === "depts" && sysSub === "works") renderSystemTab();
}

/* ─── 🤝 Bizning hamkorlarimiz ─── */
let partnerEditId = "";
let partnerLogoB64 = "";
let partnerPhotosB64 = [];
function udCompressFile(file, maxD) {
  return new Promise((res, rej) => {
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxD || h > maxD) { if (w >= h) { h = Math.round(h * maxD / w); w = maxD; } else { w = Math.round(w * maxD / h); h = maxD; } }
        const cvs = document.createElement("canvas"); cvs.width = w; cvs.height = h;
        cvs.getContext("2d").drawImage(img, 0, 0, w, h);
        res(cvs.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => rej(new Error("Rasm o'qilmadi"));
      img.src = ev.target.result;
    };
    reader.onerror = () => rej(new Error("Fayl o'qilmadi"));
    reader.readAsDataURL(file);
  });
}
async function partnerPickLogo(inp) {
  const f = inp.files && inp.files[0]; if (!f) return;
  try { partnerLogoB64 = await udCompressFile(f, 600); const pv = el("ptLogoPrev"); if (pv) { pv.src = partnerLogoB64; pv.style.display = "block"; } }
  catch (e) { toast("❌ " + e.message); }
}
async function partnerPickPhotos(inp) {
  const files = Array.from(inp.files || []).slice(0, 4);
  if (!files.length) return;
  try {
    partnerPhotosB64 = [];
    for (const f of files) partnerPhotosB64.push(await udCompressFile(f, 1400));
    const box = el("ptPhotosPrev");
    if (box) box.innerHTML = partnerPhotosB64.map(s => `<img src="${s}" style="width:64px;height:64px;object-fit:cover;border-radius:8px">`).join("");
    if ((inp.files || []).length > 4) toast("Faqat birinchi 4 ta rasm olindi");
  } catch (e) { toast("❌ " + e.message); }
}
async function loadPartners() {
  try { const r = await api("/api/partners"); cache.partners = r.partners || []; } catch (e) { toast("❌ " + e.message); cache.partners = []; }
  cache._ptLoading = false;
  if (curTab === "depts" && sysSub === "partners") renderSystemTab();
}
const udStars = n => "★★★★★".slice(0, Math.max(0, Math.min(5, n | 0))) + "☆☆☆☆☆".slice(0, 5 - Math.max(0, Math.min(5, n | 0)));
function renderPartnersHtml() {
  const list = cache.partners;
  if (!list) return `<div class="card" style="text-align:center;color:var(--fg-m)">Yuklanmoqda...</div>`;
  const ed = partnerEditId ? list.find(x => x.id === partnerEditId) : null;
  const v = ed || {};
  const strip = u => String(u || "").replace(/^https?:\/\/(www\.)?/, "").replace(/^t\.me\//, "@").replace(/^instagram\.com\//, "@");
  const rows = list.map(p => `<div class="row" style="align-items:flex-start">
      ${p.logo ? `<img class="thumb" src="${esc(p.logo)}" alt="" style="border-radius:50%">` : `<div class="thumb">🤝</div>`}
      <div style="flex:1;min-width:0">
        <div style="font-weight:700;font-size:13px"><span data-raw>${esc(p.name)}</span> <span style="color:var(--gold-t)">${udStars(p.rating)}</span></div>
        <div style="font-size:11px;color:var(--fg-m);white-space:nowrap;overflow:hidden;text-overflow:ellipsis" data-raw>${esc(p.text || "")}</div>
        <div style="font-size:11px;color:var(--fg-d)">${[p.site && "🌐 " + strip(p.site), p.telegram && "✈️ " + strip(p.telegram), p.instagram && "📸 " + strip(p.instagram)].filter(Boolean).map(esc).join(" · ")} ${(p.photos || []).length ? "· 🖼 " + p.photos.length : ""}</div>
      </div>
      <div style="display:flex;gap:4px;flex-direction:column;flex-shrink:0">
        <button class="btn-sm btn-gold" onclick="partnerEdit('${esc(p.id)}')">✏️</button>
        <button class="btn-sm btn-err" onclick="partnerDel('${esc(p.id)}')">🗑</button>
      </div></div>`).join("") || `<div style="font-size:12px;color:var(--fg-m)">Hozircha hamkorlar qo'shilmagan</div>`;
  const ratingOpts = [5, 4, 3, 2, 1].map(n => `<option value="${n}"${(v.rating || 5) === n ? " selected" : ""}>${udStars(n)} (${n})</option>`).join("");
  return `
    <div class="card">
      <b style="display:block;margin-bottom:4px">🤝 ${ed ? "Hamkorni tahrirlash: <span data-raw>" + esc(ed.name) + "</span>" : "Yangi hamkor qo'shish"}</b>
      <div style="font-size:11.5px;color:var(--fg-m);margin-bottom:10px">Universal Decor bilan ishlagan kompaniyalar do'konning bosh sahifasida "Bizning hamkorlarimiz" bo'limida ko'rinadi.</div>
      <div class="field"><label>Kompaniya nomi *</label><input id="ptName" value="${esc(v.name || "")}" placeholder="Masalan: Mambi Group"></div>
      <div class="grid2" style="margin-bottom:8px">
        <div class="field" style="margin:0"><label>🌐 Sayt</label><input id="ptSite" value="${esc(strip(v.site))}" placeholder="mambi.uz"></div>
        <div class="field" style="margin:0"><label>⭐ Baho</label><select id="ptRating">${ratingOpts}</select></div>
        <div class="field" style="margin:0"><label>✈️ Telegram kanal</label><input id="ptTg" value="${esc(strip(v.telegram))}" placeholder="@kanal_nomi"></div>
        <div class="field" style="margin:0"><label>📸 Instagram</label><input id="ptIg" value="${esc(strip(v.instagram))}" placeholder="@sahifa"></div>
      </div>
      <div class="field"><label>📝 Izoh (qanday ish qilindi, natija)</label><textarea id="ptText" rows="4" placeholder="Masalan: 3 ta filialiga 3D panel va fasad dekori o'rnatildi...">${esc(v.text || "")}</textarea></div>
      <div class="field"><label>🖼 Logotip ${ed && ed.logo ? "(yangisini tanlasangiz almashadi)" : "(ixtiyoriy)"}</label><input type="file" accept="image/*" onchange="partnerPickLogo(this)"><img id="ptLogoPrev" style="display:none;width:72px;height:72px;object-fit:cover;border-radius:50%;margin-top:6px"></div>
      <div class="field"><label>📷 Rasmlar (4 tagacha) ${ed && (ed.photos || []).length ? "(yangilarini tanlasangiz eskilari almashadi)" : ""}</label><input type="file" accept="image/*" multiple onchange="partnerPickPhotos(this)"><div id="ptPhotosPrev" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"></div></div>
      <div style="display:flex;gap:8px">
        <button class="btn" onclick="partnerSave()">${ed ? "💾 Saqlash" : "➕ Qo'shish"}</button>
        ${ed ? `<button class="btn-sm btn-err" onclick="partnerCancel()">Bekor</button>` : ""}
      </div>
    </div>
    <div class="card"><b style="display:block;margin-bottom:8px">🤝 Hamkorlar (${list.length})</b>${rows}</div>`;
}
function partnerResetForm() { partnerEditId = ""; partnerLogoB64 = ""; partnerPhotosB64 = []; }
function partnerEdit(id) { partnerResetForm(); partnerEditId = id; renderSystemTab(); window.scrollTo({ top: 0, behavior: "smooth" }); }
function partnerCancel() { partnerResetForm(); renderSystemTab(); }
async function partnerSave() {
  const body = {
    name: (el("ptName")?.value || "").trim(), site: (el("ptSite")?.value || "").trim(),
    telegram: (el("ptTg")?.value || "").trim(), instagram: (el("ptIg")?.value || "").trim(),
    text: (el("ptText")?.value || "").trim(), rating: Number(el("ptRating")?.value || 5),
  };
  if (body.name.length < 2) { toast("Kompaniya nomini yozing"); return; }
  if (partnerLogoB64) body.logo_b64 = partnerLogoB64;
  if (partnerPhotosB64.length) body.photos_b64 = partnerPhotosB64;
  try {
    toast("⏳ Saqlanmoqda...");
    const path = partnerEditId ? `/api/partners/${encodeURIComponent(partnerEditId)}` : "/api/partners";
    await api(path, { method: "POST", body: JSON.stringify(body) });
    toast(partnerEditId ? "✅ Saqlandi" : "✅ Hamkor qo'shildi");
    partnerResetForm(); cache.partners = null; await loadPartners();
  } catch (e) { toast("❌ " + e.message); }
}
async function partnerDel(id) {
  if (!(await udConfirm("Hamkor o'chirilsinmi?"))) return;
  try { await api(`/api/partners/${encodeURIComponent(id)}`, { method: "DELETE" }); if (partnerEditId === id) partnerResetForm(); cache.partners = null; await loadPartners(); }
  catch (e) { toast("❌ " + e.message); }
}

function renderWorksHtml() {
  const w = cache.works;
  if (!w) return `<div class="card" style="text-align:center;color:var(--fg-m)">Yuklanmoqda...</div>`;
  const rows = w.map(x => `<div class="row"><img class="thumb" src="${esc(x.img)}" alt="" onerror="this.style.visibility='hidden'">
    <div style="flex:1;min-width:0"><div style="font-weight:700;font-size:13px" data-raw>${esc(x.title || "—")}</div><div style="font-size:11px;color:var(--fg-m)"><span data-raw>${esc(x.text || "")}</span> · ${esc(x.date || "")}</div></div>
    <button class="btn-sm btn-err" onclick="workDel('${esc(x.id)}')">🗑</button></div>`).join("") || `<div style="font-size:12px;color:var(--fg-m)">Hozircha ishlar qo'shilmagan</div>`;
  return `
    <div class="card">
      <b style="display:block;margin-bottom:4px">🖼 «Bizning ishlar» — yangi rasm</b>
      <div style="font-size:11.5px;color:var(--fg-m);margin-bottom:10px">Tayyor obyekt rasmi do'konning bosh sahifasida ko'rinadi (mijoz ishonchi uchun).</div>
      <div class="field"><label>Rasm *</label><input type="file" accept="image/*" onchange="readCompressedImage(this,'wkPrev')"><img id="wkPrev" style="display:none;width:140px;border-radius:10px;margin-top:6px"></div>
      <div class="grid2" style="margin-bottom:8px">
        <div class="field" style="margin:0"><label>Sarlavha</label><input id="wkTitle" placeholder="Registon panel — Chilonzor"></div>
        <div class="field" style="margin:0"><label>Qisqa izoh</label><input id="wkText" placeholder="45 m², 3D panel"></div>
      </div>
      <button class="btn" onclick="workAdd()">➕ Qo'shish</button>
    </div>
    <div class="card"><b style="display:block;margin-bottom:8px">📸 Qo'shilgan ishlar (${w.length})</b>${rows}</div>`;
}
async function workAdd() {
  if (!pendingImg) { toast("Rasm tanlang"); return; }
  try {
    await api("/api/works", { method: "POST", body: JSON.stringify({ img_b64: pendingImg.b64, title: (el("wkTitle")?.value || "").trim(), text: (el("wkText")?.value || "").trim() }) });
    pendingImg = null; toast("✅ Qo'shildi (~30 soniyada do'konda ko'rinadi)"); cache.works = null; await loadWorks();
  } catch (e) { toast("❌ " + e.message); }
}
async function workDel(id) { if (!(await udConfirm("Rasm o'chirilsinmi?"))) return; try { await api(`/api/works/${encodeURIComponent(id)}`, { method: "DELETE" }); cache.works = null; await loadWorks(); } catch (e) { toast("❌ " + e.message); } }

function _botUsersOptionsHtml(excludeStaff = true) {
  const users = (cache.botUsers || []).filter(u => !excludeStaff || (!u.is_staff && !u.is_admin));
  const all = users.length ? users : (cache.botUsers || []);
  return `<option value="">— Ro'yxatdan tanlang (${all.length} ta) —</option>` + all.map(u => {
    const tag = u.username ? (u.username.startsWith("@") ? u.username : "@" + u.username) : "";
    const roleTag = u.is_staff ? " [Hodim]" : (u.is_admin ? " [Admin]" : "");
    return `<option value="${u.user_id}" data-name="${esc(u.full_name || "")}" data-uname="${esc(tag)}">${esc(u.full_name || "Foydalanuvchi")} ${tag ? "(" + esc(tag) + ")" : ""} · ID:${u.user_id}${roleTag}</option>`;
  }).join("");
}

function pickBotUserForStaff(selEl, tgInputId, nameInputId) {
  const opt = selEl && selEl.options ? selEl.options[selEl.selectedIndex] : null;
  if (!opt || !opt.value) return;
  if (el(tgInputId)) el(tgInputId).value = opt.value;
  if (nameInputId && el(nameInputId) && !el(nameInputId).value.trim()) {
    el(nameInputId).value = opt.dataset.name || "";
  }
}

async function openNewStaffModal() {
  if (!cache.botUsers || !cache.botUsers.length) {
    try { const bu = await api("/api/bot-users"); cache.botUsers = bu.users || []; } catch (_) {}
  }
  openModal(`
    <h3 style="font-size:16px;margin-bottom:8px">👤 Yangi Hodim Biriktirish</h3>
    <div style="font-size:11.5px;color:var(--fg-m);margin-bottom:10px">Botga kirgan foydalanuvchidan tanlang <b>yoki</b> Telegram ID / <code>@username</code> kiriting.</div>
    <div class="field">
      <label>👥 Bot foydalanuvchilaridan tanlash</label>
      <select data-raw onchange="pickBotUserForStaff(this,'saTg','saName')">${_botUsersOptionsHtml(true)}</select>
    </div>
    <div class="field"><label>Telegram ID yoki @username *</label><input id="saTg" type="text" placeholder="6703250073 yoki @username"></div>
    <div class="grid2" style="margin-bottom:0">
      <div class="field"><label>Ismi (ixtiyoriy — avto)</label><input id="saName" placeholder="Avtomatik Telegramdan"></div>
      <div class="field"><label>Bo'lim</label><input id="saDept" value="Sotuv" placeholder="Sotuv / Kassa"></div>
    </div>
    <div class="field"><label>🎭 Rol (ruxsatlar)</label><select id="saRole" onchange="el('saRoleHint').textContent=ROLE_HINTS[this.value]">${roleOptionsHtml("sales")}</select><div id="saRoleHint" style="font-size:11px;color:var(--fg-m);margin-top:4px">${ROLE_HINTS.sales}</div></div>
    <details style="margin:6px 0 10px;font-size:12px;color:var(--fg-m)">
      <summary style="cursor:pointer;font-weight:600">⚙️ Login / Parol (ixtiyoriy — brauzer uchun)</summary>
      <div class="grid2" style="margin-top:8px;margin-bottom:0">
        <div class="field"><label>Login (avto)</label><input id="saUser" placeholder="Avto"></div>
        <div class="field"><label>Parol (avto)</label><input id="saPass" placeholder="Avto"></div>
      </div>
    </details>
    <div style="display:flex;gap:8px;margin-top:8px"><button class="btn" onclick="saveNewStaffAcc()">✅ Biriktirish</button><button class="btn-sm btn-err" onclick="closeModal()">Bekor</button></div>
  `);
}

const ROLE_HINTS = {
  sales: "🛒 O'ziga biriktirilgan zakaz, chek va chatlarni boshqaradi. Narx va tizimga tegmaydi.",
  manager: "🧭 Barcha zakaz/chek/chatlarni ko'radi, hodimlarga biriktiradi, narx va qoldiqni o'zgartiradi, hisobot oladi.",
  accountant: "🧾 Barcha cheklarni tasdiqlaydi va qaytaradi (vozvrat), hisobotlarni ko'radi. Katalogga tegmaydi.",
  warehouse: "📦 Ombor qoldig'ini yuritadi, zakazlarni ko'radi va holatini yangilaydi. Cheklarni ko'rmaydi.",
};
const roleOptionsHtml = cur => ["sales", "manager", "accountant", "warehouse"].map(r => `<option value="${r}"${r === cur ? " selected" : ""}>${ROLE_ICONS[r]} ${ROLE_LABELS[r]}</option>`).join("");
function openStaffRoleModal(sid) {
  const sa = (cache.staffAccounts || []).find(x => x.id === sid); if (!sa) return;
  openModal(`
    <h3 style="font-size:16px;margin-bottom:8px">🎭 Rol: <span data-raw>${esc(sa.full_name)}</span></h3>
    <div class="field"><select id="roleSel" onchange="el('roleHint').textContent=ROLE_HINTS[this.value]">${roleOptionsHtml(sa.perm_role || "sales")}</select></div>
    <div id="roleHint" style="font-size:12px;color:var(--fg-m);margin-bottom:10px">${ROLE_HINTS[sa.perm_role || "sales"]}</div>
    <div style="display:flex;gap:8px"><button class="btn" onclick="saveStaffRole(${sid})">✅ Saqlash</button><button class="btn-sm btn-err" onclick="closeModal()">Bekor</button></div>`);
}
async function saveStaffRole(sid) {
  try { await api(`/api/staff-accounts/${sid}`, { method: "POST", body: JSON.stringify({ perm_role: el("roleSel").value }) }); closeModal(); toast("🎭 Rol yangilandi"); await loadDepts(); }
  catch (e) { toast("❌ " + e.message); }
}

async function saveNewStaffAcc() {
  const tg_user_id = el("saTg").value.trim();
  const full_name = el("saName").value.trim(), dept_name = el("saDept").value.trim();
  const username = (el("saUser")?.value || "").trim(), password = (el("saPass")?.value || "").trim();
  const perm_role = el("saRole") ? el("saRole").value : "sales";
  if (!tg_user_id) {
    toast("Telegram ID, @username kiriting yoki ro'yxatdan tanlang"); return;
  }
  try {
    await api("/api/staff-accounts", { method: "POST", body: JSON.stringify({ tg_user_id, full_name, dept_name, username, password, perm_role }) });
    closeModal(); toast("✅ Hodim biriktirildi!");
    if (curTab === "depts") await loadDepts(); else await loadStats();
  } catch (e) { toast("❌ " + e.message); }
}
async function openStaffTgModal(sid) {
  const sa = (cache.staffAccounts || []).find(x => Number(x.id) === Number(sid));
  if (!sa) return;
  if (!cache.botUsers || !cache.botUsers.length) {
    try { const bu = await api("/api/bot-users"); cache.botUsers = bu.users || []; } catch (_) {}
  }
  openModal(`
    <h3 style="font-size:16px;margin-bottom:8px">🆔 Telegram ulash</h3>
    <div style="font-size:12px;color:var(--fg-m);margin-bottom:10px"><b data-raw>${esc(sa.full_name)}</b> (@${esc(sa.username)}) — ro'yxatdan tanlang yoki ID / <code>@username</code> kiriting.</div>
    <div class="field">
      <label>👥 Bot foydalanuvchilaridan tanlash</label>
      <select data-raw onchange="pickBotUserForStaff(this,'saEditTg','')">${_botUsersOptionsHtml(false)}</select>
    </div>
    <div class="field">
      <label>Telegram ID yoki @username</label>
      <input id="saEditTg" type="text" value="${sa.tg_user_id ? esc(sa.tg_user_id) : ""}" placeholder="6065824256 yoki @username">
    </div>
    <div style="display:flex;gap:8px;margin-top:8px">
      <button class="btn" onclick="saveStaffTg(${sa.id},false)">Saqlash</button>
      ${sa.tg_user_id ? `<button class="btn-sm btn-err" onclick="saveStaffTg(${sa.id},true)">Uzish</button>` : ""}
      <button class="btn-sm btn-navy" onclick="closeModal()">Bekor</button>
    </div>
  `);
}
async function saveStaffTg(sid, unlink = false) {
  const raw = unlink ? "0" : (el("saEditTg")?.value || "").trim();
  if (!unlink && !raw) { toast("Telegram ID yoki @username kiriting"); return; }
  try {
    await api(`/api/staff-accounts/${sid}`, { method: "POST", body: JSON.stringify({ tg_user_id: unlink ? 0 : raw }) });
    closeModal();
    toast(unlink ? "🔓 Telegram uzildi" : "✅ Telegram ulandi!");
    await loadDepts();
  } catch (e) { toast("❌ " + e.message); }
}
async function toggleStaffAcc(sid, active) {
  try { await api(`/api/staff-accounts/${sid}`, { method: "POST", body: JSON.stringify({ active }) }); toast(active ? "🟢 Faollashdi" : "🔴 Bloklandi"); await loadDepts(); }
  catch (e) { toast("❌ " + e.message); }
}
function resetStaffAccPwd(sid, uname) {
  openModal(`
    <h3 style="font-size:16px;margin-bottom:8px">🔑 Parolni yangilash · @${esc(uname)}</h3>
    <div class="field"><label>Yangi parol (kamida 4 belgi)</label><input id="saResetPwdIn" type="password" placeholder="••••"></div>
    <div style="display:flex;gap:8px"><button class="btn" onclick="submitResetStaffPwd(${sid})">Saqlash</button><button class="btn-sm btn-err" onclick="closeModal()">Bekor</button></div>
  `);
}
function openCleanupModal(preset = "all") {
  if (!isOwner()) { toast("⛔ Faqat Bosh Adminlar uchun"); return; }
  const chkAll = preset === "all";
  const chkOrd = chkAll || preset === "orders";
  const chkPay = chkAll || preset === "payments";
  const chkChat = chkAll || preset === "chats";
  openModal(`
    <h3 style="font-size:16px;margin-bottom:6px;color:var(--err)">🧹 Ma'lumotlarni tozalash</h3>
    <div style="font-size:11.5px;color:var(--fg-m);margin-bottom:10px">Mahsulotlar, narxlar, hodimlar va guruh sozlamalari saqlanib qoladi. Tasdiqlash uchun o'zingizning <b>registratsiya parolingizni</b> kiriting.</div>
    <div style="background:var(--surf2);padding:10px;border-radius:10px;margin-bottom:10px">
      <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;margin-bottom:7px;cursor:pointer"><input id="clOrd" type="checkbox" ${chkOrd ? "checked" : ""} style="width:auto"> 📦 Buyurtmalar (Zakazlar va Dostavkalar)</label>
      <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;margin-bottom:7px;cursor:pointer"><input id="clPay" type="checkbox" ${chkPay ? "checked" : ""} style="width:auto"> 💳 To'lov cheklari</label>
      <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;margin-bottom:8px;cursor:pointer"><input id="clChat" type="checkbox" ${chkChat ? "checked" : ""} style="width:auto"> 💬 Mijozlar bilan chat tarixi</label>
      <button type="button" class="btn-sm btn-gold" onclick="el('clOrd').checked=true;el('clPay').checked=true;el('clChat').checked=true;">✅ Barchasini belgilash</button>
    </div>
    <div class="field"><label>📅 Faqat shu sanagacha tozalash (ixtiyoriy — bo'sh = hammasi)</label><input id="clDate" type="date"></div>
    <div class="field"><label>🔑 Registratsiya qilingandagi Admin parolingiz *</label><input id="clPwd" type="password" autocomplete="current-password" placeholder="Admin parolingizni kiriting"></div>
    <div style="display:flex;gap:8px"><button class="btn" id="clBtn" style="background:var(--err-solid);color:#fff" onclick="submitCleanup()">🧹 Tasdiqlash va tozalash</button><button class="btn-sm btn-navy" onclick="closeModal()">Bekor</button></div>
  `);
}

async function submitCleanup() {
  const targets = [];
  if (el("clOrd")?.checked) targets.push("orders");
  if (el("clPay")?.checked) targets.push("payments");
  if (el("clChat")?.checked) targets.push("chats");
  if (!targets.length) { toast("Kamida bitta bo'limni belgilang"); return; }
  const password = el("clPwd")?.value || "";
  if (!password) { toast("Admin parolingizni kiriting"); return; }
  const until_date = (el("clDate")?.value || "").trim().slice(0, 10);
  if (el("clBtn")) el("clBtn").disabled = true;
  try {
    const res = await api("/api/admin/cleanup", {
      method: "POST",
      body: JSON.stringify({ password, targets, until_date }),
    });
    closeModal();
    const d = res.deleted || {};
    toast(`✅ Tozalandi: ${d.orders || 0} zakaz, ${d.payments || 0} chek, ${d.chats || 0} chat`);
    if (curTab === "orders") await loadOrders();
    else if (curTab === "payments") await loadPayments();
    else if (curTab === "depts") await loadDepts();
    else await loadStats();
  } catch (e) {
    toast("❌ " + e.message);
    if (el("clBtn")) el("clBtn").disabled = false;
  }
}

async function submitResetStaffPwd(sid) {
  const pwd = (el("saResetPwdIn")?.value || "").trim();
  if (pwd.length < 4) { toast("Kamida 4 belgi kiriting"); return; }
  try { await api(`/api/staff-accounts/${sid}`, { method: "POST", body: JSON.stringify({ password: pwd }) }); closeModal(); toast("🔑 Parol yangilandi"); }
  catch (e) { toast("❌ " + e.message); }
}
async function delStaffAcc(sid) {
  if (!(await udConfirm("Hodim akkaunti o'chirilsinmi?"))) return;
  try { await api(`/api/staff-accounts/${sid}`, { method: "DELETE" }); toast("🗑 O'chirildi"); await loadDepts(); }
  catch (e) { toast("❌ " + e.message); }
}

async function loadStickerPack() {
  const set_name = el("stkSetIn").value.trim(); if (!set_name) return;
  try { const res = await api("/api/stickers/load", { method: "POST", body: JSON.stringify({ set_name }) }); toast(`✅ ${res.count} ta stiker ulandi!`); await loadDepts(); }
  catch (e) { toast("❌ " + e.message); }
}
async function mapSticker(ev, sel) {
  try { await api("/api/stickers/map", { method: "POST", body: JSON.stringify({ event_key: ev, file_id: sel.value, label: sel.options[sel.selectedIndex].text }) }); toast("✅ Saqlandi"); }
  catch (e) { toast("❌ " + e.message); }
}
async function toggleStickers(enabled) {
  try { await api("/api/stickers/toggle", { method: "POST", body: JSON.stringify({ enabled }) }); toast(enabled ? "🟢 Yoqildi" : "🔴 O'chirildi"); await loadDepts(); }
  catch (e) { toast("❌ " + e.message); }
}
async function addPromo() {
  const code = el("prCode").value.trim().toUpperCase();
  const discount_pct = Number(el("prPct").value || 0);
  const min_sum = Number(el("prMin").value || 0);
  const max_uses = parseInt(el("prMax").value || "0", 10) || 0;
  if (code.length < 2 || discount_pct <= 0 || discount_pct > 90) { toast("Kod (kamida 2 belgi) va chegirma (1–90%) kiriting"); return; }
  try {
    const res = await api("/api/promos", { method: "POST", body: JSON.stringify({ code, discount_pct, min_sum, max_uses }) });
    toast(res.sync_ok ? "✅ Promokod GitHub'ga saqlandi" : "✅ Promokod qo'shildi");
    await loadDepts();
  } catch (e) { toast("❌ " + e.message); }
}
async function delPromo(code) {
  try { await api(`/api/promos/${encodeURIComponent(code)}`, { method: "DELETE" }); toast("🗑 O'chirildi"); await loadDepts(); }
  catch (e) { toast("❌ " + e.message); }
}
async function saveStoreSettings() {
  const ch = el("ssChan").value.trim(), ig = el("ssIg").value.trim();
  const body = { phone: el("ssPhone").value.trim(), payTg: el("ssPayTg").value.trim(), hours: el("ssHours").value.trim(), addr: el("ssAddr").value.trim(), channelName: ch, channelUrl: ch ? ("https://t.me/" + ch.replace("@", "")) : "", igName: ig, igUrl: ig ? ("https://instagram.com/" + ig.replace("@", "")) : "", heroH: el("ssHeroH").value.trim(), usdRate: el("ssUsdRate").value.trim(), quietMode: el("ssQuiet")?.checked ? "1" : "0" };
  try { const res = await api("/api/store-settings", { method: "POST", body: JSON.stringify(body) }); toast(res.sync_ok ? "✅ GitHub'ga saqlandi" : "✅ Saqlandi"); }
  catch (e) { toast("❌ " + e.message); }
}
async function saveTopics() {
  try {
    await api("/api/topics", {
      method: "POST",
      body: JSON.stringify({
        admin_group_id: el("tpGroup")?.value.trim() || "",
        topic_order: el("tpOrder").value.trim(),
        topic_usta: el("tpUsta").value.trim(),
        topic_pay: el("tpPay").value.trim(),
        topic_all: el("tpAll").value.trim(),
      }),
    });
    toast("✅ Saqlandi");
  } catch (e) { toast("❌ " + e.message); }
}
async function addDriver() {
  const name = el("drvName").value.trim(), phone = el("drvPhone").value.trim(), car = el("drvCar").value.trim(), tg_user_id = el("drvTg").value.trim();
  if (!name || !phone) { toast("Ism va telefon kiriting"); return; }
  try { await api("/api/drivers", { method: "POST", body: JSON.stringify({ name, phone, car, tg_user_id }) }); toast("✅ Haydovchi qo'shildi"); await loadDepts(); }
  catch (e) { toast("❌ " + e.message); }
}
async function delDriver(id) { if (!(await udConfirm("Haydovchi o'chirilsinmi?"))) return; try { await api(`/api/drivers/${id}`, { method: "DELETE" }); toast("✖️ O'chirildi"); await loadDepts(); } catch (e) { toast("❌ " + e.message); } }
async function addStaff(deptId) { const v = el("st_" + deptId).value.trim(); if (!v) return; const body = v.startsWith("@") || isNaN(Number(v)) ? { username: v } : { user_id: v }; try { await api(`/api/departments/${deptId}/staff`, { method: "POST", body: JSON.stringify(body) }); toast("✅ Biriktirildi"); await loadDepts(); } catch (e) { toast("❌ " + e.message); } }
async function delStaff(id) { try { await api(`/api/staff/${id}`, { method: "DELETE" }); toast("✖️ Olib tashlandi"); await loadDepts(); } catch (e) { toast("❌ " + e.message); } }
async function changePwd(closeOnOk = false) {
  const old_password = el("oldPwd")?.value || "", new_password = el("newPwd")?.value || "";
  if (new_password.length < 4) { toast("Yangi parol kamida 4 belgi bo'lsin"); return; }
  try {
    await api("/api/password", { method: "POST", body: JSON.stringify({ old_password, new_password }) });
    if (el("oldPwd")) el("oldPwd").value = "";
    if (el("newPwd")) el("newPwd").value = "";
    if (closeOnOk) closeModal();
    toast("✅ Parol yangilandi");
  } catch (e) { toast("❌ " + e.message); }
}

/* ─── 6. CHATLAR (MIJOZ ↔ HODIM, TELEGRAMDEK) & ADMIN NAZORAT ─── */
async function ensureStaffAccountsLoaded() {
  if (!isOwner()) return [];
  if (!cache.staffAccounts || !cache.staffAccounts.length) {
    try {
      const res = await api("/api/staff-accounts");
      cache.staffAccounts = res.accounts || [];
    } catch (_) {}
  }
  return (cache.staffAccounts || []).filter(s => s.active);
}

function renderChatBubbleHtml(m) {
  const isCust = m.sender_role === "customer";
  const who = isCust ? (m.customer_name || "Mijoz") : (m.sender_name || (m.sender_role === "owner" ? "Admin" : "Hodim"));
  const body = m.text || (m.media_kind ? `[${m.media_kind}]` : "");
  const oidTag = m.order_id ? ` · №${esc(m.order_id)}` : "";
  return `
    <div class="chat-bbl ${isCust ? "chat-cust" : "chat-me"}" data-raw>
      <div>${esc(body)}</div>
      <span class="chat-meta">${esc(who)}${oidTag} · ${esc((m.created_at || "").slice(11, 16) || m.created_at || "")}</span>
    </div>`;
}

async function loadChats(silent = false) {
  if (activeChatUid > 0) {
    await refreshActiveChatMessages(silent);
    return;
  }
  const qs = isOwner() && chatFilterStaff ? ("?staff=" + encodeURIComponent(chatFilterStaff)) : "";
  const reqs = [api("/api/chats" + qs)];
  if (isOwner()) reqs.push(ensureStaffAccountsLoaded());
  const [res] = await Promise.all(reqs);
  cache.chats = res.threads || [];
  const totalUnread = cache.chats.reduce((a, t) => a + Number(t.unread_count || 0), 0);
  updateNavBadges({ ...(cache.stats || {}), chat_unread: totalUnread });
  renderChatThreads();
}

function renderChatThreads() {
  let chipsHtml = "";
  if (isOwner()) {
    const activeStaff = (cache.staffAccounts || []).filter(s => s.active);
    const filterOpts = [
      ["", "Barchasi"],
      ["__unassigned__", "🆕 Biriktirilmagan"],
      ...activeStaff.map(s => [s.username, s.full_name, 1]),
    ];
    chipsHtml = `<div class="chips">${filterOpts.map(([k, l, raw]) => `<button class="chip${chatFilterStaff === k ? " on" : ""}" onclick="chatFilterStaff='${esc(k)}';loadChats()">${raw ? `👤 <span data-raw>${esc(l)}</span>` : esc(l)}</button>`).join("")}</div>`;
  }

  const rows = (cache.chats || []).map(t => {
    const un = Number(t.unread_count || 0);
    const stBadge = t.staff_username
      ? `<span class="badge b-ok">@${esc(t.staff_username)}</span>`
      : `<span class="badge b-warn">Biriktirilmagan</span>`;
    const unBadge = un > 0 ? `<span class="badge b-err">${un} ta yangi</span>` : "";
    return `
      <div class="card staff-click" onclick="openChatThread(${t.customer_uid})">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px">
          <b>👤 <span data-raw>${esc(t.customer_name || ("Mijoz " + t.customer_uid))}</span></b>
          <div style="display:flex;gap:4px;flex-wrap:wrap">${unBadge}${(isOwner() || !t.staff_username) ? stBadge : ""}</div>
        </div>
        <div style="font-size:11.5px;color:var(--fg-m);margin-bottom:5px">${t.phone ? "📞 " + esc(t.phone) + " · " : ""}${t.order_id ? "№" + esc(t.order_id) + " · " : ""}${esc(t.last_at || "")}</div>
        <div style="font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${t.last_sender_role === "customer" ? "📩 " : "↩️ "}<span data-raw>${esc(t.last_text || "")}</span></div>
        ${can("chats.assign") ? `<div style="margin-top:8px;display:flex;justify-content:flex-end" onclick="event.stopPropagation()"><button class="btn-sm btn-gold" onclick="openAssignModal('chat','${t.customer_uid}','${esc(t.staff_username || "")}')">👤 ${t.staff_username ? "Almashtirish" : "Hodimga berish"}</button></div>` : ""}
      </div>`;
  }).join("") || `<div class="card" style="text-align:center;color:var(--fg-m)">${isOwner() ? "Hozircha mijoz xabarlari yo'q" : "Sizga biriktirilgan mijoz xabarlari hozircha yo'q"}</div>`;

  el("app").innerHTML = `<div class="wrap">${chipsHtml}${rows}</div>`;
}

async function openChatThread(uid) {
  activeChatUid = Number(uid);
  el("app").innerHTML = `<div class="wrap"><div class="card" style="text-align:center;color:var(--fg-m);padding:28px">Chat yuklanmoqda...</div></div>`;
  await refreshActiveChatMessages(false);
}

async function refreshActiveChatMessages(silent = false) {
  if (!activeChatUid) return;
  const res = await api(`/api/chats/${activeChatUid}`);
  const c = res.customer || {};
  const msgs = res.messages || [];
  const existingBox = el("chatMsgBox");
  const curDraft = el("chatInp") ? el("chatInp").value : "";

  if (silent && existingBox) {
    const htmlStr = msgs.map(renderChatBubbleHtml).join("") || `<div style="text-align:center;color:var(--fg-m);font-size:12px;padding:20px">Xabarlar yo'q</div>`;
    if (existingBox.innerHTML !== htmlStr) {
      const atBottom = existingBox.scrollTop + existingBox.clientHeight >= existingBox.scrollHeight - 40;
      existingBox.innerHTML = htmlStr;
      if (atBottom) existingBox.scrollTop = existingBox.scrollHeight;
    }
    return;
  }

  const msgHtml = msgs.map(renderChatBubbleHtml).join("") || `<div style="text-align:center;color:var(--fg-m);font-size:12px;padding:24px">Mijoz bilan yozishma shu yerda ko'rinadi</div>`;
  el("app").innerHTML = `
    <div class="wrap">
      <div class="card">
        <div class="chat-hdr">
          <div style="display:flex;align-items:center;gap:8px;min-width:0">
            <button class="btn-sm btn-navy" onclick="activeChatUid=0;loadChats()">←</button>
            <div style="min-width:0">
              <div style="font-weight:800;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">👤 <span data-raw>${esc(c.full_name || ("Mijoz " + activeChatUid))}</span></div>
              <div style="font-size:11px;color:var(--fg-m)">${c.phone ? esc(c.phone) + " · " : ""}${res.staff_username ? "@" + esc(res.staff_username) : "Biriktirilmagan"}</div>
            </div>
          </div>
          ${can("chats.assign") ? `<button class="btn-sm btn-gold" onclick="openAssignModal('chat','${activeChatUid}','${esc(res.staff_username || "")}')">👤 Hodim</button>` : ""}
        </div>
        <div class="chat-msgs" id="chatMsgBox">${msgHtml}</div>
        <div class="chat-inp-bar">
          <input id="chatInp" value="${esc(curDraft)}" placeholder="Mijozga xabar yozing..." onkeydown="if(event.key==='Enter'){event.preventDefault();sendChatReply(${activeChatUid});}">
          <button class="btn-sm btn-gold" style="padding:10px 14px;white-space:nowrap" id="chatSendBtn" onclick="sendChatReply(${activeChatUid})">➤</button>
        </div>
      </div>
    </div>`;
  const box = el("chatMsgBox");
  if (box) box.scrollTop = box.scrollHeight;
}

async function sendChatReply(uid) {
  const inp = el("chatInp");
  const text = (inp?.value || "").trim();
  if (!text) return;
  if (el("chatSendBtn")) el("chatSendBtn").disabled = true;
  try {
    await api(`/api/chats/${uid}`, { method: "POST", body: JSON.stringify({ text }) });
    if (inp) inp.value = "";
    await refreshActiveChatMessages(false);
  } catch (e) { toast("❌ " + e.message); }
  finally { if (el("chatSendBtn")) el("chatSendBtn").disabled = false; }
}

async function openAssignModal(kind, id, curStaff = "") {
  const staff = await ensureStaffAccountsLoaded();
  const titleMap = { order: `📦 Zakaz №${id} ni hodimga berish`, payment: `💳 Chek №${id} ni hodimga berish`, chat: `💬 Mijoz chatini hodimga berish` };
  const opts = staff.map(s => `
    <button class="btn-sm ${s.username.toLowerCase() === curStaff.toLowerCase() ? "btn-ok" : "btn-gold"}" style="width:100%;padding:10px;text-align:left;margin-bottom:6px" onclick="submitAssignStaff('${kind}','${esc(id)}','${esc(s.username)}')">
      👤 <b data-raw>${esc(s.full_name)}</b> · @${esc(s.username)} (${esc(s.dept_name || "Sotuv")})
    </button>`).join("") || `<div style="font-size:12px;color:var(--fg-m);margin-bottom:8px">Avval Tizim → Jamoa & Rollar dan hodim oching.</div>`;
  openModal(`
    <h3 style="font-size:15px;margin-bottom:10px">${esc(titleMap[kind] || "Hodimga biriktirish")}</h3>
    ${opts}
    ${curStaff ? `<button class="btn-sm btn-err" style="width:100%;padding:9px;margin-bottom:6px" onclick="submitAssignStaff('${kind}','${esc(id)}','')">🔓 Biriktirishni yechish</button>` : ""}
    <button class="btn-sm btn-navy" style="width:100%;padding:9px" onclick="closeModal()">Bekor</button>
  `);
}

async function submitAssignStaff(kind, id, staff_username) {
  const ep = kind === "order" ? `/api/orders/${encodeURIComponent(id)}/assign`
    : (kind === "payment" ? `/api/payments/${encodeURIComponent(id)}/assign` : `/api/chats/${encodeURIComponent(id)}/assign`);
  try {
    await api(ep, { method: "POST", body: JSON.stringify({ staff_username }) });
    closeModal();
    toast(staff_username ? `✅ @${staff_username} ga biriktirildi` : "🔓 Biriktirish yechildi");
    if (curTab === "orders") await loadOrders();
    else if (curTab === "payments") await loadPayments();
    else if (curTab === "chats") await loadChats();
  } catch (e) { toast("❌ " + e.message); }
}

let _profData = null;
let _profTab = "reviews";
async function openStaffProfileModal(username) {
  _profTab = "reviews";
  openModal(`<div style="text-align:center;color:var(--fg-m);padding:24px">Yuklanmoqda...</div>`);
  try {
    _profData = await api(`/api/staff/${encodeURIComponent(username)}/profile`);
    renderStaffProfileModal();
  } catch (e) { openModal(`<div style="color:var(--err)">❌ ${esc(e.message)}</div><button class="btn-sm btn-navy" style="margin-top:10px;width:100%" onclick="closeModal()">Yopish</button>`); }
}

function renderStaffProfileModal() {
  if (!_profData) return;
  const st = _profData.staff || {};
  const revs = _profData.reviews || [];
  const ths = _profData.threads || [];
  const revHtml = revs.map(r => `
    <div class="row" style="align-items:flex-start">
      <div style="flex:1;min-width:0">
        <div style="font-size:12.5px;font-weight:700">${Number(r.client_confirmed) === 1 ? "⭐".repeat(Math.max(1, r.client_rating || 5)) : "⚠️ Muammo"} · №${esc(r.order_id)} · <span data-raw>${esc(r.customer_name)}</span></div>
        <div style="font-size:12px;color:var(--fg-m);margin:2px 0" data-raw>"${esc(r.client_feedback || "Fikr yozilmagan")}"</div>
        <div style="font-size:10px;color:var(--fg-m)">💰 ${esc(r.total || "")} · ${esc(r.client_confirmed_at || r.created_at)}</div>
      </div>
    </div>`).join("") || `<div style="font-size:12px;color:var(--fg-m);padding:12px 0">Hali mijoz baholari yo'q</div>`;

  const chatHtml = ths.map(t => `
    <div class="row" style="cursor:pointer" onclick="inspectStaffCustomerChat(${t.customer_uid})">
      <div style="flex:1;min-width:0">
        <div style="font-weight:700;font-size:12.5px">👤 <span data-raw>${esc(t.customer_name)}</span> ${t.order_id ? "· №" + esc(t.order_id) : ""}</div>
        <div style="font-size:11.5px;color:var(--fg-m);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${t.last_sender_role === "customer" ? "📩 " : "↩️ "}<span data-raw>${esc(t.last_text || "")}</span></div>
      </div>
      <span class="btn-sm btn-gold">Ko'rish</span>
    </div>`).join("") || `<div style="font-size:12px;color:var(--fg-m);padding:12px 0">Hali mijozlar bilan chat yo'q</div>`;

  el("modBox").innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <div>
        <h3 style="font-size:16px">👤 <span data-raw>${esc(st.full_name || st.username)}</span></h3>
        <div style="font-size:11px;color:var(--fg-m)">@${esc(st.username)} · ${esc(st.dept_name || "Sotuv")} · 📦 ${_profData.orders_count || 0} zakaz · ⭐ ${_profData.avg_rating || "—"} (${_profData.reviews_count || 0})</div>
      </div>
      <button class="btn-sm btn-navy" onclick="closeModal()">✖️</button>
    </div>
    <div class="seg" style="margin-bottom:8px">
      <button class="${_profTab === "reviews" ? "on" : ""}" onclick="_profTab='reviews';renderStaffProfileModal()">⭐ Baholar (${revs.length})</button>
      <button class="${_profTab === "chats" ? "on" : ""}" onclick="_profTab='chats';renderStaffProfileModal()">💬 Chatlar (${ths.length})</button>
    </div>
    <div style="max-height:54vh;overflow-y:auto">${_profTab === "reviews" ? revHtml : chatHtml}</div>`;
}

async function inspectStaffCustomerChat(uid) {
  el("modBox").innerHTML = `<div style="text-align:center;color:var(--fg-m);padding:24px">Yozishmalar yuklanmoqda...</div>`;
  try {
    const res = await api(`/api/chats/${uid}?peek=1`);
    const c = res.customer || {};
    const msgs = res.messages || [];
    el("modBox").innerHTML = `
      <div class="chat-hdr">
        <div style="display:flex;align-items:center;gap:8px">
          <button class="btn-sm btn-navy" onclick="renderStaffProfileModal()">←</button>
          <div>
            <div style="font-weight:800;font-size:13.5px">👤 <span data-raw>${esc(c.full_name || ("Mijoz " + uid))}</span></div>
            <div style="font-size:10.5px;color:var(--fg-m)">${esc(c.phone || "")} · Mas'ul: @${esc(res.staff_username || "—")}</div>
          </div>
        </div>
        <button class="btn-sm btn-navy" onclick="closeModal()">✖️</button>
      </div>
      <div class="chat-msgs" id="profChatMsgs">${msgs.map(renderChatBubbleHtml).join("") || `<div style="font-size:12px;color:var(--fg-m);text-align:center;padding:16px">Xabarlar yo'q</div>`}</div>`;
    const b = el("profChatMsgs");
    if (b) b.scrollTop = b.scrollHeight;
  } catch (e) { el("modBox").innerHTML = `<div style="color:var(--err)">❌ ${esc(e.message)}</div><button class="btn-sm btn-navy" style="margin-top:8px;width:100%" onclick="renderStaffProfileModal()">← Orqaga</button>`; }
}

/* ─── 7. HAYDOVCHI PANELI (YANDEX-STYLE LIVE A -> B XARITA + MAJBURIY FOTO) ─── */
let _drvOrders = [];
let _drvMap = null, _drvCarMarker = null, _drvDoneLine = null, _drvWatchId = null, _drvSimTimer = null, _drvActiveOid = "";
let _drvPickupB64 = "", _drvDeliveryB64 = "";

function stopDriverTracking() {
  if (_drvWatchId !== null && navigator.geolocation) {
    try { navigator.geolocation.clearWatch(_drvWatchId); } catch (_) {}
    _drvWatchId = null;
  }
  if (_drvSimTimer) { clearInterval(_drvSimTimer); _drvSimTimer = null; }
  if (_drvMap) { try { _drvMap.remove(); } catch (_) {} _drvMap = null; _drvCarMarker = null; _drvDoneLine = null; }
}

const _origCloseModal = closeModal;
closeModal = function () { stopDriverTracking(); _origCloseModal(); };

function readDriverPhoto(inp, kind, prevId, lblId) {
  const file = inp.files && inp.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    const img = new Image();
    img.onload = () => {
      const maxD = 1000;
      let w = img.width, h = img.height;
      if (w > maxD || h > maxD) {
        if (w >= h) { h = Math.round(h * maxD / w); w = maxD; }
        else { w = Math.round(w * maxD / h); h = maxD; }
      }
      const cvs = document.createElement("canvas");
      cvs.width = w; cvs.height = h;
      cvs.getContext("2d").drawImage(img, 0, 0, w, h);
      const b64 = cvs.toDataURL("image/jpeg", 0.85);
      if (kind === "pickup") _drvPickupB64 = b64; else _drvDeliveryB64 = b64;
      const pv = el(prevId), lb = el(lblId);
      if (pv) { pv.src = b64; pv.style.display = "block"; }
      if (lb) lb.textContent = "✅ Foto tanlandi (" + (kind === "pickup" ? "Olingan" : "Topshirilgan") + ")";
      const arrBtn = el("drvArrivedBtn");
      if (kind === "delivery" && arrBtn) { arrBtn.disabled = false; arrBtn.style.opacity = "1"; }
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

async function loadDriverDashboard(silent = false) {
  const res = await api("/api/driver/orders");
  _drvOrders = res.orders || [];
  renderDriverDashboard();
}

function renderDriverDashboard() {
  const active = _drvOrders.filter(o => o.status !== "done");
  const done = _drvOrders.filter(o => o.status === "done");
  const cardHtml = o => {
    const [stLbl, stCls] = STATUS_META[o.status] || [o.status, "b-warn"];
    const dLat = o.dest?.lat || 41.311081, dLon = o.dest?.lon || 69.279737;
    const yxUrl = o.dest?.exact
      ? `https://yandex.uz/maps/?rtext=~${dLat},${dLon}&rtt=auto`
      : `https://yandex.uz/maps/?text=${encodeURIComponent(o.dest_addr || "Toshkent")}`;
    return `
      <div class="card" style="${Number(o.tracking_active) === 1 ? "border-color:var(--ok)" : ""}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <b>🚚 №${esc(o.order_id)} · <span data-raw>${esc(o.customer_name || "Mijoz")}</span></b>
          <span class="badge ${stCls}">${Number(o.tracking_active) === 1 ? "🚕 Yo'lda (Jonli)" : stLbl}</span>
        </div>
        <div style="font-size:12px;color:var(--fg-m);margin-bottom:5px">📍 <b>Manzil (B):</b> <span data-raw>${esc(o.dest_addr || "Ko'rsatilmagan")}</span></div>
        <div style="font-size:12px;color:var(--fg-m);margin-bottom:8px">📞 ${esc(o.phone || "—")} · 💰 <b>${esc(o.total || "")}</b></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${o.status !== "done" ? `<button class="btn-sm btn-gold" style="flex:1;padding:9px" onclick="openDriverMap('${esc(o.order_id)}')">🗺 Jonli Xarita (A → B)</button>` : ""}
          <a class="btn-sm btn-navy" style="text-decoration:none;padding:9px 11px" href="tel:${esc(String(o.phone || "").replace(/\s+/g, ""))}">📞 Qo'ng'iroq</a>
          <a class="btn-sm btn-navy" style="text-decoration:none;padding:9px 11px" href="${yxUrl}" target="_blank">🧭 Navigator</a>
        </div>
      </div>`;
  };
  el("app").innerHTML = `
    <div class="wrap">
      ${localStorage.getItem("ud_owner_backup") ? `<div class="card" style="background:rgba(198,163,106,.18);border-color:var(--gold);display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 12px"><span style="font-size:12px"><b>👁 Hodim rejimida ko'ryapsiz</b></span><button class="btn-sm btn-navy" onclick="exitImpersonate()">👑 Adminga qaytish</button></div>` : ""}
      <div class="card" style="background:linear-gradient(135deg,var(--navy),#1B2A44);color:#fff;border-color:var(--gold)">
        <div style="font-size:11px;color:var(--gold2);font-weight:700">HAYDOVCHI REYSLARI · YANDEX REJIM</div>
        <b style="font-size:16px">Faol reyslar: ${active.length} ta · Yakunlangan: ${done.length} ta</b>
      </div>
      ${active.map(cardHtml).join("") || `<div class="card" style="text-align:center;color:var(--fg-m);padding:24px">Hozircha faol yetkazishlar yo'q</div>`}
      ${done.length ? `<div style="font-size:12px;color:var(--fg-m);margin:10px 4px 6px;font-weight:700">🏁 Yakunlanganlar</div>${done.slice(0, 8).map(cardHtml).join("")}` : ""}
    </div>`;
}

function openDriverMap(oid) {
  const o = _drvOrders.find(x => x.order_id === oid);
  if (!o) return;
  _drvActiveOid = oid;
  _drvPickupB64 = "";
  _drvDeliveryB64 = "";
  const hasPickup = Boolean(o.pickup_photo);
  openModal(`
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <div>
        <h3 style="font-size:15px">🚕 Reys №${esc(oid)} · <span data-raw>${esc(o.customer_name || "Mijoz")}</span></h3>
        <div style="font-size:11px;color:var(--fg-m)">A: Universal Decor → B: <span data-raw>${esc(o.dest_addr || "Mijoz manzili")}</span></div>
      </div>
      <button class="btn-sm btn-navy" onclick="closeModal()">✖️</button>
    </div>
    <div class="drv-eta-bar">
      <span id="drvEtaTxt">📍 Tayyor · Yuk suratini yuklang va Start bosing</span>
      <span id="drvDistTxt" style="color:var(--gold2);font-weight:700">— km</span>
    </div>
    <div id="drvMapBox" class="drv-map"></div>
    <div class="card" style="padding:10px;margin-bottom:8px">
      <div style="font-size:12px;font-weight:700;margin-bottom:5px" id="drvPickLbl">${hasPickup ? "✅ 1. Yuk olingan surat yuklangan" : "📸 1. Yukni olganlik surati (majburiy) *"}</div>
      <input type="file" accept="image/*" capture="environment" onchange="readDriverPhoto(this,'pickup','drvPickPrev','drvPickLbl')">
      <img id="drvPickPrev" src="${hasPickup ? `${API_BASE}/api/uploads/${esc(o.pickup_photo)}` : ""}" style="display:${hasPickup ? "block" : "none"};width:100%;max-height:110px;object-fit:cover;border-radius:9px;margin-top:6px">
      <div class="grid2" style="margin-top:8px;margin-bottom:0">
        <button class="btn" id="drvStartBtn" onclick="startDriverGps('${esc(oid)}')">🚗 Yukni oldim (GPS)</button>
        <button class="btn btn-navy" id="drvSimBtn" onclick="startDriverSim('${esc(oid)}')">🎬 A → B Demo</button>
      </div>
    </div>
    <div class="card" style="padding:10px;margin-bottom:4px;border-color:rgba(16,185,129,.45)">
      <div style="font-size:12px;font-weight:700;margin-bottom:5px" id="drvDlvLbl">📸 2. Yukni topshirganlik surati (tasdiqlash uchun majburiy) *</div>
      <input type="file" accept="image/*" capture="environment" onchange="readDriverPhoto(this,'delivery','drvDlvPrev','drvDlvLbl')">
      <img id="drvDlvPrev" style="display:none;width:100%;max-height:110px;object-fit:cover;border-radius:9px;margin-top:6px">
      <button class="btn-sm btn-ok" id="drvArrivedBtn" style="width:100%;padding:11px;font-size:13px;margin-top:8px" onclick="markDriverArrived('${esc(oid)}')">📍 Yukni topshirdim · Tasdiqlash</button>
    </div>
  `);
  setTimeout(() => initDriverLeaflet(o), 60);
}

function _bearingDeg(lat1, lon1, lat2, lon2) {
  const y = Math.sin((lon2 - lon1) * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180);
  const x = Math.cos(lat1 * Math.PI / 180) * Math.sin(lat2 * Math.PI / 180)
    - Math.sin(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.cos((lon2 - lon1) * Math.PI / 180);
  return Math.round((Math.atan2(y, x) * 180 / Math.PI + 360) % 360);
}

function initDriverLeaflet(o) {
  if (typeof L === "undefined" || !el("drvMapBox")) return;
  const oLat = o.origin?.lat || 41.3770856, oLon = o.origin?.lon || 69.3858812;
  const dLat = o.dest?.lat || 41.311081, dLon = o.dest?.lon || 69.279737;
  const cLat = (Number(o.driver_lat) || 0) ? Number(o.driver_lat) : oLat;
  const cLon = (Number(o.driver_lon) || 0) ? Number(o.driver_lon) : oLon;

  _drvMap = L.map("drvMapBox", { zoomControl: false, attributionControl: false });
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18 }).addTo(_drvMap);
  L.polyline([[oLat, oLon], [dLat, dLon]], { color: "#C6A36A", weight: 4, dashArray: "8 8", opacity: 0.8 }).addTo(_drvMap);
  _drvDoneLine = L.polyline([[oLat, oLon], [cLat, cLon]], { color: "#10B981", weight: 5 }).addTo(_drvMap);
  L.marker([oLat, oLon], { icon: L.divIcon({ className: "", html: `<div class="ud-pin ud-pin-a">A</div>`, iconSize: [28, 28], iconAnchor: [14, 14] }) }).addTo(_drvMap).bindPopup("🏛 Universal Decor (Ombor)");
  L.marker([dLat, dLon], { icon: L.divIcon({ className: "", html: `<div class="ud-pin ud-pin-b">B</div>`, iconSize: [28, 28], iconAnchor: [14, 14] }) }).addTo(_drvMap).bindPopup("📍 Mijoz manzili");
  _drvCarMarker = L.marker([cLat, cLon], { icon: L.divIcon({ className: "", html: `<div class="ud-car-ic">🚕</div>`, iconSize: [28, 28], iconAnchor: [14, 14] }) }).addTo(_drvMap);
  _drvMap.fitBounds(L.latLngBounds([[oLat, oLon], [dLat, dLon], [cLat, cLon]]), { padding: [32, 32] });
}

function _updateDrvCarUi(trk, o) {
  if (!trk) return;
  const cLat = trk.car.lat, cLon = trk.car.lon;
  if (_drvCarMarker) _drvCarMarker.setLatLng([cLat, cLon]);
  if (_drvDoneLine && o) _drvDoneLine.setLatLngs([[o.origin.lat, o.origin.lon], [cLat, cLon]]);
  if (el("drvEtaTxt")) el("drvEtaTxt").textContent = trk.tracking_active === 2 ? "🏁 Manzilga yetib kelindi" : `🚕 Yo'lda · ~${trk.eta_min} daq`;
  if (el("drvDistTxt")) el("drvDistTxt").textContent = `${trk.distance_km} km`;
}

async function startDriverGps(oid) {
  const o = _drvOrders.find(x => x.order_id === oid);
  if (!_drvPickupB64 && !o?.pickup_photo) {
    toast("📸 Avval yukni olganingiz haqida foto surat yuklang!");
    return;
  }
  if (_drvSimTimer) { clearInterval(_drvSimTimer); _drvSimTimer = null; }
  const sendPos = async (lat, lon, isStart = false) => {
    try {
      const ep = isStart ? `/api/driver/orders/${encodeURIComponent(oid)}/start` : `/api/driver/orders/${encodeURIComponent(oid)}/location`;
      const payload = isStart ? { lat, lon, photo_b64: _drvPickupB64 } : { lat, lon };
      const res = await api(ep, { method: "POST", body: JSON.stringify(payload) });
      if (isStart && res.tracking?.pickup_photo && o) o.pickup_photo = res.tracking.pickup_photo;
      _updateDrvCarUi(res.tracking, o);
    } catch (e) { if (isStart) toast("❌ " + e.message); }
  };
  if (!navigator.geolocation) {
    await sendPos(o?.origin?.lat || 41.3770856, o?.origin?.lon || 69.3858812, true);
    toast("📍 Boshlandi (GPS topilmadi — Demo tugmasidan foydalaning)");
    return;
  }
  let started = false;
  let lastSent = 0;
  navigator.geolocation.getCurrentPosition(
    async pos => { started = true; await sendPos(pos.coords.latitude, pos.coords.longitude, true); toast("🚕 Yo'lga chiqildi! Mijoz xaritada ko'rmoqda"); },
    async () => { started = true; await sendPos(o?.origin?.lat || 41.3770856, o?.origin?.lon || 69.3858812, true); toast("🚕 Boshlandi (GPS ruxsati berilmadi)"); },
    { enableHighAccuracy: true, timeout: 6000 }
  );
  _drvWatchId = navigator.geolocation.watchPosition(
    pos => {
      const now = Date.now();
      if (now - lastSent < 3500 || !started) return;
      lastSent = now;
      sendPos(pos.coords.latitude, pos.coords.longitude, false);
    },
    () => {},
    { enableHighAccuracy: true, maximumAge: 3000 }
  );
}

async function startDriverSim(oid) {
  const o = _drvOrders.find(x => x.order_id === oid);
  if (!o) return;
  if (!_drvPickupB64 && !o.pickup_photo) {
    toast("📸 Avval yukni olganingiz haqida foto surat yuklang!");
    return;
  }
  if (_drvWatchId !== null && navigator.geolocation) { navigator.geolocation.clearWatch(_drvWatchId); _drvWatchId = null; }
  if (_drvSimTimer) { clearInterval(_drvSimTimer); _drvSimTimer = null; }
  const oLat = o.origin.lat, oLon = o.origin.lon, dLat = o.dest.lat, dLon = o.dest.lon;
  let step = 0, totalSteps = 20;
  try {
    const r0 = await api(`/api/driver/orders/${encodeURIComponent(oid)}/start`, { method: "POST", body: JSON.stringify({ lat: oLat, lon: oLon, photo_b64: _drvPickupB64 }) });
    if (r0.tracking?.pickup_photo) o.pickup_photo = r0.tracking.pickup_photo;
    _updateDrvCarUi(r0.tracking, o);
    toast("🎬 Demo harakat A → B boshlandi!");
  } catch (e) { toast("❌ " + e.message); return; }
  _drvSimTimer = setInterval(async () => {
    step++;
    const t = Math.min(1, step / totalSteps);
    const lat = oLat + (dLat - oLat) * t;
    const lon = oLon + (dLon - oLon) * t;
    try {
      const r = await api(`/api/driver/orders/${encodeURIComponent(oid)}/location`, { method: "POST", body: JSON.stringify({ lat, lon }) });
      _updateDrvCarUi(r.tracking, o);
    } catch (_) {}
    if (step >= totalSteps) { clearInterval(_drvSimTimer); _drvSimTimer = null; toast("🏁 B nuqtaga yetib keldi! Endi topshirganlik suratini yuklang."); }
  }, 2000);
}

async function markDriverArrived(oid) {
  if (!_drvDeliveryB64) {
    toast("📸 Yukni topshirganingiz haqida foto surat yuklang! Rasmsiz tasdiqlash mumkin emas.");
    return;
  }
  const btn = el("drvArrivedBtn");
  if (btn) btn.disabled = true;
  try {
    await api(`/api/driver/orders/${encodeURIComponent(oid)}/arrived`, {
      method: "POST",
      body: JSON.stringify({ photo_b64: _drvDeliveryB64 }),
    });
    stopDriverTracking();
    _origCloseModal();
    toast("✅ Yuk topshirildi! Foto va tasdiqlash so'rovi mijozga yuborildi");
    await loadDriverDashboard();
  } catch (e) {
    toast("❌ " + e.message);
    if (btn) btn.disabled = false;
  }
}

async function impersonateStaff(sid) {
  try {
    const res = await api(`/api/staff-accounts/${sid}/impersonate`, { method: "POST", body: "{}" });
    localStorage.setItem("ud_owner_backup", JSON.stringify({ token, adminInfo }));
    token = res.token;
    adminInfo = res.admin;
    curTab = "orders";
    localStorage.setItem("ud_admin_token", token);
    localStorage.setItem("ud_admin_info", JSON.stringify(adminInfo));
    toast(`👁 ${adminInfo.full_name} paneliga o'tildi`);
    enterPanel();
  } catch (e) { toast("❌ " + e.message); }
}

function exitImpersonate() {
  try {
    const bak = JSON.parse(localStorage.getItem("ud_owner_backup") || "null");
    localStorage.removeItem("ud_owner_backup");
    if (bak && bak.token && bak.adminInfo) {
      token = bak.token;
      adminInfo = bak.adminInfo;
      curTab = "depts";
      localStorage.setItem("ud_admin_token", token);
      localStorage.setItem("ud_admin_info", JSON.stringify(adminInfo));
      toast("👑 Bosh Admin paneliga qaytildi");
      enterPanel();
      return;
    }
  } catch (_) {}
  logout();
}

(async function init() {
  try { udApplyTheme(udThemeWanted()); } catch (_) {}
  try { const spent = Date.now() - (window.__udT0 || Date.now()); setTimeout(udSplashEnd, Math.max(2500 - spent, 350)); }
  catch (_) { setTimeout(udSplashEnd, 2500); }
  try {
    if (tg) {
      tg.ready(); tg.expand();
      if (tg.BackButton) tg.BackButton.onClick(() => {
        if (el("modOv") && el("modOv").classList.contains("on")) closeModal();
        else if (curTab === "chats" && activeChatUid > 0) { activeChatUid = 0; loadChats(); }
        else if (curTab !== "stats") goTab("stats");
        else tg.close();
      });
    }
  } catch (e) {}
  if (!tg || !tg.initData) {
    if (token) { enterPanel(); return; }
    renderLogin();
    return;
  }
  const manualOut = localStorage.getItem("ud_manual_logout") === "1";
  try {
    const st = await api("/api/auth/status", { method: "POST", body: JSON.stringify({ initData: tg.initData }) });
    if (st.tg_verified && st.tg_user_id) {
      const lastTg = localStorage.getItem("ud_last_tg_uid") || "";
      if (lastTg && lastTg !== String(st.tg_user_id)) {
        token = ""; adminInfo = null;
        localStorage.removeItem("ud_admin_token");
        localStorage.removeItem("ud_admin_info");
        localStorage.removeItem("ud_manual_logout");
        localStorage.removeItem("ud_owner_backup");
        sessionStorage.removeItem("ud_staff_logout");
      }
      localStorage.setItem("ud_last_tg_uid", String(st.tg_user_id));
    }
    const role = st.role || "owner";
    if (role !== "owner") {
      if (token && adminInfo && adminInfo.role === role) { enterPanel(); return; }
      const staffOut = sessionStorage.getItem("ud_staff_logout") === "1";
      if (!staffOut && st.tg_verified && st.auto_token && st.admin) {
        token = st.auto_token; adminInfo = st.admin;
        localStorage.setItem("ud_admin_token", token);
        localStorage.setItem("ud_admin_info", JSON.stringify(adminInfo));
        enterPanel();
      } else {
        renderLogin("", st.username || "", role);
      }
      return;
    }
    if (token) { enterPanel(); return; }
    if (!manualOut && st.tg_verified && st.auto_token && st.admin) {
      token = st.auto_token; adminInfo = st.admin;
      localStorage.setItem("ud_admin_token", token);
      localStorage.setItem("ud_admin_info", JSON.stringify(adminInfo));
      enterPanel();
    } else if (st.tg_verified && st.needs_setup) renderSetup(false);
    else renderLogin("", manualOut ? "" : (st.username || ""), "owner");
  } catch (e) {
    if (token) { enterPanel(); return; }
    renderLogin();
  }
})();


/* Parol maydonlariga "ko'rsatish" (ko'z) tugmasi: barcha type=password inputlarga avtomatik */
function udEnhancePw(root) {
  (root || document).querySelectorAll('input[type="password"]:not([data-pw])').forEach(inp => {
    inp.setAttribute("data-pw", "1");
    const w = document.createElement("span");
    w.className = "pw-wrap";
    inp.parentNode.insertBefore(w, inp);
    w.appendChild(inp);
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pw-eye";
    b.setAttribute("aria-label", "Parolni ko'rsatish");
    b.setAttribute("title", "Parolni ko'rsatish / yashirish");
    b.innerHTML = udIcoSvg("eye");
    b.addEventListener("click", ev => {
      ev.preventDefault();
      const show = inp.type === "password";
      inp.type = show ? "text" : "password";
      b.innerHTML = udIcoSvg(show ? "eye-off" : "eye");
      b.setAttribute("aria-label", show ? "Parolni yashirish" : "Parolni ko'rsatish");
      try { inp.focus({ preventScroll: true }); } catch (_) {}
    });
    w.appendChild(b);
  });
}
try {
  new MutationObserver(() => udEnhancePw()).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => udEnhancePw()); else udEnhancePw();
} catch (_) {}
