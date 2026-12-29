# Instagram hikaye (Story) formatlari - kullanici 4 Kasim 2026: "hikayelerini daha anlamli bisiyler yap, 5 tane format ayarla".
# Eskiden daily-social.js tek bir hikaye duzeni kullaniyordu (build_story, social-image.py). Bu dosya 5 FARKLI, birbirinden
# gorsel olarak ayrisan duzen tanimliyor; hepsi ayni marka dilini (gz brand renkleri, Bricolage font, assets/3d/*.webp
# claymorphism nesneler, insan yok) kullaniyor. Onizleme icin: python story-formats.py preview (orneklerle 5 jpg uretir).
import importlib.util, math, os, sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
spec_ = importlib.util.spec_from_file_location('social_image', os.path.join(HERE, 'social-image.py'))
si = importlib.util.module_from_spec(spec_)
spec_.loader.exec_module(si)
font, gradient, wrap, fit, header, chip, visual = si.font, si.gradient, si.wrap, si.fit, si.header, si.chip, si.visual
CREAM, SAND, ORANGE, NAVY, TEAL, SOFT = si.CREAM, si.SAND, si.ORANGE, si.NAVY, si.TEAL, si.SOFT
ROOT = si.ROOT
LOGO = Image.open(os.path.join(ROOT, 'brand', 'gezicorn-logo-seffaf-512.png')).convert('RGBA')
W, H = 1080, 1920
RED = (156, 59, 44)  # gumruk damgasi kirmizisi, site paletinde zaten var


def obj3d(name, side):
    o = Image.open(os.path.join(ROOT, 'assets', '3d', name + '.webp')).convert('RGBA')
    return o.resize((side, side), Image.LANCZOS)


def base(center_header=True):
    im = gradient(W, H).convert('RGBA')
    header(im, LOGO, center=center_header)
    return im, ImageDraw.Draw(im)


def footer_cta(d, text='Yazının tamamı: ', site='gezicorn.com'):
    # Kullanici 17 Aralik 2026: site adresi hikayede yazi olarak gorunsun (link sticker degil, API zaten ekleyemiyor).
    f = font(42, 800, 24)
    w1, w2 = d.textlength(text, font=f), d.textlength(site, font=f)
    x = (W - w1 - w2) / 2
    d.text((x, H - 90), text, font=f, fill=SAND, anchor='lm')
    d.text((x + w1, H - 90), site, font=f, fill=ORANGE, anchor='lm')


