# 16/12 image 5 v2, art-directed (Mika 03:01: stills free from the trailer, his references = warm backlight, giant smoke).
# In memory only, on the locked C19 scene replayed by still.py; nothing is saved.
#  - Mamoudzou far tiles (assets/monde_mf_loinB, origin MC 2941 67 -745) at their real place across the bay (SSE of the jetty)
#  - a sea plane to the horizon (glossy, sun glints), the jetty tip kept
#  - the C19 ash wall (mc_r30_cendre sprites) turned to face the camera, scaled up and set behind the city: it fills the frame
#  - the plane moved small in front of the wall, heading into it
#  - two watchers (C18 jetee0 / jetee2 rigs, standing pose) at the jetty tip, seen from behind
#  - floating ash flakes near the camera
import random
from mathutils import Matrix, Euler
LOIN = r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/assets/monde_mf_loinB'
C18 = r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/rendu_final/scenes/C18_final_yeux2.blend'
CFG = {}
def cfg(k, d):
    v = os.environ.get('I5_' + k); return type(d)(v) if v is not None else d

def _ville(sc):
    piv = bpy.data.objects['terrain_reel']
    vp = bpy.data.objects.new('ville_piv', None); sc.collection.objects.link(vp)
    vp.matrix_world = piv.matrix_world @ Matrix.Translation((2941 - 3088, -(-745 + 1456), 67 - 63))
    for i in (1, 2, 3, 4):
        with bpy.data.libraries.load('%s/loin_B%d.blend' % (LOIN, i), link=False) as (src, dst): dst.objects = list(src.objects)
        for o in dst.objects:
            if o is None or o.type not in ('MESH', 'EMPTY'): continue
            sc.collection.objects.link(o)
            if o.parent is None: o.parent = vp; o.matrix_parent_inverse = Matrix.Identity(4)

def _mer(sc):
    me = bpy.data.meshes.new('i5_mer'); R = 12000
    me.from_pydata([(-R, -R, 0), (R, -R, 0), (R, R, 0), (-R, R, 0)], [], [(0, 1, 2, 3)])
    o = bpy.data.objects.new('i5_mer', me); sc.collection.objects.link(o); o.location = (0, 0, cfg('MER_Z', 16.3))
    m = bpy.data.materials.new('i5_mer'); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (0.012, 0.03, 0.04, 1); b.inputs['Roughness'].default_value = cfg('MER_RUGO', 0.3)
    try: b.inputs['Specular IOR Level'].default_value = cfg('MER_SPEC', 0.3)
    except Exception as e: print('IMG5 mer spec', e)
    try:
        nt = m.node_tree; tx = nt.nodes.new('ShaderNodeTexNoise'); tx.inputs['Scale'].default_value = 0.08; bm = nt.nodes.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = 0.12
        tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], tx.inputs['Vector']); nt.links.new(tx.outputs['Fac'], bm.inputs['Height']); nt.links.new(bm.outputs['Normal'], b.inputs['Normal'])
    except Exception as e: print('IMG5 mer bump', e)
    me.materials.append(m)

