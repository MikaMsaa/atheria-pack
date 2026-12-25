import glob,os
from PIL import Image
F=sorted(f for f in glob.glob('essais/grade8/f/*_retouche.jpg')); H=[f for f in F if '16x9' in f]; V=[f for f in F if '9x16' in f]
W=Image.new('RGB',(1800,674+600))
for i,f in enumerate(H): W.paste(Image.open(f).convert('RGB').resize((600,337)),(i%3*600,i//3*337))
for i,f in enumerate(V): W.paste(Image.open(f).convert('RGB').resize((300,533)),(i*300,680))
W.save(os.path.join(os.environ['LOCALAPPDATA'],r'Temp\claude\s\387773338775\scratchpad\g.png')); print([os.path.basename(f) for f in H+V])
