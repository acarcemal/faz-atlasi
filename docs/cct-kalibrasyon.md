# CCT, sertlik ve temperleme: hesap, veri, sınama

Kod: `web/soguma/cct.js` (CCT ve sertlik), `web/soguma/temper.js` (temperleme). Uydurma: `hesap/cct_model.py`, `hesap/cct_kalibre.py`,
`hesap/cct_yaz.py`, `hesap/temper_kalibre.py`. Ölçümler: `hesap/veri_cct/`. Testler: `python hesap/test_calistir.py cct`.

## 1. CCT ve su verilmiş sertlik

Güncel sayılar 1c bölümündedir; 1 ve 1b önceki ayarların kaydıdır.

**Biçim.** Ferrit, perlit ve beynit hızları Li ve ark. (1998) / Kirkaldy biçiminde, sertlik Maynier biçiminde (bileşim + log soğuma hızı).
Yayımlanmış katsayılar başlangıç noktasıdır; ölçüm bir katsayıyı desteklemiyorsa yayımlanmış değerde kalır (ridge).

**Neden değişti?** Eski hesapta yazan 35 HV'lik sapma küçük bir kümeden geliyordu. 1.100 ölçümde gerçek sapma 83 HV çıktı. Başlıca sebepler:
- soğuma hızı sabit sayılıyordu; gerçek parça sıcakken hızlı, soğudukça yavaş soğur (Newton soğuması),
- molibdenin perlite etkisini ve karbonun beynite etkisini veren katsayılar ölçümle uyuşmuyordu.

**Sınama.** Çelik *ailesi* dışarıda bırakılır; hesap o aileyi hiç görmeden kestirir.

| Küme | Yeni ort. sapma | Eski |
|---|---|---|
| Hepsi (1.100 ölçüm) | 36 HV (RMSE 50) | 83 HV |
| Rose–Hougardy atlası | 37 HV | |
| SAE sertleşebilirlik bantları (bant ortası) | 34 HV | |
| Makalelerden tek tek ölçümler | 42 HV | |
| Uydurmada hiç kullanılmayan 5 Jominy dökümü | 38 HV | 84 HV |

Faz paylarında ortalama sapma: ferrit + perlit 10, beynit 14, martenzit 8 puan. Yazılan aralık ölçümlerin %82–84'ünü kapsar.
Karşılaştırma: aynı tür veride yayımlanmış yapay sinir ağlarının RMSE'si 46–88 HV.

**Ferrit ve perlitin ayrılması.** Ölçümler ikisinin yalnız toplamını veriyor. Aralarındaki paylaşım bu yüzden uydurulmadı; perlitin oluştuğu
sıcaklıktan, A1 altına uzatılmış Acm çizgisiyle (Hultgren uzatması) hesaplanır. Toplamı ve sertliği değiştirmez. Paylaşım ölçümle sınanmadı.

**Kötüleşen yerler.** Karbürlenmiş 8620'nin yüzeyi 30 → 52 HV; SA-540 36 → 57 HV; T5 dökümü 67 HV. Bu yüzden testlerde
karbürlenmiş yüzey sınırı 50 → 55 HV, bant kapsamı %75 → %60, 550 HV derinliği payı %20 → %25 yapıldı. 1045, Ø25,4 mm, suda: 6,35 mm
derinlikte ölçülen martenzit %60, hesap %31; merkezde ölçülen %6, hesap %34. Beş Jominy dökümünde hesap ortalama 37 HV yüksek.

**Sınırlar.** C 0,1–1; Si ≤ 1,1; Mn ≤ 2; Ni ≤ 3,6; Cr ≤ 1,65; Mo ≤ 0,5; V ≤ 0,2. Dışında diyagram verilmez. Bor etkisi, ötektoid üstü
çelikte önce çöken sementit ve dönüşüm ısısı hesapta yoktur. Bölge kenarlarının yeri ayrıca sınanmadı.

