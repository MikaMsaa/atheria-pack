// priority: 0
// Calendrier des actes et des deux grands événements (audit des chapitres 1 et 2, Mika 6/12 : « après Rayek on voit Eniy
// et c'est tout », « perfectionner au moins 2 chapitres entiers »).
// Avant ce script, rien n'ouvrait jamais l'acte II (le score #acte restait à 1) et la sirène comme la lune de sang
// n'existaient que si l'équipe les lançait à la main : le chapitre 2 ne pouvait jamais commencer.
//
// 1. Actes : le score #acte (lu par atheria:boucle, qui pose les tags acte_N sur tous les joueurs) monte tout seul aux
//    dates prévues (21 h, heure de Paris). Il ne descend jamais : l'équipe peut toujours ouvrir un acte plus tôt.
// 2. Sirène et lune de sang : si l'équipe ne les a pas lancées avant leur date, elles démarrent toutes seules, au lieu
//    par défaut si aucun lieu n'a été fixé. Annonce 30 min et 5 min avant. Ensuite, le rattrapage habituel s'ouvre.
// 3. Bêta (avant le jour de l'ouverture) : l'acte II est ouvert, et chaque événement démarre à la tombée de la nuit
//    dès qu'un joueur connecté a sa quête ouverte, pour que les testeurs puissent jouer les deux chapitres en entier.
//    Si le monde de la bêta est gardé à l'ouverture, tout ce que la bêta a avancé est remis au calendrier.
// 4. Dates (11/12) : tout se compte en jours depuis l'ouverture (startup_scripts/atheria_saison.js, samedi 26/12/2026 à
//    21 h, heure de Paris). Avant, les dates étaient écrites ici en dur et restées sur l'ancienne ouverture du 19/12 :
//    la sirène serait passée le 23/12 et l'acte II se serait ouvert le 25/12, avant même l'ouverture du serveur.
var ACTES = {
  ouverture: global.atheriaSaisonDate(0, -21),   // le jour de l'ouverture à minuit, heure de Paris : fin de la bêta
  // Mika 12/12 : « pour la sortie seuls le prologue et le chapitre 1 seront disponibles, on ouvrira un chapitre par
  // semaine, le reste restera en gris ». Un chapitre s'ouvre donc chaque samedi à 21 h (heure de Paris), 7, 14, 21, 28 et
  // 35 jours après l'ouverture (2/1, 9/1, 16/1, 23/1 et 30/1/2027). C'est LA table à changer si le rythme bouge.
  // Les actes suivent les chapitres qu'ils ouvrent (tâche « acte_N » de la première quête) : acte II avec le chapitre 2,
  // III avec le 3, IV avec le 5, V avec le final. Le chapitre 4 n'avait pas de verrou : il a le sien (« chapitre_4 »).
  // Avant : actes à 6, 12, 20 et 28 jours, et rien ne retenait le chapitre 4.
  chapitres: [
    { n: 2, id: '74D81718B49D6FD1', nom: 'Chapitre 2', titre: 'La Route', jours: 7, acte: 2 },
    { n: 3, id: '3D9521852B05216C', nom: 'Chapitre 3', titre: 'Les Goblini', jours: 14, acte: 3 },
    { n: 4, id: '6A0FFFBDABB1858F', nom: 'Chapitre 4', titre: 'Sous la ville', jours: 21, etape: 'chapitre_4' },
    { n: 5, id: '4FDB1F232230A896', nom: 'Chapitre 5', titre: 'Petite-Terre', jours: 28, acte: 4 },
    { n: 6, id: '517F3E985BD3B294', nom: 'Final', titre: 'CHM', jours: 35, acte: 5 }
  ],
  dates: [],   // [acte, date], rempli plus bas à partir des chapitres
  acteBeta: 2,
  evenements: {
    // la sirène tombe avant le chapitre 2 (qui la demande), la lune de sang avant le chapitre 3 :
    // 4 et 11 jours après l'ouverture, à 21 h (mercredi 30/12 et mercredi 6/1)
    sirene: { date: global.atheriaSaisonDate(4), quete: '442B76F23894199F', lieu: [2624, 66, -3055], r: 40, arc: 0, ou: 'au mur est de Longoni' },
    lune_de_sang: { date: global.atheriaSaisonDate(11), quete: '787E9EDF134DE7C1', lieu: [-1010, 70, -860], r: 48, ou: 'au Refuge de Coconi' }
  }
}

ACTES.chapitres.forEach(c => { c.date = global.atheriaSaisonDate(c.jours); if (c.acte) ACTES.dates.push([c.acte, c.date]) })

// étiquette que le joueur doit porter pour que le chapitre soit ouvert pour lui
function actesEtiquette(c) { return c.etape || ('acte_' + c.acte) }

