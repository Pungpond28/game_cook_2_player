from PIL import Image, ImageOps
T='E:/Model/cook-duo-models/polyhaven-textures/dark_wood_';O='C:/Users/user/Documents/cook-duo/public/models/'
for m,q in (('diff',82),('rough',75),('nor_gl',80)):
    im=Image.open(T+m+'.jpg'); im=im.convert('L') if m=='rough' else im.convert('RGB')
    im.resize((1024,1024)).save(O+'wood_'+m[:3]+'.webp',quality=q)
