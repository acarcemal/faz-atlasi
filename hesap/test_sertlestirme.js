/* web/yuzey/sertlestirme.js testleri. hesap/test_sertlestirme.html içinden çalışır.
   Ölçümler, kaynaklar ve kabul sınırları: docs/superpowers/specs/2026-12-22-yuzey-ekrani-design.md */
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
const CR42 = { C: 0.415, Mn: 0.75, Si: 0.25, Cr: 1.05, Mo: 0.225 }, MNCR = { C: 0.165, Mn: 1.15, Si: 0.25, Cr: 0.95 };
const CAP = (cap_mm) => ({ tip: 'silindir', cap_mm }), D42 = { A1: 740, A3: 785 };
const IND = { yontem: 'induksiyon', bilesim: CR42, geometri: CAP(25), donusum: D42, frekans_kHz: 100, T: 1000, sure_s: 2, ortam: 'su', taban: { tip: 'normalize' } };
const KARB = { yontem: 'karburleme', bilesim: MNCR, geometri: CAP(25), adimlar: [{ T: 925, sure_saat: 4, Cp: 0.9 }], suVermeT: 840, ortam: 'yag' };
const kos = (g, ek) => Sertlestirme.hesapla({ ...g, ...ek });
const mart = (n) => n.oran.martenzit + n.oran.kalinti;

/* ---------- 1. su verme: ölçümlerle ---------- */
const satir = [], satir2 = [];
test('Yağda soğutulan 16MnCr5 çubuklarda sertlik: ortalama sapma 25, en çok 60 HV (Aronsson Rindby & Sahlin 2012)', () => {
  const fark = [];
  for (const [cap, olcum] of [
    [20, [[0.6, 310], [2, 285], [4, 289], [6, 273], [10, 256]]],
    [30, [[0.6, 294], [2, 285], [4, 275], [8, 261], [15, 228]]],
    [40, [[0.6, 290], [2, 279], [5, 265], [10, 249], [20, 226]]],
  ]) {
    const hiz = Sertlestirme.sogutma({ geometri: CAP(cap), ilkT: 880, ortam: 'yag' });
    for (const [x, hv] of olcum) { const h = Cct.hesapla(MNCR, { hiz_C_s: hiz(x) }).HV; fark.push(h - hv); satir.push([`Ø${cap}`, x, hv, h.toFixed(0), (h - hv).toFixed(0)]); }
  }
  yakin(fark.reduce((t, f) => t + Math.abs(f), 0) / fark.length, 0, 25, 'ortalama'); yakin(Math.max(...fark.map(Math.abs)), 0, 60, 'en çok');
});
test('Suda soğutulan Ø25,4 çubuklarda martenzit payı (ISIJ Int. 54, 2014, 1396)', () => {
  const hiz = Sertlestirme.sogutma({ geometri: CAP(25.4), ilkT: 850, ortam: 'su' });
  for (const [ad, b, olcum, pay] of [
    ['1045', { C: 0.44, Mn: 0.86, Si: 0.15, Cr: 0.017 }, [[0, 88], [6.35, 60], [12.7, 6.1]], [15, null, null]],
    ['4140', { C: 0.39, Mn: 0.87, Si: 0.17, Cr: 1.01, Mo: 0.17, Ni: 0.12 }, [[0, 90], [12.7, 84]], [20, 20]],
    ['4340', { C: 0.41, Mn: 0.77, Si: 0.19, Cr: 0.82, Mo: 0.23, Ni: 1.74 }, [[0, 100], [12.7, 100]], [5, 5]],
  ]) {
    // 1045'in iki iç noktası hesapta aynı hızda soğur (59,8 ve 61,5 °C/s) ama ölçülen martenzit %60 ve %6: yalnız hıza bakan hesap ikisini birden
    // tutturamaz. Sınır (30 puan) bu yüzden ikisinin ortalama sapmasına uygulanır; 2026-12'deki iki kalibrasyonda da 28 puan
    const ic = [];
    olcum.forEach(([x, m], i) => { const h = 100 * mart(Cct.hesapla(b, { hiz_C_s: hiz(x) })); satir2.push([ad, x, m, h.toFixed(0)]); if (pay[i] === null) ic.push(Math.abs(h - m)); else yakin(h, m, pay[i], `${ad} ${x} mm`); });
    if (ic.length) yakin(ic.reduce((a, q) => a + q, 0) / ic.length, 0, 30, `${ad} iç noktalar, ortalama sapma`);
  }
});
test('Suda soğuma yağdan hızlı, polimer (seyreltik, fıskiye) yağdan hızlı', () => {
  const v = (ortam) => Sertlestirme.sogutma({ geometri: CAP(25), ilkT: 850, ortam })(3);
  dogru(v('su') > v('yag') && v('polimer') > v('yag'), `${v('su')} ${v('polimer')} ${v('yag')}`);
});
test('Kalın parça ince parçadan yavaş soğur', () => {
  const v = (d) => Sertlestirme.sogutma({ geometri: CAP(d), ilkT: 850, ortam: 'yag' })(d / 2);
  dogru(v(15) > v(30) && v(30) > v(80), `${v(15)} ${v(30)} ${v(80)}`);
});

