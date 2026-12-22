'use strict';
/* Dil (Türkçe / English).
   Seçim önceliği: adres satırındaki ?lang=tr|en  >  kayıtlı seçim  >  tarayıcı dili (Türkçe değilse İngilizce).
   Bütün arayüz metinleri SOZLUK'tan gelir; t('anahtar', {parametre}) seçili dildeki metni verir.
   HTML'deki sabit metinler data-t (metin), data-t-title, data-t-aria, data-t-ph (placeholder) ile bağlanır.
   Dil değişince sayfa, o anki durum (nokta, mod, çelik, görünüm) korunarak yeniden yüklenir; böylece hiçbir yerde
   iki dil karışık kalmaz. */

const DIL = (() => {
  const url = new URLSearchParams(location.search).get('lang');
  if (url === 'tr' || url === 'en') return url;
  try { const k = localStorage.getItem('fec-dil'); if (k === 'tr' || k === 'en') return k; } catch (e) { /* gizli pencere */ }
  return (navigator.language || 'en').toLowerCase().startsWith('tr') ? 'tr' : 'en';
})();
document.documentElement.lang = DIL;
const YEREL = DIL === 'tr' ? 'tr-TR' : 'en-US';

const SOZLUK = { tr: {}, en: {} };
/** Sözlüğe toplu ekleme: { anahtar: [tr, en] } */
function sozlukEkle(nesne) {
  for (const [k, [tr, en]] of Object.entries(nesne)) { SOZLUK.tr[k] = tr; SOZLUK.en[k] = en; }
}
/** Seçili dildeki metin. {ad} biçimindeki yer tutucular parametrelerle doldurulur. */
function t(k, p = {}) {
  let s = SOZLUK[DIL][k];
  if (s == null) { s = SOZLUK.tr[k]; if (s == null) { console.warn('çeviri yok:', k); return k; } }
  return String(s).replace(/\{(\w+)\}/g, (_, n) => (p[n] != null ? p[n] : ''));
}

/* ------------------------------------------------------------------ */
/* Genel arayüz, diyagram ve ikili Fe–C paneli (app.js, index.html)    */
/* ------------------------------------------------------------------ */
sozlukEkle({
  // sayfa
  'sayfa.baslik': ['Faz Atlası · Fe–C', 'Faz Atlası · Fe–C phase diagram'],
  'marka.alt': ['Fe–C · ısıl işlem', 'Fe–C · heat treatment'],
  'mod.etiket': ['Çalışma modu', 'Mode'],
  'mod.faz': ['Faz diyagramı', 'Phase diagram'],
  'mod.detay': ['Isıl işlem & alaşım', 'Heat treatment & alloys'],
  'mod.yuzey': ['Yüzey sertleştirme', 'Surface hardening'],
  'ust.yontem': ['Yöntem ve kaynaklar', 'Methods & sources'],
  'ust.yontem.ipucu': ['Hesap yöntemi, veritabanları ve kaynaklar', 'Calculation method, databases and references'],
  'ust.tema.ipucu': ['Gece / gündüz modu', 'Dark / light mode'],
  'tema.gunduz': ['Gündüz', 'Light'],
  'tema.gece': ['Gece', 'Dark'],
  'dil.ipucu': ['Dil: Türkçe / English', 'Language: Türkçe / English'],
  'alan.C.ipucu': ['Karbon (% ağırlık)', 'Carbon (wt%)'],
  'alan.C.birim': ['% ağ.', 'wt%'],
  'alan.C.kaydirici': ['Karbon kaydırıcı', 'Carbon slider'],
  'alan.T.ipucu': ['Sıcaklık (°C)', 'Temperature (°C)'],
  'alan.T.kaydirici': ['Sıcaklık kaydırıcı', 'Temperature slider'],
  'gorunum.etiket': ['Görünüm', 'View'],
  'gorunum.tam': ['Tamamı', 'Full'],
  'gorunum.celik': ['Çelik', 'Steel'],
  'gorunum.otektoid': ['Ötektoid', 'Eutectoid'],
  'gorunum.ferrit': ['α-ferrit', 'α-ferrite'],
  'gorunum.peritektik': ['Peritektik', 'Peritectic'],
  'diyagram.bilgi': ['Diyagram nasıl okunur?', 'How to read the diagram'],
  'diyagram.aria': ['Faz diyagramı. Tıklayarak ya da ok tuşlarıyla nokta seç.', 'Phase diagram. Click or use the arrow keys to pick a point.'],
  'diyagram.kart.aria': ['Faz diyagramı', 'Phase diagram'],
  'panel.aria': ['Seçilen noktanın özellikleri', 'Properties of the selected point'],
  'yukleme.diyagram': ['Diyagram hazırlanıyor…', 'Preparing diagram…'],
  'kapat': ['Kapat', 'Close'],
  'noscript': ['Faz Atlası bir web uygulamasıdır ve çalışmak için JavaScript gerektirir. Tarayıcında JavaScript\'i açıp sayfayı yenile.',
    'Faz Atlası is a web app and needs JavaScript. Please enable JavaScript in your browser and reload the page.'],
  'hata.genel': ['Beklenmeyen bir hata oluştu. Sorun sürerse sayfayı yenile.', 'Something went wrong. If the problem persists, reload the page.'],

  // fazlar
  'faz.A': ['α-ferrit', 'α-ferrite'],
  'faz.G': ['Östenit (γ)', 'Austenite (γ)'],
  'faz.D': ['δ-ferrit', 'δ-ferrite'],
  'faz.L': ['Sıvı (L)', 'Liquid (L)'],
  'faz.C': ['Sementit (Fe₃C)', 'Cementite (Fe₃C)'],
  'lejant.cokfaz.ikili': ['İki fazlı bölge (renklerin karışımı)', 'Two-phase field (blended color)'],

  // eksenler ve değişmez noktalar
  'eksen.C': ['Karbon (% ağırlık)', 'Carbon (wt%)'],
  'eksen.T': ['Sıcaklık (°C)', 'Temperature (°C)'],
  'inv.otektoid': ['Ötektoid', 'Eutectoid'],
  'inv.otektik': ['Ötektik', 'Eutectic'],
  'inv.peritektik': ['Peritektik', 'Peritectic'],
  'inv.otektoid.k': ['ötektoid', 'eutectoid'],
  'inv.otektik.k': ['ötektik', 'eutectic'],
  'inv.peritektik.k': ['peritektik', 'peritectic'],

  // geçişler (ikili)
  'gecis.A1': ['Ötektoid: γ ⇄ α + Fe₃C', 'Eutectoid: γ ⇄ α + Fe₃C'],
  'gecis.A3': ['Ferrit tamamen östenite döner', 'Ferrite fully transforms to austenite'],
  'gecis.Acm': ['Sementit östenitte tamamen çözünür', 'Cementite fully dissolves in austenite'],
  'gecis.solvus': ['Solvüs', 'Solvus'],
  'gecis.solvus.a': ['Fe₃C, α içinde çözünür', 'Fe₃C dissolves in α'],
  'gecis.ag.bas': ['α→γ başlar', 'α→γ start'],
  'gecis.ag.bas.a': ['α + γ bölgesine girilir', 'Enters the α + γ field'],
  'gecis.gd.bas': ['γ→δ başlar', 'γ→δ start'],
  'gecis.gd.bas.a': ['δ-ferrit oluşmaya başlar', 'δ-ferrite starts to form'],
  'gecis.gd.bit': ['γ→δ biter', 'γ→δ finish'],
  'gecis.gd.bit.a': ['Tamamen δ-ferrit', 'Fully δ-ferrite'],
  'gecis.likidus': ['Likidus', 'Liquidus'],
  'gecis.likidus.a': ['Tamamen sıvı', 'Fully liquid'],
  'gecis.solidus': ['Solidus', 'Solidus'],
  'gecis.solidus.a': ['Ergime başlar', 'Melting starts'],

  // panel (ikili)
  'kart.nokta': ['Seçilen nokta', 'Selected point'],
  'bolge.1': ['Tek fazlı bölge', 'Single-phase field'],
  'bolge.2': ['İki fazlı bölge', 'Two-phase field'],
  'uyari.degismez': ['Bu sıcaklık {ad} çizgisinde ({T} °C). Tam bu sıcaklıkta üç faz bir arada bulunur: {rx}. Oranlar çizginin hemen altı/üstü için verilir.',
    'This temperature lies on the {ad} line ({T} °C). Exactly at this temperature three phases coexist: {rx}. Fractions are given for just below/above the line.'],
  'sinif.saf': ['Ticari saf demir', 'Commercially pure iron'],
  'sinif.otektoid': ['Ötektoid çelik', 'Eutectoid steel'],
  'sinif.hipo': ['Hipoötektoid çelik', 'Hypoeutectoid steel'],
  'sinif.hiper': ['Hiperötektoid çelik', 'Hypereutectoid steel'],
  'sinif.otektik': ['Ötektik beyaz dökme demir', 'Eutectic white cast iron'],
  'sinif.hipootektik': ['Hipoötektik beyaz dökme demir', 'Hypoeutectic white cast iron'],
  'sinif.hiperotektik': ['Hiperötektik beyaz dökme demir', 'Hypereutectic white cast iron'],
  'kart.oran': ['Faz oranları', 'Phase fractions'],
  'kart.oran.meta': ['ağırlıkça', 'by weight'],
  'faz.karbon': ['Fazın kendi karbonu', 'Carbon in phase'],
  'kaldirac': ['Kaldıraç kuralı', 'Lever rule'],
  'kart.kritik': ['Kritik sıcaklıklar', 'Critical temperatures'],
  'hipo.k': ['hipoötektoid', 'hypoeutectoid'],
  'hiper.k': ['hiperötektoid', 'hypereutectoid'],
  'kritik.not': ['Isıtmada aşağıdan yukarı faz değişimleri (denge değerleri).', 'Phase changes on heating, bottom to top (equilibrium values).'],
  'kart.yatay': ['İzoterm sınırları', 'Isotherm boundaries'],
  'yatay.not': ['İki fazlı bölgelerde uçlar, o sıcaklıkta iki fazın kendi karbon oranlarıdır.', 'In two-phase fields the end points are the carbon contents of the two phases at this temperature.'],
  'kart.yapi': ['Yavaş soğuma sonrası yapı', 'Microstructure after slow cooling'],
  'kart.yapi.meta': ['A1 altı', 'below A1'],
  'yapi.toplam': ['A1\'in hemen altında toplam faz: α {a}, Fe₃C {c}', 'Total phases just below A1: α {a}, Fe₃C {c}'],
  'yapi.ferrit': ['Ferrit (α)', 'Ferrite (α)'],
  'yapi.tersiyer': ['Soğumada α\'dan az miktarda tersiyer Fe₃C çökebilir.', 'A small amount of tertiary Fe₃C may precipitate from α on cooling.'],
  'yapi.proferrit': ['Proötektoid ferrit', 'Proeutectoid ferrite'],
  'yapi.perlit': ['Perlit (α + Fe₃C)', 'Pearlite (α + Fe₃C)'],
  'yapi.prosementit': ['Proötektoid (ikincil) Fe₃C', 'Proeutectoid (secondary) Fe₃C'],
  'yapi.birincilG': ['Birincil γ (→ perlit + Fe₃C)', 'Primary γ (→ pearlite + Fe₃C)'],
  'yapi.ledeburit': ['Ledeburit (→ dönüşmüş ledeburit)', 'Ledeburite (→ transformed ledeburite)'],
  'yapi.birincilC': ['Birincil Fe₃C', 'Primary Fe₃C'],
  'yapi.otektikNot': ['Oranlar ötektik sıcaklığının hemen altındaki değerlerdir.', 'Fractions are for just below the eutectic temperature.'],
});

