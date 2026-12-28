'use strict';
/* Aşama 2 — "Detay" modu (empirik).
   - Alaşım etkisi: hesaplanan ikili Fe–C sınırlarının üstüne Andrews (1965) alaşım
     katsayıları eklenir. Alaşım sıfırken her şey CALPHAD değeriyle birebir aynıdır.
   - Ötektoid karbon kayması: Bain diyagramından okunmuş yaklaşık doğrusal eğimler
     (Andrews'in Ac1/Ac3 katsayıları Mo, V, Si için ters yön veriyor).
   - Ms: Andrews doğrusal formülü; kalıntı östenit: Koistinen–Marburger;
     martenzit sertliği: Hodge–Orehoski; sertleşebilirlik: ASTM A255 (Grossmann DI).
   app.js'teki globalleri (st, el, sx, sy, svg, M, W, H, INV, POLY, fmt, ...) kullanır. */

const ELEMENTLER = [
  // sembol, ad, Andrews geçerlilik üst sınırı (yaklaşık), ötektoid C eğimi (%C / %element)
  { s: 'Mn', ad: t('el.Mn'), max: 2.0, eut: -0.07, tip: 'γ' },
  { s: 'Si', ad: t('el.Si'), max: 1.5, eut: -0.09, tip: 'α' },
  { s: 'Cr', ad: t('el.Cr'), max: 5.0, eut: -0.09, tip: 'α' },
  { s: 'Ni', ad: t('el.Ni'), max: 5.0, eut: -0.06, tip: 'γ' },
  { s: 'Mo', ad: t('el.Mo'), max: 1.0, eut: -0.17, tip: 'α' },
  { s: 'V',  ad: t('el.V'),  max: 0.3, eut: -0.30, tip: 'α' },
  { s: 'W',  ad: t('el.W'),  max: 4.0, eut: -0.08, tip: 'α' },
  { s: 'Cu', ad: t('el.Cu'), max: 1.0, eut: -0.05, tip: 'γ' },
];

/* Kutuya yazılabilecek en yüksek değerler: çeliklerde görülenin biraz üstü */
const ALAS_UST = { Mn: 30, Si: 6, Cr: 35, Ni: 40, Mo: 12, V: 10, W: 20, Cu: 6 };

// hazır çelikler artık kütüphanede: veri/celikler.js (hesap/celik_kutuphanesi.py)

const BANTLAR = [
  { k: 'tavlama', ad: t('bant.tavlama'), renk: 'var(--bant-tavlama)', aciklama: t('bant.tavlama.a') },
  { k: 'normal',  ad: t('bant.normal'),  renk: 'var(--bant-normal)',  aciklama: t('bant.normal.a') },
  { k: 'kuresel', ad: t('bant.kuresel'), renk: 'var(--bant-kuresel)', aciklama: t('bant.kuresel.a') },
  { k: 'gerilim', ad: t('bant.gerilim'), renk: 'var(--bant-gerilim)', aciklama: t('bant.gerilim.a') },
];

const ORTAMLAR = {
  firin: t('ortam.firin'),
  hava:  t('ortam.hava'),
  yag:   t('ortam.yag'),
  su:    t('ortam.su'),
};

st.detay = false;
st.alas = Object.fromEntries(ELEMENTLER.map((e) => [e.s, 0]));
st.ortam = 'su';
st.bant = { tavlama: true, normal: true, kuresel: false, gerilim: false };

/* ---------- ikili (hesaplanan) eğriler ---------- */
function egri(noktalar) {
  // (C, T) noktalarından C'ye göre doğrusal ara değer
  const p = noktalar.slice().sort((a, b) => a[0] - b[0]);
  return (C) => {
    if (C <= p[0][0]) return p[0][1];
    if (C >= p[p.length - 1][0]) return p[p.length - 1][1];
    let lo = 0, hi = p.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m][0] <= C) lo = m; else hi = m; }
    const [c0, t0] = p[lo], [c1, t1] = p[hi];
    return c1 === c0 ? t0 : t0 + (C - c0) / (c1 - c0) * (t1 - t0);
  };
}
const A3_HESAP = egri(POLY.find((P) => key(P.p) === 'A+G').sag);
const ACM_HESAP = egri(POLY.find((P) => key(P.p) === 'G+C').sol);
const A1_H = INV.otektoid.T, WE_H = INV.otektoid.G, T0_H = INV.Fe_alfa_gama.T, GMAX_H = INV.otektik.G;
// katılaşma başlangıcı (solidus): ikili hesapta sıvının ilk göründüğü sıcaklık, 0,01 % C adımla
const SOLIDUS_H = egri(Array.from({ length: Math.round(GMAX_H * 100) + 1 }, (_, i) => {
  const C = i / 100;
  for (const r of D.rows) {
    const b = r.r.find((q) => C >= q.x[0] && C <= q.x[1]);
    if (b && b.p.includes('L')) return [C, r.T];
  }
  return [C, D.meta.T_max];
}));
const SOLIDUS_PAYI = 100;   // ısıl işlem üst sınırı katılaşma başlangıcının en az bu kadar altında (aşırı ısınma / yanma)
const GERILIM_PAYI = 20;    // gerilim giderme üst sınırı A1'in en az bu kadar altında

/* ---------- alaşımlı model ---------- */
function model(a = st.alas) {
  const dA1 = -10.7 * a.Mn - 16.9 * a.Ni + 29.1 * a.Si + 16.9 * a.Cr + 6.38 * a.W;
  const dA3 = -30 * a.Mn - 11 * a.Cr - 15.2 * a.Ni + 44.7 * a.Si + 104 * a.V + 31.5 * a.Mo + 13.1 * a.W - 20 * a.Cu;
  const we = Math.max(0.25, WE_H + ELEMENTLER.reduce((t, e) => t + e.eut * a[e.s], 0));
  const A1 = A1_H + dA1;
  const T0 = Math.max(T0_H + dA3, A1 + 20);
  const gmax = GMAX_H * we / WE_H;
  const A3 = (C) => C >= we ? A1 : A1 + (A3_HESAP(C * WE_H / we) - A1_H) * (T0 - A1) / (T0_H - A1_H);
  const Acm = (C) => {
    if (C <= we) return A1;
    const s = Math.min(GMAX_H, WE_H + (C - we) * (GMAX_H - WE_H) / (gmax - we));
    return ACM_HESAP(s) + dA1;
  };
  const alasimli = ELEMENTLER.some((e) => a[e.s] > 0);
  return { dA1, dA3, we, A1, T0, gmax, A3, Acm, alasimli };
}

const msHesap = (C, a = st.alas) => MIKRO.ms(C, a);
/** Karbürlerin karbonu (% ağırlık); fazın kendi karbonu hesapta yazmıyorsa kullanılır. Hazır kesitlerin ızgarasındaki ortalamalar */
const KARBUR_C = { C: 6.65, K7: 8.7, K23: 5.3, K6: 2.1, MC: 14, M2C: 5.5 };
/** Su verme sıcaklığında östenitte çözünen karbon, kesitin faz oranlarından. Bölge sınırı bunun yerine geçmez: alaşım karbürü olan
    çelikte östenitin karbonu kesitin düzleminde değildir (60WCrV8: sınır %0,05, östenitin kendi karbonu %0,55). Oran yoksa null. */
function kesitCozunen(C, T) {
  if (!KAYNAK.alt || (KAYNAK.alt.K.api && !API.yerel)) return null;
  const l = KAYNAK.alt.oranlar(C, T).fazlar, g = l.find((x) => x.f === 'G');
  if (!g || !g.oran || l.some((x) => x.oran == null)) return null;
  const kb = l.filter((x) => KARBURLER.includes(x.f)), kalan = kb.reduce((s, x) => s + x.oran, 0);
  const cg = g.w != null ? g.w : (C - kb.reduce((s, x) => s + x.oran * KARBUR_C[x.f], 0)) / (1 - kalan);
  return { C: Math.min(Math.max(cg, 0.001), C), kalan };   // karbonun hepsi karbüre bağlansa da CCT hesabı 0 kabul etmez
}
/** Su verme sıcaklığında (önerilen sertleştirme aralığının ortası) östenitte çözünmüş karbon ve çözünmeden kalan karbür payı.
    Hiperötektoid çelik (100Cr6 gibi) A1 üstünden sertleştirilir: karbonun hepsi çözünmez, martenziti çözünen kısım belirler. */
function suVermeKarbonu(C, m, k) {
  const ps = paslanmazCelik();
  if (ps && ps.kendiC && ps.sinif === 'martensitic_stainless' && ps.veri && ps.veri[1020]) return MIKRO.pasOstenit(ps.n, ps.veri[1020], 1020);
  if (k.ae3 == null) return { C, kalan: 0 };
  const sr = sertlestirmeAraligi(C, k), T = sr ? (sr.T[0] + sr.T[1]) / 2 : k.ae3 + 40;
  let Cd = null;
  const kesitten = kesitCozunen(C, T);
  if (kesitten) return { ...kesitten, T };
  if (KAYNAK.alt) {
    const karburlu = (r) => r.p.some((f) => KARBURLER.includes(f) && f !== 'MC'), regs = KAYNAK.alt.bolgeler(T);
    if (karburlu(bolgeBul(regs, C))) for (const r of regs) if (r.x[1] <= C + 1e-9 && r.p.includes('G') && !karburlu(r)) Cd = r.x[1];
  } else if (C > m.we && m.Acm(C) > T) {
    let lo = m.we, hi = C;
    for (let i = 0; i < 40; i++) { const o = (lo + hi) / 2; if (m.Acm(o) > T) hi = o; else lo = o; }
    Cd = lo;
  }
  return { ...MIKRO.cozunen(C, Cd), T };
}
/** Kütüphaneden seçili çelik paslanmaz (ya da Fe-Ni) ise sınıfı, bileşimi ve önceden hesaplanmış fazları (mikroyapi/paslanmaz.js); değilse null.
    Hesap çeliğin kendi karbonu içindir: kendiC, diyagramda başka bir karbon seçilmediğini söyler. */
