'use strict';
/* Program kabuğu: sağdaki panel şeridi, araç çubuğu, arama komutları ve durum çubuğu.
   Kartların içini app.js / kesit.js / detay.js / mikroyapi/kart.js yazar; burada yalnızca hangisinin görüneceği seçilir. */

/* ---------- paneller ---------- */
const PANELLER = [
  { k: 'islem', kartlar: ['kIslem'], isil: true },
  { k: 'sogu', kartlar: ['kSogu', 'kCct', 'kMikro'], isil: true },
  { k: 'nokta', kartlar: ['kBolge', 'kOran', 'kKritik', 'kYatay', 'kYapi'] },
  { k: 'celik', kartlar: ['kAlas'], isil: true },
];
const PANEL_ANAHTAR = 'fec-paneller-v1';
const DAR = window.matchMedia('(max-width: 760px)');   // telefon: aynı anda tek panel
/* Her modun açık panelleri ayrı hatırlanır; sıra açılış sırasıdır (telefonda sonuncusu görünür) */
const acikPaneller = (() => {
  const v = { isil: ['sogu', 'islem'], faz: ['nokta'] };
  try {
    const k = JSON.parse(localStorage.getItem(PANEL_ANAHTAR));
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
  if (acik) {
    const ilk = PANELLER.find((p) => p.k === k).kartlar.map($).find((e) => !e.hidden);
    if (ilk) $('panel').scrollTop = ilk.offsetTop - $('panel').offsetTop;
  }
}

$('serit').innerHTML = PANELLER.map((p) => `<button data-panel="${p.k}">${ikon(p.k)}<span>${t('panel.' + p.k)}</span></button>`).join('');
function panelleriYaz() {
  const acik = gorunenPaneller(), mod = modPanelleri();
  for (const p of PANELLER) {
    const a = acik.includes(p.k), b = $('serit').querySelector(`[data-panel="${p.k}"]`);
    // kapalı paneldeki uyarı kaybolmasın: şeritteki düğmede işaret
    const uyari = !a && p.kartlar.some((id) => !$(id).hidden && $(id).querySelector('.uyari'));
    for (const id of p.kartlar) $(id).classList.toggle('panel-kapali', !a && !$(id).classList.contains('buyuk-mod'));
    b.hidden = !mod.includes(p);
    b.classList.toggle('aktif', a);
    b.classList.toggle('uyarili', uyari);
    b.setAttribute('aria-pressed', a);
    b.setAttribute('aria-label', uyari ? t('serit.uyari', { ad: t('panel.' + p.k) }) : t('panel.' + p.k));
  }
  document.body.classList.toggle('panelsiz', !acik.length);
  document.body.classList.toggle('islem-acik', acik.includes('islem'));
}
$('serit').addEventListener('click', (e) => {
  const b = e.target.closest('[data-panel]');
  if (!b) return;
  // telefonda büyük mikroyapı panelin de yerini kaplar: sekmeye basınca küçülür, panel görünür
  if (DAR.matches && mikroBuyuk()) { mikroDugme.click(); panelAc(b.dataset.panel); return; }
  panelAc(b.dataset.panel, !panelAcikMi(b.dataset.panel));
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
const mikroBuyuk = () => $('kMikro').classList.contains('buyuk-mod');
const mikroDugme = $('kMikro').querySelector('[data-a="buyut"]');
function mikroYerlestir() {
  const buyuk = mikroBuyuk(), kart = $('kMikro');
  if (buyuk === (kart.parentElement === $('yanPencere'))) return;
  const odak = document.activeElement === mikroDugme;
  if (buyuk) $('yanPencere').append(kart); else $('kCct').after(kart);
  $('yanPencere').hidden = !buyuk;
  document.body.classList.toggle('yanli', buyuk);
  panelleriYaz();
  if (odak) mikroDugme.focus();
  window.dispatchEvent(new Event('resize'));   // diyagram ve mikroyapı yeni genişliğe göre çizilsin
}
new MutationObserver(mikroYerlestir).observe($('kMikro'), { attributes: true, attributeFilter: ['class'] });
if (st.mikro.buyuk && st.detay) $('kMikro').classList.add('buyuk-mod');   // dil değişiminden önce büyüktü

/* ---------- araç çubuğu ---------- */
const ALETLER = {
  sigdir: () => gorunumUygula('tam'),
  arti: () => yakinlastir(0.7),
  eksi: () => yakinlastir(1 / 0.7),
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
  yaz('durumKaynak', k ? t('kesit.rozet', { ad: k.ad }) : t(m ? 'durum.empirik' : 'durum.ikili'));
}
function durumYaz(h) {
  const { w, T } = h || { w: st.C, T: st.T };
  yaz('durumNokta', `${fmtC(w)} C · ${fmtT(T)}`);
  yaz('durumFaz', kisaAd(bolgeBul(KAYNAK.alt ? KAYNAK.alt.bolgeler(T) : bolgeler(T), w).p));
}
KANCA.imlec.push(durumYaz);
KANCA.panel.push(() => { panelleriYaz(); belgeYaz(); });

/* ---------- arama komutları (detay.js: ARAMA_EK) ---------- */
const isilde = (is) => () => { detayAyarla(true); is(); };
const KOMUTLAR = [
  ...PANELLER.map((p) => ({ ad: t('komut.panel', { ad: t('panel.' + p.k) }), calistir: p.isil ? isilde(() => panelAc(p.k)) : () => panelAc(p.k) })),
  { ad: t('komut.mod', { ad: t('mod.faz') }), calistir: () => detayAyarla(false) },
  { ad: t('komut.mod', { ad: t('mod.detay') }), calistir: () => detayAyarla(true) },
  { ad: t('komut.mod', { ad: t('mod.yuzey') }), calistir: () => YUZEY.ayarla(true), her: true },
  ...BANTLAR.map((b) => ({ ad: t('komut.bant', { ad: b.ad }), calistir: isilde(() => { st.bant[b.k] = !st.bant[b.k]; st.katman.bant = true; guncelle(); }) })),
  ...KATMANLAR.filter((k) => k.k !== 'emp').map((k) => ({ ad: k.ad, calistir: () => { st.katman[k.k] = !st.katman[k.k]; guncelle(); } })),
  ...Object.keys(GORUNUM).map((g) => ({ ad: t('komut.gorunum', { ad: t('gorunum.' + g) }), calistir: () => gorunumUygula(g) })),
  { ad: t('komut.mikro'), calistir: isilde(() => { panelAc('sogu'); if (!mikroBuyuk()) mikroDugme.click(); }) },
  { ad: t('pin.ekle.ipucu'), calistir: () => pinEkle(st.C, st.T) },
  { ad: t('ust.tema.ipucu'), calistir: () => temaBtn.click(), her: true },
  { ad: t('ust.yontem'), calistir: () => bilgiAc('yontem'), her: true },
  { ad: t('diyagram.bilgi'), calistir: () => bilgiAc('diyagram') },
];
ARAMA_EK.push((q) => (q.length < 2 ? '' : KOMUTLAR.map((k, i) => (sade(k.ad).includes(q)
  ? `<div class="celik-oge komut" data-secim="c:${i}" role="option"><b>${k.ad}</b> <span class="soluk">${t('komut')}</span></div>` : '')).join('')));
// her: yüzey sertleştirme sekmesinden çıkmadan çalışan komut; ötekiler diyagrama ait
ARAMA_KOMUT = (i) => { const k = KOMUTLAR[+i]; if (!k.her) YUZEY.ayarla(false); k.calistir(); };
document.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.key.toLowerCase() !== 'k' || bilgiPencere.open) return;
  e.preventDefault();
  $('celikAra').focus();
});
