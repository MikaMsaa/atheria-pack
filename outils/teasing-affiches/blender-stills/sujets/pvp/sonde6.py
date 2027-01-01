# sonde6.py -- <script> <json> <nom> u,v u,v ... : liste ce que la camera voit en ces points (toutes les couches traversees)
import sys,os,bpy
A=sys.argv[sys.argv.index('--')+1:]; S,J,N,PTS=A[0],A[1],A[2],[tuple(map(float,p.split(','))) for p in A[3:]]
sys.argv=['x','--',J,'100','1','essais/sonde',N,'0']; ici=os.path.dirname(os.path.abspath(__file__)); __file__=os.path.join(ici,S)
src=open(S,encoding='utf8').read(); src=src[:src.index('INFO={}; TRA={}')]; exec(compile(src,S,'exec'),globals())
r=RIG[N]; c=CAM[N]; sc.render.resolution_y=1000; sc.render.resolution_x=int(1000*CF[N]['cam']['asp']); mes={o for o in ps.objets(r)}
for o in bpy.data.objects:
    if o.type=='MESH': o.hide_viewport=o.hide_render or o not in mes
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); fr=c.data.view_frame(scene=sc); x0,x1=min(v.x for v in fr),max(v.x for v in fr); y0,y1=min(v.y for v in fr),max(v.y for v in fr)
for u,v in PTS:
    d=(c.matrix_world.to_3x3()@Vector((x0+(x1-x0)*u,y1-(y1-y0)*v,fr[0].z))).normalized(); p=c.location.copy()
    for k in range(5):
        ok,l,n,fi,ob,_=sc.ray_cast(dg,p,d)
        if not ok: break
        me=ob.evaluated_get(dg).data; f=me.polygons[fi]; m=ob.material_slots[f.material_index].material if ob.material_slots else None; b=next((q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'),None) if m else None
        uv=me.uv_layers.active.data[f.loop_indices[0]].uv if me.uv_layers.active else None
        print('SONDE',(u,v),k,ob.name,'face',fi,'n',[round(q,2) for q in n],'dist %.4f'%(l-c.location).length,m and m.name,'uv',uv and [round(q*64,2) for q in uv],'alpha lie' if b and b.inputs['Alpha'].links else 'opaque',flush=True); p=l+d*.0002
