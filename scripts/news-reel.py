# Haber foto-reel: tek foto + yavas zoom + sari/beyaz baslik + muzik (CC BY)
# python scripts/news-reel.py bg.jpg out.mp4 "SARI SATIR" "Beyaz satirlar..." muzik.mp3 [sure=9] [fx=0.5] [etiket]
import sys, os, subprocess, textwrap
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, FPS = 1080, 1920, 30
bg_p, out, yel, wht, mus = sys.argv[1:6]
dur = float(sys.argv[6]) if len(sys.argv) > 6 else 9
fx = float(sys.argv[7]) if len(sys.argv) > 7 else 0.5
tag = sys.argv[8] if len(sys.argv) > 8 else 'SON DAKİKA SEYAHAT'
F = os.path.join(ROOT, 'scripts/reels-v9/public/fonts/Bricolage.ttf')
def font(s, wt=800):
    f = ImageFont.truetype(F, s)
    try: f.set_variation_by_axes([wt])
    except Exception: pass
    return f

# foto: yuksekligi 1920*1.12 olacak sekilde olcekle, fx'e gore yatay kirp
src = Image.open(bg_p).convert('RGB')
BH = int(H * 1.12); BW = int(W * 1.12)
s = BH / src.height
big = src.resize((max(BW, int(src.width * s)), BH), Image.LANCZOS)
x0 = int((big.width - BW) * fx)
big = big.crop((x0, 0, x0 + BW, BH))

# ust katman: gradyan + logo + etiket + baslik + filigran
ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
g = Image.new('L', (1, H))
for y in range(H):
    t = max(0, (y - H * 0.38) / (H * 0.62))
    g.putpixel((0, y), int(235 * min(1, t ** 0.9)) if y > H * 0.38 else int(190 * max(0, 1 - y / 520)))
ov.paste(Image.new('RGBA', (W, H), (8, 12, 18, 255)), (0, 0), g.resize((W, H)))
d = ImageDraw.Draw(ov)
logo = Image.open(os.path.join(ROOT, 'brand/gezicorn-logo-seffaf-512.png')).convert('RGBA').resize((120, 120), Image.LANCZOS)
ov.alpha_composite(logo, (W // 2 - 60, 70))
d.text((W // 2, 205), 'gezicorn', font=font(44), fill='white', anchor='mt')
# baslik blogu (alttan yukari yerlestir)
fy, fw = font(76), font(66, 700)
yl = textwrap.wrap(yel.replace('i', 'İ').replace('ı', 'I').upper(), 20)
wl = textwrap.wrap(wht, 26)
lh_y, lh_w = 90, 80
blk = len(yl) * lh_y + 24 + len(wl) * lh_w
y = H - 300 - blk
tf = font(36, 800); tw = d.textlength(tag, font=tf)
d.rounded_rectangle((70, y - 92, 70 + tw + 44, y - 30), 31, fill=(255, 205, 40))
d.text((92, y - 61), tag, font=tf, fill=(15, 15, 15), anchor='lm')
for l in yl:
    d.text((70, y), l, font=fy, fill=(255, 210, 40), stroke_width=2, stroke_fill=(0, 0, 0)); y += lh_y
y += 24
for l in wl:
    d.text((70, y), l, font=fw, fill='white', stroke_width=2, stroke_fill=(0, 0, 0)); y += lh_w
d.text((W // 2, H - 150), 'gezicorn.com', font=font(40, 700), fill=(255, 255, 255, 200), anchor='mm')

# kareleri pipe et: yavas zoom 1.12 -> 1.0, baslik 0.4 s'de yumusak giris
n = int(dur * FPS)
cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
       '-ss', '3', '-i', mus, '-filter_complex', f'[1:a]afade=t=in:d=0.6,afade=t=out:st={dur-1.2}:d=1.2,volume=0.9[a]',
       '-map', '0:v', '-map', '[a]', '-t', str(dur), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
       '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out]
p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
for i in range(n):
    t = i / (n - 1)
    e = 1 - (1 - t) ** 2
    z = 1.12 - 0.12 * e
    cw, ch = int(W * z), int(H * z)
    ox, oy = (BW - cw) // 2, (BH - ch) // 2
    fr = big.crop((ox, oy, ox + cw, oy + ch)).resize((W, H), Image.BILINEAR).convert('RGBA')
    a = min(1, max(0, (i / FPS - 0.2) / 0.5))
    a = 1 - (1 - a) ** 3
    if a >= 1: o = ov
    else:
        o = ov.copy(); o.putalpha(ov.getchannel('A').point(lambda v: int(v * a)))
    fr.alpha_composite(o)
    p.stdin.write(fr.convert('RGB').tobytes())
p.stdin.close(); p.wait()
print('ok', out)
