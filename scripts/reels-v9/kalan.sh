#!/bin/bash
# 126 örneğinden sonra: 125 klon sesle yeniden, 125 127 128 render, masaüstüne kopya. Claude oturumundan bağımsız çalışır.
cd "$(dirname "$0")"
CB_TAKES=6 PYTHONIOENCODING=utf-8 python -u tts.py 125 --force > tts125.log 2>&1
bash render_all.sh 125 127 128 > render_kalan.log 2>&1
D="/c/Users/Lenovo/Desktop/Gezicorn-Yeni-Reeller"; mkdir -p "$D"
for n in 125 126 127 128; do cp out/reel-v9-$n-*.mp4 "$D/" 2>/dev/null; done
echo BITTI >> render_kalan.log
