/* ═══ Universal Decor Mini App v3 — logic + animations ═══ */
"use strict";

const tg = window.Telegram ? window.Telegram.WebApp : null;
const IMG_V = "?v=17";
let STORE_API_URL = (new URLSearchParams(location.search).get("api") || "").replace(/\/+$/, "");
let STORE_NEWS = [];
let STORE_REVIEWS = [];
let USD_RATE = 0;
let ACTIVE_PROMOS = [];
let appliedPromo = null;

/* ---------- state ---------- */
const store = {
  get(k, d){ try { return JSON.parse(localStorage.getItem("ud_"+k)) ?? d; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem("ud_"+k, JSON.stringify(v)); } catch(e){} },
};
let cart = store.get("cart", {});
let favs = store.get("favs", []);
let orders = store.get("orders", []);
let lang = store.get("lang", "uz");
let theme = store.get("theme", null);
let curTab = "home";
let catView = null;
let pricedOnly = false;
let favFilter = false;
let profileSub = null;
let sheetProduct = null;
let lastOrderText = "";

const ICO = {
  moon: `<path d="M12 3a9 9 0 109 9c0-.46-.04-.92-.1-1.36a5.39 5.39 0 01-7.54-7.54c-.44-.06-.9-.1-1.36-.1z" fill="currentColor"/>`,
  sun: `<circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="2"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
};

/* ---------- i18n ---------- */
const T = {
  uz:{
    navHome:"Asosiy", navCatalog:"Katalog", navCalc:"Kalkulyator", navCart:"Savat", navProfile:"Profil",
    mUsta:"Yetkazib berish", mPay:"Chek yuklash", mChannel:"Telegram kanal", mIg:"Instagram",
    mShare:"Do'konni ulashish", mCall:"Qo'ng'iroq qilish", mMap:"Manzil (xarita)", mAbout:"Biz haqimizda",
    ustaTitle:"Yetkazib berish", ustaSub:"Yandex yoki xususiy transport orqali manzilingizga yetkazib beramiz.",
    ustaBtn:"🚚 Yetkazib berish", ustaCardSub:"Telefon va manzil qoldiring — tezda yetkazamiz",
    ustaOk:"✅ Yetkazib berish so'rovingiz yuborildi!",
    outOfStock:"Tugagan", unavailable:"Vaqtincha yo'q",
    payInfo:"To'lov uchun: +998 94 400 44 34 · @qwerty_00728 bilan bog'laning",
    payUploadBtn:"💳 To'lov chekini yuklash", payCardSub:"Chek yuboring — tasdiqlanguncha jarayonda bo'ladi",
    channelTitle:"Telegram kanal", igTitle:"Instagram",
    heroEye:"✨ Premium dekor materiallari", heroH:"Interyeringizga nafislik",
    heroSub:"Shift karnizlari, moldinglar, dekor panellar va fasad — bir joyda.",
    heroBtn:"Katalogni ochish", cats:"Kategoriyalar", all:"Barchasi",
    popular:"Mashhur panellar", advFree:"O'zbekiston bo'ylab", advUz:"Barcha davlatlarga", advQual:"Sifat kafolati", advConsult:"Bepul maslahat",
    search:"Mahsulot qidirish...", pricedBtn:"Narxlilar", notfound:"Hech narsa topilmadi", notfoundS:"Boshqa so'z bilan qidirib ko'ring",
    add:"Savatga", inCart:"Savatda", ask:"Narxni so'rash", priceAsk:"Narx kelishiladi",
    cartEmpty:"Savat bo'sh", cartEmptyS:"Katalogdan mahsulot tanlang", toCatalog:"Katalogga o'tish",
    subtotal:"Mahsulotlar", askItems:"Narxi kelishiladi", total:"Jami", checkout:"Buyurtma berish",
    cartNote:"Narxi ko'rsatilmagan mahsulotlar uchun operator aniq narxni aytadi.",
    calcH:"Hisob-kitob kalkulyatori", calcSub:"Xonangiz uchun qancha material kerakligini bir zumda hisoblang.",
    calcPlintusT:"📏 Shift karnizi / Molding", calcPlintusS:"Xona perimetri bo'yicha kerakli uzunlik",
    roomL:"Xona uzunligi (m)", roomW:"Xona eni (m)", profLen:"Profil uzunligi (m)", reserve:"Zaxira (%)",
    calcBtn:"Hisoblash", calcResUnit:"dona profil", calcPerim:"Perimetr", calcPanelT:"🧩 Dekor panel",
    calcPanelS:"Devor yuzasi bo'yicha panellar soni", wallW:"Devor eni (m)", wallH:"Devor balandligi (m)",
    panelUnit:"dona panel (0.6×1.2 m)", calcHint:"Natija taxminiy. Aniq hisob uchun operatorga murojaat qiling.",
    calcNeedInputs:"Uzunlik va eni qiymatlarini kiriting",
    calcGoPlintus:"Shift karnizlarini ko'rish →", calcGoPanel:"Dekor panellarni ko'rish →",
    profile:"Profil", guest:"Mehmon", client:"Universal Decor mijozi",
    stOrders:"Buyurtmalar", stFavs:"Sevimli", stCart:"Savatda",
    myOrders:"Buyurtmalarim", myFavs:"Sevimlilar", contact:"Aloqa", delivery:"Yetkazib berish va to'lov",
    about:"Biz haqimizda", hours:"Ish vaqti", hoursV:"Har kuni 9:00 – 19:00",
    addr:"Manzil", phone:"Telefon", viewMap:"Xaritada ko'rish",
    coH:"Buyurtmani rasmiylashtirish", coName:"Ismingiz", coPhone:"Telefon raqamingiz",
    coAddr:"Yetkazib berish manzili", coComment:"Izoh (ixtiyoriy)", coSubmit:"Buyurtmani yuborish",
    coItems:"Buyurtma tarkibi", back:"Orqaga",
    orderOk:"Buyurtmangiz tasdiqlandi! ✓", orderOkS:"Tez orada sizga operatorlarimiz bog'lanishadi.",
    orderChatH:"Buyurtmani Telegram'da tasdiqlang",
    orderChatS:"Pastdagi tugmani bosib tayyor buyurtma xabarini bot chatiga yuboring — darhol operatorlarga tushadi.",
    orderSendChat:"📩 Bot chatiga yuborish", orderCopy:"📋 Matnni nusxalash", copied:"✓ Nusxalandi",
    needName:"⚠️ Ismingizni kiriting", needPhone:"⚠️ Telefon raqamingizni kiriting",
    added:"✓ Savatga qo'shildi", favOn:"❤️ Sevimlilarga qo'shildi", favOff:"Sevimlilardan olindi",
    favEmpty:"Sevimlilar bo'sh", favEmptyS:"Yoqqan mahsulotlarni ❤️ bilan belgilang",
    ordEmpty:"Buyurtmalar yo'q", ordEmptyS:"Birinchi buyurtmangizni bering",
    pcs:"dona", share:"Ulashish", descLabel:"Mahsulot haqida",
    callTitle:"Operator bilan aloqa", callDial:"📞 Qo'ng'iroq qilish", callCopy:"📋 Raqamni nusxalash", close:"Yopish",
    toCart:"Savat →",
    units:{metr:"metr",dona:"dona","kv.m":"kv.m","qop":"qop","dona (0.60 kv)":"dona"},
  },
  ru:{
    navHome:"Главная", navCatalog:"Каталог", navCalc:"Калькулятор", navCart:"Корзина", navProfile:"Профиль",
    mUsta:"Доставка", mPay:"Загрузить чек", mChannel:"Telegram канал", mIg:"Instagram",
    mShare:"Поделиться магазином", mCall:"Позвонить", mMap:"Адрес (карта)", mAbout:"О нас",
    ustaTitle:"Заказать доставку", ustaSub:"Доставим через Яндекс или собственный транспорт.",
    ustaBtn:"🚚 Заказать доставку", ustaCardSub:"Оставьте телефон и адрес — мы доставим заказ",
    ustaOk:"✅ Заявка на доставку отправлена!",
    outOfStock:"Нет в наличии", unavailable:"Нет в наличии",
    payInfo:"Для оплаты свяжитесь: +998 94 400 44 34 · @qwerty_00728",
    payUploadBtn:"💳 Загрузить чек оплаты", payCardSub:"Отправьте чек — статус обновится после проверки",
    channelTitle:"Telegram канал", igTitle:"Instagram",
    heroEye:"✨ Премиум декор материалы", heroH:"Элегантность\nвашему интерьеру",
    heroSub:"Потолочные плинтусы, молдинги, декор-панели и фасад — в одном месте.",
    heroBtn:"Открыть каталог", cats:"Категории", all:"Все",
    popular:"Популярные панели", advFree:"Доставка по стране", advUz:"Во все страны", advQual:"Гарантия качества", advConsult:"Бесплатный расчёт",
    search:"Поиск товара...", pricedBtn:"С ценой", notfound:"Ничего не найдено", notfoundS:"Попробуйте другой запрос",
    add:"В корзину", inCart:"В корзине", ask:"Узнать цену", priceAsk:"Цена по запросу",
    cartEmpty:"Корзина пуста", cartEmptyS:"Выберите товары из каталога", toCatalog:"В каталог",
    subtotal:"Товары", askItems:"По запросу", total:"Итого", checkout:"Оформить заказ",
    cartNote:"По товарам без цены оператор сообщит точную стоимость.",
    calcH:"Калькулятор расчёта", calcSub:"Мгновенно рассчитайте, сколько материала нужно для комнаты.",
    calcPlintusT:"📏 Плинтус / Молдинг", calcPlintusS:"Нужная длина по периметру комнаты",
    roomL:"Длина комнаты (м)", roomW:"Ширина комнаты (м)", profLen:"Длина профиля (м)", reserve:"Запас (%)",
    calcBtn:"Рассчитать", calcResUnit:"шт профиля", calcPerim:"Периметр", calcPanelT:"🧩 Декор-панель",
    calcPanelS:"Количество панелей по площади стены", wallW:"Ширина стены (м)", wallH:"Высота стены (м)",
    panelUnit:"шт панели (0.6×1.2 м)", calcHint:"Результат примерный. Для точного расчёта обратитесь к оператору.",
    calcNeedInputs:"Введите размеры длины и ширины",
    calcGoPlintus:"Смотреть плинтусы →", calcGoPanel:"Смотреть панели →",
    profile:"Профиль", guest:"Гость", client:"Клиент Universal Decor",
    stOrders:"Заказы", stFavs:"Избранное", stCart:"В корзине",
    myOrders:"Мои заказы", myFavs:"Избранное", contact:"Контакты", delivery:"Доставка и оплата",
    about:"О нас", hours:"Время работы", hoursV:"Ежедневно 9:00 – 19:00",
    addr:"Адрес", phone:"Телефон", viewMap:"На карте",
    coH:"Оформление заказа", coName:"Ваше имя", coPhone:"Номер телефона",
    coAddr:"Адрес доставки", coComment:"Комментарий (необязательно)", coSubmit:"Отправить заказ",
    coItems:"Состав заказа", back:"Назад",
    orderOk:"Ваш заказ подтверждён! ✓", orderOkS:"В ближайшее время с вами свяжутся наши операторы.",
    orderChatH:"Подтвердите заказ в чате бота",
    orderChatS:"Нажмите кнопку ниже, чтобы отправить готовый заказ в чат бота — он сразу поступит операторам.",
    orderSendChat:"📩 Отправить в чат бота", orderCopy:"📋 Скопировать текст", copied:"✓ Скопировано",
    needName:"⚠️ Введите имя", needPhone:"⚠️ Введите номер телефона",
    added:"✓ Добавлено в корзину", favOn:"❤️ Добавлено в избранное", favOff:"Убрано из избранного",
    favEmpty:"Избранное пусто", favEmptyS:"Отмечайте товары через ❤️",
    ordEmpty:"Заказов нет", ordEmptyS:"Сделайте первый заказ",
    pcs:"шт", share:"Поделиться", descLabel:"О товаре",
    callTitle:"Связаться с оператором", callDial:"📞 Позвонить", callCopy:"📋 Скопировать номер", close:"Закрыть",
    toCart:"Корзина →",
    units:{metr:"метр",dona:"шт","kv.m":"кв.м","qop":"мешок","dona (0.60 kv)":"шт"},
  }
};
const t = k => (T[lang][k] ?? k);

/* ---------- mahsulot tavsiflari (kategoriya bo'yicha) ---------- */
const CAT_DESC = {
  plintus:{uz:"Shift va devor burchagini chiroyli bezaydigan karniz. Yengil, pishiq, oson o'rnatiladi va ustidan bo'yash mumkin. Xona interyeriga tugallangan, nafis ko'rinish beradi.",
           ru:"Потолочный плинтус для элегантного оформления угла стены и потолка. Лёгкий, прочный, легко монтируется и красится. Придаёт интерьеру завершённый вид."},
  molding:{uz:"Devor va shiftni bezash uchun nozik molding. Ramka, panno va dekorativ chiziqlar hosil qilishda ishlatiladi. Yengil va oson o'rnatiladi.",
           ru:"Тонкий молдинг для декора стен и потолка. Используется для рамок, панно и декоративных линий. Лёгкий и простой в монтаже."},
  fasad:{uz:"Bino tashqi devori uchun dekorativ fasad elementlari. Penoplast asosida, ustiga maxsus qoplama beriladi — namga va ob-havoga chidamli.",
         ru:"Декоративные фасадные элементы для внешних стен здания. На основе пенопласта со специальным покрытием — устойчивы к влаге и погоде."},
  duro:{uz:"Yuqori zichlikdagi dyuropolimer profil. Oddiy penoplastdan mustahkamroq, namga chidamli, zarba va deformatsiyaga bardoshli. Uzoq muddatli.",
        ru:"Профиль из дюрополимера высокой плотности. Прочнее обычного пенопласта, влагостойкий, устойчив к ударам и деформации. Долговечный."},
  panel:{uz:"Zamonaviy 3D devor paneli. Interyerga hajm, tekstura va nafislik beradi. Tez o'rnatiladi, ustidan istalgan rangga bo'yash mumkin.",
         ru:"Современная 3D стеновая панель. Придаёт интерьеру объём, текстуру и изысканность. Быстрый монтаж, можно красить в любой цвет."},
  penoplast:{uz:"Issiqlik va tovush izolyatsiyasi uchun penoplast blok. Zichligi (plotnost) bo'yicha tanlanadi — qancha yuqori bo'lsa, shuncha mustahkam.",
             ru:"Пенопластовый блок для тепло- и шумоизоляции. Выбирается по плотности — чем выше, тем прочнее."},
  polistirol:{uz:"Yengil, suv shimmaydigan va olovdan qo'rqmaydigan qurilish bloki. Loy g'ishtdan ancha yengil, issiq va sovuqni yaxshi ushlab turadi.",
              ru:"Лёгкий строительный блок, не впитывает воду и не боится огня. Значительно легче глиняного, хорошо держит тепло и холод."},
  polibeton:{uz:"Yengil polistirol beton. Issiq va sovuqdan himoya qiladi, zax o'tkazmaydi, loy lombozdan 3–4 barobar yengil.",
             ru:"Лёгкий полистиролбетон. Защищает от тепла и холода, не пропускает влагу, в 3–4 раза легче глиняного раствора."},
  podlojka:{uz:"Pol qoplamasi tagiga yoziladigan taglik (garmoshka). Issiqlik va tovush izolyatsiyasini oshiradi, polni tekislaydi.",
            ru:"Подложка-гармошка под напольное покрытие. Улучшает тепло- и звукоизоляцию, выравнивает пол."},
  penoshit:{uz:"Devor va shift uchun yengil penoshit qoplama. Oson kesiladi va o'rnatiladi, qo'shimcha izolyatsiya beradi.",
            ru:"Лёгкое покрытие пеношит для стен и потолка. Легко режется и монтируется, даёт дополнительную изоляцию."},
};
const prodDesc = p => (p.desc ? p.desc : (CAT_DESC[p.cat] ? CAT_DESC[p.cat][lang] : ""));

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const el = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmtSum = n => Math.round(n).toLocaleString("ru-RU").replace(/[\s\u00A0,]+/g, " ") + " so'm";
const fmtUsd = n => (Number.isInteger(n) ? n : Number(n.toFixed(2))) + " $";
const catName = c => lang === "ru" ? c.ru : c.name;
const catEm = c => c.em || "✨";
const catOf = id => CATEGORIES.find(c => c.id === id);
const prod = id => PRODUCTS.find(p => p.id === id);
const imgUrl = u => u ? (u.includes("?") ? u : u + IMG_V) : "";
const cartCount = () => Object.values(cart).reduce((a, b) => a + b, 0);
function haptic(type){ try{ if(type==="sel") tg.HapticFeedback.selectionChanged(); else tg.HapticFeedback.impactOccurred(type||"light"); }catch(e){} }
function hapticN(tp){ try{ tg.HapticFeedback.notificationOccurred(tp); }catch(e){} }

function syncBackButton(){
  try{
    if(!tg || !tg.BackButton) return;
    const sheetOpen = el("sheet").classList.contains("on");
    const activePage = document.querySelector(".page.active")?.id;
    if(sheetOpen || profileSub || activePage !== "p-home") tg.BackButton.show();
    else tg.BackButton.hide();
  }catch(e){}
}

function applyLangChrome(){
  document.documentElement.lang = lang;
  el("langBtn").textContent = lang.toUpperCase();
  document.querySelectorAll("[data-i18n]").forEach(node => {
    const k = node.getAttribute("data-i18n");
    if(T[lang][k]) node.textContent = T[lang][k];
  });
  el("callTitle").textContent = t("callTitle");
  el("callNum").textContent = CONTACT.phone;
  el("callDialBtn").textContent = t("callDial");
  el("callDialBtn").href = "tel:" + CONTACT.phone.replace(/\s/g, "");
  el("callCopyBtn").textContent = t("callCopy");
  el("callCloseBtn").textContent = t("close");
  updateFloatCart();
}

function enableHScroll(node){
  if(!node || node._hs) return;
  node._hs = true;
  node.addEventListener("wheel", e => {
    if(Math.abs(e.deltaY) > Math.abs(e.deltaX)){ node.scrollLeft += e.deltaY; e.preventDefault(); }
  }, {passive:false});
  let down = false, sx = 0, sl = 0, dragged = false;
  node.addEventListener("mousedown", e => { down=true; dragged=false; sx=e.pageX; sl=node.scrollLeft; });
  window.addEventListener("mouseup", () => { down=false; });
  node.addEventListener("mousemove", e => {
    if(!down) return;
    const dx = e.pageX - sx;
    if(Math.abs(dx) > 4) dragged = true;
    node.scrollLeft = sl - dx;
  });
  node.addEventListener("click", e => { if(dragged){ e.stopPropagation(); e.preventDefault(); dragged=false; } }, true);
}

const PH = `<div class="pc-ph"><svg viewBox="0 0 80 80" fill="none"><rect x="14" y="20" width="52" height="12" rx="2" stroke="#C6A36A" stroke-width="2.2"/><rect x="14" y="36" width="52" height="12" rx="2" stroke="#C6A36A" stroke-width="2.2"/><rect x="14" y="52" width="36" height="8" rx="2" stroke="#C6A36A" stroke-width="1.8"/></svg></div>`;
const PHbig = `<div class="sheet-ph"><svg viewBox="0 0 80 80" fill="none"><rect x="14" y="20" width="52" height="12" rx="2" stroke="#C6A36A" stroke-width="2.2"/><rect x="14" y="36" width="52" height="12" rx="2" stroke="#C6A36A" stroke-width="2.2"/><rect x="14" y="52" width="36" height="8" rx="2" stroke="#C6A36A" stroke-width="1.8"/></svg></div>`;
const PHci = `<div class="ci-ph"><svg viewBox="0 0 60 60" fill="none"><rect x="10" y="16" width="40" height="9" rx="2" stroke="#C6A36A" stroke-width="2"/><rect x="10" y="29" width="40" height="9" rx="2" stroke="#C6A36A" stroke-width="2"/><rect x="10" y="42" width="26" height="6" rx="2" stroke="#C6A36A" stroke-width="1.6"/></svg></div>`;

function priceHtml(p){
  if(typeof p.price === "number") return `<span class="v">${fmtSum(p.price)}</span>${p.unit?`<span class="u">/ ${t("units")[p.unit]||p.unit}</span>`:""}`;
  if(typeof p.usd === "number"){
    const eq = USD_RATE > 0 ? ` <span class="u">(~${fmtSum(p.usd * USD_RATE)})</span>` : "";
    return `<span class="v">${fmtUsd(p.usd)}</span>${p.unit?`<span class="u">/ ${t("units")[p.unit]||p.unit}</span>`:""}${eq}`;
  }
  if(p.priceText) return `<span class="v">${esc(p.priceText)}</span>${p.unit?`<span class="u">/ ${t("units")[p.unit]||p.unit}</span>`:""}`;
  return `<span class="ask">${t("priceAsk")}</span>`;
}
function linePriceStr(p, q){
  if(typeof p.price === "number") return fmtSum(p.price * q);
  if(typeof p.usd === "number") return fmtUsd(p.usd * q) + (USD_RATE > 0 ? ` (~${fmtSum(p.usd * q * USD_RATE)})` : "");
  if(p.priceText) return p.priceText + (q > 1 ? ` × ${q}` : "");
  return t("priceAsk");
}
function calcCartTotals(ids){
  let sumUzs = 0, sumUsd = 0, hasAsk = false;
  for(const id of ids){
    const p = prod(id), q = cart[id];
    if(typeof p.price === "number") sumUzs += p.price * q;
    else if(typeof p.usd === "number") sumUsd += p.usd * q;
    else hasAsk = true;
  }
  if(appliedPromo && appliedPromo.discount_pct){
    const k = (100 - appliedPromo.discount_pct) / 100;
    sumUzs = Math.round(sumUzs * k);
    sumUsd = Number((sumUsd * k).toFixed(2));
  }
  return { sumUzs, sumUsd, hasAsk };
}
function fmtTotals({ sumUzs, sumUsd, hasAsk }){
  const parts = [];
  if(sumUzs > 0) parts.push(fmtSum(sumUzs));
  if(sumUsd > 0) parts.push(fmtUsd(sumUsd) + (USD_RATE > 0 ? ` (~${fmtSum(sumUsd * USD_RATE)})` : ""));
  if(parts.length === 0) return t("priceAsk");
  return parts.join(" + ") + (hasAsk ? " +" : "");
}
function specLine(p){ return p.specs.slice(0,2).map(s=>s[1]).join(" · "); }

/* ═══════════ RENDER: HOME ═══════════ */
const HERO_SLIDES = ["img/panel_Klassika.jpg","img/panel_Kamen.jpg","img/panel_Obemnye_volny.jpg","img/panel_Lepestok.jpg"];
let heroIdx = 0, heroTimer = null;

function renderHome(){
  const panels = PRODUCTS.filter(p=>p.cat==="panel"&&p.img).slice(0,6);
  el("p-home").innerHTML = `
    <div class="hero">
      <div class="hero-track" id="heroTrack">
        ${HERO_SLIDES.map(s=>`<div class="hero-slide"><img src="${imgUrl(s)}" alt=""><div class="hero-ov"></div></div>`).join("")}
      </div>
      <div class="hero-c">
        <div class="hero-eye">${t("heroEye")}</div>
        <div class="hero-h serif">${esc(t("heroH")).replace(/\n/g,"<br>")}</div>
        <div class="hero-sub">${t("heroSub")}</div>
        <button class="hero-btn" onclick="go('catalog')">${t("heroBtn")}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M5 12h14M13 6l6 6-6 6" stroke="#16233D" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
      </div>
      <div class="hero-dots" id="heroDots">${HERO_SLIDES.map((_,i)=>`<div class="hdot${i===0?" on":""}"></div>`).join("")}</div>
    </div>

    <div class="adv" id="advStrip">
      <div class="adv-c"><div class="i">🚚</div><div class="t">${t("advFree")}</div></div>
      <div class="adv-c"><div class="i">🌍</div><div class="t">${t("advUz")}</div></div>
      <div class="adv-c"><div class="i">🛡️</div><div class="t">${t("advQual")}</div></div>
      <div class="adv-c"><div class="i">💬</div><div class="t">${t("advConsult")}</div></div>
    </div>

    ${STORE_NEWS.length ? `
    <div class="sec">
      <div class="sec-h"><div class="sec-t"><span class="bar"></span>📰 ${lang==="ru"?"Новости и акции":"Yangiliklar va aksiyalar"}</div></div>
    </div>
    <div class="news-strip" id="newsStrip">
      ${STORE_NEWS.map(n=>`<div class="news-c"><b>✨ ${esc(n.title)}</b><p>${esc(n.body)}</p></div>`).join("")}
    </div>` : ""}

    <div class="sec">
      <div class="sec-h"><div class="sec-t"><span class="bar"></span>${t("cats")}</div>
        <div class="sec-l" onclick="go('catalog')">${t("all")} →</div></div>
      <div class="cat-grid">
        ${CATEGORIES.map((c,i)=>{
          const n = PRODUCTS.filter(p=>p.cat===c.id).length;
          return `<div class="cat-c" style="animation-delay:${i*35}ms" onclick="openCat('${c.id}')">
            <img src="${imgUrl(c.hero)}" alt="" decoding="async">
            <div class="ov"></div><div class="ic">${catEm(c)}</div>
            <div class="txt"><div class="nm">${catName(c)}</div><div class="cnt">${n} ${t("pcs")}</div></div>
          </div>`;
        }).join("")}
      </div>
    </div>

    <div class="sec">
      <div class="sec-h"><div class="sec-t"><span class="bar"></span>${t("popular")}</div>
        <div class="sec-l" onclick="openCat('panel')">${t("all")} →</div></div>
    </div>
    <div class="prod-grid">${panels.map((p,i)=>cardHtml(p,i)).join("")}</div>

    ${STORE_REVIEWS.length ? `
    <div class="sec">
      <div class="sec-h"><div class="sec-t"><span class="bar"></span>⭐ ${lang==="ru"?"Отзывы клиентов":"Mijozlarimiz fikrlari"}</div></div>
    </div>
    <div class="news-strip">
      ${STORE_REVIEWS.map(r=>`<div class="rev-c"><div style="font-size:12px;margin-bottom:4px">${"⭐".repeat(Math.max(1,Math.min(5,r.rating||5)))} <b style="font-size:12px">${esc(r.name||"Mijoz")}</b></div><p style="font-size:12px;color:var(--fg-m);line-height:1.4">"${esc(r.feedback)}"</p></div>`).join("")}
    </div>` : ""}
    <div style="height:14px"></div>
  `;
  enableHScroll(el("advStrip"));
  startHero();
}
function startHero(){
  clearInterval(heroTimer); heroIdx = 0;
  heroTimer = setInterval(()=>{
    const track = el("heroTrack"); if(!track){ clearInterval(heroTimer); return; }
    heroIdx = (heroIdx + 1) % HERO_SLIDES.length;
    track.style.transform = `translateX(-${heroIdx*100}%)`;
    const dots = el("heroDots"); if(dots) [...dots.children].forEach((d,i)=>d.classList.toggle("on", i===heroIdx));
  }, 4200);
}

/* ═══════════ product card ═══════════ */
function isProdOos(p){
  return p.stock === false || (typeof p.stock_qty === "number" && p.stock_qty <= 0);
}
function stockNoteHtml(p){
  if(typeof p.stock_qty !== "number" || p.stock_qty <= 0) return "";
  if(p.stock_qty <= 5) return `<span class="stk-low">⚠️ ${lang==="ru"?"Осталось":"Faqat"} ${p.stock_qty} ${t("units")[p.unit]||p.unit||"ta"}</span>`;
  return "";
}
function cardHtml(p, idx=0){
  const q = cart[p.id] || 0;
  const isFav = favs.includes(p.id);
  const oos = isProdOos(p);
  const delay = Math.min(idx, 10) * 28;
  return `<div class="pc${oos?" is-oos":""}" style="animation-delay:${delay}ms">
    <div class="pc-img" onclick="openSheet('${p.id}')">
      ${p.img?`<img src="${imgUrl(p.img)}" alt="${esc(p.name)}" decoding="async">`:PH}
      ${oos?`<div class="pc-tag oos">${t("outOfStock")}</div>`:(p.tag?`<div class="pc-tag">${esc(p.tag)}</div>`:"")}
    </div>
    <button class="pc-fav${isFav?" on":""}" onclick="toggleFav('${p.id}',event)" aria-label="Favorite">${isFav?"❤️":"🤍"}</button>
    <div class="pc-b" onclick="openSheet('${p.id}')">
      <div class="pc-nm">${esc(p.name)}</div>
      <div class="pc-sp">${esc(specLine(p))}</div>
      <div class="pc-pr">${priceHtml(p)}</div>
      ${stockNoteHtml(p)}
      ${oos
        ? `<button class="pc-add oos" type="button" disabled>${t("unavailable")}</button>`
        : (q>0
          ? `<div class="pc-qty" onclick="event.stopPropagation()">
               <button onclick="chQty('${p.id}',-1)">−</button><span>${q}</span><button onclick="chQty('${p.id}',1)">+</button></div>`
          : `<button class="pc-add" onclick="addCart('${p.id}',event)">
               <svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>${t("add")}</button>`)}
    </div>
  </div>`;
}

/* ═══════════ CATALOG ═══════════ */
let searchQ = "";
function renderCatalog(){
  el("p-catalog").innerHTML = `
    <div class="search-wrap">
      <div class="search-row">
        <div class="search">
          <svg viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2"/><path d="M20 20l-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          <input id="searchIn" placeholder="${t("search")}" value="${esc(searchQ)}">
          <span class="clr${searchQ?" on":""}" id="searchClr">✕</span>
        </div>
        <button class="pfilt${pricedOnly?" on":""}" id="pricedBtn" onclick="togglePriced()">💵 ${t("pricedBtn")}</button>
      </div>
    </div>
    <div class="chips" id="chips">
      <div class="chip${!catView&&!favFilter?" on":""}" onclick="setCat(null)">${t("all")}</div>
      ${CATEGORIES.map(c=>`<div class="chip${catView===c.id&&!favFilter?" on":""}" onclick="setCat('${c.id}')">${catEm(c)} ${catName(c)}</div>`).join("")}
    </div>
    <div class="prod-grid" id="catGrid"></div>
  `;
  const inp = el("searchIn");
  inp.addEventListener("input", e=>{ favFilter=false; searchQ=e.target.value; el("searchClr").classList.toggle("on",!!searchQ); fillGrid(); });
  el("searchClr").addEventListener("click", ()=>{ searchQ=""; inp.value=""; el("searchClr").classList.remove("on"); fillGrid(); inp.focus(); });
  enableHScroll(el("chips"));
  fillGrid();
  setTimeout(()=>{ const on=$("#chips .chip.on"); if(on) on.scrollIntoView({inline:"center",block:"nearest"}); },40);
}
function togglePriced(){
  pricedOnly = !pricedOnly;
  el("pricedBtn").classList.toggle("on", pricedOnly);
  haptic("sel");
  fillGrid();
}
function fillGrid(){
  let list = PRODUCTS;
  if(favFilter) list = favs.map(prod).filter(Boolean);
  else if(catView) list = list.filter(p=>p.cat===catView);
  if(pricedOnly) list = list.filter(p=>typeof p.price==="number" || typeof p.usd==="number" || Boolean(p.priceText));
  if(searchQ){ const q=searchQ.toLowerCase(); list = list.filter(p=>p.name.toLowerCase().includes(q)||(catOf(p.cat)&&catName(catOf(p.cat)).toLowerCase().includes(q))); }
  const g = el("catGrid"); if(!g) return;
  g.innerHTML = list.length ? list.map((p,i)=>cardHtml(p,i)).join("")
    : `<div class="empty" style="grid-column:1/-1"><div class="ic">🔍</div><h3>${t("notfound")}</h3><p>${t("notfoundS")}</p></div>`;
}
function setCat(id){
  favFilter = false; catView = id; haptic("sel"); fillGrid();
  document.querySelectorAll("#chips .chip").forEach(c=>c.classList.remove("on"));
  const idx = id ? CATEGORIES.findIndex(c=>c.id===id)+1 : 0;
  const chip = document.querySelectorAll("#chips .chip")[idx];
  if(chip){ chip.classList.add("on"); chip.scrollIntoView({inline:"center",block:"nearest"}); }
}
function openCat(id){ favFilter=false; pricedOnly=false; catView=id; searchQ=""; go("catalog"); }

/* ═══════════ PRODUCT SHEET & ZOOM ═══════════ */
function openZoom(src){
  el("zoomImg").src = imgUrl(src);
  el("zoomOv").classList.add("on");
  syncBackButton();
}
function closeZoom(){
  el("zoomOv").classList.remove("on");
  syncBackButton();
}
function openSheet(id){
  const p = prod(id); if(!p) return; sheetProduct=p; haptic("light");
  const c = catOf(p.cat);
  const q = cart[id]||0;
  const gallery = p.img2
    ? `<div class="sheet-gal">
         <img class="sheet-img" id="shMain" src="${imgUrl(p.img)}" alt="${esc(p.name)}" onclick="openZoom(this.src)">
         <div class="sheet-thumbs">
           <div class="sth on" onclick="swapImg(this,'${imgUrl(p.img)}')"><img src="${imgUrl(p.img)}" alt=""></div>
           <div class="sth" onclick="swapImg(this,'${imgUrl(p.img2)}')"><img src="${imgUrl(p.img2)}" alt=""></div>
         </div>
       </div>`
    : (p.img?`<img class="sheet-img" src="${imgUrl(p.img)}" alt="${esc(p.name)}" onclick="openZoom(this.src)">`:PHbig);
  const sheetPrHtml = typeof p.price==="number" ? fmtSum(p.price)+(p.unit?` <span class="u">/ ${t("units")[p.unit]||p.unit}</span>`:"")
    : typeof p.usd==="number" ? fmtUsd(p.usd)+(p.unit?` <span class="u">/ ${t("units")[p.unit]||p.unit}</span>`:"")
    : p.priceText ? esc(p.priceText)+(p.unit?` <span class="u">/ ${t("units")[p.unit]||p.unit}</span>`:"")
    : t("priceAsk");
  const isAsk = typeof p.price!=="number" && typeof p.usd!=="number" && !p.priceText;
  el("sheetBody").innerHTML = `
    ${gallery}
    <div class="sheet-in">
      <div class="sheet-cat">${c?catEm(c)+" "+catName(c):""}</div>
      <div class="sheet-nm">${esc(p.name)}</div>
      <div class="sheet-pr${isAsk?" ask":""}">${sheetPrHtml}</div>
      ${typeof p.stock_qty==="number"?`<div style="font-size:12px;margin-bottom:10px;font-weight:700;color:${p.stock_qty>5?"#10B981":(p.stock_qty>0?"#F59E0B":"#EF4444")}">${p.stock_qty>0?`📦 Ombor: ${p.stock_qty} ${t("units")[p.unit]||p.unit||"dona"}`:`🔴 ${t("outOfStock")}`}</div>`:""}
      ${p.img?`<button class="cmod-sub" type="button" style="width:100%;margin-bottom:12px;background:rgba(198,163,106,.16);color:var(--gold)" onclick="openWallViz('${esc(p.id)}')">🎨 ${lang==="ru"?"Примерить на стене":"Devorda ko'rish (3D/Foto)"}</button>`:""}
      <div class="specs">${p.specs.map(s=>`<div class="row"><span class="k">${esc(s[0])}</span><span class="v">${esc(s[1])}</span></div>`).join("")}</div>
      ${prodDesc(p)?`<div class="sheet-sec-t">${t("descLabel")}</div><p class="sheet-desc">${esc(prodDesc(p))}</p>`:""}
      ${p.note?`<div class="sheet-note"><span>💡</span><span>${esc(p.note)}</span></div>`:""}
    </div>`;
  el("sheetFoot").innerHTML = renderSheetFoot(p,q);
  el("sheetOv").classList.add("on"); el("sheet").classList.add("on");
  syncBackButton();
}
function renderSheetFoot(p,q){
  const favOn = favs.includes(p.id);
  if(isProdOos(p)){
    return `<button class="sheet-fav-btn${favOn?" on":""}" onclick="toggleFav('${p.id}',event,true)" aria-label="Favorite">${favOn?"❤️":"🤍"}</button>
       <button class="buy oos" type="button" disabled>${t("outOfStock")}</button>`;
  }
  return q>0
    ? `<div class="q"><button onclick="sheetQty('${p.id}',-1)">−</button><span id="shQ">${q}</span><button onclick="sheetQty('${p.id}',1)">+</button></div>
       <button class="buy" onclick="closeSheet();go('cart')">${t("inCart")} • ${t("checkout")}</button>`
    : `<button class="sheet-fav-btn${favOn?" on":""}" onclick="toggleFav('${p.id}',event,true)" aria-label="Favorite">${favOn?"❤️":"🤍"}</button>
       <button class="buy" onclick="addCart('${p.id}',event,true)">
         <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>${t("add")}</button>`;
}
function sheetQty(id,d){ chQty(id,d); const p=prod(id); el("sheetFoot").innerHTML=renderSheetFoot(p,cart[id]||0); }
function swapImg(thumbEl,src){
  const m=el("shMain");
  if(m){ m.style.opacity="0.35"; setTimeout(()=>{ m.src=src; m.style.opacity="1"; }, 110); }
  document.querySelectorAll(".sth").forEach(x=>x.classList.remove("on"));
  thumbEl.classList.add("on"); haptic("sel");
}
function closeSheet(){ el("sheetOv").classList.remove("on"); el("sheet").classList.remove("on"); syncBackButton(); }

/* ═══════════ CART ═══════════ */
function addCart(id,ev,fromSheet){
  if(ev) ev.stopPropagation();
  const p=prod(id);
  if(p && isProdOos(p)){ toast(t("outOfStock")); return; }
  if(p && typeof p.stock_qty==="number" && (cart[id]||0)+1 > p.stock_qty){ toast(`⚠️ Omborda ${p.stock_qty} ta qolgan`); return; }
  cart[id]=(cart[id]||0)+1; persistCart(); haptic("light");
  toast(t("added")); refreshAll(); if(fromSheet){ el("sheetFoot").innerHTML=renderSheetFoot(p,cart[id]); }
}
function chQty(id,d){
  const p=prod(id);
  if(d>0 && p && typeof p.stock_qty==="number" && (cart[id]||0)+d > p.stock_qty){ toast(`⚠️ Omborda ${p.stock_qty} ta qolgan`); return; }
  cart[id]=(cart[id]||0)+d; if(cart[id]<=0) delete cart[id]; persistCart(); haptic("sel"); refreshAll();
}
function persistCart(){ store.set("cart",cart); updateBadge(); updateFloatCart(); }
function updateBadge(){ const n=cartCount(); const b=el("cartBdg"); b.hidden=n===0; b.textContent=n>99?"99+":n; }
function updateFloatCart(){
  const fc = el("floatCart"); if(!fc) return;
  const ids = Object.keys(cart).filter(id=>cart[id]>0 && prod(id));
  const activeId = document.querySelector(".page.active")?.id;
  const show = ids.length > 0 && (activeId==="p-home" || activeId==="p-catalog" || activeId==="p-calc");
  fc.classList.toggle("on", show);
  if(show){
    const n = cartCount();
    const tot = fmtTotals(calcCartTotals(ids));
    el("floatCartTxt").textContent = `🛒 ${n} ${t("pcs")} · ${tot}`;
    fc.querySelector(".fc-b").textContent = t("toCart");
  }
}

function renderCart(){
  const ids = Object.keys(cart).filter(id=>cart[id]>0 && prod(id));
  if(!ids.length){ el("p-cart").innerHTML = emptyHtml("🛒",t("cartEmpty"),t("cartEmptyS"),t("toCatalog"),"go('catalog')"); return; }
  const totals = calcCartTotals(ids);
  const rows = ids.map((id,i)=>{
    const p=prod(id), q=cart[id];
    const hasPrice = typeof p.price==="number" || typeof p.usd==="number" || Boolean(p.priceText);
    return `<div class="ci" style="animation-delay:${i*35}ms">
      ${p.img?`<img class="ci-img" src="${imgUrl(p.img)}" alt="">`:PHci}
      <div class="ci-in">
        <div class="ci-nm">${esc(p.name)}</div>
        <div class="ci-pr${!hasPrice?" ask":""}">${esc(linePriceStr(p, q))}</div>
      </div>
      <div class="ci-q"><button onclick="chQty('${id}',-1)">−</button><span>${q}</span><button onclick="chQty('${id}',1)">+</button></div>
    </div>`;
  }).join("");
  const knownParts = [];
  if(totals.sumUzs > 0) knownParts.push(fmtSum(totals.sumUzs));
  if(totals.sumUsd > 0) knownParts.push(fmtUsd(totals.sumUsd));
  el("p-cart").innerHTML = `
    <div class="cart-list">${rows}</div>
    <div class="cart-foot">
      <div class="cart-sum"><span>${t("subtotal")}</span><span>${knownParts.length ? knownParts.join(" + ") : "—"}</span></div>
      ${totals.hasAsk?`<div class="cart-sum"><span>${t("askItems")}</span><span>+</span></div>`:""}
      <div class="cart-tot"><span>${t("total")}</span><b>${fmtTotals(totals)}</b></div>
      ${totals.hasAsk?`<div class="cart-note">${t("cartNote")}</div>`:""}
      <button class="btn-primary" onclick="go('checkout')">
        ${t("checkout")}
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
    </div>`;
}
function emptyHtml(icHtml,h,s,cta,act,secCta,secAct){
  return `<div class="empty">
    <div class="ic">${icHtml}</div>
    <h3>${h}</h3><p>${s}</p>
    ${cta?`<button class="cta" onclick="${act}">${cta}</button>`:""}
    ${secCta?`<button class="cta-sec" onclick="${secAct}">${secCta}</button>`:""}
  </div>`;
}

/* ═══════════ FAVS ═══════════ */
function toggleFav(id,ev,fromSheet){ if(ev) ev.stopPropagation();
  const i=favs.indexOf(id);
  if(i>=0){ favs.splice(i,1); toast(t("favOff")); } else { favs.push(id); toast(t("favOn")); haptic("light"); }
  store.set("favs",favs); refreshAll();
  if(fromSheet && sheetProduct){ el("sheetFoot").innerHTML=renderSheetFoot(sheetProduct,cart[id]||0); }
}

/* ═══════════ PRO DECORATOR CALCULATOR ═══════════ */
let calcMode = "plintus"; // plintus | panel | reyka | glue
const numVal = id => parseFloat(String((el(id) && el(id).value) || "").replace(",", ".").trim());

function calcProdOptionsHtml(cats){
  const list = PRODUCTS.filter(p => !isProdOos(p) && (!cats.length || cats.includes(p.cat)));
  return `<option value="">— Mahsulot tanlash (ixtiyoriy narx hisobi) —</option>` +
    list.slice(0, 60).map(p => {
      const pTxt = typeof p.price==="number" ? fmtSum(p.price) : (typeof p.usd==="number" ? p.usd+" $" : (p.priceText||"Kelishiladi"));
      return `<option value="${esc(p.id)}">${esc(p.name)} (${esc(pTxt)})</option>`;
    }).join("");
}

function addCalcQtyToCart(pid, qty){
  const p = prod(pid); if(!p) return;
  if(isProdOos(p)){ toast(t("outOfStock")); return; }
  const qAdd = Math.max(1, Math.round(qty));
  if(typeof p.stock_qty === "number" && (cart[pid]||0) + qAdd > p.stock_qty){
    toast(`⚠️ Omborda faqat ${p.stock_qty} ta bor`); return;
  }
  cart[pid] = (cart[pid]||0) + qAdd;
  persistCart(); hapticN("success"); refreshAll();
  toast(`🛒 ${qAdd} dona savatga qo'shildi!`);
}

