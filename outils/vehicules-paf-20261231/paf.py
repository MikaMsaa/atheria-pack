import sys; sys.path.insert(0,sys.argv[1]); from rendu import *
import json,re
from PIL import ImageDraw
OUT='C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/vehicules-paf-20261231/'
Z=jar('SVMP*'); A=jar('atheria-vehicules*'); NZ=set(Z.namelist())
cam=Image.open(io.BytesIO(A.read('assets/atheriavh/textures/vehicles/camion_paf.png'))).convert('RGBA')
im=Image.open(io.BytesIO(Z.read('assets/svmp/textures/vehicles/citadelpolice.png'))).convert('RGBA'); px=im.load()
OX,OY=80,220; BLEU=(28,48,104,255); BL=(240,242,245,255); RG=(196,32,40,255); NO=(0,0,0,255)
def out(p): return max(p[:3])<8
def rect(x0,y0,x1,y1,c):
    for x in range(x0,x1+1):
        for y in range(y0,y1+1):
            for yy in (y,257-y):
                if not out(px[OX+x,OY+yy]): px[OX+x,OY+yy]=c
SOMBRE=(22,22,22,255)
def band():
    m=Image.new('L',(355,250)); ImageDraw.Draw(m).polygon([(99,57),(110,47),(228,47),(236,54),(257,54),(265,47),(284,47),(297,61),(125,61)],fill=255); return m.load()
# 1) efface les textes d'origine
rect(20,72,25,128,SOMBRE); rect(33,108,35,128,BL); rect(105,96,118,128,BL); rect(236,104,247,128,SOMBRE); rect(281,102,303,128,SOMBRE); rect(317,108,322,128,SOMBRE); rect(126,37,216,42,SOMBRE); rect(224,68,247,84,BL); [px.__setitem__((OX+x,OY+yy),BL) for x in range(219,225) for y in range(66,85) for yy in (y,257-y) if max(px[OX+x,OY+yy][:3])in range(8,40)]
b=band()
for x in range(355):
    for y in range(47,62):
        if b[x,y]:
            for yy in (y,257-y):
                if not out(px[OX+x,OY+yy]): px[OX+x,OY+yy]=BL
# 2) carrosserie bleue (tout le sombre du plan, traits noirs gardes)
for x in range(OX,OX+355):
    for y in range(OY+18,OY+240):
        p=px[x,y]
        if p[3]>200 and 8<=max(p[:3])<40 and max(p[:3])-min(p[:3])<6: px[x,y]=BLEU
        elif p[3]>200 and min(p[:3])>235: px[x,y]=BL
# 3) lisere rouge sur le bas de la bande et le capot
for x in range(355):
    for y in (59,60):
        if y<62 and b[x,y]:
            for yy in (257-y,y) :
                if px[OX+x,OY+yy]==BL: px[OX+x,OY+yy]=RG
def txt(s,sx,sy,c):
    G={'P':'1111 1001 1111 1000 1000','A':'1111 1001 1111 1001 1001','F':'1111 1000 1110 1000 1000'} if sx>1 else {'P':'111 101 111 100 100','O':'111 101 101 101 111','L':'100 100 100 100 111','I':'1 1 1 1 1','C':'111 100 100 100 111','E':'111 100 110 100 111','A':'010 101 111 101 101','U':'101 101 101 101 111','X':'101 101 010 101 101','F':'111 100 110 100 100','R':'110 101 110 101 101','N':'111 101 101 101 101','T':'111 010 010 010 010','S':'111 100 111 001 111',' ':'0 0 0 0 0'}
    g=[G[k].split() for k in s]; w=sum(len(k[0])+1 for k in g)-1; t=Image.new('RGBA',(w,5),(0,0,0,0)); x=0
    for k in g:
        for j,r in enumerate(k):
            for i,q in enumerate(r):
                if q=='1': t.putpixel((x+i,j),c)
        x+=len(k[0])+1
    return t.resize((w*sx,5*sy),0)
