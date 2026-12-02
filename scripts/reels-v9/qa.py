"""v9 ses QA: whisper ile seslendirmeyi dinler, senaryo ile kelime benzerliği verir.
Kullanım: python qa.py 101 102 ...   (boşsa hepsi)"""
import difflib, json, os, re, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
AUD = os.path.join(HERE, 'public', 'audio')


NUMW = set('bir iki üç dört beş altı yedi sekiz dokuz on yirmi otuz kırk elli altmış yetmiş seksen doksan yüz bin milyon virgül yüzde'.split())


def norm(s):
    s = s.lower().replace('i̇', 'i')
    w = re.sub(r'[^\wçğıöşü ]+', ' ', s).split()
    return [x for x in w if x not in NUMW and not re.match(r'^\d', x)]


def main():
    args = sys.argv[1:]
    from faster_whisper import WhisperModel
    m = WhisperModel(os.environ.get('WM','small'), device='cpu', compute_type='int8')
    specs = json.load(open(os.path.join(HERE, 'specs.json'), encoding='utf8'))['reels']
    for r in specs:
        if args and str(r['n']) not in args:
            continue
        mp3 = os.path.join(AUD, f"{r['n']}.mp3")
        if not os.path.exists(mp3):
            print(r['n'], 'ses yok'); continue
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp3, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], capture_output=True).stdout
        a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
        segs, _ = m.transcribe(a, language='tr', vad_filter=False)
        heard = ' '.join(s.text for s in segs)
        want = ' '.join(s['say'] for s in r['scenes'])
        ratio = difflib.SequenceMatcher(None, norm(want), norm(heard)).ratio()
        print(f"{r['n']} benzerlik {ratio:.2f} {'OK' if ratio >= 0.85 else 'KONTROL'}")
        if ratio < 0.93:
            print('  duyulan:', heard.strip())


if __name__ == '__main__':
    main()
