import bpy,sys,mathutils,re
sys.argv=sys.argv[sys.argv.index('--')+1:]
src=open('bake.py',encoding='utf8').read(); exec(src[src.index('def emit'):src.index('for j in jobs')])
# id: (file, centre offset fraction x,y, share of the smaller side seen, turn x)
J=[x.split(':') for x in sys.argv]
for name,file,fx,fy,share,rx in J:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath='C:/Users/user/Documents/cook-duo/public/models/'+file+'.glb')
    o=[x for x in bpy.context.scene.objects if x.type=='MESH'][0]
    o.rotation_mode='XYZ'; o.rotation_euler.x+=float(rx)*3.14159/180; bpy.context.view_layer.update()
    P=[o.matrix_world@v.co for v in o.data.vertices]; lo=[min(p[i] for p in P) for i in range(3)]; hi=[max(p[i] for p in P) for i in range(3)]
    for m in o.data.materials: emit(m)
    s=bpy.context.scene; c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=min(hi[0]-lo[0],hi[1]-lo[1])*float(share)
    k=bpy.data.objects.new('c',c); s.collection.objects.link(k); k.location=((lo[0]+hi[0])/2+float(fx)*(hi[0]-lo[0]),(lo[1]+hi[1])/2+float(fy)*(hi[1]-lo[1]),hi[2]+3); s.camera=k
    s.render.resolution_x=s.render.resolution_y=192; s.view_settings.view_transform='Standard'; s.render.film_transparent=True
    s.render.image_settings.file_format='PNG'; s.render.filepath='//' if 0 else __import__('os').path.abspath('tiles/'+name+'.png')
    bpy.ops.render.render(write_still=True); print('OUT',name)
