# wider search: every downloadable CC BY / CC0 model on Sketchfab, whether or not it is in Objaverse; plus ambientCG leaf photographs
import json,gzip,sys,urllib.request,urllib.parse,time
from concurrent.futures import ThreadPoolExecutor
sys.stdout.reconfigure(encoding='ascii',errors='replace')
root=sys.argv[1]; P=json.load(gzip.open(root+'/object-paths.json.gz'))
Q={'tofu':['tofu food','tofu block scan','bean curd'],'chili':['chili pepper scan','red chilli','green chili pepper','jalapeno'],'squid':['squid ring','calamari rings','raw squid food'],'coriander':['cilantro herb','parsley scan','coriander plant'],
'kale':['chinese kale','bok choy scan','pak choi','swiss chard','collard'],'spinach':['spinach leaf','spinach scan','water spinach'],'sprout':['bean sprout','mung bean sprouts'],'baby_corn':['baby corn','babycorn'],'long_bean':['green beans scan','string bean','yardlong bean'],
'asparagus':['asparagus scan','asparagus'],'cashew':['cashew nut','cashew'],'butter':['butter stick','butter block'],'mozzarella':['mozzarella cheese','cheese cube','feta'],'olive':['black olive','olives food'],'pasta':['macaroni pasta','penne pasta','rigatoni','fusilli'],
'noodles':['udon noodles','ramen noodles scan'],'dough':['pizza dough','bread dough'],'eggplant_thai':['thai eggplant','round eggplant green'],'tortilla':['tortilla','flatbread scan','pita bread'],'seaweed':['nori','seaweed sheet'],'crabstick':['surimi','crab stick'],
'fishball':['fish ball','meatball food','meatball scan'],'chashu':['chashu','braised pork','pork belly cooked'],'fried_shallot':['fried onion','crispy onion'],'pork_rind':['pork rind','chicharron','pork crackling'],'corn':['corn kernels','sweet corn scan'],'sesame':['sesame seeds']}
def get(u):
    for i in range(3):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=25))
        except Exception as e: time.sleep(1+2*i)
    return {}
def run(kq):
    k,q=kq; out=[]
    d=get('https://api.sketchfab.com/v3/search?'+urllib.parse.urlencode({'type':'models','q':q,'downloadable':'true','count':24}))
    for m in d.get('results',[]):
        lic=(m.get('license') or {}).get('label','')
        if lic in('CC Attribution','CC0 Public Domain'):
            th=sorted(m['thumbnails']['images'],key=lambda i:abs(i['width']-256))[0]['url']
            out.append(dict(key=k,uid=m['uid'],name=m['name'],user=m['user']['displayName'],lic=lic,faces=m['faceCount'],likes=m['likeCount'],url=m['viewerUrl'],th=th,ob=m['uid'] in P))
    return out
with ThreadPoolExecutor(6) as ex: R=[x for r in ex.map(run,[(k,q) for k,v in Q.items() for q in v]) for x in r]
F={}
for r in R:
    L=F.setdefault(r['key'],[])
    if r['uid'] not in [x['uid'] for x in L]: L.append(r)
json.dump(F,open(sys.argv[2],'w',encoding='utf8'),ensure_ascii=False,indent=0)
for k in Q: print(k,len(F.get(k,[])),'in objaverse',sum(x['ob'] for x in F.get(k,[])))
a=get('https://ambientcg.com/api/v2/full_json?'+urllib.parse.urlencode({'q':'leaf','limit':60,'include':'tagData'}))
print('ambientcg',[(x['assetId'],','.join(x.get('tags',[]))[:50]) for x in a.get('foundAssets',[])])
