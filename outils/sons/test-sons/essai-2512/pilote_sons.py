# Pilote de l'essai du son du 25/12 : envoie les ordres par kubejs\essai_sons_cmd.json et suit les lignes
# [SONDE] (logs\kubejs\client.log) et [ESSAI SONS] (logs\kubejs\server.log). Ne touche a rien d'autre.
# Usage : python pilote_sons.py auto | autoF | autoG | autoG3 | autoG3f | envoi '<json>' | suiteE | fin
import sys, os, re, json, time
try: sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception: pass
MC = r"C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\instances\Atheria-test-beta\minecraft"
ICI = os.path.dirname(os.path.abspath(__file__))
CMD = os.path.join(MC, "kubejs", "essai_sons_cmd.json")
RELAIS = os.path.join(ICI, "ordres-direct-sons.json")
G5 = os.path.join(MC, "kubejs", "essai_sons_g5.json")
SRC = {"S": os.path.join(MC, "logs", "kubejs", "client.log"), "E": os.path.join(MC, "logs", "kubejs", "server.log"), "L": os.path.join(MC, "logs", "latest.log")}
# sources des evenements : S = sonde, G = script d'essai de la passe G (vie, quitter/revenir), A = lignes du script des sons
# lui-meme (sans ms : on leur donne l'heure de lecture), E = telecommande du serveur, L = « Unable to play » du latest.log
RE = {"S": [("S", re.compile(r"\[SONDE\] (\d+) (.*)")), ("G", re.compile(r"\[ESSAI G\] (\d+) (.*)")), ("A", re.compile(r"^\[(\d\d:\d\d:\d\d)\] .*?(\[Atheria sons\] .*)"))],
      "E": [("E", re.compile(r"\[ESSAI SONS\] (\d+) (.*)"))],
      "L": [("L", re.compile(r"^\[(\d\d\w{3}\d{4} \d\d:\d\d:\d\d\.\d{3})\] .*?(Unable to play.*)"))]}
RAPIDE = [False]
def mode_rapide():
    """Passe G bis : tout est lu dans logs\\latest.log, ecrit tout de suite et date a la milliseconde. Les journaux de KubeJS
    (logs\\kubejs) sont ecrits par paquets : jusqu'a 3 s de retard, donc des ordres envoyes trop tard (cas G3 de la passe G)."""
    RAPIDE[0] = True
    SRC.pop("S"); SRC.pop("E")
    RE["L"] = [("S", re.compile(r"\[SONDE\] (\d+) (.*)")), ("G", re.compile(r"\[ESSAI G\] (\d+) (.*)")), ("E", re.compile(r"\[ESSAI SONS\] (\d+) (.*)")),
               ("A", re.compile(r"^\[(\d\d\w{3}\d{4} \d\d:\d\d:\d\d\.\d{3})\] .*?(\[Atheria sons\] .*)")), ("L", re.compile(r"^\[(\d\d\w{3}\d{4} \d\d:\d\d:\d\d\.\d{3})\] .*?(Unable to play.*)"))]
def ms_du_journal(h):
    """« 25Dec2026 09:35:21.129 » -> ms depuis 1970 (heure du PC) ; None si illisible"""
    try: return int(time.mktime(time.strptime(h[:-4], "%d%b%Y %H:%M:%S")) * 1000) + int(h[-3:])
    except Exception: return None
NOM = {"S": "[SONDE]", "G": "[ESSAI G]", "A": "[client]", "E": "[ESSAI SONS]", "L": "[latest.log]"}
T0 = time.time() * 1000
pos = {"S": 0, "E": 0, "L": 0}; reste = {"S": b"", "E": b"", "L": b""}
ev = []          # (ms, source, texte)
# passe G : vie du joueur. « surveille » = sejour dans le Nether en cours : une vie sous 15 (lue dans les lignes du script client)
# interrompt le cas (exception Danger), le joueur est ramene dans le monde normal et soigne, plus aucun voyage ensuite.
VIE = {"min": None, "danger": False, "arme": False, "surveille": False, "lu": 0, "depart": None, "monde": "", "fausses": 0}
class Danger(Exception): pass
def alarme():
    """lit les nouvelles lignes « vie a -> b » du script client ; vrai si l'une passe sous 15 (une fois l'alarme armee)"""
    n = len(ev); bas = None
    for e in ev[VIE["lu"]:n]:
        if e[1] != "G" or not e[2].startswith("vie "): continue
        mm = re.match(r"vie \S+ -> ([\d.]+)", e[2])
        if not mm or not VIE["arme"]: continue
        if float(mm.group(1)) < 15: bas = e
    VIE["lu"] = n
    if bas is not None: dit("alerte du script client : %s" % bas[2])
    return bas is not None
def garde_vie():
    if not alarme(): return
    VIE["surveille"] = False                  # pas de reentree pendant la confirmation par le serveur
    v = vie("apres l'alerte du script client (confirmation par le serveur)")
    if v is None or v < 15:
        VIE["danger"] = True; dit("ALERTE confirmee : le joueur est blesse"); raise Danger()
    VIE["fausses"] += 1; dit("fausse alerte : le serveur donne %.2f sur 20, l'essai continue" % v); VIE["surveille"] = True
joueur = "MikaMsaa"

def now(): return time.time() * 1000
def dit(t): print("%s %s" % (time.strftime("%H:%M:%S"), t), flush=True)

def pompe(depuis=None):
    lim = T0 if depuis is None else depuis
    for k, f in SRC.items():
        try:
            if os.path.getmtime(f) * 1000 < lim - 2000: continue
            n = os.path.getsize(f)
            if n < pos[k]: pos[k] = 0; reste[k] = b""
            if n == pos[k]: continue
            with open(f, "rb") as h:
                h.seek(pos[k]); b = h.read(); pos[k] += len(b)
        except OSError: continue
        b = reste[k] + b; lignes = b.split(b"\n"); reste[k] = lignes.pop()
        for l in lignes:
            try: l = l.decode("utf-8").rstrip()
            except UnicodeDecodeError: l = l.decode("cp1252", "replace").rstrip()
            for src, motif in RE[k]:
                m = motif.search(l)
                if not m: continue
                if src in ("A", "L"):      # pas de ms dans le texte : heure du journal si elle est a la milliseconde, sinon heure de lecture
                    tj = ms_du_journal(m.group(1)) if len(m.group(1)) > 8 else None
                    if tj is not None and tj < lim: break
                    ev.append((tj if tj is not None else int(now()), src, "%s (journal %s)" % (m.group(2), m.group(1))))
                elif int(m.group(1)) < lim: break
                else: ev.append((int(m.group(1)), src, m.group(2)))
                dit("   %s %d %s" % (NOM[src], ev[-1][0], ev[-1][2]))
                break

def attendre(pred, delai, i0=0, quoi=""):
    fin = now() + delai * 1000
    while True:
        pompe()
        if VIE["surveille"]: garde_vie()
        for i in range(i0, len(ev)):
            if pred(ev[i]): return i
        if now() > fin:
            dit("DELAI DEPASSE (%s s) : %s" % (delai, quoi)); return None
        time.sleep(0.05)

def dormir_jusqua(ms):
    while now() < ms:
        pompe()
        if VIE["surveille"]: garde_vie()
        time.sleep(0.05)
def dormir(s): dormir_jusqua(now() + s * 1000)

def etat():
    for e in reversed(ev):
        if e[1] == "S" and e[2].startswith("etat "): return e[2][5:]
    return ""

