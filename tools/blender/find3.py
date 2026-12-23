import json,gzip,sys,urllib.request,urllib.parse,time
from concurrent.futures import ThreadPoolExecutor
root=sys.argv[1]; P=json.load(gzip.open(root+'/object-paths.json.gz'))
Q={'chicken':['raw chicken breast','chicken fillet raw','chicken meat','raw chicken'],'pork':['raw pork','pork belly','pork chop','raw meat','meat slice'],'beef':['raw steak','beef steak','beef meat','ribeye'],
'bacon':['bacon'],'sausage':['sausage','hot dog sausage'],'ham':['ham'],'duck':['roast duck','roasted chicken','peking duck'],'squid':['squid','calamari','squid food'],'tuna':['tuna','sashimi','tuna sushi'],'crabstick':['crab stick','surimi','kani'],
'tofu':['tofu'],'tomato':['tomato','tomato slice','cherry tomato'],'cucumber_cut':['cucumber slice','sliced cucumber'],'bell_green':['green bell pepper','bell pepper','capsicum'],'shallot':['shallot','red onion'],
'spring_onion':['green onion','spring onion','scallion','leek'],'lemongrass':['lemongrass','lemon grass'],'asparagus':['asparagus'],'basil':['basil','basil leaf','basil plant'],'coriander':['cilantro','coriander','parsley'],'leaves':['lime leaf','leaves scan','green leaf','bay leaf'],
'kale':['kale','chinese broccoli','bok choy','chard'],'spinach':['spinach','water spinach'],'lettuce':['lettuce leaf','lettuce','salad'],'sprout':['bean sprouts'],'papaya':['papaya','green papaya'],'pineapple':['pineapple','pineapple slice'],
'strawberry':['strawberry'],'blueberry':['blueberry'],'baby_corn':['baby corn'],'long_bean':['green bean','long bean','string beans','pea pod'],'peas':['peas'],'shiitake':['shiitake','mushroom food','champignon'],'pumpkin':['pumpkin scan','pumpkin realistic'],
'cashew':['cashew','nuts'],'fried_egg':['fried egg'],'boiled_egg':['boiled egg'],'toast':['toast','bread slice'],'butter':['butter'],'mozzarella':['mozzarella'],'olive':['olives','black olive'],'choco':['chocolate bar'],'tortilla':['tortilla','taco','pita bread'],
'sushi_roll':['sushi roll','maki'],'dough':['pizza dough','dough'],'pasta':['penne','macaroni','pasta'],'noodles':['noodles','ramen'],'rice':['rice bowl','fried rice','sushi rice'],'fish_sauce':['fish sauce','soy sauce','sauce bottle','vinegar bottle'],
'oil_bottle':['olive oil bottle','oil bottle'],'chopsticks':['chopsticks'],'plate':['ceramic plate','porcelain plate'],'bowl':['ceramic bowl','asian bowl'],'chili':['red chili','chili pepper'],'lime_half':['lime slice','lemon half'],'eggplant_thai':['thai eggplant','green eggplant'],'dried_shrimp':['dried shrimp','cooked shrimp','prawn']}
def get(u):
    for i in range(4):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=40))
        except Exception as e: time.sleep(2+3*i)
    return {}
def run(kq):
    k,q=kq; out=[]; u='https://api.sketchfab.com/v3/search?'+urllib.parse.urlencode({'type':'models','q':q,'downloadable':'true','count':24,'sort_by':'-likeCount'})
    for _ in range(5):
        d=get(u)
        for m in d.get('results',[]):
            lic=(m.get('license') or {}).get('label','')
            if m['uid'] in P and lic in('CC Attribution','CC0 Public Domain','CC Attribution-ShareAlike') and not m.get('isAgeRestricted'):
                th=sorted(m['thumbnails']['images'],key=lambda i:abs(i['width']-256))[0]['url']
                out.append(dict(key=k,uid=m['uid'],name=m['name'],user=m['user']['displayName'],lic=lic,faces=m['faceCount'],likes=m['likeCount'],url=m['viewerUrl'],th=th))
        u=d.get('next')
        if not u: break
    return out
with ThreadPoolExecutor(5) as ex: R=[x for r in ex.map(run,[(k,q) for k,v in Q.items() for q in v]) for x in r]
F={}
for r in R:
    L=F.setdefault(r['key'],[])
    if r['uid'] not in [x['uid'] for x in L]: L.append(r)
for k in F: F[k]=sorted(F[k],key=lambda r:-r['likes'])[:12]
json.dump(F,open(sys.argv[2],'w',encoding='utf8'),ensure_ascii=False,indent=0)
print({k:len(F.get(k,[])) for k in Q})
