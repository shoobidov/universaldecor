/* ═══ Universal Decor Mini App v3 — logic + animations ═══ */
"use strict";

const tg = window.Telegram ? window.Telegram.WebApp : null;
const IMG_V = "?v=30";
let STORE_API_URL = (new URLSearchParams(location.search).get("api") || ((location.protocol === "https:" && !/(^|\.)github\.io$/i.test(location.hostname)) ? location.origin : "")).replace(/\/+$/, ""); /* self-hosted (own HTTPS origin): API is same-origin; github.io mirror keeps the store_extra.json api_url / ?api= behaviour */
let STORE_NEWS = [];
let STORE_REVIEWS = [];
let STORE_WORKS = [];
let STORE_PARTNERS = [];
let USD_RATE = 0;
let ACTIVE_PROMOS = [];
let appliedPromo = null;

const UZ_REGIONS = {
  "Toshkent shahri": ["Chilonzor tumani", "Yunusobod tumani", "Mirzo Ulug'bek tumani", "Yakkasaroy tumani", "Shayxontohur tumani", "Olmazor tumani", "Sergeli tumani", "Uchtepa tumani", "Mirobod tumani", "Yashnobod tumani", "Bektemir tumani", "Yangihayot tumani"],
  "Toshkent viloyati": ["Qibray tumani", "Zangiota tumani", "Toshkent tumani", "Chirchiq shahri", "Olmaliq shahri", "Angren shahri", "Yangiyo'l shahri", "Nurafshon shahri", "Bo'stonliq tumani", "Parkent tumani", "Yuqori Chirchiq", "Boshqa tuman"],
  "Samarqand viloyati": ["Samarqand shahri", "Urgut tumani", "Kattaqo'rg'on", "Pastdarg'om", "Jomboy", "Bulung'ur", "Oqdaryo", "Boshqa tuman"],
  "Farg'ona viloyati": ["Farg'ona shahri", "Marg'ilon shahri", "Qo'qon shahri", "Quva", "Rishton", "Oltiariq", "Beshariq", "Boshqa tuman"],
  "Andijon viloyati": ["Andijon shahri", "Asaka tumani", "Shahrixon", "Xonobod", "Xo'jaobod", "Buloqboshi", "Boshqa tuman"],
  "Namangan viloyati": ["Namangan shahri", "Chust tumani", "Chortoq", "Pop", "Kosonsoy", "Uychi", "Boshqa tuman"],
  "Buxoro viloyati": ["Buxoro shahri", "Kogon", "G'ijduvon", "Vobkent", "Romitan", "Qorako'l", "Boshqa tuman"],
  "Xorazm viloyati": ["Urganch shahri", "Xiva shahri", "Xonqa", "Hazorasp", "Shovot", "Gurlan", "Boshqa tuman"],
  "Qashqadaryo viloyati": ["Qarshi shahri", "Shahrisabz", "Kitob", "G'uzor", "Koson", "Chiroqchi", "Boshqa tuman"],
  "Surxondaryo viloyati": ["Termiz shahri", "Denov", "Sherobod", "Boysun", "Jarqo'rg'on", "Qumqo'rg'on", "Boshqa tuman"],
  "Jizzax viloyati": ["Jizzax shahri", "Zomin", "G'allaorol", "Do'stlik", "Paxtakor", "Boshqa tuman"],
  "Sirdaryo viloyati": ["Guliston shahri", "Yangiyer", "Shirin", "Sirdaryo tumani", "Mirzaobod", "Boshqa tuman"],
  "Navoiy viloyati": ["Navoiy shahri", "Zarafshon", "Karmana", "Qiziltepa", "Nurota", "Boshqa tuman"],
  "Qoraqalpog'iston": ["Nukus shahri", "Xo'jayli", "To'rtko'l", "Beruniy", "Qo'ng'irot", "Boshqa tuman"]
};

function formatUzPhone(raw){
  let d = String(raw || "").replace(/\D/g, "");
  if(d.startsWith("00998")) d = d.slice(2);
  if(d.startsWith("998")) d = d.slice(3);
  d = d.slice(0, 9);
  let out = "+998";
  if(d.length > 0) out += " " + d.slice(0, 2);
  if(d.length > 2) out += " " + d.slice(2, 5);
  if(d.length > 5) out += " " + d.slice(5, 7);
  if(d.length > 7) out += " " + d.slice(7, 9);
  return d.length ? out : "+998 ";
}
function isValidUzPhone(raw){
  let d = String(raw || "").replace(/\D/g, "");
  if(d.startsWith("00998")) d = d.slice(2);
  if(d.length === 9) d = "998" + d;
  return d.length === 12 && d.startsWith("998");
}
function bindUzPhoneInput(inp){
  if(!inp || inp._uzBound) return;
  inp._uzBound = true;
  if(!inp.value || !inp.value.trim().startsWith("+998")) inp.value = formatUzPhone(inp.value);
  inp.addEventListener("focus", () => {
    if(!inp.value.trim()) inp.value = "+998 ";
  });
  inp.addEventListener("input", () => {
    inp.value = formatUzPhone(inp.value);
  });
}
function populateRegionSelects(regId, distId, curReg = "", curDist = ""){
  const rEl = el(regId), dEl = el(distId);
  if(!rEl || !dEl) return;
  const regs = Object.keys(UZ_REGIONS);
  const selReg = regs.includes(curReg) ? curReg : regs[0];
  rEl.innerHTML = regs.map(r => `<option value="${esc(r)}"${r === selReg ? " selected" : ""}>${esc(r)}</option>`).join("");
  const fillDists = (reg, targetDist = "") => {
    const dists = UZ_REGIONS[reg] || [];
    const selD = dists.includes(targetDist) ? targetDist : (dists[0] || "");
    dEl.innerHTML = dists.map(d => `<option value="${esc(d)}"${d === selD ? " selected" : ""}>${esc(d)}</option>`).join("");
  };
  fillDists(selReg, curDist);
  rEl.onchange = () => fillDists(rEl.value, "");
}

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
    mUsta:"Yetkazib berish", mPay:"Chek yuklash", mSeller:"Sotuvchiga murojaat", mChannel:"Telegram kanal", mIg:"Instagram",
    mShare:"Do'konni ulashish", mCall:"Qo'ng'iroq qilish", mMap:"Manzil (xarita)", mAbout:"Biz haqimizda",
    sellerAsk:"Sotuvchidan so'rash", sellerCardSub:"Savolingizni yozing — sotuvchi javob beradi",
    needPhone:"⚠️ Raqam +998 bilan boshlanib, 9 ta raqamdan iborat bo'lsin",
    zamerBtn:"🚚 Yetkazib berishni rasmiylashtirish",
    ustaTitle:"Yetkazib berish", ustaSub:"Yandex yoki xususiy transport orqali manzilingizga yetkazib beramiz.",
    ustaBtn:"🚚 Yetkazib berish", ustaCardSub:"Telefon va manzil qoldiring — tezda yetkazamiz",
    ustaOk:"✅ Yetkazib berish so'rovingiz yuborildi!",
    outOfStock:"Tugagan", unavailable:"Vaqtincha yo'q",
    payInfo:"To'lov uchun: +998 91 797 58 58 (Murod) · @universaldecorcall bilan bog'laning",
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
    needName:"⚠️ Ismingizni kiriting",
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
    mUsta:"Доставка", mPay:"Загрузить чек", mSeller:"Связаться с продавцом", mChannel:"Telegram канал", mIg:"Instagram",
    mShare:"Поделиться магазином", mCall:"Позвонить", mMap:"Адрес (карта)", mAbout:"О нас",
    sellerAsk:"Спросить продавца", sellerCardSub:"Напишите вопрос — продавец ответит",
    zamerBtn:"🚚 Оформить доставку",
    ustaTitle:"Заказать доставку", ustaSub:"Доставим через Яндекс или собственный транспорт.",
    ustaBtn:"🚚 Заказать доставку", ustaCardSub:"Оставьте телефон и адрес — мы доставим заказ",
    ustaOk:"✅ Заявка на доставку отправлена!",
    outOfStock:"Нет в наличии", unavailable:"Нет в наличии",
    payInfo:"Для оплаты свяжитесь: +998 91 797 58 58 (Мурод) · @universaldecorcall",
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
    needName:"⚠️ Введите имя", needPhone:"⚠️ Номер должен начинаться с +998 (9 цифр)",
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
    const modalOpen = el("trackOv")?.classList.contains("on") || el("chatOv")?.classList.contains("on") || el("ustaOv")?.classList.contains("on") || el("callOv")?.classList.contains("on") || el("revOv")?.classList.contains("on") || el("zoomOv")?.classList.contains("on");
    if(sheetOpen || modalOpen || profileSub || activePage !== "p-home") tg.BackButton.show();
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
  el("callNum").textContent = CONTACT.phone + " · Murod";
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