def _fumee(sc, cam_xy, az):
    """Wall of ash: the C19 ash cloud (visible sprites at its fullest frame, frozen) put in a collection, then instanced on a
    grid of columns across the view, from below the horizon up, facing the camera (C19 sprites face +-x)."""
    obs = [o for o in sc.objects if o.name.startswith('mc_r30_cendre') and o.type == 'MESH']
    if not obs: print('IMG5 pas de cendre'); return
    f0 = sc.frame_current; sc.frame_set(cfg('FUM_IMG', sc.frame_end)); bpy.context.view_layer.update()
    mws = {o.name: (o.matrix_world.copy(), o.hide_render) for o in obs}
    vis = [o for o in obs if not mws[o.name][1]]
    mn = Vector((1e9, 1e9, 1e9)); mx = -mn
    for o in vis:
        for c in o.bound_box:
            v = mws[o.name][0] @ Vector(c); mn = Vector(map(min, mn, v)); mx = Vector(map(max, mx, v))
    c0 = (mn + mx) / 2; cam_o = bpy.data.objects.get('st_cam')
    for o in obs:
        o.animation_data_clear(); o.parent = None
        if mws[o.name][1]: o.hide_render = True
        else: o.matrix_world = mws[o.name][0]
    sc.frame_set(f0); bpy.context.view_layer.update()
    W, H = mx.y - mn.y, mx.z - mn.z
    print('IMG5 nuage %d sprites visibles, %.0f m de large, %.0f m de haut' % (len(vis), W, H), flush=True)
    D, K = cfg('FUM_D', 2600.0), cfg('FUM_K', 4.5); d = Vector((math.cos(math.radians(az)), math.sin(math.radians(az)), 0)); side = Vector((-d.y, d.x, 0))
    random.seed(5); n = 0; nc, nr = cfg('FUM_COLS', 8), cfg('FUM_RANGS', 4); groupes = []
    for r in range(nr):
        for k in range(nc):
            if r == nr - 1 and random.random() < 0.4: continue          # ragged top
            kk = K * random.uniform(0.85, 1.2)
            off = (k - (nc - 1) / 2) * W * K * cfg('FUM_PAS', 0.42) + random.uniform(-0.08, 0.08) * W * K
            pos = Vector((cam_xy[0], cam_xy[1], 0)) + d * (D + random.uniform(-200, 300) + r * 150) + side * (off + cfg('FUM_DECAL', 0.0))
            pos.z = cfg('FUM_BAS', 0.0) + r * H * K * 0.5 + random.uniform(-0.05, 0.12) * H * K
            groupes.append((pos, kk))
    if cfg('FUM_DOUBLE', 0) > 0:                                    # back layer, shifted half a step, plugs the holes
        for pos, kk in list(groupes):
            groupes.append((pos + d * cfg('FUM_DOUBLE', 0) + side * W * K * cfg('FUM_PAS', 0.42) * 0.5 + Vector((0, 0, H * K * 0.15)), kk * 1.1))
    for spec in [t for t in os.environ.get('I5_PIED', '').split('/') if t]:      # foot smoke: dist,lateral,zcentre,scale
        dd, ll, zz, kk = (float(v) for v in spec.split(','))
        pos = Vector((cam_xy[0], cam_xy[1], 0)) + d * dd + side * ll; pos.z = zz; groupes.append((pos, kk))
    for g, (pos, kk) in enumerate(groupes):
        E = Matrix.Translation(pos) @ Matrix.Diagonal((kk, kk, kk, 1)) @ Matrix.Translation(-c0)
        e = bpy.data.objects.new('i5_mur_%d' % g, None); sc.collection.objects.link(e); e.matrix_world = E
        for o in vis:
            c = o if g == 0 else o.copy()
            if g: sc.collection.objects.link(c)
            c.parent = e; c.matrix_parent_inverse = Matrix.Identity(4); c.matrix_basis = mws[o.name][0]
            for cs in c.constraints:
                if cs.type == 'COPY_ROTATION' and cam_o is not None: cs.target = cam_o
            n += 1
    bpy.context.view_layer.update()
    # warm light on the ash: emission = sprite texture x orange, added to the sprite shader (before its alpha mix)
    k = cfg('FUM_CHAUD', 0.0)
    if k > 0:
        for m in {o.active_material for o in vis if o.active_material}:
            nt = m.node_tree; tex = next((n_ for n_ in nt.nodes if n_.type == 'TEX_IMAGE'), None); fin = next((n_ for n_ in nt.nodes if n_.name == 'Mix Shader.001'), None)
            if tex is None or fin is None: print('IMG5 chaud: noeuds introuvables', m.name); continue
            src = fin.inputs[2].links[0].from_socket if fin.inputs[2].is_linked else None
            if src is None or 'BSDF' in src.node.type: src = fin.inputs[1].links[0].from_socket; idx = 1
            else: idx = 2
            mu = nt.nodes.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs['Factor'].default_value = 1.0
            nt.links.new(tex.outputs['Color'], mu.inputs[6]); mu.inputs[7].default_value = (1.0, 0.42, 0.16, 1)
            em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = k; nt.links.new(mu.outputs[2], em.inputs['Color'])
            ad = nt.nodes.new('ShaderNodeAddShader'); nt.links.new(src, ad.inputs[0]); nt.links.new(em.outputs[0], ad.inputs[1]); nt.links.new(ad.outputs[0], fin.inputs[idx])
            print('IMG5 cendre rechauffee x%.2f (%s, entree %d)' % (k, m.name, idx), flush=True)
    print('IMG5 mur %d groupes, %d sprites, distance %.0f m, echelle %.1f' % (len(groupes), n, D, K), flush=True)

