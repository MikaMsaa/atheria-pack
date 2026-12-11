# Controle des traductions du pack (retour beta 05/12, point 17).
# python -I verif_traductions.py <racine du pack> <dossier mods>
# Pour chaque kubejs/assets/<mod>/lang/fr_fr.json : JSON lisible, cles en double, et pour chaque cle aussi presente
# dans le en_us.json du mod : memes marques de format (%s, %d, %1$s...), sinon le jeu affiche une erreur de format.
import sys, os, io, json, re, zipfile, glob, collections

pack, mods = sys.argv[1], sys.argv[2]
FMT = re.compile(r'%(?:(\d+)\$)?([sdfcxXeg%])|%(\.\d+)?f')


def marques(v):
    r = []
    for m in re.finditer(r'%(?:(\d+)\$)?(?:\.\d+)?([a-zA-Z%])', v):
        if m.group(2) == '%':
            continue
        r.append((m.group(1) or '', m.group(2)))
    # compte par type, l'ordre peut changer si les positions sont numerotees
    return collections.Counter(t for _, t in r), len(r)


def lire(texte, nom, pb):
    doubles = []

    def paires(ps):
        d = {}
        for k, v in ps:
            if k in d:
                doubles.append(k)
            d[k] = v
        return d
    try:
        j = json.loads(texte, object_pairs_hook=paires)
    except Exception as e:
        # le jeu lit avec Gson en mode souple : on retente sans les commentaires ni les virgules finales
        t = re.sub(r'^\s*//.*$', '', texte, flags=re.M)
        t = re.sub(r',(\s*[}\]])', r'\1', t)
        try:
            j = json.loads(t, object_pairs_hook=paires)
            pb.append(('SOUPLE', nom, 'lisible seulement en mode souple : ' + str(e)[:80]))
        except Exception as e2:
            pb.append(('ILLISIBLE', nom, str(e2)[:120]))
            return None
    if doubles:
        pb.append(('DOUBLE', nom, '%d cles en double, ex. %s' % (len(doubles), doubles[0])))
    return j


en = {}   # modid -> dict en_us
for jar in glob.glob(os.path.join(mods, '*.jar')):
    try:
        z = zipfile.ZipFile(jar)
    except Exception:
        continue
    for n in z.namelist():
        m = re.match(r'assets/([^/]+)/lang/en_us\.json$', n)
        if m:
            try:
                d = json.loads(z.read(n).decode('utf-8-sig'), strict=False)
                en.setdefault(m.group(1), {}).update({k: v for k, v in d.items() if isinstance(v, str)})
            except Exception:
                try:
                    t = z.read(n).decode('utf-8-sig')
                    t = re.sub(r'^\s*//.*$', '', t, flags=re.M); t = re.sub(r',(\s*[}\]])', r'\1', t)
                    d = json.loads(t, strict=False)
                    en.setdefault(m.group(1), {}).update({k: v for k, v in d.items() if isinstance(v, str)})
                except Exception:
                    pass

pb = []
tot = cles = compar = 0
sans_mod = []
for f in sorted(glob.glob(os.path.join(pack, 'kubejs', 'assets', '*', 'lang', '*.json'))):
    mod = f.replace('\\', '/').split('/')[-3]
    nom = mod + '/' + os.path.basename(f)
    tot += 1
    brut = io.open(f, 'rb').read()
    if brut[:3] == b'\xef\xbb\xbf':
        pb.append(('BOM', nom, 'marque BOM en tete de fichier'))
    try:
        texte = brut.decode('utf-8-sig')
    except Exception as e:
        pb.append(('ENCODAGE', nom, str(e)[:100])); continue
    j = lire(texte, nom, pb)
    if j is None:
        continue
    ref = en.get(mod)
    if ref is None and mod not in ('minecraft', 'atheria', 'kubejs'):
        sans_mod.append(mod)
    for k, v in j.items():
        cles += 1
        if not isinstance(v, str):
            # certains mods acceptent des listes ou objets ; on le signale si l'original est une chaine
            if ref and isinstance(ref.get(k), str):
                pb.append(('TYPE', nom, k + ' : valeur non texte alors que l original est du texte'))
            continue
        if v.strip() == '' and ref and ref.get(k, '').strip() != '':
            pb.append(('VIDE', nom, k))
        if ref and k in ref:
            compar += 1
            a, na = marques(ref[k]); b, nb = marques(v)
            if a != b:
                pb.append(('FORMAT', nom, '%s : original %r ; traduction %r' % (k, ref[k][:90], v[:90])))
            # balises de couleur et retours a la ligne
            if ref[k].count('\n') != v.count('\n') and abs(ref[k].count('\n') - v.count('\n')) > 2:
                pb.append(('LIGNES', nom, k))
        if re.search(r'%(?![sdfcxXeg%.\d])', v):
            pb.append(('POURCENT', nom, '%s : %r' % (k, v[:90])))

print('fichiers de langue du pack : %d ; cles : %d ; comparees a l original : %d ; mods avec en_us trouve : %d' % (tot, cles, compar, len(en)))
print('dossiers sans mod correspondant dans mods/ : %d %s' % (len(sans_mod), ', '.join(sorted(set(sans_mod))[:40])))
par = collections.Counter(p[0] for p in pb)
print('problemes :', dict(par))
for t, n, d in pb:
    print('  %-9s %-40s %s' % (t, n, d))
