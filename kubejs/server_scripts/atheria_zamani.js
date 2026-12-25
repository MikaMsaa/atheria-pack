// Atheria - les dinosaures de Zamani Park (Mika 1/12 : pistes 1, 2, 3, 4, 5 et 8 validées, plus le braconnage et un
// bestiaire à compléter avec des récompenses ; pas de progression par l'ADN).
// Lore : parc de dé-extinction de CHIGNAMA MAHERY (Somaco). Les enclos ont lâché pendant la Grande Chiasse ; les
// espèces vivent dans la jungle et les plateaux, loin des villes, et le Choléra ne les prend pas. Les Goblini veulent
// leur sang (Skipoutchou s'intéresse à leur immunité), la PAF chasse les carnivores près des routes, les Enfants les
// appellent « Zamani ».
// Le mod atheria_zamani fait l'apprivoisement (nourrir à la main ; endormir d'abord les carnivores) et la monture
// (selle en main, clic droit). Ce script fait le reste :
//  - où ils apparaissent : aucun en ville, carnivores seulement autour du parc ou en hauteur, groupes dans le parc ;
//  - le bestiaire du carnet (/carnet), rempli en croisant les espèces, avec 4 paliers de récompenses ;
//  - la prise de sang (seringue vide sur un animal endormi) et le sérum Zamani (spores, gaz et air toxique) ;
//  - les trophées des grands animaux, et le braconnage : abattre les Zamani du parc, un animal endormi ou celui d'un
//    autre joueur met une prime des Goblini sur ta tête (système de atheria_primes.js).
var ZAMANI = {
  parc: [-1344, 4608],     // centre du Parc de Zamani (atheria_decouvertes.js)
  parcRayon: 700,          // la réserve : carnivores permis, groupes du parc autour des joueurs
  reserveRayon: 360,       // y abattre un Zamani, c'est du braconnage
  plateauY: 100,           // ailleurs, les carnivores ne descendent pas sous cette hauteur
  villeMarge: 200,         // aucun dinosaure à moins de 200 blocs d'une ville ou d'un lieu habité
  parcPeriode: 600,        // ticks entre deux essais d'apparition autour d'un joueur du parc
  parcMax: 7,              // dinosaures autour de lui au plus
  parcTotal: 40,           // dans tout le parc au plus
  vuPeriode: 40,           // bestiaire : coup d'œil toutes les 2 s
  vuDistance: 24,
  sangDelai: 24000,        // un même animal ne donne son sang qu'une fois par jour de jeu
  braconFenetre: 24 * 3600 * 1000,
  braconSeuil: 2,          // au 2e acte en 24 h, les Goblini mettent ta tête à prix
  braconPrime: 25,
  braconParActe: 10,
  braconMax: 60,
  braconDuree: 2 * 3600 * 1000
}