def _soleil_disque(sc):
    so = next((o for o in sc.objects if o.type == 'LIGHT' and o.data.type == 'SUN' and not o.hide_render and o.name.startswith('soleil')), None)
    if so is None: return
    v = (so.matrix_world.to_3x3() @ Vector((0, 0, 1))).normalized(); R = cfg('SOL_R', 9000.0)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=R * math.tan(math.radians(cfg('SOL_DEG', 2.2))), location=tuple(v * R), segments=32, ring_count=16)
    o = bpy.context.active_object; o.name = 'i5_soleil'
    m = bpy.data.materials.new('i5_soleil'); m.use_nodes = True; nt = m.node_tree
    for n_ in list(nt.nodes):
        if n_.type != 'OUTPUT_MATERIAL': nt.nodes.remove(n_)
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (1.0, 0.55, 0.22, 1); em.inputs['Strength'].default_value = cfg('SOL_FORCE', 60.0)
    out = next(n_ for n_ in nt.nodes if n_.type == 'OUTPUT_MATERIAL'); nt.links.new(em.outputs[0], out.inputs['Surface'])
    o.data.materials.append(m); o.visible_shadow = False
    so.data.color = (1.0, 0.62, 0.36); so.data.energy *= cfg('SOL_ENERGIE', 1.3)
    print('IMG5 disque du soleil en %s' % (tuple(round(x) for x in o.location),), flush=True)

def _temoins(sc, pos, az):
    with bpy.data.libraries.load(C18, link=False) as (src, dst):
        dst.objects = [n for n in src.objects if n.startswith('jetee0') or n.startswith('jetee2') or n.startswith('ak_') and ('jetee0' in n or 'jetee2' in n)]
    arms = []
    for o in dst.objects:
        if o is None: continue
        sc.collection.objects.link(o)
        if o.type == 'ARMATURE': arms.append(o)
    tp = bpy.data.objects.new('i5_temoins_piv', None); sc.collection.objects.link(tp)          # rigs keep their C18 keys, relative to this pivot
    tp.location = Vector(pos[0]); tp.rotation_euler = (0, 0, math.radians(az + cfg('TEM_ROT', 0.0)))
    for a in arms:
        if a.parent is None: a.parent = tp; a.matrix_parent_inverse = Matrix.Identity(4)
    for o in dst.objects:
        if o is not None and o.type == 'MESH' and o.parent is None: o.parent = tp; o.matrix_parent_inverse = Matrix.Identity(4)
    bpy.context.view_layer.update()
    for a in arms: print('IMG5 temoin %s en %s (parent %s)' % (a.name, tuple(round(x, 2) for x in a.matrix_world.translation), a.parent and a.parent.name), flush=True)
    vis = [o.name[:30] for o in dst.objects if o is not None and o.type == 'MESH' and not o.hide_render]; print('IMG5 temoins mailles visibles', len(vis), vis[:6], flush=True)
    return arms

def _cendres(sc, cam, d, n=260):
    random.seed(1612); me = bpy.data.meshes.new('i5_cendres'); vs = []; fs = []
    for i in range(n):
        t = random.uniform(4, 70) ; s = random.uniform(0.008, 0.03) * (1 + t / 25)
        side = Vector((-d.y, d.x, 0)); c = Vector(cam) + d * t + side * random.uniform(-0.9, 0.9) * t * 0.6 + Vector((0, 0, random.uniform(-0.4, 0.7) * t * 0.45))
        b = len(vs); r = random.uniform(0, 6.28)
        q = [c + Vector((math.cos(r + k * 1.5708) * s, math.sin(r + k * 1.5708) * s, (k % 2) * s * 0.5)) for k in range(4)]
        vs += [tuple(v) for v in q]; fs.append((b, b + 1, b + 2, b + 3))
    me.from_pydata(vs, [], fs); o = bpy.data.objects.new('i5_cendres', me); sc.collection.objects.link(o)
    m = bpy.data.materials.new('i5_cendres'); m.use_nodes = True; bs = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value = (0.16, 0.15, 0.14, 1); bs.inputs['Roughness'].default_value = 1
    try: bs.inputs['Emission Color'].default_value = (1.0, 0.35, 0.08, 1); bs.inputs['Emission Strength'].default_value = cfg('BRAISES', 0.0)
    except Exception: pass
    me.materials.append(m); o.visible_shadow = False

def _silhouette(sc):
    m = bpy.data.materials.new('i5_ville_ombre'); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*[cfg('VILLE_GRIS', 0.07)] * 2, cfg('VILLE_GRIS', 0.07) * 0.85, 1); b.inputs['Roughness'].default_value = 0.9
    vp = bpy.data.objects['ville_piv']; n = 0
    for o in vp.children_recursive:
        if o.type == 'MESH':
            if not o.material_slots: o.data.materials.append(m)
            for sl in o.material_slots: sl.material = m
            n += 1
    print('IMG5 ville en silhouette : %d objets' % n, flush=True)

