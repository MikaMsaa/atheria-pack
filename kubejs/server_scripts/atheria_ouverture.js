// Atheria - ouverture du jour 1 (Mika 3/12) : tous les nouveaux joueurs se réveillent enfermés dans les cabanes
// du hameau (plusieurs par cabane s'il le faut), attendent que tout le monde soit là, regardent ensemble la vidéo
// tournée par Mika (chat et vocal coupés), puis les portes s'ouvrent : le chien gratte à la porte de chaque cabane.
//
// Commandes (opérateurs) :
//   /atheria_ouverture activer      avant l'ouverture : les nouveaux joueurs sont retenus dans les cabanes
//   /atheria_ouverture lancer       tout le monde est là : vidéo pour tous, puis libération à la fin de la vidéo
//   /atheria_ouverture liberer <j>  libère un joueur tout de suite (sans vidéo)
//   /atheria_ouverture fin          fin du mode jour 1 : on revient à l'arrivée normale (libère ceux qui restent)
//   /atheria_ouverture etat         où en est-on (mode, joueurs par cabane)
// Après « lancer », les retardataires du jour 1 sont enfermés à leur tour, voient la vidéo dès que leur jeu est
// chargé (signal du mod atheria_accueil), puis sont libérés. Le mode s'arrête seul 24 h après « lancer ».
// Une déconnexion pendant la vidéo : elle repart à la reconnexion. Hors du mode, rien ne change (atheria_intro_video.js).
// Cabanes : 7 cabanes fermées du hameau (carte gelée, relevé du 3/12), 3 places chacune, porte, point devant la porte.
var OUV = {
  cabanes: [{"porte":[2410,66,-2760],"devant":[2411.5,66,-2759.5],"boite":[2406,2410,66,69,-2761,-2758],"places":[[2407.5,66,-2759.5],[2408.5,66,-2758.5],[2408.5,66,-2760.5]],"yaw":-90},{"porte":[2410,66,-2753],"devant":[2411.5,66,-2752.5],"boite":[2405,2410,66,69,-2754,-2751],"places":[[2406.5,66,-2752.5],[2407.5,66,-2751.5],[2407.5,66,-2753.5]],"yaw":-90},{"porte":[2410,67,-2746],"devant":[2411.5,67,-2745.5],"boite":[2406,2410,67,70,-2747,-2744],"places":[[2407.5,67,-2745.5],[2408.5,67,-2746.5],[2408.5,67,-2744.5]],"yaw":-90},{"porte":[2410,66,-2767],"devant":[2411.5,66,-2766.5],"boite":[2406,2410,66,69,-2768,-2765],"places":[[2407.5,66,-2766.5],[2408.5,66,-2765.5],[2408.5,66,-2767.5]],"yaw":-90},{"porte":[2416,67,-2749],"devant":[2415.5,67,-2748.5],"boite":[2417,2421,67,70,-2751,-2747],"places":[[2420.5,67,-2748.5],[2419.5,67,-2749.5],[2418.5,67,-2750.5]],"yaw":90},{"porte":[2417,67,-2758],"devant":[2416.5,67,-2757.5],"boite":[2418,2421,67,70,-2759,-2756],"places":[[2419.5,67,-2757.5],[2418.5,67,-2758.5],[2418.5,67,-2756.5]],"yaw":90},{"porte":[2416,67,-2766],"devant":[2415.5,67,-2765.5],"boite":[2417,2421,67,70,-2767,-2764],"places":[[2419.5,67,-2765.5],[2418.5,67,-2764.5],[2418.5,67,-2766.5]],"yaw":90}],
  video: 'atheria_ouverture',          // objectif scoreboard = condition Conditional Videos (videos/atheria_ouverture.mp4)
  signalMaxMs: 40000,                  // vidéo lancée au plus tard 40 s après l'arrivée d'un retardataire
  sansVideoMs: 60000,                  // aucune vidéo ouverte 60 s après le lancement (fichier absent) : libération
  videoMaxMs: 20 * 60000,              // garde-fou : libération 20 min après le lancement quoi qu'il arrive
  dureeModeMs: 24 * 3600000,           // le mode jour 1 s'arrête seul 24 h après « lancer »
  joueurs: {}                          // en mémoire : nom -> { phase: 'attente'|'pret'|'video', depuis, ouverte }
}

