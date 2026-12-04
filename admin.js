"use strict";
const tg = window.Telegram ? window.Telegram.WebApp : null;
const params = new URLSearchParams(location.search);
const API_BASE = (params.get("api") || localStorage.getItem("ud_api_base") || "").replace(/\/+$/, "");
if (params.get("api")) localStorage.setItem("ud_api_base", API_BASE);

let token = localStorage.getItem("ud_admin_token") || "";
let adminInfo = JSON.parse(localStorage.getItem("ud_admin_info") || "null");
let curTab = "stats";
let prodQ = "";
let prodFilter = "all";
let orderFilter = "all";
let cache = { stats: null, products: [], categories: [], orders: [], payments: [], departments: [], drivers: [], stickers: null, news: [], storeSettings: {} };
let pendingImg = null; // { b64, ext }

const el = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmtSum = n => Math.round(n || 0).toLocaleString("ru-RU").replace(/[\s\u00A0,]+/g, " ") + " so'm";

function toast(msg) {
  const t = el("toast");
  t.textContent = msg;
  t.classList.add("on");
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove("on"), 2500);
}

function openModal(html) {
  pendingImg = null;
  el("modBox").innerHTML = html;
  el("modOv").classList.add("on");
}
function closeModal() {
  pendingImg = null;
  el("modOv").classList.remove("on");
  el("modBox").innerHTML = "";
}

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

async function api(path, opts = {}) {
  if (!API_BASE) throw new Error("API manzili topilmadi (/panel orqali oching)");
  const headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
  if (token) headers["Authorization"] = "Bearer " + token;
  const r = await fetch(API_BASE + path, { ...opts, headers });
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
  el("hdrSub").textContent = isReset ? "Parolni tiklash" : "Birinchi kirish";
  el("app").innerHTML = `
    <div class="login-wrap">
      <div class="card login-card">
        <div class="login-ic">${isReset ? "🔑" : "🆕"}</div>
        <h2 style="font-size:18px;margin-bottom:4px">${isReset ? "Yangi login va parol" : "Birinchi kirish"}</h2>
        <p style="font-size:12px;color:var(--fg-m);margin-bottom:16px">${isReset ? "Esdan chiqqan bo'lsa, yangi login va parol o'rnating" : "O'zingizga qulay login va parol o'rnating — keyin shu bilan kirasiz"}</p>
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
  el("setupBtn").disabled = true;
  el("sErr").textContent = "";
  try {
    const res = await api("/api/auth/setup", {
      method: "POST",
      body: JSON.stringify({ username, password, initData: tg ? tg.initData : "" }),
    });
    token = res.token; adminInfo = res.admin;
    localStorage.setItem("ud_admin_token", token);
    localStorage.setItem("ud_admin_info", JSON.stringify(adminInfo));
    toast("✅ Saqlandi!");
    enterPanel();
  } catch (e) { el("sErr").textContent = e.message; }
  finally { if (el("setupBtn")) el("setupBtn").disabled = false; }
}

function renderLogin(err = "", suggestedUser = "") {
  el("bnav").style.display = "none";
  el("logoutBtn").style.display = "none";
  el("hdrSub").textContent = "Admin kirish";
  el("app").innerHTML = `
    <div class="login-wrap">
      <div class="card login-card">
        <div class="login-ic">🔐</div>
        <h2 style="font-size:18px;margin-bottom:4px">Admin Panel</h2>
        <p style="font-size:12px;color:var(--fg-m);margin-bottom:16px">Login va parolingizni kiriting</p>
        <div class="field"><label>Login</label><input id="lUser" value="${esc(suggestedUser)}" autocomplete="username" placeholder="Loginingiz"></div>
        <div class="field"><label>Parol</label><input id="lPass" type="password" autocomplete="current-password" placeholder="••••••••"></div>
        <button class="btn" id="loginBtn" onclick="doLogin()">Kirish</button>
        <button class="btn-sm" style="margin-top:10px;background:transparent;color:var(--gold);width:100%" onclick="renderSetup(true,'${esc(suggestedUser)}')">🔑 Parolni unutdingizmi? Qayta o'rnatish</button>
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
    localStorage.setItem("ud_admin_token", token);
    localStorage.setItem("ud_admin_info", JSON.stringify(adminInfo));
    enterPanel();
  } catch (e) { el("lErr").textContent = e.message; }
  finally { if (el("loginBtn")) el("loginBtn").disabled = false; }
}

function logout() {
  token = ""; adminInfo = null;
  localStorage.removeItem("ud_admin_token");
  localStorage.removeItem("ud_admin_info");
  renderLogin();
}

function enterPanel() {
  el("bnav").style.display = "flex";
  el("logoutBtn").style.display = "block";
  el("hdrSub").textContent = adminInfo ? ("👤 " + adminInfo.username) : "Admin";
  goTab(curTab);
}

