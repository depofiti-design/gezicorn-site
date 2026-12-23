cd "$(dirname "$0")"
ok=0
for t in 1 2 3; do
  CB_TAKES=6 PYTHONIOENCODING=utf-8 python -u tts.py 133 134 135 136 >> tts-z6.log 2>&1 && { ok=1; break; }
  echo "TTS deneme $t basarisiz" >> tts-z6.log; sleep 60
done
[ $ok = 1 ] || { echo "HATA: TTS 3 denemede bitmedi" > qa-z6.log; echo BITTI >> qa-z6.log; exit 1; }
bash render_all.sh 133 134 135 136 > render-z6.log 2>&1
bash gqa.sh 133 134 135 136 > qa-z6.log 2>&1
echo BITTI >> qa-z6.log
