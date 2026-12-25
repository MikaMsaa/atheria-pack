# Essai a blanc du pilote de la passe G : faux jeu, horloge virtuelle (aucun vrai jeu, aucun fichier du projet touche).
import os, sys, json, time, re, shutil
PIL = r"C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\sons\test-sons\essai-2512\pilote_sons.py"
FAUX = os.path.join(os.path.dirname(os.path.abspath(__file__)), "faux-mc")
shutil.rmtree(FAUX, ignore_errors=True)
os.makedirs(os.path.join(FAUX, "kubejs"), exist_ok=True); os.makedirs(os.path.join(FAUX, "logs", "kubejs"), exist_ok=True)
src = open(PIL, encoding="utf-8").read().split('if __name__ == "__main__":')
ns = {"__name__": "pilote", "__file__": os.path.join(FAUX, "pilote_sons.py")}
exec(compile(src[0].replace('MC = r"C:\\Users\\El-Afdal\\Desktop\\Atheria Zombie Edition\\instances\\Atheria-test-beta\\minecraft"', 'MC = r"%s"' % FAUX), "pilote", "exec"), ns)
assert ns["MC"] == FAUX, ns["MC"]
open(ns["CMD"], "w").write('{"id":0}'); open(ns["G5"], "w").write('{"id":0}')
for f in ns["SRC"].values(): open(f, "w").close()
H = {"t": time.time() * 1000}          # horloge virtuelle
J = {"monde": "minecraft:overworld", "humeur": "", "piste": False, "fin": False, "cmd": "0", "g5": "0", "file": [], "dans": True, "v": 1.1193047, "vc": None, "mal": 0}
def vie_client(forcer=None):
    v = J["v"] if forcer is None else forcer
    if J["vc"] is None or abs(v - J["vc"]) >= 0.05:
        ecr("S", "[ESSAI G] %d vie %s -> %.2f | %s | 0.5 128.0 0.5" % (H["t"], "?" if J["vc"] is None else "%.2f" % J["vc"], v, J["monde"])); J["vc"] = v
SCEN = sys.argv[1] if len(sys.argv) > 1 else "bon"
RAP = SCEN.startswith("g3")
LATEST = ns["SRC"]["L"]
def ecr(k, txt):
    if RAP:
        ms = int(H["t"]); 
        with open(LATEST, "a", encoding="utf-8", newline="\n") as h: h.write("[%s.%03d] [%s] [KubeJS %s/]: %s\n" % (time.strftime("%d%b%Y %H:%M:%S", time.localtime(ms / 1000)), ms % 1000, "Render thread/INFO" if k == "S" else "Server thread/INFO", "Client" if k == "S" else "Server", txt))
        return
    with open(ns["SRC"][k], "a", encoding="utf-8", newline="\n") as h: h.write("[%s] [INFO] %s\n" % (time.strftime("%H:%M:%S", time.localtime(H["t"] / 1000)), txt))
def plus(dt, fn): J["file"].append((H["t"] + dt, fn))
def etat_txt():
    a = ("piste:" + J["humeur"]) if J["piste"] else "rien"
    return "etat %s | ecran=%s | monde=%s%s" % (a, J.get("ecran", ""), J["monde"], " (hors île)" if J["monde"] != "minecraft:overworld" and SCEN != "sans-hors-ile" else "")
def sonde(txt): ecr("S", "[SONDE] %d %s" % (H["t"], txt))
def jouer(h):
    def f():
        J["humeur"] = h; J["piste"] = True; sonde("joue music atheria:musique.evt." + h); sonde(etat_txt())
    return f
