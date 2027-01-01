# scene legere du marche v2 : corps qui se traversent, visages, vues ; blender -b --factory-startup --python test_marche.py -- <dossier>
import bpy,sys,os,json,math
ICI=r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills/sujets/'; OUT=sys.argv[-1]; os.environ['G2_GROUPE']='eniyA2'
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
bpy.context.preferences.view.use_translate_new_dataname=False; sc=bpy.context.scene
from mathutils import Vector,Matrix
ETAT={}; exec(compile(open(ICI+"eniy_amis2.py",encoding="utf8").read(),"eniy_amis2.py","exec"))
from mathutils.bvhtree import BVHTree
import numpy as np
for e in('BLENDER_EEVEE','BLENDER_EEVEE_NEXT'):
    try: sc.render.engine=e; break
    except TypeError: pass
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes[0].inputs[0].default_value=(.45,.5,.6,1); sc.view_settings.view_transform='Standard'
su=bpy.data.lights.new('s','SUN'); su.energy=2.5; so=bpy.data.objects.new('s',su); sc.collection.objects.link(so); so.rotation_euler=(.7,.3,.4)
bpy.ops.mesh.primitive_plane_add(size=60); sol=bpy.context.object; sc.eevee.taa_render_samples=8
base={o for o in bpy.data.objects}
for nom in os.environ.get('GR','eniyA2,eniyA_v2,eniyB2,eniyB_v2').split(','):
    for o in set(bpy.data.objects)-base: bpy.data.objects.remove(o)
    sg._M.clear(); os.environ['G2_GROUPE']=nom; C=sg.config(nom); LL={}
    for f in C['figs']: LL.setdefault(f['don'],[]).append(f['fig'])
    R={d:ps.charger(sc,d,q) for d,q in LL.items()}; out=sg.monter(sc,C,R); bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); B={}
    def arbre(L):
        V,Fa=[],[]
        for o in L:
            if o.type!='MESH' or o.hide_render: continue
            e=o.evaluated_get(dg); me=e.to_mesh(); k=len(V); V+=[e.matrix_world@v.co for v in me.vertices]; Fa+=[tuple(k+i for i in q.vertices) for q in me.polygons]; e.to_mesh_clear()
        return BVHTree.FromPolygons(V,Fa)
    for n,r in out.items(): B[NOMS.get(n,n)]=arbre(ps.objets(r))
    N=list(B); K=[(a,b,len(B[a].overlap(B[b]))) for i,a in enumerate(N) for b in N[i+1:]]; print('TEST corps',nom,[k for k in K if k[2]],flush=True)
    D=[o for o in bpy.data.objects if o.name.startswith('GP_') and o.type=='MESH' and not o.name.startswith(('GP_sacm','GP_ansem','GP_estrade'))]; tenus=set()
    X=[]
    for o in D:
        t=arbre([o])
        for a in N:
            k=len(B[a].overlap(t))
            if k: X.append((a,o.name[3:],k))
    print('TEST decor',nom,X,flush=True)
    d=D2[nom[:-1]]; p=dict(loc=d['loc'],cible=d['cib'],lens=d['lens'],rx=1280 if '_v' not in nom else 720,ry=720 if '_v' not in nom else 1280); sc.camera=camera_de(sc,p); visagesM(sc,p['loc'],sc.camera); sc.render.filepath=f'{OUT}/{nom}.png'; bpy.ops.render.render(write_still=True)
