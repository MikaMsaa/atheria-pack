# Depouillement d'une passe de l'essai du son (lecture seule) : python depouille_g.py <dossier de la passe> <sortie.txt>
import sys, re, os, time, io
P, SORTIE = sys.argv[1], sys.argv[2]
out = io.StringIO()
def dit(t=""): out.write(t + "\n")
def lire(n):
    b = open(os.path.join(P, n), "rb").read()
    try: return b.decode("utf-8").splitlines()
    except UnicodeDecodeError: return b.decode("cp1252", "replace").splitlines()
def ms_j(h): return int(time.mktime(time.strptime(h[:-4], "%d%b%Y %H:%M:%S")) * 1000) + int(h[-3:])
def hms(ms): return time.strftime("%H:%M:%S", time.localtime(ms / 1000)) + ".%03d" % (ms % 1000)
L = lire("latest.log")
ev = []   # (ms, source, texte)
for l in L:
    m = re.match(r"^\[(\d\d\w{3}\d{4} \d\d:\d\d:\d\d\.\d{3})\] \[([^\]]*)\] \[([^\]]*)\]: (.*)", l)
    if not m: continue
    tj = ms_j(m.group(1)); x = m.group(4)
    mm = re.match(r"\[(SONDE|ESSAI G|ESSAI SONS)\] (\d+) (.*)", x)
    if mm: ev.append((int(mm.group(2)), {"SONDE": "S", "ESSAI G": "G", "ESSAI SONS": "E"}[mm.group(1)], mm.group(3)))
    elif x.startswith("[Atheria sons]"): ev.append((tj, "A", x))
    elif "Unable to play" in x: ev.append((tj, "U", x))
    elif x.startswith("[BETA] "): ev.append((tj, "B", x[7:]))
ev.sort(key=lambda e: e[0])
NOM = {"S": "sonde  ", "G": "essai G", "E": "serveur", "A": "sons   ", "U": "moteur ", "B": "robot  "}
def ligne(e, t0=None): return "%s %s%s  %s  %s" % (hms(e[0]), e[0], "" if t0 is None else " (%+d ms)" % (e[0] - t0), NOM[e[1]], e[2])
def est_etat(e): return e[1] == "S" and e[2].startswith("etat ")
def bruit(e): return e[1] == "S" and re.search(r"ile\.|radio_|menu_vent|atheria_hud", e[2]) or e[1] == "B"

dit("DEPOUILLEMENT de %s (heures du PC ; ms = Date.now() du jeu ; lignes lues dans latest.log, ecrit a la milliseconde)" % P)
dit()
# ---- changements de monde
dit("=== CHANGEMENTS DE MONDE (commande du serveur -> 1re ligne d'etat du nouveau monde -> 1re musique repartie)")
cmds = [e for e in ev if e[1] == "E" and "run tp @a" in e[2]]
tab = []
for c in cmds:
    dest = "minecraft:the_nether" if "the_nether" in c[2] else "minecraft:overworld"
    i0 = ev.index(c)
    avant = next((e for e in reversed(ev[:i0]) if est_etat(e)), None)
    arr = next((e for e in ev[i0:] if est_etat(e) and ("monde=" + dest) in e[2]), None)
    if arr is None: dit("commande %s : PAS d'arrivee" % c[2]); continue
    ia = ev.index(arr)
    mus = next((e for e in ev[ia:] if e[1] == "S" and e[2].startswith("joue music atheria:musique.evt.")), None)
    ordre = next((e for e in ev[i0:] if e[1] == "E" and e[2].startswith("envoi ")), None)   # des la commande : « fin » peut partir avant l'arrivee
    cm = [e for e in ev[i0:ia + 60] if e[1] == "A" and "changement de monde" in e[2] and e[0] < arr[0] + 5000]
    dit()
    dit("--- %s  commande « %s »" % (hms(c[0]), re.sub(r" = undefined.*", "", c[2].replace("commande « ", "").replace(" »", ""))))
    dit("    etat juste avant : %s" % (avant[2][5:] if avant else "?"))
    dit("    1re ligne d'etat du nouveau monde : %d ms apres la commande : %s" % (arr[0] - c[0], arr[2]))
    for e in ev[i0:]:
        if e[0] > arr[0] + 6000: break
        if bruit(e) or e is c: continue
        dit("      " + ligne(e, arr[0]))
    if mus is not None and (ordre is None or mus[0] < ordre[0] or mus[0] - arr[0] < 4000):
        seule = ordre is None or ordre[0] > mus[0]
        dit("    => musique repartie %d ms apres la 1re ligne d'etat du nouveau monde : %s%s" % (mus[0] - arr[0], mus[2][11:], "" if seule else "  (ATTENTION : un ordre de musique est arrive entre-temps, %d ms apres l'arrivee : %s)" % (ordre[0] - arr[0], ordre[2])))
        tab.append((hms(c[0]), dest, avant[2][5:].split(" |")[0] if avant else "?", arr[0] - c[0], mus[0] - arr[0], mus[2][11:], seule))
    dit("    lignes « [Atheria sons] changement de monde » autour : %d" % len(cm))
