# read-only: C19 scene facts for the image 5 v2 (nothing saved)
import bpy
from mathutils import Vector
sc = bpy.context.scene; sc.frame_set(49)
print('INSP cam', sc.camera.name if sc.camera else None, tuple(round(v,2) for v in sc.camera.matrix_world.translation), sc.camera.data.lens if sc.camera else None, sc.frame_start, sc.frame_end, sc.render.engine)
piv = bpy.data.objects.get('terrain_reel'); print('INSP piv', piv and [list(map(lambda v: round(v,3), r)) for r in piv.matrix_world])
import collections; tops = collections.Counter()
for o in sc.objects:
    if o.hide_render: continue
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box] if o.type == 'MESH' else [o.matrix_world.translation]
    mn = [round(min(v[k] for v in bb),1) for k in range(3)]; mx = [round(max(v[k] for v in bb),1) for k in range(3)]
    big = max(mx[k]-mn[k] for k in range(3))
    if big > 15 or o.type in ('ARMATURE','LIGHT','CAMERA') or any(s in o.name.lower() for s in ('avion','fum','cendre','mur','voile','jetee','fuselage')):
        print('INSP obj %-40s %-8s %s %s' % (o.name[:40], o.type, mn, mx))
    tops[o.name.split('_')[0][:12]] += 1
print('INSP prefixes', tops.most_common(40))
w = sc.world; print('INSP world', w and w.name)
