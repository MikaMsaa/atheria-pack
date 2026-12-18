# Lecture seule : etendue des objets (boites englobantes monde), lumieres, monde. Rien n'est enregistre.
import bpy, sys, json
from mathutils import Vector
sc = bpy.context.scene; out = sys.argv[sys.argv.index('--') + 1]; f = int(sys.argv[-1]); sc.frame_set(f)
L = []
for o in sc.objects:
    if o.hide_render: continue
    d = {'n': o.name, 't': o.type, 'p': [round(x, 1) for x in o.matrix_world.translation]}
    if o.type in ('MESH', 'VOLUME', 'CURVES', 'POINTCLOUD') and o.bound_box:
        bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
        d['min'] = [round(min(v[i] for v in bb), 1) for i in range(3)]; d['max'] = [round(max(v[i] for v in bb), 1) for i in range(3)]
        if o.type == 'MESH': d['v'] = len(o.data.vertices)
    if o.type == 'LIGHT': d['l'] = [o.data.type, round(o.data.energy, 2), [round(x, 3) for x in o.matrix_world.to_euler()]]
    if o.parent: d['par'] = o.parent.name
    if o.modifiers: d['mod'] = [m.type for m in o.modifiers][:6]
    L.append(d)
json.dump(L, open(out, 'w'), indent=0); print('INSPECTE2', len(L), flush=True)
