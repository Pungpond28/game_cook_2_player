# Leafy plants from photographed leaves (ambientCG, CC0): each leaf is a curved mesh cut to its own outline, on modelled stems.
# blender -b --factory-startup -P leaves.py -- <outdir> [name,name]
import os
_src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'pieces.py'),encoding='utf-8').read()
exec(_src.split('\ndef tofu(')[0].replace("os.path.abspath(__file__)","r'%s'"%os.path.abspath(__file__)))
R='E:/Model/cook-duo-models/ambientcg/'
def load(p,cs):
    i=bpy.data.images.load(p); i.colorspace_settings.name=cs; w,h=i.size; a=np.empty(w*h*4,'f'); i.pixels.foreach_get(a); return a.reshape(h,w,4)[:,:,:3]
def pick(mask,x,y): # box of the leaf nearest to a point (rows run bottom-up)
    k=4; m=mask[::k,::k]; h,w=m.shape; ys,xs=np.nonzero(m); i=np.argmin((xs/w-x)**2+(ys/h-(1-y))**2); st=[(ys[i],xs[i])]; seen=np.zeros_like(m); seen[ys[i],xs[i]]=1
    while st:
        a,b=st.pop()
        for c,d in ((a+1,b),(a-1,b),(a,b+1),(a,b-1),(a+1,b+1),(a-1,b-1),(a+1,b-1),(a-1,b+1)):
            if 0<=c<h and 0<=d<w and m[c,d] and not seen[c,d]: seen[c,d]=1; st.append((c,d))
    ys,xs=np.nonzero(seen); own=np.kron(seen,np.ones((k,k)))[:mask.shape[0],:mask.shape[1]]>0; own|=np.roll(own,k,0)|np.roll(own,-k,0)|np.roll(own,k,1)|np.roll(own,-k,1); return max(0,ys.min()*k-k),(ys.max()+2)*k,max(0,xs.min()*k-k),(xs.max()+2)*k,own
def fit(a,H,W): # box-average to a size
    h,w=a.shape[:2]; o=0; q=4
    for i in range(q):
        for j in range(q): o=o+a[np.minimum(h-1,((np.arange(H)+(i+.5)/q)*h/H).astype(int))][:,np.minimum(w-1,((np.arange(W)+(j+.5)/q)*w/W).astype(int))]
    return o/q/q
def sheet(kind,pts,turn,tint,gamma,stem): # two leaves side by side over a strip of stem
    b=R+'LeafSet%s/LeafSet%s_2K-JPG_'%(kind,kind); C=load(b+'Color.jpg','Non-Color'); O=load(b+'Opacity.jpg','Non-Color')[:,:,0]>.5; N=load(b+'NormalGL.jpg','Non-Color')
    A=np.ones((1024,1024,4),'f'); M=np.zeros((1024,1024),'f'); G=np.ones((1024,1024,4),'f'); G[:,:,:3]=(.5,.5,1); info=[]
    for i,(x,y) in enumerate(pts):
        y0,y1,x0,x1,own=pick(O,x,y); m=(O&own)[y0:y1,x0:x1]; c=C[y0:y1,x0:x1]; n=N[y0:y1,x0:x1]
        if turn: m,c,n=[np.rot90(q,-1) for q in (m,c,n)]; n=np.stack([1-n[:,:,1],n[:,:,0],n[:,:,2]],-1) # rows run upwards, so this turns the tip up
        avg=c[m].mean(0); c=np.where(m[...,None],c,avg); c=np.clip(c,0,1)**gamma*tint; asp=m.shape[1]/m.shape[0]
        A[128:,i*512:i*512+512,:3]=fit(c,896,512); G[128:,i*512:i*512+512,:3]=fit(n,896,512); f=fit(m.astype('f'),896,512); M[128:,i*512:i*512+512]=f; info.append((f>.5,asp))
    t=np.linspace(0,1,1024)[None,:,None]; s=np.array(stem[0])*(1-t)+np.array(stem[1])*t; g=np.random.default_rng(1).normal(size=(128,1,1))*.03+np.random.default_rng(2).normal(size=(128,1024,1))*.012; A[:128,:,:3]=np.clip(s+g,0,1)
    return A,G,M,info
