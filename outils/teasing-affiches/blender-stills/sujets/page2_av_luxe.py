# page2.py : page et dossier A REGARDER, version 2 (Eniy et les joueurs, Longoni la nuit, rallye, Gele 4K)
import os,shutil,glob
from PIL import Image
A='../../../../trailer/A REGARDER/'; R=A+'Teasers Eniy Longoni Rallye 19-12'; V=A+'Teasers Eniy T-rex Gele 19-12'; G=A+'Le Gelé 4K/JPG/Le Gelé '
os.makedirs(R,exist_ok=True)
if os.path.exists(V): shutil.move(V,R+'/anciens apercus')
os.makedirs('page-retires-1219',exist_ok=True)
for f in glob.glob('page/*.jpg'): shutil.move(f,'page-retires-1219/'+os.path.basename(f))
F=lambda d,n:(f'essais/{d}/{n}_16x9.png' if n else '',f'essais/{d}/{n}_9x16.png')
S=[('eniy','Eniy au marché',"Foundi Flat est à gauche d'Eniy, toi à sa droite, Angellow derrière. Kamel complète le groupe. Personne n'a d'arme.",{'A':("Tout le monde devant le comptoir, Eniy tend une puff dorée.",*F('am3/fin','A')),'B':("Depuis l'intérieur du stand, avec les lanternes et la marchandise.",*F('am3/fin','B'))}),
('nuit','Longoni, la nuit',"La porte du district et la rue du marché, éclairées par leurs lanternes.",{'A':("Les habitants se réchauffent autour d'un feu.",*F('nuF','nuitA')),'B':("Un garde arrête un pick-up à l'entrée, la rue est allumée derrière.",*F('nuF','nuitB'))}),
('rallye','Le rallye de la RN1',"Le départ est donné devant la porte de Longoni, avec les voitures du pack.",{'A':("Le pick-up rouge au ras du sol, sur la ligne de départ.",*F('nuF','rallyeA')),'B':("Le drapeau à damier se lève entre les deux premières voitures.",*F('nuF','rallyeB'))}),
('gele','Le Gelé, en 4K',"Les deux caméras que tu as validées, calculées en 4K.",{'A':("Il sort de la forêt sous la neige.",G+'A horizontal.jpg',G+'A vertical.jpg'),'B':("Au ras du sol, il lève la griffe vers toi.",G+'B horizontal.jpg',G+'B vertical.jpg')})]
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
        if k=='gele': shutil.copy(f'{G}{c} horizontal 2.39.jpg',f'page/gele_{c}_239_4k.jpg'); x=f' <a href="gele_{c}_239_4k.jpg" target="_blank">Version cinéma 2,39</a>'
        h+=f'</div><figcaption><b>{t.split(",")[0]} {c}</b> {l}{x}</figcaption></figure>'
    h+='</section>'
cl=["<b>Longoni A</b> : la plus chaleureuse, le feu attire l'œil tout de suite.","<b>Eniy B</b> : les cinq visages se lisent bien et le stand est riche.","<b>Rallye B</b> : le drapeau et les deux voitures racontent le départ d'un coup d'œil.","<b>Eniy A</b> : bon portrait de groupe, plus simple.","<b>Rallye A</b> : belle voiture, mais le public se voit peu.","<b>Longoni B</b> : montre bien la ville, mais les personnages sont petits."]
css=open('../factions/page/index.html',encoding='utf8').read().split('<style>')[1].split('</style>')[0]+'ol{padding-left:22px;max-width:68ch}li{margin:6px 0}'
open('page/index.html','w',encoding='utf8').write(f'''<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Teasers Eniy, Longoni, rallye, Gelé</title>
<meta name="claude:search" content="Images teasers d'Atheria : Eniy au marché avec Foundi Flat, Mika, Angellow et Kamel, Longoni la nuit, le rallye de la RN1, et le Gelé en 4K. Deux caméras par sujet, en horizontal et en vertical.">
<meta name="viewport" content="width=device-width,initial-scale=1"><style>{css}</style></head><body><main><h1>Eniy, Longoni la nuit et le rallye</h1>
<p>Les trois premiers sujets sont des aperçus en 1280 px : dis-moi lesquels tu gardes et je les calcule en 4K. Le Gelé est déjà en 4K, clique sur une image pour l'ouvrir en pleine taille.</p>{h}
<section><h2>Mon classement des aperçus</h2><ol>{''.join('<li>'+x+'</li>' for x in cl)}</ol></section></main></body></html>''')
print(sorted(os.listdir('page')),os.listdir(R),sum(os.path.getsize('page/'+f) for f in os.listdir('page'))/1e6)
