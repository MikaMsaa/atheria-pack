// Atheria - soirées live du week-end (Mika 27/11 : « chaque samedi et dimanche à 21 h, heure de Paris, dès le dimanche 20/12 » ; ouverture repoussée le 8/12 : dès le dimanche 27/12).
// Cadre commun à toutes les soirées. Chaque soirée est un fichier atheria_live_<nom>.js qui appelle atheriaLiveDeclarer.
// Une seule commande (opérateurs) : /live <nom> start [minutes] lance l'annonce radio (30 min par défaut, 0 = tout de suite),
// puis la soirée se déroule seule : début, vagues, score, fin et récompenses.
//   /live stop    arrête la soirée sans récompense (en cas de souci)
//   /live fin     termine la soirée maintenant, avec les récompenses
//   /live etat    où en est la soirée
// Récompenses (doc « Soirées live d'Atheria ») :
//  - présents : un insigne de la soirée (à collectionner), des bons CAF et l'objet de la soirée, jamais une arme de haut niveau ;
//  - les trois premiers : des points au tableau d'honneur (classement « Survivant de la semaine ») ; le premier : un titre ;
//  - absents : à leur prochaine connexion dans la semaine, une petite part en bons, et la soirée racontée dans « Pendant ton absence ».
// Les récompenses d'un joueur qui s'est déconnecté entre-temps l'attendent à sa connexion.
var LIVE = {
  annonceMin: 30,
  presence: 0.33,          // part de la soirée à passer sur place (ou inscrit) pour compter comme présent
  bonsPresence: 10,
  bonsConsolation: 4,
  points: [300, 200, 100], // points d'honneur des trois premiers
  defs: {},
  faux: []                 // faux joueurs des essais (jamais en jeu normal)
}
// musique de chaque soirée (moments de kubejs/client_scripts/atheria_sons.js, pistes atheria:musique.evt.* de sounds.json) :
// « action » par défaut (convoi, barge, portes, assaut, Zamani). Elle joue sur le curseur « Musique » de chaque joueur.
var LIVE_MUSIQUES = { marche: 'calme_soiree', puffs: 'calme_soiree', rallye: 'rallye', tournoi: 'tournoi', premiere_nuit: 'premiere_nuit', siege: 'siege_debut', chm: 'chm' }

function atheriaLiveMusique(server, e, humeur, r) {
  if (typeof atheriaSonsMusiqueTous !== 'function') return
  if (e) e.musique = humeur
  atheriaSonsMusiqueTous(server, humeur, r)
}

function atheriaLiveDeclarer(nom, def) {
  LIVE.defs[nom] = def
}

function atheriaLiveEtat(server) {
  var brut = String(server.persistentData.getString('atheria_live') || '')
  try { return brut ? JSON.parse(brut) : null } catch (e) { return null }
}

function atheriaLiveEcrire(server, e) {
  if (e) server.persistentData.putString('atheria_live', JSON.stringify(e))
  else server.persistentData.remove('atheria_live')
}

function atheriaLiveMemoire(server) {
  var brut = String(server.persistentData.getString('atheria_live_memoire') || '')
  var m = null
  try { m = brut ? JSON.parse(brut) : null } catch (e) { m = null }
  if (!m) m = { dus: {}, soirees: [] }
  return m
}

function atheriaLiveMemoireEcrire(server, m) {
  m.soirees = m.soirees.filter(s => Date.now() - s.fin < 7 * 86400000).slice(-8)
  server.persistentData.putString('atheria_live_memoire', JSON.stringify(m))
}

// tous les joueurs de la surface (et les faux joueurs d'un essai)
function atheriaLiveJoueurs(server) {
  var l = []
  // les spectateurs ne comptent pas, sauf ceux que le tournoi d'Angellow a mis en spectateur
  server.players.forEach(p => { if ((!p.isSpectator() || p.persistentData.contains('atheria_tournoi_spec')) && p.isAlive() && (('' + p.level.dimension) === 'minecraft:overworld' || ('' + p.level.dimension) === 'atheria_arene:arene')) l.push(p) })
  LIVE.faux.forEach(f => l.push(f))
  return l
}

