# Retours de la bêta du 05/12 (Mika + testeurs) : demande réécrite

## Objectif
Un joueur qui n'a jamais joué, sous **Modrinth**, sur un PC à **8 Go de RAM utilisable**, qui **ne lit pas** les textes et **clique partout**, doit pouvoir installer, lancer, rejoindre le serveur, vivre l'intro et finir la quête d'introduction à Longoni **sans plantage, sans dégât subi dans Longoni, sans être perdu**.

## Contexte
- Bêta ouverte le 05/12, pack 1.1.36-beta publié (intro accueil 1.0.8 comprise). Testeurs : Yuno_974, kuro, Mika.
- Mes essais d'avant tournaient sous Prism, sur le PC de Mika (16 Go), avec un robot qui ne clique pas pendant les chargements et avec les touches de Mika : d'où les défauts non vus. À partir de maintenant : essais sous Modrinth, profil neuf ET profil avec anciennes options, clics pendant les chargements, mémoire limitée.
- Règles permanentes : rien supprimer sans oui, rien sur main ni le serveur sans signal, pas de religion, ne pas changer le style des dialogues de Mika, « ect… » = chercher plus loin que la liste.

## Défauts, par priorité

### A. Bloquants (plantage, injouable)
1. Cliquer pendant un chargement (barre de mods, carte de chargement de l'arrivée) : « ne répond pas » puis fermeture (captures 153214, 153359). Réussite : 20 clics pendant chaque chargement, le jeu continue.
2. Au lancement, fenêtre rouge avec la carte de chargement dessinée dans un quart de l'écran (capture 152749). Réussite : carte plein cadre quelle que soit la taille de fenêtre (fenêtré, agrandi, plein écran).
3. Jeu très instable avec 8 Go utilisables. Réussite : parcours complet intro + Longoni avec la mémoire bridée à l'équivalent, sans gel de plus de 1 s ni plantage ; noter la cadence.
4. FPS bloqués à 60. Réussite : limite = fréquence de l'écran + une petite marge, sur tout écran (60, 75, 144, 165 Hz).

### B. Longoni est une zone sûre
5. Aucun dégât dans l'enceinte : chute, plantes (buissons, cactus…), et tout autre source (feu, noyade, pièges, mobs, joueurs ?). Réussite : sauter d'un toit, marcher dans chaque plante, 0 dégât.
6. Aucun mob hostile n'apparaît ni n'entre dans l'enceinte. Réussite : une nuit entière + lune de sang, 0 hostile dedans.

### C. Premières minutes compréhensibles sans lire
7. Essential : fenêtre « Analytics » au menu, liste d'amis affichée sur le menu, les chargements, la carte, et notifications. Réussite : plus rien d'Essential à l'écran sans action du joueur.
8. Écran « Quand tu tombes » (jamais vu par Mika) qui s'ouvre pendant le plan du chien. Réussite : jamais pendant l'intro ; l'information passe plus tard ou autrement.
9. Kit de départ : y mettre des fioles et les objets utiles à la quête d'introduction ; la quête reste peu intuitive.
10. Joueurs perdus à l'arrivée : boussole/repère d'objectif sur le HUD.
11. Rien n'indique à quels PNJ on peut parler. Réussite : repère visible à distance sur chaque PNJ à dialogue.
12. Les joueurs ne lisent pas : guider sans texte (repères, flèches, voix, surbrillance, étapes forcées).
13. Touches : celles de Mika ne sont pas appliquées chez ceux qui avaient déjà joué (anciennes options), gros conflits. Réussite : touches du pack appliquées une fois à tout le monde, 0 conflit dans l'écran Contrôles.
14. Parkour : touches plus accessibles ; l'escalade de mur ne marche pas sur 3 blocs de haut selon les blocs.

### D. Objets
15. Stimpacks : trop nombreux, et ne fonctionnent plus.
16. Beaucoup d'objets ne fonctionnent pas, surtout ceux ajoutés par nous ; tout consommable doit se consommer. Réussite : chaque objet du kit, des butins et des quêtes essayé en jeu.
17. Vérifier que les traductions n'ont cassé aucun mod (clés, objets, recettes, config).

### E. Dialogues et PNJ
18. Pendant sa réponse, le joueur peut être masqué par un mur ou invisible (capture 161430).
19. Watut s'affiche pendant les dialogues et ses emotes remplacent des animations (ouverture de coffre…). Corriger en le gardant si possible, sinon le retirer.
20. Des dialogues corrigés il y a plusieurs jours sont encore les anciens en jeu : vérifier ce qui est réellement publié (pack ET serveur).
21. /bug utilisé, rien reçu : où vont les données ?

### F. Longoni vivant (constructions et PNJ)
22. Ville vide vue de la porte RN1 : personne dans les maisons, les tentes, au travail.
23. Gardes sans routine et pas aux points stratégiques.
24. PNJ trop semblables, femmes peu distinctes des hommes.
25. Éclairage insuffisant, surtout en intérieur (capture 162208 : rue noire).

### G. Carte
26. Carte de l'île trop pixelisée au zoom (capture 160158).

### H. Méthode
27. Tester sous Modrinth, pas seulement Prism.
28. Anticiper toutes les possibilités : joueur qui clique, qui passe, qui ne lit pas, anciennes options, petite mémoire, autres écrans.

## Critère de fin
Tableau OK / KO / non testé pour chaque numéro, essais filmés sous Modrinth, avant de dire « fini ».
