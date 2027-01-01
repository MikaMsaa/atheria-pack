# Cage de Rayade : Groberfub (vrai modele Spore) derriere un joueur effraye, cage octogonale sombre
# blender -b --python cage.py -- <variante.json> <sortie.png> <largeur> <samples> [save.blend]
# Collections separees pour le futur montage automatique :
#   Fond_Rayade (Grober, cage, lanternes, brume, souffle)  |  Joueur_Base  |  Joueur_Ext  |  Joueur_Calque (lunettes, yeux, bouche)
import bpy, sys, os, json, math
import numpy as np
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import mclib2 as mclib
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
def sous(nom):
    k = next(k for k in P if P[k]['name'] == nom); R = set()
    def w(k): R.add(P[k]['name']); [w(c) for c in P[k]['kids']]
    w(k); return R
CACH = set()
for n in G.get('cacher', []): CACH |= sous(n)
ob = mclib.construire('Grober', P, d['tex'], mg, extra=extra, filtre=lambda n: n not in CACH)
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

# ------------------------------------------------------------------ poing de Rayade (cubes main + avant-bras du modele)
F = V['poing']; px = 1 / 16
def boite_tex(nom, cubes, M, c, mat=mg, tex=(256, 256)):
    vs, fs, us = [], [], []
    for cu in cubes:
        v, f = mclib.boite(cu, np.eye(4), *tex); b = len(vs)
        vs += [(q[0] * px, q[2] * px, -q[1] * px) for q in v]
        for idx, uv in f: fs.append([b + i for i in idx]); us.append(uv)
    me = bpy.data.meshes.new(nom); me.from_pydata(vs, [], fs); ul = me.uv_layers.new(name='UV')
    for po, uv in zip(me.polygons, us):
        for li, q in zip(po.loop_indices, uv): ul.data[li].uv = q
    me.materials.append(mat); o = bpy.data.objects.new(nom, me); c.objects.link(o); o.matrix_world = M; return o
MP = Matrix.Translation(Vector(F['pos'])) @ Euler((0, math.radians(F.get('angle', -100)), math.radians(F.get('lacet', 0)))).to_matrix().to_4x4()
boite_tex('Poing_bras', [{'o': [-3, -14, -3], 's': [6, 11, 6], 'uv': [26, 81]}, {'o': [-3.5, -3, -3.5], 's': [7, 6, 7], 'uv': [50, 81]}], MP, C_FOND)
# doigts : 4 boites prises dans la texture de la main, repliees devant le barreau
r = 1.25  # demi-epaisseur du barreau (px)
for i in range(4):
    x = -3.5 + i * 1.8; L = [5.6, 6.0, 5.8, 5.0][i]
    boite_tex('Doigt_%d' % i, [{'o': [x, 3 - 0.2, -3.5 - 2 * r - 1.6], 's': [1.6, 1.7, 5.5], 'uv': [52 + i, 84]},
                              {'o': [x, 4.5 - L, -3.5 - 2 * r - 1.7], 's': [1.6, L, 1.6], 'uv': [57 + 2 * i, 87]}], MP, C_FOND)
pb = MP @ Vector((0, (-3.5 - r) * px, 0))
K0 = V['cage']; K0['barreau'] = [pb.x, pb.y]

# ------------------------------------------------------------------ Joueur : son vrai skin, rien de dessine par-dessus
J = V['joueur']
SKIN = os.path.join(D, J['skin'])
im0 = bpy.data.images.load(SKIN); a0 = np.array(im0.pixels[:]).reshape(64, 64, 4)[::-1]
SLIM = bool(a0[20:32, 54:56, 3].max() < 0.01); print('SKIN', J['skin'], 'bras fins', SLIM)
Mj_obj = Matrix.Translation(Vector(J['pos'])) @ Euler([math.radians(v) for v in J['incl']]).to_matrix().to_4x4()
RH = J['tete_rot']; Mh = mclib._t(*J['tete_pos']) @ mclib._rz(RH[2]) @ mclib._ry(RH[1]) @ mclib._rx(RH[0])
def h2w(p): return Mj_obj @ Vector(mclib.mc2bl(tuple((Mh @ np.array([*p, 1]))[:3])))
HR = J.get('rangees', [1] * 8); cum = np.concatenate([[0], np.cumsum(HR)]); TOT = cum[-1]
def mail(nom, quads, m, c):
    vs, fs, us = [], [], []
    for q, uv in quads:
        fs.append(list(range(len(vs), len(vs) + 4))); us.append(uv)
        vs += [tuple(Mj_obj @ Vector(mclib.mc2bl(tuple(p[:3])))) for p in q]
    me = bpy.data.meshes.new(nom); me.from_pydata(vs, [], fs); ul = me.uv_layers.new(name='UV')
    for po, uv in zip(me.polygons, us):
        for li, (a, b) in zip(po.loop_indices, uv): ul.data[li].uv = (a / 64, 1 - b / 64)
    me.materials.append(m); o = bpy.data.objects.new(nom, me); c.objects.link(o); return o
