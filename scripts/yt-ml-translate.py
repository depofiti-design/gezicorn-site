"""Segment çevirisi + başlık/açıklama yerelleştirme taslağı (29 Kasım 2026).
Kullanım: python yt-ml-translate.py <klasör> [diller=en,ru,es,zh,ar] [--meta]
  segs.json -> tr_LANG.json [{i,t}] ; --meta: meta.json -> loc.json {lang:{title,description}}
Gemini (gemini-ask.mjs) sırayla, 100'lük parçalar; cevap yoksa OpenRouter :free.
"""
import importlib.util, json, os, re, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('dub2', os.path.join(HERE, 'yt-dub2.py'))
dub2 = importlib.util.module_from_spec(spec); spec.loader.exec_module(dub2)
NAMES = dub2.LANG_NAMES
GLOSS = ("Channel/site name: Gezicorn, website gezicorn.com (ASR often mishears it as 'gezukor', 'gezikorn' etc.). "
         "Places: Kampot, Kep, Phnom Penh, Siem Reap, Sihanoukville, Bishkek, Kyrgyzstan, Manas University. Currency: dollar, riel.")


def ask(prompt, data):
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False, encoding='utf8') as f:
        f.write(data); fp = f.name
    try:
        for attempt in range(3):
            if attempt < 2:
                try:
                    r = subprocess.run(['node', dub2.GEMINI, prompt, '--file', fp, '--json', '--no-lite'], capture_output=True, text=True, encoding='utf8', timeout=420)
                    txt = r.stdout or ''
                except subprocess.TimeoutExpired:
                    txt = 'zaman aşımı'
            else:
                txt = dub2.openrouter(prompt, data)
            m = re.search(r'[\[{].*[\]}]', txt or '', re.S)
            if m:
                try:
                    return json.loads(m.group(0))
                except Exception:
                    pass
            print('  deneme', attempt + 1, 'başarısız:', (txt or '')[:120].replace('\n', ' '))
    finally:
        os.unlink(fp)
    return None


def seg_translate(d, lang):
    out = os.path.join(d, f'tr_{lang}.json')
    if os.path.exists(out):
        print(lang, 'zaten var'); return
    segs = json.load(open(os.path.join(d, 'segs.json'), encoding='utf8'))
    prompt = (f"Translate these Turkish travel-vlog segments into {NAMES[lang]} for a DUB voice-over. The Turkish is raw speech recognition: "
              "silently fix obvious ASR mistakes using context. " + GLOSS + " Keep every number, price and place. "
              "Natural spoken style, first person, friendly ('friends' for 'dostlar'). IMPORTANT: keep each translation about as short as the Turkish "
              "(it must be spoken in the same time), drop filler words like 'yani', 'falan filan', 'e'. Write currency as words, never '$'. Never add sound tags like [music] or [laughs]; if a segment is only noise/music output an empty string. "
              "Output ONLY a JSON array [{\"i\":0,\"t\":\"...\"}] with one item for every input i, same order.")
    pp = out + '.partial'
    res = {int(k): v for k, v in json.load(open(pp, encoding='utf8')).items()} if os.path.exists(pp) else {}
    for k in range(0, len(segs), 30):
        part = [{'i': s['i'], 'tr': s['tr']} for s in segs[k:k + 30] if s['i'] not in res]
        if not part:
            continue
        got = ask(prompt, json.dumps(part, ensure_ascii=False)) or []
        for x in got if isinstance(got, list) else []:
            if isinstance(x, dict) and 'i' in x and x.get('t'):
                res[x['i']] = x['t']
        miss = [p['i'] for p in part if p['i'] not in res]
        print(f'{lang} parça {k // 30 + 1}: {len(part) - len(miss)}/{len(part)}' + (f' eksik {miss[:8]}' if miss else ''))
        json.dump(res, open(pp, 'w', encoding='utf8'), ensure_ascii=False)
    if len(res) < len(segs) * 0.97:
        raise SystemExit(f'{lang}: çeviri eksik ({len(res)}/{len(segs)}), dosya yazılmadı')
    json.dump([{'i': i, 't': res.get(i, '')} for i in range(len(segs))], open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    os.path.exists(pp) and os.unlink(pp)


def meta_translate(d, langs):
    out = os.path.join(d, 'loc.json')
    if os.path.exists(out):
        print('loc.json zaten var'); return
    m = json.load(open(os.path.join(d, 'meta.json'), encoding='utf8'))
    prompt = ("Translate this Turkish YouTube title and description for viewers in: " + ', '.join(f'{l}={NAMES[l]}' for l in langs) + ". "
              "Title: max 95 characters, natural and clickable in that language, keep emojis. Description: full translation, keep every URL, timestamp line "
              "(00:00 format) and hashtag exactly, translate hashtag words only if natural. Do not add anything. " + GLOSS +
              " Output ONLY JSON: {\"en\":{\"title\":\"...\",\"description\":\"...\"}, ...} with exactly these keys: " + ','.join(langs))
    got = ask(prompt, json.dumps({'title': m['title'], 'description': m['description']}, ensure_ascii=False))
    if not isinstance(got, dict) or any(l not in got for l in langs):
        raise SystemExit('meta çevirisi eksik')
    for l in langs:
        got[l]['title'] = got[l]['title'][:100]
    json.dump(got, open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print('loc.json yazıldı')


if __name__ == '__main__':
    d = sys.argv[1]
    langs = (sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith('--') else 'en,ru,es,zh,ar').split(',')
    if '--meta' in sys.argv:
        meta_translate(d, langs)
    for l in langs:
        seg_translate(d, l)
