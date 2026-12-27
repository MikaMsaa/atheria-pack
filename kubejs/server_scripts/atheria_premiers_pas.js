// Atheria - premiers pas (revue du prologue, Mika 11/12 : « un joueur n'ayant aucune expérience au jeu doit se
// retrouver, ne doit pas être surchargé d'informations »).
// Constat sur un client réel avec un joueur neuf : rien ne disait comment marcher, sauter, ouvrir une porte ou
// parler à quelqu'un ; le premier trottoir d'un bloc arrête net celui qui n'a jamais joué (le saut automatique est
// coupé dans les réglages du pack). Et le carnet, seul objet du départ, n'était présenté que par une bannière tombée
// en même temps que la consigne du chien.
// Ici : une seule ligne à la fois, au centre bas de l'écran (la même que « Un chien t'attend devant la porte. Suis-le. »,
// client_scripts/atheria_indice.js, qui remplace [[key.xxx]] par la vraie touche du joueur), et SEULEMENT si le joueur
// ne fait pas le geste tout seul. Un habitué ne voit rien.
//  marcher : pas bougé 14 s après le réveil ;
//  porte   : encore dans la case après 20 s et la porte est refermée (un autre joueur peut la refermer) ;
//  sauter  : il marchait, il s'arrête 2 s contre un bloc franchissable, et il n'a encore jamais sauté ;
//  parler  : 6 s à côté de Bakoutoubo sans lui avoir parlé ;
//  carnet  : 12 s après Bakoutoubo (l'objectif s'est rangé, le chien ouvre la route), s'il ne l'a pas déjà lu.
//            Lire le carnet valide la première quête : c'est elle qui donne l'équipement de départ.
//            Rappel une fois 4 min plus tard ; au bout de 10 min (ou 15 min de jeu sans avoir vu Bakoutoubo),
//            l'équipement est donné quand même : personne ne reste les mains vides parce qu'il ne lit rien.
// Rien n'est écrit dans le monde. Tout s'arrête après la première heure de jeu (atheria_progressif.js).
var PPAS = {
  periode: 20,
  marcherSec: 14,
  porteSec: 20,
  parlerSec: 6,
  carnetSec: 12,
  carnetRappelSec: 240,
  carnetAutoSec: 600,
  sansBakouSec: 900,
  ecartMs: 9000,                       // jamais deux lignes à moins de 9 s
  ecartNoteMs: 15000,                  // ni une ligne et une note d'objet à moins de 15 s
  bakoutoubo: [2413.5, -2762.5],       // atheria_pnj_quete.js
  caseBoite: [2406, 2410, -2761, -2758],
  porte: [2410, 66, -2760],
  textes: {
    marcher: '[[key.forward]] [[key.left]] [[key.back]] [[key.right]] pour marcher. La souris tourne ton regard.',
    porte: '[[key.use]] sur la porte pour l\'ouvrir.',
    sauter: '[[key.jump]] pour sauter par-dessus un bloc.',
    parler: '[[key.use]] sur Bakoutoubo pour lui parler.',
    carnet: 'Prends ton carnet en main (touche [[key.hotbar.1]]), puis [[key.use]] pour le lire : ton équipement de départ vient avec.'
  },
  etat: {},
  dernier: {},
  J: null
}

function ppasJ() {
  if (!PPAS.J) PPAS.J = {
    Stats: Java.loadClass('net.minecraft.stats.Stats'),
    BlockPos: Java.loadClass('net.minecraft.core.BlockPos'),
    Props: Java.loadClass('net.minecraft.world.level.block.state.properties.BlockStateProperties')
  }
  return PPAS.J
}

function ppasFait(p, id) { return p.persistentData.getBoolean('atheria_pp_' + id) }
function ppasAppris(p, id) { if (!ppasFait(p, id)) p.persistentData.putBoolean('atheria_pp_' + id, true) }

