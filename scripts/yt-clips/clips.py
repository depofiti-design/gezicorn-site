"""Uzun YouTube videosundan dikey kesitler (Reels/Shorts/FB) — 3 Aralık 2026.
Biçim: video tam genişlikte ortada (kırpma yok), üst bantta kanca başlık, alt bantta kelime vurgulu altyazı
ve "Tamamı YouTube'da" çağrısı. Claude token'ı harcamaz: seçim Gemini, altyazı yerel whisper, kurgu ffmpeg.

Kullanım (klasör = çalışma klasörü; içinde src.mp4 ve segs.json olmalı):
  python clips.py prep   <klasör>              -> words.json + sents.json (whisper, bir kez)
  python clips.py pick   <klasör> [adet]      -> picks.json (Gemini: kendi içinde anlamlı 25-55 sn anlar + kanca)
  python clips.py render <klasör> [no ...]     -> out/clip_<no>.mp4 + cover_<no>.jpg (720x1280)
segs.json: yt-ml-prep.mjs çıktısı ([{i,start,end,tr}]); src.mp4: yt-dlp ile indirilen video.
"""
import json, os, re, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
GEMINI = os.path.join(os.path.expanduser('~'), '.claude', 'tools', 'gemini-ask.mjs')
FONT_B = os.path.join(ROOT, 'scripts', 'fonts', 'Bricolage.ttf')
FONT_A = os.path.join(ROOT, 'scripts', 'fonts', 'Anton.ttf')
LOGO = os.path.join(ROOT, 'brand', 'gezicorn-logo-seffaf-256.png')
W, H = 1080, 1920
INK, TEAL, YEL, CREAM = (16, 27, 48), (14, 116, 144), (255, 205, 60), (250, 247, 239)


