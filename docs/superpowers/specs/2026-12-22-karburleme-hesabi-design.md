# Gaz karbürleme (sementasyon) hesap çekirdeği: tasarım

Tarih: 2026-12-22. Durum: çekirdek yazıldı, arayüz yok.
Kod: `web/yuzey/karburleme.js`. Test: `hesap/test_karburleme.html` (çift tıkla, tarayıcıda açılır; ~6 sn).

## 1. Ne soruyoruz?

Az karbonlu bir çelik, karbon veren bir gazda östenit sıcaklığında tutuluyor.
Şu üç soruya cevap arıyoruz:

1. Bu sürede karbon ne kadar derine gider?
2. Yüzeyde yüzde kaç karbon olur?
3. Yüzeydeki karbon östenitin çözebileceğinden fazla mı (karbür ağı tehlikesi)?

**Girdiler:** çelik bileşimi (C, Mn, Si, Cr, Ni, Mo), sıcaklık, süre, ortamın karbon
potansiyeli (Cp). İkinci bir adım olarak yayındırma (diffuse) verilebilir; istenen sayıda adım olur.
İsteğe bağlı olarak parça biçimi (yarı sonsuz yüzey, levha, silindir) ve yüzey tepkime katsayısı β verilir.

**Çıktılar:** karbon–derinlik profili, yüzey karbonu, seçilen karbon eşiğinin derinliği
(ör. %0,35 C), alınan karbon kütlesi, adım adım Acm denetimi ve uyarılar.

## 2. Karbon eşiği derinliği CHD değildir

`esikDerinligi(sonuc, 0.35)` **karbonla** tanımlı karbürleme derinliğini verir (Almanca At 0,35).
CHD (sertleştirme derinliği, DIN EN ISO 2639) ise **sertlikle** tanımlıdır: su verdikten sonra
sertliğin 550 HV'ye indiği derinlik. İkisi aynı şey değildir:

- %0,35 C, yapı *tamamen martenzitse* yaklaşık 550 HV verir [2]. Eşik buradan gelir.
- Sertleşebilirliği yüksek çelikte daha az karbon da yeter; CHD daha derin çıkar. 50 HRC için ölçülen
  karbon 9310'da %0,33, 4320'de %0,35'tir [3].
- Parça kalınsa ya da soğutma yavaşsa yapı tam martenzit olmaz; CHD daha sığ çıkar.

Ölçülmüş örnek: aynı 8620 parçalarında %0,4 C derinliği 0,60 mm iken 50 HRC derinliği 0,83 mm [4].
Yani arayüz bu sayıyı **"CHD" diye etiketlememeli**. Gerçek CHD için ikinci aşamadaki
soğuma/sertlik modeli gerekir.

## 3. Model

Fick'in ikinci yasası, karbona ve bileşime bağlı difüzyon katsayısıyla, tek boyutta:

    ∂C/∂t = ∂/∂x ( D(C,T,bileşim) · ∂C/∂x )

### 3.1 Difüzyon katsayısı: Lee, Matlock ve Van Tyne (2011) [1]

    D = [0,146 − 0,036·C·(1 − 1,075·Cr) + Σk1·M] · exp( −(144,3 − 15,0·C + 0,37·C² + Σk2·M) / RT )

D cm²/s, C ve M ağırlık %, R = 8,314×10⁻³ kJ/mol·K, T kelvin.

| | Mn | Si | Ni | Cr | Mo |
|---|---|---|---|---|---|
| k1 | −0,0315 | 0,0509 | −0,0085 | (çarpan içinde) | 0,3031 |
| k2 | −4,3663 | 4,0507 | −1,2407 | 7,7260 | 12,1266 |

Katsayılar makalenin sayfa görüntüsünden (Tablo 4, denk. 16–17) okunup denetlendi.

Neden bu? İstenen beş elementin hepsini içeriyor, makalesi açık erişimli ve gaz/vakum
karbürlenmiş alaşımlı çelik profilleriyle sınanmış. Tibbetts, Ågren ve Wells gibi yaygın bağıntılar yalnız Fe–C içindir.

**Geçerlik aralığı:**

| | Aralık |
|---|---|
| Fe–C kısmı | 750–1300 °C, %0,005–1,75 C |
| Alaşım terimlerinin türetildiği yer | 1000–1200 °C, %0,2–0,7 C; Mn ≤1, Si ≤2,55, Ni ≤4, Cr ≤2,5, Mo ≤1,55 |
| Çok elementli çelikte karşılaştırma | 850–1075 °C, D'de ortalama sapma **%26** (yazarların EF değeri 0,263) |

