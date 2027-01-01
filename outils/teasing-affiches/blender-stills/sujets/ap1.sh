#!/bin/bash
# placement puis apercus 1280 px dans le vrai decor
bash opti.sh; mkdir -p essais/ra3b; python genNuit3.py ra3b.json 1280 32 && ./rendreRa3.sh ra3b
