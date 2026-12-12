#!/usr/bin/env python3
"""Outils de dépannage pour un chunk abîmé (serveur ARRÊTÉ, toujours sur une copie du fichier d'abord).

  chunk.py ou X Z                      quel fichier de région et quel chunk pour ce bloc
  chunk.py verifier FICHIER.mca        relit chaque chunk du fichier : liste ceux qui sont illisibles
  chunk.py copier SOURCE.mca CIBLE.mca CX CZ
                                       recopie UN chunk (16 x 16 blocs) de SOURCE (sauvegarde) dans CIBLE (fichier du
                                       serveur), sans toucher aux autres chunks. CX CZ = coordonnées du chunk.
À faire pour les trois dossiers du monde : region/, entities/ et poi/ (même nom de fichier r.RX.RZ.mca).
Un fichier absent de entities/ ou poi/ dans la sauvegarde veut dire « rien à cet endroit » : on ne copie pas.
"""
import struct, sys, time, zlib, gzip


def ou(x, z):
    cx, cz = x >> 4, z >> 4
    return 'r.%d.%d.mca' % (cx >> 5, cz >> 5), cx, cz


def lire(fichier):
    data = open(fichier, 'rb').read()
    if len(data) < 8192:
        raise SystemExit('%s : fichier trop court pour être une région' % fichier)
    return data


def brut(data, i):
    """Octets du chunk n° i tels qu'ils sont dans le fichier (longueur + compression + contenu), ou None."""
    off = struct.unpack('>I', data[4 * i:4 * i + 4])[0]
    debut, secteurs = off >> 8, off & 255
    if debut == 0:
        return None
    longueur = struct.unpack('>I', data[debut * 4096:debut * 4096 + 4])[0]
    if longueur < 1 or longueur > secteurs * 4096:
        raise ValueError('longueur %d pour %d secteurs' % (longueur, secteurs))
    return data[debut * 4096:debut * 4096 + 4 + longueur]


def lisible(morceau):
    comp, contenu = morceau[4], morceau[5:]
    if comp == 2:
        nbt = zlib.decompress(contenu)
    elif comp == 1:
        nbt = gzip.decompress(contenu)
    elif comp == 3:
        nbt = contenu
    else:
        raise ValueError('compression %d inconnue (LZ4 ou fichier externe)' % comp)
    if not nbt or nbt[0] != 10:
        raise ValueError('ne commence pas par une balise NBT')
    return len(nbt)


def verifier(fichier):
    data, mauvais, bons = lire(fichier), [], 0
    nom = fichier.replace('\\', '/').split('/')[-1].split('.')
    rx, rz = int(nom[1]), int(nom[2])
    for i in range(1024):
        try:
            m = brut(data, i)
            if m is None:
                continue
            lisible(m)
            bons += 1
        except Exception as e:
            cx, cz = rx * 32 + i % 32, rz * 32 + i // 32
            mauvais.append((cx, cz, str(e)))
    print('%s : %d chunks lisibles, %d illisibles' % (fichier, bons, len(mauvais)))
    for cx, cz, e in mauvais:
        print('  chunk %d %d (blocs %d %d à %d %d) : %s' % (cx, cz, cx * 16, cz * 16, cx * 16 + 15, cz * 16 + 15, e))
    return mauvais


def copier(source, cible, cx, cz):
    src, dst = lire(source), lire(cible)
    i = (cx & 31) + (cz & 31) * 32
    neuf = brut(src, i)
    if neuf is not None:
        lisible(neuf)                      # on ne recopie jamais un chunk lui-même illisible
    # la région cible est réécrite en entier : chaque chunk lisible garde son contenu, celui demandé est remplacé
    morceaux, dates = {}, {}
    for k in range(1024):
        dates[k] = dst[4096 + 4 * k:4096 + 4 * k + 4]
        if k == i:
            continue
        try:
            m = brut(dst, k)
            if m is not None:
                lisible(m)
                morceaux[k] = m
        except Exception as e:
            print('  attention : chunk n° %d de la cible illisible lui aussi, laissé vide (%s)' % (k, e))
    if neuf is not None:
        morceaux[i] = neuf
        dates[i] = struct.pack('>I', int(time.time()))
    entete, corps, secteur = bytearray(8192), bytearray(), 2
    for k in sorted(morceaux):
        m = morceaux[k]
        n = (len(m) + 4095) // 4096
        if n > 255:
            raise SystemExit('chunk n° %d trop gros pour ce format' % k)
        entete[4 * k:4 * k + 4] = struct.pack('>I', (secteur << 8) | n)
        entete[4096 + 4 * k:4096 + 4 * k + 4] = dates[k]
        corps += m + bytes(n * 4096 - len(m))
        secteur += n
    open(cible, 'wb').write(bytes(entete) + bytes(corps))
    print('%s : chunk %d %d %s depuis %s' % (cible, cx, cz, 'recopié' if neuf is not None else 'vidé (absent de la sauvegarde)', source))


if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) == 3 and a[0] == 'ou':
        f, cx, cz = ou(int(a[1]), int(a[2]))
        print('fichier %s, chunk %d %d' % (f, cx, cz))
    elif len(a) == 2 and a[0] == 'verifier':
        sys.exit(1 if verifier(a[1]) else 0)
    elif len(a) == 5 and a[0] == 'copier':
        copier(a[1], a[2], int(a[3]), int(a[4]))
    else:
        print(__doc__)
