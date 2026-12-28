/* Kütüphanedeki her çeliği yüzey sertleştirme sekmesinde açar: üç yöntem, üç soğutma ortamı, silindir ve levha.
   Fizik kurallarını, uyarıları ve bilgi pencerelerinin metnini denetler. ?k=0&n=9: çelikleri n parçaya bölüp k'ncısını dener */
const q = new URLSearchParams(location.search), K = +q.get('k') || 0, N = +q.get('n') || 1;
const f = document.getElementById('f'), uyu = (ms) => new Promise((r) => setTimeout(r, ms));
const kalan = new Map(), bozuk = (ad, celik) => kalan.set(ad, [...(kalan.get(ad) || []), celik]);
const DENETIM = ['Hata atmadan açılır', 'Ekran ve bilgi metinlerinde boş anahtar / NaN yok', 'Yapı payları toplamı 1', 'Sertlik 80–1000 HV, alt ≤ değer ≤ üst', 'Hızlı ortam merkezi daha yumuşak bırakmaz',
  'Levhanın merkezi silindirden hızlı soğumaz', 'Kalın parçanın merkezi daha sert değil', 'Karbürleme uzadıkça karbon derinliği azalmaz', 'Isıtma uzadıkça östenite dönen tabaka incelmez', 'Yöntem bilgisi çelik sınıfıyla uyuşur'];
