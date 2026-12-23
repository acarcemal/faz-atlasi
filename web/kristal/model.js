'use strict';
/* Kristal görünümünün hesabı: hangi atom nereye oturur. Ekrana bir şey çizmez (sınama: hesap/test_kristal.js).
   Birim hücreler yapilar.js'ten (COD), fazların alaşım bileşimi bilesim.js'ten (CALPHAD) gelir. */
const KRISTAL = (() => {
  const KUTLE = { Fe: 55.847, C: 12.011, Mn: 54.938, Si: 28.0855, Cr: 51.996, Ni: 58.69, Mo: 95.94, V: 50.9415, W: 183.85, Cu: 63.546 };
  /* Metal konumları eşdeğer olmayan fazlarda büyük/küçük atomların tercih ettiği yerler (CIF'lerdeki doluluklardan):
     önce ağır elementler, sonra Cr kendi konumuna yerleşir, kalanlar rastgele dağılır. */
  const TERCIH = {
    K23: [[['Mo', 'W'], ['8c']]],
    K6: [[['Mo', 'W', 'V'], ['48f']], [['Fe', 'Ni', 'Mn'], ['16d', '32e']]],
    SG: [[['Mo', 'W', 'Cr', 'V'], ['B', 'E', 'C']], [['Fe', 'Ni', 'Mn'], ['A', 'D', 'C']]],
    CHI: [[['Mo', 'W'], ['2a', '8c']], [['Cr'], ['24g1']]],
    LAV: [[['Mo', 'W'], ['4f']]],
  };

  /** Hücre kenarları (Å) dik eksenlerde */
  function eksen(h) {
    const [a, b, c] = h, [al, be, ga] = h.slice(3).map((x) => x * Math.PI / 180);
    const x = c * Math.cos(be), y = c * (Math.cos(al) - Math.cos(be) * Math.cos(ga)) / Math.sin(ga);
    return [[a, 0, 0], [b * Math.cos(ga), b * Math.sin(ga), 0], [x, y, Math.sqrt(Math.max(0, c * c - x * x - y * y))]];
  }
  const dik = (E, f) => [0, 1, 2].map((m) => f[0] * E[0][m] + f[1] * E[1][m] + f[2] * E[2][m]);
  const uzak = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

  /** Fazdaki C (ağırlıkça %) -> metal atomu başına C atomu; x: metallerin atomca %'si */
  function karbonOrani(wC, x) {
    if (!(wC > 0)) return 0;
    let M = 0, top = 0;
    for (const e in x) { M += x[e] * (KUTLE[e] || KUTLE.Fe); top += x[e]; }
    return wC / KUTLE.C / ((100 - wC) / (M / top));
  }
  /** Ağırlıkça % -> metaller arasında atomca % (Fe kalan) */
  function atomca(w) {
    const n = {}; let fe = 100, top = 0;
    for (const e in w) if (KUTLE[e] && w[e] > 0) { fe -= w[e]; if (e !== 'C' && e !== 'Fe') top += n[e] = w[e] / KUTLE[e]; }
    top += n.Fe = Math.max(0, fe) / KUTLE.Fe;
    for (const e in n) n[e] = 100 * n[e] / top;
    return n;
  }
  /** Oranları tam sayıya bölme (en büyük kalan yöntemi) */
  function paylastir(x, N) {
    const e = Object.keys(x), top = e.reduce((s, k) => s + x[k], 0) || 1;
    const o = Object.fromEntries(e.map((k) => [k, Math.floor(N * x[k] / top)]));
    let kalan = N - e.reduce((s, k) => s + o[k], 0);
    for (const k of [...e].sort((a, b) => (N * x[b] / top % 1) - (N * x[a] / top % 1))) { if (kalan-- <= 0) break; o[k]++; }
    return o;
  }
  const rasgele = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  function karistir(l, r) { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }

  /** Östenitin kafes parametresi (oda sıcaklığına indirgenmiş, Å): Dyson & Holmes 1970; x ağırlıkça % */
  const aOstenit = (w) => 3.578 + 0.033 * (w.C || 0) + 0.00095 * (w.Mn || 0) - 0.0002 * (w.Ni || 0) + 0.0006 * (w.Cr || 0) + 0.0031 * (w.Mo || 0) + 0.0018 * ((w.V || 0) + (w.W || 0)) - 0.0004 * (w.Cu || 0);
  /** Martensitin a ve c'si (Å): karbon c eksenini uzatır (Roberts 1953) */
  const martensit = (C) => ({ a: 2.861 - 0.013 * C, c: 2.861 + 0.116 * C });
  function agirlikca(x) { let s = 0; const w = {}; for (const e in x) s += x[e] * KUTLE[e]; for (const e in x) w[e] = 100 * x[e] * KUTLE[e] / s; return w; }

  /** Fazın kafes parametreleri: çeliğe göre değişen fazlarda bağıntıdan, ötekilerde ölçülen kristalden */
  function hucre(faz, x, wC) {
    const h = [...KRISTAL_YAPI[faz].h];
    if (faz === 'G') h[0] = h[1] = h[2] = aOstenit({ ...agirlikca(x), C: wC || 0 });
    if (faz === 'M') { const m = martensit(wC || 0); h[0] = h[1] = m.a; h[2] = m.c; }
    return h;
  }

  /** Atomları yerleştirir.
      kip: 'hucre' tek birim hücre · 'blok' 2×2×2 · 'cevre' bir karbon ve ona değen metaller
      Dönüş: { at: [{p: dik konum, e: element | 'bos', rol, yer}], bag: [[i, j]], kenar: [[p, q]], N, sayi: {element: çizilen}, C, bosluk, h } */
  function kur(faz, x, wC, kip) {
    const Y = KRISTAL_YAPI[faz], h = hucre(faz, x, wC), E = eksen(h), n = kip === 'blok' ? 2 : 1, r = rasgele(faz.length * 977 + faz.charCodeAt(0) * 31 + 7);
    const yer = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++)
      for (const [rol, ad, a, b, c] of Y.at) yer.push({ rol, ad, f: [a + i, b + j, c + k] });
    const metal = yer.filter((a) => a.rol === 'M'), kar = yer.filter((a) => a.rol === 'C'), bos = yer.filter((a) => a.rol === 'O');
    // metal konumlarına elementler
    const sayi = paylastir(x, metal.length), kalan = { ...sayi };
    for (const [el, ks] of TERCIH[faz] || []) for (const kon of ks) for (const e of el) {
      for (const a of karistir(metal.filter((m) => !m.e && m.ad === kon), r)) { if (!(kalan[e] > 0)) break; a.e = e; kalan[e]--; }
    }
    // tek küçük hücrede köşe atomu 8 kez görünür: ana metal köşede durmazsa az olan element çokmuş gibi görünür
    const kopya = (a) => a.f.reduce((s, v) => s * (v < 1e-3 ? 2 : 1), 1), kucuk = n === 1 && metal.length <= 4;
    if (kucuk) {
      const ana = Object.keys(kalan).sort((a, b) => kalan[b] - kalan[a])[0], kose = metal.filter((q) => !q.e).sort((a, b) => kopya(b) - kopya(a))[0];
      if (kose && kalan[ana] > 0) { kose.e = ana; kalan[ana]--; }
    }
    const torba = karistir(Object.keys(kalan).flatMap((e) => Array(kalan[e]).fill(e)), r);
    metal.filter((m) => !m.e).forEach((m, i) => { m.e = torba[i]; });
    // karbon: karbürde yeri bellidir; östenit/martensitte boşlukların küçük bir kısmı dolar
    kar.forEach((a) => { a.e = 'C'; });
    const nC = kar.length || !bos.length ? 0 : Math.min(bos.length, wC > 0 ? Math.max(1, Math.round(karbonOrani(wC, x) * metal.length)) : 0);
    const bosSira = karistir([...bos], r);
    if (kucuk) bosSira.sort((a, b) => kopya(a) - kopya(b));
    bosSira.forEach((a, i) => { a.e = i < nC ? 'C' : 'bos'; if (i < nC) a.rol = 'C'; });
    sayi.C = kar.length + nC;

    // hücre yüzündeki atomlar karşı yüzde de görünür
    const at = [];
    for (const a of yer) {
      const kop = a.f.map((v) => (v < 1e-3 ? [v, v + n] : [v]));
      for (const X of kop[0]) for (const Yy of kop[1]) for (const Z of kop[2]) at.push({ ...a, f: [X, Yy, Z], p: dik(E, [X, Yy, Z]), asil: X === a.f[0] && Yy === a.f[1] && Z === a.f[2] });
    }
    let sonuc = at, kenar = [];
    const karbonlu = at.some((a) => a.e === 'C');
    if (kip === 'cevre' && karbonlu) {
      // karbonun komşuları hücre dışına taşabilir: 3×3×3 kopyadan toplanır
      const m = yer.find((a) => a.e === 'C'), mp = dik(E, m.f), l = [];
      for (const a of yer) if (a.rol === 'M') for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) {
        const p = dik(E, [a.f[0] + i, a.f[1] + j, a.f[2] + k]); l.push({ ...a, p, d: uzak(p, mp), asil: true });
      }
      const en = Math.min(...l.map((a) => a.d));
      const kom = l.filter((a) => a.d < Math.max(en * 1.17, 2.2));
      sonuc = [{ ...m, p: mp, asil: true }, ...kom];
      const eMM = Math.min(...kom.flatMap((a, i) => kom.slice(i + 1).map((b) => uzak(a.p, b.p))));
      kom.forEach((a, i) => kom.slice(i + 1).forEach((b) => { if (uzak(a.p, b.p) < eMM * 1.36) kenar.push([a.p, b.p]); }));
    } else {
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) kenar.push(...kutuKenar(E, [i, j, k]));
    }
    const bag = [];
    const cl = sonuc.map((a, i) => [a, i]).filter(([a]) => a.e === 'C'), ml = sonuc.map((a, i) => [a, i]).filter(([a]) => a.rol === 'M');
    for (const [c, i] of cl) {
      const en = Math.min(...ml.map(([m]) => uzak(m.p, c.p)));
      const esik = kar.length ? Math.max(2.1, Math.min(en, 2.2)) * 1.12 : en * 1.05;
      for (const [m, j] of ml) if (uzak(m.p, c.p) < esik || kip === 'cevre') bag.push([i, j]);
    }
    return { at: sonuc, bag, kenar, N: metal.length, sayi, bosluk: bos.length, h, komsu: kip === 'cevre' ? sonuc.length - 1 : 0 };
  }
  function kutuKenar(E, o) {
    const k = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1]].map((v) => dik(E, v.map((q, i) => q + o[i])));
    return [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 4], [2, 6], [3, 5], [3, 6], [4, 7], [5, 7], [6, 7]].map(([a, b]) => [k[a], k[b]]);
  }

  /** Kütüphanedeki çeliğin bu fazının metal bileşimi: istenen sıcaklığa en yakın hesap. -> { x, T } ya da null */
  function bilesim(id, faz, T) {
    const c = (window.KRISTAL_BILESIM || {})[id];
    if (!c) return null;
    const l = Object.keys(c).filter((k) => c[k][faz]).sort((a, b) => Math.abs(a - T) - Math.abs(b - T));
    return l.length ? { x: c[l[0]][faz], T: +l[0] } : null;
  }
  /** Alaşım elementleri en benzer kütüphane çeliği (bu fazı içerenlerden); celikler: [{id, ad, bil: [[el, min, max, nom]]}] */
  function enYakin(w, faz, celikler) {
    let en = null;
    for (const c of celikler) {
      const k = (window.KRISTAL_BILESIM || {})[c.id];
      if (!k || !Object.values(k).some((f) => f[faz])) continue;
      const n = Object.fromEntries(c.bil.map((b) => [b[0], b[3] || 0]));
      let d = 0;
      for (const e of ['C', 'Mn', 'Si', 'Cr', 'Ni', 'Mo', 'V', 'W', 'Cu']) d += Math.abs((w[e] || 0) - (n[e] || 0)) / (0.15 + (w[e] || 0) + (n[e] || 0));
      if (!en || d < en.d) en = { id: c.id, ad: c.ad, d };
    }
    return en;
  }
  return { kur, hucre, bilesim, enYakin, atomca, karbonOrani, paylastir, aOstenit, martensit, KUTLE };
})();
