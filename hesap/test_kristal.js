/* web/kristal/model.js testleri. hesap/test_kristal.html içinden çalışır. */
'use strict';
const sonuclar = [];
function test(ad, f) { try { f(); sonuclar.push([ad, null]); } catch (e) { sonuclar.push([ad, e.message]); } }
const esit = (a, b, ne) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${ne}: beklenen ${JSON.stringify(b)}, çıkan ${JSON.stringify(a)}`); };
const yakin = (a, b, p, ne) => { if (!(Math.abs(a - b) <= p)) throw new Error(`${ne}: beklenen ${b} ± ${p}, çıkan ${a}`); };
const dogru = (k, ne) => { if (!k) throw new Error(ne); };
const CELIK = { Fe: 70, Cr: 19.5, Ni: 8.7, Mn: 1.8 };

for (const [f, m, c] of [['C', 12, 4], ['K23', 92, 24], ['K7', 28, 12], ['K6', 96, 16], ['MC', 4, 4], ['M2C', 2, 1], ['SG', 30, 0], ['CHI', 58, 0], ['LAV', 12, 0], ['CU', 4, 0], ['A', 2, 0]])
  test(`${f}: hücrede ${m} metal, ${c} karbon`, () => { const y = KRISTAL.kur(f, { Fe: 100 }, null, 'hucre'); esit([y.N, y.sayi.C], [m, c], f); esit(y.at.filter((a) => a.asil && a.rol === 'M').length, m, 'çizilen asıl metal'); });
for (const [f, k] of [['C', 6], ['K23', 8], ['K7', 6], ['K6', 6], ['MC', 6], ['M2C', 6]])
  test(`${f}: karbonun ${k} metal komşusu`, () => esit(KRISTAL.kur(f, { Fe: 100 }, null, 'cevre').komsu, k, 'komşu'));
test('Östenitte karbon 6 demirin ortasında', () => esit(KRISTAL.kur('G', { Fe: 100 }, 0.8, 'cevre').komsu, 6, 'komşu'));
test('YMK küp: 14 atom görünür (8 köşe + 6 yüz)', () => esit(KRISTAL.kur('G', { Fe: 100 }, 0, 'hucre').at.filter((a) => a.rol === 'M').length, 14, 'atom'));
test('HMK küp: 9 atom görünür (8 köşe + 1 orta)', () => esit(KRISTAL.kur('A', { Fe: 100 }, 0, 'hucre').at.length, 9, 'atom'));
test('Elementler paylarına göre dağılır', () => { const y = KRISTAL.kur('G', CELIK, 0.04, 'blok'); esit([y.N, y.sayi.Fe, y.sayi.Cr, y.sayi.Ni], [32, 22, 6, 3], 'sayı'); esit(y.at.filter((a) => a.asil && a.e === 'Cr').length, 6, 'çizilen Cr'); });
test('Karşı yüzdeki kopya aynı element', () => { const y = KRISTAL.kur('G', CELIK, 0, 'hucre'), k = y.at.filter((a) => a.rol === 'M' && a.f.every((v) => v % 1 === 0)); esit(new Set(k.map((a) => a.e)).size, 1, 'köşe türü'); });
test('M₆C: Mo ve W 48f yerlerinde', () => { const y = KRISTAL.kur('K6', { Fe: 50, Mo: 30, W: 20 }, null, 'hucre'); dogru(y.at.filter((a) => a.e === 'Mo' || a.e === 'W').every((a) => a.ad === '48f'), 'başka yerde Mo/W var'); });
test('Laves: Mo 4f yerlerinde', () => dogru(KRISTAL.kur('LAV', { Fe: 66.7, Mo: 33.3 }, null, 'hucre').at.filter((a) => a.e === 'Mo').every((a) => a.ad === '4f'), 'başka yerde Mo var'));
test('%0,8 C östenitte ~26 demire 1 karbon', () => yakin(1 / KRISTAL.karbonOrani(0.8, { Fe: 100 }), 26.7, 0.5, 'oran'));
test('Martensitin c/a oranı %1 C için ~1,045', () => { const m = KRISTAL.martensit(1); yakin(m.c / m.a, 1.045, 0.002, 'c/a'); });
test('304 östenitinin kafes parametresi ~3,59 Å', () => yakin(KRISTAL.hucre('G', CELIK, 0.05)[0], 3.59, 0.015, 'a'));
test('Aynı girdi aynı çizimi verir', () => esit(KRISTAL.kur('SG', CELIK, null, 'hucre').at.map((a) => a.e), KRISTAL.kur('SG', CELIK, null, 'hucre').at.map((a) => a.e), 'yerleşim'));
test('Bileşim tablosu: her fazda metal payları 100', () => {
  const B = window.KRISTAL_BILESIM; dogru(B && Object.keys(B).length > 500, 'tablo eksik');
  for (const c of Object.values(B)) for (const f of Object.values(c)) for (const [k, x] of Object.entries(f)) yakin(Object.values(x).reduce((a, b) => a + b, 0), 100, 0.6, k);
});
test('Bileşim tablosu: M₂₃C₆ paslanmazda krom ağırlıklı', () => { const l = Object.values(window.KRISTAL_BILESIM).map((c) => c[700] && c[700].K23 && c[700].G && c[700].G.Cr > 15 && c[700].K23).filter(Boolean); dogru(l.length > 10 && l.every((x) => x.Cr > 55), 'Cr az'); });

test('Tek küçük hücrede köşeyi ana metal, karbonu en az kopyalanan boşluk alır', () => {
  for (const faz of ['A', 'G']) {
  const x = { Fe: 0.72, Cr: 0.19, Ni: 0.09 }, k = KRISTAL.kur(faz, x, 0.05, 'hucre');
  const kose = k.at.filter((a) => a.rol === 'M' && a.f.every((v) => v < 1e-3 || v > 0.999));
  if (kose.length !== 8 || kose.some((a) => a.e !== 'Fe')) throw new Error(kose.map((a) => a.e).join()); }
});
const kalan = sonuclar.filter((s) => s[1]).length;
document.getElementById('liste').innerHTML = sonuclar.map(([a, h]) => `<li${h ? ' class="kaldi"' : ''}>${h ? 'KALDI' : 'geçti'}: ${a}${h ? ` (${h})` : ''}</li>`).join('\n');
document.getElementById('ozet').textContent = `SONUC: ${sonuclar.length - kalan} geçti, ${kalan} kaldı`;
