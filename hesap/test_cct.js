/* web/soguma/cct.js testleri. hesap/test_cct.html içinden çalışır.
   Ölçümler, kaynaklar ve kabul sınırları: docs/superpowers/specs/2026-12-22-cct-sertlik-design.md */
'use strict';
const sonuclar = [], bas = performance.now();
function test(ad, f) {
  try { f(); sonuclar.push([ad, null]); } catch (e) { sonuclar.push([ad, e.message]); }
}
function yakin(a, b, pay, ne = '') {
  if (!(Math.abs(a - b) <= pay)) throw new Error(`${ne} beklenen ${b} ± ${pay}, çıkan ${a}`);
}
function dogru(k, ne) { if (!k) throw new Error(ne); }
function hataVerir(f, ne) {
  try { f(); } catch (e) { if (e instanceof RangeError) return; throw e; }
  throw new Error(`${ne}: RangeError bekleniyordu`);
}
const C45 = { C: 0.45, Si: 0.25, Mn: 0.65 }, CR42 = { C: 0.42, Si: 0.25, Mn: 0.75, Cr: 1.05, Mo: 0.22 };
const kos = (b, hiz_C_s, ek) => Cct.hesapla(b, { hiz_C_s, ...ek });

/* ---------- 1. dönüşüm ---------- */
test('Yavaş soğumada ferrit + perlit, çok hızlı soğumada martenzit', () => {
  const y = kos(C45, 0.05), h = kos(C45, 1000);
  yakin(y.oran.ferrit + y.oran.perlit, 1, 0.01); dogru(y.oran.ferrit > 0.2 && y.oran.perlit > 0.4, JSON.stringify(y.oran));
  dogru(h.oran.martenzit + h.oran.kalinti > 0.95, JSON.stringify(h.oran));
});
test('Oranların toplamı 1; hız arttıkça martenzit azalmaz', () => {
  let once = 0;
  for (const v of [0.01, 0.1, 0.5, 1, 3, 10, 30, 100, 1000]) {
    const o = kos(CR42, v).oran, m = o.martenzit + o.kalinti;
    yakin(Object.values(o).reduce((a, b) => a + b), 1, 1e-9, `${v} °C/s`);
    dogru(m >= once - 1e-6, `${v} °C/s: ${m} < ${once}`); once = m;
  }
});
test('Perlit başlangıcı toplanırlık kuralının bağımsız hesabıyla aynı', () => {
  // ötektoid üstü çelikte ferrit yok: ∑ dt·2^(0,32G)·ΔT³·exp(−Q/RT)/PC = S(0,01) olduğu sıcaklık
  const b = { C: 0.78, Si: 0.25, Mn: 0.6 }, G = 8, v = 1;
  const A1 = (1333 - 25 * 0.6 + 40 * 0.25 - 32) / 1.8, PC = Math.exp(-4.25 + 4.12 * 0.78 + 4.36 * 0.6 + 0.44 * 0.25);
  let S = 0, top = 0, T = A1;
  for (let i = 0; i < 1000; i++) { const x = (i + 0.5) * 1e-5; S += 1e-5 / (x ** (0.4 * (1 - x)) * (1 - x) ** (0.4 * x)); }
  while (top < S) { T -= 0.05; top += 0.05 / v * 2 ** (0.32 * G) * (A1 - T) ** 3 * Math.exp(-27500 / (1.987 * (T + 273.15))) / PC; }
  yakin(kos(b, v, { tane: G }).baslangic.perlit, T, 2);
});
test('Mo ve Cr dönüşümü geciktirir; iri tane de geciktirir', () => {
  const m = (b, tane) => { const o = kos(b, 10, { tane }).oran; return o.martenzit + o.kalinti; };
  dogru(m(CR42, 8) > m(C45, 8) + 0.5, 'alaşım'); dogru(m({ ...CR42, Mo: 0 }, 4) >= m({ ...CR42, Mo: 0 }, 10), 'tane');
});
test('Martenzit başlangıcı ve kalıntı östenit mikroyapı modelinden gelir', () => {
  const s = kos(CR42, 1000), { C, ...alas } = CR42;
  yakin(s.baslangic.martenzit, MIKRO.ms(C, alas), 1e-9);
  yakin(s.oran.kalinti / (s.oran.kalinti + s.oran.martenzit), MIKRO.kalinti(C, alas), 1e-9);
});
test('Sıcaklık adımı yarıya inince sonuç değişmez', () => {
  for (const v of [0.3, 3, 30]) yakin(kos(CR42, v).HV, kos(CR42, v, { adim: 0.25 }).HV, 4, `${v} °C/s`);
});

