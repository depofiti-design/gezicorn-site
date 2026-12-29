# enqueue.py sonrası: IG reel, FB kopyası (hashtag yok, tek soru), IG hikâye.
# python qadd.py <n> <ig_iso> <fb_iso> <story_iso> "<FB sorusu>"
import json, re, sys, copy
n, ig, fb, st, soru = sys.argv[1:6]
p = 'C:/Users/Lenovo/Projeler/gezicorn-site/scripts/reels-queue.json'
q = json.load(open(p, encoding='utf-8'))
L = q if isinstance(q, list) else q.get('items') or q.get('queue')
r = [x for x in L if re.match(rf'reel-{n}-reel-v9-{n}-', x['id']) and not x['id'].endswith('-fb')][-1]
slug = r['id'].split(f'reel-v9-{n}-', 1)[1]
r['platform'] = 'reel_ig'; r['publish_at'] = ig
f = copy.deepcopy(r); f['id'] += '-fb'; f['platform'] = 'reel_fb'; f['publish_at'] = fb
c = re.sub(r'^(#\S+\s*)+$', '', f.get('caption_fb', ''), flags=re.M)
c = re.sub(r'^.*(birine|arkadaşına) gönder.*$', soru, c, flags=re.M)
if soru not in c:
    c = c.replace('\nDetaylar:', f'\n{soru}\n\nDetaylar:', 1)
f['caption_fb'] = re.sub(r'\n{3,}', '\n\n', c).strip()
assert '#' not in re.sub(r'https?://\S+', '', f['caption_fb']), 'hashtag kaldı'
s = {'id': f'sr-{n}-{slug}', 'platform': 'story_ig', 'publish_at': st,
     'image_url': f'https://www.gezicorn.com/img/social/story-reel/sr-{n}-{slug}.jpg'}
ids = {x['id'] for x in L}
for x in (f, s):
    if x['id'] in ids: L[:] = [y for y in L if y['id'] != x['id']]
T = json.load(open('C:/Users/Lenovo/Projeler/gezicorn-site/scripts/story-topics.json', encoding='utf-8'))['used']
used = [t['konu'] for t in T if re.search(t['re'], slug.replace('-', ' '))]
import os
# 29 Ara: eski otomatik hikâyeler listede yoktu, yazının auto hikâyesi varsa konu atılmıştır
if r.get('article_slug') and os.path.exists(f"C:/Users/Lenovo/Projeler/gezicorn-site/img/social/auto/{r['article_slug']}-story.jpg"): used.append(r['article_slug'])
if used: print('HİKAYE EKLENMEDİ, konu daha önce atıldı:', used)
L += [f] if used else [f, s]
json.dump(q, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('ok', r['id'], ig, '| fb', fb, '| story', s['id'], st)