function paslanmazCelik() {
  if (!st.celik || st.celik.tur !== 'api' || !API_CELIK || API_CELIK.id !== st.celik.id || !MIKRO.PAS_SINIF.includes(API_CELIK.steel_class)) return null;
  const n = Object.fromEntries(API_CELIK.composition.map((x) => [x.element, x.nominal || 0]));
  return { sinif: API_CELIK.steel_class, n, veri: PASLANMAZ[API_CELIK.id], kendiC: st.celik.C == null || Math.abs(st.C - st.celik.C) < 0.0006 };
}
function martenzitHRC(C) {
  if (C > 0.6) return null;
  const x = C;
  return 35.395 + 6.990 * x + 312.330 * x ** 2 - 821.744 * x ** 3 + 1015.479 * x ** 4 - 538.346 * x ** 5;
}
/** ASTM A255 ideal kritik çap (mm), ASTM tane boyutu 7 */
function DIhesap(C, a = st.alas) {
  let b;
  const c = Math.min(C, 0.9);
  if (c <= 0.39) b = 0.54 * c;
  else if (c <= 0.55) b = 0.171 + 0.001 * c + 0.265 * c * c;
  else if (c <= 0.65) b = 0.115 + 0.268 * c - 0.038 * c * c;
  else if (c <= 0.75) b = 0.143 + 0.2 * c;
  else b = 0.062 + 0.409 * c - 0.135 * c * c;
  const fMn = a.Mn <= 1.2 ? 1 + 3.3333 * a.Mn : 5.1 * a.Mn - 1.12;
  const f = fMn * (1 + 0.7 * a.Si) * (1 + 0.363 * a.Ni) * (1 + 2.16 * a.Cr) * (1 + 3.0 * a.Mo) * (1 + 1.73 * a.V) * (1 + 0.365 * a.Cu);
  return b * f * 25.4;
}

/** Kritik sıcaklıklar: kesit açıksa gerçek hesap (kesit.js), değilse empirik model.
    ae3: ferritin bittiği sıcaklık (hiperötektoidde A1 bandının üstü), aecm: son karbürün çözündüğü sıcaklık,
    tam: tam östenit sıcaklığı (hipoda ferrit ve alaşım karbürlerinin ikisi de bitmiş; hiperde Acm) */
function kritik(C, m = model()) {
  if (KAYNAK.alt) return KAYNAK.alt.kritik(C);
  const hipo = C < m.we;
  return { ae1: m.A1, ae3: hipo ? m.A3(C) : m.A1, aecm: hipo ? null : m.Acm(C), hipo, tam: hipo ? m.A3(C) : m.Acm(C), kaynak: 'empirik' };
}

/** Bir karbon değeri için ısıl işlem sıcaklık aralıkları (hesaplanamayan için null).
    Sertleştirme/tavlama: ferritin bittiği çizginin (A3 / A1 bandı üstü) +30–50 °C üstü.
    Normalizasyon: tam östenit çizgisinin (ferrit ve karbürlerin ikisinin de bittiği yer; ikilide hipoda A3, hiperde Acm)
    +50–70 °C üstü. İki çizgi de karbon boyunca kesintisiz olduğu için bantlar ötektoid civarında kırılmaz.
    Sınır dışı durumlar: dökme demirde (C > γ'nın en yüksek karbonu) çelik pencereleri yok; normalizasyon
    katılaşma başlangıcına SOLIDUS_PAYI'ndan fazla yaklaşırsa yok; gerilim giderme A1 − GERILIM_PAYI ile sınırlı. */
const dokmeMi = (C, m = model()) => !KAYNAK.alt && C > m.gmax;
const ISLEM_YOK = { tavlama: null, normal: null, kuresel: null, gerilim: null };
function gerilimAraligi(k) {
  if (k.ae1Alt) return null;   // denge A1'i hesap aralığının (550 °C) altında: güvenli pencere verilemez
  const ust = Math.min(650, k.ae1 != null ? k.ae1 - GERILIM_PAYI : 650);
  return ust >= 570 ? [550, ust] : null;
}
/** Ae3 + 30–50 kuralının düşük kaldığı çelikler: krom karbürleri çözünsün diye daha sıcaktan sertleştirilir.
    Martenzitik paslanmaz (EN 10088-3): 950–1050 °C, yüksek karbonluda 1000–1050 °C · kromlu rulman çeliği (ISO 683-17, 100Cr6): 830–870 °C */
/** Üretici veri sayfası ya da standarttaki sertleştirme aralığı (yağ ve su birlikte). Yalnız kaynağı okunmuş çelikler; liste: docs/celik-taramasi.md */
const SERT_KAYNAK = {
  C45E: [820, 870, 'Ovako'], '41Cr4': [830, 860, 'Ovako'], '25CrMo4': [820, 870, 'Ovako'], '42CrMo4': [840, 880, 'Ovako'],
  '50CrMo4': [820, 860, 'Ovako'], '34CrNiMo6': [820, 850, 'Ovako'], '30CrNiMo8': [830, 860, 'Ovako'], '51CrV4': [830, 860, 'Ovako'],
  '56Si7': [840, 870, 'Ovako'], '16MnCr5': [860, 900, 'Ovako'], '20MnCr5': [830, 870, 'Ovako'], '20NiCrMo2-2': [840, 890, 'Ovako'],
  '18CrNiMo7-6': [840, 870, 'Ovako'], '36CrNiMo4': [820, 850, 'Lucefin'], '90MnCrV8': [790, 820, 'Swiss Steel'], '100MnCrW4': [800, 850, 'Marks'],
  '60WCrV8': [870, 900, 'Böhler K455'], '55NiCrMoV7': [830, 870, 'Swiss Steel'], '45NiCrMo16': [840, 870, 'Böhler, Swiss Steel'], '40CrMnMo7': [840, 870, 'Gröditz'],
  '40CrMnNiMo8-6-4': [840, 870, 'Meusburger'], 'AISI Type S1 Tool Steel': [900, 955, 'Engineers Edge'], 'AISI Type S2 Tool Steel': [845, 900, 'Engineers Edge'],
  'AISI Type S5 Tool Steel': [885, 900, 'Total Materia'], 'AISI Type W1 Tool Steel': [760, 815, 'Engineers Edge'], 'AISI Type W2 Tool Steel': [760, 815, 'Engineers Edge'],
  'ASTM A553 Alloy Steel (Ni9 Mn0.9)': [800, 925, 'ASTM A553'], 'ASTM A553 Alloy Steel (Ni8 Mn0.9)': [800, 925, 'ASTM A553'],
  'ASTM A387 Alloy Steel (Cr8.75 Mo0.95)': [1040, 1150, 'ASME, Grade 91'],
};
/** %9 Cr'lu, V'lu (W'lı) kazan çelikleri (Grade 91/92 ailesi): karbür ve nitrürler çözünsün diye 1040–1080 °C'de normalize edilir, sonra temperlenir (ASTM A387 Gr 91) */
const surunmeCeligi = (C, a = st.alas) => C <= 0.2 && a.Cr >= 8 && a.Cr < 10.5 && a.V >= 0.1;
/** Standardında ya da veri sayfasında normalizasyon bulunmayan çelikler: %8–9 Ni'li soğuk hizmet çeliği (ASTM A553: su verme + temper), W'lı darbe takım çeliği (Böhler K455) */
const NORMALSIZ = ['ASTM A553 Alloy Steel (Ni9 Mn0.9)', 'ASTM A553 Alloy Steel (Ni8 Mn0.9)', '60WCrV8', 'AISI Type S1 Tool Steel'];
const normalsiz = (C) => !!st.celik && st.celik.tur !== 'kayitli' && NORMALSIZ.includes(st.celik.ad) && Math.abs(C - st.celik.C) < 0.0006;
function sertlestirmeAraligi(C, k = kritik(C)) {
  const ps = paslanmazCelik(), a = st.alas;
  const kay = st.celik && st.celik.tur !== 'kayitli' && (st.celik.C == null || Math.abs(C - st.celik.C) < 0.0006) && SERT_KAYNAK[st.celik.ad];
  if (kay) return { T: [kay[0], kay[1]], not: 'sert.not.kaynak', kaynak: kay[2] };
  if (ps && ps.sinif === 'martensitic_stainless') return { T: C >= 0.6 ? [1000, 1050] : [950, 1050], not: 'sert.not.pas' };
  if (surunmeCeligi(C)) return { T: [1040, 1080], not: 'sert.not.surunme' };
  if (C >= 0.85 && C <= 1.1 && a.Cr >= 0.9 && a.Cr <= 2 && a.W < 0.3 && a.V < 0.15 && a.Ni < 0.5) return { T: [830, 870], not: 'sert.not.rulman' };
  // Kural (Ac + 30–50 °C) ısıtmada ölçülen Ac3 içindir; denge Ae3'ü onun ~32 °C altındadır. 14 veri sayfasında aralık ortalama Ae3 + 51 … + 88 °C
  if (k.kaynak === 'hesap' && k.ae3 != null && !(ps && ps.sinif !== 'martensitic_stainless')) return { T: k.hipo ? [k.ae3 + 50, k.ae3 + 90] : [k.ae3 + 30, k.ae3 + 80], not: k.hipo ? 'sert.not.kural' : 'sert.not.kuralHiper' };
  return null;
}
/** Durgun havada soğurken sertleşen çelik: normalizasyon (havada soğutma) onu yumuşatmaz, su verme yerine geçer. Martenzitik paslanmaz, C ≥ %0,3 ile
    yüksek Cr'lu sübap çelikleri, %4 Ni'li takım çeliği. Düşük karbonlu Cr–Mo kazan çelikleri (ASTM A387) girmez: onlar normalize + temper verilir */
const havadaSertlesir = (C, a = st.alas) => a.Cr >= 10.5 || (C >= 0.3 && (a.Cr >= 5 || a.Ni >= 3.8));
function islemAraliklari(C, m = model()) {
  // östenitik/dupleks/ferritik paslanmazda A1/A3'e bağlı pencereler yok (rejim kartları gösterilir)
  if (donusumsuzRejim()) return ISLEM_YOK;
  const k = kritik(C, m);
  const ekle = (T, a, b) => (T == null ? null : [T + a, T + b]);
  // gerilim giderme dökme demirde de uygulanır
  if (dokmeMi(C, m)) return { tavlama: null, normal: null, kuresel: null, gerilim: gerilimAraligi(k) };
  const normal = havadaSertlesir(C) || normalsiz(C) ? null : surunmeCeligi(C) ? [1040, 1080] : ekle(k.tam, 50, 70);
  return {
    tavlama: ekle(k.ae3, 30, 50),
    normal: normal && normal[1] <= SOLIDUS_H(C) - SOLIDUS_PAYI ? normal : null,
    kuresel: ekle(k.ae1, -30, 0),
    gerilim: gerilimAraligi(k),
  };
}

