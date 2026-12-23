cd "$(dirname "$0")"
until grep -q BITTI render-131.log 2>/dev/null; do sleep 30; done
CB_TAKES=6 PYTHONIOENCODING=utf-8 python -u tts.py 133 134 135 136 > tts-133.log 2>&1
PYTHONIOENCODING=utf-8 python -u qa.py 133 134 135 136 > qa-133.log 2>&1
bash render_all.sh 133 134 135 136 > render-133.log 2>&1
bash gqa.sh 133 134 135 136 > gqa-133.log 2>&1
cp out/reel-v9-13[3-6]-*.mp4 "/c/Users/Lenovo/Desktop/Gezicorn-Yeni-Reeller/"
echo BITTI >> render-133.log