Karbürleme genelde 900–950 °C'dedir; alaşım terimleri burada **dışarı uzatılmış** olarak kullanılıyor.
Derinlik √D ile gittiği için D'deki %26 hata derinlikte kabaca %12–13 eder. Alaşım terimleri üçlü
alaşımlardan toplanmıştır, elementlerin birbirini etkilemesi yoktur.

### 3.2 Karbon potansiyeli çelikteki karbona nasıl çevriliyor?

Cp, *saf demirin* o gazla dengedeki karbonudur. Alaşımlı çelik aynı gazda başka bir karbona gider:
Cr, Mn, Mo artırır; Ni, Si azaltır [2]. Denge karbonu = kL · Cp, ve (Gunnarson 1967 [5]):

    log10(kL) = −(0,055·Si − 0,013·Mn − 0,040·Cr + 0,014·Ni − 0,013·Mo)

**Dürüstlük notu:** Gunnarson'un özgün makalesine ulaşılamadı; katsayılar ikincil bilgidir.
Bu yüzden Merkblatt 452'nin çelik çelik verdiği kL tablosuyla [2] bağımsız olarak sınandı (bölüm 6).

### 3.3 Yüzey tepkimesi (β)

Yüzey, denge karbonuna anında ulaşmaz. Birim zamanda geçen karbon:

    J = β · (kL·Cp − C_yüzey)

β **ihmal edilmiyor**; varsayılan 2×10⁻⁵ cm/s. Endogazda ölçülen aralık 1–4×10⁻⁵ cm/s [2, 4].
Bu değer deneylere uydurulmadı, karşılaştırmadan önce kaynaktan seçildi. `beta: Infinity` ile ihmal edilebilir.
β'nın etkisi kabaca D/β kadarlık bir derinlik gecikmesidir ve kısa sürede en büyüktür; hesaplanan
büyüklüğü bölüm 6'dadır. Gerçek β gaz bileşimine, sıcaklığa ve yüzey pürüzlülüğüne bağlıdır; burada sabit alınıyor.

### 3.4 Acm denetimi

Sınır, sitenin kendi CALPHAD verisinden okunur; `web/veri/fe_c.js`, `web/veri/aile/*.js` ve
`web/veri/kesit/*.js` aynı `rows` biçimini kullandığı için üçü de verilebilir.
O sıcaklıkta yalnız östenitli bölgenin sağ ucu Acm'dir. Her adımda şunlar bildirilir:

- yüzey karbonu Acm'yi aştı mı, ilk ne zaman, adım sonunda ne derinliğe kadar;
- süre yetmediği için henüz aşılmadıysa bile denge karbonu (kL·Cp) Acm'nin üstünde mi.

Yayındırma adımı daha soğuksa Acm **düşer**: karbürlerken güvenli olan yüzey, 843 °C'ye inince aşabilir.
Model bunu ayrıca denetler.

**Alaşımlı çelikte Fe–C sınırı kullanmak güvenli tarafta değildir:** Cr, Acm'yi düşürür. 927 °C'de site verisi
Fe–C için %1,31, 9310 için %1,12 C veriyor. Bu yüzden alaşımlı çelikte `aile`/`kesit` verisi verilmeli;
yalnız Fe–C verilirse program uyarır.

Aşım bir **uyarıdır, karbür miktarı hesabı değildir**. Model tek fazlı östenit varsayar; aşım varsa
yüzeye yakın profil artık gerçeği göstermez (karbür karbonu tutar, içeri gidişi yavaşlatır).

### 3.5 Sayısal çözüm

Sonlu hacim, tam örtük zaman adımı, her adımda D için yineleme. Karbon kütlesi yapısı gereği korunur.
Silindirde yüzey alanı içeri doğru küçüldüğü için karbon daha derine gider; bu hesaba katılır.

### 3.6 Modelde olmayanlar

Isınma ve adımlar arası soğuma süresi, gazın bileşiminden Cp hesabı, köşe/diş dibi etkisi, karbür oluşumu,
iç oksitlenme, tane büyümesi, su verme sonrası yapı ve sertlik. Ms bilerek hesaplanmıyor.
Mn, Si, Cr, Ni, Mo dışındaki elementler (V, W, Cu…) hesaba girmez, program uyarır.

