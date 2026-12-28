'use strict';
/* Mikroyapı modeli: çelik + işlem → çizilecek yapının tarifi. Sayfayı ve çizimi tanımaz; hepsi saf fonksiyon.
   Tarif (cizim.js bunu çizer):
     { tur: 'perlit', pro: 'ferrit'|'sementit'|null, perlit: 0..1, aralik: µm, kure: bool, karbur: 0..1 }
     { tur: 'martenzit', kalinti: 0..1, cita: 0..1, temper: °C|null, karbur: 0..1, kalan: çözünmemiş karbür 0..1, tane: önceki östenit tanesi µm }
     { tur: 'beynit', temper: °C|null, karbur: 0..1 }
     { tur: 'tane', matris: 'ostenit'|'ferrit', ferrit: δ payı, ada: martenzit adacığı payı, karbur: 0..1, sigma: 0..1, dokum: bool }
     { tur: 'dubleks', ferrit: 0..1, dokum: bool }
   Faz diyagramındaki (sıcak) yapılar, denge():
     { tur: 'perlit', pro: 'ferrit'|'sementit'|'ostenit', perlit: 0..1, dolgu: 'ostenit'|'delta' }  perlitin yerinde henüz dönüşmemiş faz
     { tur: 'tane', matris, sicak: true, delta0: bool, tane: µm }  tane: taneYaz() ekler
     { tur: 'dokme', bir: 'ostenit'|'perlit'|'delta'|'sementit'|null, pay: birincil payı, zemin: 'sivi'|'ledeburit', ic: ledeburitteki
       östenit/perlit payı, icFaz: 'ostenit'|'perlit', oz: birincilin çekirdeğindeki öbür katı { faz, pay } }
     { tur: 'denge', matris: yukarıdakilerden biri, kat: [{ f: faz kodu, pay }] }  alaşımlı çelik: matrisin içinde karbür ve intermetalikler, noktaDengesi()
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
      // birincil faz ve ledeburit ötektikte ayrılır; soğurken birincil östenitten çıkan Fe₃C resimde ledeburitin Fe₃C'üne eklenir, listede ayrı yazılır
      const g0 = (v.wc - w) / (v.wc - v.lG), g = soguk ? (v.wc - w) / (v.wc - v.we) : f('G'), ic = soguk ? 'perlit' : 'ostenit';
      if (w < v.lL) {
        const bir0 = kirp((v.lL - w) / (v.lL - v.lG)), bir = bir0 * g / g0;
        return { tarif: dokme(ic, bir, 'ledeburit', kirp((g - bir) / (1 - bir)), ic), liste: [[soguk ? 'birP' : 'birG', bir], ['ledeburit', 1 - bir0], ['ikC', bir0 - bir]] };
      }
      const bir = kirp((w - v.lL) / (v.wc - v.lL));
      return { tarif: dokme('sementit', bir, 'ledeburit', bir < 1 ? kirp(g / (1 - bir)) : 0, ic), liste: [['birC', bir], ['ledeburit', 1 - bir]] };
    }
    if (!soguk) return { tarif: kenar('sementit', f('C'), 'ostenit'), liste: [['agC', f('C')], ['G', f('G')]] };
    if (w <= v.wa) return { tarif: { tur: 'tane', matris: 'ferrit', sicak: true, delta0: false, ferrit: 0, ada: 0, karbur: 0 }, liste: [['A', f('A')], ['terC', f('C')]] };
    const hipo = w < v.we, perlit = hipo ? (w - v.wa) / (v.we - v.wa) : (v.wc - w) / (v.wc - v.we), pro = 1 - perlit < 0.005 ? null : hipo ? 'ferrit' : 'sementit';
    return { tarif: { tur: 'perlit', pro, perlit: pro ? perlit : 1, aralik, kure: false, karbur: 0, ...(hipo ? yerinde : {}) }, liste: pro ? [[hipo ? 'proA' : 'agC', 1 - perlit], ['perlit', perlit]] : [['perlit', 1]] };
  }

  /** Alaşımlı çeliğin kesitinde seçilen nokta. fazlar: [{ f, oran }] (kesit.js: oranlar). → { tarif, liste } ya da null.
      Uzun bekleme (denge) varsayılır: karbürler tanecik hâlindedir; yalnız östenitle dengedeki Fe₃C tane sınırında ağ yapar. */
  function noktaDengesi(fazlar) {
    const o = {}; for (const { f, oran } of fazlar) if (oran >= 0.0005) o[f] = oran;
    if (o.L && o.A) { o.D = (o.D || 0) + o.A; delete o.A; }   // sıvıyla birlikte duran ferrit δ'dır
    if (o.A && o.D) { o.A += o.D; delete o.D; }
    const baz = ['L', 'D', 'A', 'G'].filter((f) => o[f]), ag = o.C && baz.join() === 'G';
    if (!baz.length) return null;
    const b = baz.reduce((s, f) => s + o[f], ag ? o.C : 0), kati = baz.filter((f) => f !== 'L').sort((p, q) => o[q] - o[p]), ad = { A: 'ferrit', D: 'delta', G: 'ostenit' };
    const kenar = (pro, pay, dolgu) => ({ tur: 'perlit', duzen: pro + dolgu, pro, perlit: 1 - pay, dolgu, aralik: lamelAraligi(DT.perlitKaba), kure: false, karbur: 0 });
    let matris;
    if (o.L) {
      const pay = 1 - o.L / b;
      matris = { tur: 'dokme', duzen: 'sivi' + kati.join(''), bir: kati.length ? ad[kati[0]] : null, pay, zemin: 'sivi', ic: 0, icFaz: null, aralik: 0, ...(kati[1] ? { oz: { faz: ad[kati[1]], pay: o[kati[1]] / b } } : {}) };
    } else if (ag) matris = kenar('sementit', o.C / b, 'ostenit');
    else if (o.G && o.A) matris = kenar('ferrit', o.A / b, 'ostenit');
    else if (o.G && o.D) matris = kenar('ostenit', o.G / b, 'delta');
    else matris = { tur: 'tane', duzen: baz[0], matris: o.G ? 'ostenit' : 'ferrit', sicak: true, delta0: !!o.D, ferrit: 0, ada: 0, karbur: 0 };
    // çok olan önce yerleşir
    const kat = Object.keys(o).filter((f) => !baz.includes(f) && !(ag && f === 'C')).sort((p, q) => o[q] - o[p]).map((f) => ({ f, pay: o[f] }));
    return { tarif: { tur: 'denge', duzen: matris.duzen + kat.map((k) => k.f).sort(), matris, kat },
      liste: [...baz.map((f) => [f, o[f]]), ...(ag ? [['agC', o.C]] : []), ...kat.map((k) => [k.f, k.pay])] };
  }

  /* ---------- tane boyutu ---------- */
  /** Standart bekleme süresi (dk), parça kalınlığına göre: SAE AMS 2759 çizelgesi, hava ya da koruyucu gazlı fırın */
  function standartSure(kalinlik) {
    const b = [[6.4, 25], [12.7, 45], [25.4, 60], [38.1, 75], [50.8, 90], [63.5, 105], [76.2, 120]].find(([k]) => kalinlik <= k);
    return b ? b[1] : 120 + 30 * Math.ceil((kalinlik - 76.2) / 25);
  }
  /** T °C'de dk dakika bekleyen çelikte ortalama östenit tanesi (µm). karbur: çözünmemiş karbür/intermetalik payı.
      Düşük alaşımlı: Lee (ISIJ Int. 53, 2013, 1902) denklem 7. Karbonitrür yapan Nb, Ti, V, Al'un freni aynı makaledeki denklem 8'in yalnız bu
      terimleriyle eklenir (Ni, Cu, N terimleri bağımsız SA508 ölçümüne uymadı); sıcaklık çıkıp karbonitrür çözündükçe fren kalkar.
      %3'ten çok Cr'da o denklem geçmez: 321 paslanmazın 1100 ve 1200 °C ölçümlerinden geçen eğri (J. Mater. Eng. Perform. 2024), kabaca;
      süre üsteli 316L'nin 1100 °C'de 15 ve 60 dk ölçümlerinden (23,6 → 29,3 µm).
      Çözünmemiş karbür taneyi tutar: Zener sınırı 4r/3f, r = 0,5 µm kabul. Ölçümlerin aralığı dışına (4,7–157 µm) çıkılmaz. */
  const ostenitTane = (...g) => ostenitAyrinti(...g).d;
  /** Aynı hesap, ara değerleriyle (hesap.js formülü bunlarla yazar): { tur, d, ham, Q, fren, sinir: null|'karbur'|'aralik', zener, f } */
  function ostenitAyrinti(T, C, a = {}, karbur = 0, dk = 60) {
    const RT = 8.314 * (Math.min(T, 1300) + 273.15), v = (e, cok) => Math.min(a[e] || 0, cok), r = { tur: 'krom', f: karbur, zener: karbur > 0 ? 4 * 0.5 / (3 * karbur) : Infinity };
    if ((a.Cr || 0) > 3) r.ham = 57 * Math.exp(-110000 * (1 / RT - 1 / (8.314 * 1373.15))) * Math.pow(dk / 60, 0.157);
    else {
      r.tur = 'lee'; r.Q = 89098 + 3581 * Math.min(C, 1.1) + 1211 * v('Ni', 3.47) + 1443 * v('Cr', 2.99) + 4031 * v('Mo', 0.45);
      const fren = 18.996 * v('Al', 0.485) + 1.35 * v('V', 0.27) - 22.399 * v('Ti', 0.14) + 148.515 * v('Nb', 0.11) - (222088 * v('Al', 0.485) + 39721 * v('V', 0.27) - 208274 * v('Ti', 0.14) + 1721974 * v('Nb', 0.11)) / RT;
      r.fren = Math.exp(Math.min(0, fren));
      r.ham = 76671 * Math.exp(-r.Q / RT) * Math.pow(60 * dk, 0.211) * r.fren;
    }
    const x = Math.min(r.ham, r.zener); r.d = kirp(x, 4.7, 157); r.sinir = r.zener < r.ham ? 'karbur' : r.d !== x ? 'aralik' : null;
    return r;
  }
  /** T °C'de dk dakika bekleyen çelikte ortalama ferrit tanesi (µm).
      Az alaşımlı: %0,03 C'lu sacda 25 µm'den başlayıp 1 saatte ölçülen boyutlar (Metals 12, 2022, 1211): 650 °C'de aynı, 750 °C'de 58, 850 °C'de 65 µm.
      Süre üsteli 0,28 (Nippon Steel Tech. Rep. 120, 800 °C). Kromu %10,5'i geçende ferritik paslanmaz ölçümleri: Ti/Nb'li çelikte 850–1200 °C eğrisi
      (441: Sello 2011; 18Cr: ISIJ Int. 44, 2004, 1568), Ti/Nb'siz olanda 1000 °C ve üstünde aynı makalenin çok daha iri taneleri; süre üsteli yine 0,28 kabul.
      Karbür taneyi tutar (östenitteki Zener sınırı) ama başlangıçtaki 17 µm'nin altına indirmez. */
  const ferritTane = (...g) => ferritAyrinti(...g).d;
  /** ... ara değerleriyle: { tur: 'fer'|'sac', d, ham, b: 1 saatlik büyüme, pay: Ti/Nb'siz eğrinin payı, sinir, zener, f } */
  function ferritAyrinti(T, a = {}, karbur = 0, dk = 60) {
    const K = Math.min(T, 1250) + 273.15, sure = Math.pow(dk / 60, 0.28), r = { f: karbur, zener: karbur > 0 ? 4 * 0.5 / (3 * karbur) : Infinity };
    if ((a.Cr || 0) > 10.5) {
      const bagli = 1.9e6 * Math.exp(-11525 / K), serbest = 7.05e5 * Math.exp(-8637 / K);
      r.tur = 'fer'; r.pay = (a.Ti || 0) + (a.Nb || 0) >= 0.1 ? 0 : kirp((T - 930) / 70); r.ham = bagli * Math.pow(serbest / bagli, r.pay) * sure;
    } else { r.tur = 'sac'; r.b = T <= 650 ? 0 : T <= 750 ? 0.33 * (T - 650) : 33 + 0.07 * (Math.min(T, 912) - 750); r.ham = 25 + r.b * sure; }
    const x = Math.max(25, r.ham); r.d = Math.min(x, Math.max(17, r.zener)); r.sinir = r.d < x ? 'karbur' : x !== r.ham ? 'aralik' : null;
    return r;
  }
  /** Tek östenit ya da ferrit matrisli sıcak yapının tane boyutu; başka yapıda null */
  function taneHesap(tarif, T, C, a, dk) { const r = taneAyrinti(tarif, T, C, a, dk); return r && +r.d.toPrecision(3); }
  /** Çıtalı martenzitte paket boyu (µm), D: önceki östenit tanesi. %0,2 C'lu çeliklerde ölçülen doğru (Morito, ISIJ Int. 45, 2005, 91, şekil 6);
      10 µm'nin altında ölçülen paketler taneye yaklaşır (~0,75 D) */
  const paketBoyu = (D) => Math.min(0.34 * D + 5.94, 0.75 * D);
  function taneAyrinti(tarif, T, C, a, dk) {
    const m = tarif.tur === 'denge' ? tarif.matris : tarif, karbur = (tarif.kat || []).reduce((s, k) => s + k.pay, 0);
    if (m.tur !== 'tane') return null;
    const ferrit = m.matris !== 'ostenit' && (!m.delta0 || (a.Cr || 0) > 10.5);
    return ferrit ? ferritAyrinti(T, a, karbur, dk) : ostenitAyrinti(T, C, a, karbur, dk);
  }
  /** Tane boyutunu tarife yazar ve döndürür. Az alaşımlı δ için ölçüm bulunamadı: östenitinkiyle çizilir, null döner */
  function taneYaz(tarif, T, C, a, dk) {
    const d = taneHesap(tarif, T, C, a, dk), m = tarif.tur === 'denge' ? tarif.matris : tarif;
    if (d) m.tane = d;
    return m.delta0 && !((a.Cr || 0) > 10.5) ? null : d;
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

  return { PAS_SINIF, dubleksFerrit, dokumFerrit, kararliKarbur, pasOstenit, pasYumusar, paslanmaz, ms, kmKatsayi, kalinti, sogumaDurumu, otektoid, perlitPay, cozunen, lamelAraligi, tarif, denge, noktaDengesi, standartSure, ostenitTane, ostenitAyrinti, ferritTane, taneHesap, taneAyrinti, paketBoyu, taneYaz, yumusak, kirp };
})();
