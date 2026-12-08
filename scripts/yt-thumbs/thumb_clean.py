"""Sade, profesyonel kapak: AI arka plan + 2 satır büyük yazı, kutu/rozet yok.
Kullanım: python thumb_clean.py bg.png out.jpg "ÜST" "SATIR1" "SATIR2" [slim cx cy ry]"""
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from slim import slim
import os; F = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts') + os.sep
bg, out, top, l1, l2 = sys.argv[1:6]
im = Image.open(bg).convert('RGB').resize((1280, 720), Image.LANCZOS)
if len(sys.argv) > 6:
    k, cx, cy, ry = map(float, sys.argv[6:10]); im = slim(im.convert('RGBA'), k, cy, ry, cx).convert('RGB')
# sol tarafa yumuşak karartma
g = Image.new('L', (1280, 720), 0); d = ImageDraw.Draw(g)
for x in range(760):
    d.line([(x, 0), (x, 720)], fill=int(170 * (1 - x / 760) ** 1.6))
im = Image.composite(Image.new('RGB', im.size, (5, 10, 25)), im, g)
def T(text, size, font):
    f = ImageFont.truetype(F + font, size)
    return f
def draw(txt, f, xy, col, img):
    sh = Image.new('RGBA', img.size, 0); ImageDraw.Draw(sh).text((xy[0]+4, xy[1]+6), txt, font=f, fill=(0,0,0,200))
    sh = sh.filter(ImageFilter.GaussianBlur(8)); img.paste(sh, (0,0), sh)
    ImageDraw.Draw(img).text(xy, txt, font=f, fill=col)
def fitf(txt, font, maxw, start):
    s = start
    while ImageFont.truetype(F+font, s).getlength(txt) > maxw: s -= 4
    return ImageFont.truetype(F+font, s)
x = 64
fm = ImageFont.truetype(F + '../../fonts/Montserrat-VF.ttf', 40); 
try: fm.set_variation_by_name('ExtraBold')
except Exception: pass
f1 = fitf(l1, 'Anton.ttf', 600, 170); f2 = fitf(l2, 'Anton.ttf', 600, 170)
s = min(f1.size, f2.size); f1 = ImageFont.truetype(F+'Anton.ttf', s); f2 = f1
h = s * 1.08
y0 = 360 - (60 + 2 * h) / 2 + 10
draw(top, fm, (x+4, y0), (255,255,255), im)
ImageDraw.Draw(im).rectangle([x+4, y0+58, x+84, y0+64], fill=(255,210,63))
draw(l1, f1, (x, y0 + 70), (255,255,255), im)
draw(l2, f2, (x, y0 + 70 + h), (255,210,63), im)
im.save(out, quality=92)
