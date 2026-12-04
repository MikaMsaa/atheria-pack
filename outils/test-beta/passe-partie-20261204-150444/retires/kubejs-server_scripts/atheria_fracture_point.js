// Atheria - Fracture Point remplace l'équipement de Military Armors (choix de Mika, 4/12).
// Military Armors reste installé seulement pour le stimpack, la ration, le couteau et la plongée.
// Ses armures, lunettes et plaques sont retirées des recettes et cachées (client_scripts/atheria_fracture_point.js) ;
// un vieil exemplaire qui entre dans un inventaire est changé en son équivalent Fracture Point, au même nombre.
var FP_REMPLACE = {
  'militaristic_armor:camo_boots': 'fracturepoint:beta7_boots',
  'militaristic_armor:camo_chestplate': 'fracturepoint:beta7_chestplate',
  'militaristic_armor:camo_helmet': 'fracturepoint:iz_helmet_ops',
  'militaristic_armor:camo_leggings': 'fracturepoint:beta7_leggings',
  'militaristic_armor:dessert_boots': 'fracturepoint:iz_boots_desert',
  'militaristic_armor:dessert_chestplate': 'fracturepoint:iz_chestplate_desert',
  'militaristic_armor:dessert_helmet': 'fracturepoint:iz_helmet_desert',
  'militaristic_armor:dessert_leggings': 'fracturepoint:iz_leggings_desert',
  'militaristic_armor:heavy_desert_camo_boots': 'fracturepoint:ratnik_boots',
  'militaristic_armor:heavy_desert_camo_chestplate': 'fracturepoint:ratnik_chestplate',
  'militaristic_armor:heavy_desert_camo_helmet': 'fracturepoint:ratnik_helmet',
  'militaristic_armor:heavy_desert_camo_leggings': 'fracturepoint:ratnik_leggings',
  'militaristic_armor:heavy_forest_camo_boots': 'fracturepoint:ratnik_boots',
  'militaristic_armor:heavy_forest_camo_chestplate': 'fracturepoint:ratnik_chestplate',
  'militaristic_armor:heavy_forest_camo_helmet': 'fracturepoint:ratnik_helmet',
  'militaristic_armor:heavy_forest_camo_leggings': 'fracturepoint:ratnik_leggings',
  'militaristic_armor:heavy_specops_boots': 'fracturepoint:ratnik_boots',
  'militaristic_armor:heavy_specops_chestplate': 'fracturepoint:ratnik_chestplate',
  'militaristic_armor:heavy_specops_helmet': 'fracturepoint:ratnik_helmet',
  'militaristic_armor:heavy_specops_leggings': 'fracturepoint:ratnik_leggings',
  'militaristic_armor:light_camo_boots': 'fracturepoint:iz_boots_forest',
  'militaristic_armor:light_camo_chestplate': 'fracturepoint:iz_chestplate_forest',
  'militaristic_armor:light_camo_helmet': 'fracturepoint:iz_helmet_forest',
  'militaristic_armor:light_camo_leggings': 'fracturepoint:iz_leggings_forest',
  'militaristic_armor:light_desert_camo_boots': 'fracturepoint:iz_boots_desert',
  'militaristic_armor:light_desert_camo_chestplate': 'fracturepoint:iz_chestplate_desert',
  'militaristic_armor:light_desert_camo_helmet': 'fracturepoint:iz_helmet_desert',
  'militaristic_armor:light_desert_camo_leggings': 'fracturepoint:iz_leggings_desert',
  'militaristic_armor:light_specops_boots': 'fracturepoint:iz_boots_urban',
  'militaristic_armor:light_specops_chestplate': 'fracturepoint:iz_chestplate_urban',
  'militaristic_armor:light_specops_helmet': 'fracturepoint:iz_helmet_urban',
  'militaristic_armor:light_specops_leggings': 'fracturepoint:iz_leggings_urban',
  'militaristic_armor:specops_boots': 'fracturepoint:sso_boots',
  'militaristic_armor:specops_chestplate': 'fracturepoint:sso_soldier_chestplate',
  'militaristic_armor:specops_helmet': 'fracturepoint:sso_squad_leader_helmet',
  'militaristic_armor:specops_leggings': 'fracturepoint:sso_soldier_leggings',
  'militaristic_armor:night_vision_goggles': 'fracturepoint:simple_nvg_goggles',
  'militaristic_armor:night_vision_gogglesoff': 'fracturepoint:simple_nvg_goggles',
  'militaristic_armor:light_armor_plate': 'fracturepoint:kevlar_plate_level_iiia',
  'militaristic_armor:armor_plate': 'fracturepoint:steel_plate_level_iii',
  'militaristic_armor:tempered_armor_plate': 'fracturepoint:ceramic_plate_level_iv'
}
var FP_CACHES = [
  'militaristic_armor:armor_plate',
  'militaristic_armor:boot_armor',
  'militaristic_armor:camo_boots',
  'militaristic_armor:camo_chestplate',
  'militaristic_armor:camo_helmet',
  'militaristic_armor:camo_leggings',
  'militaristic_armor:chestplate_armor',
  'militaristic_armor:desert_camo_cloth',
  'militaristic_armor:dessert_boots',
  'militaristic_armor:dessert_chestplate',
  'militaristic_armor:dessert_helmet',
  'militaristic_armor:dessert_leggings',
  'militaristic_armor:forest_camo_cloth',
  'militaristic_armor:heavy_boot_armor',
  'militaristic_armor:heavy_chestplate_armor',
  'militaristic_armor:heavy_desert_camo_boots',
  'militaristic_armor:heavy_desert_camo_chestplate',
  'militaristic_armor:heavy_desert_camo_helmet',
  'militaristic_armor:heavy_desert_camo_leggings',
  'militaristic_armor:heavy_forest_camo_boots',
  'militaristic_armor:heavy_forest_camo_chestplate',
  'militaristic_armor:heavy_forest_camo_helmet',
  'militaristic_armor:heavy_forest_camo_leggings',
  'militaristic_armor:heavy_helemet_armor',
  'militaristic_armor:heavy_legging_armor',
  'militaristic_armor:heavy_specops_boots',
  'militaristic_armor:heavy_specops_chestplate',
  'militaristic_armor:heavy_specops_helmet',
  'militaristic_armor:heavy_specops_leggings',
  'militaristic_armor:helmet_armor',
  'militaristic_armor:legging_armor',
  'militaristic_armor:light_armor_plate',
  'militaristic_armor:light_boot_armor',
  'militaristic_armor:light_camo_boots',
  'militaristic_armor:light_camo_chestplate',
  'militaristic_armor:light_camo_helmet',
  'militaristic_armor:light_camo_leggings',
  'militaristic_armor:light_chestplate_armor',
  'militaristic_armor:light_desert_camo_boots',
  'militaristic_armor:light_desert_camo_chestplate',
  'militaristic_armor:light_desert_camo_helmet',
  'militaristic_armor:light_desert_camo_leggings',
  'militaristic_armor:light_helmet_armor',
  'militaristic_armor:light_legging_armor',
  'militaristic_armor:light_specops_boots',
  'militaristic_armor:light_specops_chestplate',
  'militaristic_armor:light_specops_helmet',
  'militaristic_armor:light_specops_leggings',
  'militaristic_armor:night_vision_goggles',
  'militaristic_armor:night_vision_gogglesoff',
  'militaristic_armor:specops_boots',
  'militaristic_armor:specops_chestplate',
  'militaristic_armor:specops_cloth',
  'militaristic_armor:specops_helmet',
  'militaristic_armor:specops_leggings',
  'militaristic_armor:tempered_armor_plate'
]

ServerEvents.recipes(event => {
  FP_CACHES.forEach(id => event.remove({ output: id }))
})

PlayerEvents.inventoryChanged(event => {
  var garde = FP_REMPLACE['' + event.item.id]
  if (!garde) return
  var inv = event.player.inventory
  for (var i = 0; i < inv.containerSize; i++) {
    var s = inv.getItem(i)
    if (s.isEmpty()) continue
    var g = FP_REMPLACE['' + s.id]
    if (g) inv.setItem(i, Item.of(g, s.count))
  }
})
