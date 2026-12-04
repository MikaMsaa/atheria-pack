// Atheria - PNJ vivants (Mika 3/12 : « que les PNJ aient un vrai comportement de PNJ de jeux vidéo triple A »).
// Plan : https://claude.ai/artifact/WaFV7AS8rQ2p4JwRuW71fy. Un PNJ de quête n'est plus planté à sa place :
//  - routine : il fait le tour de quelques points autour de sa place et y joue un geste (attiser le feu, fouiller un
//    tonneau, balayer...), comme un personnage occupé ;
//  - accueil : un joueur qui ne l'a jamais rencontré approche (rayon de la fiche) ; le PNJ s'interrompt, lui fait signe,
//    vient à sa rencontre, s'arrête à deux pas, le regarde et ouvre lui-même le dialogue ;
//  - adieu : quand le joueur s'éloigne après la conversation, le PNJ le salue de la main et reprend sa routine.
// Tout ne tourne qu'autour des joueurs (un PNJ loin de tout joueur n'est pas chargé sur ce serveur), au plus toutes
// les demi-secondes, et seulement pour les PNJ listés ici. Le gardien des PNJ (atheria_pnj_quete.js) laisse ces PNJ
// bouger dans le rayon « laisse » et les remet à leur place au-delà.
// Rien n'est joué pendant une cinématique ni avant la fin de l'intro du joueur.

var VIE = {
  periode: 10,
  portee: 40,          // un joueur à moins de 40 blocs : le PNJ vit
  fiches: {
    'dialogue.bakoutoubo': {
      place: [2413.5, 67, -2762.5],
      laisse: 12,
      vitesse: 0.55,
      // [x, y, z, regard, geste, durée du geste en ticks]
      routine: [
        [2412.5, 67, -2756.5, -90, 'se_chauffer', 120],          // devant le feu de camp du hameau
        [2412.5, 67, -2765.5, 90, 'sp_fouiller_dans_un_tas', 90], // le tonneau près de la case
        [2413.5, 67, -2762.5, 45, 'balayer', 120]                 // sa place, devant la case 0
      ],
      accueil: { rayon: 12, sauf: 'bakoutoubo_rencontre', dialogue: 'bakoutoubo', signe: 'sp_faire_signe' },
      adieu: { distance: 9, geste: 'saluer' }
    },
    // Porte RN1 de Longoni : il fait les cent pas devant la guérite, arrête les nouveaux venus, se méfie des armes
    // et des contaminés. Son « Vas-y, scanne-moi » lance le scanner (atheria_scanner + cinématique quete_rayek_scanner).
    'dialogue.brigadier_rayek': {
      place: [2479.5, 66, -2953.5],
      laisse: 10,
      vitesse: 0.5,
      routine: [
        [2483.5, 66, -2952.5, 0, 'regarder_au_loin', 100],      // milieu de la route, il surveille le sud
        [2488.5, 66, -2952.5, 0, 'attendre', 80],               // côté est de l'entrée
        [2479.5, 66, -2953.5, 0, 'sp_poings_sur_les_hanches', 100] // devant sa guérite
      ],
      accueil: {
        rayon: 16, sauf: 'q_ch1_checkpoint', dialogue: 'brigadier_rayek', signe: 'sp_calmer',
        cri: 'Rayek : Halte ! Approche doucement.',
        arme: { geste: 'viser', cri: 'Rayek : Baisse ton arme. Tout de suite.' },
        contamine: { effet: 'spore:mycelium_ef', geste: 'viser', cri: "Rayek : T'as les yeux qui virent, toi. Pas un pas de plus." }
      },
      adieu: { distance: 10, geste: 'sp_faire_signe' }
    }
  },
  etats: {},
  connexions: {}
}

function vieJ() {
  if (!VIE.J) VIE.J = { AABB: Java.loadClass('net.minecraft.world.phys.AABB') }
  return VIE.J
}

function vieDist2(a, x, z) { var dx = a.x - x, dz = a.z - z; return dx * dx + dz * dz }