/* ---------- çizim ---------- */
KANCA.ciz.push(() => {
  if (!st.detay) return;
  const m = model();
  const g = el('g', { 'clip-path': 'url(#kirp)' }, svg);
  const cMax = KAYNAK.alt ? KAYNAK.alt.sinir.x[1] : Math.min(m.gmax, 1.8);
  const N = KAYNAK.alt ? 120 : 160;
  const Cs = Array.from({ length: N + 1 }, (_, i) => cMax * i / N);
  // tam kesişme noktası (ötektoid) bant köşesinde kaybolmasın
  if (!KAYNAK.alt) { Cs.push(m.we - 1e-6, m.we + 1e-6); Cs.sort((a, b) => a - b); }

  // bant adları diyagramda değil lejantta (bantLejant); lejantta üstüne gelinen bant vurgulanır
  for (const b of st.katman.bant ? BANTLAR : []) {
    if (!st.bant[b.k]) continue;
    const vurgu = st.bantVurgu ? (st.bantVurgu === b.k ? ' vurgu' : ' soluk') : '';
    // hesaplanamayan noktalarda bandı böl
    const parcalar = [[]];
    for (const C of Cs) {
      const ar = islemAraliklari(C, m)[b.k];
      if (ar) parcalar[parcalar.length - 1].push([C, ar]);
      else if (parcalar[parcalar.length - 1].length) parcalar.push([]);
    }
    for (const parca of parcalar) {
      if (parca.length < 2) continue;
      const alt = parca.map(([C, [t0]]) => sx(C).toFixed(1) + ',' + sy(t0).toFixed(1));
      const ust = parca.map(([C, [, t1]]) => sx(C).toFixed(1) + ',' + sy(t1).toFixed(1));
      el('polygon', { points: [...alt, ...ust.reverse()].join(' '), class: 'bant' + vurgu, style: `fill:${b.renk};stroke:${b.renk}` }, g);
    }
  }

  // empirik (Andrews) çizgiler: noktalı, ucunda kısa adı
  if (m.alasimli && st.katman.emp && !donusumsuzRejim()) {
    const yol = (f, c0, c1) => {
      const p = [];
      for (let i = 0; i <= 120; i++) { const C = c0 + (c1 - c0) * i / 120; p.push((i ? 'L' : 'M') + sx(C).toFixed(1) + ',' + sy(f(C)).toFixed(1)); }
      return p.join('');
    };
    const yazi = (x, y, t, anchor = 'start') => { el('text', { x, y, class: 'alas-yazi', 'text-anchor': anchor }, g).textContent = t; };
    el('path', { d: yol(m.A3, 0, m.we), class: 'alas-cizgi' }, g);
    el('path', { d: yol(m.Acm, m.we, m.gmax), class: 'alas-cizgi' }, g);
    el('path', { d: `M${sx(0.02)},${sy(m.A1)}L${sx(W_CEM)},${sy(m.A1)}`, class: 'alas-cizgi' }, g);
    el('circle', { cx: sx(m.we), cy: sy(m.A1), r: 3, class: 'alas-nokta' }, g);
    // adlar: A3' üst ucunda, Acm' görünen sağ ucunda, A1' sağ kenarda
    yazi(sx(0) + 6, sy(m.T0) - 5, "A3′");
    const cAcm = Math.min(m.gmax, st.view.x[1]) - 0.02 * (st.view.x[1] - st.view.x[0]);
    if (cAcm > m.we) yazi(sx(cAcm), sy(m.Acm(cAcm)) - 6, "Acm′", 'end');
    yazi(W - M.r - 6, sy(m.A1) - 5, `A1′ ${fmt(m.A1, 0)} °C`, 'end');
  }
});

/* ---------- panel ---------- */
const $ = (id) => document.getElementById(id);

/* ---------- çelik kütüphanesi ve kayıtlı çelikler ---------- */
const KUTUPHANE = window.CELIK_KUTUPHANE || [];
const KAYIT_ANAHTAR = 'fec-celiklerim-v1';
let kayitliCelikler = (() => {
  // bozuk ya da eski biçimli kayıtları ele: { ad: metin, C: sayı, alas: { element: sayı } }
  try {
    const l = JSON.parse(localStorage.getItem(KAYIT_ANAHTAR));
    return Array.isArray(l) ? l.filter((c) => c && typeof c.ad === 'string' && isFinite(c.C) && c.alas && typeof c.alas === 'object') : [];
  } catch (e) { return []; }
})();
function kayitliKaydet() {
  try { localStorage.setItem(KAYIT_ANAHTAR, JSON.stringify(kayitliCelikler)); } catch (e) { /* gizli pencere */ }
}
st.celik = null;   // { tur: 'kutuphane' | 'kayitli', ad, C }
// kütüphanedeki grup ve kullanım alanı seçili dilde
const grupAd = (c) => (DIL === 'en' ? c.grup_en : c.grup);
const kullanimAd = (c) => (DIL === 'en' ? c.kullanim_en : c.kullanim);

/** Kesit anahtarı: hesap/celik_kutuphanesi.py alas_anahtari() ile aynı biçim */
function alasAnahtari(a = st.alas) {
  return ELEMENTLER.filter((e) => a[e.s] > 0).map((e) => e.s + String(+a[e.s].toFixed(3))).join('_') || 'saf';
}
// arama: büyük/küçük harf, boşluk, nokta, tire ve Türkçe karakter farkı gözetmeden
const sade = (t) => String(t).toLocaleLowerCase('tr').replace(/[\s.\-_/()≈]/g, '')
  .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c');

function alasKartiKur() {
  $('kAlas').innerHTML = `
    ${baslik(t('kart.alas'))}
    <button type="button" class="ara-ac" id="araAc">${ikon('ara')}<span>${t('ara.ac')}</span></button>
    <div id="celikBilgi" class="celik-bilgi" hidden></div>
    <label class="gercek-sec" id="gercekKutu"><input type="checkbox" id="gercekSec" checked>
      <span><b>${t('gercek.baslik')}</b><br><span class="soluk" id="gercekNot"></span></span></label>
    <div class="kart-ne" style="margin:10px 0 4px">${t('kart.alas.meta')}</div>
    <div class="alas-grid">${ELEMENTLER.map((e) => `
      <label title="${e.ad} · ${t(e.tip === 'γ' ? 'gamajen.ipucu' : 'alfajen.ipucu')}">
        <span>${e.s}<small class="${e.tip === 'γ' ? 'gama' : 'alfa'}">${e.tip}</small></span>
        <input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" data-adim="0.05" value="0" data-el="${e.s}">
      </label>`).join('')}
    </div>
    <div class="uyari" id="alasHata" role="alert" style="margin-top:8px" hidden></div>
    <div class="kart-not"><small class="gama">γ</small> ${t('gamajen.aciklama')} · <small class="alfa">α</small> ${t('alfajen.aciklama')}</div>
    <div class="kaydet-satir">
      <input id="kayitAd" type="text" maxlength="40" placeholder="${t('kayit.ph')}">
      <button id="kaydetBtn" class="kucuk-buton">${t('kaydet')}</button>
      <button id="alasSifir" class="kucuk-buton">${t('sifirla')}</button>
    </div>
    <div id="kayitNot" class="kucuk soluk" hidden></div>`;

  $('kAlas').querySelectorAll('input[data-el]').forEach((i) => i.addEventListener('input', () => {
    const v = i.value.trim() === '' ? 0 : sayiOku(i.value), el = i.dataset.el;
    const simdi = yuzde(fmt(st.alas[el], 2)), digerleri = ELEMENTLER.reduce((s, e) => s + (e.s === el ? 0 : st.alas[e.s]), 0);
    const hata = !/^\s*-?\d*[.,]?\d*\s*$/.test(i.value) || !isFinite(v) ? t('alas.hata.sayi', { e: el, simdi })
      : v < 0 ? t('alas.hata.eksi', { e: el, simdi }) : v > ALAS_UST[el] ? t('alas.hata.ust', { e: el, simdi, ust: yuzde(fmt(ALAS_UST[el], 0)) })
        : v + digerleri > 50 ? t('alas.hata.toplam', { e: el, simdi }) : '';
    i.setAttribute('aria-invalid', String(!!hata));
    $('alasHata').textContent = hata; $('alasHata').hidden = !hata;
    if (hata) return;   // hatalı değer hesaba girmez, son geçerli değer kalır
    st.alas[el] = v;
    // bileşim seçilen çelikten saptı: artık o çelik değil
    celikBirak();
    kesitGuncelle();
    guncelle();
  }));
  $('gercekSec').addEventListener('change', () => { kesitGuncelle(); guncelle(); });
  $('alasSifir').addEventListener('click', () => {
    for (const e of ELEMENTLER) st.alas[e.s] = 0;
    celikBirak();
    alasGirisleriniYaz();
    kesitGuncelle();
    guncelle();
  });
  $('kaydetBtn').addEventListener('click', celikKaydet);
  $('kayitAd').addEventListener('keydown', (e) => { if (e.key === 'Enter') celikKaydet(); });

  // arama listesi
  const ara = $('celikAra'), liste = $('celikListe');
  $('araAc').addEventListener('click', () => ara.focus());
  ara.addEventListener('focus', () => { ara.select(); aramaTam = true; listeAc(); });
  ara.addEventListener('input', () => { aramaTam = false; listeAc(); });
  ara.addEventListener('keydown', (e) => {
    const ogeler = [...liste.querySelectorAll('[data-secim]')];
    let i = ogeler.findIndex((o) => o.classList.contains('odak'));
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (liste.hidden) listeAc();
      i = e.key === 'ArrowDown' ? Math.min(i + 1, ogeler.length - 1) : Math.max(i - 1, 0);
      ogeler.forEach((o, j) => o.classList.toggle('odak', j === i));
      if (ogeler[i]) ogeler[i].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const o = ogeler[Math.max(i, 0)];
      if (o) secimUygula(o.dataset.secim);
    } else if (e.key === 'Escape') {
      listeKapat(); ara.blur();
    }
  });
  liste.addEventListener('mousedown', (e) => e.preventDefault());   // tıklarken arama kutusu odağı kaybetmesin
  liste.addEventListener('click', (e) => {
    const sil = e.target.closest('[data-kayit-sil]');
    if (sil) { kayitliSil(sil.dataset.kayitSil); return; }
    const o = e.target.closest('[data-secim]');
    if (o) secimUygula(o.dataset.secim);
  });
  ara.addEventListener('blur', () => setTimeout(listeKapat, 120));

  $('kIslem').addEventListener('change', (e) => {
    if (e.target.dataset.bant) { st.bant[e.target.dataset.bant] = e.target.checked; guncelle(); }
  });
  $('kSogu').addEventListener('change', (e) => {
    if (e.target.name === 'ortam') { st.ortam = e.target.value; st.ortamElle = true; guncelle(); }
  });
  celikBilgiYaz();
  kesitGuncelle();
}

/* Arama kutusunun çelik dışı sonuçları (arayuz.js: komutlar): (sade sorgu) => liste öğeleri; seçilince ARAMA_KOMUT(ad) */
const ARAMA_EK = [];
let ARAMA_KOMUT = null;