/* ------------------------------------------------------------------ */
/* Alaşımlı çelik kesitleri (kesit.js)                                 */
/* ------------------------------------------------------------------ */
sozlukEkle({
  'faz.K7': ['M₇C₃ karbür', 'M₇C₃ carbide'],
  'faz.K23': ['M₂₃C₆ karbür', 'M₂₃C₆ carbide'],
  'faz.K6': ['M₆C karbür', 'M₆C carbide'],
  'faz.MC': ['MC karbür (VC…)', 'MC carbide (VC…)'],
  'faz.M2C': ['M₂C karbür', 'M₂C carbide'],
  'faz.SG': ['σ fazı (sigma)', 'σ phase (sigma)'],
  'faz.CHI': ['χ fazı (chi)', 'χ phase (chi)'],
  'faz.LAV': ['Laves fazı', 'Laves phase'],
  'faz.CU': ['ε-Cu (bakır çökeltisi)', 'ε-Cu (copper precipitate)'],
  'lejant.cokfaz': ['Çok fazlı bölge (renklerin karışımı)', 'Multi-phase field (blended color)'],
  'gk.Ae1': ['Östenit oluşmaya başlar', 'Austenite starts to form'],
  'gk.Ae3': ['Ferrit biter', 'Ferrite disappears'],
  'gk.Aecm': ['Son karbür çözünür', 'Last carbide dissolves'],
  'gk.Aecm.mc': ['Son karbür çözünür (MC hariç)', 'Last carbide dissolves (except MC)'],
  'gk.cozunur': ['{f} çözünür', '{f} dissolves'],
  'gk.olusur': ['{f} oluşur', '{f} forms'],
  'bolge.3': ['Üç fazlı bölge', 'Three-phase field'],
  'bolge.4': ['Dört fazlı bölge', 'Four-phase field'],
  'kesit.bolgeAciklama': ['<b>{ad}</b> kesiti ({alas} sabit)', '<b>{ad}</b> isopleth ({alas} fixed)'],
  'kart.oran.meta.hesap': ['ağırlıkça · hesap', 'by weight · calculated'],
  'kesit.oranNot': ['Alaşımlı kesitte bağlantı çizgileri bu düzlemde durmaz; kaldıraç kuralı uygulanmaz. Oranlar doğrudan termodinamik hesaptan ({izgara} ızgaradan ara değer).',
    'In an alloy isopleth the tie-lines do not lie in the plane of the section, so the lever rule does not apply. Fractions come straight from the thermodynamic calculation (interpolated on a {izgara} grid).'],
  'kart.kritik.meta.hesap': ['{C} C · hesap', '{C} C · calculated'],
  'kare.karburCoz': ['Karbür çözünür', 'Carbides dissolve'],
  'kesit.kritikNot': ['Alaşımlı çelikte A1 tek çizgi değil, Ae1 ile Ae3 (hiperötektoidde ferritin bittiği sıcaklık) arasında üç fazlı bir banttır. Denge değerleri; ısıtmada ölçülen Ac değerleri birkaç derece yüksektir.',
    'In an alloy steel A1 is not a single line but a three-phase band between Ae1 and Ae3 (in hypereutectoid steels, the temperature at which ferrite disappears). Equilibrium values; Ac temperatures measured on heating are a few degrees higher.'],
  'kart.yatay.kesit': ['İzoterm bölgeleri', 'Isotherm fields'],
  'kesit.yatayNot': ['Kesitte bölge sınırları fazların kendi karbonu değildir (ikili diyagramdan farkı bu).',
    'In an isopleth the field boundaries are not the carbon contents of the phases (this is the key difference from the binary diagram).'],
  'kart.yapi.kesit': ['A1 bandı altında denge fazları', 'Equilibrium phases below the A1 band'],
  'kesit.yapiNot': ['Yavaş soğumada ferrit + karbürler (perlit içindeki sementit ve alaşım karbürleri). Hangi karbürün oluşacağı sıcaklığa ve süreye bağlıdır.',
    'Slow cooling gives ferrite + carbides (cementite in pearlite and alloy carbides). Which carbide actually forms depends on temperature and time.'],
  'kesit.yukleniyor': ['{ad} kesiti yükleniyor…', 'Loading {ad} isopleth…'],
  'kesit.yuklenemedi': ['{ad} kesiti yüklenemedi; empirik model gösteriliyor. Sayfayı yenileyip tekrar deneyebilirsin.',
    'Could not load the {ad} isopleth; showing the empirical model instead. Reload the page to try again.'],
  'kesit.rozet': ['Gerçek hesap: {ad} kesiti · MatCalc mc_fe + pycalphad', 'Calculated: {ad} isopleth · MatCalc mc_fe + pycalphad'],
});

