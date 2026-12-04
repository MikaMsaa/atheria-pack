# Plan 04 : arrivée jusqu'à Longoni (fil « Impressionner les joueurs dès l'arrivée »)
Premier lancement réel du joueur Capture : écran de chargement, vidéo d'intro, zoom, réveil dans la cabane, chien devant la porte, Bakoutoubo, puis on suit le chien sur la RN1 jusqu'à la porte de Longoni (Rayek).
Fichiers tirés de la PR #43 (branche claude/project-thread-0a4k3n, a0f46f5). Le pilote client (zz_video_longoni.js) envoie ses commandes en tant que Capture (op nécessaire) et pose des tags repères vid_* que plan.json attend dans le journal serveur (logAdminCommands).
Secours : si Capture est bloqué plus de 4 s en sortant de la cabane, le pilote le téléporte au point suivant.
