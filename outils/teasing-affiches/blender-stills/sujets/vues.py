# 4 vues Workbench d'un modele ; -- <prefixe> <images f1,f2..> <vues>
import bpy,sys,math
from mathutils import Vector
out,fs,vs=sys.argv[sys.argv.index('--')+1:][:3]
sc=bpy.context.scene; sc.render.engine='BLENDER_WORKBENCH'; sh=sc.display.shading; sh.color_type='TEXTURE'; sh.light='STUDIO'; sh.show_cavity=True
sc.render.resolution_x=640; sc.render.resolution_y=480
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.type='ORTHO'
D=dict(cote=(1,0,0),face=(0,-1,0),tq=(.7,-.8,.25),bas=(.35,-1,-.25))
for f in fs.split(','):
    sc.frame_set(int(f)); bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
    p=[o.matrix_world@Vector(v) for o in bpy.data.objects if o.type=='MESH' and not o.hide_render for v in o.bound_box]
    lo=Vector([min(q[i] for q in p) for i in range(3)]); hi=Vector([max(q[i] for q in p) for i in range(3)]); c=(lo+hi)/2; R=(hi-lo).length
    print('TAILLE',f,[round(x,2) for x in lo],[round(x,2) for x in hi],flush=True)
    for v in vs.split(','):
        d=Vector(D[v]).normalized(); cam.location=c+d*R*2; cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); cam.data.ortho_scale=R*.95; sc.render.filepath=f'{out}_{int(f):02d}_{v}.png'; bpy.ops.render.render(write_still=True)
print('RACINES',[(o.name,tuple(round(x,3) for x in o.matrix_world.to_scale())) for o in bpy.data.objects if o.parent is None and o.type=='EMPTY'])
print('CUBES',sorted(o.name for o in bpy.data.objects if o.type=='MESH')[:170])
