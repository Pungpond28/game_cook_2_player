import json,gzip,sys,urllib.request,time
from concurrent.futures import ThreadPoolExecutor
root=sys.argv[1]; L=json.load(gzip.open(root+'/lvis-annotations.json.gz'))
C=['tomato','squid_(food)','green_onion','beef_(food)','steak_(food)','sausage','asparagus','olive_oil','vinegar','condiment','butter','boiled_egg','egg_yolk','green_bean','legume','pea_(food)','lettuce','ham','salmon_(food)','crabmeat','nut','toast_(food)','cucumber','papaya','chopstick','prawn','patty_(food)','lamb-chop','rib_(food)']
def get(cu):
    c,u=cu
    for i in range(3):
        try:
            m=json.load(urllib.request.urlopen(urllib.request.Request('https://api.sketchfab.com/v3/models/'+u,headers={'User-Agent':'Mozilla/5.0'}),timeout=20)); break
        except urllib.error.HTTPError as e:
            if e.code==404: return
            time.sleep(3)
        except Exception: time.sleep(2)
    else: return
    lic=(m.get('license') or {}).get('label','')
    if lic not in('CC Attribution','CC0 Public Domain','CC Attribution-ShareAlike') or m.get('isAgeRestricted'): return
    th=sorted(m['thumbnails']['images'],key=lambda i:abs(i['width']-256))[0]['url']
    return dict(key=c,uid=u,name=m['name'],user=m['user']['displayName'],lic=lic,faces=m['faceCount'],likes=m['likeCount'],url=m['viewerUrl'],th=th)
with ThreadPoolExecutor(12) as ex: R=[r for r in ex.map(get,[(c,u) for c in C for u in L[c]]) if r]
F={}
for r in R: F.setdefault(r['key'],[]).append(r)
G={}
for k,v in F.items():
    v.sort(key=lambda r:-r['likes'])
    for i in range(0,min(len(v),24),12): G[k+('' if i==0 else '+')]=v[i:i+12]
json.dump(G,open('found4.json','w',encoding='utf8'),ensure_ascii=False); print({k:len(v) for k,v in F.items()})