function atheriaLiveFaux(p) {
  return LIVE.faux.indexOf(p) >= 0
}

function atheriaLiveTrouver(server, nom) {
  var r = null
  atheriaLiveJoueurs(server).forEach(p => { if (p.username == nom) r = p })
  return r
}

// ce que chaque soirée reçoit pour travailler
function atheriaLiveCtx(server, e) {
  var def = LIVE.defs[e.nom]
  var ctx = {
    server: server, etat: e, d: e.data, def: def,
    secondes: Math.floor((Date.now() - e.t0) / 1000),
    joueurs: () => atheriaLiveJoueurs(server),
    trouver: nom => atheriaLiveTrouver(server, nom),
    // p : un joueur ou un nom. Un nom lu sur un joueur est une chaîne Java, pas une chaîne JavaScript : « typeof » le
    // prenait pour un joueur, et les points du rallye allaient tous au nom « undefined » (banc, 24/12)
    score: (p, n) => { var k = '' + (p.username || p); e.scores[k] = (e.scores[k] || 0) + n },
    fixerScore: (p, n) => { var k = '' + (p.username || p); e.scores[k] = n },
    // à la première inscription, l'inventaire du joueur est copié dans le journal de dépannage (atheria_depannage.js)
    inscrire: p => {
      if (e.inscrits.indexOf(p.username) >= 0) return
      e.inscrits.push(p.username)
      try { if (typeof atheriaDepannageCopier === 'function') atheriaDepannageCopier(p, 'soirée ' + e.nom) } catch (err) { }
    },
    inscrit: p => e.inscrits.indexOf(p.username) >= 0,
    radio: (texte, accent) => atheriaHudRadioTous(server, def.radio || 'semaine', texte, accent),
    banniere: (genre, sur, titre, texte, qui) => (qui || atheriaLiveJoueurs(server)).forEach(p => { if (atheriaLiveFaux(p)) return; atheriaHudBanniere(p, genre, sur, titre, texte) }),
    action: (p, icone, texte, couleur, progres) => { if (atheriaLiveFaux(p)) return; atheriaHudAction(p, icone, texte, couleur, progres) },
    // étiquette des créatures et objets posés par la soirée : « atheria_live » + celle de cette soirée-ci
    marque: 'atheria_live_' + e.id,
    terminer: () => { e.finDemandee = true }
  }
  return ctx
}

function atheriaLiveLancer(server, nom, minutes) {
  var def = LIVE.defs[nom]
  if (!def) return 'Soirée inconnue : ' + nom + '. Soirées : ' + Object.keys(LIVE.defs).join(', ')
  if (atheriaLiveEtat(server)) return 'Une soirée est déjà en cours (/live etat, /live stop).'
  var m = minutes == null ? LIVE.annonceMin : minutes
  var e = { nom: nom, id: Date.now(), phase: 'annonce', t0: Date.now() + m * 60000, scores: {}, presence: {}, inscrits: [], data: {}, dits: {} }
  atheriaLiveEcrire(server, e)
  if (def.preparer) def.preparer(atheriaLiveCtx(server, e))
  atheriaLiveEcrire(server, e)
  if (m > 0) atheriaHudRadioTous(server, def.radio || 'semaine', def.annonce + ' Dans ' + m + ' minutes.', def.titre + ' :')
  return def.titre + ' : ' + (m > 0 ? 'annonce faite, début dans ' + m + ' min.' : 'début maintenant.')
}

// une récompense à donner (tout de suite si le joueur est là, sinon à sa connexion)
function atheriaLiveDonner(server, m, nom, bons, objets, tags, texte) {
  if (!m.dus[nom]) m.dus[nom] = { bons: 0, objets: [], tags: [], textes: [] }
  var d = m.dus[nom]
  d.bons += bons || 0
  ;(objets || []).forEach(o => d.objets.push(o))
  ;(tags || []).forEach(t => d.tags.push(t))
  if (texte) d.textes.push(texte)
}

