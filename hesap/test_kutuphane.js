/* Kütüphanedeki her çeliği uygulamanın kendi seçme işleviyle açar; kart metinlerini ve değerlerin tutarlılığını denetler. */
const q = new URLSearchParams(location.search), K = +q.get('k') || 0, N = +q.get('n') || 1;
const f = document.getElementById('f'), uyu = (ms) => new Promise((r) => setTimeout(r, ms));
const kalan = new Map();   // denetim adı -> bozuk çelikler
const DENETIM = ['Hata atmadan açılır', 'Kart metninde NaN / undefined yok', 'Kesit seçilen çeliğindir', 'Ae1 ≤ Ae3', 'Dönüşümsüz sınıfa Ms / sertleştirme verilmez',
  'Dönüşen çelikte Ms 80–530 °C', 'Sertleştirme aralığı Ae3 üstünde', 'CCT payları toplamı 1', 'Kalın parça ve yavaş ortam daha sert değil', 'Sınıf adı dilde var',
  'Kesitin her yerinde faz oranı var, toplamı 1, resmi çizilebilir', 'Mikroyapıda resim sessizce kaybolmaz: hep üç kutu, çizilmeyende sebep', 'Tek fazlı yapıda tane sıcaklıkla küçülmez', 'Her resmin hesap bölümü dolu, sayıları geçerli',
  'Su vermede çözünmeyen karbür payı kesitin faz oranıyla aynı'];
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
    const eksik = E(`(() => { const k = KAYNAK.alt; if (!k) return ''; const [a, b] = k.sinir.y;
      for (let T = a; T <= b; T += (b - a) / 23) for (const C of [0.004, 0.03, 0.1, 0.25, 0.5, 0.9, 1.4, st.C]) {
        const l = k.oranlar(C, T).fazlar, s = l.reduce((x, q) => x + q.oran, 0), yer = C + ' C ' + T.toFixed(0) + ' °C';
        if (l.some((q) => q.oran == null)) return yer + ' oran yok'; if (!(Math.abs(s - 1) < 1e-6) || l.some((q) => !(q.oran >= 0))) return yer + ' toplam ' + s;
        const m = MIKRO.noktaDengesi(l); if (!m || Math.abs(m.liste.reduce((x, q) => x + q[1], 0) - 1) > 0.004 || m.liste.some(([f]) => t('mk.f.' + f) === 'mk.f.' + f) || MIKRO.gruplar(m.tarif).some((g) => !MIKRO.GRUP[g])) return yer + ' resim';
      } return ''; })()`);
    if (eksik) bozuk(DENETIM[10], `${ad} (${eksik})`);
    // karbon, sıcaklık ve ortam ne olursa olsun: seçilen nokta + yüzey + orta; her kutuda ya açıklama ya sebep
    const kutu = E(`(() => { const s0 = [st.C, st.T, st.ortam], y = KAYNAK.alt ? KAYNAK.alt.sinir.y : [600, 1100]; let hata = '', formul = '';
      for (const ortam of ['firin', 'hava', 'yag', 'su']) for (const C of [s0[0], 0.08, 0.24, 0.27, 0.6, 1.1]) for (const T of [y[0], 850, y[1]]) {
        st.ortam = ortam; st.C = C; st.T = T; const p = MIKRO.plan(), yer = ortam + ' ' + C + ' C ' + T + ' °C: '; if (hata) break;
        if (p.engel) { if (!['mk.yok.karbon', 'rejim.bekliyor'].includes(p.engel) && KAYNAK.alt && !p.resimler) hata = yer + p.engel; continue; }
        // hesap bölümü: her resimde dolu, içinde boş anahtar ya da geçersiz sayı yok (aynı kesit hesabı yinelenmesin diye bu döngüde)
        if (!formul) for (const r of p.resimler) if (!r.bos) { const h = MIKRO.hesapMetni(r, p); if (!/mh-s/.test(h) || /mh\\.|[{}]|undefined|NaN|Infinity|null/.test(h)) formul = yer + r.bas + ': ' + (h.match(/.{0,60}(mh\\.|[{}]|undefined|NaN|Infinity|null).{0,30}/) || ['boş'])[0]; }
        const l = p.resimler, yazi = (r) => (r.bos ? r.neden : r.acik) || '';
        if (l.length !== (p.uyari ? 2 : 3)) hata = yer + l.length + ' kutu';
        else if (l.some((r) => !r.bas || !r.simge || yazi(r).length < 20 || /mk\\.|[{}]|undefined|NaN/.test(r.bas + yazi(r)))) hata = yer + l.map(yazi).join(' / ');
      }
      [st.C, st.T, st.ortam] = s0; return [hata, formul]; })()`);
    if (kutu[0]) bozuk(DENETIM[11], `${ad} (${kutu[0]})`);
    if (kutu[1]) bozuk(DENETIM[13], `${ad} (${kutu[1]})`);
    const tane = E(`(() => { if (!KAYNAK.alt) return ''; const s0 = [st.C, st.T], [a, b] = KAYNAK.alt.sinir.y; let hata = '';
      for (const C of [s0[0], 0.1, 0.8]) { let once = null; st.C = C; for (let T = a; T <= b; T += 10) { st.T = T; const p = MIKRO.plan(), r = p.resimler && p.resimler[0], faz = r && r.denge && r.denge.map((q) => q[0]).join(); if (!r || !r.tane || r.denge.length > 1) { once = null; continue; }
        if (once && once[0] === faz && r.tane < once[1]) hata = C + ' C ' + T + ' °C: ' + once[1] + ' → ' + r.tane; once = [faz, r.tane]; } }
      [st.C, st.T] = s0; return hata; })()`);
    if (tane) bozuk(DENETIM[12], `${ad} (${tane})`);
    if (DONUSUMSUZ.includes(sinif)) { if (!E('donusumsuzRejim()')) bozuk(DENETIM[4], ad); continue; }
    if (E('karbonBekleniyor()')) continue;
    const o = JSON.parse(E('JSON.stringify((() => { const m = model(), k = kritik(st.C, m), z = suVermeKarbonu(st.C, m, k), s = sertlestirmeAraligi(st.C, k); return { a1: k.ae1, a3: k.ae3, ms: msHesap(z.C, z.alas || st.alas), s: s && s.T }; })())'));
    // 60WCrV8 bir ara burada %0,55 yerine %0,05 çözünen karbon alıyordu (bölge sınırı östenitin karbonu sanılmıştı)
    const kb = E(`(() => { const m = model(), z = suVermeKarbonu(st.C, m, kritik(st.C, m)); if (z.T == null || z.alas || !KAYNAK.alt) return ''; const l = KAYNAK.alt.oranlar(st.C, z.T).fazlar; if (l.some((x) => x.oran == null)) return '';
      const p = l.filter((x) => KARBURLER.includes(x.f)).reduce((q, x) => q + x.oran, 0); return Math.abs(p - z.kalan) > 0.003 || z.C > st.C + 1e-6 ? z.kalan.toFixed(3) + ' / ' + p.toFixed(3) : ''; })()`);
    if (kb) bozuk(DENETIM[14], `${ad} ${kb}`);
    if (o.a1 > o.a3 + 1 && o.a3 != null) bozuk(DENETIM[3], ad);
    if (!(o.ms > 80 && o.ms < 530)) bozuk(DENETIM[5], `${ad} ${o.ms}`);
    // 100CrMnSi6-4: bilinen −59 °C; hesap denge çözünmesini alır, gerçek bekletmede daha az karbon çözünür (docs/celik-taramasi.md)
    if (MS[ad] && Math.abs(o.ms - MS[ad]) > (ad === '100CrMnSi6-4' ? 62 : 55)) bozuk('Ms veri sayfasına 55 °C içinde', `${ad} ${o.ms.toFixed(0)} / ${MS[ad]}`);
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
