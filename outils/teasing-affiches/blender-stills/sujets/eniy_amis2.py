# ST_PRE (27/12) : marche v2, Eniy + histoire + les 21 joueurs ; enveloppe de eniy_amis.py (jamais modifie), places = marche2_disp.json (place_marche.py)
import os,json,math
_s=r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills/sujets/'
exec(compile(open(_s+'eniy_amis.py',encoding='utf8').read(),'eniy_amis.py','exec'))
_lant=lanterne
def lanterne(c,w=25,t=.7): _lant((c[0],c[1],c[2]+.2),w,.22) if t==.7 else _lant(c,w,t)          # interieur : lanternes remontees sous la poutre, elles cachaient des visages
G0=dict(sg.G)
def relire(): exec(compile(open(_s+'marche2_groupes.py',encoding='utf8').read(),'marche2_groupes.py','exec'),globals())
relire()
_m2=sg.monter
def sac_main(r,ech=1.):
    m,_=ps.main(r,'D'); a=r.rotation_euler.z; sg.boite('sacm',(m.x,m.y,m.z-.27),(.34,.2,.4),sg.SAC,rot=(0,0,math.degrees(a)),etire=True); sg.boite('ansem',(m.x,m.y,m.z-.04),(.05,.05,.08),'#6b5636',rot=(0,0,math.degrees(a)))
def monter(sc,C,R,z=0.,ox=0.,oy=0.,lac=0.):
    out=_m2(sc,C,R,z=z,ox=ox,oy=oy,lac=lac)
    for f in C['figs']:
        ob=f.get('ob2') or ''; r=out[f['don']+'.'+f['fig']]
        if ob=='sac_main': sac_main(r)
        elif ob.startswith('item:'):
            m,_=ps.main(r,'D'); a=r.rotation_euler.z; item(ob[5:],(m.x+math.sin(a)*.1,m.y-math.cos(a)*.1,m.z-.08),.36,math.degrees(a)+8)
    bpy.context.view_layer.update(); return out
sg.monter=monter
def visagesM(sc,loc,cam=None):
    """part de chaque visage vue de la camera (raytracing) + position dans l'image"""
    from bpy_extras.object_utils import world_to_camera_view as w2c
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); O=Vector(loc); res={}
    for r in [o for o in bpy.data.objects if o.type=='ARMATURE' and o.get('figurant') in NOMS and o.users_collection]:
        M=r.matrix_world@r.pose.bones['Head'].matrix; a=M.translation; e=r.scale[0]*.625/(.05625*10); ax=(M.to_3x3()@Vector((0,1,0))).normalized(); c=a+ax*.25*e; lat=ax.cross((O-c).normalized()).normalized(); vu=0; q_={}
        for i in(-.17,-.06,.06,.17):
            for j in(-.17,-.06,.06,.17):
                q=c+(lat*i+ax*j)*e; d=(q-O).normalized(); ok,lo,nn,i_,ob,m_=sc.ray_cast(dg,O,d,distance=(q-O).length+.35*e); w=(ob.get('figurant') or ob.name) if ok else None
                if w==r['figurant']: vu+=1
                else: k=NOMS.get(w,str(w))[:22]; q_[k]=q_.get(k,0)+1
        s=w2c(sc,cam,c); res[NOMS[r['figurant']]]=(vu,round(s.x,2),round(s.y,2),max(q_,key=q_.get) if q_ else '')
    b=[n for n,v in res.items() if v[0]<10 or not(.02<v[1]<.98 and .02<v[2]<.98)]
    print('NU VISAGES %d/%d'%(len(res)-len(b),len(res)),'faibles',{n:res[n] for n in b},flush=True); return res
_af2=apres_frame
def camera_de(sc,p):
    c=bpy.data.objects.get('NU_cam') or bpy.data.objects.new('NU_cam',bpy.data.cameras.new('NU_cam')); c.location=Vector(p['loc']); c.rotation_euler=(Vector(p['cible'])-c.location).to_track_quat('-Z','Y').to_euler(); c.data.lens=p['lens']; sc.render.resolution_x,sc.render.resolution_y=p['rx'],p['ry']
    if c.name not in sc.collection.objects: sc.collection.objects.link(c)
    bpy.context.view_layer.update(); return c
def apres_frame(sc,p):
    import time,sys,traceback
    if p['id'].startswith('attend'):          # attend essais/<serie>/suite.json (liste d'entrees, [] pour finir) sans recharger la scene
        f=os.environ['RJ_PLEIN']+'/suite.json'; print('NU ATTEND',flush=True); t=time.time()
        while not os.path.exists(f):
            time.sleep(1)
            if time.time()-t>2400: print('NU fin attente',flush=True); return
        time.sleep(.5); L=json.load(open(f,encoding='utf8')); os.replace(f,f+'.fait'); PL=sys._getframe(1).f_globals['PL']
        if L: PL.extend(L+[dict(p,id='attend%d'%len(PL))])
        return
    if p.pop('relire',0): relire(); ETAT['gr']='?' if 'R' in ETAT else None
    try: _af2(sc,p); visagesM(sc,p['loc'],camera_de(sc,p))
    except Exception: traceback.print_exc(file=sys.stdout); print('NU ECHEC',p['id'],flush=True)
