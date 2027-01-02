// Atheria - valeurs des armures (Mika 26/12 : diamant « faible » face aux tenues militaires, meilleure tenue « avantage
// considérable » sans être invincible). Mesuré sur un coup de 12 : fer 68 % des dégâts passent, diamant 38 % avant, tenue
// militaire 36 %, Commandant 20 % avant (le maximum du jeu).
// Présent sur le serveur ET chez les joueurs : le serveur calcule les dégâts, le jeu du joueur n'en a besoin que pour l'infobulle.
var EQUIP_ARMURES = {
  // objet: [emplacement, armure, robustesse, résistance au recul]
  'minecraft:diamond_helmet': ['head', 3, 1, 0],
  'minecraft:diamond_chestplate': ['chest', 6, 1, 0],
  'minecraft:diamond_leggings': ['legs', 5, 1, 0],
  'minecraft:diamond_boots': ['feet', 2, 1, 0],
  'fracturepoint:insurgency_commander_helmet': ['head', 4, 3, 0.1],
  'fracturepoint:insurgency_commander_chestplate': ['chest', 9, 3, 0.1],
  'fracturepoint:insurgency_commander_leggings': ['legs', 7, 3, 0.1],
  'fracturepoint:insurgency_commander_boots': ['feet', 4, 3, 0.1]
}

ItemEvents.modification(event => {
  Object.keys(EQUIP_ARMURES).forEach(id => {
    var v = EQUIP_ARMURES[id]
    event.modify(id, item => {
      item.addAttributeModifier('minecraft:generic.armor', { id: 'atheria:armure.' + v[0], amount: v[1], operation: 'add_value' }, v[0])
      item.addAttributeModifier('minecraft:generic.armor_toughness', { id: 'atheria:robustesse.' + v[0], amount: v[2], operation: 'add_value' }, v[0])
      if (v[3]) item.addAttributeModifier('minecraft:generic.knockback_resistance', { id: 'atheria:recul.' + v[0], amount: v[3], operation: 'add_value' }, v[0])
    })
  })
})

// Accessoires de Fracture Point (épaulières, uniforme, masque, sac, casquette) : +8 d'armure en tout, pour presque rien. Une tenue
// militaire portée avec eux protégeait autant que celle du Commandant (coup de 12 : 2,4 contre 2,6). Un quart de leur valeur.
var EQUIP_ACC = { attribut: null, modif: null }
NativeEvents.onEvent('top.theillusivec4.curios.api.event.CurioAttributeModifierEvent', event => {
  if (('' + event.getItemStack().id).indexOf('fracturepoint:') != 0) return
  if (!EQUIP_ACC.modif) {
    EQUIP_ACC.attribut = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes').ARMOR
    EQUIP_ACC.modif = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
  }
  var modifs = event.removeAttribute(EQUIP_ACC.attribut)
  if (/_uniform/.test('' + event.getItemStack().id)) return   // tenues de faction (contrats) : l'allure seulement
  modifs.forEach(m => event.addModifier(EQUIP_ACC.attribut, new EQUIP_ACC.modif(m.id(), m.amount() / 4, m.operation())))
})
