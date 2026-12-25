# menage.py <prise> ... : sortie/vid_<prise>_NNNNN.png -> masters/<prise>.mp4 (H.264 crf 10), verification (nombre d'images lues + ecart sur 12 images), PUIS suppression des PNG de cette prise.
# Accord de Mika du 18/12 17:11Z : « Oui, et auto ensuite » (supprimer les images brutes une fois chaque video encodee et verifiee).
import sys,os,re,subprocess,time,numpy as np
from PIL import Image
B='../../ffmpeg/bin/'; J=open('menage-png-1812.log','a',encoding='utf-8')
def log(*a): m=time.strftime('%d/%m %H:%M:%S ')+' '.join(map(str,a)); print(m,flush=True); J.write(m+'\n'); J.flush()
tot=0
for p in sys.argv[1:]:
    R=re.compile(r'vid_'+re.escape(p)+r'_(\d{5})\.png$'); N=sorted(int(R.match(f)[1]) for f in os.listdir('sortie') if R.match(f))
    if not N: log(p,'aucune image'); continue
    if N!=list(range(N[0],N[0]+len(N))): log(p,'GARDE : numeros manquants'); continue
    W,H=Image.open(f'sortie/vid_{p}_{N[0]:05d}.png').size; m=f'masters/{p}.mp4'; src=f'sortie/vid_{p}_%05d.png'
    if not os.path.exists(m):
        r=subprocess.run([B+'ffmpeg.exe','-y','-v','error','-framerate','60','-start_number',str(N[0]),'-i',src,'-c:v','libx264','-preset','medium','-crf','10','-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',m+'.part.mp4'],capture_output=True,text=True)
        if r.returncode: log(p,'GARDE : encodage',r.stderr[-200:]); continue
        os.replace(m+'.part.mp4',m)
    n=subprocess.run([B+'ffprobe.exe','-v','error','-count_frames','-select_streams','v','-show_entries','stream=nb_read_frames','-of','csv=p=0',m],capture_output=True,text=True).stdout.strip().strip(',')
    ks=sorted({round(i*(len(N)-1)/11) for i in range(12)}); b=subprocess.run([B+'ffmpeg.exe','-v','error','-i',m,'-vf',"select='"+'+'.join(f'eq(n\\,{k})' for k in ks)+"',scale=in_color_matrix=bt709:in_range=tv",'-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    I=np.frombuffer(b,np.uint8)
    if n!=str(len(N)) or len(I)!=len(ks)*W*H*3: log(p,'GARDE : images lues',n,'attendues',len(N)); continue
    I=I.reshape(-1,H,W,3); e=max(float(np.abs(I[i].astype(np.int16)-np.asarray(Image.open(f'sortie/vid_{p}_{N[k]:05d}.png').convert('RGB'),np.int16)).mean()) for i,k in enumerate(ks))
    if e>2.5: log(p,'GARDE : ecart moyen',round(e,2),'/255'); continue
    o=0
    for k in N: f=f'sortie/vid_{p}_{k:05d}.png'; o+=os.path.getsize(f); os.remove(f)
    tot+=o; log(p,f'{len(N)} images verifiees (ecart max {e:.2f}/255), PNG supprimes, {o/1e9:.2f} Go liberes, copie {os.path.getsize(m)/1e6:.0f} Mo')
log(f'TOTAL {tot/1e9:.2f} Go liberes')
