/* web/yuzey/isitma.js testleri. hesap/test_isitma.html içinden çalışır.
   Ölçümler, kaynaklar ve önceden yazılmış kabul sınırları:
   docs/superpowers/specs/2026-12-22-induksiyon-alev-hesabi-design.md */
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
const oku = (s, dizi, x) => {
  const d = s.derinlik_mm, i = Math.max(1, d.findIndex((v) => v >= x));
  return dizi[i - 1] + (dizi[i] - dizi[i - 1]) * (x - d[i - 1]) / (d[i] - d[i - 1]);
};
const tablo = (baslik, sutun, satir) => {
  document.getElementById('tablolar').innerHTML += `<h2>${baslik}</h2><table><tr>${sutun.map((s) => `<th>${s}</th>`).join('')}</tr>`
    + satir.map((r) => `<tr>${r.map((h) => `<td>${h}</td>`).join('')}</tr>`).join('') + '</table>';
};

/* Testin kendi analitik çözümleri: sabit özellikli yarı sonsuz cisim (SI birimleri) */
function erfcx(z) {   // Numerical Recipes yaklaşımı; z < 0 için simetri
  if (z < 0) return 2 * Math.exp(z * z) - erfcx(-z);
  const t = 1 / (1 + 0.5 * z);
  return t * Math.exp(-1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806
    + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
}
const erfc = (z) => erfcx(z) * Math.exp(-z * z);
const K = 30, CP = 650, RO = 7850, ALFA = K / (CP * RO), SABIT = { k: () => K, cp: () => CP };
const akiCozumu = (q, x, t) => 2 * q * Math.sqrt(ALFA * t / Math.PI) / K * Math.exp(-x * x / (4 * ALFA * t))
  - q * x / K * erfc(x / (2 * Math.sqrt(ALFA * t)));
// güç exp(-mx) ile azalıyorsa; exp(m²αt)·exp(±mx)·erfc(m√αt ± u) = exp(-u²)·erfcx(m√αt ± u)
const icKaynakCozumu = (q, m, x, t) => {
  const s = Math.sqrt(ALFA * t), u = x / (2 * s);
  return akiCozumu(q, x, t) - q / (K * m) * Math.exp(-m * x)
    + q / (2 * K * m) * Math.exp(-u * u) * (erfcx(m * s - u) + erfcx(m * s + u));
};
const ALEV = { tip: 'alev' }, IND = (f) => ({ tip: 'induksiyon', frekans_kHz: f });

/* ---------- 1. bağıntılar ---------- */
test('Isı iletkenliği ve özgül ısı EN 1993-1-2 değerlerini verir', () => {
  yakin(Isitma.isiIletkenligi(20), 53.334, 1e-3); yakin(Isitma.isiIletkenligi(500), 37.35, 1e-3);
  yakin(Isitma.isiIletkenligi(1000), 27.3, 1e-9);
  yakin(Isitma.ozgulIsi(20), 439.80, 0.01); yakin(Isitma.ozgulIsi(700), 1008.16, 0.01);
  yakin(Isitma.ozgulIsi(735), 5000, 1); yakin(Isitma.ozgulIsi(800), 803.26, 0.01); yakin(Isitma.ozgulIsi(1000), 650, 1e-9);
});
test('Sıcak çelikte nüfuz derinliği yayımlanmış tabloyla %5 içinde', () => {
  for (const [f, d] of [[10, 5], [20, 3.5], [50, 2.2], [100, 1.6], [200, 1.1]]) yakin(Isitma.nufuzDerinligi(f, 1000, 1e5) / d, 1, 0.05, `${f} kHz`);
});
test('Soğuk çelik manyetik: nüfuz sığ; alan artınca derinleşir', () => {
  const d = (H) => Isitma.nufuzDerinligi(100, 20, H);
  dogru(d(1e5) < Isitma.nufuzDerinligi(100, 1000, 1e5) / 4, 'soğukta sığ değil');
  dogru(d(2e5) > d(5e4), 'doyma etkisi yok');
  yakin(Isitma.bagilGecirgenlik(20, 1e6), 1 + 1.32 / (4e-7 * Math.PI * 1e6), 0.02, 'doymuş çelik');
  yakin(Isitma.bagilGecirgenlik(900, 1e5), 1, 1e-9);
});
test('A1 ve A3 site verisinden okunur', () => {
  const a = Isitma.donusumSicakliklari(AILE['Mn0.75_Si0.25_Cr1.05_Mo0.225'], 0.42);
  yakin(a.A1, 730, 5); yakin(a.A3, 775, 5);
  dogru(Isitma.donusumSicakliklari(AILE['Mn0.75_Si0.25'], 9) === null, 'tablo dışı karbonda null değil');
});

/* ---------- 2. analitik çözümler ---------- */
test('Alev: sabit yüzey akısı analitik çözümü verir', () => {
  const s = Isitma.hesapla({ kaynak: ALEV, adimlar: [{ sure_s: 4, guc_kW_cm2: 0.8 }], ozellik: SABIT });
  dogru(akiCozumu(8e6, 0, 4) > 900, 'deney yeterince sıcak değil');
  for (const x of [0, 0.5, 1, 2, 4, 8]) yakin(oku(s, s.T_son, x), 20 + akiCozumu(8e6, x / 1000, 4), 2, `${x} mm`);
});
test('İndüksiyon: üstel iç ısı kaynağı analitik çözümü verir', () => {
  const s = Isitma.hesapla({ kaynak: IND(100), adimlar: [{ sure_s: 0.5, guc_kW_cm2: 2.5 }], ozellik: { ...SABIT, nufuz_mm: () => 1.6 } });
  dogru(icKaynakCozumu(2.5e7, 1250, 0, 0.5) > 800, 'deney yeterince sıcak değil');
  for (const x of [0, 0.5, 1, 2, 4]) yakin(oku(s, s.T_son, x), 20 + icKaynakCozumu(2.5e7, 1250, x / 1000, 0.5), 2, `${x} mm`);
});
test('Soğutma: sabit h ile yüzey sıcaklığı analitik çözümü verir', () => {
  const s = Isitma.hesapla({ kaynak: ALEV, ilkT: 900, adimlar: [{ sure_s: 1, h_W_m2K: 15000, ortamT: 20 }], ozellik: SABIT });
  yakin(s.T_son[0], 20 + 880 * erfcx(15000 * Math.sqrt(ALFA) / K), 2);
});
test('Silindir ve levhada yüzey–ortalama farkı qR/4k ve qL/3k', () => {
  for (const [geometri, bolen, L, oran] of [[{ tip: 'silindir', cap_mm: 20 }, 4, 0.01, 2], [{ tip: 'levha', kalinlik_mm: 20 }, 3, 0.01, 1]]) {
    const q = 5e5, t = 40, s = Isitma.hesapla({ geometri, kaynak: ALEV, adimlar: [{ sure_s: t, guc_kW_cm2: q / 1e7 }], ozellik: SABIT });
    const ort = 20 + oran * q * t / (RO * CP * L);
    yakin((s.T_son[0] - ort) / (q * L / (bolen * K)), 1, 0.01, geometri.tip);
  }
});

/* ---------- 3. korunum, ağ, hedef sıcaklık ---------- */
test('Enerji dengesi gerçek özelliklerle %0,1 içinde (dönüşüm tepesi dahil)', () => {
  for (const g of [{ geometri: { tip: 'silindir', cap_mm: 20 }, kaynak: IND(31), adimlar: [{ sure_s: 8, guc_kW_cm2: 0.25 }] },
    { kaynak: IND(255), adimlar: [{ sure_s: 0.3, guc_kW_cm2: 2 }] }, { kaynak: ALEV, adimlar: [{ sure_s: 10, guc_kW_cm2: 0.4 }] }]) {
    const s = Isitma.hesapla(g);
    dogru(s.T_son[0] > 760, `yalnız ${s.T_son[0]} °C`);
    yakin(s.depolanan_J_cm2 / s.emilen_J_cm2, 1, 1e-3, g.kaynak.tip);
  }
});
test('Ağ ve zaman adımı iki kat sıklaşınca sonuç değişmez', () => {
  const g = { geometri: { tip: 'silindir', cap_mm: 20 }, kaynak: IND(31), adimlar: [{ sure_s: 8, guc_kW_cm2: 0.25 }] };
  const a = Isitma.hesapla(g), b = Isitma.hesapla({ ...g, dugum: 400, zamanAdimi: 600 });
  yakin(a.T_son[0], b.T_son[0], 3, 'yüzey °C');
  yakin(Isitma.sicaklikDerinligi(a, 760), Isitma.sicaklikDerinligi(b, 760), 0.05, 'derinlik mm');
});
test('Hedef yüzey sıcaklığı sabit güçle istenirse gereken güç bulunur', () => {
  const kaynak = { ...IND(255), surus: 'guc' }, s = Isitma.hesapla({ kaynak, adimlar: [{ sure_s: 0.3, hedefT: 1084 }] });
  yakin(s.T_son[0], 1084, 0.5);
  const t = Isitma.hesapla({ kaynak, adimlar: [{ sure_s: 0.3, guc_kW_cm2: s.adimlar[0].guc_kW_cm2 }] });
  yakin(t.T_son[0], s.T_son[0], 1e-6);
});
test('Varsayılan sürüş sabit akım: Curie üstünde güç ρH²/δ değerine düşer ve sabit kalır', () => {
  const s = Isitma.hesapla({ kaynak: IND(100), adimlar: [{ sure_s: 1, hedefT: 1000 }] }), { T, guc_kW_cm2: g } = s.yuzey;
  yakin(s.T_son[0], 1000, 0.5);
  const H = s.adimlar[0].alan_kA_m * 1000, sicak = Isitma.ozdirenc(1000) * H * H / (Isitma.nufuzDerinligi(100, 1000, H) / 1000) / 1e7;
  yakin(g.at(-1) / sicak, 1, 1e-6, 'son güç');
  const i = T.findIndex((x) => x > 800);
  yakin(g[i + 1] / sicak, 1, 1e-6, 'Curie üstü');
  dogru(Math.max(...g) > 1.5 * sicak, `soğukken en çok ${Math.max(...g)}, sıcakken ${sicak}`);
});
test('Sabit akımda enerji korunur; bildirilen güç ortalama güçtür', () => {
  const s = Isitma.hesapla({ geometri: { tip: 'silindir', cap_mm: 25 }, kaynak: IND(12), adimlar: [{ sure_s: 0.45, hedefT: 1050 }] });
  yakin(s.depolanan_J_cm2 / s.emilen_J_cm2, 1, 1e-3);
  yakin(s.adimlar[0].guc_kW_cm2 * 1000 * 0.45 / s.emilen_J_cm2, 1, 1e-6);
});
test('Aynı süre ve son sıcaklıkta sabit akım, sabit güçten derine işler', () => {
  const d = (surus) => Isitma.sicaklikDerinligi(Isitma.hesapla({ kaynak: { ...IND(100), surus }, adimlar: [{ sure_s: 1, hedefT: 950 }] }), 770);
  dogru(d('akim') > d('guc'), `${d('akim')} / ${d('guc')}`);
  yakin(d(undefined), d('akim'), 0, 'varsayılan');
});
test('Su verirken: en yüksek sıcaklık korunur, 800–500 °C süresi verilir', () => {
  const g = { kaynak: IND(255), adimlar: [{ sure_s: 0.3, hedefT: 1084 }] }, a = Isitma.hesapla(g);
  const b = Isitma.hesapla({ ...g, adimlar: [...g.adimlar, { sure_s: 3, h_W_m2K: 15000, ortamT: 20 }] });
  yakin(b.T_enYuksek[0], 1084, 0.5);
  dogru(b.T_son[0] < 200, `yüzey soğumadı: ${b.T_son[0]}`);
  dogru(b.t85_s[0] > 0 && b.t85_s[0] < 3, `t85 ${b.t85_s[0]}`);
  dogru(a.t85_s[0] === null, 'soğumadan t85 verildi');
});
test('Güç kesilince ısı içeri yürür, östenit başlangıcı derinleşir', () => {
  const g = { geometri: { tip: 'silindir', cap_mm: 20 }, kaynak: IND(31), adimlar: [{ sure_s: 8, hedefT: 785 }] };
  const d = (adimlar) => Isitma.sicaklikDerinligi(Isitma.hesapla({ ...g, adimlar }), 730);
  dogru(d([...g.adimlar, { sure_s: 1, guc_kW_cm2: 0 }]) > d(g.adimlar) + 0.05, 'derinleşmedi');
});
test('Yavaş ve az güçlü alev, hızlı indüksiyondan daha derine işler', () => {
  const d = (kaynak, sure_s) => Isitma.sicaklikDerinligi(Isitma.hesapla({ kaynak, adimlar: [{ sure_s, hedefT: 950 }] }), 770);
  dogru(d(ALEV, 10) > d(IND(255), 0.3), 'sıra ters');
});

/* ---------- 4. derinlik, bant, uyarılar ---------- */
test('sicaklikDerinligi doğrusal aradeğer verir; hiç ulaşılmazsa 0, hepsi aşarsa tamamı', () => {
  const s = { derinlik_mm: [0, 1, 2, 3], T_enYuksek: [1000, 800, 600, 400] };
  yakin(Isitma.sicaklikDerinligi(s, 700), 1.5, 1e-9);
  yakin(Isitma.sicaklikDerinligi(s, 1100), 0, 0); yakin(Isitma.sicaklikDerinligi(s, 300), 3, 0);
});
test('Bant sırası: hızlı ≤ denge ≤ başlangıç', () => {
  const s = Isitma.hesapla({ kaynak: IND(100), adimlar: [{ sure_s: 1, hedefT: 950 }] });
  const b = Isitma.sertlesmeBandi(s, { A1: 730, A3: 775 });
  dogru(0 < b.hizli && b.hizli < b.denge && b.denge < b.baslangic, JSON.stringify(b));
});
test('Uyarılar doğru koşulda çıkar', () => {
  const d = { A1: 730, A3: 775 }, k = (T, ek = {}) => kodlar(Isitma.hesapla({ kaynak: IND(100), adimlar: [{ sure_s: 1, hedefT: T }], donusum: d, solidus: 1430, ...ek }));
  dogru(k(700).includes('ostenit_yok'), 'ostenit_yok');
  dogru(k(850).includes('yuzey_sinirda') && !k(850).includes('ostenit_yok'), 'yuzey_sinirda');
  dogru(!k(1000).includes('yuzey_sinirda') && !k(1000).includes('asiri_isinma'), 'gereksiz uyarı');
  dogru(k(1350).includes('asiri_isinma') && k(1350).includes('ozellik_disi'), 'asiri_isinma');
  dogru(k(1000, { geometri: { tip: 'silindir', cap_mm: 4 } }).includes('ince_parca'), 'ince_parca');
  dogru(kodlar(Isitma.hesapla({ kaynak: ALEV, adimlar: [{ sure_s: 5, hedefT: 950 }] })).includes('alev_olculmedi'), 'alev_olculmedi');
  const hiz = (sure_s) => kodlar(Isitma.hesapla({ kaynak: IND(255), adimlar: [{ sure_s, hedefT: 1050 }], donusum: d }));
  dogru(hiz(0.075).includes('cok_hizli'), 'cok_hizli'); dogru(!hiz(0.4).includes('cok_hizli'), 'gereksiz cok_hizli');
  for (const u of Object.values(Isitma.UYARILAR)) dogru(u.tr && u.en, 'çeviri eksik');
});
test('Geçersiz girdi RangeError verir', () => {
  const g = (o) => () => Isitma.hesapla({ kaynak: ALEV, adimlar: [{ sure_s: 1, guc_kW_cm2: 1 }], ...o });
  hataVerir(g({ adimlar: [] }), 'boş adım'); hataVerir(g({ kaynak: { tip: 'lazer' } }), 'kaynak');
  hataVerir(g({ kaynak: IND(0) }), 'frekans'); hataVerir(g({ kaynak: { ...IND(100), surus: 'x' } }), 'sürüş'); hataVerir(g({ adimlar: [{ sure_s: 0, guc_kW_cm2: 1 }] }), 'süre');
  hataVerir(g({ adimlar: [{ sure_s: 1 }] }), 'güçsüz adım'); hataVerir(g({ adimlar: [{ sure_s: 1, guc_kW_cm2: -1 }] }), 'eksi güç');
  hataVerir(g({ adimlar: [{ sure_s: 1, hedefT: 10 }] }), 'hedef başlangıçtan soğuk');
  hataVerir(g({ adimlar: [{ sure_s: 10, guc_kW_cm2: 50 }] }), 'erime üstü');
  hataVerir(g({ geometri: { tip: 'silindir', cap_mm: 0 } }), 'çap');
});

/* ---------- 5. ölçümler ---------- */
// S1–S6: Schwenk 2012, Tablo 3-3 ve 6-1 (etkin süre), Şekil 6-3, 6-4, 8-1 (550 HV ölçütü)
const S = (no, f, sure_s, hedefT, olculen) => ({ ad: `S${no}: 42CrMo4 Ø25, ${f} kHz, ${sure_s} s`, aile: 'Mn0.75_Si0.25_Cr1.05_Mo0.225', C: 0.425, olculen, g: { geometri: { tip: 'silindir', cap_mm: 25 }, kaynak: IND(f), adimlar: [{ sure_s, hedefT }] } });
const OLCUM = [
  S(1, 12, 0.932, 1020, 2.56), S(2, 12, 0.45, 1050, 2.27), S(3, 12, 0.351, 955, 1.54),
  S(4, 325, 0.941, 920, 0.94), S(5, 325, 0.481, 1075, 0.99), S(6, 325, 0.381, 1272, 1.33),
  { ad: 'A: 4140, 255 kHz, 0,075 s', aile: 'Mn0.75_Si0.25_Cr1.05_Mo0.225', C: 0.44, olculen: 0.39, g: { geometri: { tip: 'silindir', cap_mm: 50 }, kaynak: IND(255), adimlar: [{ sure_s: 0.075, hedefT: 1032 }] } },
  { ad: 'B: 4140, 255 kHz, 0,3 s', aile: 'Mn0.75_Si0.25_Cr1.05_Mo0.225', C: 0.44, olculen: 0.82, g: { geometri: { tip: 'silindir', cap_mm: 50 }, kaynak: IND(255), adimlar: [{ sure_s: 0.3, hedefT: 1084 }] } },
  { ad: 'C: 42CrMo4 Ø20, 31 kHz, 8 s', aile: 'Mn0.75_Si0.25_Cr1.05_Mo0.225', C: 0.42, olculen: 3.3, g: { geometri: { tip: 'silindir', cap_mm: 20 }, ilkT: 96, kaynak: IND(31), adimlar: [{ sure_s: 4, hedefT: 678 }, { sure_s: 4, hedefT: 785 }] } },
  { ad: 'D: 1045 Ø10, 242 kHz, 2 s', aile: 'Mn0.75_Si0.25', C: 0.45, olculen: 0.8, g: { geometri: { tip: 'silindir', cap_mm: 10 }, kaynak: IND(242), adimlar: [{ sure_s: 2, hedefT: 798 }] } },
];
/* Sınır ±%16,3: Schwenk'in ayrıntılı bilgisayar modelinin aynı deneylerdeki en büyük sapması.
   Bunu aşanlar ve kullanıcının görmesi gereken uyarı: */
const SINIR = 0.163;
const BILINEN_ASIM = { A: { tur: ['denge'], uyari: 'cok_hizli' }, C: { tur: ['bant', 'denge'], uyari: 'yuzey_sinirda' } };
/* Ölçümün bandın üst ucunu az aştığı deneyler (%2–6). Uyarı çıkmaz; bunu DERINLIK_PAYI karşılamalı (aşağıdaki test) */
const BANT_USTU = ['S1', 'S2', 'S6'];
const satirlar = [];
const coz = (o) => {   // her deney bir kez hesaplanır
  if (!o.s) { o.donusum = Isitma.donusumSicakliklari(AILE[o.aile], o.C); o.s = Isitma.hesapla({ ...o.g, donusum: o.donusum }); }
  return o;
};
const olcumTesti = (o, tur, ad, f) => {
  const asim = BILINEN_ASIM[o.ad[0]], bilinen = asim?.tur.includes(tur);
  test(`${ad}: ${o.ad}${bilinen ? ' [bilinen aşım, uyarı veriliyor]' : ''}`, () => {
    if (!bilinen) return f();
    let asti = false;
    try { f(); } catch { asti = true; }
    dogru(asti, 'artık sınırın içinde: BILINEN_ASIM listesini güncelle');
    dogru(kodlar(coz(o).s).includes(asim.uyari), 'uyarı yok');
  });
};
for (const o of OLCUM) {
  let b;
  const hazirla = () => {
    if (b) return b;
    const { s, donusum } = coz(o);
    b = Isitma.sertlesmeBandi(s, donusum);
    satirlar.push([o.ad, s.adimlar.map((a) => a.guc_kW_cm2.toFixed(2)).join(' / '), o.olculen, b.hizli.toFixed(2), b.denge.toFixed(2), b.baslangic.toFixed(2), `${((b.denge / o.olculen - 1) * 100).toFixed(0)} %`]);
    return b;
  };
  olcumTesti(o, 'bant', BANT_USTU.includes(o.ad.slice(0, 2)) ? 'Ölçüm bandın az üstünde' : 'Ölçüm bandın içinde', () => { hazirla(); const ust = BANT_USTU.includes(o.ad.slice(0, 2));
    dogru(b.hizli <= o.olculen && (o.olculen <= b.baslangic) !== ust, `${o.olculen} mm, bant ${b.hizli.toFixed(2)}–${b.baslangic.toFixed(2)}, BANT_USTU: ${ust}`); });
  olcumTesti(o, 'denge', 'Denge derinliği ölçümün ±%16,3\'ünde', () => { hazirla(); yakin(b.denge / o.olculen, 1, SINIR); });
}
test('Uyarı çıkmayan bütün ölçümler denge ± DERINLIK_PAYI içinde', () => {
  let n = 0;
  for (const o of OLCUM) {
    const { s, donusum } = coz(o);
    if (kodlar(s).some((k) => k === 'yuzey_sinirda' || k === 'cok_hizli')) continue;
    const d = Isitma.sertlesmeBandi(s, donusum).denge;
    n++; dogru(Math.abs(o.olculen - d) <= Isitma.DERINLIK_PAYI * d, `${o.ad}: ${d.toFixed(2)}`);
  }
  yakin(n, 7, 0, 'uyarısız ölçüm sayısı');
});
tablo('Ölçülen ve hesaplanan sertleşme derinliği (mm)', ['Deney', 'Güç kW/cm²', 'Ölçülen', 'hizli', 'denge', 'baslangic', 'denge sapması'], satirlar);

test('Ölçülen yüzey sıcaklığı geçmişi (C) sabit güçle 25 °C içinde izlenir', () => {   // sabit akımda 3. saniyede 34 °C düşük kalır
  const { g } = OLCUM.find((o) => o.ad[0] === 'C'), { yuzey } = Isitma.hesapla({ ...g, kaynak: { ...g.kaynak, surus: 'guc' } });
  // Areitioaurtena 2020, Şekil 6'dan okunan ara noktalar; yalnız 4. s ve son değer girdi olarak verildi
  for (const [t, T] of [[2, 440], [3, 585], [6, 740]]) yakin(yuzey.T[yuzey.t_s.findIndex((x) => x >= t)], T, 25, `${t}. s`);
});

test('Isı geçiş katsayısı sıcaklık tablosu olabilir: sabit tablo sabit sayıyla aynı, tablo dışı uç değer', () => {
  const kos = (h) => Isitma.hesapla({ kaynak: ALEV, ilkT: 850, geometri: { tip: 'silindir', cap_mm: 20 }, adimlar: [{ sure_s: 60, h_W_m2K: h, ortamT: 30 }] });
  const a = kos(2000), b = kos([[100, 2000], [700, 2000]]), c = kos([[100, 2000], [600, 2000], [700, 200]]);
  yakin(b.t85_s[0], a.t85_s[0], 1e-9); dogru(c.t85_s[0] > a.t85_s[0] * 1.2, `${c.t85_s[0]} ${a.t85_s[0]}`);
});
test('Bozuk ısı geçiş tablosu reddedilir', () => {
  for (const h of [[], [[500, 100], [400, 100]], [[100, -1]], [[100]]]) hataVerir(() => Isitma.hesapla({ kaynak: ALEV, ilkT: 850, adimlar: [{ sure_s: 1, h_W_m2K: h, ortamT: 30 }] }), JSON.stringify(h));
});

const kalan = sonuclar.filter((s) => s[1]).length;
document.getElementById('liste').innerHTML = sonuclar.map(([a, h]) => `<li${h ? ' class="kaldi"' : ''}>${h ? 'KALDI' : 'geçti'}: ${a}${h ? ` (${h})` : ''}</li>`).join('\n');
document.getElementById('ozet').textContent = `SONUC: ${sonuclar.length - kalan} geçti, ${kalan} kaldı (${((performance.now() - bas) / 1000).toFixed(1)} s)`;
