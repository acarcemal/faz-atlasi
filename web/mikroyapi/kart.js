'use strict';
/* Mikroyapı kartı: ısıl işlem ekranında seçilen çelik ve soğutma ortamının yapısını çizer.
   Karar ve miktarlar model.js'ten (soğuma kartıyla ortak), çizim cizim.js'ten gelir. */
(() => {
  const VARSAYILAN = { zoom: 22, tohum: 1, temper: 0, sure: null, kure: false, buyuk: false, oklar: true, celik: null };
  st.mikro = { ...VARSAYILAN, ...(st.mikro || {}) };   // dil değişiminde detay.js geri yükler
  const kutu = document.getElementById('kMikro');
  const EN_AZ = 4, EN_COK = 120, TEMPER_AZ = 140;      // kaydırıcının en solu (140) "temper yok"
  const SURE_AZ = 5, SURE_COK = 600;                   // bekleme süresi, dk; kaydırıcı logaritmik. st.mikro.sure null: standart süre
  const cap = () => (st.detay && window.cctCapi ? cctCapi() : 25), standart = () => Math.min(SURE_COK, MIKRO.standartSure(cap())), sure = () => st.mikro.sure || standart();
  const sureYaz = (dk) => (dk < 60 ? t('mk.dk', { d: dk }) : dk % 60 ? t('mk.saDk', { s: Math.floor(dk / 60), d: dk % 60 }) : t('mk.sa', { s: dk / 60 }));
  const GENIS = 2.5;                                  // tane büyümesi seçilsin diye tek fazlı sıcak yapıya bu kat geniş alandan bakılır
  const genislik = (s) => EN_COK * Math.pow(EN_AZ / EN_COK, st.mikro.zoom / 100) * ((s && s.kat) || 1);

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

  /** Tane hesabı için bileşim: alaşım çubuklarında olmayan Nb, Ti, Al seçili çeliğin kaydından gelir */
  function taneBilesimi() {
    if (!st.detay) return {};
    const ek = {}; if (st.celik?.tur === 'api' && API_CELIK && API_CELIK.id === st.celik.id) for (const e of API_CELIK.composition || []) if (['Nb', 'Ti', 'Al'].includes(e.element)) ek[e.element] = e.nominal || 0;
    return { ...ek, ...st.alas };
  }
  /** Tek fazlı sıcak yapıya tane boyutunu ekler */
  function taneli(r, T) {
    r.tane = MIKRO.taneYaz(r.tarif, T, st.C, taneBilesimi(), sure());
    const m = r.tarif.tur === 'denge' ? r.tarif.matris : r.tarif; if (m.tur !== 'tane' || !m.tane) return r;
    // karbürlü yapıda karbürler seçilsin diye alan daha yavaş büyür; milimetrelik ferrit tanesinde alan da büyür
    r.kat = r.tarif.kat && r.tarif.kat.length ? Math.sqrt(Math.max(1, m.tane / 25)) : GENIS * Math.max(1, m.tane / 160);
    return r;
  }
  /** Faz diyagramı sekmesi: seçilen noktadaki denge yapısı ve oda sıcaklığına yavaş soğumuş hâli */
  function dengePlani() {
    if (KAYNAK.alt) return { engel: 'mk.yok.sinif' };
    const e = INV.otektoid, l = INV.otektik, v = { wa: e.A, we: e.G, wc: W_CEM, lG: l.G, lL: l.L }, w = st.C;
    const kur = (T, ad) => { const d = durum(w, T), q = MIKRO.denge(w, { p: d.r.p, oran: Object.fromEntries(d.fazlar.map((f) => [f.f, f.oran])) }, v); return taneli({ yer: null, bas: ad, denge: q.liste, yapi: q.tarif.tur, tarif: q.tarif }, T); };
    const r = [{ ...kur(st.T, t('mk.d.T', { T: fmtT(st.T) })), simge: 'sicak', acik: t('mk.a.denge', { s: sureYaz(sure()) }) }];
    // A1 altında yapı artık değişmez: ikinci resim aynısı olurdu
    if (st.T >= e.T) r.push({ ...kur(e.T - 2, t('mk.d.oda')), simge: 'tum', acik: t('mk.a.oda') });
    else r.push({ bos: true, bas: t('mk.d.oda'), simge: 'tum', golge: r[0].tarif, neden: t('mk.b.a1', { T: fmtT(e.T) }) });
    return { resimler: r, dengeli: true };
  }
  /** Isıl işlem sekmesi: seçilen sıcaklık ve karbondaki denge yapısı. → resim ya da { not: neden yok } */
  function noktaResmi() {
    if (!KAYNAK.alt) return Object.values(st.alas).some((x) => x > 0) ? { not: 'mk.d.kesitYok' } : dengePlani().resimler[0];
    const [az, cok] = KAYNAK.alt.sinir.y, T = Math.min(Math.max(st.T, az), cok), d = KAYNAK.alt.oranlar(st.C, T);
    if (d.fazlar.some((f) => f.oran == null)) return { not: d.bekliyor ? 'mk.d.bekle' : 'mk.d.oranYok' };
    const q = MIKRO.noktaDengesi(d.fazlar);
    return q ? taneli({ yer: null, bas: t('mk.d.T', { T: fmtT(T) }), denge: q.liste, yapi: 'denge', tarif: q.tarif }, T) : { not: 'mk.d.oranYok' };
  }
  /** O anki seçim için çizilecek resimler: [{ yer, yapi, tarif }] ya da { engel }. Isıl işlemde ilk resim seçilen nokta, sonrakiler soğutma sonrası */
  function planCikar() {
    if (!st.detay) return dengePlani();
    const p = sogumaPlani(); if (p.engel === 'mk.yok.karbon') return p;
    const n = noktaResmi(), sogu = t('mk.s.' + st.ortam);
    if (n.tarif) Object.assign(n, { simge: 'sicak', acik: t('mk.a.nokta', { s: sureYaz(sure()) }) });
    const bosNokta = { bos: true, bas: t('mk.d.T', { T: fmtT(st.T) }), simge: 'sicak', neden: n.not && t(n.not) };
    if (p.engel) return { resimler: [n.tarif ? n : bosNokta, { bos: true, bas: sogu, simge: 'tum', neden: t(p.engel === 'mk.yok.sinif' ? 'mk.yok.soguma' : p.engel) }], nokta: !!n.tarif, uyari: p.engel };
    p.ana = p.resimler[0]; p.on = oncekiTane(n, p);
    const ad = (yer) => sogu + ', ' + t('mk.yer.' + yer, { d: mmYaz((p.cap || 25) / 2) });
    for (const r of p.resimler) { r.bas = ad(r.yer || 'yuzey'); r.simge = r.yer || 'yuzey'; r.acik = yerAciklamasi(r, p); r.sinir = p.gecis ? p.gecis / (p.cap / 2) : 0.2; if (p.on) onTaneYaz(r, p.on.d); }
    if (p.resimler.length < 2) p.resimler.push({ bos: true, bas: ad('cekirdek'), simge: 'cekirdek', golge: p.ana.tarif, neden: tekNedeni(p) });
    if (n.tarif) { p.resimler.unshift(n); p.nokta = true; } else { p.resimler.unshift(bosNokta); p.noktaYok = n.not; }
    return p;
  }
  const mmYaz = (x) => fmt(x, x < 10 && x % 1 ? 1 : x % 1 ? 1 : 0);
  /** Soğumaya girerkenki östenit tanesi. Seçilen noktada çelik tamamen östenitse o sıcaklık ve süre, değilse sertleştirme sıcaklığı ve standart süre */
  function oncekiTane(n, p) {
    if (p.pas && p.ana.tarif.tur === 'dubleks' || (p.pas && p.ana.tarif.matris === 'ferrit')) return null;
    const a = taneBilesimi();
    let T, dk, kalan = 0, neden, C = st.C;
    // paslanmazın yapısı standart ısıl işlem sıcaklığından hesaplanır: seçilen nokta ancak o da çökeltisiz, saf östenitse geçerlidir (780 °C'deki σ ve karbür su vermekle kaybolmaz)
    const pasTek = p.pas && p.ana.tarif.tur === 'tane' && !(p.ana.tarif.karbur > 0.0005) && !(p.ana.tarif.sigma > 0.0005) && !!n.denge && n.denge.some(([k, w]) => k === 'G' && w > 0.995);
    if (n.tane && n.denge.some(([k]) => k === 'G') && (!p.pas || pasTek)) { T = st.T; dk = sure(); kalan = (n.tarif.kat || []).reduce((s, k) => s + k.pay, 0); neden = 'secili'; }
    else {
      const cz = p.pas ? { T: p.ana.tarif.T, kalan: p.ana.tarif.kalan || p.ana.tarif.karbur || 0 } : suVermeKarbonu(st.C, model(), kritik(st.C, model()));
      if (!cz.T) return null;
      T = cz.T; dk = standart(); kalan = cz.kalan || 0; neden = p.pas ? 'pas' : 'sert';
    }
    const h = MIKRO.ostenitAyrinti(T, C, a, kalan, dk);
    return { T, dk, neden, h, d: +h.d.toPrecision(3) };
  }
  function onTaneYaz(r, d) {
    for (const q of r.tarif.parcalar ? r.tarif.parcalar.map((x) => x.tarif) : [r.tarif]) if (q.tur === 'martenzit' || q.tur === 'beynit' || q.pro === 'sementit' || (q.tur === 'tane' && q.matris === 'ostenit')) q.tane = d;
    r.kat = r.tarif.tur === 'tane' && r.tarif.tane ? GENIS : Math.sqrt(Math.max(1, d / 34));   // iri tanede sınır görülebilsin
  }
  /** Soğutma sonrası resmin parçanın neresi olduğu ve neden öyle çıktığı */
  function yerAciklamasi(r, p) {
    if (p.pas) return t('mk.a.tumPas', { T: fmt(p.on ? p.on.T : p.ana.tarif.T || 0, 0) });
    const cap = fmt(p.cap || 25, 0), hiz = r.hiz ? t('mk.a.hiz', { h: CctKarti.hizYaz(r.hiz) }) : '';
    const g = p.gecis ? mmYaz(Math.max(0.5, Math.round(p.gecis * 2) / 2)) : null, R = mmYaz((p.cap || 25) / 2);
    return t(r.yer === 'yuzey' ? 'mk.a.yuzey' : r.yer ? 'mk.a.cekirdek' : 'mk.a.tum', { cap, hiz, R, hizM: p.merkez ? t('mk.a.hizM', { h: CctKarti.hizYaz(p.merkez.hiz_C_s) }) : '' }) + (r.yer && g ? ' ' + t(r.yer === 'yuzey' ? 'mk.a.gecisY' : 'mk.a.gecisM', { g, R }) : '');
  }
  /** Merkez neden ayrıca çizilmedi */
  function tekNedeni(p) {
    if (p.pas) return t(p.ana.tarif.tur === 'martenzit' ? 'mk.b.pasMart' : p.kendiYumusar ? 'mk.b.pasTav' : 'mk.b.pas');
    if (st.ortam === 'firin') return t('mk.b.pasTav');
    return t('mk.b.ayni', { cap: fmt(p.cap || 25, 0), R: mmYaz((p.cap || 25) / 2) }) + (p.merkez ? ' ' + t('mk.b.merkezPay', { p: CctKarti.yapiYaz(p.merkez.oran) }) : '') + (p.cap ? ' ' + t('mk.b.cap') : '');
  }
  function sogumaPlani() {
    const C = st.C, m = model(), neden = engel(C, m);
    if (neden) return { engel: neden };
    const ps = paslanmazCelik();
    if (ps) { const r = pasTarif(ps); return { resimler: [{ yer: null, yapi: r.tur, tarif: r }], pas: ps, temper: r.tur === 'martenzit', kendiYumusar: r.karbur > 0.0005 && ps.sinif === 'martensitic_stainless' }; }
    const a = { ...st.alas }, k = kritik(C, m), we = otektoidKarbonu(m, k, C), o = st.mikro;
    const suYag = st.ortam === 'su' || st.ortam === 'yag';
    const cz = suVermeKarbonu(C, m, k);
    const yap = (yer, yapi, C2, ek) => ({ yer, yapi, tarif: MIKRO.tarif(yapi, { C: C2, alas: a, we, hizli: suYag, kure: o.kure, temper: o.temper || null, ...ek }) });
    const ozlu = (yapi) => (yapi === 'martenzit' ? [cz.C, { kalan: cz.kalan }] : [C, {}]);
    const d = MIKRO.sogumaDurumu(st.ortam, C, DIhesap(C)), karar = window.cctKarari && cctKarari();
    let resimler;
    if (karar) {
      // CCT hesabının sonucu: hesaplanan yapılar paylarıyla birlikte çizilir (%2'nin altı resimde seçilemez), hepsinin payı altına yazılır
      // yüzey ile merkez aynı sayılıyorsa resim yine yüzeyindir
      resimler = (karar.yerler.length > 1 ? karar.yerler : [{ ...karar.yuzey, yer: null }]).map((q) => {
        const fp = q.oran.ferrit + q.oran.perlit;
        const parca = (yapi) => {
          const r = yap(q.yer, yapi, ...ozlu(yapi));
          if (r.tarif.tur === 'perlit' && r.tarif.pro === 'ferrit' && !r.tarif.kure) r.tarif.perlit = q.oran.perlit / fp;   // denge değil, bu hızda oluşan ferrit
          return r;
        };
        const ana = parca(q.yapi), l = [['martenzit', q.oran.martenzit + q.oran.kalinti], ['beynit', q.oran.beynit], [st.ortam === 'firin' ? 'perlitKaba' : 'perlitInce', fp]].filter(([, p]) => p >= 0.02), top = l.reduce((s, [, p]) => s + p, 0);
        if (l.length < 2) return { ...ana, oran: q.oran, hiz: q.hiz_C_s };
        return { ...ana, ana: ana.tarif, oran: q.oran, hiz: q.hiz_C_s, tarif: { tur: 'karma', parcalar: l.map(([yapi, p]) => ({ pay: +(p / top).toFixed(4), tarif: parca(yapi).tarif })) } };
      });
    } else {
      resimler = [yap(d.cekirdek ? 'yuzey' : null, d.yuzey, ...ozlu(d.yuzey))];
      if (d.cekirdek) resimler.push(yap('cekirdek', d.cekirdek, ...ozlu(d.cekirdek)));
    }
    return { resimler, merkez: karar && karar.yerler[karar.yerler.length - 1], cap: karar && karar.cap, gecis: karar && karar.gecis, we, ms: { C: cz.C, T: cz.T, a }, temper: resimler.some((r) => r.tarif.tur !== 'perlit'), kure: st.ortam === 'firin' };
  }

  function yapiAdi(q) {
    if (q.denge) return q.denge.filter(([, p]) => p >= 0.0005).map(([k]) => t('mk.f.' + k)).join(' + ');
    const enCok = q.oran && Math.max(q.oran.ferrit + q.oran.perlit, q.oran.beynit, q.oran.martenzit + q.oran.kalinti);
    return enCok < 0.85 ? t('mk.agirlikli', { ad: yapiAd(q) }) : yapiAd(q);
  }
  function yapiAd({ yapi, tarif, ana: r = tarif }) {
    if (r.tur === 'tane') return t(r.matris === 'ostenit' ? 'mk.ad.ostenit' : r.karbur > 0.0005 ? 'mk.ad.kure' : 'mk.ad.yalnizFerrit') + (r.ferrit > 0.01 ? ' + ' + t('mk.ad.delta') : r.ada > 0.01 ? ' + ' + t('mk.ad.ada') : '');
    if (r.tur === 'dubleks') return t('mk.ad.dubleks');
    if (r.tur === 'perlit' && r.perlit < 0.0005) return t('mk.ad.yalnizFerrit');
    if (r.tur === 'perlit') return r.kure ? t('mk.ad.kure') : (r.pro ? t('mk.ad.' + r.pro) : '') + t('mk.ad.' + yapi);
    const ad = t('mk.ad.' + (r.tur === 'beynit' ? 'beynit' : r.cita >= 1 ? 'cita' : r.cita > 0 ? 'karisik' : 'plaka'));
    return (r.temper ? t('mk.ad.temper', { ad }) : ad) + (r.delta > 0.01 ? ' + ' + t('mk.ad.delta') : '');
  }
  function miktar({ tarif, ana: r = tarif, oran, denge, tane }) {
    if (denge) return denge.filter(([, p]) => p >= 0.0005).map(([k, p]) => `${t('mk.f.' + k)} ${fmtP(p)}`).join(' · ') + (tane ? ' · ' + t('mk.p.tane', { d: fmt(tane, 0) }) : '');
    if (oran) return t('mk.karisim', { p: CctKarti.yapiYaz(oran) }) + (r.tur === 'perlit' && !r.kure ? ' · ' + t('mk.p.aralik', { s: fmt(r.aralik, 2) }) : '');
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
  kutu.innerHTML = `${baslik(t('kart.mikro'))}
    <div class="kucuk soluk" data-r="engel" hidden></div>
    <div data-r="govde">
      <div class="mk-resimler">${[0, 1, 2].map(() => `<figure><div class="mk-bas"><i class="mk-simge" aria-hidden="true"></i><b class="mk-ad"></b></div><div class="mk-yer"><span class="mk-kesit-yer"></span><p class="mk-acik"></p></div><div class="mk-oklu"><div class="mk-cerceve"><canvas width="10" height="10" role="img" tabindex="0"></canvas><div class="mk-olcek"><span></span><i></i></div><div class="mk-ne" hidden></div><div class="mk-neden"></div></div><svg class="mk-ok" aria-hidden="true"></svg><div class="mk-adlar" aria-hidden="true"></div></div><figcaption><span class="soluk"></span></figcaption><details class="mh"><summary><i aria-hidden="true">i</i>${t('mh.baslik')}</summary><div class="mh-ic"></div></details></figure>`).join('')}</div>
      <div class="mk-ayar">
        <label class="mk-kay"><span>${t('mk.zoom')}</span><b data-r="zoomY"></b><input type="range" min="0" max="100" data-a="zoom"></label>
        <label class="mk-kay" data-r="temper"><span>${t('mk.temper')}</span><b data-r="temperY"></b><input type="range" min="${TEMPER_AZ}" max="680" step="10" data-a="temper"></label>
        <label data-r="kure"><input type="checkbox" data-a="kure"> ${t('mk.kure')}</label>
        <label data-r="oklar"><input type="checkbox" data-a="oklar"> ${t('mk.oklar')}</label>
        <div class="mk-dugme"><button type="button" data-a="yeni">${t('mk.yeni')}</button><button type="button" data-a="buyut"></button></div>
      </div>
      <div class="mk-anahtar"><div class="mk-anahtar-bas"><b>${t('mk.anahtar')}</b> <span class="soluk">${t('mk.anahtar.ipucu')}</span></div><div data-r="anahtar"></div></div>
      <div class="kart-not" data-r="not"></div>
    </div>`;
  // bekleme süresi yalnız seçilen sıcaklıktaki resmi etkiler: ayarı da o resmin üstünde durur
  kutu.querySelector('.mk-yer').insertAdjacentHTML('afterend', `<div class="mk-sure" data-r="sure"><label class="mk-kay"><span>${t('mk.sure')}</span><b data-r="sureY"></b>
    <span class="mk-sure-kay"><input type="range" min="0" max="100" step="0.5" data-a="sure"><i data-r="sureIsaret" aria-hidden="true"></i></span></label><div class="mk-sure-alt"><span data-r="sureStd"></span><button type="button" data-a="sureStd">${t('mk.sure.don')}</button></div><div data-r="sureNot"></div></div>`);
  const parca = Object.fromEntries([...kutu.querySelectorAll('[data-r]')].map((e) => [e.dataset.r, e]));
  const giris = Object.fromEntries([...kutu.querySelectorAll('[data-a]')].map((e) => [e.dataset.a, e]));
  const sekil = [...kutu.querySelectorAll('figure')].map((f) => ({
    f, cv: f.querySelector('canvas'), ad: f.querySelector('b'), acik: f.querySelector('.mk-acik'), simge: f.querySelector('.mk-simge'), neden: f.querySelector('.mk-neden'), alt: f.querySelector('figcaption span'), kesit: f.querySelector('.mk-kesit-yer'), mh: f.querySelector('.mh'), mhIc: f.querySelector('.mh-ic'),
    olcek: f.querySelector('.mk-olcek'), ne: f.querySelector('.mk-ne'), ok: f.querySelector('.mk-ok'), adlar: f.querySelector('.mk-adlar'), hedef: [], hedefK: '', etiket: new Map(), mx: 0, my: 0, tarif: null, odakK: '', cizilen: '',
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
      if (s) { resimCiz(s, kaba); planla(kaba); } else if (kaba) planla(false, 160); else anahtarCiz();
    }, bekle);
  }
  const boyut = (s) => Math.max(160, Math.min(560, Math.round((s.cv.clientWidth || 300) * Math.min(window.devicePixelRatio || 1, 2))));
  const anahtar = (s, kaba) => JSON.stringify([s.tarif, st.mikro.zoom, st.mikro.tohum, s.mx, s.my, boyut(s), kaba]);
  function resimCiz(s, kaba) {
    const g = genislik(s), odakK = st.mikro.tohum + s.tarif.tur + (s.tarif.duzen ?? s.tarif.perlit ?? '') + (s.tarif.parcalar || []).map((q) => q.pay + q.tarif.tur);
    if (s.odakK !== odakK) { [s.mx, s.my] = MIKRO.odak(s.tarif, st.mikro.tohum); s.odakK = odakK; }
    const lim = (MIKRO.ALAN * (s.kat || 1) - g) / 2;
    s.mx = Math.max(-lim, Math.min(lim, s.mx)); s.my = Math.max(-lim, Math.min(lim, s.my));
    const n = boyut(s); if (s.cv.width !== n) s.cv.width = s.cv.height = n;
    MIKRO.ciz(s.cv, s.tarif, { genislik: g, mx: s.mx, my: s.my, tohum: st.mikro.tohum, kaba });
    const ad = [0.5, 1, 2, 5, 10, 20, 50].filter((x) => x <= g * 0.3).pop();
    s.olcek.children[0].textContent = fmt(ad, ad < 1 ? 1 : 0) + ' µm';
    s.olcek.children[1].style.width = ad / g * s.cv.clientWidth + 'px';
    s.cizilen = anahtar(s, kaba); s.cizilenKim = s.kim; s.cv.classList.remove('mk-eski');
    if (s.bos) return;
    if (secili && !kaba) MIKRO.vurgula(s.cv, secili);
    oklariCiz(s);
  }

  /* ---------- anahtar: resimdeki yapıların adı, örneği ve nasıl tanınacağı ---------- */
  const temperli = (g, r) => r && r.temper && (g === 'cita' || g === 'plaka');
  const parcaAdi = (g, t0, r = MIKRO.parcaTarifi(t0, g)) => (temperli(g, r) ? t('mk.ad.temper', { ad: t('mk.y.' + g) }) : t('mk.y.' + g));
  const tanim = (g, t0, r = MIKRO.parcaTarifi(t0, g)) => t(g === 'delta' && r.tur === 'martenzit' ? 'mk.yd.deltaM' : g === 'sinir' && r.tur !== 'tane' && r.tur !== 'perlit' ? 'mk.yd.sinirM' : g === 'karbur' && r.kalan > 0 ? 'mk.yd.karburK' : 'mk.yd.' + g);
  const buyukHarf = (s) => (/^[α-ω]/.test(s) ? s[0] : s[0].toLocaleUpperCase(YEREL)) + s.slice(1);   // faz harfleri (σ, δ) büyütülmez
  let secili = null, sabit = null, anahtarOrnek = '';   // secili: vurgulanan grup, sabit: tıklanıp tutulan
  const acikSekil = () => sekil.filter((s) => !s.f.hidden && s.tarif && !s.bos);
  function anahtarListe() {
    const l = new Map();
    for (const s of acikSekil()) for (const g of MIKRO.gruplar(s.tarif)) if (!l.has(g)) l.set(g, MIKRO.parcaTarifi(s.tarif, g));
    return [...l];
  }
  function anahtarYaz() {
    const l = anahtarListe(), html = l.map(([g, r]) => `<button type="button" data-g="${g}" aria-pressed="false"><canvas width="88" height="88" aria-hidden="true"></canvas><span><b>${buyukHarf(parcaAdi(g, r))}</b><i>${t('mk.kareYok')}</i>${tanim(g, r)}</span></button>`).join('');
    if (parca.anahtar._html === html) return;
    parca.anahtar._html = html; parca.anahtar.innerHTML = html; anahtarOrnek = '';
    if (secili && !l.some(([g]) => g === secili)) { secili = sabit = null; }
    dugmeYaz();
  }
  function anahtarCiz() {
    const l = anahtarListe(), k = JSON.stringify(l); if (k === anahtarOrnek) return;
    anahtarOrnek = k;
    // her örnek ayrı adımda: arayüz takılmasın
    l.forEach(([g, r], i) => setTimeout(() => {
      const b = parca.anahtar.querySelector(`[data-g="${g}"]`); if (!b || anahtarOrnek !== k) return;
      b.firstChild.style.visibility = MIKRO.ornek(b.firstChild, r, g, 1) ? '' : 'hidden';
    }, i * 15));
  }
  const dugmeYaz = () => parca.anahtar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.g === sabit));
  function vurgu(g) { if (g === secili) return; secili = g; acikSekil().forEach((s) => { MIKRO.vurgula(s.cv, g); oklariCiz(s); }); }
  parca.anahtar.addEventListener('pointerover', (e) => { const b = e.target.closest('[data-g]'); if (b && e.pointerType === 'mouse') vurgu(b.dataset.g); });
  parca.anahtar.addEventListener('pointerleave', () => vurgu(sabit));
  parca.anahtar.addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (!b) return; sabit = sabit === b.dataset.g ? null : b.dataset.g; vurgu(sabit); dugmeYaz(); });

  /* ---------- oklar: büyük resimde her yapıdan birini gösterir, adı resmin üst ya da alt kenarındadır ---------- */
  const yakinlik = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + u * dx - p[0], a[1] + u * dy - p[1]); };
  /** Bir kenardaki adları hedeflerinin hizasına, üst üste binmeyecek şekilde dizer; sığmazsa null */
  function sirala(l, W) {
    const ara = 6; if (l.reduce((t, h) => t + h.w + ara, -ara) > W) return null;
    l.sort((a, b) => a.n[0] - b.n[0]);
    const x = l.map((h) => Math.max(h.w / 2, Math.min(W - h.w / 2, h.n[0])));
    for (let i = 1; i < l.length; i++) x[i] = Math.max(x[i], x[i - 1] + (l[i - 1].w + l[i].w) / 2 + ara);
    for (let i = l.length - 1; i >= 0; i--) x[i] = Math.min(x[i], i === l.length - 1 ? W - l[i].w / 2 : x[i + 1] - (l[i + 1].w + l[i].w) / 2 - ara);
    return x;
  }
  /** Her adın üstte mi altta mı duracağı: çizgiler kısa olsun, başka hedefin üstünden geçmesin; eski kenar kayırılır */
  function yerlestir(L, W, ustY, altY) {
    let en = Infinity, sonuc = null;
    for (let m = 0; m < 1 << L.length; m++) {
      const ust = L.filter((_, i) => m >> i & 1), alt = L.filter((_, i) => !(m >> i & 1)), a = sirala(ust, W), b = sirala(alt, W); if (!a || !b) continue;
      const yer = [...ust.map((h, i) => [h, a[i], ustY, 'ust']), ...alt.map((h, i) => [h, b[i], altY, 'alt'])]; let c = 0;
      for (const [h, x, y, k] of yer) {
        c += Math.abs(h.n[1] - y) + 1.5 * Math.abs(h.n[0] - x) + (h.kenar && h.kenar !== k ? 60 : 0);
        for (const o of L) if (o !== h && yakinlik(o.n, [x, y], h.n) < 14) c += 150;
      }
      if (c < en) { en = c; sonuc = yer; }
    }
    return sonuc || yerlestir(L.slice(0, -1), W, ustY, altY);   // hepsi sığmıyorsa en bol olan yapının adı düşer
  }
  function oklariCiz(s) {
    const acik = st.mikro.buyuk && st.mikro.oklar && s.tarif && !s.bos;
    s.f.classList.toggle('oklu', !!acik);
    if (!acik) { s.hedef = []; return; }
    const W = s.cv.clientWidth, serit = s.cv.parentElement.offsetTop, H = W + 2 * serit;
    // başka yapı ya da başka bölge seçildiyse eski yerler anlamsızdır
    const k = JSON.stringify([s.tarif.tur, st.mikro.tohum]); if (s.hedefK !== k) { s.hedefK = k; s.hedef = []; }
    s.hedef = MIKRO.hedefler(s.cv, s.hedef, W).filter((h) => h.p !== 'film' || MIKRO.parcaTarifi(s.tarif, h.p).kalinti > 0.02);   // daha azı resimde seçilemez
    const L = s.hedef.filter((h) => !secili || MIKRO.GRUP[secili].includes(h.p)).slice(0, 7);
    for (const h of L) {
      let e = s.etiket.get(h.p); const ad = buyukHarf(parcaAdi(h.p, s.tarif));
      if (!e) { e = document.createElement('div'); s.adlar.append(e); s.etiket.set(h.p, e); }
      if (e.textContent !== ad || !e._w) { e.textContent = ad; e._w = e.offsetWidth; }
      h.n = [h.fx * W, serit + h.fy * W]; h.w = e._w; h.kenar = e._kenar;
    }
    s.ok.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const kalan = okCiz(s, L, W, serit);
    for (const [p, e] of s.etiket) if (!kalan.has(p)) { e.remove(); s.etiket.delete(p); }
    if (!secili) kareYaz();
  }
  /** Okları ve adları yerine koyar; adı konan parçaları döndürür. Yüzey sertleştirme ekranı da kullanır (MIKRO.okCiz) */
  function okCiz(s, L, W, serit) {
    let cizgiler = ''; const kalan = new Set();
    for (const [h, x, y, kenar] of yerlestir(L, W, serit - 5, serit + W + 5)) {
      const [hx, hy] = h.n, d = Math.hypot(hx - x, hy - y) || 1, ux = (hx - x) / d, uy = (hy - y) / d;
      // tanecik halka içine alınır, geniş alana okun ucu değer
      const rp = h.r * W, halka = rp < 16 && /^(karbur|cokelti|k[A-Z].*)$/.test(h.p), R = halka ? Math.max(8, rp + 5) : 0, tx = hx - ux * R, ty = hy - uy * R;
      const uc = `M${tx},${ty}L${tx - ux * 10 - uy * 4.5},${ty - uy * 10 + ux * 4.5}L${tx - ux * 10 + uy * 4.5},${ty - uy * 10 - ux * 4.5}Z`, gov = d > R + 10 ? `M${x},${y}L${tx - ux * 8},${ty - uy * 8}` : '';
      const cember = (c) => (halka ? `<circle class="${c}" cx="${hx}" cy="${hy}" r="${R}"/>` : '');
      cizgiler += `<path class="dis" d="${gov}"/>${cember('dis')}<path class="dis uc" d="${uc}"/><path class="ic" d="${gov}"/>${cember('ic')}<path class="ic uc" d="${uc}"/>`;
      const e = s.etiket.get(h.p); e._kenar = kenar; kalan.add(h.p);
      e.className = kenar; e.style.left = x + 'px'; e.style.top = y + 'px';
    }
    s.ok.innerHTML = cizgiler;
    return kalan;
  }
  MIKRO.okCiz = okCiz;
  /** Listede, şu an resimde seçilemeyen yapıları belirt (çok küçük ya da kadraj dışında) */
  function kareYaz() {
    const var_ = new Set(acikSekil().flatMap((s) => s.hedef.map((h) => Object.keys(MIKRO.GRUP).find((g) => MIKRO.GRUP[g].includes(h.p)))));
    parca.anahtar.querySelectorAll('[data-g]').forEach((b) => b.classList.toggle('yok', st.mikro.buyuk && st.mikro.oklar && !var_.has(b.dataset.g)));
  }

  /* ---------- üzerine gelince (telefonda dokununca) ne olduğunu yaz ---------- */
  function neGoster(s, e) {
    const k = s.cv.getBoundingClientRect(), x = e.clientX - k.left, y = e.clientY - k.top;
    const l = s.tarif && x >= 0 && y >= 0 && x < k.width && y < k.height ? MIKRO.neVar(s.cv, x / k.width, y / k.height, 4 / k.width) : null;
    s.ne.hidden = !l; if (!l) return;
    const html = l.length > 1 ? `<b>${buyukHarf(l.map((g) => parcaAdi(g, s.tarif)).join(' + '))}</b>${t('mk.icice')}` : `<b>${buyukHarf(parcaAdi(l[0], s.tarif))}</b>${tanim(l[0], s.tarif)}`;
    if (s.ne._html !== html) { s.ne._html = html; s.ne.innerHTML = html; }
    const w = s.ne.offsetWidth, h = s.ne.offsetHeight;
    s.ne.style.left = Math.max(2, Math.min(k.width - w - 2, x + 14)) + 'px';
    s.ne.style.top = (y + 18 + h > k.height ? Math.max(2, y - h - 12) : y + 18) + 'px';
  }

  /* ---------- kart güncelleme ---------- */
  /** "Hesaplar ve formüller": yalnız açıkken yazılır */
  /** sayı ile birimi ayrı satıra düşmesin */
  const bitisik = (s) => (s || '').replace(/(\d) (°C|mm|µm)/g, '$1\u00a0$2');
  function hesapYaz(s, p) {
    if (!s.mh.open || !s.r || s.bos) return;
    const son = hesapMetni(s.r, p);
    if (s.mhSon !== son) { s.mhSon = son; s.mhIc.innerHTML = bitisik(son); }
  }
  function hesapMetni(r, p) {
    return MikroHesap.yaz(r, { T: st.T, dk: sure(), C: st.C, a: taneBilesimi(), sureYaz, tohum: st.mikro.tohum, miktar: miktar({ ...r, tane: null }), on: p.on, cap: p.cap || cap(), we: p.we ?? (KAYNAK.alt ? null : INV.otektoid.G), ms: p.pas ? null : p.ms });
  }
  MIKRO.hesapMetni = hesapMetni;
  const sureYer = (dk) => 100 * Math.log(dk / SURE_AZ) / Math.log(SURE_COK / SURE_AZ);
  function sureGuncelle(p) {
    const r = p.resimler[0], std = standart(), dk = sure();
    const siviMi = !!r.denge && r.denge.length === 1 && r.denge[0][0] === 'L';   // yalnız sıvı: tane yok, bekleme ayarının anlamı yok
    parca.sure.hidden = !!r.bos || siviMi; if (parca.sure.hidden) return;
    giris.sure.value = sureYer(dk); giris.sure.setAttribute('aria-valuetext', sureYaz(dk)); parca.sureIsaret.style.left = `calc(8px + (100% - 16px) * ${sureYer(std) / 100})`;
    parca.sureY.textContent = sureYaz(dk) + (dk === std ? ' · ' + t('mk.sure.standart') : '');
    parca.sureStd.textContent = t('mk.sure.std', { s: sureYaz(std), cap: fmt(cap(), 0) }); giris.sureStd.hidden = dk === std;
    const boy = r.tane && [SURE_AZ, SURE_COK].map((dk) => MIKRO.taneHesap(r.tarif, st.T, st.C, taneBilesimi(), dk));
    parca.sureNot.className = r.tane && boy[1] > boy[0] ? 'kart-not' : '';   // yalnız ayar resmi değiştirmiyorsa sebebi ekranda durur
    parca.sureNot.textContent = t(!r.tane ? 'mk.sure.etkisiz' : boy[1] > boy[0] ? 'mk.sure.not' : st.T <= 650 && !r.denge.some((q) => q[0] === 'G') ? 'mk.sure.soguk' : 'mk.sure.tutar');
  }
  function guncelleKart(kaba = false) {
    const o = st.mikro, celik = st.celik ? st.celik.tur + (st.celik.id ?? st.celik.ad) : null;
    if (o.celik !== celik) { o.celik = celik; o.sure = null; }
    const p = planCikar();
    parca.engel.hidden = !p.engel; parca.govde.hidden = !!p.engel;
    if (p.engel) { parca.engel.textContent = t(p.engel); sekil.forEach((s) => { s.tarif = null; }); return; }
    sekil.forEach((s, i) => {
      const r = p.resimler[i];
      s.f.hidden = !r; s.bos = !!(r && r.bos); s.tarif = r ? r.tarif || r.golge || null : null; s.kat = r && r.kat; s.ne.hidden = true;
      if (!r) return;
      s.f.classList.toggle('mk-bos', s.bos); s.simge.className = 'mk-simge ' + r.simge; s.simge.hidden = r.simge !== 'sicak' && r.simge !== 'tum'; s.kesit.innerHTML = r.simge === 'yuzey' || r.simge === 'cekirdek' ? MikroHesap.kesitSvg(r.yer || !r.bas || r.bos ? r.simge : 'tum', r.sinir) : ''; s.mh.hidden = s.bos; s.acik.textContent = bitisik(r.acik); s.neden.textContent = bitisik(r.neden);
      s.cv.style.visibility = s.tarif ? '' : 'hidden'; s.cv.tabIndex = s.bos ? -1 : 0;
      if (s.bos) { s.ad.textContent = r.bas; s.alt.textContent = ''; s.cizilen = ''; s.cv.setAttribute('aria-label', r.neden); return; }
      const ad = yapiAdi(r), yer = r.bas || (r.yer ? t('mk.yer.' + r.yer) : '');
      s.ad.textContent = yer ? `${yer}: ${ad}` : buyukHarf(ad);
      // çelik ya da yapı değiştiyse duran resim artık bu yazının resmi değildir: yenisi çizilene kadar soluk durur
      s.kim = celik + '|' + ad; s.cv.classList.toggle('mk-eski', !!s.cizilenKim && s.cizilenKim !== s.kim);
      s.alt.textContent = miktar(r); s.r = r; hesapYaz(s, p);
      s.cv.setAttribute('aria-label', t('mk.aria', { yer: yer || t('kart.mikro'), ad }));
    });
    anahtarYaz();
    const g = genislik();
    giris.zoom.value = o.zoom;
    parca.zoomY.textContent = t('mk.genislik', { g: [...new Set(acikSekil().map((s) => genislik(s)))].map((x) => fmt(x, x < 10 ? 1 : 0)).join(' / ') }) + (g < 10 ? ' · ' + t('mk.sem') : '');
    parca.temper.hidden = !p.temper; giris.temper.value = o.temper || TEMPER_AZ; parca.temperY.textContent = o.temper ? fmtT(o.temper) : t('mk.temperYok');
    sureGuncelle(p);
    parca.kure.hidden = !p.kure; giris.kure.checked = o.kure;
    parca.oklar.hidden = !o.buyuk; giris.oklar.checked = o.oklar;
    giris.buyut.textContent = t(o.buyuk ? 'mk.kucult' : 'mk.buyut');
    const taneNot = p.resimler.some((r) => r.tane) ? ' ' + t(/(^|,)(A|D|terC)/.test(p.resimler.filter((r) => r.tane).map((r) => r.denge.map((q) => q[0])).join()) ? 'mk.not.taneFerrit' : KAYNAK.alt && (st.alas.Cr || 0) > 3 ? 'mk.not.tanePas' : 'mk.not.tane') : '';
    parca.not.textContent = p.dengeli ? t('mk.not.denge') + taneNot : (p.nokta ? t(KAYNAK.alt ? 'mk.not.nokta' : 'mk.not.noktaFeC') + (p.uyari || p.pas ? '' : ' ' + t('mk.not.sonra')) + ' ' : '') + t('mk.not') + (st.detay && sementasyonCeligi() ? ' ' + t('mk.not.semente') : '') + (p.pas ? ' ' + t(p.pas.sinif === 'duplex_stainless' ? 'mk.not.dubleks' : 'mk.not.pas', { T: fmt(p.ana.tarif.T, 0) })
      + (p.ana.tarif.dokum && p.ana.tarif.matris === 'ostenit' ? ' ' + t('mk.not.dokum') : '')
      + (p.ana.tarif.sigma > 0.005 ? ' ' + t('mk.not.sigma', { o: fmtP(p.ana.tarif.sigma) }) : '') : '') + taneNot;
    planla(kaba, kaba ? 0 : 60);
  }
  function buyut(acik) {
    if (st.mikro.buyuk === acik && kutu.classList.contains('buyuk-mod') === acik) return;
    st.mikro.buyuk = acik; kutu.classList.toggle('buyuk-mod', acik);
    sekil.forEach((s) => { s.f.classList.toggle('oklu', acik && st.mikro.oklar && !s.bos); s.cizilen = ''; }); kareYaz();
    guncelleKart();
  }
  giris.zoom.oninput = () => { st.mikro.zoom = +giris.zoom.value; guncelleKart(true); };
  giris.temper.oninput = () => { const T = +giris.temper.value; st.mikro.temper = T > TEMPER_AZ ? T : 0; guncelleKart(true); };
  giris.sure.oninput = () => {
    const y = +giris.sure.value, dk = SURE_AZ * Math.pow(SURE_COK / SURE_AZ, y / 100);
    st.mikro.sure = Math.abs(y - sureYer(standart())) < 1.5 ? null : dk < 60 ? 5 * Math.round(dk / 5) : 15 * Math.round(dk / 15);   // işaretin yanında standarda oturur
    if (st.mikro.sure === standart()) st.mikro.sure = null;
    guncelleKart(true);
  };
  giris.sureStd.onclick = () => { st.mikro.sure = null; guncelleKart(); };
  giris.kure.onchange = () => { st.mikro.kure = giris.kure.checked; guncelleKart(); };
  giris.oklar.onchange = () => { st.mikro.oklar = giris.oklar.checked; acikSekil().forEach(oklariCiz); kareYaz(); };
  giris.yeni.onclick = () => { st.mikro.tohum++; guncelleKart(); };
  sekil.forEach((s) => { s.mh.ontoggle = () => hesapYaz(s, planCikar()); });
  giris.buyut.onclick = () => buyut(!st.mikro.buyuk);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && st.mikro.buyuk && !bilgiPencere.open) buyut(false); });
  kutu.addEventListener('click', (e) => { if (e.target.closest('[data-katla]')) setTimeout(planla, 0); });
  window.addEventListener('resize', () => planla(false, 200));

  /* ---------- resmi gezdirme ---------- */
  for (const s of sekil) {
    let son = null, bas = null;
    const kaydir = (dx, dy, kaba) => { const o = genislik(s) / s.cv.clientWidth; s.mx -= dx * o; s.my -= dy * o; planla(kaba); };
    s.cv.onpointerdown = (e) => { if (e.button) return; bas = son = [e.clientX, e.clientY]; s.ne.hidden = true; s.cv.setPointerCapture(e.pointerId); };
    s.cv.onpointermove = (e) => { if (!son) { if (e.pointerType === 'mouse') neGoster(s, e); return; } kaydir(e.clientX - son[0], e.clientY - son[1], true); son = [e.clientX, e.clientY]; };
    s.cv.onpointerup = (e) => { const tik = bas && Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) < 6; if (son) { son = null; planla(); } if (tik) neGoster(s, e); };
    s.cv.onpointercancel = () => { if (son) { son = null; planla(); } };
    s.cv.onpointerleave = (e) => { if (e.pointerType === 'mouse') s.ne.hidden = true; };
    s.cv.onkeydown = (e) => {
      const y = { ArrowLeft: [30, 0], ArrowRight: [-30, 0], ArrowUp: [0, 30], ArrowDown: [0, -30] }[e.key];
      if (y) { e.preventDefault(); kaydir(y[0], y[1], false); }
    };
  }

  KANCA.panel.push(() => guncelleKart());
  guncelleKart();
  /** Denetim için: seçili durumun planı */
  MIKRO.plan = planCikar;
})();
