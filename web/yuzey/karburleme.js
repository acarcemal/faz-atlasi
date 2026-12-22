/* Gaz karbürleme (sementasyon) hesap çekirdeği.
   Saf fonksiyonlar: DOM'a dokunmaz, kütüphane istemez, tek bir global açar (Karburleme).
   Model, kaynaklar, geçerlik sınırları ve ölçümlerden sapmalar:
   docs/superpowers/specs/2026-12-22-karburleme-hesabi-design.md
   Birimler: mm, saat, °C, ağırlık %. D cm²/s, β cm/s (kaynaklardaki birimler). */
'use strict';
window.Karburleme = (() => {
  const R = 8.314e-3;              // kJ/mol·K
  const YOGUNLUK = 7.85;           // g/cm³, oda sıcaklığı
  const BETA = 2e-5;               // cm/s; endogazda ölçülen aralık 1–4e-5

  // Lee, Matlock, Van Tyne, ISIJ Int. 51 (2011) 1903, Tablo 4. Cr'un k1 etkisi ayrı, C ile çarpılı
  const K1 = { Mn: -0.0315, Si: 0.0509, Ni: -0.0085, Mo: 0.3031 };
  const K2 = { Mn: -4.3663, Si: 4.0507, Ni: -1.2407, Cr: 7.7260, Mo: 12.1266 };
  // Gunnarson 1967; ikincil kaynaktan alındı, Merkblatt 452 tablosuyla sınandı
  const KL = { Si: 0.055, Mn: -0.013, Cr: -0.040, Ni: 0.014, Mo: -0.013 };
  // Lee 2011, Tablo 3: alaşım terimlerinin türetildiği en yüksek içerikler
  const EN_COK = { Mn: 1.0, Si: 2.55, Ni: 4.0, Cr: 2.5, Mo: 1.55 };
  const ELEMENTLER = Object.keys(EN_COK);

  const toplam = (k, a) => ELEMENTLER.reduce((t, e) => t + (k[e] || 0) * (a[e] || 0), 0);

  const UYARILAR = {
    karbur_agi: { tr: 'Yüzey karbonu Acm sınırını aşıyor: tane sınırlarında karbür ağı oluşabilir. Yüzeye yakin profil bu durumda gerçeği göstermez.', en: 'Surface carbon exceeds the Acm limit: a grain-boundary carbide network can form. The near-surface profile is then not realistic.' },
    denge_acm_ustunde: { tr: 'Yüzey Acm sınırını henüz aşmadı, ama bu karbon potansiyelinde süre uzarsa aşar.', en: 'The surface has not passed Acm yet, but at this carbon potential it will if the time is extended.' },
    sinir_yok: { tr: 'Bu sıcaklık için östenit sınırı verisi yok; karbür ağı denetimi yapılamadı.', en: 'No austenite boundary data for this temperature; the carbide network check was not made.' },
    sinir_fec: { tr: 'Alaşımlı çelikte yalın Fe–C sınırı kullanıldı. Krom Acm sınırını düşürür; karbür daha düşük karbonda başlayabilir.', en: 'The plain Fe–C boundary was used for an alloy steel. Chromium lowers Acm; carbide may start at a lower carbon content.' },
    tam_ostenit_degil: { tr: 'Çekirdek bu sıcaklıkta tamamen östenit değil; hesap yalnız östenit için geçerlidir.', en: 'The core is not fully austenitic at this temperature; the calculation holds for austenite only.' },
    sicaklik_disi: { tr: 'Sıcaklık, difüzyon bağıntısının 750–1300 °C aralığının dışında.', en: 'Temperature is outside the 750–1300 °C range of the diffusion equation.' },
    alasim_sicakligi_disi: { tr: 'Alaşımlı çelikte sıcaklık, bağıntının ölçümlerle karşılaştırıldığı 850–1200 °C aralığının dışında.', en: 'For an alloy steel, temperature is outside the 850–1200 °C range where the equation was compared with measurements.' },
    bilesim_disi: { tr: 'Bileşim, difüzyon bağıntısının türetildiği aralığın dışında.', en: 'Composition is outside the range the diffusion equation was derived from.' },
    karbon_disi: { tr: 'Karbon, difüzyon bağıntısının %0,005–1,75 aralığının dışında.', en: 'Carbon is outside the 0.005–1.75 % range of the diffusion equation.' },
    element_yok_sayildi: { tr: 'Mn, Si, Cr, Ni, Mo dışındaki elementler hesaba katılmadı.', en: 'Elements other than Mn, Si, Cr, Ni, Mo were ignored.' },
  };

  /** Östenitte karbonun difüzyon katsayısı, cm²/s */
  function difuzyonKatsayisi(C, T, alasim = {}) {
    return leeD(T, alasim)(C);
  }
  // sıcaklık ve bileşim bir adım boyunca sabit: alaşım toplamları bir kez hesaplanır
  function leeD(T, alasim) {
    const d0 = 0.146 + toplam(K1, alasim), dC = 0.036 * (1 - 1.075 * (alasim.Cr || 0));
    const q0 = 144.3 + toplam(K2, alasim), RT = R * (T + 273.15);
    return (C) => (d0 - dC * C) * Math.exp(-(q0 - 15.0 * C + 0.37 * C * C) / RT);
  }

  /** kL: aynı gazda alaşımlı çeliğin denge karbonu / saf demirin denge karbonu (Cp) */
  function alasimFaktoru(alasim = {}) {
    return 10 ** -toplam(KL, alasim);
  }

  /** Tek fazlı östenitin karbon aralığı {alt, ust}: ust = Acm. Bölge ya da tablo yoksa null.
      veri: fe_c.js, veri/aile ya da veri/kesit nesnesi (hepsinde rows[].r[] = {p, x}) */
  function ostenitSiniri(veri, T) {
    const rows = veri.rows, j = rows.findIndex((r) => r.T >= T);
    if (j < 0 || (j === 0 && rows[0].T > T)) return null;
    const oku = (r) => r.r.find((b) => b.p.length === 1 && b.p[0] === 'G');
    const b = oku(rows[j]);
    if (!b) return null;
    if (rows[j].T === T) return { alt: b.x[0], ust: b.x[1] };
    const a = oku(rows[j - 1]);
    if (!a) return null;
    const w = (T - rows[j - 1].T) / (rows[j].T - rows[j - 1].T);
    return { alt: a.x[0] + w * (b.x[0] - a.x[0]), ust: a.x[1] + w * (b.x[1] - a.x[1]) };
  }

  /** Karbonun esikC'ye indiği en derin nokta (mm). Profil eşiğe hiç ulaşmıyorsa 0,
      çekirdek zaten eşiğin üstündeyse null.
      DİKKAT: bu karbon derinliğidir (At), sertlikle tanımlı CHD (550 HV) DEĞİLDİR. */
  function esikDerinligi(sonuc, esikC) {
    const { derinlik_mm: x, karbon: c } = sonuc;
    if (sonuc.cekirdekC >= esikC) return null;
    for (let i = c.length - 1; i >= 0; i--) {
      if (c[i] < esikC) continue;
      if (i === c.length - 1) return x[i];
      return x[i] + (x[i + 1] - x[i]) * (c[i] - esikC) / (c[i] - c[i + 1]);
    }
    return 0;
  }

  function denetle(g) {
    const sayi = (v, ne, alt, acik) => {
      if (typeof v !== 'number' || Number.isNaN(v) || v < alt || (acik && v === alt)) throw new RangeError(`${ne}: ${v}`);
    };
    const sonlu = (v, ne, alt, acik) => { sayi(v, ne, alt, acik); if (v === Infinity) throw new RangeError(`${ne}: ${v}`); };
    if (!g.bilesim) throw new RangeError('bilesim yok');
    sonlu(g.bilesim.C, 'C', 0);
    for (const e of Object.keys(g.bilesim)) sonlu(g.bilesim[e], e, 0);
    if (!Array.isArray(g.adimlar) || !g.adimlar.length) throw new RangeError('adimlar boş');
    for (const a of g.adimlar) {
      sonlu(a.T, 'T', -273.15, true);
      sonlu(a.sure_saat, 'sure_saat', 0, true);
      sonlu(a.Cp, 'Cp', 0);
      if (a.beta !== undefined) sayi(a.beta, 'beta', 0);
    }
    if (g.beta !== undefined) sayi(g.beta, 'beta', 0);
    if (g.geometri) {
      if (g.geometri.tip === 'levha') sonlu(g.geometri.kalinlik_mm, 'kalinlik_mm', 0, true);
      else if (g.geometri.tip === 'silindir') sonlu(g.geometri.cap_mm, 'cap_mm', 0, true);
      else throw new RangeError(`geometri.tip: ${g.geometri.tip}`);
    }
  }

  /** Üç köşegenli sistemi yerinde çözer; sonuç d'de */
  function ucKosegen(a, b, c, d) {
    const n = d.length;
    for (let i = 1; i < n; i++) {
      const m = a[i] / b[i - 1];
      b[i] -= m * c[i - 1];
      d[i] -= m * d[i - 1];
    }
    d[n - 1] /= b[n - 1];
    for (let i = n - 2; i >= 0; i--) d[i] = (d[i] - c[i] * d[i + 1]) / b[i];
  }

  /** girdi: {
        bilesim: {C, Mn, Si, Cr, Ni, Mo},
        adimlar: [{T, sure_saat, Cp, beta?}],      karbürleme, ardından istenirse yayındırma
        beta?: cm/s (varsayılan 2e-5; Infinity = yüzey anında dengede),
        geometri?: {tip:'levha', kalinlik_mm} | {tip:'silindir', cap_mm}   (yoksa yarı sonsuz düz yüzey),
        sinirVerisi?: Acm için fe_c.js / aile / kesit nesnesi,
        difuzyon?: (C, T, bilesim) => cm²/s,  dugum?: hücre sayısı,  zamanAdimi?: adım başına zaman dilimi }
      çıktı: { derinlik_mm, karbon, yuzeyC, cekirdekC, kutleKazanci_mg_cm2, yuzeydenGecen_mg_cm2, adimlar, uyarilar } */
  function hesapla(girdi) {
    denetle(girdi);
    const { bilesim, geometri, sinirVerisi, difuzyon, dugum: N = 400, zamanAdimi: M = 400 } = girdi;
    const Dyap = (T) => difuzyon ? (C) => difuzyon(C, T, bilesim) : leeD(T, bilesim);
    const C0 = bilesim.C, kL = alasimFaktoru(bilesim);
    const uyarilar = [];
    const uyar = (kod, adim) => {
      if (!uyarilar.some((u) => u.kod === kod && u.adim === adim)) uyarilar.push(adim === undefined ? { kod } : { kod, adim });
    };
    const alasimToplami = ELEMENTLER.reduce((t, e) => t + (bilesim[e] || 0), 0);
    if (ELEMENTLER.some((e) => (bilesim[e] || 0) > EN_COK[e])) uyar('bilesim_disi');
    if (Object.keys(bilesim).some((e) => e !== 'C' && !ELEMENTLER.includes(e) && bilesim[e] > 0)) uyar('element_yok_sayildi');

    /* Ağ: hücre ortalarında C. Derinlik, karbonun ulaşabileceğinin ötesinde (erfc(4) ≈ 1e-8) ya da parçanın merkezinde biter */
    const enCokC = Math.max(C0, ...girdi.adimlar.map((a) => kL * a.Cp));
    if (C0 < 0.005 || enCokC > 1.75) uyar('karbon_disi');
    let Dt = 0;
    for (const a of girdi.adimlar) Dt += a.sure_saat * 3600 * Math.max(Dyap(a.T)(C0), Dyap(a.T)(enCokC));
    const yaricap = geometri?.tip === 'silindir' ? geometri.cap_mm / 20 : Infinity;   // cm
    const yari = geometri?.tip === 'levha' ? geometri.kalinlik_mm / 20 : yaricap;
    const L = Math.min(8 * Math.sqrt(Dt), yari), h = L / N;
    // birim yüzey alanı başına: i. yüzün alanı ve i. hücrenin hacmi (silindirde içeri doğru küçülür)
    const yuz = Float64Array.from({ length: N + 1 }, (_, i) => Math.max(0, 1 - i * h / yaricap));
    const hacim = Float64Array.from({ length: N }, (_, i) => h * (yuz[i] + yuz[i + 1]) / 2);

    let C = new Float64Array(N).fill(C0), yuzeyC = C0, gecen = 0;
    const a = new Float64Array(N), b = new Float64Array(N), c = new Float64Array(N);

    const adimlar = girdi.adimlar.map((ad, no) => {
      const { T, Cp } = ad, beta = ad.beta ?? girdi.beta ?? BETA, dengeC = kL * Cp, D = Dyap(T);
      const sinir = sinirVerisi ? ostenitSiniri(sinirVerisi, T) : null, Acm = sinir ? sinir.ust : null;
      let ilk = null, enYuksek = yuzeyC;
      const bak = (saat) => {
        enYuksek = Math.max(enYuksek, yuzeyC);
        if (ilk === null && Acm !== null && yuzeyC > Acm) ilk = saat;
      };
      bak(0);

      let t0 = 0;
      for (let k = 1; k <= M; k++) {
        // yüzey koşulu her adımın başında değişir: zaman dilimleri başta sık, sonda seyrek
        const t1 = ad.sure_saat * 3600 * (k / M) ** 2, dt = t1 - t0;
        t0 = t1;
        let Y = C, aki = 0, ys = yuzeyC;
        for (let tur = 0; tur < 3; tur++) {
          const Dy = D((ys + Y[0]) / 2);
          const G = 1 / (h / (2 * Dy) + 1 / beta);
          let sol = G;
          const d = Float64Array.from(C);
          d[0] += dt / hacim[0] * G * dengeC;
          for (let i = 0; i < N; i++) {
            const sag = i < N - 1 ? yuz[i + 1] * D((Y[i] + Y[i + 1]) / 2) / h : 0;
            const s = dt / hacim[i];
            a[i] = i ? -s * sol : 0;
            c[i] = -s * sag;
            b[i] = 1 + s * (sol + sag);
            sol = sag;
          }
          ucKosegen(a, b, c, d);
          Y = d;
          aki = G * (dengeC - Y[0]);
          ys = Y[0] + aki * h / (2 * Dy);
        }
        C = Y;
        yuzeyC = ys;
        gecen += aki * dt;
        bak(t1 / 3600);
      }

      const dengeAsar = Acm === null ? null : dengeC > Acm;
      if (T < 750 || T > 1300) uyar('sicaklik_disi', no);
      if (alasimToplami > 0 && (T < 850 || T > 1200)) uyar('alasim_sicakligi_disi', no);
      if (!sinir) uyar('sinir_yok', no);
      else {
        if (C0 < sinir.alt) uyar('tam_ostenit_degil', no);
        if (ilk !== null) uyar('karbur_agi', no);
        else if (dengeAsar) uyar('denge_acm_ustunde', no);
      }
      return { T, sure_saat: ad.sure_saat, Cp, beta, dengeC, yuzeyC, enYuksekYuzeyC: enYuksek, Acm,
        asim: Acm === null ? null : ilk !== null, ilkAsim_saat: ilk, dengeAsar,
        asimDerinligi_mm: Acm === null ? null : esikDerinligi(profil(), Acm) };
    });
    // fe_c.js ikili hesaptır; aile ve kesit dosyaları bileşim taşır
    if (sinirVerisi && !sinirVerisi.composition && !sinirVerisi.bilesim && ((bilesim.Cr || 0) > 0.1 || alasimToplami > 1.5)) uyar('sinir_fec');

    function profil() {
      return { derinlik_mm: [0, ...Array.from(C, (_, i) => (i + 0.5) * h * 10)], karbon: [yuzeyC, ...C], cekirdekC: C0 };
    }
    const mg = YOGUNLUK * 1000 / 100;   // (%·cm) → mg/cm²
    return { ...profil(), yuzeyC,
      kutleKazanci_mg_cm2: mg * C.reduce((t, x, i) => t + (x - C0) * hacim[i], 0),
      yuzeydenGecen_mg_cm2: mg * gecen, adimlar, uyarilar };
  }

  return { difuzyonKatsayisi, alasimFaktoru, ostenitSiniri, hesapla, esikDerinligi, UYARILAR, BETA };
})();
