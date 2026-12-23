# İndüksiyon ve alevle yüzey sertleştirme: ısıtma hesabı

Durum: hesap çekirdeği. Arayüz yok. Kod: `web/yuzey/isitma.js`, test: `hesap/test_isitma.html`.

## 1. Ne hesaplanıyor?

Parçanın yüzeyi saniyeler içinde ısıtılır, içi soğuk kalır, sonra su verilir. Karbürlemeden farkı: çeliğin
bileşimi değişmez. Yalnız östenitlenecek kadar ısınan katman sertleşir. Sorulan şey bu yüzden bir sıcaklık
sorusudur: **hangi derinliğe kadar sıcaklık dönüşüm sıcaklığını geçti?**

Çekirdek bunu tek boyutlu ısı iletimiyle çözer. Girdi olarak emilen güç (kW/cm²) ya da ulaşılacak yüzey
sıcaklığı ve süre verilir. Yüzey sıcaklığı verilirse gereken akımı (ya da gücü) çekirdek bulur; atölyede bilinen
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
- **Sürüş:** hedef sıcaklık verildiğinde yüzeydeki alan şiddeti (bobin akımıyla orantılı) sabit tutulur; güç
  q = ρH²/δ olarak sıcaklıkla değişir. `surus: 'guc'` sabit güç verir.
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

5b sonradan **±%16,3**'e daraltıldı. Bu sayı bizden değil: Schwenk'in [7] ayrıntılı elektromanyetik–ısıl–metalurjik
bilgisayar modelinin, aynı altı deneyi de içeren kendi karşılaştırmasındaki en büyük sapmasıdır. Yeni sınır
denemelerin sonuçları görüldükten sonra seçildi; önceden yazılmış bir sınır kadar güçlü kanıt değildir.

## 5. Ölçümler

Hiçbirinde parçaya giren güç kullanılabilir biçimde yayımlanmamış. Bu yüzden ölçülen yüzey sıcaklığı ve süre girdi
olarak verildi, derinlik karşılaştırıldı. Grafikten okuma belirsizliği yaklaşık ±0,05 mm (A, B, S), ±0,15 mm (C),
S deneylerinin sıcaklığında ±10 °C.

| | Çelik, parça | f | Süre | Yüzey | Ölçülen derinlik |
|---|---|---|---|---|---|
| S1 | 42CrMo4 ıslah edilmiş, Ø25 silindir [7] | 12 kHz | 0,932 s | 1020 °C | 2,56 mm (550 HV ölçütü) |
| S2 | aynı | 12 kHz | 0,450 s | 1050 °C | 2,27 mm |
| S3 | aynı | 12 kHz | 0,351 s | 955 °C | 1,54 mm |
| S4 | aynı | 325 kHz | 0,941 s | 920 °C | 0,94 mm |
| S5 | aynı | 325 kHz | 0,481 s | 1075 °C | 0,99 mm |
| S6 | aynı | 325 kHz | 0,381 s | 1272 °C | 1,33 mm |
| A | 4140 ıslah edilmiş, Ø50 halka [5] | 255 kHz | 0,075 s | 1032 °C | 0,39 mm |
| B | aynı | 255 kHz | 0,3 s | 1084 °C | 0,82 mm |
| C | 42CrMo4, Ø20 silindir [2] | 31 kHz | 8 s | 678 °C (4 s), 785 °C (son) | 3,3 mm |
| D | 1045, Ø10 silindir [6] | 242 kHz | 2 s | 798 °C ± %2,2 | 0,8 mm (450 HV ölçütü) |

## 6. Sonuçlar

Derinlikler mm. İlk sürüm hedef sıcaklığa **sabit güçle** gidiyordu; şimdiki sürüm **sabit akımla** gidiyor.

| | Ölçülen | `hizli` | `denge` | `baslangic` | `denge` sapması | sabit güçle | Uyarı |
|---|---|---|---|---|---|---|---|
| S1 | 2,56 | 1,40 | 2,25 | 2,51 | −%12 | −%17 | |
| S2 | 2,27 | 1,28 | 1,93 | 2,15 | −%15 | −%18 | |
| S3 | 1,54 | 0,67 | 1,46 | 1,69 | −%5 | −%8 | |
| S4 | 0,94 | 0,19 | 0,89 | 1,07 | −%6 | −%17 | |
| S5 | 0,99 | 0,66 | 0,99 | 1,11 | %0 | −%6 | |
| S6 | 1,33 | 0,92 | 1,16 | 1,25 | −%12 | −%17 | |
| B | 0,82 | 0,60 | 0,88 | 0,96 | +%7 | +%1 | |
| D | 0,8 | 0 | 0,83 | 1,95 | +%4 (rastlantı, aşağıya bakın) | −%35 | `yuzey_sinirda` |
| A | 0,39 | 0,34 | 0,53 | 0,58 | **+%35** | +%29 | `cok_hizli` |
| C | 3,3 | 0 | 1,00 | 2,56 | **−%70** | −%77 | `yuzey_sinirda` |

