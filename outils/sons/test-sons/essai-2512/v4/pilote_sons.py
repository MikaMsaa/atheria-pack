# Pilote de l'essai du son du 25/12 : envoie les ordres par kubejs\essai_sons_cmd.json et suit les lignes
# [SONDE] (logs\kubejs\client.log) et [ESSAI SONS] (logs\kubejs\server.log). Ne touche a rien d'autre.
# Usage : python pilote_sons.py auto | autoF | envoi '<json>' | suiteE | fin
import sys, os, re, json, time
MC = r"C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\instances\Atheria-test-beta\minecraft"
ICI = os.path.dirname(os.path.abspath(__file__))
CMD = os.path.join(MC, "kubejs", "essai_sons_cmd.json")
RELAIS = os.path.join(ICI, "ordres-direct-sons.json")
SRC = {"S": os.path.join(MC, "logs", "kubejs", "client.log"), "E": os.path.join(MC, "logs", "kubejs", "server.log")}
RE = {"S": re.compile(r"\[SONDE\] (\d+) (.*)"), "E": re.compile(r"\[ESSAI SONS\] (\d+) (.*)")}
T0 = time.time() * 1000
pos = {"S": 0, "E": 0}; reste = {"S": b"", "E": b""}
ev = []          # (ms, source, texte)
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
            m = RE[k].search(l.decode("utf-8", "replace").rstrip())
            if not m or int(m.group(1)) < lim: continue
            ev.append((int(m.group(1)), k, m.group(2)))
            dit("   %s %d %s" % ("[SONDE]" if k == "S" else "[ESSAI SONS]", int(m.group(1)), m.group(2)))

def attendre(pred, delai, i0=0, quoi=""):
    fin = now() + delai * 1000
    while True:
        pompe()
        for i in range(i0, len(ev)):
            if pred(ev[i]): return i
        if now() > fin:
            dit("DELAI DEPASSE (%s s) : %s" % (delai, quoi)); return None
        time.sleep(0.05)

def dormir_jusqua(ms):
    while now() < ms: pompe(); time.sleep(0.05)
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
