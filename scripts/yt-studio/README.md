# YouTube Studio otomasyonu (CDP)

Studio'daki ses kanalı ve dile özel kapak API'de yok, bu adımlar gerçek Chrome üzerinden yapılır.

1. Chrome'u ayrı profil + CDP ile aç (Chrome 136+ varsayılan profilde CDP'yi engeller):
   `chrome.exe --remote-debugging-port=9333 --user-data-dir=C:\Users\Lenovo\AppData\Local\gezicorn-studio-profile https://studio.youtube.com/`
   (profil balbenimyerim@gmail.com ile girişli; Google arada şifre isteyebilir, kullanıcı girer)
2. `npm i playwright-core` (bu klasörde ya da scratchpad'de), sonra `node run.mjs <adım.mjs>`; her adım ekran görüntüsü `shot.png` bırakır.

Adımlar (ENV ile):
- `VID=<id> node run.mjs nav.mjs`: videonun Diller sayfası
- `node run.mjs rows.mjs`: dil satırları (Ses | Altyazı | Başlık | Kapak)
- `LANG_TR=Çince FILE=C:/.../zh.m4a node run.mjs audio.mjs`: ses ekle (Ekle > Dosya Seçin > Yayınla > Güncelle). setFiles zaman aşımı verir ama dosya eklenir; tabloda "İşleniyor" görünmeli.
- `DIR=C:/.../ LANG_TR=İngilizce THUMB=kapak-en.jpg node run.mjs media.mjs`: dile özel kapak (ses için audio.mjs kullan, media.mjs ses yüklemesi sessizce başarısız oluyor)
- `LANG_TR=Rusça AUDIO=x.m4a node run.mjs replace.mjs`: mevcut sesi sil + yenisini yükle
- `node dlg.mjs`: takılı JS diyaloğunu kapat. CDP bağlanmıyorsa profildeki Chrome'u kapatıp yeniden aç.

Dikkat: video ses dili (defaultAudioLanguage) Türkçe değilse o dil satırı kilitli ("Uygun değil") görünür, önce API ile `tr` yap (`yt-fix-audiolang.mjs`).
