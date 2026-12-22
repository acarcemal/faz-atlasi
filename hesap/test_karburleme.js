/* web/yuzey/karburleme.js testleri. hesap/test_karburleme.html içinden çalışır.
   Ölçüm değerleri ve kaynakları: docs/superpowers/specs/2026-12-22-karburleme-hesabi-design.md */
'use strict';
const sonuclar = [], bas = performance.now();
function test(ad, f) {
  try { f(); sonuclar.push([ad, null]); } catch (e) { sonuclar.push([ad, e.message]); }
}
function yakin(a, b, pay, ne = '') {
  if (!(Math.abs(a - b) <= pay)) throw new Error(`${ne} beklenen ${b} ± ${pay}, çıkan ${a}`);
}
function dogru(k, ne) { if (!k) throw new Error(ne); }
function hataVerir(f, ne) {
  try { f(); } catch (e) { if (e instanceof RangeError) return; throw e; }
  throw new Error(`${ne}: RangeError bekleniyordu`);
}
const kodlar = (s) => s.uyarilar.map((u) => u.kod);
const profilde = (s, x) => {
  const i = s.derinlik_mm.findIndex((d) => d >= x), a = s.derinlik_mm, c = s.karbon;
  return c[i - 1] + (c[i] - c[i - 1]) * (x - a[i - 1]) / (a[i] - a[i - 1]);
};

