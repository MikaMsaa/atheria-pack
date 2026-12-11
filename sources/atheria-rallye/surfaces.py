# Pour chaque region : les 3 surfaces praticables les plus hautes de chaque colonne
# (bloc plein avec au moins 2 cases libres au-dessus), leur bloc et leur hauteur libre.
# Usage : python3 -I surfaces.py DOSSIER_REGION DOSSIER_SORTIE
import sys, os, json, re, numpy as np
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import anvil

YMIN, YMAX = -64, 320
H = YMAX - YMIN

# Blocs sans collision pour une voiture (les feuilles sont traversees par les vehicules MTS).
LIBRE_EXACT = set('''air cave_air void_air short_grass tall_grass fern large_fern dead_bush vine glow_lichen
light structure_void snow fire soul_fire cobweb sugar_cane kelp kelp_plant seagrass tall_seagrass
torch wall_torch soul_torch soul_wall_torch redstone_torch redstone_wall_torch redstone_wire lever tripwire tripwire_hook
rail powered_rail detector_rail activator_rail ladder string moss_carpet pink_petals spore_blossom hanging_roots
sweet_berry_bush cave_vines cave_vines_plant twisting_vines twisting_vines_plant weeping_vines weeping_vines_plant
dandelion poppy blue_orchid allium azure_bluet red_tulip orange_tulip white_tulip pink_tulip oxeye_daisy cornflower
lily_of_the_valley wither_rose sunflower lilac rose_bush peony torchflower pitcher_plant brown_mushroom red_mushroom
crimson_fungus warped_fungus crimson_roots warped_roots nether_sprouts wheat carrots potatoes beetroots melon_stem pumpkin_stem
attached_melon_stem attached_pumpkin_stem bamboo_sapling small_dripleaf big_dripleaf_stem nether_wart sculk_vein
water bubble_column lava'''.split())
LIBRE_FIN = ('_carpet', '_button', '_pressure_plate', '_sapling', '_sign', '_banner', '_leaves', '_coral_fan', '_coral')

def libre(nom):
    n = nom.split(':', 1)[1]
    if n in LIBRE_EXACT: return True
    for f in LIBRE_FIN:
        if n.endswith(f): return True
    return False

def traiter(args):
    chemin, sortie = args
    m = re.match(r'r\.(-?\d+)\.(-?\d+)\.mca', os.path.basename(chemin))
    rx, rz = int(m.group(1)), int(m.group(2))
    noms = {}; liste = []
    def idn(n):
        i = noms.get(n)
        if i is None:
            i = len(liste); noms[n] = i; liste.append(n)
        return i
    idn('minecraft:air')
    vol = np.zeros((H, 512, 512), np.uint16)
    for cx, cz, d in anvil.chunks(chemin, {'sections', 'Status'}):
        for sec in d.get('sections', []):
            y = sec.get('Y')
            if y is None or y * 16 < YMIN or y * 16 >= YMAX: continue
            r = anvil.section_ids(sec)
            if r is None: continue
            pn, idx, pal = r
            noms_complets = []
            for e in pal:
                n = e['Name']; pr = e.get('Properties')
                if pr:
                    if n.endswith('_slab'): n += '[' + pr.get('type', '') + ']'
                    elif n.endswith('_trapdoor'): n += '[' + pr.get('half', '') + ',' + pr.get('open', '') + ']'
                    elif n.endswith('snow') and pr.get('layers'): n += '[' + pr['layers'] + ']'
                noms_complets.append(n)
            table = np.array([idn(n) for n in noms_complets], np.uint16)
            y0 = y * 16 - YMIN
            vol[y0:y0 + 16, cz * 16:cz * 16 + 16, cx * 16:cx * 16 + 16] = table[idx]
    est_libre = np.array([libre(n.split('[')[0]) for n in liste], bool)
    L = est_libre[vol]                       # [y,z,x] vrai si pas de collision
    # hauteur libre au-dessus de chaque case (plafonnee a 8)
    clr = np.zeros((H, 512, 512), np.uint8)
    cur = np.zeros((512, 512), np.uint8)
    for y in range(H - 1, -1, -1):
        clr[y] = cur                         # cases libres strictement au-dessus de y
        cur = np.where(L[y], np.minimum(cur + 1, 8), 0).astype(np.uint8)
    surf = (~L) & (clr >= 2)
    ys = np.full((3, 512, 512), -999, np.int16); bl = np.zeros((3, 512, 512), np.uint16); cl = np.zeros((3, 512, 512), np.uint8)
    cnt = np.zeros((512, 512), np.uint8)
    for y in range(H - 1, -1, -1):
        s = surf[y]
        if not s.any(): continue
        for k in range(3):
            mk = s & (cnt == k)
            if mk.any():
                ys[k][mk] = y + YMIN; bl[k][mk] = vol[y][mk]; cl[k][mk] = clr[y][mk]
        cnt[s] += 1
    np.savez_compressed(os.path.join(sortie, 'r.%d.%d.npz' % (rx, rz)), ys=ys, bl=bl, cl=cl)
    json.dump(liste, open(os.path.join(sortie, 'r.%d.%d.json' % (rx, rz)), 'w'))
    return rx, rz, len(liste)

if __name__ == '__main__':
    src, sortie = sys.argv[1], sys.argv[2]
    os.makedirs(sortie, exist_ok=True)
    fichiers = sorted(os.path.join(src, f) for f in os.listdir(src) if f.endswith('.mca'))
    with Pool(3) as p:
        for r in p.imap_unordered(traiter, [(f, sortie) for f in fichiers]):
            print(r, flush=True)
