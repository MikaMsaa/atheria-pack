# python rendre_stills.py <PLAN> <plans.json> <sortie> [ids]   : renders the stills of one shot (scene + validated light as rendre.py of v2)
import sys, os, json, subprocess, time, re
T = r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer'; ICI = os.path.dirname(os.path.abspath(__file__))
P, plans, out = sys.argv[1], os.path.abspath(sys.argv[2]), os.path.abspath(sys.argv[3]); ids = sys.argv[4] if len(sys.argv) > 4 else ''
J = {p['plan']: p for p in json.load(open(T + '/rendu_final/plans_final.json', encoding='utf-8'))['plans']}
e = dict(os.environ); lv = J[P]['lumiere_validee']; sc = lv['scene']
for kv in [x for x in lv['reglages'].split(';') if x]: k, x = kv.split('=', 1); e[k] = x
e['RJ_SURCHARGE_CLES'] = ',' + ','.join(x.split('=')[0] for x in lv['reglages'].split(';') if x)
for kv in lv['extra']: k, x = kv.split('=', 1); e[k] = x
e.pop('RJ_IMAGES_SEULES', None); os.makedirs(out, exist_ok=True)
e.update(RJ_NOM='AFF_' + P, RJ_PLEIN=out, RJ_SANS_BD='1', ST_PLANS=plans, ST_SEULS=ids, RJ_OMBRES_POOL=str(lv.get('ombres_pool', 1024)))
for kv in [x for x in os.environ.get('ST_ENV', '').split(';') if x]: k, x = kv.split('=', 1); e[k] = x          # 16/12 c: overrides for the art-directed stills
t = time.time(); log = os.path.join(out, '_%s.log' % P)
with open(log, 'w') as f: c = subprocess.run([r'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe', '-b', '%s/rendu_final/scenes/%s.blend' % (T, sc), '--python-exit-code', '9', '--python', ICI + '/still.py'], env=e, stdin=subprocess.DEVNULL, stdout=f, stderr=subprocess.STDOUT).returncode
tx = open(log, errors='replace').read()
print(P, sc, 'code', c, '%.0f s' % (time.time() - t), re.findall(r'PLEIN image .*', tx)[:20], re.findall(r'STILL soleil.*', tx)[:2])
if c: print(tx[-1500:])
