# ST_PRE (19/12) : Longoni de nuit et rallye de la RN1, porte du district (scene C37, en memoire seulement). p['sujet'] = groupe ; p['autos'] = voitures ; p['lampes'] = lumieres [x,y,z,W,[r,v,b],taille]
import sys,os
_f=r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills/factions'; sys.path.insert(0,_f)
import bpy,math,numpy as np
from mathutils import Vector,Matrix
import persos as ps, scene_groupe as sg
ROOT=r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer'
_t=open(ROOT+'/scripts/v6/p6_zzzzzz_vehicules.py',encoding='utf8').read(); exec(compile(_t[:_t.index('def vh_poser')].replace("nt.nodes['Principled BSDF']","next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')"),'vh','exec'))
NS='../../../outils/teasing-affiches/blender-stills/sujets/modeles/tex/eniy:'
exec(compile(open(_f+'/portrait2.py',encoding='utf8').read(),'portrait2.py','exec'))
_af=apres_frame; _ch=chaines; _fait=[]
def chaines(sc):
    if not _fait: _fait.append(1); _ch(sc)
ICI=r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills/sujets/'
def relire():
    for f in('nuit_lib.py','nuit_groupes.py','nuit_lib3.py','nuit_groupes3.py'): exec(compile(open(ICI+f,encoding='utf8').read(),f,'exec'),globals())
sys.path.insert(0,ICI)
relire()
def apres_frame(sc,p):
    # mode direct : l'entree 'attend' bloque jusqu'a essais/<serie>/suite.json (liste d'entrees, ou [] pour finir), sans recharger la scene
    import time,json,traceback
    if p['id'].startswith('attend'):
        f=os.environ['RJ_PLEIN']+'/suite.json'; print('NU ATTEND',flush=True); t=time.time()
        while not os.path.exists(f):
            time.sleep(1)
            if time.time()-t>2400: print('NU fin attente',flush=True); return
        time.sleep(.5); L=json.load(open(f,encoding='utf8')); os.replace(f,f+'.fait'); PL=sys._getframe(1).f_globals['PL']
        if L: PL.extend(L+[dict(p,id='attend%d'%len(PL))])
        return
    if p.pop('relire',0): relire()
    try: _frame(sc,p)
    except Exception: traceback.print_exc(file=sys.stdout); print('NU ECHEC',p['id'],flush=True)
def _frame(sc,p):
    for o in ETAT.pop('AU',[]): bpy.data.objects.remove(o)
    if p.get('groupe'):
        if ETAT.get('gr')!=p['groupe']:
            if 'R' in ETAT:
                for o in ETAT['O']:
                    try: bpy.data.objects.remove(o)
                    except ReferenceError: pass
                for k in('R','O','G','PTS','nn'): ETAT.pop(k,None)
                sg._M.clear(); bpy.context.view_layer.update()
            ETAT['gr']=p['groupe']; os.environ['G2_GROUPE']=p['groupe']
        _af(sc,p)
    ETAT['AU']=[]
    for a in p.get('autos',[]): ETAT['AU']+=luxe(a,a['ox'],a['oy']) if a.get('luxe') else voiture(**a)
    for i,(x,y,z,w,c,t) in enumerate(p.get('lampes',[])): ETAT['AU'].append(lampe('l%d'%i,'POINT',(x,y,z),w,c,t))
    nuit(sc,p); bpy.context.view_layer.update()
    sc.eevee.shadow_resolution_scale=float(p.get('ombres',.5)); print('NU ombres',sc.eevee.shadow_resolution_scale,flush=True)  # densite 1 : reserve d'ombres depassee, des ombres disparaissent
    if str(p.get('groupe','')).startswith('rallye3'): visages3(sc,sc.camera.location if 0 else p['loc'],type('C',(),dict(data=type('D',(),dict(lens=p['lens']))))(),p['rx'])
