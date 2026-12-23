# Mikroyapı kartı: ölçümlerle karşılaştırma (2026-12-22)

Testler: `web/mikroyapi/test.html`. Mikrograflar yalnızca bakılarak ve alan payı ölçülerek kullanıldı, depoya kopyalanmadı.

## Ms (martenzit başlangıcı)
Kaynak: [Cambridge MAP Ms veritabanı](https://www.phase-trans.msm.cam.ac.uk/map/data/materials/Ms_data_2004.html), kapsamımızdaki satırlar.
Ortalama mutlak hata, °C:

| C (%) | Andrews | Kullanılan |
|---|---|---|
| 0,1–0,2 | 23,6 | 23,6 |
| 0,2–0,3 | 18,4 | 18,4 |
| 0,3–0,4 | 13,0 | 12,6 |
| 0,4–0,5 | 15,1 | 14,7 |
| 0,5–0,6 | 14,1 | 13,6 |
| 0,6–0,8 | 34,3 | 24,1 |
| 0,8–1,0 | 51,8 | 18,4 |
| 1,0–1,3 (18 satır) | 92 | 26 |
| 1,3 üstü (5 satır) | 245 | 52 |

Van Bohemen'in katsayıları bu verinin bir bölümüyle bulunmuş olabilir; tam bağımsız sınama sayılmaz. Deneysel yüksek azotlu ve manganlı alaşımlarda geçersizdir (paslanmaz bölümüne bak).

## Kalıntı östenit
**100Cr6, yağ** ([Reis ve ark. 2025](https://doi.org/10.1590/1980-5373-MR-2025-0258)): 760–920 °C arası 9 ölçümde ortalama fark ~2 puan.
Aynı çalışmada çözünmemiş karbür payı uymuyor: 920 °C'de hesap %0, ölçüm %10,7.

**Sementasyonlu yüzey: hesap düşük kalıyor.** Wei (2013) numuneleri 177 °C'de temperli. Wei bileşimleri standart aralığın ortası alındı.

| Çelik | Yüzey C | Ölçülen | Hesap | Fark (puan) |
|---|---|---|---|---|
| 9310 (Wei) | 0,885 | %33,1 | %27,4 | −5,7 |
| 4320H (Wei) | 0,80 | %37,2 | %12,5 | −24,7 |
| 8620 (Wei) | 0,81 | %19,0 | %10,7 | −8,3 |
| 5120 (Wei) | 0,85 | %23,5 | %11,5 | −12,0 |
| 9310 (Zhang, ölçülmüş bileşim, su verilmiş hâl) | 0,78 | ~%27 | %17,3 | −9,7 |

Hesap 20 °C içindir. Soğuma 60 °C'de (Wei'nin yağ sıcaklığı) bitmiş sayılsa sırasıyla %43,8, 20,7, 17,8, 18,8 ve 28,8 çıkar; parçanın oda sıcaklığına
indiği varsayıldığı için bu kullanılmadı. Temper: Zhang 205 °C'de %24, 425 °C'de %3'ün altını ölçtü; hesapta 205 °C'de değişmez, 425 °C'de %0 olur.

Beşinde de aynı yönde. Katsayılar bu beş sayıya uydurulmadı; kartta uyarı var. Ölçümleri karbürleme çalışması derledi.

## Lamel aralığı
- Fırın 0,316 µm, hava 0,203 µm ([Rajput ve ark. 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7786571/), %0,71 C, 5 mm disk); 10 °C/s'de 0,110–0,117 µm
  ([Zhang ve ark. 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10972030/)). Temsili ΔT (25, 40, 72 °C) bunlardan seçildi, yani bu değerler sınama değil ayardır.
- 8,02/ΔT bağıntısının bağımsız sınaması: sabit sıcaklıkta 360, 118, 80, 54 nm
  ([Nakada ve ark. 2015](https://doi.org/10.2355/isijinternational.ISIJINT-2015-102)); ortalama sapma %20'nin altında.

## Mikrograflar ([DoITPoMS](https://www.doitpoms.ac.uk/miclib/))
Perlit payı: 0,08–0,2 C'de 0–4 puan içinde; 0,5–0,6 C'de hesap 5–15 puan yüksek (ölçüm kaba, bileşim anma değeri).

Düzeltilenler: Fe₃C ağı ve iri karbür koyu yerine parlak; perlit kolonileri arası ton farkı arttı; karışık martenzitte çıta ve plaka bölgeleri uzaktan
çok daha az yama gibi görünüyor (57 µm ve altında hâlâ seçilir; gerçekte geçiş daha dağınıktır); beynitin blokları belirginleşti.

## Paslanmaz çelikler
Faz payları tek bir temsili işlem sıcaklığı için `hesap/paslanmaz_uret.py` ile hesaplandı (MatCalc mc_fe v2.062, N/Ti/Nb hariç).

- **Ms:** Cambridge verisindeki 10 ticari martenzitik paslanmazda ortalama hata 19 °C.
- **5Cr15MoV** ([Liu ve ark. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9788143/)), hesap / ölçüm:

| °C | Karbür (%, hesap ağırlıkça) | Kalıntı östenit (%) |
|---|---|---|
| 950 | 5,6 / 8,8 | 0,2 / 1,95 |
| 1000 | 4,3 / 6,4 | 0,7 / 2,6 |
| 1050 | 2,8 / 2,8 | 2,4 / 3,3 |
| 1100 | 0,9 / 2,2 | 6,4 / 7,6 |
| 1150 | 0 / 0,25 | 9,2 / 11,1 |

- **Dubleks:** oran, [IMOA kılavuzundaki](https://www.imoa.info/download_files/stainless-steel/Duplex_Stainless_Steel_Spanish.pdf) bağıntıdan. X2CrNiMoN22-5-3 için 1060 °C'de %44,6 ferrit.
  Aynı veritabanı azotla hesaplayınca ~%29 veriyordu; yayımlanan değerler %42–48 civarında (yalnız arama özetlerinde görüldü, makaleden okunmadı).
- **Döküm östenitik:** δ-ferrit Schoefer diyagramından (ASTM A800). Katsayılar standardın kendisinden değil, onu alıntılayan ikincil kaynaklardan alındı.
- **Görünüş:** östenitik DoITPoMS 771, dubleks Wikimedia Commons'taki S32205 ve 2707 mikrograflarıyla karşılaştırıldı. Ferritik ve martenzitik
  paslanmazın görünüşü ayrı bir gerçek resimle karşılaştırılmadı.

## Bilinen sınırlar
- Su verme sıcaklığı sabit (Ae3 + 40 °C). 100Cr6 için ~785 °C; pratikte ~840 °C ve kalıntı östenit daha yüksek.
- Takım çeliği gibi yüksek alaşımlı çelikler ve dökme demir çizilmiyor. Paslanmazlar yalnızca kütüphaneden ve kendi karbonunda çizilir.
- Isıl işlem kartı martenzitik paslanmazda Ae3 + 30–50 °C veriyor (X46Cr13: 873–893 °C); pratikteki ~950–1050 °C'den düşük.
