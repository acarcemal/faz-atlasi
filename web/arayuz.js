'use strict';
/* Program kabuğu: sağdaki panel şeridi, araç çubuğu, arama komutları ve durum çubuğu.
   Kartların içini app.js / kesit.js / detay.js / mikroyapi/kart.js yazar; burada yalnızca hangisinin görüneceği seçilir. */

/* ---------- paneller ---------- */
/* Sıra, kartların kutudaki (index.html) sırasıyla aynıdır: şeritte yukarıdan aşağı inmek sayfada da aşağı inmektir */
const PANELLER = [
  { k: 'celik', kartlar: ['kAlas'], isil: true },
  { k: 'islem', kartlar: ['kIslem'], isil: true },
  { k: 'sogu', kartlar: ['kSogu'], isil: true },
  { k: 'cct', kartlar: ['kCct'], isil: true },
  { k: 'temper', kartlar: ['kTemper'], isil: true },
  { k: 'mikro', kartlar: ['kMikro'] },
  { k: 'kristal', kartlar: ['kKafes'] },
  { k: 'nokta', kartlar: ['kBolge', 'kOran', 'kKritik', 'kYatay', 'kYapi'] },
];
const PANEL_ANAHTAR = 'fec-paneller-v3';
const DAR = window.matchMedia('(max-width: 760px)');   // telefon: aynı anda tek panel
/* Her modun açık panelleri ayrı hatırlanır; sıra açılış sırasıdır (telefonda sonuncusu görünür) */
const acikPaneller = (() => {
  const v = { isil: ['kristal', 'mikro', 'temper', 'cct', 'sogu', 'islem'], faz: ['mikro', 'kristal', 'nokta'] };
  try {
    let k = JSON.parse(localStorage.getItem(PANEL_ANAHTAR));
    if (!k && (k = JSON.parse(localStorage.getItem('fec-paneller-v2'))) && Array.isArray(k.faz)) k.faz = ['mikro', ...k.faz];   // mikroyapı faz diyagramı sekmesine de geldi
    if (!k && (k = JSON.parse(localStorage.getItem('fec-paneller-v1')))) {   // eskiden tek panel olan Soğuma dörde bölündü, kristal yeni
      for (const m in k) if (Array.isArray(k[m])) k[m] = [...(m === 'faz' ? ['mikro'] : []), 'kristal', ...k[m].flatMap((x) => (x === 'sogu' ? ['mikro', 'temper', 'cct', 'sogu'] : [x]))];
    }
    for (const m in v) if (k && Array.isArray(k[m])) v[m] = k[m].filter((x) => PANELLER.some((p) => p.k === x && (m === 'isil' || !p.isil)));
  } catch (e) { /* gizli pencere ya da bozuk kayıt */ }
  return v;
})();
const modAdi = () => (st.detay ? 'isil' : 'faz');
const modPanelleri = () => PANELLER.filter((p) => st.detay || !p.isil);
function gorunenPaneller() {
  const l = acikPaneller[modAdi()];
  return DAR.matches ? l.slice(-1) : l;
}
const panelAcikMi = (k) => gorunenPaneller().includes(k);
function panelAc(k, acik = true) {
  const m = modAdi();
  // telefonda kapatmak paneli tamamen kapatır (diyagram büyür); açmak onu en üste getirir
  acikPaneller[m] = !acik && DAR.matches ? [] : acikPaneller[m].filter((x) => x !== k).concat(acik ? [k] : []);
  try { localStorage.setItem(PANEL_ANAHTAR, JSON.stringify(acikPaneller)); } catch (e) { /* gizli pencere */ }
  panelleriYaz();
  if (acik) panelGit(k);
}
const panelKartlari = (k) => PANELLER.find((p) => p.k === k).kartlar.map($).filter((e) => !e.hidden && e.parentElement === $('panel'));
/* Şeritte sarı duran, bakılan paneldir: basınca o panel, elle kaydırınca en üstte görünen */
let bakilan = null, bakilanMod = null, gidiliyor = 0;
const ustteki = (sart) => { const p = PANELLER.find((q) => panelAcikMi(q.k) && panelKartlari(q.k).some(sart)); return p ? p.k : null; };
const gorunenPanel = () => { const ust = $('panel').scrollTop + $('panel').offsetTop + 40; return ustteki((e) => e.offsetTop + e.offsetHeight > ust); };
function bakilanYaz(k) {
  const degisti = bakilan !== k; bakilan = k;
  for (const b of $('serit').querySelectorAll('[data-panel]')) {
    b.parentElement.classList.toggle('aktif', b.dataset.panel === k);
    if (b.dataset.panel === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  }
  // telefonda şerit yana, alçak ekranda aşağı kayar: seçili düğme görünür kalsın
  const s = $('serit'), b = degisti && s.querySelector('[aria-current]');
  if (b) { const o = b.parentElement; s.scrollTo({ left: o.offsetLeft - s.offsetLeft - (s.clientWidth - o.offsetWidth) / 2, top: o.offsetTop - s.offsetTop - (s.clientHeight - o.offsetHeight) / 2 }); }
}
function panelGit(k) {
  const kartlar = panelKartlari(k), kutu = $('panel');
  bakilanYaz(k);
  if (!kartlar.length) return;
  gidiliyor = Date.now() + 700;   // kayarken aradaki paneller seçili görünmesin
  kutu.scrollTo({ top: kartlar[0].offsetTop - kutu.offsetTop, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  // panel kısaysa kutu kaymayabilir: başlığı kısa süre parlat ki nereye gidildiği belli olsun
  for (const e of kartlar) { e.classList.remove('isaretli'); void e.offsetWidth; e.classList.add('isaretli'); }
}
$('panel').addEventListener('animationend', (e) => { const k = e.target.closest('.kart'); if (k && e.animationName === 'isaret') k.classList.remove('isaretli'); });
$('panel').addEventListener('scroll', () => {
  if (Date.now() < gidiliyor) return;
  const k = gorunenPanel();
  if (k && k !== bakilan) bakilanYaz(k);
}, { passive: true });

$('serit').innerHTML = PANELLER.map((p) => `<div class="serit-oge"><button data-panel="${p.k}">${ikon(p.k)}<span>${t('panel.' + p.k)}</span></button><button class="serit-ac" data-panel-ac="${p.k}"></button></div>`).join('');
function panelleriYaz() {
  const acik = gorunenPaneller(), mod = modPanelleri();
  for (const p of PANELLER) {
    const a = acik.includes(p.k), b = $('serit').querySelector(`[data-panel="${p.k}"]`);
    // kapalı paneldeki uyarı kaybolmasın: şeritteki düğmede işaret
    const uyari = !a && p.kartlar.some((id) => !$(id).hidden && [...$(id).querySelectorAll('.uyari')].some((u) => !u.closest('[hidden]') && u.textContent.trim()));
    for (const id of p.kartlar) $(id).classList.toggle('panel-kapali', !a && !$(id).classList.contains('buyuk-mod'));
    const ad = t('panel.' + p.k), kutu = b.parentElement, dugme = b.nextElementSibling;
    kutu.hidden = !mod.includes(p);
    kutu.classList.toggle('acik', a);
    b.classList.toggle('uyarili', uyari);
    b.title = t('serit.git', { ad });
    b.setAttribute('aria-label', uyari ? t('serit.uyari', { ad }) : t('serit.git', { ad }));
    const metin = t(a ? 'serit.kapat' : 'serit.ac', { ad });
    if (dugme.title !== metin) { dugme.title = metin; dugme.setAttribute('aria-label', metin); dugme.textContent = a ? '×' : '+'; }
  }
  const modDegisti = bakilanMod !== modAdi(); bakilanMod = modAdi();
  if (modDegisti || !acik.includes(bakilan)) bakilanYaz(gorunenPanel() || ustteki(() => true));
  document.body.classList.toggle('panelsiz', !acik.length);
  document.body.classList.toggle('islem-acik', acik.includes('islem'));
}
$('serit').addEventListener('click', (e) => {
  const ac = e.target.closest('[data-panel-ac]');
  if (ac) { panelAc(ac.dataset.panelAc, !panelAcikMi(ac.dataset.panelAc)); return; }
  const b = e.target.closest('[data-panel]');
  if (!b) return;
  // telefonda büyük mikroyapı panelin de yerini kaplar: sekmeye basınca küçülür, panel görünür
  if (DAR.matches && KRISTAL_KART.acikMi()) { KRISTAL_KART.kapat(); panelAc(b.dataset.panel); return; }
  if (DAR.matches && cctBuyuk()) { cctBuyut(false); panelAc(b.dataset.panel); return; }
  if (DAR.matches && mikroBuyuk()) { mikroDugme.click(); panelAc(b.dataset.panel); return; }
  // katlanmış karta gidince kart açılır: basan içini görmek ister
  for (const { id } of PANELLER.find((p) => p.k === b.dataset.panel).kartlar.map($)) if (katli.has(id)) $(id).querySelector('.katla-btn')?.click();
  if (panelAcikMi(b.dataset.panel)) panelGit(b.dataset.panel); else panelAc(b.dataset.panel);
});
const aramaIpucu = () => { $('celikAra').placeholder = t(DAR.matches ? 'ara.kisa' : 'ara.ph'); };
aramaIpucu();
DAR.addEventListener('change', () => { aramaIpucu(); panelleriYaz(); });

// ısıl işlem tablosunda bir satırın üstüne gelince diyagramdaki bandı öne çıkar
const bantVurgula = (k) => { if ((st.bantVurgu || null) !== k) { st.bantVurgu = k; guncelle(); } };
$('kIslem').addEventListener('mouseover', (e) => {
  const tr = e.target.closest('tr'), i = tr && tr.querySelector('[data-bant]');
  bantVurgula(i && st.bant[i.dataset.bant] ? i.dataset.bant : null);
});
$('kIslem').addEventListener('mouseleave', () => bantVurgula(null));

/* ---------- büyütülen mikroyapı diyagramın yanında durur ---------- */
/* Kart (mikroyapi/kart.js) büyüyünce kendine .buyuk-mod sınıfını koyar; burada yalnızca yeri değiştirilir. */
/** Büyüyen kartın başlığındaki ok, kartı küçülten × olur; küçülünce yeniden katlama oku */
function baslikDugmesi(kart, buyuk) {
  const b = kart.querySelector('.katla-btn'); if (!b) return;
  if (buyuk) kart.classList.remove('kapali');
  const ad = t(buyuk ? 'mk.kucult' : 'katla'); b.title = ad;
  if (buyuk) { b.setAttribute('aria-label', ad); b.removeAttribute('aria-expanded'); } else { b.removeAttribute('aria-label'); b.setAttribute('aria-expanded', !katli.has(kart.id)); }
}
$('yanPencere').addEventListener('click', (e) => {
  const b = e.target.closest('[data-katla]'); if (!b) return;
  if (b.dataset.katla === 'kCct') cctBuyut(false); else if (mikroBuyuk()) mikroDugme.click();
});
const mikroBuyuk = () => $('kMikro').classList.contains('buyuk-mod');
const mikroDugme = $('kMikro').querySelector('[data-a="buyut"]');
function mikroYerlestir() {
  const buyuk = mikroBuyuk(), kart = $('kMikro');
  if (buyuk === (kart.parentElement === $('yanPencere'))) return;
  const odak = document.activeElement === mikroDugme;
  if (buyuk) { cctBuyut(false, true); KRISTAL_KART.kapat(true); $('yanPencere').append(kart); } else $('kTemper').after(kart);
  baslikDugmesi(kart, buyuk);
  const dolu = buyuk || KRISTAL_KART.acikMi();   // aynı pencereyi kristal yapısı da kullanır
  $('yanPencere').hidden = !dolu;
  document.body.classList.toggle('yanli', dolu);
  panelleriYaz();
  if (odak) mikroDugme.focus();
  window.dispatchEvent(new Event('resize'));   // diyagram ve mikroyapı yeni genişliğe göre çizilsin
}
/* CCT kartı da aynı pencerede büyür */
const cctBuyuk = () => $('kCct').classList.contains('buyuk-mod');
/** yerBirak: pencereyi hemen başka bir kart alacak, kapatma */
function cctBuyut(acik, yerBirak) {
  const kart = $('kCct');
  if (acik === cctBuyuk()) return;
  if (acik) { if (mikroBuyuk()) mikroDugme.click(); mikroYerlestir(); KRISTAL_KART.kapat(true); }
  kart.classList.toggle('buyuk-mod', acik);
  if (acik) $('yanPencere').append(kart); else $('kSogu').after(kart);
  baslikDugmesi(kart, acik);
  kart.querySelector('[data-a="cctBuyut"]').textContent = t(acik ? 'mk.kucult' : 'mk.buyut');
  if (!yerBirak) { $('yanPencere').hidden = !acik; document.body.classList.toggle('yanli', acik); }
  if (acik) { $('yanPencere').scrollTop = 0; CCT_KART.ciz(); }
  panelleriYaz();
  window.dispatchEvent(new Event('resize'));
}
window.cctKucult = () => cctBuyut(false, true);
$('kCct').addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  if (b.dataset.a === 'cctBuyut') { cctBuyut(!cctBuyuk()); b.focus(); }
  if (b.dataset.a === 'cctKaydet') svgKaydet($('kCct').querySelector('.cct-cizim svg'), `cct-${st.celik ? st.celik.ad : 'alasim'}-${st.ortam}`);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && cctBuyuk() && !document.querySelector('dialog[open]')) cctBuyut(false); });
