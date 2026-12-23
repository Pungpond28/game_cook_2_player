# scan -> one mesh, one material, colour baked from the full scan. job: id,src,out,tris,size,zmin (cut away below),xy (cut outside)
import bpy,sys,json,math,os,bmesh
from mathutils import Matrix,Vector
job=json.load(open(sys.argv[sys.argv.index('--')+1],encoding='utf-8'))
for j in job:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=j['src'])
    ms=[o for o in bpy.data.objects if o.type=='MESH']
    for o in ms:
        w=o.matrix_world.copy(); o.parent=None; o.data=o.data.copy(); o.data.transform(w); o.matrix_world=Matrix()
    for o in list(bpy.data.objects):
        if o not in ms: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active=ms[0]
    if len(ms)>1: bpy.ops.object.join()
    hi=bpy.context.view_layer.objects.active
    hi.data.transform(Matrix.Rotation(math.radians(j.get('rx',0)),4,'X'))
    def box(o):
        v=[x.co for x in o.data.vertices]; return Vector([min(c[i] for c in v) for i in range(3)]),Vector([max(c[i] for c in v) for i in range(3)])
    lo,h=box(hi); s=1/max(h-lo); c=(lo+h)/2
    hi.data.transform(Matrix.Scale(s,4)@Matrix.Translation((-c.x,-c.y,-lo.z)))
    if 'cut' in j:
        x0,x1,y0,y1,z0=j['cut']; b=bmesh.new(); b.from_mesh(hi.data)
        bmesh.ops.delete(b,geom=[v for v in b.verts if not(x0<v.co.x<x1 and y0<v.co.y<y1 and v.co.z>z0)],context='VERTS')
        if j.get('flat'):   # an open scan: draw its lower edge down to one level
            bmesh.ops.remove_doubles(b,verts=b.verts,dist=0.0005)
            seen=set(); best=[]
            for v in b.verts:
                if v in seen: continue
                st=[v]; isl=[]; seen.add(v)
                while st:
                    a=st.pop(); isl.append(a)
                    for e in a.link_edges:
                        o=e.other_vert(a)
                        if o not in seen: seen.add(o); st.append(o)
                if len(isl)>len(best): best=isl
            keep=set(best); bmesh.ops.delete(b,geom=[v for v in b.verts if v not in keep],context='VERTS')
            for v in {v for e in b.edges if e.is_boundary for v in e.verts}: v.co.z=j['flat']
        b.to_mesh(hi.data); b.free()
    low=hi.copy(); low.data=hi.data.copy(); bpy.context.collection.objects.link(low)
    b=bmesh.new(); b.from_mesh(low.data); bmesh.ops.remove_doubles(b,verts=b.verts,dist=0.0008)
    # keep only the largest islands
    b.to_mesh(low.data); b.free()
    bpy.ops.object.select_all(action='DESELECT'); low.select_set(True); bpy.context.view_layer.objects.active=low
    if j.get('voxel'):
        m=low.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=j['voxel']; bpy.ops.object.modifier_apply(modifier='r')
    f=sum(len(p.vertices)-2 for p in low.data.polygons)
    if f>j['tris']:
        m=low.modifiers.new('d','DECIMATE'); m.ratio=j['tris']/f; bpy.ops.object.modifier_apply(modifier='d')
    for p in low.data.polygons: p.use_smooth=True
    while low.data.uv_layers: low.data.uv_layers.remove(low.data.uv_layers[0])
    low.data.uv_layers.new(name='uv')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=0.02); bpy.ops.object.mode_set(mode='OBJECT')
    for m in hi.data.materials:   # colour only: feed base colour to emission
        n=m.node_tree; p=next((x for x in n.nodes if x.type=='BSDF_PRINCIPLED'),None)
        if not p: continue
        e=n.nodes.new('ShaderNodeEmission'); i=p.inputs['Base Color']
        if i.is_linked: n.links.new(i.links[0].from_socket,e.inputs[0])
        else: e.inputs[0].default_value=i.default_value
        o=next(x for x in n.nodes if x.type=='OUTPUT_MATERIAL'); n.links.new(e.outputs[0],o.inputs[0])
    img=bpy.data.images.new(j['id'],512,512); mt=bpy.data.materials.new(j['id']); mt.use_nodes=True; n=mt.node_tree
    p=next(x for x in n.nodes if x.type=='BSDF_PRINCIPLED'); p.inputs['Roughness'].default_value=j.get('rough',.5); t=n.nodes.new('ShaderNodeTexImage'); t.image=img
    low.data.materials.clear(); low.data.materials.append(mt)
    for q in low.data.polygons: q.material_index=0
    n.nodes.active=t
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=4; sc.render.bake.margin=8
    hi.select_set(True); bpy.context.view_layer.objects.active=low
    bpy.ops.object.bake(type='EMIT',use_selected_to_active=True,cage_extrusion=j.get('ext',.03),max_ray_distance=j.get('ext',.03)*2.6)
    n.links.new(t.outputs[0],p.inputs['Base Color']); bpy.data.objects.remove(hi)
    lo,h=box(low); s=j['size']/max(h-lo); c=(lo+h)/2
    low.data.transform(Matrix.Scale(s,4)@Matrix.Translation((-c.x,-c.y,-lo.z)))
    low.name=j['id']
    bpy.ops.export_scene.gltf(filepath=j['out'],export_format='GLB',export_image_format='WEBP',export_image_quality=84,export_animations=False,export_yup=True)
    print('OUT',j['id'],f,'->',sum(len(p.vertices)-2 for p in low.data.polygons),[round(x*s,2) for x in (h-lo)],os.path.getsize(j['out'])//1024,'KB',flush=True)
