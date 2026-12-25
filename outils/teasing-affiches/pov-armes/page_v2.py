# page_v2.py : page « Armes en POV », version 2 (19/12) ; les listes viennent de LISTE-SONS-<V>s-V2.txt
import re,html
from noms_fr import fr
h=open('page/index.html',encoding='utf8').read(); st=re.search(r'<style>.*?</style>',h,re.S)[0]
if 'details' not in st: st=st.replace('</style>','''details{border-top:1px solid #3a2f27;padding:10px 0}summary{cursor:pointer;font-weight:600}table{width:100%;border-collapse:collapse;margin:8px 0 4px;font-size:15px}td{padding:3px 12px 3px 0;vertical-align:top}td:nth-child(1){width:64px;color:var(--feu);font-variant-numeric:tabular-nums}td:nth-child(2){width:96px;color:var(--doux);font-variant-numeric:tabular-nums}
audio{width:100%}.v{max-width:min(100%,460px)}
</style>''')
def liste(v):
    o=[]; s=open(f'LISTE-SONS-{v}s-V2.txt',encoding='utf-8-sig').read()
    for bl in re.split(r'\n(?=PLAN )',s)[1:]:
        t,*l=bl.strip().split('\n'); m=re.match(r'PLAN (\d+) : (.*) \((\S+) à (\S+)\)',t); R=[re.match(r'\s+n° (\d+)\s+(\S+) à (\S+)\s+(.*?)\s+\[',x) for x in l]; R=[r for r in R if r]
        if not R: continue
        # rafales : les tirs d'une meme arme tiennent sur une ligne
        G=[]; 
        for r in R:
            q=r[4]
            if q.startswith('tir '):
                g=next((g for g in G if g[2]==q),None)
                if g: g[0].append(int(r[1])); continue
            G.append([[int(r[1])],r[2],q])
        rows=''.join(f'<tr><td>{(str(min(g[0]))+" à "+str(max(g[0]))) if len(g[0])>1 else g[0][0]}</td><td>{g[1]}</td><td>{html.escape(fr(g[2]))}{f" ({len(g[0])} coups)" if len(g[0])>1 else ""}</td></tr>' for g in G)
        o.append(f'<details><summary>{html.escape(m[2][0].upper()+m[2][1:])}, {m[3][:5]} à {m[4][:5]}</summary><table>{rows}</table></details>')
    return ''.join(o)
def bloc(v,titre,txt):
    return f'''<h2>{titre}</h2>{txt}
<video controls playsinline preload="metadata" poster="affiche{v}-16x9{'-v2' if v=='50' else ''}.jpg" src="pov{v}-16x9-v2.mp4"></video>
<p style="margin-top:18px">En vertical, pour les stories :</p><video class="v" controls playsinline preload="metadata" poster="affiche{v}-9x16{'-v2' if v=='50' else ''}.jpg" src="pov{v}-9x16-v2.mp4"></video>
<p style="margin-top:18px">Bruitages seuls :</p><audio controls preload="none" src="pov{v}-bruitages-v2.wav"></audio><p>En option, battements de cœur et sirène :</p><audio controls preload="none" src="pov{v}-coeur-sirene-v2.wav"></audio>
<h3>Tous les sons, plan par plan</h3><p>Donne-moi le numéro d'un son et je le retire. Les temps sont en minutes:secondes.centièmes.</p>{liste(v)}'''
import json; M=json.load(open('montage_v2.json',encoding='utf8'))
d=len(open('sortie/son50_v2.f32','rb').read())/8/48000
p=f'''<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Armes en POV</title>
<meta name="claude:search" content="Vidéos d'Atheria en vue à la première personne, version 2 : la version longue qui finit sur la fuite en voiture puis le logo et la date, et la vidéo de 30 secondes, avec de nouveaux sons et la liste de chaque son.">
<meta name="viewport" content="width=device-width,initial-scale=1">
{st}</head><body><main><h1>Armes en POV, version 2</h1>
<p>Les sons des deux vidéos sont refaits, et la version longue se termine sur la voiture qui s'enfuit. Il n'y a pas de musique.</p>
<ul style="padding-left:20px;max-width:68ch"><li style="display:list-item;border:0;padding:2px 0">Le souffle est une vraie respiration enregistrée. Il n'est présent que pendant la course et après les coups, jamais dans la voiture.</li><li style="display:list-item;border:0;padding:2px 0">Le volume est plus bas, et un même cri de zombie ne passe jamais deux fois de suite.</li><li style="display:list-item;border:0;padding:2px 0">Tirs, recharges, pas et chocs sont placés sur l'image où l'action se voit.</li></ul>
{bloc('50',f'La version longue, {round(d)} secondes',"<p>L'hôpital, les toits, la M249, puis la voiture. Elle traverse la horde, s'éloigne dans la rue, et l'image coupe au noir avant le logo et la date.</p>")}
{bloc('30','La vidéo de 30 secondes',"<p>Les images ne changent pas, avec la fin au M870. Seuls les sons sont refaits.</p>")}
<h2>Fichiers pour Vegas</h2><p>Ils sont sur ton PC, dans « trailer\\A REGARDER\\POV armes V2 » : les vidéos avec et sans son, les sons en WAV et les deux listes. Les versions précédentes sont toujours dans « trailer\\A REGARDER ».</p>
</main></body></html>'''
open('page/index.html','w',encoding='utf8').write(p); print(len(p))
