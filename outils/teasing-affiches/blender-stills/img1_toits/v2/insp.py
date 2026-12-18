def prepare(sc): pass
def apres_frame(sc, p):
    a = bpy.data.objects['S_BPS Character Rig']
    print('INSP Srot', tuple(round(x,3) for x in a.rotation_euler), a.rotation_mode, a.parent and a.parent.name, a.animation_data and a.animation_data.action and a.animation_data.action.name, flush=True)
    for b in a.pose.bones:
        n = b.name
        if any(k in n for k in ('Arm', 'Leg', 'Hand', 'IK', 'Feet', 'Torso', 'Pelvis', 'Hip', 'Root', 'Elbow', 'Knee', 'Shoulder', 'Head')) and 'bbone' not in n:
            print('INSP b', n, b.rotation_mode, tuple(round(x,3) for x in (b.rotation_quaternion if b.rotation_mode=='QUATERNION' else b.rotation_euler)), tuple(round(x,3) for x in b.location), [c.type+':'+c.name for c in b.constraints][:4], flush=True)
    print('INSP enfants', [c.name for c in a.children][:30], flush=True)