def envoyer(o):
    try: n = int(json.load(open(CMD, encoding="utf-8")).get("id", 0)) + 1
    except Exception as x: dit("lecture de l'ordre precedent impossible : %s" % x); n = int(now() / 1000) % 100000
    o = dict(o); o["id"] = n
    tmp = CMD + ".tmp"
    open(tmp, "w", encoding="utf-8", newline="\n").write(json.dumps(o, ensure_ascii=False))
    for k in range(40):
        try: os.replace(tmp, CMD); break
        except OSError: time.sleep(0.05)
    i0 = len(ev); t = now()
    dit("ORDRE %s" % json.dumps(o, ensure_ascii=False))
    i = attendre(lambda e: e[1] == "E" and ("(id %d)" % n) in e[2], 10, i0, "ordre %d pas vu dans server.log" % n)
    return (ev[i][0] if i is not None else int(t)), i0

def m(nom, r=None):
    o = {"m": nom}
    if r is not None: o["r"] = r
    return envoyer(o)
def cmd(c): return envoyer({"cmd": c})

def joue(id_son, cat="music"):
    return lambda e: e[1] == "S" and e[2] == "joue %s %s" % (cat, id_son)
def est_rien(e): return e[1] == "S" and e[2].startswith("etat rien")
def attendre_rien(delai, i0, quoi):
    i = attendre(est_rien, delai, i0, "etat « rien » " + quoi)
    if i is not None: dit("MESURE %s : etat rien a %d" % (quoi, ev[i][0]))
    return i

def pas_de_relance(id_son, i_depuis, quoi, s=20):
    dormir(s)
    n = [e for e in ev[i_depuis:] if e[1] == "S" and e[2] == "joue music " + id_son]
    dit("MESURE %s : nouvelles lignes « joue music %s » dans les %d s : %d ; etat %s" % (quoi, id_son, s, len(n), etat()))

def ecart(nom, t_envoi, i0, pred, delai=12):
    i = attendre(pred, delai, i0, nom)
    if i is None: dit("MESURE %s : PAS VU" % nom); return None
    dit("MESURE %s : %d ms apres l'envoi (%d -> %d)" % (nom, ev[i][0] - t_envoi, t_envoi, ev[i][0])); return ev[i][0]

def phase_A(moment):
    global joueur
    dit("=== A : connexion en pleine attaque (%s) ; attente du jeu" % moment)
    i = attendre(lambda e: e[1] == "E" and e[2].startswith("renvoi "), 1500, 0, "renvoi a la connexion")
    if i is None: return None
    mm = re.match(r"renvoi \S+ \S+ (\S+)", ev[i][2])
    if mm: joueur = mm.group(1)
    dit("MESURE A renvoi a %d (joueur %s)" % (ev[i][0], joueur))
    partie = "action" if moment == "siege_vagues" else "debut"
    j = attendre(joue("atheria:musique.siege." + partie), 240, 0, "depart de musique.siege." + partie)
    ch = [e[0] for e in ev if e[1] == "S" and e[2].startswith("etat ") and "chargement" in e[2]]
    if j is not None:
        dit("MESURE A depart de %s a %d ; derniere ligne d'etat avec « chargement » a %s ; ecart %s ms ; renvoi -> depart %d ms" % (partie, ev[j][0], ch[-1] if ch else "aucune", (ev[j][0] - ch[-1]) if ch else "?", ev[j][0] - ev[i][0]))
        return ev[j][0]
    return None

def phase_B(t_action):
    dit("=== B : victoire 15 s apres le depart de l'action")
    if t_action: dormir_jusqua(t_action + 15000)
    t, i0 = m("siege_victoire")
    ecart("B victoire", t, i0, joue("atheria:musique.siege.victoire"))
    i = attendre_rien(40, i0, "B apres la victoire")
    if i is not None: pas_de_relance("atheria:musique.siege.victoire", i + 1, "B apres la fin de la victoire")

def phase_C():
    dit("=== C : tournoi")
    dormir(5)
    t, i0 = m("tournoi"); ecart("C tournoi (1er)", t, i0, joue("atheria:musique.evt.tournoi")); dormir_jusqua(t + 8000)
    # piste coupee sans changement de monde : la pause normale du tournoi (10 a 20 s), pas 2 s
    t, i0 = cmd("stopsound @a music")
    ecart("C tournoi relance apres stopsound sans changement de monde (attendu 10 a 20,5 s)", t, i0, joue("atheria:musique.evt.tournoi"), 30)
    dormir(4)
    t, i0 = m("tournoi_duel"); ecart("C tournoi_duel", t, i0, joue("atheria:musique.evt.tournoi_duel")); dormir_jusqua(t + 12000)
    t, i0 = m("tournoi_ko"); ecart("C tournoi_ko (cloche)", t, i0, joue("atheria:signal.tournoi_ko", "ambient")); dormir_jusqua(t + 6000)
    dit("MESURE C etat apres tournoi_ko : %s" % etat())
    t, i0 = m("tournoi_mort_subite"); ecart("C tournoi_mort_subite", t, i0, joue("atheria:musique.evt.tournoi_mort_subite")); dormir_jusqua(t + 10000)
    t, i0 = m("tournoi"); ecart("C tournoi (retour)", t, i0, joue("atheria:musique.evt.tournoi")); dormir_jusqua(t + 10000)
    t, i0 = m("tournoi_champion"); ecart("C cor du champion", t, i0, joue("atheria:signal.tournoi_cor", "ambient")); ecart("C tournoi_champion", t, i0, joue("atheria:musique.evt.tournoi_champion")); dormir_jusqua(t + 20000)
    t, i0 = m("fin"); dormir_jusqua(t + 5000)
    dit("MESURE C etat 5 s apres fin : %s" % etat())
    t, i0 = m("stop"); dormir(1)
    t, i0 = cmd("stopsound @a music")
    attendre_rien(30, i0, "C apres stopsound")
    pas_de_relance("atheria:musique.evt.tournoi_champion", i0, "C apres stopsound (champion)")

def phase_D():
    dit("=== D : podium du rallye")
    dormir(2)
    t, i0 = m("rallye_intro"); ecart("D rallye_intro -> course", t, i0, joue("atheria:musique.rallye.course")); dormir_jusqua(t + 20000)
    t, i0 = m("rallye_arrivee"); ecart("D rallye_arrivee -> fin", t, i0, joue("atheria:musique.rallye.fin")); dormir_jusqua(t + 8000)
    t, i0 = m("rallye_podium", 14.6); ecart("D rallye_podium -> course", t, i0, joue("atheria:musique.rallye.course")); dormir_jusqua(t + 28600)
    t, i0 = m("rallye_podium_fin"); ecart("D rallye_podium_fin -> fin", t, i0, joue("atheria:musique.rallye.fin"))
    attendre_rien(40, i0, "D apres le podium")