const PH = `<div class="pc-ph"><svg viewBox="0 0 80 80" fill="none"><rect x="14" y="20" width="52" height="12" rx="2" stroke="#C6A36A" stroke-width="2"/><rect x="14" y="36" width="52" height="12" rx="2" stroke="#C6A36A" stroke-width="2"/><rect x="14" y="52" width="36" height="8" rx="2" stroke="#C6A36A" stroke-width="1.8"/></svg></div>`;
const PHbig = `<div class="sheet-ph"><svg viewBox="0 0 80 80" fill="none"><rect x="14" y="20" width="52" height="12" rx="2" stroke="#C6A36A" stroke-width="2"/><rect x="14" y="36" width="52" height="12" rx="2" stroke="#C6A36A" stroke-width="2"/><rect x="14" y="52" width="36" height="8" rx="2" stroke="#C6A36A" stroke-width="1.8"/></svg></div>`;
const PHci = `<div class="ci-ph"><svg viewBox="0 0 60 60" fill="none"><rect x="10" y="16" width="40" height="9" rx="2" stroke="#C6A36A" stroke-width="1.8"/><rect x="10" y="29" width="40" height="9" rx="2" stroke="#C6A36A" stroke-width="1.8"/><rect x="10" y="42" width="26" height="6" rx="2" stroke="#C6A36A" stroke-width="1.6"/></svg></div>`;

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
const HERO_SLIDES = ["img/PR_registon.jpg","img/PR_qoya_240.jpg","img/PR_xiva.jpg","img/PR_sohil_tosh.jpg","img/PR_shaxrisabz.jpg","img/PR_navoiy.jpg"];
let heroIdx = 0, heroTimer = null;

