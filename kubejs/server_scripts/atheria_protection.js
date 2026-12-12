// Atheria - protection des villes, des lieux et des zones de quête (fil « Bloquer la triche et le grief », 01/12).
// La carte est gelée (gel 40107) : un joueur ne doit pas pouvoir l'abîmer pour les autres. Dans chaque zone protégée,
// toute hauteur, dans l'Overworld :
//  - on ne casse ni ne pose aucun bloc (sauf torches, sacs de couchage et hamacs, qu'on peut reprendre) ;
//  - pas de seau (ni vider, ni remplir), pas de briquet ni de boule de feu ;
//  - les explosions (grenades, roquettes, mines, creepers, TNT) blessent toujours, mais n'enlèvent aucun bloc ;
//  - les cadres, tableaux et supports d'armure du décor ne se cassent pas et ne se vident pas ;
//  - les mobs n'y cassent rien (portes des zombies, endermen) ;
//  - aucune revendication Open Parties and Claims : une revendication posée dans une zone est annulée dans les 30 s
//    (sinon un joueur pourrait fermer les coffres Lootr, les portes ou un PNJ de quête aux autres).
// Villes mortes (Mika 01/12, carte de choix « Oui dans les villes mortes ») : Kawéni, Sada, Dembéni, Chirongui,
// Mtsamboro, Handrema et Vahibé sont constructibles comme la nature (on s'y barricade, on y casse), mais on n'y revendique
// toujours rien : leurs avant-postes doivent rester prenables par tous.
// On peut toujours ouvrir les portes et les coffres, parler aux PNJ, conduire, se battre. Les joueurs en créatif (admin)
// ne sont pas touchés. Les balles qui cassent les vitres (TaCZ Tactical Breaching) et les zombies d'Improved Mobs
// qui cassent les portes sont arrêtés par le mod atheria_garde, qui lit les mêmes zones (atheriaProtegeA).
var PROTECTION = {
  marge: 8,
  // [nom, x1, z1, x2, z2], bornes comprises. Les 18 lieux de DECOUVERTES (atheria_decouvertes.js) sont ajoutés au chargement.
  zones: [
    ['hameau', 2384, -2786, 2444, -2726],
    ['chemin_rn1', 2418, -2957, 2535, -2725],
    ['longoni_enceinte', 2300, -3141, 2705, -2790],
    ['porte_rn1', 2440, -2960, 2535, -2913],
    ['phare', 2888, -2955, 2950, -2893],
    ['veilleurs', 2080, -2798, 2175, -2736],
    ['majicavo_large', 2215, -2220, 2600, -1810],
    ['barrage_coupeurs', 2532, -1866, 2579, -1819],
    ['mamoudzou_nord', 2600, -1700, 3010, -1452],
    ['chm', 2864, -1300, 2950, -1185],
    ['centre_inonde', 2968, -1252, 3095, -1125],
    ['jetee', 3056, -1472, 3119, -1441],
    ['quai_gt', 3030, -722, 3118, -659],
    ['quai_pt', 3235, -734, 3321, -672],
    ['crique', 3059, -159, 3135, -86],
    ['peage', 1571, -84, 1657, -11],
    ['ruines', 1009, -100, 1084, -29],
    ['goblini', -2178, -162, -2086, -65],
    ['coconi_large', -1120, -1100, -860, -770],
    ['radio_benara', -1072, 1184, -1025, 1247],
    ['labo7', -1856, -5152, -1761, -5057],
    ['bunker_paf', 433, -4873, 529, -4769],
    ['relais_tour', -2064, 1296, -2017, 1343],
    ['relais_mine', -1056, 2560, -993, 2623],
    ['relais_bunker', -3744, 1024, -3681, 1087],
    ['ice', 4448, 4624, 4543, 4719],
    ['ponton_pecheurs', 2430, 5025, 2543, 5208]
  ],
  // posables (et reprenables) dans une zone
  poseLibre: /^(minecraft:(torch|wall_torch|soul_torch|soul_wall_torch|lantern|soul_lantern)|simple_burnout_torch:.*|comforts:(sleeping_bag|hammock)_.*)$/,
  objetsInterdits: /^(minecraft:(.*_bucket|bucket|flint_and_steel|fire_charge)|create:.*_bucket)$/,
  objetsPermis: /^minecraft:milk_bucket$/,
  decor: /^minecraft:(item_frame|glow_item_frame|painting|armor_stand)$/,
  villesMortes: ['kaweni', 'sada', 'dembeni', 'chirongui', 'mtsamboro', 'handrema', 'vahibe'],
  index: null, avis: {}, claimsN: 0
}

