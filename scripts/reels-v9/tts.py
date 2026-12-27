"""v9/v10 reels seslendirme. Varsayılan motor Gemini TTS, Algenib/Fenrir dönüşümlü (23 Ara 2026 kullanıcı kararı). Yedek: --engine cb (Chatterbox).
ElevenLabs sadece --engine eleven ile ve kullanıcı kredi onayıyla.
Kullanım: python tts.py [reel_n ...] [--engine cb|edge|eleven] [--prefix cb] [--force]
  Chatterbox: her sahne ayrı üretilir, sessizlik kırpılır, birleştirilir; kelime zamanları whisper ile çıkar.
  --prefix: çıktı adı <prefix><n>.mp3 (deneme için; render'da props {"n":101,"aud":"cb101"})
Çıktı: img/social/manual/reels/v8-src/audio/<n>.mp3 + <n>.json (sahne aralıkları + karakter zamanları)
"""
import base64, difflib, json, os, re, subprocess, sys, tempfile, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'public', 'audio')
VOICE = 'g8f0cja80b2A5Qs9FNMI'  # Türkçe erkek ses, v5-v7 reels ile aynı
MODEL = 'eleven_multilingual_v2'


def key():
    k = os.environ.get('ELEVENLABS_API_KEY')
    if k:
        return k.strip()
    with open(os.path.join(ROOT, 'scripts', 'elevenlabs-key.local.txt'), encoding='utf8') as f:
        return f.read().strip()


