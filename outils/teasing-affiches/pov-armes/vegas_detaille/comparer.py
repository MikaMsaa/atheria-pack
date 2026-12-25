# rendu Vegas contre modele sec et contre le mixage livre
import sys; sys.path.insert(0,'vegas_detaille'); from lire import *
import subprocess,re
y,_=lire('vegas_detaille/controle.wav'); m=np.fromfile('vegas_detaille/modele_sec.f32',np.float32).reshape(-1,2); r,_=lire('../../../trailer/A REGARDER/POV armes V2/POV longue V2 - bruitages.wav'); n=min(len(y),len(m),len(r)); print('longueurs',len(y),len(m),len(r),'crete Vegas %.3f'%np.abs(y).max()); y,m,r=y[:n],m[:n],r[:n]
db=lambda a:10*np.log10((a**2).mean()+1e-12); print('Vegas-modele sec %.1f dB sous le signal'%(db(m)-db(y-m)),'| niveaux Vegas %.1f livre %.1f modele sec %.1f'%(db(y),db(r),db(m)))
w=2400; E=lambda a:10*np.log10((a[:n//w*w]**2).sum(1).reshape(-1,w).mean(1)+1e-9); d=E(y)-E(r); ok=E(r)>-50; print('enveloppe 50 ms : ecart median %.1f dB, 90%% sous %.1f, max %.1f a %.2f s, correlation %.3f'%(np.median(d[ok]),np.percentile(np.abs(d[ok]),90),np.abs(d*ok).max(),np.abs(d*ok).argmax()/20,np.corrcoef(E(y),E(r))[0,1]))
T=[0,134,242,370,520,722,1448,1589,1811,2604,2756]; print('par plan (Vegas - livre, dB) :',[round(db(y[a*800:b*800])-db(r[a*800:b*800]),1) for a,b in zip(T,T[1:])])
for f in('vegas_detaille/controle.wav','../../../trailer/A REGARDER/POV armes V2/POV longue V2 - bruitages.wav'):
    t=subprocess.run(['../../ffmpeg/bin/ffmpeg.exe','-hide_banner','-nostdin','-i',f,'-af','ebur128=peak=true','-f','null','-'],capture_output=True).stderr.decode('utf8','ignore'); t=t[t.rfind('Summary'):]; print(re.search(r'I:\s+(\S+)',t)[1],'LUFS, crete',re.search(r'Peak:\s+(\S+)',t)[1])