/* ------------------------------------------------------------------ */
/* Isıl işlem modu (detay.js)                                          */
/* ------------------------------------------------------------------ */
sozlukEkle({
  'el.Mn': ['Mangan', 'Manganese'], 'el.Si': ['Silisyum', 'Silicon'], 'el.Cr': ['Krom', 'Chromium'], 'el.Ni': ['Nikel', 'Nickel'],
  'el.Mo': ['Molibden', 'Molybdenum'], 'el.V': ['Vanadyum', 'Vanadium'], 'el.W': ['Tungsten', 'Tungsten'], 'el.Cu': ['Bakır', 'Copper'],

  'bant.tavlama': ['Tam tavlama / Sertleştirme', 'Full annealing / Hardening'],
  'bant.tavlama.a': ['Hipo: A3 + 30–50 °C · Hiper: A1 + 30–50 °C', 'Hypo: A3 + 30–50 °C · Hyper: A1 + 30–50 °C'],
  'bant.normal': ['Normalizasyon', 'Normalizing'],
  'bant.normal.a': ['Tam östenit (hipo: A3, hiper: Acm; alaşımlıda karbürler de çözünmüş) + 50–70 °C',
    'Fully austenitic (hypo: A3, hyper: Acm; in alloy steels with carbides dissolved) + 50–70 °C'],
  'bant.kuresel': ['Küreselleştirme', 'Spheroidizing'],
  'bant.kuresel.a': ['A1 − 30 °C … A1 (uzun bekleme)', 'A1 − 30 °C … A1 (long hold)'],
  'bant.gerilim': ['Gerilim giderme', 'Stress relieving'],
  'bant.gerilim.a': ['550–650 °C (A1\'in en az 20 °C altı, faz dönüşümü yok)', '550–650 °C (at least 20 °C below A1, no phase change)'],
  'bantlar.lejant': ['Bantlar ({C} C için)', 'Windows (for {C} C)'],
  'bantlar.lejant.karbonYok': ['Bantlar (karbon seçilince)', 'Windows (once a carbon is picked)'],
  // kaynakta karbonu olmayan çelik (detay.js: karbonBekleniyor)
  'karbon.bekle': ['Bu çeliğin kaynak verisinde karbon yok; ısıl işlem sıcaklıkları karbona bağlı olduğu için kendiliğinden verilemiyor. Kendi analizindeki karbonu üstteki C kutusuna gir ya da diyagramda bir nokta seç; değerler o karbon için hesaplanır.',
    'The source data gives no carbon content for this steel, and heat-treatment temperatures depend on carbon, so none can be given yet. Enter the carbon from your own analysis in the C field above or pick a point on the diagram; values are then calculated for that carbon.'],
  'karbon.bekle.sogu': ['Ms, sertlik ve sertleşebilirlik de karbona bağlı: önce karbonu seç.', 'Ms, hardness and hardenability also depend on carbon: pick a carbon first.'],
  'karbon.secilen': ['Kaynakta karbon yok: değerler senin seçtiğin {C} C için.', 'No carbon in the source: values are for the {C} C you picked.'],

  'ortam.firin': ['Fırında (tavlama)', 'Furnace cool (annealing)'],
  'ortam.hava': ['Havada (normalizasyon)', 'Air cool (normalizing)'],
  'ortam.yag': ['Yağda', 'Oil quench'],
  'ortam.su': ['Suda', 'Water quench'],

  'kart.alas': ['Çelik ve alaşım', 'Steel & alloy'],
  'kart.alas.meta': ['% ağırlık', 'wt%'],
  'ara.ph': ['Çelik ya da komut ara (ör. 4140, 1.7225, yay)', 'Search steels and commands (e.g. 4140, 1.7225, spring)'],
  'ara.aria': ['Çelik ya da komut ara', 'Search steels and commands'],
  'ara.bos': ['Eşleşen çelik yok. Elementleri aşağıya girip kendi çeliğini kaydedebilirsin.', 'No matching steel. Enter the elements below and save your own.'],
  'hesap.var': ['hesap', 'calc'],
  'hesap.var.ipucu': ['Gerçek hesap (CALPHAD kesiti) hazır', 'Calculated CALPHAD isopleth available'],
  'kayitli': ['Kayıtlı', 'Saved'],
  'kayitli.aciklama': ['senin girdiğin bileşim', 'your own composition'],
  'kayit.sil': ['Kayıtlı çeliği sil', 'Delete saved steel'],
  'kayit.ph': ['Bileşime ad ver (ör. Atölye 4140)', 'Name this composition (e.g. Shop 4140)'],
  'kayit.adYok': ['Kaydetmek için bir ad yaz.', 'Enter a name to save.'],
  'kayit.kaydedildi': ['"{ad}" kaydedildi (C {C}). Arama listesinde en üstte; bu tarayıcıda saklanır.', '"{ad}" saved (C {C}). It appears at the top of the search list and is stored in this browser.'],
  'kayit.guncellendi': ['"{ad}" güncellendi (C {C}). Arama listesinde en üstte; bu tarayıcıda saklanır.', '"{ad}" updated (C {C}). It appears at the top of the search list and is stored in this browser.'],
  'kaydet': ['Kaydet', 'Save'],
  'sifirla': ['Sıfırla', 'Reset'],
  'celik.aralik': ['Standart aralık: {aralik}. Hesapta aralığın ortası (tipik değer) kullanılır.', 'Standard range: {aralik}. Calculations use the mid-range (typical) value.'],
  'gercek.baslik': ['Gerçek hesap (CALPHAD kesiti)', 'Calculated (CALPHAD isopleth)'],
  'gercek.var': ['{ad} için hesaplanmış kesit var (MatCalc mc_fe + pycalphad).', 'A calculated isopleth is available for {ad} (MatCalc mc_fe + pycalphad).'],
  'gercek.sirada': ['{ad} için kesit henüz hesaplanmadı; şimdilik empirik model kullanılıyor.', 'No isopleth has been calculated for {ad} yet; using the empirical model for now.'],
  'gercek.yok': ['Bu bileşim için hesaplanmış kesit yok; empirik model kullanılıyor.', 'No calculated isopleth for this composition; using the empirical model.'],
  'gercek.ipucu': ['Kütüphaneden bir çelik seçince diyagram o çeliğin hesaplanmış kesitine geçer.', 'Pick a steel from the library to switch to its calculated isopleth.'],
  'girilen.bilesim': ['Girilen bileşim', 'Custom composition'],
  'bu.bilesim': ['Bu bileşim', 'This composition'],
  'gamajen.ipucu': ['gamajen (östenit yapıcı)', 'austenite stabilizer (γ-former)'],
  'alfajen.ipucu': ['alfajen (ferrit yapıcı)', 'ferrite stabilizer (α-former)'],
  'gamajen.aciklama': ['gamajen: γ alanını genişletir, A1\'i düşürür', 'γ-former: expands the γ field, lowers A1'],
  'alfajen.aciklama': ['alfajen: α alanını genişletir, A1\'i yükseltir', 'α-former: expands the α field, raises A1'],

  'katmanlar': ['Katmanlar', 'Layers'],
  'katman.faz': ['Faz renkleri', 'Phase colors'],
  'katman.bant': ['Isıl işlem bantları', 'Heat-treatment windows'],
  'katman.emp': ['Empirik çizgiler (A1′, A3′, Acm′)', 'Empirical lines (A1′, A3′, Acm′)'],
  'katman.izgara': ['Izgara', 'Grid'],
  'katman.etiket': ['Bölge adları', 'Field labels'],
  'katman.empNot': ['Empirik çizgiler alaşım elementi girilince açılır (alaşımsızken hesaplanan sınırlarla aynıdır).',
    'Empirical lines become available once alloying elements are entered (without alloying they coincide with the calculated boundaries).'],

  'uyari.andrewsC': ['C = {C}: Andrews formülleri C ≤ {sinir} için türetildi.', 'C = {C}: the Andrews equations were derived for C ≤ {sinir}.'],
  'uyari.element': ['{e} = {deger}: yaklaşık geçerlilik sınırı {sinir}.', '{e} = {deger}: approximate validity limit is {sinir}.'],
  'not.dokme': ['Bu bileşim dökme demir aralığında (C > {C}); çelik ısıl işlem pencereleri (tavlama, sertleştirme, normalizasyon, küreselleştirme) uygulanmaz. Gerilim giderme dökme demirde de yapılır.',
    'This composition is in the cast-iron range (C > {C}); steel heat-treatment windows (annealing, hardening, normalizing, spheroidizing) do not apply. Stress relieving is also used for cast irons.'],
  'kare.dokme': ['Dökme demir', 'Cast iron'],
  'dokme.k': ['çelik aralığı dışında', 'outside the steel range'],
  'not.normalSolidus': ['Normalizasyon penceresi verilmedi: tam östenit + 50–70 °C, katılaşma başlangıcına ({T} °C) {pay} °C\'den fazla yaklaşıyor (aşırı ısınma ve tane sınırı ergimesi riski).',
    'No normalizing window: full austenite + 50–70 °C comes within {pay} °C of the solidus ({T} °C), risking overheating and grain-boundary melting.'],
  'not.gerilimA1': ['A1 ({A1} °C) düşük olduğu için gerilim giderme üst sınırı A1 − {pay} °C\'ye çekildi; daha yükseği kısmi östenitleşme demektir.',
    'Because A1 is low ({A1} °C), the stress-relieving upper limit is capped at A1 − {pay} °C; going higher would partly re-austenitize the steel.'],
  'not.gerilimYok': ['Denge A1\'i 550 °C\'nin altında olduğu için gerilim giderme penceresi verilmedi; sıcaklığı çeliğin veri sayfasından alın (genelde son temperleme sıcaklığının altında).',
    'No stress-relieving window: the equilibrium A1 is below 550 °C. Take the temperature from the steel\'s data sheet (usually below the final tempering temperature).'],
  'uyari.msEmpirik': ['Ms ve martenzit sertliği hâlâ empirik; sertlik bağıntısı C ≤ {sinir} için türetildi.', 'Ms and martensite hardness are still empirical; the hardness relation was derived for C ≤ {sinir}.'],

  'kart.islem': ['Isıl işlem sıcaklıkları', 'Heat treatment'],
  'kaynak.hesap': ['gerçek hesap', 'calculated'],
  'kaynak.empirik': ['empirik', 'empirical'],
  'kaynak.ikili': ['ikili Fe–C', 'binary Fe–C'],
  'gk.Ae1.k': ['östenit başlar', 'austenite starts'],
  'gk.Ae3.k': ['ferrit biter', 'ferrite gone'],
  'gk.Aecm.k': ['son karbür çözünür', 'last carbide dissolves'],
  'kare.A1ustu': ['A1 bandı üstü', 'Top of A1 band'],
  'kare.alasimKarburu': ['alaşım karbürü', 'alloy carbides'],
  'kare.sinif': ['Sınıf', 'Class'],
  'kare.hipo': ['Hipo', 'Hypo'],
  'kare.otektoidC': ['Ötektoid C', 'Eutectoid C'],
  'not.yuksekNi': ['Yüksek Ni: dengede östenit 550 °C\'nin (hesap aralığı) altında da kararlıdır; pratikte bu dönüşüm çok yavaştır.',
    'High Ni: at equilibrium, austenite is stable even below 550 °C (the calculated range); in practice this transformation is extremely sluggish.'],
  'not.karburCozunme': ['Ferrit bittikten sonra Cr/Mo karbürleri {T} °C\'ye kadar östenitte çözünmeden kalır. Karbürlerin tamamen çözünmesi (en yüksek sertleşebilirlik) isteniyorsa östenitleme {T30} °C\'nin üstünde yapılmalıdır; üretici tablolarının daha yüksek sıcaklık önermesinin sebebi budur.',
    'Once the ferrite is gone, Cr/Mo carbides persist in the austenite up to {T} °C. For complete carbide dissolution (maximum hardenability), austenitize above {T30} °C — which is why steel suppliers recommend higher temperatures.'],
  'not.empirikKarsilastirma': ['Empirik (Andrews) karşılaştırma: A1′ {A1} °C · {ikinci} °C (araç çubuğundaki Empirik çizgiler düğmesiyle noktalı olarak görülebilir)',
    'Empirical (Andrews) comparison: A1′ {A1} °C · {ikinci} °C (shown as dotted lines with the Empirical lines button on the toolbar)'],
  'not.hiperSertlestirme': ['Hiperötektoidde sertleştirme <b>Acm üstüne çıkılmadan</b> A1 + 30–50 °C\'de yapılır: Acm üstü tane irileşmesi, fazla kalıntı östenit ve çatlama riski getirir. Çözünmemiş Fe₃C aşınma direncine katkı verir.',
    'Hypereutectoid steels are hardened from A1 + 30–50 °C, <b>without going above Acm</b>: austenitizing above Acm coarsens the grain, increases retained austenite and raises the risk of quench cracking. Undissolved Fe₃C adds to wear resistance.'],
  'not.ureticiEmpirik': ['Not: Cr, Mo, V gibi karbür yapıcılar içeren çeliklerde karbürlerin çözünmesi için üretici tabloları genelde bu bantların 20–40 °C üstünü önerir (ör. 42CrMo4 sertleştirme 820–860 °C). Kesin değer için çeliğin veri sayfasına bakılmalı.',
    'Note: for steels with carbide formers such as Cr, Mo and V, supplier data sheets usually recommend 20–40 °C above these windows to dissolve the carbides (e.g. 42CrMo4 hardening at 820–860 °C). Always check the steel\'s data sheet.'],
  'not.ureticiHesap': ['Bantlar denge değerlerinden çizilir. Üretici tabloları karbürlerin çözünme hızı için genelde biraz daha yüksek sıcaklık önerir (ör. 42CrMo4 sertleştirme 820–860 °C).',
    'Windows are drawn from equilibrium values. Supplier data sheets usually recommend slightly higher temperatures so the carbides dissolve fast enough (e.g. 42CrMo4 hardening at 820–860 °C).'],
  'not.alasimKaymasi': ['Alaşım kayması: ΔA1 = {dA1} °C, ΔA3 (saf Fe) = {dA3} °C (Andrews katsayıları), ötektoid C {we0} → {we} (Bain). Noktalı çizgiler.',
    'Alloy shift: ΔA1 = {dA1} °C, ΔA3 (pure Fe) = {dA3} °C (Andrews coefficients), eutectoid C {we0} → {we} (Bain). Shown as dotted lines.'],

  'kart.sogu': ['Soğuma ve sertleşme', 'Cooling & hardening'],
  'sb.dusuk': ['düşük', 'low'], 'sb.orta': ['orta', 'medium'], 'sb.yuksek': ['yüksek', 'high'], 'sb.cokYuksek': ['çok yüksek', 'very high'],
  'sogu.Ms': ['Ms (martenzit başlangıcı)', 'Ms (martensite start)'],
  'sogu.Mf': ['Mf (yaklaşık, Ms − 215)', 'Mf (approx., Ms − 215)'],
  'sogu.martenzit': ['Oda sıcaklığında martenzit (Koistinen–Marburger)', 'Martensite at room temperature (Koistinen–Marburger)'],
  'sogu.kalinti': ['Kalıntı östenit (oda sıcaklığı)', 'Retained austenite (room temperature)'],
  'sogu.hrc': ['Tam martenzit sertliği (Hodge–Orehoski)', 'As-quenched hardness, 100% martensite (Hodge–Orehoski)'],
  'sogu.DI': ['İdeal kritik çap D<sub>I</sub> (ASTM A255, tane 7)', 'Ideal critical diameter D<sub>I</sub> (ASTM A255, grain size 7)'],
  'sogu.not': ['Yapı tahmini ~25 mm kesit, {cizgi} üstünden östenitlenmiş parça için kaba bir yönlendirmedir; gerçek sonuç kesite ve CCT diyagramına bağlıdır.',
    'The predicted structure is a rough guide for a ~25 mm section austenitized above {cizgi}; the actual result depends on section size and the steel\'s CCT diagram.'],
  'sogu.cozunen': ['Su verme sıcaklığında (~{T} °C) karbonun hepsi çözünmez: östenitte ≈ {C}, geri kalanı ≈ {k} karbür. Ms, kalıntı östenit ve sertlik çözünen karbona göredir.',
    'At the hardening temperature (~{T} °C) not all the carbon dissolves: ≈ {C} in austenite, the rest as ≈ {k} carbide. Ms, retained austenite and hardness use the dissolved carbon.'],
  'sogu.dokme': ['Ms, martenzit sertliği ve sertleşebilirlik bağıntıları çelikler için türetildi; dökme demirde verilmez. Dökme demirin yapısı (gri, beyaz, küresel grafitli) bileşime, aşılamaya ve döküm soğuma hızına bağlıdır.',
    'The Ms, martensite hardness and hardenability relations were derived for steels and are not given for cast irons. A cast iron\'s structure (grey, white, ductile) depends on composition, inoculation and the cooling rate in the mould.'],

  'sy.kalinti': ['Kalıntı östenit yüksek ({oran}); sıfıraltı işlem düşünülebilir.', 'Retained austenite is high ({oran}); consider a sub-zero treatment.'],
  'sy.catlak': ['Çatlama/çarpılma riski yüksek; hemen temperleme şart.', 'High risk of cracking and distortion; temper immediately.'],
  'sy.temper': ['Su verme sonrası temperleme gerekir.', 'Temper after quenching.'],
  'sy.martenzit': ['Martenzit', 'Martensite'],
  'sy.artiKalinti': ['+ kalıntı östenit', '+ retained austenite'],
  'sy.kabaPerlit.ferrit': ['Proötektoid ferrit + kaba perlit', 'Proeutectoid ferrite + coarse pearlite'],
  'sy.kabaPerlit.sementit': ['Tane sınırlarında proötektoid Fe₃C ağı + kaba perlit', 'Grain-boundary proeutectoid Fe₃C network + coarse pearlite'],
  'sy.kabaPerlit.yok': ['Kaba perlit', 'Coarse pearlite'],
  'sy.firin.a': ['Çok yavaş soğuma: dengeye en yakın yapı. En düşük sertlik, en iyi işlenebilirlik (hiperötektoidde Fe₃C ağı işlenebilirliği bozar; küreselleştirme tercih edilir).',
    'Very slow cooling: the structure closest to equilibrium. Lowest hardness and best machinability (in hypereutectoid steels the Fe₃C network hurts machinability; spheroidizing is preferred).'],
  'sy.havaSertlesen': ['Beynit / martenzit (havada sertleşen)', 'Bainite / martensite (air-hardening)'],
  'sy.havaSertlesen.a': ['Sertleşebilirlik çok yüksek: havada bile perlit oluşmadan dönüşüm aşağı kayar.', 'Very high hardenability: even in still air the transformation is pushed below the pearlite range.'],
  'sy.incePerlit.ferrit': ['Proötektoid ferrit + ince perlit', 'Proeutectoid ferrite + fine pearlite'],
  'sy.incePerlit.sementit': ['Tane sınırlarında proötektoid Fe₃C ağı + ince perlit', 'Grain-boundary proeutectoid Fe₃C network + fine pearlite'],
  'sy.incePerlit.yok': ['İnce perlit', 'Fine pearlite'],
  'sy.hava.a': ['Normalizasyon: tavlamaya göre daha ince ve homojen yapı, biraz daha yüksek mukavemet ve tokluk. Proötektoid faz oranı dengeye göre azalır.',
    'Normalizing: a finer, more uniform structure than annealing, with somewhat higher strength and toughness. The proeutectoid fraction is lower than at equilibrium.'],
  'sy.yagYeterli': ['Sertleşebilirlik yağda bu kesiti sertleştirmeye yeterli.', 'Hardenability is sufficient to through-harden this section in oil.'],
  'sy.martenzitBeynit': ['Martenzit + beynit / ince perlit', 'Martensite + bainite / fine pearlite'],
  'sy.yagKismi.a': ['Yüzey martenzit, çekirdekte beynit/ince perlit beklenir (kesit büyüdükçe artar).', 'Expect martensite at the surface and bainite/fine pearlite in the core (more so in larger sections).'],
  'sy.yagYetersiz': ['İnce perlit / beynit, yüzeyde kısmi martenzit', 'Fine pearlite / bainite, partial martensite at the surface'],
  'sy.yagYetersiz.a': ['Sadece karbonlu, düşük sertleşebilirlik: yağ bu kesit için yavaş kalır.', 'Plain carbon steel with low hardenability: an oil quench is too slow for this section.'],
  'sy.dusukC': ['Düşük karbonlu (lata) martenzit', 'Low-carbon (lath) martensite'],
  'sy.dusukC.kismi': ['Yüzeyde düşük karbonlu (lata) martenzit, çekirdekte ferrit + ince perlit', 'Low-carbon (lath) martensite at the surface, ferrite + fine pearlite in the core'],
  'sy.dusukC.a': ['Karbon düşük olduğu için sertlik sınırlı kalır; bu çelikler genelde sementasyonla sertleştirilir.', 'With so little carbon the hardness stays limited; these steels are usually case-carburized.'],
  'sy.suHizli': ['Hızlı soğuma perlit/beynit burnunu geçer.', 'The fast quench misses the pearlite/bainite nose.'],
  'sy.suYetersiz': ['Yüzeyde martenzit, çekirdekte ince perlit', 'Martensite at the surface, fine pearlite in the core'],
  'sy.suYetersiz.a': ['Sertleşebilirlik çok düşük; ancak ince kesitler tam sertleşir.', 'Very low hardenability; only thin sections harden through.'],
});

