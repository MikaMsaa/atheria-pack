#!/bin/bash
# 21/12 : PAF v3, Commandant Pax (tete Old Boy + tenue Hair Black), Rayek, Kayssi ; meme chaine que donneur_rallye
T="/c/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer"; V=../pnj_v3/skins
export PNJ_V3_FIXES="coupeur_chef=$V/sujets/commandant_pax.png,coupeur0=$V/sujets/brigadier_rayek.png,coupeur1=$V/sujets/brigadiere_kayssi.png,coupeur2=$V/paf/garde_08_ancien.png,coupeur3=$V/paf/garde_09_caporal.png"
export FILE_PC_CALCUL_OK=1 ANIM30=C40 PNJ_V3=1 ENRICHI=1 STYLE_FACES=0 "RAF_C40_VISE=coupeur_chef|0.8|1.4" "RAF_C40_POUSSE=2.5|36|63" "RAF_C40_REGARD=auto3|50|63"
export PARCOOL_MMA="C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/rendu_final/depuis_temp/ec88c4e3/parcool/assets/parcool/mma"
BROUILLON_CACHE_SUFFIXE=_fac_paf3 BROUILLON_SUFFIXE=_fac_paf3 bash "$T/scripts/v6/jour/run_jour.sh" C40 | tail -8 | cut -c1-300
ls -la "$T/style/brouillon/cache/C40_fac_paf3.blend"
