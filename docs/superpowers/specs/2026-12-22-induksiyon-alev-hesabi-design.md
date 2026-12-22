# İndüksiyon ve alevle yüzey sertleştirme: ısıtma hesabı

Durum: hesap çekirdeği. Arayüz yok. Kod: `web/yuzey/isitma.js`, test: `hesap/test_isitma.html`.

## 1. Ne hesaplanıyor?

Parçanın yüzeyi saniyeler içinde ısıtılır, içi soğuk kalır, sonra su verilir. Karbürlemeden farkı: çeliğin
bileşimi değişmez. Yalnız östenitlenecek kadar ısınan katman sertleşir. Sorulan şey bu yüzden bir sıcaklık
sorusudur: **hangi derinliğe kadar sıcaklık dönüşüm sıcaklığını geçti?**

Çekirdek bunu tek boyutlu ısı iletimiyle çözer. Girdi olarak emilen güç (kW/cm²) ya da ulaşılacak yüzey
sıcaklığı ve süre verilir. Yüzey sıcaklığı verilirse gereken gücü çekirdek bulur; atölyede bilinen
çoğunlukla sıcaklıktır, parçaya gerçekten giren güç değil.

## 2. Model

| Parça | Bağıntı | Kaynak |
|---|---|---|
| Isı iletkenliği | 54 − 0,0333·T (20–800 °C), sonra 27,3 W/mK | [1] §3.4.1.3 |
| Özgül ısı | dört parçalı bağıntı, 735 °C'de dönüşüm ısısını içeren tepe | [1] §3.4.1.2 |
| Yoğunluk | 7850 kg/m³, sabit | [1] §3.2.2 |
| Nüfuz derinliği | δ = √(ρ/(π·f·μ0·μr)) | tanım |
| Özdirenç | 20 °C'de 0,229 µΩm (42CrMo4) [2]; 783 °C ve üstünde 0,987 µΩm; arası doğrusal | [2], [3] |
| Manyetik geçirgenlik | μr(T, H): doyma bağıntısı, Bs = 1,32 T, μr0 = 1860, Tc = 783 °C, C = 33,6 | [2] denk. 4 |

- 0,987 µΩm, sıcak çelik için verilen δ = 500/√f (mm, f Hz) kuralının [3] karşılığıdır; ayrı bir ölçüm değildir.
  Aradaki doğrusal geçiş bizim varsayımımızdır.
- **İndüksiyon** ısısı yüzeyde değil, δ kalınlığında bir katmanda doğar. Güç, derinlikle exp(−2x/δ) azalır;
  δ her hücrede o hücrenin sıcaklığından ve alan şiddetinden hesaplanır. Alan şiddeti verilen güçten bulunur
  (güç = ρH²/δ), ek bir sayı istenmez.
- **Alev** ısısı doğrudan yüzeyden girer. Hesap aynıdır, yalnız δ = 0'dır.
- Soğutma adımı h·(T − ortam) ile yapılır; h'yi kullanan verir, varsayılan yoktur.
- Sayısal çözüm karbürlemedekiyle aynı aileden: sonlu hacim, tam kapalı zaman adımı. Isı içeriği (entalpi)
  üzerinden yazıldığı için enerji korunur.

## 3. Hangi sıcaklık sertleştirir?

Denge A1 ve A3 değerleri sitenin kendi verisinden okunur. Hızlı ısıtmada dönüşüm geç kalır. Ölçülmüş örnek:
%0,46 C'lu 10V45Nb çeliği 200 °C/s ile ısıtıldığında Ac1 = 787, Ac3 = 904 °C [4]. Sitenin aynı karbonda
Mn0,75–Si0,25 çeliği için denge değerleri 715 ve 770 °C'dir; yani kayma yaklaşık +72 ve +134 °C (vanadyum ve
niyobyumun payı ayrılmadı). Kayma ısıtma hızına ve önceki içyapıya bağlıdır; genel bir bağıntı bulunamadı.

Bu yüzden tek derinlik değil **bant** verilir:

- `hizli`: T > A3 + 134 °C olan derinlik (en temkinli)
- `denge`: T > A3 olan derinlik (orta tahmin)
- `baslangic`: T > A1 olan derinlik (bunun altında hiç östenit oluşmaz)

