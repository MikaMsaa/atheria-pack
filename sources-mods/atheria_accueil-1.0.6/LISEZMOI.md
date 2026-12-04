# atheria_accueil 1.0.6 — sources

Sources exactes du jar `mods/atheria_accueil-1.0.6.jar` (PR #52, fusionnée le 4/12).
Ce dossier n'est pas dans `index.toml` : packwiz ne l'envoie pas aux joueurs.

- `src/` : code Java (package `fr.atheria.accueil`, client dans `client/`). Écran de chargement = `client/Chargement.java`, menu = `client/MenuAtheria.java` + `BoutonMenu.java`, musique = `client/SonChargement.java`.
- `ressources/` : assets + `META-INF/neoforge.mods.toml` (la version du jar vient de là).
- `construire.sh` : compilation sans Gradle (javac contre NeoForge 21.1.265 + MC 1.21.1 srg + les jars des mods). Arguments : 1 = dossier d'installation client NeoForge (`libraries/`), 2 = serveur, 3 = bibliothèques Prism (LWJGL). Ajoute voicechat.jar au classpath. Sur le PC, adapter les chemins vers les `libraries` de Prism et le dossier `mods` de l'instance.
- Script serveur associé : `kubejs/server_scripts/atheria_accueil.js` et `atheria_arrivee.js` (déjà dans le pack).
