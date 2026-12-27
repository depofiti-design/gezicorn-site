"""Reel tanıtım hikâyesi: python mkstory.py n [n..] -> img/social/story-reel/sr-<n>-<slug>.jpg (kanca karesi t=KAPAK_T, vars. 1.6)"""
import json, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
F = os.path.join(HERE, 'public', 'fonts', 'Bricolage.ttf')
specs = {r['n']: r for r in json.load(open(os.path.join(HERE, 'specs.json'), encoding='utf8'))['reels']}
for a in sys.argv[1:]:
    n = int(a); s = specs[n]['slug']; fr = os.path.join(tempfile.gettempdir(), f'srf{n}.jpg')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', os.environ.get('KAPAK_T', '1.6'), '-i', os.path.join(HERE, 'out', f'reel-v10-{n}.mp4'), '-frames:v', '1', '-q:v', '2', fr], check=True)
    im = Image.open(fr).convert('RGB')
    bg = im.resize((1080, 1920)).filter(ImageFilter.GaussianBlur(30)).point(lambda v: int(v * 0.45))
    card = im.resize((864, 1536)); m = Image.new('L', card.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, 863, 1535), 48, fill=255)
    bg.paste(card, (108, 150), m)
    d = ImageDraw.Draw(bg); f1 = ImageFont.truetype(F, 62); f2 = ImageFont.truetype(F, 54)
    t = 'YENİ REEL'; w = d.textlength(t, font=f1); d.rounded_rectangle((540 - w / 2 - 36, 40, 540 + w / 2 + 36, 128), 44, fill=(255, 214, 10)); d.text((540, 84), t, font=f1, fill=(17, 17, 17), anchor='mm')
    t = 'Profilde izle'; w = d.textlength(t, font=f2); W = w + 60; x0 = 540 - W / 2
    d.rounded_rectangle((x0 - 44, 1730, x0 + W + 44, 1830), 50, fill=(255, 255, 255)); d.text((x0, 1780), t, font=f2, fill=(17, 17, 17), anchor='lm')
    tx = x0 + w + 24; d.polygon([(tx, 1760), (tx, 1800), (tx + 34, 1780)], fill=(230, 57, 70))
    out = os.path.join(ROOT, 'img', 'social', 'story-reel', f'sr-{n}-{s}.jpg'); bg.save(out, quality=88); print('ok', out)
