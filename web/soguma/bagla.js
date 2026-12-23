'use strict';
/* Isıl işlem sekmesindeki CCT kartı: seçili çelik, soğuma kartındaki ortam ve buradaki çap -> diyagram, yüzey ve merkezde yapı, sertlik.
   Çizim soguma/kart.js'ten, soğuma eğrileri yuzey/sertlestirme.js'ten gelir. app.js, detay.js ve mikroyapi/kart.js'ten sonra yüklenir. */
sozlukEkle({
  'kart.cct': ['CCT diyagramı', 'CCT diagram'],
  'cct.cap': ['Parça çapı', 'Bar diameter'], 'cct.yuzey': ['Yüzey', 'Surface'], 'cct.merkez': ['Merkez', 'Centre'], 'cct.parca': ['Parça', 'Part'],
  'cct.kaydet': ['Resim olarak kaydet', 'Save as image'], 'cct.sogumaHizi': ['Soğuma hızı', 'Cooling rate'], 'cct.sertlik': ['Sertlik', 'Hardness'],
  'cct.celikSec': ['Diyagram için yukarıdaki aramadan bir çelik seç ya da alaşım gir.', 'Pick a steel in the search box above or enter alloying elements to see the diagram.'],
  'cct.kapsam': ['Bu bileşim, CCT hesabının sınandığı düşük alaşımlı aralığın dışında; diyagram verilmiyor.', 'This composition is outside the low-alloy range the CCT calculation was checked for, so no diagram is given.'],
  'cct.capAralik': ['Çap 5 ile 300 mm arasında olmalı.', 'The diameter must be between 5 and 300 mm.'],
  'cct.ortam.hava': ['Durgun hava.', 'Still air.'], 'cct.ortam.firin': ['Kapalı fırın, saatte 30 °C (varsayım).', 'Closed furnace, 30 °C per hour (assumed).'],
  'cct.not': ['Menevişten önceki yapı ve sertlik. Soğuma ve Mikroyapı kartları da bu sonucu ve bu çapı kullanır.',
    'Structure and hardness before tempering. The Cooling and Microstructure cards use this same result and diameter.'],
  'sy.cct': ['Ø{cap} mm parçada hesaplanan yapı', 'Calculated structure for a Ø{cap} mm bar'], 'sy.cct.capNot': ['Çapı CCT kartından değiştirebilirsin.', 'You can change the diameter on the CCT card.'],
});
/** Seçili çeliğin alaşımı; sunucu çeliğinde programın kullanmadığı elementler (B, Al, Ti...) de geçer ki hesap onları saymadığını söyleyebilsin */
function hesapAlasimi() {
  const alas = Object.fromEntries(ELEMENTLER.filter((e) => st.alas[e.s] > 0).map((e) => [e.s, st.alas[e.s]])), c = st.celik;
  if (c && c.tur === 'api' && API_CELIK && API_CELIK.id === c.id) for (const x of API_CELIK.composition) if (x.nominal > 0 && !['C', 'P', 'S', 'Fe'].includes(x.element)) alas[x.element] = x.nominal;
  return alas;
}
const CCT_KART = (() => {
  const kutu = $('kCct'), EN_AZ = 5, EN_COK = 300, EN_AZ_T = 820;   // 800–500 °C hızı ölçülebilsin diye en az 820 °C'den soğutulur
  let cap = st.cctCap || 25, cizim = null, gorunur = false, zaman = 0, son = null;
  kutu.innerHTML = `${baslik(t('kart.cct'), '')}<div data-r="engel" class="kucuk soluk"></div><div data-r="govde">
    <label class="cct-ust"><span>${t('cct.cap')}</span><input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" data-adim="5" value="${sayiYaz(cap)}"><span>mm</span><span class="soluk" data-r="ortam"></span></label>
    <div class="uyari" data-r="hata" style="margin:0 0 8px" hidden></div><div data-r="cizim" id="cctIsil"></div><div class="mk-dugme" data-r="dugme"><button type="button" data-a="cctBuyut">${t('mk.buyut')}</button><button type="button" data-a="cctKaydet">${t('cct.kaydet')}</button></div><table class="cct-sonuc" data-r="sonuc"></table><div data-r="uyari"></div><div class="kucuk soluk" style="margin-top:8px">${t('cct.not')}</div></div>`;
  const R = Object.fromEntries([...kutu.querySelectorAll('[data-r]')].map((e) => [e.dataset.r, e])), giris = kutu.querySelector('input');
  function engel() {
    if (karbonBekleniyor()) return 'karbon.bekle.sogu';
    if (REJIM.bekliyor && (st.celik?.tur === 'api' || st.alas.Cr >= 10.5)) return 'rejim.bekliyor';
    if (!(st.C >= 0.005) || donusumsuzRejim() || paslanmazCelik() || dokmeMi(st.C, model())) return 'cct.kapsam';
    return st.celik || ELEMENTLER.some((e) => st.alas[e.s] > 0) ? null : 'cct.celikSec';
  }
  function girdi() {
    const m = model(), cz = suVermeKarbonu(st.C, m, kritik(st.C, m));
    return { bilesim: { ...hesapAlasimi(), C: +cz.C.toFixed(4) }, ilkT: Math.max(EN_AZ_T, Math.round(cz.T || 0)), ortam: st.ortam, cap };
  }
  const kapsamDisi = (b) => Cct.hesapla(b, { hiz_C_s: 10, adim: 2 }).uyarilar.some((u) => u.kod === 'bilesim_disi');
  const gecerliCap = () => (cap >= EN_AZ && cap <= EN_COK ? cap : 25);
  const baskin = (o) => { const p = { perlit: o.ferrit + o.perlit, beynit: o.beynit, martenzit: o.martenzit + o.kalinti }; return Object.keys(p).reduce((a, b) => (p[b] > p[a] ? b : a)); };
  let karar = { k: null, v: null };
  /** Soğuma ve Mikroyapı kartlarının ortak kararı: { cap, yerler: [{ yer, oran, hiz_C_s, HV, yapi }] }; CCT hesabının kapsamadığı çelikte null.
      yuzeyC: sementasyonlu yüzeyin karbonu */
  function kararVer(yuzeyC = null) {
    if (engel()) return null;
    const g = { ...girdi(), cap: gecerliCap() }, k = JSON.stringify([g, yuzeyC]);
    if (karar.k === k) return karar.v;
    let v = null;
    if (!kapsamDisi(g.bilesim)) {
      const s = Sertlestirme.sogumaEgrileri({ geometri: { tip: 'silindir', cap_mm: g.cap }, ilkT: g.ilkT, ortam: st.ortam });
      const yerler = [['yuzey', 0], ['cekirdek', g.cap / 2]].map(([yer, x]) => {
        const h = Cct.hesapla(yer === 'yuzey' && yuzeyC ? { ...g.bilesim, C: Math.min(1, yuzeyC) } : g.bilesim, { hiz_C_s: s.hiz(x) }), b = baskin(h.oran);
        return { yer, hiz_C_s: s.hiz(x), oran: h.oran, HV: h.HV, yapi: b === 'perlit' ? (st.ortam === 'firin' ? 'perlitKaba' : 'perlitInce') : b };
      });
      const [a, b] = yerler, ayni = !yuzeyC && a.yapi === b.yapi && Object.keys(a.oran).every((f) => Math.abs(a.oran[f] - b.oran[f]) < 0.1);
      v = { cap: g.cap, yerler: ayni ? [{ ...b, yer: null }] : yerler };
    }
    karar = { k, v };
    return v;
  }
  function yaz() {
    if (kutu.hidden || !gorunur) return;
    let neden = engel(), g = null;
    if (!neden) {
      g = girdi();
      if (kapsamDisi(g.bilesim)) neden = 'cct.kapsam';
    }
    const k = JSON.stringify([neden, g]);
    if (k === son) return;
    son = k;
    R.engel.hidden = !neden; R.govde.hidden = !!neden;
    if (neden) { R.engel.textContent = t(neden); return; }
    const gecerli = cap >= EN_AZ && cap <= EN_COK;
    giris.setAttribute('aria-invalid', !gecerli); R.hata.hidden = gecerli; R.hata.textContent = t('cct.capAralik');
    R.cizim.hidden = R.sonuc.hidden = R.dugme.hidden = !gecerli;
    R.ortam.textContent = t((st.ortam === 'su' || st.ortam === 'yag' ? 'ys.ortam.' : 'cct.ortam.') + st.ortam);
    if (!gecerli) return;
    const s = Sertlestirme.sogumaEgrileri({ geometri: { tip: 'silindir', cap_mm: cap }, ilkT: g.ilkT, ortam: st.ortam });
    const yerler = st.ortam === 'firin' ? [['cct.parca', 0]] : [['cct.yuzey', 0], ['cct.merkez', cap / 2]];
    if (!cizim) cizim = CctKarti.kur(R.cizim);
    cizim.yaz({ bilesim: g.bilesim, egriler: yerler.map(([ad, x]) => ({ ad: t(ad), ...s.egri(x) })) });
    const sonuc = yerler.map(([, x]) => { const h = { hiz_C_s: s.hiz(x) }; return { ...h, ...Cct.hesapla(g.bilesim, h), bant: Cct.bant(g.bilesim, h) }; });
    const satir = (ad, f) => `<tr><th>${t(ad)}</th>${sonuc.map((q) => `<td>${f(q)}</td>`).join('')}</tr>`;
    R.sonuc.innerHTML = `<tr><th></th>${yerler.map(([ad]) => `<th>${t(ad)}</th>`).join('')}</tr>` + satir('cct.sertlik', (q) => `<b>${CctKarti.sertlikYaz(q.bant).replace(' (', '</b><br><span class="kucuk soluk">').replace(')', '</span>')}`)
      + satir('cct.yapi', (q) => CctKarti.yapiYaz(q.oran).replace(/ · /g, '<br>')) + satir('cct.sogumaHizi', (q) => `${CctKarti.hizYaz(q.hiz_C_s)} °C/s`);
    R.uyari.innerHTML = [...new Set(sonuc.flatMap((q) => q.uyarilar.map((u) => u.kod)))].map((kod) => `<div class="uyari">${Cct.UYARILAR[kod][DIL]}</div>`).join('');
  }
  const planla = (bekle = 120) => { clearTimeout(zaman); zaman = setTimeout(yaz, bekle); };
  giris.oninput = () => { cap = sayiOku(giris.value); guncelle(); planla(); };
  new IntersectionObserver((g) => { gorunur = g[g.length - 1].isIntersecting; if (gorunur) planla(0); }).observe(kutu);
  KANCA.panel.push(() => { kutu.hidden = !st.detay; if (gorunur) planla(); });
  window.cctKarari = kararVer; window.cctEngeli = engel;
  return { cap: gecerliCap, ciz: () => { gorunur = true; planla(0); } };
})();
guncelle();   // Soğuma ve Mikroyapı kartları kararı artık buradan alır
