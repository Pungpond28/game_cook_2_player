import bpy,sys,numpy as np
o=sys.argv[sys.argv.index('--')+1:]
for n in ('warm_restaurant_night','warm_bar'):
    import glob
    p=[f for f in glob.glob('E:/Model/cook-duo-models/polyhaven/**/*.hdr',recursive=True) if n in f][0]
    im=bpy.data.images.load(p); w,h=im.size
    a=np.empty(w*h*4,dtype=np.float32); im.pixels.foreach_get(a); a=a.reshape(h,w,4)[...,:3]
    k=w//512; s=a[:h//k*k,:w//k*k].reshape(h//k,k,w//k,k,3).mean((1,3))
    t=s*1.2; t=(t*(2.51*t+.03))/(t*(2.43*t+.59)+.14); t=np.clip(t,0,1)**(1/2.2)
    q=np.ones((t.shape[0],t.shape[1],4),np.float32); q[...,:3]=t
    j=bpy.data.images.new(n,t.shape[1],t.shape[0]); j.pixels.foreach_set(q.ravel()); j.filepath_raw=o[0]+'/'+n+'.png'; j.file_format='PNG'; j.save()
    # small light map
    k2=w//256; e=a[:h//k2*k2,:w//k2*k2].reshape(h//k2,k2,w//k2,k2,3).mean((1,3)); q=np.ones((*e.shape[:2],4),np.float32); q[...,:3]=e
    j=bpy.data.images.new(n+'l',e.shape[1],e.shape[0],float_buffer=True); j.pixels.foreach_set(q.ravel()); j.filepath_raw=o[0]+'/'+n+'.hdr'; j.file_format='HDR'; j.save()
    print('OUT',n,w,h,e.shape)