def tts(text):
    body = json.dumps({
        'text': text, 'model_id': MODEL,
        'voice_settings': {'stability': 0.38, 'similarity_boost': 0.8, 'style': 0.35, 'use_speaker_boost': True, 'speed': 1.07},
    }).encode()
    req = urllib.request.Request(
        f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128',
        data=body, headers={'xi-api-key': key(), 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=180) as r:
        return json.load(r)


CB_PY = r'C:\Users\Lenovo\Projeler\_tts\cb\Scripts\python.exe'
CB_WORKER = os.path.join(ROOT, 'scripts', 'tts', 'cb_worker.py')
CB_REF = os.environ.get('CB_REF', '')  # kullanıcının sesi (ref-gezicorn.wav) ASLA referans olmaz
CB_TEMPO = float(os.environ.get('CB_TEMPO', '1.05'))
GAP = 0.22
CB = {}
WM = {}


def spoken(text):
    """Sadece ses için: marka adını Chatterbox'a doğru okut (altyazı say metninden, değişmez)."""
    import re
    t = re.sub(r'(?i)gezicorn\s*(\.|nokta)\s*com', 'gezikorn nokta kom', text)
    return re.sub(r'(?i)gezicorn', 'gezikorn', t)


def cb_say(text, out):
    if 'p' not in CB:
        CB['p'] = subprocess.Popen([CB_PY, CB_WORKER], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cb_worker.log'), 'w', encoding='utf8'),
                                   text=True, encoding='utf8', env={**os.environ, 'PYTHONIOENCODING': 'utf-8'})
        while not CB['p'].stdout.readline().startswith('ready'):
            pass
    if not CB_REF or 'ref-gezicorn' in CB_REF: sys.exit('CB_REF yok ya da kullanıcının sesi: Chatterbox kapalı')
    CB['p'].stdin.write(json.dumps({'text': spoken(text), 'lang': 'tr', 'ref': CB_REF, 'out': out}, ensure_ascii=False) + '\n')
    CB['p'].stdin.flush()
    while not (ln := CB['p'].stdout.readline()).startswith('ok'):
        if not ln:
            raise RuntimeError('chatterbox işçisi kapandı')


def pcm(path):
    import numpy as np
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 's16le', '-ac', '1', '-ar', '44100', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


def trim(a, sr=44100, thr=0.012):
    import numpy as np
    idx = np.where(np.abs(a) > thr)[0]
    if not len(idx):
        return a
    return a[max(0, idx[0] - int(0.04 * sr)): idx[-1] + int(0.08 * sr)]


def norm_w(w):
    return re.sub(r'[^\wçğıöşü]', '', w.lower().replace('i̇', 'i'))


def word_times(a, text, sr=44100):
    """whisper kelime zamanlarını senaryo kelimelerine eşler; eşleşmeyenler araya doğrusal yayılır."""
    import numpy as np
    if 'm' not in WM:
        from faster_whisper import WhisperModel
        WM['m'] = WhisperModel(os.environ.get('WM', 'small'), device='cpu', compute_type='int8')
    a16 = a[::1][np.round(np.arange(0, len(a), sr / 16000)).astype(int).clip(0, len(a) - 1)]
    segs, _ = WM['m'].transcribe(a16, language='tr', word_timestamps=True, vad_filter=False, initial_prompt=text)
    hw = [w for s in segs for w in s.words]
    # 27 Ara (203): initial_prompt bazen ilk 18 sn'yi yutuyor; ilk kelime geç başlarsa istemsiz tekrar
    if not hw or hw[0].start > 2.0:
        segs, _ = WM['m'].transcribe(a16, language='tr', word_timestamps=True, vad_filter=True)
        hw2 = [w for s in segs for w in s.words]
        if hw2 and (not hw or hw2[0].start < hw[0].start):
            hw = hw2
    sw = text.split()
    tm = [None] * len(sw)
    sm = difflib.SequenceMatcher(None, [norm_w(w) for w in sw], [norm_w(w.word) for w in hw], autojunk=False)
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            h = hw[blk.b + k]; tm[blk.a + k] = [h.start, h.end]
    dur = len(a) / sr
    tm[0] = tm[0] or [0.0, None]
    tm[-1] = tm[-1] or [None, dur]
    # boşlukları doldur: bilinen komşular arasında karakter sayısına göre böl
    i = 0
    while i < len(sw):
        if tm[i] and tm[i][0] is not None and tm[i][1] is not None:
            i += 1; continue
        j = i
        while j < len(sw) and not (tm[j] and tm[j][0] is not None and tm[j][1] is not None):
            j += 1
        t0 = tm[i - 1][1] if i > 0 else (tm[i][0] or 0.0)
        t1 = tm[j][0] if j < len(sw) else dur
        if tm[i] and tm[i][0] is not None:
            t0 = tm[i][0]
        if j - 1 >= 0 and tm[j - 1] and tm[j - 1][1] is not None:
            t1 = tm[j - 1][1]
        tot = sum(len(w) for w in sw[i:j]) or 1
        c = t0
        for k in range(i, j):
            d = (t1 - t0) * len(sw[k]) / tot
            tm[k] = [c, c + d]; c += d
        i = j
    return sw, tm


CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'audio-cache')
TAKES = int(os.environ.get('CB_TAKES', '4'))
PASS = float(os.environ.get('CB_PASS', '0.95'))
# İlk turda tek deneme (22 Ara ölçümü: ilk deneme %69 geçiyor), geçemeyene sonraki turlarda 2'şer
FIRST = int(os.environ.get('CB_FIRST', '1'))
NUMW = set('bir iki üç dört beş altı yedi sekiz dokuz on yirmi otuz kırk elli altmış yetmiş seksen doksan yüz bin milyon yüzde'.split())