// [espèce, nom, milieu, type dans Jurassic Reborn, santé adulte, montable]
// milieu : terre, air (volants), eau ; le nombre de repas suit la règle du mod (Apprivoisement.repas).
var ZAMANI_ESPECES = [
  ['gallimimus', 'Gallimimus', 'terre', 'SCARED', 30, true],
  ['parasaurolophus', 'Parasaurolophus', 'terre', 'PASSIVE', 55, true],
  ['triceratops', 'Tricératops', 'terre', 'NEUTRAL', 70, true],
  ['stegosaurus', 'Stégosaure', 'terre', 'PASSIVE', 50, true],
  ['ankylosaurus', 'Ankylosaure', 'terre', 'NEUTRAL', 120, true],
  ['brachiosaurus', 'Brachiosaure', 'terre', 'NEUTRAL', 150, true],
  ['protoceratops', 'Protocératops', 'terre', 'SCARED', 20, false],
  ['dodo', 'Dodo', 'terre', 'SCARED', 16, false],
  ['megatherium', 'Mégathérium', 'terre', 'NEUTRAL', 50, true],
  ['mammoth', 'Mammouth', 'terre', 'NEUTRAL', 60, true],
  ['velociraptor', 'Vélociraptor', 'terre', 'AGGRESSIVE', 35, true],
  ['dilophosaurus', 'Dilophosaure', 'terre', 'AGGRESSIVE', 30, true],
  ['carnotaurus', 'Carnotaure', 'terre', 'AGGRESSIVE', 35, true],
  ['allosaurus', 'Allosaure', 'terre', 'AGGRESSIVE', 50, true],
  ['titanis', 'Titanis', 'terre', 'AGGRESSIVE', 30, true],
  ['smilodon', 'Smilodon', 'terre', 'AGGRESSIVE', 30, true],
  ['baryonyx', 'Baryonyx', 'terre', 'AGGRESSIVE', 35, true],
  ['spinosaurus', 'Spinosaure', 'terre', 'AGGRESSIVE', 60, true],
  ['tyrannosaurus', 'Tyrannosaure', 'terre', 'AGGRESSIVE', 80, true],
  ['beelzebufo', 'Beelzebufo', 'eau', 'NEUTRAL', 10, false],
  ['dimorphodon', 'Dimorphodon', 'air', 'AGGRESSIVE', 12, false],
  ['pteranodon', 'Ptéranodon', 'air', 'AGGRESSIVE', 35, false],
  ['coelacanth', 'Cœlacanthe', 'eau', 'PASSIVE', 10, false],
  ['alligatorgar', 'Lépisosté', 'eau', 'PASSIVE', 10, false],
  ['dunkleosteus', 'Dunkleosteus', 'eau', 'AGGRESSIVE', 60, false],
  ['mosasaurus', 'Mosasaure', 'eau', 'AGGRESSIVE', 150, false]
]

// Groupes qui apparaissent autour des joueurs dans le parc : [espèce, poids, mini, maxi]
var ZAMANI_PARC = [
  ['gallimimus', 5, 3, 5], ['parasaurolophus', 4, 2, 4], ['triceratops', 4, 2, 3], ['brachiosaurus', 3, 1, 2],
  ['stegosaurus', 3, 1, 2], ['velociraptor', 3, 2, 3], ['dilophosaurus', 2, 1, 2], ['allosaurus', 2, 1, 1],
  ['spinosaurus', 1, 1, 1], ['tyrannosaurus', 1, 1, 1]
]

// Paliers du bestiaire : [espèces notées, texte, commandes de récompense ({j} = joueur)]
var ZAMANI_PALIERS = [
  [5, 'une selle et 15 bons CAF', ['give {j} minecraft:saddle 1', 'give {j} atheria:bon_caf 15']],
  [10, 'un pistolet à fléchettes et 16 fléchettes tranquillisantes', ['give {j} jurassicreborn:dart_gun 1', 'give {j} jurassicreborn:dart_tranquilizer 16']],
  [18, '3 sérums Zamani et 40 bons CAF', ['give {j} atheria:serum_zamani 3', 'give {j} atheria:bon_caf 40']],
  [26, '100 bons CAF : le bestiaire est complet', ['give {j} atheria:bon_caf 100']]
]

var zamaniEtat = { tick: 0 }

// effets par identifiant (le sérum, l'infection des spores) : Holder du registre, gardé en cache
var zamaniHolders = {}
function atheriaEffetHolder(id) {
  if (zamaniHolders[id] === undefined) {
    var BI = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries'), RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
    var h = BI.MOB_EFFECT.getHolder(RL.parse(id))
    zamaniHolders[id] = h.isPresent() ? h.get() : null
  }
  return zamaniHolders[id]
}
function atheriaAEffet(e, id) {
  var h = atheriaEffetHolder(id)
  return h != null && e.hasEffect(h)
}
function atheriaOterEffet(e, id) {
  var h = atheriaEffetHolder(id)
  if (h != null && e.hasEffect(h)) e.removeEffect(h)
}

function zamaniEspece(id) {
  var n = ('' + id).replace('jurassicreborn:', '')
  for (var i = 0; i < ZAMANI_ESPECES.length; i++) if (ZAMANI_ESPECES[i][0] == n) return ZAMANI_ESPECES[i]
  return null
}

