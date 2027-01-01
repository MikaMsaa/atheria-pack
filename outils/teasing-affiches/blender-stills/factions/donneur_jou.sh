#!/bin/bash
# 27/12 : joueurs du serveur, skins d origine (rallye v3 + correction PAF v4) : 2 donneurs de 4, joua-d jamais touches
T="/c/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer"; V=../pnj_v3/skins/joueurs_serveur
export FILE_PC_CALCUL_OK=1 ANIM30=C40 PNJ_V3=1 ENRICHI=1 STYLE_FACES=0 "RAF_C40_VISE=coupeur_chef|0.8|1.4" "RAF_C40_POUSSE=2.5|36|63" "RAF_C40_REGARD=auto3|50|63"
export PARCOOL_MMA="C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/rendu_final/depuis_temp/ec88c4e3/parcool/assets/parcool/mma"
don(){ # lettre s0 s1 s2 s3
  tasklist //FI "IMAGENAME eq javaw.exe" | grep -qi javaw && { echo "JEU LANCE, ARRET avant jou$1"; exit 3; }
  [ -s "$T/style/brouillon/cache/C40_fac_jou$1.blend" ] && { echo "deja jou$1"; return; }
  export PNJ_V3_FIXES="coupeur_chef=../pnj_v3/skins/sujets/commandant_pax_v2.png,coupeur0=$V/$2.png,coupeur1=$V/$3.png,coupeur2=$V/$4.png,coupeur3=$V/$5.png"
  echo "== jou$1 $(date +%H:%M:%S)"
  BROUILLON_CACHE_SUFFIXE=_fac_jou$1 BROUILLON_SUFFIXE=_fac_jou$1 bash "$T/scripts/v6/jour/run_jour.sh" C40 > essais/jou$1_donneur.log 2>&1
  grep -h "skins civils\|bras fins\|YEUX\|yeux\|Traceback\|Error" essais/jou$1_donneur.log | cut -c1-500 | head -12
  ls -la "$T/style/brouillon/cache/C40_fac_jou$1.blend"
}
don a M4hmoud7 KC_VVG StrawberryIce221 RD2A
don b The_Void_Light aka_nacht geoguesseur nydkoro
echo FINI $(date +%H:%M:%S)
