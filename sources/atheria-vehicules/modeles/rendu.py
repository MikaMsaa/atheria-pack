# Rend un véhicule MTS (modèle + pièces par défaut) avec Blender (bpy) en CPU.
# Usage : python3 rendu.py ASSETS pack:vehicule[:variante] SORTIE_PREFIXE [vues]
#   vues : ext (3/4 avant), cote, int (vue conducteur), coupe (dessus sans toit)
import bpy, json, math, os, sys, glob, re
from mathutils import Vector, Matrix, Euler
def charge(p):
    t=open(p,encoding='utf-8',errors='ignore').read(); o=[]; i=0; n=len(t)
    while i<n:
        c=t[i]
        if c=='"':
            j=i+1
            while j<n and t[j]!='"': j+=2 if t[j]=='\\' else 1
            o.append(t[i:j+1]); i=j+1
        elif t.startswith('//',i):
            while i<n and t[i]!='\n': i+=1
        elif t.startswith('/*',i):
            i=t.find('*/',i)+2
        else: o.append(c); i+=1
    t=re.sub(r',(\s*[}\]])',r'\1',''.join(o))
    try: return json.loads(t)
    except Exception: pass
    try: return json.loads(re.sub(r'(?<=[\[,:\s])0+(\d)',r'\1',t))
    except Exception as e: print('JSON KO',p,e); return None

A, ref, out = sys.argv[1], sys.argv[2], sys.argv[3]
vues = (sys.argv[4] if len(sys.argv) > 4 else 'ext,cote,int,coupe').split(',')
pack, nom = ref.split(':')[:2]
var = ref.split(':')[2] if ref.count(':') >= 2 else None

def jdef(pack, kind, name):
    for p in glob.glob(f'{A}/{pack}/jsondefs/{kind}/**/{name}.json', recursive=True):
        return charge(p)

def fichier(pack, kind, name, ext):
    for sub in ('objmodels', 'textures'):
        for p in glob.glob(f'{A}/{pack}/{sub}/{kind}/**/{name}.{ext}', recursive=True):
            return p

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
mats = {}

def materiau(tex):
    if tex in mats: return mats[tex]
    m = bpy.data.materials.new(os.path.basename(tex or 'gris'))
    m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.6
    if tex and os.path.exists(tex):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(tex); t.interpolation = 'Closest'
        nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        nt.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
    mats[tex] = m
    return m

def verre():
    if 'verre' in mats: return mats['verre']
    m = bpy.data.materials.new('verre'); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0.55, 0.7, 0.8, 1); b.inputs['Alpha'].default_value = 0.25
    mats['verre'] = m
    return m

def importe(obj, tex, M, mirror=False, sans_toit=False):
    avant = set(bpy.data.objects)
    bpy.ops.wm.obj_import(filepath=obj, forward_axis='Y', up_axis='Z')
    for o in set(bpy.data.objects) - avant:
        n = o.name.lower()
        if n.startswith('$') or 'window' in n or 'vitre' in n:
            o.data.materials.clear(); o.data.materials.append(verre())
        else:
            o.data.materials.clear(); o.data.materials.append(materiau(tex))
        S = Matrix.Scale(-1, 4, (1, 0, 0)) if mirror else Matrix()
        o.matrix_world = M @ S
        if sans_toit:
            o['vh'] = 1
    return

d = jdef(pack, 'vehicles', nom)
defn = next((x for x in d['definitions'] if var is None or x['subName'] == var), d['definitions'][0])
sub = defn['subName']
tex = fichier(pack, 'vehicles', defn.get('textureName', nom + sub), 'png')
modele = fichier(pack, 'vehicles', d.get('rendering', {}).get('modelName', d.get('general', {}).get('modelName', nom)), 'obj')
importe(modele, tex, Matrix(), sans_toit=True)

sieges = []
def pose_parts(parts, base):
    for p in parts:
        dp = p.get('defaultPart')
        pos = Vector(p['pos'])
        rot = p.get('rot', [0, 0, 0])
        R = Euler([math.radians(rot[0]), math.radians(rot[1]), math.radians(rot[2])], 'YXZ').to_matrix().to_4x4()
        M = base @ Matrix.Translation(pos) @ R
        if p.get('partScale'): M = M @ Matrix.Diagonal(list(p['partScale']) + [1])
        if 'seat' in p['types']: sieges.append((base @ Matrix.Translation(pos)).translation.copy())
        if not dp: continue
        pp, pn = dp.split(':')
        pj = jdef(pp, 'parts', pn); nb = pn
        while not pj and '_' in nb:
            nb = nb.rsplit('_', 1)[0]; pj = jdef(pp, 'parts', nb)
        if not pj: continue
        mn = pj.get('rendering', {}).get('modelName', pj.get('general', {}).get('modelName', nb))
        mo = fichier(pp, 'parts', mn, 'obj')
        tx = fichier(pp, 'parts', pn, 'png') or fichier(pp, 'parts', nb, 'png')
        if mo: importe(mo, tx, M, mirror=p.get('isMirrored', False))
        if pj.get('parts'): pose_parts(pj['parts'], M)
