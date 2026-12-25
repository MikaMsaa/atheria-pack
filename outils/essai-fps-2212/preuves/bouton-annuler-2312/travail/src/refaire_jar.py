import sys, zipfile
src, dst, cls = sys.argv[1:4]
n = 0
with zipfile.ZipFile(src) as zi, zipfile.ZipFile(dst, 'w') as zo:
    for it in zi.infolist():
        d = zi.read(it.filename)
        if it.filename == 'fr/atheria/accueil/client/Chargement.class':
            d = open(cls, 'rb').read(); n += 1
        elif it.filename == 'META-INF/neoforge.mods.toml':
            t = d.decode('utf-8'); assert t.count('version = "1.0.14"') == 1; d = t.replace('version = "1.0.14"', 'version = "1.0.15"').encode('utf-8'); n += 1
        elif it.filename == 'META-INF/MANIFEST.MF':
            t = d.decode('utf-8'); assert t.count('Implementation-Version: 1.0.14') == 1; d = t.replace('Implementation-Version: 1.0.14', 'Implementation-Version: 1.0.15').encode('utf-8'); n += 1
        zo.writestr(it, d, compress_type=it.compress_type)
print('entrees changees', n, 'total', len(zipfile.ZipFile(dst).namelist()), 'test', zipfile.ZipFile(dst).testzip())
