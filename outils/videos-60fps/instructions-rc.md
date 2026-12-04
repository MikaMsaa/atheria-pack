Mission : tourner en 60 i/s sur le PC de Mika les vidéos des démos « PNJ pas Minecraft ». Plans 01 Bakoutoubo, 02 Rayek, 03 péage, plus 04 arrivée jusqu'à Longoni (fil accueil). Les vidéos actuelles ont été faites dans le cloud sans GPU, à 5 i/s, et Mika les trouve horribles.

Règles fortes de Mika :
- Ne RIEN supprimer : renommer, ou laisser en place.
- Ne jamais toucher serveur\server.properties ni « ZZ Villes 33 ».
- Ne pas toucher l'instance « Atheria », sauf pour la copier.
- La copie gelée de la carte se lit seulement : on la copie, on ne la déplace jamais.
- Rien sur GitHub, rien sur le serveur Minestrator.
- Ne pas demander à Mika de taper quoi que ce soit.

Racine : C:\Users\El-Afdal\Desktop\Atheria Zombie Edition (ci-dessous R). Kit : R\outils\videos-60fps\ (déjà déposé : tourner.ps1, plans\, commun\, mods-serveur.txt).

1. Pas de verrou à prendre pour la préparation (étapes 2 à 6) : ce ne sont que des copies de fichiers, sans lancer Minecraft. Le tournage passera par la file PC (étape 7), qui attend toute seule que le PC soit libre. En ce moment, un rendu du trailer tourne.

2. Gros fichiers. Télécharger https://raw.githubusercontent.com/MikaMsaa/atheria-pack/claude/project-thread-0a4k3n/mods/atheria_accueil-1.0.2.jar et vérifier que son MD5 vaut 5fe5c8c9fa6da33a7dc9ef86817cca97. Le copier dans plans\04-arrivee-longoni\client\mods\ et dans plans\04-arrivee-longoni\serveur\mods\.

3. ffmpeg. Regarder d'abord R\outils\ffmpeg (déjà présent). Sinon, si `ffmpeg -version` échoue, l'installer avec `winget install --id Gyan.FFmpeg -e --accept-source-agreements --accept-package-agreements`, puis donner son chemin complet au lanceur (-Ffmpeg). Lister les entrées audio avec `ffmpeg -list_devices true -f dshow -i dummy`. Si une entrée de type « Mixage stéréo » ou « Stereo Mix » existe, la passer en -Audio "<nom exact>" : on veut le son du jeu. Sinon, tourner sans son et le dire.

