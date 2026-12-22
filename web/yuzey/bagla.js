'use strict';
/* "Yüzey sertleştirme" sekmesini uygulamaya bağlar: üst çubuktaki düğme, seçili çelik, dil değişince ayarların korunması.
   Ekran (ekran.js) sayfayı tanımaz; bu dosya app.js, detay.js, kesit.js ve arayuz.js'ten sonra yüklenir.
   Yüzey sekmesi açıkken ısıl işlem modu arkada açık kalır (st.detay): çelik seçimi ve kesit yükleme aynı koddan yürür. */
const YUZEY = (() => {
  let acik = false, ekran = null, sonAnahtar = null;
  const kayit = st.yuzeyKayit || {};

  /** Seçili çelik ya da elle girilen bileşim. Hiçbiri yoksa null */
  function seciliCelik() {
    const alasimli = ELEMENTLER.some((e) => st.alas[e.s] > 0), c = st.celik;
    if (!c && !alasimli) return null;
    const alas = Object.fromEntries(ELEMENTLER.filter((e) => st.alas[e.s] > 0).map((e) => [e.s, st.alas[e.s]]));
    // sunucu çeliğinde programın kullanmadığı elementler (B, Al, Ti...) de geçer: hesap onları saymadığını söyleyebilsin
    if (c && c.tur === 'api' && API_CELIK && API_CELIK.id === c.id) for (const x of API_CELIK.composition) if (x.nominal > 0 && !['C', 'P', 'S', 'Fe'].includes(x.element)) alas[x.element] = x.nominal;
    const kendi = alasAnahtari(), C = +((c && c.C) ?? st.C).toFixed(3);
    return { ad: c ? c.ad : `${t('girilen.bilesim')} · ${fmtC(C)} C`, bilesim: { C, ...alas },
      anahtar: kesitVar(kendi) ? kendi : c && c.tur === 'api' && c.kesit ? 'api:' + c.aile : alasimli ? null : 'ikili' };
  }
  function esitle() {
    if (!acik) return;
    const c = seciliCelik(), k = JSON.stringify(c);
    if (k === sonAnahtar) return;
    sonAnahtar = k;
    if (!c) { ekran.celik(null); return; }
    const ver = (veri) => { if (sonAnahtar === k) ekran.celik({ ad: c.ad, bilesim: c.bilesim, veri }); };
    if (!c.anahtar) ver(null);
    else if (c.anahtar === 'ikili') ver({ rows: ROWS });
    else kesitYukle(c.anahtar).then(ver, () => { bildir(t('ys.kesitHata'), 'hata', 8000); ver(null); });
  }
  function ayarla(a) {
    if (a === acik) return;
    acik = a;
    if (a) detayAyarla(true);
    for (const [id, s] of [['modYuzey', a], ['detayBtn', !a && st.detay], ['modFaz', !st.detay]]) {
      $(id).classList.toggle('aktif', s);
      $(id).setAttribute('aria-pressed', s);
    }
    document.body.classList.toggle('yuzey-acik', a);
    $('yuzeyAlan').hidden = !a;
    if (a) $('modYuzey').scrollIntoView({ block: 'nearest', inline: 'nearest' });   // dar telefonda sekmeler yana kayar
    if (!a) return;   // diyagram yeniden görününce app.js kendisi çizer
    if (!ekran) ekran = YuzeyEkrani.kur($('yuzeyEkran'), { ayar: kayit.ayar, oner: (ad) => secimUygula('l:' + encodeURIComponent(ad)) });
    esitle();
  }
  $('modYuzey').addEventListener('click', () => ayarla(true));
  for (const id of ['modFaz', 'detayBtn']) $(id).addEventListener('click', () => ayarla(false));
  KANCA.panel.push(esitle);
  if (kayit.acik) ayarla(true);
  return { ayarla, durum: () => ({ acik, ayar: ekran ? ekran.ayar() : kayit.ayar }) };
})();
