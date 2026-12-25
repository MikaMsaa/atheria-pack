# ST_PRE : pose un groupe (rigs d'un donneur C40_fac_*) dans le decor d'une autre scene, en memoire seulement.
# FAC_DONNEUR=<blend> ('' = personnages deja dans la scene) ; FAC_PLACES=json {fig:[x,y,z,lacet_deg]} ; FAC_F=image des poses du donneur
# FAC_CACHER=prefixes caches ; FAC_ARMES=json {fig:'m249'|...|null} remplace l'arme tenue par une arme TaCZ
import sys, json
from mathutils import Matrix
PREF = ('coupeur0', 'coupeur1', 'coupeur2', 'coupeur3', 'coupeur_chef')
ARME = {'fusil0': 'coupeur0', 'fusil1': 'coupeur1', 'fusil2': 'coupeur2', 'fusil3': 'coupeur3', 'fusil_chef': 'coupeur_chef'}
def qui(n):
    for p in PREF:
        if n.startswith(p + '_') or ('dos_' + p) in n or ('main_' + p) in n: return p
    return next((ARME[k] for k in sorted(ARME, key=len, reverse=True) if n == k or n.startswith(k + '.') or n.startswith(k + '_')), None)
def prepare(sc):
    e = os.environ; don = e.get('FAC_DONNEUR', ''); F = int(e.get('FAC_F', '70')); PL_ = json.loads(e.get('FAC_PLACES', '{}')); AR = json.loads(e.get('FAC_ARMES', '{}'))
    for pre in [x for x in e.get('FAC_CACHER', '').split(',') if x]:
        n = 0
        for o in sc.objects:
            if o.name.startswith(pre): o.hide_render = True; n += 1
        print('FAC cache %s : %d' % (pre, n), flush=True)
    if don:
        with bpy.data.libraries.load(don, link=False) as (src, dst): dst.objects = [n for n in src.objects if not n.startswith('ancien_') and qui(n)]
        obs = [o for o in dst.objects if o is not None]
        for o in obs:
            if o.name not in sc.objects: sc.collection.objects.link(o)
    else: obs = [o for o in sc.objects if not o.name.startswith('ancien_') and qui(o.name)]
    sc.frame_set(F); bpy.context.view_layer.update(); S = {o.name: o for o in obs}
    rigs = {qui(o.name): o for o in obs if o.type == 'ARMATURE'}
    print('FAC rigs', sorted(rigs), 'objets', len(obs), 'armes', [o.name for o in obs if o.name.startswith('fusil') or 'dos_' in o.name or 'main_' in o.name][:20], flush=True)
    dg = e.get('FAC_DEGAGER')          # x0,x1,y0,y1 ; plusieurs zones separees par '/' : figurants et vehicules caches
    if dg:
        n = 0
        for z in dg.split('/'):
            x0, x1, y0, y1 = [float(x) for x in z.split(',')]
            for o in sc.objects:
                t_ = o.matrix_world.translation
                if o not in obs and o.type == 'MESH' and not o.hide_render and x0 < t_.x < x1 and y0 < t_.y < y1 and -0.5 < t_.z < 4 and not o.name.startswith(('decor_', 'terrain', 'poteau', 'lampe', 'etal', 'toile')): o.hide_render = True; n += 1
        print('FAC degage %d objets' % n, flush=True)
    G_ = {}
    for p, r in rigs.items():
        b = r.pose.bones.get('head') or r.pose.bones[0]; c = r.matrix_world @ b.head
        g = bpy.data.objects.new('FAC_' + p, None); sc.collection.objects.link(g)
        for o in obs:
            if qui(o.name) == p and (o.parent is None or o.parent.name not in S): o.parent = g; o.matrix_parent_inverse = Matrix.Identity(4)
        G_[p] = (g, Vector((c.x, c.y, 0)))
    AS_ = {}
    if AR:
        sys.path.insert(0, r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/scripts')
        bpy.context.preferences.view.use_translate_new_dataname = False          # noms de noeuds anglais attendus par arme_tacz
        import arme_tacz as at
        for p, a in AR.items():
            for o in obs:
                if qui(o.name) == p and o.type != 'ARMATURE' and (o.name.startswith('fusil') or 'ak_' in o.name or 'dos_' in o.name):
                    ETAT.setdefault('RET', []).extend([o] + list(o.children_recursive))          # cachee, l'animation la reaffiche : retiree dans degager2
            if a: AS_[p] = at.importer(sc.collection, a, nom='FAC_arme_' + p)
    ETAT.update(G=G_, A=AS_, R=rigs, PL=PL_, O=obs)
ETAT = {}
def apres_frame(sc, p):
    sc.frame_set(int(p.get('pose', os.environ.get('FAC_F', '70')))); pl = p.get('places') or ETAT['PL']
    if p.get('fige') and not ETAT.get('fige'):          # garde la pose du groupe, puis remet le decor a l'image demandee (porte ouverte)
        ETAT['fige'] = True; av = {q: (r.matrix_world @ r.pose.bones['Hand.R'].head).copy() for q, r in ETAT['R'].items()}
        for o in ETAT['O']:
            if o.animation_data and o.animation_data.action: o.animation_data.action = None
        sc.frame_set(p['f']); bpy.context.view_layer.update()
        print('FAC fige, ecart des mains', {q: round((r.matrix_world @ r.pose.bones['Hand.R'].head - av[q]).length, 3) for q, r in ETAT['R'].items()}, flush=True)
    elif p.get('fige'): sc.frame_set(p['f'])
    if not ETAT.get('deg2'): ETAT['deg2'] = True; degager2(sc)
    for q, (g, c) in ETAT['G'].items():
        v = pl.get(q)
        for o in [g] + list(g.children_recursive): 
            if v is None: o.hide_render = True
        if v and q not in ETAT.setdefault('SOL', {}):          # sol reel sous les pieds
            dd = bpy.context.evaluated_depsgraph_get(); ori = Vector((v[0], v[1], 1.2)); nous = {x.name for h, _ in ETAT['G'].values() for x in h.children_recursive}; zz = None
            for _ in range(30):
                ok, lo, nn, i_, ob, m_ = sc.ray_cast(dd, ori, Vector((0, 0, -1)), distance=4)
                if not ok: break
                if ob.name not in nous and not ob.hide_render and nn.z > .7 and max(ob.dimensions.x, ob.dimensions.y) > 1.5: zz = lo.z; break
                ori = lo - Vector((0, 0, .002))
            ETAT['SOL'][q] = v[2] if zz is None else zz; print('FAC sol', q, v[2], '->', zz, flush=True)
        if v: v = [v[0], v[1], ETAT['SOL'][q], v[3]]
        if v: g.matrix_world = Matrix.Translation(Vector(v[:3])) @ Matrix.Rotation(math.radians(v[3]), 4, 'Z') @ Matrix.Translation(-c)
    bpy.context.view_layer.update()
    for q, (E_, pts) in ETAT['A'].items():          # poignee dans la main droite, canon vers la main gauche
        r = ETAT['R'][q]; hd = r.matrix_world @ r.pose.bones['Hand.R'].head; hg = r.matrix_world @ r.pose.bones['Hand.L'].head
        x = (hg - hd).normalized(); z = Vector((0, 0, 1)); z = (z - z.dot(x) * x).normalized(); y = z.cross(x)
        Rf = Matrix((x, y, z)).transposed() @ (Vector(pts['garde_main']) - Vector(pts['poignee'])).normalized().rotation_difference(Vector((1, 0, 0))).to_matrix()
        E_.rotation_mode = 'QUATERNION'; E_.rotation_quaternion = Rf.to_quaternion(); av_ = (ETAT['G'][q][0].matrix_world.to_3x3() @ Vector((0, -1, 0))).normalized(); E_.location = hd - Rf @ Vector(pts['poignee']) + av_ * float(os.environ.get('FAC_AVANCE', '0.16'))
        print('FAC arme %s mains %.2f m (arme %.2f m)' % (q, (hg - hd).length, (Vector(pts['garde_main']) - Vector(pts['poignee'])).length), flush=True)
    bpy.context.view_layer.update()
    if p.get('tele'): choisir(sc, p, pl)
    for o in ETAT.pop('LUM', []): bpy.data.objects.remove(o)
    ETAT['LUM'] = []; ch = Vector(pl['coupeur_chef'][:3])
    for k, (dx, dy, h, w, col, ta) in enumerate(p.get('lum', [])):          # lumieres d'appoint relatives au chef
        L = bpy.data.lights.new('FAC_lum%d' % k, 'AREA'); L.energy = w; L.color = col; L.size = ta
        o = bpy.data.objects.new('FAC_lum%d' % k, L); sc.collection.objects.link(o); o.location = ch + Vector((dx, dy, h))
        o.rotation_euler = (ch + Vector((-.3, .5, 1.3)) - o.location).to_track_quat('-Z', 'Y').to_euler(); ETAT['LUM'].append(o)
    if not ETAT.get('liste'):
        ETAT['liste'] = True; ded = {o.name for g, _ in ETAT['G'].values() for o in g.children_recursive}; xs = [v[0] for v in pl.values()]; ys = [v[1] for v in pl.values()]
        print('FAC voisins', sorted({o.name for o in sc.objects if o.type == 'MESH' and not o.hide_render and o.name not in ded and max(o.dimensions) < 4 and min(xs) - 4 < (o.matrix_world @ Vector(o.bound_box[0])).x < max(xs) + 4 and min(ys) - 5 < (o.matrix_world @ Vector(o.bound_box[0])).y < max(ys) + 3})[:60], flush=True)
        print('FAC objets coupeur0', [o.name for o in ETAT['O'] if qui(o.name) == 'coupeur0' and not o.hide_render and o.type == 'MESH' and 'BPS' not in o.name][:30], flush=True)
def choisir(sc, p, pl):
    """p['tele'] = {az:[deg], d:[m], h:[m], d0}: garde la place la plus lointaine d'ou toutes les tetes et les pieds sont visibles ; focale mise a l'echelle."""
    dg = bpy.context.evaluated_depsgraph_get(); t = p['tele']; dedans = set()
    for g, _ in ETAT['G'].values(): dedans |= {o.name for o in g.children_recursive}
    pts = [Vector((v[0], v[1], v[2] + h)) for v in pl.values() for h in (0.25, 1.0, 1.75)]
    tete = max(pl, key=lambda q: -pl[q][1]); c = Vector(pl.get('coupeur_chef', pl[tete])[:3]); base = t.get('face', 0)
    def libre(a, b):
        u = (b - a).normalized(); reste = (b - a).length - 0.05; o = a.copy()
        for _ in range(40):
            ok, loc, n, i, ob, m = sc.ray_cast(dg, o, u, distance=reste)
            if not ok: return True
            if ob.name not in dedans and not ob.hide_render: return False
            av = (loc - o).length + 0.01; o = o + u * av; reste -= av
            if reste <= 0: return True
        return True
    res = []
    for d in t['d']:
        for az in t['az']:
            for h in t['h']:
                k = math.radians(az + base); L = c + Vector((math.sin(k) * d, -math.cos(k) * d, h))
                res.append((sum(libre(L, q) for q in pts) / len(pts), d, -abs(az), L, az, h))
    res.sort(key=lambda r: (round(r[0], 2), r[1], r[2]), reverse=True); s, d, _, L, az, h = res[0]
    p['loc'] = list(L); p['lens'] = max(18, p['lens'] * d / t['d0'])
    print('FAC tele %s visible %.0f %% d %.0f az %.0f h %.1f focale %.0f | suivants %s' % (p['id'], 100 * s, d, az, h, p['lens'], [(round(r[0], 2), r[1], r[4], r[5]) for r in res[1:4]]), flush=True)

def degager2(sc):
    dg = os.environ.get('FAC_DEGAGER')
    for o in set(ETAT.get('RET', [])) | {o for o in sc.objects if o.name in os.environ.get('FAC_RETIRER', '').split(',')}:
        for c in list(o.users_collection): c.objects.unlink(o)
    if not dg: return
    ev = bpy.context.evaluated_depsgraph_get(); ded = set(o.name for o in ETAT['O']); vus = []; ret = [o for o in sc.objects if o.type == 'MESH' and o.name.startswith('S_')]          # l'animation reaffiche un objet cache : retire de la scene en memoire
    for z in dg.split('/'):
        x0, x1, y0, y1 = [float(x) for x in z.split(',')]
        for o in sc.objects:
            if o.type != 'MESH' or o.hide_render or o.name in ded or o.name.startswith(('FAC_', 'decor_', 'terrain', 'poteau', 'lampe', 'etal', 'toile')): continue
            e = o.evaluated_get(ev); b = [e.matrix_world @ Vector(c) for c in e.bound_box]; m = sum(b, Vector()) / 8; t = max((b[6] - b[0]).length, 0)
            if x0 < m.x < x1 and y0 < m.y < y1 and -0.5 < m.z < 5 and t < 5: vus.append(o.name); ret.append(o)
    for o in set(ret):
        for c in list(o.users_collection): c.objects.unlink(o)
    print('FAC degage2', len(vus), vus[:25], flush=True)
