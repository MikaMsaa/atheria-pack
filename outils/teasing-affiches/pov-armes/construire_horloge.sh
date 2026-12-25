set -e
P="$APPDATA/PrismLauncher/libraries"; J="$APPDATA/PrismLauncher/java/java-runtime-delta/bin"; N="$P/net/neoforged/neoforge/21.1.265"
CP="$N/neoforge-21.1.265-client.jar;$P/net/minecraft/client/1.21.1-20240808.144430/client-1.21.1-20240808.144430-srg.jar;$N/neoforge-21.1.265-universal.jar"
CP="$(cygpath -wp "$(find "$P" -name '*.jar' | grep -v -e '/net/minecraft/' -e 'net/neoforged/neoforge/' -e natives | tr '\n' ':')")"";$(echo "$CP" | tr '/' '\\')"
rm -rf horloge-out2; mkdir horloge-out2; printf -- '-cp\n"%s"\n' "$(echo "$CP" | sed 's/\\/\\\\/g')" > horloge-cp.txt
"$J/javac.exe" --release 21 -encoding UTF-8 -proc:none -nowarn @horloge-cp.txt -d horloge-out2 $(find horloge-src -name '*.java')
cp -r horloge-res/* horloge-out2/; printf 'FMLModType: MOD\n' > horloge-mf.txt
"$J/jar.exe" --create --file atheria_horloge-1.2.0.jar --manifest horloge-mf.txt -C horloge-out2 .
"$J/jar.exe" tf atheria_horloge-1.2.0.jar
