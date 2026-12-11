import io, sys, html
out = sys.argv[1]
V = [
 ("Arrivée d'un joueur neuf", [
  ("v01_intro", "L'arrivée, la vidéo d'intro et le réveil", "Après toutes les corrections. La vidéo dure 84 s, puis le zoom et le réveil dans la case. Défaut restant : environ 10 s où l'on voit déjà la case et le HUD avant que la vidéo démarre (premières secondes de l'extrait)."),
  ("v02_bakoutoubo", "Bakoutoubo, les 4 sujets", "La caméra ne rentre plus dans le mur (Récit 1.1.1). Les 4 branches se déroulent et le dialogue se ferme proprement."),
  ("v03_chien", "Suivre le chien jusqu'à la porte de Longoni", "Le chien guide bien sur toute la route. Il s'arrête 21 à 26 blocs avant Rayek et s'assoit : le joueur doit finir seul."),
  ("v04_rayek", "Le contrôle de Rayek", "Fiche de quarantaine et carte de survivant remises."),
  ("v05_carte", "La photo de la carte de survivant", ""),
 ]),
 ("Mort", [
  ("v06_mort", "Mourir puis « Revenir »", "Le bouton marche, la touche Entrée aussi. Le corps reste sur place avec les objets."),
  ("v07_retour_mort", "Revenir dans le jeu en étant déjà mort", "Testé à la demande du coordinateur : l'écran s'ouvre au retour et « Revenir » remet le joueur au hameau avec 20 de vie."),
 ]),
 ("Péage des Coupeurs", [
  ("v08_peage_refus", "Refuser de payer", "Les Coupeurs attaquent. À regarder : plusieurs habitants glissent sans animation de marche."),
  ("v09_peage_payer", "Payer 12 bons", "Le laissez-passer est donné."),
 ]),
 ("Nuit, horde, tempête", [
  ("v10_horde", "Nuit de horde", "La nuit est presque noire à l'écran. À toi de dire si c'est voulu."),
  ("v11_tempete", "Tempête", ""),
  ("v12_lune", "Lune de sang", "La cinématique se lance et se termine."),
 ]),
 ("Survie", [
  ("v13_soins", "Boire, manger, se soigner", ""),
  ("v14_air", "Air toxique, masque et filtre", ""),
  ("v15_tir", "Pistolet, rechargement, bruit qui attire", ""),
  ("v16_dormir", "Dormir refusé un soir de horde", "Le message est maintenant au tutoiement."),
  ("v17_eniy", "Acheter et vendre chez Eniy", ""),
 ]),
 ("Véhicule", [
  ("v22_route", "Rouler sur la grande route de Longoni", "Fourgon blanc complété avec un moteur et une roue. 40 blocs parcourus en 15 s. Regarde la vue du conducteur : un mur blanc."),
  ("v21_conduite", "Monter dans une berline complétée et démarrer", "Tourné à la station de Longoni. On voit le message de carburant, le compteur, l'aide des touches, le texte « Health » en anglais et la vue intérieure très sombre. Les Coupeurs de la station attaquent le joueur pendant l'essai."),
 ]),
 ("Habitants après correction", [
  ("v18_hab_longoni", "Porte de Longoni le matin", "Plus aucun habitant superposé dans la file d'eau (6 paires avant), et ils font des gestes au lieu de rester figés."),
  ("v19_hab_peage", "Le péage en journée", ""),
  ("v20_hab_coconi", "Coconi en journée", "Daoud se téléporte encore de 21 blocs : non corrigé."),
 ]),
]
T = [
 ("OK", "Vidéo d'intro, zoom, réveil", "84 s + 6 s, sans coupure"),
 ("OK", "Chien guide jusqu'à Longoni", "s'arrête un peu avant Rayek"),
 ("OK", "Dialogues de Bakoutoubo, Rayek, Kayssi, Eniy, Hajar", "caméra corrigée, ouverture en 17 à 70 ms"),
 ("OK", "81 quêtes d'histoire et les quêtes annexes", "objets donnés par le robot quand il fallait les fabriquer"),
 ("OK", "Titres de « La sirène »", "n'étaient jamais donnés, corrigé (PR 65)"),
 ("OK", "147 objets de quête", "tous ont une source ; ceux posés à la main sont bien sur la carte"),
 ("OK", "33 PNJ de quête", "présents et à leur place"),
 ("OK", "Écran de mort, Revenir, corps au sol", "y compris en revenant déjà mort"),
 ("OK", "Péage : refuser, payer", ""),
 ("OK", "Tempête, lune de sang, horde, zoom", ""),
 ("OK", "Soif, faim, bandage, air toxique, masque", ""),
 ("OK", "Pistolet, rechargement, bruit", ""),
 ("OK", "Boutique d'Eniy, carte, carnet, livre de quêtes, inventaire", ""),
 ("OK", "Faux « Impossible pendant un combat »", "corrigé (Récit 1.1.2, HUD 1.1.7)"),
 ("OK", "Lenteur de Longoni", "31 127 conteneurs et 77 véhicules garés calmés (correctifs 1.0.1 et 1.0.2)"),
 ("OK", "Habitants superposés, files figées", "corrigé (PR 68)"),
 ("OK", "Connexion au vrai serveur", "24 s, 136 i/s sur place"),
 ("KO", "Plantage en regardant un bloc qui contient un liquide", "Jade 15.10.6 (mis à jour le 2/12) contre le mod de soif : le jeu se ferme. Reproduit deux fois. Correctif prouvé et prêt (retour à Jade 15.10.5), en attente de publication"),
 ("KO", "Marge de mémoire sur ton PC", "260 à 860 Mo libres en jeu, creux à 163 Mo à l'entrée du monde"),
 ("KO", "Arrivée à froid dans une ville", "24 à 27 i/s les premières secondes, images de 0,3 à 0,8 s, gels de 1,5 à 3 s après une longue téléportation"),
 ("KO", "Avant la vidéo d'intro (solo)", "environ 10 s de case et de HUD à 4 i/s"),
 ("KO", "PNJ qui se téléportent ou glissent", "Daoud à Coconi, sentinelles vers les miradors, 38 glissades au péage, habitants qui traversent Rayek et Chef Moula"),
 ("KO", "Les 6 enfants du poste des veilleurs", "boîte blanche d'Easy NPC avec texte coupé au lieu de nos dialogues"),
 ("KO", "Fautes dans les dialogues", "une dizaine relevées, pas encore corrigées"),
 ("KO", "Messages radio « objet perdu » après la mort", "à revoir"),
 ("?", "Nuits presque noires", "choix ou défaut ? à toi de dire"),
 ("?", "Mort en 8 s contre un infecté et un zombie sans armure", "difficulté voulue ?"),
 ("OK", "Recettes des objets de quête", "144 objets sur 147 ont une recette en jeu ou une source ; bûche de chêne et morue se trouvent dans le monde, le stimpack vient d'une récompense"),
 ("OK", "Véhicule : monter, messages, démarrage", "berline complétée avec un moteur et deux roues : on monte, le message « pas de carburant » s'affiche, le moteur démarre, la quête « Rouler 800 blocs » compte"),
 ("?", "Aucun véhicule prêt à rouler", "environ 125 véhicules relevés (Mamoudzou 58, Coconi 4, Longoni et sa station 66) : aucun n'a de moteur ni de carburant, deux sur trois ont moins de 3 roues. Il faut fabriquer la clé, l'établi de moteurs et le moteur avant de rouler. Voulu ?"),
 ("KO", "Écran au volant", "en vue intérieure le conducteur du fourgon ne voit qu'un mur blanc (la carrosserie) et celui de la berline un toit noir sur la moitié de l'écran ; « Health: 160/160 » en anglais en haut à droite ; le compteur affiche 7 km/h quand le véhicule fait 7 blocs par seconde, soit 25 km/h ; « Fourgon blanche » au lieu de « Fourgon blanc »"),
 ("OK", "Rouler sur la route", "fourgon complété sur la grande route de Longoni : 40 blocs à 7 blocs par seconde en première, 43 à 51 i/s en filmant, puis arrêt contre un obstacle. Le robot agit sur les commandes du véhicule, pas sur le clavier : les touches Z S Q D restent à essayer à la main"),
 ("NT", "Métiers et ateliers", "fabrication aux établis non jouée à la main"),
 ("NT", "Zones fermées, soirées live", ""),
 ("NT", "Équipes à plusieurs joueurs", "un seul compte"),
 ("NT", "Longoni sur le vrai serveur", "ton personnage était mort au hameau, je n'ai rien touché"),
]
M = [
 ("Hameau", "53 à 92 i/s", ""),
 ("Longoni, déjà chargée", "51 à 57 i/s", "24 à 31 avant les correctifs"),
 ("Mamoudzou", "48 à 76 i/s", ""),
 ("Coconi", "43 à 60 i/s", ""),
 ("Serveur à Longoni", "12,6 ms par tick", "19 à 31 ms avant"),
 ("Jusqu'au menu", "125 à 180 s", ""),
 ("Entrée dans le monde (solo)", "165 à 223 s", ""),
 ("Connexion au serveur", "24 s", ""),
]
lab = {"OK": "OK", "KO": "À corriger", "?": "À trancher", "NT": "Non testé"}
h = []
h.append("""<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Test avant la bêta</title>
<style>
:root{--bg:#f4f1ea;--fg:#22201c;--mut:#6b655b;--card:#fffdf8;--line:#d9d2c3;--ok:#2f7d4f;--ko:#b3402e;--q:#a8741a;--nt:#5c6470}
@media (prefers-color-scheme:dark){:root{--bg:#171613;--fg:#ece7dc;--mut:#a39c8e;--card:#211f1b;--line:#3a362f;--ok:#6fc48f;--ko:#ee8371;--q:#e2b25a;--nt:#a3acb9}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1000px;margin:0 auto;padding:24px 16px 64px}h1{font-size:28px;margin:0 0 4px;text-wrap:balance}h2{font-size:20px;margin:36px 0 12px;padding-top:12px;border-top:1px solid var(--line)}h3{font-size:16px;margin:0 0 4px}
p{margin:0 0 10px}.mut{color:var(--mut);font-size:14px}.box{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px;margin:14px 0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}.clip{background:var(--card);border:1px solid var(--line);border-radius:10px;overflow:hidden}.clip video{width:100%;aspect-ratio:16/9;display:block;background:#000}.clip div{padding:10px 12px}
.tw{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:14.5px}td,th{text-align:left;padding:7px 8px;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--mut);font-weight:600}
.b{display:inline-block;font-size:12.5px;font-weight:700;white-space:nowrap}.OK{color:var(--ok)}.KO{color:var(--ko)}.Q{color:var(--q)}.NT{color:var(--nt)}td.n{font-variant-numeric:tabular-nums;white-space:nowrap}
</style></head><body><main>
<h1>Test complet avant la bêta</h1><p class="mut">4 décembre 2026, version 1.1.32, ton instance principale, 5120 Mo. Les vidéos sont tournées après correction, sans son.</p>
<div class="box"><h3>Où on en est</h3><p>Le parcours d'un joueur neuf passe du lancement jusqu'à la carte de survivant sans blocage ni gel de 30 s. Six défauts ont été corrigés et publiés pendant le test. Il reste huit points à corriger, trois choix à trancher par toi, et quatre choses que je n'ai pas pu tester. Mis à jour après les essais de recettes et de véhicule.</p></div>
""")
h.append("<h2>Tableau de contrôle</h2><div class='tw'><table><tr><th>État</th><th>Sujet</th><th>Détail</th></tr>")
for e, s, d in T:
    c = {"?": "Q"}.get(e, e)
    h.append("<tr><td><span class='b %s'>%s</span></td><td>%s</td><td>%s</td></tr>" % (c, lab[e], html.escape(s), html.escape(d)))