function renderHome(){
  const featured = PRODUCTS.filter(p => p.img && !isProdOos(p)).slice(0, 10);
  const panels = PRODUCTS.filter(p => p.cat === "panel" && p.img).slice(0, 6);
  const heroTitleTop = lang === "ru" ? "Искусство" : "Nafis interyer";
  const heroTitleItalic = lang === "ru" ? "интерьера" : "kolleksiyasi";
  const featTitle = lang === "ru" ? "НОВИНКИ КОЛЛЕКЦИИ" : "YANGI TO'PLAM";
  const featSub = lang === "ru" ? "Отборные декоративные материалы для вашего дома" : "Uyingiz va loyihalaringiz uchun sara dekor materiallar";
  el("p-home").innerHTML = `
    <div class="hero-luxe">
      <div class="hero-top">
        <div class="hero-copy">
          <div class="hero-h">${esc(heroTitleTop)}<em>${esc(heroTitleItalic)}</em></div>
          <div class="hero-sub">${esc(t("heroSub"))}</div>
        </div>
        <div class="hero-showcase" onclick="go('catalog')">
          <div class="hero-track" id="heroTrack">
            ${HERO_SLIDES.map(s => `<div class="hero-slide"><img src="${imgUrl(s)}" alt=""></div>`).join("")}
          </div>
          <div class="hero-dots" id="heroDots">${HERO_SLIDES.map((_,i) => `<div class="hdot${i===0?" on":""}"></div>`).join("")}</div>
        </div>
      </div>
      <div class="hero-pills">
        <button class="hpill" type="button" onclick="go('catalog')"><b>${PRODUCTS.length}</b> ${lang==="ru"?"товаров":"mahsulot"}</button>
        <button class="hpill" type="button" onclick="openSellerChat('')">${lang==="ru"?"Консультация":"💬 Sotuvchi"}</button>
        <button class="hpill" type="button" onclick="openUsta()"><b>Tez</b> ${lang==="ru"?"доставка":"yetkazish"}</button>
      </div>
      <div class="home-search" onclick="go('catalog');setTimeout(()=>el('searchIn')?.focus(),90)">
        <svg viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.8"/><path d="M20 20l-3.5-3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
        <input readonly placeholder="${esc(t("search"))}">
      </div>
    </div>

    ${featured.length ? `
    <div class="sec">
      <div class="sec-h"><div class="sec-t">${featTitle}</div><div class="sec-cnt">01–${String(featured.length).padStart(2,"0")}</div></div>
      <div class="sec-sub">${featSub}</div>
    </div>
    <div class="hstrip" id="featStrip">
      ${featured.map((p, i) => cardHtml(p, i)).join("")}
    </div>` : ""}

    ${STORE_WORKS.length ? `
    <div class="sec">
      <div class="sec-h"><div class="sec-t">${lang==="ru"?"НАШИ РАБОТЫ":"BIZNING ISHLAR"}</div><div class="sec-cnt">${String(STORE_WORKS.length).padStart(2,"0")}</div></div>
      <div class="sec-sub">${lang==="ru"?"Реальные объекты, выполненные для клиентов":"Mijozlarimiz uchun bajarilgan haqiqiy loyihalar"}</div>
    </div>
    <div class="works-strip">
      ${STORE_WORKS.map(w => `<div class="work-c" onclick="openZoom('${esc(imgUrl(w.img))}')"><img src="${esc(imgUrl(w.img))}" loading="lazy" alt="${esc(w.title||"")}"><div class="work-cap">${w.title?`<b>${esc(w.title)}</b>`:""}${w.text?`<span>${esc(w.text)}</span>`:""}</div></div>`).join("")}
    </div>` : ""}

    ${partnersSectionHtml()}

    ${STORE_NEWS.length ? `
    <div class="sec">
      <div class="sec-h"><div class="sec-t">${lang==="ru"?"Новости и акции":"Yangiliklar"}</div></div>
    </div>
    <div class="news-strip" id="newsStrip">
      ${STORE_NEWS.map(n=>`<div class="news-c"><b>${esc(n.title)}</b><p>${esc(n.body)}</p></div>`).join("")}
    </div>` : ""}

    <div class="sec">
      <div class="sec-h"><div class="sec-t">${t("cats")}</div>
        <div class="sec-l" onclick="go('catalog')">${t("all")} →</div></div>
      <div class="cat-grid">
        ${CATEGORIES.map((c,i)=>{
          const n = PRODUCTS.filter(p=>p.cat===c.id).length;
          return `<div class="cat-c" onclick="openCat('${c.id}')">
            ${c.hero ? `<img src="${imgUrl(c.hero)}" alt="" decoding="async">` : ""}
            <div class="ov"></div><div class="ic">${catEm(c)}</div>
            <div class="txt"><div class="nm">${catName(c)}</div><div class="cnt">${n} ${t("pcs")}</div></div>
          </div>`;
        }).join("")}
      </div>
    </div>

    ${panels.length ? `
    <div class="sec">
      <div class="sec-h"><div class="sec-t">${t("popular")}</div>
        <div class="sec-l" onclick="openCat('panel')">${t("all")} →</div></div>
    </div>
    <div class="prod-grid">${panels.map((p,i)=>cardHtml(p,i)).join("")}</div>` : ""}

    <div class="sec">
      <div class="sec-h"><div class="sec-t">${lang==="ru"?"PDF Каталоги":"PDF Kataloglar"}</div></div>
    </div>
    <div class="news-strip">
      <div class="news-c" style="cursor:pointer" onclick="openPdf('docs/Universal_Decor_Katalog.pdf')"><b>📄 Universal Decor Katalog (PDF)</b><p>${lang==="ru"?"Тяга (UD), Фасад, Термопанель, Пенопласт, Полистирол — полный каталог":"Tyaga (UD), Fasad, Termopanel, Penoplast, Polisterol — to'liq katalog"}</p></div>
      <div class="news-c" style="cursor:pointer" onclick="openPdf('docs/Polurutan_Decor_Katalog.pdf')"><b>🏛 Polurutan Decor Katalog (PDF)</b><p>${lang==="ru"?"27 видов 3D полиуретановых панелей для стен (1.20×0.60, 2.40×0.80, 3×1.20)":"27 xil 3D polurutan dekor panellar to'plami (1.20×0.60, 2.40×0.80, 3×1.20)"}</p></div>
    </div>

    ${STORE_REVIEWS.length ? `
    <div class="sec">
      <div class="sec-h"><div class="sec-t">${lang==="ru"?"Отзывы клиентов":"Mijozlar fikrlari"}</div></div>
    </div>
    <div class="news-strip">
      ${STORE_REVIEWS.map(r=>`<div class="rev-c"><div style="font-size:12px;margin-bottom:4px">${"⭐".repeat(Math.max(1,Math.min(5,r.rating||5)))} <b style="font-size:12px">${esc(r.name||"Mijoz")}</b></div><p style="font-size:12px;color:var(--fg-m);line-height:1.4">"${esc(r.feedback)}"</p></div>`).join("")}
    </div>` : ""}
    <div style="height:14px"></div>
  `;
  enableHScroll(el("featStrip"));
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
               <svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>${t("add")}</button>`)}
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
      ${typeof p.stock_qty==="number"?`<div style="font-size:12px;margin-bottom:10px;font-weight:700;color:${p.stock_qty>5?"var(--muted-ok)":(p.stock_qty>0?"var(--accent2)":"var(--danger)")}">${p.stock_qty>0?`📦 ${lang==="ru"?"В наличии":"Omborda"}: ${p.stock_qty} ${t("units")[p.unit]||p.unit||"dona"}`:t("outOfStock")}</div>`:""}
      ${isAsk ? `<button class="cmod-sub prq-btn" id="prqBtn" type="button" onclick="requestPrice('${esc(p.id)}')">${prqSent(p.id) ? "\u2705 So'rov yuborilgan \u00b7 sotuvchi javob beradi" : "\ud83d\udce9 Narxini so'rash (1 bosish)"}</button>` : ""}
      <button class="cmod-sub" type="button" style="width:100%;margin-bottom:12px;background:var(--accent-soft);border-color:var(--accent);color:var(--accent2)" onclick="closeSheet();openSellerChat('${esc(p.name)}')">💬 ${t("sellerAsk")}</button>
      <div class="specs">${p.specs.map(s=>`<div class="row"><span class="k">${esc(s[0])}</span><span class="v">${esc(s[1])}</span></div>`).join("")}</div>
      ${prodDesc(p)?`<div class="sheet-sec-t">${t("descLabel")}</div><p class="sheet-desc">${esc(prodDesc(p))}</p>`:""}
      ${p.note?`<div class="sheet-note"><span>💡</span><span>${esc(p.note)}</span></div>`:""}
    </div>`;
  el("sheetFoot").innerHTML = renderSheetFoot(p,q);
  el("sheetOv").classList.add("on"); el("sheet").classList.add("on");
  syncBackButton();
}
function prqSent(pid){ try{ return Date.now() - (+localStorage.getItem("ud_prq_" + pid) || 0) < 6*3600e3; }catch(e){ return false; } }
async function requestPrice(pid){
  const p = prod(pid); if(!p) return;
  const btn = el("prqBtn");
  if(prqSent(pid)){ toast("\u2705 So'rovingiz yuborilgan \u2014 sotuvchi tez orada javob beradi"); return; }
  if(!(tg && tg.initData)){ closeSheet(); openSellerChat(p.name); return; }
  if(btn) btn.disabled = true;
  try{
    await callClientApi("/api/client/chat-send", { text: "\ud83d\udcb2 Narxini bilmoqchiman: " + p.name, product_name: p.name, price_request: true });
    try{ localStorage.setItem("ud_prq_" + pid, String(Date.now())); }catch(e){}
    hapticN("success");
    if(btn){ btn.textContent = "\u2705 So'rov yuborildi \u00b7 sotuvchi javob beradi"; }
    toast("\u2705 So'rovingiz sotuvchiga yuborildi");
  }catch(e){ toast("\u274c " + e.message); if(btn) btn.disabled = false; }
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
function persistCart(){ store.set("cart",cart); updateBadge(); updateFloatCart(); syncCartToServer(); }
let _cartSyncT = null;
function syncCartToServer(){
  if(!(tg && tg.initData)) return;
  clearTimeout(_cartSyncT);
  _cartSyncT = setTimeout(async () => {
    try{
      const ids = Object.keys(cart).filter(id => cart[id] > 0 && prod(id));
      const items = ids.map(id => ({ id, name: prod(id).name, qty: cart[id] }));
      const tot = ids.length ? String(fmtTotals(calcCartTotals(ids))).replace(/<[^>]*>/g, "") : "";
      await callClientApi("/api/client/cart-sync", { items, total_text: tot });
    }catch(e){}
  }, 2500);
}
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
    ["termo", "🏠 Termopanel"],
    ["lomboz", "🧱 Lomboz"],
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
          <div class="field"><label>${lang==="ru"?"Товар (смета)":"Mahsulot (narx smeta)"}</label><select id="cProdP">${calcProdOptionsHtml(["plintus","duro"])}</select></div>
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
        <div class="field"><label>${lang==="ru"?"Товар (смета)":"Mahsulot tanlash (smeta)"}</label><select id="cProdW">${calcProdOptionsHtml(["panel","polibeton","termopanel","fasad","duro"])}</select></div>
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
  } else if(calcMode === "termo"){
    cardHtmlBlock = `
      <div class="calc-card">
        <h3>🏠 Fasad termopanel hisobi</h3>
        <div class="sub">Tashqi devor yuzasi bo'yicha termopanel (kv.m) va yelim sarfi</div>
        <div class="field-row">
          <div class="field"><label>Devor uzunligi (m)</label><input type="text" inputmode="decimal" id="tpW" placeholder="12"></div>
          <div class="field"><label>Devor balandligi (m)</label><input type="text" inputmode="decimal" id="tpH" placeholder="6"></div>
        </div>
        <div class="field-row">
          <div class="field"><label>Oyna/eshik ayrish (m²)</label><input type="text" inputmode="decimal" id="tpDed" value="0"></div>
          <div class="field"><label>${t("reserve")} (%)</label><input type="text" inputmode="decimal" id="tpRsv" value="7"></div>
        </div>
        <div class="field"><label>Termopanel turi</label><select id="cProdT">${calcProdOptionsHtml(["termopanel"])}</select></div>
        <button class="btn-primary" onclick="calcTermo()">${t("calcBtn")}</button>
        <div class="calc-res" id="resTermo"></div>
      </div>`;
  } else if(calcMode === "lomboz"){
    cardHtmlBlock = `
      <div class="calc-card">
        <h3>🧱 Polisterol lomboz hisobi</h3>
        <div class="sub">1 qop: 5 sm — 2.5 m², 7 sm — 1.5 m², 10 sm — 1 m² ga yetadi</div>
        <div class="field-row">
          <div class="field"><label>Maydon (m²)</label><input type="text" inputmode="decimal" id="lzA" placeholder="40"></div>
          <div class="field"><label>Qalinlik</label><select id="lzT"><option value="5">5 sm (2.5 m²/qop)</option><option value="7">7 sm (1.5 m²/qop)</option><option value="10">10 sm (1 m²/qop)</option></select></div>
        </div>
        <div class="field"><label>${t("reserve")} (%)</label><input type="text" inputmode="decimal" id="lzRsv" value="5"></div>
        <div class="field"><label>Mahsulot</label><select id="cProdL">${calcProdOptionsHtml(["polibeton"])}</select></div>
        <button class="btn-primary" onclick="calcLomboz()">${t("calcBtn")}</button>
        <div class="calc-res" id="resLomboz"></div>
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
        <div class="field"><label>Kley yoki Podlojka mahsuloti</label><select id="cProdG">${calcProdOptionsHtml(["podlojka","penoshit","penoplast"])}</select></div>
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

function calcTermo(){
  const W=numVal("tpW"), H=numVal("tpH"), DED=Math.max(0,numVal("tpDed")||0), R=Math.max(0,numVal("tpRsv")||0);
  if(!(W>0 && H>0)){ haptic("rigid"); toast(t("calcNeedInputs")); return; }
  const area = Math.max(0.5, W*H - DED);
  const need = Math.ceil(area*(1+R/100));
  const glueBags = Math.max(1, Math.ceil(need/4));
  haptic("light");
  renderCalcResultBox("resTermo", {
    bigVal: String(need), unitLbl: "kv.m termopanel",
    hintLines: [`Sof yuza: ${area.toFixed(1)} m²`, `+${R}% zaxira`, `\ud83e\uddf4 Yelim \u2248 ${glueBags} qop`],
    pid: el("cProdT")?.value || "", qty: need, catId: "termopanel", catBtnLbl: "Termopanellar \u2192",
  });
}

function calcLomboz(){
  const A=numVal("lzA"), T=numVal("lzT")||5, R=Math.max(0,numVal("lzRsv")||0);
  if(!(A>0)){ haptic("rigid"); toast(t("calcNeedInputs")); return; }
  const cover = T>=10 ? 1 : (T>=7 ? 1.5 : 2.5);
  const need = Math.ceil(A*(1+R/100)/cover);
  haptic("light");
  renderCalcResultBox("resLomboz", {
    bigVal: String(need), unitLbl: "qop lomboz",
    hintLines: [`Maydon: ${A} m²`, `Qalinlik: ${T} sm`, `1 qop = ${cover} m²`, `+${R}% zaxira`],
    pid: el("cProdL")?.value || "", qty: need, catId: "polibeton", catBtnLbl: "Lomboz \u2192",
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
        <div class="irow" onclick="openSellerChat('')"><div class="i">💬</div><div class="t"><b>${t("mSeller")}</b><span>${t("sellerCardSub")}</span></div><div class="arr">›</div></div>
        <div class="irow" onclick="openUsta()"><div class="i">🚚</div><div class="t"><b>${t("ustaTitle")}</b><span>${t("ustaCardSub")}</span></div><div class="arr">›</div></div>
        <div class="irow" onclick="openPayUpload()"><div class="i">💳</div><div class="t"><b>${t("mPay")}</b><span>${t("payCardSub")}</span></div><div class="arr">›</div></div>
        <div class="irow" onclick="openTel()"><div class="i">📞</div><div class="t"><b>${t("phone")}</b><span>${CONTACT.phone} (Murod) · ${CONTACT.payTg || "@universaldecorcall"}</span></div><div class="arr">›</div></div>
        <div class="irow" onclick="openPdf('docs/Universal_Decor_Katalog.pdf')"><div class="i">📄</div><div class="t"><b>Universal Decor Katalog (PDF)</b><span>Tyaga (UD), Fasad, Termopanel, Polisterol</span></div><div class="arr">›</div></div>
        <div class="irow" onclick="openPdf('docs/Polurutan_Decor_Katalog.pdf')"><div class="i">🏛️</div><div class="t"><b>Polurutan Decor Katalog (PDF)</b><span>27 xil 3D polurutan dekor panellar</span></div><div class="arr">›</div></div>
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
    const canTrack = o.status !== "cancelled" && (o.status === "shipping" || o.status === "pending_client" || String(o.delivery_info || "").includes("Xususiy") || String(o.delivery_info || "").includes("🚚"));
    return `
      <div class="info-card" style="padding:12px 14px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px">
          <b style="font-size:14px">📦 №${esc(o.order_id)}</b>
          <span style="font-size:11px;font-weight:700;color:${stCol};background:var(--surf2);padding:3px 9px;border-radius:99px">${esc(stLbl)}</span>
        </div>
        <div style="font-size:12px;color:var(--fg-m);margin-bottom:6px">${esc(o.total || t("priceAsk"))} · ${esc(o.created_at || "")}</div>
        ${o.delivery_info ? `<div style="font-size:12px;color:var(--gold);font-weight:600;margin-bottom:6px">${esc(o.delivery_info)}</div>` : ""}
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          ${canTrack ? `<button class="cmod-sub" type="button" style="padding:6px 10px;font-size:11px;border-color:var(--accent);color:var(--accent2)" onclick="openLiveTrack('${esc(o.order_id)}')">🚕 Kuzatish</button>` : ""}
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
let coDeliveryMethod = "delivery"; // delivery | pickup | cargo
let coPayMethod = "cash"; // cash | card | bank

function setCoDelivery(m){
  coDeliveryMethod = m;
  document.querySelectorAll("[data-dm]").forEach(b => b.classList.toggle("on", b.dataset.dm === m));
  const box = el("coLocBox");
  if(box) box.style.display = m === "pickup" ? "none" : "block";
}
function setCoPay(pm){
  coPayMethod = pm;
  document.querySelectorAll("[data-pm]").forEach(b => b.classList.toggle("on", b.dataset.pm === pm));
  const hint = el("coPayHint");
  if(hint){
    hint.textContent = pm === "cash"
      ? (lang==="ru" ? "Оплата наличными при получении заказа" : "Buyurtmani qabul qilib olganingizda naqd pulda to'laysiz")
      : (pm === "card"
        ? (lang==="ru" ? "После заказа отправьте фото чека карты в чат бота" : "Buyurtmadan so'ng karta o'tkazma chekini botga yuklaysiz")
        : (lang==="ru" ? "Реквизиты и договор выставляются оператором" : "Operator hisob-faktura va rekvizitlarni yuboradi"));
  }
}

function renderCheckout(){
  const ids = Object.keys(cart).filter(id=>cart[id]>0&&prod(id));
  if(!ids.length){ go("cart"); return; }
  const totals = calcCartTotals(ids);
  const items = ids.map(id=>{ const p=prod(id),q=cart[id];
    return `<div class="specs" style="margin-bottom:8px"><div class="row"><span class="k">${esc(p.name)} × ${q}</span><span class="v">${esc(linePriceStr(p,q))}</span></div></div>`; }).join("");
  const saved = store.get("profileInfo",{});
  if(saved.deliveryMethod) coDeliveryMethod = saved.deliveryMethod;
  if(saved.payMethod) coPayMethod = saved.payMethod;
  const dmBtns = [
    ["delivery", lang==="ru"?"🚚 Доставка":"🚚 Yetkazib berish"],
    ["pickup", lang==="ru"?"🏬 Самовывоз":"🏬 Olib ketish"],
    ["cargo", lang==="ru"?"🚛 Регион / Фура":"🚛 Viloyatga"],
  ].map(([k, l]) => `<button type="button" class="opt-pill${coDeliveryMethod===k?" on":""}" data-dm="${k}" onclick="setCoDelivery('${k}')">${l}</button>`).join("");
  const pmBtns = [
    ["cash", lang==="ru"?"💵 Наличные":"💵 Naqd"],
    ["card", lang==="ru"?"💳 Карта":"💳 Karta orqali"],
    ["bank", lang==="ru"?"🏦 Перечисление":"🏦 Hisob raqam"],
  ].map(([k, l]) => `<button type="button" class="opt-pill${coPayMethod===k?" on":""}" data-pm="${k}" onclick="setCoPay('${k}')">${l}</button>`).join("");

  el("p-checkout").innerHTML = `
    <div class="lp-hdr"><button class="bk" onclick="go('cart')"><svg viewBox="0 0 24 24" fill="none"><path d="M15 6l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div><h2>${t("coH")}</h2></div></div>
    <div class="co-form">
      <div class="field"><label>${t("coName")} *</label><input id="coName" placeholder="${t("coName")}" value="${esc(saved.name||"")}"></div>
      <div class="field"><label>${t("coPhone")} (+998) *</label><input id="coPhone" type="tel" inputmode="numeric" maxlength="17" placeholder="+998 90 123 45 67" value="${esc(formatUzPhone(saved.phone||""))}"></div>

      <label style="display:block;font-size:11.5px;font-weight:700;color:var(--fg-m);margin-bottom:5px">${lang==="ru"?"Способ получения":"Yetkazib berish usuli"}</label>
      <div class="opt-grid">${dmBtns}</div>

      <div id="coLocBox" style="display:${coDeliveryMethod==="pickup"?"none":"block"}">
        <div class="field-row">
          <div class="field"><label>${lang==="ru"?"Область / Город":"Shahar / Viloyat"}</label><select id="coReg"></select></div>
          <div class="field"><label>${lang==="ru"?"Район / Город":"Tuman / Shahar"}</label><select id="coDist"></select></div>
        </div>
        <div class="field"><label>${lang==="ru"?"Уточните адрес (улица, дом, ориентир)":"Aniqroq manzilni kiriting (ko'cha, uy, mo'ljal)"} *</label><input id="coAddr" placeholder="${lang==="ru"?"Например: Чиланзар 9-кв, дом 12":"Masalan: Chilonzor 9-kvartal, 12-uy, mo'ljal..."}" value="${esc(saved.addressDetail||saved.addr||"")}"></div>
      </div>

      <label style="display:block;font-size:11.5px;font-weight:700;color:var(--fg-m);margin-bottom:5px">${lang==="ru"?"Способ оплаты":"To'lov usulini tanlang"}</label>
      <div class="opt-grid">${pmBtns}</div>
      <div id="coPayHint" style="font-size:11.5px;color:var(--fg-m);margin:-4px 0 12px"></div>

      <div class="field"><label>${t("coComment")}</label><textarea id="coComment" rows="2" style="resize:none">${esc(saved.comment||"")}</textarea></div>
      <div class="sec-t" style="font-size:14px;margin:12px 0 8px">${t("coItems")}</div>
      ${items}
      <div class="field" style="display:flex;gap:8px;align-items:flex-end;margin-top:8px">
        <div style="flex:1"><label>${lang==="ru"?"Промокод":"Promokod (ixtiyoriy)"}</label><input id="coPromo" value="${esc(appliedPromo?appliedPromo.code:"")}" placeholder="DEKOR10"></div>
        <button class="cmod-sub" type="button" style="padding:11px 16px" onclick="applyCartPromo()">${lang==="ru"?"Применить":"Qo'llash"}</button>
      </div>
      ${appliedPromo?`<div style="font-size:12px;color:var(--muted-ok);font-weight:700;margin-bottom:6px">🎟 ${esc(appliedPromo.code)} (-${appliedPromo.discount_pct}%)</div>`:""}
      <div class="cart-tot" style="padding:4px 2px"><span>${t("total")}</span><b>${fmtTotals(totals)}</b></div>
      ${totals.hasAsk?`<div class="cart-note" style="margin-bottom:12px">${t("cartNote")}</div>`:""}
      <button class="btn-primary" id="coSubmit" style="margin-bottom:20px">${t("coSubmit")}</button>
    </div>`;
  bindUzPhoneInput(el("coPhone"));
  populateRegionSelects("coReg", "coDist", saved.region || "", saved.district || "");
  setCoPay(coPayMethod);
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
  const pmMap = { cash: "💵 Naqd", card: "💳 Karta orqali", bank: "🏦 Hisob raqam orqali" };
  return [
    `#BUYURTMA №${order.id}`,
    `👤 ${order.name}`,
    `📞 ${order.phone}`,
    order.addr ? `📍 ${order.addr}` : null,
    `💳 To'lov: ${pmMap[order.pay_method] || "💵 Naqd"}`,
    order.comment ? `💬 ${order.comment}` : null,
    order.promo ? `🎟 Promokod ${order.promo}` : null,
    ``,
    ...lines,
    ``,
    `💰 Jami: ${order.total}`
  ].filter(v => v !== null).join("\n");
}

async function submitOrder(){
  const name = el("coName").value.trim();
  const phoneRaw = el("coPhone").value.trim();
  const region = el("coReg")?.value || "";
  const district = el("coDist")?.value || "";
  const addressDetail = (el("coAddr")?.value || "").trim();
  const comment = el("coComment").value.trim();
  if(!name){ toast(t("needName")); el("coName").focus(); hapticN("error"); return; }
  if(!isValidUzPhone(phoneRaw)){ toast(t("needPhone")); el("coPhone").focus(); hapticN("error"); return; }
  const phone = formatUzPhone(phoneRaw);
  const fullAddr = coDeliveryMethod === "pickup"
    ? "Do'kondan olib ketish (Samovizov)"
    : [region, district, addressDetail].filter(Boolean).join(", ");
  if(coDeliveryMethod !== "pickup" && !addressDetail){
    toast(lang==="ru"?"Уточните адрес":"Aniqroq manzilni kiriting (ko'cha, uy)");
    el("coAddr")?.focus(); hapticN("error"); return;
  }
  const savedGeo = store.get("profileInfo", {});
  const gLat = _clientGeo?.lat || Number(savedGeo.lat || 0) || 0;
  const gLon = _clientGeo?.lon || Number(savedGeo.lon || 0) || 0;
  store.set("profileInfo", {
    name, phone, region, district, addressDetail, addr: fullAddr,
    deliveryMethod: coDeliveryMethod, payMethod: coPayMethod, comment,
    lat: gLat, lon: gLon,
  });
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
    name, phone, region, district, address_detail: addressDetail,
    delivery_method: coDeliveryMethod, pay_method: coPayMethod,
    addr: fullAddr, comment, items,
    lat: gLat, lon: gLon,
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
    const strip = el("featStrip");
    if(strip){ const feat=PRODUCTS.filter(p=>p.img&&!isProdOos(p)).slice(0,10); strip.innerHTML=feat.map((p,i)=>cardHtml(p,i)).join(""); }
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
function openPdf(rel){
  const url = new URL(rel, location.href).href;
  try{ if(tg && tg.openLink){ tg.openLink(url); return; } }catch(e){}
  window.open(url, "_blank");
}
function openZamer(){ openUsta(); }
function openUsta(){
  const saved = store.get("profileInfo",{});
  el("ustaTitle").textContent = t("ustaTitle");
  el("ustaSub").textContent = lang==="ru" ? "Выберите город/область и район доставки" : "Shahar / viloyat, tuman va aniq manzilni kiriting";
  el("uNameLbl").textContent = t("coName") + " *";
  el("uPhoneLbl").textContent = t("coPhone") + " (+998) *";
  el("uAddrLbl").textContent = lang==="ru" ? "Уточните адрес (улица, дом)" : "Aniqroq manzilni kiriting";
  el("ustaSendBtn").textContent = t("ustaBtn");
  el("ustaCloseBtn").textContent = t("close");
  el("uName").value = saved.name || "";
  el("uPhone").value = formatUzPhone(saved.phone || "");
  el("uAddr").value = saved.addressDetail || saved.addr || "";
  bindUzPhoneInput(el("uPhone"));
  populateRegionSelects("uReg", "uDist", saved.region || "", saved.district || "");
  el("ustaOv").classList.add("on");
  syncBackButton();
}
function closeUsta(){ el("ustaOv").classList.remove("on"); syncBackButton(); }
async function submitUsta(){
  const name = el("uName").value.trim(), phoneRaw = el("uPhone").value.trim();
  const region = el("uReg")?.value || "", district = el("uDist")?.value || "", addrDet = el("uAddr").value.trim();
  if(!name){ toast(t("needName")); el("uName").focus(); hapticN("error"); return; }
  if(!isValidUzPhone(phoneRaw)){ toast(t("needPhone")); el("uPhone").focus(); hapticN("error"); return; }
  const phone = formatUzPhone(phoneRaw);
  const addr = [region, district, addrDet].filter(Boolean).join(", ");
  const prev = store.get("profileInfo",{});
  const gLat = _clientGeo?.lat || Number(prev.lat || 0) || 0;
  const gLon = _clientGeo?.lon || Number(prev.lon || 0) || 0;
  store.set("profileInfo",{...prev, name, phone, region, district, addressDetail: addrDet, addr, lat: gLat, lon: gLon});
  const dateStr = new Date().toLocaleDateString("ru-RU");
  if(tg && tg.initData){
    const btn = el("ustaSendBtn");
    if(btn){ btn.disabled = true; }
    try{
      const apiRes = await callClientApi("/api/client/submit-delivery", { name, phone, region, district, address_detail: addrDet, addr, date: dateStr, lat: gLat, lon: gLon });
      if(apiRes && apiRes.ok){
        if(btn){ btn.disabled = false; }
        toast(t("orderOk"));
        closeUsta();
        hapticN("success");
        return;
      }
    }catch(e){ toast("❌ " + e.message); }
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
  if(Array.isArray(extra.works)){
    STORE_WORKS = extra.works;
    changed = true;
  }
  if(Array.isArray(extra.partners)){
    STORE_PARTNERS = extra.partners;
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
  const reason = txt;
  if(!reason){ toast(lang==="ru"?"Опишите проблему в поле выше":"Muammoni yuqoridagi maydonga yozing"); el("revTxt")?.focus(); return; }
  try{
    await callClientApi("/api/client/report-issue", { oid: revOrderId, reason });
    closeReview();
    toast("📩 Xabaringiz menejerga yuborildi, tez orada bog'lanamiz");
  }catch(e){ toast("❌ " + e.message); }
}

/* ─── Jonli kuzatish (Yandex-style Live Delivery Map & Proof Photos) ─── */
let _clientGeo = null;
function _prefillGeoIfGranted(){
  try{
    const saved = store.get("profileInfo", {});
    if(saved && typeof saved.lat === "number" && saved.lat) _clientGeo = { lat: saved.lat, lon: saved.lon };
    if(!navigator.geolocation || !navigator.permissions || typeof navigator.permissions.query !== "function") return;
    navigator.permissions.query({ name: "geolocation" }).then(res => {
      if(res.state === "granted"){
        navigator.geolocation.getCurrentPosition(pos => {
          const lat = Number(pos.coords.latitude || 0), lon = Number(pos.coords.longitude || 0);
          if(lat && lon){
            _clientGeo = { lat, lon };
            const p = store.get("profileInfo", {});
            store.set("profileInfo", { ...p, lat, lon });
          }
        }, ()=>{}, { maximumAge: 180000, timeout: 4000 });
      }
    }).catch(()=>{});
  }catch(_){}
}

let _trkOid = "";
let _trkTimer = null;
let _trkMap = null;
let _trkCarMarker = null;
let _trkRouteLine = null;
let _trkDoneLine = null;
let _trkFitted = false;
let _trkAnimRaf = 0;
let _trkCurPos = null;

function _clearTrackResources(){
  if(_trkTimer){ clearInterval(_trkTimer); _trkTimer = null; }
  if(_trkAnimRaf){ cancelAnimationFrame(_trkAnimRaf); _trkAnimRaf = 0; }
  if(_trkMap){ try{ _trkMap.remove(); }catch(_){} _trkMap = null; }
  _trkCarMarker = null;
  _trkRouteLine = null;
  _trkDoneLine = null;
  _trkFitted = false;
  _trkCurPos = null;
}

function _animateTrackCar(toLat, toLon){
  if(!_trkCarMarker){ _trkCurPos = [toLat, toLon]; return; }
  if(!_trkCurPos || (Math.abs(_trkCurPos[0] - toLat) < 1e-6 && Math.abs(_trkCurPos[1] - toLon) < 1e-6)){
    _trkCarMarker.setLatLng([toLat, toLon]);
    _trkCurPos = [toLat, toLon];
    return;
  }
  if(_trkAnimRaf){ cancelAnimationFrame(_trkAnimRaf); _trkAnimRaf = 0; }
  const fromLat = _trkCurPos[0], fromLon = _trkCurPos[1];
  const t0 = performance.now(), dur = 1100;
  const tick = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const lat = fromLat + (toLat - fromLat) * e;
    const lon = fromLon + (toLon - fromLon) * e;
    _trkCurPos = [lat, lon];
    if(_trkCarMarker) _trkCarMarker.setLatLng(_trkCurPos);
    if(p < 1) _trkAnimRaf = requestAnimationFrame(tick);
    else _trkAnimRaf = 0;
  };
  _trkAnimRaf = requestAnimationFrame(tick);
}

function closeTrackModal(){
  _clearTrackResources();
  _trkOid = "";
  const ov = el("trackOv");
  if(ov) ov.classList.remove("on");
  syncBackButton();
}

function openLiveTrack(oid){
  _clearTrackResources();
  _trkOid = String(oid || "").trim();
  if(!_trkOid) return;
  if(el("trkTitle")) el("trkTitle").textContent = "🚕 Buyurtma №" + _trkOid;
  if(el("trkStatusTxt")) el("trkStatusTxt").textContent = "⏳ Yuklanmoqda...";
  if(el("trkEtaTxt")) el("trkEtaTxt").textContent = "—";
  if(el("trkDrvBox")) el("trkDrvBox").innerHTML = "";
  if(el("trkPhotos")) el("trkPhotos").innerHTML = "";
  if(el("trkMapBox")) el("trkMapBox").innerHTML = "";
  const ov = el("trackOv");
  if(ov) ov.classList.add("on");
  syncBackButton();
  setTimeout(() => { _refreshTrackPoll(); }, 70);
  _trkTimer = setInterval(_refreshTrackPoll, 4000);
}

async function _refreshTrackPoll(){
  if(!_trkOid || !el("trackOv")?.classList.contains("on")) return;
  if(!(tg && tg.initData)){
    if(el("trkStatusTxt")) el("trkStatusTxt").textContent = "ℹ️ Jonli kuzatish Telegram ichida ishlaydi";
    if(_trkTimer){ clearInterval(_trkTimer); _trkTimer = null; }
    return;
  }
  try{
    const res = await callClientApi("/api/client/track-order", { oid: _trkOid });
    const tr = res && res.tracking;
    if(!tr) return;

    const stTxt = tr.status === "done"
      ? "✅ Yetkazildi va tasdiqlandi"
      : tr.status === "pending_client"
      ? "📦 Manzilga yetib keldi!"
      : tr.tracking_active
      ? "🚕 Haydovchi yo'lda (jonli)"
      : tr.status === "shipping"
      ? "🚚 Haydovchiga biriktirildi"
      : (LIVE_STATUS_UZ[tr.status]?.[0] || tr.status || "⏳ Jarayonda");
    if(el("trkStatusTxt")) el("trkStatusTxt").textContent = stTxt;

    let etaStr = "—";
    if(tr.status === "done" || tr.status === "pending_client") etaStr = "🏁 Yetib keldi";
    else if(typeof tr.eta_min === "number" && tr.tracking_active) etaStr = `~${tr.eta_min} daq · ${tr.distance_km ?? "?"} km`;
    else if(typeof tr.distance_km === "number") etaStr = `${tr.distance_km} km`;
    if(el("trkEtaTxt")) el("trkEtaTxt").textContent = etaStr;

    const telHref = String(tr.driver_phone || "").replace(/[^\d+]/g, "");
    const drvParts = [];
    if(tr.driver_name || tr.driver_car){
      drvParts.push(`<div><b>🚖 ${esc(tr.driver_name || "Haydovchi")}</b>${tr.driver_car ? " · " + esc(tr.driver_car) : ""}</div>`);
    } else if(tr.delivery_info){
      drvParts.push(`<div><b>🚚 ${esc(tr.delivery_info)}</b></div>`);
    }
    if(tr.dest?.addr){
      drvParts.push(`<div style="margin-top:3px">📍 Manzil: ${esc(tr.dest.addr)}${tr.dest.exact === false ? " (taxminiy)" : ""}</div>`);
    }
    if(tr.tracking_updated_at){
      drvParts.push(`<div style="font-size:11px;opacity:.75;margin-top:2px">🕒 GPS yangilangan: ${esc(tr.tracking_updated_at)}</div>`);
    }
    if(telHref){
      drvParts.push(`<a class="cmod-sub" style="margin-top:8px;padding:8px 12px;font-size:12.5px" href="tel:${esc(telHref)}">📞 Haydovchi: ${esc(tr.driver_phone)}</a>`);
    }
    if(tr.status === "pending_client"){
      drvParts.push(`<button class="btn-primary" type="button" style="margin-top:8px;padding:10px;font-size:13px" data-oid="${esc(_trkOid)}" onclick="const id=this.dataset.oid;closeTrackModal();openDeliveryReview(id)">⭐ Qabul qildim / Tasdiqlash</button>`);
    }
    if(el("trkDrvBox")) el("trkDrvBox").innerHTML = drvParts.join("");

    const apiBase = ((await resolveStoreApi()) || STORE_API_URL || "").replace(/\/+$/, "");
    const phCards = [];
    if(tr.pickup_photo && apiBase){
      const src = apiBase + "/api/uploads/" + encodeURIComponent(tr.pickup_photo);
      phCards.push(`<div class="trk-ph"><b>📸 Yuk olingan</b><img src="${esc(src)}" data-src="${esc(src)}" onclick="openZoom(this.dataset.src)" alt="Yuk"></div>`);
    }
    if(tr.delivery_photo && apiBase){
      const src = apiBase + "/api/uploads/" + encodeURIComponent(tr.delivery_photo);
      phCards.push(`<div class="trk-ph"><b>✅ Topshirilgan</b><img src="${esc(src)}" data-src="${esc(src)}" onclick="openZoom(this.dataset.src)" alt="Topshirildi"></div>`);
    }
    if(el("trkPhotos")){
      el("trkPhotos").innerHTML = phCards.length ? `<div class="trk-photos">${phCards.join("")}</div>` : "";
    }

    const A = [Number(tr.origin?.lat || 41.3770856), Number(tr.origin?.lon || 69.3858812)];
    const B = [Number(tr.dest?.lat || 41.311081), Number(tr.dest?.lon || 69.279737)];
    const C = [Number(tr.car?.lat || A[0]), Number(tr.car?.lon || A[1])];

    if(typeof L !== "undefined" && el("trkMapBox")){
      if(!_trkMap){
        _trkMap = L.map("trkMapBox", { zoomControl: true });
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OSM" }).addTo(_trkMap);
        const mkPin = (lbl) => L.divIcon({ className: "ud-pin", html: lbl, iconSize: [24, 24], iconAnchor: [12, 12] });
        const mkCar = () => L.divIcon({ className: "ud-car-ic", html: "🚕", iconSize: [28, 28], iconAnchor: [14, 14] });
        L.marker(A, { icon: mkPin("A") }).addTo(_trkMap).bindPopup(esc(tr.origin?.addr || "Universal Decor ombori"));
        L.marker(B, { icon: mkPin("B") }).addTo(_trkMap).bindPopup(esc(tr.dest?.addr || "Mijoz manzili"));
        _trkDoneLine = L.polyline([A, C], { color: "#10B981", weight: 4, opacity: 0.85 }).addTo(_trkMap);
        _trkRouteLine = L.polyline([C, B], { color: "#C6A36A", weight: 4, dashArray: "7 6" }).addTo(_trkMap);
        _trkCarMarker = L.marker(C, { icon: mkCar(), zIndexOffset: 500 }).addTo(_trkMap);
        _trkCurPos = C;
        _trkMap.fitBounds(L.latLngBounds([A, B, C]), { padding: [32, 32] });
        _trkFitted = true;
        setTimeout(() => { try{ _trkMap && _trkMap.invalidateSize(); }catch(_){} }, 120);
      } else {
        _animateTrackCar(C[0], C[1]);
        if(_trkDoneLine) _trkDoneLine.setLatLngs([A, C]);
        if(_trkRouteLine) _trkRouteLine.setLatLngs([C, B]);
        if(!_trkFitted){
          _trkMap.fitBounds(L.latLngBounds([A, B, C]), { padding: [32, 32] });
          _trkFitted = true;
        }
      }
    } else if(el("trkMapBox") && !el("trkMapBox").dataset.fallback){
      el("trkMapBox").dataset.fallback = "1";
      el("trkMapBox").innerHTML = `<div style="padding:18px;font-size:12.5px;color:var(--fg-m)">🗺 A (${esc(tr.origin?.addr || "Ombor")}) → 🚕 → B (${esc(tr.dest?.addr || "Manzil")})<br>Masofa: <b>${tr.distance_km ?? "?"} km</b></div>`;
    }

    if(tr.status === "done" && _trkTimer){
      clearInterval(_trkTimer);
      _trkTimer = null;
    }
  }catch(e){
    if(el("trkStatusTxt") && el("trkStatusTxt").textContent.includes("Yuklanmoqda")){
      el("trkStatusTxt").textContent = "⚠️ " + (e.message || "Ma'lumot olinmadi");
    }
  }
}

/* ─── Sotuvchiga murojaat (Live Seller Inquiry) ─── */
let _chatProductName = "";
async function openSellerChat(productName = ""){
  _chatProductName = String(productName || "").trim();
  const tagBox = el("chatProdTag");
  if(tagBox){
    if(_chatProductName){ tagBox.textContent = "🏷 " + _chatProductName; tagBox.style.display = "block"; }
    else { tagBox.style.display = "none"; }
  }
  const saved = store.get("profileInfo", {});
  if(el("chatPhone")){
    el("chatPhone").value = formatUzPhone(saved.phone || "");
    bindUzPhoneInput(el("chatPhone"));
  }
  if(el("chatMsgIn") && _chatProductName && !el("chatMsgIn").value.trim()){
    el("chatMsgIn").value = `${_chatProductName} bo'yicha ma'lumot olmoqchi edim.`;
  }
  el("chatOv").classList.add("on");
  syncBackButton();
  const histEl = el("chatHist");
  if(histEl && tg && tg.initData){
    try{
      const res = await callClientApi("/api/client/chat", {});
      const msgs = res.messages || [];
      if(msgs.length){
        histEl.style.display = "flex";
        histEl.innerHTML = msgs.slice(-12).map(m => {
          const isMe = m.sender_role === "customer";
          return `<div class="cbub ${isMe?"me":"st"}">${esc(m.text || "")}<small>${isMe?"Siz":"Sotuvchi"} · ${esc((m.created_at||"").slice(11,16))}</small></div>`;
        }).join("");
        histEl.scrollTop = histEl.scrollHeight;
      } else histEl.style.display = "none";
    }catch(_){ if(histEl) histEl.style.display = "none"; }
  } else if(histEl) histEl.style.display = "none";
}
function closeSellerChat(){ el("chatOv").classList.remove("on"); syncBackButton(); }
function fillChatChip(txt){
  const ta = el("chatMsgIn"); if(!ta) return;
  ta.value = _chatProductName ? `${_chatProductName}: ${txt}` : txt;
  ta.focus();
}
async function submitSellerChat(){
  const text = (el("chatMsgIn")?.value || "").trim();
  if(!text){ toast("Savolingizni yozing"); el("chatMsgIn")?.focus(); return; }
  const phRaw = (el("chatPhone")?.value || "").trim();
  const phDigits = phRaw.replace(/\D/g, "");
  let phone = "";
  if(phDigits.length > 3){
    if(!isValidUzPhone(phRaw)){ toast(t("needPhone")); el("chatPhone")?.focus(); return; }
    phone = formatUzPhone(phRaw);
  }
  if(tg && tg.initData){
    const btn = el("chatSendBtn"); if(btn) btn.disabled = true;
    try{
      await callClientApi("/api/client/chat-send", { text, product_name: _chatProductName, phone });
      if(el("chatMsgIn")) el("chatMsgIn").value = "";
      hapticN("success");
      toast("✅ Murojaatingiz sotuvchiga yuborildi!");
      await openSellerChat(_chatProductName);
    }catch(e){ toast("❌ " + e.message); }
    finally{ if(btn) btn.disabled = false; }
    return;
  }
  const botUser = CONTACT.tg.replace("@","");
  const msg = (_chatProductName ? `🏷 ${_chatProductName}\n` : "") + (phone ? `📞 ${phone}\n` : "") + text;
  const url = "https://t.me/" + botUser + "?text=" + encodeURIComponent(msg);
  closeSellerChat();
  try{ if(tg && tg.openTelegramLink){ tg.openTelegramLink(url); return; } }catch(e){}
  window.open(url, "_blank");
}

function applyLiveCatalogPayload(catData){
  if(!catData || !Array.isArray(catData.products)) return false;
  if(Array.isArray(catData.categories) && catData.categories.length){
    const prevCats = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));
    CATEGORIES.splice(0, CATEGORIES.length, ...catData.categories.map(c => ({ ...(prevCats[c.id] || {}), ...c })));
  }
  const prevProds = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));
  PRODUCTS.splice(0, PRODUCTS.length, ...catData.products.map(p => ({ specs: [], ...(prevProds[p.id] || {}), ...p })));
  if(catData.settings && typeof catData.settings === "object"){
    for(const k of ["phone","payTg","addr","channelUrl","channelName","igUrl","igName"]){
      if(catData.settings[k]) CONTACT[k] = catData.settings[k];
    }
    if(catData.settings.usdRate && !isNaN(Number(catData.settings.usdRate))) USD_RATE = Number(catData.settings.usdRate);
    if(catData.settings.hours){ T.uz.hoursV = catData.settings.hours; T.ru.hoursV = catData.settings.hours; }
    applyLangChrome();
  }
  if(Array.isArray(catData.news)) STORE_NEWS = catData.news;
  if(Array.isArray(catData.public_reviews)) STORE_REVIEWS = catData.public_reviews;
  if(Array.isArray(catData.works)) STORE_WORKS = catData.works;
  if(Array.isArray(catData.partners)) STORE_PARTNERS = catData.partners;
  if(Array.isArray(catData.active_promos)) ACTIVE_PROMOS = catData.active_promos;
  return true;
}