/* ------------------------------------------------------------------ */
/* Program kabuğu: araç çubuğu, paneller, arama, durum çubuğu (arayuz.js) */
/* ------------------------------------------------------------------ */
sozlukEkle({
  'panel.islem': ['Isıl işlem', 'Heat treat'],
  'panel.sogu': ['Soğuma', 'Cooling'],
  'panel.nokta': ['Nokta', 'Point'],
  'panel.celik': ['Çelik', 'Steel'],
  'serit.aria': ['Paneller', 'Panels'],
  'serit.uyari': ['{ad}: uyarı var', '{ad}: has a warning'],
  'alet.aria': ['Diyagram araçları', 'Diagram tools'],
  'alet.sigdir': ['Ekrana sığdır', 'Fit to window'],
  'alet.arti': ['Yakınlaştır', 'Zoom in'],
  'alet.eksi': ['Uzaklaştır', 'Zoom out'],
  'gorunum.ozel': ['Yakınlaştırılmış', 'Zoomed'],
  'ara.kisa': ['Çelik, komut', 'Steel, command'],
  'ara.ac': ['Çelik ara', 'Search steels'],
  'belge.ikili': ['ikili denge diyagramı', 'binary equilibrium diagram'],
  'belge.hesap': ['hesaplanmış kesit', 'calculated isopleth'],
  'belge.empirik': ['empirik model', 'empirical model'],
  'durum.ikili': ['Kaynak: pycalphad · denge değerleri', 'Source: pycalphad · equilibrium values'],
  'durum.empirik': ['Diyagram: ikili Fe–C (pycalphad) · alaşım etkisi empirik', 'Diagram: binary Fe–C (pycalphad) · alloy effect empirical'],
  'komut': ['komut', 'command'],
  'komut.panel': ['{ad} paneli', '{ad} panel'],
  'komut.mod': ['Mod: {ad}', 'Mode: {ad}'],
  'komut.gorunum': ['Görünüm: {ad}', 'View: {ad}'],
  'komut.mikro': ['Mikroyapı penceresi', 'Microstructure window'],
  'komut.bant': ['{ad} bandı', '{ad} window'],
});

