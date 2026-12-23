# source gltf -> one small mesh, base on the ground, fitted size, 512px webp -> glb
import bpy,sys,os,glob,json,math
from mathutils import Matrix,Vector
job=json.load(open(sys.argv[sys.argv.index('--')+1],encoding='utf-8'))
for j in job:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    src=glob.glob(j['src'],recursive=True)[0]
    bpy.ops.import_scene.gltf(filepath=src)
    ms=[o for o in bpy.data.objects if o.type=='MESH' and (not j.get('only') or o.name in j['only'])]
    for o in ms:
        w=o.matrix_world.copy(); o.parent=None; o.data=o.data.copy(); o.data.transform(w); o.matrix_world=Matrix()
    for o in list(bpy.data.objects):
        if o not in ms: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active=ms[0]
    if len(ms)>1: bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active
    o.data.transform(Matrix.Rotation(math.radians(j.get('rx',0)),4,'X')); o.data.transform(Matrix.Rotation(math.radians(j.get('rz',0)),4,'Z'))
    f=sum(len(p.vertices)-2 for p in o.data.polygons)
    if f>j['tris']:
        m=o.modifiers.new('d','DECIMATE'); m.ratio=j['tris']/f; bpy.ops.object.modifier_apply(modifier='d')
    v=[x.co for x in o.data.vertices]
    lo=Vector([min(c[i] for c in v) for i in range(3)]); hi=Vector([max(c[i] for c in v) for i in range(3)])
    s=j['size']/max(hi-lo); c=(lo+hi)/2
    o.data.transform(Matrix.Scale(s,4)@Matrix.Translation((-c.x,-c.y,-lo.z)))
    for p in o.data.polygons: p.use_smooth=True
    for im in bpy.data.images:
        if im.size[0]>j.get('px',512): im.scale(j.get('px',512),j.get('px',512))
    o.name=j['id']
    bpy.ops.export_scene.gltf(filepath=j['out'],export_format='GLB',export_image_format='WEBP',export_image_quality=82,export_animations=False,export_yup=True)
    d=(hi-lo)*s
    print('OUT',j['id'],f,'->',sum(len(p.vertices)-2 for p in o.data.polygons),[round(x,2) for x in d],os.path.getsize(j['out'])//1024,'KB',flush=True)
