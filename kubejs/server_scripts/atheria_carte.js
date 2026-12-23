// Atheria - carte à brouillard de guerre (lot de gameplay 2 ; Mika 27/11, choix du 30/11 : « Carte Atheria à brouillard »).
// Le serveur retient, pour chaque joueur, les cases de 64 blocs qu'il a vues (sa case et les 8 voisines, soit environ
// 100 blocs autour de lui). La touche de la grande carte Xaero (M) ouvre la carte Atheria du mod atheria_hud : île grise,
// en couleur là où le joueur est passé, lieux en « ??? » jusqu'à leur découverte (atheria_decouvertes.js).
// La minicarte Xaero reste comme avant. /carte ouvre aussi la carte.
var CARTE = { x0: -6144, z0: -6144, cellule: 64, n: 192, rayon: 1, periode: 20, sauvegarde: 1200 }
var CARTE_JOUEURS = {}   // uuid -> { vus: tableau de 1152 entiers de 32 bits, change: bool }
var CARTE_MOTS = CARTE.n * CARTE.n / 32
var ATHERIA_CARTE_CIBLES = []   // cibles des soirées live, [nom, x, z] (écrit par atheria_live_zamani.js)

function atheriaCarteDe(p) {
  var u = atheriaUuid(p), c = CARTE_JOUEURS[u]
  if (c) return c
  var hex = String(p.persistentData.getString('atheria_carte_vus') || ''), vus = []
  for (var j = 0; j < CARTE_MOTS; j++) vus.push(hex.length >= j * 8 + 8 ? parseInt(hex.substr(j * 8, 8), 16) | 0 : 0)
  c = { vus: vus, change: false }
  CARTE_JOUEURS[u] = c
  return c
}

function atheriaCarteHex(c) {
  var s = []
  for (var j = 0; j < CARTE_MOTS; j++) s.push(('00000000' + (c.vus[j] >>> 0).toString(16)).slice(-8))
  return s.join('')
}

function atheriaCarteSauver(p) {
  var c = CARTE_JOUEURS[atheriaUuid(p)]
  if (!c || !c.change) return
  p.persistentData.putString('atheria_carte_vus', atheriaCarteHex(c))
  c.change = false
}

function atheriaCarteMarquer(p) {
  var c = atheriaCarteDe(p), n = CARTE.n, r = CARTE.rayon
  var ci = Math.floor((p.x - CARTE.x0) / CARTE.cellule), cj = Math.floor((p.z - CARTE.z0) / CARTE.cellule)
  for (var j = cj - r; j <= cj + r; j++) for (var i = ci - r; i <= ci + r; i++) {
    if (i < 0 || j < 0 || i >= n || j >= n) continue
    var k = j * n + i, w = k >> 5, b = 1 << (k & 31)
    if ((c.vus[w] & b) == 0) { c.vus[w] |= b; c.change = true }
  }
}

// Alliés en direct (planche C2 v3) : les membres de l'alliance FTB du joueur, connectés et sur l'île, avec leur position.
// Les ennemis n'apparaissent jamais. La carte ouverte redemande la liste toutes les 2 secondes (/carte_allies).
function atheriaCarteAllies(p) {
  var l = []
  // cibles d'une soirée live (la Reine de atheria_live_zamani.js) : [nom, x, z, '', 'cible'], visibles de tous
  ;(ATHERIA_CARTE_CIBLES || []).forEach(c => l.push([String(c[0]), Math.round(c[1]), Math.round(c[2]), '', 'cible']))
  // premier de la semaine repéré (atheria_honneur_traque.js) : sa zone, visible de tous pendant 2 minutes
  if (typeof ATHERIA_CARTE_TRAQUE != 'undefined') ATHERIA_CARTE_TRAQUE.forEach(c => l.push([String(c[0]), Math.round(c[1]), Math.round(c[2]), '', 'cible']))
  // balises du moment (atheria_balises.js) : largages, porteur du butin noir, avant-postes ; [nom, x, z, '', 'cible', couleur, genre, flou]
  if (typeof atheriaBalisesDe == 'function') atheriaBalisesDe(p).forEach(b => l.push([String(b[1]), Math.round(b[2]), Math.round(b[3]), '', 'cible', b[4] | 0, String(b[0]), b[5] | 0]))
  try {
    var a = typeof atheriaAlliance == 'function' ? atheriaAlliance(p) : null
    // Mika 20/12 : un admin en créatif ou spectateur voit tous les joueurs (pour s'y téléporter depuis la carte)
    var admin = p.hasPermissions(2) && (p.isCreative() || p.isSpectator())
    if (!admin && (!a || a.id == String(p.uuid))) return l
    p.server.players.forEach(q => {
      if (String(q.uuid) == String(p.uuid) || q.isSpectator() || String(q.level.dimension) != 'minecraft:overworld') return
      if (!admin && atheriaAlliance(q).id != a.id) return
      l.push([String(q.username), Math.round(q.x), Math.round(q.z), String(q.uuid)])
    })
  } catch (e) { }
  return l
}