def _berge(sc):
    vp = bpy.data.objects['ville_piv']; xs = []; ys = []
    for o in vp.children_recursive:
        if o.type == 'MESH':
            for c in o.bound_box:
                v = o.matrix_world @ Vector(c); xs.append(v.x); ys.append(v.y)
    if not xs: return
    import numpy as np
    x0, x1 = np.percentile(xs, 3), np.percentile(xs, 97); y0, y1 = np.percentile(ys, 3), np.percentile(ys, 97)
    if cfg('BERGE_TOURS', 1):          # land only under the tall towers (they looked like they stood on the water)
        dg = bpy.context.evaluated_depsgraph_get(); tx = []; ty = []
        for o in sc.objects:
            if o.type != 'MESH' or o.hide_render or o.name.startswith(('i5_', 'mc_r30')): continue
            bw = [o.matrix_world @ Vector(c) for c in o.bound_box]; zmin = min(v.z for v in bw); zmax = max(v.z for v in bw)
            cx = sum(v.x for v in bw) / 8; cy = sum(v.y for v in bw) / 8
            if zmax - zmin > 45 and zmin < 40 and 150 < math.hypot(cx, cy) < 4000:
                tx.append(cx); ty.append(cy); print('IMG5 tour', o.name[:40], round(cx), round(cy), round(zmin), round(zmax), flush=True)
        if tx:
            x0, x1, y0, y1 = min(tx), max(tx), min(ty), max(ty)
    zm = cfg('MER_Z', 16.3); m = bpy.data.materials.new('i5_berge'); m.use_nodes = True
    bq = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); bq.inputs['Base Color'].default_value = (0.03, 0.025, 0.022, 1); bq.inputs['Roughness'].default_value = 0.95
    me = bpy.data.meshes.new('i5_berge'); vs = []; fs = []
    def boite(xa, xb, ya, yb, za, zb):
        b = len(vs); vs.extend([(xa, ya, za), (xb, ya, za), (xb, yb, za), (xa, yb, za), (xa, ya, zb), (xb, ya, zb), (xb, yb, zb), (xa, yb, zb)])
        fs.extend([(b, b+1, b+2, b+3), (b+4, b+5, b+6, b+7), (b, b+1, b+5, b+4), (b+1, b+2, b+6, b+5), (b+2, b+3, b+7, b+6), (b+3, b, b+4, b+7)])
    M = cfg('BERGE_MARGE', 40.0); boite(x0 - M, x1 + M, y0 - M, y1 + M, zm - 30, zm + cfg('BERGE_H', 3.0))
    random.seed(77); n = int(cfg('BERGE_N', 420))
    for i in range(n):
        x = random.uniform(x0 - M * 0.8, x1 + M * 0.8); y = random.uniform(y0 - M * 0.8, y1 + M * 0.8)
        w = random.uniform(6, 16); l = random.uniform(6, 18); h = random.choice((4, 6, 8, 10, 13, 17)) * random.uniform(0.8, 1.2)
        boite(x, x + w, y, y + l, zm, zm + cfg('BERGE_H', 3.0) + h)
    me.from_pydata(vs, [], fs); o = bpy.data.objects.new('i5_berge', me); sc.collection.objects.link(o); me.materials.append(m)
    print('IMG5 berge %.0f..%.0f x %.0f..%.0f, %d petits batiments' % (x0, x1, y0, y1, n), flush=True)

