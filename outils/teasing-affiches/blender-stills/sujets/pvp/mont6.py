# mont6.py <sortie.json> <prefixe Yad> <prefixe Wah> <prefixe Kav> [yad cx cy ech kav cx cy ech] : etape 4 + Yad et Kav remontes en 16:9 (vertical inchange) ; <Wah>v = rendu vertical
import json,sys
A=sys.argv[1:]; M=json.load(open('mont_etape4.json',encoding='utf8')); q=[float(x) for x in A[4:10]] or [.2025,.375,1.17,.897,.455,1.40]
for f in M:
    for n,p in zip(('Yad','Wah','Kav'),A[1:4]): M[f]['panneaux'][n]['pre']=p+('v' if n=='Wah' and f=='v' else '')
P=M['h']['panneaux']; P['Yad'].update(tete=q[:2],ech=q[2]); P['Kav'].update(tete=q[3:5],ech=q[5]); json.dump(M,open(A[0],'w'),indent=1)