def phase_Dbis():
    dit("=== D bis : podium a un seul equipage (r=5.8), puis soiree coupee pendant l'attente")
    dormir(2)
    t, i0 = m("rallye_podium", 5.8)
    i = attendre(lambda e: e[1] == "S" and e[2].startswith("joue music atheria:musique.rallye."), 12, i0, "D bis piste apres le podium")
    if i is not None: dit("MESURE D bis premiere piste : %s a %d ms apres l'envoi" % (ev[i][2], ev[i][0] - t))
    cours = [e for e in ev[i0:] if e[2] == "joue music atheria:musique.rallye.course"]
    dit("MESURE D bis lignes rallye.course : %d" % len(cours))
    dormir_jusqua(t + 14000)
    t, i0 = m("rallye_podium_fin"); ecart("D bis rallye_podium_fin -> fin", t, i0, joue("atheria:musique.rallye.fin"))
    attendre_rien(40, i0, "D bis apres la fin")
    dormir(2)
    t, i0 = m("rallye_podium", 14.6); dormir_jusqua(t + 2000)
    t, i0 = m("rallye_arrivee"); dormir_jusqua(t + 20000)
    pistes = [e for e in ev[i0:] if e[1] == "S" and e[2].startswith("joue music")]
    dit("MESURE D bis pistes dans les 20 s apres l'arrivee pendant l'attente : %d %s ; etat %s" % (len(pistes), [e[2] for e in pistes], etat()))
    m("stop"); cmd("stopsound @a music"); dormir(2)

def phase_Ebis():
    dit("=== E bis : fin de video sans soiree, retour de la musique de fond")
    m("stop"); cmd("stopsound @a music")
    attendre(lambda e: e[1] == "S" and e[2].startswith("etat ") and "siege" not in e[2] and "piste" not in e[2] and "rallye" not in e[2], 30, 0, "etat sans soiree")
    cmd("tp @a %s" % RETOUR); dormir(4)
    dit("MESURE E bis etat avant la video : %s" % etat())
    cmd("scoreboard players set @a atheria_intro_reprise 0"); dormir(1)
    t, i0 = cmd("scoreboard players set @a atheria_intro_reprise 1")
    i = attendre(lambda e: e[1] == "S" and e[2].startswith("etat ") and "video-muet" in e[2], 40, i0, "E bis ouverture de la video")
    if i is None: return
    iv = i; dormir_jusqua(ev[i][0] + 8000)
    t, i0 = cmd("conditionalvideos stop " + joueur); cmd("scoreboard players set @a atheria_intro_reprise 0")
    i = attendre(lambda e: e[1] == "S" and e[2].startswith("etat ") and "video-muet" not in e[2], 20, i0, "E bis fermeture de la video")
    if i is None: return
    pend = [e for e in ev[iv:] if e[1] == "S" and e[2].startswith("joue music") and e[0] < ev[i][0]]
    dit("MESURE E bis video fermee a %d ; lignes joue music pendant la video : %d %s" % (ev[i][0], len(pend), [e[2] for e in pend]))
    j = attendre(lambda e: e[1] == "S" and (e[2].startswith("joue music atheria:musique.fond.") or e[2].startswith("joue music atheria:musique.live.")), 45, i, "E bis retour de la musique de fond")
    if j is not None: dit("MESURE E bis musique de fond : %s a %d ms apres la fin de la video" % (ev[j][2], ev[j][0] - ev[i][0]))
    autres = [e for e in ev[i:] if e[1] == "S" and e[2].startswith("joue music") and (j is None or e[0] < ev[j][0])]
    dit("MESURE E bis autres pistes avant : %s" % [e[2] for e in autres])

def cloches(quoi):
    dit("=== cloches (%s) : playsound du serveur sans puis avec « execute at »" % quoi)
    t, i0 = cmd("playsound minecraft:block.note_block.bell player @a ~ ~ ~ 0.45 0.8"); dormir_jusqua(t + 4000)
    n = [e for e in ev[i0:] if e[1] == "S" and "note_block.bell" in e[2]]
    dit("MESURE cloche a) %s : resultat %s ; lignes de la sonde en 4 s : %d %s" % (quoi, [e[2] for e in ev[i0:] if e[1] == "E"], len(n), [e[2] for e in n]))
    t, i0 = cmd("execute as @a at @s run playsound minecraft:block.note_block.bell player @s ~ ~ ~ 0.45 0.8"); dormir_jusqua(t + 4000)
    n = [e for e in ev[i0:] if e[1] == "S" and "note_block.bell" in e[2]]
    dit("MESURE cloche b) %s : resultat %s ; lignes de la sonde en 4 s : %d %s" % (quoi, [e[2] for e in ev[i0:] if e[1] == "E"], len(n), [(e[0] - t, e[2]) for e in n]))

def phase_E_ouvrir():
    dit("=== E : video pendant l'attaque")
    dormir(2)
    cmd("scoreboard objectives add atheria_intro_reprise dummy")
    t, i0 = cmd("scoreboard players set @a atheria_intro_reprise 1")
    i = attendre(lambda e: e[1] == "S" and e[2].startswith("etat ") and "video-muet" in e[2], 40, i0, "ouverture de la video")
    if i is None: return False
    dit("MESURE E video ouverte a %d (%d ms apres la commande)" % (ev[i][0], ev[i][0] - t)); return True

def phase_E_suite():
    iE = len(ev)
    t, i0 = m("siege_debut"); dormir_jusqua(t + 8000)
    dit("MESURE E etat 8 s apres siege_debut : %s" % etat())
    t, i0 = m("siege_vagues"); dormir_jusqua(t + 8000)
    dit("MESURE E etat 8 s apres siege_vagues : %s" % etat())
    t, i0 = cmd("conditionalvideos stop " + joueur)
    cmd("scoreboard players set @a atheria_intro_reprise 0")
    i = attendre(lambda e: e[1] == "S" and e[2].startswith("etat ") and "video-muet" not in e[2], 20, i0, "fermeture de la video")
    if i is None: return False
    dit("MESURE E video fermee a %d" % ev[i][0])
    ecart("E reprise de l'action apres la video", ev[i][0], i0, joue("atheria:musique.siege.action"), 15)
    pend = [e for e in ev[iE:] if e[1] == "S" and e[2].startswith("joue music atheria") and e[0] < ev[i][0]]
    dit("MESURE E lignes « joue music atheria » pendant la video : %d %s" % (len(pend), [e[2] for e in pend]))
    dormir(6)
    t, i0 = m("siege_victoire"); ecart("E victoire", t, i0, joue("atheria:musique.siege.victoire"))
    attendre_rien(40, i0, "E apres la victoire")
    return True

def phase_F():
    dit("=== F : changement de monde")
    dormir(3)
    cmd("effect give @a minecraft:fire_resistance 600 0 true"); cmd("effect give @a minecraft:resistance 600 4 true"); cmd("effect give @a minecraft:slow_falling 600 0 true")
    p = None
    t, i0 = m("tournoi"); ecart("F tournoi", t, i0, joue("atheria:musique.evt.tournoi")); dormir_jusqua(t + 10000)
    t, i0 = cmd("execute in minecraft:the_nether run tp @a 0 120 0")
    i = attendre(lambda e: e[1] == "S" and e[2].startswith("etat ") and "the_nether" in e[2], 20, i0, "arrivee dans le Nether")
    if i is not None: ecart("F piste repartie apres l'arrivee dans le Nether", ev[i][0], i, joue("atheria:musique.evt.tournoi")); dit("MESURE F ligne d'etat dans le Nether : %s" % ev[i][2])
    dormir_jusqua(t + 10000)
    dit("MESURE F etat 10 s apres le voyage : %s" % etat())
    t, i0 = cmd("execute in minecraft:overworld run tp @a %s" % RETOUR)
    i = attendre(lambda e: e[1] == "S" and e[2].startswith("etat ") and "overworld" in e[2], 20, i0, "retour dans le monde normal (piste en boucle)")
    if i is not None: ecart("F piste repartie apres le retour (en boucle)", ev[i][0], i, joue("atheria:musique.evt.tournoi"))
    dormir_jusqua(t + 10000)
    t, i0 = cmd("execute in minecraft:the_nether run tp @a 0 120 0")
    i = attendre(lambda e: e[1] == "S" and e[2].startswith("etat ") and "the_nether" in e[2], 20, i0, "2e arrivee dans le Nether")
    if i is not None: ecart("F piste repartie apres la 2e arrivee dans le Nether", ev[i][0], i, joue("atheria:musique.evt.tournoi"))
    dormir_jusqua(t + 8000)
    t, i0 = m("tournoi_champion"); ecart("F tournoi_champion", t, i0, joue("atheria:musique.evt.tournoi_champion")); dormir_jusqua(t + 8000)
    t, i0 = m("fin")
    t2, i1 = cmd("execute in minecraft:overworld run tp @a %s" % RETOUR)
    i = attendre(lambda e: e[1] == "S" and e[2].startswith("etat ") and "overworld" in e[2], 20, i1, "retour dans le monde normal")
    if i is not None: ecart("F fin_soiree apres le retour", ev[i][0], i, joue("atheria:musique.evt.fin_soiree"), 15)
    dormir(12)
    dit("MESURE F etat 12 s apres le retour : %s" % etat())
    cmd("stopsound @a music")

