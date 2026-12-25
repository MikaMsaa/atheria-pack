# monter_v2.py 50|30 : V2 du 19/12. 30 = image inchangee, son V2. 50 = voiture jusqu'au bout, plan exterieur, noir, titre.
import sys,os,json,subprocess
V=sys.argv[1]; FF='../../ffmpeg/bin/ffmpeg.exe'; SR='48000'; au=['-f','f32le','-ar',SR,'-ac','2','-i',f'sortie/son{V}_v2.f32']; run=lambda c:subprocess.run([FF,'-nostdin','-y','-v','error']+c,check=True,stdin=subprocess.DEVNULL)
M=json.load(open('montage_v2.json',encoding='utf8'))[V]; A=['-c:a','aac','-b:a','256k','-movflags','+faststart']
for v in('16x9','9x16'):
    o=f'pov{V}_{v}_son2.mp4'
    if V=='30': run(['-i',f'pov30_{v}_muet.mp4']+au+['-map','0:v','-map','1:a','-c:v','copy']+A+['-shortest',o])
    else:
        C=M['cut']; inp=[]; f=[]; n=0; T=0; P=[]; col='format=yuv420p,setsar=1,fps=60'; vert=v=='9x16'
        for k,c in enumerate(C):
            N=c[2]-c[1]-(10 if c[0]=='r30b_chute' else 0)-(3 if c[0]=='SUITE_voiture' else 0); w,h=(1080,1920) if vert else (1920,1080); x=-85 if c[0]=='SUITE_parkour' else M.get('crop_ext',10) if c[0]=='EXT' else 10
            X=f'(iw-608)/2+{x}' if c[0]!='EXT' else "'1920*(0.27+0.18*clip((t-1.05)/0.75,0,1)*clip((t-1.05)/0.75,0,1)*(3-2*clip((t-1.05)/0.75,0,1)))-304'"
            rec=f"crop=608:1080:{X}:0,scale=1080:1920:flags=lanczos," if vert else ''
            if c[0]=='VIDE': f.append(f'color=black:s={w}x{h}:r=60:d={N/60:.5f},trim=end_frame={N},{col}[v{k}]')
            elif c[0]=='TITRE': inp+=['-framerate','60','-i',f"sortie/carton_{'vertical' if vert else 'large'}/f_%04d.png"]; f.append(f'[{n}:v]trim=end_frame={N},setpts=PTS-STARTPTS,{col}[v{k}]'); n+=1
            elif c[0]=='EXT': inp+=['-i',f"masters/{M['id_ext']}.mp4"]; f.append(f"[{n}:v]trim=start_frame={c[1]}:end_frame={c[2]},setpts=PTS-STARTPTS,curves=master='0/0 0.05/0.075 0.15/0.24 0.35/0.52 0.7/0.84 1/1',eq=saturation=1.1,{rec}{col}[v{k}]"); n+=1
            else: src='suite_voiture.mp4' if c[0]=='SUITE_voiture' else f'sortie/seg50_{k:02d}.mp4'; inp+=['-i',src]; f.append(f'[{n}:v]trim=end_frame={N},setpts=PTS-STARTPTS,{rec}{col}[v{k}]'); n+=1
            T+=N
        fc=';'.join(f)+';'+''.join(f'[v{k}]' for k in range(len(C)))+f'concat=n={len(C)}:v=1:a=0[v]'
        run(inp+au+['-filter_complex',fc,'-map','[v]','-map',f'{n}:a','-c:v','libx264','-preset','slow','-crf','16','-pix_fmt','yuv420p','-r','60']+A+['-t',f'{T/60:.4f}',o])
        run(['-i',o,'-an','-c:v','copy','-movflags','+faststart',f'pov50_{v}_muet_son2.mp4']); print(o,T,'images')
    run(['-i',o,'-c:v','libx264','-preset','slow','-crf','22','-maxrate','4700k','-bufsize','9M','-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',f'page/pov{V}-{v}-v2.mp4']); print(o,os.path.getsize(o)>>20,'Mo, page',os.path.getsize(f'page/pov{V}-{v}-v2.mp4')>>20)
