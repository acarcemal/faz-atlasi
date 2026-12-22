# CCT ve sertlik hesabı

Durum: hesap ve CCT kartı hazır (son bölüm). Kod: `web/soguma/cct.js`, test: `hesap/test_cct.html` (çift tıkla açılır).

## 1. Neden?

Yüzey sertleştirme ekranı yalnız derinlik gösterirse yarım kalır; "ne kadar sert?" sorusu da yanıtlanmalı. Sertlik,
mikroyapı ve CCT aynı hesaptan çıkar: bileşim + soğuma hızı → faz oranları → sertlik.

## 2. Model

- Ferrit, perlit ve beynitin oluşma hızı Li ve ark. 1998 (Kirkaldy türü) bağıntılarıyla hesaplanır. Katsayılar Collins ve
  ark. 2023 makalesinden [1] ve aynı yazarların açık kodundan [2] (MIT) karşılıklı doğrulandı; kod kopyalanmadı.
- Perlitteki Mo terimi: makalenin çıkarılan metninde 5,19·Mo, yazarların kodunda 5,19·√Mo. Kod esas alındı.
- Östenit sabit hızla soğur, 0,5 °C adımla ilerlenir. Ferrit payı kaldıraç kuralıyla sınırlanır; perlit ya da beynit
  başlayınca ferrit durur. Ms'te kalan östenit martenzite döner.
- Collins'in karbon zenginleşmesi ve üst/alt beynit ayrımı **alınmadı**: basit tutuldu, sonuç aşağıda.
- Ms ve kalıntı östenit yeniden yazılmadı; `MIKRO.ms` ve `MIKRO.kalinti` kullanılır.
- Sertlik: Blondeau–Maynier faz sertlikleri, faz oranlarıyla ağırlıklı ortalama [1, 3]. HRC: ASTM E140 noktaları arasında aradeğer.
- A3 ve A1 burada Grange bağıntısıyla bulunur, çünkü hız katsayıları onunla türetildi. Sitenin CALPHAD değerlerinden biraz farklıdır.

## 3. Yöntem seçimi

Üç yayımlanmış yöntem aynı 90 ölçümde denendi (ortalama mutlak sapma):

| Yöntem | HV |
|---|---|
| **Li–Kirkaldy + Blondeau (seçilen)** | **35** |
| Creusot–Loire kritik hızları [3] | 48 |
| Trzaska 2016 regresyonu [4] | 66 |

Karşılaştırma için: Trzaska aynı türden veride kendi regresyonu için 47–49, yapay sinir ağı için 37 HV bildiriyor [3, 4].
Bizim 35 daha küçük bir kümede bulundu; doğrudan üstünlük anlamına gelmez.

## 4. Ölçümler ve sonuçlar

Kabul sınırları ilk denemenin sonuçları görüldükten sonra yazıldı: genel ortalama ≤ 40 HV, her çelik ≤ 65 HV, bant içinde ≥ %75.
Hiçbir katsayı ölçümlere göre ayarlanmadı; tane numarası baştan 8 alındı.

| Çelik | Nokta | Ort. sapma, HV | En büyük, HV | Bant içinde |
|---|---|---|---|---|
| EN3B (%0,18 C) [1] | 9 | 15 | −60 | 9/9 |
| EN8 (%0,44 C) [1] | 9 | 50 | **+268** | 8/9 |
| SA-540 (Ni-Cr-Mo) [1] | 9 | 34 | −80 | 9/9 |
| 0,3C-1Cr-0,2Mo [3] | 11 | 38 | −75 | 6/11 |
| 0,3C-Ni-Cr-Mo [3] | 11 | 17 | −31 | 11/11 |
| 0,36C-1,5Cr-1,5Ni-Mo [3] | 10 | 18 | +38 | 10/10 |
| 0,44C (C45 tipi) [3] | 9 | 31 | −125 | 8/9 |
| 0,41C-Ni-Cr-Mo [3] | 11 | 56 | −114 | 7/11 |
| 0,4C-1Cr-0,3Mo (42CrMo4 tipi) [3] | 11 | 54 | −77 | 7/11 |
| **Hepsi** | **90** | **35** | | **75/90** |

Değerler grafikten okundu (±5–8 HV). [3]'teki çeliklerde silisyum yazılmamış, %0,25 alındı; soğuma süresi T_A → 500 °C sayıldı
(makalenin kendi hesap eğrisinden çıkarıldı, açıkça yazmıyor).

**Büyük sapmalar nerede?** Kritik soğuma hızının yakınında. Orada sertlik küçük bir hız farkıyla uçurum gibi değişir. EN8'de
50 °C/s'de ölçülen 328, hesaplanan ~600 HV; C45 tipinde 20 °C/s'de ölçülen 370, hesaplanan ~245 HV. Yönü de sabit değil.
Bu yüzden tek sayı yerine **bant** verilir: hız yarısı ve iki katıyken çıkan uçlar ± 35 HV. Bant ölçümlerin %83'ünü kapsadı.

