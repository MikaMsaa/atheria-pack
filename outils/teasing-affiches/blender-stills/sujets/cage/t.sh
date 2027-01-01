# t.sh nom json [largeur spp] : essai + retouche
bash lancer.sh cage2.py essais/$1.log $2 "$(cygpath -m "$PWD")/essais/$1.png" ${3:-960} ${4:-64} $5; grep -E "Error|DOSE|SKIN|CONTROLE|line " essais/$1.log; python finir2.py essais/$1.png essais/$1f.png 0.2