// même calcul que le mod (Apprivoisement.repas)
function zamaniRepas(e) {
  var n = e[3] == 'AGGRESSIVE' ? 3 + e[4] / 15 : (e[3] == 'NEUTRAL' ? 3 : 2) + e[4] / 20
  return Math.max(1, Math.min(12, Math.round(n)))
}

function zamaniTexte(e) {
  var r = zamaniRepas(e), t
  if (e[2] == 'eau') t = e[3] == 'AGGRESSIVE' ? 'Prédateur des eaux. Ne te baigne pas là où il chasse.' : 'Poisson des lagons et des mangroves. Se pêche et se mange.'
  else if (e[3] == 'AGGRESSIVE') t = (e[2] == 'air' ? 'Carnivore volant. ' : 'Carnivore. ') + 'Endors-le à la fléchette tranquillisante, puis ' + r + ' repas de viande à la main pour l\'apprivoiser.'
  else t = (e[3] == 'SCARED' ? 'Herbivore craintif : une fléchette l\'endort et il se laisse nourrir plus vite. ' : e[3] == 'NEUTRAL' ? 'Herbivore qui se défend : nourris-le quand il est calme. ' : 'Herbivore paisible. ') + r + ' repas de plantes à la main pour l\'apprivoiser.'
  if (e[5]) t += ' Se monte : selle en main, clic droit.'
  return t
}

function zamaniVues(p) { return atheriaCarnetListe(p, 'atheria_carnet_zamani') }

// Le joueur croise une espèce : note du carnet, expérience, paliers
function zamaniNoter(p, espece) {
  var e = zamaniEspece(espece)
  if (!e || !atheriaCarnetNoter(p, 'atheria_carnet_zamani', e[0])) return
  var n = zamaniVues(p).length
  routeXp(p, 15)
  atheriaHudNote(p, e[1], zamaniTexte(e), n + '/' + ZAMANI_ESPECES.length)
  p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:item.book.page_turn player @s ~ ~ ~ 0.8 1')
  ZAMANI_PALIERS.forEach(pl => {
    if (n != pl[0]) return
    pl[2].forEach(c => p.server.runCommandSilent(c.replace('{j}', p.username)))
    atheriaHudBanniere(p, 'quete', 'Bestiaire de Zamani', n + ' espèces', 'Les Enfants te laissent ' + pl[1] + '.')
    if (n == ZAMANI_ESPECES.length) {
      p.addTag('atheria_bestiaire_complet')
      atheriaHudRadioTous(p.server, 'balise', 'a noté les ' + n + ' espèces de Zamani dans son carnet.', p.username)
    }
  })
}

// ---------------------------------------------------------------- où ils apparaissent
function zamaniPresVille(x, z) {
  if (typeof DECOUVERTES == 'undefined') return false
  var m = ZAMANI.villeMarge
  for (var i = 0; i < DECOUVERTES.lieux.length; i++) {
    var l = DECOUVERTES.lieux[i]
    if (l[0] == 'zamani') continue
    if (x >= l[2] - m && x <= l[4] + m && z >= l[3] - m && z <= l[5] + m) return true
  }
  return false
}

function zamaniDistanceParc(x, z) {
  return Math.sqrt((x - ZAMANI.parc[0]) * (x - ZAMANI.parc[0]) + (z - ZAMANI.parc[1]) * (z - ZAMANI.parc[1]))
}

// Le filtre lui-même est dans le mod atheria_zamani (Apparitions.java) : NeoForge pose la question aussi pendant la
// génération d'un tronçon neuf, sur un fil de génération, et un script y attendrait le verrou de KubeJS pendant que
// le fil du serveur attend ce tronçon (serveur figé, vu au test du 2/12). Le script ne fait que donner les nombres.
function zamaniReglerApparitions() {
  try {
    if (typeof DECOUVERTES == 'undefined') return
    var m = ZAMANI.villeMarge, villes = []
    DECOUVERTES.lieux.forEach(l => { if (l[0] != 'zamani') villes.push(l[2] - m, l[3] - m, l[4] + m, l[5] + m) })
    Java.loadClass('fr.atheria.zamani.Apparitions').regler(ZAMANI.parc[0], ZAMANI.parc[1], ZAMANI.parcRayon, ZAMANI.plateauY, villes)
  } catch (err) { console.warn('[Atheria Zamani] apparitions : filtre du mod absent (' + err + ')') }
}
zamaniReglerApparitions()
ServerEvents.loaded(event => zamaniReglerApparitions())

