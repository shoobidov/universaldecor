/* ═══ Universal Decor Mini App — logic ═══ */
"use strict";

const tg = window.Telegram ? window.Telegram.WebApp : null;

/* ---------- state ---------- */
const store = {
  get(k, d){ try { return JSON.parse(localStorage.getItem("ud_"+k)) ?? d; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem("ud_"+k, JSON.stringify(v)); } catch(e){} },
};
let cart = store.get("cart", {});          // {id: qty}
let favs = store.get("favs", []);          // [id]
let orders = store.get("orders", []);      // [{...}]
let lang = store.get("lang", "uz");
let theme = store.get("theme", null);      // null=auto, 'light','dark'
let curTab = "home";
let catView = null;                        // active category id in catalog
let profileSub = null;                     // null | 'orders' | 'favs'
let sheetProduct = null;
let lastOrderText = "";

/* ---------- SVG architectural icon set (no cartoony emojis) ---------- */
const ICO = {
  truck: `<svg viewBox="0 0 24 24" fill="none"><path d="M2 6h12v10H2zM14 9h4l3 4v3h-7V9z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="2" stroke="currentColor" stroke-width="1.8"/><circle cx="17.5" cy="18" r="2" stroke="currentColor" stroke-width="1.8"/></svg>`,
  globe: `<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M3 12h18M12 3c2.8 2.8 4 6 4 9s-1.2 6.2-4 9c-2.8-2.8-4-6-4-9s1.2-6.2 4-9z" stroke="currentColor" stroke-width="1.6"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none"><path d="M12 2.5L4 6v5.5c0 5 3.4 9.1 8 10.5 4.6-1.4 8-5.5 8-10.5V6l-8-3.5z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 12.2l2 2 4-4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  headset: `<svg viewBox="0 0 24 24" fill="none"><path d="M4 13v-1a8 8 0 0116 0v1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><rect x="3" y="13" width="3.5" height="5.5" rx="1.5" stroke="currentColor" stroke-width="1.8"/><rect x="17.5" y="13" width="3.5" height="5.5" rx="1.5" stroke="currentColor" stroke-width="1.8"/><path d="M18 18.5c0 1.8-2.2 2.5-5 2.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,

  cornice: `<svg viewBox="0 0 24 24" fill="none"><path d="M4 5h16v3c-2 0-3 1.5-3 3.5S15 15 12 15H4V5z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M4 19h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  molding: `<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="6" width="18" height="12" rx="1.5" stroke="currentColor" stroke-width="1.8"/><path d="M3 10h18M3 14h18" stroke="currentColor" stroke-width="1.6"/></svg>`,
  facade: `<svg viewBox="0 0 24 24" fill="none"><path d="M3 20h18M5 20V8l7-4 7 4v12" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><rect x="9" y="11" width="6" height="9" stroke="currentColor" stroke-width="1.6"/></svg>`,
  duro: `<svg viewBox="0 0 24 24" fill="none"><path d="M12 3l8 5v8l-8 5-8-5V8l8-5z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 12l8-4M12 12v9M12 12L4 8" stroke="currentColor" stroke-width="1.6"/></svg>`,
  panel: `<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="3" width="16" height="18" rx="2" stroke="currentColor" stroke-width="1.8"/><path d="M9 3v18M15 3v18M4 9h16M4 15h16" stroke="currentColor" stroke-width="1.4"/></svg>`,
  block: `<svg viewBox="0 0 24 24" fill="none"><path d="M4 9l8-4 8 4v6l-8 4-8-4V9z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M4 9l8 4 8-4M12 13v6" stroke="currentColor" stroke-width="1.6"/></svg>`,
  brick: `<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="1.5" stroke="currentColor" stroke-width="1.8"/><path d="M3 12h18M12 5v7M7.5 12v7M16.5 12v7" stroke="currentColor" stroke-width="1.5"/></svg>`,
  bag: `<svg viewBox="0 0 24 24" fill="none"><path d="M7 4h10l-1.2 3.5c1.6 2 2.2 4.8 2.2 8.5 0 2.5-1 4-3 4H9c-2 0-3-1.5-3-4 0-3.7.6-6.5 2.2-8.5L7 4z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 7.5h7" stroke="currentColor" stroke-width="1.6"/></svg>`,
  roll: `<svg viewBox="0 0 24 24" fill="none"><path d="M4 17l3-9 4 8 4-8 4 8 2-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 20h16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  grid: `<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="9" r="1.7" stroke="currentColor" stroke-width="1.5"/><circle cx="15" cy="9" r="1.7" stroke="currentColor" stroke-width="1.5"/><circle cx="9" cy="15" r="1.7" stroke="currentColor" stroke-width="1.5"/><circle cx="15" cy="15" r="1.7" stroke="currentColor" stroke-width="1.5"/></svg>`,

  heart: `<svg viewBox="0 0 24 24" fill="none"><path d="M12 20.4l-1.3-1.2C5.4 14.5 2 11.4 2 7.6 2 4.6 4.4 2.5 7.3 2.5c1.7 0 3.3.8 4.7 2.2 1.4-1.4 3-2.2 4.7-2.2C19.6 2.5 22 4.6 22 7.6c0 3.8-3.4 6.9-8.7 11.6L12 20.4z" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>`,
  heartFill: `<svg viewBox="0 0 24 24" fill="none"><path d="M12 20.4l-1.3-1.2C5.4 14.5 2 11.4 2 7.6 2 4.6 4.4 2.5 7.3 2.5c1.7 0 3.3.8 4.7 2.2 1.4-1.4 3-2.2 4.7-2.2C19.6 2.5 22 4.6 22 7.6c0 3.8-3.4 6.9-8.7 11.6L12 20.4z" fill="currentColor"/></svg>`,
  search: `<svg viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.9"/><path d="M20 20l-3.8-3.8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
  cart: `<svg viewBox="0 0 24 24" fill="none"><path d="M3 4h2l2.4 12.3a1.5 1.5 0 001.5 1.2h8.6a1.5 1.5 0 001.5-1.2L21 8H6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="20" r="1.4" fill="currentColor"/><circle cx="17.5" cy="20" r="1.4" fill="currentColor"/></svg>`,
  box: `<svg viewBox="0 0 24 24" fill="none"><path d="M21 8l-9-4-9 4v8l9 4 9-4V8z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M3 8l9 4 9-4M12 12v8" stroke="currentColor" stroke-width="1.6"/></svg>`,
  ruler: `<svg viewBox="0 0 24 24" fill="none"><path d="M4 16L16 4l4 4L8 20l-4-4z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M13 7l2 2M10 10l2 2M7 13l2 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  wall: `<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" stroke-width="1.8"/><path d="M3 10h18M3 15h18M9 4v6M15 10v5M9 15v5" stroke="currentColor" stroke-width="1.5"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" fill="none"><path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 2 .7 2.8a2 2 0 01-.5 2.1L8 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.5c.9.3 1.8.6 2.8.7a2 2 0 011.8 2.1z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M12 7v5l3.5 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" fill="none"><path d="M12 21s-7-6.2-7-11.5a7 7 0 1114 0C19 14.8 12 21 12 21z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="9.5" r="2.5" stroke="currentColor" stroke-width="1.8"/></svg>`,
  share: `<svg viewBox="0 0 24 24" fill="none"><path d="M4 12v7a2 2 0 002 2h12a2 2 0 002-2v-7M16 6l-4-4-4 4M12 2v13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  lang: `<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 9h17M3.5 15h17M12 3a13 13 0 010 18M12 3a13 13 0 000 18" stroke="currentColor" stroke-width="1.5"/></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M12 11v5M12 8h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  copy: `<svg viewBox="0 0 24 24" fill="none"><rect x="9" y="9" width="11" height="11" rx="2" stroke="currentColor" stroke-width="1.8"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" stroke="currentColor" stroke-width="1.8"/></svg>`,
  send: `<svg viewBox="0 0 24 24" fill="none"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
  moon: `<path d="M12 3a9 9 0 109 9c0-.46-.04-.92-.1-1.36a5.39 5.39 0 01-7.54-7.54c-.44-.06-.9-.1-1.36-.1z" fill="currentColor"/>`,
  sun: `<circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="2"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
};
const ico = n => ICO[n] || ICO.info;

