# corrections du rallye v3 (27/12), chargees apres nuit_lib.py et nuit_groupes.py : supercar() qui accepte les 6 modeles du vrai rallye
def supercar(a,ox,oy):
    sc=bpy.context.scene; col=sc.collection; mod,coul,ns=a['mod'],a['coul'],a['pack']; jd,M=repere(a,ox,oy); piv=bpy.data.objects.new('NU_auto_'+mod,None); col.objects.link(piv); L=[]
    png=_pack(ns,f'textures/vehicles/{mod}{coul}.png'); V,T,P=_vh_obj(_pack(ns,f'objmodels/vehicles/{mod}.obj'))
    def mat(nom,f,ru,co):
        m=_vh_mat(nom,f); b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value=ru; b.inputs['Specular IOR Level'].default_value=.5; b.inputs['Coat Weight'].default_value=co; b.inputs['Coat Roughness'].default_value=.12; return m
    mt=mat('LX_'+mod+coul,png,.28,a.get('coat',.5)); H=[]
    for nm,fs in P.items():
        if not fs or any(k in nm for k in('blinker','brakelight','reverselight','hibeam')) or _re.fullmatch(r'f?b[lr]\d',nm) or (nm=='taillight' and 'taillight_off' in P): continue
        if nm=='headlight': H=[V[i] for f in fs for i in f[0]]; m=emis('LX_ph'+mod+coul,png,(1,.9,.74),a.get('emi',2.6))
        elif 'translucent' in nm: m=mat('LX_vitre'+mod+coul,png,.1,0)
        else: m=mt
        L.append(_vh_maillage('LX_%s_%s'%(mod,nm),V,T,fs,M,m,col,piv))
    for p in jd['parts']:
        if not p.get('defaultPart') or 'engine' in p['defaultPart']: continue
        ob,tx,n=_piece(p['defaultPart']); Mw=np.eye(4); Mw[:3,3]=p['pos']; S=np.diag([*(p.get('partScale') or [1,1,1]),1]); Vp,Tp,Pp=_vh_obj(ob); fs=[f for q in Pp.values() for f in q]
        if 'flights' in n: H=[(Mw@np.array([*Vp[i],1]))[:3] for f in fs for i in f[0]]
        R=np.eye(4) if 'ground_wheel' in p['types'] else _rot(p.get('rot')); mi=np.diag([-1,1,-1,1]) if 'ground_wheel' in p['types'] and p['pos'][0]<0 else np.eye(4)
        if tx is None: print('NU piece peinte',mod,n,flush=True)
        L.append(_vh_maillage('LX_%s_p_%s'%(mod,n),Vp,Tp,fs,M@Mw@R@mi@S,mat('LX_'+n+('' if tx else coul),tx or png,.45,.2),col,piv))
    av=max(v[2] for v in V); d=Vector((M@np.array([0,-.05,1,0]))[:3]); om=bool(a.get('om',1))
    for s in(1,-1):
        q=[v for v in H if v[0]*s>.1 and v[2]>av-1.6]; c=np.mean(q,0) if len(q) else np.array([.6*s,.3,av-.2]); h=Vector((M@np.array([*c,1]))[:3]); l=lampe('phare','SPOT',h+d*.3,a['phares']/2,(1,.9,.74),.08,h+d*5,62); l.data.use_shadow=om; L.append(l)
    st=siege(jd); h=(M@np.array([st[0]*.4,st[1]+a.get('mont',.3)+.62,st[2]+.75,1]))[:3]; l=lampe('plafonnier','POINT',h,a.get('plaf',9),(1,.84,.66),.1); l.data.use_shadow=om; l.data.use_custom_distance=True; l.data.cutoff_distance=2.2; L.append(l)
    W=[v.co for o in L if o.type=='MESH' for v in o.data.vertices]; print('NU super',mod,coul,'bas %.3f haut %.2f avant %.2f'%(min(v.z for v in W),max(v.z for v in W),min(v.y for v in W)),flush=True)
    return L+[piv]
_piece0=_piece if '_piece0' not in globals() else _piece0
def _piece(dp):          # lire_json mange le zero de « svmp:037... » ; siege arriere du Range Rover = texture du siege avant
    ns,n=dp.split(':'); n='0'+n if n.startswith('37') else n; o,tx,q=_piece0(ns+':'+n)
    if n=='rangeroverrearseat': tx=_pack(ns,'textures/parts/rangeroverseat.png')
    return o,tx,q
