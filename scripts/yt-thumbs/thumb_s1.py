"""s1 kapak stili (9 Aralık 2026 onaylı): AI sinematik sahne, solda üst satır + sarı çizgi, 2 satır Montserrat 900.
Kullanım: python thumb_s1.py bg.png out.jpg "ÜST" "SATIR1" "SATIR2" [yüz_x yüz_y (0-1)] [incelt=0.05] [dil: ru/zh/ar/en/es]"""
import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
H0 = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H0)
from slim import slim
FONT = os.path.join(H0, '..', 'fonts', 'Montserrat-VF.ttf'); YEL = (255, 205, 56)
bg, out, top, l1, l2 = sys.argv[1:6]
im = Image.open(bg).convert('RGB').resize((1280, 720), Image.LANCZOS)
if len(sys.argv) > 7:
    fx, fy = float(sys.argv[6]), float(sys.argv[7]); k = float(sys.argv[8]) if len(sys.argv) > 8 else 0.05
    z = slim(im.convert('RGBA'), k, 720 * fy, 720 * 0.36, 1280 * fx); im.paste(z.convert('RGB'), (0, 0), z.getchannel('A'))
    c = int((1280 - 1280 * fx) * k) + 4; im = im.crop((0, 0, 1280 - c, round(720 * (1280 - c) / 1280))).resize((1280, 720), Image.LANCZOS)  # kenar izi kalmasın
g = Image.new('L', im.size, 0); d = ImageDraw.Draw(g)
for x in range(800): d.line([(x, 0), (x, 720)], fill=int(205 * (1 - x / 800) ** 1.3))
im = Image.composite(Image.new('RGB', im.size, (4, 12, 24)), im, g)
LANG = sys.argv[9] if len(sys.argv) > 9 else 'tr'
def font(size, w):
    if LANG == 'ar': return ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', size)
    f = ImageFont.truetype(os.path.join(H0, 'fonts', 'NotoSansSC.ttf') if LANG == 'zh' else FONT, size); f.set_variation_by_axes([w]); return f
if LANG == 'ar':
    import arabic_reshaper; from bidi.algorithm import get_display
    top, l1, l2 = (get_display(arabic_reshaper.reshape(t)) for t in (top, l1, l2))
def fit(t, maxw, start, w):
    s = start
    while font(s, w).getlength(t) > maxw: s -= 2
    return font(s, w)
def txt(xy, t, f, col):
    global im
    sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).text((xy[0] + 4, xy[1] + 6), t, font=f, fill=(0, 0, 0, 230))
    im.paste(Image.new('RGB', im.size), (0, 0), sh.filter(ImageFilter.GaussianBlur(7)).getchannel('A'))
    ImageDraw.Draw(im).text(xy, t, font=f, fill=col)
f = fit(max(l1, l2, key=lambda t: font(100, 900).getlength(t)), 620 if LANG == 'ar' else 690, 150, 900); k = fit(top, 600, 52, 800); x = 60
y = (720 - (k.size + 26 + f.size * 2.1)) // 2
if LANG == 'ar':  # sağa yaslı
    R = 700
    ImageDraw.Draw(im).rectangle([R - 9, y + 4, R, y + k.size + 6], fill=YEL)
    txt((R - 24 - k.getlength(top), y), top, k, (255, 255, 255)); y += k.size + 22
    txt((R - f.getlength(l1), y), l1, f, (255, 255, 255)); txt((R - f.getlength(l2), y + f.size * 1.02), l2, f, YEL)
else:
    ImageDraw.Draw(im).rectangle([x, y + 4, x + 9, y + k.size + 6], fill=YEL)
    txt((x + 24, y), top, k, (255, 255, 255)); y += k.size + 22
    txt((x - 4, y), l1, f, (255, 255, 255)); txt((x - 4, y + f.size * 1.02), l2, f, YEL)
im.save(out, quality=92)