def prisme(M, x0, x1, z0, z1, ys, vs_, u, v, haut=True, bas=True):
    '''boite decoupee en rangees : ys = hauteurs (MC), vs_ = lignes de texture ; u,v = coin de la boite UV'''
    dx, dz = round(x1 - x0), round(z1 - z0)
    Q = []; T = lambda *p: (M @ np.array([*p, 1.0]))[:3]
    dx, dz = prisme.dx, prisme.dz
    for i in range(len(ys) - 1):
        a, b = ys[i], ys[i + 1]; va, vb = vs_[i], vs_[i + 1]
        for (p, q, ua, ub) in (((x0, z0), (x1, z0), u + dz, u + dz + dx), ((x1, z0), (x1, z1), u + dz + dx, u + 2 * dz + dx),
                               ((x1, z1), (x0, z1), u + 2 * dz + dx, u + 2 * dz + 2 * dx), ((x0, z1), (x0, z0), u, u + dz)):
            Q.append(([T(p[0], a, p[1]), T(q[0], a, q[1]), T(q[0], b, q[1]), T(p[0], b, p[1])], [(ua, va), (ub, va), (ub, vb), (ua, vb)]))
    for ok, y, uu in ((haut, ys[0], u + dz), (bas, ys[-1], u + dz + dx)):
        if ok: Q.append(([T(x0, y, z1), T(x1, y, z1), T(x1, y, z0), T(x0, y, z0)], [(uu, v), (uu + dx, v), (uu + dx, v + dz), (uu, v + dz)]))
    return Q
# NB : vu de face, le bord gauche de l'image (u petit) est du cote x MC negatif (droite du perso)
AW = 3 if SLIM else 4
def seg(A, B):
    Y = np.array(B) - np.array(A); L = np.linalg.norm(Y); Y = Y / L
    X = np.array([1.0, 0, 0]); X = X - Y * (X @ Y); X /= np.linalg.norm(X); Z = np.cross(X, Y)
    M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = X, Y, Z, A; return M, L
for couche, c, g in (('base', C_BASE, 0.0), ('ext', C_EXT, 0.25)):
    m = mclib.mat_image('skin_' + couche, SKIN, rugo=0.75, spec=0.2); ext = couche == 'ext'
    gt = 0.5 if ext else 0.0
    prisme.dx, prisme.dz = 8, 8
    ys = [-TOT - gt + (TOT + 2 * gt) * q / TOT for q in cum]
    mail('Joueur_tete_' + couche, prisme(Mh, -4 - gt, 4 + gt, -4 - gt, 4 + gt, ys, [8 + i for i in range(9)], 32 if ext else 0, 0), m, c)
    prisme.dx, prisme.dz = 8, 4
    mail('Joueur_corps_' + couche, prisme(np.eye(4), -4 - g, 4 + g, -2 - g, 2 + g, [-g, 12 + g], [36 if ext else 20, 48 if ext else 32], 16, 32 if ext else 16), m, c)
    prisme.dx, prisme.dz = AW, 4
    for cote, sg in (('droit', -1), ('gauche', 1)):
        u, v = ((40, 32) if ext else (40, 16)) if sg < 0 else ((48, 48) if ext else (32, 48))
        S0 = np.array([sg * (4.1 + AW / 2), J['epaule_y'], 0.0])
        E0 = S0 + np.array([sg * J['coude'][0], J['coude'][1], J['coude'][2]])
        H0 = (Mh @ np.array([sg * (4.55 + AW / 2 + J['main'][0]), J['main'][1], J['main'][2], 1]))[:3]
        w = AW / 2 + g; Q = []
        M1, L1 = seg(S0, E0); Q += prisme(M1, -w, w, -2 - g, 2 + g, [-1.8 - g, L1 + 1.4], [v + 4, v + 10], u, v, True, False)
        M2, L2 = seg(E0, H0); Q += prisme(M2, -w, w, -2 - g, 2 + g, [-1.9 - g, L2 + g], [v + 10, v + 16], u, v, False, True)
        # fermeture des coudes avec la ligne de texture voisine
        for Mq, y in ((M1, L1 + 1.4), (M2, -1.9 - g)):
            T = lambda *p: (Mq @ np.array([*p, 1.0]))[:3]
            Q.append(([T(-w, y, -2 - g), T(w, y, -2 - g), T(w, y, 2 + g), T(-w, y, 2 + g)], [(u + 4, v + 9.05), (u + 4 + AW, v + 9.05), (u + 4 + AW, v + 9.95), (u + 4, v + 9.95)]))
        mail('Joueur_bras_%s_%s' % (cote, couche), Q, m, c)
