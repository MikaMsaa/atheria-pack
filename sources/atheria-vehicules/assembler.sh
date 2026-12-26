#!/bin/sh
# assemble le jar des véhicules (JSON, modèles, textures, sons, icônes) et le pose dans le client et le serveur d'essai
cd /home/user/j10 && cp -r ../y/assets/atheriavh/. assets/atheriavh/ && python3 /home/user/vh-gen/moto_objets.py assets
cp -r ../pilote/classes/fr . && cp ../pilote/atheriavh.mixins.json .   # pose du pilote (mixin client)
rm -f ../atheria-vehicules-10.jar; zip -qr -X ../atheria-vehicules-10.jar META-INF assets fr atheriavh.mixins.json
cp ../atheria-vehicules-10.jar /home/user/banc/client/game/mods/; cp ../atheria-vehicules-10.jar /home/user/banc/srv/mods/; ls -l ../atheria-vehicules-10.jar