function atheriaLivePayer(p, m) {
  if (p.persistentData.contains('atheria_tournoi_sac')) return false   // pendant le tournoi : payé au retour du sac
  var d = m.dus[p.username]
  if (!d) return false
  // inventaire plein : ce qui ne rentre pas tombe aux pieds du joueur (lui seul peut le ramasser) et disparaît au bout de 5 minutes
  var plein = false
  try { plein = (d.bons > 0 || d.objets.length > 0) && p.getInventory().getFreeSlot() < 0 } catch (e) { }
  if (plein) p.server.scheduleInTicks(60, () => atheriaHudAction(p, 'minecraft:chest', 'Inventaire plein : ta récompense est à tes pieds. Fais de la place et ramasse-la dans les 5 minutes.', 'ambre'))
  if (d.bons > 0) p.server.runCommandSilent('give ' + p.username + ' atheria:bon_caf ' + d.bons)
  if (d.bons > 0) if (typeof atheriaEcoNoter === 'function') atheriaEcoNoter(p, 'live', d.bons)
  d.objets.forEach(o => p.server.runCommandSilent('give ' + p.username + ' ' + o[0] + ' ' + o[1]))
  d.tags.forEach(t => p.addTag(t))
  atheriaHudBanniere(p, 'quete', 'Récompense', d.textes.length ? d.textes[0] : 'Ta récompense', (d.bons > 0 ? d.bons + ' bons CAF' : '') + (d.objets.length ? (d.bons > 0 ? ', ' : '') + 'un insigne et l\'objet de la soirée' : '') + '.')
  delete m.dus[p.username]
  return true
}

function atheriaLiveInsigne(def) {
  return 'atheria:insigne_soiree[minecraft:custom_name=\'{"text":"Insigne : ' + def.titre.replace(/'/g, '\\\'') + '","italic":false,"color":"gold"}\']'
}

// Les données des scripts ne rejoignent le disque qu'à la sauvegarde du monde (toutes les 5 minutes), alors qu'un bloc
// changé y est écrit en quelques secondes. Le début et la fin d'une soirée sont donc sauvegardés tout de suite : un
// serveur coupé net dans l'intervalle redémarrait sans la soirée et sans ce qu'elle gardait pour remettre la carte comme
// avant (photo du champ de bataille, passages du rallye), ou annulait une soirée déjà finie et récompensée.
function atheriaLiveSurDisque(server) {
  try { server.saveEverything(true, false, true) } catch (x) { console.error('[Atheria live] sauvegarde : ' + x) }
}

function atheriaLiveTerminer(server, e, recompenser) {
  try { atheriaLiveFinir(server, e, recompenser) }
  // au tick suivant : les récompenses données par commande pendant une commande (/live fin) sont alors dans les sacs
  finally { server.scheduleInTicks(1, () => atheriaLiveSurDisque(server)) }
}

