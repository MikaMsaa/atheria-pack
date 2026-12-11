// Atheria - la radio annonce le stade du joueur quand il monte (atheria-bestiaire, tableau « atheria_stade »).
// Avant (peaufinage 4/12) le mod l'écrivait en ligne grise dans le chat, même pendant la première heure où la radio de
// l'île est encore fermée au débutant. Les phrases passent maintenant par la radio du HUD, marquées « tous » : le HUD
// d'un débutant les garde pour plus tard (découverte progressive, atheria_progressif.js), comme les annonces générales.
// Le mod n'écrit plus rien : « messages_stade » est vide dans kubejs/data/atheria/atheria_directeur/reglages.json.
var STADES_RADIO = {
  2: '...ils changent. Ceux de la route sont plus rapides. Restez groupés.',
  3: 'Des formes nouvelles autour des villes. Elles ne meurent plus comme avant.',
  4: 'Ce qui sort des galeries n\'a plus rien d\'humain. Ne restez pas seul la nuit.',
  5: 'Petite-Terre... tout ce qu\'on craignait est là-bas. Bonne chance.'
}

function atheriaStadeLu(p) {
  var sb = p.server.scoreboard, o = sb.getObjective('atheria_stade')
  if (!o) return 0
  var SH = Java.loadClass('net.minecraft.world.scores.ScoreHolder')
  try { return sb.getOrCreatePlayerScore(SH.forNameOnly(p.username), o).get() } catch (e) { return 0 }
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 200 != 57) return   // le mod recalcule à %200 == 7 : on lit juste après
  server.players.forEach(p => {
    var s = atheriaStadeLu(p)
    if (s < 1) return
    var d = p.persistentData
    var annonce = d.getInt('atheria_stade_annonce')
    // premier passage (joueur existant ou nouveau) : on note le stade sans rien dire
    if (annonce < 1) { d.putInt('atheria_stade_annonce', s); return }
    if (s <= annonce) return
    // le stade monte souvent à la fin d'une quête : la radio attend que la fiche de quête soit passée (nouvel essai 10 s après)
    if (typeof atheriaFichesEnCours === 'function' && atheriaFichesEnCours(p)) return
    d.putInt('atheria_stade_annonce', s)
    var texte = STADES_RADIO[s]
    if (texte && typeof atheriaHud === 'function') atheriaHud(p, { t: 'radio', src: 'balise', texte: texte, accent: '', tous: true })
  })
})
