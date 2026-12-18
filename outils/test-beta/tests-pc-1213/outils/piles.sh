# piles.sh <n> <pause> : echantillonne le fil du serveur et resume
JB="/c/Program Files/Eclipse Adoptium/jdk-21.0.13.9-hotspot/bin"; S=/c/Users/El-Afdal/AppData/Local/Temp/claude/s/256965087972/scratchpad
for i in $(seq $1); do "$JB/jstack.exe" $(cat srv-copie-0612/pid.txt) 2>/dev/null | awk '/^"Server thread"/{f=1} f&&/^$/{exit} f' > $S/p.txt
c=-; grep -q canEntityGrief $S/p.txt && c=GRIEF; grep -q "rhino" $S/p.txt && c=$c+KUBEJS; grep -q "openpartiesandclaims" $S/p.txt && c=$c+OPAC; grep -q "PathFinder.findPath" $S/p.txt && c=$c+CHEMIN; grep -q "Sentities.Calamities\|AI.Calam" $S/p.txt && c=$c+CALAMITE; grep -q "waitForTasks\|waitUntilNextTick" $S/p.txt && c=$c+REPOS
echo "$(date +%T) $c | $(grep 'at ' $S/p.txt | grep -i 'spore\|kubejs\|tacz\|mts\|entities' | grep -v 'kubejs.*wrapper' | head -1 | cut -c1-140)"; sleep $2; done
