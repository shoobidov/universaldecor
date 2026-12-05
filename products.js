/* Universal Decor — mahsulotlar bazasi (v29: 2 ta PDF katalog + Telegram kanal narxlari) */

const CONTACT = {
  "brand": "Universal Decor",
  "phone": "+998 91 797 58 58",
  "tg": "@universal_decorbot",
  "payTg": "@universaldecorcall",
  "channelUrl": "https://t.me/Universaldecoruzb",
  "channelName": "@Universaldecoruzb",
  "igUrl": "https://instagram.com/universaldecor.uz",
  "igName": "universaldecor.uz",
  "geo": {
    "lat": 41.3770856,
    "lon": 69.3858812
  },
  "mapUrl": "https://maps.app.goo.gl/xVxweRoreYHAxLoS6",
  "addr": "Intilish 19, Qibray tumani (TTZ diadoradan 3 km)"
};

const CATEGORIES = [
  {
    "id": "panel",
    "name": "Polurutan decor",
    "ru": "Полиуретан декор",
    "icon": "panel",
    "em": "🏛️",
    "hero": "img/PR_qoya_240.jpg?v=30"
  },
  {
    "id": "plintus",
    "name": "Tyaga",
    "ru": "Тяга / Плинтус",
    "icon": "cornice",
    "em": "✨",
    "hero": "img/hero_plintus.jpg?v=30"
  },
  {
    "id": "fasad",
    "name": "Fasad",
    "ru": "Фасад",
    "icon": "facade",
    "em": "🏢",
    "hero": "img/hero_fasad2.jpg?v=30"
  },
  {
    "id": "termopanel",
    "name": "Termopanel",
    "ru": "Термопанель",
    "icon": "panel",
    "em": "🧱",
    "hero": "img/hero_termopanel.jpg?v=30"
  },
  {
    "id": "polibeton",
    "name": "Polisterol lomboz",
    "ru": "Полистирол ломбоз",
    "icon": "bag",
    "em": "🏗️",
    "hero": "img/hero_polibeton.jpg?v=30"
  },
  {
    "id": "penoplast",
    "name": "Penoplast",
    "ru": "Пенопласт",
    "icon": "block",
    "em": "⬜",
    "hero": "img/hero_penoplast.jpg?v=30"
  },
  {
    "id": "polistirol",
    "name": "Polisterol blok",
    "ru": "Полистирол блок",
    "icon": "brick",
    "em": "🧱",
    "hero": "img/hero_polistirol.jpg?v=30"
  },
  {
    "id": "penoshit",
    "name": "Penoshit",
    "ru": "Пеношит",
    "icon": "grid",
    "em": "🔳",
    "hero": "img/hero_penoshit.jpg?v=30"
  },
  {
    "id": "duro",
    "name": "Dyuropolimer",
    "ru": "Дюрополимер",
    "icon": "duro",
    "em": "💠",
    "hero": "img/hero_duro.jpg?v=30"
  },
  {
    "id": "podlojka",
    "name": "Podlojka",
    "ru": "Подложка",
    "icon": "roll",
    "em": "📐",
    "hero": "img/hero_podlojka.jpg?v=30"
  }
];

