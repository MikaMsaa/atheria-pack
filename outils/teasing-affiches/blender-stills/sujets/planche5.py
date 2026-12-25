import cv2,numpy as np,sys
nom,out=sys.argv[1:3]; rd=lambda f:cv2.imdecode(np.fromfile(f,np.uint8),1); T='../../../../trailer/A REGARDER/Rallye 4K/PNG 8 bits/'
o=np.zeros((1290,1750,3),np.uint8); z=np.zeros((1230,1640,3),np.uint8); C={'A horizontal':(340,290,640,490),'B horizontal':(560,290,860,490),'A vertical':(30,630,330,830),'B vertical':(330,630,630,830)}
for i,(k,b) in enumerate(C.items()):
    im=rd(T+f'{nom} {k}.png'); v='vert' in k; c=0 if k[0]=='A' else 1; w,h=(360,640) if v else (1137,640); x=1147 if v else 0
    o[c*645:c*645+h,x:x+w]=cv2.resize(im,(w,h),interpolation=cv2.INTER_AREA); s=im.shape[1]/(720 if v else 1280); q=im[int(b[1]*s):int(b[3]*s),int(b[0]*s):int(b[2]*s)]
    z[(i//2)*615:(i//2)*615+607,(i%2)*820:(i%2)*820+810]=cv2.resize(q,(810,607),interpolation=cv2.INTER_AREA)
cv2.imwrite(out+'.jpg',o); cv2.imwrite(out+'_z.jpg',z)
