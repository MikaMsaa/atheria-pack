# lecture seule : vue de dessus Workbench + releve de hauteur + personnages/soleils ; -- <prefixe> <image> <x0,x1,y0,y1> <pas>
import bpy,sys,math,json,numpy as np
from mathutils import Vector
out,f,z,pas=sys.argv[sys.argv.index('--')+1:][:4]; f=int(f); x0,x1,y0,y1=[float(a) for a in z.split(',')]; pas=float(pas)
sc=bpy.context.scene; sc.frame_set(f); c=sc.camera; print('CAM',[round(a,2) for a in c.matrix_world.translation],[round(a,2) for a in c.matrix_world.to_3x3()@Vector((0,0,-1))],c.data.lens)
for o in sc.objects:
    if o.type=='LIGHT' and not o.hide_render: d=o.matrix_world.to_3x3()@Vector((0,0,1)); print('LUM',o.name,o.data.type,round(o.data.energy,2),[round(a,2) for a in d],[round(a,1) for a in o.matrix_world.translation]) if o.data.type=='SUN' else None
    if o.parent is None and o.type in('EMPTY','ARMATURE') : print('RAC',o.name[:50],o.hide_render,[round(a,1) for a in o.matrix_world.translation])
G=[(o.name[:40],[round(a,1) for a in o.dimensions],[round(a,1) for a in o.matrix_world.translation]) for o in sc.objects if o.type=='MESH' and not o.hide_render and max(o.dimensions)>12]; print('GROS',len(G),G[:60])
dg=bpy.context.evaluated_depsgraph_get(); nx,ny=int((x1-x0)/pas),int((y1-y0)/pas); H=np.full((ny,nx),-99.); N={}; K=np.zeros((ny,nx),int); 
for j in range(ny):
    for i in range(nx):
        ok,l,n,fi,o,m=sc.ray_cast(dg,Vector((x0+(i+.5)*pas,y0+(j+.5)*pas,250)),Vector((0,0,-1)))
        if ok: H[j,i]=l.z; K[j,i]=N.setdefault(o.name[:30],len(N))
np.savez(out+'.npz',H=H,K=K,noms=np.array(list(N)),z=[x0,x1,y0,y1,pas])
cam=bpy.data.objects.new('haut',bpy.data.cameras.new('haut')); sc.collection.objects.link(cam); cam.data.type='ORTHO'; cam.data.ortho_scale=max(x1-x0,y1-y0); cam.data.clip_end=2000; cam.location=((x0+x1)/2,(y0+y1)/2,300)
for m in sc.timeline_markers: m.camera=None
sc.camera=cam; r=sc.render; r.engine='BLENDER_WORKBENCH'; sc.display.shading.color_type='TEXTURE'; sc.display.shading.light='STUDIO'; r.resolution_percentage=100; r.resolution_x=1400; r.resolution_y=int(1400*(y1-y0)/(x1-x0)); r.use_compositing=False; sc.render.image_settings.media_type='IMAGE'; r.image_settings.file_format='PNG'; r.filepath=out+'.png'; bpy.ops.render.render(write_still=True); print('FINI')
