# recharge.py <id> f1 f2 ... : ordre qui remplace des fonctions du script de capture sans relancer le jeu (eval)
import re,json,sys
s=open('zz_captures_pov4.js',encoding='utf8').read()
def fn(n):
    i=s.index('function %s('%n); d=0; k=s.index('{',i)
    for m in range(k,len(s)):
        d+=(s[m]=='{')-(s[m]=='}')
        if d==0: break
    return s[i:m+1].replace('function %s('%n,'%s = function ('%n,1)
code="CAPT.noms = %s;\n"%re.search(r"CAPT.noms = (\[.*?\])",s).group(1)+'\n'.join(fn(f) for f in sys.argv[2:])+"\n'recharge'"
V=dict(par='temps',vue=[[0,-90,4,0],[20,-90,4,0]])
json.dump([dict(id=sys.argv[1],x=2856.5,y=67,z=-1239.5,yaw=-90,pitch=4,fov=85,temps=18000,meteo='rain',attente=60,gui='pov',mode='survival',cmds=[],trajet=dict(de=[0]*5,a=[0]*5,images=4,sous=1,monde='horloge',phys=V,actions=[dict(i=1,f='js',c=code)]))],open('ordres/03-'+sys.argv[1]+'.json','w'))