const PRODUCTS = [
  {
    "id": "PR_qoya_240",
    "cat": "panel",
    "name": "Polurutan Qoya (2.40×0.80)",
    "img": "img/PR_qoya_240.jpg?v=30",
    "img2": "img/PR_qoya_240_sw.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "240 × 80 sm"
      ],
      [
        "Qalinligi",
        "8 sm"
      ],
      [
        "Material",
        "Polurutan"
      ]
    ],
    "usd": 70,
    "priceText": "70 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion.",
    "tag": "Hit"
  },
  {
    "id": "PR_qoya_300_6",
    "cat": "panel",
    "name": "Polurutan Qoya (3×1.20 · 6sm)",
    "img": "img/PR_qoya_240.jpg?v=30",
    "img2": "img/PR_qoya_240_sw.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "300 × 120 sm"
      ],
      [
        "Qalinligi",
        "6 sm"
      ],
      [
        "Material",
        "Polurutan"
      ]
    ],
    "usd": 110,
    "priceText": "110 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "PR_qoya_300_15",
    "cat": "panel",
    "name": "Polurutan Qoya (3×1.20 · 15sm)",
    "img": "img/PR_qoya_120.jpg?v=30",
    "img2": "img/PR_qoya_120_sw.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "300 × 120 sm"
      ],
      [
        "Qalinligi",
        "15 sm"
      ],
      [
        "Material",
        "Polurutan"
      ]
    ],
    "usd": 110,
    "priceText": "110 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "PR_qoya_120",
    "cat": "panel",
    "name": "Polurutan Qoya (1.20×0.60)",
    "img": "img/PR_qoya_120.jpg?v=30",
    "img2": "img/PR_qoya_120_sw.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Qalinligi",
        "4 sm"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "PR_standart",
    "cat": "panel",
    "name": "Polurutan Standart",
    "img": "img/PR_standart.jpg?v=30",
    "img2": "img/PR_standart_sw.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Qalinligi",
        "4 sm"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "PR_tolqin_k",
    "cat": "panel",
    "name": "Polurutan To'lqin kichik",
    "img": "img/PR_tolqin_k.jpg?v=30",
    "img2": "img/PR_tolqin_k_sw.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Qalinligi",
        "2.5 sm"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "PR_kichik_shit",
    "cat": "panel",
    "name": "Polurutan Kichik shit",
    "img": "img/PR_kichik_shit.jpg?v=30",
    "img2": "img/PR_kichik_shit_sw.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Qalinligi",
        "3 sm"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "PR_katta_shit",
    "cat": "panel",
    "name": "Polurutan Katta shit",
    "img": "img/PR_katta_shit.jpg?v=30",
    "img2": "img/PR_katta_shit_sw.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Qalinligi",
        "3 sm"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "PR_milliy",
    "cat": "panel",
    "name": "Polurutan Milliy",
    "img": "img/PR_milliy.jpg?v=30",
    "img2": "img/PR_milliy_sw.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Qalinligi",
        "3 sm"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion.",
    "tag": "Hit"
  },
  {
    "id": "PR_ari_uya",
    "cat": "panel",
    "name": "Polurutan Ari uya",
    "img": "img/PR_ari_uya.jpg?v=30",
    "img2": "img/PR_ari_uya_sw.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Qalinligi",
        "4 sm"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "PR_shaxmat",
    "cat": "panel",
    "name": "Polurutan Shaxmat",
    "img": "img/PR_shaxmat.jpg?v=30",
    "img2": "img/PR_shaxmat_sw.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Qalinligi",
        "4 sm"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "PR_kichik_palasa",
    "cat": "panel",
    "name": "Polurutan Kichik palasa",
    "img": "img/PR_kichik_palasa.jpg?v=30",
    "img2": "img/PR_kichik_palasa_sw.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Qalinligi",
        "3 sm"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "PR_katta_palasa",
    "cat": "panel",
    "name": "Polurutan Katta palasa",
    "img": "img/PR_katta_palasa.jpg?v=30",
    "img2": "img/PR_katta_palasa_sw.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Qalinligi",
        "3 sm"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "PR_katta_tolqin",
    "cat": "panel",
    "name": "Polurutan Katta to'lqin",
    "img": "img/PR_katta_tolqin.jpg?v=30",
    "img2": "img/PR_katta_tolqin_sw.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Qalinligi",
        "4 sm"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion.",
    "tag": "New"
  },
  {
    "id": "PR_katta_katak",
    "cat": "panel",
    "name": "Polurutan Katta katak",
    "img": "img/PR_katta_katak.jpg?v=30",
    "img2": "img/PR_katta_katak_sw.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Qalinligi",
        "4 sm"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "PR_ildiz",
    "cat": "panel",
    "name": "Polurutan Ildiz",
    "img": "img/PR_ildiz.jpg?v=30",
    "img2": "img/PR_ildiz_sw.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Qalinligi",
        "4 sm"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "PR_navoiy",
    "cat": "panel",
    "name": "Polurutan Navoiy",
    "img": "img/PR_navoiy.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Material",
        "Polurutan"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion.",
    "tag": "New"
  },
  {
    "id": "PR_shaxrisabz",
    "cat": "panel",
    "name": "Polurutan Shaxrisabz",
    "img": "img/PR_shaxrisabz.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Material",
        "Polurutan"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "PR_registon",
    "cat": "panel",
    "name": "Polurutan Registon",
    "img": "img/PR_registon.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Material",
        "Polurutan"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion.",
    "tag": "Hit"
  },
  {
    "id": "PR_xiva",
    "cat": "panel",
    "name": "Polurutan Xiva",
    "img": "img/PR_xiva.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Material",
        "Polurutan"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "PR_sohil_tosh",
    "cat": "panel",
    "name": "Polurutan Sohil Tosh",
    "img": "img/PR_sohil_tosh.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Material",
        "Polurutan"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "PR_yogoch",
    "cat": "panel",
    "name": "Polurutan Yog'och",
    "img": "img/panel_Sayhun.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "200 × 20 × 10 sm"
      ],
      [
        "Material",
        "Polurutan"
      ]
    ],
    "usd": 25,
    "priceText": "25 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion.",
    "tag": "New"
  },
  {
    "id": "P_skala",
    "cat": "panel",
    "name": "Polurutan Skala",
    "img": "img/panel_Skala.jpg?v=30",
    "img2": "img/swatch_Skala.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Qalinligi",
        "4 sm"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "P_arka",
    "cat": "panel",
    "name": "Polurutan Arka",
    "img": "img/panel_Arka.jpg?v=30",
    "img2": "img/swatch_Arka.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Qalinligi",
        "4 sm"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "P_ornament",
    "cat": "panel",
    "name": "Polurutan Ornament",
    "img": "img/panel_Ornament.jpg?v=30",
    "img2": "img/swatch_Ornament.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Qalinligi",
        "4 sm"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "P_klas",
    "cat": "panel",
    "name": "Polurutan Klassika",
    "img": "img/panel_Klassika.jpg?v=30",
    "img2": "img/swatch_Klassika.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Qalinligi",
        "4 sm"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "P_lepest",
    "cat": "panel",
    "name": "Polurutan Lepestok",
    "img": "img/panel_Lepestok.jpg?v=30",
    "img2": "img/swatch_Lepestok.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 60 sm"
      ],
      [
        "Qalinligi",
        "4 sm"
      ]
    ],
    "usd": 18,
    "priceText": "18 $",
    "price": null,
    "unit": "dona",
    "note": "Kalbasniy kley bilan yopishtiriladi, ustidan emulsiya/kraska beriladi. Suvga chidamli va izolyatsion."
  },
  {
    "id": "UD50_40",
    "cat": "plintus",
    "name": "UD 50/40",
    "img": "img/prod_UD50_40.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "70 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "110 dona (220 metr)"
      ]
    ],
    "usd": 35.2,
    "priceText": "35.2 $",
    "price": null,
    "unit": "upakovka (110 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD50_50",
    "cat": "plintus",
    "name": "UD 50/50",
    "img": "img/prod_UD50_50.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "71 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "100 dona (200 metr)"
      ]
    ],
    "usd": 32,
    "priceText": "32 $",
    "price": null,
    "unit": "upakovka (100 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin",
    "tag": "Hit"
  },
  {
    "id": "UD80_80",
    "cat": "plintus",
    "name": "UD 80/80",
    "img": "img/prod_UD80_80.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "113 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "40 dona (80 metr)"
      ]
    ],
    "usd": 26.8,
    "priceText": "26.8 $",
    "price": null,
    "unit": "upakovka (40 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD70_70",
    "cat": "plintus",
    "name": "UD 70/70",
    "img": "img/prod_UD70_70.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "100 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "50 dona (100 metr)"
      ]
    ],
    "usd": 26.5,
    "priceText": "26.5 $",
    "price": null,
    "unit": "upakovka (50 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD80_65",
    "cat": "plintus",
    "name": "UD 80/65",
    "img": "img/prod_UD80_65.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "100 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "45 dona (90 metr)"
      ]
    ],
    "price": null,
    "unit": "upakovka",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD60_60",
    "cat": "plintus",
    "name": "UD 60/60",
    "img": "img/prod_UD60_60.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "85 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "80 dona (160 metr)"
      ]
    ],
    "usd": 43.2,
    "priceText": "43.2 $",
    "price": null,
    "unit": "upakovka (80 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD65_60",
    "cat": "plintus",
    "name": "UD 65/60",
    "img": "img/prod_UD65_60.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "90 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "65 dona (130 metr)"
      ]
    ],
    "usd": 36.4,
    "priceText": "36.4 $",
    "price": null,
    "unit": "upakovka (65 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD75_75",
    "cat": "plintus",
    "name": "UD 75/75",
    "img": "img/prod_UD75_75.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "100 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "58 dona (116 metr)"
      ]
    ],
    "usd": 37.7,
    "priceText": "37.7 $",
    "price": null,
    "unit": "upakovka (58 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD80_30",
    "cat": "plintus",
    "name": "UD 80/30",
    "img": "img/prod_UD80_30.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "85 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "70 dona (140 metr)"
      ]
    ],
    "usd": 46.9,
    "priceText": "46.9 $",
    "price": null,
    "unit": "upakovka (70 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD80_31",
    "cat": "plintus",
    "name": "UD 80/31",
    "img": "img/prod_UD80_31.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "90 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "70 dona (140 metr)"
      ]
    ],
    "usd": 47.6,
    "priceText": "47.6 $",
    "price": null,
    "unit": "upakovka (70 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin",
    "tag": "New"
  },
  {
    "id": "UD80_32",
    "cat": "plintus",
    "name": "UD 80/32",
    "img": "img/prod_UD80_32.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "85 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "60 dona (120 metr)"
      ]
    ],
    "usd": 42,
    "priceText": "42 $",
    "price": null,
    "unit": "upakovka (60 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD90_85",
    "cat": "plintus",
    "name": "UD 90/85",
    "img": "img/prod_UD90_85.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "124 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "45 dona (90 metr)"
      ]
    ],
    "usd": 41.4,
    "priceText": "41.4 $",
    "price": null,
    "unit": "upakovka (45 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD100_40",
    "cat": "plintus",
    "name": "UD 100/40",
    "img": "img/prod_UD100_40.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "108 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "50 dona (100 metr)"
      ]
    ],
    "usd": 43.5,
    "priceText": "43.5 $",
    "price": null,
    "unit": "upakovka (50 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD100_41",
    "cat": "plintus",
    "name": "UD 100/41",
    "img": "img/prod_UD100_41.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "120 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "50 dona (100 metr)"
      ]
    ],
    "usd": 42.5,
    "priceText": "42.5 $",
    "price": null,
    "unit": "upakovka (50 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD100_42",
    "cat": "plintus",
    "name": "UD 100/42",
    "img": "img/prod_UD100_42.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "100 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "40 dona (80 metr)"
      ]
    ],
    "usd": 40,
    "priceText": "40 $",
    "price": null,
    "unit": "upakovka (40 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD120_50",
    "cat": "plintus",
    "name": "UD 120/50",
    "img": "img/prod_UD120_50.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "120 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "40 dona (80 metr)"
      ]
    ],
    "usd": 44,
    "priceText": "44 $",
    "price": null,
    "unit": "upakovka (40 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD100_25",
    "cat": "plintus",
    "name": "UD 100/25",
    "img": "img/prod_UD100_25.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "100 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "40 dona (80 metr)"
      ]
    ],
    "usd": 40,
    "priceText": "40 $",
    "price": null,
    "unit": "upakovka (40 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD100_65",
    "cat": "plintus",
    "name": "UD 100/65",
    "img": "img/prod_UD100_65.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "100 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "40 dona (80 metr)"
      ]
    ],
    "usd": 44.8,
    "priceText": "44.8 $",
    "price": null,
    "unit": "upakovka (40 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD120_40",
    "cat": "plintus",
    "name": "UD 120/40",
    "img": "img/prod_UD120_40.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "120 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "36 dona (72 metr)"
      ]
    ],
    "usd": 52.2,
    "priceText": "52.2 $",
    "price": null,
    "unit": "upakovka (36 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD100_66",
    "cat": "plintus",
    "name": "UD 100/66",
    "img": "img/prod_UD100_66.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "120 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "40 dona (80 metr)"
      ]
    ],
    "usd": 44.8,
    "priceText": "44.8 $",
    "price": null,
    "unit": "upakovka (40 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD20_10",
    "cat": "plintus",
    "name": "UD 20/10",
    "img": "img/prod_UD20_10.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "20 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "300 dona (600 metr)"
      ]
    ],
    "usd": 57,
    "priceText": "57 $",
    "price": null,
    "unit": "upakovka (300 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD31_19",
    "cat": "plintus",
    "name": "UD 31/19",
    "img": "img/prod_UD31_19.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "31 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "110 dona (220 metr)"
      ]
    ],
    "usd": 41.8,
    "priceText": "41.8 $",
    "price": null,
    "unit": "upakovka (110 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD40_10",
    "cat": "plintus",
    "name": "UD 40/10",
    "img": "img/prod_UD40_10.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "40 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "140 dona (280 metr)"
      ]
    ],
    "usd": 47.6,
    "priceText": "47.6 $",
    "price": null,
    "unit": "upakovka (140 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD50_10",
    "cat": "plintus",
    "name": "UD 50/10",
    "img": "img/prod_UD50_10.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "55 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "100 dona (200 metr)"
      ]
    ],
    "usd": 45,
    "priceText": "45 $",
    "price": null,
    "unit": "upakovka (100 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD25_15",
    "cat": "plintus",
    "name": "UD 25/15",
    "img": "img/prod_UD25_15.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "25 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "200 dona (400 metr)"
      ]
    ],
    "usd": 54,
    "priceText": "54 $",
    "price": null,
    "unit": "upakovka (200 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD70_20",
    "cat": "plintus",
    "name": "UD 70/20",
    "img": "img/prod_UD70_20.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "70 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "60 dona (120 metr)"
      ]
    ],
    "usd": 24,
    "priceText": "24 $",
    "price": null,
    "unit": "upakovka (60 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD50_20",
    "cat": "plintus",
    "name": "UD 50/20",
    "img": "img/prod_UD50_20.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "50 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "90 dona (180 metr)"
      ]
    ],
    "usd": 40.5,
    "priceText": "40.5 $",
    "price": null,
    "unit": "upakovka (90 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD80_10",
    "cat": "plintus",
    "name": "UD 80/10",
    "img": "img/prod_UD80_10.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "71 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "70 dona (140 metr)"
      ]
    ],
    "usd": 51.1,
    "priceText": "51.1 $",
    "price": null,
    "unit": "upakovka (70 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin"
  },
  {
    "id": "UD50_11",
    "cat": "plintus",
    "name": "UD 50/11",
    "img": "img/prod_UD50_11.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "55 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "100 dona (200 metr)"
      ]
    ],
    "usd": 45,
    "priceText": "45 $",
    "price": null,
    "unit": "upakovka (100 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin",
    "tag": "New"
  },
  {
    "id": "UD70_21",
    "cat": "plintus",
    "name": "UD 70/21",
    "img": "img/prod_UD70_21.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "70 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "55 dona (110 metr)"
      ]
    ],
    "usd": 30.25,
    "priceText": "30.25 $",
    "price": null,
    "unit": "upakovka (55 dona)",
    "note": "Mahsulot soni (obyom) ga qarab chegirmaga ega bo'lishingiz mumkin",
    "tag": "New"
  },
  {
    "id": "UD120_41",
    "cat": "plintus",
    "name": "UD 120/41",
    "img": "img/prod_UD120_41.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "127 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "36 dona"
      ]
    ],
    "price": null
  },
  {
    "id": "UD140_30",
    "cat": "plintus",
    "name": "UD 140/30",
    "img": "img/prod_UD140_30.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "140 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "50 dona"
      ]
    ],
    "price": null
  },
  {
    "id": "UD85_60",
    "cat": "plintus",
    "name": "UD 85/60",
    "img": "img/prod_UD85_60.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "100 mm"
      ],
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Upakovkada",
        "45 dona"
      ]
    ],
    "price": null
  },
  {
    "id": "F_karniz",
    "cat": "fasad",
    "name": "Karniz 15/7",
    "img": "img/prod_F_karniz.jpg?v=30",
    "specs": [
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Penoplast",
        "16 plt"
      ],
      [
        "Qoplama",
        "Sepma / Kvarts"
      ]
    ],
    "price": 23000,
    "unit": "metr",
    "note": "Gruntovka sepma: 23 000 so'm · Kvarts quyma: 24 000 so'm",
    "tag": "Hit"
  },
  {
    "id": "F_padak",
    "cat": "fasad",
    "name": "Padakolnik 15/5",
    "img": "img/prod_F_padak.jpg?v=30",
    "specs": [
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Penoplast",
        "16 plt"
      ],
      [
        "Qoplama",
        "Sepma / Kvarts"
      ]
    ],
    "price": 17000,
    "unit": "metr",
    "note": "Gruntovka sepma: 17 000 so'm · Kvarts quyma: 22 000 so'm"
  },
  {
    "id": "F_rells",
    "cat": "fasad",
    "name": "Rells 12/3",
    "img": "img/prod_F_rells.jpg?v=30",
    "specs": [
      [
        "Uzunligi",
        "2000 mm"
      ],
      [
        "Penoplast",
        "16 plt"
      ],
      [
        "Qoplama",
        "Sepma / Kvarts"
      ]
    ],
    "price": 12000,
    "unit": "metr",
    "note": "Gruntovka sepma: 12 000 so'm · Kvarts quyma: 19 000 so'm"
  },
  {
    "id": "F_stop",
    "cat": "fasad",
    "name": "Detal T/P",
    "img": "img/prod_F_molding2.jpg?v=30",
    "specs": [
      [
        "Tur",
        "Qo'shimcha detal"
      ],
      [
        "Penoplast",
        "16 plt"
      ]
    ],
    "price": 15000,
    "unit": "dona"
  },
  {
    "id": "F_zamok",
    "cat": "fasad",
    "name": "Zamok / Karona",
    "img": "img/hero_fasad2.jpg?v=30",
    "specs": [
      [
        "Tur",
        "Burchak va karona detali"
      ],
      [
        "Penoplast",
        "16 plt"
      ]
    ],
    "price": 30000,
    "unit": "dona"
  },
  {
    "id": "FK101",
    "cat": "fasad",
    "name": "Fasad karniz FK 101",
    "img": "img/prod_FK101.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "150 × 70 mm"
      ],
      [
        "Penoplast",
        "16 plt"
      ]
    ],
    "price": null,
    "unit": "metr",
    "note": "Sepma yoki Kvarts quyma holatda tayyorlanadi"
  },
  {
    "id": "FK102",
    "cat": "fasad",
    "name": "Fasad karniz FK 102",
    "img": "img/prod_FK102.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "150 × 70 mm"
      ],
      [
        "Penoplast",
        "16 plt"
      ]
    ],
    "price": null,
    "unit": "metr"
  },
  {
    "id": "FK103",
    "cat": "fasad",
    "name": "Fasad karniz FK 103",
    "img": "img/prod_FK103.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "150 × 60 mm"
      ],
      [
        "Penoplast",
        "16 plt"
      ]
    ],
    "price": null,
    "unit": "metr"
  },
  {
    "id": "FK104",
    "cat": "fasad",
    "name": "Fasad karniz FK 104",
    "img": "img/prod_FK104.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "150 × 50 mm"
      ],
      [
        "Penoplast",
        "16 plt"
      ]
    ],
    "price": null,
    "unit": "metr"
  },
  {
    "id": "FM201",
    "cat": "fasad",
    "name": "Fasad molding FM 201",
    "img": "img/prod_FM201.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 30 mm"
      ],
      [
        "Penoplast",
        "16 plt"
      ]
    ],
    "price": null,
    "unit": "metr"
  },
  {
    "id": "FM202",
    "cat": "fasad",
    "name": "Fasad molding FM 202",
    "img": "img/prod_FM202.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 40 mm"
      ],
      [
        "Penoplast",
        "16 plt"
      ]
    ],
    "price": null,
    "unit": "metr"
  },
  {
    "id": "FM203",
    "cat": "fasad",
    "name": "Fasad molding FM 203",
    "img": "img/prod_FM203.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "150 × 30 mm"
      ],
      [
        "Penoplast",
        "16 plt"
      ]
    ],
    "price": null,
    "unit": "metr"
  },
  {
    "id": "FM204",
    "cat": "fasad",
    "name": "Fasad molding FM 204",
    "img": "img/prod_FM204.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "120 × 30 mm"
      ],
      [
        "Penoplast",
        "16 plt"
      ]
    ],
    "price": null,
    "unit": "metr"
  },
  {
    "id": "F_kolonna",
    "cat": "fasad",
    "name": "Fasad Kolonna",
    "img": "img/prod_F_kolonna.jpg?v=30",
    "img2": "img/hero_kolonna.jpg?v=30",
    "specs": [
      [
        "Modellar",
        "Toscan · Doric · Ionic · Corinthian"
      ],
      [
        "Penoplast",
        "16 plt"
      ]
    ],
    "price": null,
    "unit": "dona"
  },
  {
    "id": "F_termo_g",
    "cat": "termopanel",
    "name": "Termopanel — Gruntovka sepma",
    "img": "img/prod_termo_g.jpg?v=30",
    "specs": [
      [
        "Penoplast",
        "16 plotnost"
      ],
      [
        "Balandligi",
        "30 sm – 1 m"
      ],
      [
        "Uzunligi",
        "2 metr"
      ],
      [
        "Qalinligi",
        "3 sm"
      ]
    ],
    "price": 75000,
    "unit": "kv.m",
    "note": "Ustidan Travertin / Attacento / Emulsa beriladi. Kafelniy kley bilan tekis devorga yopishadi.",
    "tag": "Hit"
  },
  {
    "id": "F_termo_k",
    "cat": "termopanel",
    "name": "Termopanel — Kvarts quyma",
    "img": "img/prod_termo_k.jpg?v=30",
    "specs": [
      [
        "Penoplast",
        "16 plotnost"
      ],
      [
        "Balandligi",
        "30 sm – 1 m"
      ],
      [
        "Uzunligi",
        "2 metr"
      ],
      [
        "Qalinligi",
        "3 sm"
      ]
    ],
    "price": 105000,
    "unit": "kv.m",
    "note": "Issiq va sovuqdan himoyalovchi izolyatsion termopanel."
  },
  {
    "id": "PB_lomboz",
    "cat": "polibeton",
    "name": "Polisterol Lomboz (1 qop)",
    "img": "img/prod_PB_lomboz2.jpg?v=30",
    "img2": "img/prod_PB_lomboz.jpg?v=30",
    "specs": [
      [
        "Vazni",
        "42 kg"
      ],
      [
        "Qo'shiladi",
        "12 litr suv"
      ],
      [
        "Yetadi",
        "5sm: 2.5–3 kv / 7sm: 1.5 kv / 10sm: 1 kv"
      ]
    ],
    "price": 105000,
    "unit": "qop",
    "note": "Loy lombozdan 4 marta yengil, suvga chidamli, olovdan qo'rqmaydi.",
    "tag": "Hit"
  },
  {
    "id": "PP8_2M",
    "cat": "penoplast",
    "name": "Penoplast Blok 8 plt (2m)",
    "img": "img/prod_PP_banner.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "1.20 × 2.00 m × 60 sm"
      ],
      [
        "Zichlik",
        "8 plt (~23 kg)"
      ],
      [
        "10+ blok",
        "39.3 $ (480 000 so'm)"
      ]
    ],
    "usd": 41.5,
    "priceText": "41.5 $",
    "price": null,
    "unit": "blok",
    "note": "Bonus: qalinligini list qilib kesib beramiz. Obyom (10+ blok) uchun chegirma mavjud."
  },
  {
    "id": "PP10",
    "cat": "penoplast",
    "name": "Penoplast Blok 10 plt (2m)",
    "img": "img/prod_PP_banner.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "1.20 × 2.00 m × 60 sm"
      ],
      [
        "Zichlik",
        "10 plt (14/15 kg)"
      ],
      [
        "10+ blok",
        "49 $ (600 000 so'm)"
      ]
    ],
    "usd": 52,
    "priceText": "52 $",
    "price": null,
    "unit": "blok",
    "note": "Bonus: qalinligini list qilib kesib beramiz. Obyom (10+ blok) uchun chegirma mavjud."
  },
  {
    "id": "PP12",
    "cat": "penoplast",
    "name": "Penoplast Blok 12 plt (2m)",
    "img": "img/prod_PP_banner.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "1.20 × 2.00 m × 60 sm"
      ],
      [
        "Zichlik",
        "12 plt (17 kg)"
      ],
      [
        "10+ blok",
        "59 $ (720 000 so'm)"
      ]
    ],
    "usd": 62.3,
    "priceText": "62.3 $",
    "price": null,
    "unit": "blok",
    "note": "Bonus: qalinligini list qilib kesib beramiz. Obyom (10+ blok) uchun chegirma mavjud."
  },
  {
    "id": "PP16",
    "cat": "penoplast",
    "name": "Penoplast Blok 16 plt (2m)",
    "img": "img/prod_PP_banner.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "1.20 × 2.00 m × 60 sm"
      ],
      [
        "Zichlik",
        "16 plt (23 kg)"
      ],
      [
        "10+ blok",
        "78.4 $ (955 000 so'm)"
      ]
    ],
    "usd": 83,
    "priceText": "83 $",
    "price": null,
    "unit": "blok",
    "note": "Bonus: qalinligini list qilib kesib beramiz. Obyom (10+ blok) uchun chegirma mavjud.",
    "tag": "Hit"
  },
  {
    "id": "PP18",
    "cat": "penoplast",
    "name": "Penoplast Blok 18 plt (2m)",
    "img": "img/prod_PP_banner.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "1.20 × 2.00 m × 60 sm"
      ],
      [
        "Zichlik",
        "18 plt (25/26 kg)"
      ],
      [
        "10+ blok",
        "88.2 $ (1 075 000 so'm)"
      ]
    ],
    "usd": 93.4,
    "priceText": "93.4 $",
    "price": null,
    "unit": "blok",
    "note": "Bonus: qalinligini list qilib kesib beramiz. Obyom (10+ blok) uchun chegirma mavjud."
  },
  {
    "id": "PP20",
    "cat": "penoplast",
    "name": "Penoplast Blok 20 plt (2m)",
    "img": "img/prod_PP_banner.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "1.20 × 2.00 m × 60 sm"
      ],
      [
        "Zichlik",
        "20 plt (28/29 kg)"
      ],
      [
        "10+ blok",
        "98 $ (1 195 000 so'm)"
      ]
    ],
    "usd": 104,
    "priceText": "104 $",
    "price": null,
    "unit": "blok",
    "note": "Bonus: qalinligini list qilib kesib beramiz. Obyom (10+ blok) uchun chegirma mavjud."
  },
  {
    "id": "PP8_4M",
    "cat": "penoplast",
    "name": "Penoplast Blok 8 plt (4m)",
    "img": "img/prod_PP_block.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "1.20 × 4.00 m × 60 sm"
      ],
      [
        "Zichlik",
        "8 plt (23 kg)"
      ],
      [
        "10+ blok",
        "78.4 $ (955 000 so'm)"
      ]
    ],
    "usd": 83,
    "priceText": "83 $",
    "price": null,
    "unit": "blok",
    "note": "Bonus: qalinligini list qilib kesib beramiz. Obyom (10+ blok) uchun chegirma mavjud."
  },
  {
    "id": "PP10_4M",
    "cat": "penoplast",
    "name": "Penoplast Blok 10 plt (4m)",
    "img": "img/prod_PP_block.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "1.20 × 4.00 m × 60 sm"
      ],
      [
        "Zichlik",
        "10 plt (28/29 kg)"
      ],
      [
        "10+ blok",
        "98 $ (1 195 000 so'm)"
      ]
    ],
    "usd": 104,
    "priceText": "104 $",
    "price": null,
    "unit": "blok",
    "note": "Bonus: qalinligini list qilib kesib beramiz. Obyom (10+ blok) uchun chegirma mavjud."
  },
  {
    "id": "PP12_4M",
    "cat": "penoplast",
    "name": "Penoplast Blok 12 plt (4m)",
    "img": "img/prod_PP_block.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "1.20 × 4.00 m × 60 sm"
      ],
      [
        "Zichlik",
        "12 plt (34/35 kg)"
      ],
      [
        "10+ blok",
        "117.5 $ (1 435 000 so'm)"
      ]
    ],
    "usd": 124.5,
    "priceText": "124.5 $",
    "price": null,
    "unit": "blok",
    "note": "Bonus: qalinligini list qilib kesib beramiz. Obyom (10+ blok) uchun chegirma mavjud."
  },
  {
    "id": "PP16_4M",
    "cat": "penoplast",
    "name": "Penoplast Blok 16 plt (4m)",
    "img": "img/prod_PP_block.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "1.20 × 4.00 m × 60 sm"
      ],
      [
        "Zichlik",
        "16 plt (46 kg)"
      ],
      [
        "10+ blok",
        "157 $ (1 915 000 so'm)"
      ]
    ],
    "usd": 166,
    "priceText": "166 $",
    "price": null,
    "unit": "blok",
    "note": "Bonus: qalinligini list qilib kesib beramiz. Obyom (10+ blok) uchun chegirma mavjud."
  },
  {
    "id": "PP18_4M",
    "cat": "penoplast",
    "name": "Penoplast Blok 18 plt (4m)",
    "img": "img/prod_PP_block.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "1.20 × 4.00 m × 60 sm"
      ],
      [
        "Zichlik",
        "18 plt (51/52 kg)"
      ],
      [
        "10+ blok",
        "176.3 $ (2 150 000 so'm)"
      ]
    ],
    "usd": 187,
    "priceText": "187 $",
    "price": null,
    "unit": "blok",
    "note": "Bonus: qalinligini list qilib kesib beramiz. Obyom (10+ blok) uchun chegirma mavjud."
  },
  {
    "id": "PP20_4M",
    "cat": "penoplast",
    "name": "Penoplast Blok 20 plt (4m)",
    "img": "img/prod_PP_block.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "1.20 × 4.00 m × 60 sm"
      ],
      [
        "Zichlik",
        "20 plt (57/58 kg)"
      ],
      [
        "10+ blok",
        "196 $ (2 390 000 so'm)"
      ]
    ],
    "usd": 207.5,
    "priceText": "207.5 $",
    "price": null,
    "unit": "blok",
    "note": "Bonus: qalinligini list qilib kesib beramiz. Obyom (10+ blok) uchun chegirma mavjud."
  },
  {
    "id": "PP_pol",
    "cat": "penoplast",
    "name": "Topliy pol uchun penoplast",
    "img": "img/prod_PP_pol.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "1 m × 60 sm × 4.5 sm"
      ],
      [
        "Zichlik",
        "28 plt (~500–600 gr)"
      ],
      [
        "Turi",
        "Gilam 2sm + Bobonchik 2.5sm"
      ]
    ],
    "price": 30000,
    "unit": "dona",
    "note": "Styajkadan ekonom, issiqlikni saqlaydi, zaxni ushlaydi.",
    "tag": "Hit"
  },
  {
    "id": "PS206030",
    "cat": "polistirol",
    "name": "Polisterol Blok 20/30/60",
    "img": "img/prod_PS206030.jpg?v=30",
    "img2": "img/prod_PS_pair.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "20 × 30 × 60 sm"
      ],
      [
        "Og'irligi",
        "16 kg"
      ],
      [
        "Terish",
        "Kafelniy kley"
      ]
    ],
    "price": 27000,
    "unit": "dona",
    "note": "Suv shimmaydi, olovga chidamli, anker bilan mebel/TV ko'taradi."
  },
  {
    "id": "PS204030",
    "cat": "polistirol",
    "name": "Polisterol Blok 20/30/40",
    "img": "img/prod_PS204030.jpg?v=30",
    "img2": "img/prod_PS_pair.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "20 × 30 × 40 sm"
      ],
      [
        "Og'irligi",
        "16 kg"
      ],
      [
        "Terish",
        "Kafelniy kley"
      ]
    ],
    "price": 18500,
    "unit": "dona"
  },
  {
    "id": "PS126030",
    "cat": "polistirol",
    "name": "Polisterol Blok 12/30/60",
    "img": "img/prod_PS126030.jpg?v=30",
    "img2": "img/prod_PS_pair.jpg?v=30",
    "specs": [
      [
        "O'lcham",
        "12 × 30 × 60 sm"
      ],
      [
        "Og'irligi",
        "16 kg"
      ],
      [
        "Terish",
        "Kafelniy kley"
      ]
    ],
    "price": 16500,
    "unit": "dona"
  },
  {
    "id": "PNS",
    "cat": "penoshit",
    "name": "Penoshit",
    "img": "img/prod_PNS.jpg?v=30",
    "specs": [
      [
        "Eni",
        "600 mm"
      ],
      [
        "Uzunligi",
        "1050 mm"
      ],
      [
        "Upakovkada",
        "14 dona"
      ]
    ],
    "price": null
  },
  {
    "id": "UDP120_40",
    "cat": "duro",
    "name": "UDP 120/40",
    "img": "img/prod_UDP120_40.jpg?v=30",
    "specs": [
      [
        "Eni",
        "70 mm"
      ],
      [
        "Uzunligi",
        "2400 mm"
      ],
      [
        "Upakovkada",
        "100 dona"
      ]
    ],
    "price": null
  },
  {
    "id": "UDP100_40",
    "cat": "duro",
    "name": "UDP 100/40",
    "img": "img/prod_UDP100_40.jpg?v=30",
    "specs": [
      [
        "Eni",
        "70 mm"
      ],
      [
        "Uzunligi",
        "2400 mm"
      ],
      [
        "Upakovkada",
        "80 dona"
      ]
    ],
    "price": null
  },
  {
    "id": "UDP70_20",
    "cat": "duro",
    "name": "UDP 70/20",
    "img": "img/prod_UDP70_20.jpg?v=30",
    "specs": [
      [
        "Eni",
        "70 mm"
      ],
      [
        "Uzunligi",
        "2400 mm"
      ],
      [
        "Upakovkada",
        "40 dona"
      ]
    ],
    "price": null
  },
  {
    "id": "UDP50_20",
    "cat": "duro",
    "name": "UDP 50/20",
    "img": "img/prod_UDP50_20.jpg?v=30",
    "specs": [
      [
        "Eni",
        "70 mm"
      ],
      [
        "Uzunligi",
        "2400 mm"
      ],
      [
        "Upakovkada",
        "58 dona"
      ]
    ],
    "price": null
  },
  {
    "id": "UDP80_20",
    "cat": "duro",
    "name": "UDP 80/20",
    "img": "img/prod_UDP80_20.jpg?v=30",
    "specs": [
      [
        "Eni",
        "70 mm"
      ],
      [
        "Uzunligi",
        "2400 mm"
      ],
      [
        "Upakovkada",
        "58 dona"
      ]
    ],
    "price": null
  },
  {
    "id": "UDP60_20",
    "cat": "duro",
    "name": "UDP 60/20",
    "img": "img/prod_UDP60_20.jpg?v=30",
    "specs": [
      [
        "Eni",
        "70 mm"
      ],
      [
        "Uzunligi",
        "2400 mm"
      ],
      [
        "Upakovkada",
        "40 dona"
      ]
    ],
    "price": null
  },
  {
    "id": "UDP40_20",
    "cat": "duro",
    "name": "UDP 40/20",
    "img": "img/prod_UDP40_20.jpg?v=30",
    "specs": [
      [
        "Eni",
        "70 mm"
      ],
      [
        "Uzunligi",
        "2400 mm"
      ],
      [
        "Upakovkada",
        "40 dona"
      ]
    ],
    "price": null
  },
  {
    "id": "UDP40_15",
    "cat": "duro",
    "name": "UDP 40/15",
    "img": "img/prod_UDP40_15.jpg?v=30",
    "specs": [
      [
        "Eni",
        "70 mm"
      ],
      [
        "Uzunligi",
        "2400 mm"
      ],
      [
        "Upakovkada",
        "50 dona"
      ]
    ],
    "price": null
  },
  {
    "id": "UDP80_15",
    "cat": "duro",
    "name": "UDP 80/15",
    "img": "img/prod_UDP80_15.jpg?v=30",
    "specs": [
      [
        "Eni",
        "70 mm"
      ],
      [
        "Uzunligi",
        "2400 mm"
      ],
      [
        "Upakovkada",
        "36 dona"
      ]
    ],
    "price": null
  },
  {
    "id": "UDP100_15",
    "cat": "duro",
    "name": "UDP 100/15",
    "img": "img/prod_UDP100_15.jpg?v=30",
    "specs": [
      [
        "Eni",
        "70 mm"
      ],
      [
        "Uzunligi",
        "2400 mm"
      ],
      [
        "Upakovkada",
        "40 dona"
      ]
    ],
    "price": null
  },
  {
    "id": "UDP250A",
    "cat": "duro",
    "name": "UDP 250/14 (A)",
    "img": "img/prod_UDP250A.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "25 mm"
      ],
      [
        "Uzunligi",
        "3000 mm"
      ],
      [
        "Upakovkada",
        "40 dona"
      ]
    ],
    "price": null
  },
  {
    "id": "UDP250B",
    "cat": "duro",
    "name": "UDP 250/14 (B)",
    "img": "img/prod_UDP250B.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "35 mm"
      ],
      [
        "Uzunligi",
        "3000 mm"
      ],
      [
        "Upakovkada",
        "25 dona"
      ]
    ],
    "price": null
  },
  {
    "id": "UDP250C",
    "cat": "duro",
    "name": "UDP 250/14 (C)",
    "img": "img/prod_UDP250C.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "35 mm"
      ],
      [
        "Uzunligi",
        "3000 mm"
      ],
      [
        "Upakovkada",
        "15 dona"
      ]
    ],
    "price": null
  },
  {
    "id": "UDP250D",
    "cat": "duro",
    "name": "UDP 250/14 (D)",
    "img": "img/prod_UDP250D.jpg?v=30",
    "specs": [
      [
        "Eni (qalinligi)",
        "25 mm"
      ],
      [
        "Uzunligi",
        "3000 mm"
      ],
      [
        "Upakovkada",
        "15 dona"
      ]
    ],
    "price": null
  },
  {
    "id": "PD2",
    "cat": "podlojka",
    "name": "Podlojka 2 mm",
    "img": "img/prod_PD2.jpg?v=30",
    "specs": [
      [
        "Qalinligi",
        "2 mm"
      ],
      [
        "Uzunligi",
        "1050 mm"
      ],
      [
        "Upakovkada",
        "10.5 m²"
      ]
    ],
    "price": null
  },
  {
    "id": "PD3",
    "cat": "podlojka",
    "name": "Podlojka 3 mm",
    "img": "img/prod_PD3.jpg?v=30",
    "specs": [
      [
        "Qalinligi",
        "3 mm"
      ],
      [
        "Uzunligi",
        "1050 mm"
      ],
      [
        "Upakovkada",
        "10.5 m²"
      ]
    ],
    "price": null
  },
  {
    "id": "PD4",
    "cat": "podlojka",
    "name": "Podlojka 4 mm",
    "img": "img/prod_PD4.jpg?v=30",
    "specs": [
      [
        "Qalinligi",
        "4 mm"
      ],
      [
        "Uzunligi",
        "1050 mm"
      ],
      [
        "Upakovkada",
        "10.5 m²"
      ]
    ],
    "price": null
  }
];

if (typeof module !== "undefined") module.exports = { CATEGORIES, PRODUCTS, CONTACT };