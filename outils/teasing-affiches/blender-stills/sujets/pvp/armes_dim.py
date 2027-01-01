# profils des armes TaCZ (sans Blender) : poignee, garde-main, bouche, crosse en px du jeu + dessin de cote
import json,re,math,sys
import numpy as np
from PIL import Image,ImageDraw
G='../../../../../instances/Atheria/minecraft/tacz/tacz_default_gun/assets/tacz/'
EX=re.compile(r'^(camera|views|lefthand|righthand|positioning2?|mag_extended_\d+|oem_.*|ar_stock_adapter|additional_magazine|bullet_in_barrel|bullet|bullet_in_mag|mount|constraint|muzzle_flash|shell|.*_pos|ground|fixed|thirdperson_hand|.*_view)$',re.I)
def lire(a):
    g=json.load(open(G+f'geo_models/gun/{a}_geo.json',encoding='utf8'))['minecraft:geometry'][0]; B={b['name']:b for b in g['bones']}
    t=re.sub(r'//[^\n]*','',open(G+f'display/guns/{a}_display.json',encoding='utf8').read())
    try: k=json.loads(t)['transform']['scale']['thirdperson'][0]
    except Exception as e: k=.6
    return B,k
def ch(B,n):
    o=[]
    while n in B: o.append(n); n=B[n].get('parent')
    return o
if __name__=='__main__':
    L=sys.argv[1:]; W=900; im=Image.new('RGB',(W,190*len(L)),'white'); d=ImageDraw.Draw(im)
    for i,a in enumerate(L):
        B,k=lire(a); g=B['thirdperson_hand']['pivot'] if 'thirdperson_hand' in B else[0,0,0]; S=16; ox,oy=330,190*i+80
        X=lambda y,z:(ox-(z-g[2])*k*S,oy-(y-g[1])*k*S)
        for n,b in B.items():
            if any(EX.search(q) for q in ch(B,n)): continue
            hg='handguard' in ' '.join(ch(B,n)).lower()
            for c in b.get('cubes',[]):
                o,s=c['origin'],c['size']; p=X(o[1]+s[1],o[2]+s[2]); q=X(o[1],o[2]); d.rectangle([min(p[0],q[0]),min(p[1],q[1]),max(p[0],q[0]),max(p[1],q[1])],outline=(200,60,60) if hg else (90,90,90))
        d.ellipse([ox-5,oy-5,ox+5,oy+5],fill='blue')
        for n in('muzzle_pos','stock_pos','lefthand_pos','righthand_pos','lefthand','righthand','grip_pos'):
            if n in B: v=B[n]['pivot']; p=X(v[1],v[2]); d.text(p,n[:7],fill='green'); 
        for t in range(-10,25): d.line([ox+t*S*2,oy+80,ox+t*S*2,oy+(86 if t%5 else 95)],fill='black')
        d.text((5,190*i+5),f'{a} k={k:.2f} (graduation 2 px)',fill='black')
    im.save('essais/armes.png')