def write_wav(path, a, sr):
    import wave
    import numpy as np
    with wave.open(path, 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(sr)
        f.writeframes((a * 32767).clip(-32768, 32767).astype(np.int16).tobytes())


def hear(a, text, sr=44100):
    """Senaryoyu bilmeyen whisper medium ile dinler: (benzerlik 0-1, duyulan). Sayılar ve boşluk farkı sayılmaz."""
    import numpy as np
    if 'q' not in WM:
        from faster_whisper import WhisperModel
        WM['q'] = WhisperModel('medium', device='cpu', compute_type='int8')
    a16 = a[np.round(np.arange(0, len(a), sr / 16000)).astype(int).clip(0, len(a) - 1)]
    heard = ' '.join(x.text for x in WM['q'].transcribe(a16, language='tr', vad_filter=False)[0]).strip()
    key = lambda t: ''.join(w for w in (norm_w(x) for x in t.replace('avro', 'euro').replace('Avro', 'euro').split()) if w and w not in NUMW and not w[0].isdigit())
    return difflib.SequenceMatcher(None, key(text), key(heard), autojunk=False).ratio(), heard


def takes(text):
    import glob, hashlib
    os.makedirs(CACHE, exist_ok=True)
    h = os.path.join(CACHE, hashlib.md5(spoken(text).encode()).hexdigest()[:12])
    return h, sorted(glob.glob(h + '-*.wav'))


def new_take(text, td, sr):
    h, files = takes(text)
    w = os.path.join(td, 'x.wav'); cb_say(text, w)
    t = os.path.join(td, 'xt.wav'); write_wav(t, trim(pcm(w), sr), sr)
    a = pcm_filter(t, f'atempo={CB_TEMPO}') if CB_TEMPO != 1.0 else pcm(t)
    write_wav(f'{h}-{len(files)}.wav', a, sr)


def score(path, text, sr, must=()):
    """Denemenin puanı; dinleme sonucu .txt olarak saklanır, ikinci kez dinlenmez."""
    js = path[:-4] + '.txt'
    if os.path.exists(js):
        sc, heard = json.load(open(js, encoding='utf8'))
    else:
        sc, heard = hear(pcm(path), text, sr)
        json.dump([sc, heard], open(js, 'w', encoding='utf8'), ensure_ascii=False)
    low = heard.replace('İ', 'i').replace('I', 'ı').lower()
    miss = [m for m in must if m not in low]
    return sc - 0.2 * len(miss), heard, miss


def cb_close():
    if 'p' in CB:
        p = CB.pop('p'); p.stdin.close(); p.wait(60)


def prepare(reels, sr=44100):
    """Ses modeli ve dinleme modeli aynı anda belleğe sığmıyor (7,8 GB RAM): önce tüm sahneler üretilir, model kapanır,
    sonra dinlenir. Geçemeyen sahneler için TAKES dolana kadar yeni tur açılır. Yarıda kalırsa kaldığı yerden sürer."""
    import gc
    sc = [s for r in reels for s in r['scenes']]
    step = 2
    with tempfile.TemporaryDirectory() as td:
        while True:
            for s in sc:
                for f in takes(s['say'])[1]:
                    if not os.path.exists(f[:-4] + '.txt'):
                        v, heard, miss = score(f, s['say'], sr, s.get('must', ()))
                        print(f'    {os.path.basename(f)} {v:.2f} {heard}' + (f'  EKSİK: {miss}' if miss else ''), flush=True)
            todo = []
            for s in sc:
                fs = takes(s['say'])[1]
                if len(fs) < TAKES and not any(score(f, s['say'], sr, s.get('must', ()))[0] >= PASS for f in fs):
                    todo.append((s, min(step if fs else FIRST, TAKES - len(fs))))
            if not todo:
                return
            WM.clear(); gc.collect()
            print(f'  tur: {len(todo)} sahne üretilecek', flush=True)
            for s, k in todo:
                for _ in range(k):
                    new_take(s['say'], td, sr)
                print('    üretildi:', s['say'][:50], flush=True)
            cb_close()


def best_take(text, td, sr, must=()):
    """Hazır denemelerden en net okunanı (must: mutlaka doğru duyulması gereken kelimeler)."""
    v, f = max((score(f, text, sr, must)[0], f) for f in takes(text)[1])
    print(f'    seçilen {os.path.basename(f)} {v:.2f}' + ('' if v >= PASS else '  DİKKAT: eşik altı'), flush=True)
    return pcm(f)


EDGE_VOICE = os.environ.get('EDGE_VOICE', 'tr-TR-EmelNeural')
EDGE_RATE = os.environ.get('EDGE_RATE', '+8%')


def edge_take(text, td, sr=44100):
    """Ücretsiz Microsoft sesi (edge-tts). Kullanıcının kendi sesi yerine istenen reellerde."""
    f = os.path.join(td, 'edge.mp3')
    for _ in range(4):
        r = subprocess.run([sys.executable, '-m', 'edge_tts', '--voice', EDGE_VOICE, f'--rate={EDGE_RATE}', '--text', text, '--write-media', f], capture_output=True)
        if r.returncode == 0 and os.path.exists(f) and os.path.getsize(f) > 1000:
            return trim(pcm(f), sr)
    raise RuntimeError('edge-tts: ' + r.stderr.decode('utf8', 'ignore')[-300:])


def cb_reel(r, mp3, js, engine='cb'):
    import numpy as np
    sr = 44100
    parts, text, ranges, chars, st, en = [], '', [], [], [], []
    t = 0.0
    with tempfile.TemporaryDirectory() as td:
        for k, s in enumerate(r['scenes']):
            a = edge_take(s['say'], td, sr) if engine == 'edge' else best_take(s['say'], td, sr, s.get('must', ()))
            sw, tm = word_times(a, s['say'], sr)
            if text:
                text += ' '; chars.append(' '); st.append(t - GAP); en.append(t)
            a0 = len(text)
            for wi, (word, (w0, w1)) in enumerate(zip(sw, tm)):
                if wi:
                    text += ' '; chars.append(' '); st.append(t + tm[wi - 1][1]); en.append(t + w0)
                n = len(word)
                for ci, ch in enumerate(word):
                    text += ch; chars.append(ch)
                    st.append(t + w0 + (w1 - w0) * ci / n); en.append(t + w0 + (w1 - w0) * (ci + 1) / n)
            ranges.append([a0, len(text)])
            parts.append(a); parts.append(np.zeros(int(GAP * sr), np.float32))
            t += len(a) / sr + GAP
            print(f"  sahne {k + 1}/{len(r['scenes'])} {len(a) / sr:.1f} sn", flush=True)
    a = np.concatenate(parts[:-1])
    wav = mp3[:-4] + '.wav'
    import wave
    with wave.open(wav, 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(sr)
        f.writeframes((a * 32767).clip(-32768, 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5', '-ar', '44100', '-b:a', '128k', mp3], check=True)
    os.remove(wav)
    assert text == ' '.join(s['say'] for s in r['scenes']), 'metin hizası bozuk'
    json.dump({'text': text, 'ranges': ranges, 'chars': chars, 'start': [round(x, 3) for x in st], 'end': [round(x, 3) for x in en]},
              open(js, 'w', encoding='utf8'), ensure_ascii=False)
    return len(text), en[-1]


GM_MODELS = ['gemini-3.8-flash-tts', 'gemini-3.1-flash-tts-preview']
GM_TEMPO = float(os.environ.get('GM_TEMPO', '1.0'))


def gm_voice(n):
    """23 Ara 2026 kullanıcı kararı: Algenib ve Fenrir dönüşümlü (tek numara Algenib, çift Fenrir)."""
    return os.environ.get('GM_VOICE') or ('Algenib' if int(n) % 2 else 'Fenrir')


def gm_say(text, voice, out):
    """Gemini TTS (ücretsiz kota: günde ~10 istek). Bir reel = tek istek. 24 kHz PCM -> wav."""
    import time, urllib.error
    prompt = ("# AUDIO PROFILE\nGenç, samimi, enerjik bir Türk gezi vlogcusu. Doğal İstanbul Türkçesi, aksan yok.\n"
              "# SCENE\nInstagram reels seslendirmesi, kısa ve akıcı.\n"
              "# DIRECTOR'S NOTES\nCanlı ama abartısız tempo, cümle sonlarında kısa nefes. Sayıları Türkçe oku.\n"
              "Speak only the transcript below.\n## TRANSCRIPT:\n" + text)
    body = json.dumps({'contents': [{'parts': [{'text': prompt}]}], 'generationConfig': {'responseModalities': ['AUDIO'],
            'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': voice}}}}}).encode()
    err = ''
    for m in GM_MODELS:
        for _ in range(3):
            req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent', data=body,
                                         headers={'x-goog-api-key': os.environ['GEMINI_API_KEY'], 'content-type': 'application/json'})
            try:
                with urllib.request.urlopen(req, timeout=300) as r:
                    d = json.load(r)['candidates'][0]['content']['parts'][0]['inlineData']['data']
                raw = base64.b64decode(d)
                import wave
                with wave.open(out, 'wb') as f:
                    f.setnchannels(1); f.setsampwidth(2); f.setframerate(24000); f.writeframes(raw)
                print(f'    gemini {m} {voice} {len(raw) / 48000:.1f} sn', flush=True)
                return
            except urllib.error.HTTPError as e:
                err = f'{m} {e.code}'
                if e.code == 429:
                    break  # kota: sonraki model
                time.sleep(20)
            except Exception as e:
                err = f'{m} {e}'; time.sleep(20)
    raise RuntimeError('gemini tts: ' + err)


