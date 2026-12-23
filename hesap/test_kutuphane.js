/* Kütüphanedeki her çeliği uygulamanın kendi seçme işleviyle açar; kart metinlerini ve değerlerin tutarlılığını denetler. */
const q = new URLSearchParams(location.search), K = +q.get('k') || 0, N = +q.get('n') || 1;
const f = document.getElementById('f'), uyu = (ms) => new Promise((r) => setTimeout(r, ms));
const kalan = new Map();   // denetim adı -> bozuk çelikler
const DENETIM = ['Hata atmadan açılır', 'Kart metninde NaN / undefined yok', 'Kesit seçilen çeliğindir', 'Ae1 ≤ Ae3', 'Dönüşümsüz sınıfa Ms / sertleştirme verilmez',
  'Dönüşen çelikte Ms 80–530 °C', 'Sertleştirme aralığı Ae3 üstünde', 'CCT payları toplamı 1', 'Kalın parça ve yavaş ortam daha sert değil', 'Sınıf adı dilde var'];
const bozuk = (ad, celik) => kalan.set(ad, [...(kalan.get(ad) || []), celik]);
// Veri sayfasından okunan Ms (°C, Ovako); izin verilen fark 55 °C
const MS = { '41Cr4': 320, '25CrMo4': 391, '42CrMo4': 320, '50CrMo4': 289, '34CrNiMo6': 315, '30CrNiMo8': 309, '51CrV4': 273, '52CrMoV4': 265, '16MnCr5': 430, '20MnCr5': 385, '20NiCrMo2-2': 405,
  '18CrNiMo7-6': 410, '100Cr6': 218, '100CrMo7-3': 183, '100CrMnSi6-4': 229, '38Si7': 341, '56Si7': 266, C60E: 271, C45E: 305, S355J2: 400, S235JR: 485 };
const DONUSUMSUZ = ['austenitic_stainless', 'austenitic_other', 'semi_austenitic_stainless', 'fe_ni_alloy', 'duplex_stainless', 'ferritic_stainless', 'maraging'];

const hazir = () => { try { return f.contentWindow.eval('!!(Cct && YUZEY && KRISTAL_KART && Temper && API.hazir && MIKRO.gruplar)'); } catch (e) { return false; } };
for (let i = 0; !hazir(); i++) { await uyu(100); if (i % 40 === 39) f.contentWindow.location.reload(); }
const w = f.contentWindow, E = (s) => w.eval(s);
let ad = '';
w.addEventListener('error', (e) => { if (!/ResizeObserver/.test(e.message)) bozuk(DENETIM[0], `${ad} (${e.message})`); });
E('detayAyarla(true)');
const celikler = JSON.parse(E('JSON.stringify([...YERELVERI.celik.values()].map((c) => [c.id, c.ad, c.sinif]))')).filter((_, i) => i % N === K);
for (const [id, ad_, sinif] of celikler) {
  ad = ad_;
  try {
    await E(`apiCelikSec(${id})`);
    let ac = false;
    for (let i = 0; i < 300 && !ac; i++) { await uyu(10); if (i % 20 === 19) await fetch('test_kutuphane.html', { cache: 'no-store' }); if (i === 150) await E(`apiCelikSec(${id})`); ac = E('!REJIM.bekliyor && (!st.celik.kesit || (!!KAYNAK.alt && KAYNAK.alt.etiket.ad === st.celik.ad && (KAYNAK.alt.etiket.id == null || !!UYUM.veri)))'); }
    if (!ac) { bozuk(DENETIM[2], ad); continue; }
    E('panel()');
    const metin = [...w.document.querySelectorAll('#panel .kart')].filter((e) => !e.hidden).map((e) => e.textContent).join(' ');
    if (/NaN|undefined|Infinity|\[object/.test(metin)) bozuk(DENETIM[1], ad);
    if (E(`t('sinif.${sinif}')`) === 'sinif.' + sinif) bozuk(DENETIM[9], ad);
    if (DONUSUMSUZ.includes(sinif)) { if (!E('donusumsuzRejim()')) bozuk(DENETIM[4], ad); continue; }
    if (E('karbonBekleniyor()')) continue;
    const o = JSON.parse(E('JSON.stringify((() => { const m = model(), k = kritik(st.C, m), z = suVermeKarbonu(st.C, m, k), s = sertlestirmeAraligi(st.C, k); return { a1: k.ae1, a3: k.ae3, ms: msHesap(z.C, z.alas || st.alas), s: s && s.T }; })())'));
    if (o.a1 > o.a3 + 1 && o.a3 != null) bozuk(DENETIM[3], ad);
    if (!(o.ms > 80 && o.ms < 530)) bozuk(DENETIM[5], `${ad} ${o.ms}`);
    if (MS[ad] && Math.abs(o.ms - MS[ad]) > 55) bozuk('Ms veri sayfasına 55 °C içinde', `${ad} ${o.ms.toFixed(0)} / ${MS[ad]}`);
    if (o.s && o.a3 != null && !(o.s[0] > o.a3 && o.s[1] > o.s[0])) bozuk(DENETIM[6], `${ad} ${o.s} / ${o.a3}`);
    const giris = w.document.querySelector('#kCct input'), HV = {};
    for (const ortam of ['firin', 'hava', 'yag', 'su']) for (const cap of [20, 100]) {
      E(`st.ortam = '${ortam}'`); giris.value = cap; giris.dispatchEvent(new w.Event('input'));
      const v = JSON.parse(E('JSON.stringify(cctKarari())'));
      if (!v) continue;
      const son = v.yerler[v.yerler.length - 1];
      HV[ortam + cap] = son.HV;
      if (v.yerler.some((y) => Math.abs(Object.values(y.oran).reduce((a, b) => a + b, 0) - 1) > 0.004)) bozuk(DENETIM[7], `${ad} ${ortam}`);
    }
    if (HV.su20 && (['firin', 'hava', 'yag', 'su'].some((x) => HV[x + 100] > HV[x + 20] + 8) || HV.hava20 > HV.yag20 + 8 || HV.yag20 > HV.su20 + 8)) bozuk(DENETIM[8], ad);
  } catch (e) { bozuk(DENETIM[0], `${ad} (${e.message})`); }
}
const adlar = [...DENETIM, 'Ms veri sayfasına 55 °C içinde'];
for (const d of adlar) {
  const li = document.createElement('li'), b = kalan.get(d);
  li.className = b ? 'kaldi' : ''; li.textContent = b ? `KALDI: ${d} — ${b.slice(0, 8).join(', ')}` : `geçti: ${d}`; document.getElementById('liste').append(li);
}
f.remove();
document.getElementById('ozet').textContent = `SONUC: ${celikler.length} çelik, ${adlar.length - kalan.size} geçti, ${kalan.size} kaldı`;
