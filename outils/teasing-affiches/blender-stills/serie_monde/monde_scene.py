# 16/12 series « S et A parcourent le monde » (Mika's references: small backlit silhouettes, huge low sun, haze, ash, warm monochrome).
# In memory only on a locked trailer scene replayed by still.py; nothing saved. S and A (C29 rigs) appended, walking away from the camera
# toward a giant low sun; the camera is placed by this script (it rewrites p['loc'], p['cible'], p['dof']).
import random
from mathutils import Matrix, Quaternion
C29 = r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/rendu_final/scenes/C29_final.blend'
ETAT = {}
def cfg(k, d):
    v = os.environ.get('M_' + k); return type(d)(v) if v is not None else d
def q(ax, deg): return Quaternion(ax, math.radians(deg))
MARCHE = {'Top Leg.R': ((1, 0, 0), 24), 'Bottom Leg.R': ((1, 0, 0), -12), 'Top Leg.L': ((1, 0, 0), -22), 'Bottom Leg.L': ((1, 0, 0), -30),
          'Top Arm.R': ((1, 0, 0), -16), 'Top Arm.L': ((1, 0, 0), 18), 'Torso': ((1, 0, 0), 4)}
MARCHE2 = {'Top Leg.R': ((1, 0, 0), -20), 'Bottom Leg.R': ((1, 0, 0), -28), 'Top Leg.L': ((1, 0, 0), 22), 'Bottom Leg.L': ((1, 0, 0), -10),
           'Top Arm.R': ((1, 0, 0), 16), 'Top Arm.L': ((1, 0, 0), -15), 'Torso': ((1, 0, 0), 4)}

