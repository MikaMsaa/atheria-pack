import bpy, sys
from mathutils import Vector
sc = bpy.context.scene; sc.frame_set(int(sys.argv[-1]))
for o in sc.objects:
    if o.type == 'ARMATURE': 
        ch = [c for c in o.children_recursive]
        print('INSP2 arm', o.name, tuple(round(v,2) for v in o.matrix_world.translation), len(ch), [c.name[:30] for c in ch][:8], 'hide', o.hide_render)
    if o.type == 'LIGHT': print('INSP2 light', o.name, o.data.type, o.hide_render, tuple(round(v,3) for v in (o.matrix_world.to_3x3() @ Vector((0,0,1)))), getattr(o.data,'energy',None))
a = bpy.data.objects.get('avion')
if a: print('INSP2 avion children', [(c.name, c.type) for c in a.children_recursive][:20], a.animation_data and a.animation_data.action)
print('INSP2 colls', [(c.name, len(c.all_objects)) for c in bpy.data.collections][:40])
for o in sc.objects:
    if o.name.startswith('mc_r30') and o.type=='MESH': print('INSP2 cendre', o.name, o.data.name, [m.name for m in o.data.materials][:3], o.parent and o.parent.name); break
