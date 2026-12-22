'use strict';
/* Mikroyapı kartı: ısıl işlem ekranında seçilen çelik ve soğutma ortamının yapısını çizer.
   Karar ve miktarlar model.js'ten (soğuma kartıyla ortak), çizim cizim.js'ten gelir. */
(() => {
  const VARSAYILAN = { zoom: 22, tohum: 1, temper: 0, yuzeyC: 0.8, semente: null, kure: false, buyuk: false, celik: null };
  st.mikro = { ...VARSAYILAN, ...(st.mikro || {}) };   // dil değişiminde detay.js geri yükler
  const kutu = document.getElementById('kMikro');
  const EN_AZ = 4, EN_COK = 120, TEMPER_AZ = 140;      // kaydırıcının en solu (140) "temper yok"
  const genislik = () => EN_COK * Math.pow(EN_AZ / EN_COK, st.mikro.zoom / 100);

  /** Kütüphanede sementasyon çeliği mi */
  function sementasyonCeligi() {
    if (!st.celik) return false;
    const g = st.celik.tur === 'api' ? API_CELIK && API_CELIK.id === st.celik.id && API_CELIK.group
      : st.celik.tur === 'kutuphane' && (KUTUPHANE.find((c) => c.ad === st.celik.ad) || {}).grup;
    return !!g && String(g).startsWith('Sementasyon');
  }
  const dokumMu = (ad) => /^Cast |L(-SH)?$/.test(ad);
  const yuksekAlasim = (a) => a.Cr > 3.5 || a.W > 1 || a.V > 0.6 || Object.values(a).reduce((s, x) => s + x, 0) > 7;
  const pasTarif = (p) => MIKRO.paslanmaz(p.sinif, p.n, p.veri, { ortam: st.ortam, temper: st.mikro.temper || null, dokum: dokumMu(st.celik.ad) });
  /** Çizilememe nedeni (sözlük anahtarı) ya da null */
  function engel(C, m) {
    if (karbonBekleniyor()) return 'mk.yok.karbon';
    const p = paslanmazCelik();
    if (p) return p.kendiC ? (pasTarif(p) ? null : 'mk.yok.pasVeri') : 'mk.yok.pasC';
    if (REJIM.bekliyor && (st.celik?.tur === 'api' || st.alas.Cr >= 10.5)) return 'rejim.bekliyor';
    if (donusumsuzRejim() || yuksekAlasim(st.alas)) return 'mk.yok.sinif';
    return dokmeMi(C, m) ? 'mk.yok.dokme' : null;
  }

  /** O anki seçim için çizilecek resimler: [{ yer, yapi, tarif }] ya da { engel } */
  function planCikar() {
    const C = st.C, m = model(), neden = engel(C, m);
    if (neden) return { engel: neden };
    const ps = paslanmazCelik();
    if (ps) { const r = pasTarif(ps); return { resimler: [{ yer: null, yapi: r.tur, tarif: r }], pas: ps, temper: r.tur === 'martenzit' }; }
    const a = { ...st.alas }, k = kritik(C, m), we = otektoidKarbonu(m, k, C), o = st.mikro;
    const suYag = st.ortam === 'su' || st.ortam === 'yag';
    const semente = C <= 0.25 && suYag, sementeAcik = semente && (o.semente ?? sementasyonCeligi());
    const cz = suVermeKarbonu(C, m, k);
    const yap = (yer, yapi, C2, ek) => ({ yer, yapi, tarif: MIKRO.tarif(yapi, { C: C2, alas: a, we, hizli: suYag, kure: o.kure, temper: o.temper || null, ...ek }) });
    const ozlu = (yapi) => (yapi === 'martenzit' ? [cz.C, { kalan: cz.kalan }] : [C, {}]);
    const d = MIKRO.sogumaDurumu(st.ortam, C, DIhesap(C));
    let resimler;
    if (sementeAcik) {
      const dy = MIKRO.sogumaDurumu(st.ortam, o.yuzeyC, DIhesap(o.yuzeyC)), ic = d.cekirdek || d.yuzey;
      resimler = [yap('yuzey', dy.yuzey, o.yuzeyC), yap('cekirdek', ic, ...ozlu(ic))];
    } else {
      resimler = [yap(d.cekirdek ? 'yuzey' : null, d.yuzey, ...ozlu(d.yuzey))];
      if (d.cekirdek) resimler.push(yap('cekirdek', d.cekirdek, ...ozlu(d.cekirdek)));
    }
    return { resimler, semente, sementeAcik, temper: resimler.some((r) => r.tarif.tur !== 'perlit'), kure: st.ortam === 'firin' };
  }

  function yapiAdi({ yapi, tarif: r }) {
    if (r.tur === 'tane') return t(r.matris === 'ostenit' ? 'mk.ad.ostenit' : r.karbur > 0.0005 ? 'mk.ad.kure' : 'mk.ad.yalnizFerrit') + (r.ferrit > 0.01 ? ' + ' + t('mk.ad.delta') : r.ada > 0.01 ? ' + ' + t('mk.ad.ada') : '');
    if (r.tur === 'dubleks') return t('mk.ad.dubleks');
    if (r.tur === 'perlit' && r.perlit < 0.0005) return t('mk.ad.yalnizFerrit');
    if (r.tur === 'perlit') return r.kure ? t('mk.ad.kure') : (r.pro ? t('mk.ad.' + r.pro) : '') + t('mk.ad.' + yapi);
    const ad = t('mk.ad.' + (r.tur === 'beynit' ? 'beynit' : r.cita >= 1 ? 'cita' : r.cita > 0 ? 'karisik' : 'plaka'));
    return (r.temper ? t('mk.ad.temper', { ad }) : ad) + (r.delta > 0.01 ? ' + ' + t('mk.ad.delta') : '');
  }
  function miktar({ tarif: r }) {
    if (r.tur === 'dubleks') return t('mk.p.ferrit', { o: fmtP(r.ferrit) }) + ' · ' + t('mk.p.ostenit', { o: fmtP(1 - r.ferrit) });
    if (r.tur === 'tane') {
      const ana = 1 - r.ferrit - r.ada - r.karbur;
      return [r.matris === 'ostenit' ? t('mk.p.ostenitB', { o: fmtP(ana) }) : t('mk.p.ferrit', { o: fmtP(ana) }),
        r.ferrit > 0.002 && t('mk.p.delta', { o: fmtP(r.ferrit) }), r.ada > 0.002 && t('mk.p.ada', { o: fmtP(r.ada) }), r.karbur > 0.0005 && t('mk.p.karburB', { o: fmtP(r.karbur) })].filter(Boolean).join(' · ');
    }
    if (r.tur === 'beynit') return t('mk.p.beynit');
    if (r.tur === 'perlit') {
      if (r.kure) return t('mk.p.karbur', { o: fmtP(r.karbur) });
      return [r.pro && t('mk.p.' + r.pro, { o: fmtP(1 - r.perlit) }), r.perlit >= 0.0005 && t('mk.p.perlit', { o: fmtP(r.perlit) }), r.perlit >= 0.0005 && t('mk.p.aralik', { s: fmt(r.aralik, 2) })].filter(Boolean).join(' · ');
    }
    const dl = r.delta || 0, kal = r.kalinti * (1 - r.kalan - dl);
    return [t('mk.p.martenzit', { o: fmtP(1 - r.kalan - dl - kal) }), dl > 0.002 && t('mk.p.delta', { o: fmtP(dl) }), kal >= 0.0005 && t('mk.p.kalinti', { o: fmtP(kal) }), r.kalan > 0.002 && t('mk.p.kalan', { o: fmtP(r.kalan) })].filter(Boolean).join(' · ');
  }

  /* ---------- iskelet: bir kez kurulur, sonra sadece içi güncellenir ---------- */
  kutu.innerHTML = `${baslik(t('kart.mikro'), t('mk.temsili'))}
    <div class="kucuk soluk" data-r="engel" hidden></div>
    <div data-r="govde">
      <div class="mk-resimler">${[0, 1].map(() => `<figure><div class="mk-cerceve"><canvas width="10" height="10" role="img" tabindex="0"></canvas><div class="mk-olcek"><span></span><i></i></div></div><figcaption><b></b><span class="soluk"></span></figcaption></figure>`).join('')}</div>
      <div class="mk-ayar">
        <label class="mk-kay"><span>${t('mk.zoom')}</span><b data-r="zoomY"></b><input type="range" min="0" max="100" data-a="zoom"></label>
        <label class="mk-kay" data-r="temper"><span>${t('mk.temper')}</span><b data-r="temperY"></b><input type="range" min="${TEMPER_AZ}" max="680" step="10" data-a="temper"></label>
        <label data-r="semente"><input type="checkbox" data-a="semente"> ${t('mk.semente')}</label>
        <label class="mk-kay" data-r="yuzeyC"><span>${t('mk.yuzeyC')}</span><b data-r="yuzeyCY"></b><input type="range" min="0.6" max="1.1" step="0.05" data-a="yuzeyC"></label>
        <label data-r="kure"><input type="checkbox" data-a="kure"> ${t('mk.kure')}</label>
        <div class="mk-dugme"><button type="button" data-a="yeni">${t('mk.yeni')}</button><button type="button" data-a="buyut"></button></div>
      </div>
      <div class="kucuk soluk" style="margin-top:8px" data-r="not"></div>
    </div>`;
  const parca = Object.fromEntries([...kutu.querySelectorAll('[data-r]')].map((e) => [e.dataset.r, e]));
  const giris = Object.fromEntries([...kutu.querySelectorAll('[data-a]')].map((e) => [e.dataset.a, e]));
  const sekil = [...kutu.querySelectorAll('figure')].map((f) => ({
    f, cv: f.querySelector('canvas'), ad: f.querySelector('b'), alt: f.querySelector('figcaption span'),
    olcek: f.querySelector('.mk-olcek'), mx: 0, my: 0, tarif: null, odakK: '', cizilen: '',
  }));

  /* ---------- çizim sırası: son istek geçerli, görünmeyen kart çizilmez ---------- */
  let gorunur = false, zaman = 0;
  new IntersectionObserver((g) => { gorunur = g[g.length - 1].isIntersecting; if (gorunur) planla(); }).observe(kutu);
  function planla(kaba = false, bekle = 0) {
    clearTimeout(zaman);
    if (!gorunur || kutu.hidden || kutu.classList.contains('kapali')) return;
    zaman = setTimeout(() => {
      // iki resim ayrı adımlarda çizilir; arada gelen yeni istek zamanlayıcıyı iptal eder
      const s = sekil.find((q) => !q.f.hidden && q.tarif && q.cizilen !== anahtar(q, kaba));
      if (s) { resimCiz(s, kaba); planla(kaba); } else if (kaba) planla(false, 160);
    }, bekle);
  }
  const boyut = (s) => Math.max(160, Math.min(560, Math.round((s.cv.clientWidth || 300) * Math.min(window.devicePixelRatio || 1, 2))));
  const anahtar = (s, kaba) => JSON.stringify([s.tarif, st.mikro.zoom, st.mikro.tohum, s.mx, s.my, boyut(s), kaba]);
  function resimCiz(s, kaba) {
    const g = genislik(), odakK = st.mikro.tohum + s.tarif.tur + (s.tarif.perlit ?? '');
    if (s.odakK !== odakK) { [s.mx, s.my] = MIKRO.odak(s.tarif, st.mikro.tohum); s.odakK = odakK; }
    const lim = (MIKRO.ALAN - g) / 2;
    s.mx = Math.max(-lim, Math.min(lim, s.mx)); s.my = Math.max(-lim, Math.min(lim, s.my));
    const n = boyut(s); if (s.cv.width !== n) s.cv.width = s.cv.height = n;
    MIKRO.ciz(s.cv, s.tarif, { genislik: g, mx: s.mx, my: s.my, tohum: st.mikro.tohum, kaba });
    const ad = [0.5, 1, 2, 5, 10, 20, 50].filter((x) => x <= g * 0.3).pop();
    s.olcek.children[0].textContent = fmt(ad, ad < 1 ? 1 : 0) + ' µm';
    s.olcek.children[1].style.width = ad / g * s.cv.clientWidth + 'px';
    s.cizilen = anahtar(s, kaba);
  }

  /* ---------- kart güncelleme ---------- */
  function guncelleKart(kaba = false) {
    kutu.hidden = !st.detay;
    if (kutu.hidden) { buyut(false); return; }
    const o = st.mikro, celik = st.celik ? st.celik.tur + (st.celik.id ?? st.celik.ad) : null;
    if (o.celik !== celik) { o.celik = celik; o.semente = null; }
    const p = planCikar();
    parca.engel.hidden = !p.engel; parca.govde.hidden = !!p.engel;
    if (p.engel) { parca.engel.textContent = t(p.engel); sekil.forEach((s) => { s.tarif = null; }); return; }
    sekil.forEach((s, i) => {
      const r = p.resimler[i];
      s.f.hidden = !r; s.tarif = r ? r.tarif : null;
      if (!r) return;
      const ad = yapiAdi(r), yer = r.yer ? t('mk.yer.' + r.yer) : '';
      s.ad.textContent = yer ? `${yer}: ${ad}` : ad[0].toLocaleUpperCase(YEREL) + ad.slice(1);
      s.alt.textContent = miktar(r);
      s.cv.setAttribute('aria-label', t('mk.aria', { yer: yer || t('kart.mikro'), ad }));
    });
    const g = genislik();
    giris.zoom.value = o.zoom;
    parca.zoomY.textContent = t('mk.genislik', { g: fmt(g, g < 10 ? 1 : 0) }) + (g < 10 ? ' · ' + t('mk.sem') : '');
    parca.temper.hidden = !p.temper; giris.temper.value = o.temper || TEMPER_AZ; parca.temperY.textContent = o.temper ? fmtT(o.temper) : t('mk.temperYok');
    parca.semente.hidden = !p.semente; giris.semente.checked = p.sementeAcik;
    parca.yuzeyC.hidden = !p.sementeAcik; giris.yuzeyC.value = o.yuzeyC; parca.yuzeyCY.textContent = fmtC(o.yuzeyC) + ' C';
    parca.kure.hidden = !p.kure; giris.kure.checked = o.kure;
    giris.buyut.textContent = t(o.buyuk ? 'mk.kucult' : 'mk.buyut');
    parca.not.textContent = t('mk.not') + (p.sementeAcik ? ' ' + t('mk.not.semente') : '') + (p.pas ? ' ' + t(p.pas.sinif === 'duplex_stainless' ? 'mk.not.dubleks' : 'mk.not.pas', { T: fmt(p.resimler[0].tarif.T, 0) })
      + (p.resimler[0].tarif.dokum && p.resimler[0].tarif.matris === 'ostenit' ? ' ' + t('mk.not.dokum') : '')
      + (p.resimler[0].tarif.sigma > 0.005 ? ' ' + t('mk.not.sigma', { o: fmtP(p.resimler[0].tarif.sigma) }) : '') : '');
    planla(kaba, kaba ? 0 : 60);
  }
  function buyut(acik) {
    if (st.mikro.buyuk === acik && kutu.classList.contains('buyuk-mod') === acik) return;
    st.mikro.buyuk = acik; kutu.classList.toggle('buyuk-mod', acik);
    if (st.detay) guncelleKart();
  }
  giris.zoom.oninput = () => { st.mikro.zoom = +giris.zoom.value; guncelleKart(true); };
  giris.temper.oninput = () => { const T = +giris.temper.value; st.mikro.temper = T > TEMPER_AZ ? T : 0; guncelleKart(true); };
  giris.yuzeyC.oninput = () => { st.mikro.yuzeyC = +giris.yuzeyC.value; guncelleKart(true); };
  giris.semente.onchange = () => { st.mikro.semente = giris.semente.checked; guncelleKart(); };
  giris.kure.onchange = () => { st.mikro.kure = giris.kure.checked; guncelleKart(); };
  giris.yeni.onclick = () => { st.mikro.tohum++; guncelleKart(); };
  giris.buyut.onclick = () => buyut(!st.mikro.buyuk);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && st.mikro.buyuk && !bilgiPencere.open) buyut(false); });
  kutu.addEventListener('click', (e) => { if (e.target.closest('[data-katla]')) setTimeout(planla, 0); });
  window.addEventListener('resize', () => planla(false, 200));

  /* ---------- resmi gezdirme ---------- */
  for (const s of sekil) {
    let son = null;
    const kaydir = (dx, dy, kaba) => { const o = genislik() / s.cv.clientWidth; s.mx -= dx * o; s.my -= dy * o; planla(kaba); };
    s.cv.onpointerdown = (e) => { if (e.button) return; son = [e.clientX, e.clientY]; s.cv.setPointerCapture(e.pointerId); };
    s.cv.onpointermove = (e) => { if (!son) return; kaydir(e.clientX - son[0], e.clientY - son[1], true); son = [e.clientX, e.clientY]; };
    s.cv.onpointerup = s.cv.onpointercancel = () => { if (son) { son = null; planla(); } };
    s.cv.onkeydown = (e) => {
      const y = { ArrowLeft: [30, 0], ArrowRight: [-30, 0], ArrowUp: [0, 30], ArrowDown: [0, -30] }[e.key];
      if (y) { e.preventDefault(); kaydir(y[0], y[1], false); }
    };
  }

  KANCA.panel.push(() => guncelleKart());
  if (st.detay) guncelleKart();   // dil değişiminde ısıl işlem modu bu dosyadan önce açılmış olabilir
  /** Denetim için: seçili durumun planı */
  MIKRO.plan = planCikar;
})();
