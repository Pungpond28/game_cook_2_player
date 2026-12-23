import bpy,glob,os
from mathutils import Vector
R="E:/Model/cook-duo-models"
bpy.ops.wm.open_mainfile(filepath=R+"/cook-duo-models.blend")
sc=bpy.context.scene; n0=len(bpy.data.objects); c0=len(sc.collection.children)
bpy.context.view_layer.update()
y0=min((o.matrix_world.translation.y for o in sc.objects if o.type=='EMPTY'),default=0)-3
lm=bpy.data.materials.get("label")
for i,f in enumerate(sorted(glob.glob(R+"/round5/*.glb"))):
    n="r5_"+os.path.basename(f)[:-4]
    assert n not in bpy.data.collections, n
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f)
    new=[o for o in bpy.data.objects if o not in before]
    c=bpy.data.collections.new(n); sc.collection.children.link(c)
    for o in new:
        for k in list(o.users_collection): k.objects.unlink(o)
        c.objects.link(o)
    bpy.context.view_layer.update()
    P=[o.matrix_world@Vector(v) for o in new if o.type=='MESH' for v in o.bound_box]
    lo=Vector([min(p[k] for p in P) for k in range(3)]); hi=Vector([max(p[k] for p in P) for k in range(3)])
    s=1/max(hi-lo); m=(lo+hi)/2; x=i*1.6
    r=bpy.data.objects.new(n,None); r.empty_display_size=.1; c.objects.link(r)
    for o in new:
        if o.parent is None: o.parent=r
    r.scale=(s,)*3; r.location=(x-m.x*s,y0-m.y*s,-lo.z*s)
    t=bpy.data.curves.new(n+"_label",'FONT'); t.body=n; t.size=.17; t.align_x='CENTER'
    if lm: t.materials.append(lm)
    to=bpy.data.objects.new(n+"_label",t); to.location=(x,y0-.85,.01); c.objects.link(to)
bpy.ops.file.pack_all()
out=R+"/_work/cook-duo-models-new.blend"
bpy.ops.wm.save_as_mainfile(filepath=out,compress=True)
bpy.ops.wm.open_mainfile(filepath=out)
print("RESULT",n0,"->",len(bpy.data.objects),"collections",c0,"->",len(bpy.context.scene.collection.children),"r5",[c.name for c in bpy.data.collections if c.name.startswith("r5_")],"unpacked",[i.name for i in bpy.data.images if i.source=='FILE' and not i.packed_file],flush=True)