class Build:
    def __init__(s): s.V=[];s.F=[];s.U=[];s.k=0
    def add(s,V,F,U): s.V.append(V);s.F.append(np.asarray(F)+s.k);s.U.append(U);s.k+=len(V)
    def leaf(s,info,i,base,d,n,L,wide=1,arch=.25,fold=.18,wave=.03,seed=0,cut=True,nx=5,ny=11):
        mask,asp=info[i]; d=unit(np.array(d,float)); n=np.array(n,float); n=unit(n-d*(n@d)); sd=np.cross(d,n); r=np.random.default_rng(seed); ph=r.random(3)*6; V=[];U=[]
        rows=(1-np.cos(np.linspace(.09,pi-.09,ny)))/2
        for v in rows:
            row=np.nonzero(mask[min(895,int(v*896))])[0]; a,b=((row.min()+2)/512,row.max()/512) if cut and len(row)>2 else ((.49,.51) if cut else (0,1))
            for u in np.linspace(a,b,nx):
                x=(u-.5)*asp*wide; z=arch*(v*.9-v*v*1.25)+fold*abs(x)+wave*math.sin(v*9+ph[0]+u*3)*abs(u-.5)*2; V.append(np.array(base)+(d*v+sd*x+n*z)*L); U.append(((u+i)*.5,.125+v*.875))
        F=[]
        for j in range(ny-1):
            for q in range(nx-1): a=j*nx+q; F+=[(a,a+1,a+1+nx),(a,a+1+nx,a+nx)]
        s.add(np.array(V),F,U)
    def stem(s,pts,r0,r1,nu=6,n=8):
        P=curve(pts,n); V,F,a,t=tube(P,lambda A,B:r0+(r1-r0)*B,nu); s.add(V,F,np.stack([.01+t*.98,.02+.08*(a/TAU)],1)); return P
up=np.array([0,0,1.])
def kale(b,I,r):
    for i in range(3):
        y=(i-1)*.13; P=b.stem([(-.78,y*.6,.055),(-.35,y*.9,.06),(.05,y*1.5,.08)],.052,.036,8)
        for k,(at,sg) in enumerate(((5,1),(6,-1),(7,.12*(i-1)))): a=sg*(.55+.2*r.random()); d=np.array([math.cos(a),math.sin(a),.10+.05*k]); b.stem([P[at],P[at]+d*.12,P[at]+d*.24],.022,.012,5,4); b.leaf(I,(i+k)%2,P[at]+d*.21,d,up+[0,-.35*sg,0],.60+.12*r.random(),1.15,.22,.10,.07,i*9+k)
def spinach(b,I,r):
    for i in range(9):
        a=(i-4)*.13+r.normal()*.05; L=.55+.25*r.random(); z=.03+.018*(i%4); p=np.array([-.72+.1*r.random(),(i-4)*.018,z]); q=p+np.array([math.cos(a),math.sin(a),.05])*L; b.stem([p,(p+q)/2+[0,0,.03],q],.013,.011,5,5); b.leaf(I,i%2,q-[.01,0,0],(math.cos(a*1.5),math.sin(a*1.5),.10),up+[0,r.normal()*.4,0],.50+.12*r.random(),1,.22,.14,.05,i)
def glory(b,I,r):
    for i in range(7):
        y=(i-3)*.05; e=(i-3)*.11+r.normal()*.03; P=b.stem([(-.78+.08*r.random(),y,.03+.02*(i%3)),(-.2,y+e*.4,.05+.02*(i%3)),(.35,e*1.1+y,.07)],.021,.012,6,9)
        for k,at in enumerate((4,5,6,7,8)): sg=1 if k%2 else -1; a=e+sg*(.55-.07*k)*(k<4); b.leaf(I,(i+k)%2,P[at],(math.cos(a),math.sin(a),.12),up+[0,-.5*sg,0],.32+.09*r.random(),.62,.2,.2,.02,i*7+k,nx=3,ny=8)
def thaibasil(b,I,r):
    for i in range(4):
        e=(i-1.5)*.26; P=b.stem([(-.76,(i-1.5)*.06,.03),(-.2,e*.5,.06),(.42,e,.09)],.014,.008,5,9)
        for k,at in enumerate((3,4,5,6,7,8)):
            for sg in (1,-1): a=e+sg*(1.0-.11*k); b.leaf(I,(k+(sg>0))%2,P[at],(math.cos(a),math.sin(a),.18),up+[0,-.4*sg,0],.27+.07*math.sin(k*.6)+.03*r.random(),.85,.25,.16,.02,i*20+k*2+(sg>0),nx=3,ny=6)
        b.leaf(I,0,P[-1],(math.cos(e),math.sin(e),.3),up,.26,.8,.2,.2,.02,i,nx=3,ny=6)
