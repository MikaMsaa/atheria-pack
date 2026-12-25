import subprocess,numpy as np,json
FF='../../ffmpeg/bin/ffmpeg.exe'; L='../../../trailer/A REGARDER/POV armes V2/'
def vid(p): return np.frombuffer(subprocess.run([FF,'-nostdin','-v','error','-i',p,'-an','-vf','scale=160:90:flags=area,format=gray','-fps_mode','passthrough','-f','rawvideo','-'],capture_output=True,check=True,stdin=subprocess.DEVNULL).stdout,np.uint8).reshape(-1,90,160).astype(np.float32)
def son(p): return np.frombuffer(subprocess.run([FF,'-nostdin','-v','error','-i',p,'-f','f32le','-ac','2','-ar','48000','-'],capture_output=True,check=True,stdin=subprocess.DEVNULL).stdout,np.float32).reshape(-1,2)
a=vid('vegas_longue/controle.mp4'); b=vid(L+'POV longue V2 - 16x9 IMAGE SEULE.mp4'); print('images',len(a),len(b))
nz=lambda x:(x-x.mean())/(x.std()+1)
E=json.load(open('vegas_longue/evenements.json',encoding='utf8'))
for f,_,_,n,t in E:
    d=[]; c=[]
    for k in range(len(a)):
        g=int(k*60*1001/24000+1e-6)
        if t+4<=g<t+n-4: s=[np.abs(nz(a[k])-nz(b[g+q])).mean() for q in range(-3,4)]; d.append(int(np.argmin(s))-3); c.append(s[3])
    print(f,'images comparees',len(d),'decalages',{q:d.count(q) for q in sorted(set(d))},'decalage median',np.median(d),'ecart a 0: %.3f'%np.mean(c))
x=son('vegas_longue/controle.wav'); y=son(L+'POV longue V2 - bruitages.wav'); n=min(len(x),len(y)); print('son',len(x),len(y),'ecart max',np.abs(x[:n]-y[:n]).max(),'gain',(x[:n]*y[:n]).sum()/(y[:n]**2).sum())
