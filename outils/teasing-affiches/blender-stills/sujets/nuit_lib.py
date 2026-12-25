# relu a chaque nouvelle serie (voir nuit.py)
VD=VH_DIR+'/jar/assets/atheriavh/'; WD=VH_DIR+'/off/assets/mtsofficialpack/'
def emis(nom,png,coul,f):
    m=_vh_mat(nom,png)
    if not m.get('ok'): b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); b.inputs['Emission Color'].default_value=(*coul,1); b.inputs['Emission Strength'].default_value=f; m['ok']=1
    return m
def lampe(nom,typ,loc,w,col,ta=.2,vers=None,ang=None):
    l=bpy.data.lights.new('NU_'+nom,typ); l.energy=w; l.color=col
    if typ=='AREA': l.size=ta
    else: l.shadow_soft_size=ta
    if ang: l.spot_size=math.radians(ang); l.spot_blend=.6
    o=bpy.data.objects.new('NU_'+nom,l); bpy.context.scene.collection.objects.link(o); o.location=loc
    if vers is not None: o.rotation_euler=(Vector(vers)-o.location).to_track_quat('-Z','Y').to_euler()
    return o
def voiture(mod,coul,x,y,cap,z=.03,phares=300,braque=0):
    import json
    sc=bpy.context.scene; piv=bpy.data.objects.new('NU_auto_'+coul,None); sc.collection.objects.link(piv); col=sc.collection; c,s=math.cos(math.radians(cap)),math.sin(math.radians(cap))
    png=VD+f'textures/vehicles/{mod}_{coul}.png'; V,T,P=_vh_obj(VD+f'objmodels/vehicles/{mod}.obj'); jd=json.load(open(VD+f'jsondefs/vehicles/{mod}.json')); Vw,Tw,Pw=_vh_obj(WD+'objmodels/parts/wheelmedium.obj'); r=max(abs(v[1]) for v in Vw)
    M=np.eye(4); M[:3,0]=(-s,c,0); M[:3,1]=(0,0,1); M[:3,2]=(c,s,0); M[:3,3]=(x,y,z+r); L=[]
    mt=_vh_mat('NU_'+mod+coul,png); b=next(n for n in mt.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value=.45
    for nm,fs in P.items():
        m=mt
        if phares and 'headlight' in nm: m=emis('NU_ph'+mod+coul,png,(1,.86,.62),9)
        if phares and 'brakelight' in nm: m=emis('NU_fr'+mod+coul,png,(1,.03,.02),3)
        if fs: L.append(_vh_maillage('NU_%s_%s'%(mod,nm.strip('&')),V,T,fs,M,m,col,piv))
    wm=_vh_mat('NU_roue',WD+'textures/parts/wheelmedium.png'); fw=[f for nm,fs in Pw.items() if not nm.startswith('#') for f in fs]
    for p in jd['parts']:
        if 'ground_wheel' not in p.get('types',[]): continue
        Mw=np.eye(4); Mw[:3,3]=p['pos']; a=math.radians(braque if p['pos'][2]>0 else 0); R=np.eye(4); R[0,0]=R[2,2]=math.cos(a); R[0,2]=math.sin(a); R[2,0]=-math.sin(a); Mw=Mw@R
        if p.get('isMirrored') or abs(p.get('rot',[0,0,0])[1]-180)<1: Mw=Mw@np.diag([-1,1,-1,1])
        L.append(_vh_maillage('NU_roue',Vw,Tw,fw,M@Mw,wm,col,piv))
    if phares:
        for q in jd['rendering']['lightObjects'][0]['blendableComponents']:
            a=Vector((M@np.array([*q['pos'],1]))[:3]); d=Vector((c,s,-.06)); L.append(lampe('phare','SPOT',a+d*.12,phares,(1,.88,.68),.08,a+d*5,62))
    zs=[(o.matrix_world@v.co).z for o in L if o.type=='MESH' for v in o.data.vertices]; print('NU auto',mod,coul,'bas %.3f haut %.2f'%(min(zs),max(zs)),flush=True)
    return L+[piv]
def nuit(sc,p):
    n=p.get('nuit',{}); 
    if 'S0' not in ETAT:
        ETAT['S0']={}
        for o in sc.objects:
            if o.type=='LIGHT' and not o.hide_render:
                if o.data.type=='SUN' or o.data.energy>2000: print('NU lumiere',o.name,o.data.type,round(o.data.energy,2),tuple(round(v,2) for v in o.data.color),flush=True)
                if o.data.type=='SUN': ETAT['S0'][o.name]=(o.data.energy,tuple(o.data.color))
        # monde : sortie Background x facteur, teinte bleu nuit
        nt=sc.world.node_tree; out=next(q for q in nt.nodes if q.type=='OUTPUT_WORLD' and q.is_active_output); so=out.inputs['Surface'].links[0].from_socket
        mx=nt.nodes.new('ShaderNodeMixShader'); bg=nt.nodes.new('ShaderNodeBackground'); nt.links.new(so,mx.inputs[1]); nt.links.new(bg.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],out.inputs['Surface']); ETAT['ciel']=(mx,bg)
    mx,bg=ETAT['ciel']; mx.inputs[0].default_value=n.get('mix',.985); bg.inputs[0].default_value=(*n.get('ciel',[.016,.034,.095]),1); bg.inputs[1].default_value=n.get('amb',1)
    for k,(e,c) in ETAT['S0'].items(): d=sc.objects[k].data; d.energy=e*n.get('lune',.11); d.color=n.get('clune',[.5,.66,1])
    # brouillard du compositeur : couleur de nuit
    for q in (sc.compositing_node_group.nodes if sc.compositing_node_group else []):
        for i_ in q.inputs:
            if q.type in('MIX','MIX_RGB') and i_.type=='RGBA' and not i_.is_linked and i_.enabled: i_.default_value=(*n.get('brume',[.012,.02,.045]),1)
        if q.type=='RGB': q.outputs[0].default_value=(*n.get('brume',[.012,.02,.045]),1)
    # lanternes du decor : une vraie lumiere chaude par lanterne, comme dans le jeu
    if 'LC' not in ETAT:
        C={}
        for o in sc.objects:
            if o.type!='MESH' or o.hide_render or not o.name.startswith('decor_') or 'lantern' not in o.name or 'soul' in o.name: continue
            k=len(o.data.vertices); v=np.empty(k*3,np.float32); o.data.vertices.foreach_get('co',v); M=np.array(o.matrix_world); w=v.reshape(-1,3)@M[:3,:3].T+M[:3,3]
            for a in w: C.setdefault((math.floor(a[0]),math.floor(a[1]),math.floor(a[2])),[]).append(a)
            for m in o.data.materials:
                for b in m.node_tree.nodes:
                    if b.type=='BSDF_PRINCIPLED': ETAT.setdefault('EM',[]).append((b,b.inputs['Emission Strength'].default_value))
        ETAT['LC']=[np.mean(v,0) for v in C.values() if len(v)>7]; print('NU lanternes',len(ETAT['LC']),[round(e,2) for _,e in ETAT['EM']],flush=True)
    for b,e in ETAT['EM']:          # la texture de la lanterne eclaire elle-meme (sinon blanc uni)
        k=b.inputs['Base Color']
        if k.is_linked: b.id_data.links.new(k.links[0].from_socket,b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=n.get('emi',2.0)
        else: b.inputs['Emission Strength'].default_value=e
    vu=Vector(p['loc']); d=(Vector(p['cible'])-vu).normalized(); L=sorted(ETAT['LC'],key=lambda a:(Vector(a)-vu).length)
    L=[a for a in L if (Vector(a)-vu).dot(d)>-6][:int(n.get('nb',90))]
    for k,a in enumerate(L):
        o=lampe('lant%d'%k,'POINT',(a[0],a[1],a[2]-.42),n.get('lant',170),(1,.52,.2),.12); o.data.use_shadow=k<40; ETAT['AU'].append(o)
# --- voitures de luxe du pack (MTS Official Pack, OAmP), lues dans les jars du modpack, extraites dans autos_pack/
import json as _js, zipfile as _zf, re as _re
AP=ICI+'autos_pack/'; _MODS=ICI+'../../../../instances/Atheria/minecraft/mods/'; _JAR=dict(mtsofficialpack='MTS Official Pack-1.21.1-V29.jar',oamp='OAmP-1.21.1-V3.jar',svmp='../../../../outils/ancien-telechargement/mts-essai/SVMP3.7.3-1.16+.jar')
def _pack(ns,chemin):
    f=AP+ns+'/'+chemin
    if not os.path.exists(f):
        os.makedirs(os.path.dirname(f),exist_ok=True); open(f,'wb').write(_zf.ZipFile(_MODS+_JAR[ns]).read('assets/'+ns+'/'+chemin))
    return f
def _jd(ns,mod):
    s=open(_pack(ns,'jsondefs/vehicles/'+mod+'.json'),encoding='utf8',errors='replace').read(); src=open(ROOT+'/scripts/v6/reperage/mts_vers_blend.py',encoding='utf8').read(); g=dict(json=_js,re=_re); a=src.index('def lire_json'); exec(src[a:src.index('def obj(')],g)
    class Z:
        def read(self,n): return s.encode()
    g['z']=Z(); return g['lire_json'](mod)
def _piece(dp):
    # svmp:evijawheelsilver -> evijawheel.obj + evijawheelsilver.png (le modele est le plus long prefixe qui existe)
    ns,n=dp.split(':'); NL=_zf.ZipFile(_MODS+_JAR[ns]).namelist(); o=next(n[:k] for k in range(len(n),2,-1) if f'assets/{ns}/objmodels/parts/{n[:k]}.obj' in NL)
    if f'assets/{ns}/textures/parts/{n}.png' not in NL: return _pack(ns,f'objmodels/parts/{o}.obj'),None,n   # texture de la voiture
    return _pack(ns,f'objmodels/parts/{o}.obj'),_pack(ns,f'textures/parts/{n}.png'),n
def _rot(r):
    a,b,c=[math.radians(v) for v in (r or [0,0,0])]; return np.array((Matrix.Rotation(b,4,'Y')@Matrix.Rotation(a,4,'X')@Matrix.Rotation(c,4,'Z')))
def repere(a,ox,oy,z=.03):
    """matrice MTS -> monde, et hauteur des roues"""
    jd=_jd(a['pack'],a['mod']); w=next(p for p in jd['parts'] if 'ground_wheel' in p['types']); r=(.46875 if a['pack']!='svmp' else max(abs(v[1]) for v in _vh_obj(_piece(w['defaultPart'])[0])[0]))*(w.get('partScale') or [1,1,1])[1]; c,s=math.cos(math.radians(a['cap'])),math.sin(math.radians(a['cap']))
    M=np.eye(4); M[:3,0]=(-s,c,0); M[:3,1]=(0,0,1); M[:3,2]=(c,s,0); M[:3,3]=(ox+a['dx'],oy+a['dy'],z+r-w['pos'][1]); return jd,M
def supercar(a,ox,oy):
    # voitures du pack SVMP : pieces par defaut du jsondef, vitrage 'translucent', phares allumes
    sc=bpy.context.scene; col=sc.collection; mod,coul,ns=a['mod'],a['coul'],a['pack']; jd,M=repere(a,ox,oy); piv=bpy.data.objects.new('NU_auto_'+mod,None); col.objects.link(piv); L=[]
    png=_pack(ns,f'textures/vehicles/{mod}{coul}.png'); V,T,P=_vh_obj(_pack(ns,f'objmodels/vehicles/{mod}.obj'))
    def mat(nom,f,ru,co):
        m=_vh_mat(nom,f); b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value=ru; b.inputs['Specular IOR Level'].default_value=.5; b.inputs['Coat Weight'].default_value=co; b.inputs['Coat Roughness'].default_value=.12; return m
    mt=mat('LX_'+mod+coul,png,.28,a.get('coat',.5)); H=[]
    for nm,fs in P.items():
        if not fs or any(k in nm for k in('blinker','brakelight','reverselight','hibeam')): continue
        if nm=='headlight': H=[V[i] for f in fs for i in f[0]]; m=emis('LX_ph'+mod+coul,png,(1,.9,.74),a.get('emi',2.6))
        elif 'translucent' in nm: m=mat('LX_vitre'+mod+coul,png,.1,0)
        else: m=mt
        L.append(_vh_maillage('LX_%s_%s'%(mod,nm),V,T,fs,M,m,col,piv))
    for p in jd['parts']:
        if not p.get('defaultPart') or 'engine' in p['defaultPart']: continue
        ob,tx,n=_piece(p['defaultPart']); Mw=np.eye(4); Mw[:3,3]=p['pos']; S=np.diag([*(p.get('partScale') or [1,1,1]),1]); Vp,Tp,Pp=_vh_obj(ob); fs=[f for q in Pp.values() for f in q]
        R=np.eye(4) if 'ground_wheel' in p['types'] else _rot(p.get('rot')); mi=np.diag([-1,1,-1,1]) if 'ground_wheel' in p['types'] and p['pos'][0]<0 else np.eye(4)
        L.append(_vh_maillage('LX_%s_p_%s'%(mod,n),Vp,Tp,fs,M@Mw@R@mi@S,mat('LX_'+n+('' if tx else coul),tx or png,.45,.2),col,piv))
    av=max(v[2] for v in V); d=Vector((M@np.array([0,-.05,1,0]))[:3])
    for s in(1,-1):
        q=[v for v in H if v[0]*s>.1 and v[2]>av-1.4]; c=np.mean(q,0) if q else np.array([.6*s,.3,av-.2]); h=Vector((M@np.array([*c,1]))[:3]); L.append(lampe('phare','SPOT',h+d*.3,a['phares']/2,(1,.9,.74),.08,h+d*5,62))
    st=siege(jd); h=(M@np.array([st[0]*.4,st[1]+.95,st[2]+.75,1]))[:3]; L.append(lampe('plafonnier','POINT',h,a.get('plaf',9),(1,.8,.58),.1))
    W=[v.co for o in L if o.type=='MESH' for v in o.data.vertices]; print('NU super',mod,'bas %.3f haut %.2f avant %.2f'%(min(v.z for v in W),max(v.z for v in W),min(v.y for v in W)),flush=True)
    return L+[piv]
def siege(jd):
    return max((q for q in jd['parts'] if 'seat' in q['types'] and 'invisible' not in str(q.get('defaultPart'))),key=lambda q:(q['pos'][2],q['pos'][0]))['pos']
def luxe(a,ox,oy):
    if a['pack']=='svmp': return supercar(a,ox,oy)
    sc=bpy.context.scene; col=sc.collection; mod,coul,ns=a['mod'],a['coul'],a['pack']; jd,M=repere(a,ox,oy); piv=bpy.data.objects.new('NU_auto_'+mod,None); col.objects.link(piv); L=[]
    png=_pack(ns,f'textures/vehicles/{mod}{coul}.png'); V,T,P=_vh_obj(_pack(ns,f'objmodels/vehicles/{mod}.obj'))
    mt=_vh_mat('LX_'+mod+coul,png); b=next(n for n in mt.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value=.28; b.inputs['Specular IOR Level'].default_value=.5; b.inputs['Coat Weight'].default_value=.55; b.inputs['Coat Roughness'].default_value=.12
    if 'rugo' in a: b.inputs['Roughness'].default_value=a['rugo']; b.inputs['Coat Weight'].default_value=a['coat']; b.inputs['Specular IOR Level'].default_value=.25
    for nm,fs in P.items():
        if not fs or nm.startswith('#') or any(k in nm for k in('cube_','lightbar','button_siren','headlights_short')): continue
        m=mt
        if '&headlight' in nm: m=emis('LX_ph'+mod+coul,png,(1,.88,.68),a.get('emi',2.6))
        L.append(_vh_maillage('LX_%s_%s'%(mod,nm.strip('&$')),V,T,fs,M,m,col,piv))
    def piece(nom,tex,Mw,ns2='mtsofficialpack',sauf=()):
        Vp,Tp,Pp=_vh_obj(_pack(ns2,f'objmodels/parts/{nom}.obj')); fs=[f for n,q in Pp.items() if not n.startswith('#') and n not in sauf for f in q]; mm=_vh_mat('LX_'+tex,_pack(ns2,f'textures/parts/{tex}.png')); L.append(_vh_maillage('LX_'+nom,Vp,Tp,fs,M@Mw,mm,col,piv))
    for p in jd['parts']:
        t=p.get('types',[]); Mw=np.eye(4); Mw[:3,3]=p['pos']; S=np.diag([*(p.get('partScale') or [1,1,1]),1])
        if 'ground_wheel' in t and p['pos'][0]!=0 and not (p.get('rot') or [0,0,0])[2]: piece('wheellarge',a['roue'],Mw@(np.diag([-1,1,-1,1]) if p['pos'][0]<0 else np.eye(4))@S,sauf=('chains',))
        elif 'seat' in t and 'invisible' not in str(p.get('defaultPart')): piece('carseat',a['siege'],Mw@_rot(p.get('rot'))@S)
    ph=next((q for q in jd['rendering']['lightObjects'] if q['objectName']=='&headlights'),None); d=Vector((M@np.array([0,-.05,1,0]))[:3])
    for x in {(round(q['pos'][0],2),q['pos'][1],round(q['pos'][2],1)) for q in ph['blendableComponents'] if abs(q['pos'][0])>.6}:
        h=Vector((M@np.array([*x,1]))[:3]); L.append(lampe('phare','SPOT',h+d*.15,a['phares']/2,(1,.88,.68),.08,h+d*5,62))
    st=max((q for q in jd['parts'] if 'seat' in q['types'] and 'invisible' not in str(q.get('defaultPart'))),key=lambda q:(q['pos'][2],q['pos'][0]))['pos']; h=(M@np.array([st[0]*.5,st[1]+.8,st[2]+.75,1]))[:3]; L.append(lampe('plafonnier','POINT',h,a.get('plaf',9),(1,.8,.58),.1))
    zs=[(o.matrix_world@v.co).z for o in L if o.type=='MESH' for v in o.data.vertices]; ys=[v.co.y for o in L if o.type=='MESH' for v in o.data.vertices]; print('NU luxe',mod,'bas %.3f haut %.2f avant %.2f'%(min(zs),max(zs),min(ys)),flush=True)
    return L+[piv]