/* ------------------------------------------------------------------ */
/* Mikroyapı kartı (mikroyapi/kart.js)                                 */
/* ------------------------------------------------------------------ */
sozlukEkle({
  'kart.mikro': ['Mikroyapı', 'Microstructure'],
  'mk.temsili': ['temsili çizim', 'schematic'],
  'mk.zoom': ['Yakınlaştır', 'Zoom'],
  'mk.genislik': ['{g} µm genişlik', '{g} µm wide'],
  'mk.sem': ['elektron mikroskobu ölçeği', 'electron-microscope scale'],
  'mk.yeni': ['Başka bölge', 'Another area'],
  'mk.buyut': ['Büyüt', 'Enlarge'], 'mk.kucult': ['Küçült', 'Shrink'],
  'mk.temper': ['Temperleme', 'Tempering'], 'mk.temperYok': ['yok', 'none'],
  'mk.semente': ['Semente edilmiş yüzey', 'Carburized surface'],
  'mk.yuzeyC': ['Yüzey karbonu', 'Surface carbon'],
  'mk.kure': ['Küreselleştirilmiş (A1 altında uzun tutma)', 'Spheroidized (long hold just below A1)'],
  'mk.yer.yuzey': ['Yüzey', 'Surface'], 'mk.yer.cekirdek': ['Çekirdek', 'Core'],
  'mk.ad.perlitKaba': ['kaba perlit', 'coarse pearlite'], 'mk.ad.perlitInce': ['ince perlit', 'fine pearlite'],
  'mk.ad.ferrit': ['ferrit + ', 'ferrite + '], 'mk.ad.sementit': ['Fe₃C ağı + ', 'Fe₃C network + '],
  'mk.ad.yalnizFerrit': ['ferrit', 'ferrite'],
  'mk.ad.kure': ['ferrit + küresel karbür', 'ferrite + spheroidal carbide'],
  'mk.ad.ostenit': ['ikizli östenit taneleri', 'twinned austenite grains'],
  'mk.ad.dubleks': ['ferrit + östenit (dubleks)', 'ferrite + austenite (duplex)'], 'mk.ad.delta': ['δ-ferrit', 'δ-ferrite'],
  'mk.p.ostenit': ['östenit {o}', 'austenite {o}'], 'mk.p.ostenitB': ['Östenit {o}', 'Austenite {o}'],
  'mk.p.delta': ['δ-ferrit {o}', 'δ-ferrite {o}'], 'mk.p.karburB': ['karbür {o}', 'carbide {o}'],
  'mk.ad.ada': ['martenzit adacıkları', 'martensite islands'], 'mk.p.ada': ['martenzit adacıkları {o}', 'martensite islands {o}'],
  'mk.not.dokum': ['Dökümde katılaşmadan kalan δ-ferrit payı Schoefer diyagramındandır (ASTM A800).', 'The δ-ferrite left from solidification in the casting comes from the Schoefer diagram (ASTM A800).'],
  'mk.not.sigma': ['Dengede ayrıca {o} σ fazı çıkıyor; oluşması uzun tutma ister, bu yüzden çizilmedi.', 'Equilibrium also gives {o} σ phase; it needs long holding to form, so it is not drawn.'],
  'mk.not.pas': ['Paylar ~{T} °C\'deki denge hesabıdır; azot hesaba girmez, bu yüzden azotlu çelikte δ-ferrit olduğundan fazla çıkabilir.',
    'Shares are the calculated equilibrium at ~{T} °C; nitrogen is not included, so δ-ferrite may be overestimated in nitrogen-bearing steels.'],
  'mk.not.dubleks': ['Ferrit payı, ~{T} °C çözeltiye alma için IMOA dubleks kılavuzundaki bağıntıdandır; birkaç puan sapabilir.',
    'The ferrite share comes from the relation in the IMOA duplex guide for solution annealing at ~{T} °C; it can be off by several points.'],
  'mk.yok.pasC': ['Paslanmaz çelik yalnızca kendi karbon miktarında çizilir. Çeliği yeniden seç.', 'Stainless steels are drawn only at their own carbon content. Select the steel again.'],
  'mk.yok.pasVeri': ['Bu çeliğin faz oranları hesaplanamadığı için mikroyapısı çizilmiyor.', 'The phase shares of this steel could not be calculated, so its microstructure is not drawn.'],
  'sy.pas.tav': ['Ferrit + küresel karbür (yumuşatılmış)', 'Ferrite + spheroidal carbide (annealed)'],
  'sy.pas.tav.a': ['Fırında çok yavaş soğuyunca krom karbürleri çöker ve çelik yumuşar; işlenmeye uygun hâl budur.', 'Very slow furnace cooling precipitates chromium carbides and softens the steel; this is the machinable condition.'],
  'sy.pas.mart': ['Yüksek krom sertleşebilirliği çok artırır: havada bile martenzit oluşur. Su, çatlama riskini gereksiz yükseltir. Ardından temperle. Buradaki hesap 1020 °C içindir (pratikte ~950–1050 °C); Isıl işlem kartındaki Ae3 + 30–50 °C kuralı bu sınıfta düşük kalır.', 'High chromium raises hardenability strongly: martensite forms even in air. Water adds needless cracking risk. Temper afterwards. This calculation is for 1020 °C (~950–1050 °C in practice); the Ae3 + 30–50 °C rule on the heat treatment card is too low for this class.'],
  'sy.pas.firinMart': ['Nikel A1 sıcaklığını çok düşürdüğü için fırında soğuyunca da yumuşamaz, martenzit oluşur. Yumuşatma için A1 altında uzun temper gerekir.', 'Nickel lowers A1 so much that even furnace cooling gives martensite. Softening needs a long temper below A1.'],
  'sogu.delta': ['~{T} °C\'de yapının ≈ {o} kadarı δ-ferrittir; martenzite dönüşmez.', 'At ~{T} °C about {o} of the structure is δ-ferrite; it does not transform to martensite.'],
  'mk.ad.beynit': ['beynit', 'bainite'],
  'mk.ad.cita': ['çıta martenzit', 'lath martensite'], 'mk.ad.karisik': ['çıta + plaka martenzit', 'lath + plate martensite'], 'mk.ad.plaka': ['plaka martenzit', 'plate martensite'],
  'mk.ad.temper': ['temperlenmiş {ad}', 'tempered {ad}'],
  'mk.p.ferrit': ['Ferrit {o}', 'Ferrite {o}'], 'mk.p.sementit': ['Fe₃C ağı {o}', 'Fe₃C network {o}'], 'mk.p.perlit': ['perlit {o}', 'pearlite {o}'],
  'mk.p.aralik': ['lamel aralığı ≈ {s} µm', 'lamellar spacing ≈ {s} µm'],
  'mk.p.karbur': ['küresel karbür ≈ {o}', 'spheroidal carbide ≈ {o}'],
  'mk.p.martenzit': ['Martenzit {o}', 'Martensite {o}'], 'mk.p.kalinti': ['kalıntı östenit {o}', 'retained austenite {o}'], 'mk.p.kalan': ['çözünmemiş karbür {o}', 'undissolved carbide {o}'],
  'mk.p.beynit': ['Oranı hesaplanamıyor', 'Fraction cannot be calculated'],
  'mk.not': ['Miktarlar hesaptan veya bağıntıdan gelir. Tanelerin yeri, şekli ve boyutu kurala dayalı temsili çizimdir; numune fotoğrafı değildir.',
    'Amounts come from the calculation or a published relation. Grain position, shape and size are a rule-based schematic, not a photo of a specimen.'],
  'mk.not.semente': ['Yüzey için karbonun tamamının östenitte çözündüğü varsayılır. Ölçülmüş beş sementasyon yüzeyinde kalıntı östenit buradaki hesaptan 6–25 puan yüksek çıktı.', 'The surface assumes all carbon is dissolved in austenite. In five measured carburized surfaces, retained austenite was 6–25 points higher than this calculation.'],
  'mk.yok.sinif': ['Bu bileşim için mikroyapı henüz çizilmiyor: yüksek alaşımlı çelikte yapı kuralları farklı. Paslanmazlar yalnızca kütüphaneden seçilince çizilir.', 'The microstructure is not drawn for this composition yet: high-alloy steels follow different rules. Stainless steels are drawn only when selected from the library.'],
  'mk.yok.dokme': ['Dökme demirin mikroyapısı henüz çizilmiyor.', 'Cast iron microstructures are not drawn yet.'],
  'mk.yok.karbon': ['Önce karbon miktarını seç.', 'Choose the carbon content first.'],
  'mk.aria': ['{yer} mikroyapısı, temsili çizim: {ad}', '{yer} microstructure, schematic: {ad}'],
});

