import os,shutil
from PIL import Image
R='../../../../trailer/A REGARDER/Teasers Eniy T-rex Gele 19-12'; os.makedirs('page',exist_ok=True); os.makedirs(R,exist_ok=True)
S={'eniy':('Eniy au marché gris',"Eniy porte le skin du pack. Son stand est un conteneur vert avec ses vraies marchandises : bidons, médocs, chocolat et puffs.",{'A':('Devant son comptoir, Eniy tend une puff dorée. Les clients attendent derrière.','essais/e2/fin/A_16x9.png','essais/e3/fin/A_9x16.png'),'B':("Vu de l'intérieur du conteneur, avec les clients au comptoir et la rue du marché au fond.",'essais/e2/fin/B_16x9.png','essais/e4/fin/B_9x16.png')}),
'trex':('Le T-rex',"C'est l'adulte de Jurassic Reborn, dans l'enclos de Zamani, avant la catastrophe.",{'A':("Portrait de la tête, gueule ouverte.",'essais/trex6/fin/A_16x9.png','essais/trex6/fin/A_9x16.png'),'B':("Caméra basse, le T-rex entier rugit au-dessus de toi.",'essais/trex5/fin/B_16x9.png','essais/trex5/fin/B_9x16.png')}),
'gele':('Le Gelé',"Le boss Spore que ses modèles rendent le mieux : 3,60 m, des bois, un œil rouge. Il est dans la neige du Choungui.",{'A':("Il sort de la forêt sous la neige, griffes ouvertes.",'essais/gele8/fin/A_16x9.png','essais/gele8/fin/A_9x16.png'),'B':("Au ras du sol, il lève la griffe vers toi.",'essais/gele7/fin/B_16x9.png','essais/gele6/fin/B_9x16.png')})}
h=''
for k,(t,d,C) in S.items():
    h+=f'<section id="{k}"><h2>{t}</h2><p>{d}</p>'
    for c,(l,a,b) in C.items():
        n=[]
        for f,x in((a,'16x9'),(b,'9x16')):
            o=f'{k}_{c}_{x}.jpg'; Image.open(f).convert('RGB').save('page/'+o,quality=93); shutil.copy(f,f'{R}/{k}_{c}_{x}.png'); n.append(o)
        h+=f'<figure><div><a href="{n[0]}" target="_blank"><img src="{n[0]}" width="1280" height="720" alt="{t}, caméra {c}, horizontal"></a><a href="{n[1]}" target="_blank"><img src="{n[1]}" width="720" height="1280" alt="{t}, caméra {c}, vertical"></a></div><figcaption><b>{t} {c}</b> {l}</figcaption></figure>'
    h+='</section>'
cl=["<b>Eniy B</b> : la plus riche, on comprend tout de suite qui est Eniy et ce qui se vend.","<b>T-rex A</b> : la plus forte au premier regard, même en petit sur un téléphone.","<b>Gelé B</b> : la plus menaçante, avec les bois sur le ciel.","<b>Eniy A</b> : bon portrait, mais le décor du marché se voit moins.","<b>Gelé A</b> : bonne ambiance de neige, mais le Gelé se détache moins des arbres.","<b>T-rex B</b> : on voit tout le corps, mais le plan est plus sage."]
css=open('../factions/page/index.html',encoding='utf8').read().split('<style>')[1].split('</style>')[0]+'ol{padding-left:22px;max-width:68ch}li{margin:6px 0}'
open('page/index.html','w',encoding='utf8').write(f'''<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Teasers Eniy, T-rex, Gelé</title>
<meta name="claude:search" content="Douze aperçus d'images teasers d'Atheria : Eniy au marché gris, le T-rex et le Gelé. Deux caméras par sujet, en horizontal et en vertical, avec un classement.">
<meta name="viewport" content="width=device-width,initial-scale=1"><style>{css}</style></head><body><main><h1>Eniy, le T-rex et le Gelé</h1>
<p>Trois nouveaux sujets, deux caméras chacun, en horizontal et en vertical. Ce sont des aperçus en 1280 px : dis-moi lesquels tu gardes et je les calcule en 4K.</p>{h}
<section><h2>Mon classement</h2><ol>{''.join('<li>'+x+'</li>' for x in cl)}</ol></section></main></body></html>''')
