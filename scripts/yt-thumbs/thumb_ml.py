"""Genel dile özel kapak üretici (1 Aralık 2026). Yazısız arka plan + yüz inceltme + sol gradyan + 3 satır (üst, büyük, rozet).
Kullanım: python thumb_ml.py <config.json> <çıktı_klasörü>
config: {"bg": "yol", "id": "videoId", "face": [cx_oran, cy_oran, ry_oran], "slim": 0.07, "maxw": 560,
         "langs": {"tr": {"top": "...", "big": "...", "badge": "..."}, ...}}
Fontlar: Latin Anton, Kiril Impact (Anton'da Kiril yok), Çince Noto Sans SC Black, Arapça arialbd + reshaper/bidi."""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageOps
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slim import slim
from thumb_multilang import fit, shape

FD = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts')
FONTS = {'ru': dict(font='C:/Windows/Fonts/impact.ttf'), 'zh': dict(font=os.path.join(FD, 'NotoSansSC.ttf'), var='Black'),
         'ar': dict(font='C:/Windows/Fonts/arialbd.ttf')}
LATIN = dict(font=os.path.join(FD, 'Anton.ttf'))
W, H = 1280, 720


def base(cfg):
    im = ImageOps.fit(Image.open(cfg['bg']).convert('RGBA'), (W, H), Image.LANCZOS)
    cx, cy, ry = cfg['face']
    sl = slim(im, cfg.get('slim', 0.07), cy=H * cy, ry=H * ry, cx=W * cx)
    yy, xx = np.mgrid[0:H, 0:W]
    a = np.clip(1.6 - np.sqrt(((xx - W * cx) / 300.0) ** 2 + ((yy - H * cy) / 330.0) ** 2) * 1.6, 0, 1)
    out = np.asarray(im, np.float32) * (1 - a[..., None]) + np.asarray(sl, np.float32) * a[..., None]
    img = Image.fromarray(out.astype(np.uint8), 'RGBA')
    g = np.clip(0.80 - np.arange(W) / 760.0, 0, 0.80)
    shade = Image.fromarray((np.tile(g, (H, 1)) * 255).astype(np.uint8))
    img.alpha_composite(Image.merge('RGBA', [Image.new('L', (W, H), 0)] * 3 + [shade]))
    return img


def make(img, lang, t, out, maxw):
    c = dict(FONTS.get(lang, LATIN)); im = img.copy(); d = ImageDraw.Draw(im)
    top, big, badge = (shape(t[k], lang) for k in ('top', 'big', 'badge'))
    y = 120
    f = fit(c, top, 130, maxw, 12); d.text((52, y), top, font=f, fill='white', stroke_width=12, stroke_fill='black', anchor='lt')
    y += f.getbbox(top)[3] + 18
    f = fit(c, big, 150, maxw + 20, 12); d.text((52, y), big, font=f, fill=(250, 204, 21), stroke_width=12, stroke_fill='black', anchor='lt')
    y += f.getbbox(big)[3] + 36
    f = fit(c, badge, 60, maxw - 40, 3); tw = f.getlength(badge); pw, ph = int(tw + 56), 92
    lay = Image.new('RGBA', (pw + 14, ph + 14), (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
    ld.rounded_rectangle((12, 12, pw + 12, ph + 12), 16, fill='black'); ld.rounded_rectangle((0, 0, pw, ph), 16, fill=(220, 38, 38), outline='black', width=6)
    ld.text((pw / 2, ph / 2 + 2), badge, font=f, fill='white', anchor='mm', stroke_width=3, stroke_fill='black')
    im.alpha_composite(lay.rotate(2, expand=True, resample=Image.BICUBIC), (46, int(y)))
    im.convert('RGB').save(out, quality=92)


if __name__ == '__main__':
    cfg = json.load(open(sys.argv[1], encoding='utf8')); od = sys.argv[2]
    os.makedirs(od, exist_ok=True)
    b = base(cfg)
    for l, t in cfg['langs'].items():
        make(b, l, t, os.path.join(od, f"{cfg['id']}-{l}.jpg"), cfg.get('maxw', 560))
        print('ok', l)
