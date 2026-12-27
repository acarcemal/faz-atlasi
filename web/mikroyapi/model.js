'use strict';
/* Mikroyapı modeli: çelik + işlem → çizilecek yapının tarifi. Sayfayı ve çizimi tanımaz; hepsi saf fonksiyon.
   Tarif (cizim.js bunu çizer):
     { tur: 'perlit', pro: 'ferrit'|'sementit'|null, perlit: 0..1, aralik: µm, kure: bool, karbur: 0..1 }
     { tur: 'martenzit', kalinti: 0..1, cita: 0..1, temper: °C|null, karbur: 0..1, kalan: çözünmemiş karbür 0..1 }
     { tur: 'beynit', temper: °C|null, karbur: 0..1 }
     { tur: 'tane', matris: 'ostenit'|'ferrit', ferrit: δ payı, ada: martenzit adacığı payı, karbur: 0..1, sigma: 0..1, dokum: bool }
     { tur: 'dubleks', ferrit: 0..1, dokum: bool }
   Faz diyagramındaki (sıcak) yapılar, denge():
     { tur: 'perlit', pro: 'ferrit'|'sementit'|'ostenit', perlit: 0..1, dolgu: 'ostenit'|'delta' }  perlitin yerinde henüz dönüşmemiş faz
     { tur: 'tane', matris, sicak: true, delta0: bool }
     { tur: 'dokme', bir: 'ostenit'|'perlit'|'delta'|'sementit'|null, pay: birincil payı, zemin: 'sivi'|'ledeburit', ic: ledeburitteki
       östenit/perlit payı, icFaz: 'ostenit'|'perlit' }
   Paslanmazda martenzit tarifine delta (δ-ferrit payı) eklenir; bütün tariflerde T: payların hesaplandığı sıcaklık. */
