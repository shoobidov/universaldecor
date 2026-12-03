/* Universal Decor — mahsulotlar bazasi (UD Catalog 2026 + 125.docx narxlari) */

const CONTACT = {
  brand: "Universal Decor",
  phone: "+998 94 400 44 34",
  tg: "@universal_decorbot",
  payTg: "@qwerty_00728",
  channelUrl: "https://t.me/Universaldecoruzb",
  channelName: "@Universaldecoruzb",
  igUrl: "https://instagram.com/universaldecor.uz",
  igName: "universaldecor.uz",
  geo: { lat: 41.3770856, lon: 69.3858812 },
  mapUrl: "https://maps.app.goo.gl/xVxweRoreYHAxLoS6",
  addr: "Intilish 19, Qibray tumani",
};

const CATEGORIES = [
  { id:"plintus",    name:"Shift karnizlari",  ru:"Плинтус потолочный", icon:"cornice",  em:"🏛️", hero:"img/hero_plintus.jpg?v=7" },
  { id:"molding",    name:"Moldinglar",         ru:"Молдинг",            icon:"molding",  em:"✨", hero:"img/hero_molding.jpg?v=7" },
  { id:"fasad",      name:"Fasad dekor",        ru:"Фасад",              icon:"facade",   em:"🏢", hero:"img/hero_fasad.jpg?v=7" },
  { id:"duro",       name:"Dyuropolimer",       ru:"Дюрополимер",        icon:"duro",     em:"💠", hero:"img/hero_duro.jpg?v=7" },
  { id:"panel",      name:"Dekor panellar",     ru:"Декор панели",       icon:"panel",    em:"🧩", hero:"img/hero_panel.jpg?v=7" },
  { id:"penoplast",  name:"Penoplast bloklar",  ru:"Пенопласт блоки",    icon:"block",    em:"⬜", hero:"img/hero_penoplast.jpg?v=7" },
  { id:"polistirol", name:"Polistirol bloklar", ru:"Полистирол блоки",   icon:"brick",    em:"🧱", hero:"img/hero_polistirol.jpg?v=7" },
  { id:"polibeton",  name:"Polistirol beton",   ru:"Полистирол бетон",   icon:"bag",      em:"🏗️", hero:"img/hero_polibeton.jpg?v=7" },
  { id:"podlojka",   name:"Podlojka",           ru:"Подложка",           icon:"roll",     em:"📐", hero:"img/hero_podlojka.jpg?v=7" },
  { id:"penoshit",   name:"Penoshit",           ru:"Пеношит",            icon:"grid",     em:"🔳", hero:"img/hero_penoshit.jpg?v=7" },
];

const S = (w, l, q) => {
  const a = [];
  if (w) a.push(["Eni (qalinligi)", w]);
  if (l) a.push(["Uzunligi", l]);
  if (q) a.push(["Upakovkada", q]);
  return a;
};
const IMG = id => "img/prod_" + id + ".jpg?v=7";
const PANEL_PRICE_NOTE = "Poliuretan o'lchamga qarab: 1.20×0.60 — 18 $ | 2.90×0.60 — 60 $ | 2.40×0.80 — 70 $ | 3.00×1.20 — 110 $";

