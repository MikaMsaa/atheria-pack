s=open('monter4.py',encoding='utf8').read()
a=s.index("    # flammes de pixels au pied"); b=s.index("    # combattant\n"); s=s[:a]+s[b:]
a=s.index("    if p.get('cache'):"); b=s.index("    # pluie devant + etincelles")
s=s[:a]+'''    # etape 4 : petites langues de pixels, basses, clairsemees et transparentes, le long du bord bas du panneau
    q=SS(7); rf=np.random.default_rng(p.get('gr',5)); ng,nh=W//q+2,H//q+2; ht=max(ys)-min(ys); hm=p.get('flamme',.09)*ht*H/q
    lis=lambda pas:np.interp(np.arange(ng)/pas,np.arange(ng//pas+3),rf.random(ng//pas+3)); nz=.55*lis(5)+.45*rf.random(ng); hc=np.clip((nz-.34)/.50,0,1)**1.2*hm
    yb=np.interp((np.arange(ng)+.5)*q/W,[P[3][0],P[2][0]],[P[3][1],P[2][1]])*H/q; dp=yb[None]-np.arange(nh)[:,None]; r_=dp/np.maximum(hc,.01)[None]
    al=np.where((r_<1)&(hc[None]>.8),np.where(r_>.7,.30,np.where(r_>.35,.42,.52)),0)*(rf.random((nh,ng))>.10); lv=np.where(r_>.7,.46,np.where(r_>.35,.36,.27))
    G_=lambda a:cv2.resize(a.astype(np.float32),(ng*q,nh*q),interpolation=cv2.INTER_NEAREST)[:H,:W]; al,lv=G_(al),G_(lv); pf=pf*(1-al[...,None])+rampe(c,lv)*al[...,None]
'''+s[b:]
open('monter5.py','w',encoding='utf8').write(s)
m=open('mont4.py',encoding='utf8').read(); import re
m=re.sub(r",cache=[.\d]+","",m).replace("(.88,1.02,.8)","(.88,1.02,.22)").replace("(.975,1.01,.6)","(.975,1.01,.1)")
for x,y in(("(.196,.27),1.03","(.2145,.394),1.215"),("(.515,.285),1.18","(.521,.398),1.32"),("(.874,.285),1.18","(.866,.475),1.50"),("(.60,.408),.445","(.60,.404),.48"),("(.50,.757),.565","(.50,.776),.68")): assert x in m,x; m=m.replace(x,y)
open('mont5.py','w',encoding='utf8').write(m)
e=open('mise5.py',encoding='utf8').read()
for x,y in(("taille=.78,roulis=8,sort=1.3,haut=.4,clair=.55","taille=.68,roulis=8,sort=1.2,haut=.4,clair=.55"),("main_G=(9.6,-8.8,15.2)","main_G=(8.9,-10.4,16.9)"),("coude_G=(1,-.2,-.5),pied_D=(-4.6","coude_G=(.45,-.2,-1),pied_D=(-4.6")): assert x in e,x; e=e.replace(x,y)
open('mise5.py','w',encoding='utf8').write(e)
t=open('essayer5.sh').read().replace("$1 Wah $2 $3; bash","$1 Wah,Kav $2 $3; bash").replace("monter4","monter5"); a=t.index("python - <<P"); b=t.index("\nP\n")+3; t=t[:a]+t[b:]; open('essayer5.sh','w',newline='\n').write(t)