def _assombrir(sc):
    # terrain swallowed by the ash: base colour darkened with the distance to the camera (keeps alpha, jetty and characters untouched)
    vu = set(); n = 0
    for o in sc.objects:
        if o.type != 'MESH' or o.hide_render or o.name.startswith(('i5_', 'mc_r30', 'mts_', 'S_', 'A_', 'B_', 'jetee')): continue
        for sl in o.material_slots:
            m = sl.material
            if m is None or m in vu or not m.use_nodes or m.name.startswith(('vfx', 'i5_')): continue
            vu.add(m); nt = m.node_tree; b = next((x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'), None)
            if b is None: continue
            cd = nt.nodes.new('ShaderNodeCameraData'); mr = nt.nodes.new('ShaderNodeMapRange')
            mr.inputs['From Min'].default_value = cfg('SOMBRE_D0', 70.0); mr.inputs['From Max'].default_value = cfg('SOMBRE_D1', 260.0)
            mr.inputs['To Min'].default_value = 0.0; mr.inputs['To Max'].default_value = cfg('SOMBRE_MAX', 0.93)
            nt.links.new(cd.outputs['View Distance'], mr.inputs['Value'])
            mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[7].default_value = (0.025, 0.018, 0.014, 1)
            nt.links.new(mr.outputs['Result'], mx.inputs['Factor'])
            bc = b.inputs['Base Color']
            if bc.is_linked: nt.links.new(bc.links[0].from_socket, mx.inputs[6])
            else: mx.inputs[6].default_value = bc.default_value
            nt.links.new(mx.outputs[2], bc); n += 1
    print('IMG5 terrain assombri au loin : %d materiaux' % n, flush=True)

def _trainee(sc, P, tr):
    # contrail behind the plane + sun glint
    L = cfg('TRAINEE', 260.0); bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=cfg('TRAINEE_R', 2.5), radius2=0.4, depth=L, location=tuple(P - tr * (L / 2 + 6)))
    o = bpy.context.active_object; o.name = 'i5_trainee'; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(tr)
    m = bpy.data.materials.new('i5_trainee'); m.use_nodes = True; nt = m.node_tree
    for x in list(nt.nodes):
        if x.type != 'OUTPUT_MATERIAL': nt.nodes.remove(x)
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (1.0, 0.78, 0.6, 1); em.inputs['Strength'].default_value = cfg('TRAINEE_F', 2.5)
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 1.6
    ml = nt.nodes.new('ShaderNodeMath'); ml.operation = 'MULTIPLY'; ml.inputs[1].default_value = cfg('TRAINEE_A', 0.6)
    tp = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs[2], pw.inputs[0]); nt.links.new(pw.outputs[0], ml.inputs[0]); nt.links.new(ml.outputs[0], mx.inputs[0])
    nt.links.new(tp.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL').inputs['Surface']); o.data.materials.append(m); o.visible_shadow = False
    try: m.surface_render_method = 'BLENDED'
    except Exception: pass
    bpy.ops.mesh.primitive_uv_sphere_add(radius=cfg('REFLET_R', 2.2), location=tuple(P + Vector((0, 0, 1.5))))
    g = bpy.context.active_object; g.name = 'i5_reflet'; mg = bpy.data.materials.new('i5_reflet'); mg.use_nodes = True; nt = mg.node_tree
    for x in list(nt.nodes):
        if x.type != 'OUTPUT_MATERIAL': nt.nodes.remove(x)
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (1.0, 0.85, 0.65, 1); em.inputs['Strength'].default_value = cfg('REFLET_F', 40.0)
    nt.links.new(em.outputs[0], next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL').inputs['Surface']); g.data.materials.append(mg); g.visible_shadow = False
    print('IMG5 trainee %.0f m, reflet' % L, flush=True)

def _brume(sc, cam, d):
    me = bpy.data.meshes.new('i5_brume'); L = 7000.0; Hh = cfg('BRUME_H', 260.0)
    vs = [(x, y, z) for z in (0, Hh) for y in (-L, L) for x in (-L, L)]
    me.from_pydata(vs, [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
    o = bpy.data.objects.new('i5_brume', me); sc.collection.objects.link(o); o.location = (cam.x, cam.y, 10)
    m = bpy.data.materials.new('i5_brume'); m.use_nodes = True; nt = m.node_tree
    for n_ in list(nt.nodes):
        if n_.type != 'OUTPUT_MATERIAL': nt.nodes.remove(n_)
    v = nt.nodes.new('ShaderNodeVolumePrincipled'); v.inputs['Color'].default_value = (1.0, 0.7, 0.45, 1); v.inputs['Density'].default_value = cfg('BRUME_DENS', 0.0007)
    try: v.inputs['Anisotropy'].default_value = 0.6
    except Exception: pass
    out = next(n_ for n_ in nt.nodes if n_.type == 'OUTPUT_MATERIAL'); nt.links.new(v.outputs[0], out.inputs['Volume']); me.materials.append(m)
    E = sc.eevee
    for k, val in (('volumetric_end', 9000.0), ('volumetric_start', 1.0), ('volumetric_tile_size', '8'), ('volumetric_samples', 64), ('use_volumetric_shadows', True)):
        try: setattr(E, k, val)
        except Exception as e: print('IMG5 eevee', k, e)
    print('IMG5 brume chaude densite %g sur %g m' % (cfg('BRUME_DENS', 0.0007), Hh), flush=True)

def prepare(sc):
    sc.frame_set(49); dg = bpy.context.evaluated_depsgraph_get()
    _ville(sc); _mer(sc)
    if cfg('RT', 1):
        try: sc.eevee.use_raytracing = True; sc.eevee.ray_tracing_method = 'SCREEN'; print('IMG5 raytracing ecran', flush=True)
        except Exception as e: print('IMG5 rt', e)
    if cfg('SILH', 1): _silhouette(sc)
    if cfg('BERGE', 1): _berge(sc)
    if cfg('SOMBRE', 1): _assombrir(sc)
    # jetty tip: deck height by rays (C19 local frame)
    def sol(x, y):
        h = sc.ray_cast(bpy.context.evaluated_depsgraph_get(), Vector((x, y, 60)), Vector((0, 0, -1))); return (h[1].z, h[4].name) if h[0] else (None, None)
    for x, y in ((-6, -8), (-2, -9), (0, -10), (2, -10), (-10, -10), (-2, -12)): print('IMG5 sol', x, y, sol(x, y), flush=True)
    CFG['pret'] = True

def apres_frame(sc, p):
    if CFG.get('fait'): return
    CFG['fait'] = True
    tgt = Vector(p['cible']); cam = Vector(p['loc']); d = (tgt - cam); d.z = 0; d.normalize(); az = math.degrees(math.atan2(d.y, d.x))
    _fumee(sc, cam, az)
    a = bpy.data.objects.get('avion')
    if a is not None:
        side = Vector((-d.y, d.x, 0)); P = cam + d * cfg('AV_D', 1500.0) + side * cfg('AV_COTE', 260.0); P.z = cfg('AV_Z', 260.0)
        if os.environ.get('I5_AV_XYZ'): P = Vector(tuple(float(v) for v in os.environ['I5_AV_XYZ'].split(',')))
        tr = (d * 0.85 - side * cfg('AV_DERIVE', 0.25) + Vector((0, 0, -cfg('AV_PIQUE', 0.30)))).normalized()     # travel: into the wall, diving
        yaw = math.degrees(math.atan2(tr.y, tr.x))
        a.animation_data_clear(); a.location = P; a.rotation_euler = (0, 0, math.radians(yaw + cfg('AV_NEZ', 0.0) if cfg('TRAINEE', 260.0) > 0 else az + cfg('AV_ROT', 0.0))); a.scale = (cfg('AV_K', 3.0),) * 3
        if cfg('TRAINEE', 260.0) > 0: _trainee(sc, P, tr)
        print('IMG5 avion en %s' % (tuple(round(x) for x in P),), flush=True)
        for c in a.children:
            if c.type == 'EMPTY': c.scale = tuple(v * cfg('AV_K', 3.0) for v in c.scale)
        if cfg('AV_SOMBRE', 1):
            ms = bpy.data.materials.new('i5_avion'); ms.use_nodes = True; bb = next(n for n in ms.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
            bb.inputs['Base Color'].default_value = (0.05, 0.05, 0.055, 1); bb.inputs['Roughness'].default_value = 0.5
            for c in a.children_recursive:
                if c.type == 'MESH' and not c.hide_render:
                    for sl in c.material_slots: sl.material = ms
        bpy.context.view_layer.update()
        for c in a.children_recursive:
            dm = max(c.dimensions) if c.type == 'MESH' else 0
            if c.type == 'MESH': bw = [c.matrix_world @ Vector(q) for q in c.bound_box]; print('IMG5 avion boite', c.name, [round(min(v[k] for v in bw)) for k in range(3)], [round(max(v[k] for v in bw)) for k in range(3)], 'mods', [m.type for m in c.modifiers], flush=True)
            print('IMG5 avion piece %s %s hide %s vis_cam %s monde %s taille %.1f cons %s' % (c.name, c.type, c.hide_render, c.visible_camera, tuple(round(x) for x in c.matrix_world.translation), dm, [k.type for k in c.constraints]), flush=True)
    pos = [tuple(float(v) for v in s.split(',')) for s in os.environ.get('I5_TEMOINS', '-1.5,-10.2,18.4').split('/')]
    try: _temoins(sc, pos, az)
    except Exception as e: print('IMG5 temoins rates', e, flush=True)
    _cendres(sc, cam, d)
    _soleil_disque(sc)
    if cfg('BRUME', 1): _brume(sc, cam, d)
    bpy.context.view_layer.update()
