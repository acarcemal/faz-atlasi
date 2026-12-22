# Yüzey sertleştirme ekranı

Durum: ana sayfada üçüncü sekme olarak çalışıyor.

## Dosyalar

- `web/yuzey/sertlestirme.js`: `Karburleme`, `Isitma` ve `Cct`'yi birleştirir. DOM yok. Test: `hesap/test_sertlestirme.html`.
- `web/yuzey/ekran.js`, `ekran.css`: ekran ve iki dilli metinler. `app.js`'e bağlı değildir; `style.css` ve `dil.js` ister.
  `const e = YuzeyEkrani.kur(kutu, { oner: (ad) => … }); e.celik({ ad, bilesim, veri })`. `veri`: çeliğin kesit dosyası ya da null.
- `web/yuzey/bagla.js`: sekmeyi ana sayfaya bağlar. Yüzey sekmesi açıkken `st.detay` açık kalır; çelik seçimi ve kesit yükleme ısıl
  işlem modunun kodundan yürür. Dil değişince seçilen yöntem ve sayılar `YUZEY.durum()` ile korunur.
- Aramadaki komutlardan yalnız `her: true` olanlar bu sekmeden çıkmadan çalışır.

## Su verme

`Isitma`'nın soğutma adımı artık yüzey sıcaklığına bağlı ısı geçiş katsayısı da alır: `h_W_m2K: [[°C, W/m²K], …]`.

| Ortam | Değer | Kaynak |
|---|---|---|
| Su | 7200 W/m²K sabit, 24 °C, ~1,2 m/s | [1] ters çözümle, Ø25,4 mm çubuk |
| Yağ | eğri, tepe ~3200 (520 °C); 130 °C, 0,2 m/s | [2] Şekil 13, QuenchWay 125 B; PDF'in çizim verisinden |
| Polimer | eğri, 500–700 °C'de 4900–7400; %2–6 PAG, 25 °C, fıskiye | [3] Şekil 7, 12 eğrinin ortalaması; PDF'in çizim verisinden |
| Hava | ışınım (yayıcılık 0,8) + 10 W/m²K | yalnız normalize başlangıç yapısı için; varsayım |

[1] ISIJ Int. 54 (2014) 1396. [2] Aronsson Rindby, Sahlin, Chalmers yüksek lisans tezi 91/2012. [3] Farrera Buenrostro ve ark.,
Mater. Res. Express 11 (2024) 016515.

Her derinlikte hız = `Cct.hizT85(t85)`. 800 °C'ye çıkmayan yerde en yakın geçerli noktanın hızı kullanılır.

## Ölçümle karşılaştırma

**16MnCr5, yağ [2]** (Ø20, 30, 40 mm; 880 °C; 15 nokta; bileşim olarak nominal değer kullanıldı): ortalama sapma 19 HV, en çok +48 HV.
Yüzeyde −11…−19, tam merkezde +43…+48 HV. Ölçülen merkez her çapta belirgin yumuşak; hesap kesit boyunca neredeyse düz çıkıyor.
Yağ eğrisi aynı tezde, aynı yağdan ölçüldüğü için bu, eğrinin başka yağlara taşınabildiğini göstermez.

**Ø25,4 mm, su [1]**, martenzit %:

| Çelik | Yer | Ölçülen | Hesap |
|---|---|---|---|
| 1045 | yüzey / yarı / merkez | 88 / 60 / 6 | 95 / 54 / **56** |
| 4140 | yüzey / merkez | 90 / 84 | 100 / 100 |
| 4340 | yüzey / merkez | 100 / 100 | 100 / 100 |

1045'in merkezi tutmuyor: hesap 50 puan fazla martenzit veriyor. Alaşımsız çeliğin çekirdeği gerçekte hesaplanandan yumuşak olabilir.
Test bu noktaya geniş sınır (60 puan) koyar; başarı sayılmaz.

**Sınanmayanlar:** polimer (yalnız ısı geçişi ölçümü var, sertlik ölçümü sayı olarak yok), alev, levha, su verme + karbürleme zinciri.

## Kararlar

- Derinlik ölçütü: karbürlemede 550 HV; indüksiyon ve alevde yüzey sertliğinin %80'i.
- Pay: karbürleme ±%25 (karbon derinliğinin payı), indüksiyon ±%20 (derinlik ölçümlerinden), alev yok. Gölgeli bant aynı payı derinlikte
  kaydırarak içerir; ayrıca sertlik bağıntısının ve soğuma hızının (yarısı, iki katı) belirsizliği eklenir.
- Alevde ve uyarılı durumda bant geniş: altta hızlı ısıtma kaymalı A1/A3, üstte A1'i geçen her yer sertleşmiş sayılır.
- A1–A3 arasında östenit payı doğrusal; östenitin karbonu nominal alınır.
- %0,7 C üstünde indüksiyon ve alev "güvenilmez": karbür çözünmesi hesaplanmıyor.
- Islah edilmiş başlangıçta sertlik kullanıcıdan alınır; sertleşen bölgenin altındaki fazla temperlenmiş dar bölge hesaplanmaz.
- Yüzeyde martenzit + kalıntı östenit %90'ın altındaysa "soğutma yetmiyor" uyarısı çıkar.
- Alaşımsız çelikte (Cr + Mo + Ni < %0,4) çekirdekte %5'ten çok martenzit çıkarsa "gerçekte daha yumuşak olabilir" uyarısı çıkar.
- İndüksiyon ve alevde yüzeyin en az yarısı martenzit değilse derinlik verilmez ("Sertleşmedi").
- Kütüphanedeki 546 çeliğin 246'sı `Cct` bileşim aralığında; ötekilerde sayı yerine açıklama çıkar (ör. 18CrNiMo7-6: Cr %1,65, sınır %1,6).
- Mikroyapı resmi: her yapı `MIKRO.ciz` ile ayrı çizilir, hesaplanan paylar kadar alanda birleştirilir. Yerleşim temsilidir.
- Sertlikler menevişten öncedir.
- Mn'ın 1,0 sınırını az aşması (16MnCr5, 20MnCr5) yalnız not olarak yazılır; derinliğe etkisi %5'in altında.
