# Cage de Rayade : Groberfub (vrai modele Spore) derriere un joueur effraye, cage octogonale sombre
# blender -b --python cage.py -- <variante.json> <sortie.png> <largeur> <samples> [save.blend]
# Collections separees pour le futur montage automatique :
#   Fond_Rayade (Grober, cage, lanternes, brume, souffle)  |  Joueur_Base  |  Joueur_Ext  |  Joueur_Calque (lunettes, yeux, bouche)
import bpy, sys, os, json, math
import numpy as np
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import mclib
from mathutils import Vector, Matrix, Euler

A = sys.argv[sys.argv.index('--') + 1:]
V = json.load(open(A[0])); OUT = A[1]; LARG = int(A[2]); SPP = int(A[3]); BLEND = A[4] if len(A) > 4 else ''
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc = bpy.context.scene

def coll(nom):
    c = bpy.data.collections.new(nom); sc.collection.children.link(c); return c
C_FOND, C_BASE, C_EXT, C_CAL = coll('Fond_Rayade'), coll('Joueur_Base'), coll('Joueur_Ext'), coll('Joueur_Calque')
def ranger(ob, c):
    for u in list(ob.users_collection): u.objects.unlink(ob)
    c.objects.link(ob)

def mat_simple(nom, col, rugo=0.6, metal=0.0, em=None, ems=0.0, alpha=1.0, trans=0.0):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rugo
    b.inputs['Metallic'].default_value = metal
    if em: b.inputs['Emission Color'].default_value = (*em, 1); b.inputs['Emission Strength'].default_value = ems
    if alpha < 1: b.inputs['Alpha'].default_value = alpha
    if trans: b.inputs['Transmission Weight'].default_value = trans
    return m

# ------------------------------------------------------------------ Grober
G = V['grober']
d = json.load(open(os.path.join(D, 'grober.json'))); P = d['parts']
TEX = os.path.join(D, 'spore/assets/spore/textures/entity/grober.png')
EYE = os.path.join(D, 'spore/assets/spore/textures/entity/eyes/grober.png')
mg = mclib.mat_image('grober', TEX, emission=EYE, rugo=0.8, spec=0.3)
mg.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = G.get('yeux', 4.0)
extra = {k: tuple(v) for k, v in G['pose'].items()}

# placement : objet = translation + lacet (Z) + tangage ; le modele est construit en espace "entite"
Mobj = Matrix.Translation(Vector(G['pos'])) @ Euler((0, 0, math.radians(G['lacet']))).to_matrix().to_4x4()
def mc_vers_monde(p):  # point espace modele MC -> monde Blender
    return Mobj @ Vector(mclib.mc2bl(p))
def monde_vers_mc(w):
    l = Mobj.inverted() @ Vector(w)
    return np.array([l.x * 16, -(l.z - 1.501) * 16, l.y * 16])

def chemin(nom):
    par = {}
    for k, p in P.items():
        for c in p['kids']: par[c] = k
    k = next(k for k in P if P[k]['name'] == nom); ch = [k]
    while ch[-1] in par: ch.append(par[ch[-1]])
    return ch[::-1]

def mat_chemin(ch, ex):
    M = np.eye(4)
    for k in ch:
        p = P[k]; pose = list(p['pose']); e = ex.get(p['name'])
        if e is not None:
            if len(e) == 6: pose = list(e)
            else: pose[3] += e[0]; pose[4] += e[1]; pose[5] += e[2]
        M = M @ mclib._t(*pose[:3]) @ mclib._rz(pose[5]) @ mclib._ry(pose[4]) @ mclib._rx(pose[3])
    return M

# recalage : le centre du visage (repere TopHeadPart) tombe sur G['tete']
if G.get('tete'):
    Mt = mat_chemin(chemin('TopHeadPart'), extra)
    vis = mc_vers_monde((Mt @ np.array([0, -5.5, -8, 1]))[:3])
    Mobj = Matrix.Translation(Vector(G['tete']) - vis) @ Mobj
