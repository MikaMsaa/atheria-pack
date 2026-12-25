import bpy,math
from mathutils import Vector
sc=bpy.context.scene; dg=bpy.context.evaluated_depsgraph_get(); o=Vector((26.9,2.2,1.5)); c=Vector((31.93,4.06,1.95)); f=(c-o).normalized(); r=f.cross(Vector((0,0,1))).normalized(); u=r.cross(f)
W,H=2160,3840
def tir(px,py):
    d=(f+r*((px/330-.5)*2*18/23*9/16)+u*((.5-py/587)*2*18/23)).normalized(); p=o.copy(); L=[]
    for _ in range(12):
        ok,h,n,i,ob,m=sc.ray_cast(dg,p,d)
        if not ok: break
        L.append((ob.name,tuple(round(q,2) for q in h))); p=h+d*.02
    print('RAY',px,py,L,flush=True)
for px in (192,195,198,201): tir(px,262)
for px in (252,257,261): tir(px,262)
for x in (195,258): tir(x,225 if x<200 else 230)
for ob in sc.objects:
    if ob.name.startswith(('lampe','poteau')): 
        b=[ob.matrix_world@Vector(q) for q in ob.bound_box]; print('OBJ',ob.name,ob.hide_render,[round(min(q[i] for q in b),1) for i in range(3)],[round(max(q[i] for q in b),1) for i in range(3)])