function zamaniTirerParc() {
  var total = 0
  ZAMANI_PARC.forEach(g => { total += g[1] })
  var r = Math.random() * total
  for (var i = 0; i < ZAMANI_PARC.length; i++) { r -= ZAMANI_PARC[i][1]; if (r <= 0) return ZAMANI_PARC[i] }
  return ZAMANI_PARC[0]
}

function zamaniPeuplerParc(server) {
  var DE = Java.loadClass('net.vit.jurassicreborn.common.entities.DinosaurEntity')
  var AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  var HM = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
  var level = server.overworld(), dansParc = 0
  level.getEntities().forEach(m => { if (m.tags.contains('atheria_parc')) dansParc++ })
  server.players.forEach(p => {
    if (dansParc >= ZAMANI.parcTotal || p.level != level || p.isCreative() || p.isSpectator()) return
    if (zamaniDistanceParc(p.x, p.z) > ZAMANI.parcRayon * 0.6) return
    var autour = level.getEntitiesOfClass(DE, new AABB(p.x - 64, p.y - 32, p.z - 64, p.x + 64, p.y + 32, p.z + 64)).size()
    if (autour >= ZAMANI.parcMax) return
    var g = zamaniTirerParc(), n = g[2] + Math.floor(Math.random() * (g[3] - g[2] + 1))
    var a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 24
    var cx = p.x + Math.cos(a) * d, cz = p.z + Math.sin(a) * d
    for (var i = 0; i < n; i++) {
      var x = Math.floor(cx + (Math.random() - 0.5) * 10), z = Math.floor(cz + (Math.random() - 0.5) * 10)
      if (!level.hasChunk(x >> 4, z >> 4)) continue
      var y = level.getHeight(HM.MOTION_BLOCKING_NO_LEAVES, x, z)
      if (level.getBlock(x, y - 1, z).id == 'minecraft:water') continue
      var mob = level.createEntity('jurassicreborn:' + g[0])
      if (mob == null) continue
      mob.setPosition(x + 0.5, y, z + 0.5)
      mob.addTag('atheria_parc')
      mob.spawn()
      // créés par le script, ils naîtraient bébés : adultes (80 à 100 % de leur croissance)
      try { mob.setAge(Math.floor(mob.getDinosaur().getMaximumAge() * (0.8 + Math.random() * 0.2))) } catch (err) {}
      dansParc++
    }
  })
}

// les animaux du parc loin de tout joueur repartent (les créatures ne disparaissent pas d'elles-mêmes)
function zamaniNettoyerParc(server) {
  var level = server.overworld()
  level.getEntities().forEach(m => {
    if (!m.tags.contains('atheria_parc') || !m.isAlive()) return
    try { if (m.getOwner() != null) { m.removeTag('atheria_parc'); return } } catch (e) {}
    var proche = false
    server.players.forEach(p => { if (p.level == level && p.distanceToEntity(m) < 128) proche = true })
    if (!proche) m.discard()
  })
}

// ---------------------------------------------------------------- bestiaire : ce que le joueur voit
function zamaniRegarder(p) {
  var DE = Java.loadClass('net.vit.jurassicreborn.common.entities.DinosaurEntity')
  var AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  var r = ZAMANI.vuDistance
  var liste = p.level.getEntitiesOfClass(DE, new AABB(p.x - r, p.y - r, p.z - r, p.x + r, p.y + r, p.z + r))
  if (liste.isEmpty()) return
  var vues = zamaniVues(p), regard = p.getLookAngle()
  for (var i = 0; i < liste.size(); i++) {
    var d = liste.get(i), id = ('' + d.getEncodeId()).replace('jurassicreborn:', '')
    if (vues.indexOf(id) >= 0 || !zamaniEspece(id) || d.isCarcass()) continue
    var dx = d.x - p.x, dy = d.y + d.getBbHeight() / 2 - p.getEyeY(), dz = d.z - p.z, n = Math.sqrt(dx * dx + dy * dy + dz * dz)
    if (n < 0.1 || (dx * regard.x() + dy * regard.y() + dz * regard.z()) / n < 0.8 || !p.hasLineOfSight(d)) continue
    zamaniNoter(p, id)
    return
  }
}

