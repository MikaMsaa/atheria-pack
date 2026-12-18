from mathutils import Quaternion, Matrix
def q(ax, deg): return Quaternion(ax, math.radians(deg))
POSE = {'Top Leg.R': ((1,0,0), 55), 'Top Leg.L': ((1,0,0), -50), 'Top Arm.R': ((1,0,0), 70), 'Top Arm.L': ((1,0,0), -70)}
VAR = {'z0': 0, 'z60': 60, 'z120': 120, 'z180': 180, 'z240': 240, 'z300': 300}
VAR0 = {
 'p0': {},
 'p1': {'Top Leg.R': (( 1,0,0), 60), 'Top Leg.L': ((1,0,0), -45)},
 'p2': {'Top Arm.R': ((1,0,0), 70), 'Top Arm.L': ((1,0,0), -70)},
 'p3': {'Top Arm.R': ((0,0,1), 70), 'Top Arm.L': ((0,0,1), -70), 'Top Leg.R': ((0,0,1), 30)},
}
def prepare(sc): pass
def apres_frame(sc, p):
    a = bpy.data.objects['S_BPS Character Rig']
    if a.animation_data: a.animation_data.action = None
    for n in ('Bottom Leg.R', 'Bottom Arm.R', 'Leg IK.R'):
        b = a.pose.bones[n]; print('POSE', n, [(c.type, round(c.influence, 2), getattr(c, 'subtarget', '')) for c in b.constraints], flush=True)
    v = p['id'].split('_')[-1]
    global BASE
    try: BASE
    except NameError: BASE = {b.name: b.rotation_quaternion.copy() for b in a.pose.bones}
    for b in a.pose.bones: b.rotation_quaternion = BASE[b.name]
    for n, (ax, d) in POSE.items():
        b = a.pose.bones[n]; b.rotation_quaternion = b.rotation_quaternion @ q(ax, d)
    global M0
    try: M0
    except NameError: M0 = a.matrix_world.copy()
    c = M0.translation.copy(); a.matrix_world = Matrix.Translation(c) @ Matrix.Rotation(math.radians(VAR[v]), 4, 'Z') @ Matrix.Translation(-c) @ M0
    bpy.context.view_layer.update()