dit()
dit("TABLEAU des relances apres changement de monde :")
for r in tab: dit("   %s vers %-22s piste avant : %-26s arrivee %5d ms apres la commande ; relance %5d ms apres l'arrivee : %s%s" % (r[0], r[1], r[2], r[3], r[4], r[5], "" if r[6] else " (ordre entre-temps)"))
v = [r[4] for r in tab if r[6]]
if v: dit("   relances sans ordre entre-temps : %d ; mini %d ms, maxi %d ms, moyenne %d ms ; dans 1800-2600 ms : %d sur %d" % (len(v), min(v), max(v), sum(v) / len(v), sum(1 for x in v if 1800 <= x <= 2600), len(v)))
dit()
# ---- hors ile
E_ = [e for e in ev if est_etat(e)]
n = [e for e in E_ if "monde=minecraft:the_nether" in e[2]]; o = [e for e in E_ if "monde=minecraft:overworld" in e[2]]
dit("=== « (hors île) » : lignes d'etat du Nether : %d, dont SANS la mention : %d ; lignes d'etat du monde normal : %d, dont AVEC la mention : %d" % (len(n), sum(1 for e in n if "(hors île)" not in e[2]), len(o), sum(1 for e in o if "(hors île)" in e[2])))
dit()
# ---- ordres de musique et signaux
dit("=== ORDRES (envoi du serveur -> son demande au moteur)")
for e in [e for e in ev if e[1] == "E" and (e[2].startswith("envoi ") or e[2].startswith("signal "))]:
    i0 = ev.index(e); nom = e[2].split()[1]
    if e[2].startswith("signal "):
        s = next((x for x in ev[i0:] if x[1] == "S" and x[2] == "joue ambient atheria:signal." + nom), None)
        et = next((x for x in reversed(ev[:ev.index(s)] if s else ev[:i0]) if est_etat(x)), None)
        refus = [x for x in ev[i0:i0 + 40] if x[1] == "S" and x[2].startswith("refuse") and x[0] < e[0] + 3000]
        dit("   %s signal %-18s -> %s ; etat a ce moment : %s%s" % (hms(e[0]), nom, ("« joue ambient atheria:signal.%s » %d ms apres" % (nom, s[0] - e[0])) if s else "PAS JOUE", et[2][5:].split(" |")[0] if et else "?", (" ; refus : %s" % [x[2] for x in refus]) if refus else ""))
    else:
        alias = {"fin": "fin_soiree"}.get(nom, nom)
        s = next((x for x in ev[i0:] if x[1] == "S" and x[2] == "joue music atheria:musique.evt." + alias and x[0] < e[0] + 60000), None)
        dit("   %s moment %-18s -> %s" % (hms(e[0]), nom, ("« joue music atheria:musique.evt.%s » %d ms apres" % (alias, s[0] - e[0])) if s else "pas de « joue music atheria:musique.evt.%s » dans les 60 s" % alias))
dit()
# ---- toutes les musiques parties
dit("=== TOUTES LES LIGNES « joue music » / « refuse » DE LA PASSE")
for e in ev:
    if e[1] == "S" and (e[2].startswith("joue music") or e[2].startswith("refuse")): dit("   " + ligne(e))
dit()
dit("=== LIGNES « [Atheria sons] » DU CLIENT : %d" % len([e for e in ev if e[1] == "A"]))
for e in ev:
    if e[1] == "A": dit("   %s  %s" % (hms(e[0]), e[2]))
dit("   dont « changement de monde » : %d" % len([e for e in ev if e[1] == "A" and "changement de monde" in e[2]]))
dit()
dit("=== « Unable to play » dans latest.log : %d" % len([e for e in ev if e[1] == "U"]))
for e in ev:
    if e[1] == "U": dit("   %s  %s" % (hms(e[0]), e[2]))
dit()
# ---- script G : vie, quitter, revenir
dit("=== LIGNES DU SCRIPT D'ESSAI G (vie du joueur, quitter / revenir)")
for e in ev:
    if e[1] == "G": dit("   " + ligne(e))
dit()
dit("=== LIGNES DU SERVEUR D'ESSAI (etat, soin, blessures)")
for e in ev:
    if e[1] == "E" and re.match(r"etat |soin |blessure", e[2]): dit("   " + ligne(e))
dit()
# ---- G6
dit("=== G6 : JOURNAUX DE KUBEJS")
for n_ in ("client.log", "server.log", "startup.log"):
    if not os.path.exists(os.path.join(P, n_)): dit("   %s : absent" % n_); continue
    K = lire(n_)
    er = [l for l in K if re.search(r"\[ERR(OR)?\s*\]|\bERROR\b", l)]; wa = [l for l in K if re.search(r"\[WARN\s*\]", l)]
    dit("   %s : %d lignes ; ERROR : %d ; WARN : %d" % (n_, len(K), len(er), len(wa)))
    for l in er[:20]: dit("      ERROR  " + l[:260])
    for l in wa[:20]: dit("      WARN   " + l[:260])
    for motif in ("[SONDE] erreur", "[ESSAI G] ", "soin impossible", "[ESSAI SONS] "):
        if motif in ("[ESSAI G] ", "[ESSAI SONS] "):
            x = [l for l in K if motif in l and "erreur" in l]
        else: x = [l for l in K if motif in l]
        if x: dit("      « %s…erreur » : %d  %s" % (motif, len(x), x[0][:200]))
kj = [l for l in L if re.search(r"/(ERROR|FATAL)\]", l) and re.search(r"KubeJS|kubejs|atheria_sons|zz_sonde|zz_essai", l)]
dit("   latest.log : lignes ERROR/FATAL qui nomment KubeJS ou un script d'essai : %d" % len(kj))
for l in kj[:12]: dit("      " + l[:260])
tot = [l for l in L if re.search(r"/(ERROR|FATAL)\]", l)]
dit("   latest.log : lignes ERROR/FATAL en tout (bruit habituel du pack : tables de butin, MTS, recettes) : %d" % len(tot))
open(SORTIE, "w", encoding="utf-8", newline="\n").write(out.getvalue())
print(out.getvalue())
