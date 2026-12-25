# Envoi maj-carte-20261126 sur Minestrator (26/11/2026, ~05:01 heure PC)

- MD5 local OK (conformes à MD5SUMS.txt) :
  - atheria_maj_beta.zip  eedf5069ef0bf8fa63ea1246965f1d01
  - atheria_majb2.zip     0e477b441edd8c5a16086758b9078f76
- WinSCP.com, site enregistré « Minestrator » (aucun mot de passe tapé).
- Dossier distant créé : /maj-carte-20261126/ (à la racine, à côté de /world). Envoi en binaire.
- Liste distante :
  - atheria_maj_beta.zip  3 504 915 octets (= local)
  - atheria_majb2.zip        33 056 octets (= local)
- Remarque : le brief annonçait 31 948 octets pour atheria_majb2.zip ; le fichier local fait 33 056 octets et son MD5 est bien celui attendu. Le chiffre du brief était faux, pas le fichier.
- Rien d'autre n'a été touché sur le serveur (pas de suppression, server.properties intact).
- 1er essai : la commande put n'a pas trouvé le fichier local (chemin relatif) après que le mkdir a réussi ; 2e essai avec chemins absolus OK.
- Scripts : envoi.txt / envoi2.txt, logs : envoi.log / envoi2.log.

- 26/11 ~05:20 heure PC : atheria_ctl.zip (MD5 412ee9d81e0f6992454de4f2c059372e OK) envoyé en binaire dans /maj-carte-20261126/, taille distante 433 583 octets (= local). Rien d'autre touché. Script envoi3.txt, log envoi3.log (1er essai avec /ini=nul raté : site enregistré introuvable, 2e essai OK).
