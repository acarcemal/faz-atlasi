# Yüzey sertleştirme ekranı

Durum: tasarım onaylı, **kod yazılmadı**. Hesap çekirdekleri hazır (`Karburleme`, `Isitma`, `Cct`).

## Ekran

- Sekmeler: Karbürleme | İndüksiyon | Alev. Solda grafik ve parça kesiti, sağda girdiler ve sonuç.
- Grafik: üstte sertlik–derinlik (HV, sağda HRC karşılığı, belirsizlik bandı), altta aynı derinlik ekseninde karbon ya da en yüksek sıcaklık.
- Parça kesiti sertlik profilinden boyanır, hazır resim yok.
- Mikroyapı: yüzey, kaydırıcıyla seçilen derinlik, çekirdek. `MIKRO.tarif` + `MIKRO.ciz` ile baskın yapı çizilir, bütün paylar yazılır.
- "Sayı güvenilmez" uyarısında ± yazılmaz, sayı soluklaşır. Alevde pay hiç yazılmaz, "ölçümle sınanmadı" notu durur.
- Çelik ana sayfadan gelir. Karbürlemede karbon yüksekse 16MnCr5 önerilir. `bilesim_disi` çelikte sertlik yerine "hesaplanamıyor".
- Türkçe/İngilizce, gece/gündüz, telefon.

## Teknik kararlar

- Yeni dosyalar yalnız `web/yuzey/` altında: ekran, metinler (`sozlukEkle`), CSS (Grafit değişkenleri). `app.js`'e bağımlı olmaz.
- Deneme sayfası `web/_yuzey.html` (gitignore'da). Ana sayfaya sekme bağlamak ayrı adım; mod mantığı `st.detay` ile iki durumlu, üçüncü mod için genişletilmeli.
- Su verme: karbürlemede `Isitma.hesapla`, `ilkT` = su verme sıcaklığı ve tek soğutma adımı ile; indüksiyon ve alevde ısıtma adımının ardına
  soğutma adımı eklenir. Hız her derinlikte `Cct.hizT85(t85_s)`.
- İndüksiyonda en yüksek sıcaklığı A3'ü geçen yer tam östenit, A1–A3 arası karışım, altı başlangıç yapısı. 800 °C'ye çıkmayan
  düğümde `t85_s` null olur; en yakın geçerli düğümün değeri alınır.
- Başlangıç hâli seçilir: normalize (sertlik hesaplanır) ya da ıslah edilmiş (sertliği kullanıcı girer; meneviş sertliği hesaplanmıyor).
- Östenit sınırı `veri/aile/<anahtar>.js` ya da `veri/kesit/<anahtar>.js` dosyasından; ikisi de yoksa açıkça söylenir.

## Açık iş

Su, yağ ve polimer için **kaynaklı** ısı geçiş katsayısı (W/m²K) bulunmadı. Bulunmadan ortam seçimi eklenmemeli. Karbürleme sınamasındaki
yağ değeri (1500) ve indüksiyon denemelerindeki püskürtme değerleri varsayımdır.