const hazir = () => { try { return f.contentWindow.eval('!!(Cct && YUZEY && YuzeyBilgi && API.hazir && KAYNAK)'); } catch (e) { return false; } };
for (let i = 0; !hazir(); i++) { await uyu(100); if (i % 40 === 39) f.contentWindow.location.reload(); }
const w = f.contentWindow, E = (s) => w.eval(s);
let ad = '';
w.addEventListener('error', (e) => { if (!/ResizeObserver/.test(e.message)) bozuk(DENETIM[0], `${ad} (${e.message})`); });
E('YUZEY.ayarla(true)');
E(`window.__dene = (b, veri, rejim) => {
  const H = [], D = veri ? Isitma.donusumSicakliklari(veri, b.C) : null, yaz = (i, m) => H.push([i, m]), KOTU = /(?:^|[^\\w.])(?:ys|yb|mk|mh|cct|bilgi)\\.[a-z]|NaN|undefined|Infinity|\\[object|\\{[a-z]+\\}/;
  const geo = (tip, x) => (tip === 'silindir' ? { tip, cap_mm: x } : { tip, kalinlik_mm: x });
  const ayar = { karburleme: (s) => ({ suVermeT: 840, sinirVerisi: veri || undefined, adimlar: [{ T: 925, sure_saat: s || 4, Cp: 0.9 }] }), induksiyon: (s) => ({ T: 1000, sure_s: s || 2, frekans_kHz: 100 }), alev: (s) => ({ T: 1000, sure_s: s || 20 }) };
  const coz = (yontem, ortam, tip = 'silindir', x = 25, s) => { try { return Sertlestirme.hesapla({ yontem, bilesim: b, geometri: geo(tip, x), ortam, donusum: D, ...ayar[yontem](s) }); } catch (e) { if (e instanceof RangeError) return null; throw e; } };
  const disi = Cct.hesapla(b, { hiz_C_s: 30 }).uyarilar.some((u) => u.kod === 'bilesim_disi');
  if (!disi) for (const y of D ? ['karburleme', 'induksiyon', 'alev'] : ['karburleme']) {
    const s = Object.fromEntries(['su', 'yag', 'polimer'].map((o) => [o, coz(y, o)])), kalin = coz(y, 'yag', 'silindir', 80), levha = coz(y, 'yag', 'levha');
    for (const [o, r] of [...Object.entries(s), ['kalın', kalin], ['levha', levha]]) {
      if (!r) { yaz(0, y + ' ' + o + ' çözülmedi'); continue; }
      for (const n of [...r.noktalar, r.cekirdek]) {
        const t = Object.values(n.oran).reduce((a, x) => a + x, 0);
        if (Math.abs(t - 1) > 0.004) { yaz(2, y + ' ' + o + ' ' + t.toFixed(3)); break; }
        if (!(n.HV >= 80 && n.HV <= 1000 && n.alt <= n.HV + 1 && n.ust >= n.HV - 1)) { yaz(3, y + ' ' + o + ' ' + [n.alt, n.HV, n.ust].map(Math.round)); break; }
      }
      for (const u of r.uyarilar) if (![Sertlestirme.UYARILAR, Isitma.UYARILAR, Karburleme.UYARILAR, Cct.UYARILAR].some((l) => l[u.kod])) yaz(1, 'uyarı metni yok: ' + u.kod);
    }
    if (y === 'karburleme') {
      if (s.su && s.yag && s.yag.cekirdek.HV > s.su.cekirdek.HV + 8) yaz(4, [s.su, s.yag].map((r) => Math.round(r.cekirdek.HV)).join(' < '));
      if (s.yag && levha && levha.cekirdek.hiz_C_s > s.yag.cekirdek.hiz_C_s * 1.02) yaz(5, y);
      if (s.yag && kalin && kalin.cekirdek.HV > s.yag.cekirdek.HV + 8) yaz(6, y);
      const u = coz(y, 'yag', 'silindir', 25, 12); if (u && s.yag && u.karbonDerinligi_mm && u.karbonDerinligi_mm < s.yag.karbonDerinligi_mm - 0.01) yaz(7, '');
    } else { const u = coz(y, y === 'alev' ? 'su' : 'polimer', 'silindir', 25, y === 'alev' ? 40 : 4), k = y === 'alev' ? s.su : s.polimer, d = k && (k.derinlik_mm || 1);
      // alaşımsız çelikte uzun ısınan parça yavaş soğur, sertleşen tabaka incelebilir; östenite dönen tabaka ise incelemez
      if (u && k && u.nokta(d).ostenit < k.nokta(d).ostenit - 0.02) yaz(8, y + ' ' + k.nokta(d).ostenit + ' > ' + u.nokta(d).ostenit); }
  }
  const y = Object.fromEntries(YuzeyBilgi.degerlendir({ bilesim: b, rejim }).map((x) => [x.k, x.durum]));
  if (!rejim && b.Cr < 10.5 && b.C >= 0.05) {
    if (b.C <= 0.25 && (y.karburleme !== 'uygun' || y.induksiyon !== 'degil')) yaz(9, JSON.stringify(y));
    if (b.C >= 0.36 && b.C <= 0.55 && (y.karburleme !== 'degil' || y.induksiyon !== 'uygun')) yaz(9, JSON.stringify(y));
  }
  if (rejim && ['solution_annealing', 'ferritic'].includes(rejim) && (y.induksiyon !== 'degil' || y.alev !== 'degil')) yaz(9, rejim + JSON.stringify(y));
  const metin = [document.getElementById('yuzeyEkran').innerText];
  for (const d of document.querySelectorAll('#yuzeyEkran [data-soru]')) { d.click(); metin.push(document.getElementById('bilgiPencere').textContent); bilgiKapat(); }
  for (const m of metin) { const k = m.match(KOTU); if (k) { yaz(1, m.slice(Math.max(0, k.index - 40), k.index + 40)); break; } if (m.length < 60) yaz(1, 'boş metin'); }
  return { H, y, disi, b };
};`);
const celikler = JSON.parse(E('JSON.stringify([...YERELVERI.celik.values()].map((c) => [c.id, c.ad, c.sinif]))')).filter((_, i) => i % N === K), dokum = [];
for (const [id, ad_, sinif] of celikler) {
  ad = ad_;
  try {
    await E(`apiCelikSec(${id})`);
    let ac = false;
    for (let i = 0; i < 300 && !ac; i++) { await uyu(10); if (i % 20 === 19) await fetch('test_yuzey_kutuphane.html', { cache: 'no-store' }); ac = E(`!REJIM.bekliyor && st.celik && st.celik.id === ${id} && (!st.celik.kesit || (!!KAYNAK.alt && KAYNAK.alt.etiket.ad === st.celik.ad && (KAYNAK.alt.etiket.id == null || !!UYUM.veri)))`); }
    if (!ac) { bozuk(DENETIM[0], ad + ' (açılmadı)'); continue; }
    E('panel()'); await uyu(30);
    const r = await E(`(async () => { const C = +(st.celik.C ?? st.C).toFixed(3), a = 'api:' + st.celik.aile, veri = st.celik.kesit ? await kesitYukle(a) : null;
      return JSON.stringify(__dene({ C, ...hesapAlasimi() }, veri, REJIM.veri ? REJIM.veri.mode : null)); })()`).then(JSON.parse);
    for (const [i, m] of r.H) bozuk(DENETIM[i], `${ad} (${m})`);
    dokum.push([ad, sinif, r.disi ? 'hesap dışı' : '', r.y, r.b]);
  } catch (e) { bozuk(DENETIM[0], `${ad} (${e.message})`); }
}
window.dokum = dokum;
const gecen = DENETIM.filter((d) => !kalan.has(d));
document.getElementById('s').textContent = `SONUC: ${celikler.length} çelik, ${gecen.length} geçti, ${kalan.size} kaldı\n` + [...kalan].map(([a, l]) => `KALDI: ${a} — ${l.length}: ${l.slice(0, 12).join(', ')}`).join('\n') + '\n' + gecen.map((g) => 'geçti: ' + g).join('\n');