KANCA.panel.push(() => { if (!st.detay && cctBuyuk()) cctBuyut(false); });

/* ---------- diyagramı PNG olarak kaydetme ---------- */
/** Sayfadaki SVG'yi görünen renkleriyle, iki kat çözünürlükte indirir; dışarıya hiçbir şey gönderilmez */
async function svgKaydet(svg, ad) {
  if (!svg) return;
  const kutu = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, k = vb && vb.width ? vb : kutu, kopya = svg.cloneNode(true), a = [svg, ...svg.querySelectorAll('*')], b = [kopya, ...kopya.querySelectorAll('*')];
  const OZ = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linejoin', 'stroke-linecap', 'paint-order', 'opacity', 'display', 'visibility', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline', 'letter-spacing'];
  a.forEach((e, i) => { const s = getComputedStyle(e); b[i].setAttribute('style', OZ.map((o) => `${o}:${s.getPropertyValue(o)}`).join(';') + ';font-family:Bahnschrift,"Segoe UI",Arial,sans-serif'); });
  kopya.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); kopya.setAttribute('width', k.width); kopya.setAttribute('height', k.height);
  if (!kopya.getAttribute('viewBox')) kopya.setAttribute('viewBox', `0 0 ${k.width} ${k.height}`);
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(kopya)], { type: 'image/svg+xml' })), im = new Image();
  try {
    await new Promise((tamam, hata) => { im.onload = tamam; im.onerror = hata; im.src = url; });
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.round(k.width * 2); c.height = Math.round(k.height * 2);
    let z = svg; while (z && /^rgba\(.*, 0\)$|^transparent$/.test(getComputedStyle(z).backgroundColor)) z = z.parentElement;
    g.fillStyle = z ? getComputedStyle(z).backgroundColor : '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    const png = await new Promise((r) => c.toBlob(r, 'image/png')), l = document.createElement('a');
    l.href = URL.createObjectURL(png); l.download = ad.replace(/[^\p{L}\p{N}.-]+/gu, '-') + '.png'; l.click();
    setTimeout(() => URL.revokeObjectURL(l.href), 5000);
    return png.size;
  } finally { URL.revokeObjectURL(url); }
}
new MutationObserver(mikroYerlestir).observe($('kMikro'), { attributes: true, attributeFilter: ['class'] });
if (st.mikro.buyuk) $('kMikro').classList.add('buyuk-mod');   // dil değişiminden önce büyüktü