# ---------------------------------------------------------------- passe G (25/12, rustines 4 et 5)
TOURNOI = "atheria:musique.evt.tournoi"; CHAMPION = "atheria:musique.evt.tournoi_champion"; FIN = "atheria:musique.evt.fin_soiree"; DUEL = "atheria:musique.evt.tournoi_duel"
NETHER = "0 128 0"     # au-dessus du plafond de bedrock (y 127), a l'air libre. « 0 120 0 » (passe F) est DANS la roche : le joueur y a etouffe.
SIGNAUX = ["podium_tournoi_3", "podium_tournoi_2", "podium_tournoi_1", "podium_rallye_3", "podium_rallye_2", "podium_rallye_1", "podium_chm_3", "podium_chm_2", "podium_chm_1"]

def est_etat(e): return e[1] == "S" and e[2].startswith("etat ")
def monde_est(nom): return lambda e: est_etat(e) and ("monde=" + nom) in e[2]
def sig(nom): return envoyer({"s": nom})

def vie(quoi):
    t, i0 = envoyer({"etat": 1})
    for e in ev[i0:]:
        mm = re.match(r"etat (\S+) vie ([\d.]+) faim (\S+) monde (.*?) pos (.*) \(id", e[2]) if e[1] == "E" else None
        if mm:
            v = float(mm.group(2)); dit("MESURE vie %s : %.2f sur 20 (faim %s, %s, position %s)" % (quoi, v, mm.group(3), mm.group(4), mm.group(5)))
            if VIE["arme"] and (VIE["min"] is None or v < VIE["min"]): VIE["min"] = v
            VIE["monde"] = mm.group(4)
            return v
    dit("MESURE vie %s : PAS LUE" % quoi); return None

def verifier_vie(quoi):
    v = vie(quoi)
    if v is not None and v < 15:
        if not VIE["danger"]: VIE["danger"] = True; dit("ALERTE : le joueur est blesse (%s)" % quoi)
        if VIE["surveille"]: VIE["surveille"] = False; raise Danger()
    return v

def soigner(quoi):
    t, i0 = envoyer({"soin": 1})
    for e in ev[i0:]:
        if e[1] == "E" and e[2].startswith("soin de "): dit("MESURE soin %s : %s" % (quoi, e[2])); return True
    dit("MESURE soin %s : PAS VU" % quoi); return False

def delai(nom, t_ref, i0, pred, attente=30, lo=None, hi=None, ref="la premiere ligne d'etat du nouveau monde"):
    i = attendre(pred, attente, i0, nom)
    if i is None: dit("MESURE %s : PAS VU en %d s ; etat %s" % (nom, attente, etat())); return None
    d = ev[i][0] - t_ref
    v = "" if lo is None else (" ; attendu %d a %d ms : %s" % (lo, hi, "DANS L'ATTENDU" if lo <= d <= hi else "HORS ATTENDU"))
    dit("MESURE %s : %d ms apres %s (%d -> %d)%s" % (nom, d, ref, t_ref, ev[i][0], v)); return ev[i][0]

def voyage(dest, quoi):
    nether = dest == "nether"
    if nether and VIE["danger"]: dit("%s : voyage dans le Nether SAUTE (le joueur a ete blesse)" % quoi); return None, len(ev), None
    c = ("execute in minecraft:the_nether run tp @a %s" % NETHER) if nether else ("execute in minecraft:overworld run tp @a %s" % RETOUR)
    if not nether: VIE["surveille"] = False
    t, i0 = cmd(c)
    i = attendre(monde_est("minecraft:the_nether" if nether else "minecraft:overworld"), 45, i0, quoi)
    if i is None:
        dit("MESURE %s : PAS ARRIVE en 45 s ; etat %s" % (quoi, etat()))
        if nether: dit("par prudence, retour demande dans le monde normal"); cmd("execute in minecraft:overworld run tp @a %s" % RETOUR); dormir(3)
        return t, i0, None
    dit("MESURE %s : premiere ligne d'etat du nouveau monde %d ms apres la commande (a %d) : %s" % (quoi, ev[i][0] - t, ev[i][0], ev[i][2]))
    if nether: VIE["lu"] = len(ev); VIE["surveille"] = True     # a partir d'ici, toute attente s'interrompt si la vie passe sous 15 (confirmee par le serveur)
    return t, i0, i

def apres_retour(quoi):
    if VIE["danger"]: soigner(quoi); vie(quoi + " apres le soin")

def hors_ile(quoi, i_deb, i_fin=None):
    L = [e for e in ev[i_deb:i_fin] if est_etat(e)]
    n = [e for e in L if "monde=minecraft:the_nether" in e[2]]; o = [e for e in L if "monde=minecraft:overworld" in e[2]]
    n_sans = [e for e in n if "(hors île)" not in e[2]]; o_avec = [e for e in o if "(hors île)" in e[2]]
    dit("MESURE %s « (hors île) » : lignes d'etat du Nether %d dont %d SANS la mention ; lignes d'etat du monde normal %d dont %d AVEC la mention" % (quoi, len(n), len(n_sans), len(o), len(o_avec)))
    for e in (n_sans + o_avec)[:8]: dit("   ligne hors attendu : %d %s" % (e[0], e[2]))

def pistes_depuis(i_deb):
    return [e for e in ev[i_deb:] if e[1] == "S" and e[2].startswith("joue music")]

def etat_depuis(i0):
    for e in reversed(ev[i0:]):
        if est_etat(e): return e[2][5:]
    return ""

def calme(delai_s, quoi, i0=0):
    """attend que l'etat (lignes depuis i0) soit sans « chargement » et sans ecran depuis 6 s ; rend l'heure du debut de ce calme"""
    fin = now() + delai_s * 1000; stable = None
    while now() < fin:
        pompe(); s = etat_depuis(i0)
        ok = bool(s) and "chargement" not in s and "| ecran= |" in s and "monde=" in s
        if ok and stable is None: stable = now()
        if not ok: stable = None
        if stable is not None and now() - stable > 6000: return stable
        time.sleep(0.1)
    dit("DELAI DEPASSE (%s s) : %s ; etat %s" % (delai_s, quoi, etat())); return None

