# Bütün çeliklerin taranması (23 Aralık 2026)

546 çeliğin tamamı gerçek arayüzde seçildi. Kartların metni ve değerleri denetlendi: 4 soğutma ortamı × 4 çap (10, 25, 60, 150 mm),
4 temper sıcaklığı, 7 diyagram sıcaklığı, bütün kristal yapıları; Türkçe ve İngilizce. Kalıcı testi: `hesap/test_kutuphane.html`
(`python hesap/test_calistir.py kutuphane`).

## Veri sayfalarıyla karşılaştırma

Kaynak Ovako veri sayfaları (36CrNiMo4 için Lucefin). Değerler: program / veri sayfası, °C. Ae1 ve Ae3 dengedir; Ac1 ve Ac3 ısıtmada ölçülür,
bu yüzden programın değerinin biraz altta kalması beklenir.

| Büyüklük | Çelik sayısı | Ortalama fark | Ortalama mutlak fark | En uç farklar |
|---|---|---|---|---|
| Ms | 21 | +4 | 16 | −59 (100CrMnSi6-4), +29 (52CrMoV4) |
| Ae1 − Ac1 | 23 | −22 | 22 | −74 (30CrNiMo8) |
| Ae3 − Ac3 | 21 | −19 | 20 | −54 (18CrNiMo7-6) |

Ovako'nun 34CrMo4 için verdiği Ms 552 °C bu bileşim için olanaksız göründüğünden karşılaştırmaya alınmadı.

## Sertleştirme sıcaklığı

Eski kural Ae3 + 30–50 °C idi. Bu pay ölçülen Ac3 içindir; denge Ae3'ü ondan ortalama 32 °C düşüktür. 14 veri sayfasında önerilen aralık
ortalama Ae3 + 54 … + 91 °C çıktı. Kaynağı okunan 28 çelikte artık yayımlanmış değer, diğerlerinde Ae3 + 50–90 °C tahmini gösterilir
(`web/detay.js`, `SERT_KAYNAK`). Tahmin aynı 14 veriyle ayarlandığı için bağımsız doğrulanmış değildir.

