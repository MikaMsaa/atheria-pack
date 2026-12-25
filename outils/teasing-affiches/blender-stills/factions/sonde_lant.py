import bpy, numpy as np
from mathutils import Vector
sc=bpy.context.scene; sc.frame_set(90); bpy.context.view_layer.update()
for o in sc.objects:
    if o.type!='MESH' or o.hide_render: continue
    if not any(s in (o.name+' '.join(m.name for m in o.data.materials if m)).lower() for s in('lant','chai','chain')): continue
    if 'chair' in o.name or 'planter' in o.name: continue
    me=o.data; n=len(me.vertices); v=np.empty(n*3,np.float32); me.vertices.foreach_get('co',v); v=v.reshape(-1,3); M=np.array(o.matrix_world); w=v@M[:3,:3].T+M[:3,3]
    k=(w[:,0]>-8)&(w[:,0]<9)&(w[:,1]>-4)&(w[:,1]<32)&(w[:,2]>1)&(w[:,2]<12); print('SND',o.name,n,'zone',int(k.sum()),[m.name for m in me.materials][:3],w.min(0).round(1),w.max(0).round(1))
    if not k.any(): continue
    c={}
    for i in np.nonzero(k)[0]: c.setdefault(tuple(np.floor(w[i]-1e-4*0).astype(int)),[]).append(i)
    for b in sorted(c)[:400]: a=w[c[b]]; print('BLK',o.name,b,len(a),a.min(0).round(3).tolist(),a.max(0).round(3).tolist())
