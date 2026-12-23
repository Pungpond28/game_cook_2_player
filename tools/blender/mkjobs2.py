import json
O='E:/Model/cook-duo-models/objaverse/'
def j(id,src=None,tris=1200,size=1.5,**k): return dict(id=id,src=O+(src or id)+'.glb',tris=tris,size=size,out='out/'+id+'.glb',**k)
J=[j('bacon'),j('beef','beef_raw'),j('beef_rib'),j('chicken','pork',hsv=[.02,.45,1.25]),j('pork2','chop'),j('duck',tris=2000),
j('salmon',only='^defaultMaterial$'),j('tuna','tuna_sushi',only='^toro1'),j('ham'),j('sausage','frank'),j('chinese_sausage','sausage',hsv=[0,1.1,.7]),j('sausage2','sausage'),
j('shrimp',drop='^Object_4$',tris=2500),j('peanut'),j('cheese'),j('cheese_y','butter_ch'),j('toast'),j('bread'),j('pineapple',tris=2500),j('choco'),
j('bell','bell_red'),j('bell_green'),j('potato'),j('tomato',tris=1500),j('cabbage',tris=1800),j('napa',tris=2500),j('strawberry'),j('pumpkin',only='pumpkin',tris=1500),
j('green_chili','chili',tris=900,hsv=[.3,.9,.75],hue=[.9,.1]),j('fried_chili','chili',tris=900,hsv=[0,.9,.42]),
j('purple_eggplant','eggplant'),j('carrot'),j('cucumber'),j('papaya','papaya_green'),j('mango'),j('corn',only='Object'),j('shiitake'),j('mushroom'),
j('mint',only='myata',tris=1800),j('lettuce','lettuce_head',tris=2500),j('shallot','red_onion',size=1.1),j('dough'),j('tortilla'),j('boiled_egg',size=1.0),
j('egg_half','egg_set',only='Cylinder.002'),j('peas'),j('roll','sushi_roll',tris=1800),j('spring_onion','leek'),j('blueberry',tris=500,size=.6),j('broccoli',tris=2500),j('coconut',tris=2000),
j('drumstick'),j('wok',tris=3500,size=4,px=1024),j('mortar',tris=2500,size=3),j('spatula',tris=1500,size=3),j('shrimp_fried',tris=1800),j('asparagus',tris=1200)]
json.dump(J,open('jb.json','w'))
