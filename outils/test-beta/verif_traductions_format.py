# Complement de verif_traductions.py : compare les marques de format au sens de Java (String.format, utilise par
# I18n.get) entre l'original en_us du mod et la traduction du pack. Un ecart = risque de « Format error » en jeu.
# python -I verif_traductions_format.py <racine du pack> <dossier mods>
import sys, os, io, json, re, zipfile, glob
pack, mods = sys.argv[1], sys.argv[2]
J = re.compile(r'%(\d+\$)?([-#+ 0,(<]*)?(\d+)?(\.\d+)?([tT])?([a-zA-Z%])')


def java(v):
    specs = [m.group(0) for m in J.finditer(v) if m.group(6) not in '%n']
    reste = J.sub('', v)
    return len(specs), ('%' in reste), specs


def souple(t):
    try:
        return json.loads(t, strict=False)
    except Exception:
        t = re.sub(r'^\s*//.*$', '', t, flags=re.M)
        t = re.sub(r',(\s*[}\]])', r'\1', t)
        return json.loads(t, strict=False)


en = {}
for jar in glob.glob(os.path.join(mods, '*.jar')):
    try:
        z = zipfile.ZipFile(jar)
    except Exception:
        continue
    for n in z.namelist():
        m = re.match(r'assets/([^/]+)/lang/en_us\.json$', n)
        if m:
            try:
                en.setdefault(m.group(1), {}).update({k: v for k, v in souple(z.read(n).decode('utf-8-sig')).items() if isinstance(v, str)})
            except Exception:
                pass
n = 0
for f in sorted(glob.glob(os.path.join(pack, 'kubejs', 'assets', '*', 'lang', 'fr_fr.json'))):
    mod = f.replace(os.sep, '/').split('/')[-3]
    ref = en.get(mod, {})
    for k, v in souple(io.open(f, encoding='utf-8-sig').read()).items():
        if not isinstance(v, str) or k not in ref:
            continue
        a = java(ref[k]); b = java(v)
        if a[0] != b[0] or (b[1] and not a[1]):
            n += 1
            print(mod, k, '| EN', a[:2], repr(ref[k][:100]), '| FR', b[:2], repr(v[:100]))
print('ecarts', n)
