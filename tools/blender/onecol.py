# joins a model of plain-coloured parts into one mesh whose colours sit on its vertices. args: src out
import bpy,sys
from mathutils import Vector
src,out=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
ms=[o for o in bpy.context.scene.objects if o.type=='MESH']
for o in ms:
    me=o.data; a=me.color_attributes.new('Color','FLOAT_COLOR','CORNER')
    for p in me.polygons:
        m=me.materials[p.material_index]; n=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); c=(.70,.36,.05,1) if n.inputs['Base Color'].default_value[1]>.5 else (.13,.018,.012,1)  # brass bands on dark red lacquer
        for i in p.loop_indices: a.data[i].color=c
        p.use_smooth=True
    print('MAT',[(m.name,[round(v,2) for v in next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Base Color'].default_value]) for m in me.materials])
bpy.ops.object.select_all(action='DESELECT')
for o in ms: o.select_set(True)
bpy.context.view_layer.objects.active=ms[0]; 
if len(ms)>1: bpy.ops.object.join()
o=bpy.context.object; o.parent=None; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
import numpy as np
V=np.array([v.co[:] for v in o.data.vertices]); V-=V.mean(0); w,E=np.linalg.eigh(V.T@V); R=E[:,::-1]
if np.linalg.det(R)<0: R[:,2]*=-1
V=V@R   # length along x, flat on the table
for v,c in zip(o.data.vertices,V): v.co=c
b=[Vector([float(q) for q in v]) for v in V]; lo=Vector([min(v[i] for v in b) for i in range(3)]); hi=Vector([max(v[i] for v in b) for i in range(3)])
s=1/max(hi-lo); 
for v in o.data.vertices: v.co=(v.co-(lo+hi)/2)*s
m=bpy.data.materials.new('one'); m.use_nodes=True; p=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); p.inputs['Roughness'].default_value=.3
c=m.node_tree.nodes.new('ShaderNodeVertexColor'); c.layer_name='Color'; m.node_tree.links.new(c.outputs[0],p.inputs['Base Color'])
o.data.materials.clear(); o.data.materials.append(m); print('SIZE',[round(v,3) for v in (hi-lo)*s])
for x in list(bpy.context.scene.objects):
    if x!=o: bpy.data.objects.remove(x)
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=False,export_vertex_color='MATERIAL')
