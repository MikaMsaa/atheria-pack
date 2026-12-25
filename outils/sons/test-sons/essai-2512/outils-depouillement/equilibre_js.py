# Controle grossier d'un script JS : chaines, commentaires et expressions regulieres retires, puis equilibre des () [] {}.
import sys, re
def nettoie(s):
    out = []; i = 0; n = len(s); prec = ''
    while i < n:
        c = s[i]
        if c == '/' and i + 1 < n and s[i + 1] == '/':
            while i < n and s[i] != '\n': i += 1
            continue
        if c == '/' and i + 1 < n and s[i + 1] == '*':
            j = s.find('*/', i + 2); i = n if j < 0 else j + 2; continue
        if c in '\'"`':
            q = c; i += 1
            while i < n and s[i] != q:
                if s[i] == '\\': i += 1
                if s[i] == '\n' and q != '`': raise SystemExit('chaine non fermee ligne %d' % (s.count('\n', 0, i) + 1))
                i += 1
            i += 1; out.append('""'); prec = '"'; continue
        if c == '/' and prec in '(,=:[!&|?{};\n' or (c == '/' and prec == ''):
            i += 1; cls = False
            while i < n and (s[i] != '/' or cls):
                if s[i] == '\\': i += 1
                elif s[i] == '[': cls = True
                elif s[i] == ']': cls = False
                elif s[i] == '\n': raise SystemExit('regex non fermee ligne %d' % (s.count('\n', 0, i) + 1))
                i += 1
            i += 1
            while i < n and s[i].isalpha(): i += 1
            out.append('/r/'); prec = '/'; continue
        out.append(c)
        if not c.isspace(): prec = c
        elif c == '\n' and prec not in '(,=:[!&|?{': pass
        i += 1
    return ''.join(out)
for f in sys.argv[1:]:
    s = nettoie(open(f, encoding='utf-8').read())
    pile = []; ok = True; ligne = 1
    for c in s:
        if c == '\n': ligne += 1
        if c in '([{': pile.append((c, ligne))
        elif c in ')]}':
            if not pile or '([{'.index(pile[-1][0]) != ')]}'.index(c): print(f, ': fermeture', c, 'inattendue ligne', ligne, '(ouverture', pile[-1] if pile else None, ')'); ok = False; break
            pile.pop()
    if ok and pile: print(f, ': non ferme', pile[-3:]); ok = False
    print(f.replace('\\', '/').split('/')[-1], ': equilibre', 'OK' if ok else 'KO', '(%d lignes)' % ligne)
