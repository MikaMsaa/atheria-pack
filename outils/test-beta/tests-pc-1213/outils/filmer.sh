# filmer.sh <nom> <s> [essais] : relance la demande tant que le film est refuse (RAM)
cd "/c/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/test-beta"; J=$(ls -d tests-pc-1213/passes/*|tail -1)/journal.txt
for i in $(seq ${3:-12}); do python tests-pc-1213/outils/ordre.py "[[\"film\",\"$1\",$2]]" >/dev/null; sleep 3; l=$(grep "film $1" $J | tail -1); echo "$l" | grep -q "max) PID" && { echo "$l"; exit; }; sleep 2; done; echo "pas de film $1"