function loadDynamicPrices(){
  try{
    const q = "?t=" + Date.now();
    Promise.all([
      fetch("store_extra.json" + q, { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch("prices.json" + q, { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null),
    ]).then(async ([extra, pmap]) => {
      let changed = false;
      if(extra && applyStoreExtra(extra)) changed = true;
      if(pmap && applyPriceOverrides(pmap)) changed = true;
      const apiBase = await resolveStoreApi();
      if(apiBase){
        try{
          const r = await fetch(apiBase + "/api/public/catalog" + q, { cache: "no-store" });
          if(r.ok){
            const live = await r.json();
            if(live && live.ok && applyLiveCatalogPayload(live)) changed = true;
          }
        }catch(_){}
      }
      if(changed){
        refreshAll();
        if(curTab==="home") renderHome();
        if(curTab==="catalog") renderCatalog();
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
  const dark = theme === "light" ? false : true;
  document.documentElement.classList.toggle("dark", dark);
  const ti = el("themeIcon");
  if(ti) ti.innerHTML = dark ? ICO.sun : ICO.moon;
  try{ tg.setHeaderColor(dark?"#091524":"#F6F2EA"); tg.setBackgroundColor(dark?"#091524":"#F6F2EA"); }catch(e){}
}
function toggleFullscreen(){
  try{
    if(tg && typeof tg.requestFullscreen === "function"){
      if(tg.isFullscreen && typeof tg.exitFullscreen === "function") tg.exitFullscreen();
      else tg.requestFullscreen();
      haptic("light"); return;
    }
    if(tg && typeof tg.expand === "function"){ tg.expand(); haptic("light"); }
    const de = document.documentElement;
    if(!document.fullscreenElement && de.requestFullscreen) de.requestFullscreen().catch(()=>{});
    else if(document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(()=>{});
  }catch(_){}
}
function toggleTheme(){ const cur=document.documentElement.classList.contains("dark"); theme=cur?"light":"dark"; store.set("theme",theme); applyTheme(); haptic("light"); }
function toggleLang(){
  lang = lang==="uz" ? "ru" : "uz";
  store.set("lang",lang);
  applyLangChrome();
  haptic("sel");
  go(curTab);
}

/* ═══════════ animated opening splash (CSS/SVG in index.html) ═══════════ */
function udSplashEnd(){
  const c = document.getElementById("udCurtain");
  if(!c || c.classList.contains("out")) return;
  c.classList.add("out");
  let gone = false;
  const rm = ()=>{ if(gone) return; gone = true; try{ c.remove(); }catch(_){} };
  c.addEventListener("transitionend", e=>{ if(e.target===c) rm(); });
  setTimeout(rm, 750);
}

/* ═══════════ init ═══════════ */
function init(){
  try{ if(tg){ tg.ready(); tg.expand(); tg.enableClosingConfirmation&&tg.enableClosingConfirmation(); } }catch(e){}
  try{
    const spent = Date.now() - (window.__udT0 || Date.now());
    setTimeout(udSplashEnd, Math.max(2500 - spent, 350));
  }catch(_){ setTimeout(udSplashEnd, 2500); }
  applyLangChrome();
  applyTheme();
  updateBadge();
  renderHome();
  updateFloatCart();
  loadDynamicPrices();
  _prefillGeoIfGranted();

  document.querySelectorAll(".nb").forEach(n=>n.addEventListener("click",()=>go(n.dataset.tab)));
  el("themeBtn").addEventListener("click",toggleTheme);
  el("langBtn").addEventListener("click",toggleLang);
  el("menuBtn").addEventListener("click",()=>{ el("menuOv").classList.add("on"); setTimeout(()=>el("menu").classList.add("on"),10); });
  el("menuOv").addEventListener("click",closeMenu);
  function closeMenu(){ el("menu").classList.remove("on"); setTimeout(()=>el("menuOv").classList.remove("on"),150); }
  document.querySelectorAll(".mi").forEach(m=>m.addEventListener("click",()=>{ closeMenu();
    const a=m.dataset.m; if(a==="seller")openSellerChat(''); if(a==="usta")openUsta(); if(a==="pay")openPayUpload(); if(a==="channel")openChannel(); if(a==="ig")openIg(); if(a==="share")shareApp(); if(a==="call")openTel(); if(a==="map")openMap(); if(a==="about")go("profile"); }));
  el("sheetOv").addEventListener("click",closeSheet);
  el("sheetX").addEventListener("click",closeSheet);
  el("callOv").addEventListener("click",closeTel);
  el("callCloseBtn").addEventListener("click",closeTel);
  el("callCopyBtn").addEventListener("click",()=>{ copyText(CONTACT.phone); closeTel(); });
  el("ustaOv").addEventListener("click",closeUsta);
  el("ustaCloseBtn").addEventListener("click",closeUsta);
  el("ustaSendBtn").addEventListener("click",submitUsta);

  try{ tg.BackButton.onClick(()=>{
    if(el("trackOv") && el("trackOv").classList.contains("on")){ closeTrackModal(); return; }
    if(el("revOv") && el("revOv").classList.contains("on")){ closeReview(); return; }
    if(el("chatOv") && el("chatOv").classList.contains("on")){ closeSellerChat(); return; }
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

  const sp = new URLSearchParams(location.search);
  const qRev = sp.get("review_oid");
  const qTrk = sp.get("track_oid");
  const h=(location.hash||"").replace("#","");
  if(qTrk){ setTimeout(()=>openLiveTrack(qTrk), 80); }
  else if(h.startsWith("track=")){ setTimeout(()=>openLiveTrack(decodeURIComponent(h.slice(6))), 80); }
  else if(qRev){ setTimeout(()=>openDeliveryReview(qRev), 80); }
  else if(h.startsWith("review=")){ setTimeout(()=>openDeliveryReview(decodeURIComponent(h.slice(7))), 80); }
  else if(["catalog","calc","cart","profile"].includes(h)) go(h);
  else if(h.startsWith("id=")){ const pid=h.slice(3); if(prod(pid)){ go("catalog"); setTimeout(()=>openSheet(pid),60); } }
}
document.addEventListener("DOMContentLoaded",init);


/* ═══════════ BIZNING HAMKORLARIMIZ ═══════════ */
const ptStars = n => { n = Math.max(0, Math.min(5, n | 0)); return "★".repeat(n) + "☆".repeat(5 - n); };
function ptOpenLink(url){
  if(!url) return;
  try{
    if(tg && /^https:\/\/t\.me\//i.test(url) && tg.openTelegramLink){ tg.openTelegramLink(url); return; }
    if(tg && tg.openLink){ tg.openLink(url); return; }
  }catch(e){}
  window.open(url, "_blank", "noopener");
}
function ptLinksHtml(p, big){
  const b = [];
  if(p.site) b.push(`<button class="pt-link${big?" big":""}" type="button" onclick="event.stopPropagation();ptOpenLink('${esc(p.site)}')">🌐 ${lang==="ru"?"Сайт":"Sayt"}</button>`);
  if(p.telegram) b.push(`<button class="pt-link${big?" big":""}" type="button" onclick="event.stopPropagation();ptOpenLink('${esc(p.telegram)}')">✈️ Telegram</button>`);
  if(p.instagram) b.push(`<button class="pt-link${big?" big":""}" type="button" onclick="event.stopPropagation();ptOpenLink('${esc(p.instagram)}')">📸 Instagram</button>`);
  return b.join("");
}
function partnersSectionHtml(){
  if(!STORE_PARTNERS.length) return "";
  return `
    <div class="sec">
      <div class="sec-h"><div class="sec-t">${lang==="ru"?"НАШИ ПАРТНЁРЫ":"BIZNING HAMKORLARIMIZ"}</div><div class="sec-cnt">${String(STORE_PARTNERS.length).padStart(2,"0")}</div></div>
      <div class="sec-sub">${lang==="ru"?"Компании, которые выбрали Universal Decor":"Universal Decor bilan ishlagan kompaniyalar"}</div>
    </div>
    <div class="pt-strip">
      ${STORE_PARTNERS.map(p => `<div class="pt-card" onclick="openPartner('${esc(p.id)}')">
        <div class="pt-top">
          ${p.logo ? `<img class="pt-logo" src="${esc(imgUrl(p.logo))}" alt="" loading="lazy">` : `<div class="pt-logo pt-ph">${esc((p.name||"?").trim().charAt(0).toUpperCase())}</div>`}
          <div class="pt-hd"><b>${esc(p.name)}</b><span class="pt-stars">${ptStars(p.rating)}</span></div>
        </div>
        ${p.text ? `<div class="pt-txt">${esc(p.text)}</div>` : ""}
        ${(p.photos||[]).length ? `<div class="pt-thumbs">${p.photos.slice(0,3).map(s=>`<img src="${esc(imgUrl(s))}" alt="" loading="lazy">`).join("")}</div>` : ""}
        <div class="pt-links">${ptLinksHtml(p,false)}</div>
      </div>`).join("")}
    </div>`;
}
function openPartner(id){
  const p = STORE_PARTNERS.find(x => x.id === id); if(!p) return;
  let ov = el("ptOv");
  if(!ov){
    ov = document.createElement("div"); ov.id = "ptOv"; ov.className = "pt-ov";
    ov.addEventListener("click", e => { if(e.target === ov) closePartner(); });
    document.body.appendChild(ov);
  }
  ov.innerHTML = `<div class="pt-modal">
    <button class="pt-x" type="button" onclick="closePartner()" aria-label="Yopish">✕</button>
    <div class="pt-top big">
      ${p.logo ? `<img class="pt-logo big" src="${esc(imgUrl(p.logo))}" alt="">` : `<div class="pt-logo big pt-ph">${esc((p.name||"?").trim().charAt(0).toUpperCase())}</div>`}
      <div class="pt-hd"><b>${esc(p.name)}</b><span class="pt-stars big">${ptStars(p.rating)}</span></div>
    </div>
    ${p.text ? `<p class="pt-full">${esc(p.text)}</p>` : ""}
    ${(p.photos||[]).length ? `<div class="pt-gal">${p.photos.map(s=>`<img src="${esc(imgUrl(s))}" alt="" onclick="openZoom(this.src)">`).join("")}</div>` : ""}
    <div class="pt-links">${ptLinksHtml(p,true)}</div>
  </div>`;
  requestAnimationFrame(() => ov.classList.add("on"));
  try{ haptic("light"); }catch(e){}
}
function closePartner(){ const ov = el("ptOv"); if(ov){ ov.classList.remove("on"); setTimeout(()=>{ if(!ov.classList.contains("on")) ov.innerHTML = ""; }, 260); } }