def depart_G():
    dit("=== passe G : attente du jeu (aucun moment renvoye a la connexion)")
    i = attendre(lambda e: est_etat(e) and "monde=" in e[2], 1500, 0, "entree dans le monde")
    if i is None: return False
    dit("MESURE depart : premiere ligne d'etat dans le monde a %d : %s" % (ev[i][0], ev[i][2]))
    calme(240, "fin du chargement et des ecrans d'arrivee", i); dormir(4)
    dit("MESURE depart : etat %s" % etat())
    VIE["depart"] = vie("au depart (joueur enregistre par la passe F)")
    soigner("au depart")
    cmd("effect clear @a minecraft:slow_falling"); cmd("effect clear @a minecraft:fire_resistance"); dormir(2)
    v = vie("apres le soin")
    if v is None or v < 15:
        dit("soin par ralSoigner insuffisant : essai par les effets du jeu (soin instantane, regeneration)")
        cmd("effect give @a minecraft:instant_health 1 20 true"); cmd("effect give @a minecraft:regeneration 20 5 true"); dormir(8)
        v = vie("apres le soin de secours")
    VIE["lu"] = len(ev); VIE["arme"] = True; VIE["min"] = v
    if v is None or v < 15:
        VIE["danger"] = True
        dit("ALERTE : le joueur n'a pas pu etre soigne (vie %s) : AUCUN voyage dans le Nether (G1 a G3 sautes) pour ne pas risquer sa mort dans le monde d'essai partage" % v)
    return True

def phase_G1():
    dit("=== G1 : tournoi, 10 s, voyage dans le Nether (%s), 20 s, retour" % NETHER)
    t, i0 = m("tournoi"); ecart("G1 tournoi (depart de la piste)", t, i0, joue(TOURNOI)); dormir_jusqua(t + 10000)
    dit("MESURE G1 etat avant le voyage : %s" % etat())
    iA = len(ev)
    t, i0, i = voyage("nether", "G1 arrivee dans le Nether")
    if i is None: return
    delai("G1 piste du tournoi repartie apres l'arrivee dans le Nether", ev[i][0], i, joue(TOURNOI), 30, 1800, 2600)
    verifier_vie("G1 dans le Nether, a l'arrivee"); dormir_jusqua(ev[i][0] + 16000); verifier_vie("G1 dans le Nether, 16 s apres"); dormir_jusqua(ev[i][0] + 20000)
    dit("MESURE G1 etat 20 s apres l'arrivee : %s" % etat())
    t, i0, i = voyage("overworld", "G1 retour dans le monde normal")
    if i is None: return
    delai("G1 piste du tournoi repartie apres le retour", ev[i][0], i, joue(TOURNOI), 30, 1800, 2600)
    dormir(5); hors_ile("G1", iA); apres_retour("G1 apres le retour")
    dit("MESURE G1 etat apres le retour : %s" % etat())

def phase_G2():
    dit("=== G2 : Nether, champion, 10 s, fin, 2 s, retour : la musique de fin de soiree doit partir, pas le champion")
    dormir(6)
    iA = len(ev)
    t, i0, i = voyage("nether", "G2 arrivee dans le Nether")
    if i is None: return
    delai("G2 piste du tournoi repartie apres l'arrivee dans le Nether", ev[i][0], i, joue(TOURNOI), 30, 1800, 2600)
    dormir(3)
    t, i0 = m("tournoi_champion"); ecart("G2 cor du champion", t, i0, joue("atheria:signal.tournoi_cor", "ambient")); ecart("G2 tournoi_champion", t, i0, joue(CHAMPION))
    dormir_jusqua(t + 6000); verifier_vie("G2 dans le Nether"); dormir_jusqua(t + 10000)
    t, i0 = m("fin"); dormir_jusqua(t + 2000)
    dit("MESURE G2 etat 2 s apres « fin » (dans le Nether) : %s" % etat())
    iR = len(ev)
    t, i0, i = voyage("overworld", "G2 retour dans le monde normal")
    if i is None: return
    delai("G2 musique de fin de soiree apres l'arrivee (attendu environ 2 s)", ev[i][0], i, joue(FIN), 30, 1800, 2600)
    dormir_jusqua(ev[i][0] + 30000)
    P = pistes_depuis(iR)
    dit("MESURE G2 30 s apres le retour : lignes « joue music tournoi_champion » depuis la commande de retour : %d ; pistes parties : %s ; etat %s" % (len([e for e in P if e[2] == "joue music " + CHAMPION]), [(e[0], e[2][11:]) for e in P], etat()))
    hors_ile("G2", iA); apres_retour("G2 apres le retour")

def phase_G3():
    dit("=== G3 : Nether, tournoi, champion, 10 s, retour, « fin » 1 s apres : fin de soiree 2 s apres « fin », pas le champion")
    iA = len(ev)
    t, i0, i = voyage("nether", "G3 arrivee dans le Nether")
    if i is None: return
    dormir_jusqua(ev[i][0] + 1000)
    t, i0 = m("tournoi"); ecart("G3 tournoi (depart de la piste)", t, i0, joue(TOURNOI), 20); dormir(4)
    t, i0 = m("tournoi_champion"); ecart("G3 tournoi_champion", t, i0, joue(CHAMPION))
    dormir_jusqua(t + 6000); verifier_vie("G3 dans le Nether"); dormir_jusqua(t + 10000)
    dit("MESURE G3 etat avant le retour : %s" % etat())
    iR = len(ev)
    t, i0, i = voyage("overworld", "G3 retour dans le monde normal")
    if i is None: return
    dormir_jusqua(ev[i][0] + 1000)
    t, i0 = m("fin")
    dit("MESURE G3 « fin » envoye %d ms apres la premiere ligne d'etat du monde normal" % (t - ev[i][0]))
    delai("G3 musique de fin de soiree apres « fin » (attendu environ 2 s)", t, i0, joue(FIN), 30, 1800, 2600, "l'envoi de « fin »")
    dormir_jusqua(t + 30000)
    P = pistes_depuis(iR)
    dit("MESURE G3 30 s apres « fin » : lignes « joue music tournoi_champion » depuis la commande de retour : %d ; pistes parties : %s ; etat %s" % (len([e for e in P if e[2] == "joue music " + CHAMPION]), [(e[0], e[2][11:]) for e in P], etat()))
    hors_ile("G3", iA); apres_retour("G3 apres le retour")

def phase_G4():
    dit("=== G4 : les 9 signaux de podium, un toutes les 4 s, pendant la piste du tournoi")
    VIE["surveille"] = False; vie("avant G4")
    if "nether" in VIE["monde"]: voyage("overworld", "retour avant G4"); dormir(4)
    t, i0 = m("tournoi"); ecart("G4 tournoi (depart de la piste)", t, i0, joue(TOURNOI), 20); dormir(4)
    dit("MESURE G4 etat avant les signaux : %s" % etat())
    iS = len(ev); vus = 0; vite = 0
    for nom in SIGNAUX:
        t, i0 = sig(nom)
        i = attendre(joue("atheria:signal." + nom, "ambient"), 3, i0, "G4 signal " + nom)
        if i is None: dit("MESURE G4 signal %s : PAS VU en 3 s ; etat %s" % (nom, etat()))
        else:
            d = ev[i][0] - t; vus += 1; vite += 1 if d < 150 else 0
            dit("MESURE G4 signal %s : %d ms apres l'envoi (%d -> %d)%s ; etat %s" % (nom, d, t, ev[i][0], "" if d < 150 else " HORS ATTENDU (150 ms)", etat()))
        dormir_jusqua(t + 4000)
    E = [e for e in ev[iS:] if est_etat(e)]; R = [e for e in ev[iS:] if e[1] == "S" and e[2].startswith("refuse ")]
    U = [e for e in ev[iS:] if e[1] == "L"]; A = [e for e in ev[iS:] if e[1] == "A"]
    dit("MESURE G4 bilan : %d signaux vus sur 9, %d a moins de 150 ms ; lignes d'etat pendant les signaux (attendu : aucune, l'etat reste piste:tournoi) : %d %s ; refus : %s ; « Unable to play » : %s ; lignes du script des sons : %s" % (vus, vite, len(E), [(e[0], e[2]) for e in E], [(e[0], e[2]) for e in R], [e[2] for e in U], [e[2] for e in A]))

