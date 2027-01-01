# genMarche.py <fichier> <px> <ech> <prefixe> [ids] [attend] [relire] : marche v2, cadres = marche2_disp.json, lumieres = genAmis.py
import json,sys
X,Y=.8,16.4; PX,EC,PRE=int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; ids=[a for a in sys.argv[5].split(',') if a] if len(sys.argv)>5 else []
D=json.load(open('marche2_disp.json')); A={t['groupe']:t for t in json.load(open('am4k.json'))}; T=[]
for g,i in(('eniyA','A_16x9'),('eniyA_v','A_9x16'),('eniyB','B_16x9'),('eniyB_v','B_9x16')):
    if ids and i not in ids: continue
    d=D[g]; h='16x9' in i; o=A[g]; T.append(dict(o,id=PRE+i,loc=[X+d['loc'][0],Y+d['loc'][1],d['loc'][2]],cible=[X+d['cib'][0],Y+d['cib'][1],d['cib'][2]],lens=d['lens'],rx=PX if h else PX*9//16,ry=PX*9//16 if h else PX,ech=EC,groupe=g+'2',dof=dict(o['dof'],f=5.6)))
    if PX<2000: T[-1].pop('bits',None)
if 'relire' in sys.argv: T[0]['relire']=1
if 'attend' in sys.argv: q=dict(T[-1],id='attend0'); q.pop('relire',None); T.append(q)
json.dump(T,open(sys.argv[1],'w'))
