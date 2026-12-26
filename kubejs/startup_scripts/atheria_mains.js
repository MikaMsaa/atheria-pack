// Atheria - tirer en conduisant (Mika 26/12) : à deux-roues, le pilote tient le guidon d'une main et tire de l'autre, avec une
// arme qui se tient à une main. C'est l'avantage de la moto. Ici et pas dans server_scripts : la règle vaut des deux côtés,
// sinon le joueur verrait et entendrait partir un coup que le serveur refuse.
global.ATHERIA_MAINS = {
  uneMain: ['pistol', 'smg'],
  voitureTire: false          // true : le conducteur d'une voiture peut tirer aussi
}

// null : rien à redire ; sinon la raison à afficher
global.atheriaMainPrise = function (p, pile) {
  var b = p.getVehicle()
  if (b == null || ('' + b.getType()).indexOf('mts') < 0) return null
  var s = b.entity
  if (s == null || !s.placementDefinition || !s.placementDefinition.isController || s.vehicleOn == null) return null
  var nom = '' + s.vehicleOn.cachedItem.getRegistrationName()
  if (nom.indexOf('atheriavh.moto_') != 0 && nom.indexOf('atheriavh.velo') != 0) {
    return global.ATHERIA_MAINS.voitureTire ? null : 'Tu conduis : garde les mains au volant. Un passager peut tirer.'
  }
  var id = Java.loadClass('com.tacz.guns.api.item.IGun').getIGunOrNull(pile).getGunId(pile)
  var fiche = Java.loadClass('com.tacz.guns.api.TimelessAPI').getCommonGunIndex(id)
  if (!fiche.isPresent() || global.ATHERIA_MAINS.uneMain.indexOf('' + fiche.get().getType()) >= 0) return null
  return 'Une main sur le guidon : seulement un pistolet ou un pistolet-mitrailleur.'
}

var ATHERIA_MAINS_DIT = 0
NativeEvents.onEvent('com.tacz.guns.api.event.common.GunShootEvent', event => {
  try {
    var p = event.getShooter()
    var raison = p && p.isPlayer() ? global.atheriaMainPrise(p, event.getGunItemStack()) : null
    if (raison == null) return
    event.setCanceled(true)
    if (!p.level.isClientSide() || Date.now() < ATHERIA_MAINS_DIT) return
    ATHERIA_MAINS_DIT = Date.now() + 2500                 // la détente reste souvent enfoncée
    var CT = Java.loadClass('net.minecraft.nbt.CompoundTag'), d = new CT()
    d.putString('t', 'action'); d.putString('icone', 'minecraft:saddle'); d.putString('texte', raison); d.putString('couleur', 'ambre')
    Java.loadClass('fr.atheria.hud.AtheriaHud').recevoir(d)
  } catch (e) { console.error('[Atheria mains] ' + e) }
})
