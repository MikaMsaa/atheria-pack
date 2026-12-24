// Atheria - événement de la semaine (Mika 22/11, « événements de lore hebdo » validé).
// Chaque lundi à minuit (heure de La Réunion), l'île change d'humeur pour 7 jours. Cinq semaines tournent dans l'ordre,
// pour que chaque joueur, même s'il ne vient que le week-end, voie la radio annoncer quelque chose de nouveau.
// Les autres scripts lisent atheriaSemaine() :
//  - coupeurs : « Les Coupeurs serrent la RN1 » - deux fois plus d'arrêts, butin en bons doublé (atheria_coupeurs.js) ;
//  - marche   : « Le marché noir d'Eniy » - Eniy rachète le butin Spore 50 % plus cher (atheria_eniy.js) ;
//  - cendres  : « Vents de cendres » - tempêtes deux fois plus fréquentes (atheria_tempetes.js) ;
//  - radio    : « La radio paie double » - contrats du jour payés 50 % de plus (atheria_contrats.js) ;
//  - cargaison: « Cargaison supplémentaire » - une caisse des contrebandiers en plus le dimanche à 20 h (atheria_largages.js).
var SEMAINES = [
  ['coupeurs', 'Les Coupeurs serrent la RN1', 'Bacar a doublé les barrages cette semaine. Plus de péages sur les routes, mais ses gars ont les poches pleines.'],
  ['marche', 'Le marché noir d\'Eniy', 'Eniy a un client « à Dubaï ». Cette semaine, il rachète le butin des infectés 50 % plus cher.'],
  ['cendres', 'Vents de cendres', 'Le vent a tourné vers l\'île. 2 fois plus de tempêtes de cendres cette semaine.'],
  ['radio', 'Hodina FM paie double', 'Ça capte bien cette semaine : les contrats du jour de Hodina FM payent 50 % de plus.'],
  ['cargaison', 'Cargaison supplémentaire', 'Les contrebandiers ont un bateau en plus. Une caisse de plus dimanche à 20 h, heure de Paris.']
]

function atheriaSemaineInfo() {
  return SEMAINES[atheriaEniySemaine() % SEMAINES.length]
}

function atheriaSemaine() {
  return atheriaSemaineInfo()[0]
}

// demande = le joueur l'a demandé (/semaine, bouton de l'inventaire) : le HUD le montre tout de suite
function atheriaSemaineAnnoncer(p, demande) {
  var s = atheriaSemaineInfo()
  atheriaHud(p, { t: 'radio', src: 'semaine', texte: s[2], accent: s[1] + '.', i: !!demande })
}

// À la connexion, sauf la première heure de jeu (découverte progressive, Mika 3/12 : trop d'infos d'un coup au début).
// Le débutant la retrouve avec /semaine ou le bouton de l'inventaire.
PlayerEvents.loggedIn(event => {
  var p = event.player
  if (typeof atheriaProgDebutant === 'function' && atheriaProgDebutant(p)) return
  atheriaSemaineAnnoncer(p)
})

// changement de semaine en cours de partie
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 1200 != 900) return
  var w = atheriaEniySemaine()
  if (server.persistentData.getInt('atheria_semaine') == w) return
  server.persistentData.putInt('atheria_semaine', w)
  server.players.forEach(p => atheriaSemaineAnnoncer(p))
})

ServerEvents.commandRegistry(event => {
  event.register(event.commands.literal('semaine').executes(ctx => {
    var p = ctx.source.player
    if (p) atheriaSemaineAnnoncer(p, true)
    return 1
  }))
})
