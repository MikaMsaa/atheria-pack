# 16/12 image 5 v2 (in memory only, nothing saved): Mamoudzou far tiles (assets/monde_mf_loinB, origin MC 2941 67 -745) placed
# at their real place relative to the C19 jetty (origin MC 3088 63 -1456, under terrain_reel). Smoke/plane/sun moves come later.
from mathutils import Matrix
LOIN = r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/assets/monde_mf_loinB'
def prepare(sc):
    piv = bpy.data.objects['terrain_reel']
    vp = bpy.data.objects.new('ville_piv', None); sc.collection.objects.link(vp)
    vp.matrix_world = piv.matrix_world @ Matrix.Translation((2941 - 3088, -(-745 + 1456), 67 - 63))
    n = 0
    for i in (1, 2, 3, 4):
        with bpy.data.libraries.load('%s/loin_B%d.blend' % (LOIN, i), link=False) as (src, dst): dst.objects = list(src.objects)
        for o in dst.objects:
            if o is None or o.type not in ('MESH', 'EMPTY'): continue
            sc.collection.objects.link(o)
            if o.parent is None: o.parent = vp; o.matrix_parent_inverse = Matrix.Identity(4)
            n += 1
    bpy.context.view_layer.update()
    import itertools
    mn = [1e9] * 3; mx = [-1e9] * 3
    for o in vp.children_recursive:
        if o.type != 'MESH': continue
        for c in o.bound_box:
            v = o.matrix_world @ Vector(c)
            for k in range(3): mn[k] = min(mn[k], v[k]); mx[k] = max(mx[k], v[k])
    print('IMG5 ville %d objets, boite monde %s %s' % (n, [round(x) for x in mn], [round(x) for x in mx]), flush=True)
    for o in sc.objects:
        if o.type == 'MESH' and o.name.startswith('decor_water'): print('IMG5 eau', o.name, flush=True)

def apres_frame(sc, p):
    if p['id'].startswith('dessus'):          # plan view: no world fog/volume
        w = sc.world
        if w and w.use_nodes:
            for l in list(w.node_tree.links):
                if l.to_socket.name == 'Volume': w.node_tree.links.remove(l)
        for o in sc.objects:
            if o.type == 'MESH' and o.active_material and any(n.type in ('PRINCIPLED_VOLUME', 'VOLUME_SCATTER', 'VOLUME_ABSORPTION') for n in (o.active_material.node_tree.nodes if o.active_material.node_tree else [])):
                o.hide_render = True