function renderCalcResultBox(boxId, { bigVal, unitLbl, hintLines, pid, qty, catId, catBtnLbl }){
  const p = pid ? prod(pid) : null;
  let priceLine = "";
  let quoteText = `🏛 Universal Decor Smeta\n📦 Kerakli miqdor: ${bigVal} ${unitLbl}\n${hintLines.join("\n")}`;
  if(p){
    let totStr = "";
    if(typeof p.price==="number") totStr = fmtSum(p.price * qty);
    else if(typeof p.usd==="number"){
      const usdTot = Number((p.usd * qty).toFixed(2));
      totStr = fmtUsd(usdTot) + (USD_RATE>0 ? ` (~${fmtSum(usdTot * USD_RATE)})` : "");
    } else totStr = t("priceAsk");
    priceLine = `<div style="margin-top:8px;padding:7px 10px;background:rgba(198,163,106,.18);border-radius:10px;font-size:12.5px;color:var(--gold2);font-weight:700">💰 Taxminiy smeta (${esc(p.name)}): ${esc(totStr)}</div>`;
    quoteText += `\n🏷 Mahsulot: ${p.name}\n💰 Smeta: ${totStr}`;
  }
  window._lastCalcQuote = quoteText;
  const addBtn = p ? `<button class="calc-go" type="button" onclick="addCalcQtyToCart('${esc(p.id)}',${qty})">🛒 Savatga (${qty})</button>` : "";
  const box = el(boxId);
  box.innerHTML = `
    <div class="big">${esc(bigVal)}</div>
    <div class="lbl">${esc(unitLbl)}</div>
    <div class="hint">${hintLines.map(esc).join(" · ")}</div>
    ${priceLine}
    <div class="calc-acts">
      ${addBtn}
      <button class="calc-go" type="button" style="background:rgba(255,255,255,.14);color:#fff" onclick="copyText(window._lastCalcQuote||'')">📋 Nusxa</button>
      <button class="calc-go" type="button" style="background:rgba(255,255,255,.14);color:#fff" onclick="openCat('${esc(catId)}')">${esc(catBtnLbl)}</button>
    </div>`;
  box.classList.add("on");
}

