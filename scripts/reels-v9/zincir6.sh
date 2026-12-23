cd "$(dirname "$0")"
# 23 Ara: 133-136 ilk kez (129/130 mevcut haliyle kalir, kullanici karari).
CB_TAKES=6 PYTHONIOENCODING=utf-8 python -u tts.py 133 134 135 136 >> tts-z6.log 2>&1
bash render_all.sh 133 134 135 136 > render-z6.log 2>&1
bash gqa.sh 133 134 135 136 > qa-z6.log 2>&1
echo BITTI >> qa-z6.log
