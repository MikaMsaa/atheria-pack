import bpy,sys,math
from mathutils import Vector
out=sys.argv[sys.argv.index('--')+1]; sc=bpy.context.scene; sc.render.engine='BLENDER_WORKBENCH'; sh=sc.display.shading; sh.color_type='TEXTURE'; sh.light='STUDIO'; sc.render.resolution_x=900; sc.render.resolution_y=675
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'
for f in (13,19):
    sc.frame_set(f); bpy.context.view_layer.update(); h=bpy.data.objects['Head']; c=h.matrix_world@(sum((Vector(v) for v in h.bound_box),Vector())/8)
    for o in bpy.data.objects:
        if o.type=='MESH' and any(k in o.name for k in('teeth','ridge','nose','jaw')) and f==13: print('T',o.name,[round(x,2) for x in (o.matrix_world@(sum((Vector(v) for v in o.bound_box),Vector())/8)-c)],[round(x,2) for x in o.dimensions],o.parent.name)
    for n,d in(('c',(1,0,0)),('q',(.6,-.8,.1)),('q2',(.6,.8,.1))):
        d=Vector(d).normalized(); cam.location=c+d*30; cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); cam.data.ortho_scale=6; sc.render.filepath=f'{out}_{f}_{n}.png'; bpy.ops.render.render(write_still=True)