function atheriaProtectionIndex() {
  if (PROTECTION.index) return PROTECTION.index
  var l = PROTECTION.zones.slice()
  try { (DECOUVERTES.lieux || []).forEach(z => l.push([z[0], z[2], z[3], z[4], z[5]])) } catch (e) {}
  var m = PROTECTION.marge
  // [nom, x1, z1, x2, z2, constructible]
  PROTECTION.index = l.map(z => [z[0], Math.min(z[1], z[3]) - m, Math.min(z[2], z[4]) - m, Math.max(z[1], z[3]) + m, Math.max(z[2], z[4]) + m,
    PROTECTION.villesMortes.indexOf(z[0]) >= 0])
  return PROTECTION.index
}

// nom de la zone protégée au point (x, z) de l'Overworld, ou null (les villes mortes constructibles n'en font pas partie)
// cache par tronçon (16x16) : appelée à chaque tick par chaque zombie (RemoveBlockGoal -> mobGriefing),
// on ne refait la boucle que pour les tronçons coupés par le bord d'une zone (test de charge 6/12)
var PROTECTION_TRONCONS = {}
function atheriaProtegeTroncon(cx, cz) {
  var cle = cx + ',' + cz, v = PROTECTION_TRONCONS[cle]
  if (v !== undefined) return v
  var l = atheriaProtectionIndex(), x1 = cx << 4, z1 = cz << 4, x2 = x1 + 15, z2 = z1 + 15
  v = 0
  for (var i = 0; i < l.length; i++) {
    var r = l[i]
    if (r[5]) continue
    if (x2 < r[1] || x1 > r[3] || z2 < r[2] || z1 > r[4]) continue
    if (x1 >= r[1] && x2 <= r[3] && z1 >= r[2] && z2 <= r[4]) { v = r[0]; break }
    v = 1
  }
  PROTECTION_TRONCONS[cle] = v
  return v
}
function atheriaProtegeA(dim, x, z) {
  if (('' + dim) != 'minecraft:overworld') return null
  var t = atheriaProtegeTroncon(Math.floor(x) >> 4, Math.floor(z) >> 4)
  if (t === 0) return null
  if (t !== 1) return t
  var l = atheriaProtectionIndex()
  for (var i = 0; i < l.length; i++) {
    var r = l[i]
    if (r[5]) continue
    if (x >= r[1] && x <= r[3] && z >= r[2] && z <= r[4]) return r[0]
  }
  return null
}

// les vrais joueurs en créatif ou spectateur passent (admin) ; les faux joueurs (Create, déployeurs) jamais
function atheriaProtectionLibre(p) {
  try {
    if (!p || !p.isPlayer()) return false
    if (('' + p.getClass().getName()).indexOf('FakePlayer') >= 0) return false
    return p.isCreative() || p.isSpectator()
  } catch (e) { return false }
}

function atheriaProtectionAvis(p, texte) {
  try {
    if (!p || !p.isPlayer() || !p.username) return
    var now = Date.now()
    if (PROTECTION.avis[p.username] && now - PROTECTION.avis[p.username] < 4000) return
    PROTECTION.avis[p.username] = now
    if (typeof atheriaHudAction == 'function') atheriaHudAction(p, 'minecraft:shield', texte, 'ambre')
  } catch (e) {}
}

function atheriaProtectionJournal(texte, joueur, pos) {
  if (typeof atheriaAdminJournal == 'function') atheriaAdminJournal('protection', texte, joueur, pos)
}

// vrai si ce bloc ne peut être ni cassé ni posé par cette entité (sert aussi au journal, pour ne pas noter un geste refusé)
function atheriaProtectionRefuse(p, b) {
  return !!atheriaProtegeA(b.level.dimension, b.x, b.z) && !atheriaProtectionLibre(p) && !PROTECTION.poseLibre.test('' + b.id)
}

