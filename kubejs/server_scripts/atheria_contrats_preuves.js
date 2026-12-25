// Atheria - les derniers contrats « case à cocher » se prouvent en jouant (essai des quêtes annexes, 25/12).
// Ces 5 contrats se répètent chaque jour et n'avaient qu'une case dans le livre : un clic, sans rien faire, donnait la
// récompense tous les jours (bons, trousse, aura). Leurs cases sont devenues des tâches « custom » (le joueur ne peut
// plus cliquer) que ce script valide quand c'est vraiment fait. Même méthode que atheria_quetes_preuves.js.
//  - PAF : Contrôle CAF : trouver le fraudeur parmi 3 dossiers, chez Rayek (brigadier_rayek.json), 3 lots qui tournent chaque jour.
//  - Passeurs : Traversée de nuit : quitter le district de Longoni de nuit et atteindre le Refuge de Coconi avant le jour.
//  - Pêcheurs du Sud : La mer se souvient : 3 marques relevées sur des plages éloignées d'au moins 300 blocs.
//  - Enfants du Choléra : Les Dormeurs : observer 5 Chimiks de près, accroupi, sans être repéré ; en tuer un remet à 0.
//  - Eniy : Info contre info : lui montrer une archive qu'il n'a pas vue ; il dit où chercher une archive qui manque.
// Le colis d'Eniy et des Passeurs (« tu le perds si tu meurs ») tombe là où le porteur meurt : un autre peut le ramasser.
var CPREUVES = {
  caf: '23C22495B881D045',
  traversee: { tache: '0E274C026E89169C', depart: [2330, -3120, 2640, -2920], refuge: [-1010, -860, 48] },
  mer: { tache: '4FB88A90AAECA7EB', marques: 3, ecart: 300 },
  dormeurs: { tache: '278C7E17079F26FA', nombre: 5, rayon: 8, secondes: 3 },
  info: '16A165A2459B8693',
  // où chercher une archive : [numéro, x, z, lieu]. Les archives données par l'histoire n'y sont pas, celles des
  // fins de saison non plus (39, 40) ; les autres se trouvent au hasard dans les coffres (atheria_butin.js).
  pistes: [
    ['02', 2556, -3067, 'dans le district de Longoni'], ['04', 2375, -3058, 'au QG de la PAF'],
    ['05', 2105, -2752, 'au hameau'], ['21', 2135, -2752, 'au hameau'],
    ['20', 2502, -2997, 'à la station Bancoul, sous Longoni'], ['37', 2555, -2940, 'au guichet de la CAF'],
    ['09', 1616, -48, 'dans les bois autour du péage'], ['03', -1049, 1206, 'à la station radio de la route du Bénara'],
    ['38', -1048, 1207, 'à la station radio de la route du Bénara'], ['29', -2040, 1320, 'tout en haut de la tour du relais'],
    ['13', -3712, 1055, 'au bunker du relais'], ['33', 487, -4824, 'au bunker de commandement de la PAF'],
    ['30', 4177, -498, 'au campus Somaco'], ['32', 4200, -621, 'au campus Somaco'], ['15', 4200, -620, 'au campus Somaco'],
    ['16', 4175, -662, 'au campus Somaco'], ['17', 4256, -677, 'au campus Somaco'], ['18', 4175, -682, 'au campus Somaco'],
    ['19', 4200, -608, 'au campus Somaco']
  ],
  ouvertes: {}
}

// nuit Minecraft : de 13000 à 23000 ; le numéro reste le même de part et d'autre de minuit
function cpNuit(p) {
  var t = Number(p.level.getDayTime())
  var h = t % 24000
  return h >= 13000 && h < 23000 ? Math.floor((t + 11000) / 24000) : -1
}

// --- PAF : Contrôle CAF (bon choix dans le dialogue de Rayek) ; Eniy : Info contre info
ServerEvents.commandRegistry(event => {
  var { commands: C, arguments: A } = event
  event.register(C.literal('atheria_preuve').requires(s => s.hasPermission(2))
    .then(C.argument('cle', A.STRING.create(event)).then(C.argument('joueur', A.PLAYER.create(event)).executes(ctx => {
      var cle = String(A.STRING.getResult(ctx, 'cle')), p = A.PLAYER.getResult(ctx, 'joueur')
      if (cle == 'controle_caf') return preuvesValider(p, CPREUVES.caf, 'atheria:carte_caf', 'Contrôle CAF : le fraudeur est démasqué.') ? 1 : 0
      if (cle == 'eniy_archive') return cpInfoEniy(p) ? 1 : 0
      return 0
    }))))
})

