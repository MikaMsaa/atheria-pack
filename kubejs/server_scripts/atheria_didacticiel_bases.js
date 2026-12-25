// Atheria - les bases pour ceux qui n'ont jamais joué à Minecraft, et les touches au moment où on en a besoin
// (audit « impressionner », 6/12 : le didacticiel apprenait Atheria, jamais « casser, fabriquer, manger » ; et toutes les
// touches tombaient d'un coup). Même bannière, même file et même pause que atheria_didacticiel.js.
// Une leçon de base ne s'affiche QUE si le joueur ne l'a pas déjà faite tout seul : un habitué ne voit rien.
//  casser    : aucun bloc cassé après 2 min de jeu ;
//  fabriquer : a déjà cassé des blocs mais n'a rien fabriqué après 8 min ;
//  manger    : faim à 6 cuisses ou moins et n'a encore jamais mangé ;
//  arme      : première arme à feu en main (les touches réelles du joueur, [[...]] remplacé par le HUD) ;
//  parkour   : après 15 min de jeu.
// Les joueurs qui ont fini le didacticiel de survie (déjà installés) ne voient que la leçon de l'arme.
var DIDA_BASES = {
  periode: 40,
  casserSec: 120,
  fabriquerSec: 480,
  parkourSec: 900,
  faim: 12,
  textes: {
    casser: ['Récolter', 'Maintiens [[key.attack]] sur un bloc pour le casser : ce qui tombe va dans ton sac ([[key.inventory]]). La molette ou les touches 1 à 9 changent l\'objet en main.'],
    fabriquer: ['Fabriquer', '[[key.inventory]] ouvre ton sac : sa petite grille fabrique. 4 planches donnent une table de fabrication pour les gros objets. Clique sur un objet de la liste à droite pour voir sa recette.'],
    manger: ['Manger', 'Ta faim baisse. Tiens de la nourriture et maintiens [[key.use]]. Le ventre vide ou la gorge sèche, tu ne guéris plus.'],
    arme: ['Ton arme', '[[key.tacz.aim.desc]] pour viser, [[key.tacz.shoot.desc]] pour tirer, [[key.tacz.reload.desc]] pour recharger avec des munitions dans ton sac. [[key.tacz.fire_select.desc]] change le mode de tir. Tout est dans F4.'],
    // 11/12 : la course rapide n'a pas de touche dans les réglages du pack, la leçon affichait « (touche non attribuée) »
    parkour: ['Le parkour', 'En courant, [[key.parcool.hang]] contre un rebord pour t\'y accrocher. [[key.parcool.breakfall]] juste avant de toucher le sol amortit la chute.']
  }
}

function atheriaDidaBasesFait(p, id) {
  return p.persistentData.getBoolean('atheria_dida_' + id)
}

// Marque une leçon comme apprise sans rien montrer (le joueur l'a faite tout seul)
function atheriaDidaBasesAppris(p, id) {
  if (!atheriaDidaBasesFait(p, id)) p.persistentData.putBoolean('atheria_dida_' + id, true)
}

function atheriaDidaBasesMontre(p, id) {
  if (atheriaDidaBasesFait(p, id)) return true
  if (typeof atheriaDidaPret !== 'function' || !atheriaDidaPret(p)) return false
  if (typeof ppasEnCours === 'function' && ppasEnCours(p)) return false   // premiers pas : pas de leçon avant le carnet
  var d = DIDA.dernier[p.username]
  var pause = typeof atheriaProgDebutant === 'function' && atheriaProgDebutant(p) ? DIDA.pauseDebutantSec : DIDA.pauseSec
  if (d && Date.now() - d < pause * 1000) return false
  DIDA.dernier[p.username] = Date.now()
  p.persistentData.putBoolean('atheria_dida_' + id, true)
  atheriaHudBanniere(p, 'astuce', 'Astuce', DIDA_BASES.textes[id][0], DIDA_BASES.textes[id][1])
  console.info('[Atheria didacticiel bases] ' + p.username + ' : ' + id)
  return true
}

BlockEvents.broken(event => {
  try { if (event.player) atheriaDidaBasesAppris(event.player, 'casser') } catch (e) {}
})

ItemEvents.crafted(event => {
  try { if (event.player) atheriaDidaBasesAppris(event.player, 'fabriquer') } catch (e) {}
})

ItemEvents.foodEaten(event => {
  try { if (event.player) atheriaDidaBasesAppris(event.player, 'manger') } catch (e) {}
})

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % DIDA_BASES.periode != 7) return
  server.players.forEach(p => {
    try {
      if (p.isSpectator() || p.isCreative()) return
      var data = p.persistentData
      if (data.getBoolean('atheria_dida_bases_fini')) return
      // didacticiel de survie fini (joueur installé, compteur arrêté) : les bases sont acquises, seule l'arme reste
      if (data.getBoolean('atheria_dida_fini')) ['casser', 'fabriquer', 'manger', 'parkour'].forEach(id => atheriaDidaBasesAppris(p, id))
      var sec = data.getInt('atheria_dida_sec')
      if (!atheriaDidaBasesFait(p, 'casser') && sec >= DIDA_BASES.casserSec) atheriaDidaBasesMontre(p, 'casser')
      if (!atheriaDidaBasesFait(p, 'fabriquer') && atheriaDidaBasesFait(p, 'casser') && sec >= DIDA_BASES.fabriquerSec) atheriaDidaBasesMontre(p, 'fabriquer')
      if (!atheriaDidaBasesFait(p, 'manger') && p.getFoodData().getFoodLevel() <= DIDA_BASES.faim) atheriaDidaBasesMontre(p, 'manger')
      if (!atheriaDidaBasesFait(p, 'arme') && String(p.mainHandItem.id) == 'tacz:modern_kinetic_gun') atheriaDidaBasesMontre(p, 'arme')
      if (!atheriaDidaBasesFait(p, 'parkour') && sec >= DIDA_BASES.parkourSec) atheriaDidaBasesMontre(p, 'parkour')
      var tous = true
      Object.keys(DIDA_BASES.textes).forEach(id => { if (!atheriaDidaBasesFait(p, id)) tous = false })
      if (tous) data.putBoolean('atheria_dida_bases_fini', true)
    } catch (e) {
      console.error('[Atheria didacticiel bases] ' + e)
    }
  })
})
