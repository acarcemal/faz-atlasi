'use strict';
/* Kristal yapısı kartı: diyagramın yanındaki pencerede, seçili noktadaki fazların birim hücresini atom atom gösterir.
   Faz adına basınca açılır ([data-kristal="G"]). Atomların yerleşimi model.js'ten gelir. */
sozlukEkle({
  'kf.buyut': ['Büyük modeli aç', 'Open the large model'],
  'kr.baslik': ['Kristal yapısı', 'Crystal structure'], 'kr.kapat': ['Kapat', 'Close'],
  'kr.ac': ['{ad}: atomların dizilişini göster', '{ad}: show how the atoms are arranged'],
  'kr.nokta': ['{ad} · {C} C · {T}', '{ad} · {C} C · {T}'], 'kr.fec': ['Alaşımsız Fe–C', 'Unalloyed Fe–C'],
  'kr.buNokta': ['Bu noktada', 'At this point'], 'kr.hizli': ['Hızlı soğuyunca', 'If cooled fast'], 'kr.martensit': ['Martensit', 'Martensite'],
  'kr.hucre': ['Birim hücre', 'Unit cell'], 'kr.blok': ['8 hücre', '8 cells'], 'kr.cevre': ['Karbonun çevresi', 'Around the carbon'],
  'kr.dondur': ['Sürükleyerek döndürebilirsin; çift tıklama ilk açıya döner.', 'Drag to rotate; double-click to reset.'],
  'kr.tuval': ['{ad} kristal yapısı, {n} atom', '{ad} crystal structure, {n} atoms'],
  'kr.kafes': ['Kafes', 'Lattice'], 'kr.boy': ['Hücre boyu', 'Cell size'], 'kr.icerik': ['Hücrede', 'Per cell'],
  'kr.icerikM': ['{m} metal atomu', '{m} metal atoms'], 'kr.icerikMC': ['{m} metal + {c} karbon', '{m} metal + {c} carbon'],
  'kr.element': ['Atom', 'Atom'], 'kr.oran': ['Metaller içinde', 'Share of metals'], 'kr.cizilen': ['Hücreye düşen', 'Per cell'], 'kr.cizilen.b': ['Çizilen', 'Drawn'], 'kr.yeri': ['Yeri', 'Site'],
  'kr.y.ana': ['asıl metal', 'main metal'], 'kr.y.ornatma': ['{e} atomunun yerinde', 'takes a {e} site'], 'kr.y.pay': ['metal yerlerini {e} ile paylaşır', 'shares the metal sites with {e}'], 'kr.y.ara': ['demirlerin arasındaki boşlukta', 'in the gaps between iron atoms'],
  'kr.y.karbur': ['metallerin arasında, sabit yerinde', 'between the metals, on its own fixed site'],
  'kr.e.ornatma': ['{e} · {f} yerine', '{e} · replaces {f}'], 'kr.e.ara': ['C · boşlukta', 'C · in a gap'], 'kr.e.karbur': ['C · kendi yerinde', 'C · own site'], 'kr.e.bos': ['boş yer', 'empty gap'],
  'kr.karbon': ['Karbon', 'Carbon'], 'kr.metalBasi': ['{n} metal atomuna 1 karbon', '1 carbon per {n} metal atoms'],
  'kr.azNot': ['“0” yazan elementler fazda var ama bu kadar az atomda birine bile denk gelmiyor.', 'Elements drawn as “0” are present, but too rare to appear among this few atoms.'],
  'kr.azC.cizim': ['Karbon gerçekte daha seyrek; görünsün diye bir tane çizildi.', 'Carbon is really rarer than this; one atom is drawn so you can see it.'],
  'kr.kaynak': ['Alaşım payları: denge hesabı, {T}.', 'Alloy shares: equilibrium calculation at {T}.'],
  'kr.kaynak.yakin': ['Alaşım payları en yakın kütüphane çeliğinden ({ad}, {T} hesabı); bu bileşim ayrıca hesaplanmadı.', 'Alloy shares come from the closest library steel ({ad}, calculated at {T}); this composition was not calculated itself.'],
  'kr.kaynak.nominal': ['Alaşım payları çeliğin kendi bileşimi.', 'Alloy shares are the steel’s own composition.'],
  'kr.kaynak.yok': ['Bu fazın alaşım payı hesaplanamadı; yalnız asıl metal çizildi.', 'The alloy share of this phase is not available; only the main metal is drawn.'],
  'kr.kaynak.saf': ['Alaşım elementi girilmediği için bütün metal atomları demir.', 'No alloying elements entered, so every metal atom is iron.'],
  'kr.kaynak.cod': ['Atomların yeri: ölçülen kristal,', 'Atom positions: measured crystal,'], 'kr.kaynak.dft': ['Atomların yeri: kuantum hesabı (Fe₂Mo),', 'Atom positions: quantum calculation (Fe₂Mo),'],
  'kr.yerlesim': ['Alaşım atomlarının hangi hücrede hangi yere düştüğü rastgeledir; paylar gerçektir.', 'Which exact site each alloy atom lands on is random; the shares are real.'],
  'kr.disi': ['Hesap dışı elementler: {l}. {n}', 'Elements outside the calculation: {l}. {n}'],
  'kr.disi.N': ['Azot, karbon gibi boşluklara girer.', 'Nitrogen sits in the gaps, like carbon.'], 'kr.disi.MC': ['Ti ve Nb karbonu bağlayıp MC karbürü yapar.', 'Ti and Nb tie up carbon as MC carbide.'],
  'kr.k.G': ['Yüzey merkezli kübik (YMK)', 'Face-centred cubic (FCC)'], 'kr.k.A': ['Hacim merkezli kübik (HMK)', 'Body-centred cubic (BCC)'], 'kr.k.M': ['Hacim merkezli tetragonal (HMT)', 'Body-centred tetragonal (BCT)'],
  'kr.k.C': ['Ortorombik', 'Orthorhombic'], 'kr.k.K23': ['Karmaşık kübik', 'Complex cubic'], 'kr.k.K7': ['Ortorombik', 'Orthorhombic'], 'kr.k.K6': ['Karmaşık kübik (η karbürü)', 'Complex cubic (η carbide)'],
  'kr.k.MC': ['Kübik, kaya tuzu (NaCl) tipi', 'Cubic, rock-salt (NaCl) type'], 'kr.k.M2C': ['Hekzagonal', 'Hexagonal'], 'kr.k.SG': ['Tetragonal', 'Tetragonal'], 'kr.k.CHI': ['Karmaşık kübik (α-Mn tipi)', 'Complex cubic (α-Mn type)'], 'kr.k.LAV': ['Hekzagonal (MgZn₂ tipi)', 'Hexagonal (MgZn₂ type)'],
  'kr.k.L': ['Kristal yok', 'No crystal'],
  'kr.a.G': ['Demir atomları küpün köşelerinde ve yüzlerinin ortasında. Aradaki boşluklar (halkalar) HMK’dakinden geniş olduğu için östenit çok daha fazla karbon çözer. Ni, Mn, Cr gibi elementler demirin yerine geçer.',
    'Iron atoms sit at the corners and face centres of the cube. The gaps between them (rings) are wider than in BCC, so austenite dissolves far more carbon. Ni, Mn, Cr and similar elements take the place of iron atoms.'],
  'kr.a.A': ['Demir atomları küpün köşelerinde ve tam ortasında. Boşluklar dar olduğundan karbon neredeyse hiç sığmaz; karbonun fazlası karbüre gider. Cr, Si, Mo gibi elementler demirin yerine geçer.',
    'Iron atoms sit at the corners and the very centre of the cube. The gaps are narrow, so almost no carbon fits; the rest goes into carbides. Cr, Si, Mo and similar elements take the place of iron atoms.'],
  'kr.a.D': ['α-ferritle aynı diziliş, yalnız yüksek sıcaklıkta oluşur. Isı yüzünden hücre biraz daha büyüktür.', 'Same arrangement as α-ferrite, but it forms at high temperature. The cell is slightly larger because of the heat.'],
  'kr.a.M': ['Hızlı soğumada karbon kaçamaz ve demirlerin arasında sıkışır. Küp bir yönde uzar (c, a’dan büyük). Bu gerilme martensiti sertleştirir; karbon arttıkça uzama ve sertlik artar.',
    'On fast cooling the carbon cannot escape and stays trapped between iron atoms. The cube stretches in one direction (c is longer than a). This strain makes martensite hard; more carbon means more stretch and more hardness.'],
  'kr.a.C': ['Her karbonun çevresinde üçgen prizma biçiminde 6 metal atomu var; “Karbonun çevresi” bunu gösterir. Demirin bir kısmının yerine Mn ve Cr geçebilir. Bu sıkı bağlar sementiti sert ve gevrek yapar.',
    'Each carbon is surrounded by 6 metal atoms in a triangular prism; “Around the carbon” shows this. Mn and Cr can replace part of the iron. These tight bonds make cementite hard and brittle.'],
  'kr.a.K23': ['Metal yerlerinin çoğunu krom doldurur, kalanına Fe ve Mo girer. Her karbonun çevresinde 8 metal atomu var. Tane sınırlarında oluşunca çevresindeki kromu tüketir; paslanmaz çelikte taneler arası korozyonun nedeni budur.',
    'Chromium fills most metal sites; Fe and Mo take the rest. Each carbon has 8 metal neighbours. When it forms at grain boundaries it uses up the chromium around it, which is what causes intergranular corrosion in stainless steels.'],
  'kr.a.K7': ['Krom ve demir aynı metal yerlerini paylaşır. Sementitten daha serttir; takım çeliklerinde aşınma direncini artırır.', 'Chromium and iron share the same metal sites. It is harder than cementite and raises wear resistance in tool steels.'],
  'kr.a.K6': ['Mo ve W kendi yerlerinde toplanır, Fe öteki yerleri doldurur. Hız çeliklerinin aşınma ve sıcak sertlik sağlayan karbürüdür.', 'Mo and W gather on their own sites while Fe fills the others. This is the carbide behind the wear resistance and hot hardness of high-speed steels.'],
  'kr.a.MC': ['Metal ve karbon sırayla dizilir; her karbonun 6 metal komşusu var. V, Nb ve Ti bunu yapar. En sert karbürlerdendir ve taneleri küçük tutar.', 'Metal and carbon alternate; each carbon has 6 metal neighbours. V, Nb and Ti form it. It is among the hardest carbides and keeps grains small.'],
  'kr.a.M2C': ['Metaller altıgen katmanlar kurar, karbon aralarındaki boşlukların yarısını doldurur. Mo’lu çelikler menevişlenirken ince parçacıklar halinde çıkıp sertliği artırır.', 'The metals form hexagonal layers and carbon fills half of the gaps between them. In Mo steels it precipitates as fine particles during tempering and raises hardness.'],
  'kr.a.SG': ['Karbon içermez: Fe ve Cr atomları sıkı, düzensiz görünen bir kafes kurar. Paslanmaz çelikte 600–900 °C arasında uzun beklemede oluşur; çeliği gevrekleştirir ve kromu tüketir.', 'It contains no carbon: Fe and Cr atoms form a dense, irregular-looking lattice. It forms in stainless steels during long holds at 600–900 °C, makes the steel brittle and uses up chromium.'],
  'kr.a.CHI': ['σ fazına benzer, ama Mo daha çoktur. Mo’lu paslanmaz çeliklerde oluşur ve gevrekleştirir.', 'Similar to the σ phase but richer in Mo. It forms in Mo-bearing stainless steels and embrittles them.'],
  'kr.a.LAV': ['İki demir atomuna bir Mo ya da W düşer; büyük atomlar kendi yerlerinde durur. Uzun süre sıcak çalışan çeliklerde yavaşça oluşur.', 'There is one Mo or W for every two iron atoms; the large atoms keep their own sites. It forms slowly in steels that work hot for a long time.'],
  'kr.a.CU': ['Çelikte çözünemeyen bakır, kendi kristalini kurar. Çok ince parçacıklar halinde çıkarsa çeliği sertleştirir.', 'Copper that cannot dissolve in the steel builds its own crystal. As very fine particles it hardens the steel.'],
  'kr.a.L': ['Sıvıda atomlar sürekli yer değiştirir, tekrarlanan bir düzen yoktur. Çizim yalnız bir anı temsil eder.', 'In the liquid the atoms keep moving and there is no repeating pattern. The drawing only represents one instant.'],
  'komut.kristal': ['Kristal yapısını göster', 'Show the crystal structure'],
});
IKONLAR.kristal = '<path d="M4 7l6-3.500L16 7v6.500L10 17l-6-3.500zM4 7l6 3.500L16 7M10 10.500V17"/><circle cx="10" cy="10.500" r="1.300"/><circle cx="4" cy="7" r="1.300"/><circle cx="16" cy="7" r="1.300"/><circle cx="10" cy="17" r="1.300"/>';

