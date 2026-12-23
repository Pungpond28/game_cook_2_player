import json
O='E:/Model/cook-duo-models/objaverse/'; R=open('mkjobs.py').read and None
def j(id,src=None,tris=1500,size=1.5,**k): return dict(id=id,src=O+(src or id)+'.glb',tris=tris,size=size,out='out/'+id+'.glb',**k)
a=[j('chili',tris=900),j('garlic',size=1.2),j('fried_egg',tris=1400),j('egg',tris=700,size=1.0),j('lemon_leaf',tris=700),j('pork',tris=1500),j('basil',tris=2500),j('beef_raw',tris=1500)]
json.dump(a,open('ja.json','w'))