/* ------------------------------------------------------------------ */
/* Sabit noktalar (pin.js)                                             */
/* ------------------------------------------------------------------ */
sozlukEkle({
  'pin.sertlestirme': ['Sertleştirme', 'Hardening'],
  'pin.kesit': ['{ad} kesiti', '{ad} isopleth'],
  'pin.fark': ['Seçili noktaya göre', 'vs. selected point'],
  'pin.kisayol': ['Tık: buraya git · Sağ tık: sil', 'Click: go here · Right-click: delete'],
  'pin.ekle': ['Sabitle', 'Pin'],
  'pin.ekle.ipucu': ['Seçili noktayı sabitle (ya da Shift+tık)', 'Pin the selected point (or Shift+click)'],
  'pin.tekSil': ['Sabiti sil', 'Remove pin'],
  'pin.tekSil.ipucu': ['Sabit noktayı sil', 'Remove the pinned point'],
  'pin.menu': ['Sabitleri sil ({n})', 'Remove pins ({n})'],
  'pin.menu.ipucu': ['Hangi sabitin silineceğini seç', 'Choose which pin to remove'],
  'pin.hepsi': ['Hepsini sil', 'Remove all'],
  'ipucu': ['Tık/sürükle: nokta seç · Shift+tık: sabitle · Sağ tık: sabiti sil · Tekerlek: yakınlaştır',
    'Click/drag: pick a point · Shift+click: pin · Right-click: remove pin · Wheel: zoom'],
  // bilgi pencereleri ve kart düğmeleri (bilgi.js)
  'bilgi.hakkinda': ['{ad} hakkında bilgi', 'About: {ad}'],
  'katla': ['Katla / aç', 'Collapse / expand'],
});