// plus haut chapitre ouvert par le calendrier (1 = seuls le prologue et le chapitre 1)
function actesChapitreCalendrier(t) {
  var n = 1
  ACTES.chapitres.forEach(c => { if (t >= c.date) n = c.n })
  return n
}

// plus haut chapitre ouvert, calendrier ou commande de l'équipe (/chapitres ouvrir)
function actesChapitreOuvert(server, t) {
  return Math.max(actesChapitreCalendrier(t), Number(server.persistentData.getInt('atheria_chapitres_main')) || 0)
}

var ACTES_JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
var ACTES_MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
var ACTES_MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
// date à l'heure de Paris : [jour de la semaine 0-6, jour du mois, mois 0-11, heure]
function actesDateParis(ms) {
  try {
    var z = Java.loadClass('java.time.ZonedDateTime').ofInstant(Java.loadClass('java.time.Instant').ofEpochMilli(ms), Java.loadClass('java.time.ZoneId').of('Europe/Paris'))
    return [Number(z.getDayOfWeek().getValue()) % 7, Number(z.getDayOfMonth()), Number(z.getMonthValue()) - 1, Number(z.getHour())]
  } catch (e) {
    var d = new Date(ms + 3600000)   // secours : heure d'hiver
    return [d.getUTCDay(), d.getUTCDate(), d.getUTCMonth(), d.getUTCHours()]
  }
}
// « sam. 2 janv. » et « Ouvre le samedi 2 janvier à 21 h, heure de Paris. »
function actesDateCourte(ms) { var d = actesDateParis(ms); return ACTES_JOURS[d[0]].substring(0, 3) + '. ' + d[1] + (d[1] == 1 ? 'er' : '') + ' ' + ACTES_MOIS_COURTS[d[2]] }
function actesDateLongue(ms) { var d = actesDateParis(ms); return ACTES_JOURS[d[0]] + ' ' + d[1] + (d[1] == 1 ? 'er' : '') + ' ' + ACTES_MOIS[d[2]] + ' à ' + d[3] + ' h' }

// Liste des chapitres encore fermés POUR CE JOUEUR, envoyée à son carnet de quêtes (HUD 1.1.20 : chapitres en gris avec
// leur date, impossibles à ouvrir). On regarde ses étiquettes, pas le calendrier : un acte ouvert à la main compte aussi.
var ACTES_ENVOI = {}
function actesChapitresEnvoyer(p, force) {
  if (typeof atheriaHud !== 'function') return
  var ids = [], courts = [], quands = []
  ACTES.chapitres.forEach(c => {
    if (p.tags.contains(actesEtiquette(c))) return
    ids.push(c.id); courts.push(actesDateCourte(c.date)); quands.push('Ouvre le ' + actesDateLongue(c.date) + ', heure de Paris.')
  })
  var cle = ids.join(','), nom = '' + p.username
  if (!force && ACTES_ENVOI[nom] === cle) return
  ACTES_ENVOI[nom] = cle
  atheriaHud(p, { t: 'chapitres', ids: cle, courts: courts.join('|'), quands: quands.join('|') })
}

// Le calendrier (ou l'équipe) vient d'ouvrir un chapitre : étiquettes, puis annonce à tout le monde.
function actesChapitresAppliquer(server, t) {
  var niveau = actesChapitreOuvert(server, t)
  ACTES.chapitres.forEach(c => { if (c.etape && c.n <= niveau) server.runCommandSilent('tag @a[tag=!' + c.etape + '] add ' + c.etape) })
  var data = server.persistentData
  var dit = data.contains('atheria_chapitres_annonce') ? Number(data.getInt('atheria_chapitres_annonce')) : -1
  if (dit < 0) { data.putInt('atheria_chapitres_annonce', niveau); return niveau }   // premier passage : rien à annoncer
  if (niveau > dit) {
    data.putInt('atheria_chapitres_annonce', niveau)
    var c = ACTES.chapitres.filter(x => x.n == niveau)[0]
    if (c && t >= ACTES.ouverture && typeof atheriaHudBanniereTous === 'function') {
      atheriaHudBanniereTous(server, 'evenement', 'Histoire', c.nom + ' ouvert', c.titre + '. Ouvre ton carnet de quêtes pour la suite.')
      if (typeof atheriaSonsMusiqueTous === 'function' && !(typeof atheriaLiveEtat === 'function' && atheriaLiveEtat(server))) atheriaSonsMusiqueTous(server, 'chapitre')
      console.info('[actes] ' + c.nom + ' ouvert')
    }
  }
  return niveau
}

function actesCalendrier(t) {
  var n = 1
  ACTES.dates.forEach(d => { if (t >= d[1]) n = d[0] })
  return n
}