## 1b. İkinci ayar (2026-12-23): dönüşüm sıcaklıkları

İlk ayarda sıcaklık ölçümü yoktu; hesap sertliği tutturmak için beynit başlangıcını 43 °C yukarı itmişti. Eklenenler:
- `veri_cct/yayin_cct.csv`: 42CrMo4, 16MnCrS5, 20MnCrS5 ve C45'in ölçülmüş diyagramları (50 nokta, grafikten okundu; ağırlık 0,4),
- Trzaska 2015 bağıntıları: Rose–Hougardy noktalarında ferrit ve beynit başlangıcı hedefi (ağırlık 0,4).

Aşağıdaki sayılarda aynı çelik ailesi ayara hiç girmedi. 41xx, 42CrMo4 ile aynı aile sayıldı; bu yüzden eski ayarın sapması da 36 yerine 36,8 çıkıyor.

| Görülmemiş aileler | Eski ayar | Yeni ayar |
|---|---|---|
| Sertlik, 1.100 ölçüm | 36,8 HV | 36,6 HV |
| Sertlik, yayın diyagramları (41) | 58 HV | 57 HV |
| Beynit başlangıcı, ölçüm (13) | 52 °C | 33 °C |
| Ferrit/perlit başlangıcı, ölçüm (16) | 48 °C | 42 °C |
| Martenzit payı, yayın diyagramları | 15,7 puan (yan −14,6) | 15,1 puan (yan −13,8) |
| Rose–Hougardy F+P / B / M payı | 9,3 / 13,1 / 7,4 | 11,1 / 13,7 / 8,0 |
| 5 Jominy dökümü | 38 HV | 40 HV |

**Neden daha fazla düzelmedi?** Kaynaklar çelişiyor: 42CrMo4'te ~5 °C/s'de Rose–Hougardy %20, Metals 2024 %94–100 martenzit ölçmüş (bileşimler
de biraz farklı). Yeni ölçümlere daha çok ağırlık verince (2 ve 4) görülmemiş çeliklerde sapma 39 ve 47 HV'ye çıktı.

**Değişen sınama ölçütü.** 1045, Ø25,4 mm, suda: 6,35 mm ve merkez hesapta aynı hızda soğur (59,8 ve 61,5 °C/s), ölçülen martenzit %60 ve %6.
Nokta başına 30 puanlık sınır, iki noktanın ortalamasına uygulandı (eski ve yeni ayarda 28 puan). Ağırlıklar bu test görülerek seçildi.

## 1c. Üçüncü ayar (2026-12-23): açık lisanslı ölçümler ve sabit hız

`yayin_cct.csv` 50 satırdan 177 satıra çıktı (80 yeni sertlik değeri, 7 yeni çelik ailesi). Yeni satırların hepsi CC BY lisanslı yayınlardan; değerler tablodan ya da grafikten okundu:
Collins 2023 (EN3B, EN8, SA-540; yalnız başlangıç sıcaklığı), 23MnNiCrMo5-3, iki 42CrMo4 dökümü, 29MnCrMo boru çeliği, beş Mo–Ni levha çeliği, X70.

**Bulunan hata.** Dilatometre ölçümlerinde soğuma hızı sabittir. Hesap bunlarda sertleşmeyi hep düşük gösteriyordu (yan −46 HV), gerçek parça ve Jominy
ölçümlerinde ise yüksek. İkisini tek katsayı takımı birlikte tutturamıyor. Bu yüzden sabit hızda dönüşüme kalan süreyi bölen tek bir çarpan eklendi: **1,81**.
Çarpan deneyseldir. Olası sebep dönüşüm ısısı: parçayı yavaşlatır, dilatometre ise hızı zorla sabit tutar. Bu açıklama ayrıca sınanmadı.
Çarpan yalnız `sabit: true` iken kullanılır; parça sonuçlarına girmez. CCT kartındaki "Sabit hız" düğmesi bunu gösterir.

