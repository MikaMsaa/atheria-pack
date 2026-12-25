// Atheria - le chapitre final « CHM » (essai complet du 22/12).
// La nuit du CHM est animée à la main par l'équipe (récit : « Événement live - déroulé recommandé »). Ce script ne fait
// que la clore proprement, d'une commande d'opérateur :
//   /atheria_final camps                              qui est en ligne dans quel camp
//   /atheria_final vainqueur remede|graine|ordre|mer  clôt la nuit (à relancer avec le bon camp en cas d'erreur)
// La clôture retient le camp gagnant, marque « final_termine » les joueurs EN LIGNE qui ont choisi un camp (la quête
// « Survivant d'Atheria » leur donne alors le livre et le titre ; le script les donne lui-même à ceux qui n'ont pas fini
// « Fortifier »), et montre l'épilogue à tout le serveur. Le livre de l'épilogue se lit ensuite au clic droit.
// Avant : il fallait poser le score #final à la main, il marquait pour toujours quiconque prenait un camp (même un mois
// après la nuit), les 4 épilogues du récit n'existaient nulle part dans le pack et le livre ne s'ouvrait pas.
var FINAL = {
  cle: 'atheria_final_vainqueur',
  livre: 'atheria:livre_epilogue',
  // textes du récit (« Épilogues »), nombres en chiffres
  camps: {
    remede: {
      tag: 'camp_final_remede', nom: 'Le remède maintenant', gagnant: 'Les Goblini emportent Hajar.',
      lignes: ['Skipoutchou a tenu parole. 300 doses. 300 personnes qui ne se réveilleront pas parmi les Comocos. Il n\'y en aura pas d\'autres.',
        'On a sauvé 300 vies avec une seule, et personne ne saura jamais si le calcul était juste.']
    },
    graine: {
      tag: 'camp_final_graine', nom: 'La graine', gagnant: 'Hajar reste libre, au Refuge de Coconi.',
      lignes: ['Hajar vit à Coconi. Elle plante du manioc dans le jardin de Zaida, un manioc qui ne rend personne malade. Dans 10 ans, peut-être, il y aura un remède.',
        'En attendant, les Comocos passent près d\'elle sans la voir. Parfois, ils s\'arrêtent comme s\'ils écoutaient quelqu\'un qui parle très loin.']
    },
    ordre: {
      tag: 'camp_final_ordre', nom: 'L\'ordre', gagnant: 'La PAF remet Hajar à Pax.',
      lignes: ['Les portes de Longoni se sont refermées. Derrière, les gens tombent moins malades. Devant, ils font la queue avec leurs papiers, comme avant.',
        'Pax a obtenu son pays. Il l\'appelle Atheria. Sur le quai, un nouveau panneau annonce la distribution des doses. La liste des pièces à fournir tient sur 2 pages.']
    },
    mer: {
      tag: 'camp_final_mer', nom: 'Partir', gagnant: 'Hajar prend la mer.',
      lignes: ['On l\'a vue partir à l\'aube dans une pirogue à balancier, vers les autres îles. Il n\'y aura pas de remède pour Atheria. Il n\'y aura pas non plus de propriétaire pour Hajar.',
        'Quelque part au large, une fille aux cheveux-racines dessine sur une carte un monde qui ne la cherchera plus.']
    }
  }
}

function finalCampDe(p) {
  for (var c in FINAL.camps) if (p.tags.contains(FINAL.camps[c].tag)) return c
  return null
}

// le livre de l'épilogue raconte la fin du camp gagnant (même lecteur que les archives, atheria_campagne.js)
function finalTexte(server) {
  var c = FINAL.camps[String(server.persistentData.getString(FINAL.cle))]
  if (c && global.ATHERIA_TEXTES) global.ATHERIA_TEXTES[FINAL.livre] = { titre: 'Épilogue : ' + c.nom, lignes: c.lignes }
  return c
}

function finalClore(server, camp) {
  var c = FINAL.camps[camp], n = 0
  server.persistentData.putString(FINAL.cle, camp)
  finalTexte(server)
  server.players.forEach(p => {
    if (!finalCampDe(p)) return
    n++
    p.addTag('final_termine')
    // « Survivant d'Atheria » passe après « Fortifier » dans le livre : le participant qui n'a pas livré ses matériaux
    // reçoit quand même le livre et le titre, ici (récit : « tous les participants »)
    if (p.tags.contains('titre_survivant_s1') || (typeof ch5Quete === 'function' && ch5Quete(p, '08A6475AF12F1C4E') == 'finie')) return
    p.addTag('titre_survivant_s1')
    p.give(FINAL.livre)
  })
  if (typeof atheriaHudBanniereTous === 'function') atheriaHudBanniereTous(server, 'quete', 'LA NUIT DU CHM EST FINIE', c.nom, c.gagnant + ' L\'épilogue est dans le livre remis à chaque participant.')
  server.runCommandSilent('execute as @a at @s run playsound minecraft:ui.toast.challenge_complete master @s ~ ~ ~ 1 0.8')
  server.tell(Text.gold('★ Épilogue : ' + c.nom))
  c.lignes.forEach(l => server.tell(Text.gray(l)))
  console.info('[Atheria final] clôture : ' + camp + ', ' + n + ' participant(s) en ligne')
  return n
}

ServerEvents.loaded(event => finalTexte(event.server))

ItemEvents.rightClicked('atheria:livre_epilogue', event => {
  if (finalTexte(event.server) && typeof atheriaLire === 'function') atheriaLire(event.player, FINAL.livre, event.hand)
})

ServerEvents.commandRegistry(event => {
  var C = event.commands
  var vainqueur = C.literal('vainqueur')
  Object.keys(FINAL.camps).forEach(camp => vainqueur.then(C.literal(camp).executes(ctx => {
    var n = finalClore(ctx.source.server, camp)
    ctx.source.sendSystemMessage(Text.of('Nuit du CHM close : ' + FINAL.camps[camp].nom + '. ' + n + ' participant(s) en ligne marqué(s).'))
    return 1
  })))
  event.register(C.literal('atheria_final').requires(s => s.hasPermission(2))
    .then(C.literal('camps').executes(ctx => {
      var par = {}
      ctx.source.server.players.forEach(p => { var c = finalCampDe(p) || 'sans camp'; (par[c] = par[c] || []).push(String(p.username)) })
      var l = Object.keys(par).map(c => c + ' (' + par[c].length + ') : ' + par[c].join(', '))
      ctx.source.sendSystemMessage(Text.of(l.length ? l.join(' | ') : 'Personne en ligne.'))
      return 1
    }))
    .then(vainqueur))
})
