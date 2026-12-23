/* web/soguma/cct.js testleri. hesap/test_cct.html içinden çalışır.
   Ölçümler, kaynaklar ve kabul sınırları: docs/superpowers/specs/2026-12-22-cct-sertlik-design.md */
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
const C45 = { C: 0.45, Si: 0.25, Mn: 0.65 }, CR42 = { C: 0.42, Si: 0.25, Mn: 0.75, Cr: 1.05, Mo: 0.22 };
// Sabit hızla ölçülmüş yapı payları, % [hız °C/s, F+P, B, M]: Metals 2024 14 1096 (850 °C) ve Kawulok 2018 (850 °C); hesap/veri_cct/yayin_cct.csv
const SABIT = [
  ['42CrMo4', { C: 0.44, Si: 0.22, Mn: 0.74, Ni: 0.14, Cr: 1.02, Mo: 0.24 }, [[0.05, 100, 0, 0], [0.1, 90, 10, 0], [0.2, 19, 80, 0], [0.5, 0, 78, 22], [1, 0, 75, 25], [2, 0, 31, 69], [5, 0, 6, 94], [10, 0, 0, 100], [50, 0, 0, 100]]],
  ['16MnCrS5', { C: 0.165, Si: 0.25, Mn: 1.15, Cr: 0.95 }, [[0.16, 100, 0, 0], [1, 100, 0, 0], [5, 90, 5, 5], [20, 25, 33, 42], [30, 20, 34, 46], [65, 0, 25, 75], [100, 0, 0, 100]]],
];
const REFERANS = /*REF*/[[{"C": 0.45, "Si": 0.25, "Mn": 0.65}, 0.1, 206.1, 0.0], [{"C": 0.45, "Si": 0.25, "Mn": 0.65}, 1, 225.8, 0.0], [{"C": 0.45, "Si": 0.25, "Mn": 0.65}, 10, 245.6, 0.0], [{"C": 0.45, "Si": 0.25, "Mn": 0.65}, 60, 302.3, 0.114], [{"C": 0.42, "Si": 0.25, "Mn": 0.75, "Cr": 1.05, "Mo": 0.22}, 0.1, 238.6, 0.0], [{"C": 0.42, "Si": 0.25, "Mn": 0.75, "Cr": 1.05, "Mo": 0.22}, 1, 324.9, 0.084], [{"C": 0.42, "Si": 0.25, "Mn": 0.75, "Cr": 1.05, "Mo": 0.22}, 10, 566.0, 0.738], [{"C": 0.42, "Si": 0.25, "Mn": 0.75, "Cr": 1.05, "Mo": 0.22}, 60, 667.7, 0.977], [{"C": 0.34, "Si": 0.25, "Mn": 0.65, "Ni": 1.5, "Cr": 1.5, "Mo": 0.22}, 0.1, 358.4, 0.048], [{"C": 0.34, "Si": 0.25, "Mn": 0.65, "Ni": 1.5, "Cr": 1.5, "Mo": 0.22}, 1, 478.0, 0.539], [{"C": 0.34, "Si": 0.25, "Mn": 0.65, "Ni": 1.5, "Cr": 1.5, "Mo": 0.22}, 10, 599.7, 0.976], [{"C": 0.34, "Si": 0.25, "Mn": 0.65, "Ni": 1.5, "Cr": 1.5, "Mo": 0.22}, 60, 619.4, 0.998], [{"C": 0.45, "Si": 0.25, "Mn": 0.65}, 0.1, 205.2, 0.0, 1], [{"C": 0.45, "Si": 0.25, "Mn": 0.65}, 1, 225.0, 0.0, 1], [{"C": 0.45, "Si": 0.25, "Mn": 0.65}, 10, 244.3, 0.0, 1], [{"C": 0.45, "Si": 0.25, "Mn": 0.65}, 60, 501.8, 0.597, 1], [{"C": 0.42, "Si": 0.25, "Mn": 0.75, "Cr": 1.05, "Mo": 0.22}, 0.1, 259.1, 0.0, 1], [{"C": 0.42, "Si": 0.25, "Mn": 0.75, "Cr": 1.05, "Mo": 0.22}, 1, 377.7, 0.231, 1], [{"C": 0.42, "Si": 0.25, "Mn": 0.75, "Cr": 1.05, "Mo": 0.22}, 10, 634.7, 0.925, 1], [{"C": 0.42, "Si": 0.25, "Mn": 0.75, "Cr": 1.05, "Mo": 0.22}, 60, 673.4, 0.993, 1], [{"C": 0.34, "Si": 0.25, "Mn": 0.65, "Ni": 1.5, "Cr": 1.5, "Mo": 0.22}, 0.1, 387.9, 0.137, 1], [{"C": 0.34, "Si": 0.25, "Mn": 0.65, "Ni": 1.5, "Cr": 1.5, "Mo": 0.22}, 1, 554.2, 0.86, 1], [{"C": 0.34, "Si": 0.25, "Mn": 0.65, "Ni": 1.5, "Cr": 1.5, "Mo": 0.22}, 10, 603.8, 0.994, 1], [{"C": 0.34, "Si": 0.25, "Mn": 0.65, "Ni": 1.5, "Cr": 1.5, "Mo": 0.22}, 60, 619.1, 0.999, 1]]/*REF*/;   // cct_model.py çıktısı: [bileşim, hız, HV, martenzit + kalıntı]
const kos = (b, hiz_C_s, ek) => Cct.hesapla(b, { hiz_C_s, ...ek });