ServerEvents.tick(event => {
  var server = event.server
  zamaniEtat.tick++
  if (zamaniEtat.tick % ZAMANI.vuPeriode == 7) server.players.forEach(p => { if (!p.isSpectator()) zamaniRegarder(p) })
  if (zamaniEtat.tick % 40 == 21) server.players.forEach(p => {
    // sérum : les spores ne prennent pas
    if (atheriaAEffet(p, 'atheria:immunite_zamani')) atheriaOterEffet(p, 'spore:mycelium_ef')
  })
  if (zamaniEtat.tick % ZAMANI.parcPeriode == 300) zamaniPeuplerParc(server)
  if (zamaniEtat.tick % 6000 == 3100) zamaniNettoyerParc(server)
})

// ---------------------------------------------------------------- apprivoisement (événements du mod atheria_zamani)
NativeEvents.onEvent('fr.atheria.zamani.ApprivoiseEvent', event => {
  try {
    var p = event.getPlayer(), d = event.getDinosaur(), id = ('' + d.getEncodeId()).replace('jurassicreborn:', '')
    d.removeTag('atheria_parc')
    zamaniNoter(p, id)
    routeXp(p, 30)
    atheriaContratsAvancer(p, 'zamani', c => c[3] == 'apprivoiser', 1)
  } catch (err) { console.warn('[Atheria Zamani] apprivoisé : ' + err) }
})

// Les messages du mod passent par le HUD : icône, texte court, barre de confiance
var ZAMANI_AVIS = {
  endormir: ['jurassicreborn:dart_gun', 'Trop dangereux éveillé. Endors-le d\'abord avec une fléchette tranquillisante.', 'rouge'],
  agite: ['', 'Il est trop agité pour manger dans ta main. Attends qu\'il se calme.', 'ambre'],
  autre: ['', 'Il se méfie : quelqu\'un d\'autre a commencé à l\'apprivoiser.', 'ambre'],
  pas_monture: ['minecraft:saddle', 'Trop petit pour être monté.', 'ambre'],
  pas_a_toi: ['minecraft:saddle', 'Il ne se laisse monter que par celui qui l\'a apprivoisé.', 'rouge'],
  trop_jeune: ['minecraft:saddle', 'Trop jeune pour porter quelqu\'un. Laisse-le grandir.', 'ambre'],
  sang: ['atheria:sang_zamani', 'Une fiole de sang de Zamani. Les Goblini paient bien, et le sérum en demande 2.', 'vert'],
  sang_eveille: ['jurassicreborn:empty_syringe', 'Il ne se laissera pas piquer éveillé. Endors-le d\'abord.', 'rouge'],
  sang_deja: ['jurassicreborn:empty_syringe', 'Déjà piqué aujourd\'hui. Trouve-en un autre.', 'ambre']
}
NativeEvents.onEvent('fr.atheria.zamani.AvisEvent', event => {
  try {
    var p = event.getPlayer(), d = event.getDinosaur(), cle = '' + event.getKey()
    var e = zamaniEspece(d.getEncodeId()), nom = e ? e[1] : 'Zamani'
    if (cle == 'confiance') {
      atheriaHudAction(p, '' + p.mainHandItem.id, nom + ' : confiance ' + event.getValue() + '/' + event.getTotal(), 'vert', event.getValue() / event.getTotal())
    } else if (cle == 'apprivoise') {
      atheriaHudBanniere(p, 'quete', 'Zamani apprivoisé', nom, e && e[5] ? 'Il te suit. Selle en main, clic droit pour monter ; il va où tu regardes. Accroupis-toi pour descendre.' : 'Il te suit. Clic droit main vide pour lui donner des ordres.')
    } else {
      var a = ZAMANI_AVIS[cle]
      if (!a) return
      if (cle == 'sang') {
        zamaniNoter(p, ('' + d.getEncodeId()).replace('jurassicreborn:', ''))
        atheriaContratsAvancer(p, 'zamani', c => c[3] == 'sang', 1)
      }
      atheriaHudAction(p, a[0], a[1], a[2])
    }
    event.setShown()
  } catch (err) { console.warn('[Atheria Zamani] avis : ' + err) }
})