/* Sunucu varsa arama orada yapılır (546 çelik; EN, W.Nr., AISI, UNS, JIS, GOST... hangi normla yazılırsa) */
const API_ARAMA = { q: null, istenen: null, sonuc: [], toplam: 0, zaman: 0 };
function apiAra(q) {
  if (API_ARAMA.istenen === q) return;
  API_ARAMA.istenen = q;
  clearTimeout(API_ARAMA.zaman);
  API_ARAMA.zaman = setTimeout(async () => {
    try {
      const r = await apiIstek(`/api/v1/steels?q=${encodeURIComponent(q)}&limit=40`);
      if (API_ARAMA.istenen !== q) return;
      Object.assign(API_ARAMA, { q, sonuc: r.items, toplam: r.total });
      if (!$('celikListe').hidden) listeAc();
    } catch (e) { API_ARAMA.istenen = null; }
  }, 150);
}
const hesapRozet = () => `<span class="hesap-var" title="${t('hesap.var.ipucu')}">● ${t('hesap.var')}</span>`;
function apiListeHtml() {
  return API_ARAMA.sonuc.map((c) => {
    const m = c.matched;
    const eslesen = m && sade(m.code) !== sade(c.standard_name) ? `${m.approx ? '≈ ' : ''}${t('norm.' + m.system)} ${m.code}` : '';
    return `<div class="celik-oge" data-secim="a:${c.id}" role="option">
      <div><b>${esc(c.standard_name)}</b> <span class="soluk">${esc(eslesen)}</span>${c.isopleth_available ? hesapRozet() : ''}</div>
      <div class="alt">${esc(DIL === 'en' ? c.group_en : c.group)}</div></div>`;
  }).join('') + (API_ARAMA.toplam > API_ARAMA.sonuc.length
    ? `<div class="celik-bos">${t('api.dahaFazla', { n: API_ARAMA.toplam - API_ARAMA.sonuc.length })}</div>` : '');
}

/** aramaTam: kutuya yeni girildi; seçili çeliğin adı arama sayılmaz, liste baştan açılır */
let aramaTam = false;
function listeAc() {
  const metin = aramaTam ? '' : $('celikAra').value.trim();
  const q = sade(metin);
  const komutHtml = ARAMA_EK.map((f) => f(q)).join('');
  const eslesir = (...alanlar) => !q || alanlar.some((a) => a && sade(a).includes(q));
  const kayitli = kayitliCelikler.filter((c) => eslesir(c.ad));
  // iki dilde de aranır: İngilizce arayüzde "yay" da "spring" de bulur
  const kut = KUTUPHANE.filter((c) => eslesir(c.ad, c.no, c.aisi, c.grup, c.kullanim, c.grup_en, c.kullanim_en));
  const hesap = (anahtar) => (kesitVar(anahtar) ? hesapRozet() : '');
  if (API.hazir) {
    apiAra(metin);
    const kayitliHtml = kayitli.map((c) => `
      <div class="celik-oge kayitli" data-secim="k:${encodeURIComponent(c.ad)}" role="option">
        <div><b>${esc(c.ad)}</b> <span class="etiket-kayitli">${t('kayitli')}</span></div>
        <button class="oge-sil" data-kayit-sil="${encodeURIComponent(c.ad)}" title="${t('kayit.sil')}">×</button>
      </div>`).join('');
    $('celikListe').innerHTML = (komutHtml + kayitliHtml + apiListeHtml()) || `<div class="celik-bos">${t(API_ARAMA.q == null ? 'api.araniyor' : 'ara.bos')}</div>`;
    $('celikListe').hidden = false;
    return;
  }
  const kayitliHtml = kayitli.map((c) => `
    <div class="celik-oge kayitli" data-secim="k:${encodeURIComponent(c.ad)}" role="option">
      <div><b>${esc(c.ad)}</b> <span class="etiket-kayitli">${t('kayitli')}</span>${hesap(alasAnahtari(c.alas))}</div>
      <div class="alt">C ${yuzde(fmt(c.C, 2))}${ELEMENTLER.filter((e) => c.alas[e.s] > 0).map((e) => ` · ${e.s} ${yuzde(fmt(c.alas[e.s], 2))}`).join('')}</div>
      <button class="oge-sil" data-kayit-sil="${encodeURIComponent(c.ad)}" title="${t('kayit.sil')}">×</button>
    </div>`).join('');
  const kutHtml = kut.map((c) => `
    <div class="celik-oge" data-secim="l:${encodeURIComponent(c.ad)}" role="option">
      <div><b>${c.ad}</b> <span class="soluk">${c.no !== '—' ? c.no : ''}${c.aisi !== '—' ? ' · AISI ' + c.aisi : ''}</span>${hesap(c.anahtar)}</div>
      <div class="alt">${grupAd(c)} · ${kullanimAd(c)}</div>
    </div>`).join('');
  $('celikListe').innerHTML = (komutHtml + kayitliHtml + kutHtml) || `<div class="celik-bos">${t('ara.bos')}</div>`;
  $('celikListe').hidden = false;
}
function listeKapat() { $('celikListe').hidden = true; }

/** Çeliğin genelde sertleştirildiği ortam: sertleşebilirliği yüksek ya da çatlamaya yatkın alaşımlı çelikte yağ, ötekilerde su.
    Kullanıcı ortamı kendi seçtiyse dokunulmaz. */
function ortamOner(C) {
  if (st.ortamElle) return;
  const a = st.alas, pas = a.Cr >= 10.5;
  const yag = pas ? API_CELIK && API_CELIK.steel_class === 'martensitic_stainless' : (C >= 0.28 && a.Cr + a.Mo + 0.6 * a.Ni + a.W >= 0.7) || (C >= 0.55 && a.Mn + a.Si + a.Cr >= 1.4) || (C < 0.28 && a.Cr + a.Ni + a.Mo >= 0.7);
  st.ortam = yag ? 'yag' : 'su';
}
/** Sunucu kütüphanesinden çelik: bileşim, normlar, aile (kesit) ve sınıf (ısıl işlem rejimi) */
let API_CELIK = null;
async function apiCelikSec(id, noktayaGit = true) {
  listeKapat();
  $('celikAra').blur();
  let c;
  try { c = await apiIstek(`/api/v1/steels/${id}`); } catch (e) { bildir(t('api.hata'), 'hata', 8000); return; }
  const nom = Object.fromEntries(c.composition.map((x) => [x.element, x.nominal]));
  API_CELIK = c;
  // aynı çelik yeniden yüklenirken (dil değişimi, listeden tekrar seçim) kullanıcının seçtiği karbon geçerli kalır
  const onceki = st.celik && st.celik.tur === 'api' && st.celik.id === c.id ? st.celik : null;
  st.celik = { tur: 'api', id: c.id, ad: c.standard_name, C: nom.C ?? null, aile: c.alloy_family_id, kesit: c.isopleth_available,
    karbonSecildi: !!(onceki && onceki.karbonSecildi) };
  for (const e of ELEMENTLER) st.alas[e.s] = nom[e.s] || 0;
  if (!onceki) ortamOner(nom.C ?? st.C);
  alasGirisleriniYaz();
  $('celikAra').value = c.standard_name;
  celikBilgiYaz();
  kesitGuncelle();
  rejimGuncelle();
  if (noktayaGit && nom.C != null) sec(nom.C, null); else guncelle();
}

function secimUygula(secim) {
  const [tur, adK] = [secim.slice(0, 1), decodeURIComponent(secim.slice(2))];
  if (tur === 'c') { listeKapat(); $('celikAra').blur(); $('celikAra').value = st.celik ? st.celik.ad : ''; if (ARAMA_KOMUT) ARAMA_KOMUT(adK); return; }
  detayAyarla(true);   // çelik seçmek ısıl işlem moduna geçirir
  if (tur === 'a') { apiCelikSec(+adK); return; }
  let C, alas;
  if (tur === 'k') {
    const c = kayitliCelikler.find((x) => x.ad === adK);
    if (!c) return;
    C = c.C; alas = c.alas;
    st.celik = { tur: 'kayitli', ad: c.ad, C };
  } else {
    const c = KUTUPHANE.find((x) => x.ad === adK);
    if (!c) return;
    C = c.nominal.C; alas = c.nominal;
    st.celik = { tur: 'kutuphane', ad: c.ad, C };
  }
  for (const e of ELEMENTLER) st.alas[e.s] = alas[e.s] || 0;
  alasGirisleriniYaz();
  $('celikAra').value = st.celik.ad;
  listeKapat();
  $('celikAra').blur();
  celikBilgiYaz();
  kesitGuncelle();
  sec(C, null);
}
function celikBirak() {
  if (!st.celik) return;
  st.celik = null;
  $('celikAra').value = '';
  celikBilgiYaz();
}

/** Seçilen çeliğin künyesi ve standart aralıkları */
function celikBilgiYaz() {
  const k = $('celikBilgi');
  celikUyariYaz();
  if (!st.celik) { k.hidden = true; return; }
  k.hidden = false;
  if (st.celik.tur === 'kayitli') {
    k.innerHTML = `<span class="etiket-kayitli">${t('kayitli')}</span> <b>${esc(st.celik.ad)}</b> · ${t('kayitli.aciklama')}`;
    return;
  }
  if (st.celik.tur === 'api') {
    const c = API_CELIK;
    if (!c || c.id !== st.celik.id) { k.innerHTML = `<b>${esc(st.celik.ad)}</b>`; return; }
    const adlar = Object.entries(c.designations).filter(([s, l]) => !(s === 'EN' && l.length === 1 && l[0].code === c.standard_name))
      .map(([s, l]) => `${t('norm.' + s)} ${l.map((d) => (d.approx ? '≈' : '') + esc(d.code)).join(', ')}`).join(' · ');
    const aralik = c.composition.map((x) => `${x.element} ${x.min == null ? fmt(x.nominal, 2)
      : (x.min > 0 ? fmt(x.min, 2) + '–' : '≤ ') + fmt(x.max, 2)}`).join(' · ');
    const kullanim = DIL === 'en' ? c.usage_en : c.usage_tr;
    // eksik Si/Mn uyarısı künyenin altından kartın üstündeki bantlara taşındı (celikUyariYaz)
    k.innerHTML = `<b>${esc(c.standard_name)}</b> · ${esc(DIL === 'en' ? c.group_en : c.group)}
      ${adlar ? `<div class="soluk">${adlar}</div>` : ''}
      ${c.standard_code || kullanim ? `<div class="kart-not">${esc([c.standard_code, kullanim].filter(Boolean).join(' · '))}</div>` : ''}
      <div class="kart-not">${t(c.composition.some((x) => x.min != null) ? 'celik.aralik' : 'api.bilesim', { aralik })}</div>
      ${c.family_parent_id ? `<div class="kart-not">${t('uyum.altAile', { ust: esc(c.family_parent_id) })}</div>` : ''}
      ${guvenEtiketi(c.steel_class)}`;
    return;
  }
  const c = KUTUPHANE.find((x) => x.ad === st.celik.ad);
  const aralik = Object.entries(c.aralik).map(([e, [a, b]]) =>
    `${e} ${a > 0 ? fmt(a, 2) + '–' : '≤ '}${fmt(b, 2)}`).join(' · ');
  k.innerHTML = `<b>${c.ad}</b>${c.no !== '—' ? ' · ' + c.no : ''}${c.aisi !== '—' ? ' · AISI/SAE ' + c.aisi : ''} · ${grupAd(c)}
    <div class="kart-not">${c.std} · ${kullanimAd(c)}</div>
    <div class="kart-not">${t('celik.aralik', { aralik })}</div>`;
}

