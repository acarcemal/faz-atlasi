'use strict';
/* Mikroyapı çizim motoru: model.js'teki tarifi tuvale çizer. Sayfayı ve çeliği tanımaz.
   Bütün uzunluklar µm. Her piksel, konumundan hesaplanır; bu yüzden yakınlaştırınca gerçek ayrıntı çıkar.
   Miktarlar tariften gelir ve tutturulur (test.html); tane boyutu (tek östenitli sıcak yapı dışında), çıta kalınlığı ve renkler temsilidir.
   Dağlama nital varsayılır: Fe₃C ağı ve iri karbür parlak kalıp koyu çerçeveyle, çok ince karbür (lamel, temper çökeltisi)
   koyu görünür. Görünüş, DoITPoMS kütüphanesindeki gerçek mikrograflarla karşılaştırıldı. */
(() => {
  const ALAN = 160;                      // çizilebilen alanın kenarı (µm)
  const TANE = 34, FERRIT = 17;          // temsili östenit ve ferrit tane boyutu; tarifte tane varsa o kullanılır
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
  /* Pikselde görünen yapı parçası (üzerine gelince ad ve anahtar için). Grup → parçaları; ilk parça ayrılamayan hâlidir. */
  const GRUP = {
    sinir: ['sinir'], ferrit: ['ferrit'], perlit: ['perlit', 'perlitF', 'perlitC'], sementit: ['sementit'], karbur: ['karbur'],
    cita: ['cita'], plaka: ['plaka'], kalinti: ['kalinti', 'film'], ayrisan: ['ayrisan'], cokelti: ['cokelti'],
    beynit: ['beynit', 'beynitF', 'beynitC'], ostenit: ['ostenit'], ikiz: ['ikiz'], delta: ['delta'], ada: ['ada'], dubleksF: ['dubleksF'],
    sivi: ['sivi'], deltaT: ['deltaT'], birincilC: ['birincilC'], ledeburit: ['ledeburit', 'ledeburitC', 'ledeburitG'],
    kC: ['kC'], kK7: ['kK7'], kK23: ['kK23'], kK6: ['kK6'], kMC: ['kMC'], kM2C: ['kM2C'], kSG: ['kSG'], kCHI: ['kCHI'], kLAV: ['kLAV'], kCU: ['kCU'],
  };
  const PARCA = Object.values(GRUP).flat(), Y = Object.fromEntries(PARCA.map((p, i) => [p, i]));
  const GRUBU = PARCA.map((p) => Object.keys(GRUP).find((g) => GRUP[g].includes(p)));
  let YER = 0;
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
    const q = tanecik(x, y, r, f, s, px); if (q > 0.5) { SINIF = 'karbur'; YER = Y.karbur; } if (q <= 0) return;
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
    YER = coz < 0.5 ? Y.perlit : l > 0.5 ? Y.perlitC : Y.perlitF;
  }
  /* Diyagramdaki sıcak yapılar: o sıcaklıkta dağlanmış fotoğraf olmaz, renkler fazları ayırmak içindir */
  const sicakG = (id) => { const k = 16 * (H(id, 1, 47) - 0.5); renk(198 + k, 168 + k, 122 + k); SINIF = 'ostenit'; YER = Y.ostenit; };
  const sicakD = (id) => { const k = 12 * (H(id, 1, 40) - 0.5); renk(222 + k, 226 + k, 226 + k); SINIF = 'delta'; YER = Y.deltaT; };
  function hazirPerlit(t) {
    const wx = (x, y) => x + 1.6 * gur(x / 7, y / 7, 31), wy = (x, y) => y + 1.6 * gur(x / 7, y / 7, 32);
    const ferrit = (id) => { if (t.pro === 'ostenit') { sicakG(id); return; } const k = 12 * (H(id, 1, 40) - 0.5); renk(233 + k, 227 + k, 212 + k); SINIF = 'ferrit'; YER = Y.ferrit; };
    const dolgu = t.dolgu === 'delta' ? sicakD : sicakG;
    const sinir = (guc, yari, px) => { const c = cizgi(V.kenar, yari, px); if (c > 0.4) YER = Y.sinir; kar(110, 98, 84, guc * c); };
    if (t.kure) {
      // küreselleşmiş: ferrit taneleri içinde küresel karbür
      return { px(x, y, px) {
        voro(wx(x, y), wy(x, y), FERRIT, 11); ferrit(V.id); SINIF = 'ferrit';
        sinir(0.7, 0.12, px);
        iriKarbur(x, y, 0.32, t.karbur, 45, px);
      } };
    }
    if (t.pro && t.pro !== 'sementit' && t.perlit < 0.5 && !t.yerinde) {
      // ferrit çoğunlukta: perlit ferrit tanelerinin birleşim yerlerinde
      const skor = (x, y) => { voro(wx(x, y), wy(x, y), FERRIT, 11); return V.F3 - V.F1 - 0.2 * H(V.uc, 5, 33) + 0.07 * gur(x / 3, y / 3, 34); };
      const esik = esikBul(skor, t.perlit);
      return { odak: skor, px(x, y, px) {
        const s = skor(x, y);
        if (s < esik) { if (t.dolgu) { dolgu(V.uc); kar(110, 98, 84, 0.6 * (1 - sm(0, 0.02, esik - s))); return; } SINIF = 'perlit'; perlitRengi(x, y, px, V.id, t.aralik); return; }
        ferrit(V.id); sinir(0.75, 0.12, px);
      } };
    }
    // perlit çoğunlukta: ferrit ya da sementit eski östenit tane sınırını izler
    const sem = t.pro === 'sementit', dal = sem ? 0.12 : 0.55;
    const skor = (x, y) => {
      voro(wx(x, y), wy(x, y), t.tane || TANE, 21);
      return V.kenar * (1 + dal * gur(x / 5, y / 5, 35)) + (sem ? 0.15 : 1.6) * gur(x / 2.6, y / 2.6, 36);
    };
    const esik = esikBul(skor, 1 - t.perlit);
    return { odak: skor, px(x, y, px) {
      const s = skor(x, y), tane = V.id, k = V.kenar;
      if (s < esik) {
        if (sem) { SINIF = 'sementit'; YER = Y.sementit; renk(243, 239, 228); kar(62, 52, 44, 0.75 * kirp(esik / (4 * px)) * (1 - sm(0, Math.max(px, 0.07), esik - s))); return; }
        voro(wx(x, y), wy(x, y), 9, 22); ferrit(V.id); sinir(0.7, 0.1, px); return;
      }
      if (t.dolgu) { dolgu(tane); sinir(0.75, 0.12, px); kar(110, 98, 84, 0.6 * (1 - sm(0, Math.max(0.12, px), s - esik))); return; }
      SINIF = 'perlit'; voro(wx(x, y), wy(x, y), 13, 23);
      perlitRengi(x, y, px, (tane ^ Math.imul(V.id, 31)) | 0, t.aralik);
      if (!t.pro) kar(70, 60, 50, 0.4 * cizgi(k, 0.08, px));
    } };
  }

  /* ---------- çıtalı yapılar: martenzit ve beynit ---------- */
  function cita(x, y, px, t) {
    const beynit = t.tur === 'beynit';
    const ax = x + 1.3 * gur(x / 6, y / 6, 51), ay = y + 1.3 * gur(x / 6, y / 6, 52);
    const boyT = t.tane || TANE, boyP = MIKRO.paketBoyu(boyT);
    voro(ax, ay, boyT, 50); const tane = V.id, kT = V.kenar;
    voro(ax, ay, beynit ? 0.77 * boyP : boyP, 53); const pak = H(tane, V.id, 54), kP = Math.min(V.kenar, kT);
    const aci = Math.PI * (H(tane, 1, 55) + Math.floor(pak * 4) / 4 + 0.03 * (H(tane, V.id, 56) - 0.5));   // tanede dört paket doğrultusu
    const c = Math.cos(aci), s = Math.sin(aci), v = -x * s + y * c, u = x * c + y * s + 0.35 * gur(v / 5 + pak * 90, x / 9, 57);
    const T = t.temper || 0, geri = sm(480, 680, T), en = beynit ? 0.55 : 0.32, boy = beynit ? 9 : 7;
    voro(u / 2.2, v / 22, 1, 58, 1); const blok = H(V.id, 1, 59);
    voro(u / en, v / boy, 1, 60, 1); const no = V.id, kC = V.kenar * en, ton = H(no, 2, 61);
    const gor = sm(1.2, 4, en / px);

    if (beynit) {
      // beynitik ferrit açık, çıtaların arasındaki kesikli karbür koyu; uzaktan tüylü ve koyuca
      const g = 172 + (40 + 70 * (1 - gor)) * (blok - 0.5) + 34 * (ton - 0.5) * (0.4 + 0.6 * gor);
      renk(g, g * 0.94, g * 0.84); SINIF = 'beynit'; YER = gor < 0.5 ? Y.beynit : Y.beynitF;
      const kesik = gur(v / 0.9, H(no, 5, 65) * 50, 64) > -0.25 ? 1 : 0.15;
      kar(58, 48, 42, 0.85 * gor * kesik * (1 - 0.5 * geri) * cizgi(kC, 0.045, px)); kar(84, 70, 56, 0.28 * (1 - gor));
      if (gor >= 0.5 && kesik === 1 && cizgi(kC, 0.045, px) > 0.4) YER = Y.beynitC;
      const kt = cizgi(kT, 0.05, px); if (kt > 0.4) YER = Y.sinir; kar(66, 56, 48, 0.4 * kt);
      if (geri > 0) { const q = tanecik(u, v, 0.05 + 0.11 * geri, t.karbur * geri, 63, px); if (q > 0.5) YER = Y.beynitC; kar(58, 48, 42, 0.9 * q); }
      return;
    }
    const koyu = 0.5 * sm(130, 330, T) * (1 - 0.45 * sm(450, 680, T));   // temperlenince dağlanma koyulaşır (temsili)
    // çıtalar arasında kalıntı östenit: payı kadar çıta östenit filmi olarak kalır
    const film = H(no, 6, 66) < (t.filmPay || 0);
    const g = 194 + 66 * (blok - 0.5) * (1 - 0.5 * geri) + (22 + 14 * (1 - gor)) * (ton - 0.5) * (0.35 + 0.65 * gor) * (1 - 0.5 * geri);
    renk(g, g * 0.965, g * 0.89); SINIF = 'martenzit'; YER = Y.cita;
    kar(92, 70, 50, koyu);
    if (film) { SINIF = 'ostenit'; YER = Y.film; kar(240, 234, 218, 0.85); }
    const kalir = H(no, 3, 62) > geri * 0.75 ? 1 : 0.12;                 // yüksek temperde çıta sınırlarının bir kısmı silinir
    kar(84, 74, 64, 0.55 * gor * kalir * cizgi(kC, 0.018, px));
    kar(78, 68, 58, 0.2 * cizgi(kP, 0.03, px)); const kt = cizgi(kT, 0.05, px); if (kt > 0.4) YER = Y.sinir; kar(60, 52, 46, 0.5 * kt);
    if (t.karbur > 0 && !film) {
      const r = T < 400 ? 0.006 + 0.034 * sm(150, 400, T) : 0.04 + 0.12 * sm(400, 690, T), uz = 1 + 2.2 * (1 - sm(350, 600, T));
      const q = tanecik(u, v, r / Math.sqrt(uz), t.karbur, 63, px, uz); if (q > 0.5) YER = Y.cokelti; kar(48, 38, 32, 0.92 * q);
    }
  }

  /* ---------- yüksek karbonlu martenzit: plakalar + kalıntı östenit (+ çıtalı bölgeler) ---------- */
  const HR = 0.2, NR = ALAN / HR, HI = 4, NI = ALAN / HI, BOLGE = 8;
  const taneBul = (x, y, k, boy) => voro(x + 1.2 * gur(x / 8, y / 8, 71), y + 1.2 * gur(x / 8, y / 8, 72), boy, 70, 2, k);
  const bolgeBul = (x, y) => voro(x + 2 * gur(x / 4, y / 4, 74), y + 2 * gur(x / 4, y / 4, 75), BOLGE, 76, 2, true);
  const GEO = new Map();
  function plakaGeometri(t) {
    const boyT = t.tane || TANE, anahtar = [TOHUM, t.cita, t.kalintiSu, boyT].join('|');
    if (GEO.has(anahtar)) return GEO.get(anahtar);
    const N2 = NR * NR, yer = (i) => (i + 0.5) * HR - ALAN / 2;
    const tane = new Int32Array(N2), dolu = new Uint8Array(N2);
    for (let j = 0; j < NR; j++) for (let i = 0; i < NR; i++) { taneBul(yer(i), yer(j), true, boyT); tane[j * NR + i] = V.id; }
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
      const g = tane[n0], enL = boyT * (1 - say / hedef) ** 1.6 + 3.5, enAz = den > 300000 ? 0.6 : 1.4;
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
      if (t.karbur <= 0 || (YER !== Y.plaka && YER !== Y.ayrisan)) return;   // karbür martenzitte (ve ayrışan östenitte) çökelir, duran kalıntı östenitte değil
      const r = 0.012 + 0.03 * sm(180, 400, T) + 0.14 * sm(400, 690, T);
      const q = tanecik(x, y, r, t.karbur, 67, px); if (q > 0.5) YER = Y.cokelti; kar(42, 34, 28, 0.92 * q);
    };
    // karışık yapı uzaktan tek tonda, ince ve eşit görünür (gerçek mikrograflardaki gibi); yaklaşınca iki tür ayrılır
    const kar1 = 0.62 * sm(0, 0.08, t.cita) * sm(0, 0.08, 1 - t.cita), tk = 1 - 0.24 * sm(130, 330, T) * (1 - 0.45 * sm(450, 680, T));
    const ortak = (px) => kar(146 * tk, 127 * tk, 103 * tk, kar1 * sm(0.07, 0.3, px));
    return { px(x, y, px) {
      const kenar = 0.6 * (1 - 0.75 * Math.max(t.cita, 0.7 * sm(230, 400, T)) * sm(0.1, 0.35, px));
      if (citali.size) { bolgeBul(x, y); if (citali.has(V.id)) { cita(x, y, px, t); kar(146, 122, 96, 0.4 * (1 - sm(130, 330, T))); ortak(px); return; } }
      taneBul(x, y, false, t.tane || TANE); const g = V.id;
      renk(236, 230, 214); SINIF = 'ostenit'; YER = ayrisan > 0.5 ? Y.ayrisan : Y.kalinti; kar(120, 106, 90, 0.5 * cizgi(V.kenar, 0.06, px));
      if (ayrisan > 0) { kar(150, 126, 98, 0.75 * ayrisan); if (H(Math.floor(x * 5), Math.floor(y * 5), 68) < ayrisan) SINIF = 'ayrisan'; }   // temperlemede kalıntı östenit ayrışır
      const a = Math.floor((x + ALAN / 2) / HI), b = Math.floor((y + ALAN / 2) / HI);
      if (a >= 0 && b >= 0 && a < NI && b < NI) for (const no of IDX[b * NI + a]) {
        const P = PL[no]; if (P.g !== g) continue;
        const dx = x - P.x, dy = y - P.y, u = (dx * P.c + dy * P.s) * 2 / P.L; if (u <= -1 || u >= 1) continue;
        const v = Math.abs(-dx * P.s + dy * P.c), yari = P.kal / 2 * (1 - u * u); if (v >= yari) continue;
        const q = acik + 40 * (P.ton - 0.5); renk(q, q * 0.87, q * 0.7); SINIF = 'martenzit'; YER = Y.plaka; kar(80, 62, 46, koyu);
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
    const dal = Math.max(6, boy / 5.7), ax = x + 0.02 * boy * gur(x / dal, y / dal, s + 8), ay = y + 0.02 * boy * gur(x / dal, y / dal, s + 9);
    voro(ax, ay, boy, s); const id = V.id, k = V.kenar;
    let g = 216 + 20 * (H(id, 1, s + 2) - 0.5), cz = 0, ikiz = false;
    const kac = H(id, 2, s + 3) < 0.25 ? 0 : H(id, 2, s + 3) < 0.8 ? 1 : 2;   // tanelerin çoğunda ikiz görünür
    for (let q = 0; q < kac; q++) {
      const aci = Math.PI * (H(id, 3, s + 4) + q * 0.39), u = x * Math.cos(aci) + y * Math.sin(aci), ad = boy * (0.55 + 0.7 * H(id, 5 + q, s + 5));
      const n = Math.floor(u / ad), bas = (n + 0.15 + 0.4 * H(n, id + q, s + 6)) * ad, en = ad * (0.05 + 0.18 * H(n, id + q, s + 7));
      if (u > bas && u < bas + en) ikiz = true, g += H(id, 9 + q, s + 5) < 0.5 ? -24 : 8;
      cz = Math.max(cz, cizgi(Math.min(Math.abs(u - bas), Math.abs(u - bas - en)), 0.05, px));
    }
    renk(g, g * 0.985, g * 0.94); SINIF = 'ostenit'; YER = ikiz ? Y.ikiz : Y.ostenit;
    const kc = cizgi(k, 0.14, px); if (kc > 0.4) YER = Y.sinir;
    kar(74, 68, 62, 0.75 * cz); kar(58, 52, 48, 0.85 * kc);
  }
  function hazirTane(t) {
    const ost = t.matris === 'ostenit', skor = bantSkor(t, 3, 81), az = ost ? t.ferrit : t.ada || 0, esik = az > 0.002 ? esikBul(skor, az) : -Infinity;
    return { px(x, y, px) {
      if (ost) {
        ostenitTanesi(x, y, px, t.tane || 34, 84); if (t.sicak) kar(186, 146, 88, 0.42);
        const s = skor(x, y); if (s < esik) { SINIF = 'ferrit'; YER = Y.delta; renk(112, 100, 90); }
      } else {
        const boy = t.tane || 28, dal = Math.max(8, boy / 3.5); voro(x + 0.05 * boy * gur(x / dal, y / dal, 31), y + 0.05 * boy * gur(x / dal, y / dal, 32), boy, 11);
        const k = 14 * (H(V.id, 1, 40) - 0.5); renk(228 + k, 223 + k, 210 + k); SINIF = 'ferrit'; YER = Y.ferrit; if (t.delta0) sicakD(V.id); const c = cizgi(V.kenar, 0.13, px); if (c > 0.4) YER = Y.sinir; kar(84, 74, 64, 0.8 * c);
        if (skor(x, y) < esik) { SINIF = 'martenzit'; YER = Y.ada; const q = 8 * gur(x / 1.2, y / 0.6, 89); renk(150 + q, 138 + q, 122 + q); }
      }
      if (t.karbur > 0.0005) iriKarbur(x, y, 0.32, t.karbur, 45, px);
    } };
  }
  function hazirDubleks(t) {
    // sodyum hidroksitle elektrolitik dağlama gibi: ferrit koyu, östenit açık
    const skor = bantSkor(t, 3.4, 81, 0.5), esik = esikBul(skor, t.ferrit);
    return { px(x, y, px) {
      const s = skor(x, y);
      if (s < esik) { SINIF = 'ferrit'; YER = Y.dubleksF; const k = 8 * gur(x / 9, y / 9, 88); renk(158 + k, 122 + k, 88 + k); return; }
      ostenitTanesi(x, y, px, 16, 91); kar(244, 238, 226, 0.82); kar(70, 52, 40, 0.5 * (1 - sm(0, 0.05, s - esik)));
    } };
  }

  /* ---------- sıvı içinde katı, dökme demir: birincil dendrit ya da Fe₃C levhası + sıvı ya da ledeburit ---------- */
  const DEN = 27;
  function hazirDokme(t) {
    const levha = t.bir === 'sementit';
    // dendrit: her çekirdekten dört kol; levha: uzun, koşut, kalınlığı değişen şeritler
    const dendrit = (x, y) => {
      const a = x + 1.5 * gur(x / 5, y / 5, 101), b = y + 1.5 * gur(x / 5, y / 5, 102);
      voro(a, b, DEN, 103); const j = V.id % 10007 - 5000, i = (V.id - j - 5000) / 10007 - 5000;
      const dx = a - (i + 0.5 + 0.8 * (H(i, j, 103) - 0.5)) * DEN, dy = b - (j + 0.5 + 0.8 * (H(i, j, 104) - 0.5)) * DEN, r = Math.hypot(dx, dy), f = Math.atan2(dy, dx) - Math.PI * H(V.id, 1, 105);
      return r * (1 - 0.34 * Math.cos(4 * f)) + 1.1 * Math.cos(r * 1.5) * Math.abs(Math.sin(2 * f)) + 0.8 * gur(x / 2.4, y / 2.4, 106);
    };
    const serit = (x, y) => {
      const a = x + 5 * gur(x / 30, y / 30, 107), b = y + 5 * gur(x / 30, y / 30, 108); voro(a, b, 62, 109);
      const g = V.id, f = Math.PI * H(g, 1, 110), v = -x * Math.sin(f) + y * Math.cos(f) + 0.5 * gur(x / 9, y / 9, 111), S = 15, n = Math.floor(v / S);
      return Math.abs(v / S - n - 0.3 - 0.4 * H(n, g, 112)) / (0.35 + 0.9 * H(n, g, 113));
    };
    const birSkor = levha ? serit : dendrit, birEsik = t.bir ? esikBul(birSkor, t.pay) : -Infinity;
    // ledeburit: Fe₃C zemininde yuvarlak ve çubuk biçimli östenit (soğuyunca perlit) adacıkları
    const ledSkor = (x, y) => {
      voro(x, y, 21, 114); const f = Math.PI * H(V.id, 1, 115), u = (x * Math.cos(f) + y * Math.sin(f)) / 1.9, v = -x * Math.sin(f) + y * Math.cos(f);
      voro(u + 0.5 * gur(x / 2, y / 2, 116), v + 0.5 * gur(x / 2, y / 2, 117), 2.9, 118); return V.F1;
    };
    const ledEsik = t.zemin === 'ledeburit' ? esikBul(ledSkor, t.ic) : 0;
    const faz = (ad, x, y, px, id) => { if (ad === 'perlit') { SINIF = 'perlit'; perlitRengi(x, y, px, id, t.aralik); } else if (ad === 'delta') sicakD(id); else sicakG(id); };
    const birincil = (x, y) => t.bir && birSkor(x, y) < birEsik, ozEsik = t.oz ? esikBul(birSkor, t.oz.pay) : -Infinity;   // δ ile γ birlikteyse biri öbürünün çekirdeğinde
    return {
      px(x, y, px) {
        const s = t.bir ? birSkor(x, y) : Infinity, id = V.id;
        if (s < birEsik) {
          if (levha) { SINIF = 'sementit'; YER = Y.birincilC; renk(246, 242, 232); kar(62, 52, 44, 0.8 * (1 - sm(0, Math.max(0.012, px / 9), birEsik - s))); return; }
          faz(s < ozEsik ? t.oz.faz : t.bir, x, y, px, id); if (t.bir !== 'perlit') { const c = cizgi(V.kenar, 0.12, px); if (c > 0.4) YER = Y.sinir; kar(90, 78, 64, 0.7 * c); }
          kar(70, 58, 46, 0.6 * (1 - sm(0, Math.max(0.15, px), birEsik - s))); return;
        }
        if (t.zemin === 'sivi') { const k = 7 * gur(x / 14, y / 14, 119); renk(226 + k, 132 + k, 62 + k); SINIF = 'sivi'; YER = Y.sivi; return; }
        const l = ledSkor(x, y), no = V.id, ayri = sm(1.5, 4, 1.2 / px);
        if (l < ledEsik) { faz(t.icFaz, x, y, px, no); YER = Y.ledeburitG; kar(62, 52, 44, 0.5 * (1 - sm(0, Math.max(0.03, px / 2.9), ledEsik - l))); }
        else { SINIF = 'sementit'; YER = Y.ledeburitC; renk(243, 239, 228); }
        if (ayri < 0.5) YER = Y.ledeburit;
      },
      /** Açılışta bakılan yerde birincil payı, bütündekine yakın olsun */
      odak(x, y) { if (!t.bir) return 0; let n = 0; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) n += birincil(x + i * 6, y + j * 6); return Math.abs(n / 81 - t.pay) + 0.002 * Math.hypot(x, y); },
    };
  }

  /* ---------- alaşımlı çelik, seçilen sıcaklık: matris + her karbür/intermetalik kendi payı, biçimi ve rengiyle ---------- */
  // r: yarıçap µm, uz: uzama, kose: köşeli mi. Renkler kesitteki faz renklerinin koyusu; ayırmak içindir
  const KAT = {
    C: { r: 0.6, uz: 1.3, renk: [250, 247, 238] }, K7: { r: 0.62, uz: 1.7, kose: true, renk: [176, 62, 150] }, K23: { r: 0.55, uz: 1.1, renk: [42, 140, 92] },
    K6: { r: 0.55, uz: 1, kose: true, renk: [78, 74, 200] }, MC: { r: 0.4, uz: 1, renk: [14, 150, 150] }, M2C: { r: 0.42, uz: 3, renk: [168, 146, 20] },
    SG: { r: 1.5, uz: 1.8, renk: [222, 122, 34] }, CHI: { r: 0.9, uz: 1.4, renk: [140, 84, 190] }, LAV: { r: 0.8, uz: 1.3, kose: true, renk: [44, 120, 190] }, CU: { r: 0.35, uz: 1, renk: [190, 84, 36] },
  };
  /** Dağınık taneciklere uzaklık: 1 yaklaşık tanecik kenarı. Merkezler payla kaymasın diye aralık basamaklıdır */
  function tanecikSkor({ f, pay }, no) {
    const k = KAT[f], r = k.r * (1 + 1.6 * sm(0.03, 0.2, pay)), S = r * Math.sqrt(Math.PI * k.uz) / Math.pow(2, Math.round(Math.log2(pay)) / 2), s = 130 + 5 * no;
    return (x, y) => {
      const i0 = Math.floor(x / S), j0 = Math.floor(y / S); let en = Infinity;
      for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
        const dx = x - (i + 0.1 + 0.8 * H(i, j, s)) * S, dy = y - (j + 0.1 + 0.8 * H(i, j, s + 1)) * S, a = Math.PI * H(i, j, s + 2), c = Math.cos(a), q = Math.sin(a);
        const u = Math.abs(dx * c + dy * q) / k.uz, v = Math.abs(dy * c - dx * q);
        en = Math.min(en, (k.kose ? Math.max(u, u / 2 + v * 0.866) * 1.05 : Math.hypot(u, v)) / (r * (0.7 + 0.6 * H(i, j, s + 3))));
      }
      return en;
    };
  }
  function hazirDenge(t, tohum) {
    const alt = hazirla(t.matris, tohum), kat = []; TOHUM = tohum;
    t.kat.forEach((q, no) => {
      const skor = tanecikSkor(q, no), once = kat.slice(), kapali = (x, y) => once.some((k) => k.skor(x, y) < k.esik);
      const esik = esikBul((x, y) => { const s = skor(x, y); return s < 3 && kapali(x, y) ? Infinity : s; }, q.pay), yer = [];
      for (let y = -79.5; y < 80; y++) for (let x = -79.5; x < 80; x++) if (Math.abs(x) < 45 && Math.abs(y) < 45 && skor(x, y) < esik) yer.push([x, y]);
      kat.push({ skor, esik, Y: Y['k' + q.f], ad: q.f, renk: KAT[q.f].renk, r: KAT[q.f].r, yer: yer.sort((a, b) => Math.hypot(...a) - Math.hypot(...b)).slice(0, 120) });
    });
    return {
      px(x, y, px) {
        for (const k of kat) {
          const s = k.skor(x, y); if (s >= k.esik) continue;
          SINIF = k.ad; YER = k.Y; renk(...k.renk); kar(40, 32, 30, 0.8 * (1 - sm(0, Math.max(0.16, px / k.r), k.esik - s))); return;
        }
        alt.px(x, y, px);
      },
      /** Açılışta her fazdan en az biri ortaya yakın olsun */
      odak(x, y) {
        let en = 0; for (const k of kat) { let d = 60; for (const [a, b] of k.yer) d = Math.min(d, Math.hypot(a - x, b - y)); en = Math.max(en, d); }
        return en + 0.1 * Math.hypot(x, y) + (alt.odak ? 6 * Math.min(2, alt.odak(x, y)) : 0);
      },
    };
  }

  /* ---------- karışık yapı: { tur: 'karma', parcalar: [{ pay, tarif }] } ----------
     Payların toplamı 1; her parça, alanın payı kadarını kaplayan adalarda çizilir. Adaların yeri temsilidir */
  const ADA_BAKIS = 57;                  // µm; kartın açılıştaki görüş genişliği
  function hazirKarma(t, tohum) {
    const skor = (x, y) => gur(x / 9, y / 9, 91) + 0.45 * gur(x / 3.5, y / 3.5, 92);
    let top = 0; const p = t.parcalar.map((q) => ({ h: hazirla(q.tarif, tohum), ust: esikBul(skor, Math.min(1, (top += q.pay) + 1e-9)) }));
    p[p.length - 1].ust = Infinity;
    const hangi = (x, y) => { const s = skor(x, y); return p.findIndex((q) => s <= q.ust); };
    return {
      px(x, y, px) { p[hangi(x, y)].h.px(x, y, px); },
      /** Açılışta bakılan yerdeki paylar istenene yakın olsun */
      odak(x, y) {
        const say = p.map(() => 0); for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) say[hangi(x + i * ADA_BAKIS / 15, y + j * ADA_BAKIS / 15)]++;
        return say.reduce((e, n, i) => e + Math.abs(n / 225 - t.parcalar[i].pay), 0);
      },
    };
  }
  /** Karışık yapıda verilen grubu (ya da parçayı) çizen tarif; tek yapıda tarifin kendisi */
  function parcaTarifi(t, g) {
    if (!t || t.tur !== 'karma') return t;
    return (t.parcalar.find((q) => gruplar(q.tarif).some((k) => k === g || GRUP[k].includes(g))) || t.parcalar[0]).tarif;
  }

  /* ---------- hazırlık önbelleği ---------- */
  const BELLEK = new Map();
  function hazirla(t, tohum) {
    TOHUM = tohum;
    const k = tohum + JSON.stringify(t);
    let h = BELLEK.get(k);
    if (h) { BELLEK.delete(k); BELLEK.set(k, h); return h; }
    if (t.tur === 'karma') h = hazirKarma(t, tohum);
    else if (t.tur === 'perlit') h = hazirPerlit(t);
    else if (t.tur === 'tane') h = hazirTane(t);
    else if (t.tur === 'dubleks') h = hazirDubleks(t);
    else if (t.tur === 'dokme') h = hazirDokme(t);
    else if (t.tur === 'denge') h = hazirDenge(t, tohum);
    else if (t.tur === 'martenzit' && t.cita < 1) h = hazirPlaka(t);
    else { const q = { ...t, filmPay: t.kalinti || 0 }; h = { px: (x, y, px) => cita(x, y, px, q) }; }
    if (t.delta > 0.002) {
      // su verme sıcaklığında dönüşmeden kalan δ-ferrit: matrisin içinde açık, uzamış adacıklar
      const alt = h.px, skor = bantSkor(t, 3, 81), esik = esikBul(skor, t.delta);
      h = { px(x, y, px) {
        const s = skor(x, y); if (s >= esik) { alt(x, y, px); return; }
        SINIF = 'ferrit'; YER = Y.delta; renk(238, 232, 218); kar(66, 56, 48, 0.7 * (1 - sm(0, 0.06, esik - s)));
      } };
    }
    if (t.kalan > 0) {
      // östenitlemede çözünmeden kalan küresel karbürler, matrisin üstüne
      const alt = h.px;
      h = { px(x, y, px) { alt(x, y, px); iriKarbur(x, y, 0.38, t.kalan, 69, px); } };
    }
    BELLEK.set(k, h); if (BELLEK.size > 10) BELLEK.delete(BELLEK.keys().next().value);
    return h;
  }

  const KAT_AD = Object.keys(KAT).map((f) => 'k' + f);
  const ara = document.createElement('canvas'), HARITA = new WeakMap();   // tuval → son çizimin piksel piksel yapısı
  /** Tuvale çizer. g: { genislik: görüş genişliği µm, mx, my: merkez µm, tohum, kaba: yarım çözünürlük } */
  function ciz(canvas, t, g) {
    const h = hazirla(t, g.tohum), N = canvas.width, n = g.kaba ? N >> 1 : N, px = g.genislik / n, cx = canvas.getContext('2d');
    const im = cx.createImageData(n, n), D = im.data, yer = new Uint8Array(n * n);
    for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q += 4) {
      h.px(g.mx + (i + .5) * px - g.genislik / 2, g.my + (j + .5) * px - g.genislik / 2, px);
      const kum = 5 * (H(i, j, 99) - .5); D[q] = R[0] + kum; D[q + 1] = R[1] + kum; D[q + 2] = R[2] + kum; D[q + 3] = 255; yer[q >> 2] = YER;
    }
    HARITA.set(canvas, { n, yer, im, g });
    if (n === N) cx.putImageData(im, 0, 0);
    else { ara.width = ara.height = n; ara.getContext('2d').putImageData(im, 0, 0); cx.drawImage(ara, 0, 0, N, N); }
  }
  /** Resimde (fx, fy: 0–1) noktasında ne var: [parça ya da grup adları]. İç içe geçmişse iki ad döner. yari: bakılan çevre (tuvalin kesri) */
  /** Bir parçanın (PARCA adı) resimdeki alan payı; örnek noktalardan sayılır */
  const PAYLAR = new Map();
  function parcaPayi(t, tohum, ad) {
    const k = tohum + ad + JSON.stringify(t); if (PAYLAR.has(k)) return PAYLAR.get(k);
    const h = hazirla(t, tohum), N = 90, L = 5 * (t.matris?.tane || t.tane || TANE); let n = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { h.px((i / N - 0.5) * L, (j / N - 0.5) * L, 0.02); if (PARCA[YER] === ad) n++; }
    if (PAYLAR.size > 60) PAYLAR.clear();
    PAYLAR.set(k, n / (N * N)); return n / (N * N);
  }
  MIKRO.parcaPayi = parcaPayi;
  function neVar(canvas, fx, fy, yari) {
    const h = HARITA.get(canvas); if (!h) return null;
    const { n, yer } = h, i0 = Math.floor(fx * n), j0 = Math.floor(fy * n), r = Math.max(1.5, yari * n);
    const say = {}; let top = 0; const ince = {};
    for (let j = Math.ceil(-r); j <= r; j++) for (let i = Math.ceil(-r); i <= r; i++) {
      const a = i0 + i, b = j0 + j; if (i * i + j * j > r * r || a < 0 || b < 0 || a >= n || b >= n) continue;
      const p = PARCA[yer[b * n + a]]; say[p] = (say[p] || 0) + 1; top++;
      if (Math.abs(i) <= 1 && Math.abs(j) <= 1) ince[p] = (ince[p] || 0) + 1;
    }
    if (!top) return null;
    // ince çizgi ve küçük tanecik çevresindekilerin arasında kaybolmasın
    for (const p of [...KAT_AD, 'karbur', 'cokelti', 'sementit', 'sinir']) if (ince[p] >= 3) return [p];
    delete say.sinir;
    const grup = {}; for (const p in say) { const g = GRUBU[Y[p]]; grup[g] = (grup[g] || 0) + say[p]; }
    const sira = Object.keys(grup).sort((a, b) => grup[b] - grup[a]); if (!sira.length) return ['sinir'];
    if (sira[1] && grup[sira[0]] < 0.7 * top && grup[sira[1]] > 0.25 * top) return sira.slice(0, 2).sort((a, b) => Y[a] - Y[b]);
    const p = GRUP[sira[0]].find((q) => (say[q] || 0) >= 0.7 * grup[sira[0]]);
    return [p || sira[0]];
  }
  /** Son çizimde yalnız verilen grubu öne çıkar; grup yoksa resmi olduğu gibi geri koy. ton 0: öne çıkan kendi renginde kalır */
  function vurgula(canvas, grup, ton = 1) {
    const h = HARITA.get(canvas); if (!h || h.n !== canvas.width) return;
    const cx = canvas.getContext('2d'); if (!grup) { cx.putImageData(h.im, 0, 0); return; }
    const im = new ImageData(new Uint8ClampedArray(h.im.data), h.n, h.n), D = im.data, ic = PARCA.map((p) => GRUP[grup].includes(p));
    for (let k = 0, q = 0; k < h.yer.length; k++, q += 4) {
      if (ic[h.yer[k]]) { D[q] += (255 - D[q]) * 0.12 * ton; D[q + 1] += (190 - D[q + 1]) * 0.42 * ton; D[q + 2] *= 1 - 0.55 * ton; }
      else { const g = 58 + 0.22 * D[q]; D[q] = D[q + 1] = D[q + 2] = g; }
    }
    cx.putImageData(im, 0, 0);
  }
  /** Okların göstereceği yerler: resimde seçilebilen her yapıdan bir tane, [{ p, x, y (µm), fx, fy, r (0–1) }].
      eski: önceki hedefler; hâlâ kadrajda duran yerinde kalır, çıkanın yerine ortaya yakın yenisi seçilir. css: tuvalin ekrandaki genişliği */
  let UZ = new Uint16Array(0);
  function hedefler(canvas, eski, css) {
    const h = HARITA.get(canvas); if (!h) return [];
    const { n, yer, g } = h, N = n * n, P = PARCA.length, kes = Math.round(n * 0.05), birim = css / n;
    if (UZ.length < N) UZ = new Uint16Array(N);
    // her pikselin kendi parçasının sınırına uzaklığı (3–4 pah dönüşümü, birim 1/3 piksel)
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
      const p = yer[k]; if (!i || !j || i === n - 1 || j === n - 1) { UZ[k] = 3; continue; }
      UZ[k] = Math.min(yer[k - 1] === p ? UZ[k - 1] + 3 : 3, yer[k - n] === p ? UZ[k - n] + 3 : 3, yer[k - n - 1] === p ? UZ[k - n - 1] + 4 : 4, yer[k - n + 1] === p ? UZ[k - n + 1] + 4 : 4);
    }
    const enUz = new Float64Array(P), say = new Float64Array(P), topUz = new Float64Array(P);
    for (let j = n - 2; j > 0; j--) for (let i = n - 2, k = j * n + i; i > 0; i--, k--) {
      const p = yer[k];
      UZ[k] = Math.min(UZ[k], yer[k + 1] === p ? UZ[k + 1] + 3 : 3, yer[k + n] === p ? UZ[k + n] + 3 : 3, yer[k + n + 1] === p ? UZ[k + n + 1] + 4 : 4, yer[k + n - 1] === p ? UZ[k + n - 1] + 4 : 4);
      say[p]++; topUz[p] += UZ[k]; if (i > kes && j > kes && i < n - kes && j < n - kes && UZ[k] > enUz[p]) enUz[p] = UZ[k];
    }
    // ekranda en az ~3 piksel kalınlığı olmayan şey gösterilmez; ince çizgiler ve halka içine alınan temper karbürü ayrı
    const ince = (p) => p === Y.sinir || p === Y.sementit || p === Y.cokelti;
    // şerit gibi yapılarda en kalın yer (iki koloninin birleşimi gibi) örnek sayılmaz, olağan kalınlık aranır
    const seritMi = [Y.perlitF, Y.perlitC, Y.beynitF, Y.beynitC, Y.cita, Y.plaka, Y.film];
    for (const p of seritMi) if (say[p]) enUz[p] = Math.min(enUz[p], Math.max(3, 2 * topUz[p] / say[p]));
    const olcekAlti = (fx, fy) => fx > 0.68 && fy > 0.86;   // sağ alttaki ölçek çubuğu
    // ince çubuk biçimli karbür de gösterilir, tek piksellik nokta gösterilmez
    const secilir = (k, p) => { if (p !== Y.cokelti) return true; let c = 0; for (let b = -n; b <= n; b += n) for (let a = -1; a <= 1; a++) if (yer[k + b + a] === p) c++; return c >= 4; };
    const uygun = (p) => say[p] > 12 && enUz[p] / 3 * birim >= (ince(p) ? 0.6 : 1.2);
    const sec = [];
    const uzak = (i, j, d) => sec.every((q) => Math.hypot(q.fx * n - i, q.fy * n - j) > d);
    for (const e of eski) {
      const p = Y[e.p], fx = (e.x - g.mx) / g.genislik + 0.5, fy = (e.y - g.my) / g.genislik + 0.5; if (!uygun(p) || fx < 0.05 || fy < 0.05 || fx > 0.95 || fy > 0.95 || olcekAlti(fx, fy)) continue;
      // çözünürlük değişince bir iki piksel kayabilir: yakın çevrede aynı parçayı ara
      const i0 = Math.floor(fx * n), j0 = Math.floor(fy * n), yerinde = yer[j0 * n + i0] === p && secilir(j0 * n + i0, p); let en = null, ek = 0;
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const k = (j0 + b) * n + i0 + a; if (yer[k] === p && secilir(k, p) && (!en || UZ[k] > en)) { en = UZ[k]; ek = k; } }
      if (en && en >= (ince(p) ? 1 : Math.min(0.35 * enUz[p], 24 / birim)) && uzak(i0, j0, 0.06 * n)) sec.push({ p: e.p, x: e.x, y: e.y, fx: yerinde ? fx : (ek % n + 0.5) / n, fy: yerinde ? fy : (((ek / n) | 0) + 0.5) / n, r: en / 3 / n });
    }
    const aday = PARCA.map(() => []), adim = PARCA.map((_, p) => Math.max(1, Math.floor(say[p] / 60000)));
    for (let j = kes; j < n - kes; j++) for (let i = kes, k = j * n + i; i < n - kes; i++, k++) { const p = yer[k]; if (UZ[k] >= 0.6 * Math.min(enUz[p], 0.12 * n * 3) && secilir(k, p) && k % adim[p] === 0 && !olcekAlti(i / n, j / n)) aday[p].push(k); }
    // az yeri olan önce seçilir, bol olan ona göre yer bulur
    const sira = PARCA.map((_, p) => p).filter((p) => uygun(p) && aday[p].length && !sec.some((q) => Y[q.p] === p)).sort((a, b) => aday[a].length - aday[b].length);
    for (const p of sira) {
      let en = Infinity, yk = -1; const tavan = Math.min(enUz[p], 0.12 * n * 3), a = aday[p], s = Math.max(1, Math.floor(a.length / 1500));
      for (let q = 0; q < a.length; q += s) {
        const k = a[q], i = k % n, j = (k / n) | 0, m = Math.hypot(i / n - 0.5, j / n - 0.5) * 2;
        let puan = (ince(p) ? 0.1 : 0.5) * Math.abs(1 - Math.min(UZ[k], 2 * tavan) / tavan) * (UZ[k] > tavan && !seritMi.includes(p) ? 0 : 1) + 0.9 * Math.max(0, m - 0.45);
        for (const o of sec) puan += 1.2 * Math.max(0, 1 - Math.hypot(o.fx - i / n, o.fy - j / n) / 0.26);
        if (puan < en) { en = puan; yk = k; }
      }
      const fx = (yk % n + 0.5) / n, fy = (((yk / n) | 0) + 0.5) / n;
      sec.push({ p: PARCA[p], x: g.mx + (fx - 0.5) * g.genislik, y: g.my + (fy - 0.5) * g.genislik, fx, fy, r: UZ[yk] / 3 / n });
    }
    // lamelleri ayrı gösterilen perlitin (çıtaları gösterilen beynitin) kendisi ayrıca gösterilmez
    return sec.filter((q) => !(q.p === 'perlit' && sec.some((o) => o.p === 'perlitC')) && !(q.p === 'beynit' && sec.some((o) => o.p === 'beynitC')));
  }
  /** Tarifte çizilen yapı grupları, anahtardaki sırayla */
  function gruplar(t) {
    const l = [];
    if (t.tur === 'karma') { const k = new Set(t.parcalar.flatMap((q) => gruplar(q.tarif))), sinir = k.delete('sinir'); return sinir ? [...k, 'sinir'] : [...k]; }
    if (t.tur === 'denge') { const m = gruplar(t.matris), sinir = m.includes('sinir'); return [...m.filter((k) => k !== 'sinir'), ...t.kat.map((q) => 'k' + q.f), ...(sinir ? ['sinir'] : [])]; }
    if (t.tur === 'dokme') {
      if (t.oz) l.push({ ostenit: 'ostenit', delta: 'deltaT' }[t.oz.faz]);
      if (t.bir) l.push({ ostenit: 'ostenit', perlit: 'perlit', delta: 'deltaT', sementit: 'birincilC' }[t.bir]);
      if (t.pay < 0.9995) l.push(t.zemin); return l;
    }
    if (t.dolgu) return [t.pro, t.dolgu === 'delta' ? 'deltaT' : 'ostenit', 'sinir'];
    if (t.tur === 'perlit') { if (t.kure || t.pro === 'ferrit' || t.perlit < 0.0005) l.push('ferrit'); if (t.kure) l.push('karbur'); else if (t.perlit >= 0.0005) l.push('perlit'); if (t.pro === 'sementit' && !t.kure) l.push('sementit'); if (l.includes('ferrit')) l.push('sinir'); }
    else if (t.tur === 'tane') { l.push(...(t.matris === 'ostenit' ? ['ostenit', 'ikiz'] : [t.delta0 ? 'deltaT' : 'ferrit'])); if (t.ferrit > 0.002) l.push('delta'); if (t.ada > 0.002) l.push('ada'); if (t.karbur > 0.0005) l.push('karbur'); l.push('sinir'); }
    else if (t.tur === 'dubleks') l.push('dubleksF', 'ostenit', 'ikiz', 'sinir');
    else {
      if (t.tur === 'beynit') l.push('beynit');
      else {
        if (t.cita > 0) l.push('cita'); if (t.cita < 1) l.push('plaka');
        if (t.cita < 1 && t.kalintiSu > 0.002) l.push(t.kalinti < 0.5 * t.kalintiSu ? 'ayrisan' : 'kalinti'); else if (t.kalinti > 0.02) l.push('kalinti');   // çıtalar arasındaki film bundan azsa seçilemez, ok konmaz
        if (t.karbur > 0) l.push('cokelti');
      }
      if (t.delta > 0.002) l.push('delta'); if (t.kalan > 0) l.push('karbur');
      if (t.tur === 'beynit' || t.cita > 0) l.push('sinir');
    }
    return l;
  }
  /** Anahtardaki küçük örnek: grubun iyi göründüğü yer ve büyütme bulunur. Bulunamazsa false */
  function ornek(canvas, t, grup, tohum) {
    t = parcaTarifi(t, grup);
    const h = hazirla(t, tohum), T = t.temper || 0, tane = (t.matris?.tane || t.tane || 34) / 34;
    const g = { sinir: 16, ferrit: 34, perlit: (t.aralik || 0.3) * 16, sementit: 9, karbur: 4, cita: 7, plaka: 9, kalinti: t.cita < 1 ? 8 : 3, ayrisan: 8,
      cokelti: T < 400 ? 0.7 : 2.4, beynit: 5, ostenit: 44 * tane, ikiz: 26 * tane, delta: 24, ada: 24, dubleksF: 34, sivi: 40, deltaT: 40, birincilC: 30, ledeburit: 13 }[grup] || 7 * KAT[grup.slice(1)].r;
    const ic = PARCA.map((p) => GRUP[grup].includes(p)), px = g / canvas.width, hedef = ['perlit', 'cita', 'beynit'].includes(grup) ? 1 : 0.55;
    let en = Infinity, yer = null;
    for (let k = 0, bulunan = 0; k < (KAT_AD.includes(grup) ? 15000 : 2500) && bulunan < (KAT_AD.includes(grup) ? 8 : 40); k++) {
      const x = 130 * (H(k, 1, 97) - 0.5), y = 130 * (H(k, 2, 97) - 0.5);
      h.px(x, y, px); if (!ic[YER]) continue; bulunan++;
      let pay = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { h.px(x + i * g / 5.5, y + j * g / 5.5, px); pay += ic[YER] / 25; }
      if (Math.abs(pay - hedef) < en) { en = Math.abs(pay - hedef); yer = [x, y]; }
    }
    if (!yer) return false;
    ciz(canvas, t, { genislik: g, mx: yer[0], my: yer[1], tohum }); if (grup !== 'sinir') vurgula(canvas, grup, 0);
    return true;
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
    const o = { perlit: 0, ferrit: 0, sementit: 0, ostenit: 0, martenzit: 0, beynit: 0, delta: 0, sivi: 0 };
    for (const k in s) o[k] = s[k] / n;
    return o;
  }
  /** Tuvalin piksel piksel yapısı; yer verilirse (birden çok çizimden birleştirilmiş resim) onu yazar */
  function harita(canvas, yer, g) {
    if (yer) HARITA.set(canvas, { n: canvas.width, yer, g, im: canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.width) });
    return HARITA.get(canvas).yer;
  }
  Object.assign(MIKRO, { ciz, harita, olc, odak, neVar, hedefler, vurgula, gruplar, parcaTarifi, ornek, GRUP, ALAN });
})();