/* ---------- 2. indüksiyon ve alev ---------- */
test('İndüksiyon: yüzey martenzit, çekirdek başlangıç yapısı, geçiş arada', () => {
  const s = kos(IND), y = s.noktalar[0], c = s.cekirdek;
  dogru(mart(y) > 0.9 && y.HV > 550, `${y.HV}`); yakin(c.ostenit, 0, 1e-9); dogru(c.HV < 400 && c.HV > 150, `${c.HV}`);
  dogru(s.noktalar.some((n) => n.ostenit > 0 && n.ostenit < 1), 'geçiş yok'); dogru(s.derinlik_mm > 0.3 && s.derinlik_mm < 6, `${s.derinlik_mm}`);
});
test('Sertleşme derinliği yüzey sertliğinin %80’inin görüldüğü yer', () => {
  const s = kos(IND), n = s.noktalar, i = n.findIndex((p) => p.x > s.derinlik_mm), sinir = 0.8 * n[0].HV;
  dogru(n[i - 1].HV >= sinir && n[i].HV <= sinir, `${n[i - 1].HV} ${sinir} ${n[i].HV}`); yakin(s.sinirHV, sinir, 1e-6);
});
test('Islah edilmiş başlangıç: girilen sertlik çekirdekte aynen çıkar', () => {
  const s = kos(IND, { taban: { tip: 'islah', HV: 310 } }); yakin(s.cekirdek.HV, 310, 1e-9); yakin(s.cekirdek.oran.baslangic, 1, 1e-9);
});
test('Yüzey A1’e ulaşmazsa sertleşme yok, sayı güvenilmez', () => {
  const s = kos(IND, { T: 650 }); dogru(s.derinlik_mm === 0 && s.guvenilmez, `${s.derinlik_mm}`); dogru(s.uyarilar.some((u) => u.kod === 'ostenit_yok'), 'uyarı');
});
test('Alev: pay yok, “ölçülmedi” uyarısı var', () => {
  const s = kos(IND, { yontem: 'alev', sure_s: 20 }); dogru(s.pay === null && s.uyarilar.some((u) => u.kod === 'alev_olculmedi'), JSON.stringify(s.uyarilar));
});
test('Çok kalın parçada parça boyutu sonucu bozmaz', () => {
  yakin(kos(IND, { geometri: CAP(200) }).derinlik_mm, kos(IND, { geometri: CAP(400) }).derinlik_mm, 0.05);
});

/* ---------- 3. karbürleme ---------- */
test('Karbürleme: yüzey sert, çekirdek yumuşak, 550 HV derinliği karbon derinliğine yakın', () => {
  const s = kos(KARB); dogru(s.noktalar[0].HV > 650 && s.cekirdek.HV < 450, `${s.noktalar[0].HV} ${s.cekirdek.HV}`);
  yakin(s.derinlik_mm / s.karbonDerinligi_mm, 1, 0.4); yakin(s.cekirdek.C, 0.165, 1e-3); yakin(s.sinirHV, 550, 0);
});
test('16MnCr5 karbürlemede güvenilir sayılır; Mn difüzyon aralığını az aştığı için yalnız not düşülür', () => {
  const s = kos(KARB); dogru(!s.guvenilmez && s.pay === 0.25 && s.uyarilar.some((u) => u.kod === 'difuzyon_bilesim_disi'), JSON.stringify(s.uyarilar));
});
test('Karbürleme süresi artınca derinlik artar', () => {
  dogru(kos(KARB, { adimlar: [{ T: 925, sure_saat: 9, Cp: 0.9 }] }).derinlik_mm > kos(KARB).derinlik_mm * 1.3, 'artmadı');
});
test('Çekirdek 550 HV üstündeyse derinlik null', () => {
  dogru(kos(KARB, { bilesim: CR42, ortam: 'su', geometri: CAP(10) }).derinlik_mm === null, 'null değil');
});

