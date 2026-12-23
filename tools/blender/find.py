import json,urllib.request,urllib.parse,concurrent.futures as cf
def get(u):
    r=urllib.request.Request(u,headers={'User-Agent':'model-browser/1.0'}); return json.load(urllib.request.urlopen(r,timeout=40))
try:
    a=get('https://api.polyhaven.com/assets?type=models')
    w=['food','fruit','vegetable','kitchen','cook','pan','pot','bowl','plate','table','bottle','jar','spice','knife','spoon','cutting']
    print('PH',len(a)); print(' | '.join(k for k,v in a.items() if any(x in (v.get('tags',[])+[c.lower() for c in v.get('categories',[])]) for x in w)))
except Exception as e: print('PH err',e)
Q=['wok','gas stove burner','spatula','shrimp','raw chicken','raw pork','raw beef','egg','tomato','lime','lemon','cucumber','chili pepper','garlic','shallot','onion','spring onion','basil leaves','mushroom','carrot','cabbage','broccoli','corn','long bean','papaya','mango','potato','eggplant','ginger','lemongrass','galangal','peanut','tofu','noodles','rice bowl','fish sauce bottle','oil bottle','mortar pestle','cutting board','wooden table','ceramic plate','pineapple','bell pepper','avocado','cheese','bread','salmon','squid','coconut','kaffir lime','cilantro']
def s(q):
    try:
        r=get('https://api.sketchfab.com/v3/search?'+urllib.parse.urlencode({'type':'models','q':q,'downloadable':'true','sort_by':'-likeCount','count':24,'max_face_count':300000}))
        o=[]
        for m in r['results']:
            l=(m.get('license')or{}).get('label','?')
            if l not in('CC Attribution','CC0 Public Domain','CC Attribution-ShareAlike'):continue
            o.append({'q':q,'uid':m['uid'],'name':m['name'],'lic':l,'faces':m['faceCount'],'likes':m['likeCount'],'user':m['user']['username'],'thumb':sorted(m['thumbnails']['images'],key=lambda i:abs(i['width']-256))[0]['url'],'url':m['viewerUrl']})
        return q,o[:8]
    except Exception as e: return q,str(e)
with cf.ThreadPoolExecutor(5) as ex: R=dict(ex.map(s,Q))
json.dump(R,open('found.json','w'))
for q,o in R.items(): print(q,':',o if isinstance(o,str) else len(o), '' if isinstance(o,str) or not o else o[0]['name'][:40])
