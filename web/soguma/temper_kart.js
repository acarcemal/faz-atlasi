'use strict';
/* Temperleme kartı: su verilmiş parçanın temper sıcaklığına ve süresine göre sertliği. Sıcaklık, Mikroyapı kartındaki
   kaydırıcıyla ortaktır (st.mikro.temper). Hesap temper.js'ten, su verilmiş yapı cctKarari()'ndan (soguma/bagla.js) gelir. */
sozlukEkle({
  'kart.temper': ['Temperleme (meneviş)', 'Tempering'],
  'tp.T': ['Sıcaklık', 'Temperature'], 'tp.sure': ['Süre', 'Time'], 'tp.saat': ['saat', 'h'], 'tp.yok': ['yok', 'none'],
  'tp.sonra': ['Temperden sonra', 'After tempering'], 'tp.once': ['Su verilmiş hâl', 'As quenched'], 'tp.az20': ['20’nin altında', 'below 20'],
  'tp.eksen': ['Temper sıcaklığı, °C', 'Tempering temperature, °C'], 'tp.aria': ['Temper sıcaklığına göre sertlik', 'Hardness against tempering temperature'],
  'tp.sec': ['Grafiğe basarak sıcaklık seçebilirsin.', 'Click the chart to pick a temperature.'],
  'tp.egri': ['Eğri: tamamı martenzit olan parça · gölge: beklenen aralık', 'Curve: a fully martensitic part · shading: expected range'],
  'tp.sureHata': ['Süre 0,1 ile 24 saat arasında olmalı.', 'The time must be between 0.1 and 24 h.'],
  'tp.kapsam': ['Bu çelikte temper sertliği verilmiyor: {e} miktarı ölçülen çeliklerin aralığı dışında.', 'No tempered hardness for this steel: its {e} content is outside the range of the measured steels.'],
  'tp.donusumsuz': ['Bu çelik su vermeyle sertleşmez; temperlenecek martenzit yoktur.', 'This steel does not harden on quenching, so there is no martensite to temper.'],
  'tp.maraging': ['Bu çelik temperlenmez; yaklaşık 480 °C’de yaşlandırılarak sertleştirilir. Yaşlanma sertliği programda hesaplanmaz.', 'This steel is not tempered; it is hardened by ageing at about 480 °C. Aged hardness is not calculated here.'],
  'tp.kapsamGenel': ['Bu çelikte temper sertliği verilmiyor: ölçümler yalnız karbon çeliklerini ve düşük alaşımlı çelikleri kapsıyor.', 'No tempered hardness for this steel: the measurements only cover carbon and low-alloy steels.'],
  'tp.celikSec': ['Temper sertliği için yukarıdaki aramadan bir çelik seç ya da alaşım gir.', 'Pick a steel in the search box above or enter alloying elements to see the tempered hardness.'],
  'tp.martYok': ['Bu parçada martenzit oluşmuyor; temperlemenin sertliğe belirgin etkisi olmaz. Çapı küçült ya da daha hızlı soğutan ortam seç.', 'No martensite forms in this part, so tempering has little effect on hardness. Use a smaller diameter or a faster quench.'],
  'tp.gevrek': ['230–370 °C arası temperlemede çelik gevrekleşebilir; çoğu parçada bu aralıktan kaçınılır.', 'Tempering between 230 and 370 °C can make the steel brittle; this range is avoided for most parts.'],
  'tp.gevrek2': ['Cr, Ni ya da Mn’li çelik 450–580 °C arasından yavaş soğutulursa gevrekleşebilir; temperden sonra hızlı soğut.', 'Steels with Cr, Ni or Mn can turn brittle if cooled slowly through 450–580 °C; cool quickly after tempering.'],
  'tp.not': ['Aynı anda Mikroyapı kartındaki resim de temperlenir.', 'The image on the Microstructure card is tempered at the same time.'],
});
const TEMPER_KART = (() => {
  const kutu = document.createElement('div'); kutu.className = 'kart detay-kart'; kutu.id = 'kTemper'; kutu.hidden = true;
  $('kCct').after(kutu);
  const T0 = 150, T1 = 680; let saat = st.temperSaat || 2, son = null, olc = null;
  kutu.innerHTML = `${baslik(t('kart.temper'), '')}<div data-r="engel" class="kucuk soluk"></div><div data-r="govde">
    <div class="cct-ust"><label for="tpT">${t('tp.T')}</label><input id="tpT" type="range" min="${T0 - 10}" max="${T1}" step="10"><b data-r="Ty"></b></div>
    <label class="cct-ust"><span>${t('tp.sure')}</span><input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" data-adim="0.5" data-r="sure" value="${sayiYaz(saat)}"><span>${t('tp.saat')}</span></label>
    <div class="uyari" data-r="hata" style="margin:0 0 8px" hidden>${t('tp.sureHata')}</div>
    <div class="cct-cizim tp-cizim" data-r="cizim"></div>
    <div class="kart-not">${t('tp.egri')}. ${t('tp.sec')}</div>
    <table class="cct-sonuc" data-r="sonuc"></table><div data-r="uyari"></div><div class="kart-not">${t('tp.not')}</div></div>`;
  const R = Object.fromEntries([...kutu.querySelectorAll('[data-r]')].map((e) => [e.dataset.r, e])), kay = kutu.querySelector('#tpT');
  /** CCT kararı yokken neden: ya çelik/karbon bekleniyor (CCT kartındaki ileti) ya da çelik kapsam dışı */
  function temperEngeli() {
    const n = cctEngeli();
    if (n === 'cct.donusumsuz' || n === 'cct.maraging') return t('tp' + n.slice(3));
    return t(!n || n === 'cct.kapsam' ? 'tp.kapsamGenel' : n === 'cct.celikSec' ? 'tp.celikSec' : n);
  }
  const hrc = (h) => (h < 20 ? t('tp.az20') : fmt(h, 0));
  const aralik = (hv) => { const h = Temper.HRCye(hv), p = Temper.K.pay, a = h - p, b = h + p; return `<b>${b < 20 ? t('tp.az20') : a < 20 ? `${t('tp.az20')} – ${fmt(b, 0)}` : `${fmt(a, 0)}–${fmt(b, 0)}`} HRC</b><br><span class="kucuk soluk">≈ ${fmt(Math.round(hv / 10) * 10, 0)} HV</span>`; };

  function yaz() {
    kutu.hidden = !st.detay;
    if (kutu.hidden) return;
    const karar = window.cctKarari ? cctKarari() : null, b = { ...st.alas, C: st.C };
    const T = Math.min(st.mikro.temper || 0, T1), k = JSON.stringify([karar, karar ? null : cctEngeli(), b, T, saat, R.cizim.clientWidth]);
    if (k === son) return; son = k;
    const disi = Temper.kapsamDisi(b), engel = !karar ? temperEngeli() : disi ? t('tp.kapsam', { e: disi }) : null;
    R.engel.hidden = !engel; R.engel.textContent = engel || ''; R.govde.hidden = !!engel;
    if (engel) return;
    const gecerli = saat >= 0.1 && saat <= 24, s = gecerli ? saat : 2;
    R.sure.setAttribute('aria-invalid', !gecerli); R.hata.hidden = gecerli;
    kay.value = T || T0 - 10; R.Ty.textContent = T ? fmtT(T) : t('tp.yok');
    const HVm = karar.yerler.map((y) => Cct.fazSertligi(b, y.hiz_C_s).martenzit), ilk = Temper.HRCye(HVm[0]);
    ciz(b, s, ilk, T);
    const ad = (y) => (y.yer === 'yuzey' ? t('cct.yuzey') : y.yer ? t('cct.merkez') : t('cct.parca'));
    const satir = (bas, f) => `<tr><th>${bas}</th>${karar.yerler.map((y, i) => `<td>${f(y, i)}</td>`).join('')}</tr>`;
    const once = (y) => { const h = Temper.HRCye(y.HV); return `${hrc(h)} HRC<br><span class="kucuk soluk">≈ ${fmt(Math.round(y.HV / 10) * 10, 0)} HV</span>`; };
    R.sonuc.innerHTML = `<tr><th></th>${karar.yerler.map((y) => `<th>${ad(y)}</th>`).join('')}</tr>` + satir(t('tp.once'), once)
      + (T ? satir(t('tp.sonra'), (y, i) => aralik(Math.min(y.HV, Temper.karisim(b, y, HVm[i], T, s)))) : '');
    const a = st.alas, uy = [];
    if (karar.yerler.every((y) => y.oran.martenzit < 0.1)) uy.push(t('tp.martYok'));
    else if (T >= 230 && T <= 370) uy.push(t('tp.gevrek'));
    else if (T >= 450 && T <= 580 && a.Cr + a.Ni + a.Mn >= 1.5 && a.Mo < 0.15) uy.push(t('tp.gevrek2'));
    R.uyari.innerHTML = uy.map((u) => `<div class="uyari">${u}</div>`).join('');
  }
  function ciz(b, s, ilk, T) {
    const w = R.cizim.clientWidth; if (w < 120) return;
    const h = 210, SOL = 32, SAG = 10, UST = 10, ALT = 36, p = Temper.K.pay, X = (q) => SOL + (w - SOL - SAG) * (q - T0) / (T1 - T0), Y = (v) => h - ALT - (h - ALT - UST) * (Math.max(10, Math.min(68, v)) - 10) / 58;
    const n = []; for (let q = T0; q <= T1; q += 10) n.push([q, Temper.martenzit(b, q, s, ilk)]);
    const yol = (d) => n.map(([q, v], i) => `${i ? 'L' : 'M'}${X(q).toFixed(1)} ${Y(v + d).toFixed(1)}`).join('');
    const geri = [...n].reverse().map(([q, v]) => `L${X(q).toFixed(1)} ${Y(v - p).toFixed(1)}`).join(''), v = T ? Temper.martenzit(b, T, s, ilk) : null;
    R.cizim.innerHTML = `<svg viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="${t('tp.aria')}">
      ${[20, 30, 40, 50, 60].map((q) => `<line class="cct-izgara" x1="${SOL}" x2="${w - SAG}" y1="${Y(q)}" y2="${Y(q)}"/><text x="${SOL - 6}" y="${Y(q) + 4}" text-anchor="end">${q}</text>`).join('')}
      ${[200, 300, 400, 500, 600].map((q) => `<line class="cct-izgara" x1="${X(q)}" x2="${X(q)}" y1="${UST}" y2="${h - ALT}"/><text x="${X(q)}" y="${h - ALT + 15}" text-anchor="middle">${q}</text>`).join('')}
      <text class="soluk-yazi" x="${(SOL + w - SAG) / 2}" y="${h - 4}" text-anchor="middle">${t('tp.eksen')}</text><text x="${SOL + 5}" y="${h - ALT - 6}" class="soluk-yazi">HRC</text>
      <path d="${yol(p)}${geri}Z" class="tp-bant"/><path d="${yol(0)}" class="cct-soguma"/><path class="cct-taban" d="M${SOL} ${UST}V${h - ALT}H${w - SAG}"/>
      ${T ? `<line class="tp-secili" x1="${X(T)}" x2="${X(T)}" y1="${UST}" y2="${h - ALT}"/><circle cx="${X(T)}" cy="${Y(v)}" r="5" class="tp-nokta"/><text class="cct-ad" x="${Math.min(X(T) + 8, w - SAG)}" y="${Math.max(UST + 12, Y(v) - (X(T) > w - 70 ? 44 : 10))}" text-anchor="${X(T) > w - 70 ? 'end' : 'start'}">${hrc(v)} HRC</text>` : ''}</svg>`;
    olc = (x) => T0 + (x - SOL) / (w - SOL - SAG) * (T1 - T0);
  }
  const sec = (T) => { st.mikro.temper = T >= T0 ? T : 0; guncelle(); };
  kay.oninput = () => sec(+kay.value);
  R.sure.oninput = () => { saat = sayiOku(R.sure.value); st.temperSaat = saat >= 0.1 && saat <= 24 ? saat : 2; yaz(); };
  R.cizim.addEventListener('click', (e) => { if (olc) sec(Math.max(T0, Math.min(T1, Math.round(olc(e.clientX - R.cizim.getBoundingClientRect().left) / 10) * 10))); });
  new ResizeObserver(() => { if (!kutu.hidden) yaz(); }).observe(R.cizim);
  KANCA.panel.push(yaz);
  return { yaz };
})();
