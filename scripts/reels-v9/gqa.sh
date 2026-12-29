# Gemini ile render kalite kontrolü (Claude videoyu açmaz). Kullanım: bash gqa.sh <n> [n...]
cd "$(dirname "$0")"; mkdir -p gqa
P='Bu dikey Türkçe reel videosunu bir yönetmen ve editör gibi kalite kontrol et. SADECE JSON döndür: {"puan_10":0,"sorunlar":[{"sn":0,"tur":"yazim|altyazi_ses_uyumsuz|ust_uste_binme|kirpik_yazi|ses_tekrar|ses_kesik|telaffuz|okunurluk|gecis_amator|bos_an","aciklama":"kisa"}],"en_onemli_3_duzeltme":["..."]}. Kontrol et: ekrandaki Türkçe yazım, altyazının sesle birebir uyumu, tekrar eden hece/kelime veya kekeleme, yanlış okunan sayı/kısaltma, kırpılan veya üst üste binen yazı, geçişlerin profesyonelliği, ilk 3 saniyenin çekiciliği. Sorun yoksa sorunlar boş liste.'
for n in "$@"; do
  f=$(ls out/reel-v10-$n.mp4 out/reel-v9-$n-*.mp4 2>/dev/null | head -1); [ -z "$f" ] && { echo "$n: video yok"; continue; }
  timeout 300 node C:/Users/Lenovo/.claude/tools/gemini-ask.mjs "$P" --local "$f" --json --no-lite > gqa/$n.json 2> gqa/$n.err
  PYTHONIOENCODING=utf-8 python -c "import json,sys;d=json.load(open('gqa/$n.json',encoding='utf8'));print('$n', d.get('puan_10'), len(d.get('sorunlar',[])),'sorun |', ' / '.join(d.get('en_onemli_3_duzeltme',[]))[:300])" 2>/dev/null || echo "$n: gemini hata $(tail -c 200 gqa/$n.err)"
done
