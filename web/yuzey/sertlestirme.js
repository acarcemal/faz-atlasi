/* Yüzey sertleştirmenin tamamı: ısıtma ya da karbürleme + su verme + mikroyapı ve sertlik.
   Karburleme, Isitma ve Cct çekirdeklerini birleştirir; DOM'a dokunmaz, tek bir global açar (Sertlestirme).
   Önce yüklenmesi gerekenler: mikroyapi/model.js, soguma/cct.js, yuzey/karburleme.js, yuzey/isitma.js
   Model, kaynaklar ve ölçümlerden sapmalar: docs/superpowers/specs/2026-12-22-yuzey-ekrani-design.md
   Birimler: mm, s, °C, ağırlık %, HV. */
'use strict';
window.Sertlestirme = (() => {
  /** Soğutma ortamları: h yüzey sıcaklığına göre W/m²K. Hepsi ölçülmüş eğri ya da değer. */
  const ORTAM = {
    // Ø25,4 mm çubuk, 24 °C su, ~1,2 m/s: ISIJ Int. 54 (2014) 1396
    su: { h: 7200, T: 24 },
    // QuenchWay 125 B, 130 °C, 0,2 m/s: Aronsson Rindby & Sahlin, Chalmers 2012, Şekil 13 (eğrinin çizim verisi)
    yag: { T: 130, h: [[169, 309], [202, 398], [235, 451], [291, 540], [358, 567], [366, 771], [380, 1162], [390, 993], [406, 1677], [439, 1686], [449, 2245], [471, 3107], [519, 3187], [585, 2218], [639, 1224], [668, 549], [691, 584], [702, 860], [738, 522], [762, 877], [798, 433]] },
    // %2–6 PAG, 25 °C, fıskiye, Ø10 mm: Farrera Buenrostro, Mater. Res. Express 11 (2024) 016515, Şekil 7; 12 eğrinin ortalaması
    polimer: { T: 25, h: [[150, 37400], [200, 24400], [250, 16900], [300, 12800], [400, 9300], [500, 7400], [600, 6900], [700, 4900], [800, 1400], [850, 500]] },
    // Durgun hava: ışınım (yayıcılık 0,8) + doğal taşınım (10 W/m²K). Yalnız başlangıç (normalize) yapısı için
    hava: { T: 20, h: [100, 200, 300, 400, 500, 600, 700, 800, 900].map((T) => [T, 10 + 0.8 * 5.67e-8 * ((T + 273.15) ** 4 - 293.15 ** 4) / (T - 20)]) },
  };
  const CHD_HV = 550, SHD_ORANI = 0.8;           // ISO 18203: karbürlemede 550 HV; indüksiyon ve alevde en az yüzey sertliğinin %80'i
  const PAY = { karburleme: 0.25, induksiyon: 0.2, alev: null };
  const FIRIN_HIZI = 30 / 3600;                  // °C/s: kapalı fırında saatte 30 °C (varsayım)
  const NOKTA = 40, SU_VERME_ALT = 810;

  const UYARILAR = {
    // Mn 1,0 yerine 1,25 iken derinliğe etkisi %5'in altında; ağır aşımı Cct'nin kendi sınırı yakalar
    difuzyon_bilesim_disi: { tr: 'Bileşim, karbon difüzyonu bağıntısının türetildiği aralığı aşıyor (Mn en çok %1,0). Az aşımda etkisi küçüktür.', en: 'Composition exceeds the range the carbon diffusion equation was derived from (Mn up to 1.0 %). A small excess has little effect.' },
    cekirdek_ferrit: { tr: 'Su verme sıcaklığı çekirdeğin A3 sıcaklığının altında: çekirdekte ferrit kalır, gerçek çekirdek hesaplanandan yumuşak olur.', en: 'The quench temperature is below A3 of the core: ferrite remains there, so the real core is softer than calculated.' },
    sogutma_yavas: { tr: 'Bu soğutma, yüzeyi tam sertleştirmeye yetmiyor: martenzitin yanında daha yumuşak yapılar oluşuyor. Daha hızlı soğutma, daha ince parça ya da alaşımı yüksek çelik gerekir.', en: 'This quench is too slow to harden the surface fully: softer structures form beside martensite. A faster quench, a thinner part or a more alloyed steel is needed.' },
    // Ø25,4 mm 1045, su: merkezde ölçülen martenzit %6, hesap %34 (ISIJ Int. 54, 2014, 1396)
    cekirdek_alasimsiz: { tr: 'Alaşımsız çelikte hesap, çekirdekte gerçekte olandan fazla martenzit bulabilir: çekirdek buradaki sayıdan yumuşak olabilir.', en: 'In unalloyed steel the calculation can find more martensite in the core than really forms: the core may be softer than the number here.' },
    yuksek_karbon_isitma: { tr: '%0,7’den çok karbonlu çelikte karbürlerin çözünmesi zaman alır. Hesap bunu göstermez.', en: 'Above 0.7 % C the carbides need time to dissolve. The calculation does not include this.' },
    hizli_isitma_serti: { tr: 'Hızlı ısıtılan yüzeylerde ölçülen sertlik, bu hesabın verdiğinden yüksek çıkabilir (42CrMo4 ile yapılan bir deneyde 750–900 HV ölçülmüş).', en: 'Rapidly heated surfaces can be harder than calculated here (750–900 HV was measured in one study on 42CrMo4).' },
    sogutma_hic: { tr: 'Bu soğutma yüzeyi sertleştirmiyor: martenzit neredeyse hiç oluşmuyor, yumuşak yapılar oluşuyor. Daha hızlı soğutma, daha ince parça ya da alaşımı yüksek çelik gerekir.', en: 'This quench does not harden the surface: almost no martensite forms, only softer structures. A faster quench, a thinner part or a more alloyed steel is needed.' },
    islah_yumusama: { tr: 'Sertleşen bölgenin hemen altında ıslah edilmiş çelik fazla temperlenip yumuşar. Bu dar bölge hesaplanmadı.', en: 'Just below the hardened zone the prehardened steel is over-tempered and softens. This narrow zone is not calculated.' },
  };
  // Bu uyarılardan biri varsa derinlik ve sertlik tek sayı olarak güvenilmez
  const GUVENSIZ = ['yuksek_karbon_isitma', 'ostenit_yok', 'yuzey_sinirda', 'cok_hizli', 'ince_parca', 'ozellik_disi', 'karbur_agi', 'tam_ostenit_degil', 'sicaklik_disi', 'bilesim_disi', 'karbon_disi'];

  const yarisi = (g) => (g.tip === 'silindir' ? g.cap_mm : g.kalinlik_mm) / 2;
  const oku = (x, y, z) => {
    let i = 1;
    while (i < x.length - 1 && x[i] < z) i++;
    const w = Math.min(1, Math.max(0, (z - x[i - 1]) / (x[i] - x[i - 1])));
    return y[i - 1] + (y[i] - y[i - 1]) * w;
  };
  /** t85 dizisinden derinliğe göre soğuma hızı. 800 °C'ye çıkmayan yer en yakın geçerli noktanın hızını alır */
  function hizFonksiyonu({ derinlik_mm, t85_s }) {
    const gecerli = derinlik_mm.map((x, i) => [x, t85_s[i]]).filter((p) => p[1] !== null);
    if (!gecerli.length) return () => null;
    const x = gecerli.map((p) => p[0]), v = gecerli.map((p) => Math.log(Cct.hizT85(p[1])));
    return (z) => Math.exp(x.length > 1 ? oku(x, v, z) : v[0]);
  }
  const suYeter = (s) => s.t85_s.every((t, i) => t !== null || !(s.T_enYuksek[i] > 800));

  /** gecmis: true ile yapılmış ısı hesabından bir derinliğin soğuma eğrisi */
  const egriFonksiyonu = (s) => (x) => ({ t_s: s.yuzey.t_s, T: s.gecmis.map((an) => oku(s.derinlik_mm, an, x)) });
  function sogut({ geometri, ilkT, ortam }, yeter, gecmis) {
    const o = ORTAM[ortam];
    if (!o) throw new RangeError(`ortam: ${ortam}`);
    for (let sure_s = ortam === 'hava' ? 600 : 20 + yarisi(geometri) ** 2 / 8, i = 0; i < 12; i++, sure_s *= 2) {
      const s = Isitma.hesapla({ kaynak: { tip: 'alev' }, geometri, ilkT, adimlar: [{ sure_s, h_W_m2K: o.h, ortamT: o.T }], dugum: 80, gecmis });
      if (yeter(s, o)) return s;
    }
    throw new RangeError('parça soğumadı');
  }
  /** Baştan sona aynı sıcaklıktaki parçanın soğutulması: derinlik (mm) -> 800–500 °C ortalama hızı (°C/s) */
  const sogutma = (g) => hizFonksiyonu(sogut(g, suYeter, false));
  /** Aynı parçanın CCT diyagramına çizilecek soğuma eğrileri, merkez 200 °C'ye (sıcak ortamda ortamın 40 °C üstüne) inene kadar.
      ortam ayrıca 'hava' ve 'firin' olabilir. çıktı: { hiz(x) °C/s, egri(x): { t_s, T } } */
  function sogumaEgrileri(g) {
    if (g.ortam === 'firin') return { hiz: () => FIRIN_HIZI, egri: () => ({ t_s: [0, (g.ilkT - 20) / FIRIN_HIZI], T: [g.ilkT, 20] }) };
    const s = sogut(g, (q, o) => suYeter(q) && q.T_son[q.T_son.length - 1] <= Math.max(200, o.T + 40), true);
    return { hiz: hizFonksiyonu(s), egri: egriFonksiyonu(s) };
  }

  /** Yapısı ve sertliği bilinen iki parçanın karışımı; w: birincinin payı */
  function karistir(w, a, b) {
    const oran = {};
    for (const k of ['ferrit', 'perlit', 'beynit', 'martenzit', 'kalinti', 'baslangic']) oran[k] = w * (a?.oran[k] || 0) + (1 - w) * (b?.oran[k] || 0);
    return oran;
  }
  function suVerilmis(bilesim, hiz_C_s) {
    const h = Cct.hesapla(bilesim, { hiz_C_s });
    return { ...h, ...Cct.bant(bilesim, { hiz_C_s }) };
  }

  /** İçten dışa, sertliğin sınıra ilk ulaştığı yer; yüzey bile yumuşaksa 0, çekirdek de sertse null */
  function sinirDerinligi(noktalar, cekirdek, sinir) {
    if (cekirdek.HV >= sinir) return null;
    if (noktalar[0].HV < sinir) return 0;
    const d = Cct.sertlikDerinligi({ derinlik_mm: [...noktalar.map((n) => n.x), cekirdek.x], HV: [...noktalar.map((n) => n.HV), cekirdek.HV] }, sinir);
    return d === null ? 0 : d;
  }

  function isitmali(g, uyar) {
    const { bilesim, geometri, donusum: D, taban = { tip: 'normalize' } } = g, o = ORTAM[g.ortam];
    if (!D) throw new RangeError('donusum: bu bileşim için A1 ve A3 gerekli');
    if (taban.tip === 'islah' ? !(taban.HV >= 100 && taban.HV <= 700) : taban.tip !== 'normalize') throw new RangeError(`taban: ${JSON.stringify(taban)}`);
    const yari = yarisi(geometri), kaynak = g.yontem === 'alev' ? { tip: 'alev' } : { tip: 'induksiyon', frekans_kHz: g.frekans_kHz };
    let s;
    for (let sogut = 10 + Math.min(yari ** 2 / 8, 30 * g.sure_s), i = 0; i < 6; i++, sogut *= 3) {
      s = Isitma.hesapla({ kaynak, geometri, donusum: D, solidus: g.solidus, dugum: 120, zamanAdimi: 200, gecmis: true,
        adimlar: [{ sure_s: g.sure_s, hedefT: g.T }, { sure_s: sogut, h_W_m2K: o.h, ortamT: o.T }] });
      if (suYeter(s)) break;
    }
    s.uyarilar.forEach((u) => uyar(u.kod));
    if (g.yontem === 'induksiyon' && s.T_enYuksek[0] >= D.A3) uyar('hizli_isitma_serti');
    if (bilesim.C > 0.7) uyar('yuksek_karbon_isitma');
    let ham;
    if (taban.tip === 'islah') {
      ham = { HV: taban.HV, alt: taban.HV, ust: taban.HV, oran: { baslangic: 1 } }; uyar('islah_yumusama');
    } else {
      ham = suVerilmis(bilesim, sogutma({ geometri, ilkT: 870, ortam: 'hava' })(yari));
    }
    const hiz = hizFonksiyonu(s), K = Isitma.HIZLI_KAYMA;
    // Aralık: ölçümle sınanmış durumda derinlik payı (±%20) kadar kaydırılmış eğri. Sınanmamışsa daha geniş: altta hızlı ısıtmada
    // yukarı kayan A1 ve A3, üstte A1'i geçen her yer sertleşmiş sayılır
    const dar = g.yontem === 'induksiyon' && bilesim.C <= 0.7 && !s.uyarilar.some((u) => GUVENSIZ.includes(u.kod)), P = PAY.induksiyon;
    const pay = (T, A1, A3) => Math.min(1, Math.max(0, (T - A1) / Math.max(1, A3 - A1)));
    const nokta = (x) => {
      const T = oku(s.derinlik_mm, s.T_enYuksek, x), w = pay(T, D.A1, D.A3);
      const Tx = (z) => oku(s.derinlik_mm, s.T_enYuksek, Math.min(z, yari)), wUst = dar ? pay(Tx(x / (1 + P)), D.A1, D.A3) : T >= D.A1 ? 1 : 0;
      if (T < D.A1 && !wUst) return { x, T, C: bilesim.C, hiz_C_s: null, ostenit: 0, HV: ham.HV, alt: ham.alt, ust: ham.ust, oran: karistir(0, null, ham) };
      const v = hiz(x) ?? hiz(0), q = suVerilmis(bilesim, v), a = dar ? pay(Tx(x / (1 - P)), D.A1, D.A3) : pay(T, D.A1 + K.A1, D.A3 + K.A3), HV = w * q.HV + (1 - w) * ham.HV;
      return { x, T, C: bilesim.C, hiz_C_s: v, ostenit: w, HV, oran: karistir(w, q, ham),
        alt: Math.min(a * q.alt + (1 - a) * ham.alt, HV), ust: Math.max(wUst * q.ust + (1 - wUst) * ham.ust, HV) };
    };
    const son = Math.min(yari, Math.max(0.5, 2.2 * Isitma.sicaklikDerinligi(s, D.A1)));
    return { nokta, son, ek: { egri: egriFonksiyonu(s), t_s: s.yuzey.t_s, yuzeyT: s.yuzey.T, guc_kW_cm2: s.adimlar[0].guc_kW_cm2 } };
  }

  function karbonlu(g, uyar) {
    const { bilesim, geometri, adimlar, suVermeT } = g, { C: C0, ...alas } = bilesim;
    if (!(suVermeT >= SU_VERME_ALT && suVermeT <= 1100)) throw new RangeError(`suVermeT: ${suVermeT}`);
    const k = Karburleme.hesapla({ bilesim, geometri, adimlar, sinirVerisi: g.sinirVerisi });
    k.uyarilar.forEach((u) => uyar(u.kod === 'bilesim_disi' ? 'difuzyon_bilesim_disi' : u.kod));
    if (g.donusum && suVermeT < g.donusum.A3) uyar('cekirdek_ferrit');
    const hiz = sogutma({ geometri, ilkT: suVermeT, ortam: g.ortam }), kd = Karburleme.esikDerinligi(k, 0.35), yari = yarisi(geometri);
    const karbon = (x) => oku(k.derinlik_mm, k.karbon, x), P = PAY.karburleme;
    let egriler = null;       // yalnız CCT diyagramı istenince hesaplanır
    const nokta = (x) => {
      const C = karbon(x), v = hiz(x), q = suVerilmis({ ...alas, C }, v);
      // aralık, karbon derinliğinin payını da içerir
      const yan = [karbon(x / (1 - P)), karbon(x / (1 + P))].map((c) => (Math.abs(c - C) < 0.005 ? q : Cct.bant({ ...alas, C: c }, { hiz_C_s: v })));
      return { x, C, T: suVermeT, hiz_C_s: v, ostenit: 1, HV: q.HV, alt: Math.min(q.alt, ...yan.map((y) => y.alt)), ust: Math.max(q.ust, ...yan.map((y) => y.ust)), oran: karistir(1, q, null), uyarilar: q.uyarilar };
    };
    return { nokta, son: Math.min(yari, Math.max(0.5, 2.2 * (kd || Karburleme.esikDerinligi(k, (C0 + k.yuzeyC) / 2) || 1))), ek: { egri: (x) => (egriler ??= sogumaEgrileri({ geometri, ilkT: suVermeT, ortam: g.ortam })).egri(x), karbonDerinligi_mm: kd, yuzeyC: k.yuzeyC } };
  }

  /** girdi: { yontem: 'karburleme'|'induksiyon'|'alev', bilesim, geometri: {tip:'silindir',cap_mm}|{tip:'levha',kalinlik_mm},
        ortam: 'su'|'yag'|'polimer', donusum: {A1, A3} (karbürlemede isteğe bağlı),
        karbürleme: adimlar [{T, sure_saat, Cp}], suVermeT, sinirVerisi?
        indüksiyon/alev: T (yüzey), sure_s, frekans_kHz (indüksiyon), taban: {tip:'normalize'}|{tip:'islah', HV}, solidus? }
      çıktı: { noktalar: [{x, T, C, hiz_C_s, ostenit, HV, alt, ust, oran}], cekirdek (aynı biçim, merkez), nokta(x),
               derinlik_mm (0: sertleşmedi, null: çekirdeğe kadar sert), sinirHV, egri(x): soğuma eğrisi { t_s, T } (indüksiyon ve alevde ısıtma da içinde), pay (derinliğin oransal hata payı ya da null),
               uyarilar, guvenilmez, karbürlemede karbonDerinligi_mm ve yuzeyC }.  Sertlikler menevişten öncedir. */
  function hesapla(girdi) {
    if (!(girdi.yontem in PAY)) throw new RangeError(`yontem: ${girdi.yontem}`);
    if (!['su', 'yag', 'polimer'].includes(girdi.ortam)) throw new RangeError(`ortam: ${girdi.ortam}`);
    if (!(yarisi(girdi.geometri) > 0)) throw new RangeError('geometri');
    const kodlar = new Set(), uyar = (kod) => kodlar.add(kod), karbur = girdi.yontem === 'karburleme';
    const { nokta, son, ek } = (karbur ? karbonlu : isitmali)(girdi, uyar);
    Cct.hesapla(girdi.bilesim, { hiz_C_s: 30 }).uyarilar.forEach((u) => uyar(u.kod));
    const noktalar = Array.from({ length: NOKTA + 1 }, (_, i) => nokta(son * i / NOKTA)), cekirdek = nokta(yarisi(girdi.geometri));
    const sert0 = noktalar[0].oran.martenzit + noktalar[0].oran.kalinti;
    if (noktalar[0].ostenit === 1 && sert0 < 0.9) uyar(sert0 < 0.1 ? 'sogutma_hic' : 'sogutma_yavas');
    const { Cr = 0, Mo = 0, Ni = 0 } = girdi.bilesim;
    if (Cr + Mo + Ni < 0.4 && cekirdek.ostenit > 0 && cekirdek.oran.martenzit > 0.05) uyar('cekirdek_alasimsiz');
    noktalar.forEach((n) => (n.uyarilar || []).forEach((u) => uyar(u.kod)));
    const sinirHV = karbur ? CHD_HV : SHD_ORANI * noktalar[0].HV, yuzey = noktalar[0].oran, sertlesti = karbur || yuzey.martenzit + yuzey.kalinti >= 0.5;
    if (!sertlesti) kodlar.delete('islah_yumusama');   // sertleşen bölge yoksa altı da yoktur
    const uyarilar = [...kodlar].map((kod) => ({ kod })), guvenilmez = uyarilar.some((u) => GUVENSIZ.includes(u.kod));
    return { noktalar, cekirdek, nokta, sinirHV, derinlik_mm: sertlesti ? sinirDerinligi(noktalar, cekirdek, sinirHV) : 0,
      pay: guvenilmez ? null : PAY[girdi.yontem], uyarilar, guvenilmez, ...ek };
  }

  /** Bir noktanın mikroyapı resmi için MIKRO tarifleri: [{ad, pay, tarif}], paylar toplamı 1.
      Yapıların miktarı hesaptan, yan yana dizilişi temsilidir */
  function tarifler(n, bilesim) {
    const { C: _, ...alas } = bilesim, o = n.oran, m = o.martenzit + o.kalinti, fp = o.ferrit + o.perlit, C = n.C, sonuc = [];
    if (m > 0) sonuc.push({ ad: 'martenzit', pay: m, tarif: { ...MIKRO.tarif('martenzit', { C, alas }), kalinti: o.kalinti / m, kalintiSu: o.kalinti / m } });
    if (o.beynit > 0) sonuc.push({ ad: 'beynit', pay: o.beynit, tarif: MIKRO.tarif('beynit', { C, alas }) });
    if (fp > 0) {
      const t = MIKRO.tarif('perlitInce', { C, alas, we: 0.77 });
      sonuc.push({ ad: 'ferritPerlit', pay: fp, tarif: { ...t, pro: o.ferrit > 1e-6 ? 'ferrit' : null, perlit: o.perlit / fp } });
    }
    if (o.baslangic > 0) sonuc.push({ ad: 'islah', pay: o.baslangic, tarif: MIKRO.tarif('martenzit', { C, alas, temper: 600 }) });
    return sonuc;
  }

  return { hesapla, sogutma, sogumaEgrileri, tarifler, ORTAM, UYARILAR, GUVENSIZ, SU_VERME_ALT };
})();
