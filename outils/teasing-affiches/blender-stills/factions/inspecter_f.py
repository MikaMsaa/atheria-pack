# lecture seule : personnages d'une scene (position tete, pieds, orientation, skin, objets proches), images demandees
import bpy,sys,json
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]; out=a[0]; fs=[int(x) for x in a[1].split(',')]
sc=bpy.context.scene; R={'f':[sc.frame_start,sc.frame_end],'cams':{},'arm':{},'autres':[]}
arms=[o for o in sc.objects if o.type=='ARMATURE' and not o.hide_render]
for f in fs:
    sc.frame_set(f); c=sc.camera; R['cams'][f]=[[round(x,2) for x in c.matrix_world.translation],[round(x,3) for x in (c.matrix_world.to_3x3()@Vector((0,0,-1)))],c.data.lens]
    for o in arms:
        pb=o.pose.bones; h=pb.get('head') or pb[0]; m=o.matrix_world@h.matrix; n=o.name.split('_BPS')[0]
        d=R['arm'].setdefault(n,{'img':{}}); d['img'][f]=[[round(x,2) for x in m.translation],[[round(x,2) for x in m.col[k].xyz.normalized()] for k in range(3)]]
for n in R['arm']:
    im=set(); ob=[]
    for o in sc.objects:
        if o.name.startswith(n+'_') and o.type=='MESH':
            if not o.hide_render: ob.append(o.name[len(n):][:34])
            for s in o.material_slots:
                if s.material and s.material.use_nodes:
                    for q in s.material.node_tree.nodes:
                        if q.type=='TEX_IMAGE' and q.image: im.add(q.image.filepath.replace('\\','/').split('/')[-1] or q.image.name)
    R['arm'][n].update(images=sorted(im)[:6],objets=ob[:40])
for o in sc.objects:
    if o.type in('MESH','LIGHT','EMPTY') and not o.hide_render and not any(o.name.startswith(n+'_') for n in R['arm']): R['autres'].append([o.name[:44],o.type,[round(x,1) for x in o.matrix_world.translation]])
json.dump(R,open(out,'w',encoding='utf-8'),ensure_ascii=False); print('OK',len(R['arm']),flush=True)
