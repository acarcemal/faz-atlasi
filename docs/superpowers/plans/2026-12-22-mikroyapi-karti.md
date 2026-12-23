# Mikroyapı kartı: yapım planı

**Goal:** Isıl işlem ekranında seçilen çelik ve soğutma ortamının mikroyapısını hesaplanan oranlarla çizmek.

**Architecture:** `cizim.js` (motor, sayfayı tanımaz) ← tarif ← `model.js` (saf fonksiyonlar) ← `kart.js` (arayüz, `KANCA.panel`).
Soğuma kartıyla resim aynı karar fonksiyonunu kullanır; bu yüzden çelişemezler.

**Tech Stack:** Düz JavaScript, Canvas 2B. Kütüphane ve modül sistemi yok.

**Spec:** `docs/superpowers/specs/2026-12-22-mikroyapi-karti-design.md`

## Global Constraints

- `file://` ile ve telefonda çalışır; dış istek yok.
- Kod ve dosya adları Türkçe; ekran metinleri `dil.js` içinde TR + EN.
- "Temsili" notu kartta her zaman görünür. Hesaplanmayan yüzde yazılmaz.
- Commit yalnız kullanıcı isteyince. Dal: `mikroyapi-karti`.
- Testler `web/mikroyapi/test.html` sayfasında; node yok, tarayıcıda koşar, sonuç `window.SONUC`.

## Review Focus

- Karbonu olmayan kütüphane çeliği: kart "karbon seç" der, eski çeliğin resmi kalmaz.
- Hızlı kaydırıcı oynatma: eski çizim yeniyi ezmez, sayfa donmaz.
- Kesiti olmayan elle girilen bileşim: ampirik ötektoid ile çizilir.
- Hesap aralığı altında Ae1 (9310 gibi yüksek Ni): ötektoid yine saf γ bölgesinin dibinden bulunur.
- Dil değişimi sayfayı yeniler: ortam seçimi gibi kart ayarları da korunur.

## Görevler

### 1. Model: `web/mikroyapi/model.js` + `test.html`
Produces (global `MIKRO`):
- `ms(C, alas) → °C`, `kmKatsayi(C, alas) → 1/K`, `kalinti(C, alas) → 0..1` (20 °C)
- `sogumaDurumu(ortam, C, DI) → { yuzey, cekirdek|null }`, değerler `'perlitKaba' | 'perlitInce' | 'martenzit' | 'beynit'` (tasarımdaki tablo)
- `otektoid(rows) → { C, T } | null`: satırlardaki tek fazlı `G` bölgesinin en düşük sıcaklıklı noktası
- `perlitPay(C, we) → { pro: 'ferrit'|'sementit'|null, proPay, perlit }`
- `tarif(durum, girdiler) → çizim tarifi`

- [ ] Testler: tablonun her satırı ve eşik değerleri (DI 25, 50, 150, 15; C 0,2); 9310 ötektoidi 0,35–0,40; `kalinti` 0,1–1,0 C'de artan; 0,6 C'de sıçrama < 5 °C; %1 C 9310 kalıntı östeniti %20–60; 0,37 ötektoidle 0,10 C → perlit 0,25
- [ ] Kodla, testler geçsin

### 2. Motor: `web/mikroyapi/cizim.js`
Consumes: tarif. Produces: `MIKRO.ciz(canvas, tarif, { genislik, mx, my, tohum, kaba })`, `MIKRO.olc(tarif, tohum) → alan payı`.
- [ ] Testler: ferrit/perlit, sementit ağı ve plaka martenzitte ölçülen pay = hedef ± 0,02; aynı tohum aynı resim; 0,6–1,0 C arası çıta payı tekdüze azalır
- [ ] Denemedeki motoru taşı; sementit ağı, çıta/plaka karışımı ve beynit ekle

### 3. Kart: `web/mikroyapi/kart.js`, `index.html`, `style.css`, `dil.js`, `bilgi*.js`, `detay.js`
- [ ] `sogumaYapisi` ve soğuma kartı `MIKRO.sogumaDurumu`, `MIKRO.ms`, `MIKRO.kalinti` kullanır
- [ ] `kMikro` kartı: iki resim, yakınlaştırma, sürükleme, temper, yüzey karbonu, lamelli/küresel, başka bölge
- [ ] Kapsam dışı sınıflarda neden yazısı; bilgi penceresi TR + EN; README tablosu ve sınırlar

### 4. Sınama
- [ ] 546 çelik × 4 ortam: hata yok, kart yazısı ile resim aynı
- [ ] Telefon, gece modu, İngilizce, `file://`; konsol temiz; çizim süresi ölçülür
