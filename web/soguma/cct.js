/* Sürekli soğuma (CCT) ve sertlik hesabı: düşük alaşımlı çelikler.
   Saf fonksiyonlar: DOM'a dokunmaz, kütüphane istemez, tek bir global açar (Cct).
   Ms ve kalıntı östenit MIKRO'dan (web/mikroyapi/model.js) gelir; o dosya önce yüklenmelidir.
   Model, kaynaklar, sınırlar ve ölçümlerden sapmalar: docs/superpowers/specs/2026-12-22-cct-sertlik-design.md
   Birimler: % ağırlık, °C, °C/s, s, HV. */
'use strict';
window.Cct = (() => {
  const ELEMENTLER = ['C', 'Si', 'Mn', 'Ni', 'Cr', 'Mo', 'V'];
  const EN_AZ_C = 0.15, EN_COK = { C: 0.6, Si: 0.5, Mn: 1.9, Ni: 3.5, Cr: 1.6, Mo: 0.35, V: 0.2 };
  const TANE = 8;            // ASTM tane numarası; verilmezse varsayım
  const HATA_HV = 35;        // 9 çelik, 90 ölçümde ortalama sapma
  const HIZ_KATI = 2;        // bantta soğuma hızı bu kat kadar yanılmış sayılır
  const BASLANGIC = 0.01;    // eğri, %1 dönüşümde çizilir
  // ASTM E140, alaşımsız ve düşük alaşımlı çelik: [HV, HRC]
  const E140 = [[238, 20], [266, 25], [302, 30], [345, 35], [392, 40], [446, 45], [513, 50], [595, 55], [697, 60], [832, 65], [940, 68]];

  const UYARILAR = {
    bilesim_disi: { tr: 'Çelik, hesabın denendiği düşük alaşımlı aralığın dışında: CCT ve sertlik sonucu güvenilmez.', en: 'The steel is outside the low-alloy range this calculation was checked for: the CCT and hardness results are not reliable.' },
    element_yok_sayildi: { tr: 'C, Si, Mn, Ni, Cr, Mo, V dışındaki elementlerin etkisi hesaba katılmadı.', en: 'The effect of elements other than C, Si, Mn, Ni, Cr, Mo, V was ignored.' },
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
      Bs: 637 - 58 * b.C - 35 * b.Mn - 15 * b.Ni - 34 * b.Cr - 41 * b.Mo,
      Ms: MIKRO.ms(b.C, b),
      ostenitC: (T) => (A3f - (1.8 * T + 32)) / 323,                      // A3 çizgisinin karbonu
    };
  }

  /** Fazların Vickers sertliği (Blondeau–Maynier); hız 700 °C'deki değerdir, formül °C/saat ister */
  function fazSertligi(bilesim, hiz_C_s) {
    const b = tamamla(bilesim), l = Math.log10(hiz_C_s * 3600);
    return {
      martenzit: 127 + 949 * b.C + 27 * b.Si + 11 * b.Mn + 8 * b.Ni + 16 * b.Cr + 21 * l,
      beynit: -323 + 185 * b.C + 330 * b.Si + 153 * b.Mn + 65 * b.Ni + 144 * b.Cr + 191 * b.Mo
        + l * (89 + 53 * b.C - 55 * b.Si - 22 * b.Mn - 10 * b.Ni - 20 * b.Cr - 33 * b.Mo),
      ferritPerlit: 42 + 223 * b.C + 53 * b.Si + 30 * b.Mn + 12.6 * b.Ni + 7 * b.Cr + 19 * b.Mo
        + l * (10 - 19 * b.Si + 4 * b.Ni + 8 * b.Cr + 130 * b.V),
    };
  }

  /** Dönüşüm hızının pay çarpanı (Li 1998): x^0,4(1−x) · (1−x)^0,4x */
  function pay(x) {
    const y = Math.min(0.999, Math.max(1e-6, x));
    return y ** (0.4 * (1 - y)) * (1 - y) ** (0.4 * y);
  }

  /** Östenitten sabit hızla soğuma. Fazlar sırayla ferrit, perlit, beynit; Ms'te kalan östenit martenzite döner */
  function donus(b, hiz, tane, adim) {
    const S = sinirlar(b), dt = adim / hiz;
    const FC = Math.exp(1 + 6.31 * b.C + 1.78 * b.Mn + 0.31 * b.Si + 1.12 * b.Ni + 2.7 * b.Cr + 4.06 * b.Mo);
    const PC = Math.exp(-4.25 + 4.12 * b.C + 4.36 * b.Mn + 0.44 * b.Si + 1.71 * b.Ni + 3.33 * b.Cr + 5.19 * Math.sqrt(b.Mo));
    const BC = Math.exp(-10.23 + 10.18 * b.C + 0.85 * b.Mn + 0.55 * b.Ni + 0.9 * b.Cr + 0.36 * b.Mo);
    const kF = 2 ** (0.41 * tane) / FC, kP = 2 ** (0.32 * tane) / PC, kB = 2 ** (0.29 * tane) / BC;
    const baslangic = { ferrit: null, perlit: null, beynit: null, martenzit: null };
    let f = 0, p = 0, y = 0;
    const kalan = () => Math.max(0, 1 - f - p - y);
    const isle = (ad, x, T) => { if (baslangic[ad] === null && x >= BASLANGIC) baslangic[ad] = T; };
    for (let T = Math.max(S.A3, S.A1) - adim / 2; T > S.Ms && kalan() > 1e-6; T -= adim) {
      const E = Math.exp(-27500 / (1.987 * (T + 273.15))) * dt;
      if (T < S.A3 && p < BASLANGIC && y < BASLANGIC) {
        const Cg = S.ostenitC(Math.max(T, S.A1)), denge = Math.max(0, (Cg - b.C) / (Cg - 0.02));   // kaldıraç kuralı
        if (denge > f) { f = Math.min(denge, f + denge * kF * (S.A3 - T) ** 3 * E * pay(f / denge)); isle('ferrit', f, T); }
      }
      if (T < S.A1) { const w = p + kalan(); p = Math.min(w, p + w * kP * (S.A1 - T) ** 3 * E * pay(p / w)); isle('perlit', p, T); }
      if (T < S.Bs) { const w = y + kalan(); if (w > 0) { y = Math.min(w, y + w * kB * (S.Bs - T) ** 2 * E * pay(y / w)); isle('beynit', y, T); } }
    }
    const m = kalan(), g = MIKRO.kalinti(b.C, b);
    if (m >= BASLANGIC) baslangic.martenzit = S.Ms;
    return { oran: { ferrit: f, perlit: p, beynit: y, martenzit: m * (1 - g), kalinti: m * g }, baslangic };
  }

  /** HV → HRC (ASTM E140); 238–940 HV dışında null */
  function HRC(hv) {
    if (hv < E140[0][0] || hv > E140[E140.length - 1][0]) return null;
    const i = Math.max(1, E140.findIndex(([v]) => v >= hv)), [a, b] = [E140[i - 1], E140[i]];
    return a[1] + (b[1] - a[1]) * (hv - a[0]) / (b[0] - a[0]);
  }
  /** 800 → 500 °C süresinden ortalama hız, °C/s */
  function hizT85(t_s) { artiMi(t_s, 't85'); return 300 / t_s; }

  /** bilesim: {C, Si, Mn, Ni, Cr, Mo, V} % (östenitte ÇÖZÜNMÜŞ miktar) · secenek: { hiz_C_s, tane?: ASTM no, adim?: °C }
      çıktı: { oran: {ferrit, perlit, beynit, martenzit, kalinti}, baslangic: {ferrit, perlit, beynit, martenzit} °C ya da null, HV, HRC, uyarilar } */
  function hesapla(bilesim, { hiz_C_s, tane = TANE, adim = 0.5 }) {
    const b = tamamla(bilesim);
    artiMi(hiz_C_s, 'hiz_C_s'); artiMi(tane, 'tane'); artiMi(adim, 'adim');
    const { oran, baslangic } = donus(b, hiz_C_s, tane, adim), s = fazSertligi(b, hiz_C_s), uyarilar = [];
    // martenzit bağıntısı su verilmiş hâli ölçtüğü için kalıntı östeniti zaten içerir
    const HV = (oran.ferrit + oran.perlit) * s.ferritPerlit + oran.beynit * s.beynit + (oran.martenzit + oran.kalinti) * s.martenzit;
    if (b.C < EN_AZ_C || ELEMENTLER.some((e) => b[e] > EN_COK[e])) uyarilar.push({ kod: 'bilesim_disi' });
    if (Object.keys(bilesim).some((e) => e !== 'Fe' && !ELEMENTLER.includes(e) && bilesim[e] > 0.05)) uyarilar.push({ kod: 'element_yok_sayildi' });
    return { oran, baslangic, HV, HRC: HRC(HV), uyarilar };
  }
  /** Sertlik bandı, HV: hız yarısı ve iki katıyken çıkan uçlar ± HATA_HV */
  function bant(bilesim, secenek) {
    const hv = [1 / HIZ_KATI, 1, HIZ_KATI].map((k) => hesapla(bilesim, { ...secenek, hiz_C_s: secenek.hiz_C_s * k }).HV);
    return { alt: Math.min(...hv) - HATA_HV, orta: hv[1], ust: Math.max(...hv) + HATA_HV };
  }
  /** CCT diyagramı: { A3, A1, Bs, Ms, egriler: [{hiz_C_s, ...hesapla çıktısı}] }. Bir T'ye varış süresi: (T0 − T) / hiz_C_s */
  function diyagram(bilesim, { hizlar, tane, adim }) {
    const { A3, A1, Bs, Ms } = sinirlar(tamamla(bilesim));
    return { A3, A1, Bs, Ms, egriler: hizlar.map((hiz_C_s) => ({ hiz_C_s, ...hesapla(bilesim, { hiz_C_s, tane, adim }) })) };
  }

  return { hesapla, bant, diyagram, fazSertligi, HRC, hizT85, UYARILAR, HATA_HV, TANE };
})();