function cpNumeroArchive(id) { var m = /^atheria:archive_(\d\d)$/.exec(String(id)); return m ? m[1] : null }

// archives sur le joueur qu'Eniy n'a pas encore vues
function cpArchivesNeuves(p) {
  var vues = String(p.persistentData.getString('atheria_archives_eniy') || '').split(',').filter(x => x), r = []
  var inv = p.inventory
  for (var i = 0; i < inv.getContainerSize(); i++) {
    var n = cpNumeroArchive(inv.getItem(i).id)
    if (n && vues.indexOf(n) < 0 && r.indexOf(n) < 0) r.push(n)
  }
  return r
}

// le joueur a-t-il déjà eu cette archive ? (une de ses tâches de quête finie, ou sur lui)
function cpArchiveEue(p, n) {
  var id = 'atheria:archive_' + n
  var inv = p.inventory
  for (var i = 0; i < inv.getContainerSize(); i++) if (String(inv.getItem(i).id) == id) return true
  try {
    var J = preuvesJ(), td = J.TD.get(p), l = (typeof SECOURS != 'undefined' && SECOURS.taches[id]) || []
    for (var i = 0; i < l.length; i++) {
      var t = J.SQF.INSTANCE.getTask(J.QOB.parseCodeString(l[i][0]))
      if (t && td && td.isCompleted(t)) return true
    }
  } catch (e) { }
  return false
}

function cpDirection(dx, dz) {
  var a = Math.atan2(dx, -dz) * 180 / Math.PI
  var noms = ['le nord', 'le nord-est', 'l\'est', 'le sud-est', 'le sud', 'le sud-ouest', 'l\'ouest', 'le nord-ouest']
  return noms[((Math.round(a / 45) % 8) + 8) % 8]
}

// pas de piste derrière une zone encore fermée par l'histoire (Petite-Terre, Somaco, CHM...)
function cpPisteOuverte(p, x, z) {
  if (typeof ZONES_HISTOIRE == 'undefined') return true
  return ZONES_HISTOIRE.every(zo => zo.hors || !zo.boites.some(o => x >= Math.min(o[0], o[3]) && x <= Math.max(o[0], o[3]) && z >= Math.min(o[2], o[5]) && z <= Math.max(o[2], o[5])) || atheriaZoneOuverte(zo, p))
}

function cpInfoEniy(p) {
  if (!preuvesTache(p, CPREUVES.info)) return false
  var neuves = cpArchivesNeuves(p)
  if (!neuves.length) { atheriaHudRadio(p, 'eniy', 'Celle-là je l\'ai déjà vue. Ramène-moi du neuf.', 'Eniy :'); return false }
  var d = p.persistentData, vues = String(d.getString('atheria_archives_eniy') || '').split(',').filter(x => x)
  vues.push(neuves[0])
  d.putString('atheria_archives_eniy', vues.join(','))
  preuvesValider(p, CPREUVES.info, 'atheria:archive_' + neuves[0], 'Info contre info : Eniy a lu l\'archive ' + Number(neuves[0]) + '.')
  // la piste : l'archive manquante la plus proche
  var best = null
  CPREUVES.pistes.forEach(c => {
    if (cpArchiveEue(p, c[0]) || !cpPisteOuverte(p, c[1], c[2])) return
    var dist = Math.hypot(c[1] - p.x, c[2] - p.z)
    if (!best || dist < best.dist) best = { c: c, dist: dist }
  })
  var texte = best
    ? 'L\'archive ' + Number(best.c[0]) + ', cherche ' + best.c[3] + '. C\'est vers ' + cpDirection(best.c[1] - p.x, best.c[2] - p.z) + ', à ' + Math.max(100, Math.round(best.dist / 100) * 100) + ' m d\'ici.'
    : 'Les autres traînent au fond des coffres. Faut fouiller, y a pas de secret.'
  atheriaHudRadio(p, 'eniy', texte, 'Eniy :')
  return true
}

// --- les Dormeurs : un Chimik tué remet les observations à 0
EntityEvents.death('spore:braiomil', event => {
  var src = event.source, p = src ? src.player : null
  if (!p || !p.isPlayer() || !preuvesTache(p, CPREUVES.dormeurs.tache)) return
  // le compte est noté dans les données du joueur (une tâche « custom » n'a qu'une étape dans le livre)
  if (p.persistentData.getString('atheria_dormeurs')) {
    p.persistentData.remove('atheria_dormeurs')
    atheriaHudAction(p, 'atheria:cendre_grise', 'Les Enfants voulaient des observations, pas un cadavre. Les Dormeurs : tout est à refaire.', 'rouge')
  }
})