function renderCalc(){
  const modeTabs = [
    ["plintus", "📐 Plintus / Molding"],
    ["panel", "🧱 3D Panel / Polibeton"],
    ["reyka", "🪵 Reyka (WPC/MDF)"],
    ["glue", "🧴 Kley / Podlojka"],
  ].map(([k, l]) => `<button class="calc-tab${calcMode===k?" on":""}" type="button" onclick="calcMode='${k}';renderCalc()">${l}</button>`).join("");

  let cardHtmlBlock = "";
  if(calcMode === "plintus"){
    cardHtmlBlock = `
      <div class="calc-card">
        <h3>${t("calcPlintusT")}</h3><div class="sub">${lang==="ru"?"Учитывает вычет проемов, длину профиля и расход клея":"Eshik o'rni ayriladi, profil uzunligi va kley sarfi qo'shib hisoblanadi"}</div>
        <div class="field-row">
          <div class="field"><label>${t("roomL")}</label><input type="text" inputmode="decimal" id="rL" placeholder="5"></div>
          <div class="field"><label>${t("roomW")}</label><input type="text" inputmode="decimal" id="rW" placeholder="4"></div>
        </div>
        <div class="field-row">
          <div class="field"><label>${lang==="ru"?"Вычет дверей (м)":"Eshiklar eni (m, jami)"}</label><input type="text" inputmode="decimal" id="rDoor" value="0.9"></div>
          <div class="field"><label>${t("profLen")}</label><select id="pLen"><option value="2">2.0 m</option><option value="2.4">2.4 m</option><option value="2.9">2.9 m</option><option value="3">3.0 m</option></select></div>
        </div>
        <div class="field-row">
          <div class="field"><label>${t("reserve")}</label><input type="text" inputmode="decimal" id="rsv" value="10"></div>
          <div class="field"><label>${lang==="ru"?"Товар (смета)":"Mahsulot (narx smeta)"}</label><select id="cProdP">${calcProdOptionsHtml(["plintus","molding","duro"])}</select></div>
        </div>
        <button class="btn-primary" onclick="calcPlintus()">${t("calcBtn")}</button>
        <div class="calc-res" id="resP"></div>
      </div>`;
  } else if(calcMode === "panel"){
    cardHtmlBlock = `
      <div class="calc-card">
        <h3>${t("calcPanelT")}</h3><div class="sub">${lang==="ru"?"Подходит для 3D панелей, полибетона и фасада":"3D panel, polibeton va fasad panellari o'lchami bo'yicha aniq hisob"}</div>
        <div class="field-row">
          <div class="field"><label>${t("wallW")}</label><input type="text" inputmode="decimal" id="wW" placeholder="4"></div>
          <div class="field"><label>${t("wallH")}</label><input type="text" inputmode="decimal" id="wH" placeholder="2.8"></div>
        </div>
        <div class="field-row">
          <div class="field"><label>${lang==="ru"?"Вычет окна/двери (м²)":"Oyna/eshik ayrish (m²)"}</label><input type="text" inputmode="decimal" id="wDed" value="0"></div>
          <div class="field"><label>${t("reserve")}</label><input type="text" inputmode="decimal" id="rsv2" value="10"></div>
        </div>
        <div class="field"><label>${lang==="ru"?"Размер листа / панели":"Panel / list o'lchami"}</label>
          <select id="wPreset" onchange="el('wCustBox').style.display=this.value==='custom'?'flex':'none'">
            <option value="0.6x1.2">60 × 120 sm (0.72 m² · standart)</option>
            <option value="0.6x0.6">60 × 60 sm (0.36 m²)</option>
            <option value="0.5x0.5">50 × 50 sm (0.25 m² · gips)</option>
            <option value="1.2x2.8">120 × 280 sm (3.36 m² · Polibeton / Mramor)</option>
            <option value="custom">${lang==="ru"?"Свой размер (см)":"Boshqa o'lcham kiritish (sm)"}</option>
          </select>
        </div>
        <div class="field-row" id="wCustBox" style="display:none">
          <div class="field"><label>Eni (sm)</label><input type="text" inputmode="decimal" id="wCw" value="60"></div>
          <div class="field"><label>Bo'yi (sm)</label><input type="text" inputmode="decimal" id="wCh" value="120"></div>
        </div>
        <div class="field"><label>${lang==="ru"?"Товар (смета)":"Mahsulot tanlash (smeta)"}</label><select id="cProdW">${calcProdOptionsHtml(["panel","polibeton","fasad","duro"])}</select></div>
        <button class="btn-primary" onclick="calcPanel()">${t("calcBtn")}</button>
        <div class="calc-res" id="resPanel"></div>
      </div>`;
  } else if(calcMode === "reyka"){
    cardHtmlBlock = `
      <div class="calc-card">
        <h3>🪵 ${lang==="ru"?"Калькулятор реек (WPC / МДФ)":"Reyka (WPC / MDF) hisoblagich"}</h3>
        <div class="sub">${lang==="ru"?"Точное количество реек по ширине стены и шагу":"Devor eni, reyka kengligi va orasidagi qadam bo'yicha aniq hisob"}</div>
        <div class="field-row">
          <div class="field"><label>Devor eni (sm)</label><input type="text" inputmode="decimal" id="rkW" placeholder="320"></div>
          <div class="field"><label>Devor balandligi (sm)</label><input type="text" inputmode="decimal" id="rkH" value="280"></div>
        </div>
        <div class="field-row">
          <div class="field"><label>1 ta reyka eni (sm)</label><input type="text" inputmode="decimal" id="rkRw" value="12"></div>
          <div class="field"><label>Orasidagi bo'shliq (sm)</label><input type="text" inputmode="decimal" id="rkGap" value="0"></div>
        </div>
        <div class="field-row">
          <div class="field"><label>Reyka uzunligi (sm)</label><input type="text" inputmode="decimal" id="rkLen" value="290"></div>
          <div class="field"><label>${t("reserve")}</label><input type="text" inputmode="decimal" id="rkRsv" value="5"></div>
        </div>
        <div class="field"><label>Mahsulot tanlash (ixtiyoriy)</label><select id="cProdR">${calcProdOptionsHtml(["panel","polistirol","duro"])}</select></div>
        <button class="btn-primary" onclick="calcReyka()">${t("calcBtn")}</button>
        <div class="calc-res" id="resReyka"></div>
      </div>`;
  } else {
    cardHtmlBlock = `
      <div class="calc-card">
        <h3>🧴 ${lang==="ru"?"Расход клея и подложки":"Kley (yelim) va podlojka sarfi"}</h3>
        <div class="sub">${lang==="ru"?"1 баллон клея ≈ 8 м² панелей или 12 м плинтуса":"1 dona kley ≈ 8 m² panelga yoki 12 m plintusga yetadi"}</div>
        <div class="field-row">
          <div class="field"><label>Panel / Podlojka maydoni (m²)</label><input type="text" inputmode="decimal" id="gArea" placeholder="18"></div>
          <div class="field"><label>Plintus / Molding (metr)</label><input type="text" inputmode="decimal" id="gMeters" placeholder="24"></div>
        </div>
        <div class="field"><label>Kley yoki Podlojka mahsuloti</label><select id="cProdG">${calcProdOptionsHtml(["penokley","podlojka"])}</select></div>
        <button class="btn-primary" onclick="calcGlue()">${t("calcBtn")}</button>
        <div class="calc-res" id="resGlue"></div>
      </div>`;
  }

  el("p-calc").innerHTML = `
    <div class="calc-intro"><h2 class="serif">${t("calcH")}</h2><p>${t("calcSub")}</p></div>
    <div class="calc-tabs">${modeTabs}</div>
    ${cardHtmlBlock}
    <div style="padding:12px 14px 20px">
      <button class="btn-primary" style="margin-bottom:10px" onclick="openZamer()">${t("zamerBtn")}</button>
      <p style="font-size:11.5px;color:var(--fg-m);text-align:center">${t("calcHint")}</p>
    </div>`;
}

