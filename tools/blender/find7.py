# wider search: every downloadable CC BY / CC0 model on Sketchfab, whether or not it is in Objaverse; plus ambientCG leaf photographs
import json,gzip,sys,urllib.request,urllib.parse,time
from concurrent.futures import ThreadPoolExecutor
sys.stdout.reconfigure(encoding='ascii',errors='replace')
root=sys.argv[1]; P=json.load(gzip.open(root+'/object-paths.json.gz'))
Q={'omelette':['omelette','omelet food','fried egg omelette scan'],'prawn':['raw shrimp','prawn','cooked shrimp','tiger prawn'],'squid':['squid','calamari','cuttlefish food'],'chicken':['raw chicken breast','chicken meat','chicken pieces','grilled chicken'],
'tofu':['tofu','fried tofu'],'eggplant':['thai eggplant','green eggplant','eggplant slice'],'corn':['corn','sweet corn'],'lemongrass':['lemongrass','lemon grass'],'galangal':['galangal','ginger root','ginger'],'dough':['dough','pizza base'],'tortilla':['tortilla','taco','taco shell'],
'fishball':['fish ball','meatball','takoyaki'],'chashu':['chashu','ramen','pork belly'],'kimchi':['kimchi','napa cabbage'],'noodles':['noodles','spaghetti','pad thai'],'satay':['satay','skewer meat','kebab skewer','yakitori'],'chili':['dried chili','red chili','chili pepper'],
'sprout':['bean sprout','sprouts'],'long_bean':['green bean','string beans'],'mozzarella':['mozzarella','cheese ball'],'butter':['butter'],'olive':['olive','black olives'],'cashew':['cashew','nuts scan'],'greens':['bok choy','spinach','kale','water spinach'],'coriander':['cilantro','parsley'],'seaweed':['nori','onigiri'],'banana_leaf':['banana leaf'],'chopsticks':['chopsticks']}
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
