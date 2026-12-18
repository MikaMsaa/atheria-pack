#!/bin/bash
cd "/c/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills/serie_monde"
export M_SOIR=1 M_CONTRE=0 M_PROFIL=1 M_DEMI=1 M_SOL_DEG=2.5 M_SOL_FORCE=6 M_SOL_COUL=1.0,0.72,0.42 M_SOL_AZ=-25 M_SOL_EL=4 M_VOL=0.0003 M_HCAM=2.2 M_DCAM=20 M_LENS=35 M_LENS_V=45 M_TIERS_V=0 M_BAS=0.15 M_CIEL=1 M_CENDRES=150 M_EXPO=0.6
bash v2.sh C47 f
bash v2.sh C24 f
M_RIVE=1 bash v2.sh C42 f
M_FORET=1 M_VOL=0.0012 M_VOL_L=300 M_SOL_EL=9 M_SOL_AZ=-12 M_HCAM=1.6 bash v2.sh C23 f
