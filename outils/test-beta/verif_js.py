# Controle simple des scripts du robot avant envoi au jeu : parentheses, crochets et accolades equilibres
# (hors chaines, gabarits, commentaires et expressions regulieres). Ne remplace pas un vrai analyseur.
import sys

def verifier(src):
    pile, i, n, ligne = [], 0, len(src), 1
    dernier = ''   # dernier caractere significatif (pour distinguer division et regex)
    paires = {')': '(', ']': '[', '}': '{'}
    while i < n:
        c = src[i]
        if c == '\n': ligne += 1; i += 1; continue
        if c in ' \t\r': i += 1; continue
        if src.startswith('//', i):
            while i < n and src[i] != '\n': i += 1
            continue
        if src.startswith('/*', i):
            j = src.find('*/', i + 2); j = n if j < 0 else j + 2
            ligne += src.count('\n', i, j); i = j; continue
        if c in '\'"`':
            j = i + 1
            while j < n and src[j] != c:
                if src[j] == '\\': j += 1
                if j < n and src[j] == '\n':
                    if c != '`': return 'chaine non fermee ligne %d' % ligne
                    ligne += 1
                j += 1
            if j >= n: return 'chaine non fermee ligne %d' % ligne
            i = j + 1; dernier = 'x'; continue
        if c == '/' and (dernier == '' or dernier in '(,=:[!&|?{};+-*%<>~^'):
            j = i + 1; classe = False
            while j < n and (src[j] != '/' or classe):
                if src[j] == '\\': j += 1
                elif src[j] == '[': classe = True
                elif src[j] == ']': classe = False
                elif src[j] == '\n': return 'expression reguliere non fermee ligne %d' % ligne
                j += 1
            i = j + 1; dernier = 'x'; continue
        if c in '([{': pile.append((c, ligne))
        elif c in ')]}':
            if not pile: return 'fermeture « %s » en trop ligne %d' % (c, ligne)
            o, lo = pile.pop()
            if o != paires[c]: return '« %s » ligne %d ferme « %s » ouvert ligne %d' % (c, ligne, o, lo)
        dernier = c; i += 1
    if pile: return '« %s » ouvert ligne %d jamais ferme' % pile[-1]
    return None

ok = True
for f in sys.argv[1:]:
    e = verifier(open(f, encoding='utf8').read())
    print(('OK  ' if not e else 'KO  ') + f + ('' if not e else ' : ' + e))
    ok = ok and not e
sys.exit(0 if ok else 1)
