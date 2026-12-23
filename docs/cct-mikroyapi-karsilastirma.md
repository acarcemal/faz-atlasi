# CCT ve mikroyapı: bütün çeliklerde deneme, gerçek ölçüm ve fotoğraflarla karşılaştırma (2026-12-23)

Bu belgedeki sayılar düzeltmeden **önceki** hesaba aittir; sonrası en alttadır. Yayınlardaki değerler grafikten gözle okundu (yaklaşık ±3 puan, ±10 °C, ±10 HV).

## 1. Tarama
278 çelik (CCT hesabının kapsadığı hepsi) × 18 boyut (Ø5–300 mm silindir, 3–200 mm levha) × 5 ortam × 6 derinlik × 3 östenitleme sıcaklığı = 450.360 nokta.
Geçersiz sayı, 1'e toplanmayan pay ya da yanlış dönüşüm sırası yok. Kalan 268 çelik kapsam dışı ya da karbonu eksik; onlarda diyagram verilmiyor.
Bazı parçalarda merkezin 800–500 °C hızı dıştaki noktalardan en çok %9 yüksek çıkıyor; sertliğe etkisi küçük.

## 2. Hesabın ayarlanmasında kullanılmamış ölçümler
Kaynaklar: 42CrMo4, 850/1050/1100 °C ([Metals 2024, 14, 1096](https://www.mdpi.com/2075-4701/14/10/1096)); 16MnCrS5 ve 20MnCrS5
([Kawulok 2018](https://journals.pan.pl/Content/109140/PDF/AMM-2018-4-21-Kawulok.pdf); bileşim, standart aralığın ortası); C45 ([Zhou ve Liu 2012](https://hrcak.srce.hr/file/135691), yalnız sıcaklıklar).

| 41 nokta | Ferrit + perlit | Beynit | Martenzit | Sertlik |
|---|---|---|---|---|
| Ortalama sapma | 12 puan | 20 puan | 15 puan | 57 HV |
| Yön (hesap − ölçüm) | +8 | +7 | −14 | −50 HV |

En bol yapı 41 noktanın %68'inde doğru. Ayarda kullanılan Rose–Hougardy atlasında bu oran %88.
Dönüşüm başlangıcı: ferrit 61 °C düşük (11 nokta), beynit 51 °C yüksek (13 nokta), Ms ortalama 19 °C sapmalı (10 nokta).

| 42CrMo4, 850 °C | Hesap FP/B/M | Ölçüm FP/B/M | HV hesap/ölçüm |
|---|---|---|---|
| 0,1 °C/s | 84/16/0 | 90/10/0 | 253/260 |
| 0,5 | 11/82/7 | 0/78/22 | 326/400 |
| 2 | 1/69/29 | 0/31/69 | 408/575 |
| 5 | 0/32/67 | 0/6/94 | 547/670 |
| 50 | 0/1/99 | 0/0/100 | 681/700 |

20MnCrS5 en kötüsü: 12 °C/s'de hesap %23, ölçüm %87 martenzit.

## 3. Çizilen mikroyapı
Resimden ölçülen pay ile istenen pay arasındaki ortalama fark (275 çelik, 6.600 durum): perlit 0,3, kalıntı östenit 0,1, çözünmemiş karbür 0,1 puan.
**Isıl işlem kartı yalnız en bol yapıyı çiziyor:** durumların %21'inde hesaplanan yapının dörtte birinden fazlası resimde yok (en çok %65). Yazılı yüzdeler doğru.
Yüzey sertleştirme ekranı karışık yapıyı çiziyor.

## 4. Gerçek fotoğraflar
Koyu alan payı ölçüldü; yöntem, payı bilinen çizimlerde %0,55 C'ye kadar 3 puan içinde.

| [DoITPoMS](https://www.doitpoms.ac.uk/miclib/) normalize çelik | Fotoğrafta perlit | Hesap (Ø10–60 mm, Mn %0–0,8) |
|---|---|---|
| %0,08 C (215) | 13 | 8 |
| %0,1 C (205) | 14 | 11 |
| %0,15 C, hızlı soğutulmuş (213) | 37 | 18 |
| %0,2 C (207, 211) | 25–27 | 24 |
| %0,4 C (8 fotoğraf) | 37–64, ortalama 46 | 51–66 |
| %0,5 C (229) | 49 | 71–85 |

%0,55 ve %0,6 C fotoğraflarında (225, 231) kontrast yetmediği için sonuç kullanılmadı. Parça boyutları ve tam bileşimler yayımlanmamış.
42CrMo4 fotoğraflarında koyu alan (beynit) / makalenin sayımı: 37/31, 58/75, 57/78, 39/27, 59/60. Beynit–martenzit ayrımı fotoğraftan yalnız kabaca ölçülebiliyor.

## 5. Düzeltmeden sonra (2026-12-23)

- **CCT:** yeniden ayarlandı; yöntem ve görülmemiş çeliklerdeki sonuç `cct-kalibrasyon.md` 1b'de. Aynı 41 noktada (artık ayarın içinde): ferrit + perlit 12,
  beynit 19, martenzit 15 puan, 54 HV; beynit başlangıcı +34 °C (eski +51). Orta hızlardaki eksik martenzit **duruyor**: 42CrMo4, 2 °C/s'de hesap %31, ölçüm %69.
- **Isıl işlem kartı** artık payı %2 ve üstü olan bütün yapıları birlikte çiziyor. 210 karışık durumda resimden ölçülen pay hesaptan ortalama 0,4, en çok 0,8 puan sapıyor.
- 278 çelik, 30.024 nokta: geçersiz sonuç yok, hız artınca martenzit azalmıyor.
- **Sonraki ayar:** açık lisanslı 127 ölçüm satırı eklendi, sabit hızlı diyagramlar ayrı ele alındı; sonuçlar `cct-kalibrasyon.md` 1c'de.