/* ---------- 1. dönüşüm ---------- */
test('Yavaş soğumada ferrit + perlit, çok hızlı soğumada martenzit', () => {
  const y = kos(C45, 0.05), h = kos(C45, 1000);
  yakin(y.oran.ferrit + y.oran.perlit, 1, 0.01); dogru(y.oran.ferrit > 0.2 && y.oran.perlit > 0.4, JSON.stringify(y.oran));
  dogru(h.oran.martenzit + h.oran.kalinti > 0.95, JSON.stringify(h.oran));
});
test('Oranların toplamı 1; hız arttıkça martenzit azalmaz', () => {
  let once = 0;
  for (const v of [0.01, 0.1, 0.5, 1, 3, 10, 30, 100, 1000]) {
    const o = kos(CR42, v).oran, m = o.martenzit + o.kalinti;
    yakin(Object.values(o).reduce((a, b) => a + b), 1, 1e-9, `${v} °C/s`);
    dogru(m >= once - 1e-6, `${v} °C/s: ${m} < ${once}`); once = m;
  }
});
test('Dönüşümün bittiği sıcaklık: martenzit kaldıysa yok, yavaşlayınca yükselir', () => {
  const a = kos(C45, 0.05), b = kos(C45, 1);
  dogru(kos(C45, 1000).bitis === null, 'martenzitli');
  dogru(a.bitis > b.bitis && a.bitis < a.baslangic.perlit && b.bitis > Cct.diyagram(C45, { hizlar: [1] }).Ms, `${a.bitis} ${b.bitis}`);
});
test('Diyagram bölgeleri üst üste binmez: aynı hızda her faz bir öncekinin altında başlar', () => {
  const hizlar = Array.from({ length: 131 }, (_, i) => 10 ** (4 - i * 0.05));
  for (const b of [C45, { C: 0.415, Si: 0.2, Mn: 0.75, Cr: 1.05, Mo: 0.22 }, { C: 0.33, Mn: 1.15, Cr: 0.95 }]) {
    const D = Cct.diyagram(b, { hizlar, adim: 1 }), T0 = Math.max(D.A3, D.A1), alt = {};
    for (const faz of ['ferrit', 'perlit', 'beynit']) for (const a of CctKarti.bolgeler(D).filter((x) => x.faz === faz)) a.ust.forEach(([s, T], i) => {
      const k = Math.round(20 * Math.log10(Cct.sure(T0, T, 1) / s)), son = a.alt[i][1];
      dogru(!(k in alt) || T <= alt[k] + 0.01, `${faz} ${T} > ${alt[k]}`); dogru(son <= T, faz); alt[k] = son;
    });
    if (b === C45) continue;      // hesap C45'te %1'e ulaşan beynit vermez; perlit bölgesi Ms'e kadar iner
    dogru(CctKarti.bolgeler(D).filter((a) => a.faz === 'beynit').length === 1, 'beynit tek parça');
    for (const a of CctKarti.bolgeler(D).filter((x) => x.faz === 'perlit')) a.alt.forEach(([, T]) => dogru(T > D.Ms + 1, `perlit Ms'e iniyor`));
  }
});
test('numpy karşılığıyla (hesap/cct_model.py) aynı sonuç', () => {
  for (const [b, v, HV, M, sabit] of REFERANS) { const h = Cct.hesapla(b, { hiz_C_s: v, sabit: !!sabit }); yakin(h.HV, HV, 1.5, `HV ${v}`); yakin(h.oran.martenzit + h.oran.kalinti, M, 0.01, `M ${v}`); }
});
test('Mo ve Cr dönüşümü geciktirir; iri tane de geciktirir', () => {
  const m = (b, tane) => { const o = kos(b, 10, { tane }).oran; return o.martenzit + o.kalinti; };
  dogru(m(CR42, 8) > m(C45, 8) + 0.5, 'alaşım'); dogru(m({ ...CR42, Mo: 0 }, 4) >= m({ ...CR42, Mo: 0 }, 10), 'tane');
});
test('Martenzit başlangıcı ve kalıntı östenit mikroyapı modelinden gelir', () => {
  const s = kos(CR42, 1000), { C, ...alas } = CR42;
  yakin(s.baslangic.martenzit, MIKRO.ms(C, alas), 1e-9);
  yakin(s.oran.kalinti / (s.oran.kalinti + s.oran.martenzit), MIKRO.kalinti(C, alas), 1e-9);
});
test('Sıcaklık adımı yarıya inince sonuç değişmez', () => {
  for (const v of [0.3, 3, 30]) yakin(kos(CR42, v).HV, kos(CR42, v, { adim: 0.25 }).HV, 4, `${v} °C/s`);
});

