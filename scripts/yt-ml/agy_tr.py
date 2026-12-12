import json,re,subprocess,os,sys
# Kullanım: python agy_tr.py <klasör (segs.json + isteğe bağlı context.txt)> en ru es zh ar
d=os.path.abspath(sys.argv[1]); LANGS=sys.argv[2:]; CTX=open(d+'/context.txt',encoding='utf8').read().strip() if os.path.exists(d+'/context.txt') else 'a Turkish travel vlog'
AGY=os.path.expandvars(r'%LOCALAPPDATA%\agy\bin\agy.exe')
S=json.load(open(d+'/segs.json',encoding='utf8')); N={'en':'English','ru':'Russian','es':'Spanish','zh':'Simplified Chinese','ar':'Modern Standard Arabic'}
RULE='''You are a professional subtitle translator. Translate these Turkish subtitle segments into %s.
Context: %s
Rules: exactly one output per input id, never merge, shift, skip or leave Turkish words; sentences may continue across segments, keep each segment's own content; natural, concise, spoken tone; write numbers as digits; keep negations exactly. No tools, no files, no commentary.
Output ONLY a JSON array [{"i":id,"t":"translation"}].
INPUT:
%s'''
def bad(l,s,t):
    if not t.strip(): return 'boş'
    if re.search('[ğışĞİŞ]',t) or (l in('zh','ar','ru') and re.search(r'\b(bir|için|ve|vize|ocak|dostlar|arkadaşlar)\b',t,re.I)): return 'türkçe'
    a=set(re.findall(r'\d{3,}',s.replace('.',''))); b=set(re.findall(r'\d{3,}',re.sub(r'[.,\s\u00a0]','',t))) 
    if any(not any(x in y for y in b) for x in a): return 'rakam'
for l in LANGS or N:
    out=f'{d}/tr_{l}.json'; T={}
    if os.path.exists(out): T={x['i']:x['t'] for x in json.load(open(out,encoding='utf8'))}
    for rnd in range(3):
        todo=[s for s in S if s['i'] not in T]
        if not todo: break
        for k in range(0,len(todo),45):
            c=todo[k:k+45]; p=RULE%(N[l],CTX,json.dumps([{'i':s['i'],'tr':s['tr']} for s in c],ensure_ascii=False))
            try: r=subprocess.run([AGY,'-p',p,'--print-timeout','300s'],capture_output=True,text=True,encoding='utf8',timeout=400,cwd=d).stdout
            except Exception as e: print(l,'hata',str(e)[:80],flush=True); continue
            m=re.search(r'\[\s*\{[\s\S]*\}\s*\]',r or '')
            try: A={x['i']:x['t'] for x in json.loads(m.group(0))}
            except Exception: print(l,k,'json yok',(r or '')[:150],flush=True); continue
            n=0
            for s in c:
                b=bad(l,s['tr'],A.get(s['i'],''))
                if b and rnd<2: print(l,s['i'],b,A.get(s['i'],'')[:60],flush=True)
                elif A.get(s['i']): T[s['i']]=A[s['i']].strip(); n+=1
            print(l,'tur',rnd,'parça',k//45+1,f'{n}/{len(c)}',flush=True)
            json.dump([{'i':i,'t':T[i]} for i in sorted(T)],open(out,'w',encoding='utf8'),ensure_ascii=False,indent=1)
    print(l,'TOPLAM',len(T),'/',len(S),flush=True)