/* ---------- bilimsel dürüstlük bantları ----------
   Çelik kartının üstünde (celikUyariYaz), seçilen sunucu çeliği için:
     ⚠️ rejim hesaplanamadı: CALPHAD çözücüsü yakınsamadı (sunucu 5xx/422, sunucusuz veride rejim boş) ya da
        kaynakta karbon yok — gösterilen değerler sadece yaklaşık model;
     ℹ️ modele girmeyen elementler (rejim.ignored_elements; P, S, As gibi iz safsızlıklar hariç: karbür/nitrür
        yapmazlar ve hemen her çelikte vardır);
     ℹ️ kaynakta verilmemiş Si/Mn (missing_elements).
   Diyagram kartının üstünde (kesitNotuYaz): çelik ailesinin kesitinden uyum sınırından (sapma.ESIK) fazla sapıyor,
   kendi (alt aile) kesiti yok ve sıcaklık ekseni çeliğin kendi değerlerine kaydırıldı. */
const IZ_SAFSIZLIK = new Set(['P', 'S', 'As']);
function bant(tur, metin, ayrinti) {
  return `<div class="banner banner-${tur}" role="note"><span class="banner-ikon">${ikon(tur)}</span>
    <div class="banner-metin">${metin}${ayrinti ? `<div class="banner-ayrinti">${ayrinti}</div>` : ''}</div></div>`;
}
/** Bantları kutuya yazar; içerik aynıysa DOM'a dokunmaz (panel her karede yeniden çizilir) */
function bantYaz(kutu, parcalar) {
  const html = parcalar.join('');
  if (!kutu || kutu.dataset.html === html) return;
  kutu.dataset.html = html;
  kutu.innerHTML = html;
  kutu.hidden = !html;
}
const rejimBuCelik = () => !!(st.celik && st.celik.tur === 'api' && REJIM.anahtar === JSON.stringify({ id: st.celik.id }));
/** Çeliğin modele girmeyen elementleri: rejim hesabından; rejim yoksa (hesaplanamadı / bekleniyor) bileşimden */
let MODEL_DISI_YEREL = null;
function modelDisiElementler(c) {
  const r = rejimBuCelik() ? REJIM.veri : null;
  let l = r && Array.isArray(r.ignored_elements) ? r.ignored_elements : null;
  if (!l) {
    let disarida = null;
    if (API.elementler) {
      const var_ = new Set(API.elementler.map((e) => e.toUpperCase()));
      disarida = (e) => !var_.has(e.toUpperCase());
    } else if (API.yerel) {
      // sunucusuz: modelin dışındaki elementler TDB'ye bağlıdır, çelikten bağımsız; kütüphanedeki rejimlerden toplanır
      if (!MODEL_DISI_YEREL) {
        MODEL_DISI_YEREL = new Set();
        for (const x of YERELVERI.celik.values()) for (const e of (x.rejim && x.rejim.ignored_elements) || []) MODEL_DISI_YEREL.add(e);
      }
      disarida = (e) => MODEL_DISI_YEREL.has(e);
    }
    l = disarida ? c.composition.filter((x) => x.element !== 'C' && x.nominal > 0 && disarida(x.element)).map((x) => x.element) : [];
  }
  return l.filter((e) => !IZ_SAFSIZLIK.has(e));
}
function celikUyariYaz() {
  const kutu = $('celikUyari');
  const c = st.celik && st.celik.tur === 'api' && API_CELIK && API_CELIK.id === st.celik.id ? API_CELIK : null;
  const parca = [];
  if (c) {
    if (st.celik.C == null) parca.push(bant('uyari', t('banner.karbonYok')));
    else if (rejimBuCelik() && REJIM.veri && REJIM.veri.hesaplanamadi) parca.push(bant('uyari', t('banner.cozucu')));
    const disari = modelDisiElementler(c);
    if (disari.length) parca.push(bant('bilgi', t('banner.modelDisi', { el: disari.join(', ') })));
    const eksik = c.missing_elements || [];
    if (eksik.length) parca.push(bant('bilgi', t('eksik.el', { el: eksik.join(', ') })));
  }
  bantYaz(kutu, parca);
}
function kesitNotuYaz() {
  const a = KAYNAK.alt;
  const u = a && a.K.api && a.etiket.id != null && UYUM.id === a.etiket.id ? UYUM.veri : null;
  const parca = [];
  // yapı farkı (bir geçiş birinde var ötekinde yok) "hafif sapma" değil: kesit.js'teki uyarı kalır
  if (u && !u.hata && u.within === false && !(u.mismatch && u.mismatch.length) && a.esle) {
    // bölünmez boşluk: dar ekranda "+6" ile "°C" ayrı satırlara düşmesin
    const farklar = a.esle.ciftler.map((p) => `${t('uyum.k.' + p.key)} ${p.delta > 0 ? '+' : '−'}${Math.abs(p.delta)} °C`).join(', ');
    const ae = a.esle.ciftler.some((p) => p.key === 'Ae1' || p.key === 'Ae3');
    parca.push(bant('bilgi', t(ae ? 'banner.sapma' : 'banner.sapma.genel'),
      t('banner.sapma.ayrinti', { d: fmt(u.max_abs_delta, 0), esik: fmt(u.threshold, 0), farklar })));
  }
  bantYaz($('kesitNot'), parca);
}

/** Çelik sınıfının ölçümle doğrulanma durumu (api.js: DOGRULAMA). 20 ölçümün altı sonuç için az sayılır. */
function guvenEtiketi(sinif) {
  if (!DOGRULAMA.veri) return '';
  const d = DOGRULAMA.veri.sinif[sinif] && DOGRULAMA.veri.sinif[sinif].Ae3;
  const metin = !d ? t('guven.yok')
    : d.n < 20 ? t('guven.az', { n: d.n, fark: fmt(d.ortalama, 0) })
      : t('guven.var', { n: d.n, fark: fmt(d.ortalama, 0), sapma: fmt(d.sapma, 0) });
  return `<div class="kart-not">${metin}</div>`;
}

function celikKaydet() {
  const ad = $('kayitAd').value.trim();
  const not = $('kayitNot');
  not.hidden = false;
  if (!ad) { not.textContent = t('kayit.adYok'); return; }
  const alas = Object.fromEntries(ELEMENTLER.filter((e) => st.alas[e.s] > 0).map((e) => [e.s, st.alas[e.s]]));
  const kayit = { ad, C: +st.C.toFixed(3), alas, tarih: new Date().toISOString().slice(0, 10) };
  const var_ = kayitliCelikler.findIndex((c) => c.ad === ad);
  if (var_ >= 0) kayitliCelikler[var_] = kayit; else kayitliCelikler.unshift(kayit);
  kayitliKaydet();
  st.celik = { tur: 'kayitli', ad, C: kayit.C };
  $('celikAra').value = ad;
  $('kayitAd').value = '';
  not.textContent = t(var_ >= 0 ? 'kayit.guncellendi' : 'kayit.kaydedildi', { ad, C: yuzde(fmt(kayit.C, 2)) });
  celikBilgiYaz();
  kesitGuncelle();
  guncelle();   // üst çubuktaki ad da yeni adı alsın
}
function kayitliSil(adK) {
  const ad = decodeURIComponent(adK);
  kayitliCelikler = kayitliCelikler.filter((c) => c.ad !== ad);
  kayitliKaydet();
  if (st.celik && st.celik.tur === 'kayitli' && st.celik.ad === ad) celikBirak();
  listeAc();
}

/** Detay açık + bu alaşımın kesiti hesaplanmış + kutu işaretli ise gerçek hesaba geç */
function kesitGuncelle() {
  // sunucu çeliği: kendi bileşiminin kesiti (veri/kesit, faz oranlı ızgara) varsa o; yoksa alaşım ailesininki
  // (yakın bileşimli çelikler aynı kesiti paylaşır)
  const api = st.celik && st.celik.tur === 'api';
  const kendi = alasAnahtari();
  const anahtar = !api || kesitVar(kendi) ? kendi : st.celik.kesit ? 'api:' + st.celik.aile : '';
  const aileKesiti = anahtar.startsWith('api:');
  const hazir = !!anahtar && kesitVar(anahtar);
  const ad = st.celik ? st.celik.ad : t('girilen.bilesim');
  // aile kesiti çeliğin kendi sıcaklıklarına göre düzeltilir, nokta oranları kendi alaşımıyla
  const c = api && API_CELIK && API_CELIK.id === st.celik.id ? API_CELIK : null;
  uyumIste(c && hazir && aileKesiti ? c.id : null);
  const bilesim = c ? Object.fromEntries(c.composition.filter((x) => x.element !== 'C').map((x) => [x.element, x.nominal])) : null;
  if (st.detay && hazir && $('gercekSec').checked)
    kesitAc(anahtar, { ad, C: st.celik ? st.celik.C : null, id: c && aileKesiti ? c.id : null, bilesim: aileKesiti ? bilesim : null });
  else kesitKapat();
  const alasimli = ELEMENTLER.some((e) => st.alas[e.s] > 0);
  $('gercekNot').className = hazir ? 'kart-not' : 'soluk';   // kesit varsa ayrıntısı bilgi penceresinde
  $('gercekNot').textContent = hazir
    ? t(aileKesiti ? 'api.kesitVar' : 'gercek.var', { ad: st.celik ? st.celik.ad : t('bu.bilesim') })
    : st.celik && st.celik.tur !== 'kayitli'
      ? t('gercek.sirada', { ad: st.celik.ad })
      : alasimli ? t('gercek.yok') : t('gercek.ipucu');
}

/* Kaynakta karbonu olmayan sunucu çeliği: seçili nokta önceki çelikten kalmıştır, o karbonla hesap yanıltır.
   Kullanıcı karbonu kendisi seçene kadar (C kutusu, kaydırıcı, diyagramda tık/sürükleme, ok tuşları) ısıl işlem ve
   soğuma değerleri verilmez; seçince değerler o karbon için, notla gösterilir. Değer karşılaştırması yerine olay
   dinlenir: kesit açılınca nokta yeni sınırlara kırpılabilir, bu bir seçim sayılmamalı. */
