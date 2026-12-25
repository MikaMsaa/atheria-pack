# Depouillement de la reprise de G3 (fichier final) : lecture seule de latest.log d'une passe.
# Usage : python depouille_g3f.py <latest.log> <sortie.txt> [noms des cas separes par des virgules]
import sys, re, time, io
SRC, SORTIE = sys.argv[1], sys.argv[2]
NOMS = sys.argv[3].split(",") if len(sys.argv) > 3 else []
out = io.StringIO()
def dit(t=""): out.write(t + "\n")
def ms_j(h): return int(time.mktime(time.strptime(h[:-4], "%d%b%Y %H:%M:%S")) * 1000) + int(h[-3:])
def hms(ms): return time.strftime("%H:%M:%S", time.localtime(ms / 1000)) + ".%03d" % (ms % 1000)
b = open(SRC, "rb").read()
try: L = b.decode("utf-8").splitlines()
except UnicodeDecodeError: L = b.decode("cp1252", "replace").splitlines()
ev = []
for l in L:
    m = re.match(r"^\[(\d\d\w{3}\d{4} \d\d:\d\d:\d\d\.\d{3})\] \[([^\]]*)\] \[([^\]]*)\]: (.*)", l)
    if not m: continue
    tj = ms_j(m.group(1)); x = m.group(4)
    mm = re.match(r"\[(SONDE|ESSAI G|ESSAI SONS)\] (\d+) (.*)", x)
    if mm: ev.append((int(mm.group(2)), {"SONDE": "S", "ESSAI G": "G", "ESSAI SONS": "E"}[mm.group(1)], mm.group(3), tj))
    elif x.startswith("[Atheria sons]"): ev.append((tj, "A", x, tj))
    elif "Unable to play" in x: ev.append((tj, "U", x, tj))
