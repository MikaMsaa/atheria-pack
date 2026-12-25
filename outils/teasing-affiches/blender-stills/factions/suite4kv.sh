# etalonne chaque paire verticale des qu'elle est finie ; arrete le job 1 (PID 15384, lance par moi) apres les dockers
cd "C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills/factions"
fini(){ python -c "
import sys,glob
from PIL import Image
f=glob.glob('essais/$1_v4k/*_9x16_4k.png'); ok=len(f)==2
for x in f:
    try: Image.open(x).load()
    except Exception: ok=False
sys.exit(0 if ok else 1)"; }
reste="paf dock marche coup"; FIN=$((SECONDS+7200))
while [ -n "$reste" ] && [ $SECONDS -lt $FIN ]; do
  n=""
  for g in $reste; do
    if [ -d essais/${g}_v4k ] && [ $(ls essais/${g}_v4k/*_4k.png 2>/dev/null | wc -l) = 2 ] && fini $g; then
      [ $g = dock ] && taskkill //F //T //PID 15384 >/dev/null 2>&1
      p=C37; [ $g = coup ] && p=C40
      python ../outils/etalonner_dossier.py $p essais/${g}_v4k essais/${g}_v4k_etal >/dev/null 2>&1
      for f in essais/${g}_v4k_etal/*.png; do python ../outils/retouche.py "$f" essais/final4k coupeurs >/dev/null 2>&1 || echo KO $f; done
      echo "$(date +%T) $g fini"; [ "$1" = un ] && exit 0
    else n="$n $g"; fi
  done
  reste=$(echo $n); [ -n "$reste" ] && sleep 4
done
echo "$(date +%T) reste: $reste"; ls essais/final4k | grep 9x16 | grep -c "retouche.png"
