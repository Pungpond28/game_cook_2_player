import json
f3=json.load(open('found3.json',encoding='utf8'));f4=json.load(open('found4.json',encoding='utf8'))
print(list(f3)); print(list(f4))
def k(d,n):
    for x in d:
        if x==n or x.split('_(')[0]==n: return d[x]
    raise KeyError(n)
W=[('tomato',f4,'tomato',4),('squid',f4,'squid',4),('leek',f4,'green_onion',0),('scallion',f4,'green_onion',8),('beef_raw',f4,'steak',1),('beef_rib',f4,'beef',3),('sausage',f4,'sausage',8),('frank',f4,'sausage',7),('asparagus',f4,'asparagus',5),('oil_bottle',f4,'olive_oil',4),('glass_bottle',f4,'olive_oil',6),('butter_ch',f4,'butter',4),('boiled_egg',f4,'boiled_egg',3),('fried_egg2',f4,'egg_yolk',1),('egg_set',f4,'egg_yolk',5),('peas',f4,'green_bean',4),('sultana',f4,'pea',4),('napa',f4,'lettuce',9),('ham',f4,'ham',2),('bread',f4,'toast',4),('papaya',f4,'papaya',0),('chop',f4,'lamb-chop',1),
('pork',f3,'pork',3),('pork_chop',f3,'pork',5),('drumstick',f3,'chicken',11),('bacon',f3,'bacon',7),('bacon2',f3,'bacon',10),('duck',f3,'duck',0),('tuna_sushi',f3,'tuna',1),('red_onion',f3,'shallot',2),('bell_green',f3,'bell_green',3),('lemon_leaf',f3,'lemongrass',0),('basil',f3,'basil',8),('papaya_green',f3,'papaya',7),('pineapple',f3,'pineapple',3),('strawberry',f3,'strawberry',1),('blueberry',f3,'blueberry',3),('shiitake',f3,'shiitake',7),('pumpkin',f3,'pumpkin',4),('fried_egg',f3,'fried_egg',3),('toast',f3,'toast',7),('choco',f3,'choco',1),('tortilla',f3,'tortilla',10),('sushi_roll',f3,'sushi_roll',10),('dough',f3,'dough',11),('rice_bowl',f3,'rice',8)]
out=[]
for key,d,n,i in W:
    try: c=k(d,n)[i]; out.append(dict(c,key=key)); print(key,c['name'],c['user'],c['lic'],c['faces'])
    except Exception as e: print('MISS',key,repr(e))
json.dump(out,open('list2.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
