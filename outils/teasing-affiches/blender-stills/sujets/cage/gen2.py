s=open('cage.py',encoding='utf-8').read()
s=s.replace('import mclib\n','import mclib2 as mclib\n')
def cut(a,b,new):
    global s
    i=s.index(a); j=s.index(b,i); s=s[:i]+new+s[j:]
# feuilles du visage et bras gauche refait
s=s.replace("ob = mclib.construire('Grober', P, d['tex'], mg, extra=extra)","""def sous(nom):
    k = next(k for k in P if P[k]['name'] == nom); R = set()
    def w(k): R.add(P[k]['name']); [w(c) for c in P[k]['kids']]
    w(k); return R
CACH = set()
for n in G.get('cacher', []): CACH |= sous(n)
ob = mclib.construire('Grober', P, d['tex'], mg, extra=extra, filtre=lambda n: n not in CACH)""")
cut("# poing gauche sur le barreau : IK","def sous(nom)","")
cut("# ------------------------------------------------------------------ Joueur","# ------------------------------------------------------------------ cage","""# ------------------------------------------------------------------ poing de Rayade (cubes main + avant-bras du modele)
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

""")
# barres nettes du fond
s=s.replace("# lanternes (hors champ net)","""mfer = mat_simple('fer_fond', (0.16, 0.16, 0.17), rugo=0.45, metal=0.5)
for i, (x, y) in enumerate(K.get('barres_fond', [])): bloc('barre_fond_%d' % i, None, (x, y, 1.5), (K['barres_ep'], K['barres_ep'], 5.0), C_FOND, mat=mfer)
for i, z in enumerate(K.get('traverses', [])): bloc('traverse_%d' % i, None, (0, K['barres_fond'][0][1], z), (8, K['barres_ep'], K['barres_ep']), C_FOND, mat=mfer)
# lanternes (hors champ net)""")
s=s.replace("(0.11, 0.11, 5.0), C_FOND, mat=mat_simple('fer', (0.09, 0.085, 0.08)","(0.13, 0.13, 5.0), C_FOND, mat=mat_simple('fer', (0.25, 0.25, 0.26)")
open('cage2.py','w',encoding='utf-8').write(s)
s=open('cage2.py',encoding='utf-8').read()
a="# lumieres principales\n"
assert a in s
s=s.replace(a,a+"""# dosage automatique : clarte moyenne du visage du skin (couche ext comprise), en lineaire
f = a0[8:16, 8:16].copy(); e_ = a0[8:16, 40:48]; f[..., :3] = f[..., :3] * (1 - e_[..., 3:]) + e_[..., :3] * e_[..., 3:]
li = np.where(f[..., :3] <= 0.04045, f[..., :3] / 12.92, ((f[..., :3] + 0.055) / 1.055) ** 2.4) @ np.array([0.2126, 0.7152, 0.0722])
cl = 0.6 * li.mean() + 0.4 * np.percentile(li, 90); DOSE = float(np.clip((0.145 / cl) ** 0.75, 0.2, 1.25))
print('DOSE clarte', round(float(cl), 3), 'lumiere x', round(DOSE, 2))
for n_ in ('cle', 'corps_joueur', 'contre_joueur'):
    if n_ in V['lumieres']: V['lumieres'][n_]['w'] *= DOSE
""")
open('cage2.py','w',encoding='utf-8').write(s)