// le joueur a la main : réveillé, ni vidéo, ni cinématique, ni dialogue
function ppasLibre(p) {
  // pendant l'attaque de Longoni (atheria_live_siege.js) une seule voix parle : celle de l'attaque
  if (typeof atheriaSiegeEnCours === 'function' && atheriaSiegeEnCours()) return false
  if (typeof atheriaChmPris === 'function' && atheriaChmPris(p)) return false   // ni pendant la nuit du CHM, sur son terrain
  if (typeof atheriaRallyePris === 'function' && atheriaRallyePris(p)) return false   // ni pour un joueur pris par le rallye
  if (p.isSpectator() || p.isCreative() || !p.tags.contains('atheria_intro_vue')) return false
  if (typeof ARRIVEE !== 'undefined' && ARRIVEE.attente[p.username]) return false
  if (typeof INTRO_VIDEO !== 'undefined' && INTRO_VIDEO.attente[p.username]) return false
  if (typeof atheriaOuvertureRetient === 'function' && atheriaOuvertureRetient(p)) return false
  if (typeof atheriaCineProtege === 'function' && atheriaCineProtege(p)) return false
  try { if (typeof ZOOM === 'object' && ZOOM.Protection.protege(p)) return false } catch (e) { }
  var depuis = p.persistentData.getLong('atheria_dida_depuis')
  return depuis > 0 && Date.now() > depuis
}

function ppasMontrer(p, id) {
  var n = String(p.username), now = Date.now()
  if (PPAS.dernier[n] && now - PPAS.dernier[n] < PPAS.ecartMs) return false
  // une bannière du didacticiel vient de sortir : on attend qu'elle soit lue
  if (typeof DIDA !== 'undefined' && DIDA.dernier[n] && now - DIDA.dernier[n] < PPAS.ecartMs) return false
  // une note d'objet (papier à gauche, atheria_carnet.js) vient de sortir : même attente
  if (typeof CARNET_FILE !== 'undefined' && CARNET_FILE.montre && CARNET_FILE.montre[n] && now - CARNET_FILE.montre[n] < PPAS.ecartNoteMs) return false
  PPAS.dernier[n] = now
  ppasAppris(p, id)
  p.sendData('atheria_indice', { texte: PPAS.textes[id], delai: 0, duree: 7.5 })
  // et la prochaine bannière du didacticiel attend au moins 20 s
  if (typeof DIDA !== 'undefined') DIDA.dernier[n] = Math.max(DIDA.dernier[n] || 0, now - (DIDA.pauseDebutantSec - 20) * 1000)
  console.info('[Atheria premiers pas] ' + n + ' : ' + id)
  return true
}

function ppasPlein(level, x, y, z) {
  var pos = new (ppasJ().BlockPos)(Math.floor(x), Math.floor(y), Math.floor(z))
  return !level.getBlockState(pos).getCollisionShape(level, pos).isEmpty()
}

// un bloc franchissable juste devant lui : plein aux pieds, libre au-dessus, et rien au-dessus de sa tête
function ppasMarcheDevant(p) {
  var a = (typeof lcRegard === 'function' ? lcRegard(p)[0] : Number(p.yaw)) * Math.PI / 180, fx = -Math.sin(a), fz = Math.cos(a)
  var x = p.x + fx * 0.8, z = p.z + fz * 0.8, y = p.y + 0.05, lv = p.level
  return ppasPlein(lv, x, y, z) && !ppasPlein(lv, x, y + 1, z) && !ppasPlein(lv, x, y + 2, z) && !ppasPlein(lv, p.x, p.y + 2.05, p.z)
}

function ppasPorteFermee(p) {
  try {
    var J = ppasJ(), c = PPAS.porte, st = p.level.getBlockState(new J.BlockPos(c[0], c[1], c[2]))
    return st.hasProperty(J.Props.OPEN) && !st.getValue(J.Props.OPEN)
  } catch (e) { return false }
}