async function goTab(tab) {
  curTab = tab;
  document.querySelectorAll(".nb").forEach(b => b.classList.toggle("on", b.dataset.t === tab));
  el("app").innerHTML = `<div class="wrap"><div class="card" style="text-align:center;color:var(--fg-m)">Yuklanmoqda...</div></div>`;
  try {
    if (tab === "stats") await loadStats();
    if (tab === "products") await loadProducts();
    if (tab === "orders") await loadOrders();
    if (tab === "payments") await loadPayments();
    if (tab === "news") await loadNews();
    if (tab === "depts") await loadDepts();
  } catch (e) {
    el("app").innerHTML = `<div class="wrap"><div class="card" style="color:var(--err)">❌ ${esc(e.message)}</div></div>`;
  }
}

/* ─── 1. STATISTIKA ─── */
async function loadStats() {
  const res = await api("/api/stats");
  const s = res.stats; cache.stats = s;
  el("app").innerHTML = `
    <div class="wrap">
      <div class="grid2">
        <div class="kpi"><b>${s.orders_today} / ${s.orders_total}</b><span>📦 Buyurtma (bugun/jami)</span></div>
        <div class="kpi"><b>${s.orders_shipping || 0} / ${s.orders_done}</b><span>🚚 Yo'lda / Yetkazildi</span></div>
        <div class="kpi"><b>${s.yandex_count || 0} / ${s.private_count || 0}</b><span>🚕 Yandex / 🚚 Xususiy</span></div>
        <div class="kpi"><b>${fmtSum(s.sum_uzs)}</b><span>💰 So'm tushum</span></div>
        <div class="kpi"><b>${s.sum_usd} $</b><span>💵 Dollar tushum</span></div>
        <div class="kpi"><b>${s.pay_pending} / ${s.pay_approved}</b><span>💳 Chek (jarayonda/OK)</span></div>
        <div class="kpi"><b>${s.users || 0}</b><span>👥 Bot mijozlari</span></div>
        <div class="kpi"><b>${s.depts} / ${s.staff} / ${s.drivers || 0}</b><span>🏢 Bo'lim / Xodim / Haydovchi</span></div>
      </div>
      <div style="display:flex;gap:8px">
        <button class="btn" onclick="goTab('stats')">🔄 Yangilash</button>
        <button class="btn" style="background:var(--navy);color:#fff" onclick="exportOrdersCsv()">📥 Excel (CSV)</button>
      </div>
    </div>`;
}

async function exportOrdersCsv() {
  try {
    const r = await fetch(API_BASE + "/api/orders/export", { headers: { Authorization: "Bearer " + token } });
    if (!r.ok) throw new Error("Eksport xatosi");
    const blob = await r.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "universal_decor_orders.csv";
    document.body.appendChild(a); a.click(); a.remove();
    toast("📥 CSV fayl yuklandi");
  } catch (e) { toast("❌ " + e.message); }
}

/* ─── 2. MAHSULOTLAR (CRUD + RASM + NARX + BOR/YO'Q) ─── */
async function loadProducts() {
  const res = await api("/api/products");
  cache.categories = res.categories;
  cache.products = res.products;
  renderProducts();
}

function renderProducts() {
  let list = cache.products;
  if (prodFilter === "unpriced") list = list.filter(p => typeof p.price !== "number" && typeof p.usd !== "number");
  else if (prodFilter === "oos") list = list.filter(p => p.stock === false);
  else if (prodFilter !== "all") list = list.filter(p => p.cat === prodFilter);
  if (prodQ) {
    const q = prodQ.toLowerCase();
    list = list.filter(p => p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q));
  }

  const chips = [
    `<button class="chip${prodFilter === "all" ? " on" : ""}" onclick="prodFilter='all';renderProducts()">Barchasi (${cache.products.length})</button>`,
    `<button class="chip${prodFilter === "unpriced" ? " on" : ""}" onclick="prodFilter='unpriced';renderProducts()">Narxsiz</button>`,
    `<button class="chip${prodFilter === "oos" ? " on" : ""}" onclick="prodFilter='oos';renderProducts()">🔴 Tugagan</button>`,
    ...cache.categories.map(c => `<button class="chip${prodFilter === c.id ? " on" : ""}" onclick="prodFilter='${c.id}';renderProducts()">${esc(c.em || "")} ${esc(c.name)}</button>`),
  ].join("");

  const rows = list.slice(0, 80).map(p => {
    const inStock = p.stock !== false;
    const pTxt = typeof p.price === "number" ? fmtSum(p.price) : (typeof p.usd === "number" ? p.usd + " $" : "Kelishiladi");
    return `
      <div class="row">
        <div style="flex:1;min-width:0">
          <div style="font-weight:700;font-size:13px">${inStock ? "🟢" : "🔴"} ${esc(p.name)} ${p.tag ? `<span class="badge b-warn">${esc(p.tag)}</span>` : ""}</div>
          <div style="font-size:11px;color:var(--fg-m)">${esc(p.id)} · <b>${esc(pTxt)}</b> ${p.unit ? "/ " + esc(p.unit) : ""}</div>
        </div>
        <div style="display:flex;gap:5px">
          <button class="btn-sm btn-gold" onclick="openEditProductModal('${esc(p.id)}')">✏️ Tahrir</button>
          <button class="btn-sm ${inStock ? "btn-err" : "btn-ok"}" onclick="toggleStock('${esc(p.id)}',${!inStock})">${inStock ? "Tugadi" : "Bor"}</button>
        </div>
      </div>`;
  }).join("") || `<div style="text-align:center;color:var(--fg-m);padding:16px">Topilmadi</div>`;

  el("app").innerHTML = `
    <div class="wrap">
      <button class="btn" style="margin-bottom:10px" onclick="openNewProductModal()">➕ Yangi mahsulot qo'shish</button>
      <div class="card">
        <input placeholder="🔍 Mahsulot qidirish..." value="${esc(prodQ)}" oninput="prodQ=this.value;renderProducts()" style="margin-bottom:10px">
        <div class="chips">${chips}</div>
        ${rows}
      </div>
    </div>`;
}

