# any glb -> one light mesh with one baked colour map + normal map. job: id,src,tris,size,[rx,ry,rz,only(regex),drop(regex),px,hsv,rough,sx,sy,sz,cage,keep]
import bpy,sys,os,glob,json,math,re,time
import numpy as np
from mathutils import Matrix,Vector
jobs=json.load(open(sys.argv[sys.argv.index('--')+1],encoding='utf-8'))
def tris(o): return sum(len(p.vertices)-2 for p in o.data.polygons)
def bounds(o):
    v=np.empty(len(o.data.vertices)*3); o.data.vertices.foreach_get('co',v); v=v.reshape(-1,3); return v.min(0),v.max(0)
def colour(im,j):
    if not j.get('hsv') and not j.get('gain'): return
    a=np.empty(len(im.pixels),dtype=np.float32); im.pixels.foreach_get(a); a=a.reshape(-1,4); c=a[:,:3].copy()
    mx=c.max(1); mn=c.min(1); d=mx-mn+1e-9; r,g,b=c.T
    h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))/6; s=d/(mx+1e-9); v=mx
    H=j.get('hsv') or [0,1,1]; lo,hi=j.get('hue') or (0,1); w=((h>=lo)&(h<=hi)) if lo<=hi else ((h>=lo)|(h<=hi))
    h2=(h+H[0]*w)%1; s2=np.clip(s*np.where(w,H[1],1),0,1); v2=np.clip(v*np.where(w,H[2],1),0,1)
    i=np.floor(h2*6).astype(int)%6; f=h2*6-np.floor(h2*6); p=v2*(1-s2); q=v2*(1-f*s2); t=v2*(1-(1-f)*s2)
    R=np.choose(i,[v2,q,p,p,t,v2]);G=np.choose(i,[t,v2,v2,q,p,p]);B=np.choose(i,[p,p,t,v2,v2,q])
    o=np.stack([R,G,B],1)*np.array(j.get('gain') or [1,1,1]); a[:,:3]=np.clip(o,0,1); im.pixels.foreach_set(a.ravel()); im.update()