function calcPlintus(){
  const L=numVal("rL"), W=numVal("rW"), D=Math.max(0,numVal("rDoor")||0), PL=numVal("pLen")||2, R=Math.max(0,numVal("rsv")||0);
  if(!(L>0 && W>0 && PL>0)){ haptic("rigid"); toast(t("calcNeedInputs")); return; }
  const perim = Math.max(0.5, 2*(L+W) - D);
  const needMeters = perim*(1+R/100);
  const need = Math.ceil(needMeters/PL);
  const glueTubes = Math.max(1, Math.ceil(needMeters/12));
  haptic("light");
  renderCalcResultBox("resP", {
    bigVal: String(need),
    unitLbl: `${t("calcResUnit")} (${PL} m)`,
    hintLines: [`Perimetr: ${perim.toFixed(1)} m`, `Eshik ayrildi: ${D} m`, `+${R}% zaxira`, `🧴 Kley ≈ ${glueTubes} ta`],
    pid: el("cProdP")?.value || "", qty: need, catId: "plintus", catBtnLbl: t("calcGoPlintus"),
  });
}

function calcPanel(){
  const W=numVal("wW"), H=numVal("wH"), DED=Math.max(0,numVal("wDed")||0), R=Math.max(0,numVal("rsv2")||0);
  if(!(W>0 && H>0)){ haptic("rigid"); toast(t("calcNeedInputs")); return; }
  const area = Math.max(0.1, W*H - DED);
  const pv = el("wPreset")?.value || "0.6x1.2";
  let pW=0.6, pH=1.2;
  if(pv==="custom"){ pW=(numVal("wCw")||60)/100; pH=(numVal("wCh")||120)/100; }
  else { const sp=pv.split("x"); pW=parseFloat(sp[0]); pH=parseFloat(sp[1]); }
  const panelArea = Math.max(0.05, pW*pH);
  const need = Math.ceil(area*(1+R/100)/panelArea);
  const glueTubes = Math.max(1, Math.ceil(area/8));
  haptic("light");
  renderCalcResultBox("resPanel", {
    bigVal: String(need),
    unitLbl: t("panelUnit"),
    hintLines: [`Sof maydon: ${area.toFixed(1)} m²`, `1 dona: ${panelArea.toFixed(2)} m²`, `+${R}% zaxira`, `🧴 Kley ≈ ${glueTubes} ta`],
    pid: el("cProdW")?.value || "", qty: need, catId: "panel", catBtnLbl: t("calcGoPanel"),
  });
}