function ppasJoueur(p) {
  var d = p.persistentData
  if (d.getBoolean('atheria_pp_fini')) return
  if (typeof atheriaProgDebutant === 'function' && !atheriaProgDebutant(p)) { d.putBoolean('atheria_pp_fini', true); return }
  if (!ppasLibre(p)) return
  var n = String(p.username), e = PPAS.etat[n]
  if (!e) e = PPAS.etat[n] = { px: p.x, pz: p.z, dist: 0, sec: 0, cabane: 0, elan: 0, arret: 0, pres: 0 }
  var dx = p.x - e.px, dz = p.z - e.pz, v = Math.sqrt(dx * dx + dz * dz)
  e.px = p.x; e.pz = p.z
  if (v < 12) e.dist += v   // un saut de plus de 12 blocs en 1 s est une téléportation
  e.sec++

  // marcher
  if (!ppasFait(p, 'marcher')) {
    if (e.dist > 3) ppasAppris(p, 'marcher')
    else if (e.sec >= PPAS.marcherSec) ppasMontrer(p, 'marcher')
  }
  // la porte de la case, si quelqu'un l'a refermée
  if (!ppasFait(p, 'porte')) {
    var b = PPAS.caseBoite
    if (p.x >= b[0] && p.x <= b[1] + 1 && p.z >= b[2] && p.z <= b[3] + 1) {
      e.cabane++
      if (e.cabane >= PPAS.porteSec && ppasFait(p, 'marcher') && ppasPorteFermee(p)) ppasMontrer(p, 'porte')
    } else if (e.dist > 3) ppasAppris(p, 'porte')
  }
  // sauter
  if (!ppasFait(p, 'sauter')) {
    var sauts = 0
    try { var S = ppasJ().Stats; sauts = p.getStats().get(S.CUSTOM.get(S.JUMP)) } catch (x) { }
    if (sauts >= 2) ppasAppris(p, 'sauter')
    else if (v >= 1.5) { e.elan = 4; e.arret = 0 }
    else if (v < 0.2 && e.elan > 0) {
      e.arret++; e.elan--
      if (e.arret >= 2 && p.onGround() && ppasMarcheDevant(p)) ppasMontrer(p, 'sauter')
    } else e.arret = 0
  }
  // parler à Bakoutoubo
  var vuBakou = p.tags.contains('bakoutoubo_rencontre')
  if (!ppasFait(p, 'parler')) {
    if (vuBakou) ppasAppris(p, 'parler')
    else {
      var bx = p.x - PPAS.bakoutoubo[0], bz = p.z - PPAS.bakoutoubo[1]
      if (bx * bx + bz * bz < 20) { e.pres++; if (e.pres >= PPAS.parlerSec) ppasMontrer(p, 'parler') } else e.pres = 0
    }
  }
  // le carnet et l'équipement de départ
  if (!p.tags.contains('carnet_lu')) {
    if (vuBakou) {
      var cs = d.getInt('atheria_pp_carnet_sec') + 1
      d.putInt('atheria_pp_carnet_sec', cs)
      if (!ppasFait(p, 'carnet')) { if (cs >= PPAS.carnetSec) ppasMontrer(p, 'carnet') }
      else if (cs >= PPAS.carnetRappelSec && !ppasFait(p, 'carnet_rappel')) {
        ppasAppris(p, 'carnet_rappel')
        if (typeof atheriaHudBanniere === 'function') atheriaHudBanniere(p, 'astuce', 'Astuce', 'Ton carnet', 'Tu n\'as pas encore lu ton carnet. Prends-le en main et fais [[key.use]] : ton équipement de départ vient avec.')
      }
      if (cs >= PPAS.carnetAutoSec) ppasDonner(p, '10 min après Bakoutoubo')
    } else if (d.getInt('atheria_prog_sec') >= PPAS.sansBakouSec) ppasDonner(p, '15 min de jeu sans Bakoutoubo')
  }
  else if (!ppasFait(p, 'lu')) {
    // carnet lu : la fiche de quête « Reçu » s'affiche, la première leçon du didacticiel attend 30 s
    ppasAppris(p, 'lu')
    if (typeof DIDA !== 'undefined') DIDA.dernier[n] = Math.max(DIDA.dernier[n] || 0, Date.now() - (DIDA.pauseDebutantSec - 30) * 1000)
  }
  if (ppasFait(p, 'marcher') && ppasFait(p, 'sauter') && ppasFait(p, 'parler') && p.tags.contains('carnet_lu')) d.putBoolean('atheria_pp_fini', true)
}

