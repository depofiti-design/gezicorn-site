# Gezicorn: proje bağlamı (kısa)

> Bu dosya her mesajda bağlama yüklenir, KISA TUT (en fazla ~12 KB). Eski günlüklerin tamamı `scripts/notlar/GECMIS.md` içinde: baştan sona okuma, ihtiyaç olunca Grep ile ara. Yeni ayrıntılı günlük notunu GECMIS.md'nin sonuna yaz, buraya sadece kalıcı kural ve güncel durum girsin.

## Proje
Gezicorn: YouTube @gezikorn (k ile; `youtube.com/@gezicorn` 404 verir, 15 Ara'da 56 açıklamada düzeltildi), Instagram @gezicorn, Facebook sayfası ve https://www.gezicorn.com (vize, pasaport, gezi rehberi, affiliate). Düz HTML/CSS/JS, Firestore, Vercel (`git push` = deploy), GitHub `depofiti-design/gezicorn-site` (PUBLIC repo).

## Kalıcı kurallar (kullanıcı)
- Türkçe, kısa, net cevap. Onay sorma, yap sonra bildir. Metinde uzun tire yok. Marka adı "Gezicorn", kişi adı yazma.
- **ElevenLabs kullanma** (sormadan asla, maliyetiyle sor). Türkçe reel sesi Gemini TTS (Algenib tek n / Fenrir çift n); kota bitince `tts.py` kendiliğinden Chatterbox'a düşer. Dublaj Chatterbox. edge-tts asla.
- **23 Ara:** eski şablon reeller kötü bulundu: IG'den kullanıcı sildi, FB v9 reelleri silindi, kuyruktaki tüm reeller `paused`. Yeni şablon tasarlanmadan reel yok.
- Yayından önce 2 tur kontrol. Hukuki/vize iddiası birincil kaynaktan (Resmi Gazete, mfa.gov.tr, GİB, NVİ, AB siteleri). Doğrulanamayan yazılmaz.
- **Instagram:** feed foto postu yok. Günde en fazla 2 reel, aralarında 4 saat. Hikaye 1080x1920, carousel 1080x1350, yatay asla. Sosyal carousel'de AI insan yok. Açıklamada en fazla 5 etiket.
- **Facebook:** günde en fazla 3, 3 saat ara. Hashtag ve etkileşim yemi yok, tek samimi soru + yazı linki.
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
- Vize tablosu `scripts/build-vize-tablosu.js` `ROWS`; damgalar `scripts/stamps.json`; yasal sayfalar `scripts/build-legal.js`; CSS `assets/gz.css` (sürüm `CSS_V`, `scripts/site-parts.js`); affiliate `scripts/affiliates.json` (Airalo kodu DEPO1112, Klook).
- Tasarım: "Rota" sistemi, `design/rota-DESIGN.md`.
- Sosyal API (Composio): `scripts/lib-social.js`. FB yorumda `page_id` + yorum ID'sinin sadece son kısmı.
- SEO raporu `seo-reports/latest.md`. Lighthouse'ta `--blocked-url-patterns="*kaspersky-labs.com*"` (yoksa skor yanlış).
- Yayın: `scripts/reels-queue.json` + `reels-schedule.yml` (bekleyip tam saatinde yayınlar, 00:00-09:00 TR sessiz). Eski beklemelerin "cancelled" görünmesi normal, hata değil.
- Bulut rutini yazıyı `scripts/pending/` altına koyar, `apply-pending.yml` yayınlar.
- YouTube API: `scripts/yt-lib.mjs`, günlük 10.000 birim, 07:00 UTC sıfırlanır. Dile özel ses ve kapak sadece Studio'dan: `scripts/yt-studio/README.md`.

## Video hatları
- **Reel (v9, Remotion):** `scripts/reels-v9/`: `specs.json` (say, must), `CB_TAKES=6 python -u tts.py <n> --force`, `bash render_all.sh <n>`, `python enqueue.py n:UTC`. Kare, altyazı, ses kontrolü yap, kopya masaüstü `Gezicorn-Yeni-Reeller`. **21 Ara kuralı:** yeni varsayılan tema Guide.jsx; geçişler yönetmen işi olmalı (tek amaçlı kamera hareketi, kademeli giriş, sese oturan kesme), altyazı `say` metninden ve kelime aralıklı, Chatterbox take'lerinde tekrar eden hece/kelime varsa reddet. Mevcut 125-128 olduğu gibi kalır. **23 Ara kuralı (129 şikayeti):** fon müziği (bed) yok, her sahnede whoosh/pop yok (sadece ses + açılış hit); altyazı satır içi metin, kelimeler gerçek boşlukla (flex gap kullanma); sahne girişleri yumuşak fade/slide (Easing.out cubic), sekme/dönme/yandan kayma yok; ışık sızması sadece `r.leak:true` ile.
- **Kesit:** `scripts/yt-clips/clips.py prep|pick|render`, kanca ve sınırlar elle kontrol.
- **Çok dilli paket:** `yt-ml-prep.mjs`, çeviri `yt-ml/agy_tr.py <klasör> <diller>` (kaynak yt-dlp `tr-orig` json3), kontrol `yt-ml/chk.py`, altyazı TAM çeviriden `yt-captions.mjs`, `yt-localize.mjs`, kapak `yt-thumbs/thumb_s1.py`.
- **Dublaj:** `yt-dub2.py ... --plan` (metni oku, düzelt), sonra `--reuse`, kontrol `yt-dub-qa.py cb en`, Studio `audio.mjs`. Planda rakam ve kısaltmayı (2200, 300 dollar, PNR) yazıyla yaz: Chatterbox yanlış okuyor, varsayılan `small` kontrol yakalamıyor, whisper medium ile bak.
- **RAM 7,8 GB:** Chatterbox, Studio Chrome, Remotion, whisper medium aynı anda çalışmaz. Görev durdurunca `cb_worker.py` python süreçleri açık kalabilir, kontrol edip kapat.
- Windows: `PYTHONIOENCODING=utf-8`, `C:/...` yolları. İnternet sık kopuyor: `timeout` + tekrar. SSD arşivi `D:\Gezicorn`.

## Token tasarrufu
- Uzun okuma/çeviri/özet agy'ye (`agy -p`) veya Gemini'ye. Çıktıyı kontrol et.
- Log'da sadece `tail`, klasörde sayı al (tts_cache gibi klasörleri listeleme). Bu dosyayı ve GECMIS.md'yi tam okuma.
- Uzun işleri arka planda başlat, arada yoklama yapma. Konu bitince yeni sohbet öner.

## KAPANIŞ NOTU (22 Ara, PC kapandı) "devam" deyince ÖNCE bunlar
1. **Bitti:** canlı iZqBd4ykGkU (araba fiyatları) TR kapak+başlık+18 bölüm+16 etiket+EN çeviri+liste+link yorumu; kaynak `D:\Gezicorn\05-Kapaklar\iZqBd4ykGkU`. EN kapak yüklendi (23 Ara).
2. **Short planı** `scripts/yt-shorts-plan.json` (günde 1, 14:00Z): 5 yüklü (131,QSa-3,122,aghN-6,QSa-1). Kalan 9: `node scripts/yt-upload-short.mjs <prefix> <iso>` (kota ~1600/adet, günde 5), sonra reels-queue.json commit. FB kesitleri günde 2 (07:00Z, 17:00Z) kuyrukta.
3. **Reel zinciri yarıda kesildi** (133 TTS sürüyordu): 133-136 TTS+render+gqa, 129, 128b/130. `scripts/reels-v9/` logları bak, TTS'i --force OLMADAN yeniden başlat (önbellek), bağımsız zincirle. Bitince take/gqa kontrol, commit, limitlere göre kuyruğa (11:45Z boşluğu).
4. CLAUDE.md 12 KB üstü: eski günlükleri GECMIS.md'ye taşı.

## ŞİMDİ DEVAM (20 Ara, PC kapandı) önce bunlar
1. **Bitti (20 Ara):** canlı F3dNdMORf18 başlık 'Kamboçya'da Ayda 1000$ Yeter mi? Sabah 8 Canlı Yayın', 14 bölüm (0-50 dk metinden, sonrası 'Sorular ve sohbet'), 16 etiket, EN çeviri, TR+EN kapak (Studio media.mjs), sosyal yorum, KAMBOÇYA CANLI listesi. Gemini --video yayın sonrası 400 verdi, agy zaman aşımı.
2. **Rehber reeller 126-128** (Kamboçya/Tayland/Vietnam "gitmeden önce 7 şey", kullanıcı örnek reellerine göre): specs + `src/Guide.jsx` hazır, render denenmedi. TTS yarıda durdu: `CB_TAKES=6 python -u tts.py 125 126 127 128` (--force OLMADAN, önbellek kullanılsın). Sonra render, 2 tur kontrol, masaüstü. 125 Chatterbox sesiyle yeniden render; eski post silinmez, yeni sürüm ayrı yeni paylaşım olarak kuyruğa girer (kullanıcı 21 Ara). Bağımsız zincir `scripts/reels-v9/kalan.sh` çalışıyor (21 Ara), 126 bitti.
3. **Bitti (21 Ara):** canlı b3u-wHsWTpw (15 Bin TL ile yaşanır mı) TR+EN kapak/başlık/açıklama, 17 bölüm, 16 etiket, link yorumu, KAMBOÇYA CANLI listesi; kaynak `D:\Gezicorn\05-Kapaklar\b3u-wHsWTpw`. Short BfqdoARYnKg (clip-7_MNfJlfdyc-9) yüklendi; kalan yüklenmemiş kesitler 7_MNfJlfdyc-7,-8, aghN1bSRrMA-6..9 (kullanıcı isteyince).
4. Yorum sabitleme hatırlatması YOK (kullanıcı 21 Ara: az yorum geliyor, özel durum olmadıkça gerek yok).

## DEVAM NOTU (15 Aralık 2026) "devam" deyince buradan
1. **Bitti (15 Ara):** cm4zcvLTY_Y İngilizce dublaj yayında (YouTube'un otomatik en-US dublajı da kalacak, kullanıcı kararı); canlı yayın `WYn4iCh_c1o` tamam (bölüm damgası gereksiz). Biten dosyalar SSD'ye taşındı: `D:\Gezicorn\04-Dublaj-Arsiv` (cm4zcvLTY_Y, masaüstü dublaj klasörleri), `02-Reels-Arsiv\v9` (reel 101-120).
2. **Yayın saati (14 Ara doğrulandı):** reel 120 14:49'da çıktı (plan 14:45). Sabahki FB kesiti Facebook'un geçici hatası yüzünden 09:00 yerine 11:48'de çıktı; `publish-reels.js` artık FB geçici hatasını 4 kez dener, olmazsa sadece FB ayağını `<id>-fb` olarak kuyruğa geri koyar (IG'ye çift gönderim olmaz), iş akışı hatada ölmez. 15 Ara'da bir kez daha bak.
3. Reeller 121-124 takvimde (15-18 Ara 14:45 TR). **18 Ara:** reel 125 Tayland 450 baht (edge-tts sesi kullanıcıya yapay geldi, 20 Ara Chatterbox ile yeniden seslendirildi; edge-tts reelde kullanılmaz) 18 Ara 21:30 TR IG+FB; yazı `tayland-giris-ucreti-450-baht` yayında (ücret onaylı, henüz alınmıyor; Resmi Gazete yayımlanınca güncelle). 19 Ara sonrası IG için reel yok. PP dublaj medium kontrolü RAM yetmediği için düştü, boş RAM'de tekrar.  **18 Ara:** NQZUBw_kILU (Kamboçya zorluklar) TR+EN AI kapak (agy sahne + gerçek bayrak, kaynak `D:\Gezicorn\05-Kapaklar\NQZUBw_kILU`), başlık/açıklama/bölümler/16 etiket, EN çeviri yapıldı. Canlı yayın K7pl1gJOfPY: AI kapak (`D:\Gezicorn\05-Kapaklar\K7pl1gJOfPY`), açıklama+bölümler, 15 etiket, KAMBOÇYA CANLI listesine eklendi. **20 Ara:** canlı Gn8AdoLyfao: başlık 'Kamboçya'da Elektrik Faturası, Kira ve Ev Fiyatları', 13 bölüm (siyasi kısımlar atlandı), 16 etiket, listeye eklendi; kapak Higgsfield nano_banana_3 (agy bölge 403 verdi, 0,75 kredi), kaynak `D:\Gezicorn\05-Kapaklar\Gn8AdoLyfao`. yt-dlp 429 veriyor, altyazı API'den.
4. Sonra sırayla: PP (xPEahGagzjw) EN dublaj SÜRÜYOR (15 Ara): metin kaynakla düzeltildi (`tr_en.json`, eskisi `tr_en.v1.json`), plan onaylı `cb/plan_en.json`; `scratchpad/ml/xPEahGagzjw` içinde `python -u ../../../scripts/yt-dub2.py audio.m4a segs.json tr_en.json en cb --engine cb --voice "C:/Users/Lenovo/Projeler/_tts/ref-gezicorn.wav" --speed-ratio 0.9 --no-expand --reuse cb/plan_en.json` kaldığı yerden sürer; bitince 2 tur kontrol (medium), Studio'da yayındaki eski EN sesin yerine; QSa3ycHbmBw 4 kesit BİTTİ (19 Ara, medium altyazı + 2 tur kontrol), Masaüstü `Gezicorn-Yeni-Reeller\QSa3ycHbmBw` + YUKLEME-NOTU.txt, kullanıcı 'yükle' deyince; MfN7hpiv0gk kesitleri (`D:\Gezicorn\01-Kaynak-Videolar`, önce whisper medium); WSNdPu9Yuac dublajları; pc0jL4EdZZg yeniden indirme. Ayrıntı GECMIS.md.
5. 15-16 Ara: 7_MNfJlfdyc kapak etkisi (günlük 11 Ara'ya kadar 75, 44, 37, 25). 2027 asgari ücret ve pasaport harcı reelleri resmi rakamı bekliyor. Ocak başı "2026" başlıkları 2027 olacak.
6. **SEO (16 Ara):** GSC tıklama düşüşte (Eki 30, Kas 20). İlk sayfada 0 tıklama alan 9 yazının başlığı/açıklaması CTR için yenilendi (`scratchpad/seo-ctr-1612.json`); 2-3 hafta sonra GSC CTR karşılaştır. Büyük sorgular (schengen ülkeleri, dubai vize, e-pasaport, çin vizesi) 56-83. sıradaydı, hedef ilk 20. **16 Ara (7ce13fe0):** Çin (1500 kelime, 18 Ara ücret tablosu, Maslak adresi), Schengen (1220, 29 ülke tablosu), Dubai (880) baştan yazıldı (kaynak `scratchpad/p-*.md`, `build-pillar.py`); pasaportumu-kaybettim-turkiye ana kayıp yazısına birleşti + 301; BAE Altın Vize'deki "90 gün vizesiz" hatası düzeltildi. **17 Ara:** 5 güçlü sayfadan pillarlara iç link (bf8ba5f1), 5 YouTube açıklamasına pillar linki (`scripts/yt-pillar-links.local.mjs`, Kamboçya/Çin alışveriş videoları hariç). Story tekrarı düzeldi (4ddf0651: evergreen 21 gün hafıza, Tayland çıkarıldı, altta düz yazı gezicorn.com). **18 Ara:** 6 ay kuralı yazısı genişletildi + Schengen 3 ay düzeltmesi (c5942ed3). E-pasaport pillar birincil kaynak (NVİ PDF 404, PRADO 403) açılmadığı için bekliyor. SFX/animasyon için earshot, sfxwright, lemo-wake, animation-styles; ElevenLabs yok, Higgsfield çok az. AI görünürlük testi kota (429) yüzünden ölçülemiyordu, script artık yedek model dener ve "ölçülemedi" yazar; Gemini kotası (free tier) dolu.

- **Referans stil kartları (22 Ara):** keşfet 17 reel analizi `D:\Gezicorn\referanslar\kesfet-2612\RAPOR.md` (4 stil kartı: Hukuk/Sistem Açığı, Fırsat Avcısı, Gamified, Adım Adım). Yeni reel şablonları buna göre; araç `~/.claude/tools/ref-analyze.mjs`.

**Higgsfield görselleri (22 Ara):** kaynak `D:\Gezicorn\higgsfield\`, kesilmişleri `scripts/reels-v9/public/img/hf/{ikon,kanca,gecis}`. Guide: kanca sahnesinde `"photo":"k1..k4"` (k1 bavul, k2 pist, k3 otel zili, k4 kum saati) fotoğraf kartı; sahne aralarında ışık sızması (`r.leak:false` kapatır); 3D ikon yalnız reelin TÜM item ikonları `HF` haritasındaysa (karışık stil yok). Kullanıcı prompt'ları tek tek girmeli, toplu girince model ızgara/kolaj üretiyor.
