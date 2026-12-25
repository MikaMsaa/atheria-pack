# monter_test.py <id> <image de la recharge> <sous> : images -> mp4 60 i/s + sons TacZ places aux temps de l'animation. N'efface rien.
import sys,json,subprocess,glob
idf,i0,S=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
anim=sys.argv[4] if len(sys.argv)>4 else 'reload_empty'; arme=sys.argv[5] if len(sys.argv)>5 else 'ak47'
FF='../../ffmpeg/bin/ffmpeg.exe'; G='../../../instances/Atheria-test-accueil/minecraft/tacz/tacz_default_gun/assets/tacz/'
n=len(glob.glob(f'sortie/vid_{idf}_*.png')); d=n/S/60
ev=json.load(open(G+f'animations/{arme}.animation.json',encoding='utf-8'))['animations'][anim]['sound_effects']
inp=['-framerate',str(60*S),'-i',f'sortie/vid_{idf}_%05d.png']; fl=[]; lab=''
for k,(t,e) in enumerate(sorted(ev.items(),key=lambda x:float(x[0])),1):
    inp+=['-i',G+'tacz_sounds/'+e['effect'].split(':')[-1]+'.ogg']; ms=int((i0/60+float(t))*1000)
    fl.append(f'[{k}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay={ms}|{ms}[s{k}]'); lab+=f'[s{k}]'
k+=1; inp+=['-f','lavfi','-i',f'anoisesrc=color=brown:amplitude=0.03:duration={d}']
fl.append(f'[{k}:a]aformat=sample_rates=48000:channel_layouts=stereo,lowpass=f=220[amb]')
fl.append(f'{lab}[amb]amix=inputs={k}:normalize=0,alimiter=limit=0.9,atrim=0:{d}[a]')
v=f"[0:v]tmix=frames={S},select='eq(mod(n\\,{S})\\,{S-1})',setpts=N/60/TB[v]" if S>1 else '[0:v]null[v]'
subprocess.run([FF,'-y','-v','error',*inp,'-filter_complex',';'.join([v]+fl),'-map','[v]','-map','[a]','-r','60','-c:v','libx264','-preset','slow','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',f'{idf}.mp4'],check=True)
print(idf,n,'images',d,'s')