Kaynaklar: [Ovako](https://www.ovako.com/en/services/steel-navigator/material-data-sheets/34crnimo6) ·
[Lucefin 36CrNiMo4](https://lucefin.com/oaleekso/files_mf/152353541636CrNiMo4.pdf) ·
[Swiss Steel 1.2842](https://swisssteel-group.com/content-media/documents/Data-Sheets/Tool-Steel/Cold-Work/D_Cryodur2842.pdf) ·
[Marks 1.2510](https://www.marks-gmbh.de/afs/downloads/12510-datenblatt.pdf) ·
[Swiss Steel 1.2714](https://swisssteel-group.com/content-media/documents/Data-Sheets/Tool-Steel/Hot-Work/2714_Thermodur_de.pdf) ·
[Böhler K600 (1.2767)](https://www.voestalpine.com/highperformancemetals/international/app/uploads/sites/249/productdb/api/k600_de_at.pdf) ·
[Gröditz 1.2311](https://gmh-gruppe.de/wp-content/uploads/2024/05/SWG_2311_11_2021.pdf) ·
[Engineers Edge, takım çelikleri](https://host.engineersedge.com/materials/heat_treating_tool_steels_13254.htm) ·
[Total Materia, S5](https://www.totalmateria.com/en-us/material/1250668) ·
[ASTM A553](https://cdn.standards.iteh.ai/samples/98468/edb5c8db811b4e01ae32802e01bb12a4/ASTM-A553-A553M-17.pdf) ·
[Grade 91](https://info.ornl.gov/sites/publications/files/Pub3173.pdf) (arama sonucundaki kaynaklardan biri).
Ovako dışındakiler arama özetinden okundu, belgenin aslı açılıp denetlenmedi.

## Bulunan ve düzeltilen hatalar

1. 18Ni maraging çelikleri (4 adet) östenitik ya da düşük alaşımlı sayılıyordu. Yeni sınıf: çözeltiye alma 815–830 °C, yaşlandırma 480–510 °C.
2. 130G14XMFAL (%13,75 Mn, Hadfield türü) dönüşen çelik sayılıyor, martenzit ve sertlik veriliyordu.
3. Rejimi hesaplanamayan 4 yüksek alaşımlı çelikte (37X12N8G8MFB, 10X11N23T3MR, 36NXTU8M, 10X13N3M1L) A1/A3, Ms ve martenzit gösteriliyordu.
4. Sertleştirme sıcaklıkları sistemli olarak düşüktü (yukarıda).
5. 100CrMo7-3'te Ms 316 °C çıkıyordu (veri sayfası 183): çözünen karbon yanlış sıcaklıkta hesaplanıyordu. Şimdi 182 °C (10. madde ile).
6. Yeni çeliğin kesiti yüklenirken önceki çeliğin sıcaklıkları yeni çeliğin adıyla görünüyordu; yükleme başarısızsa öyle kalıyordu.
7. Aynı kesit iki kez istenip yüklenemezse ikinci istek hiç sonuçlanmıyordu.
8. Karbon 0 yapılınca CCT hesabı hata veriyordu.
9. σ'nın tavlama aralığının üstünde çözündüğü çeliklerde uyarı yoktu.
10. Çözünen karbon, östenit bölgesinin sınırından okunuyordu. Alaşım karbürü olan çelikte östenitin karbonu kesitin düzleminde olmadığından bu yanlıştır: 60WCrV8'de %0,55 yerine %0,05 çıkıyor,
    Ms 496 °C ve 36 HRC gösteriliyordu. Artık kesitin faz oranlarından gelir (Ms 287 °C, 63 HRC). 38 çelikte değer değişti; 21 veri sayfasındaki ortalama Ms farkı aynı kaldı (16 °C).
11. İdeal kritik çap, bağıntının sınırının çok üstünde sayı olarak yazılıyordu (6.246 mm); artık "> 180 mm".
12. 17 çeliğin veri setinden gelen bileşimi standartla çelişiyordu: AISI S1'de tungsten yoktu, CA15 ve CA15M iki farklı satırın ortancasıydı (%2,5 Ni), CF3M ile CF3MN'nin azotu yer değiştirmişti,
    CF8C'de niyobyum, on ASTM levha çeliğinde (A533 D, A542, A543, A734 A, A735, A736) molibden yoktu, 20X25N13ATL'de fazladan tungsten vardı. Değerler ve kaynakları: `backend/faz_atlasi/library/duzeltme.py`.
13. Denge çözücüsü bazı noktalarda daha yüksek enerjili (yarı kararlı) bir çözümde takılıyor, diyagramlarda ince sahte bölgeler çıkıyordu: 210 ailede 2.243 şüpheli satır.
    Çözücü artık her noktada sonucun gerçekten en düşük enerjili olduğunu denetliyor: teğet düzlemin 0,1 J/mol'den fazla altında kalan faz varsa onunla yeniden çözer
    (`Engine.coz_denetli`, `backend/faz_atlasi/calc/engine.py`). 333 ailenin bütün satırları, faz oranları, 52 ayrıntılı kesit ve 544 çeliğin kritik sıcaklıkları bununla baştan hesaplandı.
    Yalnız tek satırda görünen ya da kaybolan bölge 619'dan 251'e indi; kalanların en genişleri ötektoidin gerçek dar üç fazlı aralıkları. 112 ailede diyagramın %1'inden, 61'inde %5'inden fazlası değişti.
    İki yanındaki faz takımı aynı olan, kesitin çözünürlüğünden dar kıl gibi bölgeler komşusuyla birleştirilir (`trace.kirintisiz`).
    Rastgele 180 noktada dosyadaki oranla doğrudan hesap arasındaki en büyük fark 0,6 puan.
    Eski ile yeninin ayrıldığı 287 ailede 801 nokta ayrı bir hesapla sınandı: sınır payı ve ±5 °C dışında kalan hata eskide 396, yenide 1.
    Bu sınamada denetimin W'ce zengin M6C'yi ve Laves'i hiç denemeden geçebildiği görüldü; başlangıç noktaları artırıldı (`Engine._baslangiclar`). Dosyalar bu son
    değişiklikle henüz yenilenmedi: Cr15-Ni23,5-W4,5 ve Cr13-Si1,75-Mo1,6 ailelerinde küçük yanlış bölgeler kaldı.
    Ae1 aşağıdan yukarı taranarak bulunur; 141 çelikte kritik sıcaklıklar değişti, 93'ünde 5 °C'den fazla ya da değer yeni çıktı/kalktı.

## Stres testi

Rastgele kullanıcı: çelik değiştirme, tıklama, uç değer yazma, sürükleme, kaydırma, tuş, pencere boyu. 16 oturumda toplam yaklaşık 21.700 işlem.
Son turda (3 oturum, 3.636 işlem) hata çıkmadı. En uzun tek işlem 0,6 s.

## Açık kalanlar

- Normalizasyon bandı (tam östenit + 50–70 °C) Ovako'nun 11 veri sayfasıyla karşılaştırıldı; kod değiştirilmedi, karar kullanıcıda.
  - 9 hipoötektoid çelikte veri sayfası ortalama tam östenit + 64 … + 97 °C veriyor. Program ortalama 22 °C sapıyor; 50CrMo4, 51CrV4 ve 18CrNiMo7-6'da belirgin düşük
    (51CrV4 807–827 / 840–880), 25CrMo4'ün alt sınırı 16 °C yüksek. Pay + 60–90 °C yapılırsa sapma 14 °C'ye iner (aynı 9 çelikle ayarlandığı için iyimser; birini dışarıda bırakma denetiminde 17 °C).
  - 100CrMo7-3 ve 100CrMnSi6-4'te tersine yüksek: 946–966 / 880–910. Bu yüzden payı her çelikte artırmak bunları kötüleştirir; yalnız hipoda artırmak da bantta ötektoidde 10–20 °C'lik basamak yapar.
- 100Cr6 türünde çözünen karbon denge değeridir; gerçek bekletme süresinde daha azı çözünür. 100CrMnSi6-4'te Ms bu yüzden 59 °C düşük.
- Yüksek Ni'li çeliklerde denge Ae1, ölçülen Ac1'den 50–75 °C düşük.
- Yaklaşık 105 düşük alaşımlı çelik ile bütün paslanmazlar CCT hesabının bileşim sınırı dışında; temper sertliği 145 çelikte veriliyor.
- Bileşik veritabanı (`backend/data/faz_atlasi.db`) yeni sınıflarla yeniden kurulmadı; `celikler2.js` doğrudan güncellendi.
- Adına göre eksik olan ama kaynakta değeri bulunamadığı için eklenmeyenler: ASTM A782 (Mo), 10X7MVFBR (W), 026X16N15M3B, 08X15N25M3TUB ve 15X11MFB (Nb), 08X18N6M2D4AFBL (V, Nb).