const KRISTAL_KART = (() => {
  const RENK = { Fe: '#8a97a6', Cr: '#3f86d6', Mn: '#a765d1', Ni: '#3da86a', Mo: '#e0a22c', V: '#d9534a', W: '#4b4fb3', Si: '#d8c79a', Cu: '#c8713c', C: '#2a2a2c' };
  const BOY = { Fe: 1, Cr: 1.01, Mn: 1.01, Ni: 0.99, Mo: 1.1, V: 1.05, W: 1.1, Si: 0.94, Cu: 1.01 };   // atom yarıçaplarının demire oranı
  const PAYLASIR = new Set(['SG', 'CHI', 'LAV', 'K7', 'K6', 'L']);   // tek bir “asıl” metali olmayan fazlar
  const ILK = { yaw: -0.5, pitch: 0.3 };
  const kutu = document.createElement('div');
  kutu.className = 'kart kristal-kart'; kutu.id = 'kKristal'; kutu.hidden = true;
  $('yanPencere').append(kutu);
  const o = st.kristal = Object.assign({ acik: false, faz: null, kip: 'hucre', ...ILK }, st.kristal);
  let yapi = null, girdi = null, sonAnahtar = '', acan = null;

  const adi = (f) => (f === 'M' ? t('kr.martensit') : FAZ[f].ad);
  /** Martensit başlangıcı (°C): Cr ≥ %10,5 ise Eichelman–Hull, değilse uygulamanın bağıntısı */
  function msTahmin(C, w) {
    const a = { ...Object.fromEntries(ELEMENTLER.map((e) => [e.s, 0])), ...w };
    if (a.Cr < 10.5) return MIKRO.ms(C, a);
    return (75 * (14.6 - a.Cr) + 110 * (8.9 - a.Ni) + 60 * (1.33 - a.Mn) + 50 * (0.47 - a.Si) + 3000 * (0.068 - C) - 32) / 1.8;
  }
  /** Seçili nokta: çelik, fazlar (karbonlarıyla), alaşım */
  function durumOku() {
    const { C, T } = st, alt = KAYNAK.alt, alas = !alt && st.detay && model().alasimli;
    const d = alt ? alt.oranlar(C, T) : durum(C, T);
    let w = null, id = null, ad = t('kr.fec');
    if (alt || alas) {
      const c = st.celik; ad = alt ? alt.ad : c ? c.ad : t('girilen.bilesim');
      w = Object.fromEntries(ELEMENTLER.filter((e) => st.alas[e.s] > 0).map((e) => [e.s, st.alas[e.s]]));
      id = alt && alt.etiket.id != null ? alt.etiket.id : c && c.id != null ? c.id : null;
      const kut = [...YERELVERI.celik.values()], b = id != null ? YERELVERI.celik.get(id) : kut.find((k) => k.ad === ad);
      if (b) { id = b.id; if (!Object.keys(w).length) w = Object.fromEntries(b.bil.filter((x) => KRISTAL.KUTLE[x[0]] && x[0] !== 'C' && x[3] > 0).map((x) => [x[0], x[3]])); }
    }
    const fazlar = (d.fazlar || []).map((f) => ({ f: f.f, oran: f.oran, w: f.w }));
    return { C, T, w, id, ad, fazlar, ms: msTahmin(C, w || {}) };
  }
  /** Fazın metal bileşimi (atomca %) ve nereden geldiği */
  function pay(d, f) {
    if (!d.w || !Object.keys(d.w).length) return { x: { [f === 'CU' ? 'Cu' : 'Fe']: 100 }, not: t('kr.kaynak.saf') };
    const nominal = () => ({ x: KRISTAL.atomca(d.w), not: t('kr.kaynak.nominal') });
    if (f === 'M' || f === 'L' || (d.fazlar.length === 1 && d.fazlar[0].f === f)) return nominal();
    const g = f === 'D' ? 'A' : f, kendi = d.id != null && KRISTAL.bilesim(d.id, g, d.T);
    if (kendi) return { x: kendi.x, not: t('kr.kaynak', { T: fmtT(kendi.T) }) };
    const y = KRISTAL.enYakin({ ...d.w, C: d.C }, g, [...YERELVERI.celik.values()]), b = y && KRISTAL.bilesim(y.id, g, d.T);
    if (b) return { x: b.x, not: t('kr.kaynak.yakin', { ad: esc(y.ad), T: fmtT(b.T) }) };
    if (f === 'G' || f === 'A' || f === 'D') return nominal();
    return { x: { [{ CU: 'Cu', MC: 'V', M2C: 'Mo', K23: 'Cr' }[f] || 'Fe']: 100 }, not: t('kr.kaynak.yok') };
  }
  const temelMetal = (x) => Object.keys(x).reduce((a, b) => (x[b] > x[a] ? b : a));

  /** Sıvı: düzensiz, birbirine değmeyen atomlar */
  function sivi(x) {
    let s = 42; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const at = [];
    for (let i = 0; i < 6000 && at.length < 46; i++) { const p = [r() * 9, r() * 9, r() * 9]; if (at.every((a) => Math.hypot(a.p[0] - p[0], a.p[1] - p[1], a.p[2] - p[2]) > 2.15)) at.push({ p, rol: 'M', asil: true }); }
    const sayi = KRISTAL.paylastir(x, at.length), l = Object.keys(sayi).flatMap((e) => Array(sayi[e]).fill(e));
    at.forEach((a) => { a.e = l.splice(Math.floor(r() * l.length), 1)[0]; });
    return { at, bag: [], kenar: [], N: at.length, sayi: { ...sayi, C: 0 }, bosluk: 0, h: null, komsu: 0 };
  }

  /* ---------- çizim ---------- */
  const TOP = {};
  /** Işıklı küre resmi; aynı renk ve boy bir kez hazırlanır */
  function top_(renk, r) {
    const k = renk + Math.round(r);
    if (TOP[k]) return TOP[k];
    const c = document.createElement('canvas'), R = Math.max(2, r); c.width = c.height = Math.ceil(2 * R + 2);
    const g = c.getContext('2d'), m = c.width / 2, d = g.createRadialGradient(m - R * 0.35, m - R * 0.4, R * 0.05, m, m, R);
    const n = parseInt(renk.slice(1), 16), kar = (p, h) => `rgb(${[16, 8, 0].map((b) => Math.round(((n >> b) & 255) * (1 - p) + h * p)).join()})`;
    d.addColorStop(0, kar(0.75, 255)); d.addColorStop(0.3, kar(0.25, 255)); d.addColorStop(0.7, kar(0, 0)); d.addColorStop(1, kar(0.45, 0));
    g.fillStyle = d; g.beginPath(); g.arc(m, m, R, 0, 7); g.fill();
    return (TOP[k] = c);
  }
  const ciz = () => cizim(kutu.querySelector('canvas'), yapi, o, o.faz, true);
  /** aci: { yaw, pitch }; etiket: atom adları oklarla yazılsın mı (küçük resimde yazılmaz) */
  function cizim(tuval, yapi, aci, faz, etiket) {
    if (!tuval || !yapi || !tuval.clientWidth) return;
    const oran = window.devicePixelRatio || 1, W = tuval.clientWidth, H = tuval.clientHeight;
    tuval.width = W * oran; tuval.height = H * oran;
    const g = tuval.getContext('2d'); g.scale(oran, oran);
    const stil = getComputedStyle(document.documentElement), yazi = stil.getPropertyValue('--metin').trim(), soluk = stil.getPropertyValue('--soluk').trim(), zemin = stil.getPropertyValue('--yuzey-2').trim();
    const { at, bag, kenar } = yapi, uc = [...at.map((a) => a.p), ...kenar.flat()];
    const orta = [0, 1, 2].map((m) => (Math.min(...uc.map((p) => p[m])) + Math.max(...uc.map((p) => p[m]))) / 2);
    const cy = Math.cos(aci.yaw), sy = Math.sin(aci.yaw), cp = Math.cos(aci.pitch), sp = Math.sin(aci.pitch);
    // z yukarı: önce z çevresinde (yaw), sonra yatay eksende (pitch) dönüş; d büyüdükçe izleyiciye yakın
    const don = (p) => { const [x, y, z] = p.map((v, i) => v - orta[i]), X = x * cy - y * sy, Y = x * sy + y * cy; return [X, -(z * cp - Y * sp * -1), -Y * cp + z * sp]; };
    const yari = Math.max(...uc.map((p) => Math.hypot(...p.map((v, i) => v - orta[i]))));
    // atom yarıçapı: en yakın iki metalin yarısının bir kısmı, böylece arkası görünür
    const met = at.filter((a) => a.rol === 'M'); let en = 2.5;
    if (met.length > 1) { en = 9; for (let i = 0; i < Math.min(met.length, 40); i++) for (let j = i + 1; j < met.length; j++) en = Math.min(en, Math.hypot(...met[i].p.map((v, m) => v - met[j].p[m]))); }
    const rM = en * (met.length > 60 ? 0.3 : 0.27), rC = Math.min(0.42, rM * 0.62);
    const kenarBos = !etiket ? 6 : W > 460 ? 104 : 70, ol = Math.min((W - 2 * kenarBos) / 2, H / 2 - (etiket ? 16 : 6)) / (yari * 0.88 + rM), goz = yari * 6;
    const izd = (p) => { const [x, y, d] = don(p), s = goz / (goz - d); return { x: W / 2 + x * ol * s, y: H / 2 + y * ol * s, d, s }; };
    const is = [];
    const sis = (d) => 0.42 + 0.58 * Math.min(1, Math.max(0, (d / yari + 1) / 1.5));
    for (const [p, q] of kenar) { const a = izd(p), b = izd(q); is.push({ d: (a.d + b.d) / 2 - 0.01, f: () => { g.globalAlpha = sis((a.d + b.d) / 2) * 0.8; g.strokeStyle = soluk; g.lineWidth = 1.2; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } }); }
    for (const [i, j] of bag) { const a = izd(at[i].p), b = izd(at[j].p); is.push({ d: (a.d + b.d) / 2, f: () => { g.globalAlpha = sis((a.d + b.d) / 2); g.strokeStyle = yazi; g.lineWidth = Math.max(1.6, ol * 0.09); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } }); }
    const gor = at.map((a) => {
      const q = izd(a.p), bos = a.e === 'bos', r = (bos ? rC * 0.8 : a.rol === 'M' ? rM * (BOY[a.e] || 1) : rC) * ol * q.s;
      is.push({ d: q.d + 0.02, f: () => {
        g.globalAlpha = sis(q.d);
        if (bos) { g.strokeStyle = soluk; g.lineWidth = 1.2; g.setLineDash([2, 2]); g.beginPath(); g.arc(q.x, q.y, Math.max(2.5, r), 0, 7); g.stroke(); g.setLineDash([]); return; }
        // uzaktaki atom zemine karışsın, ama arkasındaki görünmesin
        g.globalAlpha = 1; g.fillStyle = zemin; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fill(); g.globalAlpha = sis(q.d);
        const im = top_(RENK[a.e] || RENK.Fe, r * oran); g.drawImage(im, q.x - im.width / oran / 2, q.y - im.height / oran / 2, im.width / oran, im.height / oran);
        if (a.e === 'C') { g.strokeStyle = yazi; g.lineWidth = 1; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.stroke(); }
        if (r > 10) { g.fillStyle = a.e === 'Si' || a.e === 'Mo' ? '#1b1b1b' : '#fff'; g.font = `600 ${Math.min(15, r * 0.85)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(a.e, q.x, q.y + 0.5); }
      } });
      return { ...q, r, a };
    });
    is.sort((a, b) => a.d - b.d).forEach((i) => i.f());
    g.globalAlpha = 1;
    if (!etiket) return;
    etiketle(g, gor, W, H, yazi, zemin);
    tuval.setAttribute('aria-label', t('kr.tuval', { ad: adi(faz), n: at.filter((a) => a.e !== 'bos').length }));
  }
  /** Her atom türünden önde duran bir tanesine adı ve yeri okla yazılır */
  function etiketle(g, gor, W, H, yazi, zemin) {
    const ana = temelMetal(girdi.x), karbur = KRISTAL_YAPI[o.faz] && KRISTAL_YAPI[o.faz].at.some((a) => a[0] === 'C');
    const turler = [...new Set(gor.map((q) => q.a.e))];
    // aralarında az olan önce seçer; iki yana dengeli dağılır, o yanın en dışındaki açık atom gösterilir (ok başka atomların üstünden az geçer)
    const yan = { sol: [], sag: [] }, l = turler.map((e) => {
      const hepsi = gor.filter((q) => q.a.e === e), acik = hepsi.filter((q) => gor.every((p) => p === q || p.d <= q.d || p.a.e === 'bos' || Math.hypot(p.x - q.x, p.y - q.y) > p.r + q.r * 0.3));
      return { e, aday: (acik.length ? acik : hepsi).sort((p, q) => p.x - q.x) };
    }).sort((p, q) => p.aday.length - q.aday.length);
    for (const { e, aday } of l) {
      const sol = aday[0], sag = aday[aday.length - 1], fark = yan.sol.length - yan.sag.length;
      const solda = fark >= 1 ? false : fark <= -1 ? true : sol.x < W - sag.x;
      yan[solda ? 'sol' : 'sag'].push({ e, q: solda ? sol : sag });
    }
    g.font = '600 12px system-ui, sans-serif'; g.textBaseline = 'middle';
    for (const [ad, l] of Object.entries(yan)) {
      l.sort((a, b) => a.q.y - b.q.y);
      const ys = l.map((s) => s.q.y), ara = 30;
      for (let i = 0; i < ys.length; i++) ys[i] = Math.max(ys[i], i ? ys[i - 1] + ara : 18);
      const tas = ys.length ? ys[ys.length - 1] - (H - 18) : 0; if (tas > 0) for (let i = 0; i < ys.length; i++) ys[i] = Math.max(18 + i * ara, ys[i] - tas);
      l.forEach((s, i) => {
        const metin = s.e === 'bos' ? t('kr.e.bos') : s.e === 'C' ? t(karbur ? 'kr.e.karbur' : 'kr.e.ara') : s.e === ana || PAYLASIR.has(o.faz) ? s.e : t('kr.e.ornatma', { e: s.e, f: ana });
        const sol = ad === 'sol', x = sol ? 8 : W - 8, en = g.measureText(metin).width, u = sol ? x + en + 5 : x - en - 5, y = ys[i];
        const ac = Math.atan2(y - s.q.y, u - s.q.x), hx = s.q.x + Math.cos(ac) * s.q.r, hy = s.q.y + Math.sin(ac) * s.q.r;
        g.strokeStyle = yazi; g.fillStyle = yazi; g.lineWidth = 1.2; g.beginPath(); g.moveTo(u, y); g.lineTo(hx, hy); g.stroke();
        g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(ac + 0.4) * 7, hy + Math.sin(ac + 0.4) * 7); g.lineTo(hx + Math.cos(ac - 0.4) * 7, hy + Math.sin(ac - 0.4) * 7); g.fill();
        g.textAlign = sol ? 'left' : 'right'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = zemin; g.strokeText(metin, x, y); g.fillText(metin, x, y);
      });
    }
  }

  /* ---------- kart ---------- */
  function guncelle_() {
    if (!o.acik) return;
    const d = durumOku(), anahtar = JSON.stringify([d, o.faz, o.kip]);
    if (anahtar === sonAnahtar) return;
    sonAnahtar = anahtar;
    const liste = d.fazlar.map((f) => f.f), mVar = !liste.includes('L') && d.ms > 20 && d.C > 0.002 && d.C < 1.6;
    const secilebilir = [...liste, ...(mVar ? ['M'] : [])];
    if (!o.faz) o.faz = liste[0];
    const f = o.faz, burada = d.fazlar.find((q) => q.f === f), bil = pay(d, f);
    const wC = f === 'M' ? d.C : burada && burada.w != null ? burada.w : f === 'G' ? d.C : null;
    const Y = KRISTAL_YAPI[f], sabitC = Y && Y.at.some((a) => a[0] === 'C'), gecerli = !Y ? [] : ['hucre', ...(Y.at.length <= 16 ? ['blok'] : []), ...(sabitC || ((f === 'G' || f === 'M') && wC > 0) ? ['cevre'] : [])];
    const kip = gecerli.includes(o.kip) ? o.kip : 'hucre';
    girdi = bil; yapi = Y ? KRISTAL.kur(f, bil.x, wC, kip) : sivi(bil.x);
    const ana = temelMetal(bil.x), h = yapi.h, m = Y ? Y.at.filter((a) => a[0] === 'M').length : 0, c = Y ? Y.at.filter((a) => a[0] === 'C').length : 0;
    const A = (v) => fmt(v, 3), boy = h && (h[0] === h[1] && h[1] === h[2] ? `a = ${A(h[0])} Å` : h[0] === h[1] ? `a = ${A(h[0])} · c = ${A(h[2])} Å` : `${A(h[0])} × ${A(h[1])} × ${A(h[2])} Å`);
    const cevre = kip === 'cevre', el = Object.keys(bil.x).filter((e) => bil.x[e] >= 0.05).sort((a, b) => bil.x[b] - bil.x[a]);
    const say = (e) => (cevre || !Y ? yapi.at.filter((a) => a.e === e).length : yapi.sayi[e] || 0);
    const oC = !sabitC && f !== 'L' && wC > 0 ? KRISTAL.karbonOrani(wC, bil.x) : 0;
    const satir = (e, p, n, yer) => `<tr><td><i class="kr-top" style="background:${RENK[e]}"></i><b>${e}</b></td><td class="sag">${p}</td><td class="sag">${n}</td><td>${yer}</td></tr>`;
    const chipler = (l) => l.map((k) => `<button type="button" data-faz="${k}" class="${k === f ? 'aktif' : ''}" aria-pressed="${k === f}"><i style="background:var(--ph-${k === 'M' ? 'G' : k})"></i>${adi(k)}</button>`).join('');
    const disi = d.id != null && YERELVERI.celik.get(d.id) ? YERELVERI.celik.get(d.id).bil.filter((b) => ['N', 'Ti', 'Nb', 'Al', 'Co'].includes(b[0]) && b[3] >= 0.02).map((b) => b[0]) : [];
    kutu.innerHTML = `
      <div class="kart-bas"><h3>${t('kr.baslik')}</h3><button type="button" class="kr-kapat" data-a="kapat" title="${t('kr.kapat')}" aria-label="${t('kr.kapat')}">×</button></div>
      <div class="kart-ne">${t('kr.nokta', { ad: esc(d.ad), C: fmtC(d.C), T: fmtT(d.T) })}</div>
      <div class="kr-fazlar" role="group" aria-label="${t('kr.buNokta')}"><span class="soluk">${t('kr.buNokta')}</span>${chipler(liste)}${mVar ? `<span class="soluk">${t('kr.hizli')}</span>${chipler(['M'])}` : ''}${secilebilir.includes(f) ? '' : chipler([f])}</div>
      <div class="kr-ust"><div><b class="kr-ad">${adi(f)}</b> <span class="soluk">${t('kr.k.' + ({ D: 'A', CU: 'G' }[f] || f))}</span></div>
        ${gecerli.length > 1 ? `<div class="kr-kip" role="group">${gecerli.map((k) => `<button type="button" data-kip="${k}" class="${k === kip ? 'aktif' : ''}" aria-pressed="${k === kip}">${t('kr.' + k)}</button>`).join('')}</div>` : ''}</div>
      <canvas class="kr-tuval" role="img" title="${t('kr.dondur')}"></canvas>
      <p class="kr-aciklama">${t('kr.a.' + f)}</p>
      ${h ? `<div class="kr-bilgi"><div><span>${t('kr.boy')}</span><b>${boy}</b></div><div><span>${t('kr.icerik')}</span><b>${c ? t('kr.icerikMC', { m, c }) : t('kr.icerikM', { m })}</b></div>${oC ? `<div><span>${t('kr.karbon')}</span><b>${t('kr.metalBasi', { n: fmt(1 / oC, 0) })}</b></div>` : ''}</div>` : ''}
      <table class="liste kr-tablo"><thead><tr><th>${t('kr.element')}</th><th class="sag">${t('kr.oran')}</th><th class="sag">${t(kip === 'hucre' && Y ? 'kr.cizilen' : 'kr.cizilen.b')}</th><th>${t('kr.yeri')}</th></tr></thead><tbody>
        ${el.map((e) => satir(e, yuzde(fmt(bil.x[e], 1)), say(e), e === ana ? t('kr.y.ana') : t(PAYLASIR.has(f) ? 'kr.y.pay' : 'kr.y.ornatma', { e: ana }))).join('')}
        ${say('C') ? satir('C', '—', say('C'), t(sabitC ? 'kr.y.karbur' : 'kr.y.ara')) : ''}</tbody></table>
      <div class="kucuk soluk">${[!cevre && el.some((e) => !say(e)) ? t('kr.azNot') : '', !cevre && oC && oC * yapi.N < 0.6 && say('C') ? t('kr.azC.cizim') : '', bil.not, el.length > 1 && Y ? t('kr.yerlesim') : '',
        disi.length ? t('kr.disi', { l: disi.join(', '), n: [disi.includes('N') ? t('kr.disi.N') : '', disi.some((e) => e === 'Ti' || e === 'Nb') ? t('kr.disi.MC') : ''].join(' ').trim() }) : '',
        Y && Y.cod ? `${t(f === 'LAV' ? 'kr.kaynak.dft' : 'kr.kaynak.cod')} <a href="https://www.crystallography.net/cod/${Y.cod}.html" target="_blank" rel="noopener">COD ${Y.cod}</a>.` : '', Y ? t('kr.dondur') : ''].filter(Boolean).join(' ')}</div>`;
    ciz();
  }
  /* ---------- panel kartı: noktadaki fazların küçük modelleri ---------- */
  const ozet = document.createElement('div'); ozet.className = 'kart'; ozet.id = 'kKafes';
  $('kBolge').before(ozet);
  ozet.innerHTML = `${baslik(t('kr.baslik'), '')}<div></div>`;
  let ozetAnahtar = '', kucukler = [];
  const kucukCiz = () => { const l = ozet.querySelectorAll('canvas'); kucukler.forEach((k, i) => cizim(l[i], k.yapi, ILK, k.f, false)); };
  function ozetYaz() {
    if (ozet.classList.contains('panel-kapali')) return;   // açılınca ResizeObserver yeniden çağırır
    const d = durumOku(), k = JSON.stringify([d.C.toFixed(3), Math.round(d.T), d.w, d.id, d.fazlar.map((f) => f.f), !!window.KRISTAL_BILESIM]);
    if (k === ozetAnahtar) return;
    ozetAnahtar = k;
    if (d.id != null && !ozet.classList.contains('kapali')) bilesimYukle();
    const mVar = st.detay && !d.fazlar.some((f) => f.f === 'L') && d.ms > 20 && d.C > 0.002 && d.C < 1.6;
    const model_ = (f) => { const b = pay(d, f), n = d.fazlar.find((q) => q.f === f), w = f === 'M' ? d.C : n && n.w != null ? n.w : f === 'G' ? d.C : null; return { f, yapi: KRISTAL_YAPI[f] ? KRISTAL.kur(f, b.x, w, 'hucre') : sivi(b.x) }; };
    const burada = d.fazlar.map((f) => model_(f.f)), hizli = mVar ? [model_('M')] : [];
    kucukler = [...burada, ...hizli];
    const oge = ({ f }) => `<button type="button" class="kf" data-kristal="${f}" title="${t('kf.buyut')}"><canvas role="img"></canvas><b>${adi(f)}</b><span>${t('kr.k.' + ({ D: 'A', CU: 'G' }[f] || f))}</span></button>`;
    const grup = (ad, l) => (l.length ? `<div class="kf-grup">${t(ad)}</div><div class="kf-liste${l.length === 1 ? ' tek' : ''}">${l.map(oge).join('')}</div>` : '');
    ozet.lastElementChild.innerHTML = grup('kr.buNokta', burada) + grup('kr.hizli', hizli);
    kucukCiz();
  }
  KANCA.panel.push(ozetYaz);
  new ResizeObserver(() => { if (ozet.clientWidth) { ozetYaz(); kucukCiz(); } }).observe(ozet);
  new MutationObserver(() => kucukCiz()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  let yukleniyor = null;
  function ac(faz, dugme) {
    if (faz) o.faz = faz;
    acan = dugme || document.activeElement;
    if (st.mikro.buyuk && $('kMikro').classList.contains('buyuk-mod')) $('kMikro').querySelector('[data-a="buyut"]').click();
    if (window.cctKucult) cctKucult();
    o.acik = true; sonAnahtar = '';
    kutu.hidden = false; $('yanPencere').hidden = false; document.body.classList.add('yanli');
    window.dispatchEvent(new Event('resize'));
    guncelle_();
    $('yanPencere').scrollTop = 0;
    bilesimYukle();
  }
  /** Faz bileşimleri büyük bir dosya: ilk gerektiğinde yüklenir (pencere açılınca ya da kartta bir çelik görününce) */
  function bilesimYukle() {
    if (!window.KRISTAL_BILESIM && !yukleniyor) yukleniyor = scriptYukle('kristal/bilesim.js?v=2').catch(() => {}).then(() => { sonAnahtar = ''; if (o.acik) guncelle_(); ozetYaz(); });
  }
  function kapat(yerBirak) {
    if (!o.acik) return;
    o.acik = false; kutu.hidden = true;
    if (yerBirak !== true) { $('yanPencere').hidden = true; document.body.classList.remove('yanli'); window.dispatchEvent(new Event('resize')); if (acan && acan.isConnected) acan.focus(); }
  }
  kutu.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'kapat') return kapat();
    const s = b.dataset.faz ? `[data-faz="${b.dataset.faz}"]` : `[data-kip="${b.dataset.kip}"]`;
    if (b.dataset.faz) o.faz = b.dataset.faz; else if (b.dataset.kip) o.kip = b.dataset.kip;
    guncelle_(); const y = kutu.querySelector(s); if (y) y.focus();
  });
  // tekerleğe basılı sürüklemede tarayıcı sayfayı kaydırmaya başlamasın
  kutu.addEventListener('mousedown', (e) => { if (e.button === 1 && e.target.tagName === 'CANVAS') e.preventDefault(); });
  let tut = null;
  kutu.addEventListener('pointerdown', (e) => { if (e.target.tagName === 'CANVAS') { tut = [e.clientX, e.clientY]; e.target.setPointerCapture(e.pointerId); } });
  kutu.addEventListener('pointermove', (e) => { if (!tut) return; o.yaw -= (e.clientX - tut[0]) * 0.01; o.pitch = Math.max(-1.5, Math.min(1.5, o.pitch + (e.clientY - tut[1]) * 0.01)); tut = [e.clientX, e.clientY]; ciz(); });
  for (const ad of ['pointerup', 'pointercancel']) kutu.addEventListener(ad, () => { tut = null; });
  kutu.addEventListener('dblclick', (e) => { if (e.target.tagName === 'CANVAS') { Object.assign(o, ILK); ciz(); } });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-kristal]'); if (b) ac(b.dataset.kristal, b); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && o.acik && !bilgiPencere.open) kapat(); });
  KANCA.panel.push(guncelle_);
  new ResizeObserver(() => ciz()).observe($('yanPencere'));
  new MutationObserver(() => ciz()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (o.acik) setTimeout(() => ac(o.faz), 0);
  return { ac, kapat, acikMi: () => o.acik };
})();
