# python etalonner_dossier.py <PLAN> <src dir> <dst dir> : validated grade of the shot (rendu_final/etalonner.py appliquer) on every png
import sys, os, glob
RF = r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/rendu_final'; sys.path.insert(0, RF)
P, s, d = sys.argv[1], os.path.abspath(sys.argv[2]), os.path.abspath(sys.argv[3]); os.chdir(RF); import etalonner as E
os.makedirs(d, exist_ok=True)
for f in sorted(glob.glob(os.path.join(s, '*.png'))): E.appliquer(P, f, os.path.join(d, os.path.basename(f)))