def ordre_g5(a, **k):
    try: n = int(float(json.load(open(G5, encoding="utf-8")).get("id", 0))) + 1
    except Exception as x: dit("lecture de l'ordre G5 precedent impossible : %s" % x); n = int(now() / 1000) % 100000
    o = {"id": n, "a": a}; o.update(k)
    tmp = G5 + ".tmp"
    open(tmp, "w", encoding="utf-8", newline="\n").write(json.dumps(o, ensure_ascii=False))
    for _ in range(40):
        try: os.replace(tmp, G5); break
        except OSError: time.sleep(0.05)
    dit("ORDRE G5 %s" % json.dumps(o, ensure_ascii=False)); return len(ev)

def phase_G5():
    dit("=== G5 : duel du tournoi, quitter vers l'ecran titre, revenir dans le monde : le duel ne doit pas repartir seul")
    t, i0 = m("tournoi_duel"); ecart("G5 tournoi_duel (depart de la piste)", t, i0, joue(DUEL), 20); dormir_jusqua(t + 8000)
    dit("MESURE G5 etat avant de quitter : %s" % etat())
    iQ = ordre_g5("quitter")
    i = attendre(lambda e: e[1] == "G" and e[2].startswith("hors du monde"), 90, iQ, "G5 sortie du monde")
    if i is None: dit("MESURE G5 : le monde n'a pas ete quitte en 90 s : cas abandonne, le jeu est reste dans le monde"); return "pas quitte"
    dit("MESURE G5 hors du monde a %d : %s" % (ev[i][0], ev[i][2]))
    dormir(10)
    t_dem = now(); iR = ordre_g5("revenir", monde="essai-2312")
    i = attendre(lambda e: e[1] == "G" and e[2].startswith("dans le monde"), 300, iR, "G5 retour dans le monde"); iM = i
    if i is None:
        dit("MESURE G5 : PAS REVENU dans le monde en 300 s : fin demandee par le script d'essai (ecran titre)"); ordre_g5("fin"); return "pas revenu"
    tr = ev[i][0]; dit("MESURE G5 de retour dans le monde a %d (%d s apres la demande) : %s" % (tr, (tr - t_dem) / 1000, ev[i][2]))
    tc = calme(180, "G5 fin du chargement apres le retour", iM)
    if tc is not None: dit("MESURE G5 chargement et ecrans d'arrivee finis %d ms apres le retour" % (tc - tr))
    dormir_jusqua(max(tr + 45000, (tc or tr) + 36000))
    P = pistes_depuis(iR)
    dit("MESURE G5 : lignes « joue music tournoi_duel » depuis le retour (attendu 0) : %d ; pistes parties depuis le retour : %s ; ecoute de %d s apres le retour, dont %d s apres la fin du chargement ; etat %s" % (len([e for e in P if e[2] == "joue music " + DUEL]), [(e[0] - tr, e[2][11:]) for e in P], (now() - tr) / 1000, (now() - (tc or tr)) / 1000, etat()))
    return "fait"

def phase_G3x(nom, attente_ms):
    """G3 comme ecrit dans la demande : Nether, tournoi, champion, 10 s, retour, « fin » attente_ms apres la commande de retour."""
    dit("=== %s : Nether, tournoi, champion, 10 s, retour, « fin » %d ms apres la commande de retour" % (nom, attente_ms))
    dit("MESURE %s etat au depart : %s" % (nom, etat()))
    iA = len(ev)
    t, i0, i = voyage("nether", nom + " arrivee dans le Nether")
    if i is None: return
    iN = i; dormir_jusqua(ev[i][0] + 1000)
    t, i0 = m("tournoi"); ecart(nom + " tournoi (depart de la piste)", t, i0, joue(TOURNOI), 20)
    P = [e for e in ev[iN:] if e[1] == "S" and e[2].startswith("joue music")]
    dit("MESURE %s pistes parties dans le Nether avant le champion : %s" % (nom, [(e[0] - ev[iN][0], e[2][11:]) for e in P]))
    dormir(4)
    t, i0 = m("tournoi_champion"); ecart(nom + " tournoi_champion", t, i0, joue(CHAMPION))
    dormir_jusqua(t + 5000); verifier_vie(nom + " dans le Nether"); dormir_jusqua(t + 10000)
    dit("MESURE %s etat avant le retour : %s" % (nom, etat()))
    VIE["surveille"] = False
    tc, iR = cmd("execute in minecraft:overworld run tp @a %s" % RETOUR)
    dormir_jusqua(tc + attente_ms - 200)          # le serveur relit les ordres 250 ms plus tard au plus
    tf, iF = m("fin")
    dit("MESURE %s « fin » execute par le serveur %d ms apres la commande de retour (demande : %d)" % (nom, tf - tc, attente_ms))
    i = attendre(monde_est("minecraft:overworld"), 45, iR, nom + " retour dans le monde normal")
    if i is None: dit("MESURE %s : PAS ARRIVE dans le monde normal en 45 s ; etat %s" % (nom, etat())); return
    ta = ev[i][0]
    dit("MESURE %s arrivee : premiere ligne d'etat du monde normal %d ms apres la commande ; « fin » %d ms %s cette ligne : %s" % (nom, ta - tc, abs(tf - ta), "apres" if tf >= ta else "AVANT", ev[i][2]))
    j = attendre(joue(FIN), 30, iR, nom + " musique de fin de soiree")
    if j is None: dit("MESURE %s musique de fin de soiree : PAS VUE en 30 s ; etat %s" % (nom, etat()))
    else: dit("MESURE %s musique de fin de soiree : %d ms apres « fin » (%d -> %d), %d ms apres l'arrivee, %d ms apres la commande de retour ; attendu environ 2 s apres « fin »" % (nom, ev[j][0] - tf, tf, ev[j][0], ev[j][0] - ta, ev[j][0] - tc))
    dormir_jusqua(tf + 30000)
    P = pistes_depuis(iR)
    dit("MESURE %s 30 s apres « fin » : lignes « joue music tournoi_champion » depuis la commande de retour (attendu 0) : %d ; pistes parties : %s ; etat %s" % (nom, len([e for e in P if e[2] == "joue music " + CHAMPION]), [(e[0] - tc, e[2][11:]) for e in P], etat()))
    A = [e for e in ev[iA:] if e[1] == "A" and "changement de monde" in e[2]]
    dit("MESURE %s lignes « changement de monde » du script des sons : %s" % (nom, [(e[0] - tc, e[2]) for e in A]))
    hors_ile(nom, iA); apres_retour(nom + " apres le retour")