/* ---------- 2. sertlik ---------- */
test('HV → HRC çevirisi ASTM E140 noktalarını verir, tablo dışında null', () => {
  for (const [hv, hrc] of [[238, 20], [302, 30], [392, 40], [513, 50], [697, 60], [832, 65]]) yakin(Cct.HRC(hv), hrc, 0.1, `${hv} HV`);
  dogru(Cct.HRC(200) === null && Cct.HRC(1000) === null, 'tablo dışı');
});
test('Bant orta değeri içerir; alt ≤ orta ≤ üst', () => {
  for (const v of [0.1, 5, 30, 200]) { const b = Cct.bant(C45, { hiz_C_s: v }); dogru(b.alt < b.orta && b.orta < b.ust, JSON.stringify(b)); }
});
test('800–500 °C süresinden hız: 300/t', () => yakin(Cct.hizT85(10), 30, 1e-9));

/* ---------- 3. diyagram, uyarılar ---------- */
test('CCT diyagramı: her hız için dönüşüm başlangıçları, sıcaktan soğuğa', () => {
  const d = Cct.diyagram(CR42, { hizlar: [0.05, 1, 100] });
  dogru(d.egriler.length === 3 && d.A3 > d.A1 && d.A1 > d.Ms, JSON.stringify([d.A3, d.A1, d.Ms]));
  const [yavas, , hizli] = d.egriler;
  dogru(yavas.baslangic.ferrit > yavas.baslangic.perlit, 'ferrit perlitten önce değil');
  dogru(hizli.baslangic.ferrit === null && hizli.baslangic.martenzit === d.Ms, 'hızlıda yalnız martenzit değil');
});
test('Uyarılar: kapsam dışı bileşim ve yok sayılan element', () => {
  const k = (b) => kos(b, 10).uyarilar.map((u) => u.kod);
  dogru(k(CR42).length === 0, 'gereksiz uyarı');
  dogru(k({ ...C45, C: 1.2 }).includes('bilesim_disi'), 'yüksek C'); dogru(k({ C: 0.4, Cr: 5, Mo: 1.3 }).includes('bilesim_disi'), 'H13');
  dogru(k({ ...C45, W: 1 }).includes('element_yok_sayildi'), 'W');
  dogru(k({ ...C45, B: 0.003 }).includes('element_yok_sayildi') && !k({ ...C45, B: 0.0002, Al: 0.03 }).includes('element_yok_sayildi'), 'B');
  for (const u of Object.values(Cct.UYARILAR)) dogru(u.tr && u.en, 'çeviri');
});
test('Üstel soğuma: 800–500 °C süresi istenen hıza uyar, sıcak bölge soğuk bölgeden hızlı geçilir', () => {
  yakin(Cct.sure(800, 500, 10), 30, 1e-9); dogru(Cct.sure(800, 700, 10) < Cct.sure(600, 500, 10), 'eğrilik');
});
test('Geçersiz girdi RangeError verir', () => {
  hataVerir(() => kos(C45, 0), 'hız 0'); hataVerir(() => kos(C45, NaN), 'NaN'); hataVerir(() => kos({ Mn: 1 }, 1), 'karbonsuz');
  hataVerir(() => kos({ C: 0.4, Mn: -1 }, 1), 'eksi'); hataVerir(() => Cct.hizT85(0), 't85');
});

