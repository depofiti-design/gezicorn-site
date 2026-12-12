# Kullanım: python chk.py <klasör> ru es ...  (boş/Türkçe/oran/sayı farkı + kritik cümleler)
import json,re,sys
D=sys.argv.pop(1)+'/'
L=lambda f:json.load(open(D+f,encoding='utf-8'))
def T(x):
    if isinstance(x,str): return x
    if isinstance(x,list): return next((v for v in x if isinstance(v,str)),'')
    return next((v for k,v in x.items() if isinstance(v,str)),'')
s=[T(x) for x in L('segs.json')]; en=[T(x) for x in L('tr_en.json')]
keys=re.compile(r'ngilizce|aralı|çalışma izni|work permit|iş izni|deport|ceza|\bE[GBR]\b|dolar',re.I)
idx=[i for i,x in enumerate(s) if keys.search(x)]
ds={l:[T(x) for x in L(f'tr_{l}.json')] for l in sys.argv[1:]}
for l,d in ds.items():
    r=[len(d[i])/max(1,len(en[i])) for i in range(len(s))]; m=sorted(r)[len(r)//2]
    print(l,len(d),'bos',[i for i,x in enumerate(d) if not x.strip()],'turkce',[i for i,x in enumerate(d) if re.search('[ğşıİ]',x)],'sapan',[(i,round(x/m,2)) for i,x in enumerate(r) if x/m<.5 or x/m>2])
    nums=lambda t:sorted(re.findall(r'\d+',t))
    print(' sayi farki',[i for i in range(len(s)) if nums(d[i])!=nums(en[i])])
print(len(idx))
for i in idx: print(i,'|',s[i],*[f'\n  {l} {d[i]}' for l,d in ds.items()])
