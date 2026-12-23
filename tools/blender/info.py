import bpy,sys,os,glob
root=sys.argv[sys.argv.index('--')+1]
for d in sorted(os.listdir(root)):
    g=glob.glob(os.path.join(root,d,'**','*.gltf'),recursive=True)
    if not g: continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=g[0])
    ms=[o for o in bpy.data.objects if o.type=='MESH']
    f=sum(len(p.vertices)-2 for o in ms for p in o.data.polygons)
    print('INFO',d,f,'mats',len(bpy.data.materials),[(o.name,[round(x,3) for x in o.dimensions]) for o in ms][:5],flush=True)
