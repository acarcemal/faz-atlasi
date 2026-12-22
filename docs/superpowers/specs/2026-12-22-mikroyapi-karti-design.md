# Mikroyapı kartı: tasarım

Tarih: 2026-12-22 · Durum: kullanıcı onayı bekliyor

## Amaç

Isıl işlem ekranında çelik ve soğutma ortamı seçilince program beklenen yapıyı şu an yalnızca yazıyla söylüyor.
Bu kart aynı sonucu çizer: 9310'u suya atınca çıta martenzit, fırında soğutunca ferrit + perlit görünür.
Hedef kullanıcı ısıl işlemci; anlatım öğrencinin anlayacağı sadelikte.

## Büyük resim

Tek site ve tek ad kalır (Faz Atlası). Yeni konular üstteki mod düğmelerine eklenir.

| Sıra | İş | Durum |
|---|---|---|
| 1 | Mikroyapı kartı | bu belge |
| 1 (paralel) | Karbürleme hesabı: sıcaklık, süre, ortam → karbon derinliği | ayrı sohbet, ayrı dal |
| 2 | "Yüzey sertleştirme" modu: karbürleme hesabı + yüzeyden çekirdeğe mikroyapı şeridi | 1'ler bitince |
| 3 | Soğuma hızı / CCT modeli: karışık yapı yüzdeleri, çap ve derinlik etkisi | kart yayımlanınca |
| 4 | İndüksiyon ve alev (3'e dayanır), nitrürleme, borlama | karbürleme tasarımındaki incelemeye göre |

## Kullanıcının gördüğü

Soğuma kartının hemen altında "Mikroyapı" kartı:

```
Mikroyapı                         9310 · yağ        (i)
[yüzey: martenzit]   [çekirdek: beynit]
Yakınlaştır ────●────   57 µm genişlik     [Başka bölge]
Temperleme  [yok | 150 … 680 °C]
Yüzey karbonu (yalnız sementasyon çeliği)  [%0,80]
Martenzit %99 · kalıntı östenit %1
Miktar hesaptan, yerleşim temsilidir.
```

- Resmi sürükleyerek gezilir. Telefonda resimler alt alta gelir.
- Temperleme yalnız martenzit ve beynit resmini etkiler; fırın ve havada gizlenir.
- Fırında soğutmada "lamelli / küresel" seçimi vardır; küresel, A1 altında uzun tutmadır.
- Üretilemeyen durumda resim yerine nedeni yazılır.

## Hangi durumda ne çizilir

Mevcut soğuma kartının DI eşikleri aynen kullanılır; kart ile resim hiçbir zaman çelişmez.

| Ortam | Koşul | Yüzey | Çekirdek |
|---|---|---|---|
| Fırın | – | proötektoid faz + kaba perlit (tek resim) | – |
| Hava | DI ≤ 150 | proötektoid faz + ince perlit (tek resim) | – |
| Hava | DI > 150 | martenzit (tek resim) | – |
| Yağ | DI ≥ 50 | martenzit (tek resim) | – |
| Yağ | 25 ≤ DI < 50 | martenzit | beynit |
| Yağ | DI < 25 | ince perlit + proötektoid faz (tek resim; yüzeyde kısmi martenzit yazıyla) | – |
| Su | DI ≥ 15 | martenzit (tek resim) | – |
| Su | DI < 15 (C < %0,2 dahil) | martenzit | ince perlit + proötektoid faz |

Sementasyon çeliğinde su ve yağda yüzey resmi seçilen yüzey karbonuyla, çekirdek resmi çeliğin kendi karbonuyla çizilir.
Yüzde yalnız hesaplanabilen yerde yazılır: beynit ile martenzitin oranı verilmez, 3. aşamaya kalır.

## Yapıların kuralları

| Yapı | Miktar | Şekil |
|---|---|---|
| Ferrit + perlit | kaldıraç kuralı; ötektoid karbon çeliğin kendi kesitinden (saf γ bölgesinin en alt noktası), kesit yoksa mevcut ampirik model | perlit üçlü tane birleşimlerinde; ayrılamayan perlit koyu |
| Fe₃C ağı + perlit | aynı, ötektoid üstü | eski östenit tane sınırında ince ağ |
| Lamel aralığı | S ≈ 8,02/ΔT µm; temsili ΔT 25 (fırın), 40 (hava), 72 °C (yağ/su) | koloni başına ayrı doğrultu |
| Martenzit | Ms ve kalıntı östenit | %0,6 C altı çıta, %1,0 üstü plaka, arası karışım |
| Beynit | oran yok | demetler ve karbürler; üst/alt ayrımı ilk sürümde yok |
| Temperleme | karbür ≤ C/6,67 | önce ince ve uzamış, sonra küresel; çıta izi kalır |

**Ms düzeltmesi.** Andrews'un doğrusal bağıntısı %1 C'li 9310 yüzeyinde %93 kalıntı östenit veriyor. %0,6 C üstünde
karbona üstel bağlı bir bağıntıya geçilir (aday: van Bohemen 2012, Ms ve Koistinen–Marburger katsayısı birlikte).
Katsayılar kodlanmadan önce kaynağından doğrulanır. %0,6'da iki bağıntı arasında sıçrama olmayacak şekilde geçiş yapılır.
Aynı düzeltme soğuma kartındaki Ms ve kalıntı östenit sayılarını da değiştirir.

**Temsili seçilen değerler** (hesap değil, bilgi penceresinde yazılır): östenit tanesi 34 µm, ferrit tanesi 17 µm,
çıta 0,3 µm, karbür boyutu ve dağlanma koyuluğu.

## Kapsam dışı

- Paslanmaz, dönüşümsüz sınıflar, dökme demir ve takım çeliği: kart "bu sınıf için henüz çizilmiyor" der.
  Takım çeliğinde çözünmemiş karbürler ayrıca hesap ister.
- Beynit/martenzit yüzdesi, parça çapı, soğuma eğrisi.
- 3B görünüm.

## Olmaması gerekenler

- Gerçek mikrograf sanılması: kart üstünde "temsili" yazısı her zaman görünür.
- Uydurma yüzde. Hesap yoksa sayı yok.
- Hazır resim ve dış kütüphane.
- `file://` ile açılışın veya telefonun bozulması.

## Yaklaşımlar

- **A. Denemedeki 2B motoru karta koymak: seçilen.** Hafif, çevrimdışı çalışır; karışık yapıda yüzde veremez.
- **B. Forktaki 3B küpü genişletmek.** Yavaş soğuma hazır; martenzit ve alaşım yok, ~800 KB ekler, `file://` ile çalışmaz.
- **C. Önce CCT modeli.** En yararlısı, en uzunu. Kullanıcı ikinci aşama olarak seçti; A'nın çizimleri aynen kullanılır.

## Yapım kararları (benim)

- `web/mikroyapi/cizim.js`: çizim motoru, sayfayı tanımaz. `web/mikroyapi/model.js`: çelik + işlem → yapı tarifi.
  `web/mikroyapi/kart.js`: karta bağlayan kısım. Motor daha sonra yüzey sertleştirme modunda da kullanılır.
- Çizim, kart görünürken yapılır; sürüklerken yarım çözünürlük. Hedef: telefonda sayfa donmaz.
- Metinler TR ve EN, `dil.js` üzerinden.
- Mikroyapı kaynaklı fikir forktan (Oğuzhan Gül) geldiği için README'de anılır; kodu kullanılmıyor.

## Nasıl sınanır

- Çizimdeki alan payı hesaplanan payın ±%2 puanı içinde (denemede sapma en çok 2,4 puandı; bu, çıta/plaka geçişinde düzeltilir).
- Tablodaki her satır için bir çelikle, seçilen yapı ile soğuma kartının yazısı aynı.
- 546 çelik × 4 ortam taraması: hata yok, kapsam dışı olanlar mesaj veriyor.
- %0,1–1,0 C arasında kalıntı östenit sürekli artıyor, %1 C'de makul aralıkta.
- Mikrograflarla göz karşılaştırması: kullanıcı ve hocası.
