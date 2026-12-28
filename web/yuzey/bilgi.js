'use strict';
/* Yüzey sertleştirme ekranının bilgi pencereleri: çeliğe hangi yöntem neden uyar, silindir ile levha neden ayrı, soğutma ortamları ne kadar farklı.
   Metin çeliğin bileşiminden, sayılar Sertlestirme hesabından gelir; sayfaya dokunmaz: her işlev { baslik, html } verir. */
window.YuzeyBilgi = (() => {
  sozlukEkle({
    'yb.yontem': ['{ad}: hangi yöntem uygun?', '{ad}: which process suits it?'], 'yb.yontem.genel': ['Hangi yöntem hangi çeliğe uyar?', 'Which process suits which steel?'],
    'yb.uygun': ['Uygun', 'Suitable'], 'yb.sinir': ['Sınırda', 'Borderline'], 'yb.degil': ['Uygun değil', 'Not suitable'],
    'yb.nit': ['Nitrürleme', 'Nitriding'], 'yb.kn': ['Karbonitrürleme', 'Carbonitriding'],
    'yb.hesapYok': ['Program bunu hesaplamıyor.', 'Not calculated in this program.'],
    'yb.giris': ['Yöntemler çeliği iki ayrı yoldan sertleştirir. Karbürleme, karbonitrürleme ve nitrürleme yüzeye dışarıdan <b>karbon ya da azot ekler</b>. İndüksiyon ve alev hiçbir şey eklemez; çelikte <b>zaten olan karbonu</b> kullanır, yalnız yüzeyi ısıtıp su verir.', 'The processes harden steel in two different ways. Carburizing, carbonitriding and nitriding <b>add carbon or nitrogen</b> to the surface. Induction and flame add nothing; they use the carbon <b>already in the steel</b> and only heat and quench the surface.'],
    'yb.bilesim': ['Kararı veren değerler: {l}', 'Values that decide: {l}'],
    'yb.sec': ['Uygun olmayan yöntemi de seçebilirsin; program yine hesaplar ve sonucu gösterir. Sınırlar genel mühendislik kuralıdır, kesin karar çeliğin veri sayfasıyla verilir.', 'You can still select an unsuitable process; the program calculates it and shows the result. The limits are general engineering rules; the data sheet of the steel decides.'],
    'yb.sec.yok': ['Bu çeliğin bileşimi, programdaki sertlik bağıntılarının sınandığı aralığın dışında. Bu yüzden burada hiçbir yöntem için sertlik hesaplanmaz; yukarıdaki değerlendirme genel mühendislik kuralıdır, kesin karar çeliğin veri sayfasıyla verilir.', 'The composition of this steel is outside the range the hardness equations were checked for, so no hardness is calculated here for any process. The assessment above follows general engineering rules; the data sheet of the steel decides.'],
    'yb.k.uygun': ['Karbonu düşük ({C}). Yüzeye karbon verilince yalnız yüzey sertleşir, çekirdek tok kalır.', 'Its carbon is low ({C}). When carbon is added only the surface hardens; the core stays tough.'],
    'yb.k.alasimsiz': [' Alaşımsız olduğu için çekirdeği yumuşak kalır ve yüzeyi suda soğutmak gerekebilir.', ' Being unalloyed, its core stays soft and the surface may need a water quench.'],
    'yb.k.sinir': ['Karbonu ({C}) alışılmış %0,25 sınırının biraz üstünde. Yapılabilir ama çekirdek de sertleşir, tokluk düşer.', 'Its carbon ({C}) is slightly above the usual 0.25 % limit. Possible, but the core hardens too and loses toughness.'],
    'yb.k.degil': ['Karbonu zaten yüksek ({C}). Su verilince çekirdek de sertleşir; sert yüzey ve tok çekirdek ayrımı kaybolur.', 'Its carbon is already high ({C}). The core hardens on quenching too, so the contrast of hard surface and tough core is lost.'],
    'yb.k.pas': ['Kromu çok yüksek ({Cr}). Yüzeydeki krom oksit karbonun girmesini engeller; giren karbon da kromu karbüre bağlar ve paslanmazlık azalır. Paslanmaza özel düşük sıcaklıklı yöntemler ayrıdır.', 'Its chromium is very high ({Cr}). The chromium oxide on the surface blocks carbon, and the carbon that enters ties up chromium as carbide and lowers corrosion resistance. Special low-temperature processes for stainless steel are a separate matter.'],
    'yb.kn.uygun': ['Karbürlemenin azot da verilen, daha düşük sıcaklıkta yapılan ince tabakalı hâli (çoğunlukla 1 mm’nin altında). Düşük karbonlu, az alaşımlı küçük parçalara uyar; bu çelik öyle.', 'A thin-case variant of carburizing (usually below 1 mm) that also adds nitrogen at a lower temperature. It suits small parts of low-carbon, lean steel, as here.'],
    'yb.kn.sinir': ['Yapılabilir ama asıl faydası alaşımsız çeliktedir: azot sertleşmeyi kolaylaştırır. Bu çelik alaşımıyla zaten sertleştiği için genelde karbürleme seçilir.', 'Possible, but its main benefit is in unalloyed steel, where nitrogen improves hardenability. This steel hardens well thanks to its alloying, so carburizing is the usual choice.'],
    'yb.kn.degil': ['Karbürlemeyle aynı sebep: {n}', 'Same reason as carburizing: {n}'],
    'yb.n.uygun': ['Azotla sert nitrür kuran elementleri var ({l}). 500–550 °C civarında yapılır, su verme gerekmez, parça az çarpılır.', 'It contains elements that form hard nitrides ({l}). Done at about 500–550 °C, with no quench and little distortion.'],
    'yb.n.sinir': ['Nitrür kuran elementi az ({l}). Tabaka oluşur ama sertliği asıl nitrürleme çeliklerinden düşük kalır.', 'It has few nitride formers ({l}). A case forms but is softer than in true nitriding steels.'],
    'yb.n.degil': ['Azotla sert nitrür kuran element (Al, Cr, Mo, V) neredeyse yok. Yüzeyde ince ve kırılgan bir demir nitrür tabakası oluşur, altı sertleşmez. Böyle çeliğe aşınma için nitrokarbürleme yapılır.', 'It has almost no elements that form hard nitrides (Al, Cr, Mo, V). Only a thin, brittle iron nitride layer forms and the steel below does not harden. Such steels are nitrocarburized for wear instead.'],
    'yb.n.pas': ['Kromu yüksek ({Cr}) olduğu için çok sert ama ince bir tabaka oluşur. Önce yüzeydeki oksit kaldırılmalıdır; sertleşen yüzeyin paslanmazlığı da düşer.', 'With its high chromium ({Cr}) a very hard but thin case forms. The surface oxide must be removed first, and the hardened surface loses corrosion resistance.'],
    'yb.n.menevis': [' Parça önce ıslah edilir. Nitrürleme sıcaklığının altında temperlenmiş çelik bu sırada yumuşar.', ' The part is quenched and tempered first. Steel tempered below the nitriding temperature softens during the process.'],
    'yb.i.uygun': ['Karbonu yeterli ({C}): yüzey ısıtılıp hızla soğutulunca martenzite döner, çekirdek ısınmadığı için değişmez.', 'It has enough carbon ({C}): the heated surface turns to martensite on quenching, while the cool core does not change.'],
    'yb.i.orta': ['Karbonu ({C}) alışılmış %0,35–0,55 aralığının biraz altında: sertleşir ama yüzey sertliği sınırlı kalır{h}.', 'Its carbon ({C}) is slightly below the usual 0.35–0.55 % range: it hardens, but surface hardness is limited{h}.'],
    'yb.i.dusuk': ['Karbonu düşük ({C}). Martenzitin sertliğini karbon belirler; bu çeliğin yüzeyi tamamen martenzit olsa bile pek sertleşmez{h}. Önce karbon vermek (karbürleme) gerekir.', 'Its carbon is low ({C}). Carbon sets the hardness of martensite, so even a fully martensitic surface gains little{h}. Carbon must be added first (carburizing).'],
    'yb.i.hv': [' (en çok ~{h} HV)', ' (at most ~{h} HV)'],
    'yb.i.yuksek': ['Karbonu yüksek ({C}): çok sertleşir ama çatlama tehlikesi artar. Kısa ısıtmada karbürler tam çözünmeyebilir.', 'Its carbon is high ({C}): it hardens strongly but the risk of cracking rises. Carbides may not dissolve fully in a short heating.'],
    'yb.i.pas': ['Martenzitik paslanmaz: sertleşebilir, ama krom karbürleri yavaş çözündüğü için daha yüksek sıcaklık ve daha uzun ısıtma ister. Program bu çeliğin sertliğini hesaplamaz.', 'Martensitic stainless: it can harden, but its chromium carbides dissolve slowly, so it needs a higher temperature and longer heating. The program does not calculate its hardness.'],
    'yb.i.yok': ['Bu çelik ısıtılıp soğutulunca martenzite dönmez ({s}). Isıtıp su vermek yüzeyi sertleştirmez.', 'This steel does not turn to martensite on heating and cooling ({s}). Heating and quenching does not harden its surface.'],
    'yb.s.solution_annealing': ['östenitik ya da dubleks yapı oda sıcaklığında da kalır', 'its austenitic or duplex structure is stable down to room temperature'], 'yb.s.ferritic': ['yapısı ferrit olarak kalır', 'its structure stays ferritic'],
    'yb.s.maraging': ['sertliğini karbondan değil yaşlandırmadan alır', 'it gets its hardness from ageing, not carbon'], 'yb.s.no_transformation': ['östenit dönüşümü yok', 'it has no austenite transformation'],
    'yb.a.fark': [' Alevde ısı indüksiyondakinden daha derine yayılır ve sıcaklığı denetlemek daha zordur; iri parçalar için uygundur.', ' With a flame the heat spreads deeper than with induction and temperature is harder to control; it suits large parts.'],
    'yb.a.ince': [' Bu parça ({b} mm) alev için ince: boydan boya ısınabilir.', ' This part ({b} mm) is thin for a flame: it may heat right through.'],
    'yb.a.catlak': [' Alaşımı yüksek olduğundan suda çatlayabilir; yağ ya da polimer daha güvenlidir.', ' Being highly alloyed it may crack in water; oil or polymer is safer.'],
    'yb.parca': ['Silindir ile levha arasındaki fark', 'Round bar and plate: the difference'],
    'yb.parca.1': ['<b>Silindir</b> uzun, yuvarlak çubuktur ve çepeçevre her yandan soğur. <b>Levha</b>, eni ve boyu kalınlığından çok büyük düz parçadır; yalnız iki geniş yüzünden soğur.', 'A <b>round bar</b> is long and round and cools from all around. A <b>plate</b> is flat, much wider and longer than it is thick, and cools only from its two wide faces.'],
    'yb.parca.2': ['Aynı ölçüde silindirin hacmine göre yüzeyi <b>iki kat</b> fazladır (silindirde 4/çap, levhada 2/kalınlık). Isı daha kolay çıkar, içi daha hızlı soğur. Bu yüzden programda iki ayrı seçenek var.', 'For the same size a round bar has <b>twice</b> the surface per volume (4/diameter against 2/thickness). Heat escapes more easily and the inside cools faster. That is why the program offers both.'],
    'yb.parca.tablo': ['{b} mm, {o} ile: ikisi yan yana', '{b} mm with {o}: side by side'],
    'yb.parca.es': ['Bu soğutmada {b} mm çaplı silindirin merkezi, yaklaşık <b>{e} mm</b> kalınlığındaki levhanın merkezi kadar hızlı soğur.', 'With this quench the centre of a {b} mm round bar cools as fast as the centre of a plate about <b>{e} mm</b> thick.'],
    'yb.parca.ince': ['Yağ gibi yavaş ortamda fark yüzeyde de görülür. Su gibi hızlı ortamda yüzeyde küçülür, içeride kalır.', 'In a slow quenchant such as oil the difference shows at the surface too. In a fast one such as water it shrinks at the surface but remains inside.'],
    'yb.sog': ['Su, yağ ve polimer arasındaki fark', 'Water, oil and polymer: the difference'],
    'yb.sog.1': ['Aynı parça ve aynı ayarlarla, yalnız soğutma ortamı değiştirilerek hesaplandı:', 'Calculated for the same part and settings, changing only the quenchant:'],
    'yb.sog.ayni': ['Bu çelikte ve bu ölçüde üç ortam da neredeyse aynı sertliği veriyor: çelik kolay sertleşiyor. En yavaşı yeterliyse o seçilir, çünkü çatlama ve çarpılma azalır.', 'For this steel and size all three give almost the same hardness, because the steel hardens easily. If the slowest is enough it is preferred, since it reduces cracking and distortion.'],
    'yb.sog.hizNot': ['Soğuma hızı, 800 °C’den 500 °C’ye inerken saniyede kaç derece soğuduğudur; parçanın tamamı {T} °C’den soğutulmuş sayılır.', 'The cooling rate is the average from 800 °C to 500 °C, with the whole part quenched from {T} °C.'],
    'yb.sog.su': ['En yaygın hızlı ortam. Sıcaklık 300 °C’nin altına inince de hızlı soğutur; martenzit bu sırada oluştuğu için çatlama ve çarpılma tehlikesi yüksektir.', 'The most common fast quenchant. It stays fast below 300 °C, where martensite forms, so the risk of cracking and distortion is high.'],
    'yb.sog.yag': ['Suya göre yavaştır. 300 °C’nin altında iyice yavaşlar; çatlama tehlikesi en az olan ortamdır. Alaşımsız çelikte yetmeyebilir.', 'Slower than water. It slows down strongly below 300 °C, so the risk of cracking is lowest. It may be too slow for unalloyed steel.'],
    'yb.sog.polimer': ['Suya polimer (PAG) katılır; hızı derişiklikle ayarlanır. Buradaki değerler ince çözeltinin <b>fıskiyeyle püskürtülmesi</b> içindir; bu yüzden düşük sıcaklıkta karıştırılan sudan bile hızlı olabilir. Banyoda daldırarak ya da daha derişik çözeltiyle yavaşlar.', 'Polymer (PAG) is added to water; the concentration sets the speed. The values here are for a thin solution <b>applied as a spray</b>, so at low temperature it can even be faster than agitated water. Immersion or a stronger solution is slower.'],
    'yb.sog.olcu': ['Kullanılan ölçüm', 'Measurement used'], 'yb.sog.kaynak': ['Kaynaklar: su, ISIJ Int. 54 (2014) 1396; yağ, Aronsson Rindby ve Sahlin, Chalmers (2012); polimer, Mater. Res. Express 11 (2024) 016515.', 'Sources: water, ISIJ Int. 54 (2014) 1396; oil, Aronsson Rindby and Sahlin, Chalmers (2012); polymer, Mater. Res. Express 11 (2024) 016515.'],
    'yb.t.yuzey': ['Yüzeyin soğuması', 'Cooling at the surface'], 'yb.t.merkez': ['Merkezin soğuması', 'Cooling at the centre'], 'yb.t.kat': ['Yüzey alanı / hacim', 'Surface / volume'],
    'yb.t.yhv': ['Yüzey sertliği', 'Surface hardness'], 'yb.t.chv': ['Çekirdek sertliği', 'Core hardness'], 'yb.t.d': ['Sertleşme derinliği', 'Hardened depth'],
    'yb.hesapsiz': ['Bu çeliğin sertliği hesaplanamadığı için burada yalnız soğuma hızları var.', 'Hardness cannot be calculated for this steel, so only cooling rates are shown.'],
    'yb.grafik': ['Grafikler nasıl okunur?', 'How to read the graphs'],
    'yb.grafik.h': ['<p>Yatay eksen, yüzeyden içeri doğru derinliktir.</p><p>Sertlik grafiğindeki çizgi en olası değer, <b>gölge</b> gerçek ölçümün düşmesi beklenen aralıktır.</p><p>Yatay kesik çizgi sertleşme sınırıdır; dikey çizgi, sertliğin bu sınıra indiği derinliktir.</p><p>Grafiğin üstünde gezince o derinliğin değerleri yazar. Basınca o derinlik seçilir; alttaki resim ve CCT diyagramı da ona göre değişir.</p>', '<p>The horizontal axis is depth from the surface inward.</p><p>In the hardness graph the line is the most likely value and the <b>shading</b> is the range where a real measurement is expected.</p><p>The horizontal dashed line is the hardness limit; the vertical line is the depth where hardness falls to it.</p><p>Move over a graph to read the values at that depth. Press to select a depth; the picture and CCT diagram below follow it.</p>'],
  });
  const say = (n, d = 0) => Number(n).toLocaleString(YEREL, { minimumFractionDigits: d, maximumFractionDigits: d });
  const yz = (f, d = 0) => (DIL === 'tr' ? '%' + say(f, d) : say(f, d) + '%');
  const hizYaz = (v) => (v == null ? '—' : `${say(v, v < 1 ? 2 : v < 10 ? 1 : 0)} °C/s`);
  const DONUSUMSUZ = ['solution_annealing', 'ferritic', 'maraging', 'no_transformation'];

  const kapsamda = (b) => !Cct.hesapla(b, { hiz_C_s: 1000, adim: 2 }).uyarilar.some((u) => u.kod === 'bilesim_disi');
  /** Çeliğin bileşimine göre yöntemlerin durumu. rejim: çelik sınıfı kodu (rejim.mode) ya da null.
      çıktı: [{ k, durum: 'uygun'|'sinir'|'degil', neden, hesap: programda hesaplanıyor mu }] */
  function degerlendir({ bilesim: b, rejim = null, boy = 25 }) {
    const { C = 0, Cr = 0, Mo = 0, Ni = 0, V = 0, Al = 0, Mn = 0 } = b, pas = Cr >= 10.5, donmez = DONUSUMSUZ.includes(rejim), v = { C: yz(C, 2), Cr: yz(Cr, 1) }, alasimsiz = Cr + Mo + Ni < 0.4;
    const hv = kapsamda(b) ? t('yb.i.hv', { h: say(Math.round(Cct.hesapla(b, { hiz_C_s: 1000, adim: 2 }).HV / 10) * 10) }) : '';
    const l = [];
    const kar = pas ? ['degil', t('yb.k.pas', v)] : rejim === 'solution_annealing' || rejim === 'no_transformation' || rejim === 'maraging' ? ['degil', t('yb.i.yok', { s: t('yb.s.' + rejim) })]
      : C <= 0.25 ? ['uygun', t('yb.k.uygun', v) + (alasimsiz ? t('yb.k.alasimsiz') : '')] : C <= 0.3 ? ['sinir', t('yb.k.sinir', v)] : ['degil', t('yb.k.degil', v)];
    l.push({ k: 'karburleme', durum: kar[0], neden: kar[1], hesap: true });
    l.push({ k: 'kn', hesap: false, ...(kar[0] !== 'uygun' ? { durum: kar[0], neden: t('yb.kn.degil', { n: kar[1] }) } : alasimsiz ? { durum: 'uygun', neden: t('yb.kn.uygun') } : { durum: 'sinir', neden: t('yb.kn.sinir') }) });
    // nitrür kuranlar: alüminyum en etkilisi; Cr–Mo'lu ıslah çelikleri de (42CrMo4, 31CrMoV9) bu işe uygundur
    const kuran = [['Al', Al, 0.3], ['Cr', Cr, 0.3], ['Mo', Mo, 0.1], ['V', V, 0.05]].filter(([, x, en]) => x >= en).map(([e, x]) => `${e} ${yz(x, 2)}`).join(', ');
    const nit = pas ? ['sinir', t('yb.n.pas', v)] : Al >= 0.7 || Cr >= 0.9 ? ['uygun', t('yb.n.uygun', { l: kuran }) + t('yb.n.menevis')] : kuran ? ['sinir', t('yb.n.sinir', { l: kuran }) + t('yb.n.menevis')] : ['degil', t('yb.n.degil')];
    l.push({ k: 'nit', durum: nit[0], neden: nit[1], hesap: false });
    const isi = donmez ? ['degil', t('yb.i.yok', { s: t('yb.s.' + rejim) })] : pas ? [C < 0.1 ? 'degil' : 'sinir', C < 0.1 ? t('yb.i.dusuk', { ...v, h: '' }) : t('yb.i.pas')]
      : C < 0.3 ? ['degil', t('yb.i.dusuk', { ...v, h: hv })] : C < 0.35 ? ['sinir', t('yb.i.orta', { ...v, h: hv })] : C <= 0.6 ? ['uygun', t('yb.i.uygun', v)] : ['sinir', t('yb.i.yuksek', v)];
    l.push({ k: 'induksiyon', durum: isi[0], neden: isi[1], hesap: true });
    const ince = isi[0] !== 'degil' && boy < 15, catlak = isi[0] !== 'degil' && !pas && C >= 0.35 && Cr + Mo + Ni + Mn > 1.5;
    l.push({ k: 'alev', durum: ince && isi[0] === 'uygun' ? 'sinir' : isi[0], neden: isi[1] + (isi[0] === 'degil' ? '' : t('yb.a.fark') + (ince ? t('yb.a.ince', { b: say(boy) }) : '') + (catlak ? t('yb.a.catlak') : '')), hesap: true });
    return l;
  }
  const ad = (k) => t(k === 'nit' || k === 'kn' ? 'yb.' + k : 'ys.' + k);
  function yontem(c, boy) {
    if (!c) return { baslik: t('yb.yontem.genel'), html: `<p>${t('yb.giris')}</p><p>${t('ys.celikSec')}</p>` };
    const b = c.bilesim, onem = ['C', 'Cr', 'Mo', 'Al', 'V', 'Ni'].filter((e) => b[e] >= 0.01).map((e) => `${e} ${yz(b[e], 2)}`).join(' · ');
    return { baslik: t('yb.yontem', { ad: c.ad }), html: `<p>${t('yb.giris')}</p><p class="not-satir">${t('yb.bilesim', { l: onem })}</p>`
      + degerlendir({ ...c, boy }).map((y) => `<div class="yb-satir"><b>${ad(y.k)}</b> <span class="yb-durum yb-${y.durum}">${t('yb.' + y.durum)}</span><p>${y.neden}${y.hesap || !kapsamda(b) ? '' : ` <span class="soluk">${t('yb.hesapYok')}</span>`}</p></div>`).join('')
      + `<div class="ozet">${t(kapsamda(b) ? 'yb.sec' : 'yb.sec.yok')}</div>` };
  }

  const geo = (tip, b) => (tip === 'silindir' ? { tip, cap_mm: b } : { tip, kalinlik_mm: b });
  /** g: { boy, tip, ortam, T, hesapla({tip, ortam}) → Sertlestirme.hesapla sonucu ya da null } */
  function olc(g, tip, ortam) {
    let h = null, s = null;
    try { h = Sertlestirme.sogutma({ geometri: geo(tip, g.boy), ilkT: g.T, ortam }); } catch (e) { if (!(e instanceof RangeError)) throw e; }
    try { s = g.hesapla ? g.hesapla({ tip, ortam }) : null; } catch (e) { if (!(e instanceof RangeError)) throw e; }
    return { yuzey: h && h(0), merkez: h && h(g.boy / 2), s };
  }
  function tablo(basliklar, sutun, ek = []) {
    const hv = (n) => `${say(Math.round(n.HV / 10) * 10)} HV`, der = (s) => (s.derinlik_mm === null ? t('ys.boydan') : s.derinlik_mm === 0 ? t('ys.yok') : `${say(s.derinlik_mm, s.derinlik_mm < 10 ? 1 : 0)} mm`);
    const satir = [...ek, [t('yb.t.yuzey'), sutun.map((x) => hizYaz(x.yuzey))], [t('yb.t.merkez'), sutun.map((x) => hizYaz(x.merkez))]];
    if (sutun.every((x) => x.s)) satir.push([t('yb.t.yhv'), sutun.map((x) => hv(x.s.noktalar[0]))], [t('yb.t.chv'), sutun.map((x) => hv(x.s.cekirdek))], [t('yb.t.d'), sutun.map((x) => der(x.s))]);
    return `<table class="yb-tablo"><tr><th></th>${basliklar.map((b) => `<th>${b}</th>`).join('')}</tr>${satir.map(([a, l]) => `<tr><td>${a}</td>${l.map((x) => `<td><b>${x}</b></td>`).join('')}</tr>`).join('')}</table>`
      + (sutun.every((x) => x.s) ? '' : `<p class="not-satir">${t('yb.hesapsiz')}</p>`);
  }
  /** Merkezi, verilen çaptaki silindirin merkezi kadar hızlı soğuyan levhanın kalınlığı (mm) */
  function esLevha(g) {
    const hiz = (tip, b) => Sertlestirme.sogutma({ geometri: geo(tip, b), ilkT: g.T, ortam: g.ortam })(b / 2), hedef = hiz('silindir', g.boy);
    let a = g.boy * 0.3, b = g.boy;
    for (let i = 0; i < 9; i++) { const o = (a + b) / 2; if (hiz('levha', o) > hedef) a = o; else b = o; }
    return (a + b) / 2;
  }
  function parca(g) {
    const s = ['silindir', 'levha'], x = s.map((tip) => olc(g, tip, g.ortam)); let es = '';
    try { es = `<p>${t('yb.parca.es', { b: say(g.boy), e: say(esLevha(g)) })}</p>`; } catch (e) { if (!(e instanceof RangeError)) throw e; }
    return { baslik: t('yb.parca'), html: `<p>${t('yb.parca.1')}</p><p>${t('yb.parca.2')}</p><h4>${t('yb.parca.tablo', { b: say(g.boy), o: t('ys.' + g.ortam).toLocaleLowerCase(DIL) })}</h4>`
      + tablo(s.map((k) => t('ys.' + k)), x, [[t('yb.t.kat'), [4, 2].map((k) => `${say(k / g.boy, 2)} mm⁻¹`)]]) + es + `<p>${t('yb.parca.ince')}</p><p class="not-satir">${t('yb.sog.hizNot', { T: say(g.T) })}</p>` };
  }
  function sogutma(g) {
    const s = ['su', 'yag', 'polimer'], x = s.map((o) => olc(g, g.tip, o)), yakin = (f) => Math.max(...x.map(f)) - Math.min(...x.map(f)) < 40;
    const ayni = x.every((q) => q.s && !q.s.guvenilmez && q.s.derinlik_mm !== 0) && yakin((q) => q.s.noktalar[0].HV) && yakin((q) => q.s.cekirdek.HV);
    return { baslik: t('yb.sog'), html: `<p>${t('yb.sog.1')} <b>${t('ys.' + g.tip)}, ${g.tip === 'silindir' ? 'Ø' : ''}${say(g.boy)} mm</b></p>` + tablo(s.map((k) => t('ys.' + k)), x)
      + (ayni ? `<p>${t('yb.sog.ayni')}</p>` : '') + `<p class="not-satir">${t('yb.sog.hizNot', { T: say(g.T) })}</p>` + s.map((k) => `<h4>${t('ys.' + k)}</h4><p>${t('yb.sog.' + k)}</p><p class="not-satir">${t('yb.sog.olcu')}: ${t('ys.ortam.' + k)}</p>`).join('') + `<p class="not-satir">${t('yb.sog.kaynak')}</p>` };
  }
  const grafik = () => ({ baslik: t('yb.grafik'), html: t('yb.grafik.h') });
  const kesit = () => ({ baslik: t('ys.kesit'), html: `<p>${t('ys.3b.not')}</p>` });
  const mikro = () => ({ baslik: t('ys.m.baslik'), html: `<p>${t('ys.m.not')}</p>` });
  return { degerlendir, yontem, parca, sogutma, grafik, kesit, mikro };
})();
