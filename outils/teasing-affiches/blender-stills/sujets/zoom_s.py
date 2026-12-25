import sys
from PIL import Image
d,k=sys.argv[1],int(sys.argv[2])/1280
f=lambda n,b:Image.open(d%n).convert('RGB').crop([int(v*k) for v in b])
L=[f('superA_16x9',(340,290,640,490)),f('superB_16x9',(560,290,860,490)),f('superA_9x16',(40,600,400,840)),f('superB_9x16',(260,600,620,840))]
o=Image.new('RGB',(1840,1230))
for i,x in enumerate(L): o.paste(x.resize((910,607),Image.LANCZOS if k>1 else 0),((i%2)*920,(i//2)*615))
o.save('essais/zoom.png')