function calcReyka(){
  const W=numVal("rkW"), H=numVal("rkH"), rw=numVal("rkRw"), gap=Math.max(0,numVal("rkGap")||0), rlen=numVal("rkLen")||290, rsv=Math.max(0,numVal("rkRsv")||0);
  if(!(W>0 && H>0 && rw>0 && rlen>0)){ haptic("rigid"); toast(t("calcNeedInputs")); return; }
  const cols = Math.ceil(W / (rw + gap));
  const totalLen = cols * H * (1 + rsv/100);
  const need = Math.ceil(totalLen / rlen);
  const glueTubes = Math.max(1, Math.ceil((W*H/10000)/7));
  haptic("light");
  renderCalcResultBox("resReyka", {
    bigVal: String(need),
    unitLbl: `dona reyka (${rlen} sm)`,
    hintLines: [`Qatorlar: ${cols} ta`, `Jami uzunlik: ${(totalLen/100).toFixed(1)} m`, `🧴 Kley ≈ ${glueTubes} ta`],
    pid: el("cProdR")?.value || "", qty: need, catId: "panel", catBtnLbl: "Panellar va Reykalar →",
  });
}

function calcGlue(){
  const A=Math.max(0,numVal("gArea")||0), M=Math.max(0,numVal("gMeters")||0);
  if(!(A>0 || M>0)){ haptic("rigid"); toast(t("calcNeedInputs")); return; }
  const glueCnt = Math.max(1, Math.ceil(A/8 + M/12));
  const podRolls = A>0 ? Math.ceil(A/20) : 0;
  const pid = el("cProdG")?.value || "";
  const p = pid ? prod(pid) : null;
  const isPod = p && p.cat === "podlojka";
  const mainQty = isPod && podRolls>0 ? podRolls : glueCnt;
  haptic("light");
  renderCalcResultBox("resGlue", {
    bigVal: String(mainQty),
    unitLbl: isPod ? "rulon (o'ram)" : "dona yelim (kley)",
    hintLines: [`Kley kerak: ~${glueCnt} dona`, podRolls ? `Podlojka (20m²): ~${podRolls} rulon` : "Molding/Panel yelimi"],
    pid, qty: mainQty, catId: isPod ? "podlojka" : "penokley", catBtnLbl: "Yelim & Podlojka →",
  });
}

