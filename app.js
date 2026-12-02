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
let sheetProduct = null;

/* ---------- i18n ---------- */
const T = {
  uz:{
    heroEye:"Premium dekor materiallari", heroH:"Interyeringizga nafislik",
    heroSub:"Shift karnizlari, moldinglar, dekor panellar va fasad — bir joyda.",
    heroBtn:"Katalogni ochish", cats:"Kategoriyalar", all:"Barchasi",
    popular:"Mashhur panellar", advFree:"O'zbekiston bo'ylab yetkazamiz", advUz:"Barcha davlatlarga", advQual:"Sifat kafolati", advConsult:"Bepul maslahat",
    search:"Mahsulot qidirish...", notfound:"Hech narsa topilmadi", notfoundS:"Boshqa so'z bilan qidirib ko'ring",
    add:"Savatga", inCart:"Savatda", ask:"Narxni so'rash", priceAsk:"Narx kelishiladi", from:"",
    cartEmpty:"Savat bo'sh", cartEmptyS:"Katalogdan mahsulot tanlang", toCatalog:"Katalogga o'tish",
    subtotal:"Mahsulotlar", askItems:"Narxi kelishiladi", total:"Jami", checkout:"Buyurtma berish",
    cartNote:"Narxi ko'rsatilmagan mahsulotlar uchun operator aniq narxni aytadi.",
    calcH:"Hisob-kitob kalkulyatori", calcSub:"Xonangiz uchun qancha material kerakligini bir zumda hisoblang.",
    calcPlintusT:"Shift karnizi / Molding", calcPlintusS:"Xona perimetri bo'yicha kerakli uzunlik",
    roomL:"Xona uzunligi (m)", roomW:"Xona eni (m)", profLen:"Profil uzunligi (m)", reserve:"Zaxira (%)",
    calcBtn:"Hisoblash", calcResUnit:"dona profil", calcPerim:"Perimetr", calcPanelT:"Dekor panel",
    calcPanelS:"Devor yuzasi bo'yicha panellar soni", wallW:"Devor eni (m)", wallH:"Devor balandligi (m)",
    panelUnit:"dona panel (0.6×1.2 m)", calcHint:"Natija taxminiy. Aniq hisob uchun operatorga murojaat qiling.",
    profile:"Profil", guest:"Mehmon", client:"Universal Decor mijozi",
    stOrders:"Buyurtmalar", stFavs:"Sevimli", stCart:"Savatda",
    myOrders:"Buyurtmalarim", myFavs:"Sevimlilar", contact:"Aloqa", delivery:"Yetkazib berish va to'lov",
    about:"Biz haqimizda", hours:"Ish vaqti", hoursV:"Har kuni 9:00 – 19:00",
    addr:"Manzil", phone:"Telefon", site:"Veb-sayt",
    coH:"Buyurtmani rasmiylashtirish", coName:"Ismingiz", coPhone:"Telefon raqamingiz",
    coAddr:"Yetkazib berish manzili", coComment:"Izoh (ixtiyoriy)", coSubmit:"Buyurtmani yuborish",
    coItems:"Buyurtma tarkibi", back:"Orqaga",
    orderOk:"Buyurtmangiz qabul qilindi! ✓", orderOkS:"Operatorimiz tez orada siz bilan bog'lanadi.",
    needName:"Ismingizni kiriting", needPhone:"Telefon raqamingizni kiriting",
    added:"Savatga qo'shildi", favOn:"Sevimlilarga qo'shildi", favOff:"Sevimlilardan olindi",
    favEmpty:"Sevimlilar bo'sh", favEmptyS:"Yoqqan mahsulotlarni ❤ bilan belgilang",
    ordEmpty:"Buyurtmalar yo'q", ordEmptyS:"Birinchi buyurtmangizni bering",
    pcs:"dona", share:"Ulashish", descLabel:"Mahsulot haqida", units:{metr:"metr",dona:"dona","kv.m":"kv.m","dona (0.60 kv)":"dona"},
  },
  ru:{
    heroEye:"Премиум декор материалы", heroH:"Элегантность\nвашему интерьеру",
    heroSub:"Потолочные плинтусы, молдинги, декор-панели и фасад — в одном месте.",
    heroBtn:"Открыть каталог", cats:"Категории", all:"Все",
    popular:"Популярные панели", advFree:"Доставка по Узбекистану", advUz:"Во все страны", advQual:"Гарантия качества", advConsult:"Бесплатная консультация",
    search:"Поиск товара...", notfound:"Ничего не найдено", notfoundS:"Попробуйте другой запрос",
    add:"В корзину", inCart:"В корзине", ask:"Узнать цену", priceAsk:"Цена по запросу", from:"",
    cartEmpty:"Корзина пуста", cartEmptyS:"Выберите товары из каталога", toCatalog:"В каталог",
    subtotal:"Товары", askItems:"Цена по запросу", total:"Итого", checkout:"Оформить заказ",
    cartNote:"По товарам без цены оператор сообщит точную стоимость.",
    calcH:"Калькулятор расчёта", calcSub:"Мгновенно рассчитайте, сколько материала нужно для комнаты.",
    calcPlintusT:"Плинтус / Молдинг", calcPlintusS:"Нужная длина по периметру комнаты",
    roomL:"Длина комнаты (м)", roomW:"Ширина комнаты (м)", profLen:"Длина профиля (м)", reserve:"Запас (%)",
    calcBtn:"Рассчитать", calcResUnit:"шт профиля", calcPerim:"Периметр", calcPanelT:"Декор-панель",
    calcPanelS:"Количество панелей по площади стены", wallW:"Ширина стены (м)", wallH:"Высота стены (м)",
    panelUnit:"шт панели (0.6×1.2 м)", calcHint:"Результат примерный. Для точного расчёта обратитесь к оператору.",
    profile:"Профиль", guest:"Гость", client:"Клиент Universal Decor",
    stOrders:"Заказы", stFavs:"Избранное", stCart:"В корзине",
    myOrders:"Мои заказы", myFavs:"Избранное", contact:"Контакты", delivery:"Доставка и оплата",
    about:"О нас", hours:"Время работы", hoursV:"Ежедневно 9:00 – 19:00",
    addr:"Адрес", phone:"Телефон", site:"Веб-сайт",
    coH:"Оформление заказа", coName:"Ваше имя", coPhone:"Номер телефона",
    coAddr:"Адрес доставки", coComment:"Комментарий (необязательно)", coSubmit:"Отправить заказ",
    coItems:"Состав заказа", back:"Назад",
    orderOk:"Заказ принят! ✓", orderOkS:"Наш оператор скоро свяжется с вами.",
    needName:"Введите имя", needPhone:"Введите номер телефона",
    added:"Добавлено в корзину", favOn:"Добавлено в избранное", favOff:"Убрано из избранного",
    favEmpty:"Избранное пусто", favEmptyS:"Отмечайте товары через ❤",
    ordEmpty:"Заказов нет", ordEmptyS:"Сделайте первый заказ",
    pcs:"шт", share:"Поделиться", descLabel:"О товаре", units:{metr:"метр",dona:"шт","kv.m":"кв.м","dona (0.60 kv)":"шт"},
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
  podlojka:{uz:"Pol qoplamasi tagiga yoziladigan taglik (gармошка). Issiqlik va tovush izolyatsiyasini oshiradi, polni tekislaydi.",
            ru:"Подложка-гармошка под напольное покрытие. Улучшает тепло- и звукоизоляцию, выравнивает пол."},
  penoshit:{uz:"Devor va shift uchun yengil penoshit qoplama. Oson kesiladi va o'rnatiladi, qo'shimcha izolyatsiya beradi.",
            ru:"Лёгкое покрытие пеношит для стен и потолка. Легко режется и монтируется, даёт дополнительную изоляцию."},
};
const prodDesc = p => (CAT_DESC[p.cat] ? CAT_DESC[p.cat][lang] : "");

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const el = (id) => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmtSum = n => n.toLocaleString("ru-RU").replace(/,/g," ") + " so'm";
const catName = c => lang==="ru" ? c.ru : c.name;
const catOf = id => CATEGORIES.find(c=>c.id===id);
const prod = id => PRODUCTS.find(p=>p.id===id);
const cartCount = () => Object.values(cart).reduce((a,b)=>a+b,0);
function haptic(type){ try{ if(type==="sel") tg.HapticFeedback.selectionChanged(); else tg.HapticFeedback.impactOccurred(type||"light"); }catch(e){} }
function hapticN(t){ try{ tg.HapticFeedback.notificationOccurred(t); }catch(e){} }

/* placeholder SVG for products without image */
const PH = `<div class="pc-ph"><svg viewBox="0 0 80 80" fill="none"><rect x="14" y="20" width="52" height="12" rx="2" stroke="#C6A36A" stroke-width="2.2"/><rect x="14" y="36" width="52" height="12" rx="2" stroke="#C6A36A" stroke-width="2.2"/><rect x="14" y="52" width="36" height="8" rx="2" stroke="#C6A36A" stroke-width="1.8"/><path d="M20 20v28M30 20v28M44 20v28" stroke="#C6A36A" stroke-width="1" opacity=".5"/></svg></div>`;
const PHbig = `<div class="sheet-ph"><svg viewBox="0 0 80 80" fill="none"><rect x="14" y="20" width="52" height="12" rx="2" stroke="#C6A36A" stroke-width="2.2"/><rect x="14" y="36" width="52" height="12" rx="2" stroke="#C6A36A" stroke-width="2.2"/><rect x="14" y="52" width="36" height="8" rx="2" stroke="#C6A36A" stroke-width="1.8"/></svg></div>`;
const PHci = `<div class="ci-ph"><svg viewBox="0 0 60 60" fill="none"><rect x="10" y="16" width="40" height="9" rx="2" stroke="#C6A36A" stroke-width="2"/><rect x="10" y="29" width="40" height="9" rx="2" stroke="#C6A36A" stroke-width="2"/><rect x="10" y="42" width="26" height="6" rx="2" stroke="#C6A36A" stroke-width="1.6"/></svg></div>`;

function priceHtml(p){
  if(typeof p.price === "number") return `<span class="v">${fmtSum(p.price)}</span>${p.unit?`<span class="u">/ ${t("units")[p.unit]||p.unit}</span>`:""}`;
  if(p.priceText) return `<span class="v">${esc(p.priceText)}</span>${p.unit?`<span class="u">/ ${t("units")[p.unit]||p.unit}</span>`:""}`;
  return `<span class="ask">${t("priceAsk")}</span>`;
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
      <div class="adv-c"><div class="i">🚚</div><div class="t">${t("advFree")}</div></div>
      <div class="adv-c"><div class="i">📦</div><div class="t">${t("advUz")}</div></div>
      <div class="adv-c"><div class="i">🛡️</div><div class="t">${t("advQual")}</div></div>
      <div class="adv-c"><div class="i">💬</div><div class="t">${t("advConsult")}</div></div>
    </div>

    <div class="sec">
      <div class="sec-h"><div class="sec-t"><span class="bar"></span>${t("cats")}</div>
        <div class="sec-l" onclick="go('catalog')">${t("all")} →</div></div>
      <div class="cat-grid">
        ${CATEGORIES.map(c=>{
          const n = PRODUCTS.filter(p=>p.cat===c.id).length;
          return `<div class="cat-c" onclick="openCat('${c.id}')">
            <img src="${c.hero}" alt="" loading="lazy">
            <div class="ov"></div><div class="ic">${c.icon}</div>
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
  clearInterval(heroTimer); heroIdx=0;
  heroTimer = setInterval(()=>{
    const track = el("heroTrack"); if(!track){ clearInterval(heroTimer); return; }
    heroIdx = (heroIdx+1)%HERO_SLIDES.length;
    track.style.transform = `translateX(-${heroIdx*100}%)`;
    const dots = el("heroDots"); if(dots) [...dots.children].forEach((d,i)=>d.classList.toggle("on",i===heroIdx));
  }, 4000);
}

/* ═══════════ product card ═══════════ */
function cardHtml(p){
  const q = cart[p.id]||0;
  const isFav = favs.includes(p.id);
  return `<div class="pc">
    <div class="pc-img" onclick="openSheet('${p.id}')">
      ${p.img?`<img src="${p.img}" alt="" loading="lazy">`:PH}
      ${p.tag?`<div class="pc-tag">${esc(p.tag)}</div>`:""}
    </div>
    <button class="pc-fav${isFav?" on":""}" onclick="toggleFav('${p.id}',event)">${isFav?"❤️":"🤍"}</button>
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
function renderCatalog(){
  el("p-catalog").innerHTML = `
    <div class="search-wrap">
      <div class="search">
        <svg viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2"/><path d="M20 20l-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
        <input id="searchIn" placeholder="${t("search")}" value="${esc(searchQ)}">
        <span class="clr${searchQ?" on":""}" id="searchClr">✕</span>
      </div>
    </div>
    <div class="chips" id="chips">
      <div class="chip${!catView?" on":""}" onclick="setCat(null)">${t("all")}</div>
      ${CATEGORIES.map(c=>`<div class="chip${catView===c.id?" on":""}" onclick="setCat('${c.id}')">${c.icon} ${catName(c)}</div>`).join("")}
    </div>
    <div class="prod-grid" id="catGrid"></div>
  `;
  const inp = el("searchIn");
  inp.addEventListener("input", e=>{ searchQ=e.target.value; el("searchClr").classList.toggle("on",!!searchQ); fillGrid(); });
  el("searchClr").addEventListener("click", ()=>{ searchQ=""; inp.value=""; el("searchClr").classList.remove("on"); fillGrid(); inp.focus(); });
  fillGrid();
  // scroll active chip into view
  setTimeout(()=>{ const on=$("#chips .chip.on"); if(on) on.scrollIntoView({inline:"center",block:"nearest"}); },30);
}
function fillGrid(){
  let list = PRODUCTS;
  if(catView) list = list.filter(p=>p.cat===catView);
  if(searchQ){ const q=searchQ.toLowerCase(); list = list.filter(p=>p.name.toLowerCase().includes(q)||(catOf(p.cat)&&catName(catOf(p.cat)).toLowerCase().includes(q))); }
  const g = el("catGrid"); if(!g) return;
  g.innerHTML = list.length ? list.map(cardHtml).join("")
    : `<div class="empty" style="grid-column:1/-1"><div class="ic">🔍</div><h3>${t("notfound")}</h3><p>${t("notfoundS")}</p></div>`;
}
function setCat(id){ catView=id; haptic("sel"); fillGrid();
  document.querySelectorAll("#chips .chip").forEach(c=>c.classList.remove("on"));
  const idx = id ? CATEGORIES.findIndex(c=>c.id===id)+1 : 0;
  const chip = document.querySelectorAll("#chips .chip")[idx]; if(chip){ chip.classList.add("on"); chip.scrollIntoView({inline:"center",block:"nearest"}); }
}
function openCat(id){ catView=id; searchQ=""; go("catalog"); renderCatalog(); el("scroll").scrollTop=0; }

/* ═══════════ PRODUCT SHEET ═══════════ */
function openSheet(id){
  const p = prod(id); if(!p) return; sheetProduct=p; haptic("light");
  const c = catOf(p.cat);
  const q = cart[id]||0;
  const gallery = p.img2
    ? `<div class="sheet-gal">
         <img class="sheet-img" id="shMain" src="${p.img}" alt="">
         <div class="sheet-thumbs">
           <div class="sth on" onclick="swapImg(this,'${p.img}')"><img src="${p.img}" alt=""></div>
           <div class="sth" onclick="swapImg(this,'${p.img2}')"><img src="${p.img2}" alt=""></div>
         </div>
       </div>`
    : (p.img?`<img class="sheet-img" src="${p.img}" alt="">`:PHbig);
  el("sheetBody").innerHTML = `
    ${gallery}
    <div class="sheet-in">
      <div class="sheet-cat">${c?catName(c):""}</div>
      <div class="sheet-nm">${esc(p.name)}</div>
      <div class="sheet-pr${(typeof p.price!=="number"&&!p.priceText)?" ask":""}">
        ${typeof p.price==="number" ? fmtSum(p.price)+(p.unit?` <span class="u">/ ${t("units")[p.unit]||p.unit}</span>`:"")
          : p.priceText ? esc(p.priceText)+(p.unit?` <span class="u">/ ${t("units")[p.unit]||p.unit}</span>`:"")
          : t("priceAsk")}
      </div>
      <div class="specs">${p.specs.map(s=>`<div class="row"><span class="k">${esc(s[0])}</span><span class="v">${esc(s[1])}</span></div>`).join("")}</div>
      ${prodDesc(p)?`<div class="sheet-sec-t">${t("descLabel")}</div><p class="sheet-desc">${esc(prodDesc(p))}</p>`:""}
      ${p.note?`<div class="sheet-note">💡 ${esc(p.note)}</div>`:""}
    </div>`;
  el("sheetFoot").innerHTML = renderSheetFoot(p,q);
  el("sheetOv").classList.add("on"); el("sheet").classList.add("on");
}
function renderSheetFoot(p,q){
  const favOn = favs.includes(p.id);
  const qc = q>0
    ? `<div class="q"><button onclick="sheetQty('${p.id}',-1)">−</button><span id="shQ">${q}</span><button onclick="sheetQty('${p.id}',1)">+</button></div>
       <button class="buy" onclick="closeSheet();go('cart')">${t("inCart")} • ${t("checkout")}</button>`
    : `<button class="ibtn" style="width:48px;height:48px;border:1.5px solid var(--line);border-radius:12px;flex-shrink:0;font-size:20px" onclick="toggleFav('${p.id}',event,true)">${favOn?"❤️":"🤍"}</button>
       <button class="buy" onclick="addCart('${p.id}',event,true)">
         <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>${t("add")}</button>`;
  return qc;
}
function sheetQty(id,d){ chQty(id,d); const p=prod(id); el("sheetFoot").innerHTML=renderSheetFoot(p,cart[id]||0); }
function swapImg(thumbEl,src){ const m=el("shMain"); if(m) m.src=src; document.querySelectorAll(".sth").forEach(x=>x.classList.remove("on")); thumbEl.classList.add("on"); haptic("sel"); }
function closeSheet(){ el("sheetOv").classList.remove("on"); el("sheet").classList.remove("on"); }

/* ═══════════ CART ═══════════ */
function addCart(id,ev,fromSheet){ if(ev) ev.stopPropagation(); cart[id]=(cart[id]||0)+1; persistCart(); haptic("light");
  toast("✓ "+t("added")); refreshAll(); if(fromSheet){ const p=prod(id); el("sheetFoot").innerHTML=renderSheetFoot(p,cart[id]); } }
function chQty(id,d){ cart[id]=(cart[id]||0)+d; if(cart[id]<=0) delete cart[id]; persistCart(); haptic("sel"); refreshAll(); }
function persistCart(){ store.set("cart",cart); updateBadge(); }
function updateBadge(){ const n=cartCount(); const b=el("cartBdg"); b.hidden=n===0; b.textContent=n>99?"99+":n; }

function renderCart(){
  const ids = Object.keys(cart).filter(id=>cart[id]>0 && prod(id));
  if(!ids.length){ el("p-cart").innerHTML = emptyHtml("🛒",t("cartEmpty"),t("cartEmptyS"),t("toCatalog"),"go('catalog')"); return; }
  let sum=0, hasAsk=false;
  const rows = ids.map(id=>{
    const p=prod(id), q=cart[id];
    if(typeof p.price==="number") sum+=p.price*q; else hasAsk=true;
    return `<div class="ci">
      ${p.img?`<img class="ci-img" src="${p.img}" alt="">`:PHci}
      <div class="ci-in">
        <div class="ci-nm">${esc(p.name)}</div>
        <div class="ci-pr${typeof p.price!=="number"?" ask":""}">${typeof p.price==="number"?fmtSum(p.price*q):(p.priceText?esc(p.priceText):t("priceAsk"))}</div>
      </div>
      <div class="ci-q"><button onclick="chQty('${id}',-1)">−</button><span>${q}</span><button onclick="chQty('${id}',1)">+</button></div>
    </div>`;
  }).join("");
  el("p-cart").innerHTML = `
    <div class="cart-list">${rows}</div>
    <div class="cart-foot">
      <div class="cart-sum"><span>${t("subtotal")}</span><span>${sum>0?fmtSum(sum):"—"}</span></div>
      ${hasAsk?`<div class="cart-sum"><span>${t("askItems")}</span><span>+</span></div>`:""}
      <div class="cart-tot"><span>${t("total")}</span><b>${sum>0?fmtSum(sum):t("priceAsk")}</b></div>
      ${hasAsk?`<div class="cart-note">${t("cartNote")}</div>`:""}
      <button class="btn-primary" onclick="go('checkout')">
        ${t("checkout")}
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
    </div>`;
}
function emptyHtml(ic,h,s,cta,act){ return `<div class="empty"><div class="ic">${ic}</div><h3>${h}</h3><p>${s}</p>${cta?`<button class="cta" onclick="${act}">${cta}</button>`:""}</div>`; }

/* ═══════════ FAVS ═══════════ */
function toggleFav(id,ev,fromSheet){ if(ev) ev.stopPropagation();
  const i=favs.indexOf(id);
  if(i>=0){ favs.splice(i,1); toast(t("favOff")); } else { favs.push(id); toast("❤️ "+t("favOn")); haptic("light"); }
  store.set("favs",favs); refreshAll();
  if(fromSheet && sheetProduct){ el("sheetFoot").innerHTML=renderSheetFoot(sheetProduct,cart[id]||0); }
}

/* ═══════════ CALCULATOR ═══════════ */
function renderCalc(){
  el("p-calc").innerHTML = `
    <div class="calc-intro"><h2 class="serif">${t("calcH")}</h2><p>${t("calcSub")}</p></div>
    <div class="calc-card">
      <h3>📏 ${t("calcPlintusT")}</h3><div class="sub">${t("calcPlintusS")}</div>
      <div class="field-row">
        <div class="field"><label>${t("roomL")}</label><input type="number" inputmode="decimal" id="rL" placeholder="5"></div>
        <div class="field"><label>${t("roomW")}</label><input type="number" inputmode="decimal" id="rW" placeholder="4"></div>
      </div>
      <div class="field-row">
        <div class="field"><label>${t("profLen")}</label><input type="number" inputmode="decimal" id="pLen" value="2"></div>
        <div class="field"><label>${t("reserve")}</label><input type="number" inputmode="decimal" id="rsv" value="10"></div>
      </div>
      <button class="btn-primary" onclick="calcPlintus()">${t("calcBtn")}</button>
      <div class="calc-res" id="resP"></div>
    </div>
    <div class="calc-card">
      <h3>🧩 ${t("calcPanelT")}</h3><div class="sub">${t("calcPanelS")}</div>
      <div class="field-row">
        <div class="field"><label>${t("wallW")}</label><input type="number" inputmode="decimal" id="wW" placeholder="4"></div>
        <div class="field"><label>${t("wallH")}</label><input type="number" inputmode="decimal" id="wH" placeholder="2.8"></div>
      </div>
      <div class="field"><label>${t("reserve")}</label><input type="number" inputmode="decimal" id="rsv2" value="10"></div>
      <button class="btn-primary" onclick="calcPanel()">${t("calcBtn")}</button>
      <div class="calc-res" id="resPanel"></div>
    </div>
    <div style="padding:10px 16px 20px"><p style="font-size:11.5px;color:var(--fg-m);text-align:center">${t("calcHint")}</p></div>
  `;
}
function calcPlintus(){
  const L=+el("rL").value, W=+el("rW").value, PL=+el("pLen").value||2, R=+el("rsv").value||0;
  if(!L||!W){ haptic("rigid"); return; }
  const perim = 2*(L+W); const need = Math.ceil(perim*(1+R/100)/PL);
  haptic("light");
  el("resP").innerHTML = `<div class="big">${need}</div><div class="lbl">${t("calcResUnit")} (${PL} m)</div><div class="hint">${t("calcPerim")}: ${perim.toFixed(1)} m · +${R}%</div>`;
  el("resP").classList.add("on");
}
function calcPanel(){
  const W=+el("wW").value, H=+el("wH").value, R=+el("rsv2").value||0;
  if(!W||!H){ haptic("rigid"); return; }
  const area=W*H; const panelArea=0.6*1.2; const need=Math.ceil(area*(1+R/100)/panelArea);
  haptic("light");
  el("resPanel").innerHTML = `<div class="big">${need}</div><div class="lbl">${t("panelUnit")}</div><div class="hint">${(area).toFixed(1)} m² · +${R}%</div>`;
  el("resPanel").classList.add("on");
}

/* ═══════════ PROFILE ═══════════ */
function renderProfile(){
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
      <div class="pstat"><b>${orders.length}</b><span>${t("stOrders")}</span></div>
      <div class="pstat"><b>${favs.length}</b><span>${t("stFavs")}</span></div>
      <div class="pstat"><b>${cartCount()}</b><span>${t("stCart")}</span></div>
    </div>
    <div class="info-g">
      <div class="info-card">
        <div class="irow" onclick="go('cart')"><div class="i">🛒</div><div class="t"><b>${t("checkout")}</b><span>${cartCount()} ${t("pcs")}</span></div><div class="arr">›</div></div>
        <div class="irow" onclick="showFavs()"><div class="i">❤️</div><div class="t"><b>${t("myFavs")}</b><span>${favs.length} ${t("pcs")}</span></div><div class="arr">›</div></div>
        <div class="irow" onclick="showOrders()"><div class="i">📦</div><div class="t"><b>${t("myOrders")}</b><span>${orders.length} ${t("pcs")}</span></div><div class="arr">›</div></div>
      </div>
      <div class="info-card">
        <div class="irow" onclick="openTel()"><div class="i">📞</div><div class="t"><b>${t("phone")}</b><span>${CONTACT.phone}</span></div><div class="arr">›</div></div>
        <div class="irow"><div class="i">🕐</div><div class="t"><b>${t("hours")}</b><span>${t("hoursV")}</span></div></div>
        <div class="irow" onclick="openMap()"><div class="i">📍</div><div class="t"><b>${t("addr")}</b><span>${CONTACT.addr} · Xaritada ko'rish</span></div><div class="arr">›</div></div>
      </div>
      <div class="info-card">
        <div class="irow" onclick="shareApp()"><div class="i">📤</div><div class="t"><b>${t("share")}</b></div><div class="arr">›</div></div>
        <div class="irow" onclick="toggleLang()"><div class="i">🌍</div><div class="t"><b>${lang==="uz"?"Til: O'zbekcha":"Язык: Русский"}</b></div><div class="arr">›</div></div>
      </div>
    </div>
    <div style="height:12px"></div>`;
}
function showFavs(){
  if(!favs.length){ toast(t("favEmpty")); return; }
  catView=null; searchQ=""; go("catalog"); renderCatalog();
  setTimeout(()=>{ const g=el("catGrid"); if(g) g.innerHTML = favs.map(prod).filter(Boolean).map(cardHtml).join(""); el("scroll").scrollTop=0; },30);
}
function showOrders(){
  if(!orders.length){ toast(t("ordEmpty")); return; }
  const rows = orders.slice().reverse().map(o=>`
    <div class="info-card"><div class="irow" style="cursor:default">
      <div class="i">📦</div><div class="t"><b>#${o.id} · ${o.date}</b><span>${o.items.length} ${t("pcs")} · ${o.total||t("priceAsk")}</span></div>
    </div></div>`).join("");
  el("p-profile").innerHTML = `<div class="lp-hdr"><button class="bk" onclick="go('profile')"><svg viewBox="0 0 24 24" fill="none"><path d="M15 6l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div><h2>${t("myOrders")}</h2></div></div><div class="info-g">${rows}</div>`;
}

/* ═══════════ CHECKOUT ═══════════ */
function renderCheckout(){
  const ids = Object.keys(cart).filter(id=>cart[id]>0&&prod(id));
  if(!ids.length){ go("cart"); return; }
  let sum=0, hasAsk=false;
  const items = ids.map(id=>{ const p=prod(id),q=cart[id]; if(typeof p.price==="number") sum+=p.price*q; else hasAsk=true;
    return `<div class="specs" style="margin-bottom:8px"><div class="row"><span class="k">${esc(p.name)} × ${q}</span><span class="v">${typeof p.price==="number"?fmtSum(p.price*q):t("priceAsk")}</span></div></div>`; }).join("");
  const saved = store.get("profileInfo",{});
  el("p-checkout").innerHTML = `
    <div class="lp-hdr"><button class="bk" onclick="go('cart')"><svg viewBox="0 0 24 24" fill="none"><path d="M15 6l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div><h2>${t("coH")}</h2></div></div>
    <div class="co-form">
      <div class="field"><label>${t("coName")} *</label><input id="coName" placeholder="${t("coName")}" value="${esc(saved.name||"")}"></div>
      <div class="field"><label>${t("coPhone")} *</label><input id="coPhone" type="tel" inputmode="tel" placeholder="+998 __ ___ __ __" value="${esc(saved.phone||"")}"></div>
      <div class="field"><label>${t("coAddr")}</label><input id="coAddr" placeholder="${t("coAddr")}" value="${esc(saved.addr||"")}"></div>
      <div class="field"><label>${t("coComment")}</label><textarea id="coComment" rows="2" style="width:100%;padding:12px 13px;background:var(--surf2);border:1.5px solid transparent;border-radius:9px;color:var(--fg);outline:none;resize:none">${esc(saved.comment||"")}</textarea></div>
      <div class="sec-t" style="font-size:16px;margin:14px 0 10px"><span class="bar"></span>${t("coItems")}</div>
      ${items}
      <div class="cart-tot" style="padding:4px 2px"><span>${t("total")}</span><b>${sum>0?fmtSum(sum):t("priceAsk")}</b></div>
      ${hasAsk?`<div class="cart-note" style="margin-bottom:12px">${t("cartNote")}</div>`:""}
      <button class="btn-primary" id="coSubmit" style="margin-bottom:20px">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>
        ${t("coSubmit")}</button>
    </div>`;
  el("coSubmit").addEventListener("click", submitOrder);
}
function submitOrder(){
  const name=el("coName").value.trim(), phone=el("coPhone").value.trim();
  const addr=el("coAddr").value.trim(), comment=el("coComment").value.trim();
  if(!name){ toast("⚠️ "+t("needName")); el("coName").focus(); hapticN("error"); return; }
  if(!phone){ toast("⚠️ "+t("needPhone")); el("coPhone").focus(); hapticN("error"); return; }
  store.set("profileInfo",{name,phone,addr,comment});
  const ids = Object.keys(cart).filter(id=>cart[id]>0&&prod(id));
  let sum=0; const items = ids.map(id=>{ const p=prod(id),q=cart[id];
    const price = typeof p.price==="number"?p.price*q:null; if(price) sum+=price;
    return {id,name:p.name,qty:q,price:typeof p.price==="number"?p.price:(p.priceText||null),unit:p.unit||null}; });
  const order = { id: Date.now().toString().slice(-6), date:new Date().toLocaleDateString("ru-RU"),
    name, phone, addr, comment, items, sum, total: sum>0?fmtSum(sum):t("priceAsk"), lang };

  // send to bot
  const payload = JSON.stringify({ type:"order", ...order });
  let sent=false;
  try { if(tg && tg.sendData){ tg.sendData(payload); sent=true; } } catch(e){}

  orders.push({id:order.id,date:order.date,items,total:order.total}); store.set("orders",orders);
  cart={}; persistCart();
  hapticN("success");
  showOrderOk();
  if(sent){ setTimeout(()=>{ try{ tg.close(); }catch(e){} }, 2500); }
}
function showOrderOk(){
  el("p-checkout").innerHTML = `<div class="empty" style="padding-top:80px">
    <div class="ic" style="background:var(--green);color:#fff;font-size:46px">✓</div>
    <h3>${t("orderOk")}</h3><p>${t("orderOkS")}</p>
    <button class="cta" onclick="go('home')">${t("heroBtn")}</button></div>`;
  go("checkout");
}

/* ═══════════ NAV ═══════════ */
function go(tab){
  // checkout is a sub-page reachable from cart
  curTab = (tab==="checkout") ? "cart" : tab;
  document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
  el("p-"+tab).classList.add("active");
  document.querySelectorAll(".nb").forEach(n=>n.classList.toggle("on", n.dataset.tab===curTab));
  el("scroll").scrollTop=0;
  haptic("sel");
  if(tab==="home") renderHome();
  else { clearInterval(heroTimer); }
  if(tab==="catalog") renderCatalog();
  if(tab==="cart") renderCart();
  if(tab==="calc") renderCalc();
  if(tab==="profile") renderProfile();
  if(tab==="checkout") renderCheckout();
  // Telegram back button
  try{
    if(tab==="home"){ tg.BackButton.hide(); }
    else { tg.BackButton.show(); }
  }catch(e){}
}
function refreshAll(){
  updateBadge();
  if(curTab==="home" && el("p-home").classList.contains("active")){ /* keep cards' qty */
    // light refresh of visible grids
  }
  const activeId = document.querySelector(".page.active")?.id;
  if(activeId==="p-catalog") fillGrid();
  if(activeId==="p-cart") renderCart();
  if(activeId==="p-home") { // re-render product cards qty
    const grid = $("#p-home .prod-grid"); if(grid){ const panels=PRODUCTS.filter(p=>p.cat==="panel"&&p.img).slice(0,6); grid.innerHTML=panels.map(cardHtml).join(""); }
  }
  if(activeId==="p-profile") renderProfile();
}

/* ═══════════ actions ═══════════ */
function toast(msg){ const el_=el("toast"); el_.textContent=msg; el_.classList.add("on"); clearTimeout(el_._t); el_._t=setTimeout(()=>el_.classList.remove("on"),2200); }
function openTel(){ location.href="tel:"+CONTACT.phone.replace(/\s/g,""); }
function openMap(){ try{ if(tg&&tg.openLink){tg.openLink(CONTACT.mapUrl);return;} }catch(e){} window.open(CONTACT.mapUrl,"_blank"); }
function shareApp(){ const url="https://t.me/"+CONTACT.tg.replace("@",""); const txt=lang==="uz"?"Universal Decor — premium dekor materiallari do'koni 🏛️":"Universal Decor — магазин премиум декор материалов 🏛️";
  try{ if(tg&&tg.openTelegramLink){ tg.openTelegramLink("https://t.me/share/url?url="+encodeURIComponent(url)+"&text="+encodeURIComponent(txt)); return; } }catch(e){}
  try{ if(navigator.share){ navigator.share({title:"Universal Decor",text:txt,url}); return; } }catch(e){}
  toast(url);
}

/* theme */
function applyTheme(){
  let dark;
  if(theme==="dark") dark=true; else if(theme==="light") dark=false;
  else dark = tg && tg.colorScheme ? tg.colorScheme==="dark" : matchMedia("(prefers-color-scheme:dark)").matches;
  document.documentElement.classList.toggle("dark",dark);
  try{ tg.setHeaderColor(dark?"#0E1726":"#FFFFFF"); tg.setBackgroundColor(dark?"#10151F":"#F6F2EA"); }catch(e){}
}
function toggleTheme(){ const cur=document.documentElement.classList.contains("dark"); theme=cur?"light":"dark"; store.set("theme",theme); applyTheme(); haptic("light"); }
function toggleLang(){ lang=lang==="uz"?"ru":"uz"; store.set("lang",lang); el("langBtn").textContent=lang.toUpperCase(); haptic("sel"); go(curTab); }

/* ═══════════ init ═══════════ */
function init(){
  try{ if(tg){ tg.ready(); tg.expand(); tg.enableClosingConfirmation&&tg.enableClosingConfirmation(); } }catch(e){}
  el("langBtn").textContent = lang.toUpperCase();
  applyTheme();
  updateBadge();
  renderHome();

  // nav
  document.querySelectorAll(".nb").forEach(n=>n.addEventListener("click",()=>go(n.dataset.tab)));
  // header
  el("themeBtn").addEventListener("click",toggleTheme);
  el("langBtn").addEventListener("click",toggleLang);
  // menu
  el("menuBtn").addEventListener("click",()=>{ el("menuOv").classList.add("on"); setTimeout(()=>el("menu").classList.add("on"),10); });
  el("menuOv").addEventListener("click",closeMenu);
  function closeMenu(){ el("menu").classList.remove("on"); setTimeout(()=>el("menuOv").classList.remove("on"),150); }
  document.querySelectorAll(".mi").forEach(m=>m.addEventListener("click",()=>{ closeMenu();
    const a=m.dataset.m; if(a==="share")shareApp(); if(a==="call")openTel(); if(a==="map")openMap(); if(a==="about")go("profile"); }));
  // sheet
  el("sheetOv").addEventListener("click",closeSheet);
  el("sheetX").addEventListener("click",closeSheet);
  // telegram back
  try{ tg.BackButton.onClick(()=>{ if(el("sheet").classList.contains("on")){ closeSheet(); return; }
    const a=document.querySelector(".page.active")?.id;
    if(a==="p-checkout") go("cart"); else go("home"); }); }catch(e){}
  // theme change live
  try{ tg.onEvent("themeChanged",applyTheme); }catch(e){}
  matchMedia("(prefers-color-scheme:dark)").addEventListener("change",()=>{ if(!theme) applyTheme(); });
  // deep-link: #catalog | #calc | #cart | #profile | #id=<product>
  const h=(location.hash||"").replace("#","");
  if(["catalog","calc","cart","profile"].includes(h)) go(h);
  else if(h.startsWith("id=")){ const pid=h.slice(3); if(prod(pid)){ go("catalog"); setTimeout(()=>openSheet(pid),60); } }
}
document.addEventListener("DOMContentLoaded",init);
