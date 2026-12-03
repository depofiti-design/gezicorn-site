"""Seçilen kesitleri reels kuyruğuna ekler (SADECE Facebook, kullanıcı 3 Ara). 3 Aralık 2026.
Kullanım: python enqueue_clips.py <klasör> <videoId> <no,no,...> <ilk_UTC> [saat_aralığı_gün=1]
  ör: python enqueue_clips.py .../clips/aghN1bSRrMA aghN1bSRrMA 1,3,4 2026-12-05T09:30 2
Kesit dosyası reels-web'e kopyalanır (sitede yayına girmesi için push gerekir), kapak covers/ altına.
picks.json içindeki sensitive=true kesitlere zan altında bırakmayan not eklenir (kullanıcı kuralı)."""
import datetime as dt, json, os, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
QP = os.path.join(ROOT, 'scripts', 'reels-queue.json')
WEB = os.path.join(ROOT, 'img', 'social', 'reels-web')
NOTE = ('Not: Bu benim kendi gözlemim, bir genelleme değil. Evli ya da ilişkisi olan kimseyi ve yerel halkı '
        'zan altında bırakmıyoruz, herkesin deneyimi farklı.')
TAGS = '#kamboçya #phnompenh #yurtdışındayaşam #gurbet'

d, vid, nos, first = sys.argv[1:5]
step = float(sys.argv[5]) if len(sys.argv) > 5 else 1
picks = {p['no']: p for p in json.load(open(os.path.join(d, 'picks.json'), encoding='utf8'))}
L = json.load(open(QP, encoding='utf8'))
ids = {x['id'] for x in L}
t = dt.datetime.fromisoformat(first)
os.makedirs(os.path.join(WEB, 'covers'), exist_ok=True)
for n in [int(x) for x in nos.split(',')]:
    p = picks[n]
    name = f'clip-{vid}-{n}'
    rid = f'reel-clip-{vid}-{n}'
    if rid in ids:
        print('zaten var', rid); continue
    shutil.copy(os.path.join(d, 'out', f'clip_{n}.mp4'), os.path.join(WEB, name + '.mp4'))
    shutil.copy(os.path.join(d, 'out', f'cover_{n}.jpg'), os.path.join(WEB, 'covers', name + '-cover.jpg'))
    cap = p['caption'].replace('—', ',').strip()
    if p.get('sensitive') and 'zan altında' not in cap:
        cap += '\n\n' + NOTE
    ig = f"{cap}\n\nVideonun tamamı YouTube kanalımızda: Gezicorn\n\n{TAGS}"
    fb = f"{cap}\n\nVideonun tamamı: https://youtu.be/{vid}"
    L.append({'id': rid, 'platform': 'reel_fb', 'publish_at': t.strftime('%Y-%m-%dT%H:%M:00.000Z'),
              'video_url': f'https://www.gezicorn.com/img/social/reels-web/{name}.mp4', 'title': p['hook'],
              'caption_ig': ig, 'caption_fb': fb, 'published_id': None, 'published_at': None, 'article_slug': None,
              'cover_url': f'https://www.gezicorn.com/img/social/reels-web/covers/{name}-cover.jpg', 'source_video': vid})
    print('eklendi', rid, t.isoformat(), p['hook'])
    t += dt.timedelta(days=step)
json.dump(L, open(QP, 'w', encoding='utf8'), ensure_ascii=False, indent=2)
