# Faz Atlası — Fe–C ve çelikler için hesaplanmış faz diyagramı

[English](README.md) · **Türkçe** · [Uygulamayı aç](https://acarcemal.github.io/faz-atlasi/)

Fe–C diyagramı sektörde (döküm, ısıl işlem, kaynak) ve derslerde her gün kullanılıyor ama hâlâ çoğunlukla kâğıt ve cetvelle
okunuyor. Ücretsiz çevrimiçi araçlar genelde bir resmin üstünde ok gezdiriyor. Thermo-Calc, JMatPro gibi hesap yapan
programlar ise çok pahalı. **Faz Atlası** ikisinin arasındaki boşluğu doldurmaya çalışıyor.

**Hiçbir resim kullanılmaz.** Her sınır, termodinamik dengenin (CALPHAD yöntemi) bilgisayarda hesaplanmasından çizilir.
Uygulama Türkçe ve İngilizcedir (sağ üstteki **TR | EN**), tek bir web sayfasıdır, internetsiz de çalışır.

![Isıl işlem modu: 42CrMo4 çeliğinin hesaplanmış kesiti, ısıl işlem bantları ve sabitlenmiş bir noktanın bilgi kartı](gorseller/1-kesit-42CrMo4.png)

| Fe–C diyagramı | Bilgi pencereleri | Telefonda |
|---|---|---|
| ![Fe–C diyagramı, α+γ bölgesinde bağlantı çizgisi ve kaldıraç kuralı](gorseller/2-fe-c-diyagrami.png) | ![Isıl işlem sıcaklıkları bilgi penceresi](gorseller/3-bilgi-penceresi.png) | ![Telefon görünümü](gorseller/4-telefon.png) |

## Neler yapabiliyor?

**Faz diyagramı**
- Hesaplanmış metastabil Fe–Fe₃C diyagramı (400–1600 °C).
- Karbon ve sıcaklık seçilince o noktadaki fazlar, kaldıraç kuralıyla faz oranları ve her fazın kendi karbonu görünür.
- O karbon için A1, A3, Acm, solidus ve likidus listelenir; seçilen sıcaklıktaki bütün bölge sınırları gösterilir.
- Seçilen karbon ve sıcaklıktaki denge yapısı çizilir; alaşımlı çelikte karbürler ve σ gibi fazlar da kendi payıyla görünür.
- Yavaş soğuma sonrası mikroyapı (proötektoid faz, perlit, ledeburit oranları) hesaplanır.
- Noktalar sabitlenip (Shift + tık) üstüne gelinerek karşılaştırılabilir.

**Isıl işlem ve alaşım**
- **546 çeliklik** aranabilir kütüphane: karbon, düşük alaşımlı, sementasyon, yay, rulman, takım ve paslanmaz (östenitik,
  martenzitik, ferritik, dupleks) çelikler; EN/ISO standartları ve iki açık veri setinden. Her normla aranır: EN, W.Nr., AISI/SAE,
  UNS, ASTM, JIS, GOST (42CrMo4, 1.7225, 4140, SCM440 ve G41400 aynı çeliği bulur). Kullanıcı kendi bileşimini girip kaydedebilir.
- **336 alaşım ailesinin hesaplanmış kesiti:** Alaşımı birbirine yakın çelikler aynı dikey kesiti paylaşır; karbürler (M₇C₃,
  M₂₃C₆, M₆C, MC), oluştuğu yerde σ, χ ve Laves, üç–dört fazlı bölgeler görünür. Her çeliğin kendi kritik sıcaklıkları ayrıca
  hesaplanıp ailesininkilerle karşılaştırılır: 5 °C'den fazla sapan çelik kendi alt ailesine ayrılır, kalanlarda çizgiler çeliğin
  kendi değerlerine kaydırılarak çizilir.
- **Çelik sınıfına göre ısıl işlem:** Dönüşümlü çeliklerde Ae1/Ae3, karbür çözünmesi ve tam tavlama / sertleştirme, normalizasyon,
  küreselleştirme, gerilim giderme bantları; östenitik paslanmazda bunların yerine çözeltiye alma, hassaslaşma riski, σ, Ms
  (Eichelman–Hull) ve Md30 (Angel); dupleks ve ferritik paslanmazların kendi modları vardır.
- **Mikroyapı çizimi:** beklenen yapı (ferrit + perlit, Fe₃C ağı, küresel karbür, beynit, kalıntı östenitli çıta/plaka martenzit,
  temperlenmiş martenzit; kütüphanedeki paslanmazlarda ikizli östenit, ferrit, dubleks ve δ-ferrit) hesaplanan paylarla çizilir; 120 µm'den 4 µm'ye yakınlaştırılır. Temsilidir, mikrograf değildir.
- Soğuma ortamına göre beklenen yapı, Ms, kalıntı östenit, martenzit sertliği ve sertleşebilirlik (D<sub>I</sub>) hesaplanır.
- **CCT diyagramı:** düşük alaşımlı çelikte, seçilen çap ve ortam için yüzeyin ve merkezin soğuma eğrisi, yapısı ve sertlik aralığı. Hesap, hiç görmediği çeliklerde ölçülen sertlikten ortalama 36 HV saptı (1.100 ölçüm). Yayımlanmış dilatometre diyagramlarıyla karşılaştırmak için sabit hızlı görünüm de var.
- **Temperleme:** seçilen sıcaklık ve sürede sertlik; görülmemiş çelikte ortalama sapma 2,1 HRC (34 çelik, 1.466 ölçüm). Yöntem, veri ve zayıf yerler: [docs/cct-kalibrasyon.md](docs/cct-kalibrasyon.md).
- **Kristal yapısı:** faz adına basınca birim hücresi atom atom açılır (östenit, ferrit, martenzit, sementit, M₂₃C₆, M₇C₃, M₆C, MC, M₂C, σ, χ, Laves). Alaşım atomları, o çelik için hesaplanan payla metal yerlerine yerleşir; hangi atomun tam hangi yerde durduğu temsilidir.
- Her çelikte, sınıfının 746 ölçülmüş Ac1/Ac3 değerine ne kadar uyduğu yazar (*Doğrulama* bölümü).
- Her kartta, konuyu terim terim anlatan bir bilgi penceresi (i) vardır.

## Açmak

- **İnternetten:** [acarcemal.github.io/faz-atlasi](https://acarcemal.github.io/faz-atlasi/) — kurulum yok, telefonda da açılır.
  İngilizce açmak için adresin sonuna `?lang=en` ekle.
- **Kendi bilgisayarından:** `web/index.html` dosyasına çift tıklaman yeterli; sunucu ya da internet gerekmez. Yerel bir sunucuyla açmak istersen:

```bash
python -m http.server 8731 --directory web
```

- **Hesap sunucusuyla (isteğe bağlı):** Sayfa bir FastAPI sunucusuyla da çalışır; o zaman tıklanan her noktanın faz oranları ve
  elle girilen bileşimin ısıl işlem rejimi anlık hesaplanır. Sunucu yoksa geri kalan her şey statik veri dosyalarından gelir.
  Kurulum: [backend/README.tr.md](backend/README.tr.md).

## Güvenli mi?

Evet. Faz Atlası yalnızca bir web sayfasıdır:

- **Kurulum yoktur:** `.exe` ya da çalıştırılacak bir program yoktur. `web/` klasöründe sadece HTML, CSS, JavaScript ve
  veri dosyaları (`web/veri/`) bulunur.
- **Başka kimseye bir şey göndermez:** Analitik, çerez, reklam ya da üçüncü taraf bağlantısı yoktur; sayfa internetsiz çalışır.
  Bir web adresinden açıldığında, aynı adrese bir kez hesap sunucusu olup olmadığını sorar (`/api/v1/health`); GitHub Pages'te
  sunucu yoktur ve sayfa statik veri dosyalarını kullanır. Dosya olarak açıldığında hiç istek yapmaz. Kaydettiğin çelikler ve
  sabitlediğin noktalar yalnızca kendi tarayıcında (localStorage) saklanır.
- **Tarayıcının korumalı alanında çalışır:** Bilgisayarındaki dosyalara ya da başka programlara erişemez.
- **İndirmeden de deneyebilirsin:** GitHub Pages bağlantısından açtığında bilgisayarına hiçbir dosya inmez.
- **Kod açıktır, kendin doğrulayabilirsin:** Web klasöründeki bütün ağ isteklerini şu komutla görebilirsin. Sonuçta SVG ad alanı
  (`http://www.w3.org/2000/svg`), bağlantı önizlemesi için `<meta>` etiketlerindeki sayfanın kendi adresi ve `web/api.js`'teki
  `fetch` çıkar; o da yalnızca sayfanın kendi adresine (ya da `?api=` ile senin verdiğin sunucuya) bağlanır.

  ```bash
  grep -rnE "fetch\(|XMLHttpRequest|WebSocket|sendBeacon|https?://|eval\(" web --include=*.js --include=*.html
  ```

`hesap/` klasöründeki Python scriptleri sayfayı kullanmak için gerekli değildir; yalnızca verileri baştan hesaplamak
isteyenler içindir.

## Nasıl hesaplanıyor?

| Bölüm | Yöntem | Veri / kaynak |
|---|---|---|
| İkili Fe–C diyagramı | pycalphad ile Gibbs enerjisi minimizasyonu | Fei & Brosh (2014), `cfe_broshe.tdb` |
| Alaşımlı çelik kesitleri | pycalphad, alaşım sabit, C 0–%1,8, 550–1100 °C; 5 °C'de bir sınır izleme | MatCalc açık çelik veritabanı mc_fe v2.062 (TU Wien) |
| Alaşım aileleri | Bileşim toleransı içindeki çelikler kesiti paylaşır; kendi Ae1, Ae3 ya da karbür/σ çözünmesi 5 °C'den fazla sapan çelik alt aileye ayrılır | Her çelik için ayrı CALPHAD hesabı |
| Isıl işlem rejimi | Çeliğin kendi bileşiminde Ae1, Ae3, karbür çözünme, δ-ferrit, σ çözünme (±2 °C); mod çelik sınıfına göre | MatCalc mc_fe; östenitik paslanmazda Eichelman & Hull (1953), Angel (1954) |
| Alaşımın kritik sıcaklıklara etkisi (hesap olmayan bileşimler) | Hesaplanan ikili eğriler + alaşım katsayıları | Andrews (1965); ötektoid C kayması Bain |
| Ms, kalıntı östenit | Empirik bağıntılar | %0,3 C altında Andrews (1965), %0,5 C üstünde van Bohemen (2012); Koistinen & Marburger (1959) |
| Martenzit sertliği, sertleşebilirlik | Empirik bağıntılar | Hodge & Orehoski (1946), ASTM A255 |

### İkili Fe–C: hesap ve ders kitabı karşılaştırması

| Nokta | Ders kitabı | Hesap |
|---|---|---|
| Ötektoid | 727 °C, %0,76 C | 726,5 °C, %0,762 C |
| Ötektik | 1147 °C, %4,3 C | 1148,2 °C, %4,38 C (γ'nın en fazla C'si %2,05) |
| Peritektik | 1495 °C | 1494,6 °C |
| Saf Fe α→γ / γ→δ / ergime | 912 / 1394 / 1538 °C | 911,6 / 1394,3 / 1537,8 °C |

Kitaplardaki %2,14 ve %4,3 değerleri eski deneysel derlemelerdir. Hesap, güncel termodinamik değerlendirmeye dayanır.

### Alaşımlı çelikler: hesap ve literatür karşılaştırması

Hesaplananlar denge (Ae) değerleridir; ölçülen Ac değerleri ısıtma hızı nedeniyle birkaç derece daha yüksektir.

| Çelik | Hesap | Literatür (ölçülen) | Yalnızca formülle |
|---|---|---|---|
| C45 | Ae1 717 / Ae3 771 °C | Ac1 ~725 / Ac3 ~780 °C | 727 / 767 °C |
| 42CrMo4 | Ae1 727 / Ae3 771 °C | Ac1 ~730–745 / Ac3 ~780–790 °C | 744 / 766 °C |
| 16MnCr5 | Ae1 713 / Ae3 815 °C | Ac1 ~730–740 / Ac3 ~830 °C | — |
| 100Cr6 | Ae1 736 / Aecm 889 °C | Ac1 ~745 / Accm ~890–900 °C | 755 / 958 °C |

### Doğrulama: 746 ölçümle karşılaştırma

Hesaplanan Ae1/Ae3 değerleri, Cambridge Materials Algorithms Project'teki 716 bileşimin dilatometriyle ölçülmüş Ac1/Ac3 değerleriyle
karşılaştırıldı ([MAP_DATA_AUSTENMAT](https://www.phase-trans.msm.cam.ac.uk/map/data/materials/austenmat-b.html); Gavard,
Bhadeshia, MacKay & Suzuki, *Mater. Sci. Technol.* 12 (1996) 453). Düşük alaşımlı çelikler, yavaş ısıtma (≤ 1 K/s):

| Karşılaştırma | Ölçüm | Ortalama fark | Dağılım (1σ) |
|---|---|---|---|
| Ölçülen Ac3 − hesaplanan Ae3 | 708 | +32 °C | 24 °C |
| Ölçülen Ac1 − hesaplanan Ae1 | 608 | +20 °C | 29 °C |
| Ölçülen Ac3 − Andrews (1965) | 708 | +21 °C | 35 °C |

Pozitif fark beklenen yönde: ölçüm ısıtırken yapılıyor, hesap denge değeri. Bu veri seti paslanmazları kapsamıyor.
Betik: `backend/validate_measured.py` (ham veri burada yeniden dağıtılmıyor).

## Sınırlar

- Bütün diyagram değerleri **denge** değerleridir; gerçek ısıtma ve soğutmada hıza bağlı sapma olur (*Doğrulama* bölümü).
- N, Ti, Nb, Al, Co ve B henüz modelde yok; etkileri ihmal ediliyor (336 ailenin 151'i bunlardan en az birini, çoğunlukla eser
  miktarda içeriyor). Paslanmaz sonuçları (σ, M₂₃C₆, δ-ferrit) ölçümle doğrulanmadı.
- 546 çeliğin 9'unda ısıl işlem rejimi hesaplanamadı (7 paslanmazda çözücü bir noktada sonuç bulamıyor, 2 kayıtta karbon yok).
  Kütüphane AISI/ASTM ve GOST veri setlerine ağırlıklı; EN/ISO standartlarından gelen sadece 75 kalite var.
- Soğuma yapısı tahminleri kabadır; kesin sonuç için çeliğin CCT diyagramı ve üretici veri sayfası esastır.
- Faz Atlası eğitim ve ön tasarım içindir. Üretimde kullanılacak sıcaklıklar malzeme sertifikası ve üretici verisiyle doğrulanmalıdır.

## Veriyi yeniden üretmek

Web sayfası hazır verilerle gelir; aşağıdakiler yalnızca veriyi baştan hesaplamak ya da kütüphaneye çelik eklemek içindir.

```bash
python -m venv .venv
.venv/Scripts/python -m pip install pycalphad==0.11.2

# İkili Fe–C diyagramı -> web/veri/fe_c.js (~3 dk)
.venv/Scripts/python hesap/diyagram_uret.py

# MatCalc veritabanını pycalphad'a uyarla (mc_fe_v2062.tdb, matcalc.at'tan indirilir)
.venv/Scripts/python hesap/tdb_temizle.py hesap/tdb/mc_fe_v2062.tdb hesap/tdb/mc_fe_pycalphad.tdb
.venv/Scripts/python hesap/celik_dogrula.py

# Çelik kütüphanesi ve kesitler (hesaplanmış kesitler atlanır, kaldığı yerden devam eder)
.venv/Scripts/python hesap/celik_kutuphanesi.py
KESIT_ISLEMCI=4 .venv/Scripts/python hesap/kesit_uret.py
```

`KESIT_ISLEMCI` paralel işlem sayısıdır; her işlem 1–1,5 GB RAM kullanır. Aynı alaşımı paylaşan çelikler tek kesiti
kullanır (63 çelik → 52 kesit). Yeni çelik eklemek için `hesap/celik_kutuphanesi.py`'ye bir satır ekleyip son iki komutu çalıştırman yeterli.

546 çeliklik kütüphaneyi, 336 aile kesitini ve sayfanın okuduğu statik dosyaları backend üretir
([backend/README.tr.md](backend/README.tr.md)); iki Mendeley veri seti `hesap/veri_kaynaklari/` klasörüne konur (bağlantılar *Atıflar*'da):

```bash
.venv/Scripts/python -m pip install -r backend/requirements.txt -r backend/requirements-api.txt
.venv/Scripts/python backend/build_db.py                                  # çelik veritabanı
.venv/Scripts/python backend/trace_families.py --eksik --uyarlanir        # aile kesitleri (dizüstüde yaklaşık bir gün)
.venv/Scripts/python backend/split_families.py && .venv/Scripts/python backend/split_families.py --uygula   # alt aileler
.venv/Scripts/python backend/trace_families.py --eksik --uyarlanir        # alt aile kesitleri
.venv/Scripts/python backend/export_static.py --hesap 4                   # rejimler + web/veri/kutuphane, web/veri/aile
.venv/Scripts/python hesap/bilesim_duzelt.py                              # kaynağıyla düzeltilmiş bileşimleri statik dosyalara uygular
.venv/Scripts/python hesap/kesit_onar.py --islem 4                        # bütün kesit satırlarını denge denetimiyle yeniden hesaplar (hesap/onarim içine, yaklaşık bir gün)
FAZ_VERI=hesap/onarim .venv/Scripts/python hesap/oran_uret.py             # o kesitlerin faz oranları (birkaç saat)
.venv/Scripts/python hesap/kesit_onar.py --yaz                            # biten aileleri web/veri/aile ve web/veri/oran içine koyar
.venv/Scripts/python hesap/rejim_yenile.py && .venv/Scripts/python hesap/rejim_yenile.py --yaz   # kritik sıcaklıklar
```

Hesap `--parca` ile birden çok bilgisayara bölüşülebilir, sonuçlar `backend/merge_isopleths.py` ile birleştirilir.

MatCalc dosyası pycalphad'a doğrudan uymuyor. `tdb_temizle.py` şunları yapar: MatCalc'a özgü komutları ve kinetik
parametreleri temizler, kaynaktaki birkaç yazım hatasını (eksik `!`, `6000.00.00`, bozuk kaynakça etiketleri) düzeltir
ve çelik dışı elementleri ayıklar.

## Dosyalar

| Dosya | Görev |
|---|---|
| `web/index.html`, `web/style.css` | Sayfa ve tasarım |
| `web/app.js` | Diyagram çizimi, nokta seçimi, ikili Fe–C paneli |
| `web/detay.js` | Isıl işlem modu: çelik kütüphanesi, alaşım, bantlar, soğuma |
| `web/kesit.js` | Alaşımlı çelik kesitleri (gerçek hesap), seçilen çeliğe göre kaydırma |
| `web/api.js` | Hesap sunucusu istemcisi; sunucu yoksa aynı istekler `web/veri/kutuphane` ve `web/veri/aile` dosyalarından karşılanır |
| `web/yuzey/` | Yüzey sertleştirme: karbon difüzyonu, ısıtma, soğutma ve sertlik hesabı, ekran (`ekran.js`), çeliğe özel bilgi pencereleri (`bilgi.js`), uygulamaya bağlantı (`bagla.js`); testleri `hesap/test_*.html` |
| `backend/` | Çelik veritabanı, alaşım aileleri, kesit izleme, ısıl işlem rejimleri, doğrulama, FastAPI ([ayrıntılar](backend/README.tr.md)) |
| `web/mikroyapi/` | Mikroyapı kartı: yapı modeli, çizim motoru, testler (`test.html`); `paslanmaz.js` dosyasını `hesap/paslanmaz_uret.py` üretir |
| `web/soguma/` | CCT ve sertlik hesabı (`cct.js`), diyagram, temperleme (`temper.js`, `temper_kart.js`) |
| `web/bul.js` | Sayfada bul (Ctrl F): açık sekmede arar, bulduğu satırları işaretler |
| `web/kristal/` | Kristal yapısı görünümü; `yapilar.js` ve `bilesim.js` dosyalarını `hesap/kristal_uret.py` ile `hesap/kristal_bilesim_uret.py` üretir |
| `web/pin.js` | Sabitlenen noktalar ve bilgi kartı |
| `web/bilgi.js`, `web/bilgi_en.js` | Bilgi (i) pencereleri (TR / EN), kart katlama |
| `web/dil.js`, `web/dil_sec.js` | Dil sistemi: bütün arayüz metinleri (TR / EN), TR \| EN seçici |
| `hesap/diyagram_uret.py` | İkili Fe–C verisi |
| `hesap/celik_kutuphanesi.py` | Çelik kütüphanesi (tek kaynak) |
| `hesap/tdb_temizle.py`, `celik_dogrula.py`, `kesit_uret.py` | MatCalc veritabanı hazırlama, doğrulama, kesit üretimi |
| `hesap/gorsel_uret.ps1`, `gorsel_senaryo.js` | README ve paylaşım görsellerini (TR + EN) üretir |

## Atıflar ve lisanslar

- **pycalphad** — R. Otis & Z.-K. Liu, *J. Open Res. Softw.* 5 (2017) 1. MIT lisansı.
- **Fe–C veritabanı** — Fei & Brosh (2014), pycalphad ile birlikte gelen `cfe_broshe.tdb`.
- **MatCalc mc_fe v2.062** — E. Povoden-Karadeniz, A. Jacob, TU Wien. [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/)
  ile yayımlanmıştır. Bu projedeki alaşımlı çelik kesitleri bu veritabanından üretilmiştir. Uyarlanmış veritabanı dosyası
  (`mc_fe_pycalphad.tdb`) paylaşılırsa ODbL gereği aynı lisansla ve bu atıfla paylaşılmalıdır.
- Çelik bileşim aralıkları ilgili EN/ISO standartlarındaki döküm analizi aralıklarıdır. Ek bileşim ve norm adları: Mendeley Data,
  "A database of mechanical properties of steels" ([10.17632/jmwb9ddd43.1](https://doi.org/10.17632/jmwb9ddd43.1)) ve "Steel
  classification database" ([10.17632/mfhvdv4b8z.1](https://doi.org/10.17632/mfhvdv4b8z.1)).
- Seçilen noktanın mikroyapısını gösterme fikri, ikili Fe–C yapılarını 3B çizen [Oğuzhan Gül'ün forkundan](https://github.com/gulOguzhanSkry/faz-atlasi) esinlendi; kodu
  burada kullanılmıyor.
- **Kristal yapıları** — [Crystallography Open Database](https://www.crystallography.net/cod/) (kamu malı); kayıt numaraları `hesap/veri_kristal/` içindeki dosya adlarıdır.
- **CCT ve sertlik ölçümleri** — Rose–Hougardy atlası verisi, [*Metals* 2021, 11, 714](https://www.mdpi.com/2075-4701/11/5/714) (CC BY 4.0); açık erişimli makale ve veri setlerinden okunan CCT diyagramları: [Collins 2023](https://zenodo.org/records/7770264), [*Materials* 2020, 13, 5116](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7696398/), [2022, 15, 3076](https://www.mdpi.com/1996-1944/15/9/3076), [2026, 19, 290](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12842779/), [METAL 2019](https://www.confer.cz/metal/2019/download/694-comparison-of-transformation-diagrams-of-seamless-tubes-steels-4130-x70-p620q.pdf), [METAL 2023](https://doi.org/10.37904/metal.2023.4692) (CC BY 4.0); temperleme verisi Raiipa derlemesi: Hollomon–Jaffe (1945), Grange–Baughman (1956), Penha (2010).
- **Doğrulama verisi** — MAP_DATA_AUSTENMAT, L. Gavard, H.K.D.H. Bhadeshia, D.J.C. MacKay, S. Suzuki, *Mater. Sci. Technol.* 12 (1996)
  453–463, Cambridge Üniversitesi; sadece karşılaştırma için kullanıldı.


Faz Atlası kodu [MIT lisansı](LICENSE) ile yayımlanmıştır; kesit verilerine ait veri notu [NOTICE](NOTICE) dosyasındadır.
