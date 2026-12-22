'use strict';
/* Mikroyapı çizim motoru: model.js'teki tarifi tuvale çizer. Sayfayı ve çeliği tanımaz.
   Bütün uzunluklar µm. Her piksel, konumundan hesaplanır; bu yüzden yakınlaştırınca gerçek ayrıntı çıkar.
   Miktarlar tariften gelir ve tutturulur (test.html); tane boyutu, çıta kalınlığı ve renkler temsilidir.
   Dağlama nital varsayılır: Fe₃C ağı ve iri karbür parlak kalıp koyu çerçeveyle, çok ince karbür (lamel, temper çökeltisi)
   koyu görünür. Görünüş, DoITPoMS kütüphanesindeki gerçek mikrograflarla karşılaştırıldı. */
(() => {
  const ALAN = 160;                      // çizilebilen alanın kenarı (µm)
  const TANE = 34, FERRIT = 17;          // temsili östenit ve ferrit tane boyutu
  const { yumusak: sm, kirp } = MIKRO;
  let TOHUM = 1;

  const H = (a, b, s) => {               // tamsayı karma → [0,1)
    let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul((s | 0) + TOHUM * 101, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519);
    return ((h ^ (h >>> 14)) >>> 0) / 4294967296;
  };
  function gur(x, y, s) {                // yumuşak gürültü [-1,1]
    const i = Math.floor(x), j = Math.floor(y);
    let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return 2 * ((H(i, j, s) * (1 - u) + H(i + 1, j, s) * u) * (1 - v) + (H(i, j + 1, s) * (1 - u) + H(i + 1, j + 1, s) * u) * v) - 1;
  }
  /** Voronoi: en yakın hücre, sınıra uzaklık, üçlü birleşime yakınlık. Sonuç V'ye yazılır. */
  const V = { id: 0, uc: 0, F1: 0, F3: 0, kenar: 0 };
  // Tohum noktaları, piksel aynı hücrede kaldıkça yeniden hesaplanmaz (hücre başına bir kez)
  const KI = new Int32Array(25), KJ = new Int32Array(25), _d = new Float64Array(25);
  { let k = 0; for (const dis of [false, true]) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if ((Math.max(Math.abs(i), Math.abs(j)) === 2) === dis) { KI[k] = i; KJ[k++] = j; } }   // önce iç 3×3
  const KOMSU = [];
  function komsuKur(K, i0, j0, s, bas, son) {
    for (let k = bas; k < son; k++) {
      const i = i0 + KI[k], j = j0 + KJ[k];
      K.x[k] = i + 0.5 + 0.8 * (H(i, j, s) - 0.5); K.y[k] = j + 0.5 + 0.8 * (H(i, j, s + 1) - 0.5);
    }
    K.n = son;
  }
  /** kimlik: yalnız V.id gerekiyorsa sınır uzaklığı hesaplanmaz */
  function voro(x, y, d, s, m = 2, kimlik = false) {
    const X = x / d, Y = y / d, i0 = Math.floor(X), j0 = Math.floor(Y), n = m === 2 ? 25 : 9;
    const K = KOMSU[s] || (KOMSU[s] = { i: 0, j: 0, t: -1, n: 0, x: new Float64Array(25), y: new Float64Array(25) });
    if (K.i !== i0 || K.j !== j0 || K.t !== TOHUM) { K.i = i0; K.j = j0; K.t = TOHUM; komsuKur(K, i0, j0, s, 0, 9); }
    const Px = K.x, Py = K.y;
    let k1 = -1, k2 = -1, k3 = -1, d1 = Infinity, d2 = Infinity, d3 = Infinity;
    for (let k = 0; k < n; k++) {
      if (k === 9) {
        // dış halkadaki nokta en az (kenara uzaklık + 1,1) ötededir; üçüncü komşudan uzaksa halka atlanır
        const u = 1.0999 + Math.min(X - i0, i0 + 1 - X, Y - j0, j0 + 1 - Y);
        if (u * u >= (kimlik ? d1 : d3)) break;
        if (K.n < 25) komsuKur(K, i0, j0, s, 9, 25);
      }
      const dx = Px[k] - X, dy = Py[k] - Y, q = dx * dx + dy * dy; _d[k] = q;
      if (q < d1) { k3 = k2; d3 = d2; k2 = k1; d2 = d1; k1 = k; d1 = q; } else if (q < d2) { k3 = k2; d3 = d2; k2 = k; d2 = q; } else if (q < d3) { k3 = k; d3 = q; }
    }
    V.id = (i0 + KI[k1] + 5000) * 10007 + j0 + KJ[k1] + 5000; if (kimlik) return;
    V.uc = V.id ^ ((i0 + KI[k2] + 5000) * 10007 + j0 + KJ[k2] + 5000) ^ ((i0 + KI[k3] + 5000) * 10007 + j0 + KJ[k3] + 5000);
    V.F1 = Math.sqrt(d1); V.F3 = Math.sqrt(d3);
    let e = 9; const X1 = Px[k1], Y1 = Py[k1];
    for (let k = 0; k < n; k++) {
      if (k === 9) {
        // dış halkanın sınırı en az (uzaklık − F1) / 2 ötede olur
        const u = 1.0999 + Math.min(X - i0, i0 + 1 - X, Y - j0, j0 + 1 - Y);
        if ((u - V.F1) / 2 >= e) break;
        if (K.n < 25) komsuKur(K, i0, j0, s, 9, 25);
      }
      if (k === k1) continue;
      const dx = Px[k] - X1, dy = Py[k] - Y1;
      const q = (((Px[k] + X1) / 2 - X) * dx + ((Py[k] + Y1) / 2 - Y) * dy) / Math.sqrt(dx * dx + dy * dy); if (q < e) e = q;
    }
    V.kenar = e * d;
  }

  const R = [0, 0, 0]; let SINIF = '';   // pikselin rengi ve hangi yapıya ait olduğu
  const renk = (r, g, b) => { R[0] = r; R[1] = g; R[2] = b; };
  const kar = (r, g, b, t) => { R[0] += (r - R[0]) * t; R[1] += (g - R[1]) * t; R[2] += (b - R[2]) * t; };
  const cizgi = (uz, yari, px) => 1 - sm(yari, yari + px * 1.1, uz);
  /** Dağınık karbür: yarıçap r, alan kesri f, uzama oranı */
  function tanecik(x, y, r, f, s, px, uzama = 1, ic = 1) {
    const gor = kirp(r / px * 1.6); if (f <= 0 || gor < 0.12) return 0;
    const a = r * Math.sqrt(Math.PI * uzama / f), i0 = Math.floor(x / a), j0 = Math.floor(y / a);
    let o = 0;
    for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
      const q = Math.hypot(x - (i + H(i, j, s)) * a, (y - (j + H(i, j, s + 1)) * a) / uzama), y0 = ic * r * (0.65 + 0.7 * H(i, j, s + 2));
      o = Math.max(o, 1 - sm(y0 - px * 0.5, y0 + px * 0.5, q));
    }
    return o * gor;
  }
  /** İri karbür: koyu çerçeve, yeterince yakından parlak iç */
  function iriKarbur(x, y, r, f, s, px) {
    const q = tanecik(x, y, r, f, s, px); if (q > 0.5) SINIF = 'karbur'; if (q <= 0) return;
    kar(58, 48, 42, 0.92 * q);
    const yakin = sm(1.5, 4, r / px); if (yakin > 0) kar(243, 239, 228, yakin * tanecik(x, y, r, f, s, px, 1, 0.74));
  }
  /** Skorun, alanın istenen payını seçen eşiği */
  function esikBul(skor, pay) {
    const q = []; for (let i = 0; i < 160; i++) for (let j = 0; j < 160; j++) q.push(skor(i - 79.5, j - 79.5));
    q.sort((a, b) => a - b); return pay <= 0 ? -Infinity : pay >= 1 ? Infinity : q[Math.floor(q.length * pay)];
  }

  /* ---------- perlit (ferrit veya sementit ağı ile) ---------- */
  function perlitRengi(x, y, px, koloni, S0) {
    const aci = Math.PI * H(koloni, 2, 41), S = S0 * (1 + 0.8 * H(koloni, 3, 42));   // eğik kesilen koloni daha geniş görünür
    const u = x * Math.cos(aci) + y * Math.sin(aci) + 0.5 * gur(x / 3, y / 3, 43);
    const coz = sm(2.5, 6, S / px), faz = Math.abs(((u / S) % 1 + 1) % 1 - 0.5) * S;
    const l = 1 - sm(0.07 * S, 0.07 * S + Math.max(px, 0.05 * S), faz), t = 52 * (H(koloni, 4, 44) - 0.5) + 10 * gur(x / 6, y / 6, 46);
    const a = 104 + t, b = 90 + t, c = 74 + t;               // ayrılamayan perlit koyu görünür
    renk(a + (224 - 160 * l - a) * coz, b + (216 - 160 * l - b) * coz, c + (198 - 148 * l - c) * coz);
  }
  function hazirPerlit(t) {
    const wx = (x, y) => x + 1.6 * gur(x / 7, y / 7, 31), wy = (x, y) => y + 1.6 * gur(x / 7, y / 7, 32);
    const ferrit = (id) => { const k = 12 * (H(id, 1, 40) - 0.5); renk(233 + k, 227 + k, 212 + k); };
    if (t.kure) {
      // küreselleşmiş: ferrit taneleri içinde küresel karbür
      return { px(x, y, px) {
        voro(wx(x, y), wy(x, y), FERRIT, 11); ferrit(V.id); SINIF = 'ferrit';
        kar(110, 98, 84, 0.7 * cizgi(V.kenar, 0.12, px));
        iriKarbur(x, y, 0.32, t.karbur, 45, px);
      } };
    }
    if (t.pro === 'ferrit' && t.perlit < 0.5) {
      // ferrit çoğunlukta: perlit ferrit tanelerinin birleşim yerlerinde
      const skor = (x, y) => { voro(wx(x, y), wy(x, y), FERRIT, 11); return V.F3 - V.F1 - 0.2 * H(V.uc, 5, 33) + 0.07 * gur(x / 3, y / 3, 34); };
      const esik = esikBul(skor, t.perlit);
      return { odak: skor, px(x, y, px) {
        const s = skor(x, y);
        if (s < esik) { SINIF = 'perlit'; perlitRengi(x, y, px, V.id, t.aralik); return; }
        SINIF = 'ferrit'; ferrit(V.id); kar(110, 98, 84, 0.75 * cizgi(V.kenar, 0.12, px));
      } };
    }
    // perlit çoğunlukta: ferrit ya da sementit eski östenit tane sınırını izler
    const sem = t.pro === 'sementit', dal = sem ? 0.12 : 0.55;
    const skor = (x, y) => {
      voro(wx(x, y), wy(x, y), TANE, 21);
      return V.kenar * (1 + dal * gur(x / 5, y / 5, 35)) + (sem ? 0.15 : 1.6) * gur(x / 2.6, y / 2.6, 36);
    };
    const esik = esikBul(skor, 1 - t.perlit);
    return { odak: skor, px(x, y, px) {
      const s = skor(x, y), tane = V.id, k = V.kenar;
      if (s < esik) {
        if (sem) { SINIF = 'sementit'; renk(243, 239, 228); kar(62, 52, 44, 0.75 * kirp(esik / (4 * px)) * (1 - sm(0, Math.max(px, 0.07), esik - s))); return; }
        SINIF = 'ferrit'; voro(wx(x, y), wy(x, y), 9, 22); ferrit(V.id); kar(110, 98, 84, 0.7 * cizgi(V.kenar, 0.1, px)); return;
      }
      SINIF = 'perlit'; voro(wx(x, y), wy(x, y), 13, 23);
      perlitRengi(x, y, px, (tane ^ Math.imul(V.id, 31)) | 0, t.aralik);
      if (!t.pro) kar(70, 60, 50, 0.4 * cizgi(k, 0.08, px));
    } };
  }

  /* ---------- çıtalı yapılar: martenzit ve beynit ---------- */
  function cita(x, y, px, t) {
    const beynit = t.tur === 'beynit';
    const ax = x + 1.3 * gur(x / 6, y / 6, 51), ay = y + 1.3 * gur(x / 6, y / 6, 52);
    voro(ax, ay, TANE, 50); const tane = V.id, kT = V.kenar;
    voro(ax, ay, beynit ? 10 : 13, 53); const pak = H(tane, V.id, 54), kP = Math.min(V.kenar, kT);
    const aci = Math.PI * (H(tane, 1, 55) + Math.floor(pak * 4) / 4 + 0.03 * (H(tane, V.id, 56) - 0.5));   // tanede dört paket doğrultusu
    const c = Math.cos(aci), s = Math.sin(aci), v = -x * s + y * c, u = x * c + y * s + 0.35 * gur(v / 5 + pak * 90, x / 9, 57);
    const T = t.temper || 0, geri = sm(480, 680, T), en = beynit ? 0.55 : 0.32, boy = beynit ? 9 : 7;
    voro(u / 2.2, v / 22, 1, 58, 1); const blok = H(V.id, 1, 59);
    voro(u / en, v / boy, 1, 60, 1); const no = V.id, kC = V.kenar * en, ton = H(no, 2, 61);
    const gor = sm(1.2, 4, en / px);

    if (beynit) {
      // beynitik ferrit açık, çıtaların arasındaki kesikli karbür koyu; uzaktan tüylü ve koyuca
      const g = 172 + (40 + 70 * (1 - gor)) * (blok - 0.5) + 34 * (ton - 0.5) * (0.4 + 0.6 * gor);
      renk(g, g * 0.94, g * 0.84); SINIF = 'beynit';
      const kesik = gur(v / 0.9, H(no, 5, 65) * 50, 64) > -0.25 ? 1 : 0.15;
      kar(58, 48, 42, 0.85 * gor * kesik * (1 - 0.5 * geri) * cizgi(kC, 0.045, px)); kar(84, 70, 56, 0.28 * (1 - gor));
      kar(66, 56, 48, 0.4 * cizgi(kT, 0.05, px));
      if (geri > 0) kar(58, 48, 42, 0.9 * tanecik(u, v, 0.05 + 0.11 * geri, t.karbur * geri, 63, px));
      return;
    }
    const koyu = 0.5 * sm(130, 330, T) * (1 - 0.45 * sm(450, 680, T));   // temperlenince dağlanma koyulaşır (temsili)
    // çıtalar arasında kalıntı östenit: payı kadar çıta östenit filmi olarak kalır
    const film = H(no, 6, 66) < (t.filmPay || 0);
    const g = 194 + 66 * (blok - 0.5) * (1 - 0.5 * geri) + (22 + 14 * (1 - gor)) * (ton - 0.5) * (0.35 + 0.65 * gor) * (1 - 0.5 * geri);
    renk(g, g * 0.965, g * 0.89); SINIF = 'martenzit';
    kar(92, 70, 50, koyu);
    if (film) { SINIF = 'ostenit'; kar(240, 234, 218, 0.85); }
    const kalir = H(no, 3, 62) > geri * 0.75 ? 1 : 0.12;                 // yüksek temperde çıta sınırlarının bir kısmı silinir
    kar(84, 74, 64, 0.55 * gor * kalir * cizgi(kC, 0.018, px));
    kar(78, 68, 58, 0.2 * cizgi(kP, 0.03, px)); kar(60, 52, 46, 0.5 * cizgi(kT, 0.05, px));
    if (t.karbur > 0) {
      const r = T < 400 ? 0.006 + 0.034 * sm(150, 400, T) : 0.04 + 0.12 * sm(400, 690, T), uz = 1 + 2.2 * (1 - sm(350, 600, T));
      kar(48, 38, 32, 0.92 * tanecik(u, v, r / Math.sqrt(uz), t.karbur, 63, px, uz));
    }
  }

  /* ---------- yüksek karbonlu martenzit: plakalar + kalıntı östenit (+ çıtalı bölgeler) ---------- */
  const HR = 0.2, NR = ALAN / HR, HI = 4, NI = ALAN / HI, BOLGE = 8;
  const taneBul = (x, y, k) => voro(x + 1.2 * gur(x / 8, y / 8, 71), y + 1.2 * gur(x / 8, y / 8, 72), TANE, 70, 2, k);
  const bolgeBul = (x, y) => voro(x + 2 * gur(x / 4, y / 4, 74), y + 2 * gur(x / 4, y / 4, 75), BOLGE, 76, 2, true);
  const GEO = new Map();
  function plakaGeometri(t) {
    const anahtar = [TOHUM, t.cita, t.kalintiSu].join('|');
    if (GEO.has(anahtar)) return GEO.get(anahtar);
    const N2 = NR * NR, yer = (i) => (i + 0.5) * HR - ALAN / 2;
    const tane = new Int32Array(N2), dolu = new Uint8Array(N2);
    for (let j = 0; j < NR; j++) for (let i = 0; i < NR; i++) { taneBul(yer(i), yer(j), true); tane[j * NR + i] = V.id; }
    // çıtalı bölgeler: hücreler rastgele sırayla, istenen paya ulaşana kadar
    const citali = new Set();
    if (t.cita > 0) {
      const bolge = new Int32Array(N2), say = new Map();
      for (let j = 0; j < NR; j++) for (let i = 0; i < NR; i++) { bolgeBul(yer(i), yer(j)); bolge[j * NR + i] = V.id; say.set(V.id, (say.get(V.id) || 0) + 1); }
      let top = 0;
      for (const [id, n] of [...say].sort((a, b) => H(a[0], 1, 77) - H(b[0], 1, 77))) if (top + n / 2 < t.cita * N2) { citali.add(id); top += n; }
      for (let n = 0; n < N2; n++) if (citali.has(bolge[n])) dolu[n] = 1;
    }
    let bos = 0; for (let n = 0; n < N2; n++) bos += 1 - dolu[n];
    const hedef = Math.max(bos - t.kalintiSu * N2, 0);

    let d = 987 + TOHUM * 7919;
    const rnd = () => { d = (d + 0x6D2B79F5) | 0; let q = Math.imul(d ^ (d >>> 15), 1 | d); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
    const PL = [], IDX = Array.from({ length: NI * NI }, () => []);
    let say = 0;
    for (let den = 0; den < 600000 && say < hedef; den++) {
      const i = (rnd() * NR) | 0, j = (rnd() * NR) | 0, n0 = j * NR + i; if (dolu[n0]) continue;
      const g = tane[n0], enL = 34 * (1 - say / hedef) ** 1.6 + 3.5, enAz = den > 300000 ? 0.6 : 1.4;
      const aci = Math.PI * (H(g, (rnd() * 6) | 0, 73) + 0.04 * (rnd() - 0.5)), c = Math.cos(aci), s = Math.sin(aci);
      // plaka, tane sınırına ya da önceki plakaya çarpınca durur
      const git = (yon) => { let k = 0; for (; k * HR < enL / 2; k++) { const a = Math.floor(i + .5 + yon * k * c), b = Math.floor(j + .5 + yon * k * s); if (a < 0 || b < 0 || a >= NR || b >= NR || dolu[b * NR + a] || tane[b * NR + a] !== g) break; } return k * HR; };
      const l1 = git(1), l2 = git(-1), L = l1 + l2; if (L < enAz) continue;
      const x = yer(i) + c * (l1 - l2) / 2, y = yer(j) + s * (l1 - l2) / 2, kal = kirp(L * (0.09 + 0.08 * rnd()), 0.35, 2.8);
      const bx = Math.abs(c) * L / 2 + kal, by = Math.abs(s) * L / 2 + kal, sn = (q) => kirp(Math.floor((q + ALAN / 2) / HR), 0, NR - 1);
      const ia = sn(x - bx), ib = sn(x + bx), ja = sn(y - by), jb = sn(y + by), no = PL.length, ton = rnd(); let ek = 0;
      for (let b = ja; b <= jb; b++) for (let a = ia; a <= ib; a++) {
        const n = b * NR + a; if (dolu[n] || tane[n] !== g) continue;
        const dx = yer(a) - x, dy = yer(b) - y, u = (dx * c + dy * s) * 2 / L;
        if (Math.abs(u) < 1 && Math.abs(-dx * s + dy * c) < kal / 2 * (1 - u * u)) { dolu[n] = 1; ek++; }
      }
      if (!ek) continue;
      say += ek; PL.push({ x, y, c, s, L, kal, g, ton });
      for (let b = Math.floor(ja * HR / HI); b <= Math.floor(jb * HR / HI); b++) for (let a = Math.floor(ia * HR / HI); a <= Math.floor(ib * HR / HI); a++) IDX[b * NI + a].push(no);
    }

    const sonuc = { citali, PL, IDX };
    GEO.set(anahtar, sonuc); if (GEO.size > 4) GEO.delete(GEO.keys().next().value);
    return sonuc;
  }
  function hazirPlaka(t) {
    const { citali, PL, IDX } = plakaGeometri(t);
    const T = t.temper || 0, koyu = 0.35 * sm(130, 330, T) * (1 - 0.45 * sm(450, 680, T)), ayrisan = 1 - (t.kalintiSu ? t.kalinti / t.kalintiSu : 0);
    const acik = 132 + 44 * t.cita + 24 * sm(230, 400, T);   // karışık yapıda plaka ile çıta bölgesi yama gibi ayrılmasın
    const karburler = (x, y, px) => {
      if (t.karbur <= 0) return;
      const r = 0.012 + 0.03 * sm(180, 400, T) + 0.14 * sm(400, 690, T);
      kar(42, 34, 28, 0.92 * tanecik(x, y, r, t.karbur, 67, px));
    };
    // karışık yapı uzaktan tek tonda, ince ve eşit görünür (gerçek mikrograflardaki gibi); yaklaşınca iki tür ayrılır
    const kar1 = 0.62 * sm(0, 0.08, t.cita) * sm(0, 0.08, 1 - t.cita), tk = 1 - 0.24 * sm(130, 330, T) * (1 - 0.45 * sm(450, 680, T));
    const ortak = (px) => kar(146 * tk, 127 * tk, 103 * tk, kar1 * sm(0.07, 0.3, px));
    return { px(x, y, px) {
      const kenar = 0.6 * (1 - 0.75 * Math.max(t.cita, 0.7 * sm(230, 400, T)) * sm(0.1, 0.35, px));
      if (citali.size) { bolgeBul(x, y); if (citali.has(V.id)) { cita(x, y, px, t); kar(146, 122, 96, 0.4 * (1 - sm(130, 330, T))); ortak(px); return; } }
      taneBul(x, y); const g = V.id;
      renk(236, 230, 214); SINIF = 'ostenit'; kar(120, 106, 90, 0.5 * cizgi(V.kenar, 0.06, px));
      if (ayrisan > 0) { kar(150, 126, 98, 0.75 * ayrisan); if (H(Math.floor(x * 5), Math.floor(y * 5), 68) < ayrisan) SINIF = 'ayrisan'; }   // temperlemede kalıntı östenit ayrışır
      const a = Math.floor((x + ALAN / 2) / HI), b = Math.floor((y + ALAN / 2) / HI);
      if (a >= 0 && b >= 0 && a < NI && b < NI) for (const no of IDX[b * NI + a]) {
        const P = PL[no]; if (P.g !== g) continue;
        const dx = x - P.x, dy = y - P.y, u = (dx * P.c + dy * P.s) * 2 / P.L; if (u <= -1 || u >= 1) continue;
        const v = Math.abs(-dx * P.s + dy * P.c), yari = P.kal / 2 * (1 - u * u); if (v >= yari) continue;
        const q = acik + 40 * (P.ton - 0.5); renk(q, q * 0.87, q * 0.7); SINIF = 'martenzit'; kar(80, 62, 46, koyu);
        kar(70, 56, 42, kenar * (1 - sm(0, Math.max(px, 0.09), yari - v)));
        if (P.kal > 0.7) kar(62, 50, 40, 0.7 * cizgi(v, 0.03, px) * (1 - sm(0.8, 1, Math.abs(u))));   // orta damar
        break;
      }
      karburler(x, y, px); ortak(px);
    } };
  }

  /* ---------- paslanmaz: östenit / ferrit taneleri, dubleks, δ-ferrit ---------- */
  /** Yassı gürültü: δ-ferrit adacıkları ve dubleks bantları için. Haddelenmiş yapıda yatay uzar, dökümde uzamaz. */
  function bantSkor(t, en, s, puruz = 1) {
    const bx = t.dokum ? en * 1.5 : en * 4, by = t.dokum ? en * 1.3 : en;
    return (x, y) => {
      const a = x + 0.35 * bx * gur(x / bx, y / by, s), b = y + 0.8 * by * gur(x / (bx * 1.3), y / (by * 2), s + 1);
      return gur(a / bx, b / by, s + 2) + 0.55 * puruz * gur(a / (bx * 0.45), b / (by * 0.5), s + 3) + 0.15 * puruz * gur(a / (bx * 0.15), b / (by * 0.2), s + 4);
    };
  }
  /** Tavlanmış östenit tanesi: düz sınırlı ikiz bantları. boy: tane boyutu */
  function ostenitTanesi(x, y, px, boy, s) {
    const ax = x + 0.02 * boy * gur(x / 6, y / 6, s + 8), ay = y + 0.02 * boy * gur(x / 6, y / 6, s + 9);
    voro(ax, ay, boy, s); const id = V.id, k = V.kenar;
    let g = 216 + 20 * (H(id, 1, s + 2) - 0.5), cz = 0;
    const kac = H(id, 2, s + 3) < 0.25 ? 0 : H(id, 2, s + 3) < 0.8 ? 1 : 2;   // tanelerin çoğunda ikiz görünür
    for (let q = 0; q < kac; q++) {
      const aci = Math.PI * (H(id, 3, s + 4) + q * 0.39), u = x * Math.cos(aci) + y * Math.sin(aci), ad = boy * (0.55 + 0.7 * H(id, 5 + q, s + 5));
      const n = Math.floor(u / ad), bas = (n + 0.15 + 0.4 * H(n, id + q, s + 6)) * ad, en = ad * (0.05 + 0.18 * H(n, id + q, s + 7));
      if (u > bas && u < bas + en) g += H(id, 9 + q, s + 5) < 0.5 ? -24 : 8;
      cz = Math.max(cz, cizgi(Math.min(Math.abs(u - bas), Math.abs(u - bas - en)), 0.05, px));
    }
    renk(g, g * 0.985, g * 0.94); SINIF = 'ostenit';
    kar(74, 68, 62, 0.75 * cz); kar(58, 52, 48, 0.85 * cizgi(k, 0.14, px));
  }
  function hazirTane(t) {
    const ost = t.matris === 'ostenit', skor = bantSkor(t, 3, 81), az = ost ? t.ferrit : t.ada || 0, esik = az > 0.002 ? esikBul(skor, az) : -Infinity;
    return { px(x, y, px) {
      if (ost) {
        ostenitTanesi(x, y, px, 34, 84);
        const s = skor(x, y); if (s < esik) { SINIF = 'ferrit'; renk(112, 100, 90); }
      } else {
        voro(x + 1.4 * gur(x / 8, y / 8, 31), y + 1.4 * gur(x / 8, y / 8, 32), 28, 11);
        const k = 14 * (H(V.id, 1, 40) - 0.5); renk(228 + k, 223 + k, 210 + k); SINIF = 'ferrit'; kar(84, 74, 64, 0.8 * cizgi(V.kenar, 0.13, px));
        if (skor(x, y) < esik) { SINIF = 'martenzit'; const q = 8 * gur(x / 1.2, y / 0.6, 89); renk(150 + q, 138 + q, 122 + q); }
      }
      if (t.karbur > 0.0005) iriKarbur(x, y, 0.32, t.karbur, 45, px);
    } };
  }
  function hazirDubleks(t) {
    // sodyum hidroksitle elektrolitik dağlama gibi: ferrit koyu, östenit açık
    const skor = bantSkor(t, 3.4, 81, 0.5), esik = esikBul(skor, t.ferrit);
    return { px(x, y, px) {
      const s = skor(x, y);
      if (s < esik) { SINIF = 'ferrit'; const k = 8 * gur(x / 9, y / 9, 88); renk(158 + k, 122 + k, 88 + k); return; }
      ostenitTanesi(x, y, px, 16, 91); kar(244, 238, 226, 0.82); kar(70, 52, 40, 0.5 * (1 - sm(0, 0.05, s - esik)));
    } };
  }

  /* ---------- hazırlık önbelleği ---------- */
  const BELLEK = new Map();
  function hazirla(t, tohum) {
    TOHUM = tohum;
    const k = tohum + JSON.stringify(t);
    let h = BELLEK.get(k);
    if (h) { BELLEK.delete(k); BELLEK.set(k, h); return h; }
    if (t.tur === 'perlit') h = hazirPerlit(t);
    else if (t.tur === 'tane') h = hazirTane(t);
    else if (t.tur === 'dubleks') h = hazirDubleks(t);
    else if (t.tur === 'martenzit' && t.cita < 1) h = hazirPlaka(t);
    else { const q = { ...t, filmPay: t.kalinti || 0 }; h = { px: (x, y, px) => cita(x, y, px, q) }; }
    if (t.delta > 0.002) {
      // su verme sıcaklığında dönüşmeden kalan δ-ferrit: matrisin içinde açık, uzamış adacıklar
      const alt = h.px, skor = bantSkor(t, 3, 81), esik = esikBul(skor, t.delta);
      h = { px(x, y, px) {
        const s = skor(x, y); if (s >= esik) { alt(x, y, px); return; }
        SINIF = 'ferrit'; renk(238, 232, 218); kar(66, 56, 48, 0.7 * (1 - sm(0, 0.06, esik - s)));
      } };
    }
    if (t.kalan > 0) {
      // östenitlemede çözünmeden kalan küresel karbürler, matrisin üstüne
      const alt = h.px;
      h = { px(x, y, px) { alt(x, y, px); iriKarbur(x, y, 0.38, t.kalan, 69, px); } };
    }
    BELLEK.set(k, h); if (BELLEK.size > 6) BELLEK.delete(BELLEK.keys().next().value);
    return h;
  }

  const ara = document.createElement('canvas');
  /** Tuvale çizer. g: { genislik: görüş genişliği µm, mx, my: merkez µm, tohum, kaba: yarım çözünürlük } */
  function ciz(canvas, t, g) {
    const h = hazirla(t, g.tohum), N = canvas.width, n = g.kaba ? N >> 1 : N, px = g.genislik / n, cx = canvas.getContext('2d');
    const im = cx.createImageData(n, n), D = im.data;
    for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q += 4) {
      h.px(g.mx + (i + .5) * px - g.genislik / 2, g.my + (j + .5) * px - g.genislik / 2, px);
      const kum = 5 * (H(i, j, 99) - .5); D[q] = R[0] + kum; D[q + 1] = R[1] + kum; D[q + 2] = R[2] + kum; D[q + 3] = 255;
    }
    if (n === N) cx.putImageData(im, 0, 0);
    else { ara.width = ara.height = n; ara.getContext('2d').putImageData(im, 0, 0); cx.drawImage(ara, 0, 0, N, N); }
  }
  /** Yakınlaşınca ilginç bir yere bakılsın: perlitli yapılarda perlit/ağ merkezine en yakın nokta */
  function odak(t, tohum) {
    const h = hazirla(t, tohum); if (!h.odak) return [0, 0];
    let en = Infinity, yer = [0, 0];
    for (let j = -30; j <= 30; j++) for (let i = -30; i <= 30; i++) { const s = h.odak(i * .7, j * .7); if (s < en) { en = s; yer = [i * .7, j * .7]; } }
    return yer;
  }
  /** Denetim: bütün alandaki yapı payları */
  function olc(t, tohum) {
    const h = hazirla(t, tohum), s = {}; let n = 0;
    for (let y = -78; y < 78; y += .4) for (let x = -78; x < 78; x += .4) { h.px(x, y, .2); s[SINIF] = (s[SINIF] || 0) + 1; n++; }
    const o = { perlit: 0, ferrit: 0, sementit: 0, ostenit: 0, martenzit: 0, beynit: 0 };
    for (const k in s) o[k] = s[k] / n;
    return o;
  }
  Object.assign(MIKRO, { ciz, olc, odak, ALAN });
})();
