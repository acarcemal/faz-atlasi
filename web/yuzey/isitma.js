/* İndüksiyon ve alevle yüzey sertleştirme: ısıtma hesabı.
   Saf fonksiyonlar: DOM'a dokunmaz, kütüphane istemez, tek bir global açar (Isitma).
   Model, kaynaklar, geçerlik sınırları ve ölçümlerden sapmalar:
   docs/superpowers/specs/2026-12-22-induksiyon-alev-hesabi-design.md
   Dışarıya birimler: mm, s, °C, kW/cm², kHz. İçeride SI. */
'use strict';
window.Isitma = (() => {
  const YOGUNLUK = 7850, MU0 = 4e-7 * Math.PI;                 // EN 1993-1-2, 3.2.2
  // Areitioaurtena 2020, denk. 4 (42CrMo4): doyma, başlangıç geçirgenliği, Curie sıcaklığı, geçiş genişliği
  const BS = 1.32, MU_R0 = 1860, T_CURIE = 783, C_CURIE = 33.6;
  const OZDIRENC_20 = 0.229e-6, OZDIRENC_SICAK = 0.987e-6;     // Ωm; ikincisi δ = 500/√f kuralının karşılığı
  // 10V45Nb, 200 °C/s'de ölçülen Ac1 ve Ac3'ün sitedeki dengeden farkı (Cryderman 2021)
  const HIZLI_KAYMA = { A1: 72, A3: 134 };
  const ERIME = 1500, OZELLIK_UST = 1200, SOLIDUS_PAYI = 100;
  const HIZ_SINIRI = 5000;   // °C/s, en yüksek sıcaklığa kadar ortalama; ölçümle uyum 3600'e kadar görüldü, 13 500'de derinlik fazla çıktı
  const DERINLIK_PAYI = 0.2;   // denge derinliğinin hata payı; uyarısız 7 ölçümde en büyük sapma bunun içinde

  const UYARILAR = {
    ostenit_yok: { tr: 'Yüzey A1 sıcaklığına ulaşmadı: östenit oluşmaz, su verilse de sertleşmez.', en: 'The surface did not reach A1: no austenite forms, so quenching will not harden it.' },
    yuzey_sinirda: { tr: 'Yüzey A3 sıcaklığını az geçti ya da geçmedi. Hızlı ısıtmada dönüşüm geciktiği için sertleşme eksik kalabilir; derinlik tahmini belirsizdir.', en: 'The surface is barely above A3 or below it. Transformation lags during rapid heating, so hardening may be incomplete; the depth estimate is uncertain.' },
    cok_hizli: { tr: 'Isıtma çok hızlı: dönüşüme zaman kalmaz, gerçek derinlik hesaplanandan az olur. Tek sayı yerine bandın alt yarısına bakın.', en: 'Heating is very fast: the steel has little time to transform, so the real depth is smaller than calculated. Use the lower half of the band, not the single value.' },
    asiri_isinma: { tr: 'Yüzey katılaşma başlangıcına çok yakın: aşırı ısınma ve tane sınırlarında erime tehlikesi var.', en: 'The surface is very close to the solidus: risk of overheating and grain-boundary melting.' },
    ozellik_disi: { tr: 'Sıcaklık, ısıl özellik bağıntılarının 1200 °C olan üst sınırını aşıyor.', en: 'Temperature exceeds the 1200 °C upper limit of the thermal property equations.' },
    ince_parca: { tr: 'Parça, akımın nüfuz derinliğine göre ince: ısı kaynağı modeli burada geçerli değil. Daha yüksek frekans gerekir.', en: 'The part is thin compared with the current penetration depth: the heat source model is not valid here. A higher frequency is needed.' },
    alev_olculmedi: { tr: 'Alev için ölçümle karşılaştırma yapılamadı; sonuç yalnız ısı iletimi hesabına dayanan bir tahmindir.', en: 'No measurement was available to check flame heating; the result is an estimate from heat conduction alone.' },
  };

  /** W/mK, EN 1993-1-2 3.4.1.3 */
  function isiIletkenligi(T) { return T < 800 ? 54 - 0.0333 * Math.max(T, 20) : 27.3; }
  /** J/kgK, EN 1993-1-2 3.4.1.2; 735 °C'deki tepe dönüşüm ısısını içerir */
  function ozgulIsi(T) {
    if (T < 600) { const t = Math.max(T, 20); return 425 + 0.773 * t - 1.69e-3 * t * t + 2.22e-6 * t ** 3; }
    if (T < 735) return 666 + 13002 / (738 - T);
    return T < 900 ? 545 + 17820 / (T - 731) : 650;
  }
  /** Ωm */
  function ozdirenc(T) {
    return OZDIRENC_20 + (OZDIRENC_SICAK - OZDIRENC_20) * Math.min(1, Math.max(0, (T - 20) / (T_CURIE - 20)));
  }
  /** T °C, H A/m (etkin değer) */
  function bagilGecirgenlik(T, H) {
    if (T >= T_CURIE) return 1;
    const B = MU0 * Math.max(H, 1), a = 2 * BS / Math.PI;
    return 1 + a / B * Math.atan((MU_R0 - 1) * B / a) * (1 - Math.exp((T - T_CURIE) / C_CURIE));
  }
  /** Akımın nüfuz derinliği, mm */
  function nufuzDerinligi(frekans_kHz, T, H) {
    return 1000 * Math.sqrt(ozdirenc(T) / (Math.PI * frekans_kHz * 1000 * MU0 * bagilGecirgenlik(T, H)));
  }

  /** Denge A1 (östenitin ilk göründüğü) ve A3/Acm (yalnız östenit) sıcaklığı; tabloda yoksa null.
      veri: fe_c.js, veri/aile ya da veri/kesit nesnesi */
  function donusumSicakliklari(veri, C) {
    const bul = (uygun) => veri.rows.find((r) => r.r.some((b) => C >= b.x[0] && C <= b.x[1] && uygun(b.p)))?.T;
    const A1 = bul((p) => p.includes('G')), A3 = bul((p) => p.length === 1 && p[0] === 'G');
    return A1 === undefined || A3 === undefined ? null : { A1, A3 };
  }

  /** En yüksek sıcaklığın T'yi geçtiği en derin nokta, mm (hiç geçmezse 0) */
  function sicaklikDerinligi(sonuc, T) {
    const { derinlik_mm: x, T_enYuksek: y } = sonuc;
    for (let i = y.length - 1; i >= 0; i--) {
      if (y[i] < T) continue;
      return i === y.length - 1 ? x[i] : x[i] + (x[i + 1] - x[i]) * (y[i] - T) / (y[i] - y[i + 1]);
    }
    return 0;
  }
  /** Sertleşme derinliği bandı, mm. DİKKAT: su vermenin yeterince hızlı olduğu varsayılır (bkz. t85_s) */
  function sertlesmeBandi(sonuc, { A1, A3 }) {
    return { hizli: sicaklikDerinligi(sonuc, A3 + HIZLI_KAYMA.A3), denge: sicaklikDerinligi(sonuc, A3), baslangic: sicaklikDerinligi(sonuc, A1) };
  }

  /** Isı geçiş katsayısı, W/m²K. h: sayı ya da yüzey sıcaklığına göre [[°C, W/m²K], ...]; tablo dışında uç değer */
  function isiGecisi(h, T) {
    if (typeof h === 'number') return h;
    let i = 1;
    while (i < h.length && h[i][0] < T) i++;
    if (T <= h[0][0]) return h[0][1];
    if (i === h.length) return h[i - 1][1];
    return h[i - 1][1] + (h[i][1] - h[i - 1][1]) * (T - h[i - 1][0]) / (h[i][0] - h[i - 1][0]);
  }

  function denetle(g) {
    const sayi = (v, ne, alt, acik) => {
      if (typeof v !== 'number' || !Number.isFinite(v) || v < alt || (acik && v === alt)) throw new RangeError(`${ne}: ${v}`);
    };
    if (g.kaynak?.tip === 'induksiyon') sayi(g.kaynak.frekans_kHz, 'frekans_kHz', 0, true);
    else if (g.kaynak?.tip !== 'alev') throw new RangeError(`kaynak.tip: ${g.kaynak?.tip}`);
    if (![undefined, 'akim', 'guc'].includes(g.kaynak.surus)) throw new RangeError(`kaynak.surus: ${g.kaynak.surus}`);
    if (g.ilkT !== undefined) sayi(g.ilkT, 'ilkT', -50);
    if (!Array.isArray(g.adimlar) || !g.adimlar.length) throw new RangeError('adimlar boş');
    for (const a of g.adimlar) {
      sayi(a.sure_s, 'sure_s', 0, true);
      if (a.h_W_m2K !== undefined) { 
        const tablo = Array.isArray(a.h_W_m2K) ? a.h_W_m2K : [[0, a.h_W_m2K]];
        if (!tablo.length) throw new RangeError('h_W_m2K: tablo boş');
        tablo.forEach(([T, h], i) => { sayi(T, 'h_W_m2K sıcaklığı', i ? tablo[i - 1][0] : -Infinity, i > 0); sayi(h, 'h_W_m2K', 0); });
        sayi(a.ortamT, 'ortamT', -50);
      }
      else if (a.hedefT !== undefined) { sayi(a.hedefT, 'hedefT', -50); if (a.hedefT > ERIME) throw new RangeError(`hedefT: ${a.hedefT}`); }
      else sayi(a.guc_kW_cm2, 'guc_kW_cm2', 0);
    }
    if (g.geometri) {
      if (g.geometri.tip === 'levha') sayi(g.geometri.kalinlik_mm, 'kalinlik_mm', 0, true);
      else if (g.geometri.tip === 'silindir') sayi(g.geometri.cap_mm, 'cap_mm', 0, true);
      else throw new RangeError(`geometri.tip: ${g.geometri.tip}`);
    }
  }

  /** Isı içeriği tablosu: h(T) J/kg ve eğimi, 1 °C aralıkla */
  function isiIcerigi(cp) {
    const ALT = -100, UST = 4000, h = new Float64Array(UST - ALT + 1);
    for (let i = 1; i < h.length; i++) h[i] = h[i - 1] + cp(ALT + i - 0.5);
    const yer = (T) => Math.min(h.length - 2, Math.max(0, Math.floor(T - ALT)));
    return { h: (T) => { const i = yer(T); return h[i] + (h[i + 1] - h[i]) * (T - ALT - i); }, egim: (T) => { const i = yer(T); return h[i + 1] - h[i]; } };
  }

  /** girdi: {
        kaynak: {tip:'induksiyon', frekans_kHz, surus?:'akim'|'guc'} | {tip:'alev'},
                hedefT verildiğinde neyin sabit tutulacağı. 'akim' (varsayılan): bobin akımı, yani yüzeydeki alan
                şiddeti; çelik Curie sıcaklığını geçince çektiği güç kendiliğinden düşer. 'guc': güç denetimli jeneratör
        adimlar: [ {sure_s, guc_kW_cm2}              parçaya giren net güç
                 | {sure_s, hedefT}                  adım sonundaki yüzey sıcaklığı; gereken akım ya da güç bulunur
                 | {sure_s, h_W_m2K, ortamT} ],      soğutma; h sayı ya da [[yüzey °C, W/m²K], ...]; bekleme için guc_kW_cm2: 0
        geometri?: {tip:'levha', kalinlik_mm} | {tip:'silindir', cap_mm}   (yoksa yarı sonsuz; levha iki yüzden ısınır),
        ilkT?: 20,  donusum?: {A1, A3},  solidus?: °C,
        gecmis?: true (her andaki sıcaklıklar da dönsün),
        ozellik?: {k(T), cp(T), nufuz_mm(T)}  (sınama için),  dugum?: 200,  zamanAdimi?: adım başına 300 }
      çıktı: { derinlik_mm, T_enYuksek, T_son, t85_s, yuzey:{t_s, T, guc_kW_cm2}, adimlar:[{sure_s, guc_kW_cm2, yuzeyT, alan_kA_m}],
               emilen_J_cm2, depolanan_J_cm2, uyarilar, gecmis: yuzey.t_s anlarında derinlik_mm boyunca sıcaklık ya da null }.  t85_s: 800→500 °C süresi, inmediyse null.
               guc_kW_cm2 adımın ortalama gücüdür; alan_kA_m yalnız sabit akımda (etkin değer), yoksa null */
  function hesapla(girdi) {
    denetle(girdi);
    const { kaynak, geometri, ozellik = {}, ilkT = 20, dugum: N = 200, zamanAdimi: M = 300 } = girdi;
    const k = ozellik.k ?? isiIletkenligi, H = isiIcerigi(ozellik.cp ?? ozgulIsi);
    const enduksiyon = kaynak.tip === 'induksiyon', f = kaynak.frekans_kHz, akimla = enduksiyon && kaynak.surus !== 'guc';

    /* Ağ: yüzeyde sık, içeride seyrek. Isının ve akımın ulaşabileceğinin ötesinde ya da merkezde biter */
    const sure = girdi.adimlar.reduce((t, a) => t + a.sure_s, 0);
    const sicakNufuz = enduksiyon ? nufuzDerinligi(f, 1000, 0) / 1000 : 0;
    const yaricap = geometri?.tip === 'silindir' ? geometri.cap_mm / 2000 : Infinity;
    const yari = geometri?.tip === 'levha' ? geometri.kalinlik_mm / 2000 : yaricap;
    const L = Math.min(yari, 6 * Math.sqrt(1.6e-5 * sure) + 5 * sicakNufuz), SIK = 3;
    const yer = Float64Array.from({ length: N + 1 }, (_, i) => L * Math.expm1(SIK * i / N) / Math.expm1(SIK));
    const alan = yer.map((x) => Math.max(0, 1 - x / yaricap));      // birim yüzey alanı başına
    const en = Float64Array.from({ length: N }, (_, i) => yer[i + 1] - yer[i]);
    const kutle = en.map((e, i) => YOGUNLUK * e * (alan[i] + alan[i + 1]) / 2);

    /** Gücün hücrelere dağılımı, W/m². Akış δ(T, H) ile söner; H, akış = ρH²/δ eşitliğinden */
    function dagit(q, T) {
      const s = new Float64Array(N);
      let W = q, alanSiddeti = 1e5;
      for (let i = 0; i < N && W > 0; i++) {
        let d;
        if (ozellik.nufuz_mm) d = ozellik.nufuz_mm(T[i]) / 1000;
        else for (let tur = 0; tur < (i ? 2 : 12); tur++) {
          d = nufuzDerinligi(f, T[i], alanSiddeti) / 1000;
          alanSiddeti = Math.sqrt(W * d / ozdirenc(T[i]));
        }
        const kalan = i === N - 1 ? 0 : W * Math.exp(-2 * en[i] / d);
        s[i] = W - kalan;
        W = kalan;
      }
      return s;
    }

    const yuzeyNufuzu = (T, A) => (ozellik.nufuz_mm ? ozellik.nufuz_mm(T) : nufuzDerinligi(f, T, A)) / 1000;

    /** Bir adımı yürütür; durumu değiştirmez, yenisini döndürür.
        surucu: güç W/m², alanMi ise yüzeydeki alan şiddeti A/m */
    function yurut(durum, ad, surucu, alanMi = false) {
      let { T, yuzeyT } = durum;
      const anlar = [];
      const tepe = Float64Array.from(durum.tepe), t800 = [...durum.t800], t500 = [...durum.t500], iz = [];
      const h = ad.h_W_m2K, sogutma = h !== undefined, akis = enduksiyon || sogutma ? 0 : surucu;
      const a = new Float64Array(N), b = new Float64Array(N), c = new Float64Array(N), d = new Float64Array(N);
      let t0 = 0, giren = 0;
      for (let n = 1; n <= M; n++) {
        const t1 = ad.sure_s * (n / M) ** 2, dt = t1 - t0;
        const q = alanMi ? ozdirenc(yuzeyT) * surucu ** 2 / yuzeyNufuzu(yuzeyT, surucu) : surucu;
        const ic = enduksiyon && !sogutma && q > 0 ? dagit(q, T) : null;
        let Y = Float64Array.from(T), ys = yuzeyT, aki = akis;
        for (let tur = 0; tur < 40; tur++) {
          const kys = k((ys + Y[0]) / 2), G = sogutma ? 1 / (en[0] / (2 * kys) + 1 / isiGecisi(h, ys)) : 0;
          let sol = 0;
          for (let i = 0; i < N; i++) {
            const sag = i < N - 1 ? alan[i + 1] * k((Y[i] + Y[i + 1]) / 2) * 2 / (en[i] + en[i + 1]) : 0;
            const m = kutle[i] / dt, cp = H.egim(Y[i]);
            a[i] = -sol; c[i] = -sag;
            b[i] = m * cp + sol + sag + (i ? 0 : G);
            d[i] = m * (H.h(T[i]) - H.h(Y[i]) + cp * Y[i]) + (ic ? ic[i] : 0) + (i ? 0 : akis + (sogutma ? G * ad.ortamT : 0));
            sol = sag;
          }
          for (let i = 1; i < N; i++) { const m = a[i] / b[i - 1]; b[i] -= m * c[i - 1]; d[i] -= m * d[i - 1]; }
          let fark = 0, ust = 0;
          for (let i = N - 1; i >= 0; i--) {
            ust = (d[i] - (i < N - 1 ? c[i] * ust : 0)) / b[i];
            fark = Math.max(fark, Math.abs(ust - Y[i]));
            Y[i] = ust;
          }
          if (sogutma) aki = G * (ad.ortamT - Y[0]);
          ys = Y[0] + aki * en[0] / (2 * kys);
          if (fark < 1e-5) break;
        }
        giren += (ic ? q : aki) * dt;
        const gecis = (sinir, dizi, i, once, simdi) => {
          if (once > sinir && simdi <= sinir) dizi[i] = durum.t + t0 + dt * (once - sinir) / (once - simdi);
        };
        for (let i = 0; i <= N; i++) {
          const once = i ? T[i - 1] : yuzeyT, simdi = i ? Y[i - 1] : ys;
          tepe[i] = Math.max(tepe[i], simdi);
          gecis(800, t800, i, once, simdi); gecis(500, t500, i, once, simdi);
        }
        T = Y; yuzeyT = ys; t0 = t1;
        iz.push([durum.t + t1, ys, (ic ? q : aki) / 1e7]);
        if (girdi.gecmis) anlar.push(Float32Array.of(ys, ...Y));
        if (ys > ERIME + 200) break;        // güç aranırken boşuna sürdürme
      }
      return { T, yuzeyT, tepe, t800, t500, t: durum.t + ad.sure_s, giren, iz, anlar };
    }

    /** Adım sonunda yüzeyi hedefe getiren sabit güç (W/m²) ya da alan (A/m); yanlış nokta yöntemi, Illinois */
    function surucuBul(durum, ad) {
      const fark = (q) => yurut(durum, ad, q, akimla).yuzeyT - ad.hedefT;
      let q0 = 0, f0 = fark(0);
      if (f0 > 0) throw new RangeError(`hedefT: ${ad.hedefT} (yüzey güç verilmeden de bundan sıcak)`);
      let q1 = 40 * (ad.hedefT - durum.yuzeyT + 1) / Math.sqrt(1.1e-5 * ad.sure_s);
      if (akimla) q1 = Math.sqrt(q1 * yuzeyNufuzu(1000, 0) / ozdirenc(1000));      // aynı güce karşılık gelen alan
      let f1 = fark(q1);
      while (f1 < 0) { q0 = q1; f0 = f1; q1 *= 2; f1 = fark(q1); }
      for (let i = 0, yon = 0; i < 60; i++) {
        const q = (q0 * f1 - q1 * f0) / (f1 - f0), y = fark(q);
        if (Math.abs(y) < 0.02) return q;
        if (y > 0) { q1 = q; f1 = y; if (yon === 1) f0 /= 2; yon = 1; }
        else { q0 = q; f0 = y; if (yon === -1) f1 /= 2; yon = -1; }
      }
      throw new Error('güç bulunamadı');
    }

    const bos = () => new Array(N + 1).fill(null);
    let durum = { T: new Float64Array(N).fill(ilkT), yuzeyT: ilkT, tepe: new Float64Array(N + 1).fill(ilkT), t800: bos(), t500: bos(), t: 0 };
    const yuzey = { t_s: [0], T: [ilkT], guc_kW_cm2: [0] }, gecmis = [new Float32Array(N + 1).fill(ilkT)];
    let emilen = 0;
    const adimlar = girdi.adimlar.map((ad) => {
      const alanMi = akimla && ad.hedefT !== undefined;
      const q = ad.h_W_m2K !== undefined ? 0 : ad.hedefT !== undefined ? surucuBul(durum, ad) : ad.guc_kW_cm2 * 1e7;
      durum = yurut(durum, ad, q, alanMi);
      if (durum.tepe[0] > ERIME) throw new RangeError(`yüzey ${ERIME} °C'yi aştı: güç ya da süre fazla`);
      emilen += durum.giren;
      gecmis.push(...durum.anlar);
      for (const [t, T, g] of durum.iz) { yuzey.t_s.push(t); yuzey.T.push(T); yuzey.guc_kW_cm2.push(g); }
      return { sure_s: ad.sure_s, guc_kW_cm2: (alanMi ? durum.giren / ad.sure_s : q) / 1e7, yuzeyT: durum.yuzeyT, alan_kA_m: alanMi ? q / 1000 : null };
    });

    const uyarilar = [], uyar = (kod) => uyarilar.push({ kod }), enSicak = durum.tepe[0];
    if (girdi.donusum) {
      if (enSicak < girdi.donusum.A1) uyar('ostenit_yok');
      else if (enSicak < girdi.donusum.A3 + HIZLI_KAYMA.A3) uyar('yuzey_sinirda');
      const i = yuzey.T.indexOf(Math.max(...yuzey.T));
      if (enSicak >= girdi.donusum.A1 && i > 0 && (yuzey.T[i] - ilkT) / yuzey.t_s[i] > HIZ_SINIRI) uyar('cok_hizli');
    }
    if (girdi.solidus !== undefined && enSicak > girdi.solidus - SOLIDUS_PAYI) uyar('asiri_isinma');
    if (enSicak > OZELLIK_UST) uyar('ozellik_disi');
    if (yari < 2 * sicakNufuz) uyar('ince_parca');
    if (!enduksiyon) uyar('alev_olculmedi');

    return {
      derinlik_mm: [0, ...Array.from(en, (e, i) => 1000 * (yer[i] + e / 2))],
      T_enYuksek: Array.from(durum.tepe), T_son: [durum.yuzeyT, ...durum.T],
      t85_s: durum.t500.map((t, i) => t !== null && durum.t800[i] !== null && t > durum.t800[i] ? t - durum.t800[i] : null),
      yuzey, adimlar, uyarilar, gecmis: girdi.gecmis ? gecmis : null,
      emilen_J_cm2: emilen / 1e4,
      depolanan_J_cm2: durum.T.reduce((t, x, i) => t + kutle[i] * (H.h(x) - H.h(ilkT)), 0) / 1e4,
    };
  }

  return { isiIletkenligi, ozgulIsi, ozdirenc, bagilGecirgenlik, nufuzDerinligi, donusumSicakliklari, hesapla, sicaklikDerinligi, sertlesmeBandi, UYARILAR, HIZLI_KAYMA, DERINLIK_PAYI };
})();
