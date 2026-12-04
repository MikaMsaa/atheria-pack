# Retire le joueur enregistre dans level.dat (en solo, l'hote est lu la, pas dans playerdata) : joueur vraiment neuf.
# Usage : python -I joueur_neuf.py <level.dat>   (la copie de sauvegarde est faite par le pilote)
import sys
import nbtlib

f = nbtlib.load(sys.argv[1])
d = f['Data'] if 'Data' in f else f['']['Data']
if 'Player' in d:
    p = d['Player']
    print('joueur retire de level.dat : position', [round(float(x)) for x in p.get('Pos', [])], 'objets', len(p.get('Inventory', [])))
    del d['Player']
    f.save()
else:
    print('level.dat sans joueur enregistre')