# poing gauche sur le barreau : IK numerique (LeftArm rx,ry,rz + LowerLeftArm rx,rz)
if G.get('poing'):
    cible = monde_vers_mc(G['poing'])
    ch = chemin('LowerLeftHand_r1')
    cu = P[ch[-1]]['cubes'][0]; cen = np.array(cu['o']) + np.array(cu['s']) / 2
    def pos(x):
        ex = dict(extra); ex['LeftArm'] = (x[0], x[1], x[2]); ex['LowerLeftArm'] = (x[3], 0, x[4])
        return (mat_chemin(ch, ex) @ np.array([*cen, 1]))[:3]
    chc = chemin('LowerLeftArm')
    CO = G.get('coude')  # [x, y, z] monde souhaite pour le coude (derriere le joueur)
    def coude(x):
        ex = dict(extra); ex['LeftArm'] = (x[0], x[1], x[2]); ex['LowerLeftArm'] = (x[3], 0, x[4])
        return np.array(mc_vers_monde(mat_chemin(chc, ex)[:3, 3]))
    def cout(x):
        c = np.linalg.norm(pos(x) - cible) + 0.02 * np.sum(np.abs(x[3:]))
        if CO: c += G.get('coude_k', 6.0) * np.linalg.norm(coude(x) - np.array(CO))
        return c
    rng = np.random.default_rng(1)
    best = np.zeros(5); bc = cout(best)
    for i in range(4000):
        x = rng.uniform(-2.6, 2.6, 5); x[3] = rng.uniform(-2.4, 0.2); x[4] = rng.uniform(-0.6, 0.6)
        c = cout(x)
        if c < bc: best, bc = x, c
    pas = 0.2
    for it in range(3000):
        x = best + rng.normal(0, pas, 5); c = cout(x)
        if c < bc: best, bc = x, c
        if it % 500 == 499: pas *= 0.5
    extra['LeftArm'] = tuple(best[:3]); extra['LowerLeftArm'] = (best[3], 0, best[4])
    if CO: print('COUDE', np.round(coude(best), 3).tolist())
    print('POING erreur px', round(float(np.linalg.norm(pos(best) - cible)), 2), 'rot', np.round(best, 3).tolist())

ob = mclib.construire('Grober', P, d['tex'], mg, extra=extra)
ob.matrix_world = Mobj; ranger(ob, C_FOND)
# paupiere lourde : bande de la texture du front sur le haut de l'oeil (expression, meme matiere)
if G.get('paupiere'):
    Mt = mat_chemin(chemin('TopHeadPart'), extra); y0, y1 = -7.85, G['paupiere']
    q = [(0.8, y0, -8.35), (4.2, y0, -8.35), (4.2, y1, -8.35), (0.8, y1, -8.35)]
    me = bpy.data.meshes.new('paupiere'); me.from_pydata([tuple(mc_vers_monde((Mt @ np.array([*p, 1]))[:3])) for p in q], [], [[0, 1, 2, 3]])
    uv = me.uv_layers.new(name='UV')
    for li, (a, b) in zip(me.polygons[0].loop_indices, [(129, 17.1), (132, 17.1), (132, 18.4), (129, 18.4)]): uv.data[li].uv = (a / 256, 1 - b / 256)
    me.materials.append(mg); o = bpy.data.objects.new('paupiere', me); C_FOND.objects.link(o)
    o.modifiers.new('ep', 'SOLIDIFY').thickness = 0.02
# point de la bouche (pour le souffle) : centre de la machoire
chj = chemin('MainLowerJaw'); Mj = mat_chemin(chj, extra)
bouche = mc_vers_monde((Mj @ np.array([0, -1, -8, 1]))[:3])
print('BOUCHE', [round(v, 3) for v in bouche])

