// Atheria - la carte de survivant sert à quelque chose (Mika 6/12 : « donne une utilité à la carte de survivant »).
// La carte (atheria_accueil:carte_survivant, remise au contrôle de Rayek) porte des mentions au verso, chacune liée à un
// tag de l'histoire (atheria_accueil-server.toml). Chaque mention ouvre un service, à condition d'avoir sa carte sur soi :
//  - Recensé · PAF      (q_ch1_checkpoint)  : la Docteure Saouda remet un kit de soins par jour ;
//  - Droits CAF         (atheria_mention_caf) : le Brigadier Rayek verse l'allocation, 8 bons CAF par semaine ;
//  - Accueilli à Coconi (q_ch2_zaid)        : le Chef Moula sert un repas chaud par jour ;
//  - Péage RN1 réglé    (q_ch2_peage)       : les Coupeurs de Bacar laissent passer sur présentation, une fois par jour.
// Les services se demandent aux PNJ (réponse « Montrer ma carte » des dialogues) : /atheria_carte <service> <joueur>.
// Carte perdue : Rayek en refait une (réponse de son dialogue, /atheria_accueil carte).
var CARTE_SURV = {
  objet: 'atheria_accueil:carte_survivant',
  jour: 24 * 3600 * 1000,
  services: {
    soins: { tag: 'q_ch1_checkpoint', mention: 'Recensé · PAF', delai: 1, pnj: 'Docteure Saouda',
      donner: ['firstaid:bandage 2', 'firstaid:plaster 2', 'firstaid:morphine 1'],
      texte: '« Recensé, tu as droit au kit. Un par jour, pas un de plus. Et tu reviens me voir si ça s\'infecte. »' },
    allocation: { tag: 'atheria_mention_caf', mention: 'Droits CAF', delai: 7, pnj: 'Brigadier Rayek',
      donner: ['atheria:bon_caf 8'],
      texte: '« Allocation versée. Ne dépensez pas tout chez Eniy. » Il tamponne la carte, 2 fois.' },
    repas: { tag: 'q_ch2_zaid', mention: 'Accueilli à Coconi', delai: 1, pnj: 'Chef Moula',
      donner: ['farmersdelight:beef_stew 1', 'farmersdelight:vegetable_soup 1'],
      texte: '« T\'es des nôtres maintenant. Assieds-toi, mange chaud. Demain, pareil. »' }
  },
  peage: { tag: 'q_ch2_peage', mention: 'Péage RN1 réglé', delai: 1 }
}

function atheriaSurvSurSoi(p) {
  return atheriaCompter(p, CARTE_SURV.objet) > 0
}

// la mention est sur la carte (tag de l'histoire) et la carte est sur le joueur
function atheriaSurvMention(p, tag) {
  return p.tags.contains(tag) && atheriaSurvSurSoi(p)
}

function atheriaSurvDelai(p, cle, jours) {
  var d = p.persistentData, k = 'atheria_carte_' + cle
  var reste = Number(d.getLong(k)) + jours * CARTE_SURV.jour - Date.now()
  return reste > 0 ? reste : 0
}

function atheriaSurvDuree(ms) {
  var h = Math.ceil(ms / 3600000)
  return h >= 24 ? Math.ceil(h / 24) + ' jour' + (h > 24 ? 's' : '') : h + ' h'
}

function atheriaSurvService(p, cle) {
  var s = CARTE_SURV.services[cle]
  if (!s) return 0
  if (!atheriaSurvSurSoi(p)) {
    atheriaHudAction(p, CARTE_SURV.objet, '« Ta carte de survivant ? Sans carte, rien. Le Brigadier Rayek t\'en refait une à la porte du district. »', 'rouge')
    return 0
  }
  if (!p.tags.contains(s.tag)) {
    atheriaHudAction(p, CARTE_SURV.objet, 'Il manque la mention « ' + s.mention + ' » sur ta carte.', 'rouge')
    return 0
  }
  var reste = atheriaSurvDelai(p, cle, s.delai)
  if (reste > 0) {
    atheriaHudAction(p, CARTE_SURV.objet, '« Déjà servi. Reviens dans ' + atheriaSurvDuree(reste) + '. »', '')
    return 0
  }
  p.persistentData.putLong('atheria_carte_' + cle, Date.now())
  s.donner.forEach(g => p.server.runCommandSilent('give ' + p.username + ' ' + g))
  if (cle === 'allocation' && typeof atheriaEcoNoter === 'function') atheriaEcoNoter(p, 'allocation_caf', 8)
  atheriaHudBanniere(p, 'quete', 'Carte de survivant', s.pnj + ' · ' + s.mention, s.texte)
  p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:item.book.page_turn player @s ~ ~ ~ 0.8 1')
  return 1
}

// appelé par les Coupeurs avant de réclamer leur péage (atheria_coupeurs.js) : vrai si la carte a suffi
function atheriaSurvPeage(p, groupe) {
  if (!atheriaSurvMention(p, CARTE_SURV.peage.tag) || atheriaSurvDelai(p, 'peage', CARTE_SURV.peage.delai) > 0) return false
  p.persistentData.putLong('atheria_carte_peage', Date.now())
  groupe.forEach(q => {
    q.persistentData.putLong('atheria_laissez_passer', Date.now() + COUPEURS.laissezPasserMin * 60 * 1000)
    atheriaHudBanniere(q, 'fin', 'Carte présentée', q == p ? 'Péage RN1 réglé' : p.username + ' a montré sa carte',
      '« T\'as déjà payé Bacar, toi ? ...Ouais, c\'est tamponné. Passe. Une fois par jour, hein. »')
  })
  return true
}

ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arguments } = event
  var racine = Commands.literal('atheria_carte').requires(s => s.hasPermission(2))
  Object.keys(CARTE_SURV.services).forEach(cle => {
    racine.then(Commands.literal(cle).then(Commands.argument('joueur', Arguments.PLAYER.create(event)).executes(ctx =>
      atheriaSurvService(Arguments.PLAYER.getResult(ctx, 'joueur'), cle))))
  })
  // carte perdue : Rayek en refait une, seulement à qui n'en a plus (pas de doublons à revendre)
  racine.then(Commands.literal('refaire').then(Commands.argument('joueur', Arguments.PLAYER.create(event)).executes(ctx => {
    var p = Arguments.PLAYER.getResult(ctx, 'joueur')
    if (atheriaSurvSurSoi(p)) { atheriaHudAction(p, CARTE_SURV.objet, '« Elle est dans ta poche, ta carte. Regarde mieux. »', ''); return 0 }
    if (!p.tags.contains('q_ch1_checkpoint')) return 0
    p.server.runCommandSilent('atheria_accueil carte ' + p.username)
    atheriaHudBanniere(p, 'quete', 'Carte de survivant', 'Nouvelle carte', '« Perdue ? Ça arrive. Mêmes mentions, même photo. Essaie de garder celle-là. »')
    return 1
  })))
  event.register(racine)
})