def cilantro(b,I,r,n=8,x0=-.78):
    for i in range(n):
        e=(i-(n-1)/2)*.13+r.normal()*.04; q=np.array([.12+.2*r.random(),e*1.1,.07+.02*(i%4)]); P=b.stem([(x0+.08*r.random(),(i-(n-1)/2)*.018,.02+.012*(i%4)),(-.25,e*.35,.05+.012*(i%4)),q],.011,.007,5,8)
        for k,(at,a,L) in enumerate(((7,0,.42),(7,1.0,.34),(7,-1.0,.34),(5,.75,.28),(4,-.8,.27))): a=e+a+r.normal()*.12; d=np.array([math.cos(a),math.sin(a),.16+.1*r.random()]); b.stem([P[at],P[at]+d*.04,P[at]+d*.09],.006,.005,4,3); b.leaf(I,k%2,P[at]+d*.04,d,up+r.normal(size=3)*.25,L,1,.15,.15,.05,i*5+k,False,4,4)
K={'kale':(kale,'018',[(.19,.48),(.49,.48)],0,(.40,.66,.42),1.25,((.70,.80,.52),(.55,.72,.36)),0),'spinach':(spinach,'023',[(.32,.22),(.74,.52)],1,(.55,.72,.55),1.3,((.80,.72,.62),(.50,.68,.30)),0),
'morning_glory':(glory,'022',[(.5,.29),(.76,.29)],0,(.78,.98,.66),1.3,((.66,.76,.44),(.46,.64,.26)),0),'sweet_basil':(thaibasil,'005',[(.55,.46),(.78,.46)],0,(.62,.88,.55),1.25,((.42,.24,.32),(.45,.42,.28)),0),'coriander':(cilantro,'025',[(.5,.5),(.5,.13)],0,(.66,.86,.55),1.1,((.70,.80,.46),(.45,.66,.24)),1)}
def write(name,b,A,G,M,alpha):
    V=np.concatenate(b.V);F=np.concatenate(b.F);U=np.concatenate([np.asarray(u,float) for u in b.U]); V=V-(V.max(0)+V.min(0))/2; V=V*1.5/np.ptp(V,axis=0).max(); o=mesh(name,V,F); act(o)
    for p in o.data.polygons: p.use_smooth=True
    L=np.empty(len(o.data.loops),'i'); o.data.loops.foreach_get('vertex_index',L); o.data.uv_layers.new(name='uv').data.foreach_set('uv',U[L].astype('f').ravel())
    mt=bpy.data.materials.new(name); mt.use_nodes=True; o.data.materials.append(mt); nt=mt.node_tree; bs=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED'); bs.inputs['Roughness'].default_value=.55; mt.use_backface_culling=False; T={}
    A=A.copy(); A[:,:,3]=1
    if alpha: A[128:,:,3]=M[128:]
    for q,d in (('c',A),('n',G)):
        i=bpy.data.images.new(name+q,1024,1024,alpha=True); i.alpha_mode='CHANNEL_PACKED'
        if q=='n': i.colorspace_settings.name='Non-Color'
        i.pixels.foreach_set(d.ravel()); i.update()
        if q=='n': i.scale(512,512)
        i.pack(); x=nt.nodes.new('ShaderNodeTexImage'); x.image=i; T[q]=x
    nt.links.new(T['c'].outputs[0],bs.inputs['Base Color']); nm=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(T['n'].outputs[0],nm.inputs['Color']); nt.links.new(nm.outputs[0],bs.inputs['Normal'])
    if alpha: g=nt.nodes.new('ShaderNodeMath'); g.operation='GREATER_THAN'; g.inputs[1].default_value=.5; nt.links.new(T['c'].outputs[1],g.inputs[0]); nt.links.new(g.outputs[0],bs.inputs['Alpha'])
    p=os.path.join(out,name+'.glb'); bpy.ops.object.select_all(action='DESELECT'); act(o); bpy.ops.export_scene.gltf(filepath=p,export_format='GLB',use_selection=True,export_image_format='WEBP',export_image_quality=88,export_animations=False,export_yup=True); print('OUT',name,len(F),os.path.getsize(p)//1024,'KB',flush=True)
for name,(fn,kind,pts,turn,tint,gam,stem,alpha) in K.items():
  if only and name not in only: continue
  try:
    bpy.ops.wm.read_factory_settings(use_empty=True); r=np.random.default_rng(5); A,G,M,I=sheet(kind,pts,turn,np.array(tint),gam,stem); b=Build(); fn(b,I,r); write(name,b,A,G,M,alpha)
    b=Build()
    if alpha: cilantro(b,I,r,1,-.45)
    else: b.leaf(I,0,(0,0,0),(1,0,0),up,1,{'morning_glory':.62,'sweet_basil':.85}.get(name,1),.3,.16,.05,1); 
    if name in('kale','spinach'): b.stem([(-.25,0,-.01),(-.1,0,0),(.03,0,0)],.03 if name=='kale' else .016,.012,5,4)
    write(name+'_leaf',b,A,G,M,alpha)
  except Exception as e:
    import traceback; print('FAIL',name,repr(e)[:200],flush=True); traceback.print_exc()