# ---------- Format 1: "Kısaca" editoryal - başlık + kapak/3D nesne + kısa cevap. Günlük otomasyonun varsayılanı. ----------
def f1_kisaca(a, cover=None):
    im, d = base()
    chip(d, W // 2, 470, a.get('kicker', 'GEZİCORN'), anchor_center=True)
    f, ls = fit(d, a['title'], W - 160, 4, [96, 88, 80, 72, 64])
    y = 590
    for ln in ls:
        d.text((W // 2, y), ln, font=f, fill=CREAM, anchor='ma')
        y += int(f.size * 1.08)
    vy = y + 50
    vh = max(380, min(560, 1500 - vy))
    vb = visual(860, vh, cover, a.get('obj', 'passport'))
    im.alpha_composite(vb, (110, vy))
    d = ImageDraw.Draw(im)
    answer_y = min(vy + vh + 110, 1660)
    if a.get('answer'):
        # Footer CTA sabit y=H-90'da; cevap uzun olursa ona cakismasin diye kalan bosluga
        # gore punto/satir sayisini kisalt (kullanici 14 Kasim 2026: metinler birbirine giriyordu).
        line_h = 66
        safe_bottom = H - 90 - 70
        maxlines = max(1, int((safe_bottom - answer_y) // line_h))
        fb, lines = fit(d, a['answer'], W - 180, maxlines, [52, 46, 40, 36], wght=600)
        for ln in lines:
            d.text((W // 2, answer_y), ln, font=fb, fill=SOFT, anchor='mm')
            answer_y += line_h
    footer_cta(d, *a.get('cta', ()))
    return im.convert('RGB')


# ---------- Format 2: "Büyük sayı" - rakam/fiyat/süre hero olarak ortada, bağlam üstte/altında. ----------
def f2_sayi(a):
    im, d = base()
    chip(d, W // 2, 420, a.get('kicker', 'GEZİCORN'), anchor_center=True)
    f, ls = fit(d, a['title'], W - 160, 2, [86, 76, 68])
    y = 530
    for ln in ls:
        d.text((W // 2, y), ln, font=f, fill=CREAM, anchor='ma')
        y += int(f.size * 1.12)
    y += 50
    # Uzun rakamlar (18.868₺, 285-350$) kutuyu kenara tasiriyordu (23 Aralik 2026): kutu W-120'ye sigana kadar kucult.
    for sz in (260, 230, 200, 175, 150, 130):
        fbig = font(sz, 800, 96)
        tw = d.textlength(a['big'], font=fbig)
        if tw + 140 <= W - 120:
            break
    d.rounded_rectangle([W / 2 - tw / 2 - 70, y, W / 2 + tw / 2 + 70, y + 310], radius=70, fill=ORANGE)
    d.text((W // 2, y + 155), a['big'], font=fbig, fill=NAVY, anchor='mm')
    y += 390
    fsub = font(48, 600, 24)
    for ln in wrap(d, a.get('sub', ''), fsub, W - 180):
        d.text((W // 2, y), ln, font=fsub, fill=SOFT, anchor='mm')
        y += 64
    footer_cta(d, *a.get('cta', ()))
    return im.convert('RGB')


# ---------- Format 3: "Mit kırma" - yanlış bilgi alıntı + dönük kırmızı damga + doğrusu. ----------
def f3_mit(a):
    im, d = base()
    chip(d, W // 2, 420, 'MİT Mİ GERÇEK Mİ?', anchor_center=True)
    fq = font(64, 700, 24)
    y = 560
    for ln in wrap(d, '"' + a['myth'] + '"', fq, W - 220):
        d.text((W // 2, y), ln, font=fq, fill=SOFT, anchor='mm')
        y += 86
    # dönük damga
    stamp_img = Image.new('RGBA', (560, 220), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stamp_img)
    sd.rounded_rectangle([8, 8, 552, 212], radius=24, outline=RED, width=10)
    sd.rounded_rectangle([28, 28, 532, 192], radius=14, outline=RED, width=4)
    fstamp = font(96, 800, 24)
    sd.text((280, 110), a.get('stamp', 'YANLIŞ'), font=fstamp, fill=RED, anchor='mm')
    stamp_img = stamp_img.rotate(-9, expand=True, resample=Image.BICUBIC)
    im.alpha_composite(stamp_img, (W // 2 - stamp_img.width // 2, y + 50))
    y += 50 + stamp_img.height + 70
    d.rectangle([W // 2 - 90, y, W // 2 + 90, y + 6], fill=SAND)
    y += 50
    d.text((W // 2, y), 'DOĞRUSU', font=font(42, 800, 24), fill=SAND, anchor='mm')
    y += 70
    fa = font(60, 700, 24)
    for ln in wrap(d, a['truth'], fa, W - 180):
        d.text((W // 2, y), ln, font=fa, fill=CREAM, anchor='mm')
        y += 78
    footer_cta(d, *a.get('cta', ()))
    return im.convert('RGB')


# ---------- Format 4: "3 adım" - numaralı mini kartlar, her biri ikon + kısa cümle. ----------
def f4_liste(a):
    im, d = base()
    chip(d, W // 2, 420, a.get('kicker', 'ÖNCE BUNLARI YAP'), anchor_center=True)
    f, ls = fit(d, a['title'], W - 160, 2, [78, 70, 62])
    y = 530
    for ln in ls:
        d.text((W // 2, y), ln, font=f, fill=CREAM, anchor='ma')
        y += int(f.size * 1.12)
    y += 70
    card_h, gap, pad = 230, 34, 60
    CARD = (22, 69, 64)  # convert('RGB') alfa harmanlamadığı için düz (alfasız) renk kullan
    for i, item in enumerate(a['items'][:3], 1):
        x0, x1 = pad, W - pad
        d.rounded_rectangle([x0, y, x1, y + card_h], radius=36, fill=CARD)
        d.rounded_rectangle([x0, y, x0 + 110, y + card_h], radius=36, fill=SAND)
        d.rectangle([x0 + 55, y, x0 + 110, y + card_h], fill=SAND)
        d.text((x0 + 55, y + card_h / 2), str(i), font=font(80, 800, 24), fill=NAVY, anchor='mm')
        icon = obj3d(item.get('obj', 'passport'), card_h - 40)
        im.alpha_composite(icon, (x0 + 130, y + 20))
        fi = font(46, 600, 24)
        tx = x0 + 130 + icon.width + 30
        lines = wrap(ImageDraw.Draw(im), item['text'], fi, x1 - tx - 20)[:3]
        ty = y + card_h / 2 - (len(lines) * 56) / 2 + 28
        for ln in lines:
            d2 = ImageDraw.Draw(im)
            d2.text((tx, ty), ln, font=fi, fill=CREAM, anchor='lm')
            ty += 56
        y += card_h + gap
        d = ImageDraw.Draw(im)
    footer_cta(d, *a.get('cta', ()))
    return im.convert('RGB')


# ---------- Format 5: "Önce / Şimdi" karşılaştırma - iki sütun, kural değişikliği / karşılaştırma için. ----------
def f5_karsilastir(a):
    im, d = base()
    chip(d, W // 2, 420, a.get('kicker', 'NE DEĞİŞTİ?'), anchor_center=True)
    f, ls = fit(d, a['title'], W - 160, 2, [78, 70, 62])
    y = 530
    for ln in ls:
        d.text((W // 2, y), ln, font=f, fill=CREAM, anchor='ma')
        y += int(f.size * 1.12)
    y += 80
    colw = (W - 180) / 2
    cols = [(90, a['left'], SOFT, False), (90 + colw + 60, a['right'], ORANGE, True)]
    top = y
    bottom = top + 820
    for x0, col, accent, hi in cols:
        if hi:
            d.rounded_rectangle([x0 - 24, top - 24, x0 + colw + 24, bottom], radius=40, outline=ORANGE, width=6)
        d.text((x0 + colw / 2, top + 30), col['label'], font=font(44, 800, 24), fill=accent, anchor='mm')
        icon = obj3d(col.get('obj', 'stampobj'), int(colw * 0.72))
        im.alpha_composite(icon, (int(x0 + colw / 2 - icon.width / 2), top + 90))
        d = ImageDraw.Draw(im)
        fb2 = font(68, 800, 24)
        d.text((x0 + colw / 2, top + 90 + icon.height + 70), col['big'], font=fb2, fill=CREAM, anchor='mm')
        fs = font(38, 500, 24)
        ty = top + 90 + icon.height + 150
        for ln in wrap(d, col.get('sub', ''), fs, colw - 30):
            d.text((x0 + colw / 2, ty), ln, font=fs, fill=SOFT, anchor='mm')
            ty += 50
    d.text((W // 2, top + 300), '→', font=font(70, 800, 24), fill=SAND, anchor='mm')
    footer_cta(d, *a.get('cta', ()))
    return im.convert('RGB')


def preview():
    out = os.path.join(HERE, 'tmp-story-preview')
    os.makedirs(out, exist_ok=True)

    f1_kisaca({
        'kicker': 'VİZE', 'title': 'Pasaport harcı ne kadar oldu?', 'obj': 'passport',
        'answer': '10 yıllık pasaport için toplam yaklaşık 14.761 TL (13.410 TL harç + 1.351 TL defter bedeli), 1 Ocak 2026\'dan beri geçerli.',
    }).save(os.path.join(out, '1-kisaca.jpg'), quality=92)

    f2_sayi({
        'kicker': 'SCHENGEN', 'title': 'Kısa süreli Schengen vizesi ücreti', 'big': '90€',
        'sub': 'Yetişkin için standart ücret, 6-12 yaş arası çocuklarda 45€. 6 yaş altı ücretsiz.',
    }).save(os.path.join(out, '2-sayi.jpg'), quality=92)

    f3_mit({
        'myth': 'Kamboçya vizesi tamamen kaldırıldı, artık kapıda hiç işlem yok.',
        'stamp': 'YANLIŞ', 'truth': 'E-vize hâlâ geçerli ve gerekli. Sadece bazı ülkeler için kapıda vize kolaylığı var, deport haberleri farklı bir konu.',
    }).save(os.path.join(out, '3-mit.jpg'), quality=92)

    f4_liste({
        'kicker': 'ÇIKMADAN ÖNCE', 'title': 'Yurt dışına çıkmadan önce 3 kontrol', 'items': [
            {'obj': 'passport', 'text': 'Pasaport geçerlilik süresi en az 6 ay olmalı'},
            {'obj': 'phone', 'text': 'Seyahat sigortası poliçesini telefonuna kaydet'},
            {'obj': 'ticket', 'text': 'Dönüş bileti ya da devam bileti hazır olsun'},
        ],
    }).save(os.path.join(out, '4-liste.jpg'), quality=92)

    f5_karsilastir({
        'kicker': 'TAYLAND KURAL DEĞİŞİKLİĞİ', 'title': 'Vizesiz kalış süresi değişti',
        'left': {'label': 'ESKİ', 'obj': 'passport', 'big': '60 gün', 'sub': '15 Eylül 2026\'dan önce geçerliydi'},
        'right': {'label': 'YENİ', 'obj': 'stampobj', 'big': '30 gün', 'sub': 'TDAC varış kartı zorunlu, resmi sistemden doldurulur'},
    }).save(os.path.join(out, '5-karsilastir.jpg'), quality=92)

    print('ok, 5 onizleme uretildi:', out)



# ---------- Fotoğraflı formatlar (kullanıcı 24 Aralık 2026: "instagram hikayeleri daha yaratıcı olmalı") ----------
# Düz turkuaz zemin yerine gerçek kare (canlı yayın / video karesi), etiket, soru-cevap ikilisi ve ikili seçim.
def photo_bg(path, box=(W, H), dim=0.0):
    from PIL import ImageOps
    ph = ImageOps.fit(Image.open(path).convert('RGB'), box, Image.LANCZOS, centering=(0.5, 0.45)).convert('RGBA')
    if dim:
        ph = Image.alpha_composite(ph, Image.new('RGBA', box, (16, 27, 48, int(255 * dim))))
    return ph


def fade(im, y0, y1, top_alpha, bottom_alpha):
    ov = Image.new('RGBA', im.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    for y in range(y0, y1):
        t = (y - y0) / max(1, y1 - y0)
        od.line([(0, y), (im.width, y)], fill=(16, 27, 48, int(top_alpha + (bottom_alpha - top_alpha) * t)))
    return Image.alpha_composite(im, ov)


def mini_head(im, place):
    d = ImageDraw.Draw(im, "RGBA")
    lg = LOGO.resize((96, 96), Image.LANCZOS)
    im.alpha_composite(lg, (60, 70))
    d.text((172, 118), 'gezicorn', font=font(44, 800, 24), fill=CREAM, anchor='lm')
    if place:
        f = font(34, 800, 24)
        tw = d.textlength(place, font=f)
        d.rounded_rectangle([W - 60 - tw - 56, 84, W - 60, 152], radius=34, fill=(16, 27, 48, 200))
        d.ellipse([W - 60 - tw - 36, 110, W - 60 - tw - 20, 126], fill=(230, 60, 50))
        d.text((W - 60 - tw / 2 - 18 + 14, 118), place, font=f, fill=CREAM, anchor='mm')
    return d


def f6_etiket(a):
    """Gerçek kare + eğik fiyat etiketi. a: photo, place, item, price, sub, cta"""
    im = fade(photo_bg(a['photo']), 0, 380, 170, 0)
    im = fade(im, 1080, H, 0, 235)
    mini_head(im, a.get('place', ''))
    tag = Image.new('RGBA', (760, 420), (0, 0, 0, 0))
    td = ImageDraw.Draw(tag, "RGBA")
    td.polygon([(0, 210), (110, 40), (740, 40), (740, 380), (110, 380)], fill=SAND)
    td.ellipse([70, 186, 118, 234], fill=(16, 27, 48, 0))
    td.ellipse([70, 186, 118, 234], outline=NAVY, width=8)
    fi = font(52, 700, 24)
    td.text((440, 120), a['item'], font=fi, fill=NAVY, anchor='mm')
    for sz in (170, 150, 130, 110):
        fp = font(sz, 800, 96)
        if td.textlength(a['price'], font=fp) <= 560:
            break
    td.text((440, 265), a['price'], font=fp, fill=RED, anchor='mm')
    tag = tag.rotate(7, resample=Image.BICUBIC, expand=True)
    im.alpha_composite(tag, ((W - tag.width) // 2, 1130))
    d = ImageDraw.Draw(im, "RGBA")
    y = 1640
    for ln in wrap(d, a.get('sub', ''), font(46, 600, 24), W - 160)[:3]:
        d.text((W // 2, y), ln, font=font(46, 600, 24), fill=CREAM, anchor='mm'); y += 60
    footer_cta(d, *a.get('cta', ('Canlı yayının tamamı: ', 'YouTube @gezikorn')))
    return im.convert('RGB')


def _options(d, opts, y, hi=None):
    f = font(50, 700, 24)
    for k, o in enumerate(opts):
        on = hi is not None and k == hi
        off = hi is not None and k != hi
        fill = ORANGE if on else ((38, 52, 78) if off else (250, 247, 239))
        d.rounded_rectangle([110, y, W - 110, y + 120], radius=60, fill=fill)
        tc = NAVY if not off else (150, 165, 185)
        d.text((180, y + 60), 'ABC'[k], font=font(54, 800, 24), fill=tc, anchor='mm')
        d.text((240, y + 60), o, font=f, fill=tc, anchor='lm')
        if on:
            d.text((W - 210, y + 60), 'DOĞRU', font=font(36, 800, 24), fill=NAVY, anchor='mm')
        y += 140
    return y


def f7_tahmin(a, answer=False):
    """Soru hikâyesi (answer=False) ve ertesi cevap hikâyesi. a: photo, place, q, opts[3], correct, why"""
    im = fade(photo_bg(a['photo']), 0, 380, 170, 0)
    im = fade(im, 760, H, 0, 245)
    d = mini_head(im, a.get('place', ''))
    chip(d, W // 2, 870, 'CEVAP' if answer else 'TAHMİN ET', anchor_center=True)
    f, ls = fit(d, a['q'], W - 160, 3, [72, 64, 56])
    y = 980
    for ln in ls:
        d.text((W // 2, y), ln, font=f, fill=CREAM, anchor='ma'); y += int(f.size * 1.15)
    y = _options(d, a['opts'], y + 30, a['correct'] if answer else None)
    fs = font(42, 600, 24)
    if answer:
        fs = font(38, 600, 24)
        for ln in wrap(d, a.get('why', ''), fs, W - 180)[:2]:
            d.text((W // 2, y + 10), ln, font=fs, fill=SOFT, anchor='mm'); y += 50
    else:
        d.text((W // 2, y + 30), a.get('sonra', 'Cevap bir sonraki hikâyede'), font=font(44, 800, 24), fill=SAND, anchor='mm')
    footer_cta(d, *a.get('cta', ('Canlı yayının tamamı: ', 'YouTube @gezikorn')))
    return im.convert('RGB')


def f7_cevap(a):
    return f7_tahmin(a, answer=True)


def f8_hangisi(a):
    """İkili seçim: üstte/altta iki kare, ortada VS. a: photo1,label1,price1, photo2,label2,price2, q"""
    im = Image.new('RGBA', (W, H), NAVY)
    hh = H // 2
    for k in (0, 1):
        ph = fade(photo_bg(a[f'photo{k+1}'], (W, hh)), hh - 360, hh, 0, 225)
        im.alpha_composite(ph, (0, k * hh))
    d = ImageDraw.Draw(im, "RGBA")
    for k in (0, 1):
        yb = (k + 1) * hh - 90
        d.text((70, yb - 70), a[f'label{k+1}'], font=font(54, 800, 24), fill=CREAM, anchor='ls')
        fp = font(96, 800, 96)
        tw = d.textlength(a[f'price{k+1}'], font=fp)
        d.rounded_rectangle([60, yb - 50, 60 + tw + 60, yb + 70], radius=40, fill=ORANGE)
        d.text((90, yb + 10), a[f'price{k+1}'], font=fp, fill=NAVY, anchor='lm')
    d.ellipse([W // 2 - 95, hh - 95, W // 2 + 95, hh + 95], fill=SAND, outline=NAVY, width=10)
    d.text((W // 2, hh), 'VS', font=font(80, 800, 96), fill=NAVY, anchor='mm')
    q = a.get('q', 'Sen olsan hangisi?')
    fq = font(50, 800, 24)
    tw = d.textlength(q, font=fq)
    d.rounded_rectangle([W // 2 - tw / 2 - 40, 60, W // 2 + tw / 2 + 40, 160], radius=50, fill=(16, 27, 48, 215))
    d.text((W // 2, 110), q, font=fq, fill=CREAM, anchor='mm')
    return im.convert('RGB')


def f9_yok(a):
    """Gerçek kare üstünde çarpılı liste. a: photo, place, kicker, title, items[str], note, cta"""
    im = fade(photo_bg(a['photo']), 0, 380, 170, 0)
    im = fade(im, 620, H, 0, 250)
    d = mini_head(im, a.get('place', ''))
    chip(d, W // 2, 800, a['kicker'], anchor_center=True)
    f, ls = fit(d, a['title'], W - 160, 2, [84, 76, 68])
    y = 900
    for ln in ls:
        d.text((W // 2, y), ln, font=f, fill=CREAM, anchor='ma'); y += int(f.size * 1.12)
    y += 90
    for it in a['items'][:4]:
        d.ellipse([110, y - 36, 182, y + 36], fill=RED)
        for q in (1, -1):
            d.line([146 - 16, y - 16 * q, 146 + 16, y + 16 * q], fill=CREAM, width=9)
        d.text((220, y), it, font=font(54, 700, 24), fill=CREAM, anchor='lm'); y += 112
    y += 5
    for ln in wrap(d, a.get('note', ''), font(42, 600, 24), W - 180)[:2]:
        d.text((W // 2, y), ln, font=font(42, 600, 24), fill=SAND, anchor='mm'); y += 54
    footer_cta(d, *a.get('cta', ()))
    return im.convert('RGB')


FORMATS = {'f9_yok': f9_yok, 'f1_kisaca': f1_kisaca, 'f2_sayi': f2_sayi, 'f3_mit': f3_mit, 'f4_liste': f4_liste, 'f5_karsilastir': f5_karsilastir,
           'f6_etiket': f6_etiket, 'f7_tahmin': f7_tahmin, 'f7_cevap': f7_cevap, 'f8_hangisi': f8_hangisi}


def render_cli(fmt, data_path, out_path):
    import json
    with open(data_path, encoding='utf-8') as f:
        data = json.load(f)
    fn = FORMATS.get(fmt)
    if not fn:
        raise SystemExit(f'bilinmeyen format: {fmt} (seçenekler: {", ".join(FORMATS)})')
    if fmt == 'f1_kisaca':
        data.setdefault('kicker', si.KICK.get(data.get('category'), 'GEZİCORN'))
        data.setdefault('obj', si.pick_obj(data['title'], data.get('category')))
    fn(data).save(out_path, quality=92, optimize=True)
    print('ok', fmt, '->', out_path)


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'preview':
        preview()
    elif len(sys.argv) > 1 and sys.argv[1] == 'render':
        render_cli(sys.argv[2], sys.argv[3], sys.argv[4])
    else:
        print('kullanim: python story-formats.py preview')
        print('       ya da: python story-formats.py render <format_adi> <veri.json> <cikti.jpg>')