# ------------------------------------------------------------------ Joueur
J = V['joueur']
SKIN = os.path.join(D, J.get('skin', 'skin_neutre.png'))
rot = {k: tuple(v) for k, v in J['rot'].items()}
Mj_obj = Matrix.Translation(Vector(J['pos'])) @ Euler((0, 0, math.radians(J['lacet']))).to_matrix().to_4x4()
garder = lambda n: n in ('Head', 'Body', 'RightArm', 'LeftArm', '__root__')
for couche, c in (('base', C_BASE), ('ext', C_EXT)):
    m = mclib.mat_image('skin_' + couche, SKIN, rugo=0.75, spec=0.2)
    pj = mclib.parts_joueur(couche, rot)
    o = mclib.construire('Joueur_' + couche, pj, (64, 64), m, filtre=garder)
    o.matrix_world = Mj_obj; ranger(o, c)

# calques visage dans le repere de la tete (pixels MC, face avant z = -4 ; couche ext a -4.5)
pjb = mclib.parts_joueur('base', rot)
Mh = mclib.matrice_partie(pjb, 'Head')
def h2w(p): return Mj_obj @ Vector(mclib.mc2bl(tuple((Mh @ np.array([*p, 1]))[:3])))

def plan_px(nom, img, x0, y0, w, h, z, c):
    """quad face avant, coin haut gauche (x0,y0) en pixels de tete, vu de face (x MC vers -x ecran ?)"""
    # face avant de la tete MC (north, -z) : vu de face le pixel gauche de l'image est a x MC = +4 ... -4 ? (cote droit du perso = gauche ecran)
    # NORTH : u croissant de x=-4.. vers x=+4 ? verifie : face north uv (f8..f9) avec sommets [1,0,3,2] -> u2 sur sommet1 (maxX)
    # donc u croissant = x decroissant : pixel gauche de l'image = x MC le plus grand
    P4 = [(x0, y0, z), (x0 + w, y0, z), (x0 + w, y0 + h, z), (x0, y0 + h, z)]
    me = bpy.data.meshes.new(nom); me.from_pydata([tuple(h2w(p)) for p in P4], [], [[0, 1, 2, 3]])
    uv = me.uv_layers.new(name='UV')
    for li, q in zip(me.polygons[0].loop_indices, [(0, 1), (1, 1), (1, 0), (0, 0)]): uv.data[li].uv = q
    me.materials.append(mclib.mat_image(nom + '_m', os.path.join(D, img), rugo=0.95, spec=0.0))
    o = bpy.data.objects.new(nom, me); c.objects.link(o); return o

ZC = -4.62
# yeux : 5x5 px chacun centres sur les colonnes des yeux du skin (x = +2 et -2), ligne 4
OE = V.get('oeil', 3.5); OY = V.get('oeil_y', -4.75)
plan_px('Oeil_gauche', 'calque_oeil.png', 2 - OE / 2, OY - OE / 2, OE, OE, ZC, C_CAL)   # x>0 = gauche du perso = droite ecran
plan_px('Oeil_droit', 'calque_oeil.png', -2 - OE / 2, OY - OE / 2, OE, OE, ZC, C_CAL)
plan_px('Bouche', 'calque_bouche.png', -3.0, -2.55, 6.0, 2.45, ZC, C_CAL)

# lunettes : 2 anneaux bas poly + verre + sangle
mlun = mat_simple('lunettes', (0.02, 0.018, 0.016), rugo=0.35, metal=0.2)
mverre = mat_simple('verre', (1, 1, 1), rugo=0.05, alpha=0.012)
msangle = mat_simple('sangle', (0.03, 0.022, 0.016), rugo=0.8)
for nom, cx in (('Lunette_d', 2.0), ('Lunette_g', -2.0)):
    bpy.ops.mesh.primitive_torus_add(major_segments=16, minor_segments=6, major_radius=V.get('lun_r', 1.85), minor_radius=V.get('lun_e', 0.27))
    t = bpy.context.active_object; t.name = nom
    # torus dans le plan XY de l'objet ; on l'oriente face camera = plan de la face
    centre = h2w((cx, OY, ZC - 0.25)); ax = (h2w((cx, OY, ZC - 2)) - centre).normalized()
    t.rotation_mode = 'QUATERNION'; t.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(ax) @ Euler((0, 0, math.pi / 8)).to_quaternion()
    t.location = centre; t.scale = (1 / 16,) * 3
    t.data.materials.append(mlun); ranger(t, C_CAL)
    bpy.ops.mesh.primitive_circle_add(vertices=16, radius=V.get('lun_r', 1.85) - 0.1, fill_type='NGON')
    v = bpy.context.active_object; v.name = nom + '_verre'
    v.rotation_mode = 'QUATERNION'; v.rotation_quaternion = t.rotation_quaternion
    v.location = h2w((cx, OY, ZC - 0.3)); v.scale = (1 / 16,) * 3
    v.data.materials.append(mverre); ranger(v, C_CAL)
