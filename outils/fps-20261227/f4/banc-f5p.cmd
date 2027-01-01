titre
attendre 8
note au titre
champ net.minecraft.client.Minecraft#instance.windowActive true
voir fr.atheria.reglages.Etat#get().niveaux
voir fr.atheria.reglages.Etat#get().manuels
solo fps-test
monde 14
voile
cmd gamerule doDaylightCycle false
cmd gamerule doWeatherCycle false
cmd gamerule doMobSpawning false
cmd gamemode creative MikaMsaa
cmd time set 6000
cmd weather clear 1000000
cmd tp MikaMsaa 2487.5 67 -2953 0 5
cmd effect give MikaMsaa minecraft:resistance infinite 4 true
attendre 3
voile
champ net.minecraft.client.Minecraft#instance.windowActive true
champ dynamic_fps.impl.config.DynamicFPSConfig#INSTANCE.enabled false
note calibrage automatique, rien n est touche
mesure f5p-jour-arrivee 20
jusqua 480 fr.atheria.reglages.Etat#get().calibre=true
voir fr.atheria.reglages.Etat#get().niveaux
voir fr.atheria.reglages.Etat#get().manuels
attendre 3
mesure f5p-jour-regle 15
capture banc_f5p_jour
cmd time set 18000
attendre 4
scene 16 60 40 12 16
attendre 5
mesure f5p-attaque-0a30 30
mesure f5p-attaque-30a60 30
mesure f5p-attaque-60a90 30
mesure f5p-attaque-90a120 30
voir fr.atheria.reglages.Etat#get().niveaux
capture banc_f5p_attaque
attendre 2
scene 0 0 0 0 0
cmd time set 6000
attendre 6
mesure f5p-jour-apres 30
voir fr.atheria.reglages.Etat#get().niveaux
voir fr.atheria.reglages.Etat#get().calibre
variante cachee
note [FPS] termine
