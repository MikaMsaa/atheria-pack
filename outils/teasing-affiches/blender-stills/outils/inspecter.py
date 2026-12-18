# Lecture seule : positions des personnages, cameras, objets-cles d'une scene verrouillee. Rien n'est enregistre.
import bpy, sys, json
from mathutils import Vector
sc = bpy.context.scene; out = sys.argv[sys.argv.index('--') + 1]
R = {'scene': sc.name, 'f': [sc.frame_start, sc.frame_end], 'res': [sc.render.resolution_x, sc.render.resolution_y], 'moteur': sc.render.engine,
     'camera': sc.camera.name if sc.camera else None, 'marqueurs': [(m.frame, m.camera.name) for m in sc.timeline_markers if m.camera]}
arms = [o for o in sc.objects if o.type == 'ARMATURE' and not o.hide_render]
R['armatures'] = [o.name for o in arms]
cams = [o for o in sc.objects if o.type == 'CAMERA']
mots = ('avion', 'plane', 'fumee', 'smoke', 'barr', 'chef', 'coupeur', 'S_', 'A_', 'B_')
R['objets'] = sorted([o.name for o in sc.objects if any(m.lower() in o.name.lower() for m in mots)])[:300]
R['n_objets'] = len(sc.objects)
pas = max(1, (sc.frame_end - sc.frame_start) // 30); R['images'] = {}
for f in list(range(sc.frame_start, sc.frame_end + 1, pas)) + [sc.frame_end]:
    sc.frame_set(f); d = {}
    for o in arms:
        hb = o.pose.bones.get('head') or o.pose.bones.get('Head') or (o.pose.bones[0] if o.pose.bones else None)
        p = o.matrix_world @ hb.head if hb else o.matrix_world.translation
        d[o.name] = [round(x, 2) for x in p]
    for c in cams: d['CAM:' + c.name] = [round(x, 2) for x in c.matrix_world.translation] + [round(c.data.lens, 1)] + [round(x, 3) for x in c.matrix_world.to_euler()]
    for o in sc.objects:
        if o.type in ('MESH', 'EMPTY') and any(m in o.name.lower() for m in ('avion', 'plane')) and o.parent is None: d['OBJ:' + o.name] = [round(x, 2) for x in o.matrix_world.translation]
    R['images'][f] = d
json.dump(R, open(out, 'w'), indent=0)
print('INSPECTE', out, flush=True)
