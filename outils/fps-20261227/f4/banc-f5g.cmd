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
champ fr.atheria.reglages.Etat#get().auto false
champ net.minecraft.client.Minecraft#instance.options.framerateLimit.value 260
champ net.minecraft.client.Minecraft#instance.window.framerateLimit 260
mesure f8g-000 10
mesure f8g-010 10
mesure f8g-020 10
mesure f8g-030 10
mesure f8g-040 10
mesure f8g-050 10
mesure f8g-060 10
mesure f8g-070 10
mesure f8g-080 10
mesure f8g-090 10
mesure f8g-100 10
mesure f8g-110 10
cmd time set 18000
attendre 4
scene 16 60 40 12 16
attendre 15
mesure f8g-attaque-lisse 10
capture banc_f8_lisse
attendre 3
champ fr.atheria.reglages.Fluidite#lisse false
levier SHADERS 0
attendre 8
levier SHADERS 1
attendre 14
mesure f8g-attaque-triangles 10
capture banc_f8_triangles
attendre 3
scene 0 0 0 0 0
variante cachee
note [FPS] termine