# gouttes de sueur : objets separes, cubes empiles
mg_ = mat_simple('sueur', (0.16, 0.45, 0.85), rugo=0.2, em=(0.35, 0.65, 1.0), ems=J.get('sueur_em', 0.25))
mgh = mat_simple('sueur_reflet', (0.7, 0.88, 1), rugo=0.2, em=(0.9, 0.97, 1.0), ems=J.get('sueur_em', 0.25) * 2.5)
fy = TOT / 8
for x, y, z, t in J['gouttes']:
    for (a, b, dx, dy, dz, mm) in ((0, 0, 1, 1, 0.6, mg_), (0, -0.75, 0.5, 0.6, 0.45, mg_), (-0.22, 0.1, 0.3, 0.4, 0.7, mgh)):
        X0, X1, Y0, Y1, Z0, Z1 = x + (a - dx / 2) * t, x + (a + dx / 2) * t, y * fy + (b - dy / 2) * t, y * fy + (b + dy / 2) * t, z - dz * t, z
        vs = [tuple(h2w((q, w_, e))) for q in (X0, X1) for w_ in (Y0, Y1) for e in (Z0, Z1)]
        me = bpy.data.meshes.new('goutte'); me.from_pydata(vs, [], [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]])
        me.materials.append(mm); o = bpy.data.objects.new('goutte', me); C_CAL.objects.link(o)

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
    bloc('barreau_poing', None, (bx, by, 1.5), (0.13, 0.13, 5.0), C_FOND, mat=mat_simple('fer', (0.25, 0.25, 0.26), rugo=0.5, metal=0.6))
    if K.get('grille_pres'): panneau('grille_pres', (bx, by), K['grille_pres'], -1.0, 4.0)
mfer = mat_simple('fer_fond', (0.16, 0.16, 0.17), rugo=0.45, metal=0.5)
for i, (x, y) in enumerate(K.get('barres_fond', [])): bloc('barre_fond_%d' % i, None, (x, y, 1.5), (K['barres_ep'], K['barres_ep'], 5.0), C_FOND, mat=mfer)
for i, z in enumerate(K.get('traverses', [])): bloc('traverse_%d' % i, None, (0, K['barres_fond'][0][1], z), (8, K['barres_ep'], K['barres_ep']), C_FOND, mat=mfer)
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
# dosage automatique : clarte moyenne du visage du skin (couche ext comprise), en lineaire
f = a0[8:16, 8:16].copy(); e_ = a0[8:16, 40:48]; f[..., :3] = f[..., :3] * (1 - e_[..., 3:]) + e_[..., :3] * e_[..., 3:]
li = np.where(f[..., :3] <= 0.04045, f[..., :3] / 12.92, ((f[..., :3] + 0.055) / 1.055) ** 2.4) @ np.array([0.2126, 0.7152, 0.0722])
cl = 0.6 * li.mean() + 0.4 * np.percentile(li, 90); DOSE = float(np.clip((0.145 / cl) ** 0.75, 0.2, 1.25))
print('DOSE clarte', round(float(cl), 3), 'lumiere x', round(DOSE, 2))
for n_ in ('cle', 'corps_joueur', 'contre_joueur'):
    if n_ in V['lumieres']: V['lumieres'][n_]['w'] *= DOSE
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