## 4. Sınama planı (sonuçlardan önce yazıldı)

1. Sabit D ve sınırsız β: erf çözümünden fark ≤ 0,002 % C. Sonlu β: analitik çözümle aynı sınır.
2. Kütle: profil alanı = yüzeyden geçen karbon (bağıl 1e-9); β = 0'da toplam karbon değişmez.
3. Yayımlanmış ölçümler: ortalama mutlak derinlik sapması ≤ %15, tek nokta ≤ %25; yüzey karbonu ±0,10 % C.
   Dayanak: bağıntının kendi hatasının derinliğe yansıması ~%13, fırın sıcaklığı ve Cp belirsizliği de buna eklenir.
   Hiçbir katsayı bu ölçümlere uydurulmaz; sınır aşılırsa sınır gevşetilmez, aşan nokta adıyla yazılır.

## 5. Arayüz (JavaScript)

Tek global: `Karburleme`. Örnek:

```js
const s = Karburleme.hesapla({
  bilesim: { C: 0.10, Mn: 0.55, Si: 0.25, Cr: 1.2, Ni: 3.25, Mo: 0.115 },
  adimlar: [{ T: 927, sure_saat: 8, Cp: 1.05 },      // karbürleme
            { T: 843, sure_saat: 1, Cp: 0.80 }],     // yayındırma (istenirse)
  sinirVerisi: aileVerisi,                           // Acm için
});
Karburleme.esikDerinligi(s, 0.35);                   // 0,93 mm
```

| İşlev | Döndürdüğü |
|---|---|
| `hesapla({bilesim, adimlar, beta?, geometri?, sinirVerisi?, difuzyon?, dugum?, zamanAdimi?})` | `{derinlik_mm[], karbon[], yuzeyC, cekirdekC, kutleKazanci_mg_cm2, yuzeydenGecen_mg_cm2, adimlar[], uyarilar[]}` |
| `esikDerinligi(sonuc, esikC)` | mm; eşiğe ulaşılmadıysa 0, çekirdek zaten üstündeyse `null` |
| `ostenitSiniri(veri, T)` | `{alt, ust}` (ust = Acm) ya da `null` |
| `difuzyonKatsayisi(C, T, alasim)` | cm²/s |
| `alasimFaktoru(alasim)` | kL |
| `UYARILAR` | uyarı kodu → `{tr, en}` metni |

- `geometri`: `{tip:'levha', kalinlik_mm}` ya da `{tip:'silindir', cap_mm}`; verilmezse yarı sonsuz düz yüzey.
- `adimlar[i]` çıktısı: `{T, sure_saat, Cp, beta, dengeC, yuzeyC, enYuksekYuzeyC, Acm, asim, ilkAsim_saat, dengeAsar, asimDerinligi_mm}`.
  Sınır verisi yoksa `asim` `false` değil `null` olur: "denetlenmedi" ile "aşmadı" karışmasın.
- `uyarilar`: `{kod, adim?}`; `adim` sıfırdan başlar. Hatalı girdi `RangeError` verir.
- Bir hesap bu bilgisayarda yaklaşık 20 ms sürüyor; sürgüyle canlı kullanılabilir.

## 6. Ölçülen sapmalar

Tablolar `hesap/test_karburleme.html` açılınca yeniden hesaplanır. 22 testin hepsi geçiyor;
**ama yüzey karbonunda önceden konan sınır üç noktada aşıldı** (aşağıda).

Analitik ve kütle testleri (madde 1 ve 2) konan sınırların içinde. Ağ ve zaman adımı iki kat inceltilince
derinlik 0,002 mm'den az değişiyor. Yani aşağıdaki sapmalar çözümden değil, fizik verisinden ve deneyden geliyor.

### 6.1 Derinlik (mm), β = 2×10⁻⁵ cm/s

