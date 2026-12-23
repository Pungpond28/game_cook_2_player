import json,gzip,sys,urllib.request,time,re
from concurrent.futures import ThreadPoolExecutor
root=sys.argv[1]; J=lambda f:json.load(gzip.open(root+'/'+f)); L=J('lvis-annotations.json.gz'); P=J('object-paths.json.gz')
C=['tomato','squid_(food)','green_onion','beef_(food)','steak_(food)','sausage','asparagus','olive_oil','condiment','butter','boiled_egg','egg_yolk','green_bean','legume','pea_(food)','lettuce','ham','crabmeat','nut','toast_(food)','cucumber','papaya','chopstick','prawn','patty_(food)','lamb-chop']
want={}
for c in C:
    for u in L.get(c,[]):
        if u in P: want.setdefault(P[u].split('/')[1],[]).append((c,u))
OK={'by':'CC Attribution','cc0':'CC0 Public Domain','by-sa':'CC Attribution-ShareAlike'}
def shard(s):
    for i in range(4):
        try: D=json.loads(gzip.decompress(urllib.request.urlopen('https://huggingface.co/datasets/allenai/objaverse/resolve/main/metadata/%s.json.gz'%s,timeout=60).read())); break
        except Exception as e: time.sleep(4)
    else: return ('FAIL',s)
    out=[]
    for c,u in want[s]:
        m=D.get(u)
        if not m or m.get('license') not in OK: continue
        th=sorted(m['thumbnails']['images'],key=lambda i:abs(i['width']-256))[0]['url']
        out.append(dict(key=c,uid=u,name=m['name'],user=m['user'].get('displayName') or m['user'].get('username'),lic=OK[m['license']],faces=m.get('faceCount') or 0,likes=m.get('likeCount') or 0,url=m['viewerUrl'],th=th))
    return out
print(len(want),'shards',flush=True)
with ThreadPoolExecutor(8) as ex: R=list(ex.map(shard,want))
print('failed',[r[1] for r in R if type(r) is tuple])
F={}
for r in R:
    if type(r) is list:
        for x in r: F.setdefault(x['key'],[]).append(x)
G={}
for k in C:
    v=sorted(F.get(k,[]),key=lambda r:-r['likes'])
    if v: G[k]=v[:12]
json.dump(G,open('found4.json','w',encoding='utf8'),ensure_ascii=False); print({k:len(v) for k,v in F.items()})
