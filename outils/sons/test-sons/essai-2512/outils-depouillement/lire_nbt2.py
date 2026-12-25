# Lecture seule : faim, soif, modele First Aid, donnees persistantes KubeJS du joueur enregistre.
import gzip, sys, io, json
sys.path.insert(0, '.')
src = open('lire_nbt.py', encoding='utf-8').read().split('for p in sys.argv[1:]:')[0]
exec(src)
def court(v, n=300):
    s = json.dumps(v, ensure_ascii=False, default=lambda o: '<%d octets>' % len(o))
    return s if len(s) <= n else s[:n] + '…'
for p in sys.argv[1:]:
    d = lire(io.BytesIO(gzip.open(p).read()))
    j = d.get('Data', {}).get('Player') if 'Data' in d else d
    print('=====', p.replace('\\', '/').split('/')[-1])
    print('cles du joueur :', sorted(j.keys()))
    for k in ('Health', 'foodLevel', 'foodSaturationLevel', 'foodExhaustionLevel', 'foodTickTimer', 'HurtTime', 'DeathTime', 'Fire', 'Air', 'playerGameType', 'Dimension', 'Pos', 'Score', 'XpLevel', 'LastDeathLocation'):
        if k in j: print('  ', k, '=', court(j[k]))
    for k in ('neoforge:attachments', 'ForgeCaps', 'NeoForgeData', 'KubeJSPersistentData', 'ForgeData'):
        if k in j:
            v = j[k]
            print('  ', k, ':', sorted(v.keys()) if isinstance(v, dict) else type(v))
            if isinstance(v, dict):
                for kk, vv in v.items():
                    if any(x in kk.lower() for x in ('thirst', 'firstaid', 'first_aid', 'soif')) or kk in ('KubeJSPersistentData', 'PlayerPersisted'): print('      ', kk, '=', court(vv, 1500))