/* ---------- 2. sertlik ---------- */
test('Martenzit sertliği elle hesaplanan değeri verir', () => {
  const b = { C: 0.4, Si: 0.26, Mn: 0.75, Ni: 1.81, Cr: 0.86, Mo: 0.32 };
  yakin(Cct.fazSertligi(b, 1).martenzit, 624.8, 0.1);   // 127+379,6+7,02+8,25+14,48+13,76+21·log10(3600)
});
test('HV → HRC çevirisi ASTM E140 noktalarını verir, tablo dışında null', () => {
  for (const [hv, hrc] of [[238, 20], [302, 30], [392, 40], [513, 50], [697, 60], [832, 65]]) yakin(Cct.HRC(hv), hrc, 0.1, `${hv} HV`);
  dogru(Cct.HRC(200) === null && Cct.HRC(1000) === null, 'tablo dışı');
});
test('Bant orta değeri içerir; alt ≤ orta ≤ üst', () => {
  for (const v of [0.1, 5, 30, 200]) { const b = Cct.bant(C45, { hiz_C_s: v }); dogru(b.alt < b.orta && b.orta < b.ust, JSON.stringify(b)); }
});
test('800–500 °C süresinden hız: 300/t', () => yakin(Cct.hizT85(10), 30, 1e-9));

/* ---------- 3. diyagram, uyarılar ---------- */
test('CCT diyagramı: her hız için dönüşüm başlangıçları, sıcaktan soğuğa', () => {
  const d = Cct.diyagram(CR42, { hizlar: [0.05, 1, 100] });
  dogru(d.egriler.length === 3 && d.A3 > d.A1 && d.A1 > d.Ms, JSON.stringify([d.A3, d.A1, d.Ms]));
  const [yavas, , hizli] = d.egriler;
  dogru(yavas.baslangic.ferrit > yavas.baslangic.perlit, 'ferrit perlitten önce değil');
  dogru(hizli.baslangic.ferrit === null && hizli.baslangic.martenzit === d.Ms, 'hızlıda yalnız martenzit değil');
});
test('Uyarılar: kapsam dışı bileşim ve yok sayılan element', () => {
  const k = (b) => kos(b, 10).uyarilar.map((u) => u.kod);
  dogru(k(CR42).length === 0, 'gereksiz uyarı');
  dogru(k({ ...C45, C: 0.9 }).includes('bilesim_disi'), 'yüksek C'); dogru(k({ C: 0.4, Cr: 5, Mo: 1.3 }).includes('bilesim_disi'), 'H13');
  dogru(k({ ...C45, W: 1 }).includes('element_yok_sayildi'), 'W');
  for (const u of Object.values(Cct.UYARILAR)) dogru(u.tr && u.en, 'çeviri');
});
test('Geçersiz girdi RangeError verir', () => {
  hataVerir(() => kos(C45, 0), 'hız 0'); hataVerir(() => kos(C45, NaN), 'NaN'); hataVerir(() => kos({ Mn: 1 }, 1), 'karbonsuz');
  hataVerir(() => kos({ C: 0.4, Mn: -1 }, 1), 'eksi'); hataVerir(() => Cct.hizT85(0), 't85');
});

