'use strict';
/* Mikroyapı kartındaki "Hesaplar ve formüller" bölümü ile parçanın kesit çizimi. Resmin tarifindeki sayıları formülün içine koyup satır satır yazar;
   kendisi yeni bir şey hesaplamaz, tane sınırı ve tane numarası dışında. dil.js ve model.js'ten sonra, kart.js'ten önce yüklenir. */
sozlukEkle({
  'mh.baslik': ['Hesaplar ve formüller', 'Calculations and formulas'],
  'mh.tane': ['Ortalama tane boyutu', 'Mean grain size'], 'mh.onTane': ['Soğumadan önceki östenit tanesi', 'Austenite grain before cooling'],
  'mh.girdi': ['T = {K} K ({T}), t = {s}', 'T = {K} K ({T}), t = {s}'],
  'mh.Q': ['Q = {Q} J/mol: bu çeliğin C, Ni, Cr ve Mo miktarından', 'Q = {Q} J/mol, from the C, Ni, Cr and Mo of this steel'],
  'mh.fren': ['Nb, Ti, V ve Al freni: ×{f}', 'Brake from Nb, Ti, V and Al: ×{f}'],
  'mh.zener': ['Karbürler sınırı tutuyor: D ≤ 4r/3f = {d} µm (r = 0,5 µm kabul, f = {f})', 'Carbides hold the boundaries: D ≤ 4r/3f = {d} µm (r = 0.5 µm assumed, f = {f})'],
  'mh.taban': ['Tane, başlangıçtaki {d} µm değerinin altına indirilmez; sonuç o yüzden bu.', 'The grain is not taken below its starting size of {d} µm, which is why that is the result.'],
  'mh.aralik': ['Formül {h} µm veriyor; ölçülen aralığın dışında kaldığı için {d} µm alındı.', 'The formula gives {h} µm; this is outside the measured range, so {d} µm is used.'],
  'mh.buyume': ['Bu sıcaklıkta 1 saatlik büyüme payı b = {b} µm (ölçüm eğrisinden; 650 °C\'ye kadar sıfır)', 'Growth in 1 h at this temperature b = {b} µm (from the measured curve; zero up to 650 °C)'],
  'mh.serbest': ['Ti/Nb olmayan ferritik çelikte 930 °C üstünde daha iri ölçülen tanelere geçilir.', 'Without Ti/Nb, the coarser grains measured above 930 °C are used.'],
  'mh.k.lee': ['Kaynak: Lee, ISIJ Int. 2013', 'Source: Lee, ISIJ Int. 2013'], 'mh.k.321': ['Kaynak: 321 paslanmaz ölçümleri (JMEPEG 2024), kabaca', 'Source: measurements on 321 stainless (JMEPEG 2024), rough'],
  'mh.k.sac': ['Kaynak: %0,03 C\'lu sac ölçümleri (Metals 2022), kabaca', 'Source: measurements on a 0.03% C sheet (Metals 2022), rough'], 'mh.k.fer': ['Kaynak: ferritik paslanmaz ölçümleri (ISIJ Int. 2004, Sello 2011), kabaca', 'Source: ferritic stainless measurements (ISIJ Int. 2004, Sello 2011), rough'],
  'mh.sinir': ['Tane sınırı miktarı', 'Amount of grain boundary'], 'mh.sinir.s': ['1 mm³ çeliğin içinde {s} mm² tane sınırı var. Sınırın kendisi ancak birkaç atom kalınlığındadır; resimdeki koyu çizgi dağlamanın izidir.', '1 mm³ of steel contains {s} mm² of grain boundary. The boundary itself is only a few atoms thick; the dark line in the picture is the mark left by etching.'],
  'mh.no': ['ASTM tane numarası', 'ASTM grain size number'], 'mh.no.s': ['Numara büyüdükçe tane küçülür.', 'The higher the number, the finer the grain.'],
  'mh.ikiz': ['Tavlama ikizleri', 'Annealing twins'], 'mh.ikiz.f': ['resim alanındaki payı: {o} (temsili)', 'share of the picture area: {o} (schematic)'],
  'mh.ikiz.s': ['Tane büyürken atom dizilişi yer yer aynadaki görüntüsüne döner; düz kenarlı bant buradan çıkar. Oranı ölçmek gerekir: bütün çeliklere uyan bir formül bulunamadı. 316L paslanmazda tane 100–250 µm iken özel (çoğu ikiz) sınırların payı %60–80 ölçülmüş (Metals 2022).', 'As the grain grows, the atomic stacking flips to its mirror image in places; that makes the straight-sided bands. The share has to be measured: no formula was found that fits all steels. In 316L stainless with 100–250 µm grains, special (mostly twin) boundaries were measured as 60–80% of all boundaries (Metals 2022).'],
  'mh.pay': ['Faz payları', 'Phase shares'], 'mh.pay.cal': ['Gibbs serbest enerjisi en küçük olan faz karışımı', 'the phase mixture with the lowest Gibbs energy'],
  'mh.pay.cal.s': ['CALPHAD hesabı (MatCalc mc_fe): bilgisayar binlerce karışımı dener, tek satırlık formülü yok. Sonuç: {p}', 'CALPHAD calculation (MatCalc mc_fe): the computer searches through many mixtures, there is no one-line formula. Result: {p}'],
  'mh.pay.kal': ['pay = (C − C₁) / (C₂ − C₁)', 'share = (C − C₁) / (C₂ − C₁)'], 'mh.pay.kal.s': ['Kaldıraç kuralı: C çeliğin karbonu, C₁ ve C₂ bu sıcaklıkta iki fazın sınır karbonları. Sonuç: {p}', 'Lever rule: C is the carbon of the steel, C₁ and C₂ are the carbon limits of the two phases at this temperature. Result: {p}'],
  'mh.cokfaz': ['Tane boyutu', 'Grain size'], 'mh.cokfaz.s': ['Burada birden çok ana faz var. Birbirlerinin büyümesini engelledikleri için tane büyümesi hesaplanmıyor; resimdeki boyut temsili.', 'There is more than one main phase here. They hold back each other\'s growth, so grain growth is not calculated; the size in the picture is schematic.'],
  'mh.hiz': ['Buradaki soğuma hızı', 'Cooling rate here'], 'mh.hiz.s': ['Bu noktanın 800 °C\'den 500 °C\'ye inmesi {s} sürer. Süre, Ø{cap} mm silindirin ısı iletimi hesabından gelir.', 'This spot takes {s} to cool from 800 °C to 500 °C. The time comes from the heat conduction calculation for a Ø{cap} mm cylinder.'],
  'mh.hiz.firin': ['Fırın kapatılıp saatte 30 °C soğuduğu varsayılır; 800 °C\'den 500 °C\'ye inmek {s} sürer.', 'The furnace is assumed to cool at 30 °C per hour; going from 800 °C to 500 °C takes {s}.'],
  'mh.on.secili': ['Seçtiğin sıcaklıkta ({T}, {s}) çelik tamamen östenit, o yüzden bu tanelerle soğumaya başlar.', 'At the selected temperature ({T}, {s}) the steel is fully austenite, so cooling starts from these grains.'],
  'mh.on.sert': ['Seçtiğin sıcaklıkta çelik tamamen östenit değil. Bu yüzden soğutma sonrası için {T} sertleştirme sıcaklığı ve {s} bekleme alındı.', 'At the selected temperature the steel is not fully austenite, so {T} (hardening temperature) and a {s} hold are used for the after-cooling pictures.'],
  'mh.on.pas': ['Bu paslanmaz çelik için {T} ve {s} bekleme alındı.', '{T} and a {s} hold are used for this stainless steel.'],
  'mh.cap': ['Payları veren CCT hesabı bu tane boyutunu kullanmaz; standart taneyle yapılır.', 'The CCT calculation behind the shares does not use this grain size; it is done for a standard grain.'],
  'mh.nasil': ['Martenzit çıtası nasıl oluşur?', 'How does a martensite lath form?'],
  'mh.nasil.s': ['Hızlı soğurken karbon atomları kaçmaya vakit bulamaz. Östenitin kafesi bir anda kayarak eğilir ve ince uzun çıtalara döner. Aynı yöne dizilen çıtalar bir paket yapar; bir tane en çok dört yönde pakete bölünür.', 'During fast cooling the carbon atoms have no time to escape. The austenite lattice shears at once into thin, long laths. Laths lined up the same way form a packet; one grain splits into packets of at most four orientations.'],
  'mh.plaka.s': ['Yüksek karbonda çıta yerine mercek biçimli plakalar oluşur. İlk plakalar taneyi boydan boya geçebilir, yani en uzunu tane kadardır (~{d} µm); sonrakiler aralarda kalıp kısalır.', 'At high carbon, lens-shaped plates form instead of laths. The first plates can cross the whole grain, so the longest is about the grain size (~{d} µm); later ones fit in between and are shorter.'],
  'mh.paket': ['Paket boyutu', 'Packet size'], 'mh.paket.s': ['Tane büyüdükçe paket de büyür. Kaynak: %0,2 C\'lu çeliklerde ölçüm (Morito, ISIJ Int. 2005); başka karbonda kabacadır.', 'The packet grows with the grain. Source: measured on 0.2% C steels (Morito, ISIJ Int. 2005); rough for other carbon contents.'],
  'mh.cita': ['Çıta kalınlığı', 'Lath thickness'], 'mh.cita.s': ['Ölçülen değer; tane boyutuyla değişmez (aynı kaynak). Yani bir pakette yan yana kabaca {n} çıta sığar. Resimde çıtalar seçilsin diye biraz daha kalın çizilir.', 'Measured value; it does not change with grain size (same source). So roughly {n} laths fit side by side in one packet. They are drawn slightly thicker so that you can see them.'],
  'mh.ms': ['Martenzitin başladığı sıcaklık', 'Martensite start temperature'], 'mh.ms.ara': ['%0,3–0,5 C arasında Andrews ve van Bohemen bağıntılarının karışımı', 'Between 0.3 and 0.5% C, a blend of the Andrews and van Bohemen relations'],
  'mh.ms.and': ['Kaynak: Andrews 1965', 'Source: Andrews 1965'], 'mh.ms.boh': ['Kaynak: van Bohemen 2012', 'Source: van Bohemen 2012'], 'mh.ms.C': ['Östenitte çözünmüş karbon: {C}', 'Carbon dissolved in the austenite: {C}'],
  'mh.ms.eksik': ['Bu karbon {T} sertleştirme sıcaklığı içindir. Seçtiğin sıcaklıkta karbürler daha çok çözünür; gerçekte Ms daha düşük, kalıntı östenit daha çok çıkar.', 'This carbon is for the hardening temperature, {T}. At the selected temperature more carbide dissolves, so in reality Ms is lower and there is more retained austenite.'],
  'mh.kal': ['Dönüşmeden kalan östenit', 'Austenite left untransformed'], 'mh.kal.s': ['Soğurken martenzite dönmeyen östenitin, 20 °C\'de kalan payı. Kaynak: Koistinen–Marburger, k: van Bohemen 2012. CCT resminde, martenzitten önce oluşan beynit ve perlit payı ayrıca düşülür.', 'Share of the remaining austenite that is still not martensite at 20 °C. Source: Koistinen–Marburger, k: van Bohemen 2012. In the CCT result, bainite and pearlite formed before martensite are taken off first.'],
  'mh.cct': ['Oluşan yapıların payı', 'Shares of the structures formed'], 'mh.cct.f': ['her sıcaklık adımında dönüşen pay toplanır', 'the share transformed at each temperature step is added up'],
  'mh.cct.s': ['CCT kartındaki hesap (Li ve ark. 1998 bağıntıları). Sonuç: {p}', 'The calculation on the CCT card (relations of Li et al. 1998). Result: {p}'],
  'mh.bey': ['Beynit nasıl oluşur?', 'How does bainite form?'], 'mh.bey.s': ['Martenzitten daha yavaş soğumada, daha yüksek sıcaklıkta oluşur. Ferrit çıtaları büyürken karbon dışarı atılır ve çıtaların arasında ince karbür olarak kalır. Çıta boyutu için burada formül kullanılmıyor, çizim temsilidir.', 'It forms on slower cooling and at a higher temperature than martensite. As the ferrite laths grow, carbon is pushed out and stays between them as fine carbide. No size formula is used here; the drawing is schematic.'],
  'mh.lamel': ['Perlitte iki tabaka arası', 'Spacing of the pearlite layers'], 'mh.lamel.s': ['ΔT, dönüşümün A1\'in kaç °C altında olduğudur ({dT} °C kabul edildi). Hızlı soğudukça ΔT artar, tabakalar incelir.', 'ΔT is how far below A1 the transformation happens ({dT} °C assumed). Faster cooling raises ΔT and makes the layers thinner.'],
  'mh.perlit': ['Perlit payı', 'Pearlite share'], 'mh.perlit.s': ['Kaldıraç kuralı; {we} bu çeliğin ötektoid karbonu.', 'Lever rule; {we} is the eutectoid carbon of this steel.'],
  'mh.cr': ['ferrit % = −20,93 + 4,01·Cr_eş − 5,6·Ni_eş + 0,016·T = <b>{f}</b>', 'ferrite % = −20.93 + 4.01·Cr_eq − 5.6·Ni_eq + 0.016·T = <b>{f}</b>'],
  'mh.diger': ['Payların kaynağı', 'Where the shares come from'], 'mh.diger.ferrit': ['Karbon o kadar az ki perlit oluşmaz; yapı ferrittir. Tane boyutu bu resimde temsilidir, sıcaklıkla büyümesi ilk resimde hesaplanır.', 'There is so little carbon that no pearlite forms; the structure is ferrite. The grain size in this picture is schematic; its growth with temperature is calculated for the first picture.'],
  'mh.diger.pas': ['{T} için faz dengesi hesabından (CALPHAD): {p}.', 'From the phase equilibrium calculation for {T} (CALPHAD): {p}.'], 'mh.diger.tk': ['Tane ve karbür boyutu bu resimde temsilidir.', 'Grain and carbide size in this picture are schematic.'], 'mh.diger.k': ['Karbürlerin boyutu temsilidir.', 'The size of the carbides is schematic.'],
  'mh.diger.dub': ['{T} için IMOA dubleks kılavuzundaki bağıntı: {p}. Tane boyutu bu resimde temsilidir.', 'The relation in the IMOA duplex guide, for {T}: {p}. The grain size in this picture is schematic.'],
  'mh.diger.kure': ['Karbon payından: {p}. Karbürler küreleştirilmiş sayılır; boyutları temsilidir.', 'From the carbon content: {p}. The carbides are taken as spheroidized; their size is schematic.'],
  'mh.sn': ['{s} saniye', '{s} seconds'], 'mh.dk': ['{s} dakika', '{s} minutes'], 'mh.saat': ['{s} saat', '{s} hours'],
});
const MikroHesap = (() => {
  const f = (x, k = 0) => fmt(x, k), us = (x) => `<sup>${x}</sup>`;
  const satir = (ad, formul, aciklama) => `<div class="mh-s"><b>${ad}</b>${formul ? `<div class="mh-f">${formul}</div>` : ''}${aciklama ? `<p>${aciklama}</p>` : ''}</div>`;
  const buyuk = (s) => (/^[α-ω]/.test(s) ? s.charAt(0) : s.charAt(0).toLocaleUpperCase(DIL)) + s.slice(1);
  const kisa = (d) => f(d, d < 10 ? 1 : 0);
  /** Tane boyutu formülü, sayılar yerine konmuş. h: MIKRO.taneAyrinti sonucu */
  function taneSatiri(ad, h, T, dk, sureYaz, ek = '') {
    const g = t('mh.girdi', { K: f(T + 273.15), T: fmtT(T), s: sureYaz(dk) }), not = [];
    let formul;
    if (h.tur === 'lee') {
      formul = `D = ${f(76671)} · e${us('−Q/RT')} · t${us(f(0.211, 3))}`; not.push(`${g} = ${f(dk * 60)} s.`, t('mh.Q', { Q: f(h.Q) }) + '.');
      if (h.fren < 0.995) not.push(t('mh.fren', { f: f(h.fren, 2) }) + '.');
    } else if (h.tur === 'krom') { formul = `D = 57 · e${us('−(' + f(110000) + '/R)·(1/T − 1/' + f(1373) + ')')} · (t / 1 h)${us(f(0.157, 3))}`; not.push(g + '.'); }
    else if (h.tur === 'sac') { formul = `D = 25 + b · (t / 1 h)${us(f(0.28, 2))}`; not.push(g + '.', t('mh.buyume', { b: f(h.b, 0) }) + '.'); }
    else { formul = `D = ${f(1.9, 1)}·10${us('6')} · e${us(`−${f(11525)}/T`)} · (t / 1 h)${us(f(0.28, 2))}`; not.push(g + '.'); if (h.pay > 0) not.push(t('mh.serbest')); }
    if (h.sinir === 'karbur') { not.push(t('mh.zener', { d: f(h.zener, 1), f: f(h.f, 3) }) + '.'); if (h.d > h.zener * 1.01) not.push(t('mh.taban', { d: kisa(h.d) })); }
    if (h.sinir === 'aralik') not.push(t('mh.aralik', { h: kisa(h.ham), d: kisa(h.d) }));
    not.push(`<span class="soluk">${t('mh.k.' + { lee: 'lee', krom: '321', sac: 'sac', fer: 'fer' }[h.tur])}.</span>`);
    return satir(ad, `${formul} = <b>${kisa(h.d)} µm</b>`, (ek ? ek + ' ' : '') + not.join(' '));
  }
  function sinirSatirlari(d) {
    const mm = d / 1000;
    return satir(t('mh.sinir'), `S = 2 / D = 2 / ${f(mm, mm < 0.01 ? 4 : 3)} mm = <b>${f(2 / mm)} mm²/mm³</b>`, t('mh.sinir.s', { s: f(2 / mm) }))
      + satir(t('mh.no'), `G = −${f(6.644, 3)} · log₁₀(D) − ${f(3.288, 3)} = <b>${f(-6.6439 * Math.log10(mm) - 3.2877, 1)}</b>`, t('mh.no.s'));
  }
  // bantlar taneyle birlikte büyüdüğü için pay boyuta bağlı değil: tek boyda bir kez sayılır
  const ikizSatiri = (tarif, tohum) => { const m = tarif.matris?.tur ? tarif.matris : tarif, o = MIKRO.parcaPayi({ tur: 'tane', matris: 'ostenit', sicak: true, ferrit: 0, ada: 0, karbur: 0, tane: 34 }, tohum, 'ikiz') * (1 - (m.ferrit || 0)); return o > 0.002 ? satir(t('mh.ikiz'), t('mh.ikiz.f', { o: fmtP(Math.round(o * 100) / 100) }), t('mh.ikiz.s')) : ''; };
  const sureUzun = (s) => (s < 100 ? t('mh.sn', { s: f(s, s < 10 ? 1 : 0) }) : s < 5400 ? t('mh.dk', { s: f(s / 60, s < 600 ? 1 : 0) }) : t('mh.saat', { s: f(s / 3600, 1) }));

  function msSatiri(C, a, ek) {
    const el = (k) => Object.entries(k).filter(([e]) => a[e] > 0).map(([e, x]) => ` − ${f(x, x % 1 ? 1 : 0)}·${f(a[e], 2)}<small>${e}</small>`).join('');
    const son = ` = <b>${f(MIKRO.ms(C, a))} °C</b>`, cC = `${f(C, 2)}<small>C</small>`;
    const and = `Ms = 539 − 423·${cC}${el({ Mn: 30.4, Ni: 17.7, Cr: 12.1, Mo: 7.5 })}`, boh = `Ms = 565 − 600·(1 − e${us(`−${f(0.96, 2)}·C`)})${el({ Mn: 31, Si: 13, Cr: 10, Ni: 18, Mo: 12 })}`;
    const cz = t('mh.ms.C', { C: fmtC(C) }) + '. ' + ek;
    return C <= 0.3 ? satir(t('mh.ms'), and + son, cz + t('mh.ms.and') + '.') : C >= 0.5 ? satir(t('mh.ms'), boh + son, cz + t('mh.ms.boh') + '.')
      : satir(t('mh.ms'), `${and}<br>${boh}<br>Ms${son}`, cz + t('mh.ms.ara') + '.');
  }
  /** r: kart.js'teki resim · g: { T, dk, C, a, sureYaz, tohum, miktar, on: { T, dk, d, h, neden }, cap, we } → HTML */
  function yaz(r, g) {
    if (r.bos || !r.tarif) return '';
    const parca = r.tarif.parcalar ? r.tarif.parcalar.map((q) => q.tarif) : [r.tarif], bul = (tur) => parca.find((q) => q.tur === tur);
    let h = '';
    if (r.denge && r.simge === 'sicak') {
      const ost = r.denge.some(([k]) => k === 'G');
      if (r.tane) h += taneSatiri(t('mh.tane'), MIKRO.taneAyrinti(r.tarif, g.T, g.C, g.a, g.dk), g.T, g.dk, g.sureYaz) + sinirSatirlari(r.tane) + (ost ? ikizSatiri(r.tarif, g.tohum) : '');
      else h += satir(t('mh.cokfaz'), '', t('mh.cokfaz.s'));
      if (r.denge.length > 1 || KAYNAK.alt) h += satir(t('mh.pay'), t(KAYNAK.alt ? 'mh.pay.cal' : 'mh.pay.kal'), t(KAYNAK.alt ? 'mh.pay.cal.s' : 'mh.pay.kal.s', { p: g.miktar }));
      return h;
    }
    if (r.hiz) h += satir(t('mh.hiz'), `(800 − 500) °C / ${f(300 / r.hiz, 300 / r.hiz < 10 ? 1 : 0)} s = <b>${CctKarti.hizYaz(r.hiz)} °C/s</b>`, t(st.ortam === 'firin' ? 'mh.hiz.firin' : 'mh.hiz.s', { s: sureUzun(300 / r.hiz), cap: f(g.cap) }));
    if (r.oran) h += satir(t('mh.cct'), t('mh.cct.f'), t('mh.cct.s', { p: CctKarti.yapiYaz(r.oran) }));
    if (g.on && (bul('martenzit') || bul('beynit') || (r.tarif.tur === 'tane' && r.tarif.matris === 'ostenit') || parca.some((q) => q.pro === 'sementit'))) {
      h += taneSatiri(t('mh.onTane'), g.on.h, g.on.T, g.on.dk, g.sureYaz, t('mh.on.' + g.on.neden, { T: fmtT(g.on.T), s: g.sureYaz(g.on.dk) }) + (r.oran ? ' ' + t('mh.cap') : ''));
      if (r.tarif.tur === 'tane') h += sinirSatirlari(g.on.d) + ikizSatiri(r.tarif, g.tohum);
    }
    const m = bul('martenzit');
    if (m) {
      const D = m.tane || 34;
      if (m.cita > 0) {
        const p = MIKRO.paketBoyu(D), kucuk = p < 0.34 * D + 5.93;
        h += satir(t('mh.nasil'), '', t('mh.nasil.s')) + satir(t('mh.paket'), (kucuk ? `d = ${f(0.75, 2)} · D` : `d = ${f(0.34, 2)} · D + ${f(5.94, 2)}`) + ` = <b>${kisa(p)} µm</b>`, t('mh.paket.s')) + satir(t('mh.cita'), `<b>~${f(0.2, 1)} µm</b>`, t('mh.cita.s', { n: f(Math.round(p / 0.2 / 5) * 5) }));
      }
      if (m.cita < 1) h += satir(buyuk(t('mk.ad.plaka')), '', t('mh.plaka.s', { d: kisa(D) }));
      if (g.ms) h += msSatiri(g.ms.C, g.ms.a, g.on && g.on.neden === 'secili' && g.C - g.ms.C > 0.02 ? t('mh.ms.eksik', { T: fmtT(g.ms.T) }) + ' ' : '') + satir(t('mh.kal'), `e${us('−k·(Ms − 20)')} = e${us(`−${f(MIKRO.kmKatsayi(g.ms.C, g.ms.a), 4)}·(${f(MIKRO.ms(g.ms.C, g.ms.a))} − 20)`)} = <b>${fmtP(MIKRO.kalinti(g.ms.C, g.ms.a))}</b>`, t('mh.kal.s'));
    }
    if (bul('beynit')) h += satir(t('mh.bey'), '', t('mh.bey.s'));
    const p = bul('perlit');
    if (p && !p.kure && p.perlit > 0.0005) {
      h += satir(t('mh.lamel'), `S = ${f(8.02, 2)} / ΔT = <b>${f(p.aralik, 2)} µm</b>`, t('mh.lamel.s', { dT: f(8.02 / p.aralik) }));
      if (!r.oran && p.pro && g.we) h += satir(t('mh.perlit'), (p.pro === 'ferrit' ? `(${f(g.C, 2)} − ${f(0.01, 2)}) / (${f(g.we, 2)} − ${f(0.01, 2)})` : `(${f(6.67, 2)} − ${f(g.C, 2)}) / (${f(6.67, 2)} − ${f(g.we, 2)})`) + ` = <b>${fmtP(p.perlit)}</b>`, t('mh.perlit.s', { we: fmtC(g.we) }));
    }
    const q = r.tarif;
    if (q.tur === 'dubleks') h += satir(t('mh.diger'), t('mh.cr', { f: f(q.ferrit * 100) }), t('mh.diger.dub', { T: fmtT(q.T), p: g.miktar }));
    else if (q.tur === 'tane' && q.T) h += satir(t('mh.diger'), '', t('mh.diger.pas', { T: fmtT(q.T), p: g.miktar }) + (!g.on || q.matris !== 'ostenit' ? ' ' + t('mh.diger.tk') : q.karbur > 0.0005 ? ' ' + t('mh.diger.k') : ''));
    else if (p && p.kure) h += satir(t('mh.diger'), '', t('mh.diger.kure', { p: g.miktar }));
    else if (p && p.perlit <= 0.0005) h += satir(t('mh.diger'), '', t('mh.diger.ferrit'));
    return h;
  }

  /** Yuvarlak çubuğun kesiti: resmin çizildiği yer sarı. yer: 'yuzey' | 'cekirdek' | 'tum'; sinir: iki yapının ayrıldığı derinlik / yarıçap */
  function kesitSvg(yer, sinir = 0.2) {
    const R = 25, s = Math.min(0.85, Math.max(0.14, sinir)), ic = R * (1 - s);
    const sari = 'var(--vurgu)', bos = 'var(--yuzey-2)';
    const dolu = yer === 'tum' ? `<circle cx="28" cy="28" r="${R}" fill="${sari}"/>`
      : yer === 'yuzey' ? `<circle cx="28" cy="28" r="${R}" fill="${sari}"/><circle cx="28" cy="28" r="${ic}" fill="${bos}"/>`
        : `<circle cx="28" cy="28" r="${R}" fill="${bos}"/><circle cx="28" cy="28" r="${Math.max(4, ic)}" fill="${sari}"/>`;
    const nokta = yer === 'cekirdek' ? 28 : 28 - R + R * s / 2;
    return `<svg class="mk-kesit" viewBox="0 0 56 56" aria-hidden="true">${dolu}<circle cx="28" cy="28" r="${R}" fill="none" stroke="var(--metin)" stroke-width="1.4"/><circle cx="28" cy="${nokta}" r="2.4" fill="var(--yuzey)" stroke="var(--metin)" stroke-width="1.4"/></svg>`;
  }
  return { yaz, kesitSvg };
})();