def phase_G3f(nom, attente_ms):
    """Reprise de G3 avec le fichier final : Nether, tournoi, tournoi_champion en cours depuis 10 s, puis UN SEUL ordre a la
    telecommande : la commande de retour, puis « fin » attente_ms plus tard (0 = dans le meme tick du serveur, juste apres la
    commande : l'ordre du vrai tournoi). Ecoute de 30 s apres le plus tard des deux (« fin » ou arrivee)."""
    dit("=== %s : Nether, tournoi, champion depuis 10 s, retour, « fin » %s" % (nom, "dans le meme tick du serveur, juste apres la commande (0 ms)" if attente_ms <= 0 else "%d ms apres la commande de retour (minuterie du serveur, au tick pres)" % attente_ms))
    dit("MESURE %s etat au depart : %s" % (nom, etat()))
    iA = len(ev)
    t, i0, i = voyage("nether", nom + " arrivee dans le Nether")
    if i is None: return
    iN = i; dormir_jusqua(ev[i][0] + 1000)
    t, i0 = m("tournoi"); ecart(nom + " tournoi (depart de la piste)", t, i0, joue(TOURNOI), 20)
    P = [e for e in ev[iN:] if e[1] == "S" and e[2].startswith("joue music")]
    dit("MESURE %s pistes parties dans le Nether avant le champion : %s" % (nom, [(e[0] - ev[iN][0], e[2][11:]) for e in P]))
    dormir(4)
    t, i0 = m("tournoi_champion"); tch = ecart(nom + " tournoi_champion", t, i0, joue(CHAMPION))
    dormir_jusqua(t + 5000); verifier_vie(nom + " dans le Nether"); dormir_jusqua(t + 10000)
    dit("MESURE %s etat avant le retour : %s ; tournoi_champion parti depuis %s ms" % (nom, etat(), "?" if tch is None else "%d" % (now() - tch)))
    VIE["surveille"] = False
    tc, iR = envoyer({"cmd": "execute in minecraft:overworld run tp @a %s" % RETOUR, "puis": "fin", "ms": attente_ms})
    ic = next((x for x in range(iR, len(ev)) if ev[x][1] == "E" and ev[x][2].startswith("commande «")), None)
    if ic is None: dit("MESURE %s : ligne « commande » du retour PAS VUE dans le journal (heure de la commande = heure de l'ordre)" % nom)
    else: tc = ev[ic][0]
    k = attendre(lambda e: e[1] == "E" and e[2].startswith("envoi fin "), 15, iR, nom + " envoi de « fin » par la telecommande")
    if k is None: dit("MESURE %s : « fin » PAS ENVOYE par la telecommande en 15 s : CAS NON VALABLE ; etat %s" % (nom, etat())); tf = None
    else: tf = ev[k][0]; dit("MESURE %s « fin » envoye par le serveur %d ms apres la commande de retour (demande : %d) : %s" % (nom, tf - tc, attente_ms, ev[k][2]))
    i = attendre(monde_est("minecraft:overworld"), 45, iR, nom + " retour dans le monde normal")
    if i is None: dit("MESURE %s : PAS ARRIVE dans le monde normal en 45 s ; etat %s" % (nom, etat())); return
    ta = ev[i][0]
    if tf is None: dit("MESURE %s arrivee : premiere ligne d'etat du monde normal %d ms apres la commande : %s" % (nom, ta - tc, ev[i][2])); ref = ta; quoi_ref = "l'arrivee"
    else:
        dit("MESURE %s arrivee : premiere ligne d'etat du monde normal %d ms apres la commande ; « fin » %d ms %s cette ligne : %s" % (nom, ta - tc, abs(tf - ta), "apres" if tf >= ta else "AVANT", ev[i][2]))
        ref = max(tf, ta); quoi_ref = "« fin »" if tf >= ta else "l'arrivee"
    j = attendre(joue(FIN), 30, iR, nom + " musique de fin de soiree")
    if j is None: dit("MESURE %s musique de fin de soiree : PAS VUE en 30 s ; etat %s" % (nom, etat())); d = None
    else:
        d = ev[j][0] - ref
        dit("MESURE %s musique de fin de soiree : %s ms apres « fin », %d ms apres l'arrivee, %d ms apres la commande de retour ; soit %d ms apres le plus tard des deux (%s) ; attendu environ 2 s" % (nom, "?" if tf is None else "%d" % (ev[j][0] - tf), ev[j][0] - ta, ev[j][0] - tc, d, quoi_ref))
    dormir_jusqua(ref + 30000)
    P = pistes_depuis(iR); nch = len([e for e in P if e[2] == "joue music " + CHAMPION])
    dit("MESURE %s 30 s d'ecoute apres %s : lignes « joue music tournoi_champion » depuis la commande de retour (attendu 0) : %d ; pistes parties : %s ; etat %s" % (nom, quoi_ref, nch, [(e[0] - tc, e[2][11:]) for e in P], etat()))
    dit("MESURE %s lignes « [Atheria sons] » du client depuis la commande de retour : %s" % (nom, [(e[0] - tc, e[2]) for e in ev[iR:] if e[1] == "A"]))
    dit("MESURE %s lignes d'etat depuis la commande de retour : %s" % (nom, [(e[0] - tc, e[2][5:]) for e in ev[iR:] if est_etat(e)]))
    ok = tf is not None and d is not None and nch == 0
    dit("RESULTAT %s : %s (fin de soiree %s ; tournoi_champion relance %d fois ; delai %s)" % (nom, "REUSSI" if ok else "ECHEC", "jouee" if d is not None else "PAS jouee", nch, "?" if d is None else ("%d ms, dans 1,4 a 2,7 s" % d if 1400 <= d <= 2700 else "%d ms, HORS de 1,4 a 2,7 s : a regarder" % d)))
    hors_ile(nom, iA); apres_retour(nom + " apres le retour")

def md5_du_jeu():
    import hashlib
    for n in (os.path.join("kubejs", "client_scripts", "atheria_sons.js"), os.path.join("kubejs", "assets", "atheria", "sounds.json"), os.path.join("kubejs", "server_scripts", "zz_essai_sons_2512_serveur.js")):
        try: dit("MESURE fichier du jeu pendant la passe : %s md5 %s" % (n, hashlib.md5(open(os.path.join(MC, n), "rb").read()).hexdigest()))
        except OSError as x: dit("MESURE fichier du jeu pendant la passe : %s ILLISIBLE (%s)" % (n, x))

def depart_G3(titre="passe G bis (G3 refait a la milliseconde)"):
    dit("=== %s : attente du jeu ; lecture dans logs\\latest.log" % titre)
    i = attendre(lambda e: est_etat(e) and "monde=" in e[2], 1500, 0, "entree dans le monde")
    if i is None: return False
    dit("MESURE depart : premiere ligne d'etat dans le monde a %d : %s" % (ev[i][0], ev[i][2]))
    calme(240, "fin du chargement et des ecrans d'arrivee", i); dormir(4)
    dit("MESURE depart : etat %s" % etat())
    v = vie("au depart"); VIE["depart"] = v
    if v is None or v < 19.5: soigner("au depart"); dormir(2); v = vie("apres le soin")
    VIE["lu"] = len(ev); VIE["arme"] = True; VIE["min"] = v
    if v is None or v < 15: VIE["danger"] = True; dit("ALERTE : joueur a %s de vie, non soigne : aucun voyage dans le Nether" % v)
    return True

