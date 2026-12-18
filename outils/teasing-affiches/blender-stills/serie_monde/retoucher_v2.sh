#!/bin/bash
# usage: retoucher_v2.sh DOSSIER_BRUT  -> apercus_v2/ (retouche 'toits' + glow on the sun when found)
cd "/c/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills"
mkdir -p serie_monde/${OUT:-apercus_v2}
for f in serie_monde/$1/v2_*.png; do
  uv=$(python - "$f" <<'PY'
import sys, numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float) / 255
L = a.mean(2); m = L > 0.97
if m.sum() < 30: print(''); sys.exit()
ys, xs = np.nonzero(m); print('%.3f,%.3f' % (xs.mean() / a.shape[1], ys.mean() / a.shape[0]))
PY
)
  if [ -n "$uv" ]; then export RT_LUEUR="$uv,0.35,0.25"; else unset RT_LUEUR; fi
  echo "$f lueur ${uv:-aucune}"
  case "$f" in *_239*) export RT_239_CENTRE=0.5;; esac
  python outils/retouche.py "$f" serie_monde/${OUT:-apercus_v2} toits > /dev/null 2>&1 || echo KO $f
done
