#!/bin/bash
# Compile atheria_accueil sans Gradle, contre un client NeoForge 21.1.265 installé (installer --installClient dans $1).
set -e
ICI=$(cd "$(dirname "$0")" && pwd)
L=${1:-/home/user/cli}/libraries
S=${2:-/home/user/srv}/libraries
V=$(grep '^version' $ICI/ressources/META-INF/neoforge.mods.toml | head -1 | cut -d'"' -f2)
CP="$L/net/neoforged/neoforge/21.1.265/neoforge-21.1.265-client.jar:$L/net/minecraft/client/1.21.1-20240808.144430/client-1.21.1-20240808.144430-srg.jar:$L/net/neoforged/neoforge/21.1.265/neoforge-21.1.265-universal.jar"
CP="$CP:$(find $L $S -name '*.jar' | grep -v -e '/net/minecraft/' -e '/net/neoforged/neoforge/' | tr '\n' ':')"
# LWJGL (STB) : bibliothèques vanilla du client, absentes de l'installation NeoForge seule
X=${3:-/home/user/client/x/prism/libraries}
CP="$CP:/home/user/libs-compil/voicechat.jar"
CP="$CP:$(find $X/org/lwjgl -name '*.jar' -not -name '*natives*' | tr '\n' ':')"
T=$(mktemp -d)
env -u JAVA_TOOL_OPTIONS -u _JAVA_OPTIONS javac --release 21 -encoding UTF-8 -proc:none -Xlint:all,-processing,-serial,-classfile -Xmaxerrs 60 -cp "$CP" -d $T $(find $ICI/src -name '*.java')
cp -r $ICI/ressources/* $T/
printf 'Implementation-Version: %s\nFMLModType: MOD\n' "$V" > $T/manifest.txt
OUT=$ICI/atheria_accueil-$V.jar
rm -f $OUT
(cd $T && env -u JAVA_TOOL_OPTIONS -u _JAVA_OPTIONS jar --create --file $OUT --manifest manifest.txt $(ls | grep -v manifest.txt))
rm -rf $T
ls -la $OUT