NOTE_W = re.compile(r'transcript|below|director|aksan|seslendirme|note|speak', re.I)


def strip_note(a, sr):
    """28 Ara (210): Gemini bazen prompt'taki notu metinden önce okuyor. İlk 20 sn'de not kelimesi duyulursa
    son not kelimesinden sonrasını tutar (kota yemeden kurtarır)."""
    import numpy as np
    if 'q' not in WM:
        from faster_whisper import WhisperModel
        WM['q'] = WhisperModel('medium', device='cpu', compute_type='int8')
    head = a[:int(sr * 20)]
    a16 = head[np.round(np.arange(0, len(head), sr / 16000)).astype(int).clip(0, len(head) - 1)]
    cut = None
    for seg in WM['q'].transcribe(a16, language='tr', vad_filter=False, word_timestamps=True)[0]:
        for w in seg.words or ():
            if NOTE_W.search(w.word):
                cut = w.end
    if cut is None:
        return a
    print(f'    NOT KESİLDİ: ilk {cut:.1f} sn atıldı', flush=True)
    return trim(a[int((cut + 0.15) * sr):], sr)


def gm_reel(r, mp3, js):
    """Tüm reel tek seferde okunur; sahne aralıkları metinden, harf zamanları whisper kelime eşlemesinden."""
    import numpy as np
    sr = 44100
    full = ' '.join(s['say'] for s in r['scenes'])
    voice = gm_voice(r['n'])
    best = None
    with tempfile.TemporaryDirectory() as td:
        for k in range(int(os.environ.get('GM_TRIES', '2'))):
            if k == 0 and os.environ.get('GM_REUSE') and os.path.exists(mp3):
                a = trim(pcm_filter(mp3, 'anull'), sr); print('    GM_REUSE: mevcut mp3 kullanılıyor', flush=True)
            else:
                w = os.path.join(td, f'g{k}.wav'); gm_say(spoken(full), voice, w)
                a = trim(pcm_filter(w, f'atempo={GM_TEMPO}') if GM_TEMPO != 1.0 else pcm(w), sr)
            a = strip_note(a, sr)
            v, heard = hear(a, full, sr)
            low = heard.replace('İ', 'i').replace('I', 'ı').lower()
            miss = [m for s in r['scenes'] for m in s.get('must', ()) if m not in low]
            v -= 0.2 * len(miss)
            # 27 Ara (203): Gemini yönetmen notunu sesli okudu; böyle take'i reddet
            if re.search(r'transcript|director|aksan yok|seslendirmesi|note', low):
                v = 0.0; print('    RED: talimat sesli okunmuş', flush=True)
            print(f'    deneme {k + 1}: {v:.2f}' + (f'  EKSİK {miss}' if miss else ''), flush=True)
            if not best or v > best[0]:
                best = (v, a)
            if v >= PASS:
                break
    v, a = best
    if v < PASS:
        print(f'    DİKKAT: eşik altı {v:.2f}', flush=True)
    WM.pop('q', None)
    sw, tm = word_times(a, full, sr)
    text, chars, st, en = '', [], [], []
    for wi, (word, (w0, w1)) in enumerate(zip(sw, tm)):
        if wi:
            text += ' '; chars.append(' '); st.append(tm[wi - 1][1]); en.append(w0)
        for ci, ch in enumerate(word):
            text += ch; chars.append(ch)
            st.append(w0 + (w1 - w0) * ci / len(word)); en.append(w0 + (w1 - w0) * (ci + 1) / len(word))
    assert text == full, 'metin hizası bozuk'
    ranges, c = [], 0
    for s in r['scenes']:
        ranges.append([c, c + len(s['say'])]); c += len(s['say']) + 1
    wav = mp3[:-4] + '.wav'
    write_wav(wav, a, sr)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5', '-ar', '44100', '-b:a', '128k', mp3], check=True)
    os.remove(wav)
    json.dump({'text': text, 'ranges': ranges, 'chars': chars, 'start': [round(x, 3) for x in st], 'end': [round(x, 3) for x in en], 'voice': voice},
              open(js, 'w', encoding='utf8'), ensure_ascii=False)
    return len(text), en[-1]


