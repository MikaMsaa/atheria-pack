import sys; from simu_paf4 import *
S='C:/Users/El-Afdal/AppData/Local/Temp/claude/s/527035709457/scratchpad/'
def rang(p,xs,y,h): return [(p+str(i),x,y,h) for i,x in enumerate(xs)]
H=[('PAX',0,-1.85,0),('ray',-1.1,-1.4,0),('kay',1.1,-1.4,0)]+rang('a',(-3.1,-2.12,2.12,3.1),-.7,0)+rang('b',(-2.8,-1.68,-.56,.56,1.68,2.8),.5,.7)+rang('c',(-2.3,-1.38,-.46,.46,1.38,2.3),1.55,1.4)
Vt=[('PAX',0,-1.8,0),('ray',-.76,-1.35,0),('kay',.76,-1.35,0)]+rang('a',(-1.58,1.58),-.75,0)+rang('b',(-1.76,-.88,0,.88,1.76),.1,.68)+rang('c',(-1.76,-.88,0,.88,1.76),1.05,1.36)+rang('d',(-1.32,-.44,.44,1.32),2.0,2.04)
for n,F,cam,ci,l,rx,ry in (('AH',H,tele(34,4,.5),(1.5,-10.6,1.55),138*34/30,16,9),('BH',H,(.5,-16.3,1.5),(1.5,-10.6,1.6),24,16,9),('AV',Vt,tele(34,4,.5),(1.5,-10.6,2.0),132*34/30,9,16),('BV',Vt,(1.5,-16.5,1.9),(1.5,-10.6,2.2),24,9,16)):
    g=simu(F,cam,ci,l,rx,ry,S+n+'.png'); print(n,[q for q in g if q[1]<97 or abs(q[3])>.86 or abs(q[4])>.64])
from PIL import Image
I=[Image.open(S+n+'.png') for n in('AH','BH','AV','BV')]; P=Image.new('RGB',(560*2+20,315+560+10)); P.paste(I[0],(0,0)); P.paste(I[1],(580,0)); P.paste(I[2],(100,325)); P.paste(I[3],(680,325)); P.save(S+'simu.png')
