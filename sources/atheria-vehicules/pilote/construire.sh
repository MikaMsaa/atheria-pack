#!/bin/bash
# construire.sh <dossier libraries d'un client NeoForge> <dossier mods du pack> : compile vers classes/
cd "$(dirname "$0")"; CP="$(find "$1" -name '*.jar' | grep -v 'slim\|extra' | tr '\n' ':')$(ls "$2"/{Immersive*,entity_model*,entity_texture*}.jar | tr '\n' ':')"
rm -rf classes; mkdir classes; javac --release 21 -proc:none -nowarn -encoding UTF-8 -cp "$CP" -d classes $(find src -name "*.java") 2>&1 | grep -v "^warning\|^Note\|^Picked"; find classes -name "*.class"
