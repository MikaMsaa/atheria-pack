// Atheria - parler à un PNJ à travers une vitre, des barreaux ou un comptoir (revue du chapitre 2, 12/12).
// Constat en jouant le chapitre 2 dans le vrai jeu : Kamel est derrière les barreaux de sa cellule et Bacar derrière la
// vitre de sa guérite. Le clic droit du joueur s'arrête sur le bloc (barreau, vitre, comptoir), le PNJ est hors de portée
// de la main (3 blocs) et le dialogue ne s'ouvre jamais : l'étape est bloquée sans que rien ne le dise.
// Ici : quand un joueur clique droit sur un bloc et que sa ligne de visée passe sur un PNJ à dialogue tout proche, le
// dialogue s'ouvre comme s'il avait cliqué le PNJ. Vaut pour tous les PNJ du pack, sans liste à tenir.
// Garde-fous : mêmes refus que le clic direct (déjà en dialogue ou en cinématique, poursuivi par un infecté), pas pour un
// PNJ caché au joueur (atheria_pnj_masques.js), pas sur un bloc qui s'ouvre (coffre, porte en bois, bouton...), et le
// clic direct reste prioritaire : si la main atteint le PNJ, le jeu n'envoie pas de clic de bloc.
// Rien n'est écrit dans le monde.
var OBST = {
  portee: 5.0,      // du regard du joueur au PNJ, en blocs
  ecart: 0.55,      // écart toléré entre la ligne de visée et le corps du PNJ
  delaiMs: 1500,    // anti double clic
  dernier: {},
  // blocs qui ont leur propre usage au clic : on ne les détourne pas
  refus: ['button', 'lever', 'chest', 'barrel', 'shulker', 'crafting', 'furnace', 'anvil', 'bell', '_bed', 'sign',
    'lectern', 'hopper', 'dispenser', 'dropper', 'workbench', 'container', 'crate', 'lootr', 'jukebox', 'note_block'],
  // portes : seulement celles qu'une main n'ouvre pas
  portes: ['door', 'gate'],
  portesOk: ['iron', 'bars', 'industrial', 'metal', 'steel', 'jail', 'prison']
}

function obstBlocOk(bloc) {
  var id = '' + bloc.id, i
  for (i = 0; i < OBST.refus.length; i++) if (id.indexOf(OBST.refus[i]) >= 0) return false
  for (i = 0; i < OBST.portes.length; i++) {
    if (id.indexOf(OBST.portes[i]) < 0) continue
    var ok = false
    for (var k = 0; k < OBST.portesOk.length; k++) if (id.indexOf(OBST.portesOk[k]) >= 0) ok = true
    if (!ok) return false
  }
  try { if (bloc.entity) return false } catch (x) { }
  return true
}

// nom du dialogue porté par l'entité, ou null
function obstDialogue(e) {
  var nom = null
  e.tags.forEach(t => { var s = '' + t; if (s.indexOf('dialogue.') == 0) nom = s.substring(9) })
  return nom
}

// PNJ à dialogue dans la ligne de visée du joueur : { e, nom, t } ou null
function obstVise(p) {
  var o = p.getEyePosition(), v = p.getLookAngle()
  var ox = o.x(), oy = o.y(), oz = o.z(), vx = v.x(), vy = v.y(), vz = v.z()
  var r = OBST.portee + 1
  var caches = null
  try { caches = MASQUES.caches['' + p.username] } catch (x) { }
  var mieux = null
  p.level.getEntitiesWithin(AABB.of(ox - r, oy - r, oz - r, ox + r, oy + r, oz + r)).forEach(e => {
    if (!e.isAlive() || e.isPlayer()) return
    var nom = obstDialogue(e)
    if (!nom) return
    if (caches && caches['' + e.uuid]) return
    // trois points du corps : jambes, torse, tête
    var hauteurs = [0.45, 1.0, 1.6]
    for (var i = 0; i < 3; i++) {
      var cx = e.x - ox, cy = e.y + hauteurs[i] - oy, cz = e.z - oz
      var t = cx * vx + cy * vy + cz * vz
      if (t < 0.3 || t > OBST.portee) continue
      var dx = cx - vx * t, dy = cy - vy * t, dz = cz - vz * t
      var d = Math.sqrt(dx * dx + dy * dy + dz * dz)
      if (d > OBST.ecart) continue
      if (!mieux || t < mieux.t) mieux = { e: e, nom: nom, t: t }
    }
  })
  return mieux
}

// même refus que le mod Récit pour le clic direct : pas de dialogue pour échapper à un combat
function obstDanger(p) {
  if (p.isOnFire() || p.isInLava()) return 'Mets-toi d\'abord en sécurité.'
  var r = 24, traque = false
  p.level.getEntitiesWithin(AABB.of(p.x - r, p.y - r, p.z - r, p.x + r, p.y + r, p.z + r)).forEach(m => {
    if (traque || !m.isAlive() || m.isPlayer()) return
    try { if (m.getTarget && m.getTarget() == p) traque = true } catch (x) { }
  })
  return traque ? 'Quelque chose te traque : mets-toi d\'abord à l\'abri.' : null
}

BlockEvents.rightClicked(event => {
  var p = event.player
  if (!p || p.isSpectator() || ('' + event.hand) != 'MAIN_HAND') return
  var vise = null, annuler = false
  try {
    if (!obstBlocOk(event.block)) return
    vise = obstVise(p)
    if (!vise) return
    // le bloc cliqué doit être devant le PNJ, pas derrière lui
    var o = p.getEyePosition(), b = event.block
    var bx = b.x + 0.5 - o.x(), by = b.y + 0.5 - o.y(), bz = b.z + 0.5 - o.z()
    if (Math.sqrt(bx * bx + by * by + bz * bz) > vise.t + 1.2) return
    var nomJ = '' + p.username, maintenant = Date.now()
    if (!OBST.Protection) OBST.Protection = Java.loadClass('fr.atheria.recit.Protection')
    if (OBST.Protection.protege(p)) return
    // à partir d'ici le clic est pour le PNJ : il ne pose rien contre la vitre
    annuler = true
    if (!(OBST.dernier[nomJ] && maintenant - OBST.dernier[nomJ] < OBST.delaiMs)) {
      OBST.dernier[nomJ] = maintenant
      var danger = obstDanger(p)
      if (danger) p.setStatusMessage(Text.of(danger))
      else {
        event.server.runCommandSilent('execute as ' + nomJ + ' at @s run playsound minecraft:ui.button.click master @s ~ ~ ~ 0.2 1.6')
        event.server.runCommandSilent('recit dialogue ' + vise.nom + ' ' + nomJ + ' ' + vise.e.uuid)
      }
    }
  } catch (x) {
    console.warn('[Atheria obstacle] ' + x)
    return
  }
  if (!annuler) return
  // toujours en dernier : event.cancel() quitte la fonction
  event.cancel()
})

PlayerEvents.loggedOut(event => { delete OBST.dernier['' + event.player.username] })
