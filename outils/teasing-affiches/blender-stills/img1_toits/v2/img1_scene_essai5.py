# 16/12 image 1C v2 (Mika 03:01: stills free from the trailer). In memory only on the locked C29 scene, nothing saved.
# S posed in a readable leap, seen in profile from camera C; (next steps: giant sun behind S, backlight, ash)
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
    hd = a.matrix_world @ a.pose.bones['Head'].head; print('I1 S pose sens %d diag %.0f signe %.0f, tete %s centre %s' % (sens, diag, cfg('SIGNE', 1.0), tuple(round(x, 2) for x in hd), tuple(round(x, 2) for x in c)), flush=True)

def apres_frame(sc, p):
    t = p['id'].split('_')
    sens = int(os.environ.get('I1_SENS', '1')); diag = cfg('DIAG', 35.0)
    for x in t:
        if x.startswith('s') and x[1:].lstrip('-').isdigit(): sens = int(x[1:])
        if x.startswith('d') and x[1:].lstrip('-').isdigit(): diag = float(x[1:])
        if x.startswith('g') and x[1:].lstrip('-').isdigit(): os.environ['I1_SIGNE'] = x[1:]
    _poser_s(sc, sens, diag)
