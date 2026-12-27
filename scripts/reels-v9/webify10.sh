#!/bin/bash
# v10: out/reel-v10-<n>.mp4 (1080p render) -> img/social/reels-web web kopyası + kapak + masaüstü kopya. Kullanım: bash webify10.sh n [n...]  (KAPAK_T=1.6 kapak saniyesi)
cd "$(dirname "$0")"
WEB=../../img/social/reels-web; DESK="/c/Users/Lenovo/Desktop/Gezicorn-Yeni-Reeller/v10b"
mkdir -p "$WEB/covers" "$DESK"
for n in "$@"; do
  slug=$(python -c "import json;print([r['slug'] for r in json.load(open('specs.json',encoding='utf8'))['reels'] if r['n']==$n][0])")
  name="reel-v9-$n-$slug"; src="out/reel-v10-$n.mp4"
  [ -f "$src" ] || { echo "yok $src"; continue; }
  ffmpeg -v error -y -i "$src" -vf scale=720:1280:flags=lanczos -c:v libx264 -crf 21 -preset medium -pix_fmt yuv420p -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -movflags +faststart "$WEB/$name.mp4"
  ffmpeg -v error -y -ss ${KAPAK_T:-1.6} -i "$src" -frames:v 1 -q:v 3 "$WEB/covers/$slug-cover.jpg"
  cp "$src" "$DESK/$n-$slug.mp4"
  echo "ok $n $(du -h "$WEB/$name.mp4" | cut -f1)"
done