/* ------------------------------------------------------------------ */
/* Sunucu (api.js): kütüphane, anlık nokta hesabı, ısıl işlem rejimi   */
/* ------------------------------------------------------------------ */
sozlukEkle({
  'api.hata': ['Sunucuya ulaşılamadı; biraz sonra yeniden dene.', 'Could not reach the server; try again shortly.'],
  'api.araniyor': ['Aranıyor…', 'Searching…'],
  'api.dahaFazla': ['+{n} sonuç daha · aramayı daralt', '+{n} more · narrow the search'],
  'api.bilesim': ['Bileşim (veri setindeki tek değer): {aralik}', 'Composition (single value from the dataset): {aralik}'],
  'api.kesitVar': ['{ad}, hesaplanmış bir alaşım ailesi kesitini paylaşıyor (MatCalc mc_fe + pycalphad).',
    '{ad} shares a calculated alloy-family isopleth (MatCalc mc_fe + pycalphad).'],
  'api.hesapDisi': ['hesaba girmeyen: {el}', 'not in the model: {el}'],
  'api.nokta.bekliyor': ['Bu noktanın oranları hesaplanıyor (CALPHAD)…', 'Calculating phase fractions at this point (CALPHAD)…'],
  'api.nokta.hata': ['Bu nokta hesaplanamadı.', 'This point could not be calculated.'],
  'api.nokta.not': ['Oranlar bu nokta için anlık CALPHAD hesabından ({sure}). Kesitte bağlantı çizgileri düzlemde durmaz; kaldıraç kuralı uygulanmaz.',
    'Fractions from a live CALPHAD calculation at this point ({sure}). Tie lines do not lie in an isopleth; the lever rule does not apply.'],
  'api.onbellek': ['önbellekten', 'cached'],
  'api.nokta.yerel': ['Sayfa sunucusuz çalışıyor: bölgedeki fazlar hesaplanmış kesitten; faz oranları anlık CALPHAD hesabı istediği için hesap sunucusuyla gösterilir.',
    'Running without a server: the phases come from the calculated isopleth; phase fractions need a live CALPHAD calculation on the server.'],
  // çelik–aile uyumu (backend/faz_atlasi/calc/sapma.py): aile kesiti çeliğin kendi sıcaklıklarına göre düzeltilir
  'uyum.bekliyor': ['Kesit bu çeliğe göre düzeltiliyor (kendi kritik sıcaklıkları hesaplanıyor)…',
    'Adjusting the isopleth to this steel (calculating its own critical temperatures)…'],
  'uyum.ayni': ['Kesit bu çeliğin kendi hesabıyla örtüşüyor (kritik sıcaklık farkı yok).',
    'The isopleth matches this steel\'s own calculation (no critical-temperature difference).'],
  'uyum.duzeltildi': ['Kesit {aile} ailesinin; çizgiler bu çeliğin kendi CALPHAD sıcaklıklarına kaydırıldı: {farklar}.',
    'Isopleth of the {aile} family; lines shifted to this steel\'s own CALPHAD temperatures: {farklar}.'],
  'uyum.asim': ['Bu çelik ailesinden {d} °C sapıyor (sınır {esik} °C). Çizgiler bu çeliğe göre kaydırıldı ({farklar}), ama bölge şekilleri kendi kesiti hesaplanana kadar yaklaşık.',
    'This steel deviates {d} °C from its family (limit {esik} °C). Lines are shifted to this steel ({farklar}), but field shapes stay approximate until its own isopleth is calculated.'],
  'uyum.yapi': ['Bu çelikte {gecis} ailesinin kesitinden farklı çıkıyor; kendi kesiti hesaplanana kadar diyagram yaklaşık.',
    'In this steel {gecis} differs from the family isopleth; the diagram stays approximate until its own isopleth is calculated.'],
  'uyum.altAile': ['Alt aile · {ust} ailesinden ölçülen sapma nedeniyle ayrıldı', 'Sub-family · split from {ust} because of the measured deviation'],
  'uyum.k.Ae1': ['Ae1', 'Ae1'], 'uyum.k.Ae3': ['Ae3', 'Ae3'], 'uyum.k.carbide_solvus': ['karbür çözünme', 'carbide solvus'],
  'uyum.k.delta_ferrite': ['δ-ferrit', 'δ-ferrite'], 'uyum.k.sigma_solvus': ['σ çözünme', 'σ solvus'],
  'guven.var': ['Doğrulama: bu sınıfta yavaş ısıtmada ölçülen Ac3, hesaplanan Ae3\'ün ortalama {fark} °C üstünde, dağılım ±{sapma} °C ({n} ölçüm; Gavard vd. 1996). Gösterilen değerler denge değeridir.',
    'Validation: for this class the Ac3 measured on slow heating lies on average {fark} °C above the calculated Ae3, scatter ±{sapma} °C ({n} measurements; Gavard et al. 1996). Values shown are equilibrium values.'],
  'guven.az': ['Doğrulama: bu sınıfta sadece {n} ölçüm var (Ac3 − Ae3 ortalama {fark} °C); sonuç çıkarmak için az.',
    'Validation: only {n} measurements for this class (Ac3 − Ae3 on average {fark} °C); too few to conclude.'],
  'guven.yok': ['Bu çelik sınıfı ölçümle doğrulanmadı; değerler modelin (MatCalc mc_fe) denge tahmini.',
    'This steel class has not been validated against measurements; values are the model\'s (MatCalc mc_fe) equilibrium estimate.'],
  'eksik.el': ['Kaynakta {el} verilmemiş; hesapta 0 kabul edildi. Gerçek dökümde varsa kritik sıcaklıklar birkaç derece ile ~15 °C arası kayabilir; kendi analizini alaşım kutularına girerek hesaplatabilirsin.',
    '{el} is not given in the source and is taken as 0. If the actual heat contains it, critical temperatures can shift by a few to ~15 °C; enter your own analysis in the alloy fields to recalculate.'],
  // bilimsel dürüstlük bantları (detay.js: celikUyariYaz, kesitNotuYaz)
  'banner.cozucu': ['Bu çeliğin yüksek alaşım karmaşıklığı nedeniyle termodinamik denge çözücüsü tam yakınsamamıştır. Değerler kılavuz amaçlıdır; kritik ısıl işlem için malzeme sertifikası ve tedarikçi verilerine başvurunuz.',
    'The thermodynamic equilibrium solver did not fully converge for this steel because of its high alloy complexity. Values are for guidance only; for critical heat treatment, consult the material certificate and supplier data.'],
  'banner.karbonYok': ['Bu çeliğin kaynak verisinde karbon tanımlı olmadığı için termodinamik denge hesabı yapılamamıştır. Değerler kılavuz amaçlıdır; kritik ısıl işlem için malzeme sertifikası ve tedarikçi verilerine başvurunuz.',
    'The source data gives no carbon content for this steel, so the thermodynamic equilibrium calculation could not be run. Values are for guidance only; for critical heat treatment, consult the material certificate and supplier data.'],
  'banner.modelDisi': ['Bu çelik model dışı elementler ({el}) içermektedir. Gösterilen faz sınırları bu elementlerin karbür/nitrür etkisini içermez; ön tasarım amaçlıdır.',
    'This steel contains elements outside the model ({el}). The phase boundaries shown do not include their carbide/nitride effects; for preliminary design only.'],
  'banner.sapma': ['Bu çelik alaşım ailesinden hafif sapma göstermektedir; sıcaklık ekseni çeliğin kendi Ae1/Ae3 değerlerine göre kalibre edilmiştir.',
    'This steel deviates slightly from its alloy family; the temperature axis has been calibrated to the steel\'s own Ae1/Ae3 values.'],
  // kaydırılan çiftlerde Ae1/Ae3 yoksa (ör. dupleks: σ ve karbür çözünme)
  'banner.sapma.genel': ['Bu çelik alaşım ailesinden hafif sapma göstermektedir; sıcaklık ekseni çeliğin kendi kritik sıcaklıklarına göre kalibre edilmiştir.',
    'This steel deviates slightly from its alloy family; the temperature axis has been calibrated to the steel\'s own critical temperatures.'],
  'banner.sapma.ayrinti': ['En büyük fark {d} °C (aile uyum sınırı {esik} °C): {farklar}. Bölge şekilleri, bu çeliğin kendi kesiti hesaplanana kadar ailenin kesitinden gelir.',
    'Largest difference {d} °C (family fit limit {esik} °C): {farklar}. Field shapes come from the family isopleth until this steel\'s own isopleth is calculated.'],
  'norm.EN': ['EN', 'EN'], 'norm.WNR': ['W.Nr.', 'W.Nr.'], 'norm.AISI': ['AISI/SAE', 'AISI/SAE'], 'norm.UNS': ['UNS', 'UNS'],
  'norm.ASTM': ['ASTM', 'ASTM'], 'norm.ACI': ['ACI', 'ACI'], 'norm.JIS': ['JIS', 'JIS'], 'norm.GOST': ['GOST', 'GOST'],
  'norm.BS': ['BS', 'BS'], 'norm.TRADE': ['Ticari ad', 'Trade name'],

  'rejim.bekliyor': ['Bu çeliğin ısıl işlem rejimi hesaplanıyor (CALPHAD, ilk seferde birkaç saniye)…',
    'Calculating the heat-treatment regime for this steel (CALPHAD, a few seconds the first time)…'],
  'rejim.meta': ['çelik sınıfına göre · hesap', 'by steel class · calculated'],
  'rejim.baslik.solution_annealing': ['Çözeltiye alma (östenitik paslanmaz)', 'Solution annealing (austenitic stainless)'],
  'rejim.baslik.duplex': ['Çözeltiye alma (dupleks paslanmaz)', 'Solution annealing (duplex stainless)'],
  'rejim.baslik.ferritic': ['Tavlama (ferritik paslanmaz)', 'Annealing (ferritic stainless)'],
  'rejim.baslik.no_transformation': ['Isıl işlem (dönüşümsüz çelik)', 'Heat treatment (non-transforming steel)'],
  'rejim.cozeltme': ['Çözeltiye alma', 'Solution anneal'],
  'rejim.tavlama': ['Tavlama', 'Annealing'],
  'rejim.karburCoz': ['Karbür çözünür', 'Carbides dissolve'],
  'rejim.sigma': ['σ çözünür', 'σ dissolves'],
  'rejim.g475': ['475 °C gevrekliği', '475 °C embrittlement'],
  'rejim.sinif': ['Sınıf', 'Class'],
  'rejim.hassas': ['Hassaslaşma', 'Sensitization'],
  'rejim.risk.high': ['yüksek risk', 'high risk'],
  'rejim.risk.low': ['düşük risk', 'low risk'],
  'rejim.hassas.unstabilized': ['C > %0,03 ve kararlı kılınmamış: bu aralıkta tutulursa (kaynak ısıl etkisi, yavaş soğuma) tane sınırlarında Cr₂₃C₆ çöker, çevresi kromca fakirleşir → taneler arası korozyon.',
    'C > 0.03% and not stabilized: held in this range (weld heat-affected zone, slow cooling) Cr₂₃C₆ precipitates on grain boundaries and depletes the surrounding chromium → intergranular corrosion.'],
  'rejim.hassas.low_carbon': ['Düşük karbonlu (L) kalite: kaynak ısıl etkisinde Cr karbür çökmesi sınırlı.',
    'Low-carbon (L) grade: little Cr carbide precipitation in the weld heat-affected zone.'],
  'rejim.hassas.stabilized': ['Ti/Nb ile kararlı kılınmış: karbon Cr yerine TiC/NbC olarak bağlanır.',
    'Ti/Nb-stabilized: carbon is tied up as TiC/NbC instead of chromium carbide.'],
  'rejim.suVerme': ['Soğutma', 'Cooling'],
  'rejim.suVerme.solution_annealing': ['Su ya da hızlı hava: karbürler yeniden çökmeden 800–500 °C hızla geçilmeli.',
    'Water or fast air: pass 800–500 °C quickly so carbides do not re-precipitate.'],
  'rejim.suVerme.duplex': ['Su: σ ve χ çökmemesi için 1000–600 °C hızla geçilmeli.',
    'Water: pass 1000–600 °C quickly to avoid σ and χ.'],
  'rejim.not.karbur': ['Hesaplanan karbür çözünme sıcaklığı {T} °C: tav aralığının alt ucunda karbürler tam çözünmeyebilir, üst uca yakın tavlanmalı.',
    'Calculated carbide solvus {T} °C: carbides may not fully dissolve at the low end of the range; anneal near the upper end.'],
  'rejim.not.sigma.solution_annealing': ['σ fazı dengede {T} °C altında kararlı. Östenitte oluşumu yavaştır (yüzlerce saat): kaynak ve normal ısıl işlemde sorun çıkarmaz, ama bu aralıkta uzun süre çalışma tokluğu düşürür.',
    'σ is stable below {T} °C at equilibrium. It forms slowly from austenite (hundreds of hours): no issue in welding or normal heat treatment, but long service in this range lowers toughness.'],
  'rejim.not.sigma.duplex': ['σ fazı dengede {T} °C altında kararlı ve ferritten çok hızlı oluşur (dakikalar): kaynakta ve soğumada bu aralıkta beklenmemeli; birkaç yüzde σ bile tokluğu ve korozyon direncini ciddi düşürür.',
    'σ is stable below {T} °C and forms from ferrite within minutes: do not linger in this range when welding or cooling; a few percent σ already cuts toughness and corrosion resistance sharply.'],
  'rejim.not.sigma.genel': ['σ fazı dengede {T} °C altında kararlı: bu aralıkta uzun süre tutma tokluğu ve korozyon direncini düşürür.',
    'σ is stable below {T} °C: long holds in this range lower toughness and corrosion resistance.'],
  'rejim.not.ferritik': ['Ferritik paslanmaz su vermeyle sertleşmez; tane büyümesi geri döndürülemez, yüksek sıcaklıkta uzun tutmaktan kaçının.',
    'Ferritic stainless does not harden by quenching; grain growth is irreversible, so avoid long holds at high temperature.'],
  'rejim.not.donusumsuz': ['Bu sınıf için A1/A3, Ms ve Md30 bağıntıları geçerli değil; sadece CALPHAD denge sıcaklıkları verildi.',
    'A1/A3, Ms and Md30 relations do not apply to this class; only CALPHAD equilibrium temperatures are given.'],
  'rejim.not.hesapDisi': ['Hesaba girmeyen elementler: {el} (veritabanında yok; etkileri ihmal edildi).',
    'Elements not in the calculation: {el} (missing from the database; their effect is neglected).'],
  'rejim.denge': ['Sıcaklıklar bu çeliğin nominal bileşiminde CALPHAD denge değerleridir (ısıtma hızına bağlı Ac değerleri değil).',
    'Temperatures are CALPHAD equilibrium values at the nominal composition (not heating-rate-dependent Ac values).'],
  'rejim.ms': ['Ms (martenzit başlangıcı)', 'Ms (martensite start)'],
  'rejim.donusumYok': ['östenit kararlı · A1/A3 yok', 'stable austenite · no A1/A3'],
  'rejim.ms.dusuk': ['Ms oda sıcaklığının çok altında: soğutmayla martenzit oluşmaz, su verme sertleştirmez.',
    'Ms is far below room temperature: no martensite on cooling, quenching does not harden.'],
  'rejim.ms.var': ['Ms oda sıcaklığına yakın: çok soğukta kısmi martenzit oluşabilir.', 'Ms is close to room temperature: some martensite may form at sub-zero temperatures.'],
  'rejim.md30.var': ['Md30 sıfırın üstünde: soğuk şekillendirmede deformasyon martenziti oluşur (malzeme manyetikleşir, pekleşme artar).',
    'Md30 above zero: cold forming produces strain-induced martensite (the steel turns magnetic and work-hardens more).'],
  'rejim.md30.yok': ['Md30 sıfırın altında: östenit oda sıcaklığında deformasyona karşı kararlı.', 'Md30 below zero: the austenite is stable against deformation at room temperature.'],
  'rejim.sogu.duplex': ['Dupleks çelik su vermeyle sertleşmez; ferrit/östenit dengesi çözeltiye alma sıcaklığıyla ayarlanır.',
    'Duplex steel does not harden by quenching; the ferrite/austenite balance is set by the solution-annealing temperature.'],
  'rejim.sogu.ferritic': ['Ferritik paslanmaz su vermeyle sertleşmez; tavdan sonra havada soğutulur.', 'Ferritic stainless does not harden by quenching; air-cool after annealing.'],
  'rejim.sogu.no_transformation': ['Bu sınıfta Ms ve sertleşebilirlik bağıntıları geçerli değil.', 'Ms and hardenability relations do not apply to this class.'],
  'sinif.carbon_low_alloy': ['Karbon / düşük alaşımlı', 'Carbon / low-alloy'],
  'sinif.martensitic_stainless': ['Martenzitik paslanmaz', 'Martensitic stainless'],
  'sinif.ferritic_stainless': ['Ferritik paslanmaz', 'Ferritic stainless'],
  'sinif.austenitic_stainless': ['Östenitik paslanmaz', 'Austenitic stainless'],
  'sinif.duplex_stainless': ['Dupleks paslanmaz', 'Duplex stainless'],
  'sinif.austenitic_other': ['Östenitik (paslanmaz değil)', 'Austenitic (non-stainless)'],
  'sinif.fe_ni_alloy': ['Fe-Ni alaşımı', 'Fe-Ni alloy'],
  'sinif.semi_austenitic_stainless': ['Yarı östenitik paslanmaz', 'Semi-austenitic stainless'],
});