// le PNJ de la fiche, chargé près de sa place (le plus proche si un double traîne : le gardien s'en occupe)
function vieTrouver(level, tag, f, st) {
  if (st.e && st.e.isAlive() && st.e.level == level) return st.e
  var p = f.place, best = null, bd = 1e9
  level.getEntities(null, new (vieJ().AABB)(p[0] - f.laisse - 8, p[1] - 12, p[2] - f.laisse - 8, p[0] + f.laisse + 8, p[1] + 12, p[2] + f.laisse + 8)).forEach(e => {
    if (!e.isAlive() || !e.tags.contains(tag) || String(e.type).indexOf('easy_npc') < 0) return
    var d = vieDist2(e, p[0], p[2])
    if (d < bd) { bd = d; best = e }
  })
  st.e = best
  return best
}

// UUID texte de l'entité (le nom de la méthode change selon le remappage de KubeJS)
function vieUuid(e) {
  if (e.uuid) return String(e.uuid)
  return String(e.getStringUuid())
}

function vieAller(e, x, y, z, v) {
  try { return e.getNavigation().moveTo(x, y, z, v) } catch (x1) { return false }
}

function vieArreter(e) { try { e.getNavigation().stop() } catch (x) {} }

function vieRegarder(e, yaw) {
  try { e.setYRot(yaw); e.setYHeadRot(yaw); e.setYBodyRot(yaw) } catch (x) {}
}

function vieRegarderVers(e, cible) {
  var yaw = Math.atan2(-(cible.x - e.x), cible.z - e.z) * 180 / Math.PI
  vieRegarder(e, yaw)
}

function vieGeste(e, geste, duree) {
  try { return atheriaEmoteJouer(e, geste, duree || 0, 0) } catch (x) { return 0 }
}

function vieCri(server, p, texte) {
  if (!texte) return
  server.runCommandSilent('title ' + p.username + ' actionbar ' + JSON.stringify({ text: String(texte), color: 'white' }))
}

// arme à feu (TaCZ) ou arme de mêlée en main
function vieArme(p) {
  var id = String(p.mainHandItem.id)
  return id.indexOf('tacz:') == 0 || /sword|axe|machete|katana|spear|bat/.test(id)
}

function vieContamine(p, effet) {
  try { if (typeof atheriaAEffet == 'function') return !!atheriaAEffet(p, effet) } catch (x) {}
  try { return String(p.activeEffects).indexOf(effet.split(':')[1]) >= 0 } catch (x) { return false }
}

// le joueur peut-il être accueilli maintenant ?
function vieDisponible(p) {
  if (p.isSpectator() || p.isCreative()) return false
  if (!p.tags.contains('atheria_intro_vue')) return false
  try { if (atheriaCineProtege(p)) return false } catch (x) {}
  // pas pendant l'arrivée (terrain qui charge), la vidéo d'intro ni les 6 premières secondes après la connexion
  try { if (ARRIVEE.attente[p.username]) return false } catch (x) {}
  try { if (INTRO_VIDEO.attente[p.username] || INTRO_VIDEO.video[p.username]) return false } catch (x) {}
  var c = VIE.connexions[p.username]
  if (c && Date.now() - c < 6000) return false
  return true
}