def emit(m,alpha=False):
    if not m.use_nodes or not m.node_tree: return
    nt=m.node_tree; out=next((n for n in nt.nodes if n.type=='OUTPUT_MATERIAL' and n.is_active_output),None)
    b=next((n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'),None) or next((n for n in nt.nodes if n.type=='BSDF_DIFFUSE'),None)
    if not b: b=next((n for n in nt.nodes if n.type=='GROUP' and n.inputs.get('Diffuse Color')),None)
    e=nt.nodes.new('ShaderNodeEmission'); t=next((n for n in nt.nodes if n.type=='TEX_IMAGE' and n.image),None)
    if alpha:
        s=b.inputs.get('Alpha') if b else None
        if s and s.is_linked: nt.links.new(s.links[0].from_socket,e.inputs['Color'])
        else: e.inputs['Color'].default_value=(1,1,1,1)
    elif not b and t: nt.links.new(t.outputs['Color'],e.inputs['Color'])
    elif b:
        s=b.inputs.get('Base Color') or b.inputs.get('Color') or b.inputs.get('Diffuse Color')
        if s.is_linked: nt.links.new(s.links[0].from_socket,e.inputs['Color'])
        else: e.inputs['Color'].default_value=tuple(s.default_value)[:4]
    if out: nt.links.new(e.outputs[0],out.inputs['Surface'])
for j in jobs:
  t0=time.time()
  try:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=glob.glob(j['src'],recursive=True)[0])
    bpy.context.view_layer.update()
    ms=[o for o in bpy.data.objects if o.type=='MESH']
    if j.get('list'): print('LIST',j['id'],[(o.name,tris(o),[round(x,3) for x in o.dimensions],[round(x,3) for x in o.matrix_world.translation],[m.name for m in o.data.materials if m]) for o in ms],flush=True); continue
    ms=[o for o in ms if (not j.get('only') or re.search(j['only'],o.name)) and not(j.get('drop') and re.search(j['drop'],o.name))]
    for o in ms:
        w=o.matrix_world.copy(); o.modifiers.clear(); o.parent=None; o.data=o.data.copy(); o.data.transform(w); o.matrix_world=Matrix()
        if w.determinant()<0: o.data.flip_normals()
    for o in list(bpy.data.objects):
        if o not in ms: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active=ms[0]
    if len(ms)>1: bpy.ops.object.join()
    hi=bpy.context.view_layer.objects.active
    if j.get('dropmat'): # faces using a material that is not food
        import bmesh; bad=[i for i,m in enumerate(hi.data.materials) if m and re.search(j['dropmat'],m.name)]; bm=bmesh.new(); bm.from_mesh(hi.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index in bad],context='FACES'); bm.to_mesh(hi.data); bm.free()
    for ax,k in (('X','rx'),('Y','ry'),('Z','rz')): hi.data.transform(Matrix.Rotation(math.radians(j.get(k,0)),4,ax))
    lo,up=bounds(hi); d=up-lo; s=j['size']/max(d); c=(lo+up)/2
    hi.data.transform(Matrix.Diagonal((j.get('sx',1),j.get('sy',1),j.get('sz',1),1))@Matrix.Scale(s,4)@Matrix.Translation((-c[0],-c[1],-lo[2])))
    f0=tris(hi)
    low=hi.copy(); low.data=hi.data.copy(); bpy.context.collection.objects.link(low)
    bpy.ops.object.select_all(action='DESELECT'); low.select_set(True); bpy.context.view_layer.objects.active=low
    if low.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=j['size']*j.get('weld',2e-4)); bpy.ops.object.mode_set(mode='OBJECT')
    if j.get('voxel'):
        m=low.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=j['voxel']; bpy.ops.object.modifier_apply(modifier='r')
    f1=tris(low)
    if f1>j['tris']:
        m=low.modifiers.new('d','DECIMATE'); m.ratio=j['tris']/f1; bpy.ops.object.modifier_apply(modifier='d')
    for p in low.data.polygons: p.use_smooth=True
    while low.data.uv_layers: low.data.uv_layers.remove(low.data.uv_layers[0])
    low.data.uv_layers.new(name='UVMap')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=0.006); bpy.ops.object.mode_set(mode='OBJECT')
    px=j.get('px',512); low.data.materials.clear(); mt=bpy.data.materials.new(j['id']); mt.use_nodes=True; low.data.materials.append(mt)
    for p in low.data.polygons: p.material_index=0
    nt=mt.node_tree; bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    ic=bpy.data.images.new(j['id']+'_c',px,px); inn=bpy.data.images.new(j['id']+'_n',px,px); inn.colorspace_settings.name='Non-Color'
    tc=nt.nodes.new('ShaderNodeTexImage'); tc.image=ic; tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=inn
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=4; sc.cycles.use_denoising=False; sc.render.bake.margin=10
    hi.select_set(True); low.select_set(True); bpy.context.view_layer.objects.active=low
    kw=dict(use_selected_to_active=True,cage_extrusion=j['size']*j.get('cage',0.025),max_ray_distance=j['size']*j.get('cage',0.025)*2.5)
    nt.nodes.active=tn; bpy.ops.object.bake(type='NORMAL',**kw)
    for m in hi.data.materials:
        if m: emit(m)
    nt.nodes.active=tc; bpy.ops.object.bake(type='EMIT',**kw)
    colour(ic,j)
    if j.get('alpha'):
        ia=bpy.data.images.new('a',px,px); ta=nt.nodes.new('ShaderNodeTexImage'); ta.image=ia
        for m in hi.data.materials:
            if m: emit(m,True)
        nt.nodes.active=ta; bpy.ops.object.bake(type='EMIT',**kw)
        a=np.empty(px*px*4,dtype=np.float32); ia.pixels.foreach_get(a); c=np.empty(px*px*4,dtype=np.float32); ic.pixels.foreach_get(c); c[3::4]=a[0::4]; ic.alpha_mode='CHANNEL_PACKED'; ic.pixels.foreach_set(c); ic.update()
        nt.links.new(tc.outputs['Alpha'],bs.inputs['Alpha']); nt.nodes.active=tc
    npx=j.get('npx',256); inn.scale(npx,npx)
    nt.links.new(tc.outputs['Color'],bs.inputs['Base Color']); nm=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tn.outputs['Color'],nm.inputs['Color']); nt.links.new(nm.outputs[0],bs.inputs['Normal'])
    bs.inputs['Roughness'].default_value=j.get('rough',0.5); bs.inputs['Metallic'].default_value=0
    bpy.data.objects.remove(hi); low.name=j['id']
    for im in (ic,inn): im.pack()
    bpy.ops.export_scene.gltf(filepath=j['out'],export_format='GLB',export_image_format='WEBP',export_image_quality=80,export_animations=False,export_yup=True)
    a,b=bounds(low); print('OUT',j['id'],f0,'->',tris(low),[round(float(x),2) for x in b-a],os.path.getsize(j['out'])//1024,'KB',round(time.time()-t0,1),'s',flush=True)
  except Exception as e:
    import traceback; print('FAIL',j['id'],repr(e)[:300],flush=True); traceback.print_exc()