function ouvAction(p, icone, texte, couleur) {
  if (typeof atheriaHudAction == 'function') atheriaHudAction(p, icone, texte, couleur)
  else p.setStatusMessage(Text.of(texte))
}

function ouvEtat(server) {
  var brut = String(server.persistentData.getString('atheria_ouverture') || '')
  try { return brut ? JSON.parse(brut) : { mode: 'off', cab: {} } } catch (e) { return { mode: 'off', cab: {} } }
}
function ouvEcrire(server, e) { server.persistentData.putString('atheria_ouverture', JSON.stringify(e)) }

// Joueur à retenir ? (mode actif, pas encore libéré, n'a jamais fait l'arrivée normale)
function atheriaOuvertureRetient(p) {
  if (!/DedicatedServer/.test('' + p.server)) return false
  var e = ouvEtat(p.server)
  if (e.mode == 'off') return false
  if (e.mode == 'video' && e.depuis && Date.now() - e.depuis > OUV.dureeModeMs) { e.mode = 'off'; ouvEcrire(p.server, e); return false }
  return !p.tags.contains('atheria_ouverture_libre') && !p.tags.contains('atheria_intro_vue')
}

function ouvCabane(p) {
  var e = ouvEtat(p.server)
  var n = p.username
  if (e.cab[n] == null) {
    var compte = OUV.cabanes.map(() => 0)
    Object.keys(e.cab).forEach(k => { compte[e.cab[k]]++ })
    var meilleure = 0
    for (var i = 1; i < compte.length; i++) if (compte[i] < compte[meilleure]) meilleure = i
    e.cab[n] = meilleure
    e.place = e.place || {}
    e.place[n] = compte[meilleure] % OUV.cabanes[meilleure].places.length
    ouvEcrire(p.server, e)
  }
  var c = OUV.cabanes[e.cab[n]]
  return { c: c, place: c.places[(e.place && e.place[n]) || 0] }
}

function ouvPlacer(p) {
  var r = ouvCabane(p)
  p.server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + r.place[0] + ' ' + r.place[1] + ' ' + r.place[2] + ' ' + r.c.yaw + ' 0')
  // 11/12 : l'arrivée protégée (atheria_arrivee.js) retient le joueur là où il s'est connecté et l'y ramenait à chaque
  // tick : tant que son jeu chargeait, il restait au point d'apparition au lieu d'être dans sa cabane. On la fait
  // tenir dans la cabane : c'est ce terrain-là que son jeu doit charger.
  if (typeof ARRIVEE !== 'undefined' && ARRIVEE.attente[p.username]) {
    var a = ARRIVEE.attente[p.username]
    a.x = r.place[0]; a.y = r.place[1]; a.z = r.place[2]
  }
}

// 11/12 : la liste des joueurs retenus est en mémoire, un /reload des scripts la vidait. Les joueurs restaient enfermés
// (étiquette atheria_ouverture_retenu) mais « lancer » répondait « vidéo lancée pour 0 joueur ». On la reconstruit à
// partir de l'étiquette : toutes les 5 s et juste avant « lancer ».
function ouvRetrouver(server) {
  var e = ouvEtat(server)
  if (e.mode == 'off') return
  server.players.forEach(p => {
    if (OUV.joueurs[p.username] || !p.tags.contains('atheria_ouverture_retenu')) return
    OUV.joueurs[p.username] = { phase: e.mode == 'video' ? 'pret' : 'attente', depuis: Date.now() }
    console.info('[Atheria ouverture] ' + p.username + ' retrouvé dans sa cabane (' + OUV.joueurs[p.username].phase + ')')
  })
}