function vieTour(server) {
  var level = server.overworld(), joueurs = []
  server.players.forEach(p => { if (String(p.level.dimension) == 'minecraft:overworld') joueurs.push(p) })
  if (joueurs.length == 0) return
  var t = server.tickCount
  Object.keys(VIE.fiches).forEach(tag => {
    var f = VIE.fiches[tag], st = VIE.etats[tag] || (VIE.etats[tag] = { mode: 'routine', i: 0, jusqua: 0, salues: {} })
    var proches = joueurs.filter(p => vieDist2(p, f.place[0], f.place[2]) < VIE.portee * VIE.portee)
    // un joueur parti loin sans lui avoir parlé sera de nouveau accueilli à son retour
    Object.keys(st.salues).forEach(n => { if (!proches.some(p => p.username == n)) delete st.salues[n] })
    if (proches.length == 0) { st.e = null; return }
    var e = vieTrouver(level, tag, f, st)
    if (!e) return

    // accueil : le joueur le plus proche qui ne l'a jamais rencontré
    if (f.accueil && (st.mode == 'routine' || st.mode == 'retour')) {
      var nouveau = null, nd = 1e9
      proches.forEach(p => {
        if (p.tags.contains(f.accueil.sauf) || st.salues[p.username] || !vieDisponible(p)) return
        var d = p.distanceToSqr(e)
        if (d < f.accueil.rayon * f.accueil.rayon && d < nd) { nd = d; nouveau = p }
      })
      if (nouveau) {
        st.mode = 'accueil'; st.qui = nouveau.username; st.jusqua = t + 400
        st.salues[nouveau.username] = true
        vieArreter(e); vieRegarderVers(e, nouveau)
        st.depart = t + 25; st.prog = null; st.attente = 0; st.resigne = t; st.vise = 0
        var co = f.accueil.contamine
        if (co && vieContamine(nouveau, co.effet)) {
          // contaminé : il le met en joue et le laisse venir à lui, sans approcher
          vieGeste(e, co.geste, 80); vieCri(server, nouveau, co.cri); st.depart = t + 80; st.vise = t
        } else {
          vieGeste(e, f.accueil.signe, 40); vieCri(server, nouveau, f.accueil.cri)
        }
        console.info('[VIE] ' + tag + ' accueille ' + nouveau.username)
        return
      }
    }

    if (st.mode == 'accueil') {
      var p = server.getPlayerList().getPlayerByName(st.qui)
      if (!p || t > st.jusqua || p.distanceToSqr(e) > 30 * 30) { st.mode = 'retour'; st.i = 0; return }
      var ar = f.accueil.arme
      if (ar && vieArme(p) && p.distanceToSqr(e) < 20 * 20) {
        // arme en main : il le tient en joue et attend qu'il la range
        vieArreter(e); vieRegarderVers(e, p)
        if (!st.vise || t - st.vise > 60) { if (!st.vise) vieCri(server, p, ar.cri); st.vise = t; vieGeste(e, ar.geste, 70) }
        st.jusqua = Math.max(st.jusqua, t + 40); st.depart = Math.max(st.depart, t + 20)
        return
      }
      if (t < st.depart) { vieRegarderVers(e, p); return }
      var d = Math.sqrt(p.distanceToSqr(e))
      if (d > 3.2) {
        if (d > f.accueil.rayon + 6) { st.mode = 'retour'; st.i = 0; return }
        // s'arrête à deux pas du joueur, sans quitter sa laisse ; bloqué (mur, laisse) : il attend en le regardant et
        // refait signe toutes les 5 s, le dialogue s'ouvre quand le joueur vient à lui
        var k = (d - 2.2) / d, x = e.x + (p.x - e.x) * k, z = e.z + (p.z - e.z) * k
        var bloque = vieDist2({ x: x, z: z }, f.place[0], f.place[2]) > f.laisse * f.laisse
        // pas de progrès en 2 s (mur, porte, détour impossible) : il attend 3 s avant de réessayer
        if (!st.prog) st.prog = { t: t, d: d }
        else if (t - st.prog.t >= 40) {
          if (d > st.prog.d - 0.5) st.attente = t + 60
          st.prog = { t: t, d: d }
        }
        if (st.attente && t < st.attente) bloque = true
        // bloqué mais assez près (voiture, muret entre eux) : après 3 s, il lui parle d'où il est
        var deLoin = bloque && d <= 8 && t - st.depart > 60
        if (bloque && !deLoin) {
          vieArreter(e); vieRegarderVers(e, p)
          if (!st.resigne || t - st.resigne > 100) { st.resigne = t; vieGeste(e, f.accueil.signe, 40) }
          st.jusqua = Math.max(st.jusqua, t + 20)   // il attend tant que le joueur reste dans les parages
          if (t - st.depart > 20 * 30) { st.mode = 'retour'; st.i = 0 }
        } else if (!deLoin) vieAller(e, x, p.y, z, f.vitesse)
        if (!deLoin) return
      }
      vieArreter(e); vieRegarderVers(e, p)
      st.mode = 'parle'; st.jusqua = t + 20 * 60 * 3
      console.info('[VIE] ' + tag + ' parle à ' + p.username)
      // le joueur se tourne vers lui (la caméra du dialogue part de la vue du joueur), puis le dialogue s'ouvre
      server.runCommandSilent('execute as ' + p.username + ' at @s run tp @s ~ ~ ~ facing entity ' + vieUuid(e) + ' eyes')
      server.runCommandSilent('recit dialogue ' + f.accueil.dialogue + ' ' + p.username + ' ' + vieUuid(e))
      return
    }

    if (st.mode == 'parle') {
      var q = server.getPlayerList().getPlayerByName(st.qui)
      if (!q || t > st.jusqua) { st.mode = 'retour'; st.i = 0; return }
      if (q.distanceToSqr(e) > f.adieu.distance * f.adieu.distance) {
        vieRegarderVers(e, q); vieGeste(e, f.adieu.geste, 40)
        st.mode = 'retour'; st.i = 0; st.jusqua = t + 40
      }
      return
    }

    // routine (et retour après un accueil)
    if (t < st.jusqua) return
    var pt = f.routine[st.i % f.routine.length]
    var ecart = Math.sqrt(vieDist2(e, pt[0], pt[2]))
    if (ecart > 0.9) {
      if (!st.marche || t - st.marche > 200) { st.marche = t; vieAller(e, pt[0], pt[1], pt[2], f.vitesse * 0.75) }
      else if (e.getNavigation().isDone()) {
        // chemin impossible ou fini un peu à côté : on passe au point suivant
        if (ecart < 2.5) { st.marche = 0; vieRegarder(e, pt[3]); vieGeste(e, pt[4], pt[5]); st.jusqua = t + pt[5] + 10; st.i++ }
        else { st.marche = 0; st.i++ }
      }
      return
    }
    st.marche = 0; st.mode = 'routine'
    vieArreter(e); vieRegarder(e, pt[3])
    vieGeste(e, pt[4], pt[5])
    st.jusqua = t + pt[5] + 10
    st.i++
  })
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % VIE.periode != 3 || server.players.isEmpty()) return
  try { vieTour(server) } catch (e) { console.error('[VIE] ' + e) }
})

