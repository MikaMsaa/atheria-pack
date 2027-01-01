# voitures de luxe + conducteurs existants, sans C37 : blender -b --python autos_test.py -- <sortie.png>
import bpy,sys,os,math,json,time
OUT=sys.argv[-1]; ICI=r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills/sujets/'
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
n=open(ICI+'nuit.py',encoding='utf8').read()
import numpy as np
from mathutils import Vector,Matrix
_f=ICI+'../factions'; sys.path.insert(0,_f); sys.path.insert(0,ICI); sys.path.insert(0,ICI+'../../../../trailer/scripts/v6')
ROOT=r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer'
_t=open(ROOT+'/scripts/v6/p6_zzzzzz_vehicules.py',encoding='utf8').read(); VH_DIR=ROOT+'/assets/mts_atheriavh'
exec(compile(_t[:_t.index('def vh_poser')].replace("nt.nodes['Principled BSDF']","next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')"),'vh','exec'))
ETAT={}; exec(compile(open(ICI+'nuit_lib.py',encoding='utf8').read(),'nuit_lib.py','exec'))
import persos as ps, scene_groupe as sg
degager2=lambda sc:None
exec(compile(open(ICI+'nuit_groupes.py',encoding='utf8').read(),'nuit_groupes.py','exec'))
exec(compile(open(ICI+'nuit_lib3.py',encoding='utf8').read(),'nuit_lib3.py','exec')); exec(compile(open(ICI+'nuit_groupes3.py',encoding='utf8').read(),'nuit_groupes3.py','exec'))
sc=bpy.context.scene; D3=os.environ.get('DISP','h'); os.environ['GRP']='rallye3_'+D3; A=AUTOS3[D3]
L_AUTOS=sum((luxe(a,0,0) for a in A),[])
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
import subprocess
if os.environ.get('SWEEP'):
    RG=[[o for o in bpy.data.objects if o.type=='ARMATURE' and o.get('figurant') in {'%s.%s'%(q[0],q[1]) for q in a['eq']}] for a in A]; pv=[o for o in L_AUTOS if o.type=='EMPTY']; base=[a['dx'] for a in A]; rb=[[o.location.copy() for o in q] for q in RG]; NM={'%s.%s'%(q[0],q[1]):q[2] for a in A for q in a['eq']}
    for p in json.load(open(ICI+'essais/ra3/opti.json')):
        l=Vector(p['loc'])-Vector((.2,-13,0))
        for d in (0,.05,.1,.15,.2,.25,.3,.35,.4):
            for k in range(12):
                pv[k].location.x=p['xs'][k]-base[k]
                for o,b in zip(RG[k],rb[k]): o.location=b+Vector((p['xs'][k]-base[k],0,d))
            bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); r=visages3(sc,l,'muet'); T=[]
            for k in range(12):
                for o in RG[k]:
                    h=o.matrix_world@o.pose.bones['Head'].head; e=o.scale[0]*.625/(.05625*10); perce=0
                    for ix in(-.2,0,.2):
                        for iy in(-.2,0,.2):
                            ok,lo,nn,i_,ob,m_=sc.ray_cast(dg,h+Vector((ix*e,iy*e,3)),Vector((0,0,-1)),distance=3.5); perce+=bool(ok and ob.get('figurant')==o['figurant'])
                    T.append('%s %d%s'%(NM[o['figurant']],r[NM[o['figurant']]][0],'!%d'%perce if perce else ''))
            print('SWEEP',p['id'],d,' | '.join(T),flush=True)
    sys.exit()
