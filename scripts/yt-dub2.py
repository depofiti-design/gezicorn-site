"""Kaliteli dublaj v2 (28 Kasım 2026, kullanıcı: "kayma, yutma, anlamsız hızlanma olmasın").
Kullanım: python yt-dub2.py <video.mp4> <segs.json> <tr_LANG.json> <lang> <çıktı_klasörü> [--engine edge|eleven|cb] [--voice ID|referans.wav]
Akış:
  1) Her segment doğal hızda seslendirilir (baş/son sessizlik kırpılır).
  2) Kendi zaman aralığına (bir sonraki segmentin başlangıcına kadar) sığmayanlar Gemini'ye
     "anlamı ve rakamları koru, en fazla N karakter" diye TOPLU gönderilip kısaltılır (en fazla 2 tur).
  3) Hâlâ sığmayan varsa en fazla 1.12x hızlandırılır; yine taşarsa sonraki segment kayar (rapora yazılır).
  4) Çıktılar: dub_LANG.m4a (orijinal ses %10 altta), final_LANG.json (söylenen metin + gerçek zamanlar),
     sub_LANG.srt (altyazı = söylenen metin, dublajla birebir aynı zamanlama), rapor.
Kontrol için: python yt-dub-qa.py <klasör> <lang>
"""
import asyncio, hashlib, json, os, re, subprocess, sys, tempfile, urllib.request
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 44100
MAX_TEMPO = 1.12
RATIO = 1.0
LANG = 'en'
MIN_TEMPO = float(sys.argv[sys.argv.index('--min-tempo') + 1]) if '--min-tempo' in sys.argv else 0.92
DUCK_UNDER, DUCK_GAP = 0.10, 0.28


def split_text(t, lang):
    """Uzun parçayı cümlelere böl (kısa cümleler birleşir); tek uzun cümle virgülden ikiye ayrılır."""
    mn = 12 if lang in ('zh', 'ja') else 35
    sents = [x.strip() for x in re.split(r'(?<=[.!?。！？؟])\s*', t) if x.strip()]
    out = []
    for x in sents:
        if out and (len(out[-1]) < mn or len(x) < mn * 0.6):
            out[-1] = out[-1] + ('' if lang in ('zh', 'ja') else ' ') + x
        else:
            out.append(x)
    if len(out) == 1 and len(t) > mn * 2.5:
        cs = [m.end() for m in re.finditer(r'[,，、،;]\s*', t)]
        if cs:
            c = min(cs, key=lambda p: abs(p - len(t) / 2))
            out = [t[:c].strip(), t[c:].strip()]
    return [x for x in out if x]
EDGE_VOICES = {'en': 'en-US-AndrewNeural', 'ru': 'ru-RU-DmitryNeural', 'es': 'es-MX-JorgeNeural', 'zh': 'zh-CN-YunxiNeural', 'ar': 'ar-SA-HamedNeural'}
LANG_NAMES = {'en': 'English', 'ru': 'Russian', 'es': 'Spanish (neutral Latin American)', 'zh': 'Simplified Chinese', 'ar': 'Modern Standard Arabic'}
AGY = os.path.expandvars(r'%LOCALAPPDATA%\agy\bin\agy.exe')
GEMINI = os.path.join(os.path.expanduser('~'), '.claude', 'tools', 'gemini-ask.mjs')


def ffmpeg():
    p = os.path.join(os.environ.get('LOCALAPPDATA', ''), 'Microsoft', 'WinGet', 'Packages', 'Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe', 'ffmpeg-9.1-full_build', 'bin', 'ffmpeg.exe')
    return p if os.path.exists(p) else 'ffmpeg'


TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'