function atheriaLiveFinir(server, e, recompenser) {
  var def = LIVE.defs[e.nom], ctx = atheriaLiveCtx(server, e)
  try { if (def.fin) def.fin(ctx) } catch (x) { console.error('[Atheria live] fin ' + e.nom + ' : ' + x) }
  atheriaLiveEcrire(server, null)
  atheriaLiveMusique(server, null, recompenser ? 'fin' : 'stop')
  if (!recompenser) {
    atheriaHudRadioTous(server, def.radio || 'semaine', 'La soirée est annulée. On se retrouve une autre fois.', def.titre + ' :')
    return
  }
  var duree = Math.max(60, (Date.now() - e.t0) / 1000)
  var classement = Object.keys(e.scores).map(k => [k, e.scores[k]]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1])
  var presents = {}
  Object.keys(e.presence).forEach(k => { if (e.presence[k] >= duree * LIVE.presence) presents[k] = true })
  e.inscrits.forEach(k => presents[k] = true)
  classement.forEach(x => presents[x[0]] = true)
  var m = atheriaLiveMemoire(server)
  Object.keys(presents).forEach(k => {
    var objets = [[atheriaLiveInsigne(def), 1]].concat(def.objets || [])
    atheriaLiveDonner(server, m, k, LIVE.bonsPresence, objets, [], def.titre + ' : merci d\'être venu')
  })
  // Podium : les trois meilleurs scores, ou des équipes entières quand la soirée en forme (def.podium, rallye) :
  // liste de groupes de noms, du premier au troisième. Chaque membre d'un groupe reçoit les points de son rang.
  var groupes = null
  try { groupes = def.podium ? def.podium(ctx) : null } catch (x) { console.error('[Atheria live] podium ' + e.nom + ' : ' + x) }
  if (!groupes) groupes = classement.slice(0, 3).map(x => [x[0]])
  groupes = groupes.slice(0, 3)
  groupes.forEach((g, i) => g.forEach(nom => {
    var e2 = atheriaHonneurTourner(server, atheriaHonneurEtat(server))
    if (!e2.scores.experience) e2.scores.experience = {}
    e2.scores.experience[nom] = (e2.scores.experience[nom] || 0) + LIVE.points[i]
    atheriaHonneurEcrire(server, e2)
    var d = m.dus[nom]
    if (d) d.textes.unshift(def.titre + ' : ' + (i + 1) + (i ? 'e' : 'er') + ', ' + LIVE.points[i] + ' d\'honneur')   // 3 lignes au plus sur la carte : « points d'honneur » se lisait « 300 points » (PC 25/12)
    if (i == 0 && def.titreGagnant) atheriaLiveDonner(server, m, nom, 0, [], ['titre_' + def.titreGagnant[0]], null)
  }))
  // sansConsolation (première nuit de horde) : pas de part pour les absents, ce n'est pas une soirée annoncée
  if (!def.sansConsolation) m.soirees.push({ nom: e.nom, titre: def.titre, fin: Date.now(), presents: Object.keys(presents) })
  var podium = groupes.map(g => g.join(' et '))
  var resume = podium.length ? podium[0] + (groupes[0].length > 1 ? ' gagnent' : ' gagne') + (podium.length > 1 ? ' devant ' + podium.slice(1).join(', puis ') : '') : 'personne n\'a marqué de points'
  // def.resume (nuit du CHM) : la soirée a son propre vainqueur, ce n'est pas le premier au score
  if (def.resume) try { resume = def.resume(ctx, groupes) || resume } catch (x) { console.error('[Atheria live] résumé ' + e.nom + ' : ' + x) }
  if (typeof atheriaJournal === 'function') atheriaJournal(server, 'minecraft:firework_rocket', (def.surtitre ? def.titre : 'Soirée « ' + def.titre + ' »') + ' : ' + resume + '.', 'or')
  // sansRadioFin (attaque de Longoni) : le film de fin a déjà donné le podium, on n'ajoute pas une radio par-dessus la récompense
  if (!def.sansRadioFin) atheriaHudRadioTous(server, def.radio || 'semaine', 'C\'est fini. ' + resume.charAt(0).toUpperCase() + resume.substring(1) + '. Merci à tous les présents.', def.titre + ' :')
  server.players.forEach(p => atheriaLivePayer(p, m))
  atheriaLiveMemoireEcrire(server, m)
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 20) return
  var e = atheriaLiveEtat(server)
  if (!e) return
  var def = LIVE.defs[e.nom]
  if (!def) { atheriaLiveEcrire(server, null); return }
  var reste = e.t0 - Date.now()
  try {
    if (e.phase == 'annonce') {
      ;[10, 2].forEach(mn => {
        if (reste <= mn * 60000 && reste > (mn - 1) * 60000 && !e.dits['a' + mn]) {
          e.dits['a' + mn] = true
          atheriaHudRadioTous(server, def.radio || 'semaine', def.rappel || def.annonce, def.titre + ', dans ' + mn + ' min :')
        }
      })
      // def.pret : la soirée attend que son lieu soit prêt (arène en cours de remise à neuf)
      var partie = reste <= 0 && (!def.pret || def.pret(server))
      if (partie) {
        e.phase = 'encours'
        e.t0 = Date.now()
        var c0 = atheriaLiveCtx(server, e)
        c0.banniere('evenement', def.surtitre || 'Soirée live', def.titre, def.consigne || def.annonce)
        if (def.debut) def.debut(c0)
        atheriaLiveMusique(server, e, LIVE_MUSIQUES[e.nom] || 'tension')
      }
      atheriaLiveEcrire(server, e)
      if (partie) atheriaLiveSurDisque(server)
      return
    }
    var ctx = atheriaLiveCtx(server, e)
    atheriaLiveJoueurs(server).forEach(p => {
      if (!def.surPlace || def.surPlace(ctx, p)) e.presence[p.username] = (e.presence[p.username] || 0) + 1
    })
    if (def.seconde) def.seconde(ctx, ctx.secondes)
    if (e.finDemandee || ctx.secondes >= (def.dureeMin || 60) * 60) { atheriaLiveTerminer(server, e, true); return }
    atheriaLiveEcrire(server, e)
  } catch (x) {
    console.error('[Atheria live] ' + e.nom + ' : ' + x)
  }
})

