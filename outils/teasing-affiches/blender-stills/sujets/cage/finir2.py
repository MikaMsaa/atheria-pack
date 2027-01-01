# finir2.py : comme finir.py mais garde l'ecart chaud (Rayade) / froid (joueur) et la lisibilite
import re,os
s=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'finir.py'),encoding='utf-8').read()
s=s.replace('* 0.6\n','* 0.9\n').replace('[1.04, 0.98, 0.88]','[1.02, 0.99, 0.95]').replace('0.9 * t ** 0.9','0.6 * t ** 1.2')
exec(s)