pose_parts(d.get('parts', []), Matrix())

# MTS : Y en haut, Z vers l'avant -> Blender Z en haut, -Y vers l'avant
racine = bpy.data.objects.new('racine', None); sc.collection.objects.link(racine)
for o in sc.objects:
    if o is not racine: o.parent = racine
racine.rotation_euler = (math.radians(90), 0, math.radians(180))
bpy.context.view_layer.update()
def b(v): return racine.matrix_world @ Vector(v)
sieges = [b(s) for s in sieges]

pts = [o.matrix_world @ Vector(c) for o in sc.objects if o.type == 'MESH' for c in o.bound_box]
mn = Vector([min(p[i] for p in pts) for i in range(3)]); mx = Vector([max(p[i] for p in pts) for i in range(3)])
ctr = (mn + mx) / 2; taille = (mx - mn).length

# sol, lumière, ciel
bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, mn.z))
sol = bpy.context.object; sm = bpy.data.materials.new('sol'); sm.use_nodes = True
sm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.32, 0.31, 0.29, 1); sol.data.materials.append(sm)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.75, 0.82, 0.9, 1)
w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(50), math.radians(10), math.radians(140))); bpy.context.object.data.energy = 3.5

sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24
try: sc.cycles.use_denoising = True
except Exception: pass
sc.render.resolution_x, sc.render.resolution_y = (560, 350) if os.environ.get('RES')=='small' else (900, 560)
if os.environ.get('RES')=='small': sc.cycles.samples = 12
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co

def vise(pos, cible, lens=35):
    co.location = pos; cam.lens = lens
    co.rotation_euler = (Vector(cible) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()

for v in vues:
    toit = []
    if v == 'ext': vise(ctr + Vector((-taille * 0.55, taille * 0.75, taille * 0.32)), ctr, 40)
    elif v == 'icone':   # objet d'inventaire : fond transparent, trois quarts avant
        sol.hide_render = True; sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = 256; sc.cycles.samples = 16
        vise(ctr + Vector((taille * 1.3, taille * 0.55, taille * 0.35)), ctr, 48)
    elif v == 'cote': vise(ctr + Vector((taille * 1.05, 0, taille * 0.08)), ctr, 40)
    elif v == 'arr': vise(ctr + Vector((taille * 0.55, -taille * 0.75, taille * 0.32)), ctr, 40)
    elif v == 'int':
        vol = [o for o in sc.objects if o.type == 'MESH' and o.name.startswith('volant')]
        vc = (sum((o.matrix_world @ Vector(c) for c in vol[0].bound_box), Vector()) / 8) if vol else None
        s = (min(sieges, key=lambda s: (s - vc).length) if vc else max(sieges, key=lambda s: s.y)) if sieges else ctr
        bpy.ops.object.light_add(type='POINT', location=s + Vector((0, -0.3, 0.75))); bpy.context.object.data.energy = 4
        vise(s + Vector((0.05, -0.2, 0.62)), s + Vector((-0.2, 3, 0.2)), 12)
    elif v == 'intar':
        s = max(sieges, key=lambda s: (s.y, -s.x)) if sieges else ctr
        vise(s + Vector((0.3, 0.5, 0.75)), s + Vector((0.3, -3, 0.1)), 14)
    elif v == 'coupe':
        # dessus : on coupe tout ce qui dépasse 1,05 bloc au-dessus du plancher des sièges
        h = (min(s.z for s in sieges) if sieges else ctr.z) + 0.6
        import bmesh
        for o in list(sc.objects):
            if o.type == 'MESH' and o is not sol:
                bm = bmesh.new(); bm.from_mesh(o.data)
                mw = o.matrix_world
                bmesh.ops.delete(bm, geom=[f for f in bm.faces if max((mw @ vv.co).z for vv in f.verts) > h], context='FACES')
                bm.to_mesh(o.data); bm.free()
        vise(ctr + Vector((-taille * 0.3, -taille * 0.45, taille * 0.95)), Vector((ctr.x, ctr.y, h - 0.4)), 35)
    sc.render.filepath = f'{out}_{v}.png'
    bpy.ops.render.render(write_still=True)
    for o, m in toit: o.modifiers.remove(m)
print('OK', out)
