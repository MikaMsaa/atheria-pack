# voitures de luxe + conducteurs existants, sans C37 : blender -b --python autos_test.py -- <sortie.png>
import bpy,sys,os,math,json,time
OUT=sys.argv[-1]; ICI=r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills/sujets/'
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
n=open(ICI+'nuit.py',encoding='utf8').read()
import numpy as np
from mathutils import Vector,Matrix
_f=ICI+'../factions'; sys.path.insert(0,_f); sys.path.insert(0,ICI+'../../../../trailer/scripts/v6')
ROOT=r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer'
_t=open(ROOT+'/scripts/v6/p6_zzzzzz_vehicules.py',encoding='utf8').read(); VH_DIR=ROOT+'/assets/mts_atheriavh'
exec(compile(_t[:_t.index('def vh_poser')].replace("nt.nodes['Principled BSDF']","next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')"),'vh','exec'))
ETAT={}; exec(compile(open(ICI+'nuit_lib.py',encoding='utf8').read(),'nuit_lib.py','exec'))
import persos as ps, scene_groupe as sg
degager2=lambda sc:None
exec(compile(open(ICI+'nuit_groupes.py',encoding='utf8').read(),'nuit_groupes.py','exec'))
sc=bpy.context.scene; A=json.load(open(ICI+''+os.environ.get('AUTOS','rallye_autos.json')+''))
for a in A: luxe(a,0,0)
figs=[f for f in sg.G[os.environ.get('GRP','rallye')] ]; LL={}
for f in figs: LL.setdefault(f['don'],[]).append(f['fig'])
RR={d:ps.charger(sc,d,q) for d,q in LL.items()}; os.environ['G2_GROUPE']=os.environ.get('GRP','rallye') if figs else 'vide'; sg.monter(sc,dict(figs=figs,decor=sg.DECOR['rallye']),RR,z=.03)
m=bpy.data.materials.new('sol'); m.use_nodes=True; next(q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED').inputs['Base Color'].default_value=(.05,.05,.06,1)
me=bpy.data.meshes.new('sol'); me.from_pydata([(-30,-30,.03),(30,-30,.03),(30,40,.03),(-30,40,.03)],[],[(0,1,2,3)]); me.materials.append(m); sc.collection.objects.link(bpy.data.objects.new('sol',me))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes[0].inputs[0].default_value=(.05,.08,.16,1)
lampe('a','AREA',(-5.5,-8,4.6),650,(.72,.84,1),3,(0,0,1)); lampe('b','AREA',(4.5,-8,3.6),700,(1,.74,.46),2,(0,0,1)); lampe('c','AREA',(0,10.5,6.8),900,(1,.6,.3),2,(0,0,1))
c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera=c; sc.render.resolution_x,sc.render.resolution_y=1280,720
for e in('BLENDER_EEVEE','BLENDER_EEVEE_NEXT'):
    try: sc.render.engine=e; break
    except TypeError: pass
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
for a,f in zip(A,[f for f in figs if f['pose']=='conduit']):
    T=[(o.evaluated_get(dg).matrix_world@Vector(b)).z for o in ps.objets(RR[f['don']][f['fig']]) if o.type=='MESH' and not o.hide_render for b in o.evaluated_get(dg).bound_box]
    q=Vector((f['x'],f['y'],6)); z=None
    for o in sc.objects:
        if o.name.startswith('LX_'+a['mod']) and o.type=='MESH':
            h=o.ray_cast(q,Vector((0,0,-1)))
            if h[0]: z=max(z or 0,h[1].z)
    print('NU tete',a['mod'],'haut tete %.2f toit %s'%(max(T),z),flush=True)
import subprocess
for p in json.load(open(ICI+'essais/cadres.json')):
    O=Vector((2.4,-13,0)); c.location=Vector(p['loc'])-O; c.rotation_euler=(Vector(p['cible'])-O-c.location).to_track_quat('-Z','Y').to_euler(); c.data.lens=p['lens']; sc.render.resolution_x,sc.render.resolution_y=p['rx'],p['ry']; sc.render.filepath=OUT.replace('.png','_%s.png'%p['id']); bpy.ops.render.render(write_still=True)
