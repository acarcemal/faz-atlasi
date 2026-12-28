'use strict';
/* CCT diyagramı çizimi: dönüşüm bölgeleri, parçanın soğuma eğrileri, imlecin altındaki hızda çıkan yapı ve sertlik.
   Sayfayı tanımaz: CctKarti.kur(kutu) çizimi kurar; dönen nesnenin yaz({ bilesim, egriler: [{ ad, t_s, T }] }) işlevi yeniler.
   Hesap soguma/cct.js'ten, metinler için dil.js gerekir. Zaman, parça A3'ün (ötektoid üstünde A1'in) altına indiği an başlar. */
window.CctKarti = (() => {
  sozlukEkle({
    'cct.ferrit': ['Ferrit', 'Ferrite'], 'cct.perlit': ['Perlit', 'Pearlite'], 'cct.beynit': ['Beynit', 'Bainite'], 'cct.martenzit': ['Martenzit', 'Martensite'], 'cct.kalinti': ['Kalıntı östenit', 'Retained austenite'],
    'cct.zaman': ['Süre (logaritmik)', 'Time (log scale)'], 'cct.sicaklik': ['Sıcaklık, °C', 'Temperature, °C'],
    'cct.sn': ['{n} s', '{n} s'], 'cct.dk': ['{n} dk', '{n} min'], 'cct.sa': ['{n} sa', '{n} h'],
    'cct.aria': ['CCT diyagramı', 'CCT diagram'], 'cct.tablo': ['Hızlara göre tablo', 'Table by cooling rate'], 'cct.hiz': ['°C/s', '°C/s'], 'cct.yapi': ['Yapı', 'Structure'],
    'cct.bicim': ['Soğuma', 'Cooling'], 'cct.bicim.parca': ['Gerçek parça', 'Real part'], 'cct.bicim.sabit': ['Sabit hız', 'Constant rate'],
    'cct.sabitNot': ['Kitap ve makalelerdeki sabit hızlı (dilatometre) diyagramlarla karşılaştırmak için. Parça böyle soğumaz; parçanın sonucu “Gerçek parça”dadır.', 'For comparison with published constant-rate (dilatometer) diagrams. A part does not cool this way; its result is under “Real part”.'],
    'cct.ipucu': ['Diyagramın üstünde gez: o soğuma hızında çıkan yapı ve sertlik yazar.', 'Move over the diagram to see the structure and hardness at that cooling rate.'],
  });
  const FAZLAR = ['ferrit', 'perlit', 'beynit', 'martenzit'];
  const X0 = -0.3, X1 = 5, UST = 900;                    // log10 s; °C
  const HIZLAR = Array.from({ length: 131 }, (_, i) => 10 ** (4 - i * 0.05));   // 10.000 → 0,003 °C/s
  const say = (n, d = 0) => (+n.toFixed(d) || 0).toLocaleString(DIL === 'tr' ? 'tr-TR' : 'en-GB', { maximumFractionDigits: d });
  const yz = (n) => (DIL === 'tr' ? `%${say(n)}` : `${say(n)}%`);
  const hizYaz = (v) => say(v, v < 0.1 ? 3 : v < 1 ? 2 : v < 10 ? 1 : 0);
  /** "martenzit %64 · beynit %30": çoktan aza, %1'in altı yazılmaz */
  const yapiYaz = (oran) => Object.entries(oran).filter(([, o]) => o >= 0.01).sort((a, b) => b[1] - a[1]).map(([k, o]) => `${t('cct.' + k).toLocaleLowerCase(DIL)} ${yz(100 * o)}`).join(' · ');
  function sertlikYaz({ alt, ust }) {
    const h = [alt, ust].map((v) => Cct.HRC(v)), y = (v) => say(Math.round(v / 10) * 10);
    return `${y(alt)}–${y(ust)} HV${h.every((v) => v !== null) ? ` (${say(h[0])}–${say(h[1])} HRC)` : ''}`;
  }
  /** Her fazın diyagramdaki alanları: [{ faz, noktalar: [[t, T]...] }]. Üst kenar fazın başladığı, alt kenar sonrakinin başladığı ya da dönüşümün bittiği yer */
  function bolgeler(D, sabit) {
    const T0 = Math.max(D.A3, D.A1), yer = (T, v) => [Cct.sure(T0, T, v, sabit), T], sonuc = [];
    const satir = D.egriler.map((e) => {
      // sonraki fazdan sonra başlayan (ör. beynitin içinde %1'i geçen perlit) ayrı bölge sayılmaz
      const s = FAZLAR.filter((f, i) => e.baslangic[f] !== null && FAZLAR.slice(i + 1).every((g) => e.baslangic[g] === null || e.baslangic[g] < e.baslangic[f]));
      return Object.fromEntries(s.map((f, i) => [f, [yer(e.baslangic[f], e.hiz_C_s), yer(f === 'martenzit' ? 0 : i + 1 < s.length ? e.baslangic[s[i + 1]] : e.bitis ?? D.Ms, e.hiz_C_s)]]));
    });
    for (const faz of FAZLAR) {
      let parca = [];
      for (const s of [...satir, {}]) {
        if (s[faz]) { parca.push(s[faz]); continue; }
        if (parca.length > 1) sonuc.push({ faz, ust: parca.map((p) => p[0]), alt: parca.map((p) => p[1]) });
        parca = [];
      }
    }
    return sonuc;
  }
  /** Soğuma eğrisini diyagramın zamanına taşır: sıfır, sıcaklığın T0'ın altına son indiği an (hiç çıkmadıysa en sıcak an) */
  function hizala({ t_s, T }, T0) {
    let i = T.length - 1;
    while (i > 0 && !(T[i] < T0 && T[i - 1] >= T0)) i--;
    let bas;
    if (i) bas = t_s[i - 1] + (t_s[i] - t_s[i - 1]) * (T[i - 1] - T0) / (T[i - 1] - T[i]);
    else { i = T.indexOf(Math.max(...T)); bas = t_s[i]; }
    return t_s.map((s, j) => [s - bas, T[j]]).slice(i).filter(([s]) => s > 0);
  }

  function kur(kutu) {
    kutu.classList.add('cct');
    kutu.innerHTML = `<div class="cct-bicim" role="group" aria-label="${t('cct.bicim')}"><span>${t('cct.bicim')}</span>${['parca', 'sabit'].map((k) => `<button type="button" data-k="${k}" aria-pressed="${k === 'parca'}">${t('cct.bicim.' + k)}</button>`).join('')}</div>
      <div class="cct-lejant"></div><div class="cct-cizim"></div><p class="ys-soluk"></p>
      <details class="ys-tablo"><summary>${t('cct.tablo')}</summary><div></div></details>`;
    const [bicim, lejant, cizim, not, ayrinti] = kutu.children, tablo = ayrinti.lastElementChild;
    let sabit = false, veri = null, D = null, olcek = null, en = 0;

    function ciz() {
      const w = en = cizim.clientWidth;
      if (!veri || w < 120) return;
      const h = Math.round(Math.min(kutu.closest('.buyuk-mod') ? 560 : 380, Math.max(250, w * (kutu.closest('.buyuk-mod') ? 0.85 : 0.62)))), SOL = 38, SAG = 8, USTB = 8, ALTB = 36;
      const X = (s) => SOL + (w - SOL - SAG) * (Math.log10(Math.max(s, 1e-9)) - X0) / (X1 - X0), Y = (T) => h - ALTB - (h - ALTB - USTB) * T / UST;
      const yol = (P) => P.map(([s, T], i) => `${i ? 'L' : 'M'}${Math.max(-50, X(s)).toFixed(1)} ${Y(T).toFixed(1)}`).join('');
      const T0 = Math.max(D.A3, D.A1), alanlar = bolgeler(D, sabit);
      const zaman = [[1, 'sn', 1], [10, 'sn', 10], [60, 'dk', 1], [600, 'dk', 10], [3600, 'sa', 1], [36000, 'sa', 10]];
      const yazi = (a) => {      // alanın en yüksek yerine adı; sığmazsa yalnız lejantta kalır
        let iyi = null;
        a.ust.forEach((u, i) => {
          const b = a.alt[i], x = (X(u[0]) + X(b[0])) / 2, T = a.faz === 'martenzit' ? D.Ms / 2 : (u[1] + b[1]) / 2, boy = Y(b[1]) - Y(u[1]), yarim = t('cct.' + a.faz).length * 3.6;
          const xs = a.faz === 'martenzit' ? X(Cct.sure(T0, T, HIZLAR[i], sabit)) : x;
          const kenar = Math.min(xs - SOL, w - SAG - xs) - yarim;
          if (boy > 17 && kenar > 2) { const puan = Math.min(boy, 60) + Math.min(kenar, 40); if (!iyi || puan > iyi.puan) iyi = { x: xs, y: Y(T) + 4, puan }; }
        });
        return iyi ? `<text class="cct-ad" x="${iyi.x.toFixed(1)}" y="${iyi.y.toFixed(1)}" text-anchor="middle">${t('cct.' + a.faz)}</text>` : '';
      };
      const enSol = alanlar.filter((a) => a.faz === 'martenzit').map((a) => a.ust[a.ust.length - 1][0])[0];
      cizim.innerHTML = `<svg viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="${t('cct.aria')}">
        <defs><clipPath id="cctK${kutu.id}"><rect x="${SOL}" y="${USTB}" width="${w - SOL - SAG}" height="${h - ALTB - USTB}"/></clipPath></defs>
        ${[0, 200, 400, 600, 800].map((T) => `<line class="cct-izgara" x1="${SOL}" x2="${w - SAG}" y1="${Y(T)}" y2="${Y(T)}"/><text x="${SOL - 6}" y="${Y(T) + 4}" text-anchor="end">${T}</text>`).join('')}<text x="${SOL - 6}" y="${Y(900) + 4}" text-anchor="end">°C</text>
        ${zaman.map(([s, b, n]) => `<line class="cct-izgara" x1="${X(s)}" x2="${X(s)}" y1="${USTB}" y2="${h - ALTB}"/><text x="${X(s)}" y="${h - ALTB + 15}" text-anchor="middle">${t('cct.' + b, { n })}</text>`).join('')}
        <text class="soluk-yazi" x="${(SOL + w - SAG) / 2}" y="${h - 4}" text-anchor="middle">${t('cct.zaman')}</text>
        <g clip-path="url(#cctK${kutu.id})">
          ${alanlar.map((a) => `<path class="cct-alan cct-${a.faz}" d="${yol([...a.ust, ...[...a.alt].reverse()])}Z"/>`).join('')}
          ${alanlar.filter((a) => a.faz !== 'martenzit').map((a) => `<path class="cct-kenar" d="${yol(a.ust)}"/>`).join('')}
          ${enSol ? `<line class="cct-kenar" x1="0" x2="${X(enSol)}" y1="${Y(D.Ms)}" y2="${Y(D.Ms)}"/>` : ''}
          <line class="cct-sinir" x1="${SOL}" x2="${w}" y1="${Y(D.A3)}" y2="${Y(D.A3)}"/><line class="cct-sinir" x1="${SOL}" x2="${w}" y1="${Y(D.A1)}" y2="${Y(D.A1)}"/>
          <path class="cct-imlec" hidden/>
          ${sabit ? '' : veri.egriler.map((e, i) => { const d = yol(hizala(e, T0)); return `<path class="cct-hale" d="${d}"/><path class="cct-soguma cct-s${i}" d="${d}"/>`; }).join('')}
          ${alanlar.map(yazi).join('')}
          <text class="cct-ad" x="${SOL + 5}" y="${Y(D.Ms) - 5}">Ms ${say(D.Ms)}</text>
          <text class="cct-ad" x="${w - SAG - 4}" y="${Y(T0) - 5}" text-anchor="end">${D.A3 >= D.A1 ? 'A3' : 'A1'}</text>${D.A3 > D.A1 ? `<text class="cct-ad" x="${w - SAG - 4}" y="${Y(D.A1) + (Math.abs(Y(D.A3) - Y(D.A1)) > 15 ? -5 : 13)}" text-anchor="end">A1</text>` : ''}
        </g><path class="cct-taban" d="M${SOL} ${USTB}V${h - ALTB}H${w - SAG}"/></svg><div class="ys-ipucu" hidden></div>`;
      olcek = { SOL, SAG, USTB, ALTB, w, h, T0, yol };
    }
    function yaz(v) {
      veri = v; D = Cct.diyagram(v.bilesim, { hizlar: HIZLAR, adim: 1, sabit });
      not.textContent = t('cct.ipucu') + (sabit ? ' ' + t('cct.sabitNot') : '');
      lejant.innerHTML = FAZLAR.filter((f) => D.egriler.some((e) => e.baslangic[f] !== null)).map((f) => `<span><i class="cct-kare cct-${f}"></i>${t('cct.' + f)}</span>`).join('')
        + (sabit ? [] : v.egriler).map((e, i) => `<span><svg width="22" height="8" aria-hidden="true"><line class="cct-soguma cct-s${i}" x2="22" y1="4" y2="4"/></svg>${e.ad}</span>`).join('');
      tablo.innerHTML = `<table><tr><th>${t('cct.hiz')}</th><th style="text-align:left">${t('cct.yapi')}</th><th>HV</th></tr>${[300, 100, 30, 10, 3, 1, 0.3, 0.1, 0.03, 0.01].map((r) => { const s = { hiz_C_s: r, adim: 1, sabit }, b = Cct.bant(v.bilesim, s);
        return `<tr><td>${hizYaz(r)}</td><td style="text-align:left">${yapiYaz(Cct.hesapla(v.bilesim, s).oran)}</td><td style="white-space:nowrap;padding-right:0">${sertlikYaz(b).replace(/ HV.*/, '')}</td></tr>`; }).join('')}</table>`;
      ciz();
    }
    /* imleç: sıfır anından bu noktaya üstel soğuyarak inen parça */
    cizim.onpointermove = cizim.onpointerdown = (o) => {
      if (!veri || !olcek) return;
      const { SOL, SAG, USTB, ALTB, w, h, T0, yol } = olcek, k = cizim.getBoundingClientRect(), x = o.clientX - k.left, y = o.clientY - k.top;
      const s = 10 ** (X0 + (X1 - X0) * (x - SOL) / (w - SOL - SAG)), T = UST * (h - ALTB - y) / (h - ALTB - USTB), ip = cizim.querySelector('.ys-ipucu'), cizgi = cizim.querySelector('.cct-imlec');
      const v = Cct.sure(T0, T, 1, sabit) / s, var_ = x > SOL && x < w - SAG && y < h - ALTB && T < T0 - 5 && v >= 0.003 && v <= 3000;
      ip.hidden = !var_; cizgi.toggleAttribute('hidden', !var_);
      if (!var_) return;
      const sec = { hiz_C_s: v, adim: 1, sabit };
      cizgi.setAttribute('d', yol(Array.from({ length: 60 }, (_, i) => { const u = T0 - 1 - (T0 - 1) * i / 59; return [Cct.sure(T0, u, v, sabit), u]; })));
      ip.innerHTML = `${hizYaz(v)} °C/s<br>${yapiYaz(Cct.hesapla(veri.bilesim, sec).oran).replace(/ · /g, '<br>')}<br>${sertlikYaz(Cct.bant(veri.bilesim, sec)).replace(' (', '<br>').replace(')', '')}`;
      ip.style.left = Math.max(0, x + 14 + ip.offsetWidth > w ? x - ip.offsetWidth - 12 : x + 14) + 'px'; ip.style.top = Math.max(0, Math.min(h - ip.offsetHeight, y - ip.offsetHeight / 2)) + 'px';
    };
    bicim.onclick = (o) => {
      const k = o.target.dataset.k;
      if (!k || (k === 'sabit') === sabit) return;
      sabit = k === 'sabit'; bicim.querySelectorAll('button').forEach((d) => d.setAttribute('aria-pressed', d.dataset.k === k));
      if (veri) yaz(veri);
    };
    cizim.onpointerleave = () => { const i = cizim.querySelector('.ys-ipucu'); if (i) { i.hidden = true; cizim.querySelector('.cct-imlec').setAttribute('hidden', ''); } };
    new ResizeObserver(() => { if (Math.abs(cizim.clientWidth - en) > 1) ciz(); }).observe(cizim);
    return { yaz };
  }
  return { kur, bolgeler, hizala, yapiYaz, sertlikYaz, hizYaz };
})();