function cpDormeurs(p) {
  var c = CPREUVES.dormeurs, k = preuvesTache(p, c.tache)
  if (!k || !p.isCrouching()) return
  var d = p.persistentData, vus = String(d.getString('atheria_dormeurs') || '').split(',').filter(x => x)
  var proches = p.level.getEntitiesWithin(p.getBoundingBox().inflate(c.rayon)).filter(e => String(e.type) == 'spore:braiomil' && e.isAlive())
  if (!proches.length) return
  var suivi = CPREUVES.ouvertes[p.username] || (CPREUVES.ouvertes[p.username] = {})
  proches.forEach(e => {
    var id = String(e.stringUuid)
    if (vus.indexOf(id) >= 0) return
    var cible = null
    try { cible = e.getTarget() } catch (x) { }
    if ((cible && cible.isPlayer && cible.isPlayer()) || !p.hasLineOfSight(e)) { suivi[id] = 0; return }
    suivi[id] = (suivi[id] || 0) + 1
    if (suivi[id] < c.secondes) return
    delete suivi[id]
    vus.push(id)
    d.putString('atheria_dormeurs', vus.join(','))
    var n = vus.length
    if (n >= c.nombre) {
      d.remove('atheria_dormeurs')
      preuvesValider(p, c.tache, 'atheria:cendre_grise', 'Les Dormeurs : 5 Chimiks observés sans un bruit.')
    } else {
      atheriaHudAction(p, 'atheria:cendre_grise', 'Chimik observé : ' + n + ' / ' + c.nombre + '. Reste accroupi, il ne t\'a pas entendu.', 'vert', n / c.nombre)
    }
  })
}

// --- la mer se souvient : 3 plages éloignées
function cpMer(p) {
  var c = CPREUVES.mer, k = preuvesTache(p, c.tache)
  if (!k) return
  var b = ''
  try { b = String(p.level.getBiome(p.blockPosition()).unwrapKey().get().location()) } catch (e) { return }
  if (b != 'minecraft:beach') return
  var d = p.persistentData, pts = String(d.getString('atheria_marques') || '').split(';').filter(x => x)
  var x = Math.floor(p.x), z = Math.floor(p.z)
  if (!pts.every(s => { var q = s.split(','); return Math.hypot(x - Number(q[0]), z - Number(q[1])) >= c.ecart })) return
  pts.push(x + ',' + z)
  if (pts.length >= c.marques) {
    d.remove('atheria_marques')
    preuvesValider(p, c.tache, 'minecraft:compass', 'La mer se souvient : 3 marques relevées. Les Pêcheurs du Sud savent où passer.')
  } else {
    d.putString('atheria_marques', pts.join(';'))
    atheriaHudAction(p, 'minecraft:compass', 'Marque de navigation relevée : ' + pts.length + ' / ' + c.marques + '. La suivante est plus loin sur la côte, à 300 m au moins.', 'vert', pts.length / c.marques)
  }
}

// --- traversée de nuit : départ du district de nuit, arrivée au Refuge la même nuit
function cpTraversee(p) {
  var c = CPREUVES.traversee
  if (String(p.level.dimension) != 'minecraft:overworld' || !preuvesTache(p, c.tache)) return
  var d = p.persistentData, nuit = cpNuit(p), z = c.depart
  if (p.x >= z[0] && p.x <= z[2] && p.z >= z[1] && p.z <= z[3]) {
    if (nuit >= 0 && d.getInt('atheria_traversee_nuit') != nuit + 1) {
      d.putInt('atheria_traversee_nuit', nuit + 1)
      atheriaHudAction(p, 'minecraft:lantern', 'Traversée de nuit : le Refuge de Coconi, avant le lever du jour. Un véhicule aide.', 'ambre')
    }
    return
  }
  var r = c.refuge, dx = p.x - r[0], dz = p.z - r[1]
  if (dx * dx + dz * dz > r[2] * r[2] || !d.contains('atheria_traversee_nuit')) return
  var partie = d.getInt('atheria_traversee_nuit') - 1
  d.remove('atheria_traversee_nuit')
  if (nuit >= 0 && nuit == partie) preuvesValider(p, c.tache, 'minecraft:lantern', 'Traversée de nuit réussie : la route de Longoni à Coconi est ouverte.')
  else atheriaHudAction(p, 'minecraft:lantern', 'Trop tard : le jour s\'est levé avant ton arrivée. La traversée se refait une autre nuit.', 'rouge')
}

