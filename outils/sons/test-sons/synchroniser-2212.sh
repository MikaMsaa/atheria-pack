#!/bin/bash
# 22/12 : met la copie Atheria-Test-Sons a la version 2da70a4a + accueil 1.0.15 (clone local $1, branche claude/project-thread-azvwji).
# Sauvegarde d'abord mods/config/kubejs/defaultconfigs/options.txt/packwiz.json dans avant-2da70a4a (copie, rien supprime).
set -e
AP="$1"; M="C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/instances/Atheria-Test-Sons/minecraft"
B="$M/avant-2da70a4a"; mkdir -p "$B"
for d in mods config kubejs defaultconfigs options.txt packwiz.json; do [ -e "$M/$d" ] && cp -r "$M/$d" "$B/"; done
echo "sauvegarde faite"
cd "$AP"; py -I -m http.server 8765 --bind 127.0.0.1 >/dev/null 2>&1 & SRV=$!
sleep 2
cd "$M"; java -jar packwiz-installer-bootstrap.jar -g -s client http://127.0.0.1:8765/pack.toml 2>&1 | tail -15
kill $SRV
# packwiz « client » retire kubejs/server_scripts et une partie de kubejs/data : on les remet depuis le commit
git -C "$AP" archive HEAD kubejs | tar -x -C "$M"
echo "kubejs remis depuis $(git -C "$AP" log --oneline -1)"
ls "$M/mods" | grep -i -E "accueil|atheria"
