#!/bin/bash
# v10: 11:05 TR'yi bekler, her reel için TTS + render (tek tek). Log: z10.log
export PATH="/c/Program Files/nodejs:$PATH"; export PYTHONIOENCODING=utf-8
cd "$(dirname "$0")"
while [ "$(date +%H%M)" -lt 1105 ]; do sleep 120; done
for n in 212 213 214 215 216 217 218 219 220 221 222 224; do
  if [ ! -f public/audio/$n.mp3 ]; then
    timeout 600 python -u tts.py $n >> z10.log 2>&1; rc=$?
    [ $rc -eq 3 ] && { echo "KOTA $n" >> z10.log; break; }
    [ $rc -ne 0 ] && { echo "TTSHATA $n rc=$rc" >> z10.log; continue; }
  fi
  [ -f out/reel-v10-$n.mp4 ] && continue
  echo "{\"n\":$n}" > out/p$n.json
  npx remotion render src/index.jsx Reel out/reel-v10-$n.mp4 --props=out/p$n.json --concurrency=3 --crf=18 --log=error >> z10.log 2>&1 && echo "RENDER_OK $n" >> z10.log || echo "RENDERHATA $n" >> z10.log
done
echo BITTI >> z10.log