/* ═══════════ PROFILE ═══════════ */
function renderProfile(){
  profileSub = null;
  const u = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
  const name = u ? [u.first_name,u.last_name].filter(Boolean).join(" ") : t("guest");
  const initial = (name||"U").trim().charAt(0).toUpperCase();
  el("p-profile").innerHTML = `
    <div class="prof-hero">
      <div class="prof-av">${esc(initial)}</div>
      <div class="prof-nm">${esc(name)}</div>
      <div class="prof-sub">${t("client")}</div>
    </div>
    <div class="prof-stats">
      <div class="pstat" onclick="showOrders()"><b>${orders.length}</b><span>${t("stOrders")}</span></div>
      <div class="pstat" onclick="showFavs()"><b>${favs.length}</b><span>${t("stFavs")}</span></div>
      <div class="pstat" onclick="go('cart')"><b>${cartCount()}</b><span>${t("stCart")}</span></div>
    </div>
    <div class="info-g">
      <div class="info-card">
        <div class="irow" onclick="go('cart')"><div class="i">🛒</div><div class="t"><b>${t("checkout")}</b><span>${cartCount()} ${t("pcs")}</span></div><div class="arr">›</div></div>
        <div class="irow" onclick="showFavs()"><div class="i">❤️</div><div class="t"><b>${t("myFavs")}</b><span>${favs.length} ${t("pcs")}</span></div><div class="arr">›</div></div>
        <div class="irow" onclick="showOrders()"><div class="i">📦</div><div class="t"><b>${t("myOrders")}</b><span>${orders.length} ${t("pcs")}</span></div><div class="arr">›</div></div>
      </div>
      <div class="info-card">
        <div class="irow" onclick="openUsta()"><div class="i">🚚</div><div class="t"><b>${t("ustaTitle")}</b><span>${t("ustaCardSub")}</span></div><div class="arr">›</div></div>
        <div class="irow" onclick="openPayUpload()"><div class="i">💳</div><div class="t"><b>${t("mPay")}</b><span>${t("payCardSub")}</span></div><div class="arr">›</div></div>
        <div class="irow" onclick="openTel()"><div class="i">📞</div><div class="t"><b>${t("phone")}</b><span>${CONTACT.phone} · ${CONTACT.payTg || "@qwerty_00728"}</span></div><div class="arr">›</div></div>
        <div class="irow"><div class="i">🕐</div><div class="t"><b>${t("hours")}</b><span>${t("hoursV")}</span></div></div>
        <div class="irow" onclick="openMap()"><div class="i">📍</div><div class="t"><b>${t("addr")}</b><span>${CONTACT.addr} · ${t("viewMap")}</span></div><div class="arr">›</div></div>
        <div class="irow" onclick="openChannel()"><div class="i">📢</div><div class="t"><b>${t("channelTitle")}</b><span>${CONTACT.channelName || "@Universaldecoruzb"}</span></div><div class="arr">›</div></div>
        <div class="irow" onclick="openIg()"><div class="i">📸</div><div class="t"><b>${t("igTitle")}</b><span>${CONTACT.igName || "universaldecor.uz"}</span></div><div class="arr">›</div></div>
      </div>
      <div class="info-card">
        <div class="irow" onclick="shareApp()"><div class="i">📤</div><div class="t"><b>${t("share")}</b></div><div class="arr">›</div></div>
        <div class="irow" onclick="toggleLang()"><div class="i">🌍</div><div class="t"><b>${lang==="uz"?"Til: O'zbekcha":"Язык: Русский"}</b></div><div class="arr">›</div></div>
      </div>
    </div>
    <div style="height:12px"></div>`;
  syncBackButton();
}
function showFavs(){
  if(!favs.length){
    profileSub = "favs";
    el("p-profile").innerHTML = `<div class="lp-hdr"><button class="bk" onclick="renderProfile()"><svg viewBox="0 0 24 24" fill="none"><path d="M15 6l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div><h2>${t("myFavs")}</h2></div></div>` +
      emptyHtml("❤️", t("favEmpty"), t("favEmptyS"), t("toCatalog"), "go('catalog')", t("back"), "renderProfile()");
    syncBackButton();
    return;
  }
  favFilter = true; pricedOnly = false; catView = null; searchQ = "";
  go("catalog");
}
const LIVE_STATUS_UZ = {
  new: ["⏳ Jarayonda", "#F59E0B"],
  accepted: ["✅ Qabul qilindi", "#10B981"],
  shipping: ["🚚 Yo'lda", "#3B82F6"],
  pending_client: ["📦 Tasdiq kutilmoqda", "#F59E0B"],
  done: ["🏁 Yetkazildi", "#10B981"],
  cancelled: ["❌ Bekor qilindi", "#EF4444"],
};
function renderOrdersListHtml(liveList, hdr){
  const list = liveList && liveList.length ? liveList : orders.slice().reverse().map(o => ({
    order_id: o.id, created_at: o.date, total: o.total, status: "new",
    client_confirmed: o.reviewedRating ? 1 : 0, client_rating: o.reviewedRating || 0,
    details_text: `${o.items.length} ${t("pcs")}`,
  }));
  if(!list.length){
    return hdr + emptyHtml("📦", t("ordEmpty"), t("ordEmptyS"), t("toCatalog"), "go('catalog')", t("back"), "renderProfile()");
  }
  const rows = list.map(o => {
    const [stLbl, stCol] = LIVE_STATUS_UZ[o.status] || [o.status || "⏳", "#9CA3AF"];
    const canConfirm = o.client_confirmed !== 1 && o.status !== "cancelled" && o.status !== "done";
    return `
      <div class="info-card" style="padding:12px 14px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px">
          <b style="font-size:14px">📦 №${esc(o.order_id)}</b>
          <span style="font-size:11px;font-weight:700;color:${stCol};background:var(--surf2);padding:3px 9px;border-radius:99px">${esc(stLbl)}</span>
        </div>
        <div style="font-size:12px;color:var(--fg-m);margin-bottom:6px">${esc(o.total || t("priceAsk"))} · ${esc(o.created_at || "")}</div>
        ${o.delivery_info ? `<div style="font-size:12px;color:var(--gold);font-weight:600;margin-bottom:6px">${esc(o.delivery_info)}</div>` : ""}
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          ${o.client_confirmed === 1
            ? `<span style="font-size:11px;font-weight:700;color:#10B981">✅ ${o.client_rating || 5}⭐ Tasdiqlangan</span>`
            : (canConfirm ? `<button class="cmod-sub" type="button" style="padding:6px 10px;font-size:11px;background:rgba(198,163,106,.2);color:var(--gold)" onclick="openDeliveryReview('${esc(o.order_id)}')">⭐ Qabul qildim</button>` : "")}
        </div>
      </div>`;
  }).join("");
  return hdr + `<div class="info-g">${rows}</div>`;
}
async function showOrders(){
  profileSub = "orders";
  const hdr = `<div class="lp-hdr"><button class="bk" onclick="renderProfile()"><svg viewBox="0 0 24 24" fill="none"><path d="M15 6l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div><h2>${t("myOrders")}</h2></div></div>`;
  el("p-profile").innerHTML = renderOrdersListHtml(null, hdr);
  syncBackButton();
  if(tg && tg.initData){
    try{
      const res = await callClientApi("/api/client/orders", {});
      if(profileSub === "orders" && Array.isArray(res.orders)){
        el("p-profile").innerHTML = renderOrdersListHtml(res.orders, hdr);
      }
    }catch(_){}
  }
}

/* ═══════════ CHECKOUT ═══════════ */
function renderCheckout(){
  const ids = Object.keys(cart).filter(id=>cart[id]>0&&prod(id));
  if(!ids.length){ go("cart"); return; }
  const totals = calcCartTotals(ids);
  const items = ids.map(id=>{ const p=prod(id),q=cart[id];
    return `<div class="specs" style="margin-bottom:8px"><div class="row"><span class="k">${esc(p.name)} × ${q}</span><span class="v">${esc(linePriceStr(p,q))}</span></div></div>`; }).join("");
  const saved = store.get("profileInfo",{});
  el("p-checkout").innerHTML = `
    <div class="lp-hdr"><button class="bk" onclick="go('cart')"><svg viewBox="0 0 24 24" fill="none"><path d="M15 6l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div><h2>${t("coH")}</h2></div></div>
    <div class="co-form">
      <div class="field"><label>${t("coName")} *</label><input id="coName" placeholder="${t("coName")}" value="${esc(saved.name||"")}"></div>
      <div class="field"><label>${t("coPhone")} *</label><input id="coPhone" type="tel" inputmode="tel" placeholder="+998 __ ___ __ __" value="${esc(saved.phone||"")}"></div>
      <div class="field"><label>${t("coAddr")}</label><input id="coAddr" placeholder="${t("coAddr")}" value="${esc(saved.addr||"")}"></div>
      <div class="field"><label>${t("coComment")}</label><textarea id="coComment" rows="2" style="resize:none">${esc(saved.comment||"")}</textarea></div>
      <div class="sec-t" style="font-size:16px;margin:14px 0 10px"><span class="bar"></span>${t("coItems")}</div>
      ${items}
      <div class="field" style="display:flex;gap:8px;align-items:flex-end;margin-top:8px">
        <div style="flex:1"><label>${lang==="ru"?"Промокод":"Promokod (ixtiyoriy)"}</label><input id="coPromo" value="${esc(appliedPromo?appliedPromo.code:"")}" placeholder="DEKOR10"></div>
        <button class="cmod-sub" type="button" style="padding:11px 14px" onclick="applyCartPromo()">${lang==="ru"?"Применить":"Qo'llash"}</button>
      </div>
      ${appliedPromo?`<div style="font-size:12px;color:#10B981;font-weight:700;margin-bottom:6px">🎟 ${esc(appliedPromo.code)} (-${appliedPromo.discount_pct}%)</div>`:""}
      <div class="cart-tot" style="padding:4px 2px"><span>${t("total")}</span><b>${fmtTotals(totals)}</b></div>
      ${totals.hasAsk?`<div class="cart-note" style="margin-bottom:12px">${t("cartNote")}</div>`:""}
      <button class="btn-primary" id="coSubmit" style="margin-bottom:20px">🚀 ${t("coSubmit")}</button>
    </div>`;
  el("coSubmit").addEventListener("click", submitOrder);
}

function applyCartPromo(){
  const raw = (el("coPromo").value||"").trim().toUpperCase();
  if(!raw){ appliedPromo = null; renderCheckout(); return; }
  const found = ACTIVE_PROMOS.find(p => p.code.toUpperCase() === raw);
  if(!found){ toast(lang==="ru"?"Промокод не найден":"Promokod topilmadi"); appliedPromo = null; return; }
  const ids = Object.keys(cart).filter(id=>cart[id]>0&&prod(id));
  appliedPromo = null;
  const baseSum = calcCartTotals(ids).sumUzs;
  if(found.min_sum > 0 && baseSum < found.min_sum){
    toast(`Min: ${fmtSum(found.min_sum)}`); return;
  }
  appliedPromo = found;
  toast(`✅ -${found.discount_pct}% chegirma!`);
  renderCheckout();
}

function buildOrderChatText(order){
  const lines = order.items.map(it => {
    const ptxt = it.price ? (typeof it.price === "number" ? fmtSum(it.price) : it.price) : t("priceAsk");
    return `• ${it.name} × ${it.qty} = ${ptxt}`;
  });
  return [
    `#BUYURTMA №${order.id}`,
    `👤 ${order.name}`,
    `📞 ${order.phone}`,
    order.addr ? `📍 ${order.addr}` : null,
    order.comment ? `💬 ${order.comment}` : null,
    order.promo ? `🎟 Promokod ${order.promo}` : null,
    ``,
    ...lines,
    ``,
    `💰 Jami: ${order.total}`
  ].filter(v => v !== null).join("\n");
}

async function submitOrder(){
  const name=el("coName").value.trim(), phone=el("coPhone").value.trim();
  const addr=el("coAddr").value.trim(), comment=el("coComment").value.trim();
  if(!name){ toast(t("needName")); el("coName").focus(); hapticN("error"); return; }
  if(!phone){ toast(t("needPhone")); el("coPhone").focus(); hapticN("error"); return; }
  store.set("profileInfo",{name,phone,addr,comment});
  const ids = Object.keys(cart).filter(id=>cart[id]>0&&prod(id)&&!isProdOos(prod(id)));
  if(!ids.length){ toast(t("outOfStock")); go("cart"); return; }
  const totals = calcCartTotals(ids);
  const totalStr = fmtTotals(totals);
  const items = ids.map(id=>{ const p=prod(id),q=cart[id];
    let pVal = null;
    if(typeof p.price==="number") pVal = p.price;
    else if(typeof p.usd==="number") pVal = fmtUsd(p.usd);
    else if(p.priceText) pVal = p.priceText;
    return {id,name:p.name,qty:q,price:pVal,unit:p.unit||null}; });
  const now = new Date();
  const order = {
    id: Date.now().toString().slice(-6),
    date: now.toLocaleDateString("ru-RU") + " " + now.toTimeString().slice(0,5),
    name, phone, addr, comment, items,
    promo: appliedPromo ? appliedPromo.code : "",
    sum: totals.sumUzs, sumUsd: totals.sumUsd,
    total: totalStr, lang
  };

  let sentDirect = false;
  if(tg && tg.initData){
    const subBtn = el("coSubmit");
    if(subBtn){ subBtn.disabled = true; }
    try{
      const apiRes = await callClientApi("/api/client/submit-order", order);
      if(apiRes && apiRes.ok){
        sentDirect = true;
        if(apiRes.order_id) order.id = apiRes.order_id;
      }
    }catch(e){}
    if(subBtn){ subBtn.disabled = false; }
  }

  const payload = JSON.stringify({ type:"order", ...order });
  const byteLen = new TextEncoder().encode(payload).length;
  const canSendData = Boolean(!sentDirect && tg && tg.sendData && !tg.initData && byteLen <= 4000);

  let sentViaWebApp = false;
  if(canSendData){
    try { tg.sendData(payload); sentViaWebApp = true; } catch(e){ sentViaWebApp = false; }
  }

  orders.push({id:order.id,date:order.date,items,total:order.total});
  store.set("orders",orders);
  cart={}; appliedPromo = null; persistCart();
  hapticN("success");

  if(sentDirect || sentViaWebApp){
    showOrderOk(order.id);
    if(sentViaWebApp){ setTimeout(()=>{ try{ tg.close(); }catch(e){} }, 3500); }
  } else {
    lastOrderText = buildOrderChatText(order);
    showOrderChatFallback(order.id);
    openOrderInBotChat();
  }
}