// connexion : récompenses en attente, ou consolation des absents (une fois par soirée manquée, dans la semaine)
PlayerEvents.loggedIn(event => atheriaLiveConnexion(event.player))

function atheriaLiveConnexion(p) {
  var server = p.server, m = atheriaLiveMemoire(server)
  var change = atheriaLivePayer(p, m)
  var en = atheriaLiveEtat(server)
  if (en && en.phase == 'encours' && en.musique && typeof atheriaSonsMusiqueTous === 'function') server.scheduleInTicks(200, () => {
    // une soirée peut avoir une musique par joueur (rallye : celle de la course pour un équipier revenu en pleine épreuve)
    var def = LIVE.defs[en.nom], m = en.musique
    try { if (def && def.musiqueDe) m = def.musiqueDe(p) || m } catch (e) { }
    p.sendData('atheria_musique', { m: m })
  })
  var vues = String(p.persistentData.getString('atheria_live_vues') || '').split(',').filter(x => x)
  var manquees = m.soirees.filter(s => s.presents.indexOf(p.username) < 0 && vues.indexOf(String(s.fin)) < 0)
  m.soirees.forEach(s => { if (vues.indexOf(String(s.fin)) < 0) vues.push(String(s.fin)) })
  p.persistentData.putString('atheria_live_vues', vues.slice(-16).join(','))
  if (manquees.length) {
    var bons = manquees.length * LIVE.bonsConsolation
    server.runCommandSilent('give ' + p.username + ' atheria:bon_caf ' + bons)
    if (typeof atheriaEcoNoter === 'function') atheriaEcoNoter(p, 'live_consolation', bons)
    server.scheduleInTicks(300, () => atheriaHudAction(p, 'atheria:bon_caf', 'Tu as manqué ' + (manquees.length > 1 ? manquees.length + ' soirées' : '« ' + manquees[0].titre + ' »') + ' : ' + bons + ' bons de consolation.', 'ambre'))
  }
  if (change) atheriaLiveMemoireEcrire(server, m)
}

// une créature d'une soirée rechargée depuis le disque une fois sa soirée finie ne revient pas
EntityEvents.spawned(event => {
  var m = event.entity
  if (!m.tags.contains('atheria_live')) return
  // rechargée hors soirée, ou laissée par une soirée précédente (chunk déchargé à la fin) : elle ne revient pas
  var e = atheriaLiveEtat(m.server)
  if (!e || !m.tags.contains('atheria_live_' + e.id)) event.cancel()
})

