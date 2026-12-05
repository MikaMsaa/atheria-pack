#!/bin/bash
# Construit atheria-ile (mod du serveur seulement) sans Gradle.
# Usage : bash construire.sh <dossier client NeoForge 21.1.265> <dossier serveur NeoForge 21.1.265> <jar lostcities>
#   ex. bash construire.sh /home/user/client/mc /home/user/srv /home/user/client/game/mods/lostcities-1.21-8.4.6.jar
# 1) compile TOUT src/ (vérifie que le code source complet tient debout) ;
# 2) fabrique le jar à partir du jar de référence base/ en remplaçant seulement les classes
#    listées dans classes-modifiees.txt (le reste du jar reste octet pour octet celui qui tourne
#    depuis le 25/11). Pour un jar 100 % recompilé : COMPLET=1 bash construire.sh ...
set -e
ICI=$(cd "$(dirname "$0")" && pwd)
L=${1:?dossier client}/libraries
S=${2:?dossier serveur}/libraries
LC=${3:?jar lostcities}
V=$(grep '^version' $ICI/ressources/META-INF/neoforge.mods.toml | head -1 | cut -d'"' -f2)
CP="$L/net/neoforged/neoforge/21.1.265/neoforge-21.1.265-client.jar:$L/net/minecraft/client/1.21.1-20240808.144430/client-1.21.1-20240808.144430-srg.jar:$L/net/neoforged/neoforge/21.1.265/neoforge-21.1.265-universal.jar"
CP="$CP:$(find $L $S -name '*.jar' | grep -v -e '/net/minecraft/' -e '/net/neoforged/neoforge/' | tr '\n' ':')"
T=$(mktemp -d)
# MixinExtras est livré dans le jar universel de NeoForge (jarjar)
unzip -q -o -j $S/net/neoforged/neoforge/21.1.265/neoforge-21.1.265-universal.jar 'META-INF/jarjar/mixinextras-neoforge-*.jar' -d $T/deps
CP="$CP:$(ls $T/deps/*.jar | tr '\n' ':'):$LC"
mkdir $T/cls
env -u JAVA_TOOL_OPTIONS -u _JAVA_OPTIONS javac --release 21 -encoding UTF-8 -proc:none -nowarn -cp "$CP" -d $T/cls $(find $ICI/src -name '*.java')
mkdir $T/jar
if [ "${COMPLET:-0}" = 1 ]; then
  cp -r $T/cls/* $T/jar/
else
  (cd $T/jar && unzip -q $ICI/base/atheria-ile-0.7.4-serveur.jar && rm -rf META-INF)
  grep -v '^#' $ICI/classes-modifiees.txt | while read -r c; do
    [ -z "$c" ] && continue
    for f in $T/cls/$c.class $T/cls/$c\$*.class; do
      if [ -f "$f" ]; then mkdir -p "$(dirname "$T/jar/${f#$T/cls/}")"; cp "$f" "$T/jar/${f#$T/cls/}"; fi
    done
  done
fi
cp -r $ICI/ressources/* $T/jar/
printf 'Implementation-Version: %s\nFMLModType: MOD\n' "$V" > $T/manifest.txt
OUT=$ICI/atheria-ile-$V.jar
rm -f $OUT
(cd $T/jar && env -u JAVA_TOOL_OPTIONS -u _JAVA_OPTIONS jar --create --file $OUT --manifest $T/manifest.txt .)
rm -rf $T
ls -la $OUT