function openOrderInBotChat(){
  const botUser = CONTACT.tg.replace("@","");
  const url = "https://t.me/" + botUser + "?text=" + encodeURIComponent(lastOrderText);
  try{ if(tg && tg.openTelegramLink){ tg.openTelegramLink(url); return; } }catch(e){}
  window.open(url, "_blank");
}

function showOrderOk(orderId){
  el("p-checkout").innerHTML = `<div class="empty" style="padding-top:56px">
    <div class="ic ok">✓</div>
    <h3>${t("orderOk")}</h3><p>${t("orderOkS")}</p>
    <p style="font-size:12px;color:var(--gold);font-weight:600;margin-top:6px">${t("payInfo")}</p>
    <button class="cta" onclick="openPayUpload('${orderId||""}')">${t("payUploadBtn")}</button>
    <button class="cta-sec" onclick="go('home')">${t("heroBtn")}</button></div>`;
  go("checkout");
}

function showOrderChatFallback(orderId){
  el("p-checkout").innerHTML = `<div class="empty" style="padding-top:46px">
    <div class="ic">📩</div>
    <h3>${t("orderChatH")}</h3><p>${t("orderChatS")}</p>
    <p style="font-size:12px;color:var(--gold);font-weight:600;margin-top:4px">${t("payInfo")}</p>
    <button class="cta" id="sendOrderChatBtn">${t("orderSendChat")}</button>
    <button class="cta-sec" onclick="openPayUpload('${orderId||""}')">${t("payUploadBtn")}</button>
    <button class="cta-sec" id="copyOrderBtn">${t("orderCopy")}</button>
    <button class="cta-sec" onclick="go('home')" style="background:transparent;border-color:transparent">${t("heroBtn")}</button>
  </div>`;
  el("sendOrderChatBtn").addEventListener("click", openOrderInBotChat);
  el("copyOrderBtn").addEventListener("click", () => copyText(lastOrderText));
  go("checkout");
}

/* ═══════════ NAV ═══════════ */
function go(tab){
  curTab = (tab==="checkout") ? "cart" : tab;
  if(tab !== "profile") profileSub = null;
  document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
  el("p-"+tab).classList.add("active");
  document.querySelectorAll(".nb").forEach(n=>n.classList.toggle("on", n.dataset.tab===curTab));
  el("scroll").scrollTop = 0;
  haptic("sel");
  if(tab==="home") renderHome();
  else { clearInterval(heroTimer); }
  if(tab==="catalog") renderCatalog();
  if(tab==="cart") renderCart();
  if(tab==="calc") renderCalc();
  if(tab==="profile") renderProfile();
  if(tab==="checkout") renderCheckout();
  updateFloatCart();
  syncBackButton();
}
function refreshAll(){
  updateBadge();
  updateFloatCart();
  const activeId = document.querySelector(".page.active")?.id;
  if(activeId==="p-catalog") fillGrid();
  if(activeId==="p-cart") renderCart();
  if(activeId==="p-home") {
    const grid = $("#p-home .prod-grid");
    if(grid){ const panels=PRODUCTS.filter(p=>p.cat==="panel"&&p.img).slice(0,6); grid.innerHTML=panels.map((p,i)=>cardHtml(p,i)).join(""); }
  }
  if(activeId==="p-profile" && !profileSub) renderProfile();
}

/* ═══════════ actions ═══════════ */
function toast(msg){ const el_=el("toast"); el_.textContent=msg; el_.classList.add("on"); clearTimeout(el_._t); el_._t=setTimeout(()=>el_.classList.remove("on"),2200); }
function copyText(txt){
  try{
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(txt).then(()=>toast(t("copied"))).catch(()=>fallbackCopy(txt));
      return;
    }
  }catch(e){}
  fallbackCopy(txt);
}
function fallbackCopy(txt){
  try{
    const ta=document.createElement("textarea"); ta.value=txt; ta.style.position="fixed"; ta.style.opacity="0";
    document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
    toast(t("copied"));
  }catch(e){ toast(txt); }
}
function openTel(){ el("callOv").classList.add("on"); syncBackButton(); }
function closeTel(){ el("callOv").classList.remove("on"); syncBackButton(); }
function openPayUpload(orderId){
  const botUser = CONTACT.tg.replace("@","");
  const startParam = orderId ? ("pay_" + orderId) : "pay";
  const url = "https://t.me/" + botUser + "?start=" + encodeURIComponent(startParam);
  try{ if(tg && tg.openTelegramLink){ tg.openTelegramLink(url); return; } }catch(e){}
  window.open(url, "_blank");
}
function openChannel(){
  const url = CONTACT.channelUrl || "https://t.me/Universaldecoruzb";
  try{ if(tg && tg.openTelegramLink){ tg.openTelegramLink(url); return; } }catch(e){}
  window.open(url, "_blank");
}
function openIg(){
  const url = CONTACT.igUrl || "https://instagram.com/universaldecor.uz";
  try{ if(tg && tg.openLink){ tg.openLink(url); return; } }catch(e){}
  window.open(url, "_blank");
}
function openZamer(){ openUsta(); }
function openUsta(){
  const saved = store.get("profileInfo",{});
  el("ustaTitle").textContent = t("ustaTitle");
  el("ustaSub").textContent = t("ustaSub");
  el("uNameLbl").textContent = t("coName") + " *";
  el("uPhoneLbl").textContent = t("coPhone") + " *";
  el("uAddrLbl").textContent = t("coAddr");
  el("ustaSendBtn").textContent = t("ustaBtn");
  el("ustaCloseBtn").textContent = t("close");
  el("uName").value = saved.name || "";
  el("uPhone").value = saved.phone || "";
  el("uAddr").value = saved.addr || "";
  el("ustaOv").classList.add("on");
  syncBackButton();
}
function closeUsta(){ el("ustaOv").classList.remove("on"); syncBackButton(); }
async function submitUsta(){
  const name = el("uName").value.trim(), phone = el("uPhone").value.trim(), addr = el("uAddr").value.trim();
  if(!name){ toast(t("needName")); el("uName").focus(); hapticN("error"); return; }
  if(!phone){ toast(t("needPhone")); el("uPhone").focus(); hapticN("error"); return; }
  const prev = store.get("profileInfo",{});
  store.set("profileInfo",{...prev, name, phone, addr});
  const dateStr = new Date().toLocaleDateString("ru-RU");
  if(tg && tg.initData){
    const btn = el("ustaSendBtn");
    if(btn){ btn.disabled = true; }
    try{
      const apiRes = await callClientApi("/api/client/submit-delivery", { name, phone, addr, date: dateStr });
      if(apiRes && apiRes.ok){
        if(btn){ btn.disabled = false; }
        toast(t("orderOk"));
        closeUsta();
        hapticN("success");
        return;
      }
    }catch(e){}
    if(btn){ btn.disabled = false; }
  }
  const payload = JSON.stringify({ type:"delivery", name, phone, addr, date: dateStr });
  const canSendData = Boolean(tg && tg.sendData && !tg.initData);
  if(canSendData){
    try{ tg.sendData(payload); toast(t("ustaOk")); closeUsta(); hapticN("success"); return; }catch(e){}
  }
  const msg = `#YETKAZISH\n👤 ${name}\n📞 ${phone}` + (addr ? `\n📍 ${addr}` : "");
  const botUser = CONTACT.tg.replace("@","");
  const url = "https://t.me/" + botUser + "?text=" + encodeURIComponent(msg);
  closeUsta();
  try{ if(tg && tg.openTelegramLink){ tg.openTelegramLink(url); return; } }catch(e){}
  window.open(url, "_blank");
}
function applyPriceOverrides(map){
  if(!map || typeof map !== "object") return false;
  let changed = false;
  for(const p of PRODUCTS){
    const ov = map[p.id];
    if(!ov) continue;
    if("price" in ov){ p.price = ov.price; }
    if("usd" in ov){ p.usd = ov.usd; }
    if("priceText" in ov){ p.priceText = ov.priceText; }
    if("unit" in ov && ov.unit){ p.unit = ov.unit; }
    if("stock" in ov){ p.stock = ov.stock !== false; }
    if("stock_qty" in ov){ p.stock_qty = ov.stock_qty; }
    changed = true;
  }
  return changed;
}
function applyStoreExtra(extra){
  if(!extra || typeof extra !== "object") return false;
  let changed = false;
  const delC = new Set(Array.isArray(extra.deleted_cats) ? extra.deleted_cats : []);
  if(delC.size){
    for(let i = CATEGORIES.length - 1; i >= 0; i--){
      if(delC.has(CATEGORIES[i].id)){ CATEGORIES.splice(i, 1); changed = true; }
    }
  }
  for(const cc of (extra.custom_categories || [])){
    if(delC.has(cc.id)) continue;
    if(!CATEGORIES.some(c => c.id === cc.id)){ CATEGORIES.push(cc); changed = true; }
  }
  const del = new Set(Array.isArray(extra.deleted_ids) ? extra.deleted_ids : []);
  if(del.size){
    for(let i = PRODUCTS.length - 1; i >= 0; i--){
      if(del.has(PRODUCTS[i].id)){ PRODUCTS.splice(i, 1); changed = true; }
    }
  }
  const ed = extra.edited_products || {};
  for(const p of PRODUCTS){
    if(ed[p.id]){ Object.assign(p, ed[p.id]); if(!Array.isArray(p.specs)) p.specs = []; changed = true; }
  }
  for(const cp of (extra.custom_products || [])){
    if(del.has(cp.id)) continue;
    const idx = PRODUCTS.findIndex(x => x.id === cp.id);
    const norm = { specs: [], ...cp };
    if(idx >= 0) PRODUCTS[idx] = { ...PRODUCTS[idx], ...norm };
    else PRODUCTS.push(norm);
    changed = true;
  }
  if(extra.settings && typeof extra.settings === "object"){
    const s = extra.settings;
    for(const k of ["phone","payTg","addr","channelUrl","channelName","igUrl","igName"]){
      if(s[k]) CONTACT[k] = s[k];
    }
    if(s.usdRate && !isNaN(Number(s.usdRate))) USD_RATE = Number(s.usdRate);
    if(s.hours){ T.uz.hoursV = s.hours; T.ru.hoursV = s.hours; }
    if(s.heroH){ T.uz.heroH = s.heroH; }
    if(s.heroSub){ T.uz.heroSub = s.heroSub; }
    applyLangChrome();
    changed = true;
  }
  if(Array.isArray(extra.news)){
    STORE_NEWS = extra.news;
    changed = true;
  }
  if(Array.isArray(extra.public_reviews)){
    STORE_REVIEWS = extra.public_reviews;
    changed = true;
  }
  if(Array.isArray(extra.active_promos)){
    ACTIVE_PROMOS = extra.active_promos;
  }
  if(extra.api_url && !STORE_API_URL){
    STORE_API_URL = String(extra.api_url).replace(/\/+$/, "");
  }
  return changed;
}

