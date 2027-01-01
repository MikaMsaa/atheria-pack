# Passes de la scène validée « Cage de Rayade » pour le gabarit : lancé par faire_cage.sh (Blender sans fenêtre)
# blender -b --python cuire_cage.py -- <C_*.json, skin à bras larges> <dossier passes> 1600 <spp>
import bpy,sys,os,numpy as np
A0=sys.argv[sys.argv.index('--')+1:];SC=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','sujets','cage'));DOSE_FIXE=float(os.environ.get('DOSE','0.55'));GRIS=.35
src=open(os.path.join(SC,'cage2.py'),encoding='utf-8').read();src=src[:src.index('controle()\nif BLEND')]
a,b='DOSE = float(np.clip((0.145 / cl) ** 0.75, 0.2, 1.25))',f'DOSE = {DOSE_FIXE}';assert a in src;src=src.replace(a,b)
G={'__name__':'scene','__file__':os.path.join(SC,'cage2.py')};exec(compile(src,'cage2.py','exec'),G)
sc=bpy.context.scene;OUT=A0[1];os.makedirs(OUT,exist_ok=True);SPP=int(A0[3]);assert not G['SLIM'],'il faut un skin à bras de 4 pixels'
FOND=[o for o in G['C_FOND'].objects if o.type=='MESH'];BASE=list(G['C_BASE'].objects);EXT=list(G['C_EXT'].objects);GOUT=list(G['C_CAL'].objects);BR=G['bz'];cam=sc.camera
neutre=G['mat_simple']('neutre',(GRIS,)*3,rugo=.75);neutre.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.2
for o in BASE+EXT:o.data.materials[0]=neutre
uvm=bpy.data.materials.new('uv');uvm.use_nodes=True;nt=uvm.node_tree;nt.nodes.clear();N=nt.nodes.new
e,u,s,c,o_=N('ShaderNodeEmission'),N('ShaderNodeUVMap'),N('ShaderNodeSeparateXYZ'),N('ShaderNodeCombineXYZ'),N('ShaderNodeOutputMaterial');c.inputs[2].default_value=1
for x,y in((u.outputs[0],s.inputs[0]),(s.outputs[0],c.inputs[0]),(s.outputs[1],c.inputs[1]),(c.outputs[0],e.inputs[0]),(e.outputs[0],o_.inputs[0])):nt.links.new(x,y)
def rendu(nom,uv=False,fin=False):
    C=sc.cycles;C.samples=1 if uv else SPP;C.use_adaptive_sampling=False;C.use_denoising=not uv;C.pixel_filter_type='BOX' if uv or fin else 'BLACKMAN_HARRIS';C.filter_width=.01 if uv else 1. if fin else 1.5
    sc.render.resolution_percentage=200 if uv or fin else 100;f=sc.render.image_settings;f.file_format='OPEN_EXR';f.color_mode='RGBA';f.color_depth='32'
    sc.render.filepath=os.path.join(OUT,nom+'.exr');bpy.ops.render.render(write_still=True);i=bpy.data.images.load(sc.render.filepath,check_existing=False);w,h=i.size;t=np.empty(w*h*4,'f4');i.pixels.foreach_get(t);bpy.data.images.remove(i)
    t=t.reshape(h,w,4)[::-1];np.save(os.path.join(OUT,nom+'.npy'),t);print('PASSE',nom,t.shape,t[...,3].mean(),flush=True)
def cam_voit(L,v):
    for o in L:o.visible_camera=v
def cache(L,v):
    for o in L:o.hide_render=v
# 1. fond avec gouttes ; le joueur (boîtes pleines, donc sans rapport avec le skin) ne fait que son ombre
cam_voit(BASE,False);cache(EXT,True);rendu('fond')
# 2. gouttes seules, sans flou d'objectif
sc.render.film_transparent=True;cam.data.dof.use_dof=False;cache([BR],True);cam_voit(FOND,False);rendu('gouttes')
# 3. joueur : tout le reste découpe
cam_voit(FOND,True)
for o in FOND+GOUT:o.is_holdout=True
def passe(nom,vus):
    cam_voit(vus,True);rendu('lum_'+nom,fin=True)
    for o in vus:o.data.materials[0]=uvm
    rendu('uv_'+nom,True)
    for o in vus:o.data.materials[0]=neutre
passe('base',BASE)
cache(EXT,False)
for o in BASE:o.is_holdout=True
passe('dessus',EXT)
# 4. table de la vue film (AgX) : 65^3 couleurs en log2, de 2^-14 à 2^7
sc.render.film_transparent=False;sc.render.resolution_percentage=100;f=sc.render.image_settings;f.file_format='PNG';f.color_mode='RGB';f.color_depth='16'
def agx(nom,x):
    h,w=x.shape[:2];i=bpy.data.images.new(nom,w,h,float_buffer=True,alpha=False);i.colorspace_settings.name='Linear Rec.709';t=np.ones((h,w,4),'f4');t[...,:3]=x;i.pixels.foreach_set(t[::-1].ravel());i.update();i.save_render(os.path.join(OUT,nom+'.png'),scene=sc);bpy.data.images.remove(i)
agx('v_fond',np.load(os.path.join(OUT,'fond.npy'))[...,:3])
q=2.**np.linspace(-14,7,65);agx('table',np.stack(np.meshgrid(q,q,q,indexing='ij'),-1).reshape(65*65,65,3))
print('PASSES FINIES')