Aşağıda aynı çelik ailesi ayara hiç girmedi; iki sütun aynı ölçümlerle sınandı.

| Görülmemiş aileler | Yeni veri ve çarpan yok | Şimdiki |
|---|---|---|
| Sertlik, sabit hızlı diyagramlar (121) | 52 HV (yan −46) | **34 HV** (yan −17) |
| Bunların CC BY olanları (80) | 51 HV | 38 HV |
| Martenzit payı, sabit hız | 12,9 puan (yan −12,0) | 8,5 puan (yan −4,0) |
| En bol yapı doğru, sabit hız | %80 | %92 |
| Sertlik, öteki 1.100 ölçüm | 36,1 HV | 36,0 HV |
| Rose–Hougardy F+P / B / M payı | 10,4 / 13,4 / 8,1 | 10,5 / 13,9 / 8,0 |
| Ferrit/perlit başlangıcı, ölçüm (59) | 27 °C | 34 °C |
| Beynit başlangıcı, ölçüm (88) | 39 °C | 37 °C |
| 5 Jominy dökümü | 39 HV | 41 HV |

**Hiç kullanılmayan sınav.** Nürnberger 2011'in 42CrMo4'ü ([PDF](https://www.metaljournal.com.ua/assets/Uploads/attachments/79Nurnberger.pdf); lisansı yazmadığı için verisi depoda yok):
sertlik sapması 86 → 63 HV, martenzit payı 20 → 14 puan. 6 °C/s'de hesap %81, ölçüm %96; 1 °C/s'de hesap %19, ölçüm %56. **Bu orta hız hâlâ zayıf.**

**Ağırlık seçimi.** Yayın ağırlığı 0,4 / 0,6 / 1 denendi. 1'de sabit hız 32 HV'ye iniyor ama Jominy 42 HV'ye çıkıyor ve ferritin karbon katsayısı eksiye dönüyor; 0,6 seçildi.

**Kötüleşen yer.** Alaşımsız EN8 (C 0,44) sabit hızda 47 → 71 HV; sebep çarpan (çarpansız 43 HV). 20 °C/s'de hesap 438, ölçüm 247 HV. Yani alaşımsız orta karbonlu
çelikte 10 °C/s üstünde sabit hız görünümü fazla sert gösterir. Testteki döküm sınırı 65 → 70 HV, EN8'de 75 HV yapıldı (T5: 66 HV).

**Kullanılmayanlar.** AISI 4340 (PMC7730636) ve OCHN3MFA (IOP 776 012095): iki ayrı çelik için aynı sekiz sertlik değeri verilmiş. PMC7731123: sertlik, yazılan bileşimle uyuşmuyor.
S960MC: karbon aynı yayında iki farklı değer. Bileşimi yalnız aralık ya da toplam olarak verilenler, borlu ve W'li çelikler de alınmadı.

## 1d. Bağımsız sınama (2026-12-28): normalize ve tavlanmış sertlik

Ayarda kullanılmayan bir kaynakla karşılaştırıldı: Machinery's Handbook 31. baskı, tablo 11a, 33 AISI çeliği (Brinell; HV ≈ HB / 0,95).
Hesap: tipik bileşim, normalizede 0,9 °C/s, tavlamada 25 °C/saat.

| Durum | Ortalama mutlak fark | Ortalama yön |
| --- | --- | --- |
| Normalize | 18 HV | +12 HV |
| Tavlanmış | 21 HV | +6 HV |

En büyük farklar tavlanmış 1080 ve 1095'te (+87 ve +101 HV): yüksek karbonda yavaş soğurken karbür çökelir ve irileşir, hesap bunu görmez.
Kartta bu durum için uyarı çıkar. Tavlanmış 9310 ise olduğundan 78 HV yumuşak hesaplanır.

## 2. Temperleme

`P = T(K)·(17 + log10 saat)/1000`. Sertlik P'nin üçüncü derece eğrisidir; eğri karbona (√C ve C) bağlıdır, Mn, Si, Ni, Cr, Mo ve V'nin
katkısı da P ile değişir. Veri: 34 çelik, 1.466 ölçüm, 100–704 °C, 10 s–32 saat.

Çelik dışarıda bırakılınca ortalama sapma **2,1 HRC**, RMSE 2,9; ölçümlerin %80'i ±3,3, %90'ı ±4,9 HRC içinde. En kötü çelikler:
%0,31 C'li karbon çeliği 5,4; 9264 (Si'li yay) 5,3; 5160 4,7. İlkinin su verilmiş sertliği 46,5 HRC; bu karbonda tam martenzitten düşük, yani parça tam sertleşmemiş görünüyor.

**Uydurmada hiç kullanılmamış ölçüm:** 4340, 300–360 °C, 1–24 saat, 9 koşul ([Zenodo 23215479](https://zenodo.org/records/23215479), CC BY 4.0; bileşim
verilmediği için anma bileşimi kullanıldı, HV ASTM E140 ile HRC'ye çevrildi). Hesap her noktada yüksek: ortalama +3,4, en çok +4,5 HRC. Süre ve
sıcaklıkla düşüş doğru yönde. 4340, çelik dışarıda bırakılan sınamada da +1,9 HRC yüksek çıkmıştı; yani bu çelikte sonuç birkaç HRC iyimserdir.

Karışık yapıda yalnız martenzit (ve kalıntı östenit) payı temperlenir; ferrit, perlit ve beynit kendi sertliğinde bırakılır. Bu karışım kuralı ölçümle sınanmadı.
C 0,23–1,2; Cr ≤ 1,7; Mo ≤ 0,45; V ≤ 0,2 dışında sonuç verilmez: ikincil sertleşme bu veride yoktur.

## 3. Veri kaynakları

| Dosya | Kaynak | Lisans |
|---|---|---|
| `rose_hougardy_cct.csv` | Rose–Hougardy atlası, [*Metals* 2021, 11, 714](https://www.mdpi.com/2075-4701/11/5/714) | CC BY 4.0 |
| `jominy_dokumler.csv` | egoistpizza/jominy-ml (GitHub) | MIT |
| `temperleme.csv` | Raiipa derlemesi (Hollomon–Jaffe 1945; Grange–Baughman 1956; Penha 2010), HachemAhmed/steel-tempering-optimizer (GitHub) | depo MIT; derlemenin kendi lisansı belirtilmemiş; **depoda yok** |
| `jominy_h_bantlari.csv`, `sae_h_bilesim.csv` | FriToS-Ban/BTP (GitHub), SAE J1268 bantları | lisans yok; **depoda yok** |
| `yayin_cct.csv` (50 satır) | Metals 2024, 14, 1096; Kawulok 2018; Zhou ve Liu 2012 | makale grafiklerinden okunan değerler |
| `yayin_cct.csv` (127 satır) | [Collins 2023](https://zenodo.org/records/7770264), [*Materials* 2020, 13, 5116](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7696398/), [2022, 15, 3076](https://www.mdpi.com/1996-1944/15/9/3076), [2026, 19, 290](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12842779/), [METAL 2019](https://www.confer.cz/metal/2019/download/694-comparison-of-transformation-diagrams-of-seamless-tubes-steels-4130-x70-p620q.pdf), [METAL 2023](https://doi.org/10.37904/metal.2023.4692) | CC BY |

Uygulama bu tablolar olmadan da çalışır: yalnızca uydurulmuş katsayılar kullanılır. Tablolar yeniden uydurma ve sınama içindir.
`cct_kalibre.py` ve `temper_kalibre.py` depoda olmayan üç tabloyu da ister; çalıştırmak için kaynağından alınıp `hesap/veri_cct/` içine konmalıdır.