// --- tags lus par les dialogues : q_controle_caf (Rayek), r_info_eniy (Eniy, une archive neuve sur soi)
function cpTags(p) {
  var caf = !!preuvesTache(p, CPREUVES.caf), info = !!preuvesTache(p, CPREUVES.info) && cpArchivesNeuves(p).length > 0
  if (caf != p.tags.contains('q_controle_caf')) caf ? p.addTag('q_controle_caf') : p.removeTag('q_controle_caf')
  if (info != p.tags.contains('r_info_eniy')) info ? p.addTag('r_info_eniy') : p.removeTag('r_info_eniy')
  // les dossiers de Rayek changent chaque jour (3 lots, dialogue brigadier_rayek.json)
  var lot = Math.floor(Date.now() / 86400000) % 3
  for (var i = 1; i < 3; i++) if ((lot == i) != p.tags.contains('caf_lot_' + i)) lot == i ? p.addTag('caf_lot_' + i) : p.removeTag('caf_lot_' + i)
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 20 != 9 || server.players.isEmpty()) return
  var lent = server.tickCount % 100 == 9
  server.players.forEach(p => {
    if (p.isSpectator() || !p.isAlive()) return
    try {
      cpDormeurs(p)
      if (lent) { cpMer(p); cpTraversee(p); cpTags(p) }
    } catch (e) { console.error('[CPREUVES] ' + p.username + ' : ' + e) }
  })
})

// --- le colis tombe là où son porteur meurt (keepInventory garde tout le reste)
EntityEvents.death('minecraft:player', event => {
  var p = event.entity, inv = p.inventory, n = 0
  for (var i = 0; i < inv.getContainerSize(); i++) {
    var st = inv.getItem(i)
    if (String(st.id) != 'atheria:colis') continue
    n += st.getCount()
    // une entité objet posée à la main : popItem suit la règle doTileDrops, coupée sur la carte protégée
    var e = p.level.createEntity('minecraft:item')
    e.setItem(st.copy())
    e.setPosition(p.x, p.y + 0.5, p.z)
    e.setPickUpDelay(40)
    e.spawn()
    try { e.mergeNbt({ Age: -18000 }) } catch (x) { } // 20 min au sol au lieu de 5
    st.setCount(0)
  }
  if (n) {
    p.persistentData.putBoolean('atheria_colis_perdu', true)
    console.info('[CPREUVES] ' + p.username + ' meurt : colis laissé en ' + Math.floor(p.x) + ' ' + Math.floor(p.y) + ' ' + Math.floor(p.z))
  }
})

PlayerEvents.respawned(event => {
  var p = event.player
  if (!p.persistentData.getBoolean('atheria_colis_perdu')) return
  p.persistentData.remove('atheria_colis_perdu')
  atheriaHudAction(p, 'atheria:colis', 'Le colis est resté là où tu es tombé. Tu as 20 minutes pour le reprendre, si personne passe avant toi.', 'rouge')
})

// --- une communauté (survie) : la carte n'a qu'une vingtaine de villageois, regroupés hors des villes (relevé du 25/12) ;
// les convertir ne suffisait pas pour tout le serveur. Les gardes déjà postés dans les villes se rallient aussi : une
// ration offerte (clic droit, ration en main) à 3 gardes différents. La conversion d'un villageois compte toujours.
function cpRallier(p, e) {
  if (!preuvesTache(p, PREUVES.communaute.tache)) return false
  var deja = String(e.persistentData.getString('atheria_rallie') || '').split(',')
  if (deja.indexOf(p.username) >= 0) { atheriaHudAction(p, 'atheria:ration', 'Ce garde est déjà avec toi. Trouve-en un autre.', 'ambre'); return false }
  if (atheriaRetirer(p, 'atheria:ration', 1) != 1) return false
  deja.push(p.username)
  e.persistentData.putString('atheria_rallie', deja.filter(x => x).join(','))
  var n = p.persistentData.getInt('atheria_gardes_recrues') + 1
  p.persistentData.putInt('atheria_gardes_recrues', n)
  if (n >= PREUVES.communaute.gardes) preuvesValider(p, PREUVES.communaute.tache, 'minecraft:iron_sword', 'Une communauté : 3 gardes veillent sur le village.')
  else atheriaHudAction(p, 'minecraft:iron_sword', 'Garde rallié : ' + n + ' / ' + PREUVES.communaute.gardes + '. Il a pris ta ration.', 'vert', n / PREUVES.communaute.gardes)
  return true
}

ItemEvents.entityInteracted(event => {
  var p = event.player, e = event.target
  if (!p || !e || String(e.type) != 'guardvillagers:guard' || String(event.item.id) != 'atheria:ration') return
  if (cpRallier(p, e)) event.cancel()
})
