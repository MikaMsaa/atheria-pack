# 07/12 (Mika « est-ce que c'est comme dans le jeu ? » sur C07 orage4 et C25 teinter) : construit serie_ciel_c07c25.json
# depuis les cameras en coordonnees MC (trailer/rendu_final/debug/cam_mc/<plan>_c07c25.txt, sortie de cam_mc.py).
# Hauteur des yeux : y camera - 1,62 (spectateur). Champ : meme champ horizontal que le cadre 2,39 dans une fenetre 16:9.
# Heure de jeu : depuis le soleil principal du plan (est = matin, ouest = soir ; 6000 = midi au zenith).
# C07 : camera relevee de 5,0 deg (FINAL_CAM_RELEVE=0.13 de orage4), meteo thunder (+ une prise rain).
import json, math, os, re, sys
R = r'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'
CAM = os.path.join(R, 'trailer', 'rendu_final', 'debug', 'cam_mc')
O = os.path.join(R, 'outils', 'captures-chargement-dh')
ASPECT_PLAN, ASPECT_JEU = 1920 / 804, 16 / 9
def lire(nom):
    b = open(os.path.join(CAM, nom + '_c07c25.txt'), 'rb').read()          # sortie PowerShell *> : UTF-16 avec BOM
    t = b.decode('utf-16') if b[:2] in (bytes([255, 254]), bytes([254, 255])) else b.decode('utf-8', 'replace')
    cams = {int(m.group(1)): [float(m.group(i)) for i in range(2, 8)] for m in re.finditer(
        r'CAMMC f(\d+) MC (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) yaw (-?[\d.]+) pitch (-?[\d.]+) lens [\d.]+ mm vfov ([\d.]+)', t)}
    sols = [(float(m.group(2)), float(m.group(3)), float(m.group(4)), m.group(1)) for m in re.finditer(
        r'CAMMC soleil (\S+) rendu True energie ([\d.]+) : elevation (-?[\d.]+) deg, vers MC \((-?[\d.]+),', t)]
    if not cams or 'CAMMC FIN' not in t: raise SystemExit('cameras illisibles : ' + nom)
    return cams, sols
def heure(sols):
    if not sols: return None
    cles = [x for x in sols if not x[3].startswith(('rim', 'remplissage'))] or sols          # le soleil principal (pas les contre-jours ni le remplissage)
    e, el, dx, n = max(cles)
    el = max(0.0, min(90.0, el)); t = el / 90 * 6000
    return int(round((t if dx > 0 else 12000 - t) / 50) * 50), n, el, dx
def fov(v):
    h = 2 * math.atan(math.tan(math.radians(v) / 2) * ASPECT_PLAN)
    return max(30, min(110, round(math.degrees(2 * math.atan(math.tan(h / 2) / ASPECT_JEU)))))
def prise(i, c, tps, meteo, releve=0.0):
    x, y, z, yaw, pitch, vf = c
    return dict(id=i, x=round(x, 2), y=round(y - 1.62, 2), z=round(z, 2), yaw=round(yaw, 1), pitch=round(pitch - releve, 1), fov=fov(vf),
                temps=tps % 24000, attente=700, meteo=meteo, cmds=['effect clear @moi minecraft:night_vision'])
def proche(cams, f): return cams[min(cams, key=lambda k: abs(k - f))]
serie, meta = [], {}
for plan, nom, meteo, releve in (('C07', 'C07', 'thunder', 5.0), ('C25', 'C25teinter', 'clear', 0.0)):
    cams, sols = lire(nom); h = heure(sols); T = h[0] if h else 6000
    meta[plan] = dict(temps=T, soleil=h, cams={k: v for k, v in cams.items()})
    for f in (1, 55, 109): serie.append(prise('%s_f%03d_%d_%s' % (plan, f, T, meteo), proche(cams, f), T, meteo, releve))
    for dt in (-500, 500): serie.append(prise('%s_f055_%d_%s' % (plan, (T + dt) % 24000, meteo), proche(cams, 55), T + dt, meteo, releve))
    if plan == 'C07': serie.append(prise('C07_f055_%d_rain' % T, proche(cams, 55), T, 'rain', releve))
json.dump(serie, open(os.path.join(O, 'serie_ciel_c07c25.json'), 'w', encoding='utf-8'), indent=1)
json.dump(meta, open(os.path.join(O, 'serie_ciel_c07c25.meta.json'), 'w', encoding='utf-8'), indent=1)
for p in serie: print(p['id'], p['x'], p['y'], p['z'], p['yaw'], p['pitch'], p['fov'])
print('META', json.dumps({k: (v['temps'], v['soleil']) for k, v in meta.items()}))
