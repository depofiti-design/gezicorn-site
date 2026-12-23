cd "$(dirname "$0")"
PYTHONIOENCODING=utf-8 python -u tts.py 133 134 135 136 --engine gemini > tts-z7.log 2>&1 || { echo "HATA: TTS" > qa-z7.log; echo BITTI >> qa-z7.log; exit 1; }
bash render_all.sh 133 134 135 136 > render-z7.log 2>&1
bash gqa.sh 133 134 135 136 > qa-z7.log 2>&1
echo BITTI >> qa-z7.log