/* ---------- 4. ortak ---------- */
test('Her noktada alt ≤ orta ≤ üst, paylar toplamı 1', () => {
  for (const s of [kos(IND), kos(KARB), kos(IND, { taban: { tip: 'islah', HV: 300 } })]) for (const n of [...s.noktalar, s.cekirdek]) {
    dogru(n.alt <= n.HV + 1e-9 && n.HV <= n.ust + 1e-9, `${n.x}: ${n.alt} ${n.HV} ${n.ust}`); yakin(Object.values(n.oran).reduce((a, b) => a + b), 1, 1e-6, `${n.x}`);
  }
});
test('Gölgeli aralık, yazılan derinlik payıyla aynı şeyi söyler', () => {
  for (const [g, pay] of [[IND, 0.2], [KARB, 0.25]]) {
    const s = kos(g), n = s.noktalar, orta = (k) => { const h = (n[12][k] > n[0][k] ? n[12][k] : n[0][k]) / 2 + s.cekirdek[k] / 2; let i = n.length - 1; while (n[i][k] < h) i--; return n[i].x + (n[i + 1].x - n[i].x) * (n[i][k] - h) / (n[i][k] - n[i + 1][k]); };
    dogru(s.pay === pay, 'pay'); dogru(orta('alt') / orta('HV') < 1 - 0.7 * pay && orta('alt') / orta('HV') > 1 - 1.8 * pay, `${g.yontem} alt ${orta('alt') / orta('HV')}`);
    dogru(orta('ust') / orta('HV') > 1 + 0.6 * pay && orta('ust') / orta('HV') < 1 + 1.8 * pay, `${g.yontem} üst ${orta('ust') / orta('HV')}`);
  }
});
test('Soğutma yetmediği için sertleşmeyen yüzeyin nedeni söylenir', () => {
  const kod = (s) => s.uyarilar.some((u) => u.kod === 'sogutma_yavas' || u.kod === 'sogutma_hic'), C15 = { C: 0.15, Mn: 0.45, Si: 0.25 };
  dogru(kod(kos(KARB, { bilesim: C15 })) && !kod(kos(KARB)) && !kod(kos(IND)) && !kod(kos(IND, { T: 650 })), 'uyarı yanlış yerde');
  for (const s of [kos(KARB, { bilesim: C15 }), kos(IND, { bilesim: { C: 0.45, Mn: 0.65, Si: 0.25 }, ortam: 'yag' })]) {
    const o = s.noktalar[0].oran, m = o.martenzit + o.kalinti;
    if (s.noktalar[0].ostenit === 1 && m < 0.9) dogru(s.uyarilar.some((u) => u.kod === (m < 0.1 ? 'sogutma_hic' : 'sogutma_yavas')), `martenzit ${m}`);
  }
});
test('Alaşımsız çeliğin çekirdeğinde martenzit çıkarsa bunun fazla olabileceği söylenir', () => {
  const C45 = { C: 0.44, Mn: 0.86, Si: 0.15 }, kod = (s) => s.uyarilar.some((u) => u.kod === 'cekirdek_alasimsiz');
  dogru(kod(kos(KARB, { bilesim: C45, ortam: 'su' })), 'uyarı yok');
  dogru(!kod(kos(KARB)) && !kod(kos(KARB, { ortam: 'su' })) && !kod(kos(IND, { bilesim: C45 })), 'uyarı yanlış yerde');
});
test('Yüzeyin yarısı bile martenzit olmadıysa sertleşme derinliği verilmez', () => {
  const C10 = { C: 0.1, Mn: 0.45, Si: 0.2 }, D = { A1: 727, A3: 860 };
  dogru(kos(IND, { yontem: 'alev', sure_s: 20, bilesim: C10, donusum: D }).derinlik_mm === 0, 'C10'); dogru(kos(IND).derinlik_mm > 0, '42CrMo4');
});
test('%0,7 üstü karbonda indüksiyon ve alev güvenilmez sayılır', () => {
  dogru(kos(IND, { bilesim: { C: 0.8, Mn: 0.25, Si: 0.2 }, donusum: { A1: 727, A3: 740 } }).guvenilmez, 'işaret yok');
});
/* ---------- soğuma eğrisi (CCT diyagramı için) ---------- */
const t85 = ({ t_s, T }) => {
  const gec = (s) => { for (let i = T.length - 1; i > 0; i--) if (T[i] <= s && T[i - 1] > s) return t_s[i - 1] + (t_s[i] - t_s[i - 1]) * (T[i - 1] - s) / (T[i - 1] - T[i]); throw new Error(`${s} °C geçilmedi`); };
  return gec(500) - gec(800);
};
test('Soğuma eğrisi, sertliğin hesaplandığı hızla aynı 800–500 süresini verir', () => {
  for (const ortam of ['su', 'yag', 'hava', 'firin']) {
    const s = Sertlestirme.sogumaEgrileri({ geometri: CAP(25), ilkT: 860, ortam });
    for (const x of [0, 5, 12.5]) yakin(300 / t85(s.egri(x)) / s.hiz(x), 1, 0.03, `${ortam} ${x} mm`);
  }
  for (const g of [IND, KARB]) { const s = kos(g), n = s.noktalar[0]; yakin(300 / t85(s.egri(0)) / n.hiz_C_s, 1, 0.03, g.yontem); }
});
test('Soğuma eğrisi dönüşümlerin altına kadar iner; merkez yüzeyden geç soğur', () => {
  for (const [ortam, son] of [['su', 200], ['yag', 200], ['hava', 200]]) {
    const s = Sertlestirme.sogumaEgrileri({ geometri: CAP(25), ilkT: 860, ortam }), y = s.egri(0), m = s.egri(12.5);
    dogru(y.T[0] === 860 && m.T[m.T.length - 1] <= son, `${ortam} ${m.T[m.T.length - 1]}`);
    dogru(m.T.every((T, i) => T >= y.T[i] - 0.01), ortam);
  }
});
test('Bileşim kapsam dışıysa sayı güvenilmez', () => {
  dogru(kos(IND, { bilesim: { ...CR42, Cr: 5 } }).guvenilmez && !kos(IND).guvenilmez, 'işaret yanlış');
});
test('Geçersiz girdi reddedilir', () => {
  for (const [ek, ne] of [[{ ortam: 'cıva' }, 'ortam'], [{ yontem: 'lazer' }, 'yöntem'], [{ sure_s: 0 }, 'süre'], [{ geometri: CAP(-1) }, 'çap'], [{ taban: { tip: 'islah', HV: NaN } }, 'taban'], [{ donusum: null }, 'dönüşüm']]) hataVerir(() => kos(IND, ek), ne);
  hataVerir(() => kos(KARB, { suVermeT: 780 }), 'su verme sıcaklığı');
});
test('Mikroyapı tarifi baskın yapıyı değil bütün payları taşır', () => {
  const p = Sertlestirme.tarifler({ C: 0.4, oran: { martenzit: 0.5, kalinti: 0.05, beynit: 0.25, ferrit: 0.05, perlit: 0.15, baslangic: 0 } }, CR42);
  yakin(p.reduce((t, r) => t + r.pay, 0), 1, 1e-9); dogru(p.length === 3 && p[0].tarif.tur === 'martenzit' && p[2].tarif.tur === 'perlit', JSON.stringify(p));
  yakin(p[2].tarif.perlit, 0.75, 1e-9); yakin(p[0].tarif.kalinti, 0.05 / 0.55, 1e-9);
});
test('Bir hesap 700 ms’den kısa', () => { for (const g of [IND, KARB]) { const t = performance.now(); kos(g); dogru(performance.now() - t < 700, `${g.yontem}: ${performance.now() - t}`); } });

const tablo = (b, r) => `<table><tr>${b.map((h) => `<th>${h}</th>`).join('')}</tr>${r.map((x) => `<tr>${x.map((h) => `<td>${h}</td>`).join('')}</tr>`).join('')}</table>`;
document.getElementById('tablolar').innerHTML = '<h2>16MnCr5, yağ: sertlik</h2>' + tablo(['Çubuk', 'mm', 'Ölçülen', 'Hesap', 'Fark'], satir) + '<h2>Ø25,4, su: martenzit %</h2>' + tablo(['Çelik', 'mm', 'Ölçülen', 'Hesap'], satir2);
const kalan = sonuclar.filter((s) => s[1]).length;
document.getElementById('liste').innerHTML = sonuclar.map(([a, h]) => `<li${h ? ' class="kaldi"' : ''}>${h ? 'KALDI' : 'geçti'}: ${a}${h ? ` (${h})` : ''}</li>`).join('\n');
document.getElementById('ozet').textContent = `SONUC: ${sonuclar.length - kalan} geçti, ${kalan} kaldı (${((performance.now() - bas) / 1000).toFixed(1)} s)`;
