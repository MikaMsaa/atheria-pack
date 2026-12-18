# 16/12 image 1C v2 (Mika 03:01: stills free from the trailer). In memory only on the locked C29 scene, nothing saved.
# S posed in a readable leap, seen in profile from camera C; (next steps: giant sun behind S, backlight, ash)
import random
from mathutils import Quaternion, Matrix
CAM = Vector((7.6, -4.6, 8.45))
def cfg(k, d):
    v = os.environ.get('I1_' + k); return type(d)(v) if v is not None else d
def q(ax, deg): return Quaternion(ax, math.radians(deg))
POSE = {'Top Leg.R': ((1, 0, 0), 60), 'Bottom Leg.R': ((1, 0, 0), -75), 'Top Leg.L': ((1, 0, 0), -35), 'Bottom Leg.L': ((1, 0, 0), -55),
        'Top Arm.R': ((1, 0, 0), 120), 'Top Arm.L': ((1, 0, 0), -50), 'Torso': ((1, 0, 0), 15), 'Head': ((1, 0, 0), -10)}
ETAT = {}
def prepare(sc): pass

def _poser_s(sc, sens, diag):
    a = bpy.data.objects['S_BPS Character Rig']
    if 'M0' not in ETAT:
        if a.animation_data: a.animation_data.action = None
        ETAT['M0'] = a.matrix_world.copy()
        ETAT['C'] = a.matrix_world @ a.pose.bones['Pelvis'].head
        T0 = a.matrix_world @ a.pose.bones['Torso'].matrix; ETAT['arme'] = []
        for o in sc.objects:
            if o.parent is not None and o.parent.name == a.name and o.parent_type == 'BONE': continue
            nm = o.name.lower()
            if o.type in ('MESH', 'EMPTY') and not o.hide_render and (o.matrix_world.translation - ETAT['C']).length < 2.5 and not nm.startswith('s_') and o.parent is None or (o.type in ('MESH', 'EMPTY') and any(k in nm for k in ('fusil', 'ak_', 'arme', 'sangle')) and (o.matrix_world.translation - ETAT['C']).length < 2.5):
                if o.name.startswith(('S_BPS', 'A_', 'B_')): continue
                ETAT['arme'].append((o, T0.inverted() @ o.matrix_world))
        print('I1 objets accroches au torse de S:', [o.name for o, _ in ETAT['arme']], flush=True)
    for b in a.pose.bones:                       # clean rest pose, then a readable leap
        b.rotation_quaternion = Quaternion(); b.location = (0, 0, 0)
        if b.rotation_mode != 'QUATERNION': b.rotation_euler = (0, 0, 0)
    for n, (ax, d) in POSE.items():
        a.pose.bones[n].rotation_quaternion = q(ax, d * cfg('SIGNE', 1.0))
    c = ETAT['C']; v = (c - CAM).normalized(); r = v.cross(Vector((0, 0, 1))).normalized(); us = r.cross(v)
    ut = (us * math.cos(math.radians(diag)) + r * math.sin(math.radians(diag))).normalized()
    ft = (ut.cross(v) * sens).normalized(); st = (-ft).cross(ut)
    R = Matrix((st, -ft, ut)).transposed().to_4x4()          # rig local: X side, -Y forward, Z up
    sca = ETAT['M0'].to_scale()
    a.matrix_world = Matrix.Translation(c) @ R @ Matrix.Diagonal((*sca, 1))
    bpy.context.view_layer.update()
    T1 = a.matrix_world @ a.pose.bones['Torso'].matrix
    for o, rel in ETAT['arme']:
        o.animation_data_clear(); o.constraints.clear() if hasattr(o.constraints, 'clear') else None; o.matrix_world = T1 @ rel
    bpy.context.view_layer.update()
    hd = a.matrix_world @ a.pose.bones['Head'].head; print('I1 S pose sens %d diag %.0f signe %.0f, tete %s centre %s' % (sens, diag, cfg('SIGNE', 1.0), tuple(round(x, 2) for x in hd), tuple(round(x, 2) for x in c)), flush=True)

