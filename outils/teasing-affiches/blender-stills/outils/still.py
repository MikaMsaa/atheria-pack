# 16/12 teaser stills: the LOCKED validated scene + its validated light replay (rejouer_ciel.py, read-only, executed from a patched
# text, as montage_30s_1512/v2/vert_lit.py), then NEW cameras from ST_PLANS (json list). Nothing saved, the scene file is untouched.
# Each entry: id, f (scene frame), loc [x,y,z], cible [x,y,z], lens, roll (deg), rx, ry, shift [x,y], dof {cible [x,y,z] | dist, f}, clip,
# cacher [name prefixes hidden in render], flou (motion blur on/off), ech (Eevee samples).
import os, sys, json, math, bpy
from mathutils import Vector
T = r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer'; RF = T + '/rendu_final'
PL = json.load(open(os.environ['ST_PLANS'], encoding='utf-8')); OUT = os.environ['RJ_PLEIN']
ONLY = [x for x in os.environ.get('ST_SEULS', '').split(',') if x]
def jobs(sc):
    for o in sc.objects:
        if o.type == 'LIGHT' and o.data.type == 'SUN' and not o.hide_render:
            d = o.matrix_world.to_3x3() @ Vector((0, 0, 1)); print('STILL soleil %s vers %.3f %.3f %.3f (elev %.1f deg, azimut %.1f deg)' % (o.name, d.x, d.y, d.z, math.degrees(math.asin(d.z)), math.degrees(math.atan2(d.y, d.x))), flush=True)
    cd = bpy.data.cameras.new('st_cam'); cam = bpy.data.objects.new('st_cam', cd); sc.collection.objects.link(cam)
    for m in sc.timeline_markers: m.camera = None
    sc.camera = cam; r = sc.render; r.resolution_percentage = 100; r.image_settings.color_depth = '8'
    if os.environ.get('ST_MESURE'):          # 16/12 b: read-only measurements (mesh boxes near a point, roof profile by downward rays)
        mx, my, mz, mr = [float(x) for x in os.environ['ST_MESURE'].split(',')]; sc.frame_set(PL[0]['f']); dg = bpy.context.evaluated_depsgraph_get()
        for o in sc.objects:
            if o.type != 'MESH' or o.hide_render: continue
            bb = [o.matrix_world @ Vector(c) for c in o.bound_box]; c = sum(bb, Vector()) / 8
            if (c - Vector((mx, my, mz))).length < mr and max((bb[i] - bb[0]).length for i in range(8)) < 6: print('MESURE obj %s min %s max %s' % (o.name[:40], tuple(round(min(v[k] for v in bb), 2) for k in range(3)), tuple(round(max(v[k] for v in bb), 2) for k in range(3))), flush=True)
        for y in (-6.0, -4.0, -2.5, -1.0, 1.0):
            row = []
            for i in range(-12, 25):
                x = i * 0.5; h = sc.ray_cast(dg, Vector((x, y, 40)), Vector((0, 0, -1)))
                row.append('%g:%s' % (x, round(h[1].z, 1) if h[0] else '-'))
            print('MESURE profil y=%g %s' % (y, ' '.join(row)), flush=True)
    PRE = {}
    if os.environ.get('ST_PRE'):          # 16/12 c: optional scene additions for a still (in memory only): ST_PRE=script.py defining
        PRE = {'bpy': bpy, 'sc': sc, 'Vector': Vector, 'math': math, 'os': os}          # prepare(sc) once, apres_frame(sc, p) per entry
        exec(compile(open(os.environ['ST_PRE'], encoding='utf-8').read(), os.environ['ST_PRE'], 'exec'), PRE)
        if 'prepare' in PRE: PRE['prepare'](sc)
    for p in PL:
        if ONLY and p['id'] not in ONLY: continue
        fp = os.path.join(OUT, p['id'] + '.png')
        if os.path.exists(fp) and os.environ.get('ST_REFAIRE') != '1': continue
        sc.frame_set(p['f'])
        if 'apres_frame' in PRE: PRE['apres_frame'](sc, p)
        loc, tg = Vector(p['loc']), Vector(p['cible']); cam.location = loc
        q = (tg - loc).to_track_quat('-Z', 'Y'); e = q.to_euler(); cam.rotation_euler = e
        cam.rotation_euler.rotate_axis('Z', math.radians(p.get('roll', 0)))
        cd.type = 'ORTHO' if p.get('ortho') else 'PERSP'; cd.ortho_scale = p.get('ortho', 10)
        cd.lens = p['lens']; cd.sensor_width = 36; cd.sensor_fit = 'AUTO'; cd.shift_x, cd.shift_y = p.get('shift', [0, 0])
        cd.clip_start = p.get('clip', 0.05); cd.clip_end = 30000
        dof = p.get('dof'); cd.dof.use_dof = bool(dof)
        if dof:
            cd.dof.aperture_fstop = dof['f']; cd.dof.focus_distance = dof['dist'] if 'dist' in dof else (Vector(dof['cible']) - loc).length
        r.resolution_x, r.resolution_y = p['rx'], p['ry']
        r.image_settings.color_depth = str(p.get('bits', 8))          # 16/12 b: 16 for the full-quality stills
        try: sc.eevee.taa_render_samples = int(p.get('ech', os.environ.get('ST_ECH', '24')))
        except Exception: pass
        r.use_motion_blur = bool(p.get('flou', False))
        hid = []
        for pre in p.get('cacher', []):
            for o in sc.objects:
                if o.name.startswith(pre) and not o.hide_render: o.hide_render = True; hid.append(o)
        bpy.context.view_layer.update()
        print('STILL %s image %d cam %s -> %s %smm %dx%d dof %s' % (p['id'], p['f'], tuple(round(x, 2) for x in loc), tuple(round(x, 2) for x in tg), p['lens'], p['rx'], p['ry'], dof), flush=True)
        yield p['f'], fp
        for o in hid: o.hide_render = False
src = open(RF + '/rejouer_ciel.py', encoding='utf-8').read()
m = "    for f in range(a_, b_ + 1):\n        fp_ = os.path.join(dp_, 'f_%04d.png' % f)\n"; assert src.count(m) == 1
src = src.replace(m, "    for f, fp_ in __jobs(sc):\n")
src = src.replace('if not ok: sys.stdout.flush(); os._exit(3)', 'if not ok: lg("garde ignoree (apercu)")')
src = src.replace("if os.environ.get('RJ_IMAGES_SEULES') == '1': _plein_final()", "if False: pass")
src = src.replace("        sc.frame_set(f); sc.render.filepath = fp_; t1 = time.time()", "        sc.render.filepath = fp_; t1 = time.time()")
src = src.replace("_SX.actif('LVplein' in os.environ.get('RJ_NOM', ''))", "False")
g = {'__name__': '__main__', '__file__': RF + '/rejouer_ciel.py', '__jobs': jobs}
exec(compile(src, 'rejouer_ciel.py', 'exec'), g)
