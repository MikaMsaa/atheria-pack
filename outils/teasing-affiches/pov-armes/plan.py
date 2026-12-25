import sys
A=sys.argv; src=open('outils/teasing-affiches/pov-armes/pieces.py',encoding='utf-8').read(); exec(src[:src.index("for nom,x0")])
cx,y,cz=map(int,A[1:4]); r=int(A[4]) if len(A)>4 else 12
air=('minecraft:air','minecraft:cave_air','minecraft:light'); leg={}
sym=iter('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789')
print('x de',cx-r,'a',cx+r)
for dy in (0,1):
    print('y',y+dy)
    for z in range(cz-r,cz+r+1):
        l=''
        for x in range(cx-r,cx+r+1):
            n=bloc(x,y+dy,z)[0]
            if n in air: l+='.' if any(bloc(x,y+dy+k,z)[0] not in air for k in range(1,9)) else ' '
            else:
                n=n.split(':')[1]
                if n not in leg: leg[n]=next(sym,'?')
                l+=leg[n]
        print('%6d %s'%(z,l))
print({v:k for k,v in leg.items()})
