# Grafit arayüzü uygulama planı

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (bu oturumda, alt ajan yok).

**Goal:** Faz Atlası'nı kaydırmalı kart sayfasından, Grafit temalı bir program düzenine geçirmek.
**Architecture:** Mevcut kartlar ve hesaplar aynen kalır; yeni `web/arayuz.js` kabuğu (araç çubuğu, panel şeridi, arama, durum çubuğu) kurar. Kartlar DOM'da `#panel` altında durur, kabuk yalnız `data-grup` ile gösterip gizler.
**Tech Stack:** Kütüphanesiz düz JavaScript ve CSS. Node yok; denemeler tarayıcıda.
**Spec:** `docs/superpowers/specs/2026-12-22-grafit-arayuz-design.md` · görsel örnek `tasarim/taslak.html`

## Global Constraints
- `file://` ile açılır; modül ve dış adres yok. CRLF korunur; değişen dosyanın `?v=` sürümü artar.
- Kart id'leri, `#panel > .kart > .kart-bas`, `KANCA.panel`, CSS değişken adları korunur. `web/mikroyapi/`, `web/yuzey/`, hesap işlevleri değişmez.
- Her yeni metin `sozlukEkle` ile TR + EN. Köşe 2 px; vurgu #ffd400 üstünde siyah yazı; yazı boyları 12, 13, 14, 22, 30.
- Commit yalnız kullanıcı isteyince; push yok.

## Review Focus
1. Panel kapalıyken gelen uyarı (karbonsuz çelik, çözücü hatası, sınır dışı alaşım) → şerit simgesinde işaret ve uyarı bandı görünür.
2. Eski `localStorage` kayıtları (katlı kartlar, sabitler, çelikler, tema) → bozulmadan okunur, hiçbir kart erişilemez kalmaz.
3. Telefonda klavye açıkken ve kısa ekranda (375×560) → C/T kutusu ve panel kullanılabilir.
4. Dil değişimi → açık paneller, mod, çelik ve nokta korunur.
5. Arama kutusunda yazarken ok, Enter, Esc → diyagram noktası oynamaz; Esc listeyi kapatır.

### Task 0: Mikroyapı dalını al
- [ ] `git log mikroyapi-karti` yeni commit gösterince `git merge refs/heads/mikroyapi-karti`.
- [ ] Bu worktree'yi `.claude/launch.json` ile ayrı porttan sun; 42CrMo4 seçiliyken Ae1 728, Ae3 773, sertleştirme 803–823, Ms 327 değerlerini referans olarak kaydet.

### Task 1: İskelet ve paneller
**Files:** Create `web/arayuz.js`; Modify `web/index.html`, `web/style.css`, `web/dil.js`
**Produces:** `PANELLER = [{k:'islem',kartlar:['kIslem'],mod:'isil'}, {k:'sogu',kartlar:['kSogu','kMikro'],mod:'isil'}, {k:'nokta',kartlar:['kBolge','kOran','kKritik','kYatay','kYapi']}, {k:'celik',kartlar:['kAlas'],mod:'isil'}]`, `panelAc(k, acik)`, `panelAcikMi(k)`; kayıt anahtarı `fec-paneller-v1`.
- [ ] Deneme: ilk açılışta ısıl işlemde `islem`+`sogu`, fazda `nokta` açık; `panelAc('celik', true)` sonrası `#kAlas` görünür; yenileyince açık kalır; dar ekranda tek panel.
- [ ] Şerit, seçenek çubuğu, durum çubuğu ve telefon düzenini kur. Mod sekmeleri üçüncü sekmeyi 375 px'te taşmadan alır.
- [ ] Uyarı işareti: gizli karttaki `.uyari` ya da `.banner-uyari` şerit simgesinde görünür; `#celikUyari` seçenek çubuğunun altında da gösterilir.

### Task 2: Grafit teması ve font
**Files:** Modify `web/style.css`; Create `web/font/DINish-Regular.woff2`, `web/font/DINish-SemiBold.woff2`, `web/font/OFL.txt`
- [ ] Değişkenlere taslaktaki Grafit değerlerini yaz (gündüz, gece ve sistem gecesi).
- [ ] `@font-face` DINish; `unicode-range` Yunanca ve alt simgeleri dışarıda bırakır, onlar hep sistem yazısından gelir (DINish'te α var, γ ve ₃ yok; karışık durmasın).
- [ ] Deneme: metin/zemin kontrastı en az 4,5:1; `file://` altında font yüklenir.

### Task 3: Araç çubuğu, diyagram, durum çubuğu
**Files:** Modify `web/arayuz.js`, `web/app.js` (yalnız `ciz()` görünümü ve lejant), `web/pin.js` (düğme yeri), `web/kesit.js` (lejant)
**Produces:** `yakinlastir(k)`, `st.katman.izgara`, `st.katman.renk` yerine mevcut `st.katman.faz`.
- [ ] Deneme: fare tekerleği ve düğme aynı sınırlarda durur; iki sabitte silme listesi açılır; empirik düğmesi alaşımsızken kapalı.
- [ ] Bölge adları taslaktaki yerleştirmeyle; 42CrMo4 kesitinde hiçbir iki ad kutusu kesişmez.

### Task 4: Arama
**Files:** Modify `web/arayuz.js`, `web/detay.js` (yalnız arama kutusunun yeri)
**Consumes:** `listeAc`, `secimUygula`, `panelAc`. **Produces:** `KOMUTLAR = [{ad, calistir}]`.
- [ ] Deneme: "4140" ve "1.7225" 42CrMo4'ü bulur; "norm" bandı açar/kapatır; faz modundayken çelik seçmek ısıl işleme geçer; kayıtlı çelik üstte ve silinebilir.

### Task 5: Mikroyapı ana ekranda
- [ ] Hedef kap `#yanPencere` (`main.calisma` içinde, diyagramın yanında; dar ekranda altında) Task 1'de kurulur, boşken `hidden`.
- [ ] `kart.js` değişikliğini mikroyapı sohbeti yapar: kap kurulunca id'si ve açma/kapama davranışı ona yazılır (Esc kapatır; resim boyutu canvas `clientWidth`, en çok 560 px).
- [ ] Deneme: panel gizlenip açılınca kart yeniden çizilir (IntersectionObserver) ve `.kapali` iken çizmez.

### Task 6: Son doğrulama
- [ ] Masaüstü 1440, 1100, telefon 375 × gündüz/gece × TR/EN × iki mod; Review Focus'un beş maddesi.
- [ ] Çelikler: 42CrMo4, 100Cr6, 1.4301, karbonsuz bir kayıt, C %3 (dökme demir), elle girilen bileşim.
- [ ] Referans değerler Task 0 ile aynı; konsol temiz; `file://` ile açılır. `tasarim/` klasörünün silinip silinmeyeceği kullanıcıya sorulur.