Hesaplanan %90 martenzit için gereken hız (tane 8; parantezde tane 6–10): C45 ~400 (255–615), 41Cr4 17 (11–26),
42CrMo4 5 (3–7), 34CrNiMo6 1,4 (0,9–2,1), 16MnCr5 62 (40–92) °C/s. Bunlar ölçümle ayrıca sınanmadı.

## 5. Karbürlenmiş yüzey

Maynier'nin martenzit bağıntısı karbonla sınırsız artar (%1 C'da ~1200 HV). İki ekleme yapıldı:

1. %0,45 C'dan itibaren martenzit sertliği, Krauss derlemesindeki alaşımsız çelik eğrisiyle [6, Şekil 4] üstten sınırlanır.
2. Kalıntı östenit payı (`MIKRO.kalinti`) kendi sertliğiyle karışıma girer: 51·C + 109 HV (Cohen; [7]'nin aktardığı bağıntı, özgün metin görülmedi).
   Krauss eğrisi bir miktar kalıntı östeniti zaten içerir; küçük bir çift sayım olabilir.

Beş martenzit seçeneği × üç kalıntı östenit seçeneği aynı ölçümlerde denendi; bu ikili, ölçüm kümelerinin çoğunda en iyi ya da en iyiye yakındı.
Yani seçim bu ölçümlere bakılarak yapıldı. Tam bağımsız sınama 16MnCr5
çekirdeğidir. 550 HV derinliği seçimden etkilenmez (%0,3 C civarında formül değişmedi), ama Zhang'ın derinlikleri yukarıdaki C–HV
noktalarıyla aynı parçalardan gelir.

| Ölçüm | Nokta | Ort. sapma, HV | En büyük, HV |
|---|---|---|---|
| 8620, C–HV [6] | 16 | 30 | +49 |
| 9310, C–HV [6] | 22 | 41 | +165 |
| 1018, C ≥ %0,69 [6] | 3 | 38 | +45 |
| 16MnCr5, %1,0 C, ≥ 2 °C/s [5] | 4 | 51 | −88 |
| 16MnCr5 çekirdek, CCT [5] (bağımsız) | 11 | 15 | −35 |

8620 ve 9310'da C ile HV aynı parçadan. 1018'in %0,69 altı alınmadı: hangi hızla soğuduğu yazmıyor, tam sertleşmediği görülüyor.

Baştan sona zincir (`Karburleme.hesapla` → `Cct.profil` → 550 HV derinliği), sınır sonuç görülmeden ±%20 kondu:

| Deney | Ölçülen, mm | Hesap (34 °C/s) | Hesap (20–60 °C/s) | Sapma |
|---|---|---|---|---|
| Zhang, 8620 [6] | 1,65 | 1,76 | 1,68–1,81 | +%6 |
| Zhang, 9310 [6] | 1,34 | 1,34 | 1,33–1,36 | 0 |
| Wang, 8620 [8] | 0,84 | 0,78 | 0,75–0,81 | −%7 |

Soğuma hızları yayımlanmamış; 34 °C/s, 10 mm kalın parça ve yağ için 1500 W/m²K varsayımıyla bizim tahminimiz. Wang'ın parçası
177 °C'de menevişli. Zhang'ın değerleri grafikten okundu. Karbürleme çekirdeğinin sınamasında Wang'ın karbon ölçümü de kullanılmıştı.

Belirsizlik payı %0,45 C'dan itibaren ±70 HV (altında ±35). İlk deneme (%0,6'dan başlatmak) ölçümlerin %73'ünü kapsadı;
sınır, formülün değiştiği yere alındı.

## 6. Sınırlar

- **Yüksek karbonda yavaş soğuma.** %0,6 C üstünde 2 °C/s'den yavaşta karbür çökelir, hesap bunu görmez: 16MnCr5, %1,0 C'da
  1,2 °C/s için 500 HV ölçülmüş, hesap hâlâ martenzit der. `yuksek_karbon_yavas` uyarısı çıkar.
- **Kalıntı östenit az çıkabilir.** 16MnCr5, %1,0 C, 930 °C'den: ölçülen %60 [5], `MIKRO.kalinti` %24. 9310'da %0,78 C için
  XRD %27 [6], hesap ~%17. Bu yüzden Ni'li çelikte yüzeydeki sertlik düşüşü hesapta daha zayıf (en kötü nokta +165 HV).
- Kapsam: C 0,1–1,0; Mn ≤ 1,9; Si ≤ 0,5; Ni ≤ 3,5; Cr ≤ 1,6; Mo ≤ 0,35; V ≤ 0,2. Bu sınırları denenen çeliklere ve [1] Tablo A4'e
  bakarak biz seçtik. Takım çeliği ve paslanmaz için sonuç gösterilmemeli.