def bilan_G(ligne_monde=True):
    A = [e for e in ev if e[1] == "A" and "changement de monde" in e[2]]
    if ligne_monde:
        dit("BILAN lignes « [Atheria sons] changement de monde » : %d" % len(A))
        for e in A: dit("   lue a %d : %s" % (e[0], e[2]))
    B = [e for e in ev if e[1] == "E" and e[2].startswith("blessure")]
    dit("BILAN blessures du joueur notees par le serveur : %d %s ; vie au depart %s ; vie la plus basse lue par le serveur apres le soin du depart : %s ; alerte : %s ; fausses alertes du script client : %d" % (len(B), [e[2] for e in B[:6]], VIE["depart"], VIE["min"], "OUI" if VIE["danger"] else "non", VIE["fausses"]))
    V = [e for e in ev if e[1] == "G" and e[2].startswith("vie ")]
    dit("BILAN lignes de vie du script client : %d %s" % (len(V), [(e[0], e[2]) for e in V[:12]]))
    U = [e for e in ev if e[1] == "L"]
    dit("BILAN lignes « Unable to play » du latest.log depuis le lancement : %d %s" % (len(U), [e[2] for e in U]))
    X = [e for e in ev if e[1] == "A"]
    dit("BILAN lignes « [Atheria sons] » du client pendant la passe : %d" % len(X))
    for e in X: dit("   %s" % e[2])

def bilan():
    err = [e for e in ev if "ne joue pas" in e[2] or "musique.evt.siege_" in e[2] or "refuse music atheria_accueil:chargement_musique" in e[2]]
    dit("BILAN lignes interdites (ne joue pas / musique.evt.siege_ / refus de la musique de chargement) : %d %s" % (len(err), [e[2] for e in err]))

def fin_du_jeu():
    open(RELAIS, "w", encoding="utf-8", newline="\n").write(json.dumps({"n": int(now() / 1000), "a": [["log", "fin de l essai du son"], ["fin"]]}))
    dit("ordre de fin ecrit pour le relais")

RETOUR = "2459.5 69 -2897.5"
if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "auto"
    if mode == "auto":
        ta = phase_A("siege_vagues")
        if ta is None: dit("A : l'action n'est pas partie ; la suite continue quand meme") ; dormir(5)
        phase_B(ta); phase_C(); phase_D(); phase_Dbis()
        if phase_E_ouvrir():
            ok = phase_E_suite()
            if ok:
                phase_Ebis()
                cloches("au hameau, la ou est le joueur")
                cmd("spreadplayers 2471 -2760 0 8 false @a"); dormir(3)
                cloches("apres spreadplayers 2471 -2760")
            bilan()
            if ok: fin_du_jeu()
            else: dit("E : la video ne s'est pas fermee : suite a la main (jeu laisse ouvert)")
        else:
            bilan(); dit("E : VIDEO NON OUVERTE en 40 s : suite a la main (jeu laisse ouvert)")
    elif mode == "suiteEbis":
        T0 = now() - 5000; pompe(); phase_Ebis(); bilan()
    elif mode == "autoG":
        if depart_G():
            for nom, f in (("G1", phase_G1), ("G2", phase_G2), ("G3", phase_G3), ("G4", phase_G4)):
                try: f()
                except Danger:
                    VIE["surveille"] = False
                    dit("%s INTERROMPU : le joueur a ete blesse dans le Nether ; retour dans le monde normal et soin ; plus aucun voyage" % nom)
                    cmd("execute in minecraft:overworld run tp @a %s" % RETOUR); dormir(3); soigner("apres l'alerte"); dormir(1); vie("apres l'alerte")
            # avant G5 (on quitte le monde : il est enregistre) : joueur dans le monde normal, soigne
            VIE["surveille"] = False
            v = vie("avant G5")
            if "nether" in VIE["monde"] or "the_nether" in etat(): voyage("overworld", "retour avant G5"); v = vie("avant G5, apres le retour")
            if v is not None and v < 19.5: soigner("avant G5"); vie("avant G5 apres le soin")
            r = phase_G5()
            if r != "pas revenu":
                v = vie("a la fin")
                if v is not None and v < 19.5: soigner("a la fin"); vie("a la fin apres le soin")
                bilan(); bilan_G(); fin_du_jeu()
            else: bilan(); bilan_G()
        else: dit("le jeu n'est pas entre dans le monde : rien fait")
    elif mode == "autoG3":
        mode_rapide()
        if depart_G3():
            for nom, f in (("G3 bis 1", lambda: phase_G3x("G3 bis 1", 1000)), ("G3 bis 2", lambda: phase_G3x("G3 bis 2", 1000)), ("G3 ter (variante du fil du PC)", lambda: phase_G3x("G3 ter", 250))):
                try: f()
                except Danger:
                    VIE["surveille"] = False
                    dit("%s INTERROMPU : le joueur a ete blesse dans le Nether ; retour dans le monde normal et soin ; plus aucun voyage" % nom)
                    cmd("execute in minecraft:overworld run tp @a %s" % RETOUR); dormir(3); soigner("apres l'alerte"); dormir(1); vie("apres l'alerte")
            VIE["surveille"] = False
            v = vie("a la fin")
            if "nether" in VIE["monde"]: voyage("overworld", "retour a la fin"); v = vie("a la fin, apres le retour")
            if v is not None and v < 19.5: soigner("a la fin"); vie("a la fin apres le soin")
            bilan(); bilan_G(); fin_du_jeu()
        else: dit("le jeu n'est pas entre dans le monde : rien fait")
    elif mode == "autoG3f":
        mode_rapide()
        if depart_G3("reprise de G3 avec le fichier final (atheria_sons.js 17647eca)"):
            md5_du_jeu()
            for nom, ms in (("G3a", 0), ("G3b", 1000), ("G3c", 250), ("G3a bis", 0)):
                try: phase_G3f(nom, ms)
                except Danger:
                    VIE["surveille"] = False
                    dit("%s INTERROMPU : le joueur a ete blesse dans le Nether ; retour dans le monde normal et soin ; plus aucun voyage" % nom)
                    cmd("execute in minecraft:overworld run tp @a %s" % RETOUR); dormir(3); soigner("apres l'alerte"); dormir(1); vie("apres l'alerte")
            VIE["surveille"] = False
            v = vie("a la fin")
            if "nether" in VIE["monde"]: voyage("overworld", "retour a la fin"); v = vie("a la fin, apres le retour")
            if v is not None and v < 19.5: soigner("a la fin"); vie("a la fin apres le soin")
            bilan(); bilan_G(False); fin_du_jeu()
        else: dit("le jeu n'est pas entre dans le monde : rien fait")
    elif mode == "autoF":
        ta = phase_A("siege_debut")
        dormir(15); t, i0 = m("siege_victoire"); attendre_rien(40, i0, "A' apres la victoire")
        phase_F(); bilan(); fin_du_jeu()
    else:
        T0 = now() - float(os.environ.get("SONS_RECUL_S", "5")) * 1000   # modes a la main : on ne relit que la fin des journaux
        pompe()
        if mode == "envoi": envoyer(json.loads(sys.argv[2])); dormir(float(sys.argv[3]) if len(sys.argv) > 3 else 3)
        elif mode == "suiteE": phase_E_suite(); bilan()
        elif mode == "ecoute": dormir(float(sys.argv[2]))
        elif mode == "fin": fin_du_jeu()
    dit("FIN DU PILOTE DU SON (%s)" % mode)
