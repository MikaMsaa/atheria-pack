# livrer4k.py : essais/final4k -> dossier A REGARDER + page (apercu 1600 px, clic = JPG 4K)
import os,re,glob,shutil
from PIL import Image
D='../../../../trailer/A REGARDER/Portraits de factions 4K'; S='essais/final4k'
NOM=dict(paf='La PAF',dock='Les dockers',marche='Le marché',coup='Les Coupeurs'); FIC=dict(paf='PAF',dock='Dockers',marche='Marche',coup='Coupeurs')
for s in('PNG 16 bits','PNG 8 bits','JPG'): os.makedirs(f'{D}/{s}',exist_ok=True)
import time; R='page-retires-'+time.strftime('%H%M%S'); os.makedirs(R)
for f in glob.glob('page/*.jpg'): shutil.move(f,R)                     # copies dans page-v2-1219
n=0; tot=0; manque=[]
for g in NOM:
    for c in 'AB':
        for r,l in(('16x9','horizontal'),('9x16','vertical')):
            b=f'{S}/{g}_{c}_{r}_4k_retouche'
            if not os.path.exists(b+'.png'): manque.append(b); continue
            for suf,dos,ex in(('','PNG 16 bits','.png'),('_8bits','PNG 8 bits','.png'),('','JPG','.jpg')):
                for q,qn in(('',''),('_239',' 2.39')) if r=='16x9' else (('',''),):
                    src=f'{b}{q}{suf}{ex}'; dst=f'{D}/{dos}/{FIC[g]} {c} {l}{qn}{ex}'; shutil.copy2(src,dst); n+=1; tot+=os.path.getsize(dst)
            k=f'page/{g}_{c}_{r}'; shutil.copy2(b+'.jpg',k+'_4k.jpg'); im=Image.open(b+'.jpg'); w=1600 if r=='16x9' else 900; im.resize((w,w*im.height//im.width),Image.LANCZOS).save(k+'.jpg',quality=88)
            if r=='16x9': shutil.copy2(b+'_239.jpg',k+'_239.jpg')
print(n,'fichiers',round(tot/1e9,2),'Go ; manque',manque)
h=open('page-v2-1219/index.html',encoding='utf8').read()
h=h.replace('<title>Portraits de factions : aperçus</title>','<title>Portraits de factions en 4K</title>')
h=re.sub(r'(name="claude:search" content=")[^"]*','\\1Portraits de groupe des factions d\'Atheria en 4K (PAF, dockers, marché, Coupeurs), deux caméras par groupe, en horizontal, en vertical et en 2,39.',h)
i=h.index('<p>Version 2.'); j=h.index('<section>'); h=h[:i]+'<p>Les huit portraits validés sont calculés en 4K, en horizontal et en vertical. Clique sur une image pour l\'ouvrir en pleine taille.</p><p>Dans les versions verticales, les groupes sont resserrés pour tenir dans le cadre.</p><p>Tout est aussi sur ton PC, dans « trailer\\A REGARDER\\Portraits de factions 4K », en PNG 16 bits, PNG 8 bits et JPG.</p>\n'+h[j:]
def im(m):
    k,r=m[1],m[2]; w,H=(1600,900) if r=='16x9' else (900,1600)
    return f'<a href="{k}_{r}_4k.jpg" target="_blank"><img src="{k}_{r}.jpg" width="{w}" height="{H}"{m[3]}></a>'
h=re.sub(r'<img src="(\w+?_[AB])_(16x9|9x16)\.jpg" width="\d+" height="\d+"( alt="[^"]*")>',im,h)
h=re.sub(r'(<b>(La PAF|Les dockers|Le marché|Les Coupeurs) ([AB])</b>.*?)</figcaption>',lambda m:m[1]+f'. <a href="{ {v:k for k,v in NOM.items()}[m[2]] }_{m[3]}_16x9_239.jpg" target="_blank">Version cinéma 2,39</a></figcaption>',h)
h=h.replace('Les Coupeurs (validés)','Les Coupeurs').replace('<p>Inchangés. Devant leur camion rouillé, la fumée derrière.</p>','<p>Devant leur camion rouillé, la fumée derrière. En vertical, ils sont quatre au lieu de cinq.</p>').replace('img+img{width:60%}','a+a{width:60%}').replace('figure div img','figure div a').replace('</style>','a{color:var(--or)}figure a img{cursor:zoom-in}</style>')
open('page/index.html','w',encoding='utf8').write(h); print(h.count('_4k.jpg'),h.count('_239.jpg'))