h.append("</table></div>")
h.append("<h2>Mesures</h2><p class='mut'>Sans enregistrement en cours, car filmer divise les images par seconde par deux.</p><div class='tw'><table><tr><th>Lieu ou étape</th><th>Mesure</th><th>Avant correction</th></tr>")
for a, b, c in M: h.append("<tr><td>%s</td><td class='n'>%s</td><td class='n'>%s</td></tr>" % (html.escape(a), b, c))
h.append("</table></div>")
for titre, clips in V:
    h.append("<h2>%s</h2><div class='grid'>" % html.escape(titre))
    for f, t, d in clips:
        h.append("<div class='clip'><video controls muted playsinline preload='none' poster='%s.jpg' src='%s.mp4'></video><div><h3>%s</h3><p class='mut'>%s</p></div></div>" % (f, f, html.escape(t), html.escape(d)))
    h.append("</div>")
h.append("""<h2>Fausses alertes retirées</h2><p>La tête blanche de Zaida est le skin que tu as choisi. Le délai de 0,94 s à l'ouverture des dialogues venait de mon robot, le vrai délai est de 17 à 70 ms. Le gain du sommeil des véhicules est d'environ 10 %, pas plus.</p>
<h2>Resté sur ton PC</h2><p>Le monde de test <code>saves\\beta-test</code> (8,5 Go) et l'instance <code>Atheria-test-beta</code> sont toujours là. Je ne supprime rien sans ton oui. Ton instance principale a retrouvé ses réglages, ses scripts et ses options.</p>
</main></body></html>""")
io.open(out, "w", encoding="utf8").write("\n".join(h))
