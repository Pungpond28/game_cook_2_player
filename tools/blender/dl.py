# download objaverse glbs by uid: args = root, json list of {key,uid}
import json,gzip,sys,os,urllib.request
from concurrent.futures import ThreadPoolExecutor
root,lst=sys.argv[1:3]
P=json.load(gzip.open(root+'/object-paths.json.gz'))
def go(p):
    if p['uid'] not in P: return
    out=f"{root}/{p['key']}.glb"
    if os.path.exists(out): return
    try:
        r=urllib.request.Request('https://huggingface.co/datasets/allenai/objaverse/resolve/main/'+P[p['uid']],headers={'User-Agent':'Mozilla/5.0'})
        b=urllib.request.urlopen(r,timeout=120).read()
        assert b[:4]==b'glTF'
        open(out,'wb').write(b); print(p['key'],len(b)//1024,'KB',flush=True)
    except Exception as e: print(p['key'],'FAIL',str(e)[:80],flush=True)
with ThreadPoolExecutor(4) as ex: list(ex.map(go,json.load(open(lst,encoding='utf8'))))