/* ---------- i18n ---------- */
const T = {
  uz:{
    navHome:"Asosiy", navCatalog:"Katalog", navCalc:"Kalkulyator", navCart:"Savat", navProfile:"Profil",
    mShare:"Do'konni ulashish", mCall:"Qo'ng'iroq qilish", mMap:"Manzil (xarita)", mAbout:"Biz haqimizda",
    heroEye:"Premium dekor materiallari", heroH:"Interyeringizga nafislik",
    heroSub:"Shift karnizlari, moldinglar, dekor panellar va fasad — bir joyda.",
    heroBtn:"Katalogni ochish", cats:"Kategoriyalar", all:"Barchasi",
    popular:"Mashhur panellar", advFree:"O'zbekiston bo'ylab", advUz:"Barcha davlatlarga", advQual:"Sifat kafolati", advConsult:"Bepul maslahat",
    search:"Mahsulot qidirish...", notfound:"Hech narsa topilmadi", notfoundS:"Boshqa so'z bilan qidirib ko'ring",
    add:"Savatga", inCart:"Savatda", ask:"Narxni so'rash", priceAsk:"Narx kelishiladi",
    cartEmpty:"Savat bo'sh", cartEmptyS:"Katalogdan mahsulot tanlang", toCatalog:"Katalogga o'tish",
    subtotal:"Mahsulotlar", askItems:"Narxi kelishiladi", total:"Jami", checkout:"Buyurtma berish",
    cartNote:"Narxi ko'rsatilmagan mahsulotlar uchun operator aniq narxni aytadi.",
    calcH:"Hisob-kitob kalkulyatori", calcSub:"Xonangiz uchun qancha material kerakligini bir zumda hisoblang.",
    calcPlintusT:"Shift karnizi / Molding", calcPlintusS:"Xona perimetri bo'yicha kerakli uzunlik",
    roomL:"Xona uzunligi (m)", roomW:"Xona eni (m)", profLen:"Profil uzunligi (m)", reserve:"Zaxira (%)",
    calcBtn:"Hisoblash", calcResUnit:"dona profil", calcPerim:"Perimetr", calcPanelT:"Dekor panel",
    calcPanelS:"Devor yuzasi bo'yicha panellar soni", wallW:"Devor eni (m)", wallH:"Devor balandligi (m)",
    panelUnit:"dona panel (0.6×1.2 m)", calcHint:"Natija taxminiy. Aniq hisob uchun operatorga murojaat qiling.",
    calcNeedInputs:"Uzunlik va eni qiymatlarini kiriting",
    profile:"Profil", guest:"Mehmon", client:"Universal Decor mijozi",
    stOrders:"Buyurtmalar", stFavs:"Sevimli", stCart:"Savatda",
    myOrders:"Buyurtmalarim", myFavs:"Sevimlilar", contact:"Aloqa", delivery:"Yetkazib berish va to'lov",
    about:"Biz haqimizda", hours:"Ish vaqti", hoursV:"Har kuni 9:00 – 19:00",
    addr:"Manzil", phone:"Telefon", viewMap:"Xaritada ko'rish",
    coH:"Buyurtmani rasmiylashtirish", coName:"Ismingiz", coPhone:"Telefon raqamingiz",
    coAddr:"Yetkazib berish manzili", coComment:"Izoh (ixtiyoriy)", coSubmit:"Buyurtmani yuborish",
    coItems:"Buyurtma tarkibi", back:"Orqaga",
    orderOk:"Buyurtmangiz qabul qilindi!", orderOkS:"Operatorimiz tez orada siz bilan bog'lanadi.",
    orderChatH:"Buyurtmani Telegram'da tasdiqlang",
    orderChatS:"Pastdagi tugmani bosib tayyor buyurtma xabarini bot chatiga yuboring — darhol operatorlarga tushadi.",
    orderSendChat:"Bot chatiga yuborish", orderCopy:"Matnni nusxalash", copied:"Nusxalandi",
    needName:"Ismingizni kiriting", needPhone:"Telefon raqamingizni kiriting",
    added:"Savatga qo'shildi", favOn:"Sevimlilarga qo'shildi", favOff:"Sevimlilardan olindi",
    favEmpty:"Sevimlilar bo'sh", favEmptyS:"Yoqqan mahsulotlarni yurakcha bilan belgilang",
    ordEmpty:"Buyurtmalar yo'q", ordEmptyS:"Birinchi buyurtmangizni bering",
    pcs:"dona", share:"Ulashish", descLabel:"Mahsulot haqida",
    callTitle:"Operator bilan aloqa", callDial:"Qo'ng'iroq qilish", callCopy:"Raqamni nusxalash", close:"Yopish",
    units:{metr:"metr",dona:"dona","kv.m":"kv.m","qop":"qop","dona (0.60 kv)":"dona"},
  },
  ru:{
    navHome:"Главная", navCatalog:"Каталог", navCalc:"Калькулятор", navCart:"Корзина", navProfile:"Профиль",
    mShare:"Поделиться магазином", mCall:"Позвонить", mMap:"Адрес (карта)", mAbout:"О нас",
    heroEye:"Премиум декор материалы", heroH:"Элегантность\nвашему интерьеру",
    heroSub:"Потолочные плинтусы, молдинги, декор-панели и фасад — в одном месте.",
    heroBtn:"Открыть каталог", cats:"Категории", all:"Все",
    popular:"Популярные панели", advFree:"Доставка по стране", advUz:"Во все страны", advQual:"Гарантия качества", advConsult:"Бесплатный расчёт",
    search:"Поиск товара...", notfound:"Ничего не найдено", notfoundS:"Попробуйте другой запрос",
    add:"В корзину", inCart:"В корзине", ask:"Узнать цену", priceAsk:"Цена по запросу",
    cartEmpty:"Корзина пуста", cartEmptyS:"Выберите товары из каталога", toCatalog:"В каталог",
    subtotal:"Товары", askItems:"По запросу", total:"Итого", checkout:"Оформить заказ",
    cartNote:"По товарам без цены оператор сообщит точную стоимость.",
    calcH:"Калькулятор расчёта", calcSub:"Мгновенно рассчитайте, сколько материала нужно для комнаты.",
    calcPlintusT:"Плинтус / Молдинг", calcPlintusS:"Нужная длина по периметру комнаты",
    roomL:"Длина комнаты (м)", roomW:"Ширина комнаты (м)", profLen:"Длина профиля (м)", reserve:"Запас (%)",
    calcBtn:"Рассчитать", calcResUnit:"шт профиля", calcPerim:"Периметр", calcPanelT:"Декор-панель",
    calcPanelS:"Количество панелей по площади стены", wallW:"Ширина стены (м)", wallH:"Высота стены (м)",
    panelUnit:"шт панели (0.6×1.2 м)", calcHint:"Результат примерный. Для точного расчёта обратитесь к оператору.",
    calcNeedInputs:"Введите размеры длины и ширины",
    profile:"Профиль", guest:"Гость", client:"Клиент Universal Decor",
    stOrders:"Заказы", stFavs:"Избранное", stCart:"В корзине",
    myOrders:"Мои заказы", myFavs:"Избранное", contact:"Контакты", delivery:"Доставка и оплата",
    about:"О нас", hours:"Время работы", hoursV:"Ежедневно 9:00 – 19:00",
    addr:"Адрес", phone:"Телефон", viewMap:"На карте",
    coH:"Оформление заказа", coName:"Ваше имя", coPhone:"Номер телефона",
    coAddr:"Адрес доставки", coComment:"Комментарий (необязательно)", coSubmit:"Отправить заказ",
    coItems:"Состав заказа", back:"Назад",
    orderOk:"Заказ принят!", orderOkS:"Наш оператор скоро свяжется с вами.",
    orderChatH:"Подтвердите заказ в чате бота",
    orderChatS:"Нажмите кнопку ниже, чтобы отправить готовый заказ в чат бота — он сразу поступит операторам.",
    orderSendChat:"Отправить в чат бота", orderCopy:"Скопировать текст", copied:"Скопировано",
    needName:"Введите имя", needPhone:"Введите номер телефона",
    added:"Добавлено в корзину", favOn:"Добавлено в избранное", favOff:"Убрано из избранного",
    favEmpty:"Избранное пусто", favEmptyS:"Отмечайте понравившиеся товары сердечком",
    ordEmpty:"Заказов нет", ordEmptyS:"Сделайте первый заказ",
    pcs:"шт", share:"Поделиться", descLabel:"О товаре",
    callTitle:"Связаться с оператором", callDial:"Позвонить", callCopy:"Скопировать номер", close:"Закрыть",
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
const prodDesc = p => (CAT_DESC[p.cat] ? CAT_DESC[p.cat][lang] : "");

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const el = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmtSum = n => Math.round(n).toLocaleString("ru-RU").replace(/[\s\u00A0,]+/g, " ") + " so'm";
const fmtUsd = n => {
  const v = Number.isInteger(n) ? n : Number(n.toFixed(2));
  return v + " $";
};
const catName = c => lang === "ru" ? c.ru : c.name;
const catOf = id => CATEGORIES.find(c => c.id === id);
const prod = id => PRODUCTS.find(p => p.id === id);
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
}

/* placeholder SVG for products without image */
const PH = `<div class="pc-ph"><svg viewBox="0 0 80 80" fill="none"><rect x="14" y="20" width="52" height="12" rx="2" stroke="#C6A36A" stroke-width="2.2"/><rect x="14" y="36" width="52" height="12" rx="2" stroke="#C6A36A" stroke-width="2.2"/><rect x="14" y="52" width="36" height="8" rx="2" stroke="#C6A36A" stroke-width="1.8"/></svg></div>`;
const PHbig = `<div class="sheet-ph"><svg viewBox="0 0 80 80" fill="none"><rect x="14" y="20" width="52" height="12" rx="2" stroke="#C6A36A" stroke-width="2.2"/><rect x="14" y="36" width="52" height="12" rx="2" stroke="#C6A36A" stroke-width="2.2"/><rect x="14" y="52" width="36" height="8" rx="2" stroke="#C6A36A" stroke-width="1.8"/></svg></div>`;
const PHci = `<div class="ci-ph"><svg viewBox="0 0 60 60" fill="none"><rect x="10" y="16" width="40" height="9" rx="2" stroke="#C6A36A" stroke-width="2"/><rect x="10" y="29" width="40" height="9" rx="2" stroke="#C6A36A" stroke-width="2"/><rect x="10" y="42" width="26" height="6" rx="2" stroke="#C6A36A" stroke-width="1.6"/></svg></div>`;

function priceHtml(p){
  if(typeof p.price === "number") return `<span class="v">${fmtSum(p.price)}</span>${p.unit?`<span class="u">/ ${t("units")[p.unit]||p.unit}</span>`:""}`;
  if(typeof p.usd === "number") return `<span class="v">${fmtUsd(p.usd)}</span>${p.unit?`<span class="u">/ ${t("units")[p.unit]||p.unit}</span>`:""}`;
  if(p.priceText) return `<span class="v">${esc(p.priceText)}</span>${p.unit?`<span class="u">/ ${t("units")[p.unit]||p.unit}</span>`:""}`;
  return `<span class="ask">${t("priceAsk")}</span>`;
}
function linePriceStr(p, q){
  if(typeof p.price === "number") return fmtSum(p.price * q);
  if(typeof p.usd === "number") return fmtUsd(p.usd * q);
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
  return { sumUzs, sumUsd, hasAsk };
}
function fmtTotals({ sumUzs, sumUsd, hasAsk }){
  const parts = [];
  if(sumUzs > 0) parts.push(fmtSum(sumUzs));
  if(sumUsd > 0) parts.push(fmtUsd(sumUsd));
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
        ${HERO_SLIDES.map(s=>`<div class="hero-slide"><img src="${s}" alt=""><div class="hero-ov"></div></div>`).join("")}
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

    <div class="adv">
      <div class="adv-c"><div class="i">${ico("truck")}</div><div class="t">${t("advFree")}</div></div>
      <div class="adv-c"><div class="i">${ico("globe")}</div><div class="t">${t("advUz")}</div></div>
      <div class="adv-c"><div class="i">${ico("shield")}</div><div class="t">${t("advQual")}</div></div>
      <div class="adv-c"><div class="i">${ico("headset")}</div><div class="t">${t("advConsult")}</div></div>
    </div>

    <div class="sec">
      <div class="sec-h"><div class="sec-t"><span class="bar"></span>${t("cats")}</div>
        <div class="sec-l" onclick="go('catalog')">${t("all")} →</div></div>
      <div class="cat-grid">
        ${CATEGORIES.map(c=>{
          const n = PRODUCTS.filter(p=>p.cat===c.id).length;
          return `<div class="cat-c" onclick="openCat('${c.id}')">
            <img src="${c.hero}" alt="" loading="lazy">
            <div class="ov"></div><div class="ic">${ico(c.icon)}</div>
            <div class="txt"><div class="nm">${catName(c)}</div><div class="cnt">${n} ${t("pcs")}</div></div>
          </div>`;
        }).join("")}
      </div>
    </div>

    <div class="sec">
      <div class="sec-h"><div class="sec-t"><span class="bar"></span>${t("popular")}</div>
        <div class="sec-l" onclick="openCat('panel')">${t("all")} →</div></div>
    </div>
    <div class="prod-grid">${panels.map(cardHtml).join("")}</div>
    <div style="height:14px"></div>
  `;
  startHero();
}
function startHero(){
  clearInterval(heroTimer); heroIdx = 0;
  heroTimer = setInterval(()=>{
    const track = el("heroTrack"); if(!track){ clearInterval(heroTimer); return; }
    heroIdx = (heroIdx + 1) % HERO_SLIDES.length;
    track.style.transform = `translateX(-${heroIdx*100}%)`;
    const dots = el("heroDots"); if(dots) [...dots.children].forEach((d,i)=>d.classList.toggle("on", i===heroIdx));
  }, 4000);
}

/* ═══════════ product card ═══════════ */
function cardHtml(p){
  const q = cart[p.id] || 0;
  const isFav = favs.includes(p.id);
  return `<div class="pc">
    <div class="pc-img" onclick="openSheet('${p.id}')">
      ${p.img?`<img src="${p.img}" alt="${esc(p.name)}" loading="lazy">`:PH}
      ${p.tag?`<div class="pc-tag">${esc(p.tag)}</div>`:""}
    </div>
    <button class="pc-fav${isFav?" on":""}" onclick="toggleFav('${p.id}',event)" aria-label="Favorite">${isFav?ico("heartFill"):ico("heart")}</button>
    <div class="pc-b" onclick="openSheet('${p.id}')">
      <div class="pc-nm">${esc(p.name)}</div>
      <div class="pc-sp">${esc(specLine(p))}</div>
      <div class="pc-pr">${priceHtml(p)}</div>
      ${q>0
        ? `<div class="pc-qty" onclick="event.stopPropagation()">
             <button onclick="chQty('${p.id}',-1)">−</button><span>${q}</span><button onclick="chQty('${p.id}',1)">+</button></div>`
        : `<button class="pc-add" onclick="addCart('${p.id}',event)">
             <svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>${t("add")}</button>`}
    </div>
  </div>`;
}

/* ═══════════ CATALOG ═══════════ */
let searchQ = "";
let favFilter = false;
function renderCatalog(){
  el("p-catalog").innerHTML = `
    <div class="search-wrap">
      <div class="search">
        ${ico("search")}
        <input id="searchIn" placeholder="${t("search")}" value="${esc(searchQ)}">
        <span class="clr${searchQ?" on":""}" id="searchClr"><svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></span>
      </div>
    </div>
    <div class="chips" id="chips">
      <div class="chip${!catView&&!favFilter?" on":""}" onclick="setCat(null)">${t("all")}</div>
      ${CATEGORIES.map(c=>`<div class="chip${catView===c.id&&!favFilter?" on":""}" onclick="setCat('${c.id}')">${ico(c.icon)}<span>${catName(c)}</span></div>`).join("")}
    </div>
    <div class="prod-grid" id="catGrid"></div>
  `;
  const inp = el("searchIn");
  inp.addEventListener("input", e=>{ favFilter=false; searchQ=e.target.value; el("searchClr").classList.toggle("on",!!searchQ); fillGrid(); });
  el("searchClr").addEventListener("click", ()=>{ searchQ=""; inp.value=""; el("searchClr").classList.remove("on"); fillGrid(); inp.focus(); });
  el("chips").addEventListener("wheel", e=>{ if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){ el("chips").scrollLeft+=e.deltaY; e.preventDefault(); } }, {passive:false});
  fillGrid();
  setTimeout(()=>{ const on=$("#chips .chip.on"); if(on) on.scrollIntoView({inline:"center",block:"nearest"}); },30);
}
function fillGrid(){
  let list = PRODUCTS;
  if(favFilter) list = favs.map(prod).filter(Boolean);
  else if(catView) list = list.filter(p=>p.cat===catView);
  if(searchQ){ const q=searchQ.toLowerCase(); list = list.filter(p=>p.name.toLowerCase().includes(q)||(catOf(p.cat)&&catName(catOf(p.cat)).toLowerCase().includes(q))); }
  const g = el("catGrid"); if(!g) return;
  g.innerHTML = list.length ? list.map(cardHtml).join("")
    : `<div class="empty" style="grid-column:1/-1"><div class="ic">${ico("search")}</div><h3>${t("notfound")}</h3><p>${t("notfoundS")}</p></div>`;
}
function setCat(id){
  favFilter = false; catView = id; haptic("sel"); fillGrid();
  document.querySelectorAll("#chips .chip").forEach(c=>c.classList.remove("on"));
  const idx = id ? CATEGORIES.findIndex(c=>c.id===id)+1 : 0;
  const chip = document.querySelectorAll("#chips .chip")[idx];
  if(chip){ chip.classList.add("on"); chip.scrollIntoView({inline:"center",block:"nearest"}); }
}
function openCat(id){ favFilter=false; catView=id; searchQ=""; go("catalog"); }

/* ═══════════ PRODUCT SHEET ═══════════ */
function openSheet(id){
  const p = prod(id); if(!p) return; sheetProduct=p; haptic("light");
  const c = catOf(p.cat);
  const q = cart[id]||0;
  const gallery = p.img2
    ? `<div class="sheet-gal">
         <img class="sheet-img" id="shMain" src="${p.img}" alt="${esc(p.name)}">
         <div class="sheet-thumbs">
           <div class="sth on" onclick="swapImg(this,'${p.img}')"><img src="${p.img}" alt=""></div>
           <div class="sth" onclick="swapImg(this,'${p.img2}')"><img src="${p.img2}" alt=""></div>
         </div>
       </div>`
    : (p.img?`<img class="sheet-img" src="${p.img}" alt="${esc(p.name)}">`:PHbig);
  const sheetPrHtml = typeof p.price==="number" ? fmtSum(p.price)+(p.unit?` <span class="u">/ ${t("units")[p.unit]||p.unit}</span>`:"")
    : typeof p.usd==="number" ? fmtUsd(p.usd)+(p.unit?` <span class="u">/ ${t("units")[p.unit]||p.unit}</span>`:"")
    : p.priceText ? esc(p.priceText)+(p.unit?` <span class="u">/ ${t("units")[p.unit]||p.unit}</span>`:"")
    : t("priceAsk");
  const isAsk = typeof p.price!=="number" && typeof p.usd!=="number" && !p.priceText;
  el("sheetBody").innerHTML = `
    ${gallery}
    <div class="sheet-in">
      <div class="sheet-cat">${c?catName(c):""}</div>
      <div class="sheet-nm">${esc(p.name)}</div>
      <div class="sheet-pr${isAsk?" ask":""}">${sheetPrHtml}</div>
      <div class="specs">${p.specs.map(s=>`<div class="row"><span class="k">${esc(s[0])}</span><span class="v">${esc(s[1])}</span></div>`).join("")}</div>
      ${prodDesc(p)?`<div class="sheet-sec-t">${t("descLabel")}</div><p class="sheet-desc">${esc(prodDesc(p))}</p>`:""}
      ${p.note?`<div class="sheet-note">${ico("info")}<span>${esc(p.note)}</span></div>`:""}
    </div>`;
  el("sheetFoot").innerHTML = renderSheetFoot(p,q);
  el("sheetOv").classList.add("on"); el("sheet").classList.add("on");
  syncBackButton();
}
function renderSheetFoot(p,q){
  const favOn = favs.includes(p.id);
  return q>0
    ? `<div class="q"><button onclick="sheetQty('${p.id}',-1)">−</button><span id="shQ">${q}</span><button onclick="sheetQty('${p.id}',1)">+</button></div>
       <button class="buy" onclick="closeSheet();go('cart')">${t("inCart")} • ${t("checkout")}</button>`
    : `<button class="sheet-fav-btn${favOn?" on":""}" onclick="toggleFav('${p.id}',event,true)" aria-label="Favorite">${favOn?ico("heartFill"):ico("heart")}</button>
       <button class="buy" onclick="addCart('${p.id}',event,true)">
         <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>${t("add")}</button>`;
}
function sheetQty(id,d){ chQty(id,d); const p=prod(id); el("sheetFoot").innerHTML=renderSheetFoot(p,cart[id]||0); }
function swapImg(thumbEl,src){ const m=el("shMain"); if(m) m.src=src; document.querySelectorAll(".sth").forEach(x=>x.classList.remove("on")); thumbEl.classList.add("on"); haptic("sel"); }
function closeSheet(){ el("sheetOv").classList.remove("on"); el("sheet").classList.remove("on"); syncBackButton(); }

/* ═══════════ CART ═══════════ */
function addCart(id,ev,fromSheet){ if(ev) ev.stopPropagation(); cart[id]=(cart[id]||0)+1; persistCart(); haptic("light");
  toast(t("added")); refreshAll(); if(fromSheet){ const p=prod(id); el("sheetFoot").innerHTML=renderSheetFoot(p,cart[id]); } }
function chQty(id,d){ cart[id]=(cart[id]||0)+d; if(cart[id]<=0) delete cart[id]; persistCart(); haptic("sel"); refreshAll(); }
function persistCart(){ store.set("cart",cart); updateBadge(); }
function updateBadge(){ const n=cartCount(); const b=el("cartBdg"); b.hidden=n===0; b.textContent=n>99?"99+":n; }

function renderCart(){
  const ids = Object.keys(cart).filter(id=>cart[id]>0 && prod(id));
  if(!ids.length){ el("p-cart").innerHTML = emptyHtml(ico("cart"),t("cartEmpty"),t("cartEmptyS"),t("toCatalog"),"go('catalog')"); return; }
  const totals = calcCartTotals(ids);
  const rows = ids.map(id=>{
    const p=prod(id), q=cart[id];
    const hasPrice = typeof p.price==="number" || typeof p.usd==="number" || Boolean(p.priceText);
    return `<div class="ci">
      ${p.img?`<img class="ci-img" src="${p.img}" alt="">`:PHci}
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

/* ═══════════ CALCULATOR ═══════════ */
function renderCalc(){
  el("p-calc").innerHTML = `
    <div class="calc-intro"><h2 class="serif">${t("calcH")}</h2><p>${t("calcSub")}</p></div>
    <div class="calc-card">
      <h3>${ico("ruler")}<span>${t("calcPlintusT")}</span></h3><div class="sub">${t("calcPlintusS")}</div>
      <div class="field-row">
        <div class="field"><label>${t("roomL")}</label><input type="text" inputmode="decimal" id="rL" placeholder="5"></div>
        <div class="field"><label>${t("roomW")}</label><input type="text" inputmode="decimal" id="rW" placeholder="4"></div>
      </div>
      <div class="field-row">
        <div class="field"><label>${t("profLen")}</label><input type="text" inputmode="decimal" id="pLen" value="2"></div>
        <div class="field"><label>${t("reserve")}</label><input type="text" inputmode="decimal" id="rsv" value="10"></div>
      </div>
      <button class="btn-primary" onclick="calcPlintus()">${t("calcBtn")}</button>
      <div class="calc-res" id="resP"></div>
    </div>
    <div class="calc-card">
      <h3>${ico("wall")}<span>${t("calcPanelT")}</span></h3><div class="sub">${t("calcPanelS")}</div>
      <div class="field-row">
        <div class="field"><label>${t("wallW")}</label><input type="text" inputmode="decimal" id="wW" placeholder="4"></div>
        <div class="field"><label>${t("wallH")}</label><input type="text" inputmode="decimal" id="wH" placeholder="2.8"></div>
      </div>
      <div class="field"><label>${t("reserve")}</label><input type="text" inputmode="decimal" id="rsv2" value="10"></div>
      <button class="btn-primary" onclick="calcPanel()">${t("calcBtn")}</button>
      <div class="calc-res" id="resPanel"></div>
    </div>
    <div style="padding:10px 16px 20px"><p style="font-size:11.5px;color:var(--fg-m);text-align:center">${t("calcHint")}</p></div>
  `;
}
const numVal = id => parseFloat(String(el(id).value || "").replace(",", ".").trim());
function calcPlintus(){
  const L=numVal("rL"), W=numVal("rW"), PL=numVal("pLen")||2, R=Math.max(0,numVal("rsv")||0);
  if(!(L>0 && W>0 && PL>0)){ haptic("rigid"); toast(t("calcNeedInputs")); return; }
  const perim = 2*(L+W); const need = Math.ceil(perim*(1+R/100)/PL);
  haptic("light");
  el("resP").innerHTML = `<div class="big">${need}</div><div class="lbl">${t("calcResUnit")} (${PL} m)</div><div class="hint">${t("calcPerim")}: ${perim.toFixed(1)} m · +${R}%</div>`;
  el("resP").classList.add("on");
}
function calcPanel(){
  const W=numVal("wW"), H=numVal("wH"), R=Math.max(0,numVal("rsv2")||0);
  if(!(W>0 && H>0)){ haptic("rigid"); toast(t("calcNeedInputs")); return; }
  const area=W*H; const panelArea=0.6*1.2; const need=Math.ceil(area*(1+R/100)/panelArea);
  haptic("light");
  el("resPanel").innerHTML = `<div class="big">${need}</div><div class="lbl">${t("panelUnit")}</div><div class="hint">${area.toFixed(1)} m² · +${R}%</div>`;
  el("resPanel").classList.add("on");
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
        <div class="irow" onclick="go('cart')"><div class="i">${ico("cart")}</div><div class="t"><b>${t("checkout")}</b><span>${cartCount()} ${t("pcs")}</span></div><div class="arr">›</div></div>
        <div class="irow" onclick="showFavs()"><div class="i">${ico("heart")}</div><div class="t"><b>${t("myFavs")}</b><span>${favs.length} ${t("pcs")}</span></div><div class="arr">›</div></div>
        <div class="irow" onclick="showOrders()"><div class="i">${ico("box")}</div><div class="t"><b>${t("myOrders")}</b><span>${orders.length} ${t("pcs")}</span></div><div class="arr">›</div></div>
      </div>
      <div class="info-card">
        <div class="irow" onclick="openTel()"><div class="i">${ico("phone")}</div><div class="t"><b>${t("phone")}</b><span>${CONTACT.phone}</span></div><div class="arr">›</div></div>
        <div class="irow"><div class="i">${ico("clock")}</div><div class="t"><b>${t("hours")}</b><span>${t("hoursV")}</span></div></div>
        <div class="irow" onclick="openMap()"><div class="i">${ico("pin")}</div><div class="t"><b>${t("addr")}</b><span>${CONTACT.addr} · ${t("viewMap")}</span></div><div class="arr">›</div></div>
      </div>
      <div class="info-card">
        <div class="irow" onclick="shareApp()"><div class="i">${ico("share")}</div><div class="t"><b>${t("share")}</b></div><div class="arr">›</div></div>
        <div class="irow" onclick="toggleLang()"><div class="i">${ico("lang")}</div><div class="t"><b>${lang==="uz"?"Til: O'zbekcha":"Язык: Русский"}</b></div><div class="arr">›</div></div>
      </div>
    </div>
    <div style="height:12px"></div>`;
  syncBackButton();
}
function showFavs(){
  if(!favs.length){
    profileSub = "favs";
    el("p-profile").innerHTML = `<div class="lp-hdr"><button class="bk" onclick="renderProfile()"><svg viewBox="0 0 24 24" fill="none"><path d="M15 6l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div><h2>${t("myFavs")}</h2></div></div>` +
      emptyHtml(ico("heart"), t("favEmpty"), t("favEmptyS"), t("toCatalog"), "go('catalog')", t("back"), "renderProfile()");
    syncBackButton();
    return;
  }
  favFilter = true; catView = null; searchQ = "";
  go("catalog");
}
function showOrders(){
  profileSub = "orders";
  const hdr = `<div class="lp-hdr"><button class="bk" onclick="renderProfile()"><svg viewBox="0 0 24 24" fill="none"><path d="M15 6l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div><h2>${t("myOrders")}</h2></div></div>`;
  if(!orders.length){
    el("p-profile").innerHTML = hdr + emptyHtml(ico("box"), t("ordEmpty"), t("ordEmptyS"), t("toCatalog"), "go('catalog')", t("back"), "renderProfile()");
    syncBackButton();
    return;
  }
  const rows = orders.slice().reverse().map(o=>`
    <div class="info-card"><div class="irow" style="cursor:default">
      <div class="i">${ico("box")}</div><div class="t"><b>№${esc(o.id)} · ${esc(o.date)}</b><span>${o.items.length} ${t("pcs")} · ${esc(o.total||t("priceAsk"))}</span></div>
    </div></div>`).join("");
  el("p-profile").innerHTML = hdr + `<div class="info-g">${rows}</div>`;
  syncBackButton();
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
      <div class="cart-tot" style="padding:4px 2px"><span>${t("total")}</span><b>${fmtTotals(totals)}</b></div>
      ${totals.hasAsk?`<div class="cart-note" style="margin-bottom:12px">${t("cartNote")}</div>`:""}
      <button class="btn-primary" id="coSubmit" style="margin-bottom:20px">${ico("send")}<span>${t("coSubmit")}</span></button>
    </div>`;
  el("coSubmit").addEventListener("click", submitOrder);
}

function buildOrderChatText(order){
  const lines = order.items.map(it => {
    const ptxt = it.price ? it.price : t("priceAsk");
    return `• ${it.name} — ${it.qty} × ${ptxt}`;
  });
  return [
    `#BUYURTMA №${order.id}`,
    `Ism: ${order.name}`,
    `Tel: ${order.phone}`,
    order.addr ? `Manzil: ${order.addr}` : null,
    order.comment ? `Izoh: ${order.comment}` : null,
    ``,
    ...lines,
    ``,
    `Jami: ${order.total}`
  ].filter(v => v !== null).join("\n");
}