def _emission(nom, coul, force):
    m = bpy.data.materials.new(nom); m.use_nodes = True; nt = m.node_tree
    for x in list(nt.nodes):
        if x.type != 'OUTPUT_MATERIAL': nt.nodes.remove(x)
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (*coul, 1); em.inputs['Strength'].default_value = force
    nt.links.new(em.outputs[0], next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL').inputs['Surface']); return m

def _decor(sc):
    a = bpy.data.objects['S_BPS Character Rig']; c = (a.matrix_world @ a.pose.bones['Head'].head + ETAT['C']) / 2 + Vector((0, 0, cfg('SOL_DZ', 0.0)))
    v = (c - CAM).normalized()          # option: sun a little lower than S
    R = cfg('SOL_DIST', 3000.0); r = R * math.tan(math.radians(cfg('SOL_DEG', 14.0)) / 2)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=tuple(CAM + v * R), segments=48, ring_count=24)
    o = bpy.context.active_object; o.name = 'i1_soleil'; o.data.materials.append(_emission('i1_soleil', tuple(float(x) for x in os.environ.get('I1_SOL_COUL', '1.0,0.30,0.06').split(',')), cfg('SOL_FORCE', 25.0))); o.visible_shadow = False
    if cfg('HALO', 1):        # soft halo shell around the disc
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r * 2.2, location=tuple(CAM + v * (R + r * 3)), segments=48, ring_count=24)
        h = bpy.context.active_object; h.name = 'i1_halo'; m = _emission('i1_halo', (1.0, 0.35, 0.08), cfg('HALO_F', 3.0))
        nt = m.node_tree; em = next(x for x in nt.nodes if x.type == 'EMISSION'); out = next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL')
        lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = 0.5; inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'POWER'; inv.inputs[1].default_value = 3.0
        sub = nt.nodes.new('ShaderNodeMath'); sub.operation = 'SUBTRACT'; sub.inputs[0].default_value = 1.0
        nt.links.new(lw.outputs['Facing'], sub.inputs[1]); nt.links.new(sub.outputs[0], inv.inputs[0])
        tp = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(inv.outputs[0], mx.inputs[0])
        nt.links.new(tp.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs['Surface'])
        try: m.surface_render_method = 'BLENDED'
        except Exception: pass
        h.data.materials.append(m); h.visible_shadow = False
    so = bpy.data.objects.get('soleil_complementary')
    if so is not None and cfg('CONTRE', 1):
        so.animation_data_clear(); [so.driver_remove(k) for k in ('rotation_euler', 'rotation_quaternion')]
        so.constraints.clear(); so.matrix_world = Matrix.Translation(so.matrix_world.translation) @ Vector((0, 0, 1)).rotation_difference(v).to_matrix().to_4x4()      # light comes from the disc (world, the sun has a parent)
        bpy.context.view_layer.update()
        so.data.color = (1.0, 0.55, 0.28); so.data.energy *= cfg('SOL_ENERGIE', 1.2)
    if cfg('RIM', 0.0) > 0:          # v3: gentle rim light from behind S, the game sun is kept
        ld = bpy.data.lights.new('i1_contour', 'SUN'); ld.energy = cfg('RIM', 0.0); ld.color = (1.0, 0.72, 0.55); ld.angle = math.radians(2)
        lo = bpy.data.objects.new('i1_contour', ld); sc.collection.objects.link(lo)
        lo.matrix_world = Vector((0, 0, 1)).rotation_difference(v).to_matrix().to_4x4()
    k = cfg('CIEL', 1.0)
    if k != 1.0:          # dimmer sky ambient: the characters read as backlit silhouettes
        for n_ in sc.world.node_tree.nodes:
            if n_.type == 'BACKGROUND':
                st = n_.inputs['Strength']
                if st.is_linked:
                    ml = sc.world.node_tree.nodes.new('ShaderNodeMath'); ml.operation = 'MULTIPLY'; ml.inputs[1].default_value = k
                    sc.world.node_tree.links.new(st.links[0].from_socket, ml.inputs[0]); sc.world.node_tree.links.new(ml.outputs[0], st)
                else: st.default_value *= k
        print('I1 ciel x%.2f' % k, flush=True)
    # ash between the camera and S, some lit like embers
    random.seed(29); me = bpy.data.meshes.new('i1_cendres')
    if cfg('CENDRES', 320) <= 0: return
    vs = []; fs = []; n = int(cfg('CENDRES', 320))
    rr = v.cross(Vector((0, 0, 1))).normalized(); uu = rr.cross(v)
    for i in range(n):
        t = random.uniform(1.5, 40); sz = random.uniform(0.006, 0.02) * (1 + t / 12)
        pc = CAM + v * t + rr * random.uniform(-0.8, 0.8) * t * 0.7 + uu * random.uniform(-0.8, 0.8) * t * 0.7
        b = len(vs); a0 = random.uniform(0, 6.28)
        vs += [tuple(pc + (rr * math.cos(a0 + k * 1.5708) + uu * math.sin(a0 + k * 1.5708)) * sz) for k in range(4)]; fs.append((b, b + 1, b + 2, b + 3))
    me.from_pydata(vs, [], fs); o = bpy.data.objects.new('i1_cendres', me); sc.collection.objects.link(o)
    mc = bpy.data.materials.new('i1_cendres'); mc.use_nodes = True; bs = next(x for x in mc.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value = (0.12, 0.1, 0.09, 1); bs.inputs['Roughness'].default_value = 1
    try: bs.inputs['Emission Color'].default_value = (1.0, 0.4, 0.1, 1); bs.inputs['Emission Strength'].default_value = cfg('BRAISES', 0.6)
    except Exception as e: print('I1 braises', e)
    me.materials.append(mc)
    if so is not None: print('I1 lumiere soleil vers', tuple(round(x, 2) for x in (so.matrix_world.to_3x3() @ Vector((0, 0, 1)))), 'energie', round(so.data.energy, 2), flush=True)
    print('I1 soleil %.0f deg a %s, contre-jour, %d cendres' % (cfg('SOL_DEG', 14.0), tuple(round(x) for x in o.location), n), flush=True)

def apres_frame(sc, p):
    t = p['id'].split('_')
    sens = int(os.environ.get('I1_SENS', '1')); diag = cfg('DIAG', 35.0)
    for x in t:
        if x.startswith('s') and x[1:].lstrip('-').isdigit(): sens = int(x[1:])
        if x.startswith('d') and x[1:].lstrip('-').isdigit(): diag = float(x[1:])
        if x.startswith('g') and x[1:].lstrip('-').isdigit(): os.environ['I1_SIGNE'] = x[1:]
    if cfg('POSE_S', 1): _poser_s(sc, sens, diag)
    elif 'C' not in ETAT:          # v3: S keeps the trailer flip (v1), only the centre is read
        a = bpy.data.objects['S_BPS Character Rig']; ETAT['C'] = a.matrix_world @ a.pose.bones['Pelvis'].head
    if not ETAT.get('decor'): ETAT['decor'] = True; _decor(sc)