def _emission(nom, coul, force):
    m = bpy.data.materials.new(nom); m.use_nodes = True; nt = m.node_tree
    for x in list(nt.nodes):
        if x.type != 'OUTPUT_MATERIAL': nt.nodes.remove(x)
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (*coul, 1); em.inputs['Strength'].default_value = force
    nt.links.new(em.outputs[0], next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL').inputs['Surface']); return m, nt, em

def prepare(sc):
    with bpy.data.libraries.load(C29, link=False) as (src, dst):
        dst.objects = [n for n in src.objects if n.startswith(('S_', 'A_', 'ak_dos_S', 'ak_dos_A'))]
    ETAT['objs'] = [o for o in dst.objects if o is not None]
    for o in ETAT['objs']:
        sc.collection.objects.link(o)
        if any(k in o.name for k in ('Boneshape', 'boneshape', 'Extras', 'Materials', 'xray', 'WGT', 'widget')): o.hide_render = True; o.hide_viewport = True
    ETAT['rigs'] = [bpy.data.objects.get(n) for n in ('S_BPS Character Rig', 'A_BPS Character Rig')]
    cams = [o for o in sc.objects if o.type == 'CAMERA' and o.name != 'st_cam' and o not in ETAT['objs']]
    for o in ETAT['objs']:
        if any(k in o.name for k in [x for x in os.environ.get('M_CACHER', '').split(',') if x]): o.hide_render = True
    for o in ETAT['objs']:
        if o.type == 'MESH' and not o.hide_render: print('MONDE maille', o.name, 'dims', tuple(round(x, 2) for x in o.dimensions), 'mods', [m.type for m in o.modifiers], 'parent', o.parent and o.parent.name, o.parent_type, o.parent_bone, flush=True)
    print('MONDE objets S/A rendus:', sorted(o.name for o in ETAT['objs'] if not o.hide_render and o.type == 'MESH')[:40], flush=True)
    print('MONDE %d objets S/A ajoutes, cameras de la scene: %s, images %d-%d' % (len(ETAT['objs']), [c.name for c in cams], sc.frame_start, sc.frame_end), flush=True)
    ETAT['cam0'] = next((c for c in cams if c.animation_data or c.parent), cams[0] if cams else None)

def _poser(sc, a, M, pose, armes):
    ETAT.setdefault('poses', {})[a.name] = (a, M.copy(), pose, armes)
    T0 = a.matrix_world @ a.pose.bones['Torso'].matrix
    rel = ETAT.setdefault('rel', {}).get(a.name) or [(o, T0.inverted() @ o.matrix_world) for o in armes]
    ETAT['rel'][a.name] = rel
    a.animation_data_clear()
    for c in list(a.constraints): a.constraints.remove(c)
    for b in a.pose.bones:
        b.rotation_quaternion = Quaternion(); b.location = (0, 0, 0)
        if b.rotation_mode != 'QUATERNION': b.rotation_euler = (0, 0, 0)
    for n, (ax, d) in pose.items(): a.pose.bones[n].rotation_quaternion = q(ax, d)
    a.matrix_world = M; bpy.context.view_layer.update()
    T1 = a.matrix_world @ a.pose.bones['Torso'].matrix
    for o, r in rel: o.animation_data_clear(); o.matrix_world = T1 @ r

FEUILLES = ('water', 'eau', 'ocean', 'mer_', 'lac', 'leaves', 'leaf', 'feuill', 'vine', 'grass', 'fern', 'bush', 'sapling', 'flower')
def _sol(sc, x, y, z0=3000, nu=False):
    h = sc.ray_cast(bpy.context.evaluated_depsgraph_get(), Vector((x, y, z0)), Vector((0, 0, -1)))
    if not h[0]: return (None, None)
    if nu and any(k in h[4].name.lower() for k in FEUILLES): return (None, None)          # foliage, not ground
    return (h[1], h[2])

def _installer(sc):
    sc.frame_set((sc.frame_start + sc.frame_end) // 2)
    if bpy.data.objects.get('soleil_complementary.001') is not None and cfg('SOIR', 0):          # evening replay: only the new sun
        for x in sc.objects:
            if x.type == 'LIGHT' and x.data.type == 'SUN' and x.name != 'soleil_complementary.001' and not x.hide_render: x.hide_render = True; print('MONDE soleil cache', x.name, flush=True)
    c0 = ETAT['cam0']; M0 = c0.matrix_world; C = M0.translation.copy(); fw = (M0.to_3x3() @ Vector((0, 0, -1))).normalized()
    fh = Vector((fw.x, fw.y, 0)).normalized(); side = Vector((-fh.y, fh.x, 0))
    yaw = cfg('YAW', 0.0)          # option: turn the walk direction
    if yaw: fh = (Matrix.Rotation(math.radians(yaw), 3, 'Z') @ fh).normalized(); side = Vector((-fh.y, fh.x, 0))
    if os.environ.get('M_P'): P = Vector(tuple(float(v) for v in os.environ['M_P'].split(',')))
    else:
        P = None; dg = bpy.context.evaluated_depsgraph_get(); h = sc.ray_cast(dg, C, fw)
        if h[0] and 8 < (h[1] - C).length < 400 and h[2].z > 0.6: P = h[1]
        if P is None:
            for dd in (60, 40, 90, 25, 130):
                g, n = _sol(sc, *(C + fh * dd).xy, C.z + 200)
                if g is not None and n.z > 0.6: P = g; break
    if cfg('SONDE', 0) and P is not None:
        from collections import Counter; cn = Counter()
        for i in range(-8, 9):
            for j in range(-8, 9):
                h_ = sc.ray_cast(bpy.context.evaluated_depsgraph_get(), Vector((P.x + i * 25, P.y + j * 25, P.z + 400)), Vector((0, 0, -1)))
                if h_[0]: cn[h_[4].name.split('.')[0][:40]] += 1
        print('MONDE sonde', cn.most_common(25), flush=True)
    if cfg('AUTO', 1) and P is not None:          # look for a spot with an open horizon ahead (silhouettes against the sky)
        best = None
        for i in range(-3, 4):
            for j in range(-3, 4):
                Q = P + fh * (i * 30) + side * (j * 30); g, n = _sol(sc, Q.x, Q.y, P.z + 400, nu=True)
                if g is None or n.z < 0.85: continue
                gg, _ = _sol(sc, g.x, g.y, g.z + 15)
                if gg is None or gg.z > g.z + 0.6: continue
                plat = True
                for ox, oy in ((1.5, 0), (-1.5, 0), (0, 1.5), (0, -1.5), (3, 3), (-3, 3), (3, -3), (-3, -3)):
                    hz, _ = _sol(sc, g.x + ox, g.y + oy, g.z + 15, nu=True)
                    if hz is None or abs(hz.z - g.z) > (0.3 if abs(ox) < 2 and abs(oy) < 2 else 1.1): plat = False; break
                if not plat: continue          # something above the spot (tree)
                encombre = False
                for kk in range(8):
                    o_ = g + Matrix.Rotation(kk * math.pi / 4, 3, 'Z') @ Vector((3.0, 0, 0)); h_, _ = _sol(sc, o_.x, o_.y, g.z + 15)
                    if h_ is not None and h_.z > g.z + 1.2: encombre = True; break
                if encombre: continue
                eye = g.z + 1.6
                for k in range(12):
                    dd = Matrix.Rotation(math.radians(k * 30), 3, 'Z') @ fh
                    cb = g - dd * cfg('DCAM', 38.0); gc, nc = _sol(sc, cb.x, cb.y, g.z + 400)
                    if gc is None or gc.z > g.z + 4 or gc.z < g.z - 25: continue
                    ang = -90.0
                    for t in ((6, 12, 20) if cfg('PROFIL', 0) else ()) + (30, 60, 100, 160, 250, 400, 600):
                        q_ = g + dd * t; gq, _ = _sol(sc, q_.x, q_.y, g.z + 600)
                        if gq is not None: ang = max(ang, math.degrees(math.atan2(gq.z - eye, t)))
                    if cfg('PROFIL', 0):          # the sun side of the frame must be open too
                        d2 = Matrix.Rotation(math.radians(cfg('SOL_AZ', 6.0) * 0.7), 3, 'Z') @ dd
                        for t in (6, 12, 20, 30, 60, 100, 160, 250, 400):
                            q_ = g + d2 * t; gq, _ = _sol(sc, q_.x, q_.y, g.z + 600)
                            if gq is not None: ang = max(ang, math.degrees(math.atan2(gq.z - eye, t)))
                    sc_ = -ang - abs(i) * 0.15 - abs(j) * 0.15
                    if cfg('RIVE', 0) or cfg('FORET', 0):
                        nE = nA = 0; proche = False
                        for t in (5, 10, 15, 22, 30, 45, 60, 80, 110, 150):
                            q_ = g + dd * t; hq = sc.ray_cast(bpy.context.evaluated_depsgraph_get(), Vector((q_.x, q_.y, g.z + 400)), Vector((0, 0, -1)))
                            if not hq[0]: continue
                            nm_ = hq[4].name.lower()
                            if 'water' in nm_: nE += 1; proche = proche or t <= 15
                            if any(k_ in nm_ for k_ in ('leaves', 'log')) and t >= 10: nA += 1
                            if cfg('FORET', 0) and any(k_ in nm_ for k_ in ('plank', 'brick', 'glass', 'door', 'stair', 'slab', 'fence', 'tile', 'roof', 'concrete', 'terracotta')): nA -= 3
                        if cfg('RIVE', 0): sc_ = (nE * 3 + (10 if proche else -20)) - max(ang, 0) * 0.5 - abs(i) * 0.15 - abs(j) * 0.15
                        else: sc_ = nA * 2 - abs(i) * 0.15 - abs(j) * 0.15
                    if best is None or sc_ > best[0]: best = (sc_, g.copy(), dd.copy(), ang)
        if best is not None:
            P = best[1]; fh = Vector((best[2].x, best[2].y, 0)).normalized(); side = Vector((-fh.y, fh.x, 0))
            if cfg('PROFIL', 0):          # camera looks along the open direction, S and A walk across the frame
                look = fh.copy(); fh = (Matrix.Rotation(math.radians(-90 * cfg('SENS', 1)), 3, 'Z') @ look).normalized(); side = Vector((-fh.y, fh.x, 0))
            for ox, oy in ((0, 0), (1.3, 0), (-1.3, 0), (0, 3), (0, -3)):
                h_ = sc.ray_cast(bpy.context.evaluated_depsgraph_get(), Vector((P.x + ox, P.y + oy, P.z + 15)), Vector((0, 0, -1)))
                print('MONDE sol autour', ox, oy, h_[0] and h_[4].name, h_[0] and round(h_[1].z, 2), flush=True)
            print('MONDE point ouvert %s, horizon a %.1f deg' % (tuple(round(x, 1) for x in P), best[3]), flush=True)
    print('MONDE camera d\'origine %s regard %s, sol choisi %s' % (tuple(round(x, 1) for x in C), tuple(round(x, 2) for x in fw), P and tuple(round(x, 1) for x in P)), flush=True)
    ETAT['P'] = P; ETAT['fh'] = fh; ETAT['side'] = side
    th = math.atan2(fh.x, -fh.y) + (math.pi if cfg('PROFIL', 0) and cfg('DEMI', 1) else 0.0)          # profile: face the open side of the frame
    for k, (a, pose) in enumerate(zip(ETAT['rigs'], (MARCHE, MARCHE2))):
        if a is None: continue
        pos = P + side * (cfg('ECART', 1.3) * (0.5 - k)) + fh * (0.6 * k)
        if cfg('PROFIL', 0): pos = P + fh * (cfg('ECART_P', 1.8) * (0.5 - k)) + side * (0.8 * k)
        g, n = _sol(sc, pos.x, pos.y, P.z + 6); pos.z = g.z if g is not None else P.z
        sca = a.matrix_world.to_scale(); M = Matrix.Translation(pos) @ Matrix.Rotation(th, 4, 'Z') @ Matrix.Diagonal((*sca, 1))
        nm = a.name[0]; armes = [o for o in ETAT['objs'] if o.name.startswith('ak_dos_' + nm)]
        _poser(sc, a, M, pose, armes)
    bpy.context.view_layer.update()
    for a in ETAT['rigs']:
        if a: print('MONDE %s pieds %s tete %s' % (a.name[:1], tuple(round(x, 2) for x in a.matrix_world.translation), tuple(round(x, 2) for x in a.matrix_world @ a.pose.bones['Head'].head)), flush=True)
    # sun: giant disc low over the horizon, in the walking direction
    az = math.radians(cfg('SOL_AZ', 6.0)); el = math.radians(cfg('SOL_EL', 4.0))
    look = side if cfg('PROFIL', 0) else fh
    dh = (Matrix.Rotation(az, 3, 'Z') @ look).normalized(); v = (dh * math.cos(el) + Vector((0, 0, math.sin(el)))).normalized()
    R = 6000.0; r = R * math.tan(math.radians(cfg('SOL_DEG', 12.0)) / 2); base = P + Vector((0, 0, 1.0))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=tuple(base + v * R), segments=48, ring_count=24)
    print('MONDE RJ_SOIR=%.1f:%.1f' % (math.degrees(el), math.degrees(math.atan2(v.y, v.x))), flush=True)
    o = bpy.context.active_object; o.name = 'm_soleil'; o.data.materials.append(_emission('m_soleil', tuple(float(x) for x in os.environ.get('M_SOL_COUL', '1.0,0.33,0.07').split(',')), cfg('SOL_FORCE', 8.0))[0]); o.visible_shadow = False
    so = next((x for x in sc.objects if x.type == 'LIGHT' and x.data.type == 'SUN' and not x.hide_render), None)
    if so is not None and cfg('CONTRE', 1):
        so.animation_data_clear(); so.constraints.clear()
        so.matrix_world = Matrix.Translation(so.matrix_world.translation) @ Vector((0, 0, 1)).rotation_difference(v).to_matrix().to_4x4()
        if cfg('SOL_TEINTE', 1): so.data.color = (1.0, 0.55, 0.28)
        so.data.energy *= cfg('SOL_ENERGIE', 1.0)
    if cfg('CONTRE', 1):
        for x in sc.objects:          # other suns off (some scenes keep two)
            if x.type == 'LIGHT' and x.data.type == 'SUN' and x is not so and not x.hide_render: x.hide_render = True
    if cfg('SOL_DEG', 12.0) < 0.1: o.hide_render = True
    k = cfg('CIEL', 0.5)
    if k != 1.0 and sc.world and sc.world.use_nodes:
        for n_ in sc.world.node_tree.nodes:
            if n_.type == 'BACKGROUND':
                st = n_.inputs['Strength']
                if st.is_linked:
                    ml = sc.world.node_tree.nodes.new('ShaderNodeMath'); ml.operation = 'MULTIPLY'; ml.inputs[1].default_value = k
                    sc.world.node_tree.links.new(st.links[0].from_socket, ml.inputs[0]); sc.world.node_tree.links.new(ml.outputs[0], st)
                else: st.default_value *= k
    D = cfg('DCAM', 38.0); H = cfg('HCAM', 5.0); cam = P - look * D + Vector((0, 0, H))
    g, n = _sol(sc, cam.x, cam.y, cam.z + 300)
    if g is not None and g.z > cam.z - 1.5: cam.z = g.z + 1.8
    dg = bpy.context.evaluated_depsgraph_get(); vis = P + Vector((0, 0, 1.0))
    def libre(c):
        for dz in (0.3, 1.0, 1.7):
            w = P + Vector((0, 0, dz)); h = sc.ray_cast(dg, c, (w - c).normalized(), distance=(w - c).length - 1.5)
            if h[0]: return False
        return True
    if not libre(cam):
        for D2, H2 in ((D * 0.7, H), (D * 0.5, H), (D, H + 1.5), (D * 0.7, H + 2), (D * 0.4, H + 1), (D, H + 4)):
            c2 = P - look * D2 + Vector((0, 0, H2)); g2, _ = _sol(sc, c2.x, c2.y, c2.z + 300)
            if g2 is not None and g2.z > c2.z - 1.5: c2.z = g2.z + 1.8
            if libre(c2): cam = c2; break
        print('MONDE camera deplacee pour voir S et A: %s (libre %s)' % (tuple(round(x, 1) for x in cam), libre(cam)), flush=True)
    ETAT['cam'] = cam
    # warm haze volume (god rays through the sun's shadows)
    dv = cfg('VOL', 0.0015)
    if dv > 0:
        L = cfg('VOL_L', 700.0); bpy.ops.mesh.primitive_cube_add(size=1, location=tuple(P + look * (L * 0.35) + Vector((0, 0, 60))))
        b = bpy.context.active_object; b.name = 'm_brume'; b.scale = (L, L, 160); m = bpy.data.materials.new('m_brume'); m.use_nodes = True; nt = m.node_tree
        for x in list(nt.nodes):
            if x.type != 'OUTPUT_MATERIAL': nt.nodes.remove(x)
        pv = nt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Density'].default_value = dv; pv.inputs['Color'].default_value = (1.0, 0.75, 0.55, 1)
        try: pv.inputs['Anisotropy'].default_value = 0.65
        except Exception: pass
        nt.links.new(pv.outputs[0], next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL').inputs['Volume']); b.data.materials.append(m)
        for kk, vv in (('volumetric_end', 1500.0), ('volumetric_tile_size', '4'), ('use_volumetric_shadows', True), ('volumetric_samples', 64)):
            try: setattr(sc.eevee, kk, vv)
            except Exception as e: print('MONDE eevee', kk, e)
    ETAT['v'] = v; ETAT['dh'] = dh
    print('MONDE soleil %.0f deg, az +%.0f, el %.0f, brume %g, ciel x%.2f' % (cfg('SOL_DEG', 12.0), cfg('SOL_AZ', 6.0), cfg('SOL_EL', 4.0), dv, k), flush=True)

def _cendres(sc, cam, d, n=300):
    random.seed(1612); me = bpy.data.meshes.new('m_cendres'); vs = []; fs = []
    rr = d.cross(Vector((0, 0, 1))).normalized(); uu = rr.cross(d)
    for i in range(n):
        t = random.uniform(5, 60); sz = random.uniform(0.004, 0.012) * (1 + t / 15)
        pc = cam + d * t + rr * random.uniform(-0.9, 0.9) * t * 0.6 + uu * random.uniform(-0.6, 0.6) * t * 0.5
        b = len(vs); a0 = random.uniform(0, 6.28)
        vs += [tuple(pc + (rr * math.cos(a0 + k * 1.5708) + uu * math.sin(a0 + k * 1.5708)) * sz) for k in range(4)]; fs.append((b, b + 1, b + 2, b + 3))
    me.from_pydata(vs, [], fs); o = bpy.data.objects.new('m_cendres', me); sc.collection.objects.link(o)
    mc = bpy.data.materials.new('m_cendres'); mc.use_nodes = True; bs = next(x for x in mc.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value = (0.12, 0.1, 0.09, 1); bs.inputs['Roughness'].default_value = 1
    try: bs.inputs['Emission Color'].default_value = (1.0, 0.4, 0.1, 1); bs.inputs['Emission Strength'].default_value = 0.5
    except Exception: pass
    me.materials.append(mc)

def _plan(sc, p):
    # 'plan' mode (game look): the trailer's own validated camera; S and A put small on visible ground inside that frame
    sc.frame_set((sc.frame_start + sc.frame_end) // 2)
    c0 = ETAT['cam0']; M0 = c0.matrix_world.copy(); C = M0.translation.copy(); R3 = M0.to_3x3()
    fw = (R3 @ Vector((0, 0, -1))).normalized(); up = (R3 @ Vector((0, 1, 0))).normalized(); rt = (R3 @ Vector((1, 0, 0))).normalized()
    lens = c0.data.lens; vf = 2 * math.atan(36.0 * 9 / 16 / 2 / lens); hf = 2 * math.atan(36.0 / 2 / lens)
    dg = bpy.context.evaluated_depsgraph_get(); best = None; Dc = cfg('DCIBLE', 40.0)
    for iu in range(-8, 9):
        for iv in range(0, 9):
            u = iu * 0.025 + cfg('U', 0.0); v = -0.04 - iv * 0.03          # frame fractions from the centre (v<0 = below)
            d = (fw + rt * math.tan(hf / 2) * 2 * u + up * math.tan(vf / 2) * 2 * v).normalized()
            h = sc.ray_cast(dg, C, d)
            if not h[0] or h[2].z < 0.85 or any(k in h[4].name.lower() for k in FEUILLES): continue
            g = h[1]; L = (g - C).length
            plat = all((lambda r: r is not None and abs(r.z - g.z) < 0.35)(_sol(sc, g.x + ox, g.y + oy, g.z + 6, nu=True)[0]) for ox, oy in ((1.4, 0), (-1.4, 0), (0, 1.4), (0, -1.4)))
            if not plat: continue
            sc_ = -abs(L - Dc) / Dc - abs(u) * 2.0 - abs(v + 0.17) * 1.5
            if best is None or sc_ > best[0]: best = (sc_, g.copy(), u, v, L)
    if best is None: print('MONDE plan: aucun sol visible', flush=True); return
    P = best[1]; fh = Vector((P.x - C.x, P.y - C.y, 0)).normalized()
    if cfg('FACE', 0): fh = -fh
    side = Vector((-fh.y, fh.x, 0)); th = math.atan2(fh.x, -fh.y)
    print('MONDE plan: S et A en %s, a %.0f m, cadre u %.2f v %.2f, focale %.0f' % (tuple(round(x, 1) for x in P), best[4], best[2], best[3], lens), flush=True)
    for k, (a, pose) in enumerate(zip(ETAT['rigs'], (MARCHE, MARCHE2))):
        if a is None: continue
        pos = P + side * (cfg('ECART', 1.3) * (0.5 - k)) + fh * (0.5 * k)
        g, n = _sol(sc, pos.x, pos.y, P.z + 4, nu=True); pos.z = g.z if g is not None else P.z
        sca = a.matrix_world.to_scale(); M = Matrix.Translation(pos) @ Matrix.Rotation(th, 4, 'Z') @ Matrix.Diagonal((*sca, 1))
        nm = a.name[0]; armes = [o for o in ETAT['objs'] if o.name.startswith('ak_dos_' + nm)]
        _poser(sc, a, M, pose, armes)
    ETAT['P'] = P; ETAT['fh'] = fh; ETAT['plan'] = (C, fw, up, lens)
    if cfg('CENDRES', 200) > 0: _cendres(sc, C, fw, int(cfg('CENDRES', 200)))
    if cfg('VOL', 0.0) > 0:
        L = 900.0; bpy.ops.mesh.primitive_cube_add(size=1, location=tuple(C + fw * 400)); b = bpy.context.active_object; b.name = 'm_brume'; b.scale = (L, L, 300)
        m = bpy.data.materials.new('m_brume'); m.use_nodes = True; nt = m.node_tree
        for x in list(nt.nodes):
            if x.type != 'OUTPUT_MATERIAL': nt.nodes.remove(x)
        pv = nt.nodes.new('ShaderNodeVolumePrincipled'); pv.inputs['Density'].default_value = cfg('VOL', 0.0); pv.inputs['Color'].default_value = (1.0, 0.92, 0.85, 1)
        nt.links.new(pv.outputs[0], next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL').inputs['Volume']); b.data.materials.append(m)
        for kk, vv in (('volumetric_end', 1500.0), ('use_volumetric_shadows', True)):
            try: setattr(sc.eevee, kk, vv)
            except Exception: pass

def apres_frame(sc, p):
    if os.environ.get('M_MODE') == 'plan':
        if 'plan' not in ETAT: _plan(sc, p)
        if 'plan' in ETAT:
            C, fw, up, lens = ETAT['plan']; vert = p['ry'] > p['rx']
            p['loc'] = list(C); p['cible'] = list(C + fw * 100 + (up * cfg('VERT_HAUT', 12.0) if vert else Vector())); p['lens'] = max(18.0, lens * (cfg('V_K', 0.75) if vert else 1.0))
            p['dof'] = {'dist': (ETAT['P'] - C).length, 'f': 11}
        return
    if 'P' not in ETAT:
        _installer(sc)
        ex = cfg('EXPO', 0.0)
        if ex: sc.view_settings.exposure += ex
    else:          # frame_set may have re-applied old animation: pose S and A again
        bpy.context.view_layer.update()
        for a, M, pose, armes in list(ETAT.get('poses', {}).values()):
            moved = (a.matrix_world.translation - M.translation).length
            if moved > 0.01: print('MONDE %s avait bouge de %.1f m, repose' % (a.name[:1], moved), flush=True)
            _poser(sc, a, M, pose, armes)
    if 'vis' not in ETAT:          # body meshes carry keyed visibility from the trailer: freeze what the first frame shows
        ETAT['vis'] = {o.name: o.hide_render for o in ETAT['objs']}
        for o in ETAT['objs']:
            if o.type == 'MESH' and o.animation_data: o.animation_data_clear()
    for o in ETAT['objs']:
        if o.name in ETAT['vis']: o.hide_render = ETAT['vis'][o.name]
    P, fh = ETAT['P'], ETAT['fh']; vert = p['ry'] > p['rx']
    cam = ETAT['cam']
    lens = cfg('LENS_V', 24.0) if vert else cfg('LENS', 35.0)
    sh = 36.0 if vert else 36.0 * p['ry'] / p['rx']; vfov = 2 * math.atan(sh / 2 / lens)
    dP = (P + Vector((0, 0, 0.9)) - cam).normalized(); pit = math.asin(dP.z) + vfov * cfg('BAS', 0.28)
    hz = Vector((dP.x, dP.y, 0)).normalized()
    if cfg('PROFIL', 0):          # S and A on a third, walking into the open part of the frame
        hfov = 2 * math.atan((sh * p['rx'] / p['ry']) / 2 / lens); u = cfg('TIERS_V', 0.12) if vert else cfg('TIERS', 1 / 3)
        hz = (Matrix.Rotation(-math.atan(math.tan(hfov / 2) * u) * cfg('SENS', 1), 3, 'Z') @ hz).normalized()
    tgt = cam + (hz * math.cos(pit) + Vector((0, 0, math.sin(pit)))) * 100
    p['loc'] = list(cam); p['cible'] = list(tgt); p['dof'] = {'dist': (P - cam).length, 'f': 8}
    p['lens'] = cfg('LENS_V', 24.0) if vert else cfg('LENS', 35.0)
    if 'cendres' not in ETAT: ETAT['cendres'] = True; _cendres(sc, cam, (P - cam).normalized())
    print('MONDE camera %s -> %s' % (tuple(round(x, 1) for x in cam), tuple(round(x, 1) for x in tgt)), flush=True)
