"""Chatterbox kalıcı işçi (9 Aralık 2026). Model bir kez yüklenir, stdin'den JSON satırları okur:
{"text","lang","ref","out"} -> wav yazar, stdout'a "ok <sn>" basar. Venv: C:/Users/Lenovo/Projeler/_tts/cb
İngilizce Turbo hızlı ama telaffuzu bozuk (9 Ara testi), varsayılan kapalı (CB_TURBO=1 ile aç), diğer diller Multilingual."""
import gc, json, os, sys, time, torch, torchaudio as ta
torch.set_num_threads(os.cpu_count() or 4)
# Yüklenen ağırlıklar kopyalanmaz, doğrudan kullanılır: bellek 8,8 GB yerine ~5 GB (laptop 7,8 GB RAM)
_load = torch.nn.Module.load_state_dict
def _assign(self, sd, strict=True, assign=False):
    r = _load(self, sd, strict=strict, assign=True); gc.collect(); return r
torch.nn.Module.load_state_dict = _assign
M = {}
def model(lang):
    key = 'turbo' if lang == 'en' and os.environ.get('CB_TURBO', '0') == '1' else 'mtl'
    if key not in M:
        if key == 'turbo':
            from chatterbox.tts_turbo import ChatterboxTurboTTS as C
        else:
            from chatterbox.mtl_tts import ChatterboxMultilingualTTS as C
        M[key] = C.from_pretrained(device='cpu')
    return key, M[key]
print('ready', flush=True)
for line in sys.stdin:
    j = json.loads(line); t0 = time.time()
    k, m = model(j['lang'])
    with torch.inference_mode():
        if k == 'turbo':
            w = m.generate(j['text'], audio_prompt_path=j['ref'])
        else:
            w = m.generate(j['text'], language_id=j['lang'], audio_prompt_path=j['ref'], exaggeration=0.5, cfg_weight=0.5)
    ta.save(j['out'], w, m.sr)
    print('ok', round(time.time() - t0, 1), flush=True)