| Deney | Koşul | Eşik | Ölçülen | Hesap | Sapma |
|---|---|---|---|---|---|
| 9310 [6] | 927 °C 3,5 sa Cp 0,95 + 843 °C 1 sa Cp 0,80 | %0,35 | 0,65 | 0,58 | −%11 |
| 4320 [6] | aynı | %0,35 | 0,67 | 0,83 | **+%24** |
| 8620 [6] | aynı | %0,35 | 0,80 | 0,85 | +%6 |
| 5120 [6] | aynı | %0,35 | 0,74 | 0,72 | −%3 |
| 8620 [6] | 927 °C 175 dk Cp 1,10 + 75 dk 0,85 + 843 °C 30 dk 0,85 | %0,35 | 0,82 | 1,00 | **+%22** |
| 5120 [6] | 180 + 75 + 30 dk, aynı Cp'ler | %0,35 | 0,84 | 0,85 | +%1 |
| 4320 [6] | 156 dk Cp 1,10 + 90 dk 0,70 + 30 dk 0,70 | %0,35 | 0,87 | 0,94 | +%9 |
| 8620 [4] | 925 °C 3 sa Cp 0,95 | %0,40 | 0,60 | 0,61 | +%2 |
| 9310 [3] | 941 °C, Cp 1,15/0,95 (4:1), 16 sa | %0,33 | 1,84 | 1,57 | −%14 |
| 9310 [3] | 941 °C, Cp 1,00/0,90 (4:1), 16 sa | %0,33 | 1,67 | 1,40 | −%16 |

Ortalama mutlak sapma **%11**, en büyük %24, ortalama yanlılık +%2.

Okurken bilinmesi gerekenler:

- **9310'un üç noktası da sığ çıkıyor (−%11 … −%16).** Rastgele değil, yönlü bir hata. β'yı sınırsız yapmak da
  Li verisindeki farkı kapatmıyor. Olası neden, Cr terimi 1000 °C üstündeki verilerden geldiği için 930 °C civarında
  krom etkisinin fazla hesaplanması; bunu kanıtlayan bir deneyimiz yok.
- [6]'da çelik partisinin analizi verilmemiş; AISI aralığının ortası kullanıldı. Numune Ø9,5 mm çubuk;
  silindir olarak hesaplandı. Adımlar arası soğuma süresi bilinmiyor, katılmadı.
- [3] tek ölçüm değil, üretim verisine çekilmiş `derinlik = k√t` eğrisi (k = 0,0181 ve 0,0164 inç/√sa). Derinlik
  **50 HRC sertlikle** ölçülmüş, yazarın verdiği %0,33 C karşılığıyla karşılaştırıldı. 16 saat ve 4:1 oranı bizim
  seçimimiz (makale 3:1–5:1 diyor).
- [4]'te aynı yükte kumlanmış yüzeyler 0,68 mm vermiş; yalnız yüzey hazırlığı %13 fark ettiriyor.

### 6.2 Yüzey karbonu (%C)

| Deney | Ölçülen | Hesap | Fark |
|---|---|---|---|
| [6] ilk dizi: 9310 / 4320 / 8620 / 5120 | 0,885 / 0,80 / 0,81 / 0,85 | 0,79 / 0,78 / 0,81 / 0,85 | −0,10 / −0,02 / 0,00 / 0,00 |
| [6] üç adım: 8620 / 5120 / 4320 | 0,80 / 0,82 / 0,65 | 0,86 / 0,90 / 0,68 | +0,06 / +0,08 / +0,03 |
| 8620, 925 °C 3 sa + 843 °C 1 sa [7] | 0,80 | 0,81 | +0,01 |
| 1018, 925 °C, Cp 1,1, 1 sa / 2 sa [4] | 0,88 / 0,95 | 0,92 / 0,96 | +0,04 / +0,01 |
| 4820, aynı [4] | 0,75 / 0,82 | 0,82 / 0,86 | +0,07 / +0,04 |
| 5120, aynı [4] | 0,83 / 0,92 | 1,01 / 1,05 | **+0,18 / +0,13** |
| 8620, aynı [4] | 0,85 / 0,92 | 0,97 / 1,01 | **+0,12** / +0,09 |

Ortalama mutlak sapma 0,06 % C. **Kalın üç nokta ±0,10 sınırını aşıyor.** Hepsi 1–2 saatlik kısa işlem;
yüzey henüz dengeye varmadığı için sonucu β belirliyor. β = 1×10⁻⁵ alınsa aynı üç nokta 0,88 / 0,95 / 0,84
çıkardı. Aynı kaynak da alaşımlı çelikte β'yı daha düşük buluyor. Yine de β bu veriye uydurulmadı;
testte bu üç nokta adıyla "bilinen aşım" olarak duruyor. Sonuç: **2 saatten kısa işlemde yüzey karbonu
yüksek hesaplanabilir.**

### 6.3 Kütle artışı (mg/cm²), 925 °C, Cp 1,1 [4]