// nombre de minutes entières avant la date, pour les annonces
function actesAnnonce(server, id, ev, t) {
  var e = atheriaEvt(server, id)
  var reste = Math.ceil((ev.date - t) / 60000)
  var deja = e.getInt('annonce_auto')
  var palier = reste <= 5 ? 5 : (reste <= 30 ? 30 : 0)
  if (!palier || deja === palier) return
  e.putInt('annonce_auto', palier)
  var d = ATHERIA_EVT[id]
  atheriaHudBanniereTous(server, 'evenement', 'Dans ' + reste + ' min', d.nom, 'Rendez-vous ' + ev.ou + '. Ceux qui seront là compteront pour la quête.')
}

function actesLieuParDefaut(server, id, ev) {
  var e = atheriaEvt(server, id)
  if (e.contains('dim')) return e
  // hauteur fixe : le tronçon n'est en général pas chargé (la hauteur lue serait -64) ; la présence tolère 64 blocs d'écart
  e.putDouble('x', ev.lieu[0] + 0.5); e.putDouble('y', ev.lieu[1]); e.putDouble('z', ev.lieu[2] + 0.5)
  e.putString('dim', 'minecraft:overworld')
  e.putInt('r', ev.r)
  if (ev.arc !== undefined) e.putDouble('arc', ev.arc)
  return e
}

function actesDemarrer(server, id, beta) {
  var d = ATHERIA_EVT[id], ev = ACTES.evenements[id]
  var e = actesLieuParDefaut(server, id, ev)
  if (e.getBoolean('actif') || e.getBoolean('fini')) return
  e.putBoolean('actif', true)
  e.putInt('ecoule', 0)
  e.putInt('duree', d.duree * 60)
  e.put('presence', atheriaTag()); e.put('morts', atheriaTag())
  if (beta) server.persistentData.putBoolean('atheria_actes_beta', true)
  atheriaHudBanniereTous(server, 'evenement', 'Événement', d.nom, d.debut)
  if (id == 'sirene') atheriaQcineSirene(server)
  console.info('[actes] ' + id + ' lancé automatiquement' + (beta ? ' (bêta)' : ''))
}

// quête ouverte pour ce joueur (débloquée, pas encore faite)
function actesQueteOuverte(p, code) {
  try {
    var f = Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile').INSTANCE
    var q = f.getQuest(Java.loadClass('dev.ftb.mods.ftbquests.quest.QuestObjectBase').parseCodeString(code))
    if (!q) return false
    var td = Java.loadClass('dev.ftb.mods.ftbquests.quest.TeamData').get(p)
    return td.canStartTasks(q) && !td.isCompleted(q)
  } catch (err) { return false }
}

// si la bêta a avancé le monde et qu'il est gardé à l'ouverture : retour au calendrier
function actesFinBeta(server, cal) {
  var data = server.persistentData
  if (!data.getBoolean('atheria_actes_beta_ouvert') && !data.getBoolean('atheria_actes_beta')) return
  data.remove('atheria_actes_beta_ouvert'); data.remove('atheria_actes_beta')
  server.runCommandSilent('scoreboard players set #acte atheria ' + cal)
  Object.keys(ATHERIA_EVT).forEach(id => data.remove('atheria_evt_' + id))
  data.putInt('atheria_actes_remise', Number(data.getInt('atheria_actes_remise')) + 1)
  console.info('[actes] fin de la bêta : actes et événements remis au calendrier (acte ' + cal + ')')
}

function actesJoueurRemise(server, p) {
  var remise = Number(server.persistentData.getInt('atheria_actes_remise'))
  if (!remise || p.persistentData.getInt('atheria_actes_remise') === remise) return
  p.persistentData.putInt('atheria_actes_remise', remise)
  var cal = actesCalendrier(Date.now())
  for (var n = cal + 1; n <= 5; n++) p.removeTag('acte_' + n)
  var ouvert = actesChapitreOuvert(server, Date.now())
  ACTES.chapitres.forEach(c => { if (c.etape && c.n > ouvert) p.removeTag(c.etape) })
  Object.keys(ATHERIA_EVT).forEach(id => {
    var d = ATHERIA_EVT[id]
    p.removeTag(d.passee); p.removeTag(d.ratt)
    p.persistentData.remove('atheria_ratt_' + id)
  })
}

