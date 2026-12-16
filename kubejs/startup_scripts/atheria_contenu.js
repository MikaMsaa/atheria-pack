// Atheria : blocs des biomes et objets de survie sur la route.
StartupEvents.registry('block', event => {
  event.create('atheria:tronc_calcine').displayName('Tronc calciné').mapColor('color_black').soundType('wood').hardness(1.2).resistance(1.0).tagBlock('minecraft:mineable/axe')
  event.create('atheria:terre_calcinee').displayName('Terre calcinée').mapColor('color_black').soundType('gravel').hardness(0.6).resistance(0.5).tagBlock('minecraft:mineable/shovel').tagBlock('minecraft:dirt').tagBlock('minecraft:overworld_carver_replaceables')
  event.create('atheria:sol_cendre').displayName('Sol de cendres').mapColor('color_gray').soundType('sand').hardness(0.5).resistance(0.5).tagBlock('minecraft:mineable/shovel').tagBlock('minecraft:dirt').tagBlock('minecraft:overworld_carver_replaceables')
  event.create('atheria:carrosserie').displayName('Carrosserie rouillée').mapColor('terracotta_brown').soundType('metal').hardness(2.0).resistance(3.0).requiresTool(false).tagBlock('minecraft:mineable/pickaxe')
  event.create('atheria:reservoir_epave').displayName("Réservoir d'épave").mapColor('terracotta_brown').soundType('metal').hardness(2.0).resistance(3.0).requiresTool(false).tagBlock('minecraft:mineable/pickaxe')
})

StartupEvents.registry('item', event => {
  event.create('atheria:kit_siphon').displayName('Kit de siphonnage').texture('atheria:item/kit_siphon').maxStackSize(1).maxDamage(12)
  event.create('atheria:pieces_vehicule').displayName('Pièces détachées').texture('atheria:item/pieces_vehicule').maxStackSize(16)
  // détecteur de gaz (Mika 16/12, point 6) : bipe de plus en plus vite près d'une poche de gaz, sous terre (atheria_mines.js)
  event.create('atheria:detecteur_gaz').displayName('Détecteur de gaz').texture('atheria:item/detecteur_gaz').maxStackSize(1)
  event.create('atheria:carte_routiere').displayName('Carte routière').texture('atheria:item/carte_routiere').maxStackSize(8)
  // appareil que Rayek passe sur les nouveaux venus à la porte RN1 (geste scanner_corps) : jamais donné aux joueurs
  event.create('atheria:scanner_paf').displayName('Scanner de la PAF').texture('atheria:item/scanner_paf').maxStackSize(1)
})