/* ---------- 4. ölçümler ---------- */
// Grafikten okundu (±5–8 HV). E: Collins 2023, Şekil 5, 8, 11. T: Trzaska 2013, Şekil 1–6; hız = (T_A − 500)/süre, Si yazılmamış: 0,25 alındı
const HIZ = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50], SURE = [1.7, 5, 17, 50, 100, 250, 630, 1700, 5000, 17000, 50000];
const T = (ad, b, TA, atla, HV) => ({ ad, b: { Si: 0.25, ...b }, hiz: SURE.slice(atla).map((s) => 300 * Math.log((TA - 20) / 480) / Math.log(780 / 480) / s), HV });
const OLCUM = [
  { ad: 'E1 EN3B', b: { C: 0.18, Si: 0.16, Mn: 0.73, Ni: 0.04, Cr: 0.06, Mo: 0.01 }, sabit: true, ostenit_C: 900, hiz: HIZ, HV: [129, 129, 131, 137, 143, 153, 166, 181, 224] },
  { ad: 'E2 EN8', b: { C: 0.44, Si: 0.2, Mn: 0.77, Ni: 0.07, Cr: 0.14, Mo: 0.02 }, sabit: true, ostenit_C: 900, sinir: 75, hiz: HIZ, HV: [188, 191, 195, 198, 222, 228, 237, 247, 328] },
  { ad: 'E3 SA-540', b: { C: 0.4, Si: 0.26, Mn: 0.75, Ni: 1.81, Cr: 0.86, Mo: 0.32 }, sabit: true, ostenit_C: 870, hiz: HIZ, HV: [377, 429, 555, 601, 645, 659, 672, 678, 684] },
  T('T1 30CrMo tipi', { C: 0.3, Mn: 0.5, Cr: 1, Mo: 0.2 }, 850, 0, [570, 545, 455, 325, 305, 277, 250, 235, 225, 215, 208]),
  T('T2 30NiCrMo tipi', { C: 0.3, Mn: 0.8, Cr: 0.5, Ni: 0.55, Mo: 0.2 }, 850, 0, [592, 575, 525, 370, 302, 275, 240, 207, 196, 185, 173]),
  T('T3 36CrNiMo tipi', { C: 0.36, Mn: 0.7, Cr: 1.5, Ni: 1.5, Mo: 0.25 }, 850, 1, [643, 640, 630, 617, 585, 497, 387, 365, 355, 305]),
  T('T4 C45 tipi', { C: 0.44, Mn: 0.8, Cr: 0.14, Ni: 0.2 }, 850, 2, [370, 260, 235, 228, 220, 214, 208, 205, 204]),
  T('T5 40NiCrMo tipi', { C: 0.41, Mn: 0.85, Cr: 0.5, Ni: 0.55, Mo: 0.25 }, 850, 0, [680, 670, 640, 508, 445, 390, 362, 345, 282, 250, 233]),
  T('T6 42CrMo4 tipi', { C: 0.4, Mn: 0.85, Cr: 1.05, Mo: 0.3 }, 870, 0, [630, 620, 597, 562, 525, 432, 397, 353, 292, 267, 253]),
];
let fark = 0, nokta = 0, icinde = 0;
const satir = [];
for (const [ad, b, P] of SABIT) test(`Sabit hızda yapı payı, ortalama sapma ≤ 15 puan: ${ad}`, () => {
  let t = 0;
  for (const [v, FP, B, M] of P) { const { oran: o } = Cct.hesapla(b, { hiz_C_s: v, ostenit_C: 850, sabit: true }); t += Math.abs(100 * (o.ferrit + o.perlit) - FP) + Math.abs(100 * o.beynit - B) + Math.abs(100 * (o.martenzit + o.kalinti) - M); }
  yakin(t / P.length / 3, 0, 15);
});
test('Sabit hız: süre doğrusal, martenzit üstel soğumadakinden az değil', () => {
  yakin(Cct.sure(800, 500, 10, true), 30, 1e-9); yakin(Cct.sure(800, 500, 10), 30, 1e-9);
  for (const b of [CR42, C45]) for (const v of [0.3, 3, 10, 30, 100]) { const m = (s) => { const { oran: o } = Cct.hesapla(b, { hiz_C_s: v, sabit: s }); return o.martenzit + o.kalinti; }; dogru(m(true) >= m(false) - 1e-6, `${v}`); }
});
for (const o of OLCUM) test(`Ortalama sertlik sapması ≤ ${o.sinir || 70} HV: ${o.ad}`, () => {
  let t = 0, enCok = 0, ic = 0;
  o.hiz.forEach((v, i) => {
    const b = Cct.bant(o.b, { hiz_C_s: v, sabit: !!o.sabit, ostenit_C: o.ostenit_C }), d = b.orta - o.HV[i];
    t += Math.abs(d); if (Math.abs(d) > Math.abs(enCok)) enCok = d;
    if (b.alt <= o.HV[i] && o.HV[i] <= b.ust) ic++;
  });
  const n = o.hiz.length; fark += t; nokta += n; icinde += ic;
  satir.push([o.ad, n, (t / n).toFixed(0), enCok.toFixed(0), `${ic}/${n}`]);
  yakin(t / n, 0, o.sinir || 70);
});
test('Bütün noktalarda ortalama sapma ≤ 40 HV; bandın içindeki noktalar ≥ %75', () => {
  satir.push(['Hepsi', nokta, (fark / nokta).toFixed(1), '', `${icinde}/${nokta}`]);
  yakin(nokta, 90, 0, 'nokta sayısı'); yakin(fark / nokta, 0, 40, 'sapma'); dogru(icinde / nokta >= 0.75, `${icinde}/${nokta}`);
});