BlockEvents.broken(event => {
  try {
    var b = event.block, p = event.player
    var zone = atheriaProtegeA(b.level.dimension, b.x, b.z)
    if (!zone || atheriaProtectionLibre(p)) return
    if (PROTECTION.poseLibre.test('' + b.id)) return
    atheriaProtectionAvis(p, 'Ici, on ne casse rien : ce lieu reste debout pour tout le monde.')
    atheriaProtectionJournal('voulait casser ' + b.id + ' (' + zone + ')', p && p.username ? p.username : '', { x: b.x, y: b.y, z: b.z, dim: b.level.dimension })
  } catch (e) { console.warn('[Atheria protection] casse : ' + e); return }
  event.cancel()
})

// Mika 6/12 : « en posant un bloc, il disparaît et ne revient pas dans l'inventaire ». Le serveur rend bien l'objet
// quand la pose est refusée, mais le client l'a déjà retiré de sa main et n'est pas prévenu : on lui renvoie
// tout l'inventaire au tick suivant.
function atheriaProtectionResync(p) {
  try {
    if (!p || !p.isPlayer() || !p.server) return
    p.server.scheduleInTicks(1, () => {
      try { p.inventoryMenu.sendAllDataToRemote(); p.containerMenu.sendAllDataToRemote() } catch (e) { }
    })
  } catch (e) { }
}

BlockEvents.placed(event => {
  try {
    var b = event.block, p = event.entity
    var zone = atheriaProtegeA(b.level.dimension, b.x, b.z)
    if (!zone || atheriaProtectionLibre(p)) return
    if (PROTECTION.poseLibre.test('' + b.id)) return
    atheriaProtectionAvis(p, 'Ici, on ne pose rien, sauf une torche ou un sac de couchage. Ta base, monte-la hors de l\'enceinte.')
    atheriaProtectionResync(p)
  } catch (e) { console.warn('[Atheria protection] pose : ' + e); return }
  event.cancel()
})

function atheriaProtectionObjet(p, item, x, z) {
  var id = '' + item.id
  if (!PROTECTION.objetsInterdits.test(id) || PROTECTION.objetsPermis.test(id)) return false
  if (atheriaProtectionLibre(p)) return false
  if (!atheriaProtegeA(p.level.dimension, x, z) && !atheriaProtegeA(p.level.dimension, p.x, p.z)) return false
  atheriaProtectionAvis(p, 'Pas de seau ni de feu ici : ce lieu reste comme il est.')
  atheriaProtectionResync(p)
  return true
}

BlockEvents.rightClicked(event => {
  try {
    if (!atheriaProtectionObjet(event.player, event.item, event.block.x, event.block.z)) return
  } catch (e) { return }
  event.cancel()
})

ItemEvents.rightClicked(event => {
  try {
    if (!atheriaProtectionObjet(event.player, event.item, event.player.x, event.player.z)) return
  } catch (e) { return }
  event.cancel()
})

// explosions : les dégâts restent, les blocs et le décor de la zone ne bougent pas
// priorité la plus basse : d'autres mods ajoutent des blocs à la liste (souffle élargi) avant nous
NativeEvents.onEvent(Java.loadClass('net.neoforged.bus.api.EventPriority').LOWEST, 'net.neoforged.neoforge.event.level.ExplosionEvent$Detonate', event => {
  try {
    var level = event.getLevel()
    if (level.isClientSide()) return
    var dim = level.dimension
    var liste = event.getAffectedBlocks(), garder = [], n = 0, zone = null
    for (var i = 0; i < liste.size(); i++) {
      var pos = liste.get(i), z = atheriaProtegeA(dim, pos.getX(), pos.getZ())
      if (z) { n++; zone = z } else garder.push(pos)
    }
    if (n > 0) { liste.clear(); garder.forEach(q => liste.add(q)) }
    var ents = event.getAffectedEntities(), gardes = []
    for (var j = 0; j < ents.size(); j++) {
      var e = ents.get(j)
      if (!(PROTECTION.decor.test('' + e.type) && atheriaProtegeA(dim, e.x, e.z))) gardes.push(e)
    }
    if (gardes.length < ents.size()) { ents.clear(); gardes.forEach(q => ents.add(q)) }
    if (n > 0) atheriaProtectionJournal('explosion arrêtée sur ' + n + ' blocs (' + zone + ')')
  } catch (e) { console.warn('[Atheria protection] explosion : ' + e) }
})

