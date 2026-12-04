// Atheria - armes et équipement réservés aux quêtes (Mika 27/11 : « armes et équipement exclusifs seulement par les quêtes
// principales ou secondaires » ; lot de gameplay 2 lancé le 30/11). Ils ne sortent d'aucun coffre ni d'aucune créature,
// et l'établi d'armurier ne les fabrique pas : seule la récompense de quête les donne (FTB Quests, hors tables de butin).
//  - SKS tactique : chapitre 3 (ch3_5) ; M4A1 : chapitre 4, choix PAF (ch4_9a) ; HK MK23 : chapitre 5 (ch5_6, La Salto) ;
//  - silencieux Knight QD : chapitre 1 (ch1_10) et chapitre 5 ; lunette ACOG TA31 : chapitre 3 (ch3_10).
// Les armes courantes des quêtes (Glock 17, Remington 870, double canon court, Rhino .357) restent trouvables.
// Les sacs or, diamant et netherite sont déjà réservés aux quêtes (atheria_exclusifs.js, généré).
var QUETES_ARMES = ['tacz:m4a1', 'tacz:sks_tactical', 'tacz:hk_mk23']
var QUETES_ACCESSOIRES = ['tacz:scope_acog_ta31', 'tacz:muzzle_silencer_knight_qd']

function atheriaAccessoireId(stack) {
  try {
    if (!stack || String(stack.id) != 'tacz:attachment') return ''
    var cd = stack.getComponents().get(Java.loadClass('net.minecraft.core.component.DataComponents').CUSTOM_DATA)
    return cd ? String(cd.copyTag().getString('AttachmentId')) : ''
  } catch (e) {
    return ''
  }
}

function atheriaReserveQuetes(stack) {
  var g = atheriaGunId(stack)
  if (g) return QUETES_ARMES.indexOf(g) >= 0
  var a = atheriaAccessoireId(stack)
  return a != '' && QUETES_ACCESSOIRES.indexOf(a) >= 0
}

LootJS.modifiers(event => {
  var filtre = ItemFilter.custom(s => atheriaReserveQuetes(s))
  event.addTableModifier(LootType.CHEST).removeLoot(filtre)
  event.addTableModifier(LootType.ENTITY).removeLoot(filtre)
})

ServerEvents.recipes(event => {
  QUETES_ARMES.forEach(id => event.remove({ id: 'tacz:gun/' + id.split(':')[1] }))
  QUETES_ACCESSOIRES.forEach(id => event.remove({ id: 'tacz:attachments/' + id.split(':')[1] }))
})
