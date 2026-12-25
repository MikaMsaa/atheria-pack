from lire import *
y,sr=lire('sonde_rendu.wav'); y=np.r_[np.zeros((200,2)),y]; x,_=lire('sonde.wav'); x=x[:,0]; print(y.shape,sr)
def q(i,ref,lab):
    a=int(i*1.5*sr)+200; z=y[a-200:a+sr+200]; L=len(ref)
    for c in(0,1):
        best=max(((z[200+d:200+d+L,c]@ref)/(ref@ref),d) for d in range(-150,150)); g,d=best; r=z[200+d:200+d+L,c]-g*ref; print(i,lab,'can',c,'gain %.4f dec %d residu %.1f dB'%(g,d,10*np.log10((r@r)/max(1e-12,g*g*(ref@ref)))))
B=sr; r8=lambda o:np.interp(o*sr+np.arange(B)*.8,np.arange(len(x)),x); t=np.arange(B)
q(0,x[:B],'neutre'); q(1,x[:B],'gain .5')
for i in(2,3,4): q(i,r8(0),'vitesse .8')
q(5,r8(.5),'vitesse .8, offset 500 ms media'); q(5,r8(.4),'offset 500 ms evt'); q(6,x[:B],'pan env .5'); q(7,x[:B],'PanX .5'); q(9,x[:B],'norm 3')
f=np.clip((B-t)/(B/2),0,1); q(8,x[:B]*f**2,'fondu Fast u^2'); q(8,x[:B]*(1-(1-f)**2),'fondu Fast 1-(1-u)^2')
p=16*sr+200
while p+3*sr<len(y):
    z=y[p:p+3*sr]; s=np.abs(z[:400]).max(0); k=int(np.abs(z[:400,0]).argmax()); w=z[k+5:]; e=(w**2).sum(0); ec=np.cumsum((w**2).sum(1)); t60=np.searchsorted(ec,.999*ec[-1])/sr; print(p/sr,'sec %.3f'%(s[0]/.9),'mouille/sec %.1f dB'%(10*np.log10(e.mean()/max(s[0]**2,1e-12))),'99.9%% en %.2f s'%t60); p+=3*sr
