# banc : la M67 seule sous 3 angles, pour verifier la conversion du modele
import re,sys,math
src=open(__file__.replace('voir_m67','pvp4'),encoding='utf8').read(); import os,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
from tlib import *
from mathutils import Euler
ICI_=os.path.dirname(os.path.abspath(__file__)); sc=bpy.context.scene; COL=sc.collection
exec(src[src.index('ROTG='):src.index('def main_grenade')])
sc.render.engine='BLENDER_EEVEE'; sc.view_settings.view_transform='Standard'; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes[0].inputs[0].default_value=(.4,.4,.4,1)
s=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); s.data.energy=3; s.rotation_euler=(.7,.3,.6); COL.objects.link(s)
RR=[lambda r:ps._rotb(r)]+[(lambda o,sg:lambda r:Euler([math.radians(a*b) for a,b in zip(r,sg)],o).to_matrix().to_4x4())(o,sg) for o,sg in(('ZYX',(-1,-1,1)),('XYZ',(1,1,1)),('ZYX',(1,1,1)))]
for i,R_ in enumerate(RR):
    ROTG=R_; o=m67({'figurant':'x'},1.); o.location.x=i*9
c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); COL.objects.link(c); sc.camera=c; c.data.type='ORTHO'; c.data.ortho_scale=36; sc.render.resolution_x=1400; sc.render.resolution_y=300
for k,(a,h) in enumerate(((0,3),(35,14),(-50,14),(180,6))):
    t=math.radians(a); T=Vector((13.5,0,2.6)); c.location=T+Vector((math.sin(t)*40,-math.cos(t)*40,h)); c.rotation_euler=(T-c.location).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=ICI_+'/essais/m%d.png'%k; bpy.ops.render.render(write_still=True)