/* ─── Delivery Confirmation & Client Review (2-sided confirmation GUI) ─── */
let revOrderId = "", revStarsVal = 5;
function setRevStars(n){
  revStarsVal = Math.max(1, Math.min(5, n));
  const box = el("revStars");
  if(!box) return;
  box.innerHTML = [1,2,3,4,5].map(i =>
    `<button type="button" onclick="setRevStars(${i})" style="font-size:28px;border:0;background:transparent;cursor:pointer;opacity:${i<=revStarsVal?1:0.28};transform:${i<=revStarsVal?"scale(1.08)":"scale(1)"};transition:.15s">⭐</button>`
  ).join("");
}
function addRevTag(tag){
  const ta = el("revTxt");
  if(!ta) return;
  const cur = ta.value.trim();
  if(!cur.toLowerCase().includes(tag.toLowerCase())) ta.value = cur ? (cur + ", " + tag) : tag;
}
async function resolveStoreApi(){
  if(STORE_API_URL) return STORE_API_URL;
  try{
    const r = await fetch("store_extra.json?t=" + Date.now(), { cache: "no-store" });
    if(r.ok){ const ex = await r.json(); if(ex?.api_url) STORE_API_URL = String(ex.api_url).replace(/\/+$/, ""); }
  }catch(e){}
  return STORE_API_URL;
}
async function callClientApi(path, body){
  const base = await resolveStoreApi();
  if(!base) throw new Error("Server manzili topilmadi");
  const r = await fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, initData: tg ? tg.initData : "" }),
  });
  const j = await r.json().catch(() => ({}));
  if(!r.ok || j.ok === false) throw new Error(j.error || ("HTTP " + r.status));
  return j;
}
async function openDeliveryReview(oid){
  revOrderId = String(oid || "").trim();
  if(!revOrderId) return;
  el("revTitle").textContent = (lang==="ru"?"Подтверждение заказа №":"Buyurtmani tasdiqlash · №") + revOrderId;
  el("revSub").textContent = lang==="ru" ? "Получили ли вы заказ? Оцените качество и оставьте отзыв." : "Mahsulotlarni qabul qilib oldingizmi? Baho bering va fikringizni qoldiring.";
  el("revTxt").value = "";
  const box = el("revOrderBox");
  box.style.display = "none";
  setRevStars(5);
  el("revOv").classList.add("on");
  syncBackButton();
  try{
    const res = await callClientApi("/api/client/order-info", { oid: revOrderId });
    const o = res.order;
    if(o){
      box.style.display = "block";
      box.innerHTML = `<b>🧾 №${esc(o.order_id)}</b> · ${esc(o.total || "")}<br><span style="color:var(--fg-m)">${esc(o.created_at || "")}</span>` +
        (o.client_confirmed === 1 ? `<div style="color:#10B981;font-weight:700;margin-top:4px">✅ Allaqachon tasdiqlangan (${o.client_rating}⭐)</div>` : "");
      if(o.client_feedback) el("revTxt").value = o.client_feedback;
      if(o.client_rating) setRevStars(o.client_rating);
    }
  }catch(_){}
}
function closeReview(){ el("revOv").classList.remove("on"); syncBackButton(); }
async function submitClientReview(){
  const feedback = (el("revTxt").value || "").trim();
  if(feedback.length < 2){ toast(lang==="ru"?"Напишите короткий отзыв":"Iltimos, qisqacha fikringizni yozing"); return; }
  const btn = el("revConfirmBtn");
  btn.disabled = true;
  try{
    await callClientApi("/api/client/confirm-delivery", { oid: revOrderId, rating: revStarsVal, feedback });
    const loc = orders.find(x => String(x.id) === revOrderId);
    if(loc){ loc.reviewedRating = revStarsVal; loc.reviewedFeedback = feedback; store.set("orders", orders); }
    closeReview();
    hapticN("success");
    toast("✅ Tasdiqlandi va bahoingiz yuborildi! Rahmat!");
    if(profileSub === "orders") showOrders();
  }catch(e){
    toast("❌ " + e.message);
  }finally{
    btn.disabled = false;
  }
}
async function submitClientIssue(){
  const txt = (el("revTxt").value || "").trim();
  const reason = txt || (prompt(lang==="ru"?"Опишите проблему:":"Qanday muammo bor / nima yetib kelmadi?") || "").trim();
  if(!reason) return;
  try{
    await callClientApi("/api/client/report-issue", { oid: revOrderId, reason });
    closeReview();
    toast("📩 Xabaringiz menejerga yuborildi, tez orada bog'lanamiz");
  }catch(e){ toast("❌ " + e.message); }
}

/* ─── Wall Canvas Visualizer ─── */
let vizProdImg = null, vizBgImg = null, vizRoomTheme = "warm";
function openWallViz(pid){
  const p = prod(pid); if(!p || !p.img) return;
  el("vizTitle").textContent = "🎨 " + p.name;
  vizProdImg = new Image(); vizProdImg.onload = drawViz; vizProdImg.src = imgUrl(p.img);
  el("vizOv").classList.add("on"); syncBackButton(); drawViz();
}
function closeViz(){ el("vizOv").classList.remove("on"); syncBackButton(); }
function setVizRoom(mode){ vizRoomTheme = mode; vizBgImg = null; drawViz(); }
function uploadVizBg(inp){
  const f = inp.files && inp.files[0]; if(!f) return;
  const r = new FileReader(); r.onload = ev => { const im = new Image(); im.onload = () => { vizBgImg = im; drawViz(); }; im.src = ev.target.result; }; r.readAsDataURL(f);
}
function drawViz(){
  const cvs = el("vizCanvas"); if(!cvs) return;
  const ctx = cvs.getContext("2d"), W = cvs.width, H = cvs.height;
  ctx.clearRect(0, 0, W, H);
  if(vizBgImg){
    ctx.drawImage(vizBgImg, 0, 0, W, H);
  } else {
    const grd = ctx.createLinearGradient(0, 0, 0, H);
    if(vizRoomTheme === "dark"){ grd.addColorStop(0, "#1A2538"); grd.addColorStop(1, "#0E1726"); }
    else { grd.addColorStop(0, "#EFEAE0"); grd.addColorStop(1, "#DED6C5"); }
    ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = vizRoomTheme === "dark" ? "#0A101B" : "#C6A36A";
    ctx.fillRect(0, H - 56, W, 56); // floor strip
  }
  if(vizProdImg && vizProdImg.complete && vizProdImg.naturalWidth){
    const sz = Number(el("vizScale")?.value || 110);
    const alpha = Number(el("vizAlpha")?.value || 92) / 100;
    const cols = Math.min(6, Math.max(1, Math.floor((W - 80) / sz)));
    const rows = Math.min(3, Math.max(1, Math.floor((H - 110) / sz)));
    const startX = (W - cols * sz) / 2, startY = (H - 56 - rows * sz) / 2;
    ctx.save(); ctx.globalAlpha = alpha;
    for(let r = 0; r < rows; r++){
      for(let c = 0; c < cols; c++){
        ctx.drawImage(vizProdImg, startX + c * sz, startY + r * sz, sz - 2, sz - 2);
      }
    }
    ctx.restore();
  }
}
function loadDynamicPrices(){
  try{
    const q = "?t=" + Date.now();
    Promise.all([
      fetch("store_extra.json" + q, { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch("prices.json" + q, { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null),
    ]).then(([extra, pmap]) => {
      let changed = false;
      if(extra && applyStoreExtra(extra)) changed = true;
      if(pmap && applyPriceOverrides(pmap)) changed = true;
      if(changed){
        refreshAll();
        if(curTab==="home") renderHome();
      }
    }).catch(()=>{});
  }catch(e){}
}
function openMap(){ try{ if(tg&&tg.openLink){tg.openLink(CONTACT.mapUrl);return;} }catch(e){} window.open(CONTACT.mapUrl,"_blank"); }
function shareApp(){
  const url="https://t.me/"+CONTACT.tg.replace("@","");
  const txt=lang==="uz"?"🏛️ Universal Decor — premium dekor materiallari do'koni":"🏛️ Universal Decor — магазин премиум декор материалов";
  try{ if(tg&&tg.openTelegramLink){ tg.openTelegramLink("https://t.me/share/url?url="+encodeURIComponent(url)+"&text="+encodeURIComponent(txt)); return; } }catch(e){}
  try{ if(navigator.share){ navigator.share({title:"Universal Decor",text:txt,url}); return; } }catch(e){}
  copyText(url);
}

/* theme */
function applyTheme(){
  let dark;
  if(theme==="dark") dark=true; else if(theme==="light") dark=false;
  else dark = tg && tg.colorScheme ? tg.colorScheme==="dark" : matchMedia("(prefers-color-scheme:dark)").matches;
  document.documentElement.classList.toggle("dark",dark);
  const ti = el("themeIcon");
  if(ti) ti.innerHTML = dark ? ICO.sun : ICO.moon;
  try{ tg.setHeaderColor(dark?"#0E1726":"#FFFFFF"); tg.setBackgroundColor(dark?"#10151F":"#F6F2EA"); }catch(e){}
}
function toggleTheme(){ const cur=document.documentElement.classList.contains("dark"); theme=cur?"light":"dark"; store.set("theme",theme); applyTheme(); haptic("light"); }
function toggleLang(){
  lang = lang==="uz" ? "ru" : "uz";
  store.set("lang",lang);
  applyLangChrome();
  haptic("sel");
  go(curTab);
}

/* ═══════════ init ═══════════ */
function init(){
  try{ if(tg){ tg.ready(); tg.expand(); tg.enableClosingConfirmation&&tg.enableClosingConfirmation(); } }catch(e){}
  applyLangChrome();
  applyTheme();
  updateBadge();
  renderHome();
  updateFloatCart();
  loadDynamicPrices();

  document.querySelectorAll(".nb").forEach(n=>n.addEventListener("click",()=>go(n.dataset.tab)));
  el("themeBtn").addEventListener("click",toggleTheme);
  el("langBtn").addEventListener("click",toggleLang);
  el("menuBtn").addEventListener("click",()=>{ el("menuOv").classList.add("on"); setTimeout(()=>el("menu").classList.add("on"),10); });
  el("menuOv").addEventListener("click",closeMenu);
  function closeMenu(){ el("menu").classList.remove("on"); setTimeout(()=>el("menuOv").classList.remove("on"),150); }
  document.querySelectorAll(".mi").forEach(m=>m.addEventListener("click",()=>{ closeMenu();
    const a=m.dataset.m; if(a==="usta")openUsta(); if(a==="pay")openPayUpload(); if(a==="channel")openChannel(); if(a==="ig")openIg(); if(a==="share")shareApp(); if(a==="call")openTel(); if(a==="map")openMap(); if(a==="about")go("profile"); }));
  el("sheetOv").addEventListener("click",closeSheet);
  el("sheetX").addEventListener("click",closeSheet);
  el("callOv").addEventListener("click",closeTel);
  el("callCloseBtn").addEventListener("click",closeTel);
  el("callCopyBtn").addEventListener("click",()=>{ copyText(CONTACT.phone); closeTel(); });
  el("ustaOv").addEventListener("click",closeUsta);
  el("ustaCloseBtn").addEventListener("click",closeUsta);
  el("ustaSendBtn").addEventListener("click",submitUsta);

  try{ tg.BackButton.onClick(()=>{
    if(el("revOv") && el("revOv").classList.contains("on")){ closeReview(); return; }
    if(el("vizOv") && el("vizOv").classList.contains("on")){ closeViz(); return; }
    if(el("zoomOv").classList.contains("on")){ closeZoom(); return; }
    if(el("ustaOv").classList.contains("on")){ closeUsta(); return; }
    if(el("callOv").classList.contains("on")){ closeTel(); return; }
    if(el("sheet").classList.contains("on")){ closeSheet(); return; }
    if(profileSub){ renderProfile(); return; }
    const a=document.querySelector(".page.active")?.id;
    if(a==="p-checkout") go("cart"); else go("home");
  }); }catch(e){}
  try{ tg.onEvent("themeChanged",applyTheme); }catch(e){}
  matchMedia("(prefers-color-scheme:dark)").addEventListener("change",()=>{ if(!theme) applyTheme(); });

  const qRev = new URLSearchParams(location.search).get("review_oid");
  const h=(location.hash||"").replace("#","");
  if(qRev){ setTimeout(()=>openDeliveryReview(qRev), 80); }
  else if(h.startsWith("review=")){ setTimeout(()=>openDeliveryReview(decodeURIComponent(h.slice(7))), 80); }
  else if(["catalog","calc","cart","profile"].includes(h)) go(h);
  else if(h.startsWith("id=")){ const pid=h.slice(3); if(prod(pid)){ go("catalog"); setTimeout(()=>openSheet(pid),60); } }
}
document.addEventListener("DOMContentLoaded",init);
