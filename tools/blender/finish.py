# copies the chosen baked models into the game and writes the credits module from the same list
import json,struct,os,io,shutil,sys
from PIL import Image
DST=sys.argv[1]
USE='chili garlic fried_egg egg lemon_leaf basil bacon beef pork2 chicken duck salmon tuna ham sausage chinese_sausage shrimp peanut cheese toast pineapple choco bell potato tomato cabbage napa strawberry pumpkin purple_eggplant carrot cucumber papaya mango shiitake mushroom mint lettuce shallot tortilla dough egg_half boiled_egg peas roll spring_onion blueberry'.split()+sys.argv[2:]
def read(p):
    f=open(p,'rb').read(); n=struct.unpack('<I',f[12:16])[0]; return json.loads(f[20:20+n]),f[28+n:]
def write(p,g,b):
    j=json.dumps(g,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); b+=b'\0'*(-len(b)%4)
    open(p,'wb').write(struct.pack('<4sIII4s',b'glTF',2,28+len(j)+len(b),len(j),b'JSON')+j+struct.pack('<I4s',len(b),b'BIN\0')+b)
def cut(p,q):
    g,b=read(p); m=g['materials'][0]; ti=g['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]
    ix=ti.get('source',ti.get('extensions',{}).get('EXT_texture_webp',{}).get('source')); v=g['images'][ix]['bufferView']
    out=b'';views=g['bufferViews']
    for i,w in enumerate(views):
        d=b[w.get('byteOffset',0):w.get('byteOffset',0)+w['byteLength']]
        if i==v:
            px=[(70,130,60,0) if min(c)>150 and max(c)-min(c)<60 else c+(255,) for c in Image.open(io.BytesIO(d)).convert('RGB').getdata()]
            size=Image.open(io.BytesIO(d)).size; n=Image.new('RGBA',size); n.putdata(px); o=io.BytesIO(); n.save(o,'WEBP',quality=85,exact=True); d=o.getvalue(); print('mint cut',sum(c[3]==0 for c in px)/len(px))
        out+=b'\0'*(-len(out)%4); w['byteOffset']=len(out); w['byteLength']=len(d); out+=d
    g['buffers'][0]['byteLength']=len(out)+(-len(out)%4); m['alphaMode']='MASK'; m['alphaCutoff']=0.5; m['doubleSided']=True; write(q,g,out)
C={x['key']:x for x in json.load(open('list2.json',encoding='utf8'))}
P={(x.get('key') or x.get('id')):x for x in json.load(open('picks.json',encoding='utf8'))}
J={j['id']:os.path.basename(j['src'])[:-4] for j in json.load(open('all.json',encoding='utf8'))}
seen={}
for i in USE:
    p='out/%s.glb'%i; q=os.path.join(DST,'models',i+'.glb')
    cut(p,q) if i=='mint' else shutil.copyfile(p,q)
    s=J[i]; x=C.get(s) or P[s]; seen.setdefault(x['uid'],[x['name'],x['user'],x['url'].replace('/none-','/'),x['lic']])
lic={'CC Attribution':'CC BY 4.0','CC0 Public Domain':'CC0'}
rows=sorted(([n,u,l,lic[c]] for n,u,l,c in seen.values()),key=lambda r:r[1].lower())
with open(os.path.join(DST,'js','credits.js'),'w',encoding='utf8') as f:
    f.write('// Written by the model script. [model, author, link, licence]. All were made smaller and re-coloured for the game.\nexport const CREDITS = [\n'+''.join('  '+json.dumps(r,ensure_ascii=False)+',\n' for r in rows)+'];\n')
print(len(USE),'models',len(rows),'credits',sum(os.path.getsize(os.path.join(DST,'models',i+'.glb')) for i in USE)//1024,'KB')
