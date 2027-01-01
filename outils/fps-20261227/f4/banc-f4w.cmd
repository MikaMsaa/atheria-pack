titre
attendre 8
note au titre
champ net.minecraft.client.Minecraft#instance.windowActive true
champ fr.atheria.reglages.Etat#get().auto false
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
levier SHADER_QUALITE 1
levier DISTANCE_RENDU 2
levier DISTANCE_ENTITES 2
levier PARTICULES 2
levier OMBRES_ENTITES 1
levier MELANGE_BIOMES 2
champ net.minecraft.client.Minecraft#instance.options.framerateLimit.value 260
champ net.minecraft.client.Minecraft#instance.window.framerateLimit 260
attendre 20
cmd time set 18000
attendre 4
scene 16 60 40 12 16
attendre 60
mesure f4w-1080-cachee0 6
variante devant
attendre 4
pile 4 pile-f4w-1080-devant.txt
mesure f4w-1080-devant 6
variante cachee
fenetre 1600 900
attendre 5
fenetre 1920 1080
attendre 7
variante cachee
attendre 4
pile 4 pile-f4w-1080r-cachee.txt
mesure f4w-1080r-cachee 6
variante devant
attendre 4
pile 4 pile-f4w-1080r-devant.txt
mesure f4w-1080r-devant 6
variante cachee
fenetre 2560 1440
attendre 7
variante cachee
attendre 4
pile 4 pile-f4w-1440-cachee.txt
mesure f4w-1440-cachee 6
variante devant
attendre 4
pile 4 pile-f4w-1440-devant.txt
mesure f4w-1440-devant 6
finir oui
attendre 2
mesure f4w-1440-devant-finir 6
finir non
variante cachee
fenetre 1920 1080
attendre 7
variante cachee
attendre 4
pile 4 pile-f4w-1080b-cachee.txt
mesure f4w-1080b-cachee 6
variante devant
attendre 4
pile 4 pile-f4w-1080b-devant.txt
mesure f4w-1080b-devant 6
variante cachee
scene 0 0 0 0 0
cmd time set 6000
attendre 10
variante devant
attendre 4
pile 4 pile-f4w-jour-1080b-devant.txt
mesure f4w-jour-1080b-devant 6
variante cachee
fenetre 2560 1440
attendre 7
variante devant
attendre 4
pile 4 pile-f4w-jour-1440-devant.txt
mesure f4w-jour-1440-devant 6
finir oui
attendre 2
mesure f4w-jour-1440-devant-finir 6
finir non
variante cachee
note [FPS] termine