def pose(t,cx,cy): im.alpha_composite(t,(OX+cx-t.width//2,OY+cy-t.height//2))
co=cam.crop((128,32,160,64)); R=co.convert('RGB'); 
def cocarde(d):
    c=co.resize((d*4,d*4),1); m=Image.new('L',(d*4,d*4)); ImageDraw.Draw(m).ellipse((1,1,d*4-2,d*4-2),fill=255); c.putalpha(m); return c.resize((d,d),1)
paf=txt('PAF',3,2,BLEU)
pose(paf,162,205); pose(paf.rotate(180),162,53)
c=cocarde(14); pose(c,236,257-76); pose(c.rotate(180),236,76)
pose(txt('PAF',4,3,BLEU).rotate(-90,expand=True),109,129); pose(cocarde(14).rotate(-90),52,129)
pose(txt('PAF',4,3,BL).rotate(90,expand=True),292,129); pose(txt('POLICE',1,1,BL).resize((44,10),0).rotate(90,expand=True),242,129)
s=txt('POLICE AUX FRONTIERES',1,1,BL); pose(s,171,218); pose(s.rotate(180),171,39)
pose(txt('POLICE',1,1,BL).rotate(-90,expand=True),23,129)
im.save(OUT+'citadel_paf.png'); im.crop((OX,OY,OX+355,OY+250)).resize((1420,1000),0).save(sys.argv[1]+'/paf_tex.png')
def part(n):
    for f in sorted(NZ,key=len,reverse=True):
        b=f.split('/')[-1][:-5]
        if '/jsondefs/parts/' in f and f.endswith('.json') and n.startswith(b): j=json.loads(Z.read(f).decode('utf-8-sig')); break
    else: return None
    p=f.split('/')[1]; m=(j['general'].get('modelName') or b); o=f'assets/{p}/objmodels/parts/{m}.obj'; t=f'assets/{p}/textures/parts/{n}.png'
    if o not in NZ or t not in NZ: print('sans modele',n,o in NZ,t in NZ,j['general']); return None
    q=obj(Z.read(o).decode('utf8','replace')); print(n,q[0].min(0),q[0].max(0)); return q,tex(Z.read(t))
car=obj(Z.read('assets/svmp/objmodels/vehicles/citadelp.obj').decode('utf8','replace')); T=tex(OUT+'citadel_paf.png')
def voit(z0=0,x0=0):
    L=[(car,T,(x0,0,z0),False)]
    for n,ps in (('citadelwheelwhite',[(1.01764,0,0,0),(-1.01764,0,0,1),(.948584,0,2.82477,0),(-.948584,0,2.82477,1)]),('lightbarcitadel',[(0,1.15817,.399126,0)]),('citadelseat',[(.465293,-.22638,.9579,0),(-.465293,-.22638,.9579,0)])):
        q=P[n]
        if q: L+=[(q[0],q[1],(x0+a,b_,z0+c_),bool(f)) for a,b_,c_,f in ps]
    return L
P={n:part(n) for n in ('citadelwheelwhite','lightbarcitadel','citadelseat')}
S=Image.new('RGB',(1100,1240)); S.paste(rendu(voit(),35,18,dist=7,centre=(0,.3,1.35)),(0,0)); S.paste(rendu(voit(),215,18,dist=7,centre=(0,.3,1.35)),(0,620)); S.save(OUT+'essai-citadel-paf.png')

# convoi : une devant, une derriere le camion
ct=A.read('assets/atheriavh/objmodels/vehicles/camion_paf.obj').decode('utf8','replace'); CO=obj(ct); print('camion',CO[0].min(0),CO[0].max(0))
cj=json.loads(A.read('assets/atheriavh/jsondefs/vehicles/camion_paf.json').decode('utf-8-sig')); rp=[q for q in cj['parts'] if any('wheel' in x for x in q.get('types',[]))]; print([(q['pos'],q.get('rot'),q.get('defaultPart')) for q in rp])
MT=jar('MTS Official*'); W=[n for n in MT.namelist() if 'wheellarge' in n.lower() and (n.endswith('.obj') or '/textures/parts/' in n)]; print(W)
wo=[n for n in W if n.endswith('wheellarge.obj')] or [n for n in W if n.endswith('.obj')]
wq=obj(MT.read(wo[0]).decode('utf8','replace')); wt=tex(MT.read('assets/mtsofficialpack/textures/parts/wheellarge.png')); print(wo[0],wq[0].min(0),wq[0].max(0)); ry=-wq[0].min(0)[1]
def cam_(z0):
    dy=ry-.344; L=[(CO,np.array(cam,float),(0,dy,z0),False)]
    return L+[(wq,wt,(q['pos'][0],q['pos'][1]+dy,z0+q['pos'][2]),bool(q.get('rot'))) for q in rp]
ms=voit(7.6)+cam_(0)+voit(-9.6)
rendu(ms,48,17,w=1600,h=800,ss=2,dist=25,fov=30,centre=(0,.7,.3)).save(OUT+'essai-convoi-paf.png')
