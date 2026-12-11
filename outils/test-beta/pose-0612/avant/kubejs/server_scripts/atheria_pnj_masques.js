// Atheria - PNJ qui disparaissent pour ceux qui ont fini leur étape (Mika 2/12 : « les plusieurs Kamel, après avoir passé
// une étape, disparaissent pour l'alliance ou le joueur ayant terminé la quête ; il reste visible pour ceux qui ne l'ont pas
// encore faite »).
// Le PNJ reste sur le serveur (les autres joueurs le voient et lui parlent). Chaque joueur reçoit la liste des PNJ cachés
// pour lui ; le mod client atheria_emotes les retire de son monde (plus d'image, de clic, de poussée ni de point sur la
// mini-carte) et refuse de les recharger tant qu'ils sont dans la liste.
// L'alliance suit d'elle-même : atheria_quetes_equipe.js donne les tags d'histoire à tous ses membres.
// Un PNJ qui vient de passer en caché ne s'efface pas sous les yeux du joueur : il disparaît quand le joueur s'est éloigné
// (plus de 20 blocs). Un joueur qui arrive de loin ne le voit jamais.
// Opérateurs : /atheria_masques <joueur> (liste ce qui est caché pour lui).

var MASQUES = {
  periode: 20,
  portee: 192,     // PNJ cherchés autour du joueur (plus loin que la distance où le client les reçoit)
  ecart: 20,       // distance avant qu'un PNJ fraîchement caché disparaisse
  // tag du PNJ -> le joueur qui a l'un de ces tags ne le voit plus
  regles: {
    'dialogue.kamel_galeries': ['q_ch1_kamel'],
    // un seul des deux Kamel du chapitre 2 existe pour l'alliance : celui de la voie qu'elle a choisie
    'dialogue.kamel_cellule': ['q_ch2_kamel', 'choix_ch1_passeurs'],
    'dialogue.kamel_pont': ['q_ch2_kamel', 'choix_ch1_paf'],
    'dialogue.kamel_feu': ['q_ch2_feu'],
    'dialogue.kamel_morsure': ['q_ch2_morsure']
  },
  envoye: {},   // joueur -> liste envoyée (texte)
  caches: {}    // joueur -> { uuid: true } déjà cachés
}

function masquesPlaces() {
  var l = []
  try {
    PNJQ.places.forEach(pl => { if (MASQUES.regles[pl[0]]) l.push(pl) })
    Object.keys(PNJQ.actes || {}).forEach(t => { var a = PNJQ.actes[t]; if (MASQUES.regles[t]) l.push([t, a[1], a[2], a[3]]) })
  } catch (x) { console.error('[Atheria Masques] places des PNJ illisibles : ' + x) }
  return l
}

function masquesTour(server) {
  var places = masquesPlaces(), AABB = Java.loadClass('net.minecraft.world.phys.AABB')
  server.players.forEach(p => {
    var n = String(p.username), deja = MASQUES.caches[n] || {}, liste = {}
    places.forEach(pl => {
      var tags = MASQUES.regles[pl[0]], cache = false
      for (var i = 0; i < tags.length; i++) if (p.tags.contains(tags[i])) { cache = true; break }
      if (!cache) return
      var dx = p.x - pl[1], dz = p.z - pl[3]
      if (dx * dx + dz * dz > MASQUES.portee * MASQUES.portee) return
      p.level.getEntities(null, new AABB(pl[1] - 24, pl[2] - 24, pl[3] - 24, pl[1] + 24, pl[2] + 24, pl[3] + 24)).forEach(e => {
        if (!e.tags.contains(pl[0])) return
        var u = String(e.getUuid())
        if (deja[u] || p.distanceToSqr(e) > MASQUES.ecart * MASQUES.ecart) liste[u] = true
      })
    })
    var cles = Object.keys(liste).sort(), texte = cles.join(',')
    MASQUES.caches[n] = {}
    cles.forEach(u => { MASQUES.caches[n][u] = true })
    if (MASQUES.envoye[n] === texte) return
    MASQUES.envoye[n] = texte
    p.sendData('atheria_masques', { u: texte })
  })
}

ServerEvents.tick(event => {
  if (event.server.tickCount % MASQUES.periode != 7) return
  try { masquesTour(event.server) } catch (x) { console.error('[Atheria Masques] ' + x) }
})

// à la reconnexion, le client a tout oublié : on renvoie la liste
PlayerEvents.loggedIn(event => { delete MASQUES.envoye[String(event.player.username)]; delete MASQUES.caches[String(event.player.username)] })
PlayerEvents.loggedOut(event => { delete MASQUES.envoye[String(event.player.username)]; delete MASQUES.caches[String(event.player.username)] })

ServerEvents.commandRegistry(event => {
  var Commands = event.commands, A = event.arguments
  event.register(Commands.literal('atheria_masques').requires(src => src.hasPermission(2))
    .then(Commands.argument('joueur', A.PLAYER.create(event)).executes(ctx => {
      var p = A.PLAYER.getResult(ctx, 'joueur'), t = MASQUES.envoye[String(p.username)] || ''
      ctx.source.sendSystemMessage(Text.white('PNJ cachés pour ' + p.username + ' : ' + (t ? t.split(',').length + ' (' + t + ')' : 'aucun')))
      return 1
    })))
})
