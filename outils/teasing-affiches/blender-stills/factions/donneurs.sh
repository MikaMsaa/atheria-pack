#!/bin/bash
# rigs de C40 rhabilles par faction (meme chaine que le plan valide), caches a part : style/brouillon/cache/C40_fac_<nom>.blend
T="/c/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer"; V=../pnj_v3/skins
go() { n=$1; shift; [ -s "$T/style/brouillon/cache/C40_fac_$n.blend" ] && return
  export PNJ_V3_FIXES="coupeur_chef=$V/$1,coupeur0=$V/$2,coupeur1=$V/$3,coupeur2=$V/$4,coupeur3=$V/$5"
  BROUILLON_CACHE_SUFFIXE=_fac_$n BROUILLON_SUFFIXE=_fac_$n bash "$T/scripts/v6/jour/run_jour.sh" C40 | tail -6 | cut -c1-300; }
export FILE_PC_CALCUL_OK=1 ANIM30=C40 PNJ_V3=1 ENRICHI=1 STYLE_FACES=0 "RAF_C40_VISE=coupeur_chef|0.8|1.4" "RAF_C40_POUSSE=2.5|36|63" "RAF_C40_REGARD=auto3|50|63"
export PARCOOL_MMA="C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/rendu_final/depuis_temp/ec88c4e3/parcool/assets/parcool/mma"
go paf paf/garde_01_sergent.png paf/garde_07_guetteuse.png paf/garde_04_balafre.png paf/garde_15_agente_sas.png paf/garde_06_barbu.png
go dockers dockers/docker_01_chef_quai.png dockers/docker_02_grutier.png dockers/docker_03_elingueur.png dockers/docker_04_cariste.png dockers/docker_12_manutentionnaire.png
go marche longoni/habitant_04_marchand_gris.png longoni/habitant_13_forgeronne.png longoni/habitant_03_guerisseuse.png longoni/habitant_27_reparatrice_radio.png longoni/habitant_23_charpentier.png