// cadres, tableaux, supports d'armure du décor : pas de coup, pas de clic
function atheriaProtectionDecor(event) {
  try {
    var cible = event.getTarget(), p = event.getEntity()
    if (!cible || !PROTECTION.decor.test('' + cible.type)) return
    if (!atheriaProtegeA(cible.level.dimension, cible.x, cible.z) || atheriaProtectionLibre(p)) return
    event.setCanceled(true)
    atheriaProtectionAvis(p, 'Ce décor fait partie du lieu, on n\'y touche pas.')
  } catch (e) {}
}
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.AttackEntityEvent', atheriaProtectionDecor)
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$EntityInteract', atheriaProtectionDecor)
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$EntityInteractSpecific', atheriaProtectionDecor)

// mobs (zombies qui cassent les portes, endermen, ravageurs) : rien dans les zones
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.EntityMobGriefingEvent', event => {
  try {
    var e = event.getEntity()
    if (e && atheriaProtegeA(e.level.dimension, e.x, e.z)) event.setCanGrief(false)
  } catch (x) {}
})

// Une calamité du mod Spore (Obusier, Assiégeant...) qui meurt laisse tomber des dizaines de blocs de biomasse, qui se
// posent et restent (constaté au banc le 12/12 : 97 blocs dans une rue de Longoni). Ce n'est ni une explosion ni du
// « mob griefing » : dans une zone protégée, ces blocs qui tombent n'apparaissent pas.
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.EntityJoinLevelEvent', event => {
  try {
    var e = event.getEntity()
    if (e.level.isClientSide() || ('' + e.type) != 'minecraft:falling_block') return
    if (('' + e.getBlockState()).indexOf('spore:') < 0) return
    if (atheriaProtegeA(e.level.dimension, e.x, e.z)) event.setCanceled(true)
  } catch (x) {}
})

// revendications Open Parties and Claims dans une zone : annulées (toutes les 30 s)
var PROTECTION_OPAC = null
var PROTECTION_SERVEUR_UUID = '00000000-0000-0000-0000-000000000000'
function atheriaProtectionClaims(server) {
  if (PROTECTION_OPAC === false) return
  try {
    if (!PROTECTION_OPAC) PROTECTION_OPAC = Java.loadClass('xaero.pac.common.server.api.OpenPACServerAPI')
    var api = PROTECTION_OPAC.get(server), claims = api.getServerClaimsManager()
    var dim = server.overworld().dimension, vus = {}
    atheriaProtectionIndex().forEach(r => {
      for (var cx = r[1] >> 4; cx <= r[3] >> 4; cx++) for (var cz = r[2] >> 4; cz <= r[4] >> 4; cz++) {
        var cle = cx + ',' + cz
        if (vus[cle]) continue
        vus[cle] = 1
        var c = claims.get(dim, cx, cz)
        if (c == null) continue
        var u = '' + c.getPlayerId()
        if (u == PROTECTION_SERVEUR_UUID) continue
        claims.unclaim(dim, cx, cz)
        PROTECTION.claimsN++
        var p = null
        server.players.forEach(q => { if (('' + q.uuid) == u) p = q })
        atheriaProtectionJournal('revendication annulée en ville : tronçon ' + cx + ' ' + cz + ' (' + r[0] + ') de ' + (p ? p.username : u))
        if (p && typeof atheriaHudAction == 'function')
          atheriaHudAction(p, 'minecraft:shield', 'Les villes et les lieux restent ouverts à tous : ta revendication ici est annulée.', 'ambre')
      }
    })
  } catch (e) {
    console.warn('[Atheria protection] revendications : ' + e)
    PROTECTION_OPAC = false
  }
}

ServerEvents.tick(event => {
  if (event.server.tickCount % 600 == 137) atheriaProtectionClaims(event.server)
})

// pour le mod atheria_garde (balles TaCZ Tactical Breaching, mobs casseurs d'Improved Mobs) : il lit ces rectangles
ServerEvents.loaded(event => {
  try {
    var Garde = Java.loadClass('fr.atheria.garde.Zones')
    var l = atheriaProtectionIndex(), t = []
    l.forEach(r => { if (!r[5]) { t.push(r[1]); t.push(r[2]); t.push(r[3]); t.push(r[4]) } })
    Garde.definir(t.join(','))
    console.info('[Atheria protection] ' + Garde.nombre() + ' zones transmises au mod atheria_garde')
  } catch (e) { console.warn('[Atheria protection] mod atheria_garde absent : balles et mobs casseurs non bloqués. ' + e) }
})