# sangle : bande de 1.6 px autour de la tete juste au-dessus de la couche ext
s0, s1, e = OY - 0.45, OY + 0.45, 4.56
pts = [(-e, s0, -e), (e, s0, -e), (e, s0, e), (-e, s0, e)]
bm_v, bm_f = [], []
for (x, _, z) in pts: bm_v += [tuple(h2w((x, s0, z))), tuple(h2w((x, s1, z)))]
for i in range(4):
    a, b = 2 * i, 2 * ((i + 1) % 4)
    if i == 0: continue  # pas de sangle devant (les lunettes y sont)
    bm_f.append([a, b, b + 1, a + 1])
me = bpy.data.meshes.new('Sangle'); me.from_pydata(bm_v, [], bm_f); me.materials.append(msangle)
o = bpy.data.objects.new('Sangle', me); C_CAL.objects.link(o)


# ------------------------------------------------------------------ cage, fond, lanternes
K = V['cage']
TB = lambda n: os.path.join(D, 'mc', n)
def bloc(nom, img, loc, taille, c, rot=0.0, em=0.0, mat=None):
    bpy.ops.mesh.primitive_cube_add(size=1)
    b = bpy.context.active_object; b.name = nom; b.location = loc; b.scale = taille; b.rotation_euler[2] = rot
    if mat is None:
        mat = mclib.mat_image(nom + '_m', TB(img), rugo=0.7)
    b.data.materials.append(mat)
    ranger(b, c); return b

def assombrir(m, f):
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    im = next(n for n in nt.nodes if n.type == 'TEX_IMAGE')
    hs = nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Value'].default_value = f
    nt.links.new(im.outputs['Color'], hs.inputs['Color']); nt.links.new(hs.outputs['Color'], b.inputs['Base Color'])
m_bars = mclib.mat_image('barreaux', TB('iron_bars.png'), rugo=0.5, spec=0.5)
assombrir(m_bars, K.get('barres_val', 0.35))
m_bars.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 0.7
m_post = mclib.mat_image('poteau', TB('polished_blackstone.png'), rugo=0.6)
assombrir(m_post, 0.6)
def panneau(nom, a, b, z0, z1):
    """grille de barreaux (plan alpha, 1 bloc = 1 m) de a vers b"""
    a, b = Vector(a), Vector(b); L = (b - a).length
    vs = [(a.x, a.y, z0), (b.x, b.y, z0), (b.x, b.y, z1), (a.x, a.y, z1)]
    me = bpy.data.meshes.new(nom); me.from_pydata(vs, [], [[0, 1, 2, 3]])
    uv = me.uv_layers.new(name='UV')
    for li, q in zip(me.polygons[0].loop_indices, [(0, 0), (L, 0), (L, z1 - z0), (0, z1 - z0)]): uv.data[li].uv = q
    me.materials.append(m_bars); o = bpy.data.objects.new(nom, me); C_FOND.objects.link(o)
    o.modifiers.new('ep', 'SOLIDIFY').thickness = 0.06
    return o

# octogone : centre, rayon, rotation ; poteaux aux sommets
cx, cy, R, r0 = K['centre'][0], K['centre'][1], K['rayon'], math.radians(K['rot'])
som = [(cx + R * math.cos(r0 + i * math.pi / 4), cy + R * math.sin(r0 + i * math.pi / 4)) for i in range(8)]
for i in range(8):
    a, b = som[i], som[(i + 1) % 8]
    panneau('grille_%d' % i, a, b, -1.0, 4.0)
    bloc('poteau_%d' % i, None, (a[0], a[1], 1.5), (0.22, 0.22, 5.0), C_FOND, mat=m_post)
