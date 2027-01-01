# 27/12 PAF v4 : essais/final4k_pafj -> PAF v4 Pax et joueurs de l'attaque
import os,shutil
from PIL import Image
D='../../../../trailer/3 - Teasers et images/Portraits de factions 4K/PAF v4 Pax et joueurs de l\'attaque'; S='essais/final4k_pafj3'
A=D+'/ancien eniydeal'
for s in('PNG 16 bits','PNG 8 bits','JPG','Apercus'):
    os.makedirs(f'{A}/{s}',exist_ok=True)
    for f in os.listdir(f'{D}/{s}'):
        if f.startswith('PAF v4 ') and not os.path.exists(f'{A}/{s}/{f}'): os.rename(f'{D}/{s}/{f}',f'{A}/{s}/{f}')
for s in('PNG 16 bits','PNG 8 bits','JPG','Apercus'): os.makedirs(f'{D}/{s}',exist_ok=True)
n=0; tot=0; manque=[]
for c in 'AB':
    for r,l in(('16x9','horizontal'),('9x16','vertical')):
        b=f'{S}/paf_j_{c}_{r}_4k3_retouche'
        if not os.path.exists(b+'.png'): manque.append(b); continue
        for suf,dos,ex in(('','PNG 16 bits','.png'),('_8bits','PNG 8 bits','.png'),('','JPG','.jpg')):
            for q,qn in(('',''),('_239',' 2.39')) if r=='16x9' else (('',''),):
                dst=f'{D}/{dos}/PAF v4 {c} {l}{qn}{ex}'
                if os.path.exists(dst): manque.append('existe deja '+dst); continue
                shutil.copy2(f'{b}{q}{suf}{ex}',dst); n+=1; tot+=os.path.getsize(dst)
        im=Image.open(b+'.jpg'); w=1600 if r=='16x9' else 900; im.resize((w,w*im.height//im.width),Image.LANCZOS).save(f'{D}/Apercus/PAF v4 {c} {l} apercu.jpg',quality=88)
print(n,'fichiers',round(tot/1e9,2),'Go ; manque',manque)
