#!/bin/bash
# 22 Ara: reel 129 (havalimanı 7 hata) + 130 (uçak bileti 7 tuzak). TTS > ses QA > render > masaüstü.
cd "$(dirname "$0")"
CB_TAKES=6 PYTHONIOENCODING=utf-8 python -u tts.py 129 130 --force > tts-1222.log 2>&1
PYTHONIOENCODING=utf-8 python -u qa.py 129 130 > qa-1222.log 2>&1
bash render_all.sh 129 130 > render-1222.log 2>&1
D="/c/Users/Lenovo/Desktop/Gezicorn-Yeni-Reeller"; mkdir -p "$D"; cp out/reel-v9-129-*.mp4 out/reel-v9-130-*.mp4 "$D/" 2>/dev/null
echo BITTI >> render-1222.log
