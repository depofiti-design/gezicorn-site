cd "$(dirname "$0")"
until grep -q BITTI render-129b.log 2>/dev/null; do sleep 60; done
bash render_all.sh 128 130 > render-128b.log 2>&1
cp out/reel-v9-128-*.mp4 out/reel-v9-130-*.mp4 "/c/Users/Lenovo/Desktop/Gezicorn-Yeni-Reeller/"
cd ../.. && git pull -q --rebase --autostash && git add img/social/reels-web/reel-v9-128-*.mp4 img/social/reels-web/covers/vietnam-gitmeden-once-7-sey-cover.jpg && git commit -q -m "reel 128: altyazı kelime aralığı düzeltildi (yeniden render)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" && git push -q >> scripts/reels-v9/render-128b.log 2>&1
echo BITTI >> scripts/reels-v9/render-128b.log
