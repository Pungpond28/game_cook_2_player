import sys
from PIL import Image
o=sys.argv[1]; T='E:/Model/cook-duo-models/polyhaven-textures/'
W=Image.new('RGB',(1040,780))
for i,n in enumerate(['warm_restaurant_night','warm_bar']): W.paste(Image.open(f'{o}/{n}.png').convert('RGB').resize((520,260)),(i*520,0))
for i,n in enumerate(['dark_wooden_planks','dark_wood','lacquered_cherry_wood','kitchen_wood']): W.paste(Image.open(T+n+'_diff.jpg').resize((260,260)),(i*260,270))
W.save(o+'/m.png')
