# ST_PRE (19/12) : stand d'Eniy (conteneur vert Create Deco, comptoir, marchandises du pack, clients) dans le decor C37. Enveloppe de factions/portrait2.py, rien n'y est modifie.
import sys,os
_f=r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills/factions'; sys.path.insert(0,_f)
import bpy,math
from mathutils import Vector,Matrix
import persos as ps, scene_groupe as sg
NS='../../../outils/teasing-affiches/blender-stills/sujets/modeles/tex/eniy:'; TE=r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills/sujets/modeles/tex/eniy/'
MUR,PORTE,CAL,BOIS=NS+'mur',NS+'portes','calcite','spruce_planks'; DIO='diorite'; F=sg.F; E='eniy'
def item(n,c,t=.4,lac=0,pen=0):
    """Objet du pack en volume, comme un objet tenu ou pose dans le jeu : un cube par pixel ; c = milieu du bas."""
    im=bpy.data.images.load(TE+n+'.png',check_existing=True); px=list(im.pixels); V=[];Fa=[];U=[]; p=t/16; bas=min(j for j in range(16) for i in range(16) if px[(j*16+i)*4+3]>.5)
    for j in range(16):
        for i in range(16):
            if px[(j*16+i)*4+3]<.5: continue
            x,z,b=(i-8)*p,(j-bas)*p,len(V); V+=[(x+a*p,y*p-p/2,z+h*p) for h in(0,1) for a,y in((0,0),(1,0),(1,1),(0,1))]
            for q in((0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7),(3,2,1,0)): Fa.append([b+k for k in q]); U.append(((i+.5)/16,(j+.5)/16))
    me=bpy.data.meshes.new('GP_'+n); me.from_pydata(V,[],Fa); uv=me.uv_layers.new(); me.materials.append(sg.mat(NS+n))
    for po,u in zip(me.polygons,U):
        for li in po.loop_indices: uv.data[li].uv=u
    o=bpy.data.objects.new('GP_'+n,me); bpy.context.scene.collection.objects.link(o); o.location=c; o.rotation_euler=(math.radians(pen),0,math.radians(lac)); return o
def lanterne(c,w=25,t=.7):
    x,y,z=c; b=sg.boite('lant',(x,y,z),(.375,.375,.4375),(NS+'lant_c',NS+'lant_h',NS+'lant_h')); sg.boite('lantt',(x,y,z+.28),(.25,.25,.125),(NS+'lant_t',NS+'lant_h',NS+'lant_h')); sg.boite('lantf',(x,y,z+.28+.06+t/2),(.05,.05,t),'#26282c')
    for m in b.data.materials:
        s=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); t=next(n for n in m.node_tree.nodes if n.type=='TEX_IMAGE'); m.node_tree.links.new(t.outputs[0],s.inputs['Emission Color']); s.inputs['Emission Strength'].default_value=1.6
    l=bpy.data.lights.new('GP_lant','POINT'); l.energy=w; l.color=(1,.66,.36); l.shadow_soft_size=.15; o=bpy.data.objects.new('GP_lant_l',l); bpy.context.scene.collection.objects.link(o); o.location=(x,y,z-.35)
def vitrine(x,y,z,l,p,h):
    for a,b in((-1,-1),(1,-1),(-1,1),(1,1)): sg.boite('vm',(x+a*(l/2-.02),y+b*(p/2-.02),z+h/2),(.04,.04,h),'#3a3d42')
    for b in(-1,1): sg.boite('vh',(x,y+b*(p/2-.02),z+h),(l,.04,.04),'#3a3d42')
    for a in(-1,1): sg.boite('vc',(x+a*(l/2-.02),y,z+h),(.04,p,.04),'#3a3d42')
# A : Eniy devant son comptoir, portes du conteneur a droite, clients derriere a gauche le long du comptoir
A=[F(E,'coupeur_chef','marchande',-.35,-.55,0),
   F(E,'coupeur3','examine',-1.0,2.5,62),F(E,'coupeur0','hanches',-1.75,3.3,40),F(E,'coupeur1','montre',-.75,4.7,20),F(E,'coupeur2','bras_croises',-2.5,5.2,30)]
