/* Sürekli soğuma (CCT) ve sertlik hesabı: düşük alaşımlı çelikler.
   Saf fonksiyonlar: DOM'a dokunmaz, kütüphane istemez, tek bir global açar (Cct).
   Ms ve kalıntı östenit MIKRO'dan (web/mikroyapi/model.js) gelir; o dosya önce yüklenmelidir.
   Katsayılar 1.220 sertlik ölçümüne ve Trzaska 2015 başlangıç sıcaklıklarına kalibre edildi (hesap/cct_kalibre.py; önsel: Li 1998 ve Blondeau–Maynier).
   Model, kaynaklar, sınırlar ve ölçümlerden sapmalar: docs/cct-kalibrasyon.md
   Birimler: % ağırlık, °C, °C/s, s, HV. */
'use strict';
window.Cct = (() => {
  const ELEMENTLER = ['C', 'Si', 'Mn', 'Ni', 'Cr', 'Mo', 'V'];
  const EN_AZ_C = 0.1, EN_COK = { C: 1, Si: 1.1, Mn: 2, Ni: 3.6, Cr: 1.65, Mo: 0.5, V: 0.2 };
  const TANE = 8, TANE_T = 0.783;   // ASTM tane no: 860 °C'de 8; östenitleme 100 °C artınca bu kadar irileşir
  const HATA_HV = 36;        // hiç görmediği çeliklerde ortalama sapma
  const ACM_EGIM = 0.0026;   // Acm çizgisinin eğimi, % C/°C (ikili Fe–C hesabı, 730–900 °C)
  const SINIR_C = 0.45;      // bundan sonra martenzit sertliği Krauss eğrisiyle sınırlanır
  const YUKSEK_C = 0.6;      // karbür çökelmesinin önem kazandığı karbon
  const YAVAS = 2;           // °C/s; yüksek karbonda bundan yavaşta karbür çökelmesi hesaba girmez
  const ORTAM = 20, LN85 = Math.log((800 - ORTAM) / (500 - ORTAM));
  /* Dönüşüm hızları: ln payda = k·[1, C, Si, Mn, Ni, Cr, Mo] + ortak·(Cr·Mo + 0,3·Ni·Cr + 0,5·Ni·Mo); perlitte Mo karekökle, ayrıca mo·Mo.
     G: tane üsteli; n, m: başlangıcın ve sonun keskinliği */
  const HIZ = {
    ferrit: { k: [3.101, 2.333, 0.774, 2.209, 0.707, 1.64, 3.396], ortak: -0.336, G: 0.41, n: 0.1, m: 0.398 },
    perlit: { k: [-1.262, 2.752, 1.125, 2.006, 0.655, 2.884, 3.76], ortak: 1.572, mo: 3.125, G: 0.32, n: 0.239, m: 0.336 },
    beynit: { k: [-8.368, 5.825, 1.104, -0.015, -0.252, 0.656, 0.752], ortak: 1.665, G: 0.29, n: 0.265, m: 1.916 },
  };
  const SABIT_KAT = 1.81;       // sabit hızlı (dilatometre) ölçümlerde dönüşüm bu kat hızlı soğuyormuş gibi az ilerliyor; deneysel düzeltme, yalnız sabit: true iken
  const BS_EK = 17.8;        // Bs bağıntısına kalibrasyonun eklediği, °C
  /* Faz sertlikleri: s·[1, C, Si, Mn, Ni, Cr, Mo] + log10(700 °C'deki hız, °C/saat)·(l·[aynı sıra] + v·V) */
  const SERTLIK = {
    martenzit: { s: [123.081, 961.44, 64.383, 10.112, 4.13, 30.935, 5.702], l: [17.697, 0, 0, 0, 0, 0, 0], v: 0 },
    beynit: { s: [-250.842, 272.181, 369.217, 196.328, 58.171, 160.949, 253.787], l: [63.354, -21.064, -57.389, -21.025, -7.647, -23.975, -31.636], v: 0 },
    ferritPerlit: { s: [23.482, 230.135, 62.426, 18.606, 9.781, 6.647, 36.941], l: [20.309, 11.124, -12.215, -3.861, 2.109, 8.066, 3.337], v: 130 },
  };
  // Alaşımsız Fe-C martenzitinin sertliği, HV (Krauss derlemesindeki dolu çizgi, grafikten okundu)
  const MARTENZIT = [[0.05, 260], [0.1, 370], [0.2, 505], [0.3, 615], [0.4, 700], [0.5, 760], [0.6, 795], [0.7, 825], [0.8, 840], [0.9, 846], [1, 848], [1.2, 838]];
  const HIZ_KATI = 1.4;      // bantta soğuma hızı bu kat kadar yanılmış sayılır
  const bantPayi = (C) => 20 + 50 * C;   // HV; bant görülmemiş çeliklerdeki ölçümlerin ~%80'ini kapsayacak biçimde seçildi
  const BASLANGIC = 0.01;    // eğri, %1 dönüşümde çizilir
  // ASTM E140, alaşımsız ve düşük alaşımlı çelik: [HV, HRC]
  const E140 = [[238, 20], [266, 25], [302, 30], [345, 35], [392, 40], [446, 45], [513, 50], [595, 55], [697, 60], [832, 65], [940, 68]];

  const UYARILAR = {
    bilesim_disi: { tr: 'Çelik, hesabın denendiği düşük alaşımlı aralığın dışında: CCT ve sertlik sonucu güvenilmez.', en: 'The steel is outside the low-alloy range this calculation was checked for: the CCT and hardness results are not reliable.' },
    element_yok_sayildi: { tr: 'C, Si, Mn, Ni, Cr, Mo, V dışındaki elementlerin etkisi hesaba katılmadı.', en: 'The effect of elements other than C, Si, Mn, Ni, Cr, Mo, V was ignored.' },
    yuksek_karbon_yavas: { tr: 'Yüksek karbonda bu kadar yavaş soğumada karbür çökelir; hesap bunu görmez ve sertliği fazla gösterir (fırında soğuyan %0,8–0,95 C’lu çelikte yaklaşık 90–100 HV).', en: 'At high carbon, carbides precipitate at this slow cooling rate; the calculation does not include this and overestimates hardness (by about 90–100 HV for furnace-cooled steel with 0.8–0.95% C).' },
  };

  function tamamla(bilesim) {
    const b = {};
    for (const e of ELEMENTLER) b[e] = bilesim?.[e] ?? 0;
    for (const e of ELEMENTLER) if (typeof b[e] !== 'number' || !Number.isFinite(b[e]) || b[e] < 0) throw new RangeError(`${e}: ${b[e]}`);
    if (b.C === 0) throw new RangeError('C verilmedi');
    return b;
  }
  const artiMi = (v, ne) => { if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) throw new RangeError(`${ne}: ${v}`); };

  /** Hız bağıntılarının birlikte türetildiği sınır sıcaklıkları (Grange; Li 1998). Sitenin CALPHAD değerlerinden biraz farklıdır */
  function sinirlar(b) {
    const A3f = 1570 - 25 * b.Mn + 80 * b.Si - 3 * b.Cr - 32 * b.Ni;     // °F, karbonsuz
    return {
      A3: (A3f - 323 * b.C - 32) / 1.8,
      A1: (1333 - 25 * b.Mn + 40 * b.Si + 42 * b.Cr - 26 * b.Ni - 32) / 1.8,
      Bs: BS_EK + 637 - 58 * b.C - 35 * b.Mn - 15 * b.Ni - 34 * b.Cr - 41 * b.Mo,
      Ms: MIKRO.ms(b.C, b),
      ostenitC: (T) => (A3f - (1.8 * T + 32)) / 323,                      // A3 çizgisinin karbonu
    };
  }

  /** Artan x'li noktalar arasında doğrusal aradeğer; uçların dışında uç değer */
  function ara(P, x) {
    if (x <= P[0][0]) return P[0][1];
    const i = P.findIndex(([v]) => v >= x);
    if (i < 0) return P[P.length - 1][1];
    const [a, b] = [P[i - 1], P[i]];
    return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
  }

  const nokta = (k, b) => k[0] + k[1] * b.C + k[2] * b.Si + k[3] * b.Mn + k[4] * b.Ni + k[5] * b.Cr + k[6] * b.Mo;

  /** Fazların Vickers sertliği (Blondeau–Maynier biçimi); hiz_C_s: 700 °C'deki hız.
      Martenzit bağıntısı karbonla sınırsız arttığı için Krauss eğrisiyle üstten sınırlanır */
  function fazSertligi(bilesim, hiz_C_s) {
    const b = tamamla(bilesim), l = Math.log10(hiz_C_s * 3600), f = ({ s, l: e, v }) => nokta(s, b) + l * (nokta(e, b) + v * b.V), m = f(SERTLIK.martenzit);
    return {
      martenzit: b.C < SINIR_C ? m : Math.min(m, ara(MARTENZIT, b.C)),
      ostenit: 51 * b.C + 109,                                             // Cohen
      beynit: f(SERTLIK.beynit),
      ferritPerlit: f(SERTLIK.ferritPerlit),
    };
  }

  /** Dönüşüm hızının pay çarpanı (Li 1998 biçimi) */
  function pay(x, { n, m }) {
    const y = Math.min(0.999, Math.max(1e-6, x));
    return y ** (n * (1 - y)) * (1 - y) ** (m * y);
  }

  /* Parça üstel soğur (Newton): hız, ortamla sıcaklık farkıyla orantılıdır. hiz_C_s hep 800–500 °C ortalamasıdır. */
  /** T0'dan T'ye iniş süresi, s */
  const sure = (T0, T, hiz_C_s, sabit) => (sabit ? (T0 - Math.max(T, ORTAM)) / hiz_C_s : 300 / LN85 * Math.log((T0 - ORTAM) / (Math.max(T, ORTAM + 5) - ORTAM)) / hiz_C_s);
  /** T sıcaklığındaki anlık hız, °C/s */
  const anlik = (T, hiz_C_s, sabit) => (sabit ? hiz_C_s : hiz_C_s * LN85 / 300 * Math.max(T - ORTAM, 5));

  /** Östenitten soğuma. Fazlar sırayla ferrit, perlit, beynit; Ms'te kalan östenit martenzite döner */
  function donus(b, hiz, tane, adim, sabit) {
    const S = sinirlar(b), ortak = b.Cr * b.Mo + 0.3 * b.Ni * b.Cr + 0.5 * b.Ni * b.Mo;
    const kat = (h, x = b) => 2 ** (h.G * tane) / Math.exp(nokta(h.k, x) + h.ortak * ortak + (h.mo || 0) * b.Mo);
    const kF = kat(HIZ.ferrit), kP = kat(HIZ.perlit, { ...b, Mo: Math.sqrt(b.Mo) }), kB = kat(HIZ.beynit);
    const baslangic = { ferrit: null, perlit: null, beynit: null, martenzit: null };
    let f = 0, p = 0, y = 0, bitis = null, pf = 0;
    /* Perlit T'de oluşurken yanında kalması gereken ferrit payı: östenitin karbonu, A1 altına uzatılmış Acm çizgisine (Hultgren) çıkmadan
       perlit oluşamaz. Soğuma hızlandıkça perlit daha aşağıda oluşur, ferrit azalır. Ferrit + perlit toplamını ve sertliği değiştirmez. */
    const Ce = S.ostenitC(S.A1), yanFerrit = (T) => { const Ca = Ce - ACM_EGIM * (S.A1 - T); return Ca > b.C ? (Ca - b.C) / (Ca - 0.02) : 0; };
    const kalan = () => Math.max(0, 1 - f - p - y);
    const isle = (ad, x, T) => { if (baslangic[ad] === null && x >= BASLANGIC) baslangic[ad] = T; };
    for (let T = Math.max(S.A3, S.A1) - adim / 2; T > S.Ms && kalan() > 1e-6; T -= adim) {
      const E = Math.exp(-27500 / (1.987 * (T + 273.15))) * adim / (anlik(T, hiz, sabit) * (sabit ? SABIT_KAT : 1));
      if (T < S.A3 && p < BASLANGIC && y < BASLANGIC) {
        const Cg = S.ostenitC(Math.max(T, S.A1)), denge = Math.max(0, (Cg - b.C) / (Cg - 0.02));   // kaldıraç kuralı
        if (denge > f) { f = Math.min(denge, f + denge * kF * (S.A3 - T) ** 3 * E * pay(f / denge, HIZ.ferrit)); isle('ferrit', f, T); }
      }
      if (T < S.A1) { const w = p + kalan(); const on = p; p = Math.min(w, p + w * kP * (S.A1 - T) ** 3 * E * pay(p / w, HIZ.perlit)); pf += (p - on) * yanFerrit(T); isle('perlit', p, T); }
      if (T < S.Bs) { const w = y + kalan(); if (w > 0) { y = Math.min(w, y + w * kB * (S.Bs - T) ** 2 * E * pay(y / w, HIZ.beynit)); isle('beynit', y, T); } }
      if (bitis === null && kalan() < BASLANGIC) bitis = T;
    }
    const m = kalan(), g = MIKRO.kalinti(b.C, b);
    if (p > 0) { const top = f + p, F = Math.max(f, top * pf / p); f = F; p = top - F; }
    if (m >= BASLANGIC) baslangic.martenzit = S.Ms;
    return { oran: { ferrit: f, perlit: p, beynit: y, martenzit: m * (1 - g), kalinti: m * g }, baslangic, bitis };
  }

  /** HV → HRC (ASTM E140); 238–940 HV dışında null */
  function HRC(hv) {
    return hv < E140[0][0] || hv > E140[E140.length - 1][0] ? null : ara(E140, hv);
  }
  /** 800 → 500 °C süresinden ortalama hız, °C/s */
  function hizT85(t_s) { artiMi(t_s, 't85'); return 300 / t_s; }

  /** bilesim: {C, Si, Mn, Ni, Cr, Mo, V} % (östenitte ÇÖZÜNMÜŞ miktar) · secenek: { hiz_C_s: 800–500 °C ortalaması, tane?: ASTM no,
      ostenit_C?: östenitleme sıcaklığı (tane verilmezse taneyi belirler), adim?: °C, sabit?: true ise üstel değil sabit hızla soğur (dilatometre) }
      çıktı: { oran: {ferrit, perlit, beynit, martenzit, kalinti}, baslangic: {ferrit, perlit, beynit, martenzit} °C ya da null,
               bitis: östenitin %99'unun dönüştüğü °C (martenzit oluşuyorsa null), HV, HRC, uyarilar } */
  function hesapla(bilesim, { hiz_C_s, ostenit_C = 860, tane = Math.max(1, TANE - TANE_T * (ostenit_C - 860) / 100), adim = 0.5, sabit = false }) {
    const b = tamamla(bilesim);
    artiMi(hiz_C_s, 'hiz_C_s'); artiMi(tane, 'tane'); artiMi(adim, 'adim');
    const { oran, baslangic, bitis } = donus(b, hiz_C_s, tane, adim, sabit), s = fazSertligi(b, anlik(700, hiz_C_s, sabit)), uyarilar = [];
    const HV = (oran.ferrit + oran.perlit) * s.ferritPerlit + oran.beynit * s.beynit + oran.martenzit * s.martenzit + oran.kalinti * s.ostenit;
    if (b.C < EN_AZ_C || ELEMENTLER.some((e) => b[e] > EN_COK[e])) uyarilar.push({ kod: 'bilesim_disi' });
    if (b.C > YUKSEK_C && hiz_C_s < YAVAS) uyarilar.push({ kod: 'yuksek_karbon_yavas' });
    if (Object.keys(bilesim).some((e) => e !== 'Fe' && !ELEMENTLER.includes(e) && bilesim[e] > (e === 'B' ? 0.0005 : 0.05))) uyarilar.push({ kod: 'element_yok_sayildi' });
    return { oran, baslangic, bitis, HV, HRC: HRC(HV), uyarilar };
  }
  /** Sertlik bandı, HV: hız 1,4 kat yanılınca çıkan uçlar ± sapma payı */
  function bant(bilesim, secenek) {
    const hv = [1 / HIZ_KATI, 1, HIZ_KATI].map((k) => hesapla(bilesim, { ...secenek, hiz_C_s: secenek.hiz_C_s * k }).HV);
    const pay = bantPayi(bilesim.C);
    return { alt: Math.min(...hv) - pay, orta: hv[1], ust: Math.max(...hv) + pay };
  }
  /** Derinlik boyunca sertlik. karbon: % dizisi (Karburleme.hesapla çıktısı) · hiz_C_s: tek sayı ya da derinlikle aynı boyda dizi.
      çıktı: { derinlik_mm, HV, HRC, oran, uyarilar } */
  function profil(alasim, { derinlik_mm, karbon, hiz_C_s, tane, ostenit_C, adim = 1 }) {
    const n = derinlik_mm.map((_, i) => hesapla({ ...alasim, C: karbon[i] }, { hiz_C_s: Array.isArray(hiz_C_s) ? hiz_C_s[i] : hiz_C_s, tane, ostenit_C, adim }));
    const kodlar = new Set(n.flatMap((x) => x.uyarilar.map((u) => u.kod)));
    return { derinlik_mm, HV: n.map((x) => x.HV), HRC: n.map((x) => x.HRC), oran: n.map((x) => x.oran), uyarilar: [...kodlar].map((kod) => ({ kod })) };
  }
  /** Sertliğin sinir_HV'ye düştüğü en derin yer (CHD için 550), mm; yüzeyden çekirdeğe böyle bir geçiş yoksa null */
  function sertlikDerinligi({ derinlik_mm: d, HV }, sinir_HV) {
    for (let i = d.length - 2; i >= 0; i--) {
      if (HV[i] >= sinir_HV && HV[i + 1] < sinir_HV) return d[i] + (d[i + 1] - d[i]) * (HV[i] - sinir_HV) / (HV[i] - HV[i + 1]);
    }
    return null;
  }
  /** CCT diyagramı: { A3, A1, Bs, Ms, egriler: [{hiz_C_s, ...hesapla çıktısı}] }. Bir T'ye varış süresi: sure(T0, T, hiz_C_s, sabit) */
  function diyagram(bilesim, { hizlar, ...secenek }) {
    const { A3, A1, Bs, Ms } = sinirlar(tamamla(bilesim));
    return { A3, A1, Bs, Ms, egriler: hizlar.map((hiz_C_s) => ({ hiz_C_s, ...hesapla(bilesim, { ...secenek, hiz_C_s }) })) };
  }

  return { sure, hesapla, bant, profil, sertlikDerinligi, diyagram, fazSertligi, HRC, hizT85, UYARILAR, HATA_HV, TANE };
})();
