# tete de Rayade seule, pose neutre du modele, pleine lumiere : blender -b --python tete_neutre.py -- <sortie.png> <lacet> <complet|degage>
import bpy, sys, os, json, math
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import mclib2 as mclib
from mathutils import Vector
out, lac, mode = sys.argv[sys.argv.index('--') + 1:][:3]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
d = json.load(open(os.path.join(D, 'grober.json'))); P = d['parts']
def sous(n, acc):
    acc.add(P[n]['name']); [sous(k, acc) for k in P[n]['kids']]; return acc
tete = sous('Head', set())
cach = sous('HeadFoliage', set()) if mode == 'degage' else set()
E = 'spore/assets/spore/textures/entity/'
m = mclib.mat_image('g', os.path.join(D, E + 'grober.png'), emission=os.path.join(D, E + 'eyes/grober.png'))
ob = mclib.construire('g', P, d['tex'], m, filtre=lambda n: n in tete and n not in cach)
sc = bpy.context.scene
Mt = mclib.matrice_partie(P, 'TopHeadPart'); import numpy as np
c = Vector(mclib.mc2bl((Mt @ np.array([0, -5, -3, 1]))[:3]))
a = math.radians(float(lac)); dv = Vector((math.sin(a), -math.cos(a), 0.12))
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
cam.location = c + dv * 5; cam.rotation_euler = (-dv).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 110
for v, w in ((dv + Vector((-0.6, 0, 0.8)), 2.5), (dv + Vector((0.8, 0, 0.1)), 1.0)):
    l = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sc.collection.objects.link(l); l.data.energy = w; l.rotation_euler = (-v).to_track_quat('-Z', 'Y').to_euler()
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.57, 0.6, 1)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = True
sc.render.resolution_x = 900; sc.render.resolution_y = 900; sc.view_settings.view_transform = 'Standard'
sc.render.filepath = out; bpy.ops.render.render(write_still=True)
