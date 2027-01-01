import numpy as np, json,sys
from PIL import Image
Z=np.load('arene.npz'); V=Z['V']; N=[n.split('|')[0] for n in Z['names']]
C={'water':(60,110,200),'grass_block':(100,170,60),'sand':(225,210,150),'stone':(120,120,120),'dirt':(130,95,60),'coarse_dirt':(110,80,50),'light_gray_concrete':(150,150,150),'gray_concrete':(70,70,75),'smooth_stone':(170,170,170),'jungle_leaves':(40,110,30),'azalea_leaves':(60,120,40),'gravel':(130,125,125),'packed_mud':(150,110,85)}
def col(n):
    b=n.split(':')[1]
    if b in C: return C[b]
    for k,c in(('terracotta',(200,110,70)),('copper',(80,160,140)),('oak',(170,130,80)),('spruce',(110,80,50)),('concrete',(220,220,220)),('stone',(135,135,135)),('white',(235,235,235))):
        if k in b: return c
    return(200,60,200)
T=np.array([col(n) for n in N],float); vide=np.array([n in('minecraft:air','minecraft:barrier','minecraft:light','minecraft:short_grass') for n in N])
pl=~vide[V]; H=V.shape[0]-1-pl[::-1].argmax(0); ok=pl.any(0); top=np.take_along_axis(V,H[None],0)[0]
im=T[top]*(0.55+0.45*np.clip((H-H[ok].min())/ (30),0,1.5))[...,None]; im[~ok]=0
Image.fromarray(np.clip(im,0,255).astype('uint8')).resize((1280,1280),0).save('essais/dessus.png'); np.save('essais/H.npy',H)
print(np.unique(H[ok],return_counts=True))
