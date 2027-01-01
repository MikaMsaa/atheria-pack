# sonde : Grober seul, vue de face, bornes de la tete
import bpy, sys, os, json, math
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import mclib, numpy as np
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]
out = args[0]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
d = json.load(open(os.path.join(D, 'grober.json')))
T = os.path.join(D, 'spore/assets/spore/textures/entity/grober.png')
E = os.path.join(D, 'spore/assets/spore/textures/entity/eyes/grober.png')
m = mclib.mat_image('grober', T, emission=E)
ob = mclib.construire('grober', d['parts'], d['tex'], m)
hd = mclib.construire('tete', d['parts'], d['tex'], m, filtre=lambda n: True, rootM=None)
bpy.data.objects.remove(hd)
# bornes par grande partie
for nom in ['Head', 'MainHead', 'Arms', 'UpperBody', 'LowerRightHand_r1', 'LowerLeftHand_r1']:
    sub = {}
    def f(n, nom=nom): return True
    o2 = mclib.construire('t_' + nom, d['parts'], d['tex'], m, filtre=None)
    bpy.data.objects.remove(o2)
# simple : bornes par sous-arbre
P = d['parts']
def sous(n, acc):
    acc.add(n); [sous(k, acc) for k in P[n]['kids']]; return acc
for nom in ['Head', 'Arms', 'Torso', 'Legs', 'LowerRightHand_r1', 'LowerLeftHand_r1', 'MainLowerJaw', 'TopHeadPart']:
    cle = next(k for k in P if P[k]['name'] == nom)
    S = sous(cle, set()); noms = {P[k]['name'] for k in S}
    o2 = mclib.construire('b', P, d['tex'], m, filtre=lambda n: n in noms)
    vs = np.array([v.co[:] for v in o2.data.vertices])
    print('BORNE', nom, vs.min(0).round(3).tolist(), vs.max(0).round(3).tolist())
    bpy.data.objects.remove(o2)
sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
sc.render.resolution_x = 900; sc.render.resolution_y = 1000
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = float(args[1]) if len(args) > 1 else 4.2
cz = float(args[2]) if len(args) > 2 else 2.0
vue = args[3] if len(args) > 3 else 'face'
if vue == 'face': cam.location = (0, -8, cz); cam.rotation_euler = (math.pi / 2, 0, 0)
else: cam.location = (-8, 0, cz); cam.rotation_euler = (math.pi / 2, 0, -math.pi / 2)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.6, 0.6, 0.6, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
sc.view_settings.view_transform = 'Standard'
sc.render.filepath = out
bpy.ops.render.render(write_still=True)
