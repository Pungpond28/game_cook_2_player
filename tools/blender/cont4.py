import json,sys,io,urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
F=json.load(open('found4.json',encoding='utf8')); ks=list(F); W,H=130,98
def th(r):
    try: return Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(r['th'],headers={'User-Agent':'Mozilla/5.0'}),timeout=20).read())).convert('RGB').resize((W,H))
    except Exception: return Image.new('RGB',(W,H),'red')
with ThreadPoolExecutor(12) as ex: T=dict(zip([(k,i) for k in ks for i in range(len(F[k]))],ex.map(th,[r for k in ks for r in F[k]])))
for s in range(0,len(ks),14):
    g=ks[s:s+14]; im=Image.new('RGB',(12*W+90,14*(H+12)),'white'); d=ImageDraw.Draw(im)
    for y,k in enumerate(g):
        d.text((2,y*(H+12)+40),k,fill='black')
        for i,r in enumerate(F[k]):
            im.paste(T[k,i],(90+i*W,y*(H+12))); d.text((92+i*W,y*(H+12)+H),f"{i} {r['faces']//1000}k {r['name'][:14]}".encode('ascii','ignore').decode(),fill='black')
    im.save(f'd{s//14}.png')