// ---------------------------------------------------------------- prise de sang (Goblini)
// La piqûre elle-même est dans le mod atheria_zamani (seringue vide de Jurassic Reborn sur un Zamani endormi) :
// ici on n'en reçoit que l'avis ('sang', 'sang_eveille', 'sang_deja').

// ---------------------------------------------------------------- mort d'un Zamani : contrats, trophées, braconnage
function zamaniBraconnage(p, raison) {
  var server = p.server, d = p.persistentData, maintenant = Date.now()
  var liste = String(d.getString('atheria_braconnage') || '').split(',').filter(t => t && maintenant - Number(t) < ZAMANI.braconFenetre)
  liste.push(String(maintenant))
  d.putString('atheria_braconnage', liste.join(','))
  if (liste.length < ZAMANI.braconSeuil) {
    atheriaHudAction(p, 'atheria:trophee_zamani', raison + ' Les Goblini l\'ont su. La prochaine fois, ils paieront pour ta tête.', 'rouge')
    return
  }
  var avant = typeof atheriaPrimeLue == 'function' ? atheriaPrimeLue(p) : 0
  var prime = Math.min(ZAMANI.braconMax, avant > 0 ? avant + ZAMANI.braconParActe : ZAMANI.braconPrime)
  d.putInt('atheria_prime', prime)
  d.putLong('atheria_prime_fin', maintenant + ZAMANI.braconDuree)
  p.addTag('atheria_recherche')
  atheriaHudRadioTous(server, 'primes', '« Skipoutchou paie ' + prime + ' bons CAF pour ' + p.username + '. Il massacre les Zamani. »')
  atheriaHudBanniere(p, 'danger', 'Braconnage', 'Les Goblini mettent ta tête à prix', prime + ' bons CAF. Hodina FM donne ta position toutes les 5 minutes pendant 2 heures.')
  if (typeof atheriaJournal === 'function') atheriaJournal(server, 'atheria:trophee_zamani', p.username + ' est recherché pour braconnage : ' + prime + ' bons CAF.', 'rouge')
}

// Jurassic Reborn laisse une carcasse au lieu de faire mourir l'animal : on compte l'abattage quand il tombe à 0 PV
// (ou devient carcasse), une seule fois par animal, que l'événement de mort arrive ou non.
function zamaniAbattu(d, p) {
  if (d.persistentData.getBoolean('AtheriaAbattu')) return
  d.persistentData.putBoolean('AtheriaAbattu', true)
  var id = '' + d.getEncodeId(), e = zamaniEspece(id)
  zamaniNoter(p, id.replace('jurassicreborn:', ''))
  var adulte = true, endormi = false, proprio = null
  try { adulte = d.getAgePercentage() >= 75; endormi = d.isSleeping() && d.tranqed; proprio = d.getOwner() } catch (err) {}
  // PAF : un carnivore abattu près d'une route
  if (e && e[3] == 'AGGRESSIVE' && e[2] == 'terre') {
    var route = false
    try { route = routeSurRoute(d) || routeSurRoute(p) } catch (err) {}
    if (route) atheriaContratsAvancer(p, 'zamani', c => c[3] == 'route', 1)
  }
  // trophée des grands animaux adultes (Eniy les rachète cher)
  if (e && adulte && (e[3] == 'AGGRESSIVE' || e[4] >= 50) && (e[3] == 'AGGRESSIVE' || Math.random() < 0.5)) d.spawnAtLocation(Item.of('atheria:trophee_zamani'))
  // braconnage (la Reine de la soirée live n'en est pas)
  if (d.tags.contains('atheria_reine')) return
  var raison = null
  if (proprio != null && !proprio.equals(p.uuid)) raison = 'Tu as abattu le Zamani d\'un autre survivant.'
  else if (proprio == null && endormi) raison = 'Abattre un Zamani endormi, c\'est du braconnage.'
  else if (proprio == null && zamaniDistanceParc(d.x, d.z) < ZAMANI.reserveRayon) raison = 'Tu chasses dans la réserve de Zamani.'
  if (raison) zamaniBraconnage(p, raison)
}

