import sys,os,bpy
A=sys.argv[sys.argv.index('--')+1:]; S,J,N=A[:3]
sys.argv=['x','--',J,'100','1','essais/sonde',N,'0']; ici=os.path.dirname(os.path.abspath(__file__)); __file__=os.path.join(ici,S)
src=open(S,encoding='utf8').read(); src=src[:src.index('INFO={}; TRA={}')]; exec(compile(src,S,'exec'),globals())
r=RIG[N]
for o in sorted(ps.objets(r),key=lambda o:o.name):
    if o.type=='MESH' and any(k in o.name.lower() for k in('face','bouche','eye','oeil','yeux','paup','brow','mouth','head')): print('OBJ',o.name,'cache' if o.hide_render else 'visible',[sl.material and sl.material.name for sl in o.material_slots],len(o.data.polygons),o.parent_bone,[m.type for m in o.modifiers])
for im in bpy.data.images:
    if im.size[0] in(64,128) and im.has_data or 'coupeur2' in im.name: print('IMG',im.name,tuple(im.size),im.filepath)
    if im.size[0]==64 and im.size[1]==64 and ('Skin' in im.name or 'coupeur' in im.name or 'kav' in im.name.lower()):
        p=list(im.pixels)
        for lay,x0 in(('face',8),('couche',40)):
            for y in range(8,16): print('PIX',im.name,lay,y,' '.join('%02x%02x%02x%s'%(*[int(p[4*((63-y)*64+x)+k]*255+.5) for k in range(3)],'' if p[4*((63-y)*64+x)+3]>.5 else '*') for x in range(x0,x0+8)))
