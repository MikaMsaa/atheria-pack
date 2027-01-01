#!/bin/bash
# 30/12 : 3 joueurs de l affiche refonte du PvP (skins du 30/12)
T="/c/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer"; V=../pnj_v3/skins/joueurs_pvp
export FILE_PC_CALCUL_OK=1 ANIM30=C40 PNJ_V3=1 ENRICHI=1 STYLE_FACES=0 "RAF_C40_VISE=coupeur_chef|0.8|1.4" "RAF_C40_POUSSE=2.5|36|63" "RAF_C40_REGARD=auto3|50|63"
export PARCOOL_MMA="C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/rendu_final/depuis_temp/ec88c4e3/parcool/assets/parcool/mma"
don(){ # lettre s0 s1 s2 s3
  tasklist //FI "IMAGENAME eq javaw.exe" | grep -qi javaw && { echo "JEU LANCE, ARRET avant pvp$1"; exit 3; }
  [ -s "$T/style/brouillon/cache/C40_fac_pvp$1.blend" ] && { echo "deja pvp$1"; return; }
  export PNJ_V3_FIXES="coupeur_chef=../pnj_v3/skins/sujets/commandant_pax_v2.png,coupeur0=$V/$2.png,coupeur1=$V/$3.png,coupeur2=$V/$4.png,coupeur3=../pnj_v3/skins/joueurs_serveur/$5.png"
  echo "== pvp$1 $(date +%H:%M:%S)"
  BROUILLON_CACHE_SUFFIXE=_fac_pvp$1 BROUILLON_SUFFIXE=_fac_pvp$1 bash "$T/scripts/v6/jour/run_jour.sh" C40 > essais/pvp$1_donneur.log 2>&1
  grep -h "skins civils\|bras fins\|YEUX\|yeux\|Traceback\|Error" essais/pvp$1_donneur.log | cut -c1-500 | head -12
  ls -la "$T/style/brouillon/cache/C40_fac_pvp$1.blend"
}
don a Yadiradjen Wahiid667 kavelfg RD2A
echo FINI $(date +%H:%M:%S)