const PRODUCTS = [
  // ── Shift karnizlari (Плинтус потолочный) ──
  { id:"UD50_50",  cat:"plintus", name:"UD 50/50",  img:IMG("UD50_50"),  specs:S("71 mm","2000 mm","100 dona"), price:null, tag:"Hit" },
  { id:"UD60_60",  cat:"plintus", name:"UD 60/60",  img:IMG("UD60_60"),  specs:S("85 mm","2000 mm","80 dona"),  price:null },
  { id:"UD80_80",  cat:"plintus", name:"UD 80/80",  img:IMG("UD80_80"),  specs:S("113 mm","2000 mm","40 dona"), price:null },
  { id:"UD65_60",  cat:"plintus", name:"UD 65/60",  img:IMG("UD65_60"),  specs:S("90 mm","2000 mm","65 dona"),  price:null },
  { id:"UD70_70",  cat:"plintus", name:"UD 70/70",  img:IMG("UD70_70"),  specs:S("100 mm","2000 mm","50 dona"), price:null },
  { id:"UD75_75",  cat:"plintus", name:"UD 75/75",  img:IMG("UD75_75"),  specs:S("100 mm","2000 mm","58 dona"), price:null },
  { id:"UD80_30",  cat:"plintus", name:"UD 80/30",  img:IMG("UD80_30"),  specs:S("85 mm","2000 mm","70 dona"),  price:null },
  { id:"UD100_40", cat:"plintus", name:"UD 100/40", img:IMG("UD100_40"), specs:S("108 mm","2000 mm","50 dona"), price:null },
  { id:"UD80_31",  cat:"plintus", name:"UD 80/31",  img:IMG("UD80_31"),  specs:S("90 mm","2000 mm","70 dona"),  price:null },
  { id:"UD100_41", cat:"plintus", name:"UD 100/41", img:IMG("UD100_41"), specs:S("120 mm","2000 mm","50 dona"), price:null },
  { id:"UD120_41", cat:"plintus", name:"UD 120/41", img:IMG("UD120_41"), specs:S("127 mm","2000 mm","36 dona"), price:null },
  { id:"UD80_32",  cat:"plintus", name:"UD 80/32",  img:IMG("UD80_32"),  specs:S("85 mm","2000 mm","110 dona"), price:null },
  { id:"UD100_42", cat:"plintus", name:"UD 100/42", img:IMG("UD100_42"), specs:S("100 mm","2000 mm","40 dona"), price:null },
  { id:"UD140_30", cat:"plintus", name:"UD 140/30", img:IMG("UD140_30"), specs:S("140 mm","2000 mm","50 dona"), price:null, tag:"Keng" },
  { id:"UD120_40", cat:"plintus", name:"UD 120/40", img:IMG("UD120_40"), specs:S("120 mm","2000 mm","36 dona"), price:null },
  { id:"UD100_25", cat:"plintus", name:"UD 100/25", img:IMG("UD100_25"), specs:S("100 mm","2000 mm","40 dona"), price:null },
  { id:"UD100_66", cat:"plintus", name:"UD 100/66", img:IMG("UD100_66"), specs:S("120 mm","2000 mm","40 dona"), price:null },
  { id:"UD120_50", cat:"plintus", name:"UD 120/50", img:IMG("UD120_50"), specs:S("120 mm","2000 mm","65 dona"), price:null },
  { id:"UD85_60",  cat:"plintus", name:"UD 85/60",  img:IMG("UD85_60"),  specs:S("100 mm","2000 mm","45 dona"), price:null },

  // ── Moldinglar (Молдинг) ──
  { id:"UD20_10", cat:"molding", name:"UD 20/10", img:IMG("UD20_10"), specs:S("20 mm","2000 mm","100 dona"), price:null },
  { id:"UD25_15", cat:"molding", name:"UD 25/15", img:IMG("UD25_15"), specs:S("20 mm","2000 mm","80 dona"),  price:null },
  { id:"UD31_19", cat:"molding", name:"UD 31/19", img:IMG("UD31_19"), specs:S("20 mm","2000 mm","40 dona"),  price:null },
  { id:"UD50_10", cat:"molding", name:"UD 50/10", img:IMG("UD50_10"), specs:S("55 mm","2000 mm","58 dona"),  price:null },
  { id:"UD50_11", cat:"molding", name:"UD 50/11", img:IMG("UD50_11"), specs:S("55 mm","2000 mm","58 dona"),  price:null },
  { id:"UD70_20", cat:"molding", name:"UD 70/20", img:IMG("UD70_20"), specs:S("70 mm","2000 mm","40 dona"),  price:null },
  { id:"UD70_21", cat:"molding", name:"UD 70/21", img:IMG("UD70_21"), specs:S("70 mm","2000 mm","40 dona"),  price:null },
  { id:"UD80_10", cat:"molding", name:"UD 80/10", img:IMG("UD80_10"), specs:S("71 mm","2000 mm","50 dona"),  price:null },

  // ── Fasad dekor (Фасад) + 125.docx narxlari ──
  { id:"F_karniz",  cat:"fasad", name:"Fasad karniz 15/7",            img:IMG("F_karniz"),   specs:[["Uzunligi","2000 mm"],["Penoplast","16 plt"]], price:23000, unit:"metr", note:"G.Sepma yoki Kvarsoviy pisok qoplamali (23 000–24 000 so'm)" },
  { id:"F_padak",   cat:"fasad", name:"Padakolnik 15/5",              img:IMG("F_padak"),    specs:[["Uzunligi","2000 mm"],["Penoplast","16 plt"]], price:17000, unit:"metr", note:"17 000–22 000 so'm" },
  { id:"F_rells",   cat:"fasad", name:"Rells / Molding 12/3",         img:IMG("F_rells"),    specs:[["Uzunligi","2000 mm"],["Penoplast","16 plt"]], price:12000, unit:"metr", note:"12 000–19 000 so'm" },
  { id:"F_stop",    cat:"fasad", name:"Stop Tepa / Pas",              img:IMG("F_molding2"), specs:[["Tur","Qo'shimcha detal"],["Penoplast","16 plt"]], price:15000, unit:"dona" },
  { id:"F_zamok",   cat:"fasad", name:"Detallar (Zamok)",             img:IMG("F_photo"),    specs:[["Tur","Burchak detali"],["Penoplast","16 plt"]], price:35000, unit:"dona", note:"35 000 so'm atrofida" },
  { id:"F_termo_g", cat:"fasad", name:"Termopanel — Gruntovka Sepma", img:IMG("F_photo"),    specs:[["Penoplast","16 plt"],["Qalinligi","3 sm"],["O'lcham","30 × 200 sm"]], price:75000, unit:"kv.m", note:"Fuga bo'ladi (bir-biriga kiyiladi). Ustidan travertin / fasad emulsa+lak" },
  { id:"F_termo_k", cat:"fasad", name:"Termopanel — Kvarsoviy Pisok", img:IMG("F_photo"),    specs:[["Penoplast","16 plt"],["Qalinligi","3 sm"],["O'lcham","30 × 200 sm"]], price:105000, unit:"kv.m", note:"Quyma xolatda, ustidan fasad emulsa+lak qilinadi" },

  // ── Dyuropolimer (Дюрополимер) ──
  { id:"UDP120_40", cat:"duro", name:"UDP 120/40",     img:IMG("UDP120_40"), specs:[["Eni","70 mm"],["Uzunligi","2400 mm"],["Upakovkada","100 dona"]], price:null },
  { id:"UDP100_40", cat:"duro", name:"UDP 100/40",     img:IMG("UDP100_40"), specs:[["Eni","70 mm"],["Uzunligi","2400 mm"],["Upakovkada","80 dona"]],  price:null },
  { id:"UDP70_20",  cat:"duro", name:"UDP 70/20",      img:IMG("UDP70_20"),  specs:[["Eni","70 mm"],["Uzunligi","2400 mm"],["Upakovkada","40 dona"]],  price:null },
  { id:"UDP50_20",  cat:"duro", name:"UDP 50/20",      img:IMG("UDP50_20"),  specs:[["Eni","70 mm"],["Uzunligi","2400 mm"],["Upakovkada","58 dona"]],  price:null },
  { id:"UDP80_20",  cat:"duro", name:"UDP 80/20",      img:IMG("UDP80_20"),  specs:[["Eni","70 mm"],["Uzunligi","2400 mm"],["Upakovkada","58 dona"]],  price:null },
  { id:"UDP60_20",  cat:"duro", name:"UDP 60/20",      img:IMG("UDP60_20"),  specs:[["Eni","70 mm"],["Uzunligi","2400 mm"],["Upakovkada","40 dona"]],  price:null },
  { id:"UDP40_20",  cat:"duro", name:"UDP 40/20",      img:IMG("UDP40_20"),  specs:[["Eni","70 mm"],["Uzunligi","2400 mm"],["Upakovkada","40 dona"]],  price:null },
  { id:"UDP40_15",  cat:"duro", name:"UDP 40/15",      img:IMG("UDP40_15"),  specs:[["Eni","70 mm"],["Uzunligi","2400 mm"],["Upakovkada","50 dona"]],  price:null },
  { id:"UDP80_15",  cat:"duro", name:"UDP 80/15",      img:IMG("UDP80_15"),  specs:[["Eni","70 mm"],["Uzunligi","2400 mm"],["Upakovkada","36 dona"]],  price:null },
  { id:"UDP100_15", cat:"duro", name:"UDP 100/15",     img:IMG("UDP100_15"), specs:[["Eni","70 mm"],["Uzunligi","2400 mm"],["Upakovkada","40 dona"]],  price:null },
  { id:"UDP250A",   cat:"duro", name:"UDP 250/14 (A)", img:IMG("UDP250A"),   specs:S("25 mm","3000 mm","40 dona"), price:null },
  { id:"UDP250B",   cat:"duro", name:"UDP 250/14 (B)", img:IMG("UDP250B"),   specs:S("35 mm","3000 mm","25 dona"), price:null },
  { id:"UDP250C",   cat:"duro", name:"UDP 250/14 (C)", img:IMG("UDP250C"),   specs:S("35 mm","3000 mm","15 dona"), price:null },
  { id:"UDP250D",   cat:"duro", name:"UDP 250/14 (D)", img:IMG("UDP250D"),   specs:S("25 mm","3000 mm","15 dona"), price:null },

  // ── Dekor panellar (Декор панели + Poliuretan o'lchamlar 125.docx) ──
  { id:"P_polur1",  cat:"panel", name:"Poliuretan 1.20 × 0.60", img:"img/panel_Skala.jpg",         img2:"img/swatch_Skala.jpg",         specs:[["O'lcham","1.20 × 0.60 m"],["Material","Poliuretan"],["Ustidan","Kraska bilan rang beriladi"]], usd:18,  priceText:"18 $",  price:null, unit:"dona", note:"Xona ichki dekori uchun — yengil, mustahkam, izolyatsiya vazifasini ham bajaradi", tag:"Hit" },
  { id:"P_polur2",  cat:"panel", name:"Poliuretan 2.40 × 0.80", img:"img/panel_Klassika.jpg",      img2:"img/swatch_Klassika.jpg",      specs:[["O'lcham","2.40 × 0.80 m"],["Material","Poliuretan"],["Ustidan","Kraska bilan rang beriladi"]], usd:70,  priceText:"70 $",  price:null, unit:"dona", note:"Katta o'lchamli dekorativ panel — chiroyli, tez va oson o'rnatiladi" },
  { id:"P_polur3",  cat:"panel", name:"Poliuretan 3.00 × 1.20", img:"img/panel_Obemnye_volny.jpg", img2:"img/swatch_Obemnye_volny.jpg", specs:[["O'lcham","3.00 × 1.20 m"],["Material","Poliuretan"],["Ustidan","Kraska bilan rang beriladi"]], usd:110, priceText:"110 $", price:null, unit:"dona", note:"Maksimal keng formatli poliuretan panel — tez va choklarsiz yopishadi" },
  { id:"P_polur4",  cat:"panel", name:"Poliuretan 2.90 × 0.60", img:"img/panel_Tekstura.jpg",      img2:"img/swatch_Tekstura.jpg",      specs:[["O'lcham","2.90 × 0.60 m"],["Material","Poliuretan"],["Ustidan","Kraska bilan rang beriladi"]], usd:60,  priceText:"60 $",  price:null, unit:"dona", note:"Baland devorlar uchun uzun formatli poliuretan panel" },
  { id:"P_skala",   cat:"panel", name:"Скала",         img:"img/panel_Skala.jpg",         img2:"img/swatch_Skala.jpg",         specs:[["Eni","600 mm"],["Uzunligi","1200 mm"],["Qalinligi","40 mm"]], usd:18, priceText:"18 $", price:null, unit:"dona", note:PANEL_PRICE_NOTE, tag:"Hit" },
  { id:"P_arka",    cat:"panel", name:"Арка",          img:"img/panel_Arka.jpg",          img2:"img/swatch_Arka.jpg",          specs:[["Eni","600 mm"],["Uzunligi","1200 mm"],["Qalinligi","40 mm"]], usd:18, priceText:"18 $", price:null, unit:"dona", note:PANEL_PRICE_NOTE },
  { id:"P_sayhun",  cat:"panel", name:"Сайхун",        img:"img/panel_Sayhun.jpg",        img2:"img/swatch_Sayhun.jpg",        specs:[["Eni","600 mm"],["Uzunligi","1200 mm"],["Qalinligi","40 mm"]], usd:18, priceText:"18 $", price:null, unit:"dona", note:PANEL_PRICE_NOTE },
  { id:"P_melshit", cat:"panel", name:"Мелкий щит",    img:"img/panel_Melkiy_shit.jpg",   img2:"img/swatch_Melkiy_shit.jpg",   specs:[["Eni","600 mm"],["Uzunligi","1200 mm"],["Qalinligi","40 mm"]], usd:18, priceText:"18 $", price:null, unit:"dona", note:PANEL_PRICE_NOTE },
  { id:"P_ornament",cat:"panel", name:"Орнамент",      img:"img/panel_Ornament.jpg",      img2:"img/swatch_Ornament.jpg",      specs:[["Eni","600 mm"],["Uzunligi","1200 mm"],["Qalinligi","40 mm"]], usd:18, priceText:"18 $", price:null, unit:"dona", note:PANEL_PRICE_NOTE },
  { id:"P_shest",   cat:"panel", name:"Шестигранник",  img:"img/panel_Shestigrannik.jpg", img2:"img/swatch_Shestigrannik.jpg", specs:[["Eni","600 mm"],["Uzunligi","1200 mm"],["Qalinligi","40 mm"]], usd:18, priceText:"18 $", price:null, unit:"dona", note:PANEL_PRICE_NOTE },
  { id:"P_shahmat", cat:"panel", name:"Шахмат",        img:"img/panel_Shahmat.jpg",       img2:"img/swatch_Shahmat.jpg",       specs:[["Eni","600 mm"],["Uzunligi","1200 mm"],["Qalinligi","40 mm"]], usd:18, priceText:"18 $", price:null, unit:"dona", note:PANEL_PRICE_NOTE },
  { id:"P_melpol",  cat:"panel", name:"Мелкие полосы", img:"img/panel_Melkie_polosy.jpg", img2:"img/swatch_Melkie_polosy.jpg", specs:[["Eni","600 mm"],["Uzunligi","1200 mm"],["Qalinligi","40 mm"]], usd:18, priceText:"18 $", price:null, unit:"dona", note:PANEL_PRICE_NOTE },
  { id:"P_krupol",  cat:"panel", name:"Крупные полосы",img:"img/panel_Krupnye_polosy.jpg",img2:"img/swatch_Krupnye_polosy.jpg",specs:[["Eni","600 mm"],["Uzunligi","1200 mm"],["Qalinligi","40 mm"]], usd:18, priceText:"18 $", price:null, unit:"dona", note:PANEL_PRICE_NOTE },
  { id:"P_krushit", cat:"panel", name:"Крупный щит",   img:"img/panel_Krupnyy_shit.jpg",  img2:"img/swatch_Krupnyy_shit.jpg",  specs:[["Eni","600 mm"],["Uzunligi","1200 mm"],["Qalinligi","40 mm"]], usd:18, priceText:"18 $", price:null, unit:"dona", note:PANEL_PRICE_NOTE },
  { id:"P_volny",   cat:"panel", name:"Объёмные волны",img:"img/panel_Obemnye_volny.jpg", img2:"img/swatch_Obemnye_volny.jpg", specs:[["Eni","600 mm"],["Uzunligi","1200 mm"],["Qalinligi","40 mm"]], usd:18, priceText:"18 $", price:null, unit:"dona", note:PANEL_PRICE_NOTE, tag:"Yangi" },
  { id:"P_kletka",  cat:"panel", name:"Клетка",        img:"img/panel_Kletka.jpg",        img2:"img/swatch_Kletka.jpg",        specs:[["Eni","600 mm"],["Uzunligi","1200 mm"],["Qalinligi","40 mm"]], usd:18, priceText:"18 $", price:null, unit:"dona", note:PANEL_PRICE_NOTE },
  { id:"P_klas",    cat:"panel", name:"Классика",      img:"img/panel_Klassika.jpg",      img2:"img/swatch_Klassika.jpg",      specs:[["Eni","600 mm"],["Uzunligi","1200 mm"],["Qalinligi","40 mm"]], usd:18, priceText:"18 $", price:null, unit:"dona", note:PANEL_PRICE_NOTE, tag:"Hit" },
  { id:"P_kamen",   cat:"panel", name:"Камень",        img:"img/panel_Kamen.jpg",         img2:"img/swatch_Kamen.jpg",         specs:[["Eni","600 mm"],["Uzunligi","1200 mm"],["Qalinligi","40 mm"]], usd:18, priceText:"18 $", price:null, unit:"dona", note:PANEL_PRICE_NOTE },
  { id:"P_tekst",   cat:"panel", name:"Текстура",      img:"img/panel_Tekstura.jpg",      img2:"img/swatch_Tekstura.jpg",      specs:[["Eni","600 mm"],["Uzunligi","1200 mm"],["Qalinligi","40 mm"]], usd:18, priceText:"18 $", price:null, unit:"dona", note:PANEL_PRICE_NOTE },
  { id:"P_lepest",  cat:"panel", name:"Лепесток",      img:"img/panel_Lepestok.jpg",      img2:"img/swatch_Lepestok.jpg",      specs:[["Eni","600 mm"],["Uzunligi","1200 mm"],["Qalinligi","40 mm"]], usd:18, priceText:"18 $", price:null, unit:"dona", note:PANEL_PRICE_NOTE },
  { id:"P_klas2",   cat:"panel", name:"Классика 2",    img:"img/panel_Klassika2.jpg",     img2:"img/swatch_Klassika2.jpg",     specs:[["Eni","600 mm"],["Uzunligi","1200 mm"],["Qalinligi","40 mm"]], usd:18, priceText:"18 $", price:null, unit:"dona", note:PANEL_PRICE_NOTE },

  // ── Penoplast bloklar (Пенопласт блоки) + 125.docx narxlari ──
  { id:"PP10",   cat:"penoplast", name:"Penoplast blok — 10 plt", img:IMG("PP_block"), specs:[["Zichlik","10 plt"],["O'lcham","600 × 2000 × 1200 mm"]], usd:45,  priceText:"45 $",  price:null, unit:"dona" },
  { id:"PP12",   cat:"penoplast", name:"Penoplast blok — 12 plt", img:IMG("PP_block"), specs:[["Zichlik","12 plt"],["O'lcham","600 × 2000 × 1200 mm"]], usd:55,  priceText:"55 $",  price:null, unit:"dona" },
  { id:"PP16",   cat:"penoplast", name:"Penoplast blok — 16 plt", img:IMG("PP_block"), specs:[["Zichlik","16 plt"],["O'lcham","600 × 2000 × 1200 mm"]], usd:75,  priceText:"75 $",  price:null, unit:"dona", tag:"Hit" },
  { id:"PP18",   cat:"penoplast", name:"Penoplast blok — 18 plt", img:IMG("PP_block"), specs:[["Zichlik","18 plt"],["O'lcham","600 × 2000 × 1200 mm"]], usd:80,  priceText:"80 $",  price:null, unit:"dona" },
  { id:"PP20",   cat:"penoplast", name:"Penoplast blok — 20 plt", img:IMG("PP_block"), specs:[["Zichlik","20 plt"],["O'lcham","600 × 2000 × 1200 mm"]], usd:90,  priceText:"90 $",  price:null, unit:"dona" },
  { id:"PP25",   cat:"penoplast", name:"Penoplast blok — 25 plt", img:IMG("PP_block"), specs:[["Zichlik","25 plt"],["O'lcham","600 × 2000 × 1200 mm"]], usd:110, priceText:"110 $", price:null, unit:"dona" },
  { id:"PP30",   cat:"penoplast", name:"Penoplast blok — 30 plt", img:IMG("PP_block"), specs:[["Zichlik","30 plt"],["O'lcham","600 × 2000 × 1200 mm"]], usd:140, priceText:"140 $", price:null, unit:"dona" },
  { id:"PP_pol", cat:"penoplast", name:"Topliy pol penoplast",    img:IMG("PP_block"), specs:[["Zichlik","25–28 plt"],["O'lcham","600 × 1000 mm (0.60 kv)"],["Qalinligi","4.5 sm"],["Karobkada","14 dona"]], price:30000, unit:"dona", note:"Styajkadan ekonom, tez va oson teriladi" },

  // ── Polistirol bloklar (Полистирол блоки) + narxlar ──
  { id:"PS206030", cat:"polistirol", name:"Polistirol blok 20/30/60", img:IMG("PS206030"), specs:[["Eni","200 mm"],["Uzunligi","600 mm"],["Balandligi","300 mm"]], price:27000, unit:"dona" },
  { id:"PS204030", cat:"polistirol", name:"Polistirol blok 20/30/40", img:IMG("PS204030"), specs:[["Eni","200 mm"],["Uzunligi","400 mm"],["Balandligi","300 mm"]], price:18500, unit:"dona" },
  { id:"PS126030", cat:"polistirol", name:"Polistirol blok 12/30/60", img:IMG("PS126030"), specs:[["Eni","120 mm"],["Uzunligi","600 mm"],["Balandligi","300 mm"]], price:16500, unit:"dona" },

  // ── Polistirol beton (Полистирол бетон) + Lomboz ──
  { id:"PB_lomboz", cat:"polibeton", name:"Polistirol Lomboz (1 qop)", img:IMG("PB_lomboz"), specs:[["Og'irligi","41 kg"],["Qoplama","5sm-2.5kv / 7sm-1.5kv / 10sm-1kv"]], price:105000, unit:"qop", note:"Suv shimmaydi, olovdan qo'rqmaydi, loydan 3–4 barobar yengil", tag:"Hit" },
  { id:"PB_ready",  cat:"polibeton", name:"Polistirol beton (tayyor)", img:IMG("PB_ready"),  specs:[["Og'irligi","42 kg"]],  price:null, unit:"dona" },
  { id:"PB_25",     cat:"polibeton", name:"Polistirol beton (2.5 kg)", img:IMG("PB_ready"),  specs:[["Og'irligi","2.5 kg"]], price:null, unit:"dona" },

  // ── Podlojka (Подложка) ──
  { id:"PD2", cat:"podlojka", name:"Podlojka 2 mm", img:IMG("PD2"), specs:[["Qalinligi","2 mm"],["Uzunligi","1050 mm"],["Upakovkada","10.5 m²"]], price:null },
  { id:"PD3", cat:"podlojka", name:"Podlojka 3 mm", img:IMG("PD3"), specs:[["Qalinligi","3 mm"],["Uzunligi","1050 mm"],["Upakovkada","10.5 m²"]], price:null },
  { id:"PD4", cat:"podlojka", name:"Podlojka 4 mm", img:IMG("PD4"), specs:[["Qalinligi","4 mm"],["Uzunligi","1050 mm"],["Upakovkada","10.5 m²"]], price:null },

  // ── Penoshit (Пеношит) ──
  { id:"PNS", cat:"penoshit", name:"Penoshit", img:IMG("PNS"), specs:[["Eni","600 mm"],["Uzunligi","1050 mm"],["Upakovkada","14 dona"]], price:null },
];

if (typeof module !== "undefined") module.exports = { CATEGORIES, PRODUCTS, CONTACT };