// Ouvre ou ferme la porte d'une cabane (les deux moitiés, avec le grincement de la porte)
function ouvPorte(server, c, ouverte) {
  try {
    var BlockPos = Java.loadClass('net.minecraft.core.BlockPos'), DoorBlock = Java.loadClass('net.minecraft.world.level.block.DoorBlock')
    var lvl = server.overworld(), pos = new BlockPos(c.porte[0], c.porte[1], c.porte[2]), st = lvl.getBlockState(pos)
    if (st.getBlock() instanceof DoorBlock) st.getBlock().setOpen(null, lvl, st, pos, ouverte)
  } catch (e) { console.warn('[Atheria ouverture] porte ' + c.porte + ' : ' + e) }
}

function ouvDansCabane(p, c) {
  var b = c.boite
  return p.x > b[0] - 0.4 && p.x < b[1] + 0.4 && p.y > b[2] - 1.5 && p.y < b[3] + 0.5 && p.z > b[4] - 0.4 && p.z < b[5] + 0.4
}

function ouvRetenir(p) {
  p.addTag('atheria_ouverture_retenu')
  p.server.runCommandSilent('gamemode adventure ' + p.username)
  ouvPlacer(p)
  ouvPorte(p.server, ouvCabane(p).c, false)
  var e = ouvEtat(p.server)
  OUV.joueurs[p.username] = { phase: e.mode == 'video' ? 'pret' : 'attente', depuis: Date.now() }
  p.server.runCommandSilent('scoreboard objectives add ' + OUV.video + ' dummy')
  p.server.runCommandSilent('scoreboard players set ' + p.username + ' ' + OUV.video + ' 0')
}

// Vidéo pour ce joueur (score 0 -> 1 : Conditional Videos ne réagit qu'à un changement)
function ouvVideo(p) {
  var j = OUV.joueurs[p.username]
  if (!j) return
  j.phase = 'video'; j.depuis = Date.now(); j.ouverte = false
  p.addTag('atheria_muet') // vocal coupé (extension Simple Voice Chat du mod atheria_accueil) et chat coupé (plus bas)
  p.server.runCommandSilent('scoreboard players set ' + p.username + ' ' + OUV.video + ' 1')
  console.info('[Atheria ouverture] vidéo pour ' + p.username)
}

function atheriaOuvertureLiberer(p, raison) {
  var n = p.username
  delete OUV.joueurs[n]
  var e = ouvEtat(p.server)
  var c = e.cab[n] != null ? OUV.cabanes[e.cab[n]] : OUV.cabanes[0]
  p.removeTag('atheria_muet')
  p.removeTag('atheria_ouverture_retenu')
  p.addTag('atheria_ouverture_libre')
  p.server.runCommandSilent('scoreboard players set ' + n + ' ' + OUV.video + ' 0')
  p.server.runCommandSilent('gamemode survival ' + n)
  // l'arrivée normale ne rejouera ni la vidéo d'intro ni le zoom (atheria_intro_video.js)
  p.persistentData.putBoolean('atheria_intro_lancee', true)
  p.persistentData.putBoolean('atheria_intro_commencee', true)
  p.addTag('atheria_intro_vue')
  p.persistentData.putLong('atheria_dida_depuis', Date.now() + 6000) // bannières du didacticiel après le réveil
  if (typeof atheriaCineFin == 'function') atheriaCineFin(p)
  // réveil : noir, paupières, le chien gratte à la porte de SA cabane, court plan POV sur le chien et « Suis-le »
  p.server.runCommandSilent('atheria_accueil reveil ' + n + ' porte ' + c.devant[0] + ' ' + c.devant[1] + ' ' + c.devant[2])
  // la porte s'ouvre pendant que les yeux s'ouvrent : le chien est derrière (il apparaît à 4 s)
  p.server.scheduleInTicks(90, () => ouvPorte(p.server, c, true))
  console.info('[Atheria ouverture] ' + n + ' libéré (' + raison + ')')
  // Mika 12/12 : 1 h 30 après la libération du hameau, l'attaque de Longoni (atheria_live_siege.js) ; pas pour un essai
  // ni pour un joueur libéré à la main avant la vidéo
  try { if (e.mode == 'video' && typeof atheriaSiegeDepuisOuverture === 'function') atheriaSiegeDepuisOuverture(p.server) } catch (err) { console.error('[Atheria ouverture] siège : ' + err) }
}

