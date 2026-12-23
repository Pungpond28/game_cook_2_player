import bpy, glob, os
from mathutils import Vector
P='E:/Model/cook-duo-models/cook-duo-models.blend'
bpy.ops.wm.open_mainfile(filepath=P)
sc=bpy.context.scene; have={c.name.lower() for c in bpy.data.collections}|{o.name.lower() for o in bpy.data.objects}
bpy.context.view_layer.update()
pts=[o.matrix_world@Vector(c) for o in sc.objects if o.type=='MESH' for c in o.bound_box]; y0=min(p.y for p in pts)-3 if pts else 0; x0=min(p.x for p in pts) if pts else 0
root=bpy.data.collections.new('new 2026-12-23'); sc.collection.children.link(root); n=0; bad=[]
for f in sorted(glob.glob('E:/Model/cook-duo-models/clumps/*.glb')+glob.glob('C:/Users/user/Documents/cook-duo/public/models/*.glb')):
    name=os.path.basename(f)[:-4]
    if name.lower() in have: continue
    have.add(name.lower()); old=set(bpy.data.objects)
    try: bpy.ops.import_scene.gltf(filepath=f)
    except Exception as e: bad.append((name,str(e)[:80])); continue
    new=[o for o in bpy.data.objects if o not in old]; col=bpy.data.collections.new(name); root.children.link(col)
    for o in new:
        for c in list(o.users_collection): c.objects.unlink(o)
        col.objects.link(o)
    bpy.context.view_layer.update(); b=[o.matrix_world@Vector(c) for o in new if o.type=='MESH' for c in o.bound_box]
    if not b: bad.append((name,'no mesh')); continue
    lo=Vector([min(p[i] for p in b) for i in range(3)]); hi=Vector([max(p[i] for p in b) for i in range(3)]); s=1.6/max(hi-lo); e=bpy.data.objects.new(name,None); col.objects.link(e)
    for o in new:
        if o.parent is None: o.parent=e
    e.scale=(s,)*3; e.location=Vector((x0+(n%12)*2.2,y0-(n//12)*2.2,0))-Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z))*s; n+=1
bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=P); print('ADDED',n,'BAD',bad,'COLLECTIONS',len(bpy.data.collections))