function submitOrder(){
  const name=el("coName").value.trim(), phone=el("coPhone").value.trim();
  const addr=el("coAddr").value.trim(), comment=el("coComment").value.trim();
  if(!name){ toast(t("needName")); el("coName").focus(); hapticN("error"); return; }
  if(!phone){ toast(t("needPhone")); el("coPhone").focus(); hapticN("error"); return; }
  store.set("profileInfo",{name,phone,addr,comment});
  const ids = Object.keys(cart).filter(id=>cart[id]>0&&prod(id));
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
    sum: totals.sumUzs, sumUsd: totals.sumUsd,
    total: totalStr, lang
  };

  const payload = JSON.stringify({ type:"order", ...order });
  const byteLen = new TextEncoder().encode(payload).length;
  // Telegram WebApp sendData ONLY works when opened via ReplyKeyboard (initData is empty)
  const canSendData = Boolean(tg && tg.sendData && !tg.initData && byteLen <= 4000);

  let sentViaWebApp = false;
  if(canSendData){
    try { tg.sendData(payload); sentViaWebApp = true; } catch(e){ sentViaWebApp = false; }
  }

  orders.push({id:order.id,date:order.date,items,total:order.total});
  store.set("orders",orders);
  cart={}; persistCart();
  hapticN("success");

  if(sentViaWebApp){
    showOrderOk();
    setTimeout(()=>{ try{ tg.close(); }catch(e){} }, 2400);
  } else {
    lastOrderText = buildOrderChatText(order);
    showOrderChatFallback();
    openOrderInBotChat();
  }
}