PlayerEvents.loggedIn(event => { VIE.connexions[event.player.username] = Date.now() })

PlayerEvents.loggedOut(event => {
  delete VIE.connexions[event.player.username]
  Object.keys(VIE.etats).forEach(k => { delete VIE.etats[k].salues[event.player.username] })
})

// Scanner de la PAF (porte RN1) : un anneau de lumière verte descend de la tête aux pieds du joueur puis remonte,
// avec des bips, pendant que la cinématique quete_rayek_scanner tourne autour de lui. /atheria_scanner <joueur>
function vieScanner(server, nom) {
  var pas = 0, total = 56
  var tour = () => {
    var p = server.getPlayerList().getPlayerByName(nom)
    if (!p || pas > total) return
    var k = pas / 28, h = k <= 1 ? 2.1 - 2.1 * k : 2.1 * (k - 1)   // descend puis remonte
    var couleur = pas >= total - 6 ? '0.35,1.0,0.45' : '0.45,0.95,1.0'
    for (var i = 0; i < 18; i++) {
      var a = i * Math.PI * 2 / 18
      server.runCommandSilent('particle minecraft:dust{color:[' + couleur + '],scale:0.7} ' + (p.x + Math.cos(a) * 0.62).toFixed(2) + ' ' + (p.y + h).toFixed(2) + ' ' + (p.z + Math.sin(a) * 0.62).toFixed(2) + ' 0 0 0 0 1 force')
    }
    if (pas % 7 == 0 && pas < total) server.runCommandSilent('playsound minecraft:block.note_block.bit master @a[distance=..16] ' + p.x.toFixed(1) + ' ' + (p.y + 1).toFixed(1) + ' ' + p.z.toFixed(1) + ' 0.35 ' + (1.4 + 0.1 * (pas / 7)).toFixed(2))
    if (pas == total) server.runCommandSilent('playsound minecraft:block.note_block.chime master @a[distance=..16] ' + p.x.toFixed(1) + ' ' + (p.y + 1).toFixed(1) + ' ' + p.z.toFixed(1) + ' 0.6 1.5')
    pas += 2
    server.scheduleInTicks(2, tour)
  }
  server.scheduleInTicks(24, tour)   // après l'entrée de la caméra (1 s)
}

ServerEvents.commandRegistry(event => {
  var Commands = event.commands, A = event.arguments
  event.register(Commands.literal('atheria_scanner').requires(s => s.hasPermission(2))
    .then(Commands.argument('joueur', A.PLAYER.create(event)).executes(ctx => {
      var p = A.PLAYER.getResult(ctx, 'joueur')
      vieScanner(ctx.source.server, String(p.username))
      return 1
    })))
})
