# banc des poses : python banc via blender -b --python banc.py -- <config.json> <sortie.png>
import bpy,sys,json,os,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import persos as ps
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]; sc=bpy.context.scene
for o in list(sc.objects): bpy.data.objects.remove(o)
import scene_groupe as sg; C=sg.config(a[0]); L={}
for f in C['figs']: L.setdefault(f['don'],[]).append(f['fig'])
R={d:ps.charger(sc,d,q) for d,q in L.items()}

sg.monter(sc,C,R,z=0.0)
g=bpy.data.meshes.new('sol'); g.from_pydata([(-40,-40,0),(40,-40,0),(40,40,0),(-40,40,0)],[],[(0,1,2,3)]); sc.collection.objects.link(bpy.data.objects.new('sol',g))
s=bpy.data.lights.new('s','SUN'); s.energy=3.5; so=bpy.data.objects.new('s',s); so.rotation_euler=(.8,.25,-.5); sc.collection.objects.link(so)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; next(n for n in w.node_tree.nodes if n.type=='BACKGROUND').inputs[0].default_value=(.35,.38,.42,1)
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); sc.collection.objects.link(co); sc.camera=co; sc.view_settings.view_transform='Standard'
sc.render.engine='BLENDER_EEVEE'; sc.eevee.taa_render_samples=12
for k,(loc,cib,lens,rx,ry) in enumerate(json.loads(a[2])):
    co.location=loc; co.rotation_euler=(Vector(cib)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); c.lens=lens; sc.render.resolution_x=rx; sc.render.resolution_y=ry; sc.render.filepath=os.path.abspath(a[1]).replace('.png','_%d.png'%k); bpy.ops.render.render(write_still=True)
print('BANC fini')