PlayerEvents.loggedIn(event => {
  actesJoueurRemise(event.server, event.player)
  var nom = '' + event.player.username
  delete ACTES_ENVOI[nom]
  // le carnet du joueur reçoit la liste une fois ses étiquettes posées (atheria:boucle) et son jeu prêt
  // getPlayerByName, pas server.getPlayer(nom) : celui-ci cherche d'abord un UUID, échoue sur un pseudo et l'envoi n'avait jamais lieu
  event.server.scheduleInTicks(100, () => { var p = event.server.getPlayerList().getPlayerByName(nom); if (p) actesChapitresEnvoyer(p, true) })
})

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 200 !== 37) return   // toutes les 10 s
  var t = Date.now()
  var beta = t < ACTES.ouverture
  var cal = actesCalendrier(t)
  if (beta) {
    if (cal < ACTES.acteBeta) { cal = ACTES.acteBeta; server.persistentData.putBoolean('atheria_actes_beta_ouvert', true) }
  } else actesFinBeta(server, cal)
  // un chapitre ouvert à la main par l'équipe (/chapitres ouvrir) ouvre aussi son acte
  var main = Number(server.persistentData.getInt('atheria_chapitres_main')) || 0
  ACTES.chapitres.forEach(c => { if (c.acte && c.n <= main && c.acte > cal) cal = c.acte })
  // ne fait que monter : un acte ouvert plus tôt par l'équipe reste ouvert
  server.runCommandSilent('execute unless score #acte atheria matches ' + cal + '.. run scoreboard players set #acte atheria ' + cal)
  server.players.forEach(p => actesJoueurRemise(server, p))
  actesChapitresAppliquer(server, t)
  // liste des chapitres fermés : renvoyée dès qu'elle change pour un joueur, et toutes les 5 minutes par sécurité
  var tout = server.tickCount % 6000 === 37
  server.players.forEach(p => actesChapitresEnvoyer(p, tout))

  Object.keys(ACTES.evenements).forEach(id => {
    var ev = ACTES.evenements[id]
    var k = 'atheria_evt_' + id
    var e = server.persistentData.contains(k) ? server.persistentData.getCompound(k) : null
    if (e && (e.getBoolean('actif') || e.getBoolean('fini'))) return
    if (beta) {
      // bêta : à la tombée de la nuit, dès qu'un joueur a la quête ouverte
      if (!atheriaNuit(server.getLevel('minecraft:overworld'))) return
      var attend = false
      server.players.forEach(p => { if (!attend && atheriaCompte(p) && actesQueteOuverte(p, ev.quete)) attend = true })
      if (attend) actesDemarrer(server, id, true)
      return
    }
    if (t >= ev.date) actesDemarrer(server, id, false)
    else if (ev.date - t <= 30 * 60000) actesAnnonce(server, id, ev, t)
  })
})

// /chapitres : état des chapitres et ouverture à la main par l'équipe (Mika 12/12 : « on ouvrira un chapitre par semaine »).
// Le calendrier ouvre tout seul chaque samedi à 21 h ; la commande sert à ouvrir plus tôt. Une ouverture ne se reprend pas.
ServerEvents.commandRegistry(event => {
  var Commands = event.commands, Arguments = event.arguments
  var etat = ctx => {
    var server = ctx.source.server, t = Date.now(), niveau = actesChapitreOuvert(server, t)
    ctx.source.sendSystemMessage(Text.yellow('Prologue et chapitre 1 : ouverts' + (t < ACTES.ouverture ? ' (bêta : chapitre 2 ouvert aussi)' : '') + '.'))
    ACTES.chapitres.forEach(c => {
      ctx.source.sendSystemMessage(Text.of(c.nom + ' (' + c.titre + ') : ' + (c.n <= niveau ? 'OUVERT' : 'fermé, ouvre le ' + actesDateLongue(c.date) + ' (Paris)')))
    })
    return 1
  }
  event.register(Commands.literal('chapitres').requires(s => s.hasPermission(2))
    .executes(etat)
    .then(Commands.literal('etat').executes(etat))
    .then(Commands.literal('ouvrir').then(Commands.argument('numero', Arguments.INTEGER.create(event)).executes(ctx => {
      var server = ctx.source.server, n = Arguments.INTEGER.getResult(ctx, 'numero')
      var c = ACTES.chapitres.filter(x => x.n == n)[0]
      if (!c) { ctx.source.sendSystemMessage(Text.red('Numéro de 2 à 6 (6 = le final).')); return 0 }
      if (n <= actesChapitreOuvert(server, Date.now())) { ctx.source.sendSystemMessage(Text.yellow(c.nom + ' est déjà ouvert.')); return 1 }
      server.persistentData.putInt('atheria_chapitres_main', n)
      ctx.source.sendSystemMessage(Text.green(c.nom + ' ouvert pour tout le monde, avec les chapitres d\'avant. Effet dans les 10 secondes.'))
      console.info('[actes] ' + c.nom + ' ouvert à la main par ' + ctx.source.textName)
      return 1
    }))))
})