/* ---------- araç çubuğu ---------- */
/* Basınca hiçbir şey değiştirmeyecek görünüm ve yakınlaştırma düğmeleri soluk ve kapalı durur */
function gorunumDugmeleri() {
  const gecerli = gecerliGorunumler(), X = sinirX(), Y = sinirY(), v = st.view;
  for (const o of $('gorunumSec').options) if (o.value) o.disabled = !gecerli.includes(o.value);
  const en = (a) => a[1] - a[0], tam = en(X) - en(v.x) < 1e-6 && en(Y) - en(v.y) < 1e-6;
  const kapat = (ad, k) => { document.querySelector(`[data-alet="${ad}"]`).disabled = k; };
  kapat('sigdir', tam); kapat('eksi', tam);
  kapat('arti', en(v.x) <= 0.005 + 1e-9 && en(v.y) <= 10 + 1e-9);
}
const ALETLER = {
  sigdir: () => gorunumUygula('tam'),
  arti: () => yakinlastir(0.7),
  eksi: () => yakinlastir(1 / 0.7),
  kaydet: () => svgKaydet($('svg'), `${st.detay && (KAYNAK.alt || model().alasimli) && st.celik ? st.celik.ad : 'Fe-C'}-faz-diyagrami`),
};
document.querySelectorAll('[data-alet]').forEach((b) => {
  b.innerHTML = ikon(b.dataset.alet);
  if (ALETLER[b.dataset.alet]) b.addEventListener('click', ALETLER[b.dataset.alet]);
});

