# mclib : modeles Minecraft (format grober.json : parties, cubes, poses) -> maillages Blender avec UV de boite
import bpy, math, json
import numpy as np

def _rx(a):
    c, s = math.cos(a), math.sin(a); return np.array([[1,0,0,0],[0,c,-s,0],[0,s,c,0],[0,0,0,1.]])
def _ry(a):
    c, s = math.cos(a), math.sin(a); return np.array([[c,0,s,0],[0,1,0,0],[-s,0,c,0],[0,0,0,1.]])
def _rz(a):
    c, s = math.cos(a), math.sin(a); return np.array([[c,-s,0,0],[s,c,0,0],[0,0,1,0],[0,0,0,1.]])
def _t(x, y, z):
    m = np.eye(4); m[:3, 3] = (x, y, z); return m

# espace modele MC (pixels, y vers le bas, face avant vers -z) -> Blender (m, z haut, face avant vers -Y)
# rendu MC : scale(-1,-1,1) + translate 1.501, entite tournee de 180 degres : X=x, Yup=-y, Zmc=-z
def mc2bl(p, base=(0, 0, 0)):
    x, y, z = p
    return (x / 16 + base[0], z / 16 + base[1], -y / 16 + 1.501 + base[2])

def boite(cu, M, tw, th):
    """cu: o,s,uv,inf,mir. Renvoie 8 sommets (espace MC transforme) et 6 faces (indices, uv)"""
    (x0, y0, z0), (dx, dy, dz) = cu['o'], cu['s']
    g = cu.get('inf', 0.0)
    u, v = cu['uv']
    a0, b0, c0 = x0 - g, y0 - g, z0 - g
    a1, b1, c1 = x0 + dx + g, y0 + dy + g, z0 + dz + g
    if cu.get('mir'): a0, a1 = a1, a0
    V = [(a0,b0,c0),(a1,b0,c0),(a1,b1,c0),(a0,b1,c0),(a0,b0,c1),(a1,b0,c1),(a1,b1,c1),(a0,b1,c1)]
    f7 = u; f8 = u + dz; f9 = u + dz + dx; f10 = u + dz + dx + dx; f11 = u + dz + dx + dz; f12 = u + dz + dx + dz + dx
    f13 = v; f14 = v + dz; f15 = v + dz + dy
    F = [([5,4,0,1], f8,f13,f9,f14), ([2,3,7,6], f9,f14,f10,f13), ([0,4,7,3], f7,f14,f8,f15),
         ([1,0,3,2], f8,f14,f9,f15), ([5,1,2,6], f9,f14,f11,f15), ([4,5,6,7], f11,f14,f12,f15)]
    out = []
    # boite sans epaisseur : les 2 grandes faces sont confondues (bandes noires, hachures). On les separe de 0.03 px
    # et on jette les tranches vides. Meme rendu que le jeu, ou la face arriere est eliminee.
    plat = [i for i, t in enumerate((dx, dy, dz)) if t == 0 and g == 0]
    if plat:
        e = 0.03; ax = plat[0]
        W = [list(p) for p in V]
        grandes = {0: ((0, 4, 7, 3), (5, 1, 2, 6)), 1: ((5, 4, 0, 1), (2, 3, 7, 6)), 2: ((1, 0, 3, 2), (4, 5, 6, 7))}[ax]
        for q, sg in zip(grandes, (-1, 1)):
            for i in q: W[i][ax] += sg * e / 2
        V = [tuple(p) for p in W]
        F = [f for f in F if tuple(f[0]) in grandes]
    V = [tuple((M @ np.array([*p, 1.0]))[:3]) for p in V]
    for idx, u1, v1, u2, v2 in F:
        uv = [(u2, v1), (u1, v1), (u1, v2), (u2, v2)]
        if cu.get('mir'): idx = idx[::-1]; uv = uv[::-1]
        out.append((idx, [(a / tw, 1 - b / th) for a, b in uv]))
    return V, out

