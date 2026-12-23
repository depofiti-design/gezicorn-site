# Kaydırmalı IG postu v2 (23 Ara 2026). Kullanıcının gönderdiği keşfet örneklerine göre: koyu degrade zemin, Fluent 3D ikon
# (assets/emoji3d, Microsoft fluentui-emoji MIT), renkli bilgi satırları, kapakta sarı vurgu, son slaytta "Kaydet" çağrısı.
# Kullanım: python carousel-v2.py spec.json out_dir   -> out_dir/01.jpg..NN.jpg (1080x1350)
# spec: {theme:"teal|night|wine", slides:[{type:cover|rows|qa|outro, ...}]}  ayrıntı: scripts/notlar/carousel-v2.md
import importlib.util, json, os, sys
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('si', os.path.join(HERE, 'social-image.py'))
si = importlib.util.module_from_spec(sp); sp.loader.exec_module(si)
font = si.font
ROOT = si.ROOT
W, H = 1080, 1350
WHITE = (255, 255, 255); SAND = (250, 204, 21); ORANGE = (249, 115, 22); INK = (17, 24, 39)
SOFT = (214, 226, 232)
THEMES = {
    'teal': ((8, 30, 46), (12, 92, 96)),
    'night': ((14, 22, 64), (22, 96, 128)),
    'wine': ((24, 14, 40), (96, 22, 48)),
}
TONES = {  # satır kartı renkleri
    'dark': ((255, 255, 255, 30), WHITE, (220, 225, 235)),
    'red': ((214, 48, 49, 255), WHITE, (255, 222, 222)),
    'green': ((22, 163, 74, 255), WHITE, (220, 252, 231)),
    'yellow': ((250, 204, 21, 255), INK, (66, 56, 10)),
    'orange': ((249, 115, 22, 255), WHITE, (255, 236, 220)),
    'white': ((255, 255, 255, 240), INK, (75, 85, 99)),
}


def tr_up(s):
    return s.replace('i', 'İ').replace('ı', 'I').upper()


def emoji(name, side):
    p = os.path.join(ROOT, 'assets', 'emoji3d', name + '.png')
    return Image.open(p).convert('RGBA').resize((side, side), Image.LANCZOS)


