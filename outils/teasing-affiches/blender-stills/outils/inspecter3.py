# Lecture seule : par image, tete / pied le plus bas / sol sous le personnage (rayon vers le bas hors personnages). Rien n'est enregistre.
import bpy, sys, json
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; out, f0, f1 = a[0], int(a[1]), int(a[2])
sc = bpy.context.scene; arms = [o for o in sc.objects if o.type == 'ARMATURE' and not o.hide_render]
pref = tuple(o.name.split('_BPS')[0] + '_' for o in arms)
R = {'caches': {}, 'img': {}}
for o in sc.objects:
    if o.name.startswith(pref) and o.type == 'MESH': R['caches'].setdefault(o.name.split('_')[0], []).append((o.name[:50], o.hide_render))
for f in range(f0, f1 + 1):
    sc.frame_set(f); dg = bpy.context.evaluated_depsgraph_get(); d = {}
    for o in arms:
        pb = o.pose.bones; hd = o.matrix_world @ (pb.get('head') or pb[0]).head
        feet = [o.matrix_world @ b.tail for b in pb if 'foot' in b.name.lower() or 'leg' in b.name.lower()]
        fz = min(v.z for v in feet) if feet else hd.z - 1.6
        q = Vector((hd.x, hd.y, hd.z + 0.0)); sol = None
        for _ in range(12):
            h, loc, n, i, ob, m = sc.ray_cast(dg, q, Vector((0, 0, -1)))
            if not h: break
            if ob.name.startswith(pref) or ob.hide_render: q = loc + Vector((0, 0, -0.02)); continue
            sol = round(loc.z, 2); break
        d[o.name.split('_BPS')[0]] = [round(hd.x, 2), round(hd.y, 2), round(hd.z, 2), round(fz, 2), sol]
    R['img'][f] = d
json.dump(R, open(out, 'w')); print('INSPECTE3', flush=True)
