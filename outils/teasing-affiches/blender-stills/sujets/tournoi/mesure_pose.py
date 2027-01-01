import bpy,sys,os,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from tlib import *
a,p=at.importer(bpy.context.scene.collection,'ak47'); bpy.context.view_layer.update()
for o in [o for o in a.children_recursive if o.type=='MESH']:
    me=o.data; par=list(range(len(me.vertices)))
    # cubes = 8 sommets ou iles : regroupe par faces
    def f(i):
        while par[i]!=i: i=par[i]
        return i
    for q in me.polygons:
        for v in q.vertices[1:]: par[f(v)]=f(q.vertices[0])
    print('MESH',o.name,len(me.vertices),len(me.polygons)); V=[o.matrix_world@v.co for v in me.vertices]
    F=[(o.matrix_world@q.center,(o.matrix_world.to_3x3()@q.normal).normalized(),q.area) for q in me.polygons]
    X=[v.x for v in V]; x0,x1=min(X),max(X)
    for s in(1,-1):
        print('FLANC',s)
        for k in range(16):
            a0,a1=x0+(x1-x0)*k/16,x0+(x1-x0)*(k+1)/16; B=[]
            for q in me.polygons:
                L=[V[i] for i in q.vertices]
                if min(v.x for v in L)<=a1 and max(v.x for v in L)>=a0: B+=L
            print('  x %.2f..%.2f'%(a0,a1),'saillie %.4f'%max(s*v.y for v in B),'z %.3f..%.3f'%(min(v.z for v in B),max(v.z for v in B)))
    # faces les plus saillantes
    for s in(1,-1): print('SAIL',s,[(round(max(s*V[i].y for i in q.vertices),4),[round(c,3) for c in o.matrix_world@q.center]) for q in sorted(me.polygons,key=lambda q:-max(s*V[i].y for i in q.vertices))[:14]])