// le coup qui abat (mod atheria_zamani : Jurassic Reborn change l'animal en carcasse sans événement de mort)
NativeEvents.onEvent('fr.atheria.zamani.AbattuEvent', event => {
  try {
    var p = event.getPlayer()
    if (p) zamaniAbattu(event.getDinosaur(), p)
  } catch (err) { console.warn('[Atheria Zamani] abattu : ' + err) }
})

// sans carcasse (réglage de Jurassic Reborn, ou /kill) : la mort normale
EntityEvents.death(event => {
  var d = event.entity
  if (('' + d.getEncodeId()).indexOf('jurassicreborn:') != 0) return
  var src = event.source, p = src ? src.player : null
  if (p && p.isPlayer()) zamaniAbattu(d, p)
})

// ---------------------------------------------------------------- sérum Zamani
ItemEvents.foodEaten('atheria:serum_zamani', event => {
  var p = event.player
  if (!p) return
  p.potionEffects.add('atheria:immunite_zamani', 12000, 0, false, true)
  atheriaOterEffet(p, 'spore:mycelium_ef')
  atheriaHudAction(p, 'atheria:serum_zamani', 'Le sang de Zamani coule en toi : 10 minutes sans spores, sans gaz, sans air toxique.', 'vert')
})

ServerEvents.recipes(event => {
  event.shapeless('atheria:serum_zamani', ['2x atheria:sang_zamani', 'atheria:antifongique', 'minecraft:glass_bottle']).id('atheria:serum_zamani')
  // la selle se coud (il n'y en a presque pas sur la carte) : cuir, ficelle, fer
  event.shaped('minecraft:saddle', ['CCC', 'F F', 'I I'], { C: 'minecraft:leather', F: 'minecraft:string', I: 'minecraft:iron_ingot' }).id('atheria:selle')
})

// ---------------------------------------------------------------- fléchettes : dire ce qui se passe
// Bêta 20/12 « les fléchettes tranquillisantes ne fonctionnent pas ou je ne sais pas comment les utiliser ». Le mod endort
// bien (100 s environ) mais ne dit rien : touché, raté et chargeur vide sont maintenant annoncés, avec la suite à faire.
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.ProjectileImpactEvent', event => {
  try {
    var f = event.getProjectile()
    if (f.level.isClientSide() || ('' + f.type) != 'jurassicreborn:tranquilizer_dart') return
    var p = f.getOwner()
    if (!p || !p.isPlayer()) return
    var r = event.getRayTraceResult(), t = ('' + r.getType()) == 'ENTITY' ? r.getEntity() : null
    var e = t ? zamaniEspece(t.type) : null
    // revue du 20/12 (banc) : une seule fléchette qui touche annonçait « Raté » 2 fois puis « Touché » (le mod signale aussi
    // les herbes traversées). Un seul message par fléchette : « Touché » tout de suite, « Raté » une demi-seconde après
    // si elle n'a rien endormi entre-temps.
    // (la fléchette plantée au sol signale son choc à chaque tick : sans cette marque, « Raté » revenait sans fin)
    var marque = f.persistentData
    if (marque.getBoolean('atheria_dit')) return
    if (!e) {
      if (marque.getBoolean('atheria_vol')) return
      marque.putBoolean('atheria_vol', true)
      var autre = !!t
      p.server.scheduleInTicks(10, () => {
        if (marque.getBoolean('atheria_dit')) return
        marque.putBoolean('atheria_dit', true)
        atheriaHudAction(p, 'jurassicreborn:dart_tranquilizer', autre ? 'Ça n\'endort que les Zamani.' : 'Raté. La fléchette retombe vite : vise un peu au-dessus, à moins de 20 blocs.', 'ambre')
      })
      return
    }
    marque.putBoolean('atheria_dit', true)
    var nom = e[1]
    p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:entity.arrow.hit_player player @s ~ ~ ~ 0.6 1.4')
    atheriaHudAction(p, 'jurassicreborn:dart_tranquilizer', 'Touché : ' + nom + ' s\'endort pour 1 min 30 environ. Approche et nourris-le à la main (' + (e[3] == 'AGGRESSIVE' ? 'viande' : 'plantes') + ') : ' + zamaniRepas(e) + ' repas.', 'vert')
  } catch (err) { console.warn('[Atheria Zamani] fléchette : ' + err) }
})
ItemEvents.rightClicked('jurassicreborn:dart_gun', event => {
  var p = event.player
  if (p.level.isClientSide() || p.isCreative()) return
  var a = false
  var inv = p.getInventory()
  for (var i = 0; i < inv.getContainerSize() && !a; i++) { var id = '' + inv.getItem(i).id; if (id.indexOf('jurassicreborn:dart_') == 0 && id != 'jurassicreborn:dart_gun') a = true }
  if (!a) atheriaHudAction(p, 'jurassicreborn:dart_tranquilizer', 'Chargeur vide : garde des fléchettes tranquillisantes dans ton sac, le pistolet les prend tout seul.', 'rouge')
})

