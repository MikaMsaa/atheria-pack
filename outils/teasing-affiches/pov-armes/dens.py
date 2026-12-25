import re
for v in('50','30'):
    s=open(f'LISTE-SONS-{v}s-V2.txt',encoding='utf-8-sig').read(); R=re.findall(r'n° (\d+)\s+(\d\d):(\S+) à (\d\d):(\S+)\s+(.*?)\s+\[(.*?)\]',s); n=[0]*700; vx=[]
    for _,a,b,c,d,q,k in R:
        if re.search('zombie|grogn|horde|râle|^cri',q): vx.append(k)
        if re.search('^tir|pluie|moteur',q): continue
        for f in range(int((int(a)*60+float(b))*10),int((int(c)*60+float(d))*10)+1): n[f]+=1
    L=max(i for i,x in enumerate(n) if x); print(v,len(R),'sons ; simultanes moyenne %.1f max %d'%(sum(n[:L])/L,max(n)),[max(n[i:i+10]) for i in range(0,L,10)],'voix',len(vx),'repetees de suite',sum(a==b for a,b in zip(vx,vx[1:])))