function catOptionsHtml(sel) {
  return cache.categories.map(c => `<option value="${esc(c.id)}"${c.id === sel ? " selected" : ""}>${esc(c.em || "")} ${esc(c.name)}</option>`).join("");
}

function openNewProductModal() {
  openModal(`
    <h3 style="font-size:16px;margin-bottom:10px">➕ Yangi mahsulot</h3>
    <div class="field"><label>Kategoriya</label><select id="npCat">${catOptionsHtml("plintus")}</select></div>
    <div class="field"><label>Mahsulot nomi *</label><input id="npName" placeholder="Masalan: Dekor Karniz K-10"></div>
    <div class="grid2" style="margin-bottom:0">
      <div class="field"><label>Kod (ixtiyoriy)</label><input id="npId" placeholder="UD_101"></div>
      <div class="field"><label>Narx (25000, 18$ yoki 0)</label><input id="npPrice" placeholder="25000"></div>
      <div class="field"><label>Birlik</label><input id="npUnit" value="dona" placeholder="metr / dona / kv.m"></div>
      <div class="field"><label>Belgi (ixtiyoriy)</label><input id="npTag" placeholder="NEW / HIT / TOP"></div>
    </div>
    <div class="field"><label>O'lcham / tavsif (har qator: Nomi: Qiymat)</label><textarea id="npSpecs" rows="2" placeholder="Eni: 80 mm&#10;Uzunligi: 2 m"></textarea></div>
    <div class="field"><label>Mahsulot haqida</label><textarea id="npDesc" rows="2" placeholder="Qisqa ma'lumot..."></textarea></div>
    <div class="field"><label>Rasm yuklash (ixtiyoriy)</label><input type="file" accept="image/*" onchange="readCompressedImage(this,'npPrev')"><img id="npPrev" style="display:none;width:90px;height:90px;object-fit:cover;border-radius:10px;margin-top:6px"></div>
    <div style="display:flex;gap:8px;margin-top:10px">
      <button class="btn" id="npSaveBtn" onclick="saveNewProduct()">Saqlash va GitHub'ga yuklash</button>
      <button class="btn-sm btn-err" onclick="closeModal()">Bekor</button>
    </div>
  `);
}

async function saveNewProduct() {
  const name = el("npName").value.trim();
  if (!name) { toast("Mahsulot nomini kiriting"); return; }
  el("npSaveBtn").disabled = true;
  try {
    const body = {
      cat: el("npCat").value,
      name,
      id: el("npId").value.trim(),
      raw_price: el("npPrice").value.trim() || "0",
      unit: el("npUnit").value.trim() || "dona",
      tag: el("npTag").value.trim(),
      specs: el("npSpecs").value.trim(),
      desc: el("npDesc").value.trim(),
      ...(pendingImg ? { img_b64: pendingImg.b64, img_ext: pendingImg.ext } : {}),
    };
    const res = await api("/api/products", { method: "POST", body: JSON.stringify(body) });
    closeModal();
    toast(res.sync_ok ? "✅ Yangi mahsulot GitHub'ga qo'shildi" : "✅ Qo'shildi");
    await loadProducts();
  } catch (e) { toast("❌ " + e.message); if (el("npSaveBtn")) el("npSaveBtn").disabled = false; }
}