/* ---------- seçenek ve durum çubuğu ---------- */
const yaz = (id, metin) => { const e = $(id); if (e.textContent !== metin) e.textContent = metin; };
function belgeYaz() {
  const k = KAYNAK.alt, m = !k && st.detay && model().alasimli;
  yaz('belgeAd', k ? k.ad : m ? (st.celik ? st.celik.ad : t('girilen.bilesim')) : 'Fe–Fe₃C');
  yaz('belgeTur', t(k ? 'belge.hesap' : m ? 'belge.empirik' : 'belge.ikili'));
  // kütüphane çeliğinin karbonu standardın dışına çekildiyse ad tek başına yanıltır
  const c = (k || m) && st.celik && st.celik.tur === 'api' && API_CELIK && API_CELIK.id === st.celik.id && API_CELIK.composition.find((e) => e.element === 'C');
  const [a, b] = c ? [c.min ?? 0, c.max ?? c.nominal] : [];
  const disi = c && b != null && (st.C < a - 0.0005 || st.C > b + 0.0005);
  yaz('belgeUyari', disi ? t('belge.cDisi', { a: fmtC(a), b: fmtC(b) }) : '');
  yaz('durumKaynak', k ? t('kesit.rozet', { ad: k.ad }) : t(m ? 'durum.empirik' : 'durum.ikili'));
}
function durumYaz(h) {
  const { w, T } = h || { w: st.C, T: st.T };
  yaz('durumNokta', `${fmtC(w)} C · ${fmtT(T)}`);
  yaz('durumFaz', kisaAd(bolgeBul(KAYNAK.alt ? KAYNAK.alt.bolgeler(T) : bolgeler(T), w).p) + (ikiliNot() && ' ' + t('durum.alasimsiz')));
}
KANCA.imlec.push(durumYaz);
KANCA.panel.push(() => { panelleriYaz(); belgeYaz(); gorunumDugmeleri(); });

