# 07/12 evening (« Lumiere du jeu » boards, game vs trailer, every exterior shot): copy of generer_serie_c07c25.py for all shots.
# Reads trailer/rendu_final/reprise_0612/ciel_tous_0712/plans_ciel_tous.json and the cameras read by cam_mc_tous_0712.ps1
# (trailer/rendu_final/debug/cam_mc/<P>_tous0712.txt). Writes serie_ciel_tous_0712.json (+ .meta.json) and the lots
# serie_ciel_tous_0712_lot<N>.json (one game launch each: the heap fills after ~40 places at Xmx 5120).
# Eye height = y camera - 1.62 (spectator). FOV = same horizontal field as the shot's frame in a 16:9 window.
# Game time from the main sun (east = morning, west = evening; 6000 = noon). Night shots (NUIT): from the moon/sun lamp as a
# moon (east = 12000-18000, west = 18000-24000), 18000 if none is usable. Frames = those of the trailer stills, plus -/+500 ticks at the middle one.
import json, math, os, re
R = r'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'
RF = os.path.join(R, 'trailer', 'rendu_final'); CAM = os.path.join(RF, 'debug', 'cam_mc')
O = os.path.join(R, 'outils', 'captures-chargement-dh')
PL = json.load(open(os.path.join(RF, 'reprise_0612', 'ciel_tous_0712', 'plans_ciel_tous.json'), encoding='utf-8'))
ASPECT_JEU = 16 / 9
NUIT = {'C09', 'C10', 'C12', 'C21', 'C38', 'C45'}          # env FINAL_NUIT / FINAL_C10_NUIT / nuit_c38 / C45 moon / C21 time-lapse at night (tl_lune, sun at -60)
LOTS = [  # by place, one launch each (lieu B + Mamoudzou near ones / north / south and west)
    ['C03', 'C05', 'C06', 'C08', 'C09', 'C13', 'C15', 'C20', 'C27a', 'C27b', 'C28', 'C31', 'C31b', 'C32', 'C44'],
    ['C10', 'C12', 'C14', 'C17', 'C18', 'C19', 'C35', 'C42', 'C24', 'C49', 'C40', 'C02', 'C21', 'C37', 'C38', 'C45'],
    ['C36', 'C41', 'C23', 'C47', 'C46', 'C04', 'C22', 'C01'],
]
def lire(nom):
    f = os.path.join(CAM, nom + '_tous0712.txt')
    if not os.path.exists(f): return None
    b = open(f, 'rb').read()
    t = b.decode('utf-16') if b[:2] in (bytes([255, 254]), bytes([254, 255])) else b.decode('utf-8', 'replace')
    if 'CAMMC FIN' not in t: return None
    cams = {int(m.group(1)): [float(m.group(i)) for i in range(2, 8)] for m in re.finditer(
        r'CAMMC f(\d+) MC (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) yaw (-?[\d.]+) pitch (-?[\d.]+) lens [\d.]+ mm vfov ([\d.]+)', t)}
    sols = [(float(m.group(2)), float(m.group(3)), float(m.group(4)), m.group(1)) for m in re.finditer(
        r'CAMMC soleil (\S+) rendu True energie ([\d.]+) : elevation (-?[\d.]+) deg, vers MC \((-?[\d.]+),', t)]
    m = re.search(r'CAMMC plage \d+ \d+ rendu (\d+) x (\d+)', t); asp = int(m.group(1)) / int(m.group(2)) if m else 1920 / 804
    return (cams, sols, asp) if cams else None
def heure(sols, nuit):
    if not sols: return None
    cles = [x for x in sols if not x[3].lower().startswith(('rim', 'remplissage', 'appoint', 'contre'))] or sols
    e, el, dx, n = max(cles)
    el = max(0.0, min(90.0, el)); t = el / 90 * 6000
    T = (t if dx > 0 else 12000 - t) if not nuit else (12000 + t if dx > 0 else 24000 - t)
    return int(round(T / 50) * 50) % 24000, n, round(el, 1), round(dx, 2)
def fov(v, asp):
    h = 2 * math.atan(math.tan(math.radians(v) / 2) * asp)
    return max(30, min(110, round(math.degrees(2 * math.atan(math.tan(h / 2) / ASPECT_JEU)))))
def prise(i, c, tps, meteo, asp, attente=700):
    x, y, z, yaw, pitch, vf = c
    return dict(id=i, x=round(x, 2), y=round(y - 1.62, 2), z=round(z, 2), yaw=round(yaw, 1), pitch=round(pitch, 1), fov=fov(vf, asp),
                temps=tps % 24000, attente=attente, meteo=meteo, cmds=['effect clear @moi minecraft:night_vision'])
def proche(cams, f): return cams[min(cams, key=lambda k: abs(k - f))]
EN_PLUS = {'C13': (23700,), 'C44': (12500,)}
HEURES_VALIDEES = dict({p: 12350 for p in ('C27a', 'C27b', 'C28', 'C29', 'C30', 'C31', 'C31b', 'C32', 'C33')}, C13=800, C44=11200)          # 18:20 soir ; C13 aube (soleil 12 deg) ; C44 crepuscule (12 deg)
serie, meta, lots, manque = [], {}, [[] for _ in LOTS], []
for li, lot in enumerate(LOTS):
    for k, plan in enumerate(lot):
        e = PL.get(plan); r = lire(plan) if e else None
        if r is None: manque.append(plan); continue
        cams, sols, asp = r; nuit = plan in NUIT; h = heure(sols, nuit)
        T = h[0] if h else (18000 if nuit else 6000)
        T = HEURES_VALIDEES.get(plan, T)          # 07/12 coordinateur : l'heure validee par Mika fait foi, pas le soleil de la scene verrouillee
        meteo = e.get('meteo', 'clear'); ims = e['images']; mid = ims[len(ims) // 2]
        meta[plan] = dict(temps=T, soleil=h, nuit=nuit, meteo=meteo, scene=e['scene'], version=e['version'], origine=e['origine'],
                          images=ims, aspect=round(asp, 3), cams={f: v for f, v in cams.items()})
        ps = []
        for j, f in enumerate(ims):          # the first capture of a new place waits longer (chunks + Distant Horizons)
            ps.append(prise('%s_f%03d_%d_%s' % (plan, f, T, meteo), proche(cams, f), T, meteo, asp, 1800 if j == 0 else 700))
        for dt in (-500, 500): ps.append(prise('%s_f%03d_%d_%s' % (plan, mid, (T + dt) % 24000, meteo), proche(cams, mid), T + dt, meteo, asp))
        for tx in EN_PLUS.get(plan, ()): ps.append(prise('%s_f%03d_%d_%s' % (plan, mid, tx % 24000, meteo), proche(cams, mid), tx, meteo, asp))          # 07/12: the coordinator's dawn / dusk too, to compare
        serie += ps; lots[li] += ps
json.dump(serie, open(os.path.join(O, 'serie_ciel_tous_0712.json'), 'w', encoding='utf-8'), indent=1)
json.dump(meta, open(os.path.join(O, 'serie_ciel_tous_0712.meta.json'), 'w', encoding='utf-8'), indent=1)
for li, ps in enumerate(lots):
    json.dump(ps, open(os.path.join(O, 'serie_ciel_tous_0712_lot%d.json' % (li + 1)), 'w', encoding='utf-8'), indent=1)
    print('LOT', li + 1, len(ps), 'prises')
for p in serie: print(p['id'], p['x'], p['y'], p['z'], p['yaw'], p['pitch'], p['fov'])
print('META', json.dumps({k: (v['temps'], v['soleil']) for k, v in meta.items()}))
print('MANQUE', manque)
