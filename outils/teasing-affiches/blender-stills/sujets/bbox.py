# voitures de luxe + conducteurs existants, sans C37 : blender -b --python autos_test.py -- <sortie.png>
import bpy,sys,os,math,json,time
ICI=r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills/sujets/'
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
for f in sys.argv[sys.argv.index('--')+1:]:
    print('BB',f)
    for a in json.load(open(f)):
        av=set(bpy.data.objects); luxe(a,0,0); bpy.context.view_layer.update(); P=np.array([o.matrix_world@v.co for o in set(bpy.data.objects)-av if o.type=='MESH' for v in o.data.vertices]); print('BB',a['mod'],a['coul'],P.min(0).round(2)[:2],P.max(0).round(2)[:2])