# l'ordre du fichier est garde (deux lignes de la meme milliseconde restent dans l'ordre ou le jeu les a ecrites)
def est_etat(e): return e[1] == "S" and e[2].startswith("etat ")
FIN, CH = "joue music atheria:musique.evt.fin_soiree", "joue music atheria:musique.evt.tournoi_champion"
tp = [i for i, e in enumerate(ev) if e[1] == "E" and e[2].startswith("commande «") and "run tp @a" in e[2]]
retours = [i for i in tp if "execute in minecraft:overworld" in ev[i][2]]
dit("REPRISE DE G3 : depouillement de %s" % SRC)
dit("(heures du PC ; toutes les durees viennent des millisecondes ecrites par le jeu dans latest.log)")
dit()
tab = []
for n, i0 in enumerate(retours):
    suiv = next((j for j in tp if j > i0), len(ev))          # prochaine commande de voyage = fin de la fenetre d'ecoute
    c = ev[i0]; nom = NOMS[n] if n < len(NOMS) else "retour %d" % (n + 1)
    av = next((e for e in reversed(ev[:i0]) if est_etat(e)), None)
    ch_av = next((e for e in reversed(ev[:i0]) if e[1] == "S" and e[2] == CH), None)
    fin = next((e for e in ev[i0:suiv] if e[1] == "E" and e[2].startswith("envoi fin ")), None)
    recu = next((e for e in ev[i0:suiv] if e[1] == "A" and "musique du moment : fin_soiree" in e[2]), None)
    arr = next((e for e in ev[i0:suiv] if est_etat(e) and "monde=minecraft:overworld" in e[2]), None)
    fs = next((e for e in ev[i0:suiv] if e[1] == "S" and e[2] == FIN), None)
    chs = [e for e in ev[i0:suiv] if e[1] == "S" and e[2] == CH]
    mus = [e for e in ev[i0:suiv] if e[1] == "S" and e[2].startswith("joue music")]
    dern = next((e for e in reversed(ev[i0:suiv]) if est_etat(e)), None)
    fen = ev[suiv][0] if suiv < len(ev) else ev[-1][0]      # fin de la fenetre : la commande de voyage suivante, ou la derniere ligne de la passe
    dit("=== %s : commande de retour a %s" % (nom, hms(c[0])))
    dit("   etat juste avant : %s" % (av[2][5:] if av else "?"))
    if ch_av: dit("   tournoi_champion jouait depuis %d ms" % (c[0] - ch_av[0]))
    if fin: dit("   « fin » envoye par le serveur : %+d ms apres la commande  [%s]" % (fin[0] - c[0], fin[2]))
    else: dit("   « fin » : PAS ENVOYE")
    if recu: dit("   « fin » recu par le client (ligne du script des sons) : %+d ms apres la commande" % (recu[0] - c[0]))
    if arr: dit("   arrivee (1re ligne d'etat du monde normal) : %+d ms apres la commande  [%s]" % (arr[0] - c[0], arr[2]))
    else: dit("   arrivee : PAS VUE")
    if fin and arr: dit("   ordre des deux : « fin » %d ms %s la ligne d'arrivee" % (abs(fin[0] - arr[0]), "APRES" if fin[0] >= arr[0] else "AVANT"))
    ref = max(fin[0] if fin else 0, arr[0] if arr else 0)
    if fs:
        dit("   musique de fin de soiree : %+d ms apres la commande ; %s ms apres « fin » ; %s ms apres l'arrivee ; %d ms apres le plus tard des deux" % (fs[0] - c[0], (fs[0] - fin[0]) if fin else "?", (fs[0] - arr[0]) if arr else "?", fs[0] - ref))
    else: dit("   musique de fin de soiree : PAS JOUEE dans la fenetre d'ecoute")
    dit("   « joue music tournoi_champion » apres la commande de retour : %d%s" % (len(chs), "" if not chs else "  " + ", ".join("%+d ms" % (e[0] - c[0]) for e in chs)))
    dit("   musiques parties dans la fenetre : %s" % (", ".join("%s a %+d ms" % (e[2][11:], e[0] - c[0]) for e in mus) or "aucune"))
    dit("   ecoute : %.1f s apres le plus tard des deux ; dernier etat : %s" % ((fen - ref) / 1000.0, dern[2][5:] if dern else "?"))
    dit("   lignes dans l'ordre du journal (ms depuis la commande) :")
    for e in ev[i0:suiv]:
        if e[0] > c[0] + 8000: break
        if e[1] == "S" and re.search(r"ile\.|radio_|menu_vent|atheria_hud", e[2]): continue
        dit("      %s %+6d  %s  %s" % (hms(e[0]), e[0] - c[0], {"S": "sonde  ", "G": "essai G", "E": "serveur", "A": "sons   ", "U": "moteur "}[e[1]], e[2]))
    ok = bool(fin) and bool(fs) and not chs
    tab.append((nom, hms(c[0]), (fin[0] - c[0]) if fin else None, (arr[0] - c[0]) if arr else None, (fs[0] - c[0]) if fs else None, (fs[0] - ref) if fs else None, len(chs), ok))
    dit()
dit("TABLEAU (ms apres la commande de retour)")
dit("   %-10s %-13s %8s %9s %12s %22s %10s  %s" % ("cas", "commande", "« fin »", "arrivee", "fin_soiree", "apres le plus tard", "champion", "verdict"))
for r in tab:
    dit("   %-10s %-13s %8s %9s %12s %22s %10d  %s" % (r[0], r[1], "-" if r[2] is None else r[2], "-" if r[3] is None else r[3], "-" if r[4] is None else r[4], "-" if r[5] is None else r[5], r[6], "REUSSI" if r[7] else "ECHEC"))
dit()
U = [e for e in ev if e[1] == "U"]
dit("« Unable to play » dans latest.log : %d" % len(U))
for e in U[:10]: dit("   %s %s" % (hms(e[0]), e[2]))
A = [e for e in ev if e[1] == "A"]
dit("lignes « [Atheria sons] » du client : %d ; dont « changement de monde » : %d" % (len(A), sum(1 for e in A if "changement de monde" in e[2])))
ref_ = [e for e in ev if e[1] == "S" and e[2].startswith("refuse ")]
dit("lignes « refuse » de la sonde : %d %s" % (len(ref_), [e[2] for e in ref_[:6]]))
open(SORTIE, "w", encoding="utf-8", newline="\n").write(out.getvalue())
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
print(out.getvalue())