/* ---------- arama komutları (detay.js: ARAMA_EK) ---------- */
const isilde = (is) => () => { detayAyarla(true); is(); };
const KOMUTLAR = [
  ...PANELLER.map((p) => ({ ad: t('komut.panel', { ad: t('panel.' + p.k) }), calistir: p.isil ? isilde(() => panelAc(p.k)) : () => panelAc(p.k) })),
  { ad: t('komut.mod', { ad: t('mod.faz') }), calistir: () => detayAyarla(false) },
  { ad: t('komut.mod', { ad: t('mod.detay') }), calistir: () => detayAyarla(true) },
  { ad: t('komut.mod', { ad: t('mod.yuzey') }), calistir: () => YUZEY.ayarla(true), her: true },
  ...BANTLAR.map((b) => ({ ad: t('komut.bant', { ad: b.ad }), calistir: isilde(() => { st.bant[b.k] = !st.bant[b.k]; st.katman.bant = true; guncelle(); }) })),
  ...KATMANLAR.filter((k) => k.k !== 'emp').map((k) => ({ ad: k.ad, calistir: () => { st.katman[k.k] = !st.katman[k.k]; guncelle(); } })),
  ...Object.keys(GORUNUM).map((g) => ({ ad: t('komut.gorunum', { ad: t('gorunum.' + g) }), uygun: () => gecerliGorunumler().includes(g), calistir: () => gorunumUygula(g) })),
  { ad: t('komut.mikro'), calistir: () => { panelAc('mikro'); if (!mikroBuyuk()) mikroDugme.click(); } },
  { ad: t('bul.baslik'), calistir: () => BUL.ac(), her: true },
  ...BUL.kelimeler.map((k) => ({ ad: `${t('bul.baslik')}: ${t('bul.k.' + k)}`, calistir: () => BUL.ac(k), her: true })),
  { ad: t('komut.kaydet'), calistir: () => document.querySelector('[data-alet="kaydet"]').click() },
  { ad: t('komut.kristal'), calistir: () => KRISTAL_KART.ac() },
  { ad: t('pin.ekle.ipucu'), calistir: () => pinEkle(st.C, st.T) },
  { ad: t('ust.tema.ipucu'), calistir: () => temaBtn.click(), her: true },
  { ad: t('ust.yontem'), calistir: () => bilgiAc('yontem'), her: true },
  { ad: t('diyagram.bilgi'), calistir: () => bilgiAc('diyagram') },
];
ARAMA_EK.push((q) => (q.length < 2 ? '' : KOMUTLAR.map((k, i) => (sade(k.ad).includes(q) && (!k.uygun || k.uygun())
  ? `<div class="celik-oge komut" data-secim="c:${i}" role="option"><b>${k.ad}</b> <span class="soluk">${t('komut')}</span></div>` : '')).join('')));
// her: yüzey sertleştirme sekmesinden çıkmadan çalışan komut; ötekiler diyagrama ait
ARAMA_KOMUT = (i) => { const k = KOMUTLAR[+i]; if (!k.her) YUZEY.ayarla(false); k.calistir(); };
document.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.key.toLowerCase() !== 'k' || bilgiPencere.open) return;
  e.preventDefault();
  $('celikAra').focus();
});
