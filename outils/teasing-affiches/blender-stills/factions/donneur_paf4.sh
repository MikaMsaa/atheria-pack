#!/bin/bash
# 27/12 : PAF v4, les 16 joueurs de l'attaque de Longoni : 4 donneurs de 4 (copie de donneur_paxb.sh, paf3b jamais touche)
T="/c/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer"; V=../pnj_v3/skins/joueurs_longoni
export FILE_PC_CALCUL_OK=1 ANIM30=C40 PNJ_V3=1 ENRICHI=1 STYLE_FACES=0 "RAF_C40_VISE=coupeur_chef|0.8|1.4" "RAF_C40_POUSSE=2.5|36|63" "RAF_C40_REGARD=auto3|50|63"
export PARCOOL_MMA="C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/rendu_final/depuis_temp/ec88c4e3/parcool/assets/parcool/mma"
don(){ # lettre s0 s1 s2 s3
  tasklist //FI "IMAGENAME eq javaw.exe" | grep -qi javaw && { echo "JEU LANCE, ARRET avant paf4$1"; exit 3; }
  [ -s "$T/style/brouillon/cache/C40_fac_paf4$1.blend" ] && { echo "deja paf4$1"; return; }
  export PNJ_V3_FIXES="coupeur_chef=../pnj_v3/skins/sujets/commandant_pax_v2.png,coupeur0=$V/$2.png,coupeur1=$V/$3.png,coupeur2=$V/$4.png,coupeur3=$V/$5.png"
  echo "== paf4$1 $(date +%H:%M:%S)"
  BROUILLON_CACHE_SUFFIXE=_fac_paf4$1 BROUILLON_SUFFIXE=_fac_paf4$1 bash "$T/scripts/v6/jour/run_jour.sh" C40 > essais/paf4$1_donneur.log 2>&1
  grep -h "skins civils\|bras fins\|YEUX\|yeux\|Traceback\|Error" essais/paf4$1_donneur.log | cut -c1-500 | head -12
  ls -la "$T/style/brouillon/cache/C40_fac_paf4$1.blend"
}
don a INozh_144hz ItzzKml KC_VVG Kenshin460
don b Ky0zzenn M4hmoud7 MikaMsaa StrawberryIce221
don c Yadiradjen Yannir_Z Yuno_974 ZEST_IDRiiSS
don d akh_zaidd eniydeal kavelfg kayssi37
echo FINI $(date +%H:%M:%S)
