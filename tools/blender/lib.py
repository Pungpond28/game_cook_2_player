import bpy,glob,os,math,sys
from mathutils import Vector
R="E:/Model/cook-duo-models"
bpy.ops.wm.read_factory_settings(use_empty=True)
files=[(os.path.basename(f)[:-4],f) for f in sorted(glob.glob(R+"/objaverse/*.glb"))]+[(os.path.basename(os.path.dirname(f)),f) for f in sorted(glob.glob(R+"/polyhaven/*/*.gltf"))]
sc=bpy.context.scene; COL=12; bad=[]; ok=0
lm=bpy.data.materials.new("label"); 
for i,(n,f) in enumerate(files):
    before=set(bpy.data.objects)
    try: bpy.ops.import_scene.gltf(filepath=f)
    except Exception as e: bad.append((n,str(e)[-150:])); continue
    new=[o for o in bpy.data.objects if o not in before]
    c=bpy.data.collections.new(n); sc.collection.children.link(c)
    for o in new:
        for k in list(o.users_collection): k.objects.unlink(o)
        c.objects.link(o)
    bpy.context.view_layer.update()
    P=[o.matrix_world@Vector(v) for o in new if o.type=='MESH' and not o.hide_get() for v in o.bound_box]
    if not P: bad.append((n,'no mesh')); continue
    lo=Vector([min(p[k] for p in P) for k in range(3)]); hi=Vector([max(p[k] for p in P) for k in range(3)])
    s=1.0/max(hi-lo); x=(i%COL)*1.6; y=-(i//COL)*1.8
    root=bpy.data.objects.new(n,None); root.empty_display_size=.1; c.objects.link(root)
    for o in new:
        if o.parent is None: o.parent=root
    root.scale=(s,)*3; m=(lo+hi)/2
    root.location=(x-m.x*s,y-m.y*s,-lo.z*s)
    t=bpy.data.curves.new(n+"_label",'FONT'); t.body=n; t.size=.17; t.align_x='CENTER'; t.materials.append(lm)
    to=bpy.data.objects.new(n+"_label",t); to.location=(x,y-.85,0.01); c.objects.link(to); ok+=1
rows=math.ceil(len(files)/COL); cx=(COL-1)*.8; cy=-(rows-1)*.9
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True
bg=next(q for q in w.node_tree.nodes if q.type=='BACKGROUND'); bg.inputs[0].default_value=(.8,.85,.9,1); bg.inputs[1].default_value=.8
l=bpy.data.objects.new("sun",bpy.data.lights.new("sun",'SUN')); l.data.energy=3; l.rotation_euler=(.6,.3,0); sc.collection.objects.link(l)
cam=bpy.data.objects.new("cam",bpy.data.cameras.new("cam")); cam.data.type='ORTHO'; cam.data.ortho_scale=COL*1.65; cam.rotation_euler=(.6,0,0)
cam.location=(cx,cy-30*math.sin(.6),30*math.cos(.6)); sc.collection.objects.link(cam); sc.camera=cam
try: bpy.ops.file.pack_all()
except Exception as e: print("PACK",e)
unp=[i.name for i in bpy.data.images if i.source=='FILE' and not i.packed_file]
bpy.ops.wm.save_as_mainfile(filepath=R+"/cook-duo-models.blend",compress=True)
print("RESULT total",len(files),"ok",ok,"bad",bad,"unpacked",unp,flush=True)
sc.render.engine='CYCLES'; sc.cycles.samples=16; sc.cycles.device='CPU'
sc.render.resolution_x=1800; sc.render.resolution_y=1500; sc.render.filepath=R+"/_work/overview.png"
bpy.ops.render.render(write_still=True)
print("RENDERED",flush=True)