Av=[dict(f) for f in A]; Av[0].update(x=-.25); Av[1].update(x=-.95,y=2.4); Av[2].update(x=-1.35,y=4.0); Av[3].update(x=.25,y=5.2)
C1=[('bout',(1.95,1.06,1.5),(3,.12,3),(MUR,MUR,MUR,PORTE),0),('toit1',(1.95,2.5,3.03),(3,3,.1),(MUR,MUR,MUR),0),('toit2',(1.95,5.5,3.03),(3,3,.1),(MUR,MUR,MUR),0),('fond1',(3.4,2.5,1.5),(.1,3,3),MUR,0),('fond2',(3.4,5.5,1.5),(.1,3,3),MUR,0),('bout2',(1.95,7,1.5),(3,.1,3),MUR,0)]
C1+=[('cpt%d'%i,(.95+i,.1,.5),(1,.8,1),DIO,0) for i in range(3)]+[('cpl%d'%i,(.72,1.7+i,.5),(.5,1,1),DIO,0) for i in range(5)]
def suiteA(W,z,out):
    lanterne(W(.95,.55,2.35),30,.22); sg.boite('potence',W(.95,.78,2.91),(.08,.56,.08),'#26282c')
    vitrine(*W(1.0,.1,1.0),.95,.6,.5)
    for i,n in enumerate(('puff_1','puff_5','puff_7')): item(n,W(.72+.28*i,0,1.0),.4,(6,-8,4)[i])
    item('bidon_essence',W(1.85,.1,1.0),.6,-14); item('caisse_medocs',W(2.4,0,1.0),.5,10); item('chocolat_dubai',W(1.0,.1,1.52),.42,-6)
    for i,n in enumerate(('trousse_soins','colis','bidon_essence','ration_luxe')): item(n,W(.72,1.9+i*1.05,1.0),.5,70)
    r=out['eniy.coupeur_chef']; m,_=ps.main(r,'D'); item('puff_eniy',(m.x-.04,m.y-.1,m.z-.1),.38,165,-6)
# B : depuis l'interieur du conteneur, Eniy de face, comptoir et clients derriere lui, marche au fond
B=[F(E,'coupeur_chef','presente',0,0,0),F(E,'coupeur3','hanches',-1.15,2.15,14),F(E,'coupeur0','marchande',1.1,2.1,-14),F(E,'coupeur1','montre',2.0,3.3,-20),F(E,'coupeur2','bras_croises',-2.1,3.4,20)]
Bv=[dict(f) for f in B]; Bv[1].update(x=-.72,y=2.2); Bv[2].update(x=.75,y=2.15); Bv[3].update(x=1.0,y=3.9); Bv[4].update(x=-.95,y=3.9)
C2=[('sol%d'%i,(x,-1.2,.0),(3,5.2,.06),BOIS,0,False) for i,x in enumerate((-1.5,1.5))]+[('plaf%d'%i,(x,-.6,3.04),(3,3.6,.08),MUR,0) for i,x in enumerate((-1.5,1.5))]+[('cote%d%d'%(i,j),(x,-.2-3*j,1.5),(.1,3,3),MUR,0) for i,x in enumerate((-2.5,2.5)) for j in range(2)]
C2+=[('cp%d'%i,(-2+i,1.0,.5),(1,.6,1),DIO,0) for i in range(5)]+[('lint%d'%i,(x,1.25,2.86),(2.5,.1,.28),'stripped_spruce_log',0,False) for i,x in enumerate((-1.25,1.25))]
C2+=[('et%d%d'%(i,h),(x,.0,.75+.62*h),(.45,1.5,.06),BOIS,0,False) for i,x in enumerate((-2.2,2.2)) for h in range(3)]+[('ton0',(-2.0,-1.1,.5),(.95,.95,.95),sg.TONNEAU,4),('cs0',(2.0,-1.15,.5),(.95,.95,.95),sg.CAISSE,-5)]
def suiteB(W,z,out):
    lanterne(W(-.95,.55,2.25),40); lanterne(W(.95,.55,2.25),40)
    L=['puff_1','caisse_medocs','bidon_essence','chocolat_dubai','puff_5','trousse_soins','colis','puff_7','ration_luxe']
    for s,lac in((-1,58),(1,-58)):
        for h in range(3):
            for k in range(3): item(L[(h*3+k+(s>0)*4)%9],W(s*2.15,-.5+.5*k,.79+.62*h),.44,lac)
    vitrine(*W(1.55,1.0,1.0),.8,.5,.45); item('puff_eniy',W(1.4,1.0,1.0),.4,-8); item('puff_1',W(1.68,1.0,1.0),.4,6)
    item('bidon_essence',W(-1.6,.95,1.0),.6,12); item('chocolat_dubai',W(-1.05,.95,1.0),.42,-10); item('colis',W(-2.0,-1.1,1.0),.6,14); item('caisse_medocs',W(2.0,-1.1,1.0),.6,-12)
sg.G.update(eniyA=A,eniyA_v=Av,eniyB=B,eniyB_v=Bv); sg.DECOR.update(eniyA=C1,eniyA_v=C1,eniyB=C2,eniyB_v=C2)
_m=sg.monter
def monter(sc,C,R,z=0.,ox=0.,oy=0.,lac=0.):
    out=_m(sc,C,R,z=z,ox=ox,oy=oy,lac=lac); g=os.environ['G2_GROUPE']; W=lambda x,y,h=0.:(ox+x,oy+y,z+h); (suiteA if 'A' in g else suiteB)(W,z,out); bpy.context.view_layer.update(); return out
sg.monter=monter
exec(compile(open(_f+'/portrait2.py',encoding='utf8').read(),'portrait2.py','exec'))
