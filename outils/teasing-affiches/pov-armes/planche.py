import sys
from PIL import Image,ImageDraw
idf,sous,n=sys.argv[1],2,int(sys.argv[2]); fs=[round(1+k*(n-3)/23) for k in range(24)]
im=Image.new('RGB',(1920,1620))
for i,f in enumerate(fs):
    a=Image.open(f'sortie/vid_{idf}_%05d.png'%(f*sous)).convert('RGB').resize((480,270)); im.paste(a,((i%4)*480,(i//4)*270)); ImageDraw.Draw(im).text(((i%4)*480+4,(i//4)*270+4),'%d %.2fs'%(f,f/60),fill='yellow')
im.save('sortie/planche_%s.jpg'%idf,quality=90)