def decode(path, tempo=1.0):
    af = TRIM + (f',atempo={tempo:.3f}' if abs(tempo - 1) > 0.005 else '')
    raw = subprocess.run([ffmpeg(), '-v', 'error', '-i', path, '-af', af, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


def eleven(text, out, voice):
    key = os.environ.get('ELEVENLABS_API_KEY') or open(os.path.join(HERE, 'elevenlabs-key.local.txt'), encoding='utf8').read().strip()
    body = json.dumps({'text': text, 'model_id': 'eleven_flash_v2_5', 'voice_settings': {'stability': 0.55, 'similarity_boost': 0.65, 'use_speaker_boost': False}}).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128', data=body, headers={'xi-api-key': key, 'Content-Type': 'application/json'})
    open(out, 'wb').write(urllib.request.urlopen(req, timeout=120).read())


async def edge(text, out, voice):
    import edge_tts
    for k in range(4):
        try:
            await edge_tts.Communicate(text, voice).save(out)
            return
        except Exception:
            if k == 3:
                raise
            await asyncio.sleep(3 * (k + 1))


CB_PY = r'C:\Users\Lenovo\Projeler\_tts\cb\Scripts\python.exe'
CB = {}


def chatterbox(text, out, ref, lang):
    """Ücretsiz yerel Chatterbox (9 Ara 2026, kullanıcı: yabancı dil dublajı bununla). voice = referans ses dosyası."""
    if 'p' not in CB:
        CB['p'] = subprocess.Popen([CB_PY, os.path.join(HERE, 'tts', 'cb_worker.py')], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                   stderr=open('cb_worker.err', 'a', encoding='utf8'), text=True, encoding='utf8', env={**os.environ, 'PYTHONIOENCODING': 'utf-8'})
        if os.name == 'nt':  # üretim sürerken uyku yok
            import ctypes; ctypes.windll.kernel32.SetThreadExecutionState(0x80000001)
        while not CB['p'].stdout.readline().startswith('ready'):
            pass
    CB['p'].stdin.write(json.dumps({'text': text, 'lang': lang, 'ref': os.path.abspath(ref), 'out': os.path.abspath(out)}, ensure_ascii=False) + '\n')
    CB['p'].stdin.flush()
    while not (ln := CB['p'].stdout.readline()).startswith('ok'):
        if not ln:
            raise RuntimeError('chatterbox işçisi kapandı')


def tts(text, cache, engine, voice):
    h = hashlib.md5((engine + voice + text).encode()).hexdigest()[:16]
    p = os.path.join(cache, h + ('.wav' if engine == 'cb' else '.mp3'))
    if not os.path.exists(p) or os.path.getsize(p) < 500:
        if engine == 'eleven':
            eleven(text, p, voice)
        elif engine == 'cb':
            chatterbox(text, p, voice, LANG)
        else:
            asyncio.run(edge(text, p, voice))
    return p


OR_MODELS = ['google/gemma-4-31b-it:free', 'nvidia/nemotron-3-ultra-550b-a55b:free', 'google/gemma-4-26b-a4b-it:free']
CUR = {'es': 'dólares', 'en': 'dollars', 'ru': 'долларов', 'zh': '美元', 'ar': 'دولار'}


def spoken(text, lang):
    """TTS '$300'ü yanlış okumasın: '300 dólares'."""
    text = re.sub(r'\s*\[[^\]]*\]\s*', ' ', text).strip()  # [music], [inhales] gibi ses etiketleri okunmasın
    w = CUR.get(lang)
    text = re.sub(r'(\d)\.\s+(dollars|dólares|долларов)\b', lambda m: m.group(1) + ' ' + m.group(2), text)  # eski hata: '16. dollars'
    return re.sub(r'\$\s?(\d[\d.,]*\d|\d)',lambda m: f'{m.group(1)} {w}', text) if w else text


def openrouter(prompt, data):
    key = os.environ.get('OPENROUTER_API_KEY', '')
    if not key:
        return ''
    for m in OR_MODELS:
        try:
            body = json.dumps({'model': m, 'messages': [{'role': 'user', 'content': prompt + '\n\nINPUT:\n' + data}]}).encode()
            req = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body, headers={'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
            out = json.loads(urllib.request.urlopen(req, timeout=180).read())['choices'][0]['message']['content'] or ''
            if '[' in out:
                return out
        except Exception as e:
            print('openrouter', m, 'hata:', str(e)[:80])
    return ''


EXPAND_PROMPT = ("These are {L} dubbing lines for a Turkish travel vlog. Each line is spoken much faster than the original Turkish, so the dub goes silent while the speaker keeps talking. "
    "Rewrite each line 't' as a fuller, natural spoken {L} rendering of the Turkish original 'tr', about 'target_chars' characters long. "
    "Translate everything the speaker actually says, including repetitions, asides and natural spoken connectors (well, you know, so, honestly...). "
    "Do NOT invent new facts, places, names, prices or numbers. Write currency as a word, never a $ sign. "
    "Output ONLY JSON: [{{\"i\":0,\"t\":\"...\"}}] one item per input, same order.")


def shorten(lang, items, prompt=None):
    """items: [{i, t, max_chars, tr}] -> {i: kısa metin}. 15'erli parçalar halinde (büyük istek boş dönüyordu)."""
    res = {}
    prompt = prompt or (f"These are {LANG_NAMES.get(lang, lang)} dubbing lines for a Turkish travel vlog. Each line is too long to be spoken in its time slot. "
              "Rewrite each line 't' in the same language so it is at most 'max_chars' characters, as natural spoken language. "
              "Keep the core meaning and EVERY number and price (write currency as a word, e.g. '300 dollars' in the target language, never a $ sign). Drop filler, repetition and minor details first. "
              "'tr' is the original Turkish for context. Output ONLY JSON: [{\"i\":0,\"t\":\"...\"}] one item per input, same order.")
    for k in range(0, len(items), 15):
        part = items[k:k + 15]
        with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False, encoding='utf8') as f:
            json.dump(part, f, ensure_ascii=False)
            fp = f.name
        for attempt in range(4):
            if attempt == 0:  # agy anlamı Gemini flash'tan iyi koruyor (13 Ara)
                try:
                    txt = subprocess.run([AGY, '-p', prompt + ' No tools, no files, no commentary.\n\nINPUT:\n' + json.dumps(part, ensure_ascii=False), '--print-timeout', '300s'],
                                         capture_output=True, text=True, encoding='utf8', timeout=400).stdout
                except Exception as e:
                    txt = str(e)
            elif attempt < 3:
                r = subprocess.run(['node', GEMINI, prompt, '--file', fp, '--json'], capture_output=True, text=True, encoding='utf8', timeout=600)
                txt = r.stdout or r.stderr
            else:
                txt = openrouter(prompt, json.dumps(part, ensure_ascii=False))
            try:
                for x in json.loads(re.search(r'\[.*\]', txt, re.S).group(0)):
                    res[x['i']] = x['t']
                break
            except Exception:
                print(f'kısaltma parça {k // 15 + 1} deneme {attempt + 1} başarısız:', (txt or '')[:160].replace('\n', ' '))
        os.unlink(fp)
    return res


def srt_time(s):
    ms = int(round(s * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); sec, ms = divmod(ms, 1000)
    return f'{h:02d}:{m:02d}:{sec:02d},{ms:03d}'


def make_srt(cues, lang):
    cjk = lang in ('zh', 'ja', 'ko')
    lim = 18 if cjk else 42
    lines, n = [], 0
    for c in cues:
        text, st, en = c['t'], c['start'], c['end']
        units = list(text) if cjk else text.split()
        chunks, cur = [], []
        for u in units:
            cand = (''.join(cur + [u]) if cjk else ' '.join(cur + [u]))
            if len(cand) > lim * 2 and cur:
                chunks.append(''.join(cur) if cjk else ' '.join(cur)); cur = [u]
            else:
                cur.append(u)
        if cur:
            chunks.append(''.join(cur) if cjk else ' '.join(cur))
        tot = sum(len(x) for x in chunks) or 1
        t0 = st
        for ch in chunks:
            d = (en - st) * len(ch) / tot
            n += 1
            lines.append(f'{n}\n{srt_time(t0)} --> {srt_time(t0 + d)}\n{ch}\n')
            t0 += d
    return '\n'.join(lines)


def main():
    video, segp, trp, lang, outdir = sys.argv[1:6]
    global LANG
    LANG = lang
    engine = sys.argv[sys.argv.index('--engine') + 1] if '--engine' in sys.argv else 'edge'
    voice = sys.argv[sys.argv.index('--voice') + 1] if '--voice' in sys.argv else (EDGE_VOICES[lang] if engine == 'edge' else 'CwhRBWXzGAHq8TQ4Fs17')
    os.makedirs(outdir, exist_ok=True)
    cache = os.path.join(outdir, 'tts_cache'); os.makedirs(cache, exist_ok=True)
    segs = json.load(open(segp, encoding='utf8'))
    tr = {x['i']: x['t'] for x in json.loads(re.search(r'\[.*\]', open(trp, encoding='utf8').read(), re.S).group(0))}
    texts = {s['i']: spoken((tr.get(s['i']) or '').strip(), lang) for s in segs}
    slot = {}
    for k, s in enumerate(segs):
        nxt = segs[k + 1]['start'] if k + 1 < len(segs) else s['end'] + 1.5
        slot[s['i']] = max(0.8, nxt - s['start'] - 0.12)
    shortened = 0
    reuse = None
    if '--reuse' in sys.argv:  # değer verilmezse çıktı klasöründeki plan_LANG.json
        nxt = sys.argv[sys.argv.index('--reuse') + 1:][:1]
        reuse = nxt[0] if nxt and not nxt[0].startswith('--') else os.path.join(outdir, f'plan_{lang}.json')
    if reuse:  # önceki final metni (kısaltma/genişletme tekrar yapılmaz, TTS önbelleği tutar)
        prev = {}
        for c in json.load(open(reuse, encoding='utf8')):
            prev.setdefault(c['i'], []).append(c['t'])
        texts = {i: spoken(' '.join(v), lang) for i, v in prev.items()} | {s['i']: '' for s in segs if s['i'] not in prev}
    # Ölçüm turları ücretsiz edge sesiyle (ElevenLabs kredisi sadece son kayıtta harcanır)
    m_engine, m_voice = ('edge', EDGE_VOICES[lang]) if engine in ('eleven', 'cb') else (engine, voice)
    # son sesin edge'e göre süre oranı (klon ses 3 Ara ölçümü: 0.77); ölçümler buna göre düzeltilir
    global RATIO
    RATIO = float(sys.argv[sys.argv.index('--speed-ratio') + 1]) if '--speed-ratio' in sys.argv else 1.0
    for rnd in range(0 if reuse else 3):
        need = []
        for s in segs:
            t = texts[s['i']]
            if not t or not re.search(r'\w', t):
                continue
            L = len(decode(tts(t, cache, m_engine, m_voice))) / SR * RATIO
            if L > slot[s['i']] * 1.08:
                need.append({'i': s['i'], 't': t, 'max_chars': max(8, int(len(t) * slot[s['i']] / L * 0.93)), 'tr': s.get('tr', '')})
        print(f'{lang} tur {rnd + 1}: sığmayan {len(need)} / {len(segs)}')
        if not need or rnd == 2:
            break
        new = shorten(lang, need)
        for i, t in new.items():
            if t and t.strip():
                texts[i] = spoken(t.strip(), lang); shortened += 1
    # Genişletme: Türkçe konuşmanın %65'inden kısa kalan satırları daha eksiksiz çevir (sessiz boşluk olmasın)
    expanded = 0
    if '--no-expand' not in sys.argv and not reuse:
        dur = {s['i']: len(decode(tts(texts[s['i']], cache, m_engine, m_voice))) / SR * RATIO if texts[s['i']] and re.search(r'\w', texts[s['i']]) else 0 for s in segs}
        need = [{'i': s['i'], 't': texts[s['i']], 'tr': s.get('tr', ''), 'target_chars': int(len(texts[s['i']]) * min(3.0, slot[s["i"]] * 0.85 / dur[s['i']]))}
                for s in segs if dur[s['i']] and slot[s['i']] > 3 and dur[s['i']] < slot[s['i']] * 0.65]
        print(f'{lang} genişletilecek: {len(need)}')
        if need:
            new = shorten(lang, need, EXPAND_PROMPT.format(L=LANG_NAMES.get(lang, lang)))
            over = []
            for i, t in list(new.items()):
                t = spoken((t or '').strip(), lang)
                if t and len(t) > len(texts[i]):
                    L2 = len(decode(tts(t, cache, m_engine, m_voice))) / SR * RATIO
                    if L2 > slot[i] * 1.1:
                        over.append({'i': i, 't': t, 'max_chars': int(len(t) * slot[i] * 0.95 / L2), 'tr': next(x.get('tr', '') for x in segs if x['i'] == i)})
            if over:  # fazla uzayanları hedefe kırp
                new.update(shorten(lang, over))
            for i, t in new.items():
                t = spoken((t or '').strip(), lang)
                if t and len(t) > len(texts[i]):
                    L2 = len(decode(tts(t, cache, m_engine, m_voice))) / SR * RATIO
                    if L2 <= slot[i] * 1.1:
                        texts[i] = t; expanded += 1
                    else:
                        print(f'  genişletme reddi {i}: {L2:.1f}s > slot {slot[i]:.1f}s')
                else:
                    print(f'  genişletme yok {i}: {len(t)} <= {len(texts[i])}')
    if '--plan' in sys.argv:  # sadece metni hazırla: plan_LANG.json okunup onaylanır, sonra --reuse ile seslendirilir
        json.dump([{'i': s['i'], 'kisa': texts[s['i']] != spoken((tr.get(s['i']) or '').strip(), lang), 't': texts[s['i']]} for s in segs],
                  open(os.path.join(outdir, f'plan_{lang}.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
        print('plan yazıldı, kısaltılan', shortened); return
    raw = subprocess.run([ffmpeg(), '-v', 'error', '-i', video, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    orig = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    # 50 ms'lik enerji: Türkçe konuşmanın segment içindeki dağılımı (duraklar dublajda da durak olsun)
    FR = SR // 20
    rms = np.sqrt(np.mean(orig[:len(orig) // FR * FR].reshape(-1, FR) ** 2, axis=1))
    track = np.zeros(len(orig) + SR * 60, np.float32)
    cursor, drift, maxdrift, tempos, cues = 0.0, 0, 0.0, [], []
    for k, s in enumerate(segs):
        t = texts[s['i']]
        if not t or not re.search(r'\w', t):
            continue
        seg_end = min(s['end'], s['start'] + slot[s['i']])
        span = seg_end - s['start']
        Lm = len(decode(tts(t, cache, m_engine, m_voice))) / SR * RATIO
        parts = split_text(t, lang) if (span > 4 and Lm < span * 0.75) else [t]
        # her parçanın hedef başlangıcı: metindeki karakter oranı -> konuşma enerjisinin aynı oranı
        f0, f1 = int(s['start'] * 20), max(int(s['start'] * 20) + 1, int(seg_end * 20))
        w = rms[f0:f1]
        w = np.clip(w - np.percentile(w, 20), 0, None) + 1e-6
        cdf = np.cumsum(w) / w.sum()
        tot, acc, targets = sum(len(p) for p in parts), 0, []
        for p in parts:
            targets.append(s['start'] + float(np.searchsorted(cdf, acc / tot)) / 20)
            acc += len(p)
        targets.append(s['start'] + slot[s['i']])
        for j, ptxt in enumerate(parts):
            p = tts(ptxt, cache, engine, voice)
            a = decode(p)
            L = len(a) / SR
            avail = max(0.6, targets[j + 1] - targets[j] - 0.1)
            tempo = 1.0
            if L > avail:
                tempo = min(MAX_TEMPO, L / avail)
            elif L < avail * 0.85:
                tempo = max(MIN_TEMPO, L / avail)  # hafif yavaşlat, boşluk kısalsın
            if abs(tempo - 1) > 0.005:
                a = decode(p, tempo)
            tempos.append(tempo)
            start = max(targets[j], cursor + 0.08)
            late = start - targets[j]
            if late > 0.4:
                drift += 1
            maxdrift = max(maxdrift, late)
            i0 = int(start * SR)
            track[i0:i0 + len(a)] += a
            end = start + len(a) / SR
            cues.append({'i': s['i'], 'start': round(start, 3), 'end': round(end, 3), 't': ptxt, 'tempo': round(tempo, 3)})
            cursor = end
    n = len(orig)
    # Ducking: dublaj konuşurken orijinal %10, dublaj sustuğunda yumuşak geçişle %28
    act = np.zeros(n, np.float32)
    for c in cues:
        act[max(0, int((c['start'] - 0.25) * SR)):int((c['end'] + 0.35) * SR)] = 1
    win = int(0.3 * SR)
    act = np.convolve(act, np.ones(win, np.float32) / win, mode='same')
    gain = DUCK_GAP - (DUCK_GAP - DUCK_UNDER) * np.clip(act, 0, 1)
    if '--soften' in sys.argv:  # klon ses: yakın mikrofon boğukluğu, sert tiz, "s" ve cızırtı yumuşatma (3 Ara, kullanıcı geri bildirimi)
        af = 'highpass=f=85,equalizer=f=180:t=q:w=1:g=-3.5,equalizer=f=3200:t=q:w=1.2:g=-3,equalizer=f=6500:t=q:w=1.5:g=-2.5,deesser=i=0.5,lowpass=f=10500'
        tb = subprocess.run([ffmpeg(), '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', af, '-f', 'f32le', '-'],
                            input=track[:n].astype(np.float32).tobytes(), capture_output=True, check=True).stdout
        track = np.frombuffer(tb, np.float32)
        track = np.pad(track, (0, max(0, n - len(track))))
    mix = track[:n] + orig * gain
    # rapor: Türkçe konuşurken dublajın sustuğu toplam süre (1 sn'den uzun boşluklar)
    covered = np.zeros(int(n / SR * 10) + 1, bool)
    for c in cues:
        covered[int(c['start'] * 10):int(c['end'] * 10) + 1] = True
    speech = np.zeros_like(covered)
    for s in segs:
        if texts[s['i']]:
            speech[int(s['start'] * 10):int(s['end'] * 10)] = True
    gaps, run = [], 0
    for v in (speech & ~covered):
        if v:
            run += 1
        else:
            if run > 10: gaps.append(run / 10)
            run = 0
    mix = mix / max(1.0, np.abs(mix).max() / 0.95)
    out = os.path.join(outdir, f'dub_{lang}.m4a')
    subprocess.run([ffmpeg(), '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', '160k', out], input=(mix * 32767).astype(np.int16).tobytes(), check=True)
    json.dump(cues, open(os.path.join(outdir, f'final_{lang}.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    open(os.path.join(outdir, f'sub_{lang}.srt'), 'w', encoding='utf8').write(make_srt(cues, lang))
    tp = np.array(tempos)
    rep = {'lang': lang, 'segments': len(cues), 'shortened': shortened, 'expanded': expanded, 'tempo_max': round(float(tp.max()), 3), 'tempo_over_1.05': int((tp > 1.05).sum()),
           'late_over_0.4s': drift, 'max_late_s': round(maxdrift, 2), 'tempo_min': round(float(tp.min()), 3),
           'silent_while_tr_speaks_s': round(sum(gaps), 1), 'max_gap_s': round(max(gaps or [0]), 1)}
    json.dump(rep, open(os.path.join(outdir, f'report_{lang}.json'), 'w'), indent=1)
    print(json.dumps(rep))


if __name__ == '__main__':
    main()