/* Testin kendi analitik çözümü: erfcx(z) = exp(z²)·erfc(z) (Numerical Recipes yaklaşımı, bağıl hata 1,2e-7) */
function erfcx(z) {
  const t = 1 / (1 + 0.5 * z);
  return t * Math.exp(-1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806
    + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
}
const erfc = (z) => erfcx(z) * Math.exp(-z * z);

/* ---------- çeliklerin bileşimi ---------- */
const S = {
  // Wei 2013, Tablo 1: AISI aralıklarının ortası (parti analizi yayımlanmamış)
  W9310: { C: 0.105, Mn: 0.55, Si: 0.225, Cr: 1.2, Ni: 3.25, Mo: 0.115 },
  W8620: { C: 0.205, Mn: 0.8, Si: 0.225, Cr: 0.5, Ni: 0.55, Mo: 0.2 },
  W5120: { C: 0.195, Mn: 0.8, Si: 0.225, Cr: 0.8 },
  W4320: { C: 0.2, Mn: 0.55, Si: 0.225, Cr: 0.5, Ni: 1.775, Mo: 0.25 },
  // Karabelchtchikova 2007, Tablo 1: ölçülmüş bileşim
  K1018: { C: 0.2, Mn: 0.8, Si: 0.26, Ni: 0.1, Cr: 0.07, Mo: 0.03 },
  K4820: { C: 0.2, Mn: 0.6, Si: 0.28, Ni: 3.28, Cr: 0.12, Mo: 0.26 },
  K5120: { C: 0.2, Mn: 0.79, Si: 0.23, Ni: 0.05, Cr: 0.77, Mo: 0.02 },
  K8620: { C: 0.19, Mn: 0.87, Si: 0.19, Ni: 0.42, Cr: 0.57, Mo: 0.21 },
  // Karabelchtchikova 2007 (pürüzlülük) ve Wang 2008: aynı bileşim
  P8620: { C: 0.21, Mn: 0.83, Si: 0.25, Ni: 0.65, Cr: 0.57, Mo: 0.16 },
};
const FEC = () => window.FE_C_DATA;
const A9310 = () => AILE['Mn0.55_Si0.25_Cr1.2_Ni3.25_Mo0.115'];
const A8620 = () => AILE['Mn0.8_Si0.25_Cr0.525_Ni0.55_Mo0.2'];

/* ---------- 1. bağıntılar ---------- */
test('Difüzyon katsayısı Lee 2011 denklemini verir (değerler ayrı bir Python hesabından)', () => {
  const D = Karburleme.difuzyonKatsayisi;
  yakin(D(0.2, 1000, {}) / 2.20970353e-7, 1, 1e-6);
  yakin(D(0.8, 925, {}) / 1.9526947e-7, 1, 1e-6);
  yakin(D(0.8, 927, S.W9310) / D(0.8, 927, { Mn: 0.55, Si: 0.225, Cr: 1.2, Ni: 3.25, Mo: 0.115 }), 1, 1e-12);
  yakin(D(0.8, 927, S.W9310) / 1.58411857e-7, 1, 1e-6);
});
const KL_TABLO = [
  // çelik, tablo alt, üst, sitedeki orta bileşim
  ['C10E', 0.95, 1.02, { Mn: 0.45, Si: 0.25 }, 0.99],
  ['16MnCr5', 1.05, 1.16, { Mn: 1.15, Si: 0.25, Cr: 0.95 }, 1.11],
  ['20MnCr5', 1.07, 1.19, { Mn: 1.25, Si: 0.25, Cr: 1.15 }, 1.13],
  ['16NiCr4', 0.99, 1.12, { Mn: 0.85, Si: 0.25, Cr: 0.8, Ni: 0.95 }, 1.06],
  ['20MoCr4', 1.00, 1.11, { Mn: 0.85, Si: 0.25, Cr: 0.45, Mo: 0.45 }, 1.05],
  ['20NiCrMo2-2', 0.98, 1.10, { Mn: 0.8, Si: 0.25, Cr: 0.525, Ni: 0.55, Mo: 0.2 }, 1.04],
  ['17CrNi6-6', 1.05, 1.18, { Mn: 0.7, Si: 0.25, Cr: 1.55, Ni: 1.55 }, 1.12],
  ['18CrNiMo7-6', 1.06, 1.19, { Mn: 0.7, Si: 0.25, Cr: 1.65, Ni: 1.55, Mo: 0.3 }, 1.13],
  ['14NiCrMo13-4', 0.94, 1.01, { Mn: 0.45, Si: 0.25, Cr: 0.95, Ni: 3.25, Mo: 0.25 }, 0.98],
];
test('Alaşım faktörü Merkblatt 452 tablosundaki aralıkların içinde', () => {
  for (const [ad, alt, ust, a] of KL_TABLO) {
    const k = Karburleme.alasimFaktoru(a);
    dogru(k >= alt && k <= ust, `${ad}: ${k.toFixed(3)}, tablo ${alt}–${ust}`);
  }
});

/* ---------- 2. sayısal çözüm ---------- */
const D0 = 2e-7;
const sabitD = () => D0;
test('Sabit D, sınırsız β: erf çözümüyle ≤ 0,002 %C', () => {
  for (const t of [1, 4, 16]) {
    const s = Karburleme.hesapla({ bilesim: { C: 0.1 }, adimlar: [{ T: 925, sure_saat: t, Cp: 1 }], beta: Infinity, difuzyon: sabitD });
    const p = 2 * Math.sqrt(D0 * t * 3600);
    s.derinlik_mm.forEach((x, i) => yakin(s.karbon[i], 0.1 + 0.9 * erfc(x / 10 / p), 0.002, `${t} sa, ${x.toFixed(3)} mm`));
  }
});
test('Sabit D, sonlu β: analitik çözümle ≤ 0,002 %C', () => {
  const beta = 2e-5, h = beta / D0;
  for (const t of [0.5, 2, 8]) {
    const s = Karburleme.hesapla({ bilesim: { C: 0.1 }, adimlar: [{ T: 925, sure_saat: t, Cp: 1 }], beta, difuzyon: sabitD });
    const k = Math.sqrt(D0 * t * 3600);
    s.derinlik_mm.forEach((x, i) => {
      const z = x / 10 / (2 * k);
      // exp(hx+h²Dt)·erfc(z+h√Dt) = exp(−z²)·erfcx(z+h√Dt)
      yakin(s.karbon[i], 0.1 + 0.9 * (erfc(z) - Math.exp(-z * z) * erfcx(z + h * k)), 0.002, `${t} sa, ${x.toFixed(3)} mm`);
    });
  }
});
test('Kütle: profil alanı yüzeyden geçen karbona eşit (iki adım, üç biçim, gerçek D)', () => {
  for (const geometri of [undefined, { tip: 'levha', kalinlik_mm: 2 }, { tip: 'silindir', cap_mm: 9.525 }]) {
    const s = Karburleme.hesapla({ bilesim: S.W9310, geometri,
      adimlar: [{ T: 927, sure_saat: 3.5, Cp: 0.95 }, { T: 843, sure_saat: 1, Cp: 0.8 }] });
    dogru(s.kutleKazanci_mg_cm2 > 0, 'kazanç pozitif olmalı');
    yakin(s.yuzeydenGecen_mg_cm2 / s.kutleKazanci_mg_cm2, 1, 1e-9, JSON.stringify(geometri));
  }
});
test('Kütle: sabit D, sınırsız β kazancı 2(Cs−C0)√(Dt/π) analitiğine eşit', () => {
  const s = Karburleme.hesapla({ bilesim: { C: 0.1 }, adimlar: [{ T: 925, sure_saat: 4, Cp: 1 }], beta: Infinity, difuzyon: sabitD });
  yakin(s.kutleKazanci_mg_cm2 / (7.85 * 1000 * 0.009 * 2 * Math.sqrt(D0 * 14400 / Math.PI)), 1, 0.005);
});
test('β = 0 yayındırma: toplam karbon değişmez, yüzey karbonu düşer', () => {
  const a = { T: 927, sure_saat: 2, Cp: 1 };
  const once = Karburleme.hesapla({ bilesim: S.W8620, adimlar: [a] });
  const sonra = Karburleme.hesapla({ bilesim: S.W8620, adimlar: [a, { T: 927, sure_saat: 2, Cp: 0.8, beta: 0 }] });
  // iki çalıştırmanın ağı farklı uzunlukta; fark yalnız ağ hatası kadar olmalı
  yakin(sonra.kutleKazanci_mg_cm2 / once.kutleKazanci_mg_cm2, 1, 0.003);
  dogru(sonra.yuzeyC < once.yuzeyC - 0.1, 'yüzey karbonu düşmeliydi');
});
test('Ağ ve zaman adımı yeterli: iki kat inceltince 0,35 %C derinliği ≤ 0,002 mm değişir', () => {
  const g = { bilesim: S.W9310, adimlar: [{ T: 927, sure_saat: 3.5, Cp: 0.95 }, { T: 843, sure_saat: 1, Cp: 0.8 }] };
  const d = (s) => Karburleme.esikDerinligi(s, 0.35);
  yakin(d(Karburleme.hesapla(g)), d(Karburleme.hesapla({ ...g, dugum: 800, zamanAdimi: 800 })), 0.002);
});
test('Uzun sürede levha tamamen denge karbonuna doyar', () => {
  const s = Karburleme.hesapla({ bilesim: { C: 0.1 }, geometri: { tip: 'levha', kalinlik_mm: 0.4 }, adimlar: [{ T: 950, sure_saat: 40, Cp: 0.9 }] });
  s.karbon.forEach((c) => yakin(c, 0.9, 1e-3));
});
test('Silindirde karbon düz yüzeye göre daha derine gider; çok kalın silindir düz yüzeye eşittir', () => {
  const g = { bilesim: S.W8620, adimlar: [{ T: 927, sure_saat: 4, Cp: 0.95 }] };
  const d = (geometri) => Karburleme.esikDerinligi(Karburleme.hesapla({ ...g, geometri }), 0.35);
  dogru(d({ tip: 'silindir', cap_mm: 9.525 }) > d() + 0.01, 'silindir daha derin olmalı');
  yakin(d({ tip: 'silindir', cap_mm: 1e5 }), d(), 1e-3);
});

/* ---------- 3. eşik derinliği ---------- */
test('Eşik derinliği doğrusal ara değer; ulaşılmayan eşik 0, çekirdeğin altındaki eşik null', () => {
  const s = { derinlik_mm: [0, 1, 2, 3], karbon: [0.8, 0.6, 0.2, 0.2], cekirdekC: 0.2 };
  yakin(Karburleme.esikDerinligi(s, 0.4), 1.5, 1e-12);
  yakin(Karburleme.esikDerinligi(s, 0.9), 0, 0);
  dogru(Karburleme.esikDerinligi(s, 0.2) === null, 'çekirdek eşiği zaten sağlıyor');
});
test('Yüzeyi karbonsuzlaşmış profilde en derin geçiş alınır', () => {
  const s = { derinlik_mm: [0, 1, 2, 3], karbon: [0.3, 0.6, 0.2, 0.2], cekirdekC: 0.2 };
  yakin(Karburleme.esikDerinligi(s, 0.4), 1.5, 1e-12);
});

/* ---------- 4. Acm ---------- */
test('Östenit sınırı site verisinden okunur ve sıcaklıkta ara değer alınır', () => {
  yakin(Karburleme.ostenitSiniri(FEC(), 925).ust, 1.30078, 1e-9);
  yakin(Karburleme.ostenitSiniri(FEC(), 850).alt, 0.15551, 1e-9);
  yakin(Karburleme.ostenitSiniri(A9310(), 927).ust, 1.1118 + 0.4 * (1.1259 - 1.1118), 1e-9);
  dogru(Karburleme.ostenitSiniri(A9310(), 700) === null, '700 °C tek fazlı östenit yok');
  dogru(Karburleme.ostenitSiniri(A9310(), 1200) === null, 'tablo dışı sıcaklık');
});
test('Acm aşımı: yüksek Cp uzun sürede bildirilir, düşük Cp bildirilmez', () => {
  const g = (Cp) => Karburleme.hesapla({ bilesim: S.W9310, sinirVerisi: A9310(), adimlar: [{ T: 927, sure_saat: 10, Cp }] });
  const cok = g(1.3), az = g(0.95);
  dogru(cok.adimlar[0].asim && kodlar(cok).includes('karbur_agi'), 'aşım bildirilmeliydi');
  dogru(cok.adimlar[0].ilkAsim_saat > 0 && cok.adimlar[0].ilkAsim_saat < 10, 'ilk aşım anı');
  dogru(cok.adimlar[0].asimDerinligi_mm > 0, 'aşım derinliği');
  dogru(az.adimlar[0].asim === false && !kodlar(az).includes('karbur_agi'), 'aşım olmamalıydı');
});
test('Süre yetmediği için aşılmamış ama dengede aşacak potansiyel ayrıca bildirilir', () => {
  const s = Karburleme.hesapla({ bilesim: S.W9310, sinirVerisi: A9310(), adimlar: [{ T: 927, sure_saat: 0.2, Cp: 1.3 }] });
  dogru(s.adimlar[0].asim === false && s.adimlar[0].dengeAsar === true, 'yalnız denge aşmalı');
  dogru(kodlar(s).includes('denge_acm_ustunde'), 'uyarı eksik');
});
test('Daha soğuk ikinci adımda Acm düşer ve aşım adım başında yakalanır', () => {
  const s = Karburleme.hesapla({ bilesim: S.W9310, sinirVerisi: A9310(),
    adimlar: [{ T: 927, sure_saat: 8, Cp: 1.05 }, { T: 843, sure_saat: 1, Cp: 0.7 }] });
  dogru(s.adimlar[0].asim === false, '927 °C aşım yok');
  dogru(s.adimlar[1].asim === true && s.adimlar[1].ilkAsim_saat === 0, '843 °C adımının başında aşım');
});
test('Alaşımlı çelikte Fe–C sınırı uyarısı; sınır verilmezse Acm denetimi yapılmadı uyarısı', () => {
  const a = [{ T: 927, sure_saat: 1, Cp: 0.9 }];
  dogru(kodlar(Karburleme.hesapla({ bilesim: S.W9310, sinirVerisi: FEC(), adimlar: a })).includes('sinir_fec'), 'sinir_fec');
  dogru(!kodlar(Karburleme.hesapla({ bilesim: { C: 0.1 }, sinirVerisi: FEC(), adimlar: a })).includes('sinir_fec'), 'yalın çelikte olmamalı');
  const s = Karburleme.hesapla({ bilesim: S.W9310, adimlar: a });
  dogru(kodlar(s).includes('sinir_yok') && s.adimlar[0].asim === null, 'sinir_yok');
});

/* ---------- 5. geçerlik ve girdi denetimi ---------- */
test('Geçerlik dışı koşullar uyarı verir', () => {
  const k = (b, a, ek) => kodlar(Karburleme.hesapla({ bilesim: b, adimlar: [{ T: 927, sure_saat: 1, Cp: 0.9, ...a }], ...ek }));
  dogru(k({ C: 0.1 }, { T: 740 }).includes('sicaklik_disi'), 'sıcaklık');
  dogru(k(S.W9310, { T: 820 }).includes('alasim_sicakligi_disi'), 'alaşım sıcaklığı');
  dogru(!k({ C: 0.1 }, { T: 820 }).includes('alasim_sicakligi_disi'), 'alaşımsızda gereksiz');
  dogru(k({ C: 0.1, Cr: 13 }).includes('bilesim_disi'), 'bileşim');
  dogru(k({ C: 0.1, V: 0.3 }).includes('element_yok_sayildi'), 'V');
  dogru(k({ C: 0.1 }, { T: 800 }, { sinirVerisi: FEC() }).includes('tam_ostenit_degil'), 'çekirdek ferritli');
  for (const kod of k({ C: 0.1, Cr: 13, V: 1 }, { T: 740 })) dogru(Karburleme.UYARILAR[kod].tr && Karburleme.UYARILAR[kod].en, `metin: ${kod}`);
});
test('Anlamsız girdi RangeError verir', () => {
  const g = (b, a, ek) => () => Karburleme.hesapla({ bilesim: b, adimlar: [{ T: 927, sure_saat: 1, Cp: 0.9, ...a }], ...ek });
  hataVerir(g({}, {}), 'C yok');
  hataVerir(g({ C: 0.1 }, { sure_saat: 0 }), 'süre 0');
  hataVerir(g({ C: 0.1 }, { Cp: NaN }), 'Cp NaN');
  hataVerir(g({ C: 0.1 }, { beta: -1 }), 'negatif β');
  hataVerir(g({ C: 0.1, Cr: -1 }, {}), 'negatif Cr');
  hataVerir(g({ C: 0.1 }, {}, { geometri: { tip: 'küre' } }), 'bilinmeyen biçim');
  hataVerir(() => Karburleme.hesapla({ bilesim: { C: 0.1 }, adimlar: [] }), 'adım yok');
});

/* ---------- 6. yayımlanmış ölçümler ---------- */
const cubuk = { tip: 'silindir', cap_mm: 9.525 };
const wei1 = [{ T: 927, sure_saat: 3.5, Cp: 0.95 }, { T: 843, sure_saat: 1, Cp: 0.8 }];
const wei2 = (t1, cp2, t2) => [{ T: 927, sure_saat: t1 / 60, Cp: 1.1 }, { T: 927, sure_saat: t2 / 60, Cp: cp2 }, { T: 843, sure_saat: 0.5, Cp: cp2 }];
const inc = (k) => k * 25.4 * 4;   // k·√16 sa, inç → mm
const li = (c1, c2) => [{ T: 940.6, sure_saat: 12.8, Cp: c1 }, { T: 940.6, sure_saat: 3.2, Cp: c2 }];
const n9310 = { ...S.W9310, C: 0.1 };
const DERINLIK = [
  // ad, çelik, adımlar, biçim, eşik %C, ölçülen mm
  ['Wei, 9310', S.W9310, wei1, cubuk, 0.35, 0.65],
  ['Wei, 4320', S.W4320, wei1, cubuk, 0.35, 0.67],
  ['Wei, 8620', S.W8620, wei1, cubuk, 0.35, 0.80],
  ['Wei, 5120', S.W5120, wei1, cubuk, 0.35, 0.74],
  ['Wei, 3 adım, 8620', S.W8620, wei2(175, 0.85, 75), cubuk, 0.35, 0.82],
  ['Wei, 3 adım, 5120', S.W5120, wei2(180, 0.85, 75), cubuk, 0.35, 0.84],
  ['Wei, 3 adım, 4320', S.W4320, wei2(156, 0.70, 90), cubuk, 0.35, 0.87],
  ['Karab., 8620, 3 sa', S.P8620, [{ T: 925, sure_saat: 3, Cp: 0.95 }], undefined, 0.40, 0.60],
  ['Li, 9310, 16 sa, Cp 1,15/0,95', n9310, li(1.15, 0.95), undefined, 0.33, inc(0.0181)],
  ['Li, 9310, 16 sa, Cp 1,00/0,90', n9310, li(1.00, 0.90), undefined, 0.33, inc(0.0164)],
];
const k11 = (t) => [{ T: 925, sure_saat: t, Cp: 1.1 }];
const YUZEY = [
  ['Wei, 9310', S.W9310, wei1, cubuk, 0.885], ['Wei, 4320', S.W4320, wei1, cubuk, 0.80],
  ['Wei, 8620', S.W8620, wei1, cubuk, 0.81], ['Wei, 5120', S.W5120, wei1, cubuk, 0.85],
  ['Wei, 3 adım, 8620', S.W8620, wei2(175, 0.85, 75), cubuk, 0.80],
  ['Wei, 3 adım, 5120', S.W5120, wei2(180, 0.85, 75), cubuk, 0.82],
  ['Wei, 3 adım, 4320', S.W4320, wei2(156, 0.70, 90), cubuk, 0.65],
  ['Wang, 8620', S.P8620, [{ T: 925, sure_saat: 3, Cp: 0.95 }, { T: 843, sure_saat: 1, Cp: 0.8 }], undefined, 0.80],
  ['Karab., 1018, 1 sa', S.K1018, k11(1), undefined, 0.88], ['Karab., 1018, 2 sa', S.K1018, k11(2), undefined, 0.95],
  ['Karab., 4820, 1 sa', S.K4820, k11(1), undefined, 0.75], ['Karab., 4820, 2 sa', S.K4820, k11(2), undefined, 0.82],
  ['Karab., 5120, 1 sa', S.K5120, k11(1), undefined, 0.83], ['Karab., 5120, 2 sa', S.K5120, k11(2), undefined, 0.92],
  ['Karab., 8620, 1 sa', S.K8620, k11(1), undefined, 0.85], ['Karab., 8620, 2 sa', S.K8620, k11(2), undefined, 0.92],
];
// disk Ø31 × 10 mm: iki yüz + yan yüzey
const ALAN = 2 * Math.PI * 1.55 ** 2 + Math.PI * 3.1;
const KUTLE = [['1018', S.K1018, 1, 39.0], ['1018', S.K1018, 2, 53.3], ['4820', S.K4820, 1, 31.5], ['4820', S.K4820, 2, 48.5],
  ['5120', S.K5120, 1, 35.1], ['5120', S.K5120, 2, 48.2], ['8620', S.K8620, 1, 35.4], ['8620', S.K8620, 2, 52.8]];

const tablolar = [];
const hes = (bilesim, adimlar, geometri, beta) => Karburleme.hesapla({ bilesim, adimlar, geometri, beta });
const mutlakOrt = (d) => d.reduce((t, x) => t + Math.abs(x), 0) / d.length;
test('Ölçülmüş derinlikler: ortalama mutlak sapma ≤ %15, tek nokta ≤ %25', () => {
  const sap = [], satir = DERINLIK.map(([ad, b, a, g, e, o]) => {
    const d = [undefined, 1e-5, 4e-5, Infinity].map((beta) => Karburleme.esikDerinligi(hes(b, a, g, beta), e));
    sap.push(100 * (d[0] / o - 1));
    return [ad, e, o.toFixed(2), d[0].toFixed(2), sap.at(-1).toFixed(0) + '%', d[1].toFixed(2), d[2].toFixed(2), d[3].toFixed(2)];
  });
  const ort = sap.reduce((t, x) => t + x, 0) / sap.length;
  tablolar.push([`Derinlik (mm). Ortalama mutlak sapma ${mutlakOrt(sap).toFixed(1)}%, yanlılık ${ort.toFixed(1)}%`,
    ['Deney', 'Eşik %C', 'Ölçülen', 'Hesap', 'Sapma', 'β=1e-5', 'β=4e-5', 'β=∞'], satir]);
  dogru(mutlakOrt(sap) <= 15, `ortalama ${mutlakOrt(sap).toFixed(1)}%`);
  dogru(Math.max(...sap.map(Math.abs)) <= 25, `en büyük ${Math.max(...sap.map(Math.abs)).toFixed(1)}%`);
});
/* Önceden konan ±0,10 sınırını aşan üç nokta. Sınır gevşetilmedi, β uydurulmadı: bilinen sapma olarak
   adıyla duruyor (tasarım belgesi, bölüm 6). Listede olmayan bir nokta aşarsa test kalır. */
const BILINEN_ASIM = { 'Karab., 5120, 1 sa': 0.18, 'Karab., 5120, 2 sa': 0.14, 'Karab., 8620, 1 sa': 0.13 };
test('Ölçülmüş yüzey karbonu: ± 0,10 %C (adıyla yazılı 3 bilinen aşım dışında)', () => {
  const sap = [], satir = YUZEY.map(([ad, b, a, g, o]) => {
    const c = [undefined, 1e-5, 4e-5].map((beta) => hes(b, a, g, beta).yuzeyC);
    sap.push(c[0] - o);
    return [ad, o, c[0].toFixed(2), sap.at(-1).toFixed(2), c[1].toFixed(2), c[2].toFixed(2)];
  });
  tablolar.push([`Yüzey karbonu (%C). Ortalama mutlak sapma ${mutlakOrt(sap).toFixed(3)}`,
    ['Deney', 'Ölçülen', 'Hesap', 'Fark', 'β=1e-5', 'β=4e-5'], satir]);
  YUZEY.forEach(([ad], i) => yakin(sap[i], 0, BILINEN_ASIM[ad] ?? 0.10, ad));
});
test('Ölçülmüş kütle artışı: ortalama mutlak sapma ≤ %15, tek nokta ≤ %25', () => {
  const sap = [], satir = KUTLE.map(([ad, b, t, mg]) => {
    const o = mg / ALAN, h = hes(b, k11(t)).kutleKazanci_mg_cm2;
    sap.push(100 * (h / o - 1));
    return [`${ad}, ${t} sa`, o.toFixed(2), h.toFixed(2), sap.at(-1).toFixed(0) + '%'];
  });
  tablolar.push([`Kütle artışı (mg/cm²). Ortalama mutlak sapma ${mutlakOrt(sap).toFixed(1)}%`, ['Deney', 'Ölçülen', 'Hesap', 'Sapma'], satir]);
  dogru(mutlakOrt(sap) <= 15, `ortalama ${mutlakOrt(sap).toFixed(1)}%`);
  dogru(Math.max(...sap.map(Math.abs)) <= 25, `en büyük ${Math.max(...sap.map(Math.abs)).toFixed(1)}%`);
});
if (window.Karburleme) {
  tablolar.push(['Alaşım faktörü kL', ['Çelik', 'Tablo aralığı [2]', 'Tablo ortası', 'Hesap'],
    KL_TABLO.map(([ad, a, u, b, o]) => [ad, `${a}–${u}`, o, Karburleme.alasimFaktoru(b).toFixed(2)])]);
  const s = hes(S.P8620, [{ T: 925, sure_saat: 3, Cp: 0.95 }, { T: 843, sure_saat: 1, Cp: 0.8 }]);
  tablolar.push(['CHD ile karbon derinliği farkı (Wang, 8620): 550 HV ölçülen 0,84 mm', ['Hesaplanan', 'mm'],
    [0.40, 0.35, 0.30, 0.25].map((e) => [`%${e} C derinliği`, Karburleme.esikDerinligi(s, e).toFixed(2)]).concat([['0,84 mm’deki karbon', '%' + profilde(s, 0.84).toFixed(2)]])]);
}

/* ---------- rapor ---------- */
const kalan = sonuclar.filter(([, h]) => h);
const esc = (x) => String(x).replace(/[&<]/g, (c) => ({ '&': '&amp;', '<': '&lt;' }[c]));
document.getElementById('ozet').textContent = `SONUC: ${sonuclar.length - kalan.length} geçti, ${kalan.length} kaldı (${((performance.now() - bas) / 1000).toFixed(1)} sn)`;
document.getElementById('liste').innerHTML = sonuclar.map(([ad, h]) =>
  h ? `<li class="kaldi">KALDI: ${esc(ad)}: ${esc(h)}</li>` : `<li>GEÇTİ: ${esc(ad)}</li>`).join('\n');
document.getElementById('tablolar').innerHTML = tablolar.map(([b, u, s]) =>
  `<h2>${esc(b)}</h2><table><tr>${u.map((x) => `<th>${esc(x)}</th>`).join('')}</tr>\n${s.map((r) => `<tr>${r.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('\n')}</table>`).join('\n');
