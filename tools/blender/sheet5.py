import json,sys,io,urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
F=json.load(open('found5.json',encoding='utf8')); out=sys.argv[1]; T=118
def get(u):
    try: return Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=25).read())).convert('RGB').resize((T,88))
    except Exception: return Image.new('RGB',(T,88),'#400')
ks=list(F)
for part in range(2):
    K=ks[part::2]; W=Image.new('RGB',(70+T*12,92*len(K)),'white'); D=ImageDraw.Draw(W); jobs=[]
    for r,k in enumerate(K):
        D.text((2,92*r+30),k[:11],fill='black')
        for c,x in enumerate(F[k][:12]): jobs.append((r,c,x))
    with ThreadPoolExecutor(12) as ex: I=list(ex.map(lambda j:get(j[2]['th']),jobs))
    for (r,c,x),im in zip(jobs,I):
        W.paste(im,(70+c*T,92*r)); D.text((72+c*T,92*r+2),str(c)+('*' if x['ob'] else ''),fill='red')
    W.save(f'{out}/c5_{part}.jpg',quality=80)
ids=[24,29,22,23,14,16,10,5,18,4,9,20,2,1,3,25,17,26]
L=[f'LeafSet{i:03d}' for i in ids]+['Leaf001','Leaf002','Leaf003']
def g2(n):
    for u in (f'https://acg-media.struffelproductions.com/file/ambientCG-Web/media/thumbnail/256-JPG-FFFFFF/{n}.jpg',f'https://cdn3.struffelproductions.com/file/ambientCG/media/thumbnail/256-JPG-FFFFFF/{n}.jpg'):
        try: return Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=20).read())).convert('RGB').resize((190,190))
        except Exception as e: err=e
    print(n,str(err)[:60]); return Image.new('RGB',(190,190),'#400')
with ThreadPoolExecutor(8) as ex: I=list(ex.map(g2,L))
W=Image.new('RGB',(190*7,190*3),'white'); D=ImageDraw.Draw(W)
for i,im in enumerate(I): W.paste(im,(i%7*190,i//7*190)); D.text((i%7*190+3,i//7*190+3),L[i],fill='red')
W.save(out+'/leaf.jpg',quality=80)
