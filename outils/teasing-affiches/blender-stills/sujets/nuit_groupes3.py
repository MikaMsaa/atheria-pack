# groupe rallye3 (27/12) : 12 vraies voitures du rallye et 21 joueurs assis ; charge apres nuit_groupes.py
import importlib, rallye3 as r3; importlib.reload(r3)
PF=__import__('json').load(open(ICI+'rallye3_disp.json',encoding='utf8'))
def sieges(jd):
    S=[q for q in jd['parts'] if 'seat' in q['types'] and 'invisible' not in str(q.get('defaultPart'))]; return sorted(S,key=lambda q:not q.get('isController'))   # tri stable : conducteur d'abord
def siege(jd): return sieges(jd)[0]['pos']
sg.PO['passager']=V(sg.PO['conduit'],main_D=(-4.2,-6.6,9.0),main_G=(4.2,-6.6,9.0),coude_D=(-1,.6,0),coude_G=(1,.6,0),buste=(-3,0,0),tete=(1,0,0))
sg.PO['salue_auto']=V(sg.PO['passager'],main_D=(-6.4,-5.2,27.0),coude_D=(-1,.2,-.4))
sg.PO['penche_G']=V(sg.PO['conduit'],buste=(4,38,0),tete=(0,8,0),repere_mains='buste',main_G=(8.4,-3.2,31.5),coude_G=(1,.1,-.4),main_D=(-4.4,-5.4,12.0),coude_D=(-1,.6,0))
sg.PO['penche_D']=sg.miroir(sg.PO['penche_G'])
def assis(a,pub=()):
    L=[]; j,M=repere(a,0,0,0.); S=sieges(j)
    for i,(don,fig,nom) in enumerate(a['eq']):
        p=S[i]['pos']; e=a['ech']; po='conduit' if i==0 else 'passager'
        if i>=2: g=1 if p[0]>0 else -1; p=[g*.62,.5,p[2]+.1]; po='penche_G' if g>0 else 'penche_D'          # passagers arriere du Range Rover : penches a la fenetre
        w=M@np.array([p[0],p[1]+a['mont'],p[2]-.12,1]); L.append(F(don,fig,po,w[0],w[1],a['cap']+90,(),e,haut=w[2]-5.4*.05625*e))
    return L
sg._m3=sg.monter
def monter3(sc,C,R,z=0.,ox=0.,oy=0.,lac=0.):
    out=sg._m3(sc,C,R,z=z,ox=ox,oy=oy,lac=lac)
    if 'rallye3' in os.environ['G2_GROUPE']:          # bande blanche de la chaussee entre la ligne et le Range Rover (x 2 a 3), recouverte avec le bloc de la route
        dg=bpy.context.evaluated_depsgraph_get(); ok,lo,nn,i_,ob,m_=sc.ray_cast(dg,Vector((1.2,-19.5,z+.4)),Vector((0,0,-1)),distance=1); bl=(ob.name if ok else 'decor_gray_concrete').replace('decor_','').split('.')[0]; print('NU route',bl,flush=True)
        for y in range(-18,-13): sg.boite('route',(2.5,y+.5,z+.004),(1.0,1.0,.012),bl)
        n_=[]          # avant-plan : gravier et dalles claires recouverts ; herbe de la chaussee masquee (elle cachait un pilote)
        for i in range(44):          # pas de .25 m : la grille des blocs n'est pas calee sur les entiers ; jamais sur le damier (GP_)
            for j in range(20):
                x,y=-4+.25*i+.125,-23+.25*j+.125; ok,lo,nn,i_,ob,m_=sc.ray_cast(dg,Vector((x,y,z+.4)),Vector((0,0,-1)),distance=1)
                if ok and ob.name.startswith('decor_') and ob.name.split('.')[0]!='decor_'+bl: n_.append((x,y,ob.name)); sg.boite('route',(x,y,lo.z+.004),(.25,.25,.012),bl,etire=False)
        g_=[o for o in bpy.data.objects if o.name.startswith('decor_short_grass')]
        for o in g_: o.hide_render=True; o.hide_viewport=True
        print('NU avant-plan',len(n_),sorted({q[2] for q in n_}),[q[:2] for q in n_ if 'gravel' in q[2]][:12],'herbe',len(g_),flush=True)
    return out
sg.monter=monter3
PUB={'plein':sg.G['rallye'][1:12]}
AUTOS3={}
for nom,d in PF.items():
    A=r3.voitures(**d['voitures']); AUTOS3[nom]=A
    if d.get('sans'): A=[a for a in A if a['k'] not in d['sans']]
    pub=[dict(f,x=f['x']+(2.2 if f['x']>0 else 1.7)) for f in PUB['plein']] if d.get('public',1) else []
    h=d.get('heros',[.1,-3.9]); g='rallye3_'+nom; sg.G[g]=[F('rallye','coupeur_chef','drapeau',h[0],h[1],h[2] if len(h)>2 else -6)]+pub+sum((assis(a) for a in A),[]); sg.DECOR[g]=[('dam%d_%d'%(i,j),(-4.0+.5*i,-4.75+.5*j,.014),(.5,.5,.028),'white_concrete' if (i+j)%2 else 'black_concrete',0) for i in range(25) for j in range(4)]; _DEG[g]=d.get('deg','-6,10,-27,25')
def visages3(sc,loc,cam=None,rx=3840):
    """part de chaque visage de joueur vue de la camera, vitres ignorees"""
    import bpy; dg=bpy.context.evaluated_depsgraph_get(); O=Vector(loc); res={}; N={'%s.%s'%(d,f):n for n,(d,f) in r3.J.items()}
    for r in [o for o in bpy.data.objects if o.type=='ARMATURE' and o.get('figurant') in N]:
        M=r.matrix_world@r.pose.bones['Head'].matrix; a=M.translation; e=r.scale[0]*.625/(.05625*10); ax=(M.to_3x3()@Vector((0,1,0))).normalized(); c=a+ax*.25*e; lat=ax.cross((O-c).normalized()).normalized(); vu=0; q_={}
        for i in(-.17,-.06,.06,.17):
            for j in(-.17,-.06,.06,.17):
                q=c+(lat*i+ax*j)*e; d=(q-O).normalized(); s=O.copy(); w=None
                for _ in range(12):
                    ok,lo,nn,i_,ob,m_=sc.ray_cast(dg,s,d,distance=(q-s).length+.35*e)
                    if not ok: break
                    if 'translucent' in ob.name: s=lo+d*.002; continue
                    w=ob.get('figurant') or ob.name; break
                if w==r['figurant']: vu+=1
                else: q_[str(w)[:26]]=q_.get(str(w)[:26],0)+1
        px=.45*e/(c-O).length*(cam.data.lens/36*max(rx,sc.render.resolution_y) if cam and cam!='muet' else 0); res[N[r['figurant']]]=(vu,round(px),max(q_,key=q_.get) if q_ else '')
    if cam=='muet': return res
    print('NU VISAGES3 %d/%d a 10/16 ou plus'%(sum(v[0]>=10 for v in res.values()),len(res)),res,flush=True)
ETAT['gr']=None
