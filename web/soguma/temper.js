'use strict';
/* Temperlenmiş martenzitin sertliği. Katsayılar hesap/temper_kalibre.py'den (34 çelik, 1.466 ölçüm: Hollomon–Jaffe 1945,
   Grange–Baughman 1956, Penha 2010; Raiipa derlemesi). Yöntem ve sınama: docs/cct-kalibrasyon.md
   P = T(K)·(c + log10 saat)/1000; sertliğin P'ye göre eğrisi karbona bağlıdır, elementlerin katkısı da P ile değişir. */
const Temper = (() => {
  const K = /*K*/{"c": 17.0, "w": [-17.945, -18.0496, 0.442989, 4.08175, 85.2038, -8.43118, -5.35872, -9.66862, -41.0973, -1.58394, -0.93049, 4.98842, 3.28861, 1.25101, 0.203131, 5.08896, 1.09865, -0.116367, 0.422833, 0.335307, 0.0420186, 5.39993, 1.58906, -0.952953, 16.7986, 6.90423, -0.746893, 24.7709, 12.6601, -1.33527], "pay": 3.3, "mae": 2.1, "n": 1466, "celik": 34}/*K*/;
  const EL = ['Mn', 'Si', 'Ni', 'Cr', 'Mo', 'V'];
  // ölçülen çeliklerin aralığı (biraz payla); dışında sonuç verilmez
  const KAPSAM = { C: [0.23, 1.2], Mn: [0, 2], Si: [0, 1.8], Ni: [0, 3.6], Cr: [0, 1.7], Mo: [0, 0.45], V: [0, 0.2] };
  const E140 = [[150, 0], [196, 10], [238, 20], [266, 25], [302, 30], [345, 35], [392, 40], [446, 45], [513, 50], [595, 55], [697, 60], [832, 65], [940, 68]];   // 20 HRC altı yaklaşık
  const EN_SERT = 66;   // HRC; ölçümlerin en yükseği 64
  const ara = (T, x, i, j) => { let k = 1; while (k < T.length - 1 && x > T[k][i]) k++; const a = T[k - 1], b = T[k]; return a[j] + (x - a[i]) * (b[j] - a[j]) / (b[i] - a[i]); };
  const HVden = (hrc) => Math.max(120, ara(E140, hrc, 1, 0)), HRCye = (hv) => ara(E140, hv, 0, 1);
  /** Kapsam dışı kalan ilk element ya da null */
  const kapsamDisi = (b) => Object.keys(KAPSAM).find((e) => (b[e] || 0) < KAPSAM[e][0] || (b[e] || 0) > KAPSAM[e][1]) || (b.W > 0.1 ? 'W' : null);

  function ham(b, T, saat) {
    const p = ((T + 273.15) * (K.c + Math.log10(saat)) / 1000 - 15) / 4, g = [1, p, p * p, p ** 3];
    let s = 0, i = 0;
    for (const q of [1, Math.sqrt(b.C), b.C]) for (const v of g) s += K.w[i++] * q * v;
    for (const e of EL) for (let j = 0; j < 3; j++) s += K.w[i++] * (b[e] || 0) * g[j];
    return s;
  }
  /** Tam martenzitli parçanın temperden sonraki HRC'si. ilkHRC: su verilmiş hâlin sertliği (temper bunu aşamaz) */
  function martenzit(b, T, saat = 2, ilkHRC = Infinity) {
    let h = Infinity;   // sıcaklık artınca sertlik artmaz (ikincil sertleşme bu kapsamda yok)
    for (let q = 150; q < T; q += 25) h = Math.min(h, ham(b, q, saat));
    return Math.min(ilkHRC, EN_SERT, Math.max(0.5, Math.min(h, ham(b, T, saat))));
  }
  /** Karışık yapı: martenzit payı temperlenir; ferrit, perlit ve beynit kendi sertliğinde kalır (temperlenmiş martenzitten sert olamaz sayılır).
      yer: { oran, HV }, HVm: su verilmiş martenzitin HV'si */
  function karisim(b, yer, HVm, T, saat) {
    const m = yer.oran.martenzit + yer.oran.kalinti, tm = HVden(martenzit(b, T, saat, HRCye(HVm)));
    const kalan = m < 0.995 ? Math.max(130, (yer.HV - m * HVm) / (1 - m)) : 0;
    return m * tm + (1 - m) * Math.min(kalan, Math.max(tm, 130));
  }
  return { martenzit, karisim, kapsamDisi, HVden, HRCye, K, KAPSAM };
})();
