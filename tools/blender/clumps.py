# Detailed piles (rice, noodles, mince) modelled grain by grain, then baked onto one light mesh each.
# blender -b --factory-startup -P clumps.py -- <outdir> [name,name]
import bpy,sys,os,math,time,numpy as np
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]; out=a[0]; only=a[1].split(',') if len(a)>1 else None
def unit(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def ball(nu,nv):
    V=[[0,0,1]]+[[math.sin(math.pi*i/nv)*math.cos(2*math.pi*j/nu),math.sin(math.pi*i/nv)*math.sin(2*math.pi*j/nu),math.cos(math.pi*i/nv)] for i in range(1,nv) for j in range(nu)]+[[0,0,-1]]
    F=[(0,1+j,1+(j+1)%nu) for j in range(nu)]
    for i in range(nv-2):
        for j in range(nu):
            p=1+i*nu; F+=[(p+j,p+nu+j,p+nu+(j+1)%nu),(p+j,p+nu+(j+1)%nu,p+(j+1)%nu)]
    e=len(V)-1; F+=[(e,e-nu+(j+1)%nu,e-nu+j) for j in range(nu)]
    return np.array(V,float),np.array(F)
def grains(r,E,n,L,W,lo,tilt,rough=0,nu=8,nv=6):
    B,F=ball(nu,nv); Vs=[];Fs=[];S=[];k=0
    for i in range(n):
        d=unit(r.normal(size=3)); f=lo+(1-lo)*r.random()**.6; c=d*E*f; N=unit(d/E)
        t=unit(np.cross(N,r.normal(size=3))+N*r.normal()*tilt); s=unit(np.cross(N,t)); u=np.cross(t,s)
        l=L*(.82+.36*r.random()); w=W*(.85+.3*r.random(3)); P=B.copy()
        if rough: P=P*(1+rough*np.sin(P@r.normal(size=(3,3))*2.6+r.random(3)*6).sum(1,keepdims=True)/2)
        z=P[:,2:3]; bend=(z**2)*l*.05
        P=c+t*z*l/2+s*(P[:,0:1]*w[0]/2+bend)+u*P[:,1:2]*w[1]/2
        Vs.append(P);Fs.append(F+k);k+=len(P);S+=[r.random()]*len(P)
    return np.concatenate(Vs),np.concatenate(Fs),np.array(S)
def strands(r,E,n,W,T,length,lo,seg=70,ring=8):
    Vs=[];Fs=[];S=[];k=0
    pack=9 if W<.08 else 2
    for i in range(n):
        t=np.linspace(0,1,seg)
        if i%pack==0: # strands lie side by side in locks, like noodles do
            ax=unit(r.normal(size=3)*[.7,.7,1.3]); p=unit(np.cross(ax,r.normal(size=3))); q=np.cross(ax,p); a0=r.random()*6; wv=[(r.normal()*.42/(m+1),r.random()*6) for m in range(4)]
        ang=t*length*(.8+.3*r.random())+a0+r.normal()*.25
        w=sum(h*np.sin((m+1)*2.4*t*length/3+f0+r.normal()*.12) for m,(h,f0) in enumerate(wv))+(i%pack-pack/2)*W*1.9+r.normal()*W*.7+.02*np.sin(t*14+r.random()*6)
        d=unit(np.cos(ang)[:,None]*p+np.sin(ang)[:,None]*q+w[:,None]*ax)
        f=lo+(1-lo)*(i/n)+.03*np.sin(t*9+r.random()*6); C=d*E*f[:,None]; N=unit(d/E); D=unit(np.gradient(C,axis=0)); X=unit(np.cross(N,D)); U=np.cross(D,X)
        tw=.5*np.sin(t*7+r.random()*6)*(1 if W>T*1.5 else 0); c,s=np.cos(tw)[:,None],np.sin(tw)[:,None]; X,U=X*c+U*s,U*c-X*s
        g=np.linspace(0,2*math.pi,ring,endpoint=False); end=np.minimum(1,np.minimum(t,1-t)*40+.25)[:,None]
        P=np.concatenate([C+(X*math.copysign(abs(math.cos(h))**.6,math.cos(h))*W/2+U*math.copysign(abs(math.sin(h))**.8,math.sin(h))*T/2)*end for h in g],1).reshape(-1,3)
        F=[]
        for j in range(seg-1):
            for m in range(ring):
                A=j*ring+m;B=j*ring+(m+1)%ring; F+=[(A,B,B+ring),(A,B+ring,A+ring)]
        Vs.append(P);Fs.append(np.array(F)+k);k+=len(P);S+=[r.random()]*len(P)
    return np.concatenate(Vs),np.concatenate(Fs),np.array(S)
flat=np.array([.5,.42,.3]); dome=np.array([.5,.47,.25])
def settle(V,amp=.1): # a heap on a plate: uneven, spreading at the foot, level underneath
    d=unit(V/dome); q=np.random.default_rng(3); k=1+amp*sum(np.sin(d@q.normal(size=3)*(2+m)+q.random()*6)/(1+m*.5) for m in range(5))/2
    V=V*k[:,None]; low=np.clip(1-V[:,2]/.25,0,1)[:,None]; V[:,:2]*=(.9+.16*low**2); V[:,2]=np.where(V[:,2]<0,V[:,2]*.1,V[:,2]); return V
def heaped(b): V,F,S=b; return settle(V),F,S
J={ # build, dark colour, light colour, core, triangles, roughness
'rice':(lambda r:grains(r,flat,2300,.125,.036,.84,.35),(.80,.77,.69),(.97,.95,.90),.84,600,.42),
'noodle_thin':(lambda r:strands(r,flat,162,.036,.034,7,.76),(.86,.76,.55),(.98,.92,.76),.78,1100,.36),
'noodle_flat':(lambda r:strands(r,flat,56,.15,.022,5,.8),(.88,.84,.74),(.98,.96,.90),.84,1100,.3),
'mince':(lambda r:grains(r,flat,420,.15,.105,.72,.8,.35,12,8),(.62,.44,.36),(.86,.70,.60),.74,600,.5),
'rice_mound':(lambda r:heaped(grains(r,dome,7000,.056,.0165,.93,.4)),(.80,.77,.69),(.97,.95,.90),.92,2400,.42),
'thin_mound':(lambda r:heaped(strands(r,dome,330,.02,.019,9,.85,130)),(.86,.76,.55),(.98,.92,.76),.86,2800,.36),
'flat_mound':(lambda r:heaped(strands(r,dome,110,.1,.013,6,.84,100)),(.88,.84,.74),(.98,.96,.90),.86,2800,.3),
'paste':(lambda r:grains(r,flat,1500,.075,.05,.82,.8,.4,8,6),(.50,.42,.36),(.92,.86,.78),.82,500,.45)}
def mesh(n,V,F,S=None):
    m=bpy.data.meshes.new(n); m.from_pydata(V.tolist(),[],F.tolist()); m.update()
    for p in m.polygons: p.use_smooth=True
    if S is not None: m.color_attributes.new('s','FLOAT_COLOR','POINT').data.foreach_set('color',np.repeat(S,4).astype('f'))
    o=bpy.data.objects.new(n,m); bpy.context.collection.objects.link(o); return o
def act(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
for name,(build,dark,light,core,ntri,rough) in J.items():
    if only and name not in only: continue
    t0=time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); r=np.random.default_rng(7)
    sc=bpy.context.scene; sc.world=bpy.data.worlds.new('w')
    V,F,S=build(r); B,G=ball(32,20); k=len(V); big=name.endswith('_mound'); V=np.concatenate([V,settle(B*dome*core) if big else B*flat*core]); F=np.concatenate([F,G+k]); S=np.concatenate([S,np.zeros(len(B))])
    hi=mesh('hi',V,F,S); low=hi.copy(); low.data=hi.data.copy(); bpy.context.collection.objects.link(low); act(low)
    m=low.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=.011 if big else .016; bpy.ops.object.modifier_apply(modifier='r')
    n=sum(len(p.vertices)-2 for p in low.data.polygons); m=low.modifiers.new('d','DECIMATE'); m.ratio=ntri/n; bpy.ops.object.modifier_apply(modifier='d')
    for p in low.data.polygons: p.use_smooth=True
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
    hm=bpy.data.materials.new('h'); hm.use_nodes=True; T=hm.node_tree; T.nodes.clear(); O=T.nodes.new('ShaderNodeOutputMaterial'); e=T.nodes.new('ShaderNodeEmission'); at=T.nodes.new('ShaderNodeAttribute'); at.attribute_name='s'
    mx=T.nodes.new('ShaderNodeValToRGB'); mx.color_ramp.elements[0].color=(*[c**2.2 for c in dark],1); mx.color_ramp.elements[1].color=(*[c**2.2 for c in light],1)
    T.links.new(at.outputs['Fac'],mx.inputs[0]); T.links.new(mx.outputs[0],e.inputs[0]); T.links.new(e.outputs[0],O.inputs[0]); hi.data.materials.append(hm)
    mt=bpy.data.materials.new(name); mt.use_nodes=True; low.data.materials.clear(); low.data.materials.append(mt); nt=mt.node_tree; bs=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED')
    px=1024 if big else 512; I={}
    for q in 'cna':
        I[q]=bpy.data.images.new(name+'_'+q,px,px,float_buffer=q=='a'); 
        if q!='c': I[q].colorspace_settings.name='Non-Color'
        x=nt.nodes.new('ShaderNodeTexImage'); x.image=I[q]; I[q+'t']=x
    sc.render.engine='CYCLES'; sc.cycles.samples=32; sc.cycles.use_denoising=False; sc.render.bake.margin=8; sc.world.light_settings.distance=.09 if big else .16
    hi.select_set(True); low.select_set(True); bpy.context.view_layer.objects.active=low; kw=dict(use_selected_to_active=True,cage_extrusion=.04 if big else .06,max_ray_distance=.12 if big else .2)
    for q,ty in (('n','NORMAL'),('a','AO'),('c','EMIT')): nt.nodes.active=I[q+'t']; bpy.ops.object.bake(type=ty,**kw)
    c=np.empty(px*px*4,'f'); I['c'].pixels.foreach_get(c); o=np.empty(px*px*4,'f'); I['a'].pixels.foreach_get(o); c=c.reshape(-1,4); o=np.clip(o.reshape(-1,4)[:,:1],0,1)
    ao=.34+.66*o**.8; c[:,:3]*=ao**np.array([.8,1.05,1.35]); c[:,3]=1; I['c'].pixels.foreach_set(c.ravel()); I['c'].update()
    nt.links.new(I['ct'].outputs[0],bs.inputs['Base Color']); nm=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(I['nt'].outputs[0],nm.inputs['Color']); nt.links.new(nm.outputs[0],bs.inputs['Normal']); bs.inputs['Roughness'].default_value=rough
    nt.nodes.remove(I['at']); bpy.data.objects.remove(hi); low.name=name
    for q in 'cn': I[q].pack()
    p=os.path.join(out,name+'.glb'); bpy.ops.export_scene.gltf(filepath=p,export_format='GLB',export_image_format='WEBP',export_image_quality=82,export_animations=False,export_yup=True)
    print('OUT',name,len(F),'->',len(low.data.polygons),os.path.getsize(p)//1024,'KB',round(time.time()-t0,1),'s',flush=True)