function openEditProductModal(pid) {
  const p = cache.products.find(x => x.id === pid);
  if (!p) return;
  const curPrice = typeof p.price === "number" ? String(p.price) : (typeof p.usd === "number" ? (p.usd + "$") : (p.priceText || "0"));
  const specsTxt = (p.specs || []).map(s => s.join(": ")).join("\n");
  openModal(`
    <h3 style="font-size:16px;margin-bottom:10px">✏️ ${esc(p.name)}</h3>
    <div class="field"><label>Kategoriya</label><select id="epCat">${catOptionsHtml(p.cat)}</select></div>
    <div class="field"><label>Nomi</label><input id="epName" value="${esc(p.name)}"></div>
    <div class="grid2" style="margin-bottom:0">
      <div class="field"><label>Narx (25000, 18$ yoki 0)</label><input id="epPrice" value="${esc(curPrice)}"></div>
      <div class="field"><label>Birlik</label><input id="epUnit" value="${esc(p.unit || "")}"></div>
    </div>
    <div class="field"><label>Belgi (HIT, NEW, TOP)</label><input id="epTag" value="${esc(p.tag || "")}"></div>
    <div class="field"><label>O'lchamlar (Nomi: Qiymat)</label><textarea id="epSpecs" rows="2">${esc(specsTxt)}</textarea></div>
    <div class="field"><label>Tavsif</label><textarea id="epDesc" rows="2">${esc(p.desc || "")}</textarea></div>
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
    const body = {
      cat: el("epCat").value,
      name: el("epName").value.trim(),
      raw_price: el("epPrice").value.trim(),
      unit: el("epUnit").value.trim(),
      tag: el("epTag").value.trim(),
      specs: el("epSpecs").value.trim(),
      desc: el("epDesc").value.trim(),
      ...(pendingImg ? { img_b64: pendingImg.b64, img_ext: pendingImg.ext } : {}),
    };
    const res = await api(`/api/products/${encodeURIComponent(pid)}`, { method: "POST", body: JSON.stringify(body) });
    closeModal();
    toast(res.sync_ok ? "✅ Yangilandi va GitHub'ga yuklandi" : "✅ Yangilandi");
    await loadProducts();
  } catch (e) { toast("❌ " + e.message); if (el("epSaveBtn")) el("epSaveBtn").disabled = false; }
}

async function deleteProduct(pid) {
  try {
    await api(`/api/products/${encodeURIComponent(pid)}`, { method: "DELETE" });
    closeModal();
    toast("🗑 Mahsulot o'chirildi");
    await loadProducts();
  } catch (e) { toast("❌ " + e.message); }
}

async function toggleStock(pid, stock) {
  try {
    await api(`/api/products/${encodeURIComponent(pid)}/stock`, { method: "POST", body: JSON.stringify({ stock }) });
    toast(stock ? "🟢 Bor deb belgilandi" : "🔴 Tugagan deb belgilandi");
    await loadProducts();
  } catch (e) { toast("❌ " + e.message); }
}

/* ─── 3. ZAKAZLAR ─── */
async function loadOrders() {
  const [res, dres] = await Promise.all([api("/api/orders"), api("/api/drivers")]);
  cache.orders = res.orders || [];
  cache.drivers = dres.drivers || [];
  renderOrders();
}

function renderOrders() {
  const filters = [["all", "Barchasi"], ["new", "🆕 Yangi"], ["accepted", "✅ Qabul"], ["shipping", "🚚 Yo'lda"], ["done", "🏁 Yetkazildi"], ["cancelled", "❌ Bekor"]];
  const chips = filters.map(([k, l]) => `<button class="chip${orderFilter === k ? " on" : ""}" onclick="orderFilter='${k}';renderOrders()">${l}</button>`).join("");
  const list = orderFilter === "all" ? cache.orders : cache.orders.filter(o => o.status === orderFilter);
  const rows = list.map(o => `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <b>${o.kind === "delivery" || o.kind === "usta" ? "🚚" : "📦"} №${esc(o.order_id)} · ${esc(o.customer_name)}</b>
        <span class="badge b-warn">${esc(o.status)}</span>
      </div>
      <div style="font-size:12px;color:var(--fg-m);margin-bottom:6px">📞 ${esc(o.phone)} · 💰 ${esc(o.total)} · ${esc(o.created_at)}</div>
      ${o.delivery_info ? `<div style="font-size:12px;color:var(--gold);font-weight:600;margin-bottom:8px">${esc(o.delivery_info)}</div>` : ""}
      <div style="display:flex;gap:5px;flex-wrap:wrap">
        <button class="btn-sm btn-ok" onclick="setOrderStatus('${esc(o.order_id)}','accepted')">✅ Qabul</button>
        <button class="btn-sm btn-gold" onclick="dispatchYandex('${esc(o.order_id)}')">🚕 Yandex</button>
        <button class="btn-sm btn-gold" onclick="dispatchPrivate('${esc(o.order_id)}')">🚚 Xususiy</button>
        <button class="btn-sm btn-navy" onclick="setOrderStatus('${esc(o.order_id)}','done')">🏁 Yetkazildi</button>
        <button class="btn-sm btn-navy" onclick="openMsgModal('${esc(o.order_id)}')">💬 Xabar</button>
        <button class="btn-sm btn-err" onclick="setOrderStatus('${esc(o.order_id)}','cancelled')">❌</button>
      </div>
    </div>`).join("") || `<div class="card" style="text-align:center;color:var(--fg-m)">Buyurtmalar yo'q</div>`;
  el("app").innerHTML = `<div class="wrap"><div class="chips">${chips}</div>${rows}</div>`;
}

function openMsgModal(oid) {
  const o = cache.orders.find(x => x.order_id === oid) || {};
  openModal(`
    <h3 style="font-size:16px;margin-bottom:8px">💬 ${esc(o.customer_name || "Mijoz")} (№${esc(oid)})</h3>
    <textarea id="mCustTxt" rows="3" placeholder="Mijozga xabar yozing..."></textarea>
    <div style="display:flex;gap:8px;margin-top:10px">
      <button class="btn" onclick="sendCustMsg('${esc(oid)}')">Yuborish</button>
      <button class="btn-sm btn-err" onclick="closeModal()">Bekor</button>
    </div>
  `);
}
async function sendCustMsg(oid) {
  const text = el("mCustTxt").value.trim();
  if (!text) return;
  try { await api(`/api/orders/${encodeURIComponent(oid)}/message`, { method: "POST", body: JSON.stringify({ text }) }); closeModal(); toast("💬 Xabar yuborildi"); }
  catch (e) { toast("❌ " + e.message); }
}

function dispatchYandex(oid) {
  openModal(`
    <h3 style="font-size:16px;margin-bottom:10px">🚕 Yandex orqali (№${esc(oid)})</h3>
    <div class="field"><label>Mashina markasi va raqami *</label><input id="mYCar" placeholder="Cobalt 01A777AA"></div>
    <div class="field"><label>Yandex kuzatuv silkasi</label><input id="mYLink" placeholder="https://taxi.yandex.uz/..."></div>
    <div style="display:flex;gap:8px"><button class="btn" onclick="saveYandexModal('${esc(oid)}')">Yuborish</button><button class="btn-sm btn-err" onclick="closeModal()">Bekor</button></div>
  `);
}
async function saveYandexModal(oid) {
  const car = el("mYCar").value.trim(), link = el("mYLink").value.trim();
  if (!car) { toast("Mashina raqamini kiriting"); return; }
  try { await api(`/api/orders/${encodeURIComponent(oid)}/delivery`, { method: "POST", body: JSON.stringify({ delivery_type: "yandex", car, link }) }); closeModal(); toast("🚕 Yandex yo'lga chiqdi!"); await loadOrders(); }
  catch (e) { toast("❌ " + e.message); }
}

function dispatchPrivate(oid) {
  const drvs = cache.drivers || [];
  const savedBtns = drvs.map(d => `<button class="btn-sm btn-gold" style="width:100%;margin-bottom:6px;text-align:left" onclick="pickSavedDriver('${esc(oid)}',${d.id})">🚚 ${esc(d.name)} · ${esc(d.phone)} ${d.car ? "(" + esc(d.car) + ")" : ""}</button>`).join("");
  openModal(`
    <h3 style="font-size:16px;margin-bottom:10px">🚚 Xususiy yetkazish (№${esc(oid)})</h3>
    ${savedBtns ? `<div style="margin-bottom:10px">${savedBtns}</div><div style="font-size:11px;color:var(--fg-m);margin-bottom:6px">Yoki qo'lda kiriting:</div>` : ""}
    <div class="field"><label>Haydovchi ismi *</label><input id="mDName" placeholder="Ali"></div>
    <div class="field"><label>Telefon *</label><input id="mDPhone" placeholder="+998901234567"></div>
    <div class="field"><label>Mashina markasi / raqami</label><input id="mDCar" placeholder="Labo 01B123BB"></div>
    <div style="display:flex;gap:8px"><button class="btn" onclick="savePrivateModal('${esc(oid)}')">Yuborish</button><button class="btn-sm btn-err" onclick="closeModal()">Bekor</button></div>
  `);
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

async function setOrderStatus(oid, status) {
  try { await api(`/api/orders/${encodeURIComponent(oid)}/status`, { method: "POST", body: JSON.stringify({ status }) }); toast("✅ Status yangilandi"); await loadOrders(); }
  catch (e) { toast("❌ " + e.message); }
}

/* ─── 4. CHEKLAR ─── */
async function loadPayments() {
  const res = await api("/api/payments");
  const rows = res.payments.map(p => {
    const cls = p.status === "approved" ? "b-ok" : (p.status === "rejected" ? "b-err" : "b-warn");
    const lbl = p.status === "approved" ? "✅ Tasdiqlandi" : (p.status === "rejected" ? "❌ Rad etildi" : "⏳ Jarayonda");
    return `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <b>💳 №${esc(p.pay_id)} ${p.order_id ? "(Zakaz №" + esc(p.order_id) + ")" : ""}</b>
          <span class="badge ${cls}">${lbl}</span>
        </div>
        <div style="font-size:12px;color:var(--fg-m);margin-bottom:8px">👤 ${esc(p.customer_name)} (${esc(p.username)}) · ${esc(p.created_at)}</div>
        ${p.status === "pending" ? `<div style="display:flex;gap:8px"><button class="btn-sm btn-ok" onclick="reviewPay('${esc(p.pay_id)}','approved')">✅ Tasdiqlash</button><button class="btn-sm btn-err" onclick="reviewPay('${esc(p.pay_id)}','rejected')">❌ Rad etish</button></div>` : `<div style="font-size:11px;color:var(--fg-m)">Tekshirdi: ${esc(p.reviewed_by || "—")}</div>`}
      </div>`;
  }).join("") || `<div class="card" style="text-align:center;color:var(--fg-m)">Cheklar yo'q</div>`;
  el("app").innerHTML = `<div class="wrap">${rows}</div>`;
}
async function reviewPay(payId, decision) {
  try { await api(`/api/payments/${encodeURIComponent(payId)}/review`, { method: "POST", body: JSON.stringify({ decision }) }); toast(decision === "approved" ? "✅ Chek tasdiqlandi" : "❌ Rad etildi"); await loadPayments(); }
  catch (e) { toast("❌ " + e.message); }
}

/* ─── 5. YANGILIKLAR VA AKSIYA ─── */
async function loadNews() {
  const res = await api("/api/news");
  const items = (res.news || []).map(n => `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
        <b>✨ ${esc(n.title)}</b>
        <button class="btn-sm btn-err" onclick="delNews(${n.id})">🗑</button>
      </div>
      <div style="font-size:13px;margin-bottom:6px">${esc(n.body)}</div>
      <div style="font-size:11px;color:var(--fg-m)">📅 ${esc(n.created_at)} · 📢 Yuborildi: ${n.sent_count || 0} ta mijozga</div>
    </div>`).join("") || `<div class="card" style="text-align:center;color:var(--fg-m)">Hozircha yangiliklar yo'q</div>`;

  el("app").innerHTML = `
    <div class="wrap">
      <div class="card">
        <b style="display:block;margin-bottom:8px">📰 Yangilik yoki Aksiya joylash</b>
        <div class="field"><label>Sarlavha *</label><input id="nwTitle" placeholder="Masalan: 3D Panellarga 15% chegirma!"></div>
        <div class="field"><label>Matn *</label><textarea id="nwBody" rows="3" placeholder="Batafsil ma'lumot..."></textarea></div>
        <label class="chk"><input type="checkbox" id="nwActive" checked> Do'kon bosh sahifasida ko'rinsin</label>
        <label class="chk"><input type="checkbox" id="nwBroadcast"> Barcha bot mijozlariga Telegram'da yuborish</label>
        <button class="btn" id="nwBtn" onclick="publishNews()">📢 Joylash</button>
      </div>
      ${items}
    </div>`;
}

async function publishNews() {
  const title = el("nwTitle").value.trim(), body = el("nwBody").value.trim();
  if (!title || !body) { toast("Sarlavha va matnni kiriting"); return; }
  el("nwBtn").disabled = true;
  try {
    const res = await api("/api/news", {
      method: "POST",
      body: JSON.stringify({ title, body, active: el("nwActive").checked, broadcast: el("nwBroadcast").checked }),
    });
    toast(res.sent_count ? `📢 Joylandi (${res.sent_count} mijozga ketdi)` : "✅ Do'konga joylandi!");
    await loadNews();
  } catch (e) { toast("❌ " + e.message); if (el("nwBtn")) el("nwBtn").disabled = false; }
}

async function delNews(id) {
  try { await api(`/api/news/${id}`, { method: "DELETE" }); toast("🗑 O'chirildi"); await loadNews(); }
  catch (e) { toast("❌ " + e.message); }
}

/* ─── 6. SOZLAMALAR (STIKERLAR, DO'KON, HAYDOVCHI, BO'LIM, MAVZU, PAROL) ─── */
const STICKER_EVENT_LABELS = {
  welcome: "👋 Salomlashish (/start)",
  new_order: "🆕 Yangi zakaz",
  accepted: "✅ Qabul qilindi",
  delivery_yandex: "🚕 Yandex ketdi",
  delivery_private: "🚚 Xususiy dostavka",
  done: "🏁 Yetkazildi (guruh)",
  thanks: "🙏 Rahmat! (mijozga)",
  pay_pending: "🧾 Chek tushdi",
  pay_approved: "💳 To'lov tasdiqlandi",
  cancelled: "❌ Bekor qilindi",
};

async function loadDepts() {
  const [res, tres, dres, sres, stRes] = await Promise.all([
    api("/api/departments"), api("/api/topics"), api("/api/drivers"), api("/api/stickers"), api("/api/store-settings"),
  ]);
  const tp = tres.topics || {};
  const drivers = dres.drivers || [];
  const stk = sres || {};
  const ss = (stRes && stRes.settings) || {};

  const stickerOpts = fid => `<option value="">— O'chirilgan —</option>` + (stk.stickers || []).map(s =>
    `<option value="${esc(s.file_id)}"${s.file_id === fid ? " selected" : ""}>#${s.slot_idx + 1} ${esc(s.emoji)}</option>`
  ).join("");

  const stkRows = (stk.stickers || []).length ? Object.entries(STICKER_EVENT_LABELS).map(([k, lbl]) => {
    const cur = (stk.events && stk.events[k] && stk.events[k].file_id) || "";
    return `<div class="row"><span style="font-size:12px">${lbl}</span><select style="width:130px;padding:6px" onchange="mapSticker('${k}',this)">${stickerOpts(cur)}</select></div>`;
  }).join("") : `<div style="font-size:12px;color:var(--fg-m);margin-bottom:8px">Hali stiker paketi ulanmagan. Pastga havola yozing yoki <b>botga 1 ta stikeringizni yuboring!</b></div>`;

  const drvHtml = drivers.map(d => `
    <div class="row">
      <div style="font-size:12px"><b>🚚 ${esc(d.name)}</b> · ${esc(d.phone)} ${d.car ? "· " + esc(d.car) : ""} ${d.tg_user_id ? "· ID:" + d.tg_user_id : ""}</div>
      <button class="btn-sm btn-err" onclick="delDriver(${d.id})">✖️</button>
    </div>`).join("") || `<div style="font-size:12px;color:var(--fg-m);margin-bottom:8px">Yetkazib beruvchi qo'shilmagan</div>`;

  const depts = res.departments.map(d => `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <b>🏢 ${esc(d.name)} (${d.members.length})</b>
        <button class="btn-sm btn-err" onclick="delDept(${d.id})">🗑</button>
      </div>
      ${d.members.map(m => `<div class="row"><span style="font-size:13px">${esc(m.username || m.full_name || m.user_id)}</span><button class="btn-sm btn-err" onclick="delStaff(${m.id})">✖️</button></div>`).join("") || `<div style="font-size:12px;color:var(--fg-m);margin-bottom:8px">Xodim yo'q</div>`}
      <div style="display:flex;gap:6px;margin-top:8px"><input id="st_${d.id}" placeholder="@username yoki ID"><button class="btn-sm btn-navy" onclick="addStaff(${d.id})">➕ Biriktirish</button></div>
    </div>`).join("");

  el("app").innerHTML = `
    <div class="wrap">
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <b>🎨 Brend Stikerlari (${esc(stk.set_name || "ulanmagan")})</b>
          <button class="btn-sm ${stk.enabled ? "btn-ok" : "btn-err"}" onclick="toggleStickers(${!stk.enabled})">${stk.enabled ? "🟢 Yoqilgan" : "🔴 O'chirilgan"}</button>
        </div>
        <div style="display:flex;gap:6px;margin-bottom:8px">
          <input id="stkSetIn" value="${esc(stk.set_name || "")}" placeholder="t.me/addstickers/... yoki nomi">
          <button class="btn-sm btn-gold" onclick="loadStickerPack()">🔄 Yuklash</button>
        </div>
        ${stkRows}
      </div>

      <div class="card">
        <b style="display:block;margin-bottom:8px">🏪 Umumiy do'kon sozlamalari</b>
        <div class="grid2" style="margin-bottom:6px">
          <div class="field"><label>Telefon</label><input id="ssPhone" value="${esc(ss.phone || "+998 94 400 44 34")}"></div>
          <div class="field"><label>Menejer Telegram</label><input id="ssPayTg" value="${esc(ss.payTg || "@qwerty_00728")}"></div>
          <div class="field"><label>Ish vaqti</label><input id="ssHours" value="${esc(ss.hours || "Har kuni 9:00 – 19:00")}"></div>
          <div class="field"><label>Manzil</label><input id="ssAddr" value="${esc(ss.addr || "Intilish 19, Qibray tumani")}"></div>
          <div class="field"><label>Telegram kanal</label><input id="ssChan" value="${esc(ss.channelName || "@Universaldecoruzb")}"></div>
          <div class="field"><label>Instagram</label><input id="ssIg" value="${esc(ss.igName || "universaldecor.uz")}"></div>
        </div>
        <div class="field"><label>Bosh sahifa sarlavha</label><input id="ssHeroH" value="${esc(ss.heroH || "")}" placeholder="Interyeringizga nafislik"></div>
        <button class="btn" onclick="saveStoreSettings()">Sozlamalarni GitHub'ga saqlash</button>
      </div>

      <div class="card">
        <b style="display:block;margin-bottom:8px">🚛 Yetkazib beruvchilar (Xususiy haydovchilar)</b>
        ${drvHtml}
        <div class="grid2" style="margin-top:8px;margin-bottom:8px">
          <input id="drvName" placeholder="Haydovchi ismi">
          <input id="drvPhone" placeholder="Telefon (+998...)">
          <input id="drvCar" placeholder="Mashina va raqami">
          <input id="drvTg" placeholder="Telegram ID (ixtiyoriy)">
        </div>
        <button class="btn" onclick="addDriver()">➕ Haydovchi qo'shish</button>
      </div>

      <div class="card">
        <b style="display:block;margin-bottom:8px">➕ Yangi bo'lim yaratish</b>
        <div style="display:flex;gap:8px"><input id="newDeptName" placeholder="Masalan: Sotuvchilar"><button class="btn-sm btn-gold" onclick="addDept()">Yaratish</button></div>
      </div>
      ${depts}

      <div class="card">
        <b style="display:block;margin-bottom:6px">🧵 Guruh mavzulari (Topic ID)</b>
        <div class="grid2" style="margin-bottom:8px">
          <div><label style="font-size:11px;color:var(--fg-m)">Buyurtmalar ID</label><input id="tpOrder" value="${esc(tp.topic_order)}" placeholder="278"></div>
          <div><label style="font-size:11px;color:var(--fg-m)">Dostavka ID</label><input id="tpUsta" value="${esc(tp.topic_usta)}" placeholder="304"></div>
          <div><label style="font-size:11px;color:var(--fg-m)">Cheklar ID</label><input id="tpPay" value="${esc(tp.topic_pay)}" placeholder="278"></div>
          <div><label style="font-size:11px;color:var(--fg-m)">Hammasi ID</label><input id="tpAll" value="${esc(tp.topic_all)}" placeholder=""></div>
        </div>
        <button class="btn" onclick="saveTopics()">Mavzularni saqlash</button>
      </div>

      <div class="card">
        <b style="display:block;margin-bottom:8px">🔑 Parolni o'zgartirish</b>
        <input id="oldPwd" type="password" placeholder="Eski parol" style="margin-bottom:8px">
        <input id="newPwd" type="password" placeholder="Yangi parol (kamida 4 belgi)" style="margin-bottom:8px">
        <button class="btn" onclick="changePwd()">Parolni saqlash</button>
      </div>
    </div>`;
}

async function loadStickerPack() {
  const set_name = el("stkSetIn").value.trim();
  if (!set_name) { toast("Stiker paketi nomi yoki linkini kiriting"); return; }
  try { const res = await api("/api/stickers/load", { method: "POST", body: JSON.stringify({ set_name }) }); toast(`✅ ${res.count} ta stiker ulandi!`); await loadDepts(); }
  catch (e) { toast("❌ " + e.message); }
}
async function mapSticker(ev, sel) {
  const file_id = sel.value, label = sel.options[sel.selectedIndex].text;
  try { await api("/api/stickers/map", { method: "POST", body: JSON.stringify({ event_key: ev, file_id, label }) }); toast("✅ Stiker biriktirildi"); }
  catch (e) { toast("❌ " + e.message); }
}
async function toggleStickers(enabled) {
  try { await api("/api/stickers/toggle", { method: "POST", body: JSON.stringify({ enabled }) }); toast(enabled ? "🟢 Stikerlar yoqildi" : "🔴 O'chirildi"); await loadDepts(); }
  catch (e) { toast("❌ " + e.message); }
}
async function saveStoreSettings() {
  const ch = el("ssChan").value.trim(), ig = el("ssIg").value.trim();
  const body = {
    phone: el("ssPhone").value.trim(),
    payTg: el("ssPayTg").value.trim(),
    hours: el("ssHours").value.trim(),
    addr: el("ssAddr").value.trim(),
    channelName: ch,
    channelUrl: ch ? ("https://t.me/" + ch.replace("@", "")) : "",
    igName: ig,
    igUrl: ig ? ("https://instagram.com/" + ig.replace("@", "")) : "",
    heroH: el("ssHeroH").value.trim(),
  };
  try { const res = await api("/api/store-settings", { method: "POST", body: JSON.stringify(body) }); toast(res.sync_ok ? "✅ Do'kon sozlamalari saqlandi!" : "✅ Serverda saqlandi"); }
  catch (e) { toast("❌ " + e.message); }
}

async function saveTopics() {
  try { await api("/api/topics", { method: "POST", body: JSON.stringify({ topic_order: el("tpOrder").value.trim(), topic_usta: el("tpUsta").value.trim(), topic_pay: el("tpPay").value.trim(), topic_all: el("tpAll").value.trim() }) }); toast("✅ Mavzular saqlandi"); }
  catch (e) { toast("❌ " + e.message); }
}
async function addDriver() {
  const name = el("drvName").value.trim(), phone = el("drvPhone").value.trim(), car = el("drvCar").value.trim(), tg_user_id = el("drvTg").value.trim();
  if (!name || !phone) { toast("Ism va telefon kiriting"); return; }
  try { await api("/api/drivers", { method: "POST", body: JSON.stringify({ name, phone, car, tg_user_id }) }); toast("✅ Haydovchi qo'shildi"); await loadDepts(); }
  catch (e) { toast("❌ " + e.message); }
}
async function delDriver(id) {
  try { await api(`/api/drivers/${id}`, { method: "DELETE" }); toast("✖️ O'chirildi"); await loadDepts(); } catch (e) { toast("❌ " + e.message); }
}
async function addDept() {
  const name = el("newDeptName").value.trim(); if (!name) return;
  try { await api("/api/departments", { method: "POST", body: JSON.stringify({ name }) }); toast("✅ Bo'lim yaratildi"); await loadDepts(); } catch (e) { toast("❌ " + e.message); }
}
async function delDept(id) {
  try { await api(`/api/departments/${id}`, { method: "DELETE" }); toast("🗑 O'chirildi"); await loadDepts(); } catch (e) { toast("❌ " + e.message); }
}
async function addStaff(deptId) {
  const v = el("st_" + deptId).value.trim(); if (!v) return;
  const body = v.startsWith("@") || isNaN(Number(v)) ? { username: v } : { user_id: v };
  try { await api(`/api/departments/${deptId}/staff`, { method: "POST", body: JSON.stringify(body) }); toast("✅ Biriktirildi"); await loadDepts(); } catch (e) { toast("❌ " + e.message); }
}
async function delStaff(id) {
  try { await api(`/api/staff/${id}`, { method: "DELETE" }); toast("✖️ Olib tashlandi"); await loadDepts(); } catch (e) { toast("❌ " + e.message); }
}
async function changePwd() {
  const old_password = el("oldPwd").value, new_password = el("newPwd").value;
  try { await api("/api/password", { method: "POST", body: JSON.stringify({ old_password, new_password }) }); toast("✅ Parol yangilandi"); el("oldPwd").value = ""; el("newPwd").value = ""; }
  catch (e) { toast("❌ " + e.message); }
}

(async function init() {
  try {
    if (tg) { tg.ready(); tg.expand(); if (tg.colorScheme === "dark") document.documentElement.classList.add("dark"); }
  } catch (e) {}
  if (token) { enterPanel(); return; }
  try {
    const st = await api("/api/auth/status", { method: "POST", body: JSON.stringify({ initData: tg ? tg.initData : "" }) });
    if (st.tg_verified && st.needs_setup) renderSetup(false);
    else renderLogin("", st.username || "");
  } catch (e) { renderLogin(); }
})();
