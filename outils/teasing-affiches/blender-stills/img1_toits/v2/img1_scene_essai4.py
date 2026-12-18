# 16/12 image 1C v2 (Mika 03:01: stills free from the trailer). In memory only on the locked C29 scene, nothing saved.
# S posed in a readable leap, seen in profile from camera C; (next steps: giant sun behind S, backlight, ash)
from mathutils import Quaternion, Matrix
CAM = Vector((7.6, -4.6, 8.45))
def cfg(k, d):
    v = os.environ.get('I1_' + k); return type(d)(v) if v is not None else d
def q(ax, deg): return Quaternion(ax, math.radians(deg))
POSE = {'Top Leg.R': ((1, 0, 0), 55), 'Top Leg.L': ((1, 0, 0), -50), 'Top Arm.R': ((1, 0, 0), 70), 'Top Arm.L': ((1, 0, 0), -70)}
ETAT = {}
def prepare(sc): pass

def _poser_s(sc, sens, diag):
    a = bpy.data.objects['S_BPS Character Rig']
    if 'M0' not in ETAT:
        if a.animation_data: a.animation_data.action = None
        ETAT['M0'] = a.matrix_world.copy(); ETAT['Q'] = {b.name: b.rotation_quaternion.copy() for b in a.pose.bones}
    a.matrix_world = ETAT['M0']
    for b in a.pose.bones: b.rotation_quaternion = ETAT['Q'][b.name]
    if cfg('POSE', 1):
        for n, (ax, d) in POSE.items():
            b = a.pose.bones[n]; b.rotation_quaternion = b.rotation_quaternion @ q(ax, d)
    bpy.context.view_layer.update()
    M = a.matrix_world
    hd = M @ a.pose.bones['Head'].head; pv = M @ a.pose.bones['Pelvis'].head
    M3 = M.to_3x3(); up = (M3 @ Vector((0, 0, 1))).normalized()
    fw = (M3 @ Vector((0, -1, 0))); fw = (fw - up * fw.dot(up)).normalized(); sd = fw.cross(up)
    v = (pv - CAM).normalized(); r = v.cross(Vector((0, 0, 1))).normalized(); us = r.cross(v)
    ut = (us * math.cos(math.radians(diag)) + r * math.sin(math.radians(diag))).normalized()
    ft = (ut.cross(v) * sens).normalized(); st = ft.cross(ut)
    Tc = Matrix((sd, fw, up)).transposed(); Tt = Matrix((st, ft, ut)).transposed()
    R = (Tt @ Tc.inverted()).to_4x4()
    c = pv + up * 0.4
    a.matrix_world = Matrix.Translation(c) @ R @ Matrix.Translation(-c) @ M
    bpy.context.view_layer.update()
    print('I1 S pose sens %d diag %.0f, haut %s -> %s' % (sens, diag, tuple(round(x, 2) for x in up), tuple(round(x, 2) for x in ut)), flush=True)

def apres_frame(sc, p):
    t = p['id'].split('_')
    sens = int(os.environ.get('I1_SENS', '1')); diag = cfg('DIAG', 35.0)
    for x in t:
        if x.startswith('s') and x[1:].lstrip('-').isdigit(): sens = int(x[1:])
        if x.startswith('d') and x[1:].lstrip('-').isdigit(): diag = float(x[1:])
    _poser_s(sc, sens, diag)
