from PIL import Image
import subprocess,sys
T='../sujets/cage/skins_test/';V='../sujets/cage/essais/';S=Image.new('RGB',(1920,1620));A=[]
for k,(n,f) in enumerate((('MikaMsaa','final_Mikaf'),('eniydeal','f_eniydealf'),('M4hmoud7','f_M4hmoud7f'))):
    subprocess.run([sys.executable,'test_cage.py',T+n+'.png',f'essais/{n}.png']);v,a=(Image.open(p).convert('RGB').resize((1600,900)) for p in(V+f+'.png',f'essais/{n}.png'));A.append((v,a))
    for j,i in enumerate((v,a)):S.paste(i.resize((960,540)),(960*j,540*k))
S.save('essais/cmp.png');S=Image.new('RGB',(1200,2000));v,a=A[0]
for k,b in enumerate(((940,250,1240,450),(1150,680,1450,880),(560,430,860,630),(1330,430,1600,610),(1000,600,1300,800))):
    for j,i in enumerate((v,a)):S.paste(i.crop(b).resize((600,400),0),(j*600,k*400))
S.save('essais/z.png')