def pas():
    # ordres du serveur
    try: o = json.load(open(ns["CMD"], encoding="utf-8"))
    except Exception: o = None
    if RAP and H["t"] - J.get("lu", 0) < 250: o = None
    elif RAP: J["lu"] = H["t"]
    if o and str(o["id"]) != J["cmd"] and J["dans"]:
        J["cmd"] = str(o["id"]); i = "%s" % o["id"]
        if "m" in o:
            m = o["m"]; ecr("E", "[ESSAI SONS] %d envoi %s (id %s)" % (H["t"], m, i))
            if m == "fin":
                ecr("S", "[Atheria sons] musique du moment : fin_soiree")
                if J["piste"]: J["fin"] = True
                elif SCEN == "g3-champion": J["fin"] = True
                else:
                    J["annule"] = True; plus(2000 if SCEN != "lent" else 12000, jouer("fin_soiree"))
            elif m == "stop": J["fin"] = True
            else:
                if m == "tournoi_champion": plus(20, lambda: sonde("joue ambient atheria:signal.tournoi_cor"))
                plus(60, jouer(m))
        if "cmd" in o:
            c = o["cmd"]; ecr("E", "[ESSAI SONS] %d commande « %s » = undefined (id %s)" % (H["t"], c, i))
            mm = re.match(r"execute in (\S+) run tp", c)
            if mm:
                dest = mm.group(1)
                def arrive():
                    h = "fin_soiree" if J["fin"] else J["humeur"]; avait = J["piste"]
                    J["piste"] = False; J["ecran"] = "ReceivingLevelScreen"; sonde(etat_txt()); J["monde"] = dest; sonde(etat_txt())
                    if SCEN == "fausse-alerte" and dest != "minecraft:overworld": vie_client(1.0)
                    if avait: ecr("S", "[Atheria sons] changement de monde : %s repart dans 2 s" % h)
                    J["ecran"] = ""; J["fin"] = False
                    plus(100, lambda: sonde(etat_txt()))
                    J["annule"] = False
                    if avait: plus(1500 if RAP else (2050 if SCEN != "lent" else 13000), lambda: None if J.get("annule") else jouer(h)())
                plus(900, arrive)
            if "puis" in o:
                pm = o["puis"]; pms = o.get("ms", 0)
                def envoi_puis(t0=H["t"], pm=pm, pms=pms, i=i):
                    ecr("E", "[ESSAI SONS] %d envoi %s (id %s) %d ms après la commande (demandé : %s)" % (H["t"], pm, i, H["t"] - t0, pms))
                    if SCEN == "g3f-sans-fin": return
                    ecr("S", "[Atheria sons] musique du moment : fin_soiree")
                    if SCEN == "g3f-champion": return            # le faux jeu ignore « fin » : le champion repart apres l'arrivee
                    if J["piste"]: J["fin"] = True
                    else: J["annule"] = True; plus(2000, jouer("fin_soiree"))
                if SCEN == "g3f-pas-envoye": pass
                elif pms <= 0: envoi_puis()
                else: plus(pms, envoi_puis)
        if "s" in o:
            ecr("E", "[ESSAI SONS] %d signal %s (id %s)" % (H["t"], o["s"], i)); n = o["s"]
            if not (SCEN == "signal-manque" and n == "podium_chm_2"): plus(35, lambda: sonde("joue ambient atheria:signal." + n))
        if "etat" in o: ecr("E", "[ESSAI SONS] %d etat MikaMsaa vie %s faim 20 monde %s pos 0.5 128.0 0.5 (id %s)" % (H["t"], J["v"], J["monde"], i))
        if "soin" in o:
            av = J["v"]
            if SCEN != "soin-rate": J["v"] = 20.0
            ecr("E", "[ESSAI SONS] %d soin de MikaMsaa : vie %s -> %s (id %s)" % (H["t"], av, J["v"], i))
    try: g = json.load(open(ns["G5"], encoding="utf-8"))
    except Exception: g = None
    if g and str(g["id"]) != J["g5"]:
        J["g5"] = str(g["id"])
        if g["a"] == "quitter":
            def sorti(): J["dans"] = False; J["piste"] = False; J["vc"] = None; ecr("S", "[ESSAI G] %d hors du monde | ecran TitleScreen" % H["t"])
            ecr("S", "[ESSAI G] %d quitter : sortie du monde vers l'écran titre" % H["t"]); plus(3000, sorti)
        elif g["a"] == "revenir" and SCEN != "pas-revenu":
            def rentre():
                J["dans"] = True; J["ecran"] = "ReceivingLevelScreen"; J["humeur"] = ""; ecr("S", "[ESSAI G] %d dans le monde minecraft:overworld | ecran ReceivingLevelScreen" % H["t"])
                sonde("etat chargement | ecran=ReceivingLevelScreen | monde=minecraft:overworld"); J["ecran"] = ""
                plus(14000, lambda: sonde(etat_txt()))
                if SCEN == "duel-revient": plus(20000, jouer("tournoi_duel"))
            plus(70000, rentre)
        elif g["a"] == "fin": ecr("S", "[ESSAI G] %d fin demandée par le pilote du son" % H["t"])
    # blessure simulee : 1 PV par seconde dans le Nether (scenario « blesse »)
    if SCEN == "blesse" and J["monde"] != "minecraft:overworld" and J["dans"] and H["t"] - J["mal"] >= 1000 and J["v"] > 1.2:
        J["mal"] = H["t"]; J["v"] -= 1.0; ecr("E", "[ESSAI SONS] %d blessure de MikaMsaa : hors_ile ; vie %s ; monde %s ; pos 0 128 0" % (H["t"], J["v"], J["monde"]))
    if J["dans"]: vie_client()
    J["file"].sort(key=lambda x: x[0])
    while J["file"] and J["file"][0][0] <= H["t"]:
        t, fn = J["file"].pop(0); sauve = H["t"]; H["t"] = t; fn(); H["t"] = sauve
vraie_pompe = ns["pompe"]
def pompe(depuis=None): pas(); vraie_pompe(depuis)
def dormir_virtuel(s): H["t"] += s * 1000
ns["pompe"] = pompe; ns["now"] = lambda: H["t"]; ns["time"] = type("T", (), {"sleep": staticmethod(dormir_virtuel), "time": staticmethod(lambda: H["t"] / 1000), "strftime": staticmethod(lambda f, *a: time.strftime(f, time.localtime(H["t"] / 1000)))})
ns["T0"] = H["t"]
plus(2000, lambda: sonde("etat chargement | ecran=ReceivingLevelScreen | monde=minecraft:overworld"))
plus(9000, lambda: sonde("etat rien | ecran= | monde=minecraft:overworld"))
t_reel = time.time()
code = src[1]
ns["sys"].argv = ["pilote_sons.py", "autoG3f" if SCEN.startswith("g3f") else ("autoG3" if RAP else "autoG")]
if RAP: J["v"] = 20.0
exec(compile("if True:\n" + code, "main", "exec"), ns)
print("--- simulation finie en %.1f s reelles, %.0f s virtuelles" % (time.time() - t_reel, (H["t"] - ns["T0"]) / 1000))
print("relais :", open(os.path.join(FAUX, "ordres-direct-sons.json")).read() if os.path.exists(os.path.join(FAUX, "ordres-direct-sons.json")) else "(aucun)")
