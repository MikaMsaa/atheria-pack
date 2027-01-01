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
mesure f5-jour-arrivee 20
jusqua 480 fr.atheria.reglages.Etat#get().calibre=true
voir fr.atheria.reglages.Etat#get().niveaux
voir fr.atheria.reglages.Etat#get().manuels
attendre 3
mesure f5-jour-regle 15
capture banc_f5_jour
cmd time set 18000
attendre 4
scene 16 60 40 12 16
attendre 5
mesure f5-attaque-0a30 30
mesure f5-attaque-30a60 30
mesure f5-attaque-60a90 30
mesure f5-attaque-90a120 30
voir fr.atheria.reglages.Etat#get().niveaux
capture banc_f5_attaque
attendre 2
scene 0 0 0 0 0
cmd time set 6000
attendre 6
mesure f5-jour-apres 30
voir fr.atheria.reglages.Etat#get().niveaux
voir fr.atheria.reglages.Etat#get().calibre
champ fr.atheria.reglages.Etat#get().auto false
champ net.minecraft.client.Minecraft#instance.options.framerateLimit.value 260
champ net.minecraft.client.Minecraft#instance.window.framerateLimit 260
cmd time set 18000
attendre 4
scene 16 60 40 12 16
fenetre 2560 1440
attendre 25
champ fr.atheria.reglages.Fluidite#etats true
champ fr.atheria.reglages.Fluidite#collisions true
champ fr.atheria.reglages.Fluidite#fumee true
champ fr.atheria.reglages.Fluidite#sang true
champ fr.atheria.reglages.Fluidite#armes true
champ fr.atheria.reglages.Fluidite#nbt true
champ fr.atheria.reglages.Fluidite#pauses true
champ fr.atheria.reglages.Fluidite#impacts true
champ fr.atheria.reglages.Fluidite#yeux true
champ fr.atheria.reglages.Fluidite#poses true
champ fr.atheria.reglages.Fluidite#formes true
champ fr.atheria.reglages.Fluidite#ambiance true
champ fr.atheria.reglages.Fluidite#feuillage true
champ fr.atheria.reglages.Fluidite#rapide true
champ fr.atheria.reglages.Fluidite#cadence true
champ fr.atheria.reglages.Fluidite#lampes true
champ fr.atheria.reglages.Fluidite#faisceaux true
champ fr.atheria.reglages.Fluidite#herbe true
champ fr.atheria.reglages.Fluidite#lumieres true
champ fr.atheria.reglages.Fluidite#caches true
champ fr.atheria.reglages.Fluidite#debit true
champ fr.atheria.reglages.Fluidite#vehicules true
champ fr.atheria.reglages.Fluidite#envois true
champ fr.atheria.reglages.Fluidite#arrets true
champ fr.atheria.reglages.Fluidite#lointain true
champ fr.atheria.reglages.Fluidite#cibles true
champ fr.atheria.reglages.Fluidite#reprises true
attendre 4
mesure f5-attaque-1440-avec0 9
champ fr.atheria.reglages.Fluidite#etats false
champ fr.atheria.reglages.Fluidite#collisions false
champ fr.atheria.reglages.Fluidite#fumee false
champ fr.atheria.reglages.Fluidite#sang false
champ fr.atheria.reglages.Fluidite#armes false
champ fr.atheria.reglages.Fluidite#nbt false
champ fr.atheria.reglages.Fluidite#pauses false
champ fr.atheria.reglages.Fluidite#impacts false
champ fr.atheria.reglages.Fluidite#yeux false
champ fr.atheria.reglages.Fluidite#poses false
champ fr.atheria.reglages.Fluidite#formes false
champ fr.atheria.reglages.Fluidite#ambiance false
champ fr.atheria.reglages.Fluidite#feuillage false
champ fr.atheria.reglages.Fluidite#rapide false
champ fr.atheria.reglages.Fluidite#cadence false
champ fr.atheria.reglages.Fluidite#lampes false
champ fr.atheria.reglages.Fluidite#faisceaux false
champ fr.atheria.reglages.Fluidite#herbe false
champ fr.atheria.reglages.Fluidite#lumieres false
champ fr.atheria.reglages.Fluidite#caches false
champ fr.atheria.reglages.Fluidite#debit false
champ fr.atheria.reglages.Fluidite#vehicules false
champ fr.atheria.reglages.Fluidite#envois false
champ fr.atheria.reglages.Fluidite#arrets false
champ fr.atheria.reglages.Fluidite#lointain false
champ fr.atheria.reglages.Fluidite#cibles false
champ fr.atheria.reglages.Fluidite#reprises false
attendre 4
mesure f5-attaque-1440-sans1 9
champ fr.atheria.reglages.Fluidite#etats true
champ fr.atheria.reglages.Fluidite#collisions true
champ fr.atheria.reglages.Fluidite#fumee true
champ fr.atheria.reglages.Fluidite#sang true
champ fr.atheria.reglages.Fluidite#armes true
champ fr.atheria.reglages.Fluidite#nbt true
champ fr.atheria.reglages.Fluidite#pauses true
champ fr.atheria.reglages.Fluidite#impacts true
champ fr.atheria.reglages.Fluidite#yeux true
champ fr.atheria.reglages.Fluidite#poses true
champ fr.atheria.reglages.Fluidite#formes true
champ fr.atheria.reglages.Fluidite#ambiance true
champ fr.atheria.reglages.Fluidite#feuillage true
champ fr.atheria.reglages.Fluidite#rapide true
champ fr.atheria.reglages.Fluidite#cadence true
champ fr.atheria.reglages.Fluidite#lampes true
champ fr.atheria.reglages.Fluidite#faisceaux true
champ fr.atheria.reglages.Fluidite#herbe true
champ fr.atheria.reglages.Fluidite#lumieres true
champ fr.atheria.reglages.Fluidite#caches true
champ fr.atheria.reglages.Fluidite#debit true
champ fr.atheria.reglages.Fluidite#vehicules true
champ fr.atheria.reglages.Fluidite#envois true
champ fr.atheria.reglages.Fluidite#arrets true
champ fr.atheria.reglages.Fluidite#lointain true
champ fr.atheria.reglages.Fluidite#cibles true
champ fr.atheria.reglages.Fluidite#reprises true
attendre 4
mesure f5-attaque-1440-avec2 9
fenetre 1920 1080
attendre 8
champ fr.atheria.reglages.Fluidite#etats true
champ fr.atheria.reglages.Fluidite#collisions true
champ fr.atheria.reglages.Fluidite#fumee true
champ fr.atheria.reglages.Fluidite#sang true
champ fr.atheria.reglages.Fluidite#armes true
champ fr.atheria.reglages.Fluidite#nbt true
champ fr.atheria.reglages.Fluidite#pauses true
champ fr.atheria.reglages.Fluidite#impacts true
champ fr.atheria.reglages.Fluidite#yeux true
champ fr.atheria.reglages.Fluidite#poses true
champ fr.atheria.reglages.Fluidite#formes true
champ fr.atheria.reglages.Fluidite#ambiance true
champ fr.atheria.reglages.Fluidite#feuillage true
champ fr.atheria.reglages.Fluidite#rapide true
champ fr.atheria.reglages.Fluidite#cadence true
champ fr.atheria.reglages.Fluidite#lampes true
champ fr.atheria.reglages.Fluidite#faisceaux true
champ fr.atheria.reglages.Fluidite#herbe true
champ fr.atheria.reglages.Fluidite#lumieres true
champ fr.atheria.reglages.Fluidite#caches true
champ fr.atheria.reglages.Fluidite#debit true
champ fr.atheria.reglages.Fluidite#vehicules true
champ fr.atheria.reglages.Fluidite#envois true
champ fr.atheria.reglages.Fluidite#arrets true
champ fr.atheria.reglages.Fluidite#lointain true
champ fr.atheria.reglages.Fluidite#cibles true
champ fr.atheria.reglages.Fluidite#reprises true
attendre 4
mesure f5-attaque-1080-avec0 9
champ fr.atheria.reglages.Fluidite#etats false
champ fr.atheria.reglages.Fluidite#collisions false
champ fr.atheria.reglages.Fluidite#fumee false
champ fr.atheria.reglages.Fluidite#sang false
champ fr.atheria.reglages.Fluidite#armes false
champ fr.atheria.reglages.Fluidite#nbt false
champ fr.atheria.reglages.Fluidite#pauses false
champ fr.atheria.reglages.Fluidite#impacts false
champ fr.atheria.reglages.Fluidite#yeux false
champ fr.atheria.reglages.Fluidite#poses false
champ fr.atheria.reglages.Fluidite#formes false
champ fr.atheria.reglages.Fluidite#ambiance false
champ fr.atheria.reglages.Fluidite#feuillage false
champ fr.atheria.reglages.Fluidite#rapide false
champ fr.atheria.reglages.Fluidite#cadence false
champ fr.atheria.reglages.Fluidite#lampes false
champ fr.atheria.reglages.Fluidite#faisceaux false
champ fr.atheria.reglages.Fluidite#herbe false
champ fr.atheria.reglages.Fluidite#lumieres false
champ fr.atheria.reglages.Fluidite#caches false
champ fr.atheria.reglages.Fluidite#debit false
champ fr.atheria.reglages.Fluidite#vehicules false
champ fr.atheria.reglages.Fluidite#envois false
champ fr.atheria.reglages.Fluidite#arrets false
champ fr.atheria.reglages.Fluidite#lointain false
champ fr.atheria.reglages.Fluidite#cibles false
champ fr.atheria.reglages.Fluidite#reprises false
attendre 4
mesure f5-attaque-1080-sans1 9
champ fr.atheria.reglages.Fluidite#etats true
champ fr.atheria.reglages.Fluidite#collisions true
champ fr.atheria.reglages.Fluidite#fumee true
champ fr.atheria.reglages.Fluidite#sang true
champ fr.atheria.reglages.Fluidite#armes true
champ fr.atheria.reglages.Fluidite#nbt true
champ fr.atheria.reglages.Fluidite#pauses true
champ fr.atheria.reglages.Fluidite#impacts true
champ fr.atheria.reglages.Fluidite#yeux true
champ fr.atheria.reglages.Fluidite#poses true
champ fr.atheria.reglages.Fluidite#formes true
champ fr.atheria.reglages.Fluidite#ambiance true
champ fr.atheria.reglages.Fluidite#feuillage true
champ fr.atheria.reglages.Fluidite#rapide true
champ fr.atheria.reglages.Fluidite#cadence true
champ fr.atheria.reglages.Fluidite#lampes true
champ fr.atheria.reglages.Fluidite#faisceaux true
champ fr.atheria.reglages.Fluidite#herbe true
champ fr.atheria.reglages.Fluidite#lumieres true
champ fr.atheria.reglages.Fluidite#caches true
champ fr.atheria.reglages.Fluidite#debit true
champ fr.atheria.reglages.Fluidite#vehicules true
champ fr.atheria.reglages.Fluidite#envois true
champ fr.atheria.reglages.Fluidite#arrets true
champ fr.atheria.reglages.Fluidite#lointain true
champ fr.atheria.reglages.Fluidite#cibles true
champ fr.atheria.reglages.Fluidite#reprises true
attendre 4
mesure f5-attaque-1080-avec2 9
scene 0 0 0 0 0
cmd time set 6000
attendre 8
saccades 45 250 pile-shader.txt
attendre 2
levier SHADERS 0
attendre 12
levier SHADERS 1
attendre 14
variante cachee
note [FPS] termine
