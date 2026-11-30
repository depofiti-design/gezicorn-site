import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps
sys.path.insert(0, '.')
from slim import slim
W, H = 1280, 720
src, out = sys.argv[1], sys.argv[2]
im = ImageOps.fit(Image.open(src).convert('RGB'), (W, H), Image.LANCZOS).convert('RGBA')
# yüz inceltme: tüm görüntüde, yüz merkezli; yumuşak elips maske ile sadece yüz çevresine uygula
fcx = float(sys.argv[3]) * W if len(sys.argv) > 3 else W * 0.70
sl = slim(im, 0.10, cy=H * 0.52, ry=H * 0.20, cx=fcx)
mask = Image.new('L', (W, H), 0); ImageDraw.Draw(mask).ellipse((fcx - 260, H * 0.15, fcx + 260, H * 0.92), fill=255)
im = Image.composite(sl, im, mask.filter(ImageFilter.GaussianBlur(30)))
g = Image.new('L', (W, 1)); [g.putpixel((x, 0), int(190 * max(0, 1 - x / 720))) for x in range(W)]
im.alpha_composite(Image.merge('RGBA', [Image.new('L', (W, H), 0)] * 3 + [g.resize((W, H))]))
d = ImageDraw.Draw(im)
A = 'Anton.ttf'
def T(t, size, xy, fill, st):
    d.text(xy, t, font=ImageFont.truetype(A, size), fill=fill, stroke_width=st, stroke_fill='black')
T("PHNOM PENH'DE", 92, (50, 40), 'white', 10)
T('6 AY', 250, (40, 125), (250, 204, 21), 14)
f = ImageFont.truetype(A, 70); txt = 'TÜM GERÇEKLER'; pw, ph = int(f.getlength(txt) + 60), 108
L = Image.new('RGBA', (pw + 16, ph + 16), (0, 0, 0, 0)); ld = ImageDraw.Draw(L)
ld.rounded_rectangle((12, 12, pw + 12, ph + 12), 16, fill='black'); ld.rounded_rectangle((0, 0, pw, ph), 16, fill=(249, 115, 22), outline='black', width=6)
ld.text((pw / 2, ph / 2 + 2), txt, font=f, fill='white', anchor='mm', stroke_width=3, stroke_fill='black')
im.alpha_composite(L.rotate(3, expand=True, resample=Image.BICUBIC), (52, 445))
f = ImageFont.truetype(A, 64); chip = 'AYDA ~300$'; cw = int(f.getlength(chip)) + 50
d.rounded_rectangle((60, 590, 60 + cw, 680), 14, fill='white', outline='black', width=5); d.text((60 + cw / 2, 636), chip, font=f, fill='black', anchor='mm')
im.convert('RGB').save(out, quality=92)
