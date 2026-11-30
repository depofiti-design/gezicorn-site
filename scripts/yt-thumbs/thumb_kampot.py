"""Kampot (aD0hZnbN9AY) dile özel kapaklar (29 Kasım 2026). Kaynak: kapak yazısız hali (eski yazı maskelenip inpaint),
yüz inceltme (kullanıcı isteği), sol koyu gradyan + dil yazısı. Kullanım: python thumb_kampot.py <clean.jpg> <çıktı_klasörü> [tr,en,...]"""
import os, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from slim import slim
from thumb_multilang import font, fit, shape

FD = 'C:/Users/Lenovo/AppData/Local/Temp/claude/59f50460aba3ffef/bb0df116-b6ee-4634-a4b7-6ed950618d15/scratchpad/pp/'
L = {
    'tr': dict(top="KAMPOT'TA", big='BİR GÜN!', badge='EMEKLİ CENNETİ', font=FD + 'Anton.ttf'),
    'en': dict(top='ONE DAY IN', big='KAMPOT!', badge='RETIREE PARADISE', font=FD + 'Anton.ttf'),
    'ru': dict(top='ОДИН ДЕНЬ', big='В КАМПОТЕ!', badge='РАЙ ДЛЯ ПЕНСИОНЕРОВ', font='C:/Windows/Fonts/impact.ttf'),
    'es': dict(top='UN DÍA EN', big='¡KAMPOT!', badge='PARAÍSO PARA JUBILADOS', font=FD + 'Anton.ttf'),
    'zh': dict(top='在贡布', big='的一天！', badge='退休天堂', font=FD + 'NotoSansSC.ttf', var='Black'),
    'ar': dict(top='يوم في', big='كامبوت!', badge='جنة المتقاعدين', font='C:/Windows/Fonts/arialbd.ttf'),
}


def base(src):
    im = cv2.imread(src)
    h, w = im.shape[:2]
    box = np.zeros((h, w), np.uint8); box[140:400, 40:560] = 255
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    txt = (((hsv[..., 2] > 200) & (hsv[..., 1] < 60)) | ((hsv[..., 0] > 18) & (hsv[..., 0] < 35) & (hsv[..., 1] > 150)) | (hsv[..., 2] < 45))
    m = (txt.astype(np.uint8) * 255) & box
    m = cv2.dilate(m, np.ones((9, 9), np.uint8), 2)
    clean = cv2.inpaint(im, m, 9, cv2.INPAINT_NS)
    # inpaint izini yumuşat: maske bölgesini bulanık sürümle tüy geçişli karıştır
    soft = cv2.GaussianBlur(cv2.dilate(m, np.ones((25, 25), np.uint8)), (0, 0), 14).astype(np.float32)[..., None] / 255
    clean = (clean * (1 - soft) + cv2.GaussianBlur(clean, (0, 0), 9) * soft).astype(np.uint8)
    pil = Image.fromarray(cv2.cvtColor(clean, cv2.COLOR_BGR2RGB)).convert('RGBA')
    # yüz inceltme: tam görüntü, yumuşak elips maske (dikiş olmasın)
    sl = slim(pil, 0.07, cy=390, ry=240, cx=728)
    yy, xx = np.mgrid[0:h, 0:w]
    a = np.clip(1.6 - np.sqrt(((xx - 728) / 300.0) ** 2 + ((yy - 380) / 330.0) ** 2) * 1.6, 0, 1)
    out = np.asarray(pil, np.float32) * (1 - a[..., None]) + np.asarray(sl, np.float32) * a[..., None]
    img = Image.fromarray(out.astype(np.uint8), 'RGBA')
    # sol koyu gradyan (inpaint izini ve okunurluğu çözer)
    g = np.clip(0.86 - np.arange(w) / 690.0, 0, 0.86)
    shade = Image.fromarray((np.tile(g, (h, 1)) * 255).astype(np.uint8))
    img.alpha_composite(Image.merge('RGBA', [Image.new('L', (w, h), 0)] * 3 + [shade]))
    return img


def make(img, lang, out):
    c = L[lang]; im = img.copy(); d = ImageDraw.Draw(im)
    top, big, badge = (shape(c[k], lang) for k in ('top', 'big', 'badge'))
    f = fit(c, top, 150, c.get('maxw', 520), 12); d.text((52, 150), top, font=f, fill='white', stroke_width=12, stroke_fill='black', anchor='lt')
    y2 = 150 + f.getbbox(top)[3] + 18
    f = fit(c, big, 160, c.get('maxw', 540), 12); d.text((52, y2), big, font=f, fill=(250, 204, 21), stroke_width=12, stroke_fill='black', anchor='lt')
    y3 = y2 + f.getbbox(big)[3] + 34
    f = fit(c, badge, 64, 500, 3); tw = f.getlength(badge); pw, ph = int(tw + 56), 96
    lay = Image.new('RGBA', (pw + 14, ph + 14), (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
    ld.rounded_rectangle((12, 12, pw + 12, ph + 12), 16, fill='black'); ld.rounded_rectangle((0, 0, pw, ph), 16, fill=(249, 115, 22), outline='black', width=6)
    ld.text((pw / 2, ph / 2 + 2), badge, font=f, fill='white', anchor='mm', stroke_width=3, stroke_fill='black')
    im.alpha_composite(lay.rotate(2, expand=True, resample=Image.BICUBIC), (46, int(y3)))
    im.convert('RGB').save(out, quality=92)
    print('ok', out, os.path.getsize(out) // 1024, 'KB')


if __name__ == '__main__':
    src, od = sys.argv[1], sys.argv[2]
    langs = sys.argv[3].split(',') if len(sys.argv) > 3 else list(L)
    os.makedirs(od, exist_ok=True)
    b = base(src)
    for l in langs:
        make(b, l, os.path.join(od, f'aD0hZnbN9AY-{l}.jpg'))
