# compare chaque clip (a ses points d'entree) a la video livree, image par image
import json,subprocess,re
from concurrent.futures import ThreadPoolExecutor
FF='../../ffmpeg/bin/ffmpeg.exe'; L='../../../trailer/A REGARDER/POV armes V2/'
def v(e):
    f,_,o,n,t=e; r=subprocess.run([FF,'-nostdin','-hide_banner','-i',L+f'Vegas/medias/plans/{f}.mp4','-i',L+'POV longue V2 - 16x9 IMAGE SEULE.mp4','-lavfi',f'[0:v]trim=start_frame={o}:end_frame={o+n},setpts=N/60/TB,setparams=colorspace=bt709:range=tv[a];[1:v]trim=start_frame={t}:end_frame={t+n},setpts=N/60/TB,setparams=colorspace=bt709:range=tv[b];[a][b]psnr=stats_file=-','-f','null','-'],capture_output=True,text=True,stdin=subprocess.DEVNULL)
    p=[99. if x=='inf' else float(x) for x in re.findall(r'psnr_avg:(\S+)',r.stdout)]; return f'{f} {len(p)}/{n} images, PSNR min {min(p):.1f} moy {sum(p)/len(p):.1f}'
with ThreadPoolExecutor(3) as x: print(*x.map(v,json.load(open('vegas_longue/evenements.json',encoding='utf8'))),sep='\n')