// Tant que le nouveau n'a pas lu son carnet (10 min au plus après Bakoutoubo, 15 min de jeu sinon), le didacticiel
// se tait : au deuxième passage de la revue, « Récolter » puis « Les autres survivants » encadraient la ligne du
// carnet à 10 s et 36 s. Les leçons de danger (blessures, air, cendres) passent quand même.
function ppasEnCours(p) {
  if (p.tags.contains('carnet_lu') || p.persistentData.getBoolean('atheria_pp_fini')) return false
  if (typeof atheriaProgDebutant === 'function' && !atheriaProgDebutant(p)) return false
  return true
}

// Le nouveau vient de parler à Bakoutoubo, il a le carnet en main et on lui dit « clic droit » : s'il vise encore le
// PNJ, le clic rouvrait le dialogue (vu au deuxième passage). Après la rencontre, carnet non lu en main + clic sur
// Bakoutoubo = le carnet s'ouvre. Seulement après la rencontre et seulement sur lui : le carnet est dans la main dès
// le réveil, et le tout premier clic sur Bakoutoubo doit ouvrir le dialogue (vu au troisième passage), comme un clic
// sur Rayek ou un autre PNJ. Priorité haute : le mod atheria_recit écoute le même événement en priorité normale.
function ppasClicPnj(event) {
  try {
    var p = event.getEntity(), t = event.getTarget()
    if (p.level.isClientSide() || String(event.getHand()) != 'MAIN_HAND' || !t) return
    if (p.tags.contains('carnet_lu') || !p.tags.contains('bakoutoubo_rencontre')) return
    if (String(p.getMainHandItem().id) != 'atheria:carnet_survivant' || !t.getTags().contains('dialogue.bakoutoubo')) return
    event.setCanceled(true)
    if (typeof atheriaLire === 'function' && atheriaLire(p, 'atheria:carnet_survivant', event.getHand())) {
      p.addTag('carnet_lu')
      console.info('[Atheria kit] ' + p.username + ' : carnet lu (clic sur Bakoutoubo, carnet en main), équipement de départ débloqué')
    }
  } catch (e) {
    console.warn('[Atheria premiers pas] clic PNJ : ' + e)
  }
}
NativeEvents.onEvent('highest', 'net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$EntityInteract', ppasClicPnj)

// celui qui ne lit rien reçoit quand même son équipement (la quête se valide, avec sa fiche « Reçu »)
function ppasDonner(p, raison) {
  p.addTag('carnet_lu')
  console.info('[Atheria premiers pas] ' + p.username + ' : équipement de départ donné sans lecture du carnet (' + raison + ')')
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % PPAS.periode != 11) return
  server.players.forEach(p => {
    try { ppasJoueur(p) } catch (e) { console.warn('[Atheria premiers pas] ' + p.username + ' : ' + e) }
  })
})

PlayerEvents.loggedOut(event => {
  var n = String(event.player.username)
  delete PPAS.etat[n]
  delete PPAS.dernier[n]
})

// /premiers_pas <joueur> : rejouer les aides pour un essai (op)
ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arg } = event
  event.register(Commands.literal('premiers_pas').requires(s => s.hasPermission(2))
    .then(Commands.argument('joueur', Arg.PLAYER.create(event)).executes(ctx => {
      var p = Arg.PLAYER.getResult(ctx, 'joueur'), d = p.persistentData
      ;['marcher', 'porte', 'sauter', 'parler', 'carnet', 'carnet_rappel', 'lu', 'fini'].forEach(k => d.remove('atheria_pp_' + k))
      d.remove('atheria_pp_carnet_sec')
      delete PPAS.etat[String(p.username)]
      ctx.source.sendSystemMessage(Text.of('Premiers pas remis à zéro pour ' + p.username))
      return 1
    })))
})
