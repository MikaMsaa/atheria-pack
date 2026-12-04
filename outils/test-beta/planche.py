# planche de captures : python planche.py <sortie.jpg> <colonnes> <largeur> <fichiers...>
import sys
from PIL import Image, ImageDraw
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); fs = sys.argv[4:]
h = w * 9 // 16; rows = (len(fs) + cols - 1) // cols
P = Image.new('RGB', (cols * w, rows * h), (20, 20, 20)); d = ImageDraw.Draw(P)
for i, f in enumerate(fs):
    try: im = Image.open(f).convert('RGB').resize((w, h))
    except Exception as e: print('KO', f, e); continue
    x, y = (i % cols) * w, (i // cols) * h; P.paste(im, (x, y))
    import os; nom = os.path.basename(f)[:-4]; d.rectangle([x, y, x + 7 * len(nom) + 6, y + 14], fill=(0, 0, 0)); d.text((x + 3, y + 1), nom, fill=(255, 220, 120))
P.save(out, quality=85); print(out, P.size)