| Çelik | 1 sa ölçülen → hesap | 2 sa ölçülen → hesap |
|---|---|---|
| 1018 | 1,57 → 1,52 (−%3) | 2,15 → 2,37 (+%11) |
| 4820 | 1,27 → 1,47 (+%16) | 1,95 → 2,32 (+%19) |
| 5120 | 1,41 → 1,46 (+%3) | 1,94 → 2,26 (+%17) |
| 8620 | 1,43 → 1,59 (+%12) | 2,13 → 2,49 (+%17) |

Ortalama mutlak sapma %12; hesap çoğunlukla fazla. Alan, Ø31 × 10 mm diskin ölçülerinden hesaplandı.

### 6.4 Alaşım faktörü kL, Merkblatt 452 tablosuna karşı [2]

Denenen 9 çeliğin hepsi tablonun verdiği aralıkta, tablo ortalamasından en çok 0,03 uzakta
(ör. 16MnCr5: tablo 1,11, hesap 1,09; 18CrNiMo7-6: 1,13 / 1,11; 14NiCrMo13-4: 0,98 / 0,97).

### 6.5 Acm, yayımlanmış Thermo-Calc değerine karşı, 927 °C [8]

| | Site verisi | Yayımlanmış |
|---|---|---|
| yalın Fe–C / 10XX | 1,31 | 1,28 |
| 86XX | 1,23 | 1,21 |
| 93XX | 1,12 | 1,04 |

Site verisi 9310'da 0,08 % C yüksek: aşım uyarısı **geç** gelebilir. Yüzey karbonu Acm'nin 0,1 altına
girdiğinde de dikkatli olunmalı; arayüz bunu yazmalı.

### 6.6 Girdi belirsizliğinin etkisi (9310, 927 °C, Cp 0,95, %0,35 C derinliği)

