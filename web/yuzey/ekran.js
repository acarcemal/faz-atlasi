'use strict';
/* Yüzey sertleştirme ekranı: karbürleme, indüksiyon, alev. Hesap sertlestirme.js'ten, resimler mikroyapi/cizim.js'ten gelir.
   Sayfayı tanımaz: YuzeyEkrani.kur(kutu, { oner(ad) }) ekranı kurar, dönen nesnenin celik({ ad, bilesim, veri }) işlevi çeliği değiştirir.
   veri: çeliğin kesiti (veri/kesit/*.js, veri/aile/*.js ya da fe_c.js); yoksa null. Metinler için dil.js gerekir. */
window.YuzeyEkrani = (() => {
  sozlukEkle({
    'ys.karburleme': ['Karbürleme', 'Carburizing'], 'ys.induksiyon': ['İndüksiyon', 'Induction'], 'ys.alev': ['Alev', 'Flame'],
    'ys.yontem': ['Yöntem', 'Process'], 'ys.sonuc': ['Sonuç', 'Result'], 'ys.parca': ['Parça', 'Part'],
    'ys.silindir': ['Silindir', 'Round bar'], 'ys.levha': ['Levha', 'Plate'], 'ys.cap': ['Çap', 'Diameter'], 'ys.kalinlik': ['Kalınlık', 'Thickness'],
    'ys.kT': ['Karbürleme sıcaklığı', 'Carburizing temperature'], 'ys.kSure': ['Süre', 'Time'], 'ys.kCp': ['Karbon potansiyeli', 'Carbon potential'],
    'ys.dif': ['Ardından difüzyon adımı', 'Then a diffusion step'], 'ys.dSure': ['Difüzyon süresi', 'Diffusion time'], 'ys.dCp': ['Difüzyonda karbon potansiyeli', 'Carbon potential in diffusion'],
    'ys.suT': ['Su verme sıcaklığı', 'Quench temperature'], 'ys.iT': ['Yüzey sıcaklığı', 'Surface temperature'], 'ys.iSure': ['Isıtma süresi', 'Heating time'], 'ys.f': ['Frekans', 'Frequency'],
    'ys.saat': ['saat', 'h'], 'ys.ortam': ['Soğutma', 'Quenchant'], 'ys.su': ['Su', 'Water'], 'ys.yag': ['Yağ', 'Oil'], 'ys.polimer': ['Polimer', 'Polymer'],
    'ys.ortam.su': ['24 °C, kuvvetli karıştırılan su.', 'Strongly agitated water at 24 °C.'],
    'ys.ortam.yag': ['130 °C sıcak yağ, hafif karıştırma (0,2 m/s).', 'Hot oil at 130 °C, mild agitation (0.2 m/s).'],
    'ys.ortam.polimer': ['%2–6 PAG çözeltisi, 25 °C, fıskiye. Daha derişik polimer daha yavaş soğutur.', '2–6 % PAG solution, 25 °C, spray. A more concentrated polymer cools more slowly.'],
    'ys.taban': ['Parçanın başlangıç hâli', 'Starting condition'], 'ys.normalize': ['Normalize', 'Normalized'], 'ys.islah': ['Islah edilmiş', 'Quenched & tempered'], 'ys.tabanHV': ['Başlangıç sertliği', 'Starting hardness'],
    'ys.d.karburleme': ['Sertleşme derinliği (550 HV)', 'Case depth (550 HV)'], 'ys.d.isitma': ['Sertleşme derinliği (yüzey sertliğinin {o}’ine, {hv} HV’ye kadar)', 'Hardening depth (down to {o} of surface hardness, {hv} HV)'],
    'ys.boydan': ['Boydan boya sert', 'Hard right through'], 'ys.boydan.a': ['Çekirdek de sınır sertliğin üstünde: ayrı bir yüzey tabakası yok.', 'The core is above the limit too: there is no separate case.'],
    'ys.yok': ['Sertleşmedi', 'Not hardened'],
    'ys.yuzeyHV': ['Yüzey sertliği', 'Surface hardness'], 'ys.cekirdekHV': ['Çekirdek sertliği', 'Core hardness'], 'ys.kd': ['Karbon derinliği ({o} C)', 'Carbon depth ({o} C)'], 'ys.yc': ['Yüzey karbonu', 'Surface carbon'],
    'ys.guc': ['Yüzeye giren güç', 'Power into the surface'], 'ys.girilen': ['girilen değer', 'as entered'], 'ys.yaklasik': ['yaklaşık {h} HRC', 'about {h} HRC'],
    'ys.menevis': ['Sertlikler menevişten öncedir; meneviş yapınca düşer.', 'Hardness is before tempering; tempering lowers it.'],
    'ys.guvenilmez': ['Aşağıdaki uyarı yüzünden bu sayılara güvenme.', 'Do not rely on these numbers because of the warning below.'],
    'ys.alevNot': ['Alev hesabı ölçümle sınanmadı; hata payı bilinmiyor.', 'The flame calculation has not been checked against measurements; its error is unknown.'],
    'ys.g.hv': ['Sertlik', 'Hardness'], 'ys.g.hvNot': ['HV · gölge: beklenen aralık', 'HV · shading: expected range'], 'ys.g.c': ['Karbon', 'Carbon'], 'ys.g.cNot': ['ağırlıkça %', 'wt. %'],
    'ys.g.t': ['Isıtmada görülen en yüksek sıcaklık', 'Highest temperature reached during heating'], 'ys.g.tNot': ['°C', '°C'], 'ys.eksen': ['Yüzeyden derinlik, mm', 'Depth below surface, mm'],
    'ys.derinlik': ['Derinlik seç', 'Pick a depth'], 'ys.kesit': ['Parçanın kesiti', 'Cross-section'], 'ys.kesitAria': ['Parçanın kesiti, sertliğe göre boyalı', 'Cross-section coloured by hardness'],
    'ys.m.baslik': ['Mikroyapı', 'Microstructure'], 'ys.m.yuzey': ['Yüzey', 'Surface'], 'ys.m.secili': ['{x} mm derinde', '{x} mm deep'], 'ys.m.cekirdek': ['Çekirdek', 'Core'],
    'ys.o.martenzit': ['martenzit {o}', 'martensite {o}'], 'ys.o.kalinti': ['kalıntı östenit {o}', 'retained austenite {o}'], 'ys.o.beynit': ['beynit {o}', 'bainite {o}'], 'ys.o.ferrit': ['ferrit {o}', 'ferrite {o}'], 'ys.o.perlit': ['perlit {o}', 'pearlite {o}'], 'ys.o.baslangic': ['ıslah yapısı {o}', 'tempered structure {o}'],
    'ys.hiz': ['soğuma {v} °C/s', 'cooling {v} °C/s'], 'ys.m.not': ['Resimler hesaplanan paylardan çizilir; yapıların yan yana dizilişi temsilidir.', 'Images are drawn from the calculated fractions; how the phases sit next to each other is illustrative.'],
    'ys.tablo': ['Sayıları tablo olarak göster', 'Show the numbers as a table'], 'ys.t.derinlik': ['Derinlik, mm', 'Depth, mm'], 'ys.t.aralik': ['Aralık, HV', 'Range, HV'], 'ys.t.martenzit': ['Martenzit', 'Martensite'],
    'ys.aralik': ['{ad}: {a} ile {b} arasında olmalı.', '{ad}: must be between {a} and {b}.'], 'ys.hesapYok': ['Bu değerlerle hesap yapılamadı. Süreyi uzat ya da sıcaklığı düşür.', 'No result for these values. Use a longer time or a lower temperature.'],
    'ys.veriYok': ['Bu çeliğin A1 ve A3 sıcaklıkları programda yok; indüksiyon ve alev hesaplanamıyor.', 'A1 and A3 of this steel are not available; induction and flame cannot be calculated.'],
    'ys.kapsam': ['Bu çelikte sertlik hesaplanamıyor: bileşimi, sertlik bağıntılarının sınandığı aralığın dışında.', 'Hardness cannot be calculated for this steel: its composition is outside the range the hardness equations were checked for.'],
    'ys.oner.karb': ['Bu çeliğin karbonu yüksek. Karbürleme, %0,25’ten az karbonlu çeliklere yapılır; yoksa çekirdek de sertleşir.', 'This steel is high in carbon. Carburizing is for steels below 0.25 % C; otherwise the core hardens too.'],
    'ys.oner.ind': ['Bu çeliğin karbonu düşük, yüzeyi pek sertleşmez. İndüksiyon ve alev için %0,35–0,55 karbonlu çelik uygundur.', 'This steel is low in carbon, so its surface gains little hardness. Induction and flame suit steels with 0.35–0.55 % C.'],
    'ys.dene': ['{ad} dene', 'Try {ad}'], 'ys.celikSec': ['Önce yukarıdaki aramadan bir çelik seç.', 'First pick a steel in the search box above.'],
    'ys.cct': ['{x} mm derinlik, {C} C', '{x} mm deep, {C} C'], 'ys.cctEgri': ['{x} mm derinliğin soğuması', 'cooling at {x} mm'],
    'ys.cctIsinmadi': ['Bu derinlik östenitleme sıcaklığına çıkmadı; su verilince dönüşmez, CCT diyagramı burada geçerli değil.', 'This depth did not reach the austenitizing temperature, so it does not transform on quenching and a CCT diagram does not apply.'],
    'ys.kesitHata': ['Çeliğin sıcaklık verisi yüklenemedi.', 'Could not load the temperature data of this steel.'],
  });

  const say = (n, d = 0) => (Math.abs(n) < 0.5 * 10 ** -d ? 0 : Number(n)).toLocaleString(YEREL, { minimumFractionDigits: d, maximumFractionDigits: d });
  const yz = (f, d = 0) => (DIL === 'tr' ? '%' + say(f, d) : say(f, d) + ' %');
  const hvYaz = (a) => say(Math.round(a / 10) * 10);
  const SVG = 'http://www.w3.org/2000/svg';
  // uygulamanın sayı kutusu kuralı (app.js): TR virgül, EN nokta; okurken ikisi de geçerli. ↑/↓ data-adim ile app.js'te
  const sayiMetni = (n) => (Number.isFinite(n) ? (DIL === 'tr' ? String(n).replace('.', ',') : String(n)) : '');
  // alan: [sözlük anahtarı, birim, en az, en çok, adım]
  const ALAN = {
    boy: [null, 'mm', 5, 300, 1], kT: ['ys.kT', '°C', 850, 1050, 5], kSure: ['ys.kSure', 'ys.saat', 0.25, 60, 0.5], kCp: ['ys.kCp', '% C', 0.4, 1.3, 0.05],
    dSure: ['ys.dSure', 'ys.saat', 0.25, 40, 0.5], dCp: ['ys.dCp', '% C', 0.4, 1.2, 0.05], suT: ['ys.suT', '°C', 810, 1000, 5],
    iT: ['ys.iT', '°C', 700, 1250, 10], iSure: ['ys.iSure', 's', 0.1, 300, 0.5], f: ['ys.f', 'kHz', 1, 450, 5], tabanHV: ['ys.tabanHV', 'HV', 150, 450, 10],
  };
  const ALANLAR = { karburleme: ['kT', 'kSure', 'kCp', 'dSure', 'dCp', 'suT'], induksiyon: ['iT', 'iSure', 'f'], alev: ['iT', 'iSure'] };

  /* ---------- karışık yapı resmi ---------- */
  const TUVAL = [0, 1, 2].map(() => document.createElement('canvas'));
  const karma = (i, j) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const gurultu = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), s = (q) => q * q * (3 - 2 * q), u = s(x - i), v = s(y - j);
    return (karma(i, j) * (1 - u) + karma(i + 1, j) * u) * (1 - v) + (karma(i, j + 1) * (1 - u) + karma(i + 1, j + 1) * u) * v;
  };
  const ada = (x, y) => gurultu(x / 11 + 70, y / 11 + 70) + 0.45 * gurultu(x / 4 + 170, y / 4 + 170);
  let esikler = null;
  /** Adaların skor sınırları: alanın verilen payını seçer */
  function esik(pay) {
    if (!esikler) { esikler = []; for (let y = -35; y < 35; y += 0.5) for (let x = -35; x < 35; x += 0.5) esikler.push(ada(x, y)); esikler.sort((a, b) => a - b); }
    return pay >= 1 ? Infinity : esikler[Math.floor(pay * esikler.length)];
  }
  const GENISLIK = 70;   // resmin gösterdiği en, µm
  function yapiCiz(cv, parcalar) {
    const n = cv.width, p = parcalar.filter((q) => q.pay > 0.005).slice(0, 4), g = { genislik: GENISLIK, mx: 0, my: 0, tohum: 1 };
    cv._islah = p.length === 1 && p[0].ad === 'islah';
    if (p.length === 1) { MIKRO.ciz(cv, p[0].tarif, g); return; }
    const cx = cv.getContext('2d'), son = cx.createImageData(n, n); let alt = -Infinity, top = 0;
    const skor = new Float32Array(n * n), yer = new Uint8Array(n * n);
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++) skor[k++] = ada((i / n - 0.5) * GENISLIK, (j / n - 0.5) * GENISLIK);
    p.forEach((q, s) => {
      const t = TUVAL[Math.min(s, 2)]; t.width = t.height = n; MIKRO.ciz(t, q.tarif, g); const harita = MIKRO.harita(t);
      const kaynak = new Uint32Array(t.getContext('2d').getImageData(0, 0, n, n).data.buffer), hedef = new Uint32Array(son.data.buffer);
      top += q.pay; const ust = s === p.length - 1 ? Infinity : esik(top);
      for (let k = 0; k < hedef.length; k++) if (skor[k] >= alt && skor[k] < ust) { hedef[k] = kaynak[k]; yer[k] = harita[k]; }
      alt = ust;
    });
    cx.putImageData(son, 0, 0); MIKRO.harita(cv, yer, g);
  }
  /** Resimdeki her yapıdan birini okla gösterir */
  function oklar(f, cv) {
    const s = f._ok = f._ok || { ok: f.querySelector('.mk-ok'), adlar: f.querySelector('.mk-adlar') }, W = cv.clientWidth, serit = cv.parentElement.offsetTop;
    s.etiket = new Map(); s.adlar.textContent = '';
    const L = MIKRO.hedefler(cv, [], W).filter((h) => h.p !== 'film' || f._p.oran.kalinti > 0.02).slice(0, W < 260 ? 4 : 6);
    for (const h of L) {
      const e = document.createElement('div'), ad = t('mk.y.' + h.p); e.textContent = cv._islah && h.p === 'cita' ? t('mk.ad.temper', { ad }) : ad;
      s.adlar.append(e); s.etiket.set(h.p, e); h.n = [h.fx * W, serit + h.fy * W]; h.w = e.offsetWidth;
    }
    s.ok.setAttribute('viewBox', `0 0 ${W} ${W + 2 * serit}`);
    const kalan = MIKRO.okCiz(s, L, W, serit);
    for (const [p, e] of s.etiket) if (!kalan.has(p)) e.remove();
  }

  function kur(kutu, { oner = null, ayar = null } = {}) {
    const st = { yontem: 'karburleme', tip: 'silindir', taban: 'normalize', dif: false, x: null,
      boy: 25, kT: 925, kSure: 4, kCp: 0.9, dSure: 1, dCp: 0.75, suT: 840, iT: 1000, iSure: 2, f: 100, tabanHV: 300,
      ortam: { karburleme: 'yag', induksiyon: 'polimer', alev: 'su' }, sure: { induksiyon: 2, alev: 20 } };
    for (const k in st) if (ayar && ayar[k] != null) st[k] = ayar[k];
    let celik = null, sonuc = null, zaman = 0, resimZaman = 0, cctZaman = 0, cct = null;

    const giris = (ad) => { const [k, b, a, c, adim] = ALAN[ad]; return `<label data-alan="${ad}"><span>${k ? t(k) : ''}</span><input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" data-adim="${adim}" value="${sayiMetni(st[ad])}"><i>${b.startsWith('ys.') ? t(b) : b}</i></label>`; };
    const secim = (ad, secenekler, sinif) => `<div class="ortamlar ${sinif}" role="radiogroup" data-secim="${ad}">${secenekler.map((s) => `<label><input type="radio" name="ys-${ad}" value="${s}"><span>${t('ys.' + s)}</span></label>`).join('')}</div>`;
    kutu.classList.add('ys');
    kutu.innerHTML = `
      <div class="ys-sol">
        <div data-r="cizim">
          <div class="ys-grafik-bas"><b>${t('ys.g.hv')}</b><span class="ys-soluk">${t('ys.g.hvNot')}</span></div>
          <div class="ys-grafik ys-hv" data-g="hv"></div>
          <div class="ys-grafik-bas"><b data-r="g2ad"></b><span class="ys-soluk" data-r="g2not"></span></div>
          <div class="ys-grafik" data-g="ikinci"></div>
          <label class="ys-kaydir"><span>${t('ys.derinlik')}</span><input type="range" min="0" max="400" data-r="kay"><b data-r="kayY"></b></label>
          <div class="ys-alt">
            <div class="ys-kesit"><div class="ys-grafik-bas"><b>${t('ys.kesit')}</b></div><div data-r="kesit"></div><div class="ys-olcek"><span>150 HV</span><i></i><span>850 HV</span></div></div>
            <div><div class="ys-grafik-bas"><b>${t('ys.m.baslik')}</b><button type="button" class="kucuk-buton" data-r="buyut" aria-pressed="false">${t('mk.buyut')}</button></div><div class="ys-resimler">${['yuzey', 'secili', 'cekirdek'].map((y) => `<figure class="oklu"><b class="mk-ad" data-m="${y}"></b><div class="mk-oklu"><div class="mk-cerceve"><canvas width="10" height="10" role="img"></canvas><div class="mk-olcek"><span>20 µm</span><i style="width:0"></i></div></div><svg class="mk-ok" aria-hidden="true"></svg><div class="mk-adlar" aria-hidden="true"></div></div><figcaption><span></span></figcaption></figure>`).join('')}</div>
            <p class="ys-soluk">${t('ys.m.not')}</p></div>
          </div>
          <div class="ys-cct"><div class="ys-grafik-bas"><b>${t('cct.aria')}</b><span class="ys-soluk" data-r="cctAd"></span></div><p class="ys-soluk" data-r="cctYok"></p><div data-r="cct" id="cctYuzey"></div></div>
          <details class="ys-tablo"><summary>${t('ys.tablo')}</summary><div data-r="tablo"></div></details>
        </div>
        <p data-r="bos">${t('ys.celikSec')}</p>
      </div>
      <div class="ys-sag">
        <h3>${t('ys.yontem')}</h3>
        <div class="ys-bolum">${secim('yontem', ['karburleme', 'induksiyon', 'alev'], 'ys-sekme')}<div data-r="oneri"></div></div>
        <h3>${t('ys.sonuc')} <span class="ys-soluk" data-r="celikAd"></span></h3>
        <div class="ys-bolum ys-sonuc" data-r="sonuc" aria-live="polite"></div>
        <h3>${t('ys.parca')}</h3>
        <div class="ys-bolum">
          ${secim('tip', ['silindir', 'levha'], 'ys-iki')}
          <div class="ys-giris">${Object.keys(ALAN).filter((a) => a !== 'tabanHV' && a !== 'dSure' && a !== 'dCp').map(giris).join('')}</div>
          <label class="ys-onay" data-r="difKutu"><input type="checkbox" data-r="dif"> ${t('ys.dif')}</label>
          <div class="ys-giris" data-r="difAlan">${giris('dSure')}${giris('dCp')}</div>
          <fieldset class="ys-grup"><legend>${t('ys.ortam')}</legend>${secim('ortam', ['su', 'yag', 'polimer'], 'ys-uc')}<div class="ys-soluk" style="margin-top:5px" data-r="ortamNot"></div></fieldset>
          <fieldset class="ys-grup" data-r="tabanKutu"><legend>${t('ys.taban')}</legend>${secim('taban', ['normalize', 'islah'], 'ys-iki')}<div class="ys-giris">${giris('tabanHV')}</div></fieldset>
        </div>
      </div>`;
    const R = Object.fromEntries([...kutu.querySelectorAll('[data-r]')].map((e) => [e.dataset.r, e])), G = Object.fromEntries([...kutu.querySelectorAll('[data-g]')].map((e) => [e.dataset.g, e]));
    const alanlar = Object.fromEntries([...kutu.querySelectorAll('[data-alan]')].map((e) => [e.dataset.alan, e]));
    const sekiller = [...kutu.querySelectorAll('figure')];

    /* ---------- girdiler ---------- */
    const isitma = () => st.yontem !== 'karburleme';
    const alanAdi = (ad) => (ad === 'boy' ? t(st.tip === 'silindir' ? 'ys.cap' : 'ys.kalinlik') : t(ALAN[ad][0]));
    const kullanilan = () => ['boy', ...ALANLAR[st.yontem].filter((a) => st.dif || !a.startsWith('d')), ...(isitma() && st.taban === 'islah' ? ['tabanHV'] : [])];
    function formYaz() {
      for (const [ad, e] of Object.entries(alanlar)) { e.hidden = !kullanilan().includes(ad); const i = e.querySelector('input'); if (document.activeElement !== i) i.value = sayiMetni(st[ad]); }
      alanlar.boy.querySelector('span').textContent = alanAdi('boy');
      R.difKutu.hidden = isitma(); R.difAlan.hidden = isitma() || !st.dif; R.dif.checked = st.dif; R.tabanKutu.hidden = !isitma();
      const deger = { yontem: st.yontem, tip: st.tip, taban: st.taban, ortam: st.ortam[st.yontem] };
      for (const k of kutu.querySelectorAll('[data-secim]')) for (const i of k.querySelectorAll('input')) { i.checked = i.value === deger[k.dataset.secim]; i.parentElement.classList.toggle('secili', i.checked); }
      R.ortamNot.textContent = t('ys.ortam.' + deger.ortam);
      const yuksek = celik && celik.bilesim.C > 0.25, uygunsuz = celik && (isitma() ? celik.bilesim.C < 0.3 : yuksek), ad = isitma() ? '42CrMo4' : '16MnCr5';
      R.oneri.innerHTML = uygunsuz ? `<div class="ys-bilgi">${t(isitma() ? 'ys.oner.ind' : 'ys.oner.karb')}${oner ? `<br><button type="button" class="kucuk-buton">${t('ys.dene', { ad })}</button>` : ''}</div>` : !celik && oner ? `<button type="button" class="kucuk-buton ys-dene">${t('ys.dene', { ad })}</button>` : '';
      const b = R.oneri.querySelector('button'); if (b) b.onclick = () => oner(ad);
    }
    /** Aralık dışı ilk alanın iletisi ya da null */
    function denetle() {
      let ileti = null;
      for (const [ad, e] of Object.entries(alanlar)) {
        const [, , a, b] = ALAN[ad], kotu = kullanilan().includes(ad) && !(st[ad] >= a && st[ad] <= b);
        e.querySelector('input').setAttribute('aria-invalid', kotu);
        if (kotu && !ileti) ileti = t('ys.aralik', { ad: alanAdi(ad), a: say(a, a % 1 ? 2 : 0), b: say(b, b % 1 ? 1 : 0) });
      }
      return ileti;
    }
    for (const [ad, e] of Object.entries(alanlar)) e.querySelector('input').oninput = (o) => { st[ad] = Number(o.target.value.trim().replace(',', '.') || NaN); if (ad === 'iSure') st.sure[st.yontem] = st.iSure; planla(); };
    R.dif.onchange = () => { st.dif = R.dif.checked; st.x = null; formYaz(); planla(); };
    kutu.addEventListener('change', (o) => {
      const ad = o.target.type === 'radio' && o.target.closest('[data-secim]')?.dataset.secim; if (!ad) return;
      if (ad === 'ortam') st.ortam[st.yontem] = o.target.value; else st[ad] = o.target.value;
      if (ad === 'yontem') { st.x = null; if (isitma()) st.iSure = st.sure[st.yontem]; }
      formYaz(); planla(0);
    });

    /* ---------- hesap ---------- */
    function planla(bekle = 160) { clearTimeout(zaman); zaman = setTimeout(hesapla, bekle); }
    function hesapla() {
      const ileti = celik ? denetle() : t('ys.celikSec');
      sonuc = null;
      if (ileti) { bosGoster(ileti); return; }
      const { bilesim, veri } = celik, donusum = veri ? Isitma.donusumSicakliklari(veri, bilesim.C) : null;
      if (Cct.hesapla(bilesim, { hiz_C_s: 30 }).uyarilar.some((u) => u.kod === 'bilesim_disi')) { bosGoster(t('ys.kapsam')); return; }
      if (isitma() && !donusum) { bosGoster(t('ys.veriYok')); return; }
      const ortak = { yontem: st.yontem, bilesim, geometri: st.tip === 'silindir' ? { tip: 'silindir', cap_mm: st.boy } : { tip: 'levha', kalinlik_mm: st.boy }, ortam: st.ortam[st.yontem], donusum };
      try {
        sonuc = Sertlestirme.hesapla(isitma()
          ? { ...ortak, T: st.iT, sure_s: st.iSure, frekans_kHz: st.f, taban: st.taban === 'islah' ? { tip: 'islah', HV: st.tabanHV } : { tip: 'normalize' } }
          : { ...ortak, suVermeT: st.suT, sinirVerisi: veri || undefined,
            adimlar: [{ T: st.kT, sure_saat: st.kSure, Cp: st.kCp }, ...(st.dif ? [{ T: st.kT, sure_saat: st.dSure, Cp: st.dCp }] : [])] });
      } catch (e) {
        if (!(e instanceof RangeError)) throw e;
        bosGoster(t('ys.hesapYok')); return;
      }
      R.cizim.hidden = false; R.bos.hidden = true;
      if (st.x === null || st.x > sonX()) st.x = Math.min(sonX(), sonuc.derinlik_mm || sonX() / 3);
      sonucYaz(); grafikler(); kesit(); tablo(); seciliYaz();
    }
    const sonX = () => sonuc.noktalar[sonuc.noktalar.length - 1].x;
    function bosGoster(ileti) { R.cizim.hidden = true; R.bos.hidden = false; R.bos.textContent = ileti; R.sonuc.innerHTML = `<div class="uyari" style="margin:0">${ileti}</div>`; }

    function aralik(n) {
      const h = [n.alt, n.ust].map((v) => Cct.HRC(v)), hrc = h.every((v) => v !== null) ? t('ys.yaklasik', { h: `${say(h[0])}–${say(h[1])}` }) : '';
      return n.ust - n.alt < 1 ? `${say(n.HV)} HV<small>${t('ys.girilen')}</small>` : `${hvYaz(n.alt)}–${hvYaz(n.ust)} HV${hrc ? `<small>${hrc}</small>` : ''}`;
    }
    function uyariMetni(kod) {
      for (const k of [Sertlestirme.UYARILAR, Isitma.UYARILAR, Karburleme.UYARILAR, Cct.UYARILAR]) if (k[kod]) return k[kod][DIL];
      return kod;
    }
    function sonucYaz() {
      const s = sonuc, d = s.derinlik_mm, karb = !isitma();
      const sayi = d === null ? t('ys.boydan') : d === 0 ? t('ys.yok') : `${say(d, d < 10 ? 1 : 0)} mm${s.pay ? ` <small>± ${yz(100 * s.pay)}</small>` : ''}`;
      const satir = [['ys.yuzeyHV', aralik(s.noktalar[0])], ['ys.cekirdekHV', aralik(s.cekirdek)]];
      if (karb) satir.push([t('ys.kd', { o: yz(0.35, 2) }), s.karbonDerinligi_mm ? `${say(s.karbonDerinligi_mm, 1)} mm` : '—'], ['ys.yc', `${yz(s.yuzeyC, 2)} ${s.guvenilmez ? '' : '± ' + say(0.1, 1)}`]);
      else satir.push(['ys.guc', `${say(s.guc_kW_cm2, 1)} kW/cm²`]);
      const onemli = s.uyarilar.filter((u) => Sertlestirme.GUVENSIZ.includes(u.kod)), diger = s.uyarilar.filter((u) => !onemli.includes(u) && u.kod !== 'alev_olculmedi');
      R.sonuc.classList.toggle('ys-soluklas', s.guvenilmez);
      R.sonuc.innerHTML = `<div class="ys-soluk">${karb ? t('ys.d.karburleme') : t('ys.d.isitma', { o: yz(80), hv: say(sonuc.sinirHV) })}</div><div class="ana">${sayi}</div>`
        + (d === null ? `<div class="ys-soluk">${t('ys.boydan.a')}</div>` : '')
        + (st.yontem === 'alev' ? `<div class="ys-soluk">${t('ys.alevNot')}</div>` : '')
        + (onemli.length ? `<div class="uyari"><b>${t('ys.guvenilmez')}</b>${onemli.map((u) => `<br>${uyariMetni(u.kod)}`).join('')}</div>` : '')
        + `<dl>${satir.map(([a, b]) => `<div><dt>${a.startsWith('ys.') ? t(a) : a}</dt><dd>${b}</dd></div>`).join('')}</dl><div class="ys-soluk">${t('ys.menevis')}</div>`
        + diger.map((u) => `<div class="ys-bilgi">${uyariMetni(u.kod)}</div>`).join('');
    }

    /* ---------- grafikler ---------- */
    const SOL = 46, SAG = 14;
    const adimSec = (aralik_, n) => { const h = aralik_ / n, u = 10 ** Math.floor(Math.log10(h)); return [1, 2, 2.5, 5, 10].map((k) => k * u).find((k) => k >= h); };
    const isaretler = (a, b, n) => { const s = adimSec(b - a, n), r = []; for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + s * 1e-6; v += s) r.push(v); return { r, d: Math.max(0, Math.min(3, -Math.floor(Math.log10(s) + 1e-9) + (/25/.test(String(s)) && s < 10 ? 1 : 0))) }; };
    const olcekX = () => { const w = kutuEn(); return (x) => SOL + (w - SOL - SAG) * x / sonX(); };
    const kutuEn = () => Math.max(260, G.hv.clientWidth);
    /** c: { ust, alt (değer aralığı), boy, deger(n), bant?, sinirlar: [[değer, yazı, altta mı]], dikey?, eksen? } */
    function grafik(yer, c) {
      const w = kutuEn(), usty = 10, alty = c.boy - (c.eksen ? 36 : 10), X = olcekX(), Y = (v) => alty - (alty - usty) * (v - c.alt) / (c.ust - c.alt), n = sonuc.noktalar;
      const yol = (f) => n.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)} ${Y(f(p)).toFixed(1)}`).join('');
      const y = isaretler(c.alt, c.ust, c.boy > 200 ? 5 : 3), x = isaretler(0, sonX(), w < 480 ? 4 : 8);
      yer.innerHTML = `<svg viewBox="0 0 ${w} ${c.boy}" height="${c.boy}" role="img" aria-label="${c.ad}">
        ${y.r.map((v) => `<line class="izgara-cizgi" x1="${SOL}" x2="${w - SAG}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${SOL - 7}" y="${Y(v) + 4}" text-anchor="end">${say(v, y.d)}</text>`).join('')}
        <line class="taban" x1="${SOL}" x2="${w - SAG}" y1="${alty}" y2="${alty}"/>
        ${c.eksen ? x.r.map((v) => `<line class="taban" x1="${X(v)}" x2="${X(v)}" y1="${alty}" y2="${alty + 4}"/><text x="${X(v)}" y="${alty + 17}" text-anchor="middle">${say(v, x.d)}</text>`).join('') + `<text class="soluk-yazi" x="${(SOL + w - SAG) / 2}" y="${alty + 32}" text-anchor="middle">${t('ys.eksen')}</text>` : ''}
        ${c.bant ? `<path class="bant" d="${yol((p) => p.ust)}${[...n].reverse().map((p) => `L${X(p.x).toFixed(1)} ${Y(p.alt).toFixed(1)}`).join('')}Z"/>` : ''}
        ${c.sinirlar.filter(([v]) => v > c.alt && v < c.ust).map(([v, yazi, altta]) => `<line class="sinir" x1="${SOL}" x2="${w - SAG}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${w - SAG - 2}" y="${Y(v) + (altta ? 14 : -5)}" text-anchor="end">${yazi}</text>`).join('')}
        <path class="egri" d="${yol(c.deger)}"/>
        ${c.dikey ? `<line class="sinir" x1="${X(c.dikey)}" x2="${X(c.dikey)}" y1="${usty}" y2="${alty}"/>` : ''}
        <line class="secili-cizgi" y1="${usty}" y2="${alty}"/><circle class="secili-nokta" r="5"/></svg><div class="ys-ipucu" hidden></div>`;
      yer._c = { ...c, X, Y };
    }
    function grafikler() {
      const n = sonuc.noktalar, D = celik.veri ? Isitma.donusumSicakliklari(celik.veri, celik.bilesim.C) : null;
      const enUst = Math.max(...n.map((p) => p.ust), sonuc.cekirdek.ust);
      grafik(G.hv, { ad: t('ys.g.hv'), boy: 250, alt: 0, ust: Math.ceil(enUst / 100) * 100, deger: (p) => p.HV, bant: true, dikey: sonuc.derinlik_mm || 0, sinirlar: [[sonuc.sinirHV, `${say(sonuc.sinirHV)} HV`, false]] });
      G.ikinci.className = 'ys-grafik ' + (isitma() ? 'ys-t' : 'ys-c');
      R.g2ad.textContent = t(isitma() ? 'ys.g.t' : 'ys.g.c'); R.g2not.textContent = t(isitma() ? 'ys.g.tNot' : 'ys.g.cNot');
      if (isitma()) grafik(G.ikinci, { ad: t('ys.g.t'), boy: 190, eksen: true, alt: Math.max(0, Math.floor(Math.min(...n.map((p) => p.T), 600) / 200) * 200), ust: Math.ceil((st.iT + 20) / 100) * 100, deger: (p) => p.T, dikey: sonuc.derinlik_mm || 0, sinirlar: [[D.A3, `A3 ${say(D.A3)} °C`, false], [D.A1, `A1 ${say(D.A1)} °C`, true]] });
      else grafik(G.ikinci, { ad: t('ys.g.c'), boy: 170, eksen: true, alt: 0, ust: Math.ceil(Math.max(...n.map((p) => p.C)) * 5 + 0.2) / 5, deger: (p) => p.C, dikey: sonuc.derinlik_mm || 0, sinirlar: [[0.35, `${yz(0.35, 2)} C`, false]] });
    }
    const ikinciYazi = (p) => (isitma() ? `${say(p.T)} °C` : `${yz(p.C, 2)} C`);
    function xBul(yer, o) { const k = yer.getBoundingClientRect(); return Math.min(1, Math.max(0, (o.clientX - k.left - SOL) / (k.width - SOL - SAG))) * sonX(); }
    for (const yer of [G.hv, G.ikinci]) {
      yer.onpointermove = (o) => {
        if (!sonuc) return;
        const x = xBul(yer, o), p = sonuc.nokta(x), ip = yer.querySelector('.ys-ipucu'), h = Cct.HRC(p.HV), k = yer.getBoundingClientRect();
        if (o.buttons & 1) { sec(x); }
        ip.hidden = false; ip.innerHTML = `${say(x, 2)} mm<br>${say(p.HV)} HV${h === null ? '' : ` · ${say(h)} HRC`}<br>${ikinciYazi(p)}`;
        ip.style.left = Math.min(k.width - ip.offsetWidth - 4, Math.max(0, o.clientX - k.left + 14)) + 'px'; ip.style.top = Math.max(0, o.clientY - k.top - 60) + 'px';
      };
      yer.onpointerleave = () => { const i = yer.querySelector('.ys-ipucu'); if (i) i.hidden = true; };
      yer.onpointerdown = (o) => { if (sonuc && !o.button) sec(xBul(yer, o)); };
    }
    R.kay.oninput = () => { if (sonuc) sec(R.kay.value / 400 * sonX()); };
    function sec(x) { st.x = x; seciliYaz(); }

    /* ---------- kesit, mikroyapılar, tablo ---------- */
    const renk = (hv) => `color-mix(in oklab, var(--bantb-vurgu) ${Math.round(8 + 92 * Math.min(1, Math.max(0, (hv - 150) / 700)))}%, var(--yuzey))`;
    function kesit() {
      const Rr = st.boy / 2, xs = [...sonuc.noktalar.map((p) => p.x).filter((_, i) => i % 2 === 0), Rr], hv = xs.map((x) => (x === Rr ? sonuc.cekirdek : sonuc.nokta(x)).HV), d = sonuc.derinlik_mm, yuv = st.tip === 'silindir';
      const dur = (oranlar) => oranlar.map(([o, h]) => `<stop offset="${(100 * o).toFixed(2)}%" style="stop-color:${renk(h)}"/>`).join('');
      const ic = xs.map((x, i) => [x, hv[i]]).filter(([x], i, a) => !i || x > a[i - 1][0]);
      R.kesit.innerHTML = `<svg viewBox="0 0 200 200" role="img" aria-label="${t('ys.kesitAria')}"><defs>${yuv
        ? `<radialGradient id="ysG" gradientUnits="userSpaceOnUse" cx="100" cy="100" r="92">${dur([...ic].reverse().map(([x, h]) => [1 - x / Rr, h]))}</radialGradient>`
        : `<linearGradient id="ysG" x1="0" x2="0" y1="0" y2="1">${dur([...ic.map(([x, h]) => [x / Rr / 2, h]), ...[...ic].reverse().map(([x, h]) => [1 - x / Rr / 2, h])])}</linearGradient>`}</defs>
        ${yuv ? `<circle cx="100" cy="100" r="92" fill="url(#ysG)" stroke="var(--metin)"/>${d ? `<circle cx="100" cy="100" r="${92 * (1 - d / Rr)}" class="ys-sinir"/>` : ''}`
        : `<rect x="8" y="30" width="184" height="140" fill="url(#ysG)" stroke="var(--metin)"/>${d ? [30 + 70 * d / Rr, 170 - 70 * d / Rr].map((y) => `<line x1="8" x2="192" y1="${y}" y2="${y}" class="ys-sinir"/>`).join('') : ''}`}
        <text x="100" y="105" text-anchor="middle" font-size="14" fill="var(--metin)">${yuv ? 'Ø' : ''}${say(st.boy)} mm</text></svg>`;
    }
    function yapiYazisi(p) {
      const sira = Object.entries(p.oran).filter(([, o]) => o >= 0.005).sort((a, b) => b[1] - a[1]).map(([k, o]) => t('ys.o.' + k, { o: yz(100 * o) }));
      return sira.join(' · ');
    }
    function seciliYaz() {
      if (!sonuc) return;
      const p = sonuc.nokta(st.x);
      R.kay.value = Math.round(400 * st.x / sonX()); R.kayY.textContent = `${say(st.x, 2)} mm`;
      R.kay.setAttribute('aria-valuetext', `${say(st.x, 2)} mm, ${say(p.HV)} HV`);
      for (const yer of [G.hv, G.ikinci]) {
        const c = yer._c, x = c.X(st.x), l = yer.querySelector('.secili-cizgi'), n = yer.querySelector('.secili-nokta');
        l.setAttribute('x1', x); l.setAttribute('x2', x); n.setAttribute('cx', x); n.setAttribute('cy', c.Y(c.deger(p)));
      }
      const yerler = [[t('ys.m.yuzey'), sonuc.noktalar[0]], [t('ys.m.secili', { x: say(st.x, 2) }), p], [t('ys.m.cekirdek'), sonuc.cekirdek]];
      yerler.forEach(([ad, q], i) => {
        const f = sekiller[i], y = yapiYazisi(q); f.querySelector('b').textContent = `${ad}: ${say(q.HV)} HV`;
        f.querySelector('figcaption span').textContent = y; f.querySelector('canvas').setAttribute('aria-label', `${ad}: ${y}`); f._p = q;
      });
      clearTimeout(resimZaman); resimZaman = setTimeout(() => resimler(0), 90);
      R.cctAd.textContent = t('ys.cct', { x: say(st.x, 2), C: yz(p.C, 2) });
      clearTimeout(cctZaman); cctZaman = setTimeout(() => cctYaz(p, st.x), 200);
    }
    /** Seçili derinliğin kendi karbonuyla CCT diyagramı ve o derinliğin soğuma eğrisi */
    function cctYaz(p, x) {
      if (!sonuc) return;
      const b = { ...celik.bilesim, C: p.C }, neden = p.ostenit === 0 ? 'ys.cctIsinmadi' : Cct.hesapla(b, { hiz_C_s: 10, adim: 2 }).uyarilar.some((u) => u.kod === 'bilesim_disi') ? 'ys.kapsam' : null;
      R.cct.hidden = !!neden; R.cctYok.hidden = !neden; R.cctYok.textContent = neden ? t(neden) : '';
      if (neden) return;
      if (!cct) cct = CctKarti.kur(R.cct);
      cct.yaz({ bilesim: b, egriler: [{ ad: t('ys.cctEgri', { x: say(x, 2) }), ...sonuc.egri(x) }] });
    }
    function resimler(i) {
      if (!sonuc || i > 2) return;
      const f = sekiller[i], cv = f.querySelector('canvas'), en = cv.clientWidth, n = Math.max(120, Math.min(420, Math.round(en * Math.min(window.devicePixelRatio || 1, 1.5)))), p = Sertlestirme.tarifler(f._p, celik.bilesim), k = JSON.stringify([p, n]);
      f.querySelector('.mk-olcek i').style.width = 20 / GENISLIK * en + 'px';
      if (f._k !== k && en) { if (cv.width !== n) cv.width = cv.height = n; yapiCiz(cv, p); f._k = k; f._okEn = 0; }
      if (en && f._okEn !== en) { oklar(f, cv); f._okEn = en; }
      resimZaman = setTimeout(() => resimler(i + 1), 0);
    }
    function tablo() {
      const n = sonuc.noktalar.filter((_, i) => i % 4 === 0).concat(sonuc.cekirdek);
      R.tablo.innerHTML = `<table><tr><th>${t('ys.t.derinlik')}</th><th>${isitma() ? '°C' : '% C'}</th><th>HV</th><th>HRC</th><th>${t('ys.t.aralik')}</th><th>${t('ys.t.martenzit')}</th></tr>${n.map((p) => { const h = Cct.HRC(p.HV); return `<tr><td>${say(p.x, 2)}</td><td>${isitma() ? say(p.T) : say(p.C, 2)}</td><td>${say(p.HV)}</td><td>${h === null ? '—' : say(h)}</td><td>${say(p.alt)}–${say(p.ust)}</td><td>${yz(100 * p.oran.martenzit)}</td></tr>`; }).join('')}</table>`;
    }
    R.buyut.onclick = () => {
      const b = R.cizim.classList.toggle('ys-buyuk'); R.buyut.setAttribute('aria-pressed', b); R.buyut.textContent = t(b ? 'mk.kucult' : 'mk.buyut');
      resimler(0);
    };
    let en = 0;
    new ResizeObserver(() => { const w = G.hv.clientWidth; if (sonuc && w && Math.abs(w - en) > 1) { en = w; grafikler(); seciliYaz(); } }).observe(R.cizim);

    formYaz(); hesapla();
    return {
      celik(c) { celik = c; R.celikAd.textContent = c ? c.ad : ''; st.x = null; formYaz(); planla(0); },
      yontem(y) { st.yontem = y; st.x = null; if (isitma()) st.iSure = st.sure[y]; formYaz(); planla(0); },
      ayar: () => ({ ...st }),
      durum: () => ({ ...st, sonuc }),
    };
  }
  return { kur };
})();
