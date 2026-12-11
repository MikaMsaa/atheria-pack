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
  // [acte, date] : 6, 12, 20 et 28 jours après l'ouverture, à 21 h (vendredi 1/1, jeudi 7/1, vendredi 15/1, samedi 23/1/2027)
  dates: [[2, global.atheriaSaisonDate(6)], [3, global.atheriaSaisonDate(12)], [4, global.atheriaSaisonDate(20)], [5, global.atheriaSaisonDate(28)]],
  acteBeta: 2,
  evenements: {
    // la sirène tombe avant l'acte II (qui la demande), la lune de sang avant l'acte III :
    // 4 et 11 jours après l'ouverture, à 21 h (mercredi 30/12 et mercredi 6/1)
    sirene: { date: global.atheriaSaisonDate(4), quete: '442B76F23894199F', lieu: [2624, 66, -3055], r: 40, arc: 0, ou: 'au mur est de Longoni' },
    lune_de_sang: { date: global.atheriaSaisonDate(11), quete: '787E9EDF134DE7C1', lieu: [-1010, 70, -860], r: 48, ou: 'au Refuge de Coconi' }
  }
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
  Object.keys(ATHERIA_EVT).forEach(id => {
    var d = ATHERIA_EVT[id]
    p.removeTag(d.passee); p.removeTag(d.ratt)
    p.persistentData.remove('atheria_ratt_' + id)
  })
}

PlayerEvents.loggedIn(event => actesJoueurRemise(event.server, event.player))

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 200 !== 37) return   // toutes les 10 s
  var t = Date.now()
  var beta = t < ACTES.ouverture
  var cal = actesCalendrier(t)
  if (beta) {
    if (cal < ACTES.acteBeta) { cal = ACTES.acteBeta; server.persistentData.putBoolean('atheria_actes_beta_ouvert', true) }
  } else actesFinBeta(server, cal)
  // ne fait que monter : un acte ouvert plus tôt par l'équipe reste ouvert
  server.runCommandSilent('execute unless score #acte atheria matches ' + cal + '.. run scoreboard players set #acte atheria ' + cal)
  server.players.forEach(p => actesJoueurRemise(server, p))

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
