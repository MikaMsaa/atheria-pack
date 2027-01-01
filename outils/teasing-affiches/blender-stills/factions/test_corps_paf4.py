# blender -b --factory-startup --python test_corps_paf4.py : corps qui se traversent, sans decor (quelques secondes par groupe)
import bpy,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from mathutils.bvhtree import BVHTree
import persos as ps, scene_groupe as sg
sc=bpy.context.scene; INV={v:k for k,v in sg.JO.items()}; R={}
for g in('paf_j','paf_j_v'):
    C=sg.config(g); C['decor']=[]
    for f in C['figs']:
        if f['fig'] not in R.get(f['don'],{}):
            R.setdefault(f['don'],{}).update(ps.charger(sc,f['don'],[q['fig'] for q in C['figs'] if q['don']==f['don']]))
    out=sg.monter(sc,C,R); dg=bpy.context.evaluated_depsgraph_get(); B={}
    for f in C['figs']:
        r=out[f['don']+'.'+f['fig']]; V,F=[],[]
        for o in ps.objets(r):
            if o.type!='MESH' or o.hide_render: continue
            e=o.evaluated_get(dg); me=e.to_mesh(); k=len(V); V+=[e.matrix_world@v.co for v in me.vertices]; F+=[tuple(k+i for i in q.vertices) for q in me.polygons]; e.to_mesh_clear()
        B[INV.get((f['don'],f['fig']),f['fig'])]=BVHTree.FromPolygons(V,F)
    N=list(B); print('TEST',g,[(a,b,len(B[a].overlap(B[b]))) for i,a in enumerate(N) for b in N[i+1:] if B[a].overlap(B[b])],flush=True)
