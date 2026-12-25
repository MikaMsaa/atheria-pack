#!/bin/bash
# deuxieme lot (19/12) : rigs de C40 rhabilles par faction (meme chaine que le plan valide), caches a part : style/brouillon/cache/C40_fac_<nom>.blend
T="/c/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer"; V=../pnj_v3/skins
go() { n=$1; shift; [ -s "$T/style/brouillon/cache/C40_fac_$n.blend" ] && return
  export PNJ_V3_FIXES="coupeur_chef=$V/$1,coupeur0=$V/$2,coupeur1=$V/$3,coupeur2=$V/$4,coupeur3=$V/$5"
  BROUILLON_CACHE_SUFFIXE=_fac_$n BROUILLON_SUFFIXE=_fac_$n bash "$T/scripts/v6/jour/run_jour.sh" C40 | tail -6 | cut -c1-300; }
export FILE_PC_CALCUL_OK=1 ANIM30=C40 PNJ_V3=1 ENRICHI=1 STYLE_FACES=0 "RAF_C40_VISE=coupeur_chef|0.8|1.4" "RAF_C40_POUSSE=2.5|36|63" "RAF_C40_REGARD=auto3|50|63"
export PARCOOL_MMA="C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/rendu_final/depuis_temp/ec88c4e3/parcool/assets/parcool/mma"
D=../dockers_v2
V0=$V
go paf2 paf/garde_02_recrue.png paf/garde_03_veterane.png paf/garde_05_lunettes.png paf/garde_16_vieux_sergent.png paf/garde_19_patrouilleuse.png
V=$D; go dockers2 docker_06_lamaneur.png docker_09_docker_ancien.png docker_10_conductrice_engin.png docker_16_controleuse.png docker_08_docker_jeune.png; V=$V0
go marche2 longoni/habitant_52_vieille_marchande.png longoni/habitant_64_marchand_epices.png longoni/habitant_12_cantiniere.png longoni/habitant_26_vendeur_eau.png longoni/habitant_48_colporteur.png
go marche3 longoni/habitant_38_vannier.png enfants_longoni/enfant_pa_02_petite_tresses.png enfants_longoni/enfant_pa_01_gamin_casquette.png longoni/habitant_01_porteuse_eau.png longoni/habitant_20_boulanger.png
