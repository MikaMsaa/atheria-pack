// Atheria - deux-roues (Mika 26/12 : « des motos aussi et véhicules à deux roues […] avec une bonne physique »).
// Le mod des véhicules penche la moto en virage et la garde debout ; il ne sait pas faire tomber son pilote.
//  - CHOC : la moto perd plus de 16 km/h en un vingtième de seconde (un freinage, même à fond, en perd moins de 3) : pilote et passager sont
//    projetés dans le sens de la marche et prennent des dégâts selon la vitesse. Un casque en absorbe la moitié.
//  - TOUCHÉ EN ROULANT : un gros coup reçu à plus de 18 km/h peut faire tomber (jamais une petite griffure).
// Se sert des fonctions de atheria_rallye_mts.js. Rien n'est cherché quand personne n'est assis dans un véhicule.
var DROUES = {
  modeles: ['moto_trail', 'moto_scooter', 'moto_route', 'velo'],
  choc: 4.5,          // m/s perdus en un seul tick
  coupVitesse: 5,     // m/s
  coupDegats: 4,
  coupChance: 0.4,
  degatsMax: 9,       // jamais mortel pour un joueur en bonne santé
  repit: 60,          // ticks sans nouvelle chute pour le même joueur
  suivi: {},          // uuid joueur -> { v: vitesse au tick précédent, y: 3 dernières hauteurs }
  tombe: {}           // uuid joueur -> tick de la dernière chute
}

function drMoto(p) {
  var s = rmtsLien(p)
  if (s == null || s.vehicleOn == null) return null
  // definition.systemName est invisible pour les scripts : on lit le nom de l'objet, « atheriavh.moto_trail_rouge »
  var nom = String(s.vehicleOn.cachedItem.getRegistrationName())
  for (var i = 0; i < DROUES.modeles.length; i++) if (nom.indexOf('.' + DROUES.modeles[i]) >= 0) return s.vehicleOn
  return null
}

function drChute(p, v, vitesse) {
  var tick = p.server.tickCount, id = String(p.uuid)
  if (tick - (DROUES.tombe[id] || -9999) < DROUES.repit) return
  DROUES.tombe[id] = tick; delete DROUES.suivi[id]
  var cap = rmtsCap(v)
  rmtsFaireDescendre(p)
  p.server.scheduleInTicks(1, () => {
    if (!p.isAlive()) return
    var elan = Math.min(1.1, vitesse / 20)
    p.setDeltaMovement(new Vec3d(cap.x * elan, 0.35 + elan * 0.15, cap.z * elan)); p.hurtMarked = true
    if (p.isCreative() || p.isSpectator()) return
    var degats = Math.min(DROUES.degatsMax, 1.5 + (vitesse - DROUES.coupVitesse) * 0.55)
    if (!p.getHeadArmorItem().isEmpty()) degats *= 0.5
    p.attack(p.damageSources().flyIntoWall(), Math.max(1, degats))
    p.server.runCommandSilent('execute at ' + p.uuid + ' run playsound minecraft:entity.player.big_fall player @a ~ ~ ~ 0.9 0.8')
  })
}

ServerEvents.tick(event => {
  event.server.players.forEach(p => {
    var id = String(p.uuid)
    if (p.getVehicle() == null) { if (DROUES.suivi[id]) delete DROUES.suivi[id]; return }
    var v = drMoto(p)
    if (v == null) return
    var n = rmtsVitesse(v), y = v.position.y, h = DROUES.suivi[id] || { v: 0, y: [y, y, y] }
    DROUES.suivi[id] = { v: n, y: [h.y[1], h.y[2], y] }
    // une marche d'un bloc freine fort, mais la moto monte dessus : elle ne fait pas tomber
    if (h.v - n > DROUES.choc && n < h.v * 0.5 && y - h.y[0] < 0.1) drChute(p, v, h.v)
  })
})

EntityEvents.afterHurt('minecraft:player', event => {
  var p = event.entity
  if (p.getVehicle() == null || event.damage < DROUES.coupDegats) return
  var v = drMoto(p)
  if (v == null) return
  var n = rmtsVitesse(v)
  if (n >= DROUES.coupVitesse && Math.random() < DROUES.coupChance) drChute(p, v, n)
})
PlayerEvents.loggedOut(event => { var id = String(event.player.uuid); delete DROUES.suivi[id]; delete DROUES.tombe[id] })
