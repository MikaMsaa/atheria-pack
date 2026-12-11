# Reglages de lancement d'un profil Modrinth App (table instance_launch_overrides, JSONB SQLite). L'appli doit etre fermee.
#   python -I modrinth_db.py id   <dossier du profil>            -> identifiant de l'instance
#   python -I modrinth_db.py lire <dossier du profil>            -> JSON actuel
#   python -I modrinth_db.py ecrire <dossier du profil> <fichier json>
#   python -I modrinth_db.py essai <dossier du profil> <xmx Mo> <arg java> <arg java> ...   (garde le reste)
import sys, os, json, sqlite3
db = os.path.join(os.environ['APPDATA'], 'ModrinthApp', 'app.db')
c = sqlite3.connect(db, timeout=20)
r = c.execute('select id from instances where path = ?', (sys.argv[2],)).fetchone()
if not r: sys.exit('profil inconnu : ' + sys.argv[2])
iid = r[0]
def lire():
    x = c.execute('select json(overrides) from instance_launch_overrides where instance_id = ?', (iid,)).fetchone()
    return x[0] if x else None
def ecrire(t):
    if lire() is None: c.execute('insert into instance_launch_overrides (instance_id, overrides) values (?, jsonb(?))', (iid, t))
    else: c.execute('update instance_launch_overrides set overrides = jsonb(?) where instance_id = ?', (t, iid))
    c.commit()
a = sys.argv[1]
if a == 'id': print(iid)
elif a == 'lire': print(lire() or '')
elif a == 'ecrire': ecrire(open(sys.argv[3], encoding='utf-8').read().strip()); print('ecrit')
elif a == 'essai':
    o = json.loads(lire() or '{}')
    if int(sys.argv[3]) > 0: o['memory'] = {'maximum': int(sys.argv[3])}
    o['extra_launch_args'] = sys.argv[4:] or None
    ecrire(json.dumps(o)); print(json.dumps(o))