## 4. Kabul sınırları (sonuçlar görülmeden yazıldı)

1. Analitik çözümler (sabit özellik): yüzey ısı akısı, üstel iç ısı kaynağı, h'li soğuma: fark ≤ 2 °C
   (1000 °C mertebesinde ısınmada).
2. Silindir ve levhada uzun süre sonunda yüzey–ortalama farkı qR/4k ve qL/3k: %1 içinde.
3. Enerji dengesi: emilen ve depolanan ısı farkı ≤ %0,1.
4. Sıcak çelikte δ, [3]'teki 10–200 kHz tablosuyla %5 içinde.
5. Ölçülen sertleşme derinliği (yüzey ve çekirdek sertliğinin ortası):
   a. `hizli`–`baslangic` bandının içinde, b. `denge` derinliğine göre ±%30 içinde.

## 5. Ölçümler

Hiçbirinde parçaya giren güç yayımlanmamış. Bu yüzden ölçülen yüzey sıcaklığı ve süre girdi olarak verildi,
derinlik karşılaştırıldı. Grafikten okunan değerlerin belirsizliği yaklaşık ±0,05 mm (A, B), ±0,15 mm (C).

| | Çelik, parça | f | Süre | Yüzey | Ölçülen derinlik |
|---|---|---|---|---|---|
| A | 4140 ıslah edilmiş, Ø50 halka [5] | 255 kHz | 0,075 s | 1032 °C | 0,39 mm |
| B | aynı | 255 kHz | 0,3 s | 1084 °C | 0,82 mm |
| C | 42CrMo4, Ø20 silindir [2] | 31 kHz | 8 s | 678 °C (4 s), 785 °C (son) | 3,3 mm |
| D | 1045, Ø10 silindir [6] | 242 kHz | 2 s | 798 °C ± %2,2 | 0,8 mm (450 HV ölçütü) |

## 6. Sonuçlar

Derinlikler mm. Güç, çekirdeğin bulduğu net değerdir; ölçülmemiştir.

| | Güç, kW/cm² | Ölçülen | `hizli` | `denge` | `baslangic` | `denge` sapması |
|---|---|---|---|---|---|---|
| A | 6,34 | 0,39 | 0,32 | 0,50 | 0,55 | +%29 |
| B | 2,81 | 0,82 | 0,57 | 0,83 | 0,90 | +%1 |
| C | 0,25 / 0,15 | 3,3 | 0 | 0,78 | 1,88 | **−%77, bandın da dışında** |
| D | 0,42 | 0,8 | 0 | 0,52 | 1,03 | **−%35** |

Sınır 1–4'ün hepsi sağlandı. Sınır 5'i A ve B sağladı; C iki koşulu da, D ±%30 koşulunu sağlamadı. Sınırlar
gevşetilmedi, model ayarlanmadı; bu üç aşım testte `BILINEN_ASIM` adıyla duruyor. A sınıra çok yakın geçti.

**C ve D neden tutmadı?** İkisinde de yüzey A3'ü yalnız 10–30 °C geçiyor. Orada sıcaklık profili o kadar yatık ki
küçük bir sıcaklık farkı derinliği çok değiştiriyor: C'de son yüzey sıcaklığı 785 yerine 824 °C olsaydı `baslangic`
1,9 yerine 2,9 mm, 840 °C olsaydı 3,2 mm çıkardı. (Aynı makaledeki ticari yazılım da yaklaşık 824 °C hesaplıyor.)
Isılçiftin düşük okumuş olması bir olasılıktır, kanıtlanmış değildir. Isı iletkenliğini ±%20 değiştirmek farkı
kapatmıyor (`baslangic` 1,6–2,2 mm); ısıtma ile su verme arasında beklemek de (2,0 mm).
Model C'de yüzey sıcaklığının zamanla değişimini 25 °C içinde izliyor.

**Bundan çıkan kural:** yüzey A3 + 134 °C'nin altındaysa derinlik sayısına güvenilmez. Çekirdek bu durumda
`yuzey_sinirda` uyarısı verir. A ve B'de uyarı çıkmaz, C ve D'de çıkar. Kural dört ölçüme dayanıyor; geniş bir
doğrulama değildir.

