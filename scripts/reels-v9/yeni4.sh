cd "$(dirname "$0")"
until grep -q BITTI render-133.log 2>/dev/null; do sleep 60; done
CB_TAKES=6 PYTHONIOENCODING=utf-8 python -u tts.py 129 --force > tts-129b.log 2>&1
bash render_all.sh 129 > render-129b.log 2>&1
cp out/reel-v9-129-*.mp4 "/c/Users/Lenovo/Desktop/Gezicorn-Yeni-Reeller/"
echo BITTI >> render-129b.log