const karbonsuzCelik = () => !!(st.celik && st.celik.tur === 'api' && st.celik.C == null);
const karbonBekleniyor = () => karbonsuzCelik() && !st.celik.karbonSecildi;
function karbonSecildi() {
  if (!karbonBekleniyor()) return;
  st.celik.karbonSecildi = true;
  guncelle();
}
inC.addEventListener('input', karbonSecildi);
slC.addEventListener('input', karbonSecildi);
svg.addEventListener('pointerdown', (e) => { if (e.button === 0 && !e.shiftKey) karbonSecildi(); });
svg.addEventListener('keydown', (e) => { if (e.key.startsWith('Arrow')) karbonSecildi(); });

/** Isıl işlem rejimi sunucudan: kütüphane çeliğinde sınıfı belli; elle girilende Cr ≥ %10,5 ise sorulur
    (paslanmaz olabilir). Elle girilen bileşimde karbon değiştikçe istek, imleç durduktan sonra gider. */
let rejimZaman = 0;
function rejimGuncelle() {
  clearTimeout(rejimZaman);
  if (!API.hazir || !st.detay) return rejimIste(null);
  if (st.celik && st.celik.tur === 'api') return rejimIste({ id: st.celik.id });
  if (st.alas.Cr < 10.5) return rejimIste(null);
  const bilesim = { C: +st.C.toFixed(3), ...Object.fromEntries(ELEMENTLER.filter((e) => st.alas[e.s] > 0).map((e) => [e.s, st.alas[e.s]])) };
  if (JSON.stringify({ bilesim }) !== REJIM.anahtar) rejimZaman = setTimeout(() => rejimIste({ bilesim }), 600);
}
function alasGirisleriniYaz() {
  $('kAlas').querySelectorAll('input[data-el]').forEach((i) => { i.value = sayiYaz(st.alas[i.dataset.el]); i.removeAttribute('aria-invalid'); });
  $('alasHata').hidden = true;
}

/* ---------- katman düğmeleri ve bant lejantı ---------- */
const KATMANLAR = [
  { k: 'faz', ad: t('katman.faz') },
  { k: 'bant', ad: t('katman.bant') },
  { k: 'emp', ad: t('katman.emp') },
  { k: 'etiket', ad: t('katman.etiket') },
  { k: 'izgara', ad: t('katman.izgara') },
];
function katmanKur() {
  $('katmanlar').innerHTML = KATMANLAR.map((k) => `<button data-katman="${k.k}" aria-pressed="false" title="${k.ad}" aria-label="${k.ad}">${ikon(k.k)}</button>`).join('');
  $('katmanlar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-katman]');
    if (!b) return;
    const k = b.dataset.katman;
    st.katman[k] = !st.katman[k];
    guncelle();
  });
  // lejantta bandın üstüne gelince o bant vurgulanır; diğerleri soluklaşır
  $('bantLejant').addEventListener('mouseover', (e) => {
    const k = e.target.closest('[data-bant-lejant]');
    const yeni = k ? k.dataset.bantLejant : null;
    if (yeni !== st.bantVurgu) { st.bantVurgu = yeni; guncelle(); }
  });
  $('bantLejant').addEventListener('mouseleave', () => { if (st.bantVurgu) { st.bantVurgu = null; guncelle(); } });
}
let sonBantLejant = '';
function katmanGuncelle() {
  document.body.classList.toggle('detay-acik', st.detay);
  document.body.classList.toggle('kesit-acik', !!KAYNAK.alt);
  $('bantLejant').hidden = !st.detay || !st.katman.bant || donusumsuzRejim();
  const alasimli = model().alasimli;
  $('katmanlar').querySelectorAll('button').forEach((b) => {
    // empirik çizgiler sadece alaşım girilmişse anlamlı
    const emp = b.dataset.katman === 'emp', donusumsuz = donusumsuzRejim() && (emp || b.dataset.katman === 'bant'), pasif = donusumsuz || (emp && !alasimli);
    b.hidden = !st.detay && (emp || b.dataset.katman === 'bant');   // bu ikisi yalnız ısıl işlem modunda
    b.disabled = pasif;
    if (emp || b.dataset.katman === 'bant') b.title = donusumsuz ? t('katman.yok') : pasif ? t('katman.empNot') : t('katman.' + b.dataset.katman);
    b.classList.toggle('aktif', !pasif && !!st.katman[b.dataset.katman]);
    b.setAttribute('aria-pressed', !pasif && !!st.katman[b.dataset.katman]);
  });
  if (!st.detay) return;
  const bekle = karbonBekleniyor();
  const r = bekle ? ISLEM_YOK : islemAraliklari(st.C);
  const html = `<span>${bekle ? t('bantlar.lejant.karbonYok') : t('bantlar.lejant', { C: fmtC(st.C) })}:</span>` + BANTLAR.filter((b) => st.bant[b.k]).map((b) =>
    `<span class="bant-chip" data-bant-lejant="${b.k}"><i style="background:${b.renk}"></i>${b.ad} <b>${r[b.k] ? fmt(r[b.k][0], 0) + '–' + fmt(r[b.k][1], 0) + ' °C' : '—'}</b></span>`).join('');
  if (html !== sonBantLejant) { $('bantLejant').innerHTML = html; sonBantLejant = html; }
}

/* ---------- paslanmaz / dönüşümsüz rejim kartları (sunucudan, api.js) ---------- */
function rejimKartlari(r) {
  const T0 = (T) => (T == null ? '—' : fmt(T, 0) + ' °C');
  const aralik = (a) => (a ? `${fmt(a[0], 0)}–${fmt(a[1], 0)} °C` : '—');
  const kare = (ad, deger, alt) => `<div class="kare"><b>${ad}</b><span>${deger}</span>${alt ? `<div class="kucuk soluk">${alt}</div>` : ''}</div>`;
  const c = r.calphad;
  const ust = {
    solution_annealing: kare(t('rejim.cozeltme'), aralik(r.solution_annealing)) + kare(t('rejim.karburCoz'), T0(c.carbide_solvus), 'M₂₃C₆') + kare(t('rejim.sigma'), T0(c.sigma_solvus)),
    duplex: kare(t('rejim.cozeltme'), aralik(r.solution_annealing)) + kare(t('rejim.sigma'), T0(c.sigma_solvus)) + kare(t('rejim.g475'), aralik(r.embrittlement_475)),
    ferritic: kare(t('rejim.tavlama'), aralik(r.annealing)) + kare(t('rejim.g475'), aralik(r.embrittlement_475)) + kare(t('rejim.sigma'), T0(c.sigma_solvus)),
    maraging: kare(t('rejim.cozeltme'), aralik(r.solution_annealing)) + kare(t('rejim.yaslandirma'), aralik(r.aging)) + kare(t('rejim.sinif'), t('sinif.maraging')),
    no_transformation: kare(t('rejim.karburCoz'), T0(c.carbide_solvus)) + kare(t('rejim.sigma'), T0(c.sigma_solvus)) + kare(t('rejim.sinif'), t('sinif.' + r.steel_class)),
  }[r.mode];
  const satirlar = [];
  if (r.sensitization) {
    const s = r.sensitization;
    satirlar.push(`<tr><td><b>${t('rejim.hassas')}</b> <span class="risk risk-${s.risk}">${t('rejim.risk.' + s.risk)}</span><br>
      <span class="soluk">${t('rejim.hassas.' + s.reason_code)}</span></td><td class="sag"><b>${aralik(s.range)}</b></td></tr>`);
  }
  if (r.mode === 'solution_annealing' || r.mode === 'duplex') {
    satirlar.push(`<tr><td><b>${t('rejim.suVerme')}</b><br><span class="soluk">${t('rejim.suVerme.' + r.mode)}</span></td><td></td></tr>`);
  }
  const notlar = [];
  if (r.mode !== 'maraging' && c.carbide_solvus && r.solution_annealing && c.carbide_solvus > r.solution_annealing[0]) notlar.push(t('rejim.not.karbur', { T: fmt(c.carbide_solvus, 0) }));
  if (c.sigma_solvus) notlar.push(t('rejim.not.sigma.' + (r.mode === 'solution_annealing' || r.mode === 'duplex' ? r.mode : 'genel'), { T: fmt(c.sigma_solvus, 0) }));
  const tav = r.solution_annealing || r.annealing;
  if (tav && c.sigma_solvus > tav[0]) notlar.push(t(c.sigma_solvus > tav[1] ? 'rejim.not.sigmaUst' : 'rejim.not.sigmaAlt', { T: fmt(c.sigma_solvus, 0) }));
  if (r.mode === 'ferritic') notlar.push(t('rejim.not.ferritik'));
  if (r.mode === 'maraging') notlar.push(t('rejim.not.maraging'));
  if (r.mode === 'no_transformation') notlar.push(t('rejim.not.donusumsuz'));
  if (r.ignored_elements && r.ignored_elements.length) notlar.push(t('rejim.not.hesapDisi', { el: r.ignored_elements.join(', ') }));

  $('kIslem').innerHTML = `
    ${baslik(t('rejim.baslik.' + r.mode), t('rejim.meta'))}
    <div class="kritik-ust">${ust}</div>
    ${satirlar.length ? `<table class="liste">${satirlar.join('')}</table>` : ''}
    ${notlar.map((n) => `<div class="kart-not">${n}</div>`).join('')}
    <div class="kart-not">${t('rejim.denge')}</div>`;

  $('kSogu').innerHTML = r.mode === 'solution_annealing' ? `
    ${baslik(t('kart.sogu'), t('rejim.donusumYok'))}
    <table class="liste">
      <tr><td title="Eichelman–Hull">${t('rejim.ms')}</td><td class="sag"><b>${fmt(r.Ms, 0)} °C</b></td></tr>
      <tr><td title="Angel">Md30</td><td class="sag"><b>${fmt(r.Md30, 0)} °C</b></td></tr>
    </table>
    <div class="kucuk" style="margin-top:8px">${t(r.Ms < -100 ? 'rejim.ms.dusuk' : 'rejim.ms.var')}</div>
    <div class="kucuk" style="margin-top:6px">${t(r.Md30 > 0 ? 'rejim.md30.var' : 'rejim.md30.yok')}</div>`
    : `${baslik(t('kart.sogu'), '')}<div class="kucuk">${t('rejim.sogu.' + r.mode)}</div>`;
}

