cd "$(dirname "$0")"
until grep -q BITTI render-1222.log 2>/dev/null; do sleep 30; done
CB_TAKES=6 PYTHONIOENCODING=utf-8 python -u tts.py 131 132 --force > tts-131.log 2>&1
PYTHONIOENCODING=utf-8 python -u qa.py 131 132 > qa-131.log 2>&1
bash render_all.sh 131 132 > render-131.log 2>&1
cp out/reel-v9-131-*.mp4 out/reel-v9-132-*.mp4 "/c/Users/Lenovo/Desktop/Gezicorn-Yeni-Reeller/"
echo BITTI >> render-131.log
