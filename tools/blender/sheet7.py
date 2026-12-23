# contact sheets of found7.json, objaverse ones first (they download without a login)
import json,sys,io,urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
F=json.load(open('found7.json',encoding='utf8')); out=sys.argv[1]; T=112
def get(u):
    try: return Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=20).read())).convert('RGB').resize((T,84))
    except Exception: return Image.new('RGB',(T,84),'#400')
ks=list(F)
for k in ks: F[k].sort(key=lambda x:not x['ob'])
json.dump(F,open('found7s.json','w',encoding='utf8'),ensure_ascii=False)
for part in range(4):
    K=ks[part*7:part*7+7]; W=Image.new('RGB',(70+T*14,86*2*len(K)),'white'); D=ImageDraw.Draw(W); jobs=[]
    for r,k in enumerate(K):
        D.text((2,172*r+30),k[:11],fill='black')
        for c,x in enumerate(F[k][:28]): jobs.append((r*2+c//14,c%14,c,x))
    with ThreadPoolExecutor(16) as ex: I=list(ex.map(lambda j:get(j[3]['th']),jobs))
    for (r,c,n,x),im in zip(jobs,I):
        W.paste(im,(70+c*T,86*r)); D.text((72+c*T,86*r+2),str(n)+('*' if x['ob'] else ''),fill='red')
    W.save(f'{out}/c7_{part}.jpg',quality=82)