# barreau saisi par le poing
if K.get('barreau'):
    bx, by = K['barreau']
    bloc('barreau_poing', None, (bx, by, 1.5), (0.11, 0.11, 5.0), C_FOND, mat=mat_simple('fer', (0.09, 0.085, 0.08), rugo=0.5, metal=0.6))
    if K.get('grille_pres'): panneau('grille_pres', (bx, by), K['grille_pres'], -1.0, 4.0)
# lanternes (hors champ net) : petit bloc emissif + lampe
m_lant = mat_simple('lanterne', (0.2, 0.15, 0.08), em=(1.0, 0.5, 0.18), ems=K.get('lant_em', 40.0))
for i, (x, y, z, pw) in enumerate(K['lanternes']):
    bloc('lanterne_%d' % i, None, (x, y, z), (0.25, 0.25, 0.3), C_FOND, mat=m_lant)
    bpy.ops.object.light_add(type='POINT', location=(x, y, z - 0.35)); l = bpy.context.active_object
    l.data.energy = pw; l.data.color = (1.0, 0.66, 0.36); l.data.shadow_soft_size = 0.15; ranger(l, C_FOND)
    l.name = 'lumiere_lant_%d' % i
# sol de pierre sombre (au cas ou il se voit dans le flou)
bpy.ops.mesh.primitive_plane_add(size=30, location=(cx, cy, 0)); sol = bpy.context.active_object
sol.data.materials.append(mat_simple('sol', (0.05, 0.04, 0.035), rugo=0.9)); ranger(sol, C_FOND)

# lumieres principales
for nom, L in V['lumieres'].items():
    bpy.ops.object.light_add(type=L.get('type', 'AREA'), location=L['loc']); l = bpy.context.active_object; l.name = nom
    l.data.energy = L['w']; l.data.color = L.get('col', (1, 0.7, 0.45))
    if l.data.type == 'SPOT': l.data.spot_size = math.radians(L.get('cone', 35)); l.data.spot_blend = L.get('flou', 0.5)
    if l.data.type == 'AREA':
        l.data.size = L.get('taille', 0.5)
        if 'cone' in L: l.data.spread = math.radians(L['cone'])
    else: l.data.shadow_soft_size = L.get('taille', 0.2)
    dirv = Vector(L['vise']) - Vector(L['loc']); l.rotation_euler = dirv.to_track_quat('-Z', 'Y').to_euler()
    ranger(l, C_FOND)

# brume : grand volume homogene + souffle (volume bruite devant la gueule)
bpy.ops.mesh.primitive_cube_add(size=1, location=(cx, cy, 2.0)); bz = bpy.context.active_object; bz.name = 'brume'
bz.scale = (2 * R + 4, 2 * R + 4, 6)
mb = bpy.data.materials.new('brume'); mb.use_nodes = True; nt = mb.node_tree; nt.nodes.clear()
vo = nt.nodes.new('ShaderNodeVolumePrincipled'); vo.inputs['Density'].default_value = V.get('brume', 0.035)
vo.inputs['Color'].default_value = (0.75, 0.66, 0.55, 1); vo.inputs['Anisotropy'].default_value = 0.45
nt.links.new(vo.outputs[0], nt.nodes.new('ShaderNodeOutputMaterial').inputs['Volume'])
bz.data.materials.append(mb); ranger(bz, C_FOND)