if os.environ.get('OPTI'):
    # deplace chaque voiture (et ses occupants) en travers de la route et la camera : visages de joueurs visibles et dans le cadre
    import random; random.seed(4); T0=float(os.environ['OPTI']); pv=[o for o in L_AUTOS if o.type=='EMPTY']; N=len(pv); RG=[[o for o in bpy.data.objects if o.type=='ARMATURE' and o.get('figurant') in {'%s.%s'%(q[0],q[1]) for q in a['eq']}] for a in A]
    cond={a['eq'][0][2] for a in A}
    base=[a['dx'] for a in A]; rb=[[o.location.x for o in q] for q in RG]
    def pose(xs):
        for k in range(N):
            d=xs[k]-base[k]; pv[k].location.x=d
            for o,x in zip(RG[k],rb[k]): o.location.x=x+d
        bpy.context.view_layer.update()
    def note(p,loc):
        O=Vector((.2,-13,0)); l=Vector(loc)-O; R=(Vector(p['cible'])-O-l).to_track_quat('-Z','Y').to_matrix().transposed(); r=visages3(sc,l,'muet'); s=0; m=max(p['rx'],p['ry']); tx,ty=.5*p['rx']/m*36/p['lens'],.5*p['ry']/m*36/p['lens']; n=0
        for a in A:
            for q in a['eq']:
                o=next(o for o in bpy.data.objects if o.type=='ARMATURE' and o.get('figurant')=='%s.%s'%(q[0],q[1])); c=R@(o.matrix_world@o.pose.bones['Head'].head-l); ok=abs(c.x/-c.z)<tx*.95 and abs(c.y/-c.z)<ty*.8; v=r[q[2]][0] if ok else 0; n+=v>=8; s+=(min(v,11)/11)**.6*(1.4 if q[2] in cond else 1)
        return s,n
    def valide(xs):
        for k in range(12):
            s=1 if k%2==0 else -1; a=xs[k]*s; r=k//2
            if not 1.2<=a<=(3.0 if r==0 else 2.75): return False
            if r and abs(xs[k]-xs[k-2])>.75: return False
        return True
    bas=[]
    for p in json.load(open(ICI+os.environ.get('CADRES','essais/ra3/cadres.json'))):
        xs=list(base); loc=list(p['loc']); pose(xs); b=note(p,loc); t=time.time(); deb=b; n=0
        while time.time()-t<T0:
            n+=1; x2=list(xs); l2=list(loc)
            if random.random()<.3: l2[0]=min(max(loc[0]+random.gauss(0,.35),p['bx'][0]),p['bx'][1]); l2[2]=min(max(loc[2]+random.gauss(0,.3),p['bz'][0]),p['bz'][1])
            else:
                for k in random.sample(range(12),random.choice((1,1,2,3))): x2[k]+=random.gauss(0,.4)
            if not valide(x2): continue
            pose(x2); q=note(p,l2)
            if q[0]>=b[0]-max(0,.25*(1-(time.time()-t)/T0*1.5))*random.random(): xs,loc,b=x2,l2,q
        pose(xs); b=note(p,loc); print('NU OPTI',p['id'],deb,'->',b,n,'essais',flush=True); bas.append(dict(p,loc=[round(v,2) for v in loc],xs=[round(v,2) for v in xs]))
        c.location=Vector(loc)-Vector((.2,-13,0)); c.rotation_euler=(Vector(p['cible'])-Vector((.2,-13,0))-c.location).to_track_quat('-Z','Y').to_euler(); c.data.lens=p['lens']; sc.render.resolution_x,sc.render.resolution_y=p['rx'],p['ry']; visages3(sc,c.location,c,p['rx']); sc.render.filepath=OUT.replace('.png','_%s.png'%p['id']); bpy.ops.render.render(write_still=True)
    json.dump(bas,open(ICI+'essais/ra3/opti.json','w'),indent=0); sys.exit()
for p in json.load(open(ICI+os.environ.get('CADRES','essais/ra3/cadres.json'))):
    O=Vector((.2,-13,0)); c.location=Vector(p['loc'])-O; c.rotation_euler=(Vector(p['cible'])-O-c.location).to_track_quat('-Z','Y').to_euler(); c.data.lens=p['lens']; sc.render.resolution_x,sc.render.resolution_y=p['rx'],p['ry']; bpy.context.view_layer.update(); visages3(sc,c.location,c,p['rx']); sc.render.filepath=OUT.replace('.png','_%s.png'%p['id']); bpy.ops.render.render(write_still=True)