Uyarı çıkmayan yedi deneyde sapma ortalama %8, en çok %15. Kullanıcıya gösterilecek pay: `denge` ± %20
(`DERINLIK_PAYI`). Yedi deney iki kaynaktan ve tek çelik türündendir (ıslah edilmiş 42CrMo4/4140). S1, S2 ve S6'da
ölçüm bandın üst ucunu %2–6 aşıyor: bant yalnız dönüşüm sıcaklığının belirsizliğini gösterir, modelin kendi hatasını
değil. Bu yüzden pay ayrıca gösterilmelidir. Sapmaların çoğu eksi yöndedir; model biraz sığ hesaplıyor.

**Neden sabit akım?** Schwenk'in deneyleri bobin akımı ayarlanarak yapıldı; C'nin kaynağı da tek bir akım değeri
veriyor. Çelik yaklaşık 780 °C'de mıknatıslığını yitirince aynı akımla daha az ısı çeker. Yüzey yavaşlar, ısı içeri
yürümeye zaman bulur, derinlik artar. Sabit güç varsayımı bunu kaçırıyordu. Güç denetimli jeneratör için
`surus: 'guc'` seçilebilir. Gerçek sürüş tam sabit akım da değildir: C'nin sıcaklık eğrisinde sabit akım 3. saniyede
34 °C düşük kalıyor, sabit güç 25 °C içinde izliyor. S4–S6'da ölçülen yüzey ilk 0,1–0,2 saniyede hesaptan 100–200 °C
daha sıcaktır. Son sıcaklık ve derinlik kullanılabilir, aradaki sıcaklık eğrisi yaklaşıktır.

**Tutmayanlar:**

- **A, model eksiği.** 13 500 °C/s ile ısınmada dönüşüme zaman kalmıyor; model dönüşümü anlık sayıyor. Ortalama hız
  5000 °C/s'yi geçince `cok_hizli` uyarısı çıkar, gerçek derinlik `hizli` ile `denge` arasında beklenir. Sınır tek
  deneye dayanıyor (uyum 3600'e kadar görüldü, 13 500'de bozuldu).
- **C, veri çelişkisi.** Ölçülen 3,3 mm'de model 712 °C buluyor; bu A1'in altı, orada östenit oluşamaz. Yayımlanan
  yüzey sıcaklığı ile derinlik bu modelde birlikte doğru olamıyor. Aynı makaledeki ticari yazılım da ölçülen 785
  yerine yaklaşık 824 °C hesaplıyor. Isılçiftin düşük okuması olasıdır, kanıtlı değildir.
- **D, güvenilmez.** Yüzey A3'ü az geçiyor. Yüzey sıcaklığındaki ±%2 (makalenin kendi ölçüm saçılması ±%2,2) sapmayı
  −%56 ile +%31 arasında gezdiriyor. Çıkan +%4 başarı sayılmadı. İyi ısınan S ve B deneylerinde aynı ±%2 derinliği
  yalnız %2–7 değiştiriyor.

**Denenip bırakılanlar** (S deneyleri, ortalama / en büyük sapma; 772 °C eşiği, sabit akım %7,5 / %14):

| Deneme | S sapması | Not |
|---|---|---|
| 42CrMo4'e özel k, cp [7] | 6,2 / 13 | az kazanç; öteki çelikler için veri yok |
| ayrıca özdirenç [7] | 4,7 / 10 | aynı neden; A'yı kötüleştirdi (+%42) |
| Avrami dönüşüm hızı | 14 / 20 | A'yı düzeltti (+%6), S'yi bozdu; katsayılar asıl kaynağında doğrulanamadı |
| eşiği ısıtma hızına göre kaydırmak ([7] Şekil 2-9, bant ortası) | 17 / 22 | A +%22 |
| alan için tam Maxwell çözümü (tek boyut) | 21 / 29 | fiziksel olarak daha eksiksiz, ama daha kötü |

Son satır bir uyarıdır: basit exp(−2x/δ) kaynağı daha iyi tutuyorsa, bunun bir kısmı hataların birbirini götürmesi
olabilir. Bağımsız yeni ölçümlerle sınanmadan başka çelik ve boyutlara güvenle taşınamaz.

**Duyarlılık (B deneyi, sabit güç, 770 °C eşiği, temel değer 0,81 mm):** nüfuz derinliği ×0,7 → 0,71 mm, ×1,4 → 0,93 mm. Isı iletkenliği ±%20 →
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
7. Schwenk, doktora tezi, KIT 2012 (KITopen 1000030463). Tablo 3-3, 6-1; Şekil 2-9, 5-19, 6-3, 6-4, 7-1, 7-2, 8-1.
