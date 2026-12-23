import json,urllib.request,urllib.parse,io,concurrent.futures as cf
from PIL import Image,ImageDraw
def raw(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'model-browser/1.0'}),timeout=40).read()
import sys
NOIM=len(sys.argv)>1
Q={'wok':'wok','gas stove':'stove|burner|gas','spatula':'spatula|turner','shrimp':'shrimp|prawn','chicken breast raw':'chicken','chicken leg':'chicken|drum','pork belly':'pork|bacon','raw beef steak':'beef|steak|meat','egg':'egg','fried egg':'egg','tomato':'tomato','cucumber':'cucumber','red chili pepper':'chil|pepper','garlic':'garlic','shallot':'shallot|onion','spring onion':'onion|scallion|leek','basil':'basil','mint leaves':'mint|leaf|leaves|cilantro|parsley','mushroom food':'mushroom|champignon|shiitake','carrot':'carrot','cabbage':'cabbage','broccoli':'broccoli','corn cob':'corn','green beans':'bean','papaya':'papaya','mango':'mango','potato':'potato','eggplant':'eggplant|aubergine','peanut':'peanut','tofu':'tofu','noodles':'noodle|ramen|pasta','rice':'rice','sauce bottle':'sauce|soy|ketchup','olive oil bottle':'oil','mortar and pestle':'mortar|pestle','pineapple':'pineapple','bell pepper':'pepper|paprika','cheese':'cheese','salmon':'salmon','squid':'squid|calamari','coconut':'coconut','banana leaf':'banana','lettuce':'lettuce|salad','chopsticks':'chopstick','strawberry':'strawberr','lemongrass':'lemongrass|grass'}
import re
def s(q):
    o={}
    for x in('-relevance','-likeCount'):
        p={'type':'models','q':q,'downloadable':'true','count':24,'max_face_count':400000}
        if x!='-relevance': p['sort_by']=x
        try: r=json.loads(raw('https://api.sketchfab.com/v3/search?'+urllib.parse.urlencode(p)))['results']
        except Exception: continue
        for m in r:
            l=(m.get('license')or{}).get('label','?')
            if l in('CC Attribution','CC0 Public Domain') and re.search(Q[q],m['name'],re.I) and not re.search('low ?poly|styli|cartoon|anime',m['name'],re.I): o[m['uid']]=dict(uid=m['uid'],name=m['name'],lic=l,faces=m['faceCount'],likes=m['likeCount'],user=m['user']['username'],url=m['viewerUrl'],thumb=min(m['thumbnails']['images'],key=lambda i:abs(i['width']-256))['url'])
    L=sorted(o.values(),key=lambda m:-m['likes'])[:7]
    for m in L:
        if NOIM: m['im']=Image.new('RGB',(150,100)); continue
        try: m['im']=Image.open(io.BytesIO(raw(m['thumb']))).convert('RGB').resize((150,100))
        except Exception: m['im']=Image.new('RGB',(150,100))
    return q,L
with cf.ThreadPoolExecutor(5) as ex: R=list(ex.map(s,Q))
for part in range(3):
    P=R[part*16:part*16+16]; I=Image.new('RGB',(150*7+90,102*len(P)),'white'); d=ImageDraw.Draw(I)
    for y,(q,L) in enumerate(P):
        d.text((2,y*102+40),q[:15],fill='black')
        for x,m in enumerate(L): I.paste(m['im'],(90+x*150,y*102)); d.text((92+x*150,y*102+88),f"{m['faces']//1000}k",fill='yellow',stroke_width=1,stroke_fill='black')
    NOIM or I.save(f's{part}.png')
for q,L in R:
    for m in L: m.pop('im',0)
json.dump(dict(R),open('cand.json','w',encoding='utf-8'),ensure_ascii=False)
print([ (q,len(L)) for q,L in R])
