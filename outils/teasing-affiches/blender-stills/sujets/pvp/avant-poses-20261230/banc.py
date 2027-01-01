import bpy,sys,math
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from tlib import *
from persoT import QUI
sc=bpy.context.scene; sc.render.engine='BLENDER_EEVEE'; L=(sys.argv[-1].split(',') if '--' in sys.argv and sys.argv[-1]!='--' else list(QUI))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes[0].inputs[0].default_value=(.5,.6,.75,1); sc.view_settings.view_transform='Standard'
su=bpy.data.lights.new('s','SUN'); su.energy=3; so=bpy.data.objects.new('s',su); sc.collection.objects.link(so); so.rotation_euler=(.8,-.2,-.4)
bpy.ops.mesh.primitive_plane_add(size=200); sc.eevee.taa_render_samples=12
charger(L)
for i,n in enumerate(L):
    q=QUI[n]; r=RIG[n]; eq(r,q['eq']); 
    if q.get('prise'): armer(r,q['prise'],q['pose'],(i*4,0,0),q.get('lacet',0),nom='arme_'+n); print('CROISE',n,croise(r))
    else: ps.poser(r,q['pose'],(i*4,0,0),q.get('lacet',0))
    bpy.context.view_layer.update(); P=[r.matrix_world@b.head for b in r.pose.bones]; h=(r.matrix_world@r.pose.bones['Head'].tail).z; print('TAILLE',n,round(h,2),'sol %.3f'%ps.sol(r,0),flush=True)
c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera=c; sc.render.resolution_x=sc.render.resolution_y=640
for i,n in enumerate(L):
    for v,(dx,dy,dz) in dict(face=(0,-6,1.9),cote=(5,-3.4,2.2)).items():
        c.data.lens=75; c.location=(i*4+dx,dy,dz); c.rotation_euler=(Vector((i*4,0,1.0))-c.location).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f'{ICI}/essais/banc_{n}_{v}.png'; bpy.ops.render.render(write_still=True)