def paste_icon(im, name, cx, cy, side, shadow=True):
    ic = emoji(name, side)
    if shadow:
        sh = Image.new('RGBA', im.size, (0, 0, 0, 0))
        a = ic.split()[3].point(lambda v: int(v * 0.45))
        blk = Image.new('RGBA', ic.size, (0, 0, 0, 255)); blk.putalpha(a)
        sh.paste(blk, (cx - side // 2, cy - side // 2 + side // 10), blk)
        im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(side // 9)))
    im.alpha_composite(ic, (cx - side // 2, cy - side // 2))


def wrap(d, text, f, maxw):
    out, line = [], ''
    for w in text.split():
        t = (line + ' ' + w).strip()
        if d.textlength(t, font=f) <= maxw or not line: line = t
        else: out.append(line); line = w
    if line: out.append(line)
    return out


def fit_lines(d, text, size, maxw, maxlines, wght=800, minsize=30):
    while size >= minsize:
        f = font(size, wght); ls = wrap(d, text, f, maxw)
        if len(ls) <= maxlines and all(d.textlength(l, font=f) <= maxw for l in ls): return f, ls
        size -= 2
    f = font(minsize, wght); return f, wrap(d, text, f, maxw)


def center_text(d, lines, f, y, fill, gap=1.12):
    lh = int(f.size * gap)
    for i, l in enumerate(lines):
        d.text((W // 2, y + i * lh), l, font=f, fill=fill, anchor='mt')
    return y + len(lines) * lh


def rrect(im, box, r, fill):
    lay = Image.new('RGBA', im.size, (0, 0, 0, 0))
    ImageDraw.Draw(lay).rounded_rectangle(box, r, fill=fill)
    im.alpha_composite(lay)


def pill(im, d, text, cx, y, f, bg, fg, padx=34, h=None):
    tw = d.textlength(text, font=f); h = h or int(f.size * 1.9)
    rrect(im, (cx - tw / 2 - padx, y, cx + tw / 2 + padx, y + h), h // 2, bg)
    d.text((cx, y + h / 2), text, font=f, fill=fg, anchor='mm')
    return y + h


def background(theme):
    top, bot = THEMES[theme]
    bg = Image.new('RGB', (W, H)); px = bg.load()
    for y in range(H):
        t = y / (H - 1)
        c = tuple(int(top[k] + (bot[k] - top[k]) * t) for k in range(3))
        for x in range(W): px[x, y] = c
    im = bg.convert('RGBA')
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))  # üstte hafif ışık, düz görünmesin
    ImageDraw.Draw(glow).ellipse((W * 0.1, -H * 0.35, W * 0.9, H * 0.35), fill=(255, 255, 255, 22))
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(120)))
    return im


def footer(im, d, i, n):
    f = font(26, 600)
    d.text((60, H - 52), '@gezicorn', font=f, fill=(255, 255, 255, 200), anchor='lm')
    d.text((W - 60, H - 52), f'{i}/{n}', font=f, fill=(255, 255, 255, 200), anchor='rm')
    gap = 18; x0 = W // 2 - (n - 1) * gap // 2
    for k in range(n):
        r = 6 if k == i - 1 else 4
        d.ellipse((x0 + k * gap - r, H - 52 - r, x0 + k * gap + r, H - 52 + r),
                  fill=SAND if k == i - 1 else (255, 255, 255, 110))


def s_cover(im, d, s):
    paste_icon(im, s['icon'], W // 2, 250, 240)
    y = 420
    if s.get('kicker'):
        y = pill(im, d, tr_up(s['kicker']), W // 2, y, font(30, 800), ORANGE + (255,), WHITE) + 34
    for part in s['title']:  # [{t:"...", hl:bool}]
        f, ls = fit_lines(d, tr_up(part['t']), 104 if part.get('hl') else 80, W - 140, 2)
        y = center_text(d, ls, f, y, SAND if part.get('hl') else WHITE, 1.08) + 6
    if s.get('sub'):
        f, ls = fit_lines(d, s['sub'], 40, W - 200, 2, 600)
        y = center_text(d, ls, f, y + 26, SOFT, 1.25)
    if s.get('badge'):
        y = pill(im, d, s['badge'], W // 2, y + 36, font(36, 800), (214, 48, 49, 255), WHITE)
    pill(im, d, s.get('pill', 'Kaydır  →'), W // 2, max(y + 50, H - 230), font(34, 800), (255, 255, 255, 255), INK)


def s_rows(im, d, s):
    paste_icon(im, s['icon'], W // 2, 125, 130)
    f, ls = fit_lines(d, s['title'], 68, W - 120, 2)
    y = center_text(d, ls, f, 210, WHITE, 1.08)
    if s.get('sub'):
        f2, ls2 = fit_lines(d, s['sub'], 34, W - 140, 2, 500)
        y = center_text(d, ls2, f2, y + 8, SOFT, 1.2)
    rows = s['rows']; n = len(rows)
    bottom = H - (210 if s.get('note') else 130)
    gap = 22; rh = min(190, (bottom - (y + 40) - gap * (n - 1)) // n)
    y += 40
    y += max(0, (bottom - y - (n * rh + (n - 1) * gap)) // 2)  # az satırda dikey ortala
    for r in rows:
        bg, fg, lab = TONES[r.get('tone', 'dark')]
        rrect(im, (70, y, W - 70, y + rh), 30, bg)
        paste_icon(im, r['icon'], 70 + 30 + 44, y + rh // 2, 88, shadow=False)
        tx = 70 + 30 + 88 + 30; maxw = W - 70 - 30 - tx
        if r.get('label'):
            fl = font(30, 600); fv, lv = fit_lines(d, r['value'], 48, maxw, 1)
            d.text((tx, y + rh // 2 - 8), r['label'], font=fl, fill=lab, anchor='ls')
            d.text((tx, y + rh // 2 + 10), lv[0], font=fv, fill=fg, anchor='lt')
        else:
            fv, lv = fit_lines(d, r['value'], 44, maxw, 2)
            lh = int(fv.size * 1.15); yy = y + rh // 2 - lh * len(lv) // 2
            for k, l in enumerate(lv): d.text((tx, yy + k * lh), l, font=fv, fill=fg, anchor='lt')
        y += rh + gap
    if s.get('note'):
        f, ls = fit_lines(d, s['note'], 34, W - 220, 1, 800)
        pill(im, d, ls[0], W // 2, H - 180, f, SAND + (255,), INK)


def s_qa(im, d, s):
    # içerik yüksekliği önce ölçülür, sonra dikey ortalanır (alt yarı boş kalmasın)
    def lay(y, draw):
        isz = 220
        if draw: paste_icon(im, s['icon'], W // 2, y + isz // 2, isz)
        y += isz + 30
        if s.get('num'):
            if draw:
                d.ellipse((W // 2 - 34, y, W // 2 + 34, y + 68), fill=SAND)
                d.text((W // 2, y + 34), str(s['num']), font=font(40, 800), fill=INK, anchor='mm')
            y += 96
        f, ls = fit_lines(d, s['title'], 80, W - 150, 3)
        y = (center_text(d, ls, f, y, WHITE, 1.1) if draw else y + len(ls) * int(f.size * 1.1)) + 24
        if draw: d.rounded_rectangle((W // 2 - 50, y, W // 2 + 50, y + 8), 4, fill=SAND)
        y += 44
        f, ls = fit_lines(d, s['body'], 44, W - 170, 5, 500)
        y = center_text(d, ls, f, y, SOFT, 1.32) if draw else y + len(ls) * int(f.size * 1.32)
        if s.get('say'):  # örnek cevap kartı
            y += 46
            fl = font(30, 700); fv, lv = fit_lines(d, s['say'], 46, W - 260, 2)
            lh = int(fv.size * 1.18); h = 70 + len(lv) * lh + 34
            if draw:
                rrect(im, (90, y, W - 90, y + h), 34, (255, 255, 255, 240))
                d.text((W // 2, y + 30), s.get('say_label', 'ÖRNEK CEVAP'), font=fl, fill=(46, 160, 90), anchor='mt')
                for k, l in enumerate(lv): d.text((W // 2, y + 76 + k * lh), l, font=fv, fill=INK, anchor='mt')
            y += h
        return y
    top, bottom = 70, H - 110
    hgt = lay(0, False)
    lay(top + max(0, (bottom - top - hgt) // 2), True)


def s_outro(im, d, s):
    paste_icon(im, s.get('icon', 'bookmark'), W // 2, 170, 170)
    f, ls = fit_lines(d, s.get('title', 'Kaydet, lazım olur'), 84, W - 120, 2)
    y = center_text(d, ls, f, 290, WHITE, 1.08) + 40
    for r in s.get('checks', []):
        h = 104
        rrect(im, (90, y, W - 90, y + h), h // 2, (255, 255, 255, 240))
        paste_icon(im, r['icon'], 90 + 30 + 32, y + h // 2, 64, shadow=False)
        fv, lv = fit_lines(d, r['t'], 36, W - 90 - 30 - 200, 1)
        d.text((90 + 30 + 64 + 26, y + h // 2), lv[0], font=fv, fill=INK, anchor='lm')
        y += h + 20
    y = pill(im, d, s.get('cta', 'Kaydet  ·  Arkadaşına gönder'), W // 2, y + 24, font(36, 800), ORANGE + (255,), WHITE)
    f = font(34, 700)
    d.text((W // 2, y + 56), 'Detaylı rehber: gezicorn.com', font=f, fill=SAND, anchor='mm')
    if s.get('disclaimer'):
        f, ls = fit_lines(d, s['disclaimer'], 24, W - 200, 2, 500)
        center_text(d, ls, f, H - 150, (200, 210, 220), 1.25)


DRAW = {'cover': s_cover, 'rows': s_rows, 'qa': s_qa, 'outro': s_outro}


def render(spec, out):
    os.makedirs(out, exist_ok=True); n = len(spec['slides'])
    for i, s in enumerate(spec['slides'], 1):
        im = background(s.get('theme', spec.get('theme', 'teal'))); d = ImageDraw.Draw(im)
        DRAW[s['type']](im, d, s); footer(im, d, i, n)
        im.convert('RGB').save(os.path.join(out, f'{i:02d}.jpg'), quality=92)
    print('ok', n, '->', out)


def render_fb(spec, out_file):
    # Facebook tek görsel: sadece kapak, 'Kaydır' yerine açıklamaya yönlendirme, sayfa noktası yok.
    s = dict(spec['slides'][0]); s['pill'] = spec.get('fb_pill', 'Detaylar açıklamada  ↓')
    im = background(s.get('theme', spec.get('theme', 'teal'))); d = ImageDraw.Draw(im)
    s_cover(im, d, s); f = font(26, 600)
    d.text((60, H - 52), '@gezicorn', font=f, fill=(255, 255, 255, 200), anchor='lm')
    d.text((W - 60, H - 52), 'gezicorn.com', font=f, fill=(255, 255, 255, 200), anchor='rm')
    im.convert('RGB').save(out_file, quality=92); print('ok fb ->', out_file)


if __name__ == '__main__':
    spec = json.load(open(sys.argv[1], encoding='utf-8'))
    if len(sys.argv) > 3 and sys.argv[3] == '--fb': render_fb(spec, sys.argv[2])
    else: render(spec, sys.argv[2])
