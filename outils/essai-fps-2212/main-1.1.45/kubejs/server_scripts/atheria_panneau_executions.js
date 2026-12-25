// Atheria - le panneau des exécutions, sur le quai de Longoni (quête « Les exemples », chapitre 1).
// Mika 6/12 a choisi « Poser un vrai tableau sur le quai » : l'étape disait « regarde le panneau des exécutions » mais il n'y
// avait qu'un coffre sur le pont d'un porte-conteneurs. Un tableau (bloc supplementaries:notice_board sur un poteau) est
// posé au démarrage du serveur s'il manque, seulement sur des cases vides. Aucun texte lisible dans le monde : au clic,
// la liste s'affiche à l'écran (note du HUD), avec le nom de Rayade, et l'archive 2 est donnée à qui fait l'étape.
// L'archive 2 n'est plus dans le coffre du bateau (REMISES.retraits, atheria_remises_pnj.js).
var PANNEAU = {
  enCours: {},
  pos: [2543, 67, -3064],
  poteau: [2543, 66, -3064],
  bloc: 'supplementaries:notice_board[facing=west]',
  poteauBloc: 'minecraft:dark_oak_fence',
  quete: '157159353B183695',
  tache: '469C',
  objet: 'atheria:archive_02',
  titre: 'Panneau des exécutions',
  texte: 'PAF, ordre public. Exécutés pour l\'exemple.\n' +
    'Pillage : Ibrahim S., Fahardine M.\n' +
    'Désertion : Abdou K.\n' +
    'Contrebande : Rayade\n' +
    'Rébellion : Soilihi A., Nadjim B.\n\n' +
    'Pas de date à côté de Rayade. Pas de signature de témoin. Juste un nom, et une ligne bien droite pour faire officiel.'
}

ServerEvents.loaded(event => {
  var s = event.server, lv = s.overworld(), BP = Java.loadClass('net.minecraft.core.BlockPos')
  var a = PANNEAU.pos, b = PANNEAU.poteau
  var ici = String(lv.getBlockState(new BP(a[0], a[1], a[2])).getBlock().getDescriptionId())
  if (ici.indexOf('notice_board') >= 0) return
  if (!lv.getBlockState(new BP(a[0], a[1], a[2])).isAir() || !lv.getBlockState(new BP(b[0], b[1], b[2])).isAir()) {
    console.warn('[Atheria panneau] place occupée en ' + a.join(' ') + ' : panneau des exécutions non posé')
    return
  }
  s.runCommandSilent('execute in minecraft:overworld run setblock ' + b.join(' ') + ' ' + PANNEAU.poteauBloc)
  s.runCommandSilent('execute in minecraft:overworld run setblock ' + a.join(' ') + ' ' + PANNEAU.bloc)
  console.info('[Atheria panneau] panneau des exécutions posé en ' + a.join(' '))
})

BlockEvents.rightClicked(event => {
  if ('' + event.hand != 'MAIN_HAND') return
  var k = event.block, p = event.player, a = PANNEAU.pos
  if (!p || k.x != a[0] || k.y != a[1] || k.z != a[2] || String(k.level.dimension) != 'minecraft:overworld') return
  atheriaPanneauClic(p)
  event.cancel()
})

// le clic sur le panneau, par son bloc ou par le grand panneau dessiné autour (atheria_tableaux_decor.js)
function atheriaPanneauClic(p) {
  atheriaHudNoteDemandee(p, PANNEAU.titre, PANNEAU.texte, 'Quai')
  // l'archive 2 (la liste recopiée) pour qui fait l'étape et ne l'a pas encore
  try {
    var r = [null, PANNEAU.quete, PANNEAU.tache, null, []]
    var nomJ = '' + p.username, now = Date.now()
    if (remisePossible(p, r) && pitieCompte(p, PANNEAU.objet) == 0 && !(PANNEAU.enCours[nomJ] && now - PANNEAU.enCours[nomJ] < 21000)) {
      // 11/12 (vrai jeu) : la liste, la page de l'archive, la page de la quête et le nouvel objectif arrivaient ensemble.
      // La liste se lit d'abord (la note reste 17 s à l'écran) ; l'archive, donc la fiche de la quête, arrive 19 s plus tard (essai du 11/12 : à 15 s la fiche recouvrait encore la fin de la note).
      // (attente gardée en mémoire : un joueur qui se déconnecte pendant ces 19 s reclique simplement au retour)
      PANNEAU.enCours[nomJ] = now
      var srv = p.server
      srv.scheduleInTicks(380, () => {
        delete PANNEAU.enCours[nomJ]
        var j = srv.getPlayerList().getPlayerByName(nomJ)
        if (!j) return
        if (pitieCompte(j, PANNEAU.objet) == 0) j.give(PANNEAU.objet)
        console.info('[Atheria panneau] ' + nomJ + ' lit le panneau des exécutions')
      })
    }
  } catch (e) { console.error('[Atheria panneau] ' + e) }
}