PlayerEvents.loggedIn(event => {
  var p = event.player
  if (!atheriaOuvertureRetient(p)) {
    // libéré d'avance mais resté en aventure (arrêt du serveur au mauvais moment)
    if (p.tags.contains('atheria_ouverture_retenu')) { p.removeTag('atheria_ouverture_retenu'); p.removeTag('atheria_muet'); p.server.runCommandSilent('gamemode survival ' + p.username) }
    return
  }
  ouvRetenir(p)
})

PlayerEvents.loggedOut(event => {
  var p = event.player
  delete OUV.joueurs[p.username]
  p.removeTag('atheria_muet')
  if (p.tags.contains('atheria_ouverture_retenu')) p.server.runCommandSilent('scoreboard players set ' + p.username + ' ' + OUV.video + ' 0')
})

// Fin de la vidéo (écran fermé) ou vidéo ouverte : signaux de client_scripts/atheria_intro_video.js
NetworkEvents.dataReceived('atheria_video_ouverte', event => {
  var j = OUV.joueurs[event.player.username]
  if (j && j.phase == 'video') j.ouverte = true
})
NetworkEvents.dataReceived('atheria_video_fermee', event => {
  var p = event.player, j = OUV.joueurs[p.username]
  if (j && j.phase == 'video' && j.ouverte) atheriaOuvertureLiberer(p, 'fin de la vidéo')
})

// Chat coupé pendant la vidéo (messages et commandes de discussion)
PlayerEvents.chat(event => {
  if (!event.player.tags.contains('atheria_muet')) return
  ouvAction(event.player, 'minecraft:bell', 'Le chat revient juste après la vidéo.', 'ambre')
  event.cancel()
})
NativeEvents.onEvent('net.neoforged.neoforge.event.CommandEvent', event => {
  try {
    var r = event.getParseResults(), p = r.getContext().getSource().getPlayer()
    if (!p || !p.getTags().contains('atheria_muet') || p.hasPermissions(2)) return
    var c = ('' + r.getReader().getString()).split(' ')[0].toLowerCase()
    if (['msg', 'tell', 'w', 'me', 'teammsg', 'tm', 'say'].indexOf(c) < 0) return
    event.setCanceled(true)
  } catch (e) {}
})

// Portes verrouillées : un joueur retenu ne peut pas ouvrir de porte, ni de trappe ou de portillon
BlockEvents.rightClicked(event => {
  if (!event.player || !event.player.tags.contains('atheria_ouverture_retenu')) return
  var id = '' + event.block.id
  if (/_door$|_trapdoor$|_fence_gate$/.test(id)) {
    ouvAction(event.player, 'minecraft:iron_door', 'C\'est fermé de l\'extérieur. Attends les autres.', 'ambre')
    event.cancel()
  }
})

