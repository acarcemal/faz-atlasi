# Faz Atlası: Grafit arayüzü

Durum: kullanıcı temayı ("Grafit") seçti; bu belge onay bekliyor. Görsel örnek: `tasarim/taslak.html`.

## Neden
Site uzun bir kart sayfası gibi duruyor ve "yapay zekâ yapmış" izlenimi veriyor. Hedef, SolidWorks, Photoshop ya da
Altair gibi elde tutulan bir program: ortada iş, kenarlarda araçlar, lazım olunca açılan özellikler.

## Yaklaşımlar
- Görsel cila: az riskli, ama uzun kaydırma sürer.
- Sekmeli panel: kaydırmayı çözer, program hissi zayıf.
- **Program düzeni (seçilen):** araç çubuğu, açılır paneller, arama, durum çubuğu. En çok iş, isteğe en yakın.

## Düzen
| Yer | İçerik |
|---|---|
| Üst çubuk | Ad, mod sekmeleri (ileride "Yüzey sertleştirme"), arama (Ctrl K), Yöntem ve kaynaklar, gece/gündüz, TR/EN |
| Seçenek çubuğu | Açık diyagramın adı ve kaynağı, C, T, görünüm listesi, "diyagram nasıl okunur" |
| Sol araç çubuğu | Sığdır, yakınlaştır, uzaklaştır, sabitle / sabitleri sil; katmanlar: bantlar, empirik çizgiler, bölge adları, faz renkleri, ızgara |
| Orta | Diyagram; istenince yanında mikroyapı |
| Sağ şerit + panel | Isıl işlem · Soğuma (soğuma + mikroyapı) · Nokta (nokta, oranlar, kritik, izoterm, yapı) · Çelik (künye, gerçek hesap, bileşim, kaydet) |
| Durum çubuğu | İmleçteki C, T, faz; veri kaynağı |

- Açık paneller hatırlanır. İlk açılış: ısıl işlemde Isıl işlem + Soğuma, faz modunda Nokta.
- Arama hem 546 çeliği ve kayıtlı çelikleri hem de komut ve panelleri bulur.
- Telefonda: üstte diyagram, altında tek panel, en altta sekmeler. Kaydırıcılar burada da ulaşılabilir kalır.
- Dar yükseklikte ve klavyeyle kullanılabilir; her simgenin adı (ipucu ve aria) vardır.

## Tema: Grafit
- Koyu grafit üst çubuk, nötr açık gri paneller, beyaz çizim alanı, tek vurgu sarı (#ffd400, üstünde siyah yazı).
- Sarı yalnız seçili/etkin olanı gösterir; açık zeminde sarı yazı kullanılmaz. Uyarı bantlarının rengi ve ikonu ayrı kalır.
- Köşe 2 px, kart gölgesi yok, bölümler ince çizgiyle ayrılır.
- Yazı: DIN karakterli, açık lisanslı, Türkçe ve Yunanca harfli bir font depoya eklenir (dış adres yok, `file://` çalışır).
  Bulunamazsa sistem yazısı. Beş yazı boyu: 12, 13, 14, 22, 30.
- Fazlar düz renk; iki fazlı bölge iki rengin karışımı. Lejant buna göre güncellenir. Üst üste binen ya da sığmayan bölge adı yazılmaz.

## Değişmeyecekler
Hesaplar, veriler, TR/EN, sabit noktalar, kayıtlı çelikler, bilgi pencereleri, dil değişince durumun korunması,
"temsili çizim" ve "tahmini" notları, uyarı bantları (panel kapalıyken de görünür olmalı), `file://` ile açılma.

## Teknik sınırlar
- Kart id'leri, `#panel > .kart > .kart-bas`, `KANCA.panel` ve CSS değişken adları korunur.
- Kabuk yeni bir `web/arayuz.js` dosyasında; `web/mikroyapi/`, `web/yuzey/` ve hesap işlevlerine dokunulmaz.
- CRLF korunur, değişen dosyaların `?v=` sürümü artırılır.
- Önce `mikroyapi-karti` commit'lenip bu dala alınır, sonra kod yazılır.

## Bitti sayılması
Masaüstü/telefon, gündüz/gece, TR/EN ve iki modda tarayıcıda denenmiş; konsol temiz (sunucu yoklamasının beklenen 404'ü
dışında); 42CrMo4 değerleri eskisiyle aynı; paslanmaz, karbonu olmayan çelik, dökme demir ve elle girilen bileşim denenmiş.
