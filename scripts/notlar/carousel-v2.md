# Kaydırmalı post (carousel) hattı, 23 Ara 2026

Kullanıcı: günde 2 kaydırmalı IG postu. 1080x1350, AI insan yok, en fazla 5 etiket, açıklamada tek soru.
Referans stil (6 örnek IG postu): koyu gradyan, Fluent 3D emoji, renkli satır kartları (küçük etiket + kalın değer), sarı vurgu, "Kaydır" hapı, n/N, son sayfa "Kaydet, lazım olur" listesi, kaynak/tarih notu.

## Üretim
- Spec: `scripts/carousels/<id>.json` (`theme`: teal|night|wine, `caption`, `slides`).
- Render: `python scripts/carousel-v2.py scripts/carousels/<id>.json <çıktı>`, 01.jpg..NN.jpg.
- Sayfa türleri: `cover` (icon, kicker, title[{t,hl}], sub, badge), `rows` (icon, title, sub, rows[{icon, tone, label?, value}], note), `qa` (icon, num, title, body, say + say_label = örnek cevap kartı), `outro` (checks, cta, disclaimer).
- Tonlar: dark, red, green, yellow, orange, white. İkonlar `assets/emoji3d/<ad>.png` (Microsoft fluentui-emoji, MIT). Eksik ikon: raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/<Klasör>/3D/<ad>_3d.png (ten rengi olanlar /Default/3D/<ad>_3d_default.png).
- Kontrol: 4'lü küçük önizleme kağıdı, 2 tur (boş alan, yetim satır, iddia kaynağı). Masaüstü kopya `Gezicorn-Yeni-Reeller/carousel/<id>`.

## Yayın
- Görseller `img/social/carousel/<id>/NN.jpg` (push sonrası gezicorn.com'dan herkese açık).
- Kuyruk: `reels-queue.json` öğesi `{id, platform:'carousel_ig', publish_at, image_urls[], caption_ig}`. `publish-reels.js` -> `lib-social.js postInstagramCarousel`. Reel limitine sayılmaz.
- Saatler: 07:30Z ve 16:30Z.

## Yapılanlar
- c01 powerbank 2027 (IATA DGR 68), c04 nakit beyan 10.000 euro, c02 EES, c03 pasaport polisi soruları. 24-25 Ara kuyrukta.
- Sıradaki aday konular: kabin bagajı THY/AJet/Pegasus (havayolu sitesinden doğrula), THY evcil hayvan (thy.com), e-kapılar, ETIAS, vize ücretleri 2027, yurt dışı çıkış harcı.
- 23 Ara 2026: c07..c36 (30 etkileşimli: quiz, test, mit, rehber) render edildi, 2 tur QA yapıldı, Masaüstü Gezicorn-Yeni-Reeller/carousel'e kopyalandı. KUYRUĞA ALINMADI, sonra zamanlanacak (07:30Z/16:30Z, platform carousel_ig).
- Gemini taslak dersleri: slayt sayısı ile başlıktaki sayı uyuşmuyor, ikon adı uyduruyor, Kamboçya rakamlarını transkriptten doğrula (6000 riel kahve, 11,5$ lahmacun, 19 bin $ araba, kira 150-250$).