/* ---------- 4. ölçümler ---------- */
// Grafikten okundu (±5–8 HV). E: Collins 2023, Şekil 5, 8, 11. T: Trzaska 2013, Şekil 1–6; hız = (T_A − 500)/süre, Si yazılmamış: 0,25 alındı
const HIZ = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50], SURE = [1.7, 5, 17, 50, 100, 250, 630, 1700, 5000, 17000, 50000];
const T = (ad, b, TA, atla, HV) => ({ ad, b: { Si: 0.25, ...b }, hiz: SURE.slice(atla).map((s) => (TA - 500) / s), HV });
const OLCUM = [
  { ad: 'E1 EN3B', b: { C: 0.18, Si: 0.16, Mn: 0.73, Ni: 0.04, Cr: 0.06, Mo: 0.01 }, hiz: HIZ, HV: [129, 129, 131, 137, 143, 153, 166, 181, 224] },
  { ad: 'E2 EN8', b: { C: 0.44, Si: 0.2, Mn: 0.77, Ni: 0.07, Cr: 0.14, Mo: 0.02 }, hiz: HIZ, HV: [188, 191, 195, 198, 222, 228, 237, 247, 328] },
  { ad: 'E3 SA-540', b: { C: 0.4, Si: 0.26, Mn: 0.75, Ni: 1.81, Cr: 0.86, Mo: 0.32 }, hiz: HIZ, HV: [377, 429, 555, 601, 645, 659, 672, 678, 684] },
  T('T1 30CrMo tipi', { C: 0.3, Mn: 0.5, Cr: 1, Mo: 0.2 }, 850, 0, [570, 545, 455, 325, 305, 277, 250, 235, 225, 215, 208]),
  T('T2 30NiCrMo tipi', { C: 0.3, Mn: 0.8, Cr: 0.5, Ni: 0.55, Mo: 0.2 }, 850, 0, [592, 575, 525, 370, 302, 275, 240, 207, 196, 185, 173]),
  T('T3 36CrNiMo tipi', { C: 0.36, Mn: 0.7, Cr: 1.5, Ni: 1.5, Mo: 0.25 }, 850, 1, [643, 640, 630, 617, 585, 497, 387, 365, 355, 305]),
  T('T4 C45 tipi', { C: 0.44, Mn: 0.8, Cr: 0.14, Ni: 0.2 }, 850, 2, [370, 260, 235, 228, 220, 214, 208, 205, 204]),
  T('T5 40NiCrMo tipi', { C: 0.41, Mn: 0.85, Cr: 0.5, Ni: 0.55, Mo: 0.25 }, 850, 0, [680, 670, 640, 508, 445, 390, 362, 345, 282, 250, 233]),
  T('T6 42CrMo4 tipi', { C: 0.4, Mn: 0.85, Cr: 1.05, Mo: 0.3 }, 870, 0, [630, 620, 597, 562, 525, 432, 397, 353, 292, 267, 253]),
];
let fark = 0, nokta = 0, icinde = 0;
const satir = [];
for (const o of OLCUM) test(`Ortalama sertlik sapması ≤ 65 HV: ${o.ad}`, () => {
  let t = 0, enCok = 0, ic = 0;
  o.hiz.forEach((v, i) => {
    const b = Cct.bant(o.b, { hiz_C_s: v }), d = b.orta - o.HV[i];
    t += Math.abs(d); if (Math.abs(d) > Math.abs(enCok)) enCok = d;
    if (b.alt <= o.HV[i] && o.HV[i] <= b.ust) ic++;
  });
  const n = o.hiz.length; fark += t; nokta += n; icinde += ic;
  satir.push([o.ad, n, (t / n).toFixed(0), enCok.toFixed(0), `${ic}/${n}`]);
  yakin(t / n, 0, 65);
});
test('Bütün noktalarda ortalama sapma ≤ 40 HV; bandın içindeki noktalar ≥ %75', () => {
  satir.push(['Hepsi', nokta, (fark / nokta).toFixed(1), '', `${icinde}/${nokta}`]);
  yakin(nokta, 90, 0, 'nokta sayısı'); yakin(fark / nokta, 0, 40, 'sapma'); dogru(icinde / nokta >= 0.75, `${icinde}/${nokta}`);
});
document.getElementById('tablolar').innerHTML = `<h2>Ölçülen ve hesaplanan sertlik (HV)</h2><table><tr><th>Çelik</th><th>Nokta</th><th>Ort. sapma</th><th>En çok</th><th>Bant içinde</th></tr>${satir.map((r) => `<tr>${r.map((h) => `<td>${h}</td>`).join('')}</tr>`).join('')}</table>`;

const kalan = sonuclar.filter((s) => s[1]).length;
document.getElementById('liste').innerHTML = sonuclar.map(([a, h]) => `<li${h ? ' class="kaldi"' : ''}>${h ? 'KALDI' : 'geçti'}: ${a}${h ? ` (${h})` : ''}</li>`).join('\n');
document.getElementById('ozet').textContent = `SONUC: ${sonuclar.length - kalan} geçti, ${kalan} kaldı (${((performance.now() - bas) / 1000).toFixed(1)} s)`;