/* ---------- 5. yüksek karbon: karbürlenmiş yüzey ---------- */
test('Martenzit sertliği yüksek karbonda doyar', () => {
  const m = (C) => Cct.fazSertligi({ C, Si: 0.25, Mn: 1.15, Cr: 0.95 }, 30).martenzit;
  dogru(m(1) < 900 && m(1) >= m(0.6), `${m(1)}`);
});
test('Kalıntı östenit yüzeyi yumuşatır: Ni\'li çelikte sertlik %1 C\'da %0,6\'dakinden düşük', () => {
  const b = { Si: 0.26, Mn: 0.59, Cr: 1.12, Ni: 3.18, Mo: 0.07 };
  dogru(kos({ C: 1, ...b }, 30).HV < kos({ C: 0.6, ...b }, 30).HV, 'düşmedi');
});
test('Yüksek karbonda yavaş soğuma uyarı verir', () => {
  const k = (v) => kos({ C: 0.8, Si: 0.25, Mn: 1.15, Cr: 0.95 }, v).uyarilar.map((u) => u.kod);
  dogru(k(1).includes('yuksek_karbon_yavas') && k(30).length === 0, `${k(1)} / ${k(30)}`);
});
// Zhang 2016 (WPI), Şekil 52, 56, 58: aynı parçada OES ile karbon, kesitte HV; su verilmiş, menevişsiz
const A8620 = { Si: 0.2355, Mn: 0.805, Cr: 0.56, Mo: 0.1535, Ni: 0.4525 }, A9310 = { Si: 0.259, Mn: 0.59, Cr: 1.12, Ni: 3.18, Mo: 0.073 };
const YUZEY = [
  ['8620', A8620, [[0.267, 541], [0.298, 571], [0.317, 581], [0.337, 600], [0.358, 632], [0.38, 653], [0.404, 657], [0.43, 668], [0.456, 665], [0.484, 687], [0.513, 694], [0.544, 722], [0.577, 732], [0.61, 740], [0.645, 763], [0.682, 742]]],
  ['9310', A9310, [[0.115, 425], [0.135, 427], [0.145, 451], [0.168, 464], [0.182, 471], [0.198, 489], [0.215, 506], [0.234, 523], [0.254, 531], [0.276, 557], [0.3, 577], [0.325, 583], [0.351, 631], [0.379, 628], [0.409, 630], [0.44, 645], [0.473, 652], [0.507, 655], [0.543, 661], [0.58, 637], [0.619, 632], [0.66, 588]]],
  ['1018 (yalnız yüzey)', { Si: 0.215, Mn: 0.745, Cr: 0.12, Ni: 0.081, Mo: 0.0225 }, [[0.69, 750], [0.75, 745], [0.797, 758]], 500],
];
const satir2 = []; let yN = 0, yT = 0, yIc = 0;
// 2026-12 kalibrasyonunda 8620 yüzeyi 30'dan 52 HV'ye geriledi: SAE bandı aynı bileşim ve hızda ~150 HV daha düşük, Zhang soğutma hızını yayımlamamış.
// Karşılığında bütün ölçümlerde sapma 83 → 36 HV. Ayrıntı: docs/cct-kalibrasyon.md
for (const [ad, a, n, v = 50] of YUZEY) test(`Karbon–sertlik ölçümleri, ortalama sapma ≤ 55 HV: ${ad}`, () => {
  let t = 0, mx = 0, ic = 0;
  for (const [C, HV] of n) {
    const b = Cct.bant({ C, ...a }, { hiz_C_s: v }), d = b.orta - HV;
    t += Math.abs(d); if (Math.abs(d) > Math.abs(mx)) mx = d; if (b.alt <= HV && HV <= b.ust) ic++;
  }
  yN += n.length; yT += t; yIc += ic;
  satir2.push([ad, n.length, (t / n.length).toFixed(0), mx.toFixed(0), `${ic}/${n.length}`]);
  yakin(t / n.length, 0, 55);
});
test('Yüzey ölçümlerinin en az %60\'ı bandın içinde', () => {
  satir2.push(['Hepsi', yN, (yT / yN).toFixed(1), '', `${yIc}/${yN}`]); dogru(yIc / yN >= 0.6, `${yIc}/${yN}`);
});
// Merkblatt 452, Resim 11 ve 12: 16MnCr5 çekirdek ve %1,0 C'a karbürlenmiş yüzey; hız = 300/(t500 − t800), grafikten
const MNCR = { Si: 0.25, Mn: 1.15, Cr: 0.95 };
const ZTU = [
  ['16MnCr5 çekirdek', 0.16, 25, [[545, 423], [96, 412], [15.7, 305], [6, 268], [3.7, 260], [1.67, 229], [1.17, 207], [0.69, 188], [0.52, 182], [0.25, 181], [0.15, 165]]],
  ['16MnCr5 yüzey, %1,0 C (hız ≥ 2 °C/s)', 1, 100, [[470, 770], [20, 735], [5.1, 720], [2.3, 705]]],
];
for (const [ad, C, sinir, n] of ZTU) test(`Ölçülmüş CCT diyagramındaki sertlikler, ortalama sapma ≤ ${sinir} HV: ${ad}`, () => {
  const d = n.map(([v, HV]) => kos({ C, ...MNCR }, v).HV - HV), t = d.reduce((x, y) => x + Math.abs(y), 0) / n.length;
  satir2.push([ad, n.length, t.toFixed(0), d.reduce((x, y) => Math.abs(y) > Math.abs(x) ? y : x).toFixed(0), '']); yakin(t, 0, sinir);
});

