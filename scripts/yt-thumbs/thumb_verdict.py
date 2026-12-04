"""'Karar' tarzı kapak (4 Ara 2026, aghN1bSRrMA için): gerçek video karesi, yüz sağda, solda koyu panel +
yeşil ✓ / kırmızı ✗ satırları. Eski Anton + sarı kutu şablonundan bilerek farklı (Montserrat Black).
Kullanım: python thumb_verdict.py <kare.png> <çıktı.jpg> <yüz_cx_oranı> <yüz_cy_oranı> [slim=0.06]"""
import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
from slim import slim

HERE = os.path.dirname(os.path.abspath(__file__))
MONT = os.path.join(HERE, '..', 'fonts', 'Montserrat-VF.ttf')
W, H = 1280, 720
PA = int(os.environ.get('PANEL', 220))  # sol panel opaklığı; AI arka planında ~170

def font(size, w='Black'):
    f = ImageFont.truetype(MONT, size); f.set_variation_by_name(w); return f

def make(src, out, fcx, fcy, k=0.06, lines=None):
    lines = lines or dict(top="KAMBOÇYA'DA", yes='KİM YAŞAR', no='KİM DAYANAMAZ', tag='6 AY SONRA DÜRÜST CEVAP')
    im = Image.open(src).convert('RGBA')
    sw, sh = im.size
    im = slim(im, k, cy=sh * fcy, ry=sh * 0.22, cx=sw * fcx)
    # yüzü kapağın sağ %70'ine taşı, hafif yakınlaştır
    z = 1.0; im = im.resize((int(sw * W / sw * z), int(sh * W / sw * z)), Image.LANCZOS)
    fx, fy = fcx * im.width, fcy * im.height
    ox = int(W * 0.75 - fx); oy = int(H * 0.44 - fy)
    oy = min(0, max(H - im.height, oy))
    bg = im.resize((W, H)).filter(ImageFilter.GaussianBlur(30)); bg.alpha_composite(im, (ox, oy))
    bg = ImageEnhance.Contrast(ImageEnhance.Color(bg.convert('RGB')).enhance(1.12)).enhance(1.08)
    bg = ImageEnhance.Brightness(bg).enhance(1.12).convert('RGBA')
    # sol koyu panel: yumuşak geçişli
    sh_ = Image.new('L', (W, H), 0); d = ImageDraw.Draw(sh_)
    for x in range(W):
        a = PA if x < 460 else max(0, int(PA * (1 - (x - 460) / 300)))
        d.line([(x, 0), (x, H)], fill=a)
    dark = Image.new('RGBA', (W, H), (12, 14, 20, 255)); dark.putalpha(sh_)
    bg.alpha_composite(dark)
    d = ImageDraw.Draw(bg)
    X = 56; DY = 75
    # üst etiket: Kamboçya bayrağı renkleri şeridi + metin
    ft = font(56)
    d.text((X, 70 + DY), lines['top'], font=ft, fill=(255, 255, 255))
    for i, c in enumerate([(3, 46, 161), (224, 0, 37), (3, 46, 161)]):
        d.rectangle([X + i * 40, 50 + DY, X + i * 40 + 40, 58 + DY], fill=c)
    def row(y, ok, text):
        f = font(62)
        tw = d.textlength(text, font=f)
        col = (34, 177, 92) if ok else (226, 46, 46)
        r = 46; cx, cy = X + r, y + 50
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col, outline=(255, 255, 255), width=5)
        if ok:
            d.line([(cx - 22, cy + 2), (cx - 6, cy + 18), (cx + 24, cy - 16)], fill='white', width=11, joint='curve')
        else:
            d.line([(cx - 17, cy - 17), (cx + 17, cy + 17)], fill='white', width=11)
            d.line([(cx - 17, cy + 17), (cx + 17, cy - 17)], fill='white', width=11)
        d.text((X + 2 * r + 22, y + 8), text, font=f, fill=(255, 255, 255), stroke_width=3, stroke_fill=(0, 0, 0))
        return tw
    row(175 + DY, True, lines['yes'])
    row(300 + DY, False, lines['no'])
    # alt etiket
    fs = font(34, 'ExtraBold'); tw = d.textlength(lines['tag'], font=fs)
    d.rounded_rectangle([X, 455 + DY, X + tw + 40, 515 + DY], radius=12, fill=(255, 196, 0))
    d.text((X + 20, 466 + DY), lines['tag'], font=fs, fill=(20, 20, 20))
    bg.convert('RGB').save(out, quality=92)

if __name__ == '__main__':
    a = sys.argv
    make(a[1], a[2], float(a[3]), float(a[4]), float(a[5]) if len(a) > 5 else 0.06)