KANCA.panel.push(() => {
  const acik = st.detay;
  for (const id of ['kAlas', 'kIslem', 'kSogu']) $(id).hidden = !acik;
  rejimGuncelle();
  katmanGuncelle();
  kesitNotuYaz();
  if (!acik) return;
  celikUyariYaz();   // rejim sonucu (çözücü hatası, hesaba girmeyen elementler) gelince güncellenir
  if (donusumsuzRejim()) { rejimKartlari(REJIM.veri); return; }
  if (REJIM.bekliyor && (st.celik?.tur === 'api' || st.alas.Cr >= 10.5)) {
    $('kIslem').innerHTML = `${baslik(t('kart.islem'), '')}<div class="kucuk soluk"><span class="donen kucuk-donen"></span> ${t('rejim.bekliyor')}</div>`;
    $('kSogu').innerHTML = `${baslik(t('kart.sogu'), '')}<div class="kucuk soluk">${t('rejim.bekliyor')}</div>`;
    return;
  }
  if (karbonBekleniyor()) {
    $('kIslem').innerHTML = `${baslik(t('kart.islem'), '')}<div class="uyari" style="margin-top:0">${t('karbon.bekle')}</div>`;
    $('kSogu').innerHTML = `${baslik(t('kart.sogu'), '')}<div class="kucuk soluk">${t('karbon.bekle.sogu')}</div>`;
    return;
  }
  // karbonsuz çelikte kullanıcı karbonu seçti: değerlerin hangi karbon için olduğu açıkça yazılır
  const karbonNotu = karbonsuzCelik() ? `<div class="uyari" style="margin:0 0 10px">${t('karbon.secilen', { C: fmtC(st.C) })}</div>` : '';
  const w = st.C, m = model(), a = st.alas;
  const k = kritik(w, m), gercek = k.kaynak === 'hesap';
  const hipo = k.hipo;

  // geçerlilik uyarıları
  const dokme = dokmeMi(w, m);
  const uyarilar = [];
  if (!gercek) {
    if (w > 0.6 && !dokme) uyarilar.push(t('uyari.andrewsC', { C: fmtC(w), sinir: fmtC(0.6) }));
    for (const e of ELEMENTLER) if (a[e.s] > e.max) uyarilar.push(t('uyari.element', { e: e.s, deger: yuzde(fmt(a[e.s], 2)), sinir: yuzde(fmt(e.max, 1)) }));
  } else if (w > 0.6) {
    uyarilar.push(t('uyari.msEmpirik', { sinir: fmtC(0.6) }));
  }
  const uyari = uyarilar.length ? `<div class="uyari">${uyarilar.join('<br>')}</div>` : '';

  // ısıl işlem kartı
  const r = islemAraliklari(w, m);
  const sinifAd = t(hipo ? 'hipo.k' : 'hiper.k');
  // pencerelerin neden verilmediğini / daraltıldığını açıkla
  const notlar = [];
  if (dokme) notlar.push(`<div class="uyari">${t('not.dokme', { C: fmtC(m.gmax) })}</div>`);
  else if (havadaSertlesir(w)) notlar.push(`<div class="kart-not">${t('not.normalHava')}</div>`);
  else if (normalsiz(w)) notlar.push(`<div class="kart-not">${t('not.normalVeri')}</div>`);
  else if (k.tam != null && !r.normal) notlar.push(`<div class="kart-not">${t('not.normalSolidus', { T: fmt(SOLIDUS_H(w), 0), pay: SOLIDUS_PAYI })}</div>`);
  if (gercek && k.ae3 == null) notlar.push(`<div class="kart-not">${t('not.ferritKalir')}</div>`);
  if (k.ae1Alt) notlar.push(`<div class="kart-not">${t('not.gerilimYok')}</div>`);
  else if (!r.gerilim && k.ae1 != null) notlar.push(`<div class="kart-not">${t('not.gerilimDar', { A1: fmt(k.ae1, 0) })}</div>`);
  else if (r.gerilim && r.gerilim[1] < 650) notlar.push(`<div class="kart-not">${t('not.gerilimA1', { A1: fmt(k.ae1, 0), pay: GERILIM_PAYI })}</div>`);
  const kare = (ad, deger, alt) => `<div class="kare"><b>${ad}</b><span>${deger}</span>${alt ? `<div class="kucuk soluk">${alt}</div>` : ''}</div>`;
  const aralik = (t) => (t ? `${fmt(t[0], 0)}–${fmt(t[1], 0)} °C` : '—');
  const T0 = (T) => (T == null ? '—' : fmt(T, 0) + ' °C');
  const satir = (b) => `<tr><td><label class="bant-sec"><input type="checkbox" data-bant="${b.k}" ${st.bant[b.k] ? 'checked' : ''}>
      <i style="--renk:${b.renk}"></i><b title="${b.aciklama}">${b.ad}</b></label></td>
      <td class="sag"><b>${aralik(r[b.k])}</b>${r[b.k] ? '' : `<br><button type="button" class="neden-btn" data-bilgi="kIslem">${t('neden')}</button>`}</td></tr>`;
  // en çok aranan değer en üstte, büyük
  const sr = sertlestirmeAraligi(w, k);
  const ana = sr ? `<div class="ana">${fmt(sr.T[0], 0)}–${fmt(sr.T[1], 0)} <small>°C</small></div>
    <div class="ana-alt">${t('sert.ana')} <span class="soluk">· ${t(/kural/.test(sr.not) ? 'sert.tahmin' : 'sert.standart')}</span></div><div class="kart-not">${t(sr.not, { kaynak: sr.kaynak })}</div>` : r.tavlama ? `<div class="ana">${fmt(r.tavlama[0], 0)}–${fmt(r.tavlama[1], 0)} <small>°C</small></div>
    <div class="ana-alt">${t('bant.tavlama')}</div>` : '';
  const bantTablosu = `<table class="liste">${BANTLAR.map(satir).join('')}</table>`;
  $('kIslem').innerHTML = `
    ${baslik(t('kart.islem'), t('kart.icin', { C: fmtC(w), k: t(gercek ? 'kaynak.hesap' : m.alasimli ? 'kaynak.empirik' : 'kaynak.ikili') }))}
    ${karbonNotu}
    ${ana}
    ${bantTablosu}
    ${gercek ? `<div class="kritik-ust">
      ${kare('Ae1', k.ae1Alt ? '< 550 °C' : T0(k.ae1), t('gk.Ae1.k'))}
      ${kare(hipo ? 'Ae3' : t('kare.A1ustu'), T0(k.ae3), t('gk.Ae3.k'))}
      ${hipo && k.aecm != null && k.aecm > (k.ae3 ?? 0) + 1
        ? kare(t('kare.karburCoz'), T0(k.aecm), t('kare.alasimKarburu'))
        : kare(hipo ? t('kare.sinif') : 'Aecm', hipo ? t('kare.hipo') : T0(k.aecm), hipo ? t('hipo.k') : t('gk.Aecm.k'))}
    </div>
    ${k.ae1Alt ? `<div class="kart-not">${t('not.yuksekNi')}</div>` : ''}
    ${hipo && k.aecm != null && k.aecm > (k.ae3 ?? 0) + 1 ? `<div class="kart-not">${t('not.karburCozunme', { T: fmt(k.aecm, 0), T30: fmt(k.aecm + 30, 0) })}</div>` : ''}
    <div class="kart-not">${t('not.empirikKarsilastirma', { A1: fmt(m.A1, 0), ikinci: m.we > w ? `A3′ ${fmt(m.A3(w), 0)}` : `Acm′ ${fmt(m.Acm(w), 0)}` })}</div>`
    : `<div class="kritik-ust">
      ${kare('A1' + (m.alasimli ? '′' : ''), fmt(m.A1, 0) + ' °C')}
      ${dokme ? kare(t('kare.sinif'), t('kare.dokme'))
        : kare(hipo ? 'A3' + (m.alasimli ? '′' : '') : 'Acm' + (m.alasimli ? '′' : ''), fmt(hipo ? m.A3(w) : m.Acm(w), 0) + ' °C')}
      ${kare(t('kare.otektoidC'), fmtC(m.we), dokme ? t('dokme.k') : sinifAd)}
    </div>`}
    ${notlar.join('')}
    ${hipo || dokme ? '' : `<div class="kart-not">${t('not.hiperSertlestirme')}</div>`}
    ${m.alasimli && !gercek ? `<div class="kart-not">${t('not.ureticiEmpirik')}</div>` : ''}
    ${gercek ? `<div class="kart-not">${t('not.ureticiHesap')}</div>` : ''}
    ${m.alasimli && !gercek ? `<div class="kart-not">${t('not.alasimKaymasi', { dA1: fmt(m.dA1, 0), dA3: fmt(m.dA3, 0), we0: fmtC(WE_H), we: fmtC(m.we) })}</div>` : ''}
    ${uyari}`;

  // soğuma kartı: Ms, sertlik ve sertleşebilirlik bağıntıları çelikler için; dökme demirde verilmez
  if (dokme) {
    $('kSogu').innerHTML = `${baslik(t('kart.sogu'))}<div class="kucuk" style="margin-top:4px">${t('sogu.dokme')}</div>`;
    return;
  }
  const cz = suVermeKarbonu(w, m, k);
  const Ms = msHesap(cz.C, cz.alas || a), Mf = Ms - 215, kati = 1 - cz.kalan - (cz.delta || 0);
  const fM = 1 - MIKRO.kalinti(cz.C, cz.alas || a);
  // karbonla kurulan bağıntı yalnız martenziti bilir; karbürü çok, çözünen karbonu az çelikte (X90CrMoV18) ölçülen sertlik daha yüksektir
  const hrc = martenzitHRC(cz.C), karburHaric = hrc && cz.kalan > 0.02;
  const DI = DIhesap(w);
  const sertlesebilirlik = t(DI < 25 ? 'sb.dusuk' : DI < 60 ? 'sb.orta' : DI < 120 ? 'sb.yuksek' : 'sb.cokYuksek');
  const yapi = cz.alas ? pasSogumaYapisi(fM, kati) : sogumaYapisi(w, m, DI, fM, k, cz.kalan);
  $('kSogu').innerHTML = `
    ${baslik(t('kart.sogu'))}
    <div class="ortamlar">${Object.entries(ORTAMLAR).map(([k, ad]) => `<label class="${st.ortam === k ? 'secili' : ''}"><input type="radio" name="ortam" value="${k}" ${st.ortam === k ? 'checked' : ''}>${ad}</label>`).join('')}</div>
    <div class="buyuk" style="margin-top:10px">${yapi.baslik}</div>
    <div class="kucuk" style="margin-top:4px">${yapi.aciklama}</div>
    <table class="liste" style="margin-top:10px">
      <tr><td>${t('sogu.Ms')}</td><td class="sag"><b>${fmt(Ms, 0)} °C</b></td></tr>
      <tr><td>${t('sogu.Mf')}</td><td class="sag">${fmt(Mf, 0)} °C</td></tr>
      <tr><td>${t('sogu.martenzit')}</td><td class="sag">${fmtP(fM * kati)}</td></tr>
      <tr><td>${t('sogu.kalinti')}</td><td class="sag">${fmtP((1 - fM) * kati)}</td></tr>
      <tr><td>${t('sogu.hrc')}</td><td class="sag">${hrc ? '≈ ' + fmt(hrc, 0) + ' HRC' : '≈ 64–66 HRC'}${karburHaric ? `<br><span class="kucuk soluk">${t('sogu.hrc.haric')}</span>` : ''}</td></tr>
      <tr><td>${t('sogu.DI')}</td><td class="sag">${DI > 180 ? '&gt; 180' : fmt(DI, 0)} mm · ${sertlesebilirlik}</td></tr>
    </table>
    ${cz.kalan > 0.002 ? `<div class="kart-not">${t('sogu.cozunen', { C: fmtC(cz.C), T: fmt(cz.T, 0), k: fmtP(cz.kalan) })}${karburHaric ? ' ' + t('sogu.hrc.not') : ''}</div>` : ''}
    ${cz.delta > 0.002 ? `<div class="kart-not">${t('sogu.delta', { T: fmt(cz.T, 0), o: fmtP(cz.delta) })}</div>` : ''}
    <div class="kart-not">${t('sogu.not', { cizgi: hipo ? 'A3' : 'A1' })}</div>
    ${karbonsuzCelik() ? `<div class="kucuk soluk" style="margin-top:6px">${t('karbon.secilen', { C: fmtC(w) })}</div>` : ''}`;
});