/* ---------- 6. baştan sona: karbürleme → su verme → 550 HV derinliği ---------- */
test('Profil: diziler aynı boyda, 550 HV derinliği içten dışa bulunur, yoksa null', () => {
  const p = Cct.profil(MNCR, { derinlik_mm: [0, 0.5, 1, 2], karbon: [0.8, 0.6, 0.35, 0.16], hiz_C_s: 60 });
  dogru(p.HV.length === 4 && p.HRC.length === 4 && p.oran.length === 4, 'boy'); dogru(Cct.sertlikDerinligi(p, 550) > 0.5 && Cct.sertlikDerinligi(p, 550) < 2, 'derinlik');
  dogru(Cct.sertlikDerinligi(p, 1500) === null, 'null');
  const hizli = Cct.profil(MNCR, { derinlik_mm: [0, 1], karbon: [0.3, 0.3], hiz_C_s: [200, 0.5] }); dogru(hizli.HV[0] > hizli.HV[1] + 100, 'derinliğe göre hız');
});
const Z = [{ T: 927, sure_saat: 10, Cp: 0.95 }, { T: 927, sure_saat: 4, Cp: 0.8 }, { T: 843, sure_saat: 3, Cp: 0.8 }];
const satir3 = [];
for (const [ad, bilesim, adimlar, olcum] of [
  ['Zhang, 8620', { C: 0.2, ...A8620 }, Z, 1.65], ['Zhang, 9310', { C: 0.11, ...A9310 }, Z, 1.34],
  ['Wang, 8620 (177 °C menevişli)', { C: 0.2, ...A8620 }, [{ T: 925, sure_saat: 3, Cp: 0.95 }, { T: 843, sure_saat: 1, Cp: 0.8 }], 0.84],
]) test(`550 HV derinliği ölçülenden en çok %25 sapar: ${ad}`, () => {
  const k = Karburleme.hesapla({ bilesim, adimlar }), { C, ...alas } = bilesim;
  const d = [20, 34, 60].map((hiz_C_s) => Cct.sertlikDerinligi(Cct.profil(alas, { ...k, hiz_C_s }), 550));
  satir3.push([ad, olcum, ...d.map((x) => x.toFixed(2)), `${((d[1] / olcum - 1) * 100).toFixed(0)} %`]);
  yakin(d[1] / olcum, 1, 0.25);
});
test('Ferrit payı: normalize C45 türü çelikte %20–42, hızla azalır, dengeyi aşmaz; ötektoidde ferrit yok', () => {
  const F = (C, h) => { const o = Cct.hesapla({ C, Mn: 0.65, Si: 0.25 }, { hiz_C_s: h }).oran; return o.ferrit / (o.ferrit + o.perlit); };
  dogru(F(0.46, 0.7) > 0.2 && F(0.46, 0.7) < 0.42, `C45: ${F(0.46, 0.7)}`);
  for (const C of [0.2, 0.35, 0.46, 0.6]) { let on = 1; for (const h of [0.01, 0.1, 0.5, 1, 3]) { const f = F(C, h); dogru(f <= on + 1e-6 && f <= (0.8 - C) / 0.78 + 0.03, `C ${C} hız ${h}: ${f}`); on = f; } }
  dogru(F(0.8, 0.5) < 0.02, 'ötektoid');
});
// Temperleme (soguma/temper.js). Ölçüm tablosu depoda dağıtılmaz (derlemenin lisansı belirtilmemiş); dosya yoksa yalnız o sınama atlanır
const temperYanit = await fetch('veri_cct/temperleme.csv');
const temper = temperYanit.status === 404 ? null : await temperYanit.text().then((s) => s.trim().split(/\r?\n/).slice(1).map((r) => { const q = r.split(','), n = q.slice(-11).map(Number); return { b: { C: n[2], Mn: n[3], Si: n[4], Ni: n[5], Cr: n[6], Mo: n[7], V: n[8] }, t: n[0] / 3600, T: n[1], H: n[10] }; }));
if (temper) test('Temper: 1.466 ölçümde ortalama sapma 2,5 HRC altında, yanlılık 0,5 altında', () => {
  dogru(temper.length === 1466, `${temper.length} satır`);
  const d = temper.map((o) => Temper.martenzit(o.b, o.T, o.t) - o.H), ort = d.reduce((s, v) => s + Math.abs(v), 0) / d.length, yan = d.reduce((s, v) => s + v, 0) / d.length;
  dogru(ort < 2.5 && Math.abs(yan) < 0.5, `ort ${ort.toFixed(2)} yan ${yan.toFixed(2)}`);
});
test('Temper: kapsamdaki bileşimlerde sertlik sıcaklıkla ve süreyle artmaz, 0–68 HRC içinde', () => {
  for (const C of [0.25, 0.4, 0.6, 0.8, 1, 1.15]) for (const a of [{}, { Mn: 0.8, Cr: 1, Mo: 0.2 }, { Ni: 1.8, Cr: 0.8, Mo: 0.25, Mn: 0.7 }, { Si: 1.6, Mn: 0.8 }, { Cr: 1.5, Mn: 0.3 }, { Cr: 1, V: 0.15, Mn: 0.7 }]) for (const s of [0.5, 2, 10]) {
    let on = Infinity;
    for (let T = 150; T <= 680; T += 10) { const h = Temper.martenzit({ C, ...a }, T, s); dogru(h <= on + 1e-9 && h > 0 && h <= 66, `C ${C} ${JSON.stringify(a)} T ${T} t ${s}: ${h}`); on = h; }
    dogru(Temper.martenzit({ C, ...a }, 550, s * 2) <= Temper.martenzit({ C, ...a }, 550, s) + 0.3, `süre C ${C} ${JSON.stringify(a)}`);
  }
});
test('Temper: bağımsız 4340 ölçümü (Zenodo 23215479) ortalama 4 HRC içinde, sıra korunur', () => {
  const b = { C: 0.4, Mn: 0.7, Si: 0.25, Ni: 1.8, Cr: 0.8, Mo: 0.25 }, o = [[300, 1, 479], [300, 4.9, 467.8], [300, 24, 462.6], [330, 1, 446.4], [330, 4.9, 442.8], [330, 24, 433.4], [360, 1, 437.2], [360, 4.9, 431], [360, 24, 426.2]];
  yakin(o.reduce((s, [T, t, hv]) => s + Math.abs(Temper.martenzit(b, T, t) - Temper.HRCye(hv)), 0) / o.length, 0, 4);
});
test('Temper: su verilmiş sertlik aşılmaz, martenzitsiz yapı değişmez, kapsam dışı element adıyla bildirilir', () => {
  const b = { C: 0.4, Mn: 0.8, Cr: 1, Mo: 0.2 };
  dogru(Temper.martenzit(b, 160, 2, 40) === 40, 'tavan');
  yakin(Temper.karisim(b, { oran: { martenzit: 0, kalinti: 0 }, HV: 220 }, 650, 300, 2), 220, 1e-6);
  dogru(Temper.kapsamDisi({ C: 0.15 }) === 'C' && Temper.kapsamDisi({ C: 1, Cr: 12 }) === 'Cr' && Temper.kapsamDisi(b) === null, 'kapsam');
});
const tablo = (bas, r) => `<table><tr>${bas.map((h) => `<th>${h}</th>`).join('')}</tr>${r.map((x) => `<tr>${x.map((h) => `<td>${h}</td>`).join('')}</tr>`).join('')}</table>`;
document.getElementById('tablolar').innerHTML = `<h2>Ölçülen ve hesaplanan sertlik (HV)</h2><table><tr><th>Çelik</th><th>Nokta</th><th>Ort. sapma</th><th>En çok</th><th>Bant içinde</th></tr>${satir.map((r) => `<tr>${r.map((h) => `<td>${h}</td>`).join('')}</tr>`).join('')}</table>`
  + '<h2>Karbürlenmiş yüzey (HV)</h2>' + tablo(['Ölçüm', 'Nokta', 'Ort. sapma', 'En çok', 'Bant içinde'], satir2)
  + '<h2>550 HV derinliği, mm</h2>' + tablo(['Deney', 'Ölçülen', '20 °C/s', '34 °C/s', '60 °C/s', 'Sapma (34)'], satir3);

const kalan = sonuclar.filter((s) => s[1]).length;
document.getElementById('liste').innerHTML = sonuclar.map(([a, h]) => `<li${h ? ' class="kaldi"' : ''}>${h ? 'KALDI' : 'geçti'}: ${a}${h ? ` (${h})` : ''}</li>`).join('\n');
document.getElementById('ozet').textContent = `SONUC: ${sonuclar.length - kalan} geçti, ${kalan} kaldı${temper ? '' : ', 1 atlandı (temperleme.csv yok)'} (${((performance.now() - bas) / 1000).toFixed(1)} s)`;