def prep(d):
    """Tüm videoyu bir kez whisper'dan geçir: kelime zamanları + cümle listesi (kesit sınırları cümleye oturur)."""
    words = words_of(os.path.join(d, 'src.mp4'))
    json.dump(words, open(os.path.join(d, 'words.json'), 'w', encoding='utf8'), ensure_ascii=False)
    sents, cur = [], []
    for w in words:
        cur.append(w)
        if re.search(r'[.!?]$', w[2]) or (cur[-1][1] - cur[0][0] > 14 and re.search(r',$', w[2])):
            sents.append(cur); cur = []
    if cur:
        sents.append(cur)
    out = [{'i': k, 'start': round(c[0][0], 2), 'end': round(c[-1][1], 2), 'tr': ' '.join(x[2] for x in c)} for k, c in enumerate(sents)]
    json.dump(out, open(os.path.join(d, 'sents.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    print(len(words), 'kelime,', len(out), 'cümle')


def pick(d, n=4):
    sp = os.path.join(d, 'sents.json')
    segs = json.load(open(sp if os.path.exists(sp) else os.path.join(d, 'segs.json'), encoding='utf8'))
    lines = '\n'.join(f"[{s['i']}] {s['start']:.0f}-{s['end']:.0f}s: {s['tr']}" for s in segs)
    prompt = (f"Bu, Türkçe bir gezi/gurbet YouTube videosunun zaman damgalı konuşma dökümü (segment numarası, saniye, metin). "
              f"Facebook ve Instagram Reels için en güçlü {n} kesiti seç. TAM OLARAK "+str(n)+" kesit döndür. Kurallar: her kesit 25-55 saniye (her satır bir cümle; saniyeleri topla, 55'i geçme), art arda segmentlerden oluşur, ilk cümle konuya giriş yapan, bağlamsız anlaşılan bir cümle olsun (\"E mesela\", \"bunlar\" gibi öncesine bağlı başlangıç olmasın), son cümle konuyu kapatsın, "
              "tek başına anlaşılır (öncesini bilmeden), ilk cümlesi merak uyandırır, yarım cümleyle bitmez. Öncelik: para/fiyat, şaşırtan bilgi, "
              "kural/uyarı, 'Türkiye ile karşılaştırma', duygusal ya da komik an. Kesitler birbirini tekrar etmesin. "
              "Her kesit için: start_i ve end_i (dahil, segment numarası), hook (ekranın üstüne yazılacak en fazla 6 kelimelik Türkçe kanca, "
              "videoda gerçekten söylenen bilgiye dayalı, abartısız, tire işareti yok), caption (Instagram açıklaması: ilk satır anahtar kelimeli kanca, "
              "2-3 kısa cümle, tire işareti yok, hashtag yok), sensitive (true/false: ilişki, evlilik, yerel halkın tutumu, din, etnik köken gibi genelleme içeriyorsa true). "
              "ÖNEMLİ: hook, SADECE start_i..end_i arasındaki cümlelerde söylenen şeyi özetlemeli (başka bölümden bilgi alma). "
              "sensitive=true ise hook kimseyi küçümsemesin, caption sonuna şu anlamda saygılı bir not ekle: bu kişisel gözlemim, genelleme değil; "
              "evli ya da ilişkisi olan kimseyi ve yerel halkı zan altında bırakmıyoruz. Hakaret ya da linç riski taşıyan kesiti hiç seçme. "
              "Sadece JSON: [{\"start_i\":0,\"end_i\":3,\"hook\":\"...\",\"caption\":\"...\",\"sensitive\":false}]")
    with tempfile.NamedTemporaryFile('w', suffix='.txt', delete=False, encoding='utf8') as f:
        f.write(lines); fp = f.name
    r = subprocess.run(['node', GEMINI, prompt, '--file', fp, '--json', '--no-lite'], capture_output=True, text=True, encoding='utf8', timeout=600)
    os.unlink(fp)
    out = json.loads(re.search(r'\[.*\]', r.stdout or r.stderr, re.S).group(0))
    by = {s['i']: s for s in segs}
    picks = []
    for k, p in enumerate(out, 1):
        if p.get('start_i') not in by and isinstance(p.get('start_i'), (int, float)):
            # Gemini bazen saniye döndürüyor: en yakın cümleye eşle
            sec = lambda t: min(segs, key=lambda s: abs(s['start'] - t))['i']
            p['start_i'] = sec(p['start_i'])
            p['end_i'] = max(p['start_i'], sec(p.get('end_i', p['start_i'])))
        if p.get('start_i') not in by:
            print('atlandı (geçersiz numara)', k, p.get('start_i')); continue
        p['end_i'] = min(p.get('end_i', p['start_i']), max(by))
        while p['end_i'] not in by:
            p['end_i'] -= 1
        while p['end_i'] > p['start_i'] and by[p['end_i']]['end'] - by[p['start_i']]['start'] > 60:
            p['end_i'] -= 1  # fazla uzunsa sondan kırp (kanca başta kalsın)
        while p['end_i'] + 1 in by and by[p['end_i']]['end'] - by[p['start_i']]['start'] < 25:
            p['end_i'] += 1  # çok kısaysa cümle cümle uzat
        a, b = by[p['start_i']], by[p['end_i']]
        dur = b['end'] - a['start']
        if not 15 <= dur <= 75:
            print('atlandı (süre)', k, round(dur)); continue
        p.update({'no': k, 'start': round(a['start'], 2), 'end': round(b['end'], 2),
                  'text': ' '.join(by[i]['tr'] for i in range(p['start_i'], p['end_i'] + 1))})
        picks.append(p)
    json.dump(picks, open(os.path.join(d, 'picks.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    for p in picks:
        print(p['no'], f"{p['start']:.0f}-{p['end']:.0f}s", p['hook'])


def font(path, size):
    return ImageFont.truetype(path, size)


def wrap(draw, text, f, maxw):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if draw.textlength(t, font=f) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur); cur = w
    return lines + ([cur] if cur else [])


def tr_upper(s):
    return s.replace('i', 'İ').replace('ı', 'I').upper()


def frame_png(hook, vh, path):
    """Üst bant: logo + kanca; orta: şeffaf video deliği; alt: CTA. Altyazı ayrıca ASS ile."""
    im = Image.new('RGBA', (W, H), INK + (255,))
    g = ImageDraw.Draw(im)
    for y in range(H):  # hafif dikey degrade
        t = y / H
        g.line([(0, y), (W, y)], fill=(int(16 + 10 * t), int(27 + 40 * t), int(48 + 30 * t), 255))
    top = (H - vh) // 2
    g.rectangle([0, top, W, top + vh], fill=(0, 0, 0, 0))
    logo = Image.open(LOGO).convert('RGBA').resize((64, 64))
    tight = top < 400  # kırpılmış (büyük) video: üst bant dar, logo alta iner
    if tight:
        lw = 64 + 14 + g.textlength('gezicorn', font=font(FONT_B, 40))
        im.alpha_composite(logo, (int((W - lw) / 2), H - 130))
        g.text((int((W - lw) / 2) + 78, H - 122), 'gezicorn', font=font(FONT_B, 40), fill=CREAM)
    else:
        im.alpha_composite(logo, (70, 70))
        g.text((148, 78), 'gezicorn', font=font(FONT_B, 40), fill=CREAM)
    f = font(FONT_B, 84)
    lines = wrap(g, tr_upper(hook), f, W - 140)
    while len(lines) > 3:
        f = font(FONT_B, f.size - 8); lines = wrap(g, tr_upper(hook), f, W - 140)
    lh = int(f.size * 1.12)
    y = (top - lh * len(lines)) // 2 if tight else top - 50 - lh * len(lines)
    if y < 60:  # video tüm kareyi kaplıyorsa kanca bandı videonun üstüne biner, taşmaz
        y = 90
    for ln in lines:
        tw = g.textlength(ln, font=f)
        x = (W - tw) / 2
        g.rectangle([x - 20, y + 4, x + tw + 20, y + lh + 4], fill=YEL)
        g.text((x, y), ln, font=f, fill=INK)
        y += lh
    cta_f = font(FONT_B, 40)
    cta = 'Tamamı YouTube kanalımızda: Gezicorn'
    tw = g.textlength(cta, font=cta_f)
    g.rounded_rectangle([(W - tw) / 2 - 34, H - 250, (W + tw) / 2 + 34, H - 170], 40, fill=(230, 33, 23))
    g.text(((W - tw) / 2, H - 236), cta, font=cta_f, fill=(255, 255, 255))
    im.save(path)


def ff():
    return 'ffmpeg'


def words_of(wav):
    from faster_whisper import WhisperModel
    raw = subprocess.run([ff(), '-v', 'error', '-i', wav, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], capture_output=True).stdout
    a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    m = WhisperModel(os.environ.get('WM', 'small'), device='cpu', compute_type='int8')
    segs, _ = m.transcribe(a, language='tr', word_timestamps=True, vad_filter=True)
    return [(w.start, w.end, w.word.strip()) for s in segs for w in (s.words or []) if w.word.strip()]


def ass_time(t):
    t = max(0, t); h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f'{h}:{m:02d}:{s:05.2f}'


def make_ass(words, path, y):
    head = ("[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\n\n[V4+ Styles]\n"
            "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n"
            f"Style: C,Bricolage Grotesque,78,&H00EFF7FA,&H00EFF7FA,&H00301B10,&H00000000,-1,0,0,0,100,100,0,0,1,6,0,8,60,60,{y},1\n\n"
            "[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n")
    chunks, cur = [], []
    for w in words:
        cur.append(w)
        if len(cur) >= 4 or len(' '.join(x[2] for x in cur)) > 20 or re.search(r'[.!?,]$', w[2]):
            chunks.append(cur); cur = []
    if cur:
        chunks.append(cur)
    ev = []
    for ci, ch in enumerate(chunks):
        for k, w in enumerate(ch):
            st = w[0]; en = ch[k + 1][0] if k + 1 < len(ch) else min(w[1] + 0.15, chunks[ci + 1][0][0] if ci + 1 < len(chunks) else 1e9)
            txt = ' '.join(('{\\c&H3CCDFF&}' + x[2] + '{\\c&H00EFF7FA&}') if j == k else x[2] for j, x in enumerate(ch))
            ev.append(f'Dialogue: 0,{ass_time(st)},{ass_time(en)},C,,0,0,0,,{txt}')
    open(path, 'w', encoding='utf8').write(head + '\n'.join(ev) + '\n')


def render(d, only=None):
    picks = json.load(open(os.path.join(d, 'picks.json'), encoding='utf8'))
    out = os.path.join(d, 'out'); os.makedirs(out, exist_ok=True)
    src = os.path.join(d, 'src.mp4')
    sw, sh = map(int, subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', src], capture_output=True, text=True).stdout.strip().split(','))
    vh = int(W * sh / sw) // 2 * 2
    # layout.json (isteğe bağlı): {"cx": 0.48, "aspect": 0.8, "nosubs": true} -> kaynak yüz etrafında 4:5 kırpılır (yüz büyür),
    # kaynakta gömülü altyazı varsa bizim altyazı kapatılır (çift altyazı olmasın, 9 Ara 2026)
    lay = json.load(open(os.path.join(d, 'layout.json'), encoding='utf8')) if os.path.exists(os.path.join(d, 'layout.json')) else {}
    crop = ''
    if lay.get('aspect'):
        ch = int(sh * lay.get('keep_h', 1)) // 2 * 2  # keep_h 0.82: alttaki gömülü altyazı kadraj dışı kalır
        cw = int(ch * lay['aspect']) // 2 * 2
        cx0 = max(0, min(sw - cw, int(sw * lay.get('cx', 0.5) - cw / 2)))
        crop = f'crop={cw}:{ch}:{cx0}:0,'
        vh = int(W * ch / cw) // 2 * 2
    fontsdir = os.path.join(ROOT, 'scripts', 'fonts').replace('\\', '/')
    for p in picks:
        if only and str(p['no']) not in only:
            continue
        n = p['no']; st, en = p['start'], p['end']
        wav = os.path.join(out, f'a_{n}.wav')
        subprocess.run([ff(), '-v', 'error', '-y', '-ss', str(st), '-to', str(en), '-i', src, '-vn', '-ac', '1', '-ar', '16000', wav], check=True)
        wj = os.path.join(d, 'words.json')
        if os.path.exists(wj):
            words = [(a - st, b - st, t) for a, b, t in json.load(open(wj, encoding='utf8')) if a >= st - 0.05 and a < en - 0.05 and b <= en + 0.3]
        else:
            words = words_of(wav)
        fx = {'kambuca': 'Kamboçya', 'kambucu': 'Kamboçya', 'kamboça': 'Kamboçya', 'kambuçya': 'Kamboçya', 'gerel': 'genel', 'yükse': 'yükseğe'}
        fp = os.path.join(d, 'fixes.json')  # videoya özel ASR düzeltmeleri {yanlış: doğru}
        if os.path.exists(fp):
            fx.update({k.lower(): v for k, v in json.load(open(fp, encoding='utf8')).items()})
        def fix(t):
            for k, v in fx.items():  # kelime başında eşleşir, ek ve noktalama korunur (Duvasya'da -> Doğu Asya'da)
                if t.lower().startswith(k):
                    return v + t[len(k):]
            return t
        words = [(a, b, fix(t)) for a, b, t in words]
        merged = []  # "9" + "'u" ve "200" + "-250" gibi kopuk parçaları birleştir
        for w in words:
            if merged and re.match(r"^['’\-]", w[2]):
                a, b, t = merged[-1]; merged[-1] = (a, w[1], t + w[2])
            else:
                merged.append(w)
        words = merged
        ass = os.path.join(out, f'c_{n}.ass'); make_ass(words, ass, (H + vh) // 2 + 60)
        png = os.path.join(out, f'f_{n}.png'); frame_png(p['hook'], vh, png)
        mp4 = os.path.join(out, f'clip_{n}.mp4')
        ass_ff = ass.replace('\\', '/').replace(':', '\\:')
        fd = fontsdir.replace(':', '\\:')
        fc = (f"color=c=0x101B30:s={W}x{H}:r=30[bg];[0:v]{crop}scale={W}:{vh},setsar=1[v];[bg][v]overlay=0:{(H - vh) // 2}:shortest=1[b];" +
              (f"[b][1:v]overlay=0:0[o];[o]scale=720:1280,format=yuv420p[vo];" if lay.get('nosubs') else
                 f"[b][1:v]overlay=0:0[o];[o]subtitles='{ass_ff}':fontsdir='{fd}',scale=720:1280,format=yuv420p[vo];") +
              "[0:a]loudnorm=I=-14:TP=-1.5:LRA=11[ao]")
        subprocess.run([ff(), '-v', 'error', '-y', '-ss', str(st), '-to', str(en), '-i', src, '-loop', '1', '-i', png,
                        '-filter_complex', fc, '-map', '[vo]', '-map', '[ao]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '21',
                        '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', mp4], check=True)
        subprocess.run([ff(), '-v', 'error', '-y', '-ss', '1.5', '-i', mp4, '-frames:v', '1', '-q:v', '3', os.path.join(out, f'cover_{n}.jpg')], check=True)
        os.remove(wav)
        print('hazır', mp4, f'{en - st:.0f}s', len(words), 'kelime')


if __name__ == '__main__':
    cmd, d = sys.argv[1], sys.argv[2]
    if cmd == 'prep':
        prep(d)
    elif cmd == 'pick':
        pick(d, int(sys.argv[3]) if len(sys.argv) > 3 else 4)
    else:
        render(d, sys.argv[3:] or None)
