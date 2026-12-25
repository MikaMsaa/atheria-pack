# page2.py : page et dossier A REGARDER, version 2 (Eniy et les joueurs, Longoni la nuit, rallye, Gele 4K)
import os,shutil,glob
from PIL import Image
A='../../../../trailer/A REGARDER/'; R=A+'Teasers Eniy Longoni Rallye 19-12'; V=A+'Teasers Eniy T-rex Gele 19-12'; G=A+'Le Gelé 4K/JPG/Le Gelé '
os.makedirs(R,exist_ok=True)
def K(nom,c): return (A+f'{nom} 4K/JPG/{nom} {c} horizontal.jpg',A+f'{nom} 4K/JPG/{nom} {c} vertical.jpg')
F=lambda d,n:(f'essais/{d}/{n}_16x9.png',f'essais/{d}/{n}_9x16.png')
P=lambda nom,c:(A+f'Rallye 4K/JPG/{nom} {c} horizontal.jpg',A+f'Rallye 4K/JPG/{nom} {c} vertical.jpg')
S=[('eniy','Eniy au marché, en 4K',"Foundi Flat est à gauche d'Eniy, toi à sa droite, Angellow derrière, et Kamel complète le groupe.",{'A':("Tout le monde devant le comptoir, Eniy tend une puff dorée.",*K('Eniy au marché','A')),'B':("Depuis l'intérieur du stand, avec les lanternes et la marchandise.",*K('Eniy au marché','B'))}),
('nuit','Longoni la nuit, en 4K',"La caméra que tu as validée.",{'A':("Les habitants se réchauffent autour d'un feu.",*K('Longoni la nuit','A'))}),
('supercars','Rallye, version supercars, en 4K',"Ton personnage donne le départ. Foundi Flat conduit l'Evija jaune, Angellow la Valkyrie rouge, et toi l'Evija blanche derrière. Une Wiesmann bleue ferme la marche.",{'A':("De trois quarts.",*P('Rallye supercars','A')),'B':("Presque de face, avec la porte de Longoni derrière.",*P('Rallye supercars','B'))}),
('muscle','Rallye, version muscle cars, en 4K',"Même scène : Foundi Flat dans la Camaro jaune, Angellow dans la Mustang rouge, et toi dans la Luxorama blanche.",{'A':("De trois quarts.",*P('Rallye muscle cars','A')),'B':("Presque de face.",*P('Rallye muscle cars','B'))}),
('gele','Le Gelé, en 4K',"Les deux caméras que tu as validées.",{'A':("Il sort de la forêt sous la neige.",*K('Le Gelé','A')),'B':("Au ras du sol, il lève la griffe vers toi.",*K('Le Gelé','B'))})]
DOS={'supercars':'Rallye 4K','muscle':'Rallye 4K'}
NOM={'supercars':'Rallye supercars','muscle':'Rallye muscle cars','eniy':'Eniy au marché','nuit':'Longoni la nuit','gele':'Le Gelé'}
h=''
for k,t,d,C in S:
    h+=f'<section id="{k}"><h2>{t}</h2><p>{d}</p>'
    for c,(l,a,b) in C.items():
        h+='<figure><div>'
        for f,x,w,H,o in((a,'16x9',1280,720,'horizontal'),(b,'9x16',720,1280,'vertical')):
            n=f'{k}_{c}_{x}.jpg'; im=Image.open(f).convert('RGB'); gr=n
            if im.width>1280: gr=n[:-4]+'_4k.jpg'; shutil.copy(f,'page/'+gr); im=im.resize((w,H),Image.LANCZOS)
            else: shutil.copy(f,f'{R}/{k}_{c}_{x}.png')
            im.save('page/'+n,quality=93); h+=f'<a href="{gr}" target="_blank"><img src="{n}" width="{w}" height="{H}" alt="{t}, caméra {c}, {o}"></a>'
        x=''
        if k in NOM: shutil.copy(A+f'{DOS.get(k,NOM[k]+" 4K")}/JPG/{NOM[k]} {c} horizontal 2.39.jpg',f'page/{k}_{c}_239_4k.jpg'); x=f' <a href="{k}_{c}_239_4k.jpg" target="_blank">Version cinéma 2,39</a>'
        h+=f'</div><figcaption><b>{t.split(", en 4K")[0]} {c}</b> {l}{x}</figcaption></figure>'
    h+='</section>'
css=open('../factions/page/index.html',encoding='utf8').read().split('<style>')[1].split('</style>')[0]+'ol{padding-left:22px;max-width:68ch}li{margin:6px 0}'
open('page/index.html','w',encoding='utf8').write(f'''<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Teasers Eniy, Longoni, rallye, Gelé</title>
<meta name="claude:search" content="Images teasers d'Atheria : Eniy au marché avec Foundi Flat, Mika, Angellow et Kamel, Longoni la nuit, le Gelé en 4K, et deux versions du rallye de la RN1 : supercars et muscle cars.">
<meta name="viewport" content="width=device-width,initial-scale=1"><style>{css}</style></head><body><main><h1>Eniy, Longoni la nuit et le rallye</h1>
<p>Tout est en 4K : clique sur une image pour l'ouvrir en pleine taille. Le rallye existe en deux versions, supercars et muscle cars, avec les mêmes cadrages. Tu choisiras quand tu voudras.</p>{h}</main></body></html>''')
print(sorted(os.listdir('page')),os.listdir(R),sum(os.path.getsize('page/'+f) for f in os.listdir('page'))/1e6)
