# Cloudflare tetikleyici kurulumu (bir kez, ~10 dk)

Amaç: GitHub'ın kendi zamanlayıcısı saatlerce atlayınca reels geç çıkıyordu. Bu Worker 15 dakikada bir kuyruğa bakar, yayın zamanı gelen öğe varsa GitHub'daki "Zamanlanmış reels" işini hemen başlatır. Ücretsiz plan yeter, kart istemez, sıfırlanmaz.

**Token'ı hiçbir yere (sohbete, dosyaya) yapıştırma, sadece 3. adımda Cloudflare'deki kutuya.**

## 1. GitHub token'ı oluştur
1. https://github.com/settings/personal-access-tokens/new adresini aç.
2. **Token name:** `gezicorn-cron`. **Expiration:** 1 year (ya da "No expiration").
3. **Repository access:** "Only select repositories" seç, listeden `depofiti-design/gezicorn-site` seç.
4. **Permissions** bölümünde "Repository permissions" altında **Actions** satırını bul, **Read and write** yap. Başka hiçbir şeye dokunma (Metadata kendiliğinden Read-only olur).
5. En altta **Generate token**. Çıkan `github_pat_...` ile başlayan yazıyı kopyala (sayfayı kapatma).

## 2. Cloudflare'de Worker oluştur
1. https://dash.cloudflare.com/sign-up adresinden e-postayla ücretsiz hesap aç (varsa giriş yap).
2. Soldaki menüden **Compute (Workers)** > **Workers & Pages** > **Create** > **Create Worker** ("Hello World" şablonu).
3. İsim olarak `gezicorn-cron` yaz, **Deploy** de.
4. **Edit code** düğmesine bas. Soldaki `worker.js` içindeki her şeyi sil, bu klasördeki `worker.js` dosyasının tamamını yapıştır, sağ üstte **Deploy**.

## 3. Token'ı gizli değişken olarak ekle
1. Worker sayfasında **Settings** > **Variables and Secrets** > **Add**.
2. **Type:** Secret, **Variable name:** `GH_TOKEN`, **Value:** 1. adımda kopyaladığın token. **Deploy**.

## 4. Zamanlayıcıyı ekle
1. **Settings** > **Trigger Events** (ya da "Triggers") > **Add** > **Cron Triggers**.
2. "Every 15 minutes" seç ya da ifade olarak `*/15 * * * *` yaz, **Add**.

## 5. Kontrol
- Worker'ın adresini aç (ör. `https://gezicorn-cron.<hesap-adın>.workers.dev`). "Token tanımlı: evet" ve sıradaki öğeyi görmelisin.
- Claude'a "cloudflare kuruldu" de, GitHub tarafında tetiklenen işleri kontrol eder.

GitHub'daki eski saatlik zamanlayıcı yedek olarak açık kalır. Worker'ı durdurmak için Cron Trigger'ı silmen yeter.