- Bileşim östenitte çözünmüş miktardır. Kısa indüksiyon ısıtmasında karbürler tam çözünmeyebilir.
- Sabit soğuma hızı varsayılır. `hizT85` ile 800–500 °C ortalaması alınır.
- İndüksiyonla sertleşmiş yüzeyde ölçülen sertlik daha yüksek olabilir: Schwenk 42CrMo4'te 750–900 HV0,1 ölçtü, bu hesap ~690 HV verir.
  Farkın ne kadarının mikrosertlik yükünden, ne kadarının hızlı ısıtmadan geldiği ayrılmadı.
- Su verilmiş, menevişlenmemiş hâl hesaplanır. Karbürlenmiş parça çoğunlukla 150–200 °C'de menevişlenir; sertlik biraz düşer.

## 7. Kullanım

```js
const b = { C: 0.42, Si: 0.25, Mn: 0.75, Cr: 1.05, Mo: 0.22 };
Cct.hesapla(b, { hiz_C_s: 10 });            // { oran: {ferrit, perlit, beynit, martenzit, kalinti}, baslangic, HV, HRC, uyarilar }
Cct.bant(b, { hiz_C_s: Cct.hizT85(12) });   // { alt, orta, ust } HV
Cct.diyagram(b, { hizlar: [0.1, 1, 10] });  // { A3, A1, Bs, Ms, egriler }
```

```js
const k = Karburleme.hesapla({ bilesim, adimlar });
const { C, ...alasim } = bilesim;
const p = Cct.profil(alasim, { ...k, hiz_C_s: 34 });   // { derinlik_mm, HV, HRC, oran, uyarilar }; hız derinlik dizisi de olabilir
Cct.sertlikDerinligi(p, 550);                          // mm ya da null
```

`web/mikroyapi/model.js` önce yüklenmelidir. İndüksiyonda hız, `Isitma.hesapla` çıktısındaki `t85_s` dizisinden derinlik derinlik alınır.

## Kaynaklar

1. Collins ve ark., Metals 13 (2023) 1168 (CC BY). Denklem 6–14, Tablo 1, A4; Şekil 5, 8, 11.
2. Collins, Steel-CCT-Predictor v1.1, Zenodo 7767620 (MIT).
3. Trzaska, Archives of Materials Science and Engineering 61/2 (2013) 87–92. Denklem 1–13, Şekil 1–6.
4. Trzaska, Arch. Metall. Mater. 61 (2016) 1297–1302. Denklem 3–10, Tablo 5.
5. *Merkblatt 452: Einsatzhärten*, Stahl-Informations-Zentrum, 2008. Resim 11, 12. <https://d-nb.info/1261039181/34>
6. L. Zhang, doktora tezi, WPI. Şekil 4 (Krauss derlemesi), 52, 55–58, Tablo 9. <https://digital.wpi.edu/downloads/zp38wc749>
7. Uranaka ve ark., ISIJ Int. 63 (2023) 569–578. <https://www.jstage.jst.go.jp/article/isijinternational/63/3/63_ISIJINT-2022-416/_html/-char/en>
8. X. Wang, yüksek lisans tezi, WPI, 2008. Tablo 3. <https://digital.wpi.edu/downloads/765371506>

## CCT kartı

- Çizim `web/soguma/kart.js` (`CctKarti`), ısıl işlem kartı `web/soguma/bagla.js` (`kCct`). Yüzey sertleştirme sekmesi aynı çizimi seçili
  derinliğin karbonu ve o derinliğin soğuma eğrisiyle kullanır.
- Bölgeler 131 sabit hızdan (10.000–0,003 °C/s) kurulur; kenarlar dönüşümün %1'i ve %99'u. Bir fazdan sonra başlayan önceki faz (ör. beynit
  içindeki az perlit) ayrı bölge olarak çizilmez, paylarda yazılır.
- Zamanın sıfırı A3'ün (ötektoid üstünde A1'in) altına inilen an. Parçanın eğrisi de buna hizalanır.
- Parçanın eğrisi `Sertlestirme.sogumaEgrileri` ile ısı hesabından gelir; dönüşüm ısısı eğride yok. Fırında soğutma için saatte 30 °C **varsayıldı**.
- Yapı ve sertlik eğri boyunca değil, 800–500 °C ortalama hızıyla hesaplanır. Parça en az 820 °C'den soğutulur ki bu hız tanımlı olsun.
- Sınanmayan: bölgelerin yeri, yayımlanmış CCT diyagramlarıyla karşılaştırılmadı; yalnız sertlik ölçümleriyle sınandı.
- Soğuma ve Mikroyapı kartları `MIKRO.sogumaDurumu` ile ~25 mm için kaba sınıf verir. 25 mm çapta, C ≤ %0,75 olan 37 çelikte yüzey ya da merkezin
  "martenzit mi" kararı suda 11, yağda 9 çelikte ayrışıyor; havada ve fırında ayrışma yok. Kartta bu fark yazılı.
