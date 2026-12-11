import io, sys, html
out = sys.argv[1]
V = [
 ("Arrivée d'un joueur neuf", [
  ("v01_intro", "L'arrivée d'un joueur neuf, version du 5 décembre", "Essai filmé en solo. D'abord la fin de la carte de chargement : rien du jeu ne passe par-dessus, et la vidéo ne part que quand le jeu est fluide. Coupe, puis la fin de la vidéo : écran noir, les yeux s'ouvrent à la 1re personne, plan vers le chien sans HUD, puis la main au joueur. Plus de zoom d'arrivée à la première connexion."),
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
 ("v23_enfant", "Un Enfant du poste des veilleurs", "Ibou parle maintenant dans notre boîte de dialogue, plus dans la boîte blanche."),
 ]),
]
T = [
 ("OK", "Vidéo d'intro puis réveil", "vidéo 84 s, puis noir, paupières à la 1re personne et plan vers le chien sans HUD ; plus de zoom à la première connexion (essai solo filmé, à revoir sur le serveur après publication)"),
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
 ("OK", "Plantage en regardant un bloc qui contient un liquide", "Jade remis en 15.10.5, publié"),
 ("OK", "Marge de mémoire sur ton PC", "le jeu a vraiment besoin d'environ 7 Go, la mémoire Java n'est pas le levier. Un réglage de Java gagne 150 Mo de mémoire libre sans perte d'images (jeu 6097 → 5979 Mo, minimum libre 195 → 359 Mo). Tu as dit oui le 5/12 : en place sur ton jeu, et dans l'installateur 1.1.36 pour les joueurs (contrôlé sur 6 cas, pas encore en ligne)"),
 ("OK", "Arrivée à froid dans une ville", "à pied, plus aucune image au-dessus de 0,1 s après l'optimisation ; il reste un à-coup de 0,4 à 0,8 s juste après une téléportation, qu'un joueur ne fait pas"),
 ("OK", "Avant la vidéo d'intro", "mesuré sur le serveur avec un compte neuf. Avant : vidéo lancée 14 s après l'arrivée, à 22 à 36 i/s, avec le HUD par-dessus la carte. Après (accueil 1.0.8) : carte de chargement sans rien du jeu, vidéo lancée quand le jeu est fluide, 60 à 78 i/s dès ses premières secondes"),
 ("OK", "PNJ qui se téléportent", "cause principale corrigée le 5/12 : un PNJ coincé rejoignait son poste d'un coup dès qu'aucun joueur n'était à 32 blocs, alors qu'on le voit jusqu'à 60 ; passé à 80 blocs. Sur 9 minutes d'observation (Longoni, Coconi, Majicavo, péage) : 9 sauts vus avant, 4 après"),
 ("KO", "PNJ coincés à 8 endroits", "les 4 sauts restants : un PNJ bloqué 30 à 40 s avance d'une étape d'un coup, comme tu l'as demandé le 30/11 (jamais bloqués). Endroits relevés : porte de Longoni (chicanes), port de Longoni, champs et dispensaire de Coconi, tour du péage. Le serveur note maintenant chaque cas dans son journal pour corriger les trajets un par un"),
 ("OK", "Les 6 enfants du poste des veilleurs", "leurs dialogues s'ouvrent maintenant dans notre boîte de dialogue (vérifié sur Ibou et Sami)"),
 ("OK", "Fautes dans les dialogues", "corrigées dans 10 dialogues ; deux phrases laissées pour toi : « complètement duper » et « c'est un guet »"),
 ("OK", "Messages radio « objet perdu » après la mort", "un seul message pour tous les objets perdus d'un coup"),
 ("OK", "Nuits presque noires", "voulu, tu l'as confirmé"),
 ("OK", "Mort en 8 s contre un infecté et un zombie sans armure", "voulu, tu l'as confirmé le 5/12"),
 ("OK", "Recettes des objets de quête", "144 objets sur 147 ont une recette en jeu ou une source ; bûche de chêne et morue se trouvent dans le monde, le stimpack vient d'une récompense"),
 ("OK", "Véhicule : monter, messages, démarrage", "berline complétée avec un moteur et deux roues : on monte, le message « pas de carburant » s'affiche, le moteur démarre, la quête « Rouler 800 blocs » compte"),
 ("OK", "Aucun véhicule prêt à rouler", "voulu, tu l'as confirmé : il faut fabriquer la clé, l'établi de moteurs et le moteur avant de rouler"),
 ("OK", "Écran au volant", "refait le 05/12 sur le modèle des véhicules officiels du mod : vraie cabine avec planche de bord, compteurs, volant qui tourne, aérateurs, radio, boîte à gants, portes, pavillon, montants et rétroviseur (images plus bas). Vu en jeu : fourgon, berline, pick-up, camion, autobus. Ambulance : vue en jeu le 5/12 au matin (image plus bas)"),
 ("OK", "Rouler sur la route", "fourgon complété sur la grande route de Longoni : 40 blocs à 7 blocs par seconde en première, 43 à 51 i/s en filmant, puis arrêt contre un obstacle. Le robot agit sur les commandes du véhicule, pas sur le clavier : les touches Z S Q D restent à essayer à la main"),
 ("OK", "Images par seconde", "marche vers Longoni : 52 / 68 / 70 i/s avant, 96 / 120 / 125 après ; à-coups les plus bas 24 à 40 avant, 40 à 63 après"),
 ("NT", "Rouler au clavier après ces changements", "le seul fourgon en état est resté coincé contre un obstacle depuis un essai précédent : à refaire avec un véhicule dégagé"),
 ("NT", "Métiers et ateliers", "fabrication aux établis non jouée à la main"),
 ("NT", "Zones fermées, soirées live", ""),
 ("NT", "Équipes à plusieurs joueurs", "un seul compte"),
 ("OK", "Longoni sur le vrai serveur", "mesuré le 5/12 à 9 h 20 avec ton personnage, PC libre : 61 i/s sur place, 68 i/s en marche, à-coups les plus bas 23 à 26, pire image 0,57 s à l'arrivée puis 0,1 s, aucun gel d'une seconde. La nuit, pendant que tu utilisais le PC : 47 à 52 i/s et deux gels de 1 à 1,5 s. Le solo au même endroit fait environ 100 i/s : l'écart reste à expliquer, il ne gêne pas le jeu"),
 ("OK", "Connexion refusée par le serveur", "trouvé dans la console le 5/12 : le mod The Hordes refuse parfois un joueur (« Invalid player data »), la 2e tentative passe. Correctif 1.0.5 écrit, vérifié appliqué en jeu, à publier sur le serveur à ton signal. Le refus est aléatoire, je n'ai pas pu le reproduire"),
 ("OK", "Ta souris pendant mes essais", "le jeu de test ne prend plus la main : 2 240 relevés sur deux essais entiers, jeu jamais actif, curseur jamais enfermé"),
]
M = [
 ("Marche vers Longoni, 1er passage", "96 à 98 i/s", "52"),
 ("Marche vers Longoni, 2e et 3e passages", "119 à 126 i/s", "68 à 70"),
 ("À-coups les plus bas pendant la marche (1 % bas)", "38 à 63 i/s", "24 à 40"),
 ("Hameau de jour", "50 i/s", "41"),
 ("Hameau de nuit", "80 i/s", "65"),
 ("Horde au hameau", "94 i/s", "77"),
 ("Tempête à Longoni", "60 i/s", "43"),
 ("Longoni, habitants (porte, QG, ateliers)", "65 à 107 i/s", "51 à 57"),
 ("Coconi, Majicavo, péage", "64 à 75 i/s", "43 à 60"),
 ("Mémoire prise par le jeu", "6,4 à 6,6 Go", "6,1 à 7,3 Go"),
 ("Jusqu'au menu", "118 à 127 s", "125 à 180 s"),
 ("Entrée dans le monde (solo)", "154 à 166 s", "165 à 223 s"),
 ("Connexion au serveur", "24 s", ""),
]
R = [
 ("A", "1", "OK", "Cliquer pendant un chargement", "40 clics pendant la barre des mods et la carte de chargement, sur 7 lancements (4 sous Modrinth, 3 sous Prism) : la fenêtre se fige le temps du chargement mais Windows ne la marque plus « ne répond pas » et le jeu ne se ferme pas. Le plantage au chargement (1 lancement sur 5, mod Steam 'n' Rails) est bloqué par accueil 1.0.9"),
 ("A", "2", "OK", "Fenêtre rouge, carte dans un quart de l'écran", "la carte de chargement est plein cadre après un changement de taille de fenêtre (essai en 1600 x 900). La courte fenêtre rouge du tout début vient de NeoForge et reste"),
 ("A", "3", "PART", "Jeu instable avec 8 Go", "sous Modrinth, mémoire du jeu bridée à 4608 Mo et 233 Mo de mémoire libre au plus bas : intro, Longoni, Mamoudzou, Coconi sans plantage. 41 à 55 images par seconde, à-coups les plus bas 11 à 26. Deux images à 1,07 s (début de l'intro, fermeture d'un écran d'objet), donc juste au-dessus de la seconde demandée. Pas essayé sur un vrai PC de 8 Go"),
 ("A", "4", "OK", "Images bloquées à 60", "réglages 1.0.20 : la limite est recalculée à chaque lancement, un peu au-dessus de l'écran. Vu sous Modrinth sur un profil resté à 60 : « limite d'images 60 -> 160 » avec ton écran 144 Hz. Un joueur qui a choisi lui-même sa limite la garde"),
 ("B", "5", "OK", "Aucun dégât dans Longoni", "chute de 25 blocs, cactus, buisson, feu : vie 20 avant et après"),
 ("B", "6", "PART", "Aucun monstre dans Longoni", "monstres apparus dans l'enceinte : 0 restant après 3 secondes, et aucun aux abords. Une nuit entière avec lune de sang n'a pas été rejouée"),
 ("C", "7", "PART", "Essential", "notifications coupées dans le pack. La fenêtre « Analytics » est liée au compte du joueur chez Essential, aucun fichier du pack ne peut la retirer. Pas vérifié sur un compte neuf"),
 ("C", "8", "OK", "Écran « Quand tu tombes »", "cet écran vient du mod First Aid (mise à jour 1.3.6 du 4/12), personne ne l'avait ajouté exprès. Accueil 1.0.9 l'empêche de s'ouvrir, à tout moment. Ce qu'il disait est dans l'astuce « Les blessures » au premier dégât"),
 ("C", "9", "OK", "Kit de départ", "au réveil : carnet, livre de quêtes, 2 bandages, 3 pansements, 20 munitions, 4 pains. Ajoutés par la première quête : bouteilles vides, four, charbon de bois, porte"),
 ("C", "10", "OK", "Boussole et repère d'objectif", "boussole en haut de l'écran avec le losange ambre de l'étape et la distance (HUD 1.1.9)"),
 ("C", "11", "OK", "PNJ à qui on peut parler", "bulle « … » au-dessus de chaque PNJ à dialogue, visible à 40 blocs"),
 ("C", "12", "?", "Guider sans texte", "nouveau dans le HUD 1.1.10 : le losange ambre est aussi posé dans le paysage, à l'endroit de l'étape, vu à travers les murs, avec la distance. Le PNJ de l'étape porte une bulle ambre plus grande, vue à 64 blocs. Vu en jeu de jour, de nuit et à travers les murs. À toi de dire si ça te va : tu avais dit le 4/12 qu'un objectif toujours affiché casse l'immersion. Le repère se coupe par une ligne de réglage"),
 ("C", "13", "OK", "Touches du pack chez les anciens joueurs", "sous Modrinth avec les options d'un ancien joueur : 48 touches changées au premier lancement, 288 touches sur 288 identiques au pack ensuite, appliqué une seule fois. Deux touches servent encore à deux actions, ce sont tes choix : X (s'asseoir et coup de crosse), F (roulade et amorti de chute)"),
 ("C", "14", "OK", "Mur de 3 blocs", "changé à ta demande du 6/12 : on maintient le clic droit pour s'accrocher, puis espace pour se hisser. Sans clic droit, plus d'accroche automatique. Essayé sous Modrinth main vide : 3 blocs de pierre, feuilles, verre, terre et chemin, pierre et tapis, 2 blocs et dalle réussis à chaque essai, sur place ou en courant. 3 blocs et demi ou 4 : seulement en courant. Mur surmonté d'une barrière : on s'accroche mais on ne passe pas"),
 ("D", "15", "OK", "Stimpacks", "le stimpack militaire soigne de nouveau (16,5 -> 20 de vie, une seule dose par clic) et il y en a moins dans les butins. Presque à pleine vie, il ne part pas et n'est pas consommé"),
 ("D", "16", "PART", "Objets qui ne font rien", "bandage, pansement, stimpack, fusée éclairante essayés et fonctionnels. Masque, filtre, photo, puff et objets de quête : un message dit maintenant quoi en faire. Les autres objets des butins ne sont pas tous essayés un par un"),
 ("D", "17", "OK", "Traductions qui cassent un mod", "144 fichiers de traduction du pack contrôlés, 26 954 textes dont 26 677 comparés à l'original du mod : tous lisibles, aucune clé en double, mêmes marques de format partout. Deux libellés de Distant Horizons commençant par « % de » réécrits par précaution. Journal du jeu : aucune erreur de langue, scripts chargés avec 0 erreur. Les erreurs de recettes restantes viennent de mods qui cherchent des mods absents (Railways, Thirst), pas des traductions"),
 ("E", "18", "OK", "Joueur masqué par un mur pendant sa réponse", "6 dialogues filmés sous Modrinth dans des lieux étroits : Kamel dans sa cellule, Kayssi au bureau, Saouda à l'accueil, Rayek à la guérite, Bacar B. dans la guérite du péage, Vinicius à la barrière. Le joueur et le PNJ sont visibles sur chaque plan, y compris pendant la réponse du joueur. Deux remarques : au péage, la caméra bouge beaucoup pendant la réponse et le début de la réplique de Bacar B. est cadré sur le joueur ; dans la cellule, mon personnage a les bras levés. Les deux sont transmis au fil des dialogues"),
 ("E", "19", "PART", "Watut", "réglages du pack relus et identiques dans le profil Modrinth : les gestes liés aux écrans (coffre, inventaire, dialogue) et les bulles d'écran sont coupés, il reste l'indication « écrit » du chat et l'état inactif. L'essai à deux joueurs est impossible ici : un seul compte et un seul jeu à la fois sur ton PC"),
 ("E", "20", "OK", "Anciens dialogues encore en jeu", "les 33 fichiers de dialogues du serveur ont la même taille que ceux du pack publié (1.1.36), posés le 5/12 à 8 h 49. Tes 5 modifications de la page « Textes du jeu » sont dans le pack et sur le serveur (carnets, « Livraison, formation, puff »). Seule la réplique d'accueil d'Eniy (« puff goût paff ») est encore l'ancienne en jeu : elle est sur la branche, pas publiée. Si tu vois encore un ancien texte, dis-moi lequel"),
 ("E", "21", "?", "/bug sans rien recevoir", "la commande n'existait plus à cause d'une faute dans le script : réparée, le joueur reçoit une confirmation. Les captures d'écran jointes restent éteintes par défaut tant que tu n'as pas tranché"),
 ("F", "22 à 25", "NT", "Longoni vivant, gardes, PNJ, éclairage", "suivi dans l'autre fil"),
 ("G", "26", "PART", "Carte pixelisée au zoom", "36 tuiles de détail à 2 blocs par pixel livrées, le journal du jeu montre qu'elles sont lues au zoom. Pas d'image nette à te montrer : mes captures de la carte sont arrivées en retard"),
 ("H", "27", "OK", "Tester sous Modrinth", "4 essais lancés par l'appli Modrinth elle-même, avec le contenu de la branche"),
 ("H", "28", "PART", "Anticiper", "ajoutés aux essais : clics pendant les chargements, anciennes options, mémoire bridée, joueur qui ne lit pas. Pas fait : 20 lancements d'affilée, autres tailles d'écran"),
 ("I", "29", "OK", "Course de parkour avec ses propres touches", "la course de parkour suit maintenant la touche de course du joueur, quelle qu'elle soit (plus de touche à part). Essai sous Modrinth avec la course déplacée sur R : course de parkour active, murs franchis en courant"),
 ("I", "30", "OK", "Touches à jour partout", "le guide, les astuces et les bannières affichent la touche réglée chez le joueur, relue à chaque affichage. Essai : 5 touches changées (blessures sur Y, course sur R, accroche sur bouton 4, glisser sur B, utiliser sur E), le guide et l'astuce des blessures affichent aussitôt les nouvelles, puis les anciennes une fois remises. La quête du bandage disait « touche H », c'était faux : elle lit maintenant la touche du jeu. Les touches des véhicules restent fixes (Immersive Vehicles lit le clavier lui-même)"),
 ("I", "31", "OK", "Parkour simplifié", "cinq gestes : courir (ta touche de course), sauter, maintenir clic droit (s'accrocher, freiner contre un mur, courir sur un mur, poteaux, câbles), glisser ou ramper (Alt), roulade (F). La touche V ne sert plus au parkour. Le guide est réécrit avec ces touches"),
 ("I", "32", "OK", "Menu Échap épuré", "six boutons au style du jeu : Reprendre la partie ; Guide et Carnet ; Apparence et Options ; Sauvegarder et quitter. Retirés : Blood, Create, Supplementaries, Ouvrir au LAN, Donner son avis, Signaler un bug, Statistiques, Progrès, Mods. Vu en jeu par le relevé des boutons de l'écran"),
 ("I", "33", "OK", "Souris prise par les essais", "la fenêtre du jeu des essais ne peut plus devenir active et laisse passer les clics, et le jeu se croit toujours en arrière-plan, donc il ne recentre plus le curseur. Contrôle : position du curseur relevée 7 592 fois pendant tout l'essai suivant (6 dialogues ouverts et fermés), aucun saut au centre"),
]
lab = {"OK": "OK", "KO": "À corriger", "?": "À trancher", "NT": "Non testé", "PART": "En partie"}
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
.b{display:inline-block;font-size:12.5px;font-weight:700;white-space:nowrap}.OK{color:var(--ok)}.KO{color:var(--ko)}.Q{color:var(--q)}.NT{color:var(--nt)}.PART{color:var(--q)}.duo{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px;margin:12px 0}.duo img{width:100%;border-radius:10px;border:1px solid var(--line);display:block}.duo p{margin:6px 0 0}td.n{font-variant-numeric:tabular-nums;white-space:nowrap}
</style></head><body><main>
<h1>Test complet avant la bêta</h1><p class="mut">Du 4 au 6 décembre 2026. Essais d'avant la bêta sur ton instance principale ; retours de la bêta essayés sous Modrinth. Les vidéos sont tournées après correction, sans son.</p>
<div class="box"><h3>Où on en est</h3><p>Mis à jour le 6 décembre à 7 h 30. Tes demandes de la nuit sont faites et essayées sous Modrinth : accroche au clic droit puis espace, course de parkour sur ta touche de course, touches toujours justes dans le guide et les astuces, menu Échap à six boutons. Tout est sur la branche de travail, rien n'est publié : le pack et le serveur attendent ton signal. Deux choix t'attendent toujours : le repère d'objectif dans le paysage, et les captures d'écran du /bug.</p></div>
<h2>Vue du conducteur : nouvelles cabines (05/12)</h2><p class="mut">Fourgon, berline, pick-up, camion, autobus. À gauche : regard droit devant. À droite : regard un peu baissé vers la planche de bord.</p><img src="vues_interieurs.jpg" alt="Nouvelles cabines des véhicules" style="width:100%;border-radius:10px;border:1px solid var(--line)"><h2>Ambulance (05/12 au matin)</h2><p class="mut">Posée pour l'essai. L'objet blanc en bas à droite est l'ambulance tenue en main par le robot, pas un défaut de la cabine.</p><img src="vue_ambulance.jpg" alt="Cabine de l'ambulance" style="width:100%;border-radius:10px;border:1px solid var(--line)"><h2>Ce que c'était avant</h2><p class="mut">La version d'hier soir, que tu as trouvée insuffisante.</p><img src="vues_apres.jpg" alt="Vues du conducteur avant les nouvelles cabines" style="width:100%;border-radius:10px;border:1px solid var(--line)">
""")
h.append("<h2>Retours de la bêta du 5 décembre</h2><p class='mut'>Un numéro par retour, dans l'ordre de ta liste. Essais sous Modrinth, profil « Atheria-test-reglages », contenu de la branche de travail.</p><div class='tw'><table><tr><th>N°</th><th>État</th><th>Retour</th><th>Ce qui a été fait et vu</th></tr>")
for lot, n, e, su, d in R:
    c = {"?": "Q"}.get(e, e)
    h.append("<tr><td class='n'>%s %s</td><td><span class='b %s'>%s</span></td><td>%s</td><td>%s</td></tr>" % (lot, n, c, lab[e], html.escape(su), html.escape(d)))
h.append("</table></div>")
h.append("<div class='duo'><div><img src='0612-repere-paysage.jpg' alt='Losange ambre posé dans le paysage avec la distance'><p class='mut'>Point 12 : le losange ambre et « 40 m » posés à l'endroit de l'étape, à droite du viseur. Les lettres D blanches sont les marques de mort de mon monde de test.</p></div><div><img src='0612-bulle-ambre.jpg' alt='Bulle ambre au-dessus du brigadier Rayek'><p class='mut'>Points 11 et 12 : bulle ambre au-dessus du PNJ de l'étape, la carte d'objectif dit « Tu y es ».</p></div><div><img src='0612-camera-cellule.jpg' alt='Dialogue dans la cellule de Kamel'><p class='mut'>Point 18 : dans la cellule de Kamel, les deux personnages sont visibles.</p></div><div><img src='0612-camera-guerite.jpg' alt='Réponse du joueur à la guérite du péage'><p class='mut'>Point 18 : réponse du joueur à la guérite du péage, vue par-dessus l'épaule de Bacar B.</p></div><div><img src='0512-soir-dialogue-kayssi.jpg' alt='Dialogue de Kayssi'><p class='mut'>Dialogue de Kayssi ouvert en jeu.</p></div><div><img src='0512-soir-objets-bandage-captures.jpg' alt='Bandage et objets'><p class='mut'>Points 15 et 16 : bandage et objets essayés.</p></div></div>")
h.append("<h2>Tableau de contrôle</h2><div class='tw'><table><tr><th>État</th><th>Sujet</th><th>Détail</th></tr>")
for e, s, d in T:
    c = {"?": "Q"}.get(e, e)
    h.append("<tr><td><span class='b %s'>%s</span></td><td>%s</td><td>%s</td></tr>" % (c, lab[e], html.escape(s), html.escape(d)))
h.append("</table></div>")
h.append("<h2>Mesures</h2><p class='mut'>Sans enregistrement en cours, car filmer divise les images par seconde par deux.</p><div class='tw'><table><tr><th>Lieu ou étape</th><th>Mesure</th><th>Avant</th></tr>")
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