4. Instance « Atheria-videos ».
   - Trouver Prism (prismlauncher.exe) et son dossier instances (probablement R\instances).
   - Si Atheria-videos n'existe pas, copier l'instance Atheria en Atheria-videos (vérifier l'espace disque avant).
   - Dans instance.cfg de la COPIE, vider PreLaunchCommand. Sans ça, packwiz écraserait les fichiers du kit à chaque lancement. Contrôler que la copie est à jour de main 1.1.28 : mods\atheria_zamani-1.0.1.jar doit être présent.
   - Taille de fenêtre 1920x1080. Shaders et Distant Horizons comme d'habitude.

5. Serveur local « srv ». Si R\outils\videos-60fps\srv n'existe pas :
   - Copier R\serveur vers srv avec robocopy, sans ses dossiers de monde, logs, crash-reports et backups. Utiliser /XD : c'est une copie, l'original n'est jamais modifié.
   - Mods de srv\mods : la liste exacte est dans mods-serveur.txt (le serveur de test des démos). Un jar de la liste qui manque est copié depuis <Atheria-videos>\minecraft\mods. Un jar de srv\mods absent de la liste est renommé en .kitoff.
   - Copier par-dessus srv les dossiers kubejs\server_scripts, kubejs\data, kubejs\startup_scripts et config\ de <Atheria-videos>\minecraft, pour avoir le contenu de main. Le kit ajoute ensuite les fichiers des démos lui-même.
   - Dans srv\user_jvm_args.txt : -Xmx4G (et -Xms2G). Le PC a 13,9 Go de RAM et le jeu en prend 6 à 8.
   - Vérifier que srv\run.bat existe (NeoForge). Sinon, lancer l'installeur NeoForge de la même version que l'instance avec --installServer dans srv.

6. Monde : la copie gelée est R\trailer\copies\carte-gel-definitif-20261201. Le lanceur la copie lui-même en srv\world-video au premier passage.

7. Contrôle à blanc, puis dépôt dans la file PC.
   - Contrôler la syntaxe sans rien lancer : `powershell -NoProfile -Command "$e=$null; [void][System.Management.Automation.Language.Parser]::ParseFile('<R>\outils\videos-60fps\tourner.ps1',[ref]$null,[ref]$e); $e"` ne doit rien afficher.
   - Écrire R\outils\videos-60fps\travail-file.json, puis le passer à `deposer.ps1 -Verifier` et enfin à `deposer.ps1` (voir R\outils\file-pc\LISEZ-MOI.md et exemples\) :
     `{"nom":"videos-60fps-demos","fil":"quetes","type":"script","priorite":4,"ram_mo":8000,"duree_max_min":100,"attente_max_min":720,"verrou":"file","client":true,"script":"<R>\outils\videos-60fps\tourner.ps1","arguments":["-Srv","<R>\outils\videos-60fps\srv","-Monde","<R>\trailer\copies\carte-gel-definitif-20261201","-Jeu","<instances>\Atheria-videos\minecraft","-Instance","Atheria-videos","-Prism","<prismlauncher.exe>","-Ffmpeg","<ffmpeg.exe>","-Plans","02-rayek,01-bakoutoubo,03-peage,04-arrivee-longoni"],"note":"Videos 60 i/s des demos PNJ + arrivee Longoni"}`
     Mettre les vrais chemins, avec des antislashs doublés en JSON. Si une entrée audio existe (étape 3), ajouter "-Audio","<nom exact>".
   - IMPORTANT, à vérifier avant de déposer : le tournage envoie des touches au jeu et filme l'écran, il doit donc tourner dans la session Windows ouverte de Mika. Lire lanceur_pid dans R\outils\file-pc\etat.json puis `(Get-Process -Id <pid>).SessionId`. Si cela vaut 0 (le lanceur a été démarré par WMI hors session), ne PAS déposer dans la file. Créer plutôt une tâche planifiée unique, interactive, au nom de l'utilisateur connecté : `schtasks /Create /TN "Atheria videos 60fps" /SC ONCE /ST <dans 2 min> /IT /RL LIMITED /TR "powershell -NoProfile -ExecutionPolicy Bypass -File \"<R>\outils\videos-60fps\tourner.ps1\" <mêmes arguments> -PrendreVerrou"`. Avec -PrendreVerrou, le script attend lui-même que le verrou soit libre et qu'aucun gros java ne tourne, puis le prend et le rend à la fin. Ne pas mettre -PrendreVerrou dans un travail de la file.
   - Le lanceur de la file prend le verrou et lance le travail dès que le rendu du trailer en cours a fini. Pas besoin d'attendre ce moment.
   - Pendant le tournage, la fenêtre du jeu doit rester devant. Le journal sortie\journal.txt dit plan par plan ce qui a marché.

8. Résultats.
   - Copier sortie\*.mp4 et sortie\journal.txt dans R\captures\demos-pnj-60fps\.
   - Si un fichier fait plus de 8 Mo, le découper aussi en morceaux de 8 Mio au plus, avec un MD5 par morceau et un MD5 du total. On les récupère ainsi par le dossier partagé.
   - Indiquer leur taille, leur durée (ffprobe) et leur i/s réel.

8 bis. Les étapes 8 et 9 seront faites plus tard, une fois le travail fini dans la file : par une autre session si celle-ci est terminée.

9. Remettre en état.
   - Le lanceur remet seul les fichiers qu'il a changés : les ajouts sont renommés en .kitoff et les fichiers de joueur mis de côté en .avant-*.
   - Laisser srv, world-video et l'instance Atheria-videos : Mika décidera.

10. Compte rendu de CETTE session : chemins trouvés (Prism, instances, ffmpeg), audio ou non, espace disque, identifiant du travail déposé et résultat de -Verifier. Compte rendu final (après tournage) : pour chaque plan, ok ou erreur (lignes « ERREUR » et « PAS VU » du journal) ; les chemins des vidéos ; le son (oui ou non) ; ce qui a dû être adapté.