| Süre | β=1e-5 | β=2e-5 | β=4e-5 | β ihmal | İhmalin hatası (2e-5'e göre) |
|---|---|---|---|---|---|
| 1 sa | 0,21 | 0,25 | 0,28 | 0,32 | +%28 |
| 4 sa | 0,50 | 0,56 | 0,60 | 0,64 | +%14 |
| 16 sa | 1,12 | 1,20 | 1,24 | 1,28 | +%7 |

8 saatte (0,82 mm): sıcaklıkta ±10 °C yaklaşık ±%5, Cp'de ±0,05 yaklaşık ±%5 derinlik farkı yapıyor.

**Arayüzde yazılması önerilen güven payı: derinlikte ±%25, yüzey karbonunda ±0,1 % C.**

### 6.7 CHD farkı, ölçülmüş örnek

[7]'deki 8620'de ölçülen CHD (550 HV) 0,84 mm. Hesaplanan %0,35 C derinliği 0,74 mm; 0,84 mm'de
hesaplanan karbon %0,30. İki tanımın aynı olmadığı burada da görülüyor.

## 7. Öteki yüzey sertleştirme yöntemleri (kodlanmadı)

Önerilen sıra: **indüksiyon/alev → nitrürleme → borlama.** Gerekçe her paragrafın sonunda.
Bu bölüm kısa bir ön taramadır; her yöntem kodlanmadan önce karbürlemedeki gibi kaynak araştırması ister.

**İndüksiyonla sertleştirme.** Bileşim değişmez; yalnız yüzey östenit sıcaklığına çıkarılıp su verilir.
Gereken hesap: ısının nerede doğduğu (akımın işleme derinliği; sıcak, manyetik olmayan çelikte
δ ≈ 500/√f mm, f Hz [9]), tek boyutlu ısı iletimi ve "hangi derinlik östenitlendi" sorusu. Sonuncusu sitenin
A3 verisinden okunabilir, ama hızlı ısıtmada dönüşüm sıcaklığı yukarı kayar. Isı iletkenliği ve özgül ısı için
yayımlanmış veri var; gerçek güç dağılımı bobine bağlıdır ve açık veriyle bilinemez. Güvenilirlik: frekans/süre
eğilimi iyi, mutlak derinlik kaba. *Neden önce:* bu çekirdeğin çözücüsü ısı denklemine kolay uyarlanır
ve ikinci aşamadaki soğuma modeliyle ortak çalışır.

**Alevle sertleştirme.** İndüksiyonla aynı hesap; tek fark ısının içeride doğmayıp yüzeyden girmesi.
Belirsizlik alevin verdiği ısı akısında: gaz, meme uzaklığı ve ilerleme hızına bağlı, güvenilir genel bir tablo
bulmadık. İndüksiyon yapılınca az ek işle gelir; sonuç "tahmini" diye sunulmalı.

**Nitrürleme.** 500–580 °C'de ferritte azot difüzyonu. İki ayrı şey hesaplanmalı: ince beyaz tabaka
(ε/γ′ nitrürleri) ve altındaki difüzyon bölgesi. Saf demir için gaz–faz ilişkisi (Lehrer diyagramı) yayımlanmış, ama
alaşımlı çeliğe doğrudan uygulamak yanlış sonuç verir; 4140 için hesaplanan diyagram belirgin farklı [10].
Cr, Al, Mo azotu bağlayıp nitrür çökeltir: derinliği bunlar kısaltır, sertliği bunlar verir. Sitenin veritabanlarında
azotun yeterli olup olmadığı ayrıca denetlenmeli. Güvenilirlik: saf demir ve yalın çelikte orta, alaşımlı çelikte
düşük–orta. *Neden ikinci:* sanayide önemi büyük, ama yeni termodinamik veri ister.

**Borlama.** 850–1000 °C'de Fe₂B (ve FeB) tabakası büyür. Hesabı en kolayı: tabaka kalınlığı² = K·t,
K = K0·exp(−Q/RT). Açık yayınlarda K ve Q var, ama her çelik ve her bor tozu için ayrı; Q yaklaşık
153–233 kJ/mol arasında değişiyor [11]. Genel bir bileşim bağıntısı bulmadık. Güvenilirlik: ölçülmüş çelikte iyi,
ölçülmemiş çelikte kullanılmamalı. *Neden sonda:* kullanım alanı dar; 546 çeliğin çoğu için sayı verilemez.
Yalnız birkaç çelikle, kaynağı yanında yazan küçük bir kart olarak yapılabilir.

## Kaynaklar

1. S.-J. Lee, D. K. Matlock, C. J. Van Tyne, "An Empirical Model for Carbon Diffusion in Austenite Incorporating
   Alloying Element Effects", *ISIJ International* 51 (2011) 1903–1911. <https://www.jstage.jst.go.jp/article/isijinternational/51/11/51_11_1903/_article>
2. *Merkblatt 452: Einsatzhärten*, Stahl-Informations-Zentrum, 2008 (kL tablosu, β aralığı, %0,35 C–550 HV). <https://d-nb.info/1261039181/34>
3. M. Li, "Practical Approach to Determining Effective Case Depth of Gas Carburizing", *Gear Technology*, Mart/Nisan 2016, 56–61.
   <https://geartechnology.com/practical-approach-to-determining-effective-case-depth-of-gas-carburizing>
4. O. Karabelchtchikova, *Fundamentals of Mass Transfer in Gas Carburizing*, doktora tezi, WPI, 2007. <https://digital.wpi.edu/show/tt44pm955>
5. S. Gunnarson, *Härterei-Technische Mitteilungen* 22 (1967) 293–295. **Özgün metin görülmedi**; katsayılar ikincil bilgi, [2] ile sınandı.
6. Y. Wei, *Simulation, Optimization and Development of Thermo-Chemical Diffusion Processes*, doktora tezi, WPI, 2013. <https://digital.wpi.edu/downloads/76537155k>
7. X. Wang, *The Effects of Rust on the Gas Carburization of AISI 8620 Steel*, yüksek lisans tezi, WPI, 2008. <https://digital.wpi.edu/downloads/765371506>
8. L. Zhang, *Modeling and Verification of Simulation Tools for Carburizing and Carbonitriding*, doktora tezi, WPI, 2016, Tablo 4. <https://digital.wpi.edu/downloads/zp38wc749>
9. V. Nemkov, "Induction Hardening of Gears", Fluxtrol sunumu, 2013. <https://de.slideshare.net/Fluxtrol/nemkov-ih-gears-2013> (yalnız arama özeti görüldü)
10. AISI 4140 için hesaplanmış Lehrer diyagramı, *J. Mater. Eng. Perform.* <https://link.springer.com/article/10.1007/s11665-012-0368-z> (yalnız arama özeti görüldü)
11. Fe₂B büyüme çalışmaları (ASTM A283: 168, AISI 1025: 174, AISI H13: 233 kJ/mol; 4Cr5MoSiV1: 153–165 kJ/mol), ör.
    <https://pmc.ncbi.nlm.nih.gov/articles/PMC9739477> (yalnız arama özeti görüldü)