def construire(nom, parts, tex_wh, mat, extra=None, base=(0, 0, 0), filtre=None, rootM=None):
    """extra: {nom_partie: (rx, ry, rz) ajoutes a la pose, ou dict pose complete 'pose':[...]}; filtre(nom)->bool"""
    extra = extra or {}
    tw, th = tex_wh
    verts, faces, uvs = [], [], []
    def walk(n, M, garder):
        p = parts[n]
        pose = list(p['pose'])
        e = extra.get(p['name'])
        if e is not None:
            if len(e) == 6: pose = list(e)
            else: pose[3] += e[0]; pose[4] += e[1]; pose[5] += e[2]
        M2 = M @ _t(*pose[:3]) @ _rz(pose[5]) @ _ry(pose[4]) @ _rx(pose[3])
        ok = garder and (filtre is None or filtre(p['name']))
        if ok:
            for cu in p['cubes']:
                V, F = boite(cu, M2, tw, th)
                b = len(verts)
                verts.extend(mc2bl(q, base) for q in V)
                for idx, uv in F:
                    faces.append([b + i for i in idx]); uvs.append(uv)
        for k in p['kids']: walk(k, M2, ok if filtre is None else garder)
    walk('__root__', rootM if rootM is not None else np.eye(4), True)
    me = bpy.data.meshes.new(nom)
    me.from_pydata(verts, [], faces)
    uvl = me.uv_layers.new(name='UV')
    for poly, uv in zip(me.polygons, uvs):
        for li, q in zip(poly.loop_indices, uv): uvl.data[li].uv = q
    me.materials.append(mat)
    ob = bpy.data.objects.new(nom, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob

def mat_image(nom, chemin, emission=None, alpha='clip', rugo=0.85, spec=0.25):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    nt = m.node_tree; n = nt.nodes; n.clear()
    out = n.new('ShaderNodeOutputMaterial')
    bs = n.new('ShaderNodeBsdfPrincipled')
    im = n.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(chemin, check_existing=True); im.interpolation = 'Closest'
    nt.links.new(im.outputs['Color'], bs.inputs['Base Color'])
    nt.links.new(im.outputs['Alpha'], bs.inputs['Alpha'])
    bs.inputs['Roughness'].default_value = rugo
    try: bs.inputs['Specular IOR Level'].default_value = spec
    except Exception: pass
    if emission:
        em = n.new('ShaderNodeTexImage'); em.image = bpy.data.images.load(emission, check_existing=True); em.interpolation = 'Closest'
        nt.links.new(em.outputs['Color'], bs.inputs['Emission Color'])
        bs.inputs['Emission Strength'].default_value = 1.0
        m['_em'] = em.name
    nt.links.new(bs.outputs['BSDF'], out.inputs['Surface'])
    return m

# joueur 64x64 classique (bras 4 px) : (nom, texOffs base, texOffs couche ext, origine, taille, pivot, gonflement ext)
JOUEUR = {
    'Head': ((0, 0), (32, 0), (-4, -8, -4), (8, 8, 8), (0, 0, 0), 0.5),
    'Body': ((16, 16), (16, 32), (-4, 0, -2), (8, 12, 4), (0, 0, 0), 0.25),
    'RightArm': ((40, 16), (40, 32), (-3, -2, -2), (4, 12, 4), (-5, 2, 0), 0.25),
    'LeftArm': ((32, 48), (48, 48), (-1, -2, -2), (4, 12, 4), (5, 2, 0), 0.25),
    'RightLeg': ((0, 16), (0, 32), (-2, 0, -2), (4, 12, 4), (-1.9, 12, 0), 0.25),
    'LeftLeg': ((16, 48), (0, 48), (-2, 0, -2), (4, 12, 4), (1.9, 12, 0), 0.25),
}

def parts_joueur(couche, rot=None, slim=False):
    """couche 'base' ou 'ext' ; rot: {partie: (rx,ry,rz)}"""
    rot = rot or {}
    P = {'__root__': {'name': '__root__', 'cubes': [], 'pose': [0]*6, 'kids': []}}
    for k, (tb, te, o, s, piv, g) in JOUEUR.items():
        if slim and k in ('RightArm', 'LeftArm'):
            s = (3, 12, 4); o = (-2, -2, -2) if k == 'RightArm' else (-1, -2, -2)
        r = rot.get(k, (0, 0, 0))
        uv = tb if couche == 'base' else te
        P[k] = {'name': k, 'pose': [*piv, *r], 'kids': [],
                'cubes': [{'o': list(o), 's': list(s), 'uv': list(uv), 'inf': 0.0 if couche == 'base' else g, 'mir': False}]}
        P['__root__']['kids'].append(k)
    return P

def matrice_partie(parts, nom, extra=None):
    """matrice MC cumulee de la partie 'nom'"""
    extra = extra or {}
    res = {}
    def walk(n, M):
        p = parts[n]; pose = list(p['pose']); e = extra.get(p['name'])
        if e is not None:
            if len(e) == 6: pose = list(e)
            else: pose[3] += e[0]; pose[4] += e[1]; pose[5] += e[2]
        M2 = M @ _t(*pose[:3]) @ _rz(pose[5]) @ _ry(pose[4]) @ _rx(pose[3])
        if p['name'] == nom and nom not in res: res[nom] = M2
        for k in p['kids']: walk(k, M2)
    walk('__root__', np.eye(4))
    return res.get(nom)
