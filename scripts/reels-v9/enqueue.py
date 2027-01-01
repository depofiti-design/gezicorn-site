"""v9 reels'i reels-queue.json'a ekler (sadece IG + FB, YouTube'a otomatik gitmez).
Kullanım: python enqueue.py 101:2026-12-03T17:00 109:auto ...   (saat UTC)
"auto": IG reeli olmayan ilk güne 16:00Z (19:00 TR). IG reeli TR 12-21 dışına ya da başka IG reeline 4 sa 15 dk'dan yakına konamaz (1 Oca 2027).
Video ve kapak render_all.sh ile zaten img/social/reels-web altında olmalı. Var olan id tekrar eklenmez."""
import json, os, sys, datetime as D

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
QP = os.path.join(ROOT, 'scripts', 'reels-queue.json')
WEB = os.path.join(ROOT, 'img', 'social', 'reels-web')
ART = {101: '2027-pasaport-harci-ne-kadar', 102: '2027-pasaport-harci-ne-kadar', 103: '2027-pasaport-harci-ne-kadar', 104: '2027-pasaport-harci-ne-kadar', 105: '2027-pasaport-harci-ne-kadar', 106: 'yurt-disi-cikis-harci-nedir-kimler-muaf', 108: 'yurt-disi-cikis-harci-nedir-kimler-muaf', 109: 'karadag-turklere-vize-sarti-getirdi-1-kasim-2026', 110: 'karadag-turklere-vize-sarti-getirdi-1-kasim-2026', 111: 'yurt-disi-cikis-harci-nedir-kimler-muaf', 112: 'tayland-vize-muafiyeti-kuru-sezon-rehberi', 113: 'ab-giris-cikis-sistemi-ees-tam-devrede', 114: 'vize-suresi-ile-kalis-suresi-arasindaki-fark', 115: 'schengen-vizesi-ucreti-2026-ne-kadar', 116: '2027-pasaport-harci-ne-kadar', 117: 'yurt-disinda-acil-durumda-konsoloslukla-nasil-iletisime-gecilir', 118: 'yurt-disi-cikis-harci-nedir-kimler-muaf', 119: '2027-pasaport-harci-ne-kadar', 120: 'pasaport-gecerlilik-suresi-neden-6-ay-sart'}
specs = {r['n']: r for r in json.load(open(os.path.join(HERE, 'specs.json'), encoding='utf8'))['reels']}
L = json.load(open(QP, encoding='utf8'))
ids = {x['id'] for x in L}
P = lambda w: D.datetime.fromisoformat(w.replace('Z', '').split('.')[0])
def ig_times(): return [P(x['publish_at']) for x in L if x.get('platform') in ('reel_ig', 'reel_both') and not x.get('paused')]
for arg in sys.argv[1:]:
    n, when = arg.split(':', 1); r = specs[int(n)]
    if r.get('platform', 'reel_both') in ('reel_ig', 'reel_both'):
        if when == 'auto':
            days = {t.date() for t in ig_times()}; d = D.datetime.utcnow().date() + D.timedelta(days=1)
            while d in days: d += D.timedelta(days=1)
            when = f'{d}T16:00'
        t = P(when); h = (t.hour + 3) % 24 + t.minute / 60
        if not 12 <= h < 21: sys.exit(f'{n}: IG reeli TR 12-21 dışında ({when}Z)')
        near = [x for x in ig_times() if abs((x - t).total_seconds()) < 4.25 * 3600]
        if near: sys.exit(f'{n}: başka IG reeline 4 sa 15 dk\'dan yakın ({near[0]}Z)')
    elif when == 'auto': sys.exit(f'{n}: auto sadece IG reeli için')
    name = f"reel-v9-{r['n']}-{r['slug']}"
    rid = f"reel-{r['n']}-{name}"
    if rid in ids:
        print('zaten var', rid); continue
    for p in (os.path.join(WEB, name + '.mp4'), os.path.join(WEB, 'covers', r['slug'] + '-cover.jpg')):
        if not os.path.exists(p):
            sys.exit('eksik dosya: ' + p)
    L.append({
        'id': rid, 'platform': r.get('platform', 'reel_both'), 'publish_at': (when if when.endswith('Z') else when + ':00.000Z'),
        'video_url': f'https://www.gezicorn.com/img/social/reels-web/{name}.mp4',
        'title': r['title'], 'caption_ig': r['caption'],
        'caption_fb': (lambda c: c if 'gezicorn.com/yazi' in c else c + '\n\nDetaylar: https://www.gezicorn.com/' + (f"yazi/{r['article']}/" if r.get('article') else ''))(r.get('caption_fb', r['caption'])),
        'published_id': None, 'published_at': None, 'article_slug': r.get('article') or ART.get(r['n']),
        'cover_url': f"https://www.gezicorn.com/img/social/reels-web/covers/{r['slug']}-cover.jpg",
    })
    print('eklendi', rid, when)
json.dump(L, open(QP, 'w', encoding='utf8'), ensure_ascii=False, indent=2)
