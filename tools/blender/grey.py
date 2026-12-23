import bpy
O='E:/Model/cook-duo-models/objaverse/'
for k in 'bell_green blueberry frank potato pumpkin red_onion strawberry tuna_sushi'.split():
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=O+k+'.glb')
    print('G',k,[(o.name,len(o.data.polygons),[c.name for c in o.data.color_attributes]) for o in bpy.data.objects if o.type=='MESH'],[(m.name,[(n.type,(n.image.name,tuple(n.image.size)) if n.type=='TEX_IMAGE' and n.image else '') for n in m.node_tree.nodes]) for m in bpy.data.materials if m.node_tree],flush=True)