// ---------------------------------------------------------------- bébés Zamani
// Bêta 20/12 « les bébés dinosaures sont trop petits et font trop mal pour leur taille (impossible à toucher) ».
// Leurs coups suivent leur croissance (un bébé à 10 % frappe à 25 % de l'adulte, puis jusqu'à 100 % à l'âge adulte) et,
// tant qu'ils ont moins de la moitié de leur croissance, ils sont dessinés et touchés plus grands (taille x1,6 à x1).
var ZAMANI_BEBE = { tailleMax: 1.6, id: null }
function zamaniCroissance(m) {
  try { return Math.max(0, Math.min(100, m.getAgePercentage())) / 100 } catch (e) { return 1 }
}
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  try {
    var a = event.getSource().actual
    if (!a || a.level.isClientSide() || ('' + a.type).indexOf('jurassicreborn:') != 0) return
    var c = zamaniCroissance(a)
    if (c < 1) event.setAmount(event.getAmount() * Math.max(0.25, Math.min(1, 0.25 + (c - 0.1) * 0.83)))
  } catch (err) { }
})
function zamaniBebesTaille(server) {
  try {
    if (!ZAMANI_BEBE.id) ZAMANI_BEBE.id = Java.loadClass('net.minecraft.resources.ResourceLocation').parse('atheria:bebe_zamani')
    var Attrs = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
    var AM = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
    var OP = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
    server.overworld().getEntities().forEach(m => {
      if (('' + m.type).indexOf('jurassicreborn:') != 0 || !m.isAlive() || !m.isLiving()) return
      var inst = m.getAttribute(Attrs.SCALE)
      if (!inst) return
      var c = zamaniCroissance(m), bonus = c < 0.5 ? (ZAMANI_BEBE.tailleMax - 1) * (1 - c / 0.5) : 0
      bonus = Math.round(bonus * 10) / 10
      var avant = inst.getModifier(ZAMANI_BEBE.id)
      if ((avant ? avant.amount() : 0) == bonus) return
      inst['removeModifier(net.minecraft.resources.ResourceLocation)'](ZAMANI_BEBE.id)
      if (bonus > 0) inst.addPermanentModifier(new AM(ZAMANI_BEBE.id, bonus, OP.ADD_MULTIPLIED_BASE))
    })
  } catch (err) { console.warn('[Atheria Zamani] bébés : ' + err) }
}
ServerEvents.tick(event => { if (event.server.tickCount % 200 == 117) zamaniBebesTaille(event.server) })
