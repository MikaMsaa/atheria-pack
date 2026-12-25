# milieu de chaque plan contre la video livree + planche des marges (1re image, juste avant l'entree, entree, sortie, derniere)
import json,subprocess,re
from concurrent.futures import ThreadPoolExecutor
FF='../../ffmpeg/bin/ffmpeg.exe'; L='../../../trailer/A REGARDER/POV armes V2/'; E=json.load(open('vegas_detaille/plans.json',encoding='utf8'))
def v(e):
    f,_,o,n,t,h=e; r=subprocess.run([FF,'-nostdin','-hide_banner','-i',L+f'Vegas/medias/plans_marges/{f}.mp4','-i',L+'POV longue V2 - 16x9 IMAGE SEULE.mp4','-lavfi',f'[0:v]split[x][y];[y]nullsink;[x]trim=start_frame={o}:end_frame={o+n},setpts=N/60/TB,setparams=colorspace=bt709:range=tv[a];[1:v]trim=start_frame={t}:end_frame={t+n},setpts=N/60/TB,setparams=colorspace=bt709:range=tv[b];[a][b]psnr=stats_file=-','-f','null','-'],capture_output=True,text=True,stdin=subprocess.DEVNULL)
    p=[99. if x=='inf' else float(x) for x in re.findall(r'psnr_avg:(\S+)',r.stdout)]; N=int(subprocess.run([FF.replace('ffmpeg.exe','ffprobe.exe'),'-v','error','-count_packets','-select_streams','v','-show_entries','stream=nb_read_packets','-of','csv=p=0',L+f'Vegas/medias/plans_marges/{f}.mp4'],capture_output=True,text=True).stdout)
    z=[0,max(0,o-1),o,o+n-1,N-1]
    for j,k in enumerate(z): subprocess.run([FF,'-nostdin','-y','-v','error','-ss',f'{(k-.5)/60 if k else 0:.5f}','-i',L+f'Vegas/medias/plans_marges/{f}.mp4','-frames:v','1','-vf','scale=384:216',f'vegas_detaille/m_{f}_{j}.png'],stdin=subprocess.DEVNULL)
    return f'{f} {len(p)}/{n} images utiles, total {N} (attendu {o+n+h}), PSNR min {min(p):.1f} (image {p.index(min(p))}) moy {sum(p)/len(p):.1f}' if p else f+' '+r.stderr[-300:]
with ThreadPoolExecutor(3) as x: print(*x.map(v,E),sep='\n')
from PIL import Image; import os
S=Image.new('RGB',(384*5,216*10))
for i,e in enumerate(E[:10]):
    for j in range(5): S.paste(Image.open(f'vegas_detaille/m_{e[0]}_{j}.png'),(384*j,216*i))
S.save('vegas_detaille/planche.jpg',quality=85); [os.remove(f'vegas_detaille/m_{e[0]}_{j}.png') for e in E for j in range(5)]