/* ---------- HTML'deki sabit metinleri bağla ---------- */
function htmlDiliUygula(kok = document) {
  kok.querySelectorAll('[data-t]').forEach((e) => { e.textContent = t(e.dataset.t); });
  kok.querySelectorAll('[data-t-title]').forEach((e) => { e.title = t(e.dataset.tTitle); });
  kok.querySelectorAll('[data-t-aria]').forEach((e) => { e.setAttribute('aria-label', t(e.dataset.tAria)); });
  kok.querySelectorAll('[data-t-ph]').forEach((e) => { e.placeholder = t(e.dataset.tPh); });
}

/* ---------- dil değiştirme: durumu koru, sayfayı yeniden yükle ---------- */
const DURUM_ANAHTAR = 'fec-dil-durum';
function dilDegistir(yeni) {
  if (yeni === DIL) return;
  try {
    localStorage.setItem('fec-dil', yeni);
    if (typeof dilDurumuTopla === 'function') sessionStorage.setItem(DURUM_ANAHTAR, JSON.stringify(dilDurumuTopla()));
  } catch (e) { /* gizli pencere: durum korunmaz, dil yine değişir */ }
  // adres satırında ?lang= varsa onu da güncelle (yoksa eski dil geri gelirdi)
  const u = new URL(location.href);
  if (u.searchParams.has('lang')) u.searchParams.set('lang', yeni);
  location.replace(u.toString());
}
/** Önceki dilde kalan durumu bir kez oku */
function dilDurumuAl() {
  try {
    const s = sessionStorage.getItem(DURUM_ANAHTAR);
    sessionStorage.removeItem(DURUM_ANAHTAR);
    return s ? JSON.parse(s) : null;
  } catch (e) { return null; }
}