**Duyarlılık (B deneyi, 770 °C eşiği, temel değer 0,81 mm):** nüfuz derinliği ×0,7 → 0,71 mm, ×1,4 → 0,93 mm. Isı iletkenliği ±%20 →
0,76–0,86 mm. Aynı sıcaklık ve sürede ısı yüzeyden verilseydi 0,42 mm: kısa sürede ısının nerede doğduğu önemlidir.

## 7. Sınırlar

- **Alev ölçümle sınanamadı.** Isıtma süresi, yüzey sıcaklığı ve derinliği birlikte veren açık bir alev ölçümü
  bulunamadı. Alev kısmı yalnız analitik çözümle doğrulandı; her alev sonucu `alev_olculmedi` uyarısı taşır.
- Girdi parçaya giren **net** güçtür. Jeneratör gücü değildir: bobin verimi ve kaplin bilinmez.
- Tek boyut: bobin kenarı, köşe, dişli dibi ve ilerlemeli (taramalı) ısıtma yoktur. İlerlemeli işlemde süre
  yaklaşık olarak bobin ya da alev genişliği / ilerleme hızı alınabilir; bu yaklaşım sınanmadı.
- Soğumada özgül ısının 735 °C tepesi de geri verilir; gerçek hızlı soğumada dönüşüm daha düşük sıcaklıkta olur.
  Bu yüzden `t85_s` yaklaşıktır.
- Bant, östenitlenen katmanın su verince martenzite döndüğünü varsayar. Sığ sertleşen çelikte ve kalın katmanda bu
  doğru olmayabilir; `t85_s` CCT ile karşılaştırılmalıdır. Sertlik ve Ms burada hesaplanmaz.
- Akımın sıcak ve soğuk katman arasındaki yansıması ve eğrilik etkisi ihmal edildi. Yarıçap 2δ'dan küçükse
  `ince_parca` uyarısı çıkar.
- Yüzeyden havaya ısı kaybı ihmal edildi.
- Manyetik ve elektriksel sabitler 42CrMo4 için ölçülmüştür; öteki çeliklerde yaklaşıktır.

## 8. Kullanım

```js
const donusum = Isitma.donusumSicakliklari(aileVerisi, 0.42);           // {A1, A3} ya da null
const s = Isitma.hesapla({
  kaynak: { tip: 'induksiyon', frekans_kHz: 100 },                      // ya da { tip: 'alev' }
  geometri: { tip: 'silindir', cap_mm: 40 },
  adimlar: [{ sure_s: 1, hedefT: 1000 }, { sure_s: 3, h_W_m2K: 15000, ortamT: 20 }],
  donusum, solidus: 1430,
});
Isitma.sertlesmeBandi(s, donusum);                                      // { hizli, denge, baslangic } mm
s.uyarilar.map((u) => Isitma.UYARILAR[u.kod].tr);
```

Örnekteki h ve solidus yalnız gösterim içindir. Geçersiz girdi `RangeError` verir. Bir hesap, güç verilirse
yaklaşık 20 ms, hedef sıcaklık verilirse 0,1 s sürer.

## Kaynaklar

1. EN 1993-1-2:2005, madde 3.2.2, 3.4.1.2, 3.4.1.3.
2. Areitioaurtena ve ark., Procedia CIRP 87 (2020) 545–550. Denklem 3–4, Şekil 4 ve 6.
3. Nemkov, "Induction hardening of gears", Gear Expo 2013 sunumu, slayt 8. Slaytta f için kHz yazıyor; kendi
   tablosu (10 kHz → 5 mm) formülün Hz ile kullanıldığını gösteriyor.
4. Cryderman ve ark., Heat Treat 2021, s. 125, Tablo 2 (sıcak haddelenmiş malzeme).
5. Mühl ve ark., Materials and Design 195 (2020) 108964. Bölüm 2.3, Şekil 3 ve 13.
6. Choi ve Lee, Metals 10 (2020) 1484. Sıcaklık: altı termal kamera ölçümünün ortalaması.