ServerEvents.tick(event => {
  var s = event.server
  if (s.tickCount % 10) return
  if (s.tickCount % 100 == 0) ouvRetrouver(s)
  var noms = Object.keys(OUV.joueurs)
  if (!noms.length) return
  var e = null
  noms.forEach(n => {
    var p = s.playerList.getPlayerByName(n)
    if (!p) { delete OUV.joueurs[n]; return }
    var j = OUV.joueurs[n]
    if (!e) e = ouvEtat(s)
    // reste dans sa cabane
    var c = e.cab[n] != null ? OUV.cabanes[e.cab[n]] : null
    if (c && !ouvDansCabane(p, c)) ouvPlacer(p)
    if (s.tickCount % 400 == 0) {
      s.runCommandSilent('effect give ' + n + ' minecraft:saturation 30 0 true')
      if (j.phase == 'attente') {
        var nb = Object.keys(OUV.joueurs).length
        ouvAction(p, 'minecraft:clock', 'Les portes s\'ouvriront quand tout le monde sera là. Survivants arrivés : ' + nb, 'ambre')
      }
    }
    // retardataire : vidéo dès que son jeu est chargé et calme (tag du mod atheria_accueil), ou au bout de 40 s
    if (j.phase == 'pret' && (p.tags.contains('atheria_monde_pret') || Date.now() - j.depuis > OUV.signalMaxMs)) ouvVideo(p)
    if (j.phase == 'video') {
      var d = Date.now() - j.depuis
      if (!j.ouverte && d > OUV.sansVideoMs) atheriaOuvertureLiberer(p, 'vidéo jamais ouverte')
      else if (d > OUV.videoMaxMs) atheriaOuvertureLiberer(p, 'durée maximale')
    }
  })
})

ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arg } = event
  var dire = (ctx, s) => { ctx.source.sendSystemMessage(Text.of(s)); return 1 }
  event.register(Commands.literal('atheria_ouverture').requires(src => src.hasPermission(2))
    .then(Commands.literal('activer').executes(ctx => {
      var s = ctx.source.server, e = ouvEtat(s)
      // répartition neuve à chaque activation (les essais d'avant ne faussent pas le remplissage des cabanes)
      if (e.mode == 'off' || !e.mode) { e.cab = {}; e.place = {} }
      e.mode = 'attente'; e.cab = e.cab || {}; delete e.depuis
      ouvEcrire(s, e)
      var n = 0
      s.players.forEach(p => { if (atheriaOuvertureRetient(p) && !OUV.joueurs[p.username]) { ouvRetenir(p); n++ } })
      return dire(ctx, 'Ouverture du jour 1 activée : les nouveaux joueurs se réveillent enfermés dans les cabanes du hameau (' + n + ' déjà en ligne). Quand tout le monde est là : /atheria_ouverture lancer')
    }))
    .then(Commands.literal('lancer').executes(ctx => {
      var s = ctx.source.server, e = ouvEtat(s)
      if (e.mode == 'off') return dire(ctx, 'Le mode n\'est pas activé : /atheria_ouverture activer d\'abord.')
      ouvRetrouver(s)
      e.mode = 'video'; e.depuis = Date.now()
      ouvEcrire(s, e)
      var n = 0
      Object.keys(OUV.joueurs).forEach(k => {
        var p = s.playerList.getPlayerByName(k)
        if (p && OUV.joueurs[k].phase != 'video') { ouvVideo(p); n++ }
      })
      return dire(ctx, 'Vidéo lancée pour ' + n + ' joueur(s), chat et vocal coupés. Ils seront libérés à la fin de la vidéo. Les retardataires d\'aujourd\'hui la verront en arrivant.')
    }))
    .then(Commands.literal('liberer').then(Commands.argument('joueurs', Arg.PLAYERS.create(event)).executes(ctx => {
      var liste = Arg.PLAYERS.getResult(ctx, 'joueurs'), n = 0
      liste.forEach(p => { if (p.tags.contains('atheria_ouverture_retenu')) { atheriaOuvertureLiberer(p, 'commande'); n++ } })
      return dire(ctx, n + ' joueur(s) libéré(s).')
    })))
    .then(Commands.literal('fin').executes(ctx => {
      var s = ctx.source.server, e = ouvEtat(s)
      e.mode = 'off'; ouvEcrire(s, e)
      var n = 0
      s.players.forEach(p => { if (p.tags.contains('atheria_ouverture_retenu')) { atheriaOuvertureLiberer(p, 'fin du mode'); n++ } })
      return dire(ctx, 'Mode jour 1 terminé (' + n + ' joueur(s) libéré(s)). Les nouveaux joueurs ont de nouveau l\'arrivée normale.')
    }))
    .then(Commands.literal('etat').executes(ctx => {
      var s = ctx.source.server, e = ouvEtat(s), par = OUV.cabanes.map(() => [])
      Object.keys(e.cab || {}).forEach(k => par[e.cab[k]].push(k + (OUV.joueurs[k] ? ' (' + OUV.joueurs[k].phase + ')' : '')))
      var t = 'Mode : ' + e.mode + '\n' + par.map((l, i) => 'Cabane ' + (i + 1) + ' : ' + (l.join(', ') || '-')).join('\n')
      return dire(ctx, t)
    })))
})