// « Les morts gardent leur sac » (attaque de Longoni, nuit du CHM) : à la mort rien ne tombe, et le jeu ne rend le sac qu'à
// la réapparition, selon la règle keepInventory DU MOMENT. Mort pendant la soirée et réapparu après sa fin (écran de mort
// resté ouvert, déconnexion), un joueur perdait tout, sans rien au sol (banc 25/12). Un sac encore plein à la réapparition
// n'a pas été lâché à la mort : il lui revient.
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.PlayerEvent$Clone', event => {
  try {
    if (!event.isWasDeath()) return
    var p = event.getEntity(), mort = event.getOriginal(), sac = p.getInventory()
    // règle encore active, ou mort en spectateur : le jeu vient déjà de tout rendre
    if (mort.getInventory().isEmpty() || mort.isSpectator() || p.level.getGameRules().getBoolean(Java.loadClass('net.minecraft.world.level.GameRules').RULE_KEEPINVENTORY)) return
    // le carnet de quêtes est déjà revenu dans le sac neuf (FTB Quests le rend à chaque mort) : il est remis après le reste
    var deja = []
    for (var i = 0; i < sac.getContainerSize(); i++) if (!sac.getItem(i).isEmpty()) deja.push(sac.getItem(i))
    sac.replaceWith(mort.getInventory())
    deja.forEach(o => sac.add(o))
    p.experienceLevel = mort.experienceLevel; p.totalExperience = mort.totalExperience; p.experienceProgress = mort.experienceProgress
    console.info('[Atheria live] sac rendu à ' + p.username + ' : mort pendant une soirée, réapparu après sa fin')
  } catch (e) { console.error('[Atheria live] sac du mort : ' + e) }
})

ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arg } = event
  var dire = (ctx, s) => { ctx.source.sendSystemMessage(Text.of(s)); return 1 }
  event.register(Commands.literal('live').requires(src => src.hasPermission(2))
    .then(Commands.literal('stop').executes(ctx => {
      var e = atheriaLiveEtat(ctx.source.server)
      if (!e) return dire(ctx, 'Aucune soirée en cours.')
      atheriaLiveTerminer(ctx.source.server, e, false)
      return dire(ctx, 'Soirée arrêtée sans récompense.')
    }))
    .then(Commands.literal('fin').executes(ctx => {
      var e = atheriaLiveEtat(ctx.source.server)
      if (!e) return dire(ctx, 'Aucune soirée en cours.')
      if (e.phase != 'encours') return dire(ctx, 'La soirée n\'a pas commencé (/live stop pour annuler).')
      atheriaLiveTerminer(ctx.source.server, e, true)
      return dire(ctx, 'Soirée terminée, récompenses données.')
    }))
    .then(Commands.literal('etat').executes(ctx => {
      var e = atheriaLiveEtat(ctx.source.server)
      if (!e) return dire(ctx, 'Aucune soirée en cours. Soirées : ' + Object.keys(LIVE.defs).join(', '))
      var sc = Object.keys(e.scores).map(k => k + ' ' + e.scores[k]).join(', ')
      return dire(ctx, LIVE.defs[e.nom].titre + ' : ' + (e.phase == 'annonce' ? (e.t0 > Date.now() ? 'début dans ' + Math.ceil((e.t0 - Date.now()) / 60000) + ' min' : 'début dès que le lieu est prêt') : 'en cours depuis ' + Math.floor((Date.now() - e.t0) / 60000) + ' min') + '. Scores : ' + (sc || 'aucun') + '.')
    }))
    .then(Commands.argument('nom', Arg.STRING.create(event))
      .then(Commands.literal('start')
        .executes(ctx => dire(ctx, atheriaLiveLancer(ctx.source.server, String(Arg.STRING.getResult(ctx, 'nom')), null)))
        .then(Commands.argument('minutes', Arg.INTEGER.create(event))
          .executes(ctx => dire(ctx, atheriaLiveLancer(ctx.source.server, String(Arg.STRING.getResult(ctx, 'nom')), Arg.INTEGER.getResult(ctx, 'minutes'))))))))
})