S = V.get('souffle')
if S:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=1, location=tuple(S['pos']))
    sf = bpy.context.active_object; sf.name = 'souffle'; sf.scale = S['taille']; sf.rotation_euler = (0, math.radians(S.get('incl', 0)), 0)
    ms = bpy.data.materials.new('souffle'); ms.use_nodes = True; nt = ms.node_tree; nt.nodes.clear()
    vo = nt.nodes.new('ShaderNodeVolumePrincipled'); vo.inputs['Color'].default_value = (0.9, 0.85, 0.8, 1)
    tc = nt.nodes.new('ShaderNodeTexCoord'); no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.2
    no.inputs['Detail'].default_value = 6
    gr = nt.nodes.new('ShaderNodeTexGradient'); gr.gradient_type = 'SPHERICAL'
    mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'
    cr = nt.nodes.new('ShaderNodeMapRange'); cr.inputs['From Min'].default_value = 0.45; cr.inputs['From Max'].default_value = 0.8
    cr.inputs['To Max'].default_value = S.get('dens', 1.5)
    nt.links.new(tc.outputs['Object'], no.inputs['Vector']); nt.links.new(tc.outputs['Object'], gr.inputs['Vector'])
    nt.links.new(no.outputs['Fac'], cr.inputs['Value'])
    nt.links.new(cr.outputs['Result'], mu.inputs[0]); nt.links.new(gr.outputs['Fac'], mu.inputs[1])
    nt.links.new(mu.outputs[0], vo.inputs['Density'])
    nt.links.new(vo.outputs[0], nt.nodes.new('ShaderNodeOutputMaterial').inputs['Volume'])
    sf.data.materials.append(ms); ranger(sf, C_FOND)

# ------------------------------------------------------------------ monde, camera, rendu
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.02, 0.016, 0.012, 1)
w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
Cm = V['camera']
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.location = Cm['loc']; cam.rotation_euler = (Vector(Cm['vise']) - Vector(Cm['loc'])).to_track_quat('-Z', 'Y').to_euler()
cam.data.lens = Cm['lens']; cam.data.sensor_width = 36
cam.data.dof.use_dof = True; cam.data.dof.focus_distance = (Vector(Cm['net']) - Vector(Cm['loc'])).length
cam.data.dof.aperture_fstop = Cm.get('f', 5.6)
sc.render.engine = 'CYCLES'
pr = bpy.context.preferences.addons['cycles'].preferences
for t in ('OPTIX', 'CUDA'):
    try:
        pr.compute_device_type = t; pr.get_devices(); [setattr(dv, 'use', True) for dv in pr.devices]; break
    except Exception: pass
sc.cycles.device = 'GPU'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True
sc.cycles.volume_step_rate = 2.0; sc.cycles.max_bounces = 6
sc.render.resolution_x = LARG; sc.render.resolution_y = round(LARG * 9 / 16); sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'None'
sc.view_settings.exposure = V.get('expo', 0.0)
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_depth = '16'
sc.render.filepath = OUT
# controle : aucun pixel ou Rayade (ou le souffle) passe devant le joueur
def controle(nx=240, ny=135):
    dg = bpy.context.evaluated_depsgraph_get()
    joueur = {o.name for c in (C_BASE, C_EXT, C_CAL) for o in c.objects}
    bz.hide_viewport = True; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    fr = cam.data.view_frame(scene=sc); Mc = cam.matrix_world
    tl, bl, br = fr[3], fr[2], fr[1]  # haut-gauche, bas-gauche, bas-droite (repere camera)
    n_j, n_dev = 0, 0; dev = {}
    for j in range(ny):
        for i in range(nx):
            u, v = (i + 0.5) / nx, (j + 0.5) / ny
            p = tl + (br - bl) * u + (bl - tl) * v
            o = Mc.translation; d = (Mc.to_3x3() @ p).normalized()
            hits = []; org = o.copy()
            for k in range(6):
                ok, loc, nor, idx, ob, _ = sc.ray_cast(dg, org, d)
                if not ok: break
                hits.append(ob.name); org = loc + d * 1e-4
                if ob.name in joueur: break
            if hits and hits[-1] in joueur:
                n_j += 1
                if hits[0] not in joueur:
                    n_dev += 1; dev[hits[0]] = dev.get(hits[0], 0) + 1
    bz.hide_viewport = False
    print('CONTROLE pixels joueur', n_j, 'masques par autre chose', n_dev, dev)
controle()
if BLEND: bpy.ops.wm.save_as_mainfile(filepath=BLEND)
bpy.ops.render.render(write_still=True)
print('RENDU', OUT)