function openOrderInBotChat(){
  const botUser = CONTACT.tg.replace("@","");
  const url = "https://t.me/" + botUser + "?text=" + encodeURIComponent(lastOrderText);
  try{ if(tg && tg.openTelegramLink){ tg.openTelegramLink(url); return; } }catch(e){}
  window.open(url, "_blank");
}

function showOrderOk(){
  el("p-checkout").innerHTML = `<div class="empty" style="padding-top:70px">
    <div class="ic ok">${ico("check")}</div>
    <h3>${t("orderOk")}</h3><p>${t("orderOkS")}</p>
    <button class="cta" onclick="go('home')">${t("heroBtn")}</button></div>`;
  go("checkout");
}

function showOrderChatFallback(){
  el("p-checkout").innerHTML = `<div class="empty" style="padding-top:56px">
    <div class="ic">${ico("send")}</div>
    <h3>${t("orderChatH")}</h3><p>${t("orderChatS")}</p>
    <button class="cta" id="sendOrderChatBtn">${t("orderSendChat")}</button>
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
  syncBackButton();
}
function refreshAll(){
  updateBadge();
  const activeId = document.querySelector(".page.active")?.id;
  if(activeId==="p-catalog") fillGrid();
  if(activeId==="p-cart") renderCart();
  if(activeId==="p-home") {
    const grid = $("#p-home .prod-grid");
    if(grid){ const panels=PRODUCTS.filter(p=>p.cat==="panel"&&p.img).slice(0,6); grid.innerHTML=panels.map(cardHtml).join(""); }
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
function openTel(){ el("callOv").classList.add("on"); }
function closeTel(){ el("callOv").classList.remove("on"); }
function openMap(){ try{ if(tg&&tg.openLink){tg.openLink(CONTACT.mapUrl);return;} }catch(e){} window.open(CONTACT.mapUrl,"_blank"); }
function shareApp(){
  const url="https://t.me/"+CONTACT.tg.replace("@","");
  const txt=lang==="uz"?"Universal Decor — premium dekor materiallari do'koni":"Universal Decor — магазин премиум декор материалов";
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

  document.querySelectorAll(".nb").forEach(n=>n.addEventListener("click",()=>go(n.dataset.tab)));
  el("themeBtn").addEventListener("click",toggleTheme);
  el("langBtn").addEventListener("click",toggleLang);
  el("menuBtn").addEventListener("click",()=>{ el("menuOv").classList.add("on"); setTimeout(()=>el("menu").classList.add("on"),10); });
  el("menuOv").addEventListener("click",closeMenu);
  function closeMenu(){ el("menu").classList.remove("on"); setTimeout(()=>el("menuOv").classList.remove("on"),150); }
  document.querySelectorAll(".mi").forEach(m=>m.addEventListener("click",()=>{ closeMenu();
    const a=m.dataset.m; if(a==="share")shareApp(); if(a==="call")openTel(); if(a==="map")openMap(); if(a==="about")go("profile"); }));
  el("sheetOv").addEventListener("click",closeSheet);
  el("sheetX").addEventListener("click",closeSheet);
  el("callOv").addEventListener("click",closeTel);
  el("callCloseBtn").addEventListener("click",closeTel);
  el("callCopyBtn").addEventListener("click",()=>{ copyText(CONTACT.phone); closeTel(); });

  try{ tg.BackButton.onClick(()=>{
    if(el("callOv").classList.contains("on")){ closeTel(); return; }
    if(el("sheet").classList.contains("on")){ closeSheet(); return; }
    if(profileSub){ renderProfile(); return; }
    const a=document.querySelector(".page.active")?.id;
    if(a==="p-checkout") go("cart"); else go("home");
  }); }catch(e){}
  try{ tg.onEvent("themeChanged",applyTheme); }catch(e){}
  matchMedia("(prefers-color-scheme:dark)").addEventListener("change",()=>{ if(!theme) applyTheme(); });

  const h=(location.hash||"").replace("#","");
  if(["catalog","calc","cart","profile"].includes(h)) go(h);
  else if(h.startsWith("id=")){ const pid=h.slice(3); if(prod(pid)){ go("catalog"); setTimeout(()=>openSheet(pid),60); } }
}
document.addEventListener("DOMContentLoaded",init);
