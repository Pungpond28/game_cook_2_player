import json,sys
sys.stdout.reconfigure(encoding='ascii',errors='replace')
d={}
for n in ('found.json','cand.json','found3.json','found4.json'):
    for k,v in json.load(open(n,encoding='utf8')).items():
        for x in (v if isinstance(v,list) else []):
            if isinstance(x,dict) and x.get('uid'): d.setdefault(k,{})[x['uid']]=x
for k in sys.argv[1:]:
    print(k,[(x.get('name','')[:24],x.get('faces'),x.get('likes')) for x in sorted(d.get(k,{}).values(),key=lambda x:-(x.get('likes') or 0))][:7])
