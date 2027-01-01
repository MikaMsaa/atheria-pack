titre
attendre 8
note au titre
champ net.minecraft.client.Minecraft#instance.windowActive true
voir fr.atheria.reglages.Etat#get().niveaux
voir fr.atheria.reglages.Etat#get().manuels
voir fr.atheria.reglages.Etat#get().plafonds
voir fr.atheria.reglages.Etat#get().margeCarte
voir fr.atheria.reglages.Etat#get().resume
solo fps-test
monde 14
voile
cmd gamerule doDaylightCycle false
cmd gamerule doWeatherCycle false
cmd gamerule doMobSpawning false
cmd gamemode creative MikaMsaa
cmd time set 18000
cmd weather clear 1000000
cmd tp MikaMsaa 2487.5 67 -2953 0 5
cmd effect give MikaMsaa minecraft:resistance infinite 4 true
attendre 3
voile
scene 16 60 40 12 16
champ net.minecraft.client.Minecraft#instance.windowActive true
jusqua 560 fr.atheria.reglages.Etat#get().calibre=true
voir fr.atheria.reglages.Etat#get().niveaux
voir fr.atheria.reglages.Etat#get().manuels
voir fr.atheria.reglages.Etat#get().plafonds
voir fr.atheria.reglages.Etat#get().margeCarte
voir fr.atheria.reglages.Etat#get().resume
mesure auto1 20
capture banc_auto1
attendre 2
quitter
titre
attendre 6
voir fr.atheria.reglages.Pilote#suivreLaCarte()
voir fr.atheria.reglages.Etat#get().niveaux
voir fr.atheria.reglages.Etat#get().manuels
voir fr.atheria.reglages.Etat#get().plafonds
voir fr.atheria.reglages.Etat#get().margeCarte
voir fr.atheria.reglages.Etat#get().resume
solo fps-test
monde 14
voile
cmd gamerule doDaylightCycle false
cmd gamerule doWeatherCycle false
cmd gamerule doMobSpawning false
cmd gamemode creative MikaMsaa
cmd time set 18000
cmd weather clear 1000000
cmd tp MikaMsaa 2487.5 67 -2953 0 5
cmd effect give MikaMsaa minecraft:resistance infinite 4 true
attendre 3
voile
scene 16 60 40 12 16
champ net.minecraft.client.Minecraft#instance.windowActive true
jusqua 560 fr.atheria.reglages.Etat#get().calibre=true
voir fr.atheria.reglages.Etat#get().niveaux
voir fr.atheria.reglages.Etat#get().manuels
voir fr.atheria.reglages.Etat#get().plafonds
voir fr.atheria.reglages.Etat#get().margeCarte
voir fr.atheria.reglages.Etat#get().resume
mesure auto2 20
capture banc_auto2
attendre 2
champ fr.atheria.reglages.Etat#get().auto false
champ dynamic_fps.impl.config.DynamicFPSConfig#INSTANCE.enabled false
levier SHADER_QUALITE 1
levier DISTANCE_RENDU 2
levier DISTANCE_ENTITES 2
levier PARTICULES 2
levier OMBRES_ENTITES 1
levier MELANGE_BIOMES 2
champ net.minecraft.client.Minecraft#instance.options.framerateLimit.value 260
attendre 15
voile
scene 16 60 40 12 16
attendre 8
pile 12 pile-base.txt
mesure base 12
attendre 1
champ net.raphimc.immediatelyfast.ImmediatelyFast#runtimeConfig.fast_buffer_upload true
attendre 3
mesure tampon-normal0 8
champ net.raphimc.immediatelyfast.ImmediatelyFast#runtimeConfig.fast_buffer_upload false
attendre 3
mesure tampon-autre1 8
champ net.raphimc.immediatelyfast.ImmediatelyFast#runtimeConfig.fast_buffer_upload false
attendre 3
mesure tampon-autre2 8
champ net.raphimc.immediatelyfast.ImmediatelyFast#runtimeConfig.fast_buffer_upload true
attendre 3
mesure tampon-normal3 8
champ net.raphimc.immediatelyfast.ImmediatelyFast#runtimeConfig.fast_buffer_upload true
gl oui 0x8242
attendre 3
mesure fil-normal0 8
gl non 0x8242
attendre 3
mesure fil-autre1 8
gl non 0x8242
attendre 3
mesure fil-autre2 8
gl oui 0x8242
attendre 3
mesure fil-normal3 8
gl oui 0x8242
champ net.caffeinemc.mods.sodium.client.SodiumClientMod#options().advanced.cpuRenderAheadLimit 3
attendre 3
mesure avance-normal0 8
champ net.caffeinemc.mods.sodium.client.SodiumClientMod#options().advanced.cpuRenderAheadLimit 9
attendre 3
mesure avance-autre1 8
champ net.caffeinemc.mods.sodium.client.SodiumClientMod#options().advanced.cpuRenderAheadLimit 9
attendre 3
mesure avance-autre2 8
champ net.caffeinemc.mods.sodium.client.SodiumClientMod#options().advanced.cpuRenderAheadLimit 3
attendre 3
mesure avance-normal3 8
champ net.caffeinemc.mods.sodium.client.SodiumClientMod#options().advanced.cpuRenderAheadLimit 3
champ fr.atheria.reglages.Fluidite#envois true
champ fr.atheria.reglages.Fluidite#vehicules true
champ fr.atheria.reglages.Fluidite#arrets true
attendre 3
mesure ordres-normal0 8
champ fr.atheria.reglages.Fluidite#envois false
champ fr.atheria.reglages.Fluidite#vehicules false
champ fr.atheria.reglages.Fluidite#arrets false
attendre 3
mesure ordres-autre1 8
champ fr.atheria.reglages.Fluidite#envois false
champ fr.atheria.reglages.Fluidite#vehicules false
champ fr.atheria.reglages.Fluidite#arrets false
attendre 3
mesure ordres-autre2 8
champ fr.atheria.reglages.Fluidite#envois true
champ fr.atheria.reglages.Fluidite#vehicules true
champ fr.atheria.reglages.Fluidite#arrets true
attendre 3
mesure ordres-normal3 8
champ fr.atheria.reglages.Fluidite#envois true
champ fr.atheria.reglages.Fluidite#vehicules true
champ fr.atheria.reglages.Fluidite#arrets true
levier DH_ACTIF 0
attendre 11
mesure sans-DH_ACTIF 8
levier DH_ACTIF 1
levier DISTANCE_RENDU 1
attendre 11
mesure sans-DISTANCE_RENDU 8
levier DISTANCE_RENDU 2
levier DISTANCE_ENTITES 0
attendre 11
mesure sans-DISTANCE_ENTITES 8
levier DISTANCE_ENTITES 2
levier OMBRES_ENTITES 0
attendre 11
mesure sans-OMBRES_ENTITES 8
levier OMBRES_ENTITES 1
levier PARTICULES 0
attendre 11
mesure sans-PARTICULES 8
levier PARTICULES 2
attendre 12
mesure base-fin 10
levier SHADER_QUALITE 2
attendre 14
pile 10 pile-haut.txt
mesure haut 10
attendre 1
shader ENTITY_SHADOW=-1 shadowDistance=128.0
attendre 14
pile 10 pile-haut-leger.txt
mesure haut-leger 10
attendre 1
levier SHADER_QUALITE 3
attendre 14
mesure treshaut 10
shader ENTITY_SHADOW=-1 shadowDistance=128.0
attendre 14
mesure treshaut-leger 10
levier SHADER_QUALITE 1
attendre 14
fenetre 2560 1440
attendre 10
pile 10 pile-grand.txt
mesure grand 10
attendre 1
champ net.raphimc.immediatelyfast.ImmediatelyFast#runtimeConfig.fast_buffer_upload false
attendre 3
mesure tampon-autre0 8
champ net.raphimc.immediatelyfast.ImmediatelyFast#runtimeConfig.fast_buffer_upload true
attendre 3
mesure tampon-normal1 8
champ net.raphimc.immediatelyfast.ImmediatelyFast#runtimeConfig.fast_buffer_upload true
gl non 0x8242
attendre 3
mesure fil-autre0 8
gl oui 0x8242
attendre 3
mesure fil-normal1 8
gl oui 0x8242
champ net.caffeinemc.mods.sodium.client.SodiumClientMod#options().advanced.cpuRenderAheadLimit 9
attendre 3
mesure avance-autre0 8
champ net.caffeinemc.mods.sodium.client.SodiumClientMod#options().advanced.cpuRenderAheadLimit 3
attendre 3
mesure avance-normal1 8
champ net.caffeinemc.mods.sodium.client.SodiumClientMod#options().advanced.cpuRenderAheadLimit 3
fenetre 1920 1080
attendre 6
scene 0 0 0 0 0
attendre 8
pile 10 pile-calme.txt
mesure calme 10
attendre 1
cmd time set 6000
attendre 6
mesure jour-moyen 10
capture banc_jour_moyen
attendre 2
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
attendre 5
mesure jour-moyen-sans 8
capture banc_jour_moyen_sans
attendre 2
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
attendre 3
levier SHADER_QUALITE 2
attendre 14
mesure jour-haut 10
capture banc_jour_haut
attendre 2
shader ENTITY_SHADOW=-1 shadowDistance=128.0
attendre 14
mesure jour-haut-leger 10
capture banc_jour_haut_leger
attendre 2
levier SHADER_QUALITE 3
attendre 14
mesure jour-treshaut 10
capture banc_jour_treshaut
attendre 2
note [FPS] termine
