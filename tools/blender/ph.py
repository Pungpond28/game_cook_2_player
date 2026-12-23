import json,urllib.request,os,sys,concurrent.futures as cf,hashlib
D='E:/Model/cook-duo-models/polyhaven'
H={'User-Agent':'model-browser/1.0'}
def raw(u): return urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=120).read()
def one(k,typ='gltf'):
    try:
        f=json.loads(raw('https://api.polyhaven.com/files/'+k)); n=0
        if 'gltf' in f:
            g=f['gltf']['1k']['gltf']; L=[(os.path.basename(g['url']),g['url'],g['md5'])]+[(p,v['url'],v['md5']) for p,v in g['include'].items()]
        elif 'hdri' in f: g=f['hdri']['1k']['hdr']; L=[(os.path.basename(g['url']),g['url'],g['md5'])]
        else: L=[(os.path.basename(f[m]['1k']['jpg']['url']),f[m]['1k']['jpg']['url'],f[m]['1k']['jpg']['md5']) for m in('Diffuse','nor_gl','Rough','AO') if m in f]
        for p,u,m in L:
            assert '..' not in p and not os.path.isabs(p)
            o=os.path.join(D,k,p); os.makedirs(os.path.dirname(o),exist_ok=True); b=raw(u); assert hashlib.md5(b).hexdigest()==m; open(o,'wb').write(b); n+=len(b)
        return k,round(n/1e6,1)
    except Exception as e: return k,repr(e)[:100]
with cf.ThreadPoolExecutor(5) as ex:
    for r in ex.map(one,sys.argv[1:]): print(*r,end=' | ')
