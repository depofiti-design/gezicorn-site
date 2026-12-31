# Gezicorn: proje bağlamı (kısa)

> Bu dosya her mesajda bağlama yüklenir, KISA TUT (en fazla ~12 KB). Eski günlüklerin tamamı `scripts/notlar/GECMIS.md` içinde: baştan sona okuma, ihtiyaç olunca Grep ile ara. Yeni ayrıntılı günlük notunu GECMIS.md'nin sonuna yaz, buraya sadece kalıcı kural ve güncel durum girsin.

## Proje
Gezicorn: YouTube @gezikorn (k ile; `youtube.com/@gezicorn` 404 verir, 15 Ara'da 56 açıklamada düzeltildi), Instagram @gezicorn, Facebook sayfası ve https://www.gezicorn.com (vize, pasaport, gezi rehberi, affiliate). Düz HTML/CSS/JS, Firestore, Vercel (`git push` = deploy), GitHub `depofiti-design/gezicorn-site` (PUBLIC repo).

## Kalıcı kurallar (kullanıcı)
- **Hikaye tekrarı YASAK (29 Ara, kullanıcı defalarca söyledi):** atılmış hikaye/konu (TDAC, 90 euro vb.) bir daha atılmaz, hep YENİ hikaye üret. Defter: `scripts/story-topics.json`, yeni konu atılınca satır ekle. storyA/storyB/qadd buna bakar.
- Türkçe, kısa, net cevap. Onay sorma, yap sonra bildir. Metinde uzun tire yok. Marka adı "Gezicorn", kişi adı yazma.
- **ElevenLabs kullanma** (sormadan asla, maliyetiyle sor). Türkçe reel sesi Gemini TTS (Algenib tek n / Fenrir çift n); kota (~10/gün, 11:00 TR sıfırlanır) bitince `tts.py` exit 3 ile DURUR, kotayı bekle; kullanıcının sesi (ref-gezicorn.wav) asla referans değil. Dublaj Chatterbox. edge-tts asla.
- **23 Ara:** eski şablon reeller kötü bulundu: IG'den kullanıcı sildi, FB v9 reelleri silindi, kuyruktaki tüm reeller `paused`. Yeni şablon tasarlanmadan reel yok.
- **24 Ara:** kalan FB reelleri DURUR, silme hatırlatması yok. reels-next.js düzeltildi (hikaye/carousel reel limitine takılıyordu); evergreen hikaye tekrar aralığı 30 gün.
- Yayından önce 2 tur kontrol. Hukuki/vize iddiası birincil kaynaktan (Resmi Gazete, mfa.gov.tr, GİB, NVİ, AB siteleri). Doğrulanamayan yazılmaz.
- **Instagram:** feed foto postu yok. Günde en fazla 2 reel, aralarında 4 saat. Hikaye 1080x1920, carousel 1080x1350, yatay asla. Sosyal carousel'de AI insan yok. Açıklamada en fazla 5 etiket.
- **Facebook (30 Ara: kullanıcı "daha çok önem verelim" dedi, öncelikli):** günde en fazla 5, en az 2 saat ara, yeni reel oraya da mutlaka girer. Hashtag ve etkileşim yemi yok, tek samimi soru + yazı linki.
- **Kapaklar (YouTube ve blog):** AI sinematik sahne (Higgsfield `gpt_image_2_5` + yüz referansları `8547c253-0373-4243-8030-5ba7c57f0983`, `e63fb125-aef4-45d1-996d-9aabe4eb0074`), yüz inceltilmiş, sade 2 satır yazı. Ham video karesi/rozet şablonu, sahte pasaport/bayrak yasak.
- YouTube'a Short sadece kullanıcı "yükle" deyince. İlişki/yerel halk genellemesi olan kesitte "genelleme değil" notu.
- Yorumlar: kendinden emin, kısa, esprili; küfürlü/siyasi yoruma cevap yok, gizleme de yok.
- Reel konusu: para, son tarih, "kural değişti" kazanır; tek ülke vize soruları ve stok Short'lar batar.
- Hatırlatma/önerme: Surfshark, NordVPN, SafetyWing, cron-job.org, Windows Update saatleri.
- GitHub commit/Action kullanımı ölçülü. Kullanıcının açık uygulamalarını kapatma.

## Her oturum başında
`git pull --rebase --autostash` (bot commit'leri var; "iş kaybolmuş" deme, önce fetch). Firestore yazma `scripts/firebase-writer.local.json` ile, `*.local.*` dosyaları commit edilmez, içeriği sohbete yazılmaz.

## Sık işler
- Yazı ekle/güncelle: `scripts/add-post.js`, `scripts/update-post.js updates.json`, sonra `node scripts/build-static.js`, push. `yazi/` build çıktısıdır, elle düzenleme. Biçim ve editoryal kural: `scripts/DAILY_CONTENT.md`.
- Yazı biçimi: `> **Kısaca:**`, `##`/`###`, en az 300 kelime, SSS, iç link, excerpt 165, başlık 65 karakter altı. Başlıkta halkın gerçek arama ifadesi. Kapak: `scripts/process-cover.py`, `img/covers/<slug>.jpg`.
- Vize tablosu `scripts/build-vize-tablosu.js` `ROWS`, ülke verisi `scripts/vize-ulkeler.json` (201 ülke, MFA listesinden; KURAL satırı kalır); damgalar `scripts/stamps.json`; yasal sayfalar `scripts/build-legal.js`; CSS `assets/gz.css` (sürüm `CSS_V`, `scripts/site-parts.js`); affiliate `scripts/affiliates.json` (Airalo kodu DEPO1112, Klook).
- Tasarım: "Rota" sistemi, `design/rota-DESIGN.md`.
- Sosyal API (Composio): `scripts/lib-social.js`. FB yorumda `page_id` + yorum ID'sinin sadece son kısmı.
- SEO raporu `seo-reports/latest.md`. Lighthouse'ta `--blocked-url-patterns="*kaspersky-labs.com*"` (yoksa skor yanlış).
- Yayın: `scripts/reels-queue.json` + `reels-schedule.yml` (bekleyip tam saatinde yayınlar, 00:00-09:00 TR sessiz). Eski beklemelerin "cancelled" görünmesi normal, hata değil.
- Bulut rutini yazıyı `scripts/pending/` altına koyar, `apply-pending.yml` yayınlar.
- YouTube API: `scripts/yt-lib.mjs`, günlük 10.000 birim, 07:00 UTC sıfırlanır. Dile özel ses ve kapak sadece Studio'dan: `scripts/yt-studio/README.md`.

## Video hatları
- **Reel (v9, Remotion):** `scripts/reels-v9/`: `specs.json` (say, must), `CB_TAKES=6 python -u tts.py <n> --force`, `bash render_all.sh <n>`, `python enqueue.py n:UTC`. Kare, altyazı, ses kontrolü yap, kopya masaüstü `Gezicorn-Yeni-Reeller`. **21 Ara kuralı:** yeni varsayılan tema Guide.jsx; geçişler yönetmen işi olmalı (tek amaçlı kamera hareketi, kademeli giriş, sese oturan kesme), altyazı `say` metninden ve kelime aralıklı, Chatterbox take'lerinde tekrar eden hece/kelime varsa reddet. Mevcut 125-128 olduğu gibi kalır. **23 Ara kuralı (129 şikayeti):** fon müziği (bed) yok, her sahnede whoosh/pop yok (sadece ses + açılış hit); altyazı satır içi metin, kelimeler gerçek boşlukla (flex gap kullanma); sahne girişleri yumuşak fade/slide (Easing.out cubic), sekme/dönme/yandan kayma yok; ışık sızması sadece `r.leak:true` ile. **27 Ara v10 (Pulse.jsx, onaylı):** kendi video karemiz yok (kalitesiz), sadece çizim/animasyon sahneleri (compare, receipt, calendar, stamp, list, scan, big); SFX ve alçak bed bu temada ONAYLI; geçişler slab/iris/zoom/wx. Gemini TTS bazen yönetmen notunu sesli okuyor: tts.py artık reddediyor, yine de ilk saniyeleri dinle.
- **Kesit:** `scripts/yt-clips/clips.py prep|pick|render`, kanca ve sınırlar elle kontrol. **Canlı yayından kesit YOK**; kaynak son 4 normal videonun kesilmemiş yerleri (29 Ara).
- **Çok dilli paket:** `yt-ml-prep.mjs`, çeviri `yt-ml/agy_tr.py <klasör> <diller>` (kaynak yt-dlp `tr-orig` json3), kontrol `yt-ml/chk.py`, altyazı TAM çeviriden `yt-captions.mjs`, `yt-localize.mjs`, kapak `yt-thumbs/thumb_s1.py`.
- **Dublaj:** `yt-dub2.py ... --plan` (metni oku, düzelt), sonra `--reuse`, kontrol `yt-dub-qa.py cb en`, Studio `audio.mjs`. Planda rakam ve kısaltmayı (2200, 300 dollar, PNR) yazıyla yaz: Chatterbox yanlış okuyor, varsayılan `small` kontrol yakalamıyor, whisper medium ile bak.
- **RAM 7,8 GB:** Chatterbox, Studio Chrome, Remotion, whisper medium aynı anda çalışmaz. Görev durdurunca `cb_worker.py` python süreçleri açık kalabilir, kontrol edip kapat.
- Windows: `PYTHONIOENCODING=utf-8`, `C:/...` yolları. İnternet sık kopuyor: `timeout` + tekrar. SSD arşivi `D:\Gezicorn`.

## Token tasarrufu
- Uzun okuma/çeviri/özet agy'ye (`agy -p`) veya Gemini'ye. Çıktıyı kontrol et.
- Log'da sadece `tail`, klasörde sayı al (tts_cache gibi klasörleri listeleme). Bu dosyayı ve GECMIS.md'yi tam okuma.
- Uzun işleri arka planda başlat, arada yoklama yapma. Konu bitince yeni sohbet öner.

## KAPANIŞ NOTU (29 Ara) "devam" deyince ÖNCE bunlar
1. **Reel 215-222, 224 BİTTİ (29 Ara):** gqa 2 tur 10/10, hepsi kuyrukta (IG 4-8 Oca, FB 6-10 Oca, YouTube yok). Boş slot: IG 9 Oca+, FB 11 Oca 15:30Z+, hikâye 4 Oca 13:30Z, 5 Oca 13:30Z ve 17:30Z, 6 Oca 17:30Z, 7 Oca+. **Hikâye tekrarı:** 29 Ara'da 11 reel hikâyesi çıkarıldı (konuları eski otomatik hikâyelerde atılmıştı); `qadd.py` artık `img/social/auto/<yazı>-story.jpg` varsa hikâye eklemez. Boş slotlara YENİ konu üret. Yeni reel akışı: render → `gqa.sh n` x2 → `webify10.sh n` → `mkstory.py n` → `enqueue.py n:ISO` → `qadd.py n ig fb story "FB sorusu"` → `story-topics.json`a konu ekle. Render font zaman aşımı verirse RAM doludur, tek başına `--timeout=120000` ile çalıştır.
2. **NQZU EN dublaj** (`scratchpad/ml/NQZUBw_kILU`): 29 Ara 13:20 çöktü (Chatterbox işçisi kapandı, neden bilinmiyor). 15:04 `dubretry.sh` ile önbellekten yeniden başladı, çökerse 6 kez dener. Log `dub2.log`, işçi hatası `cb_worker.err`. Başarı ölçütü "DUB_OK" ve `cb/dub_en.m4a` ("DUB BITTI" kanıt değildir). Sonra `yt-dub-qa.py` x2, arşiv `D:/Gezicorn/04-Dublaj-Arsiv/`, Studio `audio.mjs`. Sıradaki: tZQAHQKnscY, iZqBd4ykGkU, NI-5 (yayınlanınca). PP (xPEahGagzjw) EN dublajı Studio'da işlendi mi bak. 29 Ara: eksik `audio.m4a` üretildi, `yt-dub2.py` değersiz `--reuse` ile çöküyordu, düzeltildi (cb/plan_en.json okunur). NI-5 ve iZqB EN altyazı yüklendi (iZqB 2 saat, dublaj yapılmaz).
3. **Kesitler:** q1 ve NQZU k1-k5 onaylandı, FB ve YT'ye programlandı (YT 2 Oca'ya kadar dolu, FB kuyruğu `reels-queue.json`, sıradaki boş FB 6 Oca 15:30Z). Kural: FB+YT günde 2, saat her gün farklı, aralıklı, IG'ye ASLA. FB sınırı günde 5, en az 2 saat ara. q2 REDDEDİLDİ. Gömülü altyazılı videoda `layout.json` `{"cx":0.53,"aspect":1.15,"keep_h":0.82}`. NI-5'ten yeni kesit çıkar.
4. **Haber reelleri:** biçim ONAYLI (30 Ara, `scripts/news-reel.py`; foto + manşet + müzik, müzik künyesi açıklamaya). h1-tayland IG'de yayınlandı, FB 30 Ara 12:50 TR. Yeni konularla devam.
- **Kapaklar (30 Ara):** 16 yazı + CuE_ canlı yayını için 17 prompt `D:\Gezicorn\higgsfield\yazi-kapaklari\PROMPTLAR.txt`; kullanıcı 01.png... koyunca `process-cover.py` ile işle, `cover_image` yaz, build, push. CuE_ kapağı şimdilik ctIcrC sahnesinden geçici. CuE_, NI-5, WYn4 açıklama/bölümleri yenilendi. EN kapaklar (7WBO, J2CA, NI-5; masaüstü `Gezicorn-EN-Kapaklar`) Studio'da yüklü mü BAKILMADI.
5. Kanal fragmanı 7_MNfJlfdyc ayarlı. vidIQ, MDNA yorum sabitleme, raflar: kullanıcı "sonra hallederim" dedi, HATIRLATMA YOK. instagram-data yetkilendirildi, yeni sohbette yüklenmeli.
6. **SEO (29 Ara, bitti):** 10 yazı güncellendi, 2 yeni (yeşil pasaport, QazETA; ikisi kapaksız, eski 19 yazı da). `related()` her yazıya en az 2 iç link verir. Fırsat raporu: `node scripts/gsc-opp.local.mjs`. Sıradaki adaylar: arrival card (9), yeşil/bordo pasaport farkı (9), Ürdün kapıda vize ücreti (10), dövizle askerlik (12). Soyadı-pasaport yazısı 30 Ara'da NVİ kaynağıyla yenilendi. seed.html robots ile kapalı, dokunulmadı.

- **Referans stil kartları (22 Ara):** keşfet 17 reel analizi `D:\Gezicorn\referanslar\kesfet-2612\RAPOR.md` (4 stil kartı: Hukuk/Sistem Açığı, Fırsat Avcısı, Gamified, Adım Adım). Yeni reel şablonları buna göre; araç `~/.claude/tools/ref-analyze.mjs`.

**Higgsfield görselleri (22 Ara):** kaynak `D:\Gezicorn\higgsfield\`, kesilmişleri `scripts/reels-v9/public/img/hf/{ikon,kanca,gecis}`. Guide: kanca sahnesinde `"photo":"k1..k4"` (k1 bavul, k2 pist, k3 otel zili, k4 kum saati) fotoğraf kartı; sahne aralarında ışık sızması (`r.leak:false` kapatır); 3D ikon yalnız reelin TÜM item ikonları `HF` haritasındaysa (karışık stil yok). Kullanıcı prompt'ları tek tek girmeli, toplu girince model ızgara/kolaj üretiyor.

**Yol Kiti uygulaması (23 Ara):** Claude artifact slug `3167c59f-52a4-435c-a371-48e28cb8e9f4` (cüzdan bölüşme, vize 201 ülke, Schengen 90/180, hazırlık). Mağaza öncesi: AdSense, Play geliştirici hesabı (kullanıcı).

- **31 Ara dersi:** IG reelleri tam 4 saat arayla koyma: yayın 1-2 dk gecikince sonraki reel sessiz saate kayıyor (227 "yarın son gün" ertesi sabaha kaydı). Aradaki boşluk en az 4 sa 15 dk olsun; tarihe bağlı reeli öğlene koy.

**27 Ara v10b durumu:** 203-211 bitti ve kuyrukta (commit 2f25f0fe). Akış: `webify10.sh n` → `mkstory.py n` → `enqueue.py n:ISO` → `qadd.py n ig fb story "FB sorusu"` (FB metni etiketsiz+soru), sonra caption_fb linkini kontrol et. 212-224 spec hazır, TTS bekliyor (kota 11:00 TR); boş slot IG 2 Oca 15:00Z+, FB 3 Oca 15:30+. Hedef 22 reel. Ders listesi GECMIS.md "v10b dersleri".

