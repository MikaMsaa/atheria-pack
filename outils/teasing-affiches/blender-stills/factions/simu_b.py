from simu_paf4 import *
import re
src=open('simu_run_paf4.py').read(); ns={}; exec(src.split('for n,F')[0],ns); H=ns['H']; S=ns['S']
best=[]
for x in(.7,.9,1.1,1.3,1.5,1.7):
  for y in(-17.0,-17.4):
    for h in(1.5,1.8,2.1):
      ci=(1.5,-10.6,h-.5); g=simu(H,(x,y,h),ci,24,16,9,S+'t.png',w=400); best.append((min(q[1] for q in g),sum(q[1] for q in g),x,y,h,[q[:2] for q in g if q[1]<98]))
for b in sorted(best,key=lambda b:-b[1])[:8]: print(b)
