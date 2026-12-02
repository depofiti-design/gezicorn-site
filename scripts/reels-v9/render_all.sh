#!/bin/bash
# v9: tüm reelleri 720x1280 render eder, kapak karesi alır. Kullanım: bash render_all.sh [n ...]
export PATH="/c/Program Files/nodejs:$PATH"
cd "$(dirname "$0")"
WEB=../../img/social/reels-web
mkdir -p out "$WEB/covers"
IDS=${@:-$(python -c "import json;print(' '.join(str(r['n']) for r in json.load(open('specs.json',encoding='utf8'))['reels']))")}
for n in $IDS; do
  slug=$(python -c "import json;print([r['slug'] for r in json.load(open('specs.json',encoding='utf8'))['reels'] if r['n']==$n][0])")
  name="reel-v9-$n-$slug"
  echo "{\"n\":$n}" > out/p$n.json
  npx remotion render src/index.jsx Reel "out/$name.mp4" --props=out/p$n.json --scale=0.75 --concurrency=4 --crf=20 --log=error && \
  npx remotion still src/index.jsx Reel "out/$name-cover.png" --props=out/p$n.json --frame=26 --log=error && \
  ffmpeg -v error -y -i "out/$name.mp4" -vf scale=720:1280:flags=lanczos -c:v libx264 -crf 21 -preset medium -pix_fmt yuv420p -c:a aac -b:a 160k -af loudnorm=I=-14:TP=-1.5 -movflags +faststart "$WEB/$name.mp4"
  ffmpeg -v error -y -i "out/$name-cover.png" -vf scale=1080:1920 -q:v 3 "$WEB/covers/$slug-cover.jpg"
  echo "ok $n $(du -h "$WEB/$name.mp4" | cut -f1)"
done
