# Peels the scanned prawn: head off, legs off, body curled round its belly, shell bands in pale grey so that heat can colour it.
import bpy, bmesh, sys, math, numpy as np
src, out = sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
o=[x for x in bpy.data.objects if x.type=='MESH'][0]; bpy.context.view_layer.objects.active=o; o.select_set(True)
o.data.transform(o.matrix_world); o.matrix_world.identity(); o.parent=None
P=np.array([v.co[:] for v in o.data.vertices]); print('box',P.min(0),P.max(0))
n=P[:,0]; bins=np.linspace(n.min(),n.max(),13)
for i in range(12):
    q=P[(n>=bins[i])&(n<=bins[i+1])]; print(round(bins[i],2),'z',q[:,2].min().round(3),q[:,2].max().round(3),'med',np.median(q[:,2]).round(3),'y',q[:,1].min().round(3),q[:,1].max().round(3))

me=o.data; bm=bmesh.new(); bm.from_mesh(me); uv=bm.loops.layers.uv.active; CUT=-0.27
bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
r=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(CUT,0,0),plane_no=(1,0,0),clear_inner=True)
isl=[]; seen=set()
for v in bm.verts:
    if v in seen: continue
    st=[v]; seen.add(v); g=[]
    while st:
        a=st.pop(); g.append(a)
        for e in a.link_edges:
            b=e.other_vert(a)
            if b not in seen: seen.add(b); st.append(b)
    isl.append(g)
isl.sort(key=len); print('islands',[len(g) for g in isl][-6:])
bmesh.ops.delete(bm,geom=[v for g in isl[:-1] if len(g)<60 for v in g],context='VERTS')
xs=np.linspace(CUT,0.73,30); V=[(v.co.x,v.co.z) for v in bm.verts]
top=np.array([max([z for x,z in V if abs(x-c)<0.06] or [0.3]) for c in xs]); top=np.convolve(np.pad(top,2,'edge'),np.ones(5)/5,'valid')
L=0.73-CUT; TH=4.25
def prof(x): # plump at the head end, thin at the tail
    t=(x-CUT)/L; return 0.105*(1-0.52*max(0,t)**1.4)*(0.55+0.45*min(1,max(0,t)/0.10))
orig={}
for v in bm.verts:
    x,y,z=v.co; t=(x-CUT)/L; T=np.interp(x,xs,top); tail=max(0,min(1,(t-0.80)/0.08)); h=0.19*(1-0.42*max(0,t))
    c=T-h/2; dz=(z-c)/(h/2)
    if dz<-1: dz=-1+(dz+1)*(0.06*(1-tail)+tail*0.8)
    dy=y/0.072; dy=max(-1.15,min(1.15,dy)) if tail<0.5 else dy*0.8
    r=prof(x); orig[v]=(t,dz,dy)
    a=TH*t*(1-0.10*t); R=0.255*(1-0.18*t); rho=R+dz*r
    v.co=(rho*math.cos(a),rho*math.sin(a),dy*r*0.92)
bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
edge=[e for e in bm.edges if e.is_boundary and all(orig[v][0]<0.02 for v in e.verts)]
def uvof(v): return next((l[uv].uv.copy() for l in v.link_loops),None)
UV={v:uvof(v) for e in edge for v in e.verts}
if edge:
    vs=list(UV); c=sum((v.co for v in vs),vs[0].co*0)/len(vs); cv=bm.verts.new((c.x,c.y-0.035,c.z)); orig[cv]=(0,0,0)
    for e in edge:
        f=bm.faces.new((e.verts[0],e.verts[1],cv)); f.smooth=True
        for l in f.loops: l[uv].uv=UV.get(l.vert,UV[e.verts[0]])
bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
for f in bm.faces: f.smooth=True
bmesh.ops.triangulate(bm,faces=bm.faces)
N=512; val=np.full((N,N),-1.0)
for f in bm.faces:
    q=[(l[uv].uv.x*N,(l[uv].uv.y%1)*N) for l in f.loops]; w=[orig.get(l.vert,(0,0,0)) for l in f.loops]
    (x0,y0),(x1,y1),(x2,y2)=q; d=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
    if abs(d)<1e-9: continue
    X,Y=np.meshgrid(np.arange(max(0,int(min(x0,x1,x2))-1),min(N,int(max(x0,x1,x2))+2)),np.arange(max(0,int(min(y0,y1,y2))-1),min(N,int(max(y0,y1,y2))+2)))
    if X.size==0: continue
    a=((y1-y2)*(X+.5-x2)+(x2-x1)*(Y+.5-y2))/d; b=((y2-y0)*(X+.5-x2)+(x0-x2)*(Y+.5-y2))/d; c=1-a-b; k=(a>-.03)&(b>-.03)&(c>-.03)
    t,z,y=[a*w[0][i]+b*w[1][i]+c*w[2][i] for i in range(3)]
    seg=np.abs(((t*7.2)%1)-0.5)*2; band=np.clip((seg-0.45)/0.35,0,1)*np.clip((z+0.75)/0.8,0,1); back=np.clip((z-0.45)/0.5,0,1)*0.55
    e=np.clip(np.maximum(band*0.95,back),0,1); e=np.maximum(e,np.clip((t-0.82)/0.05,0,1)); v=0.68-0.50*e
    val[Y[k],X[k]]=v[k]
for _ in range(12):
    e=val<0
    if not e.any(): break
    for s in ((0,1),(0,-1),(1,0),(-1,0)):
        r=np.roll(val,s,(0,1)); k=(val<0)&(r>=0); val[k]=r[k]
val[val<0]=0.6
m=o.data.materials[0]; ims=[nd.image for nd in m.node_tree.nodes if nd.type=='TEX_IMAGE']; im=next(i for i in ims if i.size[0]==512)
px=np.array(im.pixels[:]).reshape(N,N,4); g=px[...,:3]@[.35,.45,.2]; lo,hi=np.percentile(g,[5,95]); g=np.clip((g-lo)/(hi-lo),0,1)
lin=np.clip(val*(0.86+0.28*g),0.03,0.8); s=np.where(lin<=0.0031308,lin*12.92,1.055*lin**(1/2.4)-0.055)
px[...,0]=s; px[...,1]=s*0.985; px[...,2]=s*0.975; px[...,3]=1; im.pixels[:]=px.ravel().tolist(); im.update(); im.pack()
bm.to_mesh(me); me.update()
C=np.array([v.co[:] for v in me.vertices]); mid=(C.min(0)+C.max(0))/2; k=1/(C.max(0)-C.min(0)).max()
for v in me.vertices: v.co=[(v.co[i]-mid[i])*k for i in range(3)]
if me.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
print('tris',len(me.polygons),'size',(C.max(0)-C.min(0))*k)
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_image_format='WEBP',export_yup=True,export_animations=False)
