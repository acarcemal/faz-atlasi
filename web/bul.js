'use strict';
/* Sayfada bul (Ctrl F): açık sekmedeki yazılarda arar, bulduğu satırları listeler ve basınca oraya gidip fosforlu işaretler.
   Çelik ve komut araması üst çubukta (Ctrl K, detay.js); burada yalnız ekrandaki içerik aranır. Sayfanın yazısına dokunulmaz:
   işaretler CSS Highlight ile, seçili satırın çerçevesi ayrı bir kutuyla çizilir. */
sozlukEkle({
  'bul.ad': ['Bul', 'Find'], 'bul.baslik': ['Sayfada bul', 'Find on page'], 'bul.ipucu': ['Sayfada bul (Ctrl F)', 'Find on page (Ctrl F)'],
  'bul.ph': ['Bu sayfada ara (ör. sertlik, 550, perlit)', 'Search this page (e.g. hardness, 550, pearlite)'],
  'bul.once': ['Önceki', 'Previous'], 'bul.sonra': ['Sonraki', 'Next'], 'bul.liste': ['Sonuç listesini aç / kapat', 'Show / hide the results'], 'bul.kapat': ['Aramayı kapat', 'Close search'],
  'bul.hazir': ['Bu sayfada en çok arananlar', 'Common topics on this page'],
  'bul.acikla': ['Birine bas ya da yaz. Sayı, kaç satırda geçtiğidir. Enter sonrakine geçer.', 'Press one or type. The number is how many lines it is on. Enter moves to the next.'],
  'bul.yok': ['“{q}” bu sayfada geçmiyor.', '“{q}” is not on this page.'], 'bul.baska': ['Başka sekmede ara:', 'Search another tab:'],
  'bul.diyagram': ['Faz diyagramı (çizim)', 'Phase diagram (drawing)'], 'bul.ust': ['Üst bölüm', 'Top'], 'bul.kapali': ['kapalı, basınca açılır', 'closed, opens when pressed'],
  'bul.k.sertlik': ['Sertlik', 'Hardness'], 'bul.k.sicaklik': ['Sıcaklık', 'Temperature'], 'bul.k.faz': ['Fazlar', 'Phases'], 'bul.k.derinlik': ['Derinlik', 'Depth'],
  'bul.k.karbon': ['Karbon', 'Carbon'], 'bul.k.soguma': ['Soğuma, su verme', 'Cooling, quenching'], 'bul.k.menevis': ['Meneviş', 'Tempering'], 'bul.k.tavlama': ['Tavlama', 'Annealing'],
  'bul.k.tane': ['Tane', 'Grain'], 'bul.k.kristal': ['Kristal yapı', 'Crystal structure'], 'bul.k.uyari': ['Uyarılar', 'Warnings'],
});
const BUL = (() => {
  /* Hazır kelimeler: `ara` sadeleştirilmiş (küçük harf, Türkçe harfsiz) metinde, iki dilde birden aranır; `ad` elle yazılınca da aynı grubu açar */
  const KELIME = [
    { k: 'sertlik', ara: /sertli[kg]\w*|hardness\w*|\bh(?:v|rc|rb|b)\b/g, ad: ['sertlik', 'sertlikler', 'hardness'] },
    { k: 'sicaklik', ara: /sicakli[kg]\w*|temperatures?|°\s?c\b|\b(?:ms|mf|a[ce]?[13]|acm)\b/g, ad: ['sicaklik', 'sicakliklar', 'temperature', 'temperatures'] },
    { k: 'faz', ara: /\bfaz\w*|\bphases?\b|ferrit\w*|ostenit\w*|austenit\w*|marten[zs]it\w*|beynit\w*|bainit\w*|p(?:er|ear)lit\w*|[sc]ementit\w*|karbur(?!le)\w*|carbides?|ledeburit\w*|\bm(?:23c6|7c3|6c)\b|\bfe3c\b|[αγδ]/g, ad: ['faz', 'fazlar', 'phase', 'phases'] },
    { k: 'derinlik', ara: /derinli[kg]\w*|derinde|\bdepth\w*|\bdeep\b/g, ad: ['derinlik', 'depth'] },
    { k: 'karbon', ara: /karbon\w*|\bcarbon\b/g, ad: ['karbon', 'carbon'] },
    { k: 'soguma', ara: /sogu(?!k)\w*|su verme\w*|cool\w*|quench\w*/g, ad: ['soguma', 'su verme', 'cooling', 'quenching'] },
    { k: 'menevis', ara: /menevis\w*|temper(?!atur)\w*/g, ad: ['menevis', 'temper', 'temperleme', 'tempering'] },
    { k: 'tavlama', ara: /tavla\w*|normali[zs]\w*|kuresel\w*|gerilim gider\w*|anneal\w*|spheroidi\w*|stress reli\w*/g, ad: ['tavlama', 'annealing'] },
    { k: 'tane', ara: /\btane\w*|\bgrains?\b/g, ad: ['tane', 'grain'] },
    { k: 'kristal', ara: /kristal\w*|crystal\w*|\bkubik\b|\bcubic\b|\bkafes\w*|\blattice\b|\b(?:ymk|hmk|hmt|fcc|bcc|bct)\b/g, ad: ['kristal', 'kristal yapi', 'crystal', 'crystal structure'] },
    { k: 'uyari', sec: '.uyari, .ys-uyari', ad: ['uyari', 'uyarilar', 'warning', 'warnings'] },
  ];
  const SATIR = 'tr, dl > div, .faz-satir, .ys-grafik-bas, .kart-bas, .ys-ad, label, legend, p, li, summary, figcaption, .chip, .uyari, .ys-uyari, .ys-bilgi, .ys-soluk, .soluk, .buyuk, text';
  const ATLA = 'script, style, noscript, select, input, textarea, defs, title, .aletler, .serit, .mk-ne, .bilgi-btn, .katla-btn, [hidden]';
  /** Uzunluğu değiştirmeden sadeleştirir: bulunan yer özgün yazıda aynı sıradadır */
  const HARF = { ı: 'i', İ: 'i', ş: 's', ğ: 'g', ü: 'u', ö: 'o', ç: 'c', Ş: 's', Ğ: 'g', Ü: 'u', Ö: 'o', Ç: 'c', '–': '-', '−': '-', ',': '.', '\u00a0': ' ', '\u202f': ' ', '\n': ' ', '\t': ' ' };
  const sadele = (s) => s.replace(/[^]/g, (c) => { const a = HARF[c] || (c >= '₀' && c <= '₉' ? String.fromCharCode(c.charCodeAt(0) - 0x2050) : c.toLowerCase()); return a.length === 1 ? a : c; });
  const DESTEK = typeof Highlight === 'function' && window.CSS && CSS.highlights;
  const yuzeyde = () => !$('yuzeyAlan').hidden;
  const sekme = () => (yuzeyde() ? 'yuzey' : st.detay ? 'isil' : 'faz');

  /* ---------- panel ---------- */
  const dugme = document.createElement('button');
  dugme.className = 'ust-btn bul-ac'; dugme.type = 'button'; dugme.title = t('bul.ipucu'); dugme.setAttribute('aria-label', t('bul.ipucu')); dugme.setAttribute('aria-expanded', 'false');
  dugme.innerHTML = `${ikon('ara')}<b>${t('bul.ad')}</b>`;
  document.querySelector('.appbar-sag').prepend(dugme);
  const kutu = document.createElement('aside');
  kutu.className = 'bul'; kutu.hidden = true; kutu.setAttribute('role', 'search'); kutu.setAttribute('aria-label', t('bul.baslik'));
  const kucuk = (a, ic) => `<button type="button" data-b="${a}" title="${t('bul.' + a)}" aria-label="${t('bul.' + a)}">${ic}</button>`;
  kutu.innerHTML = `<div class="bul-ust"><input type="search" autocomplete="off" spellcheck="false" placeholder="${t('bul.ph')}" aria-label="${t('bul.baslik')}"><span class="bul-say" role="status"></span>${kucuk('once', '↑')}${kucuk('sonra', '↓')}${kucuk('liste', '☰')}${kucuk('kapat', '×')}</div><div class="bul-govde"><div class="bul-kelime"></div><div class="bul-sonuc"></div></div>`;
  const cerceve = document.createElement('div'); cerceve.className = 'bul-isaret'; cerceve.hidden = true;
  document.body.append(kutu, cerceve);
  const giris = kutu.querySelector('input'), sayac = kutu.querySelector('.bul-say'), kelimeler = kutu.querySelector('.bul-kelime'), liste = kutu.querySelector('.bul-sonuc');
  let satirlar = [], sonuc = [], etkin = -1, grup = null, sonSekme = '', bekle = 0;

  /* ---------- sayfayı okuma ---------- */
  /** Kapalı kart, kapalı ayrıntı ya da telefonda büyük kartın örttüğü panel: gizli ama açılabilir */
  const acilir = (e) => e.closest('.kart.panel-kapali, .kart.kapali, details:not([open])') || (DAR.matches && document.body.classList.contains('yanli') && e.closest('#panel'));
  function oku() {
    const kokler = yuzeyde() ? [$('yuzeyEkran')] : [document.querySelector('.calisma')], m = new Map();
    let bolum = '';
    for (const kok of kokler) {
      const g = document.createTreeWalker(kok, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeType === 1 ? (n.matches(ATLA) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP) : n.data.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP) });
      for (let n; (n = g.nextNode());) {
        const e = n.parentElement, kart = e.closest('.kart');
        if (yuzeyde()) { const b = e.closest('h3, .ys-grafik-bas b'); if (b) bolum = b.textContent.trim(); }
        let s = e.closest(SATIR) || e;
        // büyük sayı ile onu anlatan satır birlikte okunur
        const ana = e.closest('.ana') || (s.matches('.ys-soluk') && s.nextElementSibling && s.nextElementSibling.matches('.ana') ? s.nextElementSibling : e.closest('.ana-alt') && e.closest('.ana-alt').previousElementSibling);
        if (ana && ana.matches('.ana')) s = ana;
        let k = m.get(s);
        if (!k) {
          if (!s.checkVisibility() && !acilir(s)) continue;
          const bas = kart && kart.querySelector('.kart-bas h3'), tablo = yuzeyde() && e.closest('details') && e.closest('details').querySelector('summary');
          m.set(s, k = { e: s, kart, bolum: tablo ? tablo.textContent.trim() : bas ? bas.textContent.trim() : yuzeyde() ? bolum || t('bul.ust') : e.closest('.diyagram-kart, svg') ? t('bul.diyagram') : t('bul.ust'), parca: [], metin: '' });
        }
        const onceki = k.parca[k.parca.length - 1];
        if (onceki && (onceki.n.parentElement !== e || onceki.n.nextSibling !== n) && !/\s$/.test(k.metin) && getComputedStyle(e).display !== 'inline') k.metin += ' ';
        k.parca.push({ n, bas: k.metin.length }); k.metin += n.data;
      }
    }
    satirlar = [...m.values()];
    for (const s of satirlar) s.sade = sadele(s.metin);
  }
  function eslesme(s, d) {
    if (d.sec) return s.e.closest(d.sec) ? [[0, s.metin.length]] : [];
    const l = []; d.ara.lastIndex = 0;
    for (let m; (m = d.ara.exec(s.sade));) { l.push([m.index, m.index + m[0].length]); if (!m[0]) d.ara.lastIndex++; }
    return l;
  }
  const kacis = (q) => q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  /** Yazılana karşılık gelen arama: hazır kelimenin adıysa bütün grubu, değilse yazının kendisi */
  function desen() {
    const q = sadele(giris.value).trim();
    if (!q) return null;
    return KELIME.find((k) => k.ad.includes(q) || sadele(t('bul.k.' + k.k)) === q) || (q.length > 1 || /\d|[αγδ]/.test(q) ? { ara: new RegExp(kacis(q), 'g') } : null);
  }
  const DEGER = /\d.*(?:hv|hrc|mm|°|%)|%\s?\d/;
  function bul(d) {
    const gorulen = new Set(), l = [];
    for (const s of satirlar) {
      const y = eslesme(s, d); if (!y.length) continue;
      const metin = s.metin.replace(/\s+/g, ' ').trim(), k = s.bolum + '|' + metin, tekrar = gorulen.has(k) || (d.k && /^(?:hv|hrc)$/i.test(metin));   // yalnız birim yazan satır listeye girmez, işaretlenir
      gorulen.add(k);
      // aranan şeyin değerini veren kısa satır, uzun açıklamadan ve çizimdeki etiketten önce gelir
      const puan = (s.e.closest('svg') ? 0 : metin.length < 130 && DEGER.test(s.sade) ? 2 : 1) + (s.e.closest('.ys-sonuc') ? 1 : 0);
      l.push({ ...s, yer: y, k, tekrar, puan, ozet: metin });
    }
    return l;
  }
  function araliklar(s) {
    return s.yer.flatMap(([a, b]) => s.parca.map((p) => {
      const x = Math.max(a, p.bas), y = Math.min(b, p.bas + p.n.data.length); if (x >= y) return null;
      const r = new Range(); r.setStart(p.n, x - p.bas); r.setEnd(p.n, y - p.bas); return r;
    }).filter(Boolean));
  }

  /* ---------- gösterme ---------- */
  const kacir = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  function parlak(s) {   // özet: ilk eşleşmenin çevresi, bulunan yerler işaretli
    const ilk = s.yer[0][0], a = s.metin.length > 120 && ilk > 45 ? ilk - 35 : 0, b = Math.min(s.metin.length, a + 120); let o = a ? '…' : '', i = a;
    for (const [x, y] of s.yer) { if (x < i || y > b || s.yer[0][1] - ilk > 119) continue; o += kacir(s.metin.slice(i, x)) + `<mark>${kacir(s.metin.slice(x, y))}</mark>`; i = y; }
    return o + kacir(s.metin.slice(i, b)) + (b < s.metin.length ? '…' : '');
  }
  const htmlYaz = (e, h) => { if (e._h !== h) { e._h = h; e.innerHTML = h; } };
  function isaretle() {
    if (!DESTEK) return;
    const hepsi = sonuc.concat(sonuc.tekrar || []).filter((s) => s !== sonuc[etkin]);
    CSS.highlights.set('bul', new Highlight(...hepsi.flatMap(araliklar)));
    CSS.highlights.set('bul-etkin', new Highlight(...(sonuc[etkin] ? araliklar(sonuc[etkin]) : [])));
  }
  function yaz() {
    const d = desen(); grup = d && d.k;
    htmlYaz(kelimeler, `${d ? '' : `<p><b>${t('bul.hazir')}</b></p>`}<div>${KELIME.map((k) => ({ k, n: bul(k).filter((s) => !s.tekrar).length })).filter((x) => x.n || x.k.k === grup).map(({ k, n }) => `<button type="button" data-kelime="${k.k}" aria-pressed="${k.k === grup}">${t('bul.k.' + k.k)} <i>${n}</i></button>`).join('')}</div>${d ? '' : `<p class="soluk">${t('bul.acikla')}</p>`}`);
    const eski = sonuc[etkin] && sonuc[etkin].k, l = d ? bul(d) : [], bolumler = new Map();
    for (const s of l) if (!s.tekrar) { const b = bolumler.get(s.bolum) || []; b.push(s); bolumler.set(s.bolum, b); }
    const sira = [...bolumler.values()].sort((a, b) => Math.max(...b.map((s) => s.puan)) - Math.max(...a.map((s) => s.puan)));
    sonuc = sira.flat(); sonuc.tekrar = l.filter((s) => s.tekrar);
    etkin = eski ? sonuc.findIndex((s) => s.k === eski) : -1;
    let i = 0;
    const baska = ['faz', 'isil', 'yuzey'].filter((s) => s !== sekme()).map((s) => `<button type="button" data-sekme="${s}">${t(s === 'isil' ? 'mod.detay' : 'mod.' + s)}</button>`).join('');
    htmlYaz(liste, !d ? '' : (sonuc.length ? sira.map((b) => `<h4>${kacir(b[0].bolum)}${acilir(b[0].e) ? ` <span>${t('bul.kapali')}</span>` : ''}</h4>` + b.map((s) => `<button type="button" class="bul-satir" data-i="${i++}">${parlak(s)}</button>`).join('')).join('') : `<p>${t('bul.yok', { q: kacir(giris.value.trim()) })}</p>`) + `<div class="bul-baska"><span>${t('bul.baska')}</span>${baska}</div>`);
    durum(); isaretle();
  }
  function durum() {
    sayac.textContent = desen() ? (etkin >= 0 ? `${etkin + 1} / ${sonuc.length}` : String(sonuc.length)) : '';
    for (const a of ['once', 'sonra']) kutu.querySelector(`[data-b="${a}"]`).disabled = !sonuc.length;
    for (const b of liste.querySelectorAll('.bul-satir')) { const e = +b.dataset.i === etkin; if (e) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); if (e && kutu.contains(b)) { const u = b.offsetTop - liste.parentElement.offsetTop, g = liste.parentElement; if (u < g.scrollTop || u + b.offsetHeight > g.scrollTop + g.clientHeight) g.scrollTop = u - g.clientHeight / 3; } }
  }
  const tazele = () => { oku(); yaz(); };

  /** Sonuca gider: kapalıysa kartı açar, ortaya kaydırır, işaretler */
  function git(i) {
    if (!sonuc.length) return;
    i = (i + sonuc.length) % sonuc.length;
    const k = sonuc[i].k, e = sonuc[i].e, kart = sonuc[i].kart;
    if (acilir(e)) {
      if (kart) {
        const p = PANELLER.find((q) => q.kartlar.includes(kart.id));
        if (p && !kart.checkVisibility()) $('serit').querySelector(`[data-panel="${p.k}"]`).click();   // telefonda büyük kartı da küçültür
        if (kart.classList.contains('kapali')) kart.querySelector('.katla-btn').click();
      }
      for (let x = e.closest('details:not([open])'); x; x = x.closest('details:not([open])')) x.open = true;
      tazele();
      const j = sonuc.findIndex((s) => s.k === k); if (j >= 0) i = j;
    }
    etkin = i; durum(); isaretle();
    if (dar()) kutu.classList.add('toplu');
    kaydir(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
    // kartlar hâlâ çiziliyorsa satırın yeri kayar: elle kaydırılmadıysa yeniden ortala
    pesinde = Date.now() + 8000; setTimeout(ortala, 700); setTimeout(ortala, 1400);
    cerceve.classList.remove('yeni'); void cerceve.offsetWidth; cerceve.classList.add('yeni');
    izle();
  }
  let pesinde = 0;
  const ortala = () => { if (Date.now() < pesinde && sonuc[etkin] && !ekranda(sonuc[etkin].e)) kaydir('auto'); };
  for (const o of ['wheel', 'touchmove', 'pointerdown']) document.querySelector('.uygulama').addEventListener(o, () => { pesinde = 0; }, { passive: true, capture: true });
  const kaydir = (behavior) => sonuc[etkin].e.scrollIntoView({ block: 'center', inline: 'nearest', behavior });
  /** Satırın ortası, içinde kaydığı kutularda ve arama çubuğunun altında görünüyor mu */
  function ekranda(e) {
    const r = e.getBoundingClientRect(), y = (r.top + r.bottom) / 2;
    if (y < 0 || y > window.innerHeight || (dar() && y < kutu.getBoundingClientRect().bottom)) return false;
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowY)) { const q = p.getBoundingClientRect(); if (y < q.top || y > q.bottom) return false; }
    return true;
  }
  /* Çerçeve, sayfa kayarken satırın üstünde kalır; kutunun dışına çıkınca gizlenir */
  let izliyor = false;
  function izle() {
    if (izliyor) return; izliyor = true;
    const kare = () => {
      const s = !kutu.hidden && sonuc[etkin];
      if (!s || !s.e.isConnected || !s.e.checkVisibility()) { cerceve.hidden = true; if (!s) { izliyor = false; return; } requestAnimationFrame(kare); return; }
      let r = s.e.getBoundingClientRect(); const u = s.e.matches('.ana') && s.parca.map((p) => p.n.parentElement.getBoundingClientRect());
      if (u) { const l = Math.min(...u.map((q) => q.left)), ust = Math.min(...u.map((q) => q.top)); r = { left: l, top: ust, right: Math.max(...u.map((q) => q.right)), bottom: Math.max(...u.map((q) => q.bottom)) }; }
      const a = { l: r.left - 5, u: r.top - 3, s: r.right + 5, d: r.bottom + 3 };
      for (let p = s.e.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowY)) { const q = p.getBoundingClientRect(); a.l = Math.max(a.l, q.left); a.u = Math.max(a.u, q.top); a.s = Math.min(a.s, q.right); a.d = Math.min(a.d, q.bottom); }
      cerceve.hidden = a.s - a.l < 4 || a.d - a.u < 4;
      if (!cerceve.hidden) Object.assign(cerceve.style, { left: a.l + 'px', top: a.u + 'px', width: a.s - a.l + 'px', height: a.d - a.u + 'px' });
      requestAnimationFrame(kare);
    };
    requestAnimationFrame(kare);
  }
  /** En çok işe yarayan (değer içeren) ilk sonuç */
  const ilk = () => { const p = Math.max(...sonuc.map((s) => s.puan)); git(sonuc.findIndex((s) => s.puan === p)); };
  function kelimeAra(k) { giris.value = t('bul.k.' + k); etkin = -1; tazele(); if (sonuc.length) ilk(); }

  /* ---------- açma, kapama ---------- */
  const dar = () => window.innerWidth < 1000;
  function yerles() {
    const y = (yuzeyde() ? $('yuzeyAlan') : document.querySelector('.calisma')).getBoundingClientRect();
    kutu.style.setProperty('--bul-ust', Math.round(y.top) + 'px'); kutu.style.setProperty('--bul-alt', Math.round(Math.max(0, window.innerHeight - y.bottom)) + 'px');
    document.body.classList.toggle('bul-yan', !kutu.hidden && !dar());
  }
  function ac(kelime) {
    const yeni = kutu.hidden; kutu.hidden = false; kutu.classList.remove('toplu'); dugme.setAttribute('aria-expanded', 'true');
    sonSekme = sekme(); yerles();
    if (yeni) window.dispatchEvent(new Event('resize'));
    if (kelime) kelimeAra(kelime); else tazele();
    if (!kelime || !dar()) { giris.focus({ preventScroll: true }); giris.select(); }
  }
  function kapat() {
    if (kutu.hidden) return;
    kutu.hidden = true; cerceve.hidden = true; etkin = -1; dugme.setAttribute('aria-expanded', 'false');
    if (DESTEK) { CSS.highlights.delete('bul'); CSS.highlights.delete('bul-etkin'); }
    yerles(); window.dispatchEvent(new Event('resize'));
    dugme.focus({ preventScroll: true });
  }
  // sayfa değişince (çelik, sekme, sıcaklık) sonuçlar da yenilenir
  new MutationObserver(() => {
    if (kutu.hidden) return;
    clearTimeout(bekle); bekle = setTimeout(() => { if (kutu.hidden) return; if (sonSekme !== sekme()) { sonSekme = sekme(); etkin = -1; } yerles(); tazele(); ortala(); }, 250);
  }).observe(document.querySelector('.uygulama'), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class', 'open'] });
  window.addEventListener('resize', () => { if (!kutu.hidden) yerles(); });

  dugme.addEventListener('click', () => (kutu.hidden ? ac() : kapat()));
  giris.addEventListener('input', () => { etkin = -1; kutu.classList.remove('toplu'); tazele(); });
  giris.addEventListener('focus', () => kutu.classList.remove('toplu'));
  kutu.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.i) git(+d.i);
    else if (d.kelime) { if (d.kelime === grup) { giris.value = ''; etkin = -1; tazele(); } else kelimeAra(d.kelime); }
    else if (d.sekme) { if (d.sekme === 'yuzey') YUZEY.ayarla(true); else { YUZEY.ayarla(false); detayAyarla(d.sekme === 'isil'); } etkin = -1; }
    else if (d.b === 'kapat') kapat();
    else if (d.b === 'liste') kutu.classList.toggle('toplu');
    else if (etkin < 0) ilk(); else git(etkin + (d.b === 'once' ? -1 : 1));
  });
  kutu.addEventListener('keydown', (e) => {
    if (e.target !== giris || e.isComposing || !(e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp')) return;
    e.preventDefault(); if (!sonuc.length) return;
    if (etkin < 0) ilk(); else git(etkin + (e.key === 'ArrowUp' || e.shiftKey ? -1 : 1));
  });
  // yakalama aşamasında: Esc önce aramayı kapatır, büyütülmüş kart açık kalır
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape' && !kutu.hidden && !(document.activeElement && document.activeElement.closest('.celik-ara'))) { e.stopPropagation(); e.preventDefault(); kapat(); }
    // arama kutusundayken ikinci Ctrl F tarayıcının kendi aramasını açar
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'f' && document.activeElement !== giris) { e.preventDefault(); ac(); }
  }, true);
  return { ac, kapat, kelimeler: KELIME.map((k) => k.k), sonuclar: () => sonuc.map((s) => ({ bolum: s.bolum, metin: s.ozet })), etkin: () => etkin };
})();
