# Verrou de fabrication (oui de Mika, 26/12 06:44 UTC) : aériens, armes de bord, bombes et munitions des packs officiels
# demandent une « barrier », comme les chars. À retirer quand la fabrication longue des aériens sera prête.
import json, glob, re, sys
ns = {}; s = open('/home/user/rendu/rendu.py').read(); exec('import json,re\n' + s[s.index('def charge'):s.index('A, ref, out')], ns)
GARDE = re.compile('spraycan|extinguisher|paint_|watercannon|flare|confetti|spotlight|camera_')
F = 'config/mtscraftingoverrides.json'; d = json.load(open(F)); n = []
for k in sorted(glob.glob('/home/user/y/assets/*/jsondefs/**/*.json', recursive=True)):
    pack, nom = k.split('/')[5], k.split('/')[-1][:-5]
    if pack in ('panzerkrieg', 'atheriavh'): continue
    e = ns['charge'](k)
    if not isinstance(e, dict) or GARDE.search(nom): continue
    t = str((e.get('generic') or {}).get('type', ''))
    if (e.get('motorized') or {}).get('isAircraft') or t.startswith('gun_') or 'bullet' in e:
        x = [len(v.get('extraMaterialLists') or []) for v in e.get('definitions', [])]
        assert all(q <= 1 for q in x), (nom, x)
        d['overrides'].setdefault(pack, {})[nom] = {'commonMaterialLists': [['minecraft:barrier:0:1']]}; n.append(pack + ':' + nom)
json.dump(d, open(F, 'w'), indent=1, ensure_ascii=False); open(F, 'a').write('\n') if False else None
print(len(n), *n)