def pcm_filter(path, af):
    import numpy as np
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-af', af, '-f', 's16le', '-ac', '1', '-ar', '44100', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


def keep_awake():
    """Üretim sürerken laptop uykuya geçmesin (sadece bu süreç boyunca, sistem ayarı değişmez)."""
    if os.name == 'nt':
        import ctypes
        ctypes.windll.kernel32.SetThreadExecutionState(0x80000000 | 0x00000001)


def main():
    av = sys.argv[1:]
    keep_awake()
    opt = lambda k, d: av[av.index(k) + 1] if k in av else d
    engine, prefix = opt('--engine', os.environ.get('TTS_ENGINE', 'gemini')), opt('--prefix', '')
    args = [a for i, a in enumerate(av) if not a.startswith('--') and (i == 0 or av[i - 1] not in ('--engine', '--prefix'))]
    force = '--force' in av
    specs = json.load(open(os.path.join(os.path.dirname(__file__), 'specs.json'), encoding='utf8'))['reels']
    os.makedirs(OUT, exist_ok=True)
    if engine == 'cb':
        prepare([r for r in specs if (not args or str(r['n']) in args) and (force or not os.path.exists(os.path.join(OUT, f"{prefix}{r['n']}.mp3")))])
    for r in specs:
        if args and str(r['n']) not in args:
            continue
        mp3 = os.path.join(OUT, f"{prefix}{r['n']}.mp3")
        if os.path.exists(mp3) and not force:
            print('var', r['n']); continue
        if engine == 'gemini':
            try:
                nc, dur = gm_reel(r, mp3, mp3[:-4] + '.json')
                print('ok', r['n'], nc, 'karakter', round(dur, 1), 'sn', gm_voice(r['n']), flush=True); continue
            except RuntimeError as e:
                # Gemini kotası bitti: profesyonel yedek Chatterbox (çoklu take + hear() kontrolü). edge-tts/ElevenLabs asla.
                # 27 Ara: Chatterbox yedeği CB_REF=kullanıcının sesi (ref-gezicorn.wav) -> YASAK. Kota bitince dur, sıfırlanınca devam.
                print('  KOTA: gemini olmadı, duruyorum (Chatterbox yedeği kapalı):', e, flush=True)
                sys.exit(3)
        if engine in ('cb', 'edge'):
            nc, dur = cb_reel(r, mp3, mp3[:-4] + '.json', engine)
            print('ok', r['n'], nc, 'karakter', round(dur, 1), 'sn', flush=True); continue
        if engine != 'eleven':
            sys.exit('motor: gemini, cb ya da eleven')
        text, ranges = '', []
        for s in r['scenes']:
            if text:
                text += ' '
            a = len(text); text += s['say']; ranges.append([a, len(text)])
        d = tts(text)
        open(mp3, 'wb').write(base64.b64decode(d['audio_base64']))
        al = d['alignment']
        json.dump({'text': text, 'ranges': ranges, 'chars': al['characters'],
                   'start': al['character_start_times_seconds'], 'end': al['character_end_times_seconds']},
                  open(mp3[:-4] + '.json', 'w', encoding='utf8'), ensure_ascii=False)
        print('ok', r['n'], len(text), 'karakter', round(al['character_end_times_seconds'][-1], 1), 'sn')


if __name__ == '__main__':
    main()
