# petites vues de l'arene (Workbench texture) pour choisir le lieu
import bpy,sys,math
from mathutils import Vector
D=__import__('os').path.dirname(__import__('os').path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=D+'/arene.blend'); sc=bpy.context.scene; sc.render.engine='BLENDER_EEVEE'; sc.eevee.taa_render_samples=4; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes[0].inputs[0].default_value=(.4,.6,1,1); so=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); so.data.energy=4; so.rotation_euler=(.7,.3,.5); sc.collection.objects.link(so); [o.data.polygons.foreach_set('use_smooth',[False]*len(o.data.polygons)) for o in bpy.data.objects if o.type=='MESH']
c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera=c; c.data.clip_end=900; sc.render.resolution_x,sc.render.resolution_y=960,540
dg=bpy.context.evaluated_depsgraph_get()
def sol(x,y):
    ok,l,n,i,o,m=sc.ray_cast(dg,Vector((x,y,60)),Vector((0,0,-1))); return l.z if ok else 0
import json
for k,(x,y,h,cx,cy,ch,lens) in enumerate(json.load(open(D+'/essais/vues.json'))):
    z=sol(x,y); c.location=(x,y,z+h); c.data.lens=lens; c.rotation_euler=(Vector((cx,cy,ch))-c.location).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f'{D}/essais/vue{k}.png'; bpy.ops.render.render(write_still=True); print('VUE',k,'sol',z)