const MIKRO = (() => {
  const C_FE3C = 6.67, C_ALFA = 0.01;
  const kirp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b);
  const yumusak = (a, b, x) => { const t = kirp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const top = (k, a) => Object.keys(k).reduce((s, e) => s + k[e] * (a[e] || 0), 0);

  /** Martenzit başlangıcı (°C). %0,3 C altında Andrews (1965, doğrusal), %0,5 üstünde van Bohemen (2012, karbona üstel);
      arası yumuşak geçiş. Doğrusal bağıntı yüksek karbonda Ms'i fazla düşürüyor. */
  function ms(C, a = {}) {
    const andrews = 539 - 423 * C - top({ Mn: 30.4, Ni: 17.7, Cr: 12.1, Mo: 7.5 }, a);
    const bohemen = 565 - 600 * (1 - Math.exp(-0.96 * C)) - top({ Mn: 31, Si: 13, Cr: 10, Ni: 18, Mo: 12 }, a);
    const g = yumusak(0.3, 0.5, C);
    return andrews * (1 - g) + bohemen * g;
  }
  /** Koistinen–Marburger hız katsayısı (1/K), bileşime bağlı: van Bohemen (2012) */
  function kmKatsayi(C, a = {}) {
    const k = 27.2 - top({ Mn: 0.14, Si: 0.21, Cr: 0.11, Ni: 0.08, Mo: 0.05 }, a) - 19.8 * (1 - Math.exp(-1.56 * C));
    return Math.max(k, 5) / 1000;
  }
  /** 20 °C'deki kalıntı östenit payı */
  function kalinti(C, a = {}) {
    const M = ms(C, a);
    return M > 20 ? Math.exp(-kmKatsayi(C, a) * (M - 20)) : 1;
  }

  /** Beklenen yapı (~25 mm kesit). Soğuma kartının yazısı da resim de bu kararı kullanır. */
  function sogumaDurumu(ortam, C, DI) {
    const tek = (y) => ({ yuzey: y, cekirdek: null });
    switch (ortam) {
      case 'firin': return tek('perlitKaba');
      case 'hava': return tek(DI > 150 ? 'martenzit' : 'perlitInce');
      case 'yag': return DI >= 50 ? tek('martenzit') : DI >= 25 ? { yuzey: 'martenzit', cekirdek: 'beynit' } : tek('perlitInce');
      default: return DI >= 15 ? tek('martenzit') : { yuzey: 'martenzit', cekirdek: 'perlitInce' };
    }
  }

  /** Kesit satırlarından ötektoid: (çok kararlı MC hariç) karbürsüz östenit bölgesinin en alt noktası. Yüksek Ni'de Ae1 hesap aralığının
      altında kalsa da bulunur. */
  function otektoid(rows) {
    let en = null;
    for (const r of rows) {
      const g = r.r.filter((q) => q.p.includes('G') && q.p.every((f) => f === 'G' || f === 'MC'));
      if (g.length && (!en || r.T < en.T)) en = { C: (g[0].x[0] + g[g.length - 1].x[1]) / 2, T: r.T };
    }
    // bölge ilk satırdan başlıyorsa dibi hesap aralığının dışındadır
    return en && en.T > rows[0].T ? en : null;
  }

  /** Kaldıraç kuralı: proötektoid faz ve perlit payı */
  function perlitPay(C, we) {
    if (Math.abs(C - we) < 0.015) return { pro: null, perlit: 1 };
    if (C < we) return { pro: 'ferrit', perlit: kirp((C - C_ALFA) / (we - C_ALFA)) };
    return { pro: 'sementit', perlit: kirp((C_FE3C - C) / (C_FE3C - we)) };
  }
  /** Perlit lamel aralığı (µm), ötektoid çelik bağıntısı; dT: dönüşümün A1'in kaç °C altında olduğu */
  const lamelAraligi = (dT) => 8.02 / dT;
  // Aşırı soğumalar ölçülmüş lamel aralıklarından geri seçildi: fırında 0,316 µm, havada 0,203 µm (Rajput ve ark. 2020, %0,71 C
  // ray çeliği); yağ/suda perlite dönüşen çekirdek için 10 °C/s'de ölçülen ~0,11 µm (Zhang ve ark. 2024, %0,69 C)
  const DT = { perlitKaba: 25, perlitInce: 40, hizli: 72 };

  /** Östenitleme sıcaklığında karbonun ne kadarı çözünür: doyum karbonu Cd, çözünmeyen karbür payı */
  function cozunen(C, Cd) {
    return Cd != null && Cd < C - 0.005 ? { C: Cd, kalan: (C - Cd) / (C_FE3C - Cd) } : { C, kalan: 0 };
  }

  /** yapi: sogumaDurumu'nun değeri · g: { C, alas, we, kure, temper, kalan, hizli: yağ/su mu }; C: östenitte çözünmüş karbon */
  function tarif(yapi, g) {
    const karbur = g.C / C_FE3C;
    if (yapi === 'perlitKaba' || yapi === 'perlitInce') {
      return { tur: 'perlit', ...perlitPay(g.C, g.we), aralik: lamelAraligi(DT[g.hizli && yapi === 'perlitInce' ? 'hizli' : yapi]), kure: !!g.kure && yapi === 'perlitKaba', karbur };
    }
    const temper = g.temper || null;
    // karbür ~200 °C'de belirir, ~400 °C'de tamamlanır (temsili)
    const cikan = temper ? karbur * yumusak(180, 400, temper) : 0;
    if (yapi === 'beynit') return { tur: 'beynit', temper, karbur };
    const ky = kalinti(g.C, g.alas);
    // %0,6 C altı çıta, %1,0 üstü plaka; kalıntı östenit plakaların arasında durduğu için çıta payına sınır konur
    const cita = Math.min(1 - yumusak(0.6, 1.0, g.C), g.C <= 0.6 ? 1 : kirp(1 - 2.2 * ky));
    // kalıntı östenit ~230–320 °C arasında ayrışır
    return { tur: 'martenzit', kalinti: temper ? ky * (1 - yumusak(230, 320, temper)) : ky, kalintiSu: ky, cita, temper, karbur: cikan, kalan: g.kalan || 0 };
  }

  /* ---------- Fe–Fe₃C diyagramındaki nokta: denge yapısı ---------- */
  /** w: karbon (%), n: { p: bölgedeki fazlar, oran: { faz: pay } }, v: { wa, we, wc: ötektoid; lG, lL: ötektik karbonları }.
      Paylar kaldıraç kuralıdır. A1 altında östenitin yerini perlit alır (paylar A1'in hemen altındaki değerler).
      → { tarif, liste: [[sözlük adı, pay]] } */
  function denge(w, n, v) {
    const f = (k) => n.oran[k] || 0, var_ = (...k) => k.length === n.p.length && k.every((x) => n.p.includes(x)), aralik = lamelAraligi(DT.perlitKaba);
    const tek = { A: ['ferrit', false], D: ['ferrit', true], G: ['ostenit', false] };
    const dokme = (bir, pay, zemin, ic = 0, icFaz = null) => ({ tur: 'dokme', duzen: (bir === 'sementit' ? 'levha' : 'dendrit') + zemin, bir: pay > 0.0005 ? bir : null, pay, zemin, ic, icFaz, aralik });
    if (n.p.length === 1) {
      const k = n.p[0];
      if (k === 'L') return { tarif: dokme(null, 0, 'sivi'), liste: [['L', 1]] };
      if (k === 'C') return { tarif: dokme('sementit', 1, 'ledeburit', 0.5, 'perlit'), liste: [['C', 1]] };
      return { tarif: { tur: 'tane', matris: tek[k][0], sicak: true, delta0: tek[k][1], ferrit: 0, ada: 0, karbur: 0 }, liste: [[k, 1]] };
    }
    if (var_('L', 'C')) return { tarif: dokme('sementit', f('C'), 'sivi'), liste: [['birC', f('C')], ['L', f('L')]] };
    if (n.p.includes('L')) { const k = n.p.find((x) => x !== 'L'); return { tarif: dokme(k === 'D' ? 'delta' : 'ostenit', f(k), 'sivi'), liste: [[k, f(k)], ['L', f('L')]] }; }
    const kenar = (pro, pay, dolgu) => ({ tur: 'perlit', duzen: 'kenar', pro, perlit: 1 - pay, dolgu, aralik, kure: false, karbur: 0 });
    // soğuyunca en az %30 perlit kalacaksa ferrit her sıcaklıkta aynı tane sınırlarında durur: sıcak ve soğuk resim aynı yeri gösterir
    const son = (w - v.wa) / (v.we - v.wa), yerinde = son >= 0.3 && son < 1 ? { yerinde: true } : {};
    if (var_('A', 'G')) return { tarif: { ...kenar('ferrit', f('A'), 'ostenit'), ...yerinde }, liste: [['A', f('A')], ['G', f('G')]] };
    if (var_('D', 'G')) return { tarif: kenar('ostenit', f('G'), 'delta'), liste: [['D', f('D')], ['G', f('G')]] };
    const soguk = var_('A', 'C');
    if (w > v.lG) {
      // birincil faz ve ledeburit ötektikte ayrılır; soğurken östenitten çıkan Fe₃C ledeburitin Fe₃C'üne eklenir
      const g0 = (v.wc - w) / (v.wc - v.lG), g = soguk ? (v.wc - w) / (v.wc - v.we) : f('G'), ic = soguk ? 'perlit' : 'ostenit';
      if (w < v.lL) {
        const bir = kirp((v.lL - w) / (v.lL - v.lG)) * g / g0;
        return { tarif: dokme(ic, bir, 'ledeburit', kirp((g - bir) / (1 - bir)), ic), liste: [[soguk ? 'birP' : 'birG', bir], ['ledeburit', 1 - bir]] };
      }
      const bir = kirp((w - v.lL) / (v.wc - v.lL));
      return { tarif: dokme('sementit', bir, 'ledeburit', bir < 1 ? kirp(g / (1 - bir)) : 0, ic), liste: [['birC', bir], ['ledeburit', 1 - bir]] };
    }
    if (!soguk) return { tarif: kenar('sementit', f('C'), 'ostenit'), liste: [['agC', f('C')], ['G', f('G')]] };
    if (w <= v.wa) return { tarif: { tur: 'tane', matris: 'ferrit', sicak: true, delta0: false, ferrit: 0, ada: 0, karbur: 0 }, liste: [['A', f('A')], ['terC', f('C')]] };
    const hipo = w < v.we, perlit = hipo ? (w - v.wa) / (v.we - v.wa) : (v.wc - w) / (v.wc - v.we), pro = 1 - perlit < 0.005 ? null : hipo ? 'ferrit' : 'sementit';
    return { tarif: { tur: 'perlit', pro, perlit: pro ? perlit : 1, aralik, kure: false, karbur: 0, ...(hipo ? yerinde : {}) }, liste: pro ? [[hipo ? 'proA' : 'agC', 1 - perlit], ['perlit', perlit]] : [['perlit', 1]] };
  }

  /* ---------- paslanmaz çelikler ---------- */
  const PAS_SINIF = ['austenitic_stainless', 'fe_ni_alloy', 'semi_austenitic_stainless', 'ferritic_stainless', 'martensitic_stainless', 'duplex_stainless'];
  const KARBUR = ['C', 'K7', 'K23', 'K6', 'MC', 'M2C'];
  /** Dubleks çelikte çözeltiye alma sıcaklığındaki ferrit payı: IMOA dubleks kılavuzundaki bağıntı (1050–1150 °C için verilmiş) */
  function dubleksFerrit(n, T) {
    const cr = (n.Cr || 0) + 1.73 * (n.Si || 0) + 0.88 * (n.Mo || 0), ni = (n.Ni || 0) + 24.55 * (n.C || 0) + 21.75 * (n.N || 0) + 0.4 * (n.Cu || 0);
    return kirp((-20.93 + 4.01 * cr - 5.6 * ni + 0.016 * T) / 100);
  }
  /** Dökme östenitik paslanmazda katılaşmadan kalan ferrit: Schoefer diyagramı (ASTM A800). Bağıntı Cre/Nie'yi ferrit yüzdesinden verir; ters çözülür */
  function dokumFerrit(n) {
    const cr = (n.Cr || 0) + 1.5 * (n.Si || 0) + 1.4 * (n.Mo || 0) + (n.Nb || 0) - 4.99;
    const ni = (n.Ni || 0) + 30 * (n.C || 0) + 0.5 * (n.Mn || 0) + 26 * ((n.N ?? 0.02) - 0.02) + 2.77, oran = cr / ni;
    const g = (F) => 0.9 + 3.38883e-2 * F - 5.58175e-4 * F * F + 4.22861e-6 * F ** 3;
    if (oran <= 0.9) return 0;
    let a = 0, b = 70; for (let i = 0; i < 30; i++) { const o = (a + b) / 2; if (g(o) < oran) a = o; else b = o; }
    return a / 100;
  }
  /** Eichelman & Hull (1953): östenitik paslanmazda Ms */
  const msOstenitik = (n) => 1302 - 42 * (n.Cr || 0) - 61 * (n.Ni || 0) - 33 * (n.Mn || 0) - 28 * (n.Si || 0) - 1667 * ((n.C || 0) + (n.N || 0));
  /** Ti ve Nb karbonu bağlar: { karbur: TiC + NbC payı, bos: bağlanmayan karbonun oranı } */
  function kararliKarbur(n) {
    // 0,25'in altındaki Ti kütüphanede kalıntı sınırı olarak geçiyor, bilerek katılmış sayılmaz
    const C = n.C || 0, ti = n.Ti >= 0.25 ? Math.min(C, n.Ti / 3.99) : 0, nb = Math.min(C - ti, (n.Nb || 0) / 7.74);
    return { karbur: (ti * 4.99 + nb * 8.74) / 100, bos: C > 0 ? (C - ti - nb) / C : 0 };
  }
  /** Su verme sıcaklığında östenit, çözünmemiş karbür ve δ-ferrit (martenzitik paslanmaz). v: paslanmaz.js'teki { f, g } */
  function pasOstenit(n, v, T) {
    const kk = kararliKarbur(n), kalan = KARBUR.reduce((s, k) => s + (v.f[k] || 0), 0) * kk.bos + kk.karbur;
    return { C: (v.g.C || 0) * kk.bos, alas: v.g, kalan, delta: v.f.A || 0, T };
  }
  /** Yumuşatılmış hâl (fırında soğutma) olabilir mi: A1'i çok düşük, Ni'li türler fırında da martenzite dönüşür */
  const pasYumusar = (veri, n) => !!veri[750] && (n.Ni || 0) < 1.5;
  /** Paslanmaz çeliğin tarifi. n: nominal bileşim, veri: PASLANMAZ[id], ek: { ortam, temper, dokum } */
  function paslanmaz(sinif, n, veri, ek = {}) {
    const dokum = !!ek.dokum;
    if (sinif === 'duplex_stainless') {
      const T = 1060, ferrit = dubleksFerrit(n, T);
      return ferrit < 0.03 ? { tur: 'tane', matris: 'ostenit', ferrit, ada: 0, karbur: 0, sigma: 0, dokum, T } : { tur: 'dubleks', ferrit, dokum, T };
    }
    if (!veri) return null;
    const tane = (T, matris) => {
      const f = veri[T].f, kk = kararliKarbur(n);
      // motor azotu tanımaz: azotla östenitik kalan çelikte denge ferriti yanlıştır. Ferritikte tavda oluşan östenit soğuyunca martenzite döner
      const delta = matris !== 'ostenit' ? 0 : dokum ? dokumFerrit(n) : n.N >= 0.1 ? 0 : f.A || 0;
      return { tur: 'tane', matris, ferrit: delta, ada: T === 800 ? f.G || 0 : 0, karbur: KARBUR.reduce((s, k) => s + (f[k] || 0), 0) * kk.bos + kk.karbur, sigma: f.SG || 0, dokum, T };
    };
    const mart = (T) => {
      const o = pasOstenit(n, veri[T], T);
      return { ...tarif('martenzit', { C: o.C, alas: o.alas, kalan: o.kalan, temper: ek.temper }), delta: o.delta, dokum, T };
    };
    if (sinif === 'ferritic_stainless') return veri[800] ? tane(800, 'ferrit') : null;
    if (sinif === 'martensitic_stainless') {
      if (ek.ortam === 'firin' && pasYumusar(veri, n)) return tane(750, 'ferrit');
      return veri[1020] ? mart(1020) : null;
    }
    if (!veri[1075]) return null;
    // Ms oda sıcaklığının üstündeyse çözeltiye almadan sonra östenit kalmaz
    const g = veri[1075].g, dusuk = sinif === 'semi_austenitic_stainless' || msOstenitik(n) > 20;
    return sinif !== 'fe_ni_alloy' && dusuk && ms(g.C || 0, g) > 100 ? mart(1075) : tane(1075, 'ostenit');
  }

  return { PAS_SINIF, dubleksFerrit, dokumFerrit, kararliKarbur, pasOstenit, pasYumusar, paslanmaz, ms, kmKatsayi, kalinti, sogumaDurumu, otektoid, perlitPay, cozunen, lamelAraligi, tarif, denge, yumusak, kirp };
})();
