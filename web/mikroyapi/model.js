'use strict';
/* Mikroyapı modeli: çelik + işlem → çizilecek yapının tarifi. Sayfayı ve çizimi tanımaz; hepsi saf fonksiyon.
   Tarif (cizim.js bunu çizer):
     { tur: 'perlit', pro: 'ferrit'|'sementit'|null, perlit: 0..1, aralik: µm, kure: bool, karbur: 0..1 }
     { tur: 'martenzit', kalinti: 0..1, cita: 0..1, temper: °C|null, karbur: 0..1, kalan: çözünmemiş karbür 0..1 }
     { tur: 'beynit', temper: °C|null, karbur: 0..1 } */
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

  return { ms, kmKatsayi, kalinti, sogumaDurumu, otektoid, perlitPay, cozunen, lamelAraligi, tarif, yumusak, kirp };
})();
