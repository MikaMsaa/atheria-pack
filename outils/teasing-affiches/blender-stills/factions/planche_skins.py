import sys
from PIL import Image,ImageDraw
def av(p):
    s=Image.open(p).convert('RGBA'); o=Image.new('RGBA',(16,32),(0,0,0,0)); W3=s.getpixel((55,20))[3]==0 and s.getpixel((54,25))[3]==0
    a=3 if W3 else 4
    def c(x,y,w,h,X,Y):
        q=s.crop((x,y,x+w,y+h)); o.alpha_composite(q,(X,Y))
    for L in (0,1):
        c(8+32*L,8,8,8,4,0); c(20,20+16*L,8,12,4,8); c(44,20+16*L,a,12,4-a,8)
        c(36+16*L,52,a,12,12,8); c(4,20+16*L,4,12,4,20); c(20-16*L,52,4,12,8,20)
    return o.resize((128,256),0)
P=sys.argv[2:]; n=10; im=Image.new('RGB',(n*140,((len(P)+n-1)//n)*285),(90,90,95)); d=ImageDraw.Draw(im)
for i,p in enumerate(P):
    q=av(p); X,Y=i%n*140+6,i//n*285+4; im.paste(q,(X,Y),q); d.text((X,Y+260),p.split('/')[-1][:-4][:22],fill='white')
im.save(sys.argv[1])