function atheriaCarteOuvrir(p) {
  if (String(p.level.dimension) != 'minecraft:overworld') { p.tell(Text.gray('La carte ne montre que l\'île.')); return 0 }
  atheriaCarteMarquer(p)
  var connus = typeof atheriaDecouvertesDe == 'function' ? atheriaDecouvertesDe(p) : []
  var lieux = (typeof DECOUVERTES != 'undefined' ? DECOUVERTES.lieux : []).map(l => [l[0], l[1], l[2], l[3], l[4], l[5], connus.indexOf(l[0]) >= 0])
  atheriaHud(p, { t: 'carte', json: JSON.stringify({ x0: CARTE.x0, z0: CARTE.z0, cellule: CARTE.cellule, n: CARTE.n, vus: atheriaCarteHex(atheriaCarteDe(p)), lieux: lieux, allies: atheriaCarteAllies(p) }) })
  return 1
}

ServerEvents.tick(event => {
  var server = event.server, t = server.tickCount
  if (t % CARTE.periode == 7) server.players.forEach(p => {
    if (p.isSpectator() || String(p.level.dimension) != 'minecraft:overworld') return
    atheriaCarteMarquer(p)
  })
  if (t % CARTE.sauvegarde == 11) server.players.forEach(p => atheriaCarteSauver(p))
  // Mika 20/12 : la minicarte montre aussi les alliés et les balises (HUD 1.1.29) : la liste de la carte part toutes
  // les 2 s, carte ouverte ou non, seulement quand elle a changé
  if (t % 40 == 23) server.players.forEach(p => {
    var json = String(p.level.dimension) == 'minecraft:overworld' ? JSON.stringify(atheriaCarteAllies(p)) : '[]'
    var k = String(p.uuid)
    if (CARTE_MINI[k] === json) return
    CARTE_MINI[k] = json
    atheriaHud(p, { t: 'carte_allies', json: json })
  })
})
var CARTE_MINI = {}   // uuid -> dernière liste envoyée à la minicarte

PlayerEvents.loggedIn(event => {
  var p = event.player
  // deux fois : le canal du client n'est pas toujours prêt juste après la connexion
  ;[100, 600].forEach(d => p.server.scheduleInTicks(d, () => { var q = p.server.getPlayerList().getPlayerByName(p.username); if (q) atheriaHud(q, { t: 'carte_active' }) }))
})

PlayerEvents.loggedOut(event => {
  atheriaCarteSauver(event.player)
  delete CARTE_JOUEURS[atheriaUuid(event.player)]
  delete CARTE_MINI[String(event.player.uuid)]
})

ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arg } = event
  event.register(Commands.literal('carte').executes(ctx => ctx.source.player ? atheriaCarteOuvrir(ctx.source.player) : 0))
  event.register(Commands.literal('carte_allies').executes(ctx => {
    var p = ctx.source.player
    if (!p) return 0
    atheriaHud(p, { t: 'carte_allies', json: JSON.stringify(atheriaCarteAllies(p)) })
    return 1
  }))
  // Mika 6/12 : se téléporter depuis la carte, comme avec la carte de Xaero (opérateurs seulement : clic droit sur la
  // carte > « Me téléporter ici »). Le serveur trouve le sol au point visé (le tronçon se charge si besoin).
  event.register(Commands.literal('carte_tp').requires(src => src.hasPermission(2))
    .then(Commands.argument('x', Arg.INTEGER.create(event)).then(Commands.argument('z', Arg.INTEGER.create(event)).executes(ctx => {
      var p = ctx.source.player
      if (!p) return 0
      var x = Arg.INTEGER.getResult(ctx, 'x'), z = Arg.INTEGER.getResult(ctx, 'z')
      var HM = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
      var y = p.level.getChunk(x >> 4, z >> 4).getHeight(HM.MOTION_BLOCKING_NO_LEAVES, x & 15, z & 15) + 1
      if (y <= p.level.getMinBuildHeight() + 1) y = p.level.getHeight(HM.MOTION_BLOCKING_NO_LEAVES, x, z) + 1
      if (p.isPassenger() && typeof rmtsFaireDescendre === 'function') rmtsFaireDescendre(p)   // descente propre d'un véhicule (atheria_rallye_mts.js)
      p.teleportTo(x + 0.5, y, z + 0.5)
      return 1
    }))))
  // opérateurs : tout révéler ou tout effacer pour un joueur (essais)
  event.register(Commands.literal('atheria_carte').requires(src => src.hasPermission(2))
    .then(Commands.argument('joueur', Arg.PLAYER.create(event))
      .then(Commands.literal('effacer').executes(ctx => {
        var p = Arg.PLAYER.getResult(ctx, 'joueur'), c = atheriaCarteDe(p)
        for (var j = 0; j < CARTE_MOTS; j++) c.vus[j] = 0
        c.change = true; atheriaCarteSauver(p)
        return 1
      }))
      .then(Commands.literal('ouvrir').executes(ctx => atheriaCarteOuvrir(Arg.PLAYER.getResult(ctx, 'joueur'))))))
})