/** Ötektoid karbon: çeliğin hesaplanmış kesitinden, kesit yoksa empirik modelden. Cr-Mo'lu çelikte γ'yı alaşım karbürü
    (M₇C₃...) sınırlayabilir; Fe₃C ağı oluşmadığından ötektoid altı çelikte (k.hipo) o sınır yerine empirik ötektoid kullanılır. */
const otektoidOnbellek = new WeakMap();
function otektoidKarbonu(m, k, C) {
  const we = kesitOtektoidi(m);
  return k.hipo && C >= we ? Math.max(m.we, C) : we;
}
function kesitOtektoidi(m) {
  const K = KAYNAK.alt;
  if (!K) return m.we;
  if (!otektoidOnbellek.has(K)) {
    const satir = [];
    for (let T = K.sinir.y[0]; T <= Math.min(K.sinir.y[1], 900); T += 5) satir.push({ T, r: K.bolgeler(T) });
    otektoidOnbellek.set(K, MIKRO.otektoid(satir));
  }
  const o = otektoidOnbellek.get(K);
  return o ? o.C : m.we;
}
/** Martenzitik paslanmaz havada bile sertleşir; yalnız fırında çok yavaş soğutulunca yumuşar (karar mikroyapı resmiyle ortak) */
function pasSogumaYapisi(fM, kati) {
  const ps = paslanmazCelik();
  if (st.ortam === 'firin' && MIKRO.pasYumusar(ps.veri, ps.n)) return { baslik: t('sy.pas.tav'), aciklama: t('sy.pas.tav.a') };
  return { baslik: t('sy.martenzit') + (fM < 0.95 ? ' ' + t('sy.artiKalinti') : ''),
    aciklama: t(st.ortam === 'firin' ? 'sy.pas.firinMart' : 'sy.pas.mart') + (fM < 0.9 ? ' ' + t('sy.kalinti', { oran: fmtP((1 - fM) * kati) }) : '') };
}
function sogumaYapisi(w, m, DI, fM, k, kalan = 0) {
  // yapı adı: önce proötektoid faz (varsa), sonra perlit; dile göre ayrı kalıplar. Karar mikroyapı resmiyle ortak (model.js)
  const pro = MIKRO.perlitPay(w, otektoidKarbonu(m, k, w)).pro || 'yok';
  const durum = MIKRO.sogumaDurumu(st.ortam, w, DI);
  const kalinti = fM < 0.9 ? ' ' + t('sy.kalinti', { oran: fmtP((1 - fM) * (1 - kalan)) }) : '';
  const catlak = ' ' + t((w > 0.5 || DI > 60) ? 'sy.catlak' : 'sy.temper');
  const martenzit = t('sy.martenzit') + (fM < 0.95 ? ' ' + t('sy.artiKalinti') : '');
  const karar = window.cctKarari && cctKarari();
  if (karar) {      // CCT kartıyla aynı hesap (soguma/bagla.js)
    // baskın yapı, yanında payı %15'i geçen ikinci yapı; ferrit adı yalnız hesapta gerçekten ferrit çıkınca yazılır
    const ad = (q) => {
      const o = q.oran, p = pro === 'ferrit' && o.ferrit < 0.03 ? 'yok' : pro;
      const bas = { perlitKaba: () => t('sy.kabaPerlit.' + p), perlitInce: () => t('sy.incePerlit.' + p), beynit: () => t('cct.beynit'), martenzit: () => (w < 0.2 ? t('sy.dusukC') : martenzit) }[q.yapi]();
      const baskin = q.yapi.startsWith('perlit') ? 'perlit' : q.yapi, pay = { perlit: o.ferrit + o.perlit, beynit: o.beynit, martenzit: o.martenzit };
      const ek = Object.keys(pay).filter((f) => f !== baskin && pay[f] >= 0.15).sort((x, z) => pay[z] - pay[x])[0];
      return bas + (ek ? ' + ' + t('cct.' + ek).toLocaleLowerCase(YEREL) : '');
    };
    const y = karar.yerler, sert = y[0].oran.martenzit > 0.3, yerAd = { yuzey: t('cct.yuzey'), cekirdek: t('cct.merkez') };
    return { baslik: y.length > 1 && ad(y[0]) === ad(y[1]) ? ad(y[0]) : y.map((q) => (q.yer ? `${yerAd[q.yer]}: ` : '') + ad(q)).join('<br>'),
      aciklama: `${t('sy.cct', { cap: fmt(karar.cap, 0) })}: ` + y.map((q) => (q.yer ? `<br>${yerAd[q.yer]}: ` : '') + CctKarti.yapiYaz(q.oran)).join('') + `<span class="kart-not">${t('sy.cct.capNot')}</span>` + (sert ? '<br>' + (kalinti + catlak).trim() : '') };
  }
  switch (st.ortam) {
    case 'firin':
      return { baslik: t('sy.kabaPerlit.' + pro), aciklama: t('sy.firin.a') };
    case 'hava':
      if (durum.yuzey === 'martenzit') return { baslik: t('sy.havaSertlesen'), aciklama: t('sy.havaSertlesen.a') + kalinti };
      return { baslik: t('sy.incePerlit.' + pro), aciklama: t('sy.hava.a') };
    case 'yag':
      if (durum.yuzey === 'martenzit' && !durum.cekirdek) return { baslik: martenzit, aciklama: t('sy.yagYeterli') + kalinti + catlak };
      if (durum.cekirdek) return { baslik: t('sy.martenzitBeynit'), aciklama: t('sy.yagKismi.a') + catlak };
      return { baslik: t('sy.yagYetersiz'), aciklama: t('sy.yagYetersiz.a') };
    case 'su':
      if (w < 0.2) return { baslik: t(durum.cekirdek ? 'sy.dusukC.kismi' : 'sy.dusukC'), aciklama: t('sy.dusukC.a') };
      if (!durum.cekirdek) return { baslik: martenzit, aciklama: t('sy.suHizli') + kalinti + catlak };
      return { baslik: t('sy.suYetersiz'), aciklama: t('sy.suYetersiz.a') + catlak };
  }
}

/* ---------- Çalışma modu: "Faz diyagramı" | "Isıl işlem & alaşım" ---------- */
function detayAyarla(acik) {
  if (st.detay === acik) return;
  st.detay = acik;
  for (const [id, a] of [['modFaz', !acik], ['detayBtn', acik]]) {
    $(id).classList.toggle('aktif', a);
    $(id).setAttribute('aria-pressed', a);
  }
  kesitGuncelle();
  guncelle();
}
$('detayBtn').addEventListener('click', () => detayAyarla(true));
$('modFaz').addEventListener('click', () => detayAyarla(false));
alasKartiKur();
katmanKur();

/* ---------- dil değişince durum korunur (dil.js) ---------- */
function dilDurumuTopla() {
  return {
    C: st.C, T: st.T, detay: st.detay, alas: st.alas, celik: st.celik, ortam: st.ortam, ortamElle: st.ortamElle,
    bant: st.bant, katman: st.katman, mikro: st.mikro, gercek: $('gercekSec').checked,
    cctCap: CCT_KART.cap(),   // soguma/bagla.js
    yuzey: YUZEY.durum(),   // yuzey/bagla.js
    temperSaat: st.temperSaat, kristal: st.kristal,   // soguma/temper_kart.js, kristal/gorunum.js
  };
}
(() => {
  const d = dilDurumuAl();
  if (!d) return;
  if (isFinite(d.C)) st.C = d.C;
  if (isFinite(d.T)) st.T = d.T;
  if (d.alas) for (const e of ELEMENTLER) st.alas[e.s] = +d.alas[e.s] || 0;
  if (ORTAMLAR[d.ortam]) { st.ortam = d.ortam; st.ortamElle = !!d.ortamElle; }
  if (d.bant) Object.assign(st.bant, d.bant);
  if (d.katman) Object.assign(st.katman, d.katman);
  if (d.mikro) st.mikro = { ...d.mikro };   // mikroyapi/kart.js
  st.cctCap = d.cctCap;      // soguma/bagla.js
  st.temperSaat = d.temperSaat; st.kristal = d.kristal;
  st.yuzeyKayit = d.yuzey;   // yuzey/bagla.js açılışta okur
  if (d.gercek === false) $('gercekSec').checked = false;
  alasGirisleriniYaz();
  if (d.celik && d.celik.ad) { st.celik = d.celik; $('celikAra').value = d.celik.ad; celikBilgiYaz(); }
  if (d.detay) detayAyarla(true); else kesitGuncelle();
  // sunucu çeliği: ayrıntılar (normlar, aralıklar, rejim) sunucu hazır olunca yeniden alınır
  if (d.celik && d.celik.tur === 'api') apiHazirOlunca(() => apiCelikSec(d.celik.id, false));
})();

/* Sunucu bulununca: arama listesi açıksa sunucu sonuçlarıyla yenile, rejim ve kesit durumunu güncelle */
apiHazirOlunca(() => {
  if (!$('celikListe').hidden) listeAc();
  kesitGuncelle();
  guncelle();
});
