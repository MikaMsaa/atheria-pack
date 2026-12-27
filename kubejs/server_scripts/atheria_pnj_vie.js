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

var PNJVIE = {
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
        [2412.5, 66, -2765.5, 90, 'sp_fouiller_dans_un_tas', 90], // le tonneau près de la case
        [2413.5, 67, -2762.5, 45, 'balayer', 120]                 // sa place, devant la case 0
      ],
      // 25/12 (Mika : « je n'aime pas que Bakoutoubo vienne devant la porte du joueur, il y en aura plusieurs qui voudront
      // interagir avec lui ») : il ne va plus vers personne. Il vit au milieu de l'allée du hameau, là où le chien mène
      // (atheria_accueil, « bakoutoubo » = 2412.5 67 -2761.5) ; chaque nouveau qui sort de sa case et s'approche à 4,5 blocs (sa routine va du feu au tonneau)
      // reçoit son propre dialogue, même si d'autres lui parlent déjà (une session Récit par joueur).
      // 4,5 blocs et pas 8 : accueilli de loin (6 blocs, essai PC du 25/12), il n'était qu'une petite silhouette derrière le dos du joueur.
      accueil: { rayon: 4.5, reste: true, sauf: 'bakoutoubo_rencontre', dialogue: 'bakoutoubo', signe: 'sp_faire_signe' },
      adieu: { distance: 9, geste: 'sp_au_revoir' }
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
      adieu: { distance: 10, geste: 'sp_oui_de_la_tete' }
    }
  },
  etats: {},
  connexions: {}
}

function vieJ() {
  if (!PNJVIE.J) PNJVIE.J = { AABB: Java.loadClass('net.minecraft.world.phys.AABB') }
  return PNJVIE.J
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

// le joueur est-il dans un dialogue ou une cinématique du Récit ?
function vieEnDialogue(p) {
  try {
    if (!PNJVIE.Protection) PNJVIE.Protection = Java.loadClass('fr.atheria.recit.Protection')
    return !!PNJVIE.Protection.protege(p)
  } catch (x) { return false }
}

// PNJ caché pour ce joueur (atheria_pnj_masques.js). Essai du chapitre 1 sur la 1.1.49 (25/12) : Kamel, caché dans sa
// cellule du QG jusqu'au chapitre 2, accueillait quand même le joueur venu voir Kayssi et lui ouvrait son dialogue « … »,
// ce qui fermait celui de Kayssi 3 s après son ouverture.
function vieCachePour(p, e) {
  try { var c = MASQUES.caches[String(p.username)]; return !!(c && c[String(e.getUuid())]) } catch (x) { return false }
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

// Le PNJ voit-il le joueur (aucun bloc plein entre leurs yeux) ? Sans ça, Bakoutoubo ouvrait son dialogue à travers le
// mur de la case du réveil, 12 s après le lever du joueur : la caméra du dialogue partait d'un mur en gros plan.
function vieVoit(e, p) {
  try { return !!e.hasLineOfSight(p) } catch (x) { return true }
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
  // ni un coffre, un sac ou une boutique ouverts : le dialogue passait par-dessus sans les fermer côté serveur, et
  // l'inventaire ne répondait plus à l'ouverture suivante. Le PNJ attend que le joueur ait fini.
  try { if (p.containerMenu != p.inventoryMenu) return false } catch (x) {}
  // pas en pleine attaque de Longoni, sur le champ de bataille : Rayek arrêtait un défenseur qui n'avait pas encore passé son
  // contrôle et lui ouvrait son dialogue au milieu d'une vague (banc 23/12). Le clic sur lui marche toujours.
  // ni pendant les 45 s qui suivent : son « Papiers. » s'ouvrait par-dessus la récompense et la fiche de fin (PC 25/12)
  try { if ((SIEGE_VIF.actif || Date.now() - (SIEGE_VIF.fini || 0) < 45000) && siegeDansChamp(p.x, p.z)) return false } catch (x) {}
  // ni un joueur pris par le rallye : le paddock s'ouvre à 18 blocs de son poste (PC 24/12)
  try { if (atheriaRallyePris(p)) return false } catch (x) {}
  // pas pendant l'arrivée (terrain qui charge), la vidéo d'intro ni les 6 premières secondes après la connexion
  try { if (ARRIVEE.attente[p.username]) return false } catch (x) {}
  try { if (INTRO_VIDEO.attente[p.username] || INTRO_VIDEO.video[p.username]) return false } catch (x) {}
  var c = PNJVIE.connexions[p.username]
  if (c && Date.now() - c < 6000) return false
  return true
}

// Tous les PNJ de quête (Mika 8/12 : « étendre les PNJ pas Minecraft à tous les PNJ des quêtes »). Les deux fiches
// écrites à la main ci-dessus (Bakoutoubo, Rayek) restent telles quelles ; chaque autre PNJ « dialogue.* » posé par le
// gardien (PNJQ.places) reçoit une fiche générique :
//  - routine : construite au premier passage d'un joueur, à partir de ce qu'il y a autour de sa place (feu de camp ->
//    il se réchauffe, tonneau ou coffre -> il fouille, établi ou enclume -> il bricole, pupitre ou étagère -> il lit,
//    four ou chaudron -> il cuisine), au plus deux postes à moins de « laisse » blocs, puis sa place ;
//  - accueil : la première fois qu'un joueur passe près de lui (tag pnj_vu_<nom>, posé aussi quand le joueur lui parle
//    de lui-même), il lui fait signe, vient à sa rencontre et ouvre le dialogue ; chacun son tour à plusieurs ;
//  - adieu : un signe de la main quand le joueur s'en va.
// Réglages par PNJ dans PNJVIE_AUTO.reglages ; les PNJ d'une scène (péage), les objets (terminal, coffre-fort, émetteur,
// cache) et Kamel mordu n'ont pas de fiche.
var PNJVIE_AUTO = {
  sans: ['vinicius', 'bacar_b', 'kamel_morsure', 'terminal_du_labo_7', 'reserve_du_refuge', 'coffre_fort_de_salto', 'emetteur_du_benara', 'cache_finale'],
  // laisse (blocs), vitesse, accueil:false (pas d'approche), ouvre:false (fait signe mais n'ouvre pas le dialogue),
  // fixe:true (pas de tournée, il reste à sa place), geste (à sa place), signe, rayon.
  // Avec une laisse de 1 à 3, il ne vient pas jusqu'au joueur : il lui fait signe et lui parle de sa place.
  reglages: {
    hajar: { accueil: false, laisse: 2, geste: 'sp_ecrire_dessiner' },          // timide : elle dessine, on vient à elle
    kamel_cellule: { laisse: 2, fixe: true, geste: 'sp_assis_bras_croises', rayon: 8 }, // derrière les barreaux : il reste assis
    le_foundi_flat: { laisse: 3, geste: 'sp_lire_assis', signe: 'sp_chut' },        // il compte, il bouge peu
    eniy: { ouvre: false, geste: 'compter_billets' },                              // son dialogue ouvre la boutique
    // les marchands restent à leur étal, leur dialogue ouvre la boutique
    ferrailleur: { ouvre: false, laisse: 3, geste: 'examiner_objet' },
    maraichere: { ouvre: false, laisse: 3, geste: 'sp_couper_legumes' },
    brocanteur: { ouvre: false, laisse: 3, geste: 'examiner_objet' },
    routouba: { laisse: 3, geste: 'regarder_au_loin' },                            // il garde le barrage
    docteure_saouda: { geste: 'sp_ecrire' },
    brigadiere_kayssi: { geste: 'sp_poings_sur_les_hanches', signe: 'sp_calmer' }
  },
  // bloc -> geste joué devant
  postes: [
    [/campfire|fire_pit|brazier/, 'se_chauffer', 120],
    [/barrel|chest|lootr|crate|sack|basket|drawer|cabinet|locker/, 'sp_fouiller_dans_un_tas', 90],
    [/crafting_table|anvil|smithing|grindstone|workbench|stonecutter|toolbox/, 'aiguiser', 100],
    [/lectern|bookshelf|cartography|desk/, 'lire', 110],
    [/furnace|smoker|cauldron|stove|oven|cooking_pot|skillet/, 'cuisiner', 110]
  ]
}

function vieAutoFiches() {
  if (typeof PNJQ == 'undefined') return
  PNJQ.places.forEach(l => {
    var tag = l[0], m = String(tag).match(/^dialogue\.(.+)$/)
    if (!m || PNJVIE.fiches[tag] || PNJVIE_AUTO.sans.indexOf(m[1]) >= 0) return
    var r = PNJVIE_AUTO.reglages[m[1]] || {}
    PNJVIE.fiches[tag] = {
      auto: true, nom: m[1], regard: l[4],
      place: [l[1], l[2], l[3]],
      laisse: r.laisse || 6,
      vitesse: r.vitesse || 0.45,
      geste: r.geste || 'regarder_alentour',
      fixe: !!r.fixe,
      routine: null,
      accueil: r.accueil === false ? null : {
        rayon: r.rayon || 10, sauf: 'pnj_vu_' + m[1], dialogue: m[1], signe: r.signe || 'sp_faire_signe', ouvre: r.ouvre !== false
      },
      adieu: { distance: 9, geste: 'sp_au_revoir' }
    }
  })
}
vieAutoFiches()

// un poste : la case libre (pieds et tête dans l'air, sol dessous) à côté du bloc, la plus proche de la place
function vieAutoPoste(level, f, bx, by, bz) {
  var best = null, bd = 1e9
  ;[[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(o => {
    var x = bx + o[0], z = bz + o[1]
    for (var dy = -1; dy <= 1; dy++) {
      var y = by + dy
      var pieds = level.getBlockState(ATHERIA_BP.containing(x, y, z)), tete = level.getBlockState(ATHERIA_BP.containing(x, y + 1, z))
      var sol = level.getBlockState(ATHERIA_BP.containing(x, y - 1, z))
      if (!pieds.isAir() || !tete.isAir() || !sol.isSolid()) continue
      var d = vieDist2({ x: x + 0.5, z: z + 0.5 }, f.place[0], f.place[2])
      if (d > f.laisse * f.laisse || d >= bd) continue
      bd = d
      best = [x + 0.5, y, z + 0.5, Math.atan2(-(bx - x), bz - z) * 180 / Math.PI]
    }
  })
  return best
}

function vieAutoRoutine(level, f) {
  var px = Math.floor(f.place[0]), py = Math.floor(f.place[1]), pz = Math.floor(f.place[2]), R = Math.min(f.laisse, 7)
  var trouves = []
  if (f.fixe) R = -1   // fixe : seulement sa place
  for (var x = px - R; x <= px + R; x++) for (var z = pz - R; z <= pz + R; z++) for (var y = py - 1; y <= py + 2; y++) {
    var id = String(level.getBlock(x, y, z).id)
    for (var i = 0; i < PNJVIE_AUTO.postes.length; i++) {
      var pp = PNJVIE_AUTO.postes[i]
      if (!pp[0].test(id)) continue
      if (trouves.some(t => t.g == pp[1])) break     // un poste de chaque sorte
      var pos = vieAutoPoste(level, f, x, y, z)
      if (pos) trouves.push({ g: pp[1], d: pp[2], pos: pos, dist: (x - px) * (x - px) + (z - pz) * (z - pz) })
      break
    }
  }
  trouves.sort((a, b) => a.dist - b.dist)
  var r = trouves.slice(0, 2).map(t => [t.pos[0], t.pos[1], t.pos[2], t.pos[3], t.g, t.d])
  r.push([f.place[0], f.place[1], f.place[2], f.regard, f.geste, 140])
  f.routine = r
  console.info('[PNJVIE] ' + f.nom + ' : routine ' + r.map(p => p[4]).join(', '))
}

// un joueur qui parle de lui-même à un PNJ l'a rencontré : plus d'accueil pour lui
ItemEvents.entityInteracted(event => {
  try {
    var p = event.player, e = event.target
    if (!p || !e || String(e.type).indexOf('easy_npc') < 0) return
    e.tags.forEach(t => {
      var m = String(t).match(/^dialogue\.(.+)$/)
      if (m && PNJVIE.fiches[String(t)] && PNJVIE.fiches[String(t)].auto) p.addTag('pnj_vu_' + m[1])
    })
  } catch (x) {}
})

// le joueur est-il encore dans une cabane du hameau (atheria_ouverture.js) ?
function vieDansCase(p) {
  try { return typeof OUV == 'object' && OUV.cabanes.some(c => ouvDansCabane(p, c)) } catch (x) { return false }
}

// accueil sans approche : le plus proche des nouveaux à portée, vu, sorti de sa case et libre, reçoit son dialogue
function vieAccueilSurPlace(server, f, st, e, proches) {
  var nouveau = null, nd = 1e9
  proches.forEach(p => {
    if (p.tags.contains(f.accueil.sauf) || st.salues[p.username] || !vieDisponible(p) || vieEnDialogue(p) || vieDansCase(p)) return
    var d = p.distanceToSqr(e)
    if (d < f.accueil.rayon * f.accueil.rayon && d < nd && vieVoit(e, p)) { nd = d; nouveau = p }
  })
  if (!nouveau) return
  st.salues[nouveau.username] = true
  vieArreter(e); vieRegarderVers(e, nouveau); vieGeste(e, f.accueil.signe, 40)
  console.info('[PNJVIE] ' + f.accueil.dialogue + ' accueille sur place ' + nouveau.username)
  server.runCommandSilent('execute as ' + nouveau.username + ' at @s anchored eyes run tp @s ~ ~ ~ facing entity ' + vieUuid(e) + ' eyes')
  server.runCommandSilent('recit dialogue ' + f.accueil.dialogue + ' ' + nouveau.username + ' ' + vieUuid(e))
}

function vieTour(server) {
  var level = server.overworld(), joueurs = []
  server.players.forEach(p => { if (String(p.level.dimension) == 'minecraft:overworld') joueurs.push(p) })
  if (joueurs.length == 0) return
  var t = server.tickCount
  Object.keys(PNJVIE.fiches).forEach(tag => {
    var f = PNJVIE.fiches[tag], st = PNJVIE.etats[tag] || (PNJVIE.etats[tag] = { mode: 'routine', i: 0, jusqua: 0, salues: {} })
    var proches = joueurs.filter(p => vieDist2(p, f.place[0], f.place[2]) < PNJVIE.portee * PNJVIE.portee)
    // un joueur parti loin sans lui avoir parlé sera de nouveau accueilli à son retour
    Object.keys(st.salues).forEach(n => { if (!proches.some(p => p.username == n)) delete st.salues[n] })
    if (proches.length == 0) { st.e = null; return }
    var e = vieTrouver(level, tag, f, st)
    if (!e) return
    if (!f.routine) vieAutoRoutine(level, f)

    // accueil sur place (fiche « reste ») : il ne bouge pas vers le joueur ; un nouveau par passage (toutes les 0,5 s)
    if (f.accueil && f.accueil.reste) vieAccueilSurPlace(server, f, st, e, proches)

    // 19/12 (Mika : « bug de caméra quand on interagit avec Bakoutoubo depuis une case ») : un joueur lui parle, dialogue
    // ouvert au clic pendant sa routine. Il repartait vers son point suivant au milieu de la conversation et la caméra
    // du dialogue le suivait à travers les murs. Tant qu'un joueur tout proche est en dialogue, il reste et le regarde.
    if (st.mode == 'routine' || st.mode == 'retour') {
      var causeur = null
      proches.forEach(p => { if (!causeur && p.distanceToSqr(e) < 144 && vieEnDialogue(p)) causeur = p })
      if (causeur) { vieArreter(e); vieRegarderVers(e, causeur); st.marche = 0; return }
    }

    // accueil : le joueur le plus proche qui ne l'a jamais rencontré
    if (f.accueil && !f.accueil.reste && (st.mode == 'routine' || st.mode == 'retour')) {
      var nouveau = null, nd = 1e9
      proches.forEach(p => {
        if (p.tags.contains(f.accueil.sauf) || st.salues[p.username] || !vieDisponible(p) || vieEnDialogue(p) || vieCachePour(p, e)) return
        var d = p.distanceToSqr(e)
        if (d < f.accueil.rayon * f.accueil.rayon && d < nd && vieVoit(e, p)) { nd = d; nouveau = p }
      })
      if (nouveau) {
        st.mode = 'accueil'; st.qui = nouveau.username; st.jusqua = t + 400
        st.salues[nouveau.username] = true
        vieArreter(e); vieRegarderVers(e, nouveau)
        st.depart = t + 25; st.prog = null; st.attente = 0; st.resigne = t; st.vise = 0; st.cache = 0
        var co = f.accueil.contamine
        if (co && vieContamine(nouveau, co.effet)) {
          // contaminé : il le met en joue et le laisse venir à lui, sans approcher
          vieGeste(e, co.geste, 80); vieCri(server, nouveau, co.cri); st.depart = t + 80; st.vise = t
        } else {
          vieGeste(e, f.accueil.signe, 40); vieCri(server, nouveau, f.accueil.cri)
        }
        console.info('[PNJVIE] ' + tag + ' accueille ' + nouveau.username)
        return
      }
    }

    if (st.mode == 'accueil') {
      var p = server.getPlayerList().getPlayerByName(st.qui)
      if (!p || t > st.jusqua || p.distanceToSqr(e) > 30 * 30) { st.mode = 'retour'; st.i = 0; return }
      // une attaque ou un film a commencé pendant l'approche : il laisse le joueur et l'accueillera une fois libre (sinon son
      // dialogue s'ouvrait à la fin de l'attaque, par-dessus la récompense ; vrai jeu 25/12)
      if (!vieDisponible(p)) { delete st.salues[p.username]; vieArreter(e); st.mode = 'retour'; st.i = 0; return }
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
      if (!vieVoit(e, p)) {
        // le joueur est repassé derrière un mur : il attend de le revoir, puis reprend sa routine ; l'accueil
        // recommencera quand le joueur sera de nouveau en vue
        if (!st.resigne || t - st.resigne > 100) { st.resigne = t; vieGeste(e, f.accueil.signe, 40) }
        if (!st.cache) st.cache = t
        if (t - st.cache > 20 * 15) { st.cache = 0; delete st.salues[p.username]; st.mode = 'retour'; st.i = 0 }
        else st.jusqua = Math.max(st.jusqua, t + 20)
        return
      }
      st.cache = 0
      // entre-temps, un autre PNJ lui a ouvert son dialogue (ou celui-ci vient de passer caché pour lui) : on ne le coupe
      // pas, et on pourra l'accueillir plus tard, une fois libre
      if (vieEnDialogue(p) || vieCachePour(p, e)) { delete st.salues[p.username]; st.mode = 'retour'; st.i = 0; return }
      st.mode = 'parle'; st.jusqua = t + 20 * 60 * 3
      console.info('[PNJVIE] ' + tag + ' parle à ' + p.username)
      // le joueur se tourne vers lui (la caméra du dialogue part de la vue du joueur), puis le dialogue s'ouvre
      server.runCommandSilent('execute as ' + p.username + ' at @s anchored eyes run tp @s ~ ~ ~ facing entity ' + vieUuid(e) + ' eyes')   // « anchored eyes » : sans lui, le regard partait des pieds et visait 14 à 36° trop haut
      if (f.auto) p.addTag(f.accueil.sauf)
      if (f.accueil.ouvre === false) { vieGeste(e, f.accueil.signe, 40); st.mode = 'retour'; st.i = 0; st.jusqua = t + 60; return }
      server.runCommandSilent('recit dialogue ' + f.accueil.dialogue + ' ' + p.username + ' ' + vieUuid(e))
      return
    }

    // une scène (scanner) le dirige : la routine attend
    if (st.mode == 'scene') { if (t > st.jusqua) { st.mode = 'retour'; st.i = 0 } return }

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
  if (server.tickCount % PNJVIE.periode != 3 || server.players.isEmpty()) return
  try { vieTour(server) } catch (e) { console.error('[PNJVIE] ' + e) }
})

PlayerEvents.loggedIn(event => { PNJVIE.connexions[event.player.username] = Date.now() })

PlayerEvents.loggedOut(event => {
  delete PNJVIE.connexions[event.player.username]
  Object.keys(PNJVIE.etats).forEach(k => { delete PNJVIE.etats[k].salues[event.player.username] })
})

// Scanner de la PAF (porte RN1) : Rayek vient se planter devant le joueur, sort son appareil et le passe de la tête
// aux pieds puis remonte (geste scanner_corps, appareil atheria:scanner_paf en main), et lit l'écran. Le seul effet est
// le trait de lumière de l'appareil SUR le corps du joueur, à la hauteur où Rayek le tient (Mika 3/12 : pas de
// particules autour du vide). La cinématique quete_rayek_scanner est calée sur ces temps. /atheria_scanner <joueur>
// ticks : le geste commence 3,5 s après l'appel et dure 7,1 s ; Rayek retourne à sa guérite quand la caméra part sur
// Longoni (12 s), pour ne pas rester planté sous le nez du joueur quand il reprend la main
// À plusieurs (Mika 4/12) : un seul scan à la fois. Celui qui accepte pendant le scan d'un autre attend son tour (« Un à
// la fois ») ; il est placé et filmé quand c'est à lui. Un joueur parti à plus de 30 blocs de la porte sort de la file
// (son passage est déjà validé, il n'a juste pas la scène). Celui qui vient d'être scanné et reste sur la marque est
// prié d'avancer ; au bout de 10 s, le suivant passe quand même. La photo PAF (atheria_accueil.js) attend la fin de la file.
var VIE_SCAN = { depart: 70, geste: 142, fin: 244, actif: null, file: [], place: [2485.5, 66, -2952.5], regard: '2479.5 67.6 -2953.5', rayonFile: 30 }

function vieScanEnAttente(nom) { return VIE_SCAN.actif == nom || VIE_SCAN.file.indexOf(nom) >= 0 }

function vieScanSuivant(server) {
  VIE_SCAN.actif = null
  while (VIE_SCAN.file.length) {
    var n = VIE_SCAN.file.shift(), q = server.getPlayerList().getPlayerByName(n)
    if (!q) continue
    var dx = q.x - VIE_SCAN.place[0], dz = q.z - VIE_SCAN.place[2]
    if (dx * dx + dz * dz > VIE_SCAN.rayonFile * VIE_SCAN.rayonFile) continue
    VIE_SCAN.actif = n
    server.scheduleInTicks(30, () => vieScanner(server, n, 0))
    return
  }
}

function vieScanner(server, nom, attente) {
  var tag = 'dialogue.brigadier_rayek', f = PNJVIE.fiches[tag]
  var st = PNJVIE.etats[tag] || (PNJVIE.etats[tag] = { mode: 'routine', i: 0, jusqua: 0, salues: {} })
  var p0 = server.getPlayerList().getPlayerByName(nom)
  if (!p0) { if (VIE_SCAN.actif == nom) vieScanSuivant(server); return }
  if (VIE_SCAN.actif && VIE_SCAN.actif != nom && server.getPlayerList().getPlayerByName(VIE_SCAN.actif)) {
    if (VIE_SCAN.file.indexOf(nom) < 0) VIE_SCAN.file.push(nom)
    atheriaHudAction(p0, 'atheria:scanner_paf', 'Rayek lève la main : « Un à la fois. Reste là, j\'arrive. »', '')
    return
  }
  VIE_SCAN.actif = nom
  // la marque est encore occupée par le joueur d'avant : on lui demande d'avancer, 10 s au plus
  attente = attente || 0
  var occupe = false
  server.players.forEach(o => { if (o.username != nom && Math.abs(o.x - VIE_SCAN.place[0]) < 0.9 && Math.abs(o.z - VIE_SCAN.place[2]) < 0.9 && Math.abs(o.y - VIE_SCAN.place[1]) < 2) { occupe = true; if (attente % 60 == 0) atheriaHudAction(o, '', 'Rayek : « Avance, laisse passer le suivant. »', '') } })
  if (occupe && attente < 200) { server.scheduleInTicks(20, () => vieScanner(server, nom, attente + 20)); return }
  // sur la marque, face à la guérite, et la scène (avant : actions du dialogue, qui ne savaient pas attendre leur tour)
  server.runCommandSilent('tp ' + nom + ' ' + VIE_SCAN.place.join(' ') + ' facing ' + VIE_SCAN.regard)
  server.runCommandSilent('recit cinematique quete_rayek_scanner ' + nom)
  var e = vieTrouver(server.overworld(), tag, f, st)
  var debut = server.tickCount, lance = false
  st.mode = 'scene'; st.jusqua = debut + VIE_SCAN.fin + 20
  var son = (p, s, vol, ton) => server.runCommandSilent('execute in minecraft:overworld positioned ' + p.x.toFixed(1) + ' ' + (p.y + 1).toFixed(1) + ' ' + p.z.toFixed(1) + ' run playsound ' + s + ' master @a[distance=..16] ~ ~ ~ ' + vol + ' ' + ton)
  // sa place : un pas et demi DEVANT le joueur, dans l'axe de son regard. Jamais sur le côté : la caméra de Récit
  // passe devant tout personnage qui se met entre elle et ce qu'elle filme, et les plans de profil le perdaient
  var yaw0 = p0.yRot * Math.PI / 180, fx = -Math.sin(yaw0), fz = Math.cos(yaw0)
  var cible = p => [p.x + fx * 1.5, p.z + fz * 1.5]
  var tour = () => {
    var p = server.getPlayerList().getPlayerByName(nom), t = server.tickCount - debut
    if (!p || (e && !e.isAlive())) { st.mode = 'retour'; st.i = 0; st.jusqua = 0; vieScanSuivant(server); return }
    var g = t - VIE_SCAN.depart
    if (g < 0) {
      // il vient à un pas et demi du joueur, sans courir
      if (e) {
        var c = cible(p), d = Math.sqrt(Math.pow(c[0] - e.x, 2) + Math.pow(c[1] - e.z, 2))
        if (d > 0.35) { if (t % 10 < 2) vieAller(e, c[0], p.y, c[1], f.vitesse) }
        else { vieArreter(e); vieRegarderVers(e, p) }
      }
    } else {
      if (!lance) {
        lance = true
        if (e) {
          // resté trop loin (obstacle) : il est posé à sa place devant le joueur, face à lui
          var c2 = cible(p)
          if (Math.pow(c2[0] - e.x, 2) + Math.pow(c2[1] - e.z, 2) > 0.6 * 0.6) e.teleportTo(c2[0], p.y, c2[1])
          vieArreter(e); vieRegarderVers(e, p); vieGeste(e, 'scanner_corps', 0)
        }
      }
      if (e) vieRegarderVers(e, p)
      // hauteur de l'appareil : descend de la tête aux pieds (ticks 18 à 52), remonte (58 à 88)
      var h = -1
      if (g >= 18 && g <= 52) h = 1.75 - 1.5 * (g - 18) / 34
      else if (g > 52 && g < 58) h = 0.25
      else if (g >= 58 && g <= 88) h = 0.25 + 1.5 * (g - 58) / 30
      if (h >= 0) {
        // trait de lumière sur le corps, du côté de Rayek
        var ux = e ? e.x - p.x : 0, uz = e ? e.z - p.z : -1, n = Math.sqrt(ux * ux + uz * uz) || 1
        ux /= n; uz /= n
        for (var i = -2; i <= 2; i++) {
          var x = p.x + ux * 0.27 - uz * i * 0.11, z = p.z + uz * 0.27 + ux * i * 0.11
          server.runCommandSilent('particle minecraft:dust{color:[0.35,1.0,0.5],scale:0.35} ' + x.toFixed(2) + ' ' + (p.y + h).toFixed(2) + ' ' + z.toFixed(2) + ' 0 0 0 0 1 force')
        }
        if (g % 8 < 2) son(p, 'minecraft:block.note_block.bit', 0.3, Math.min(2, 1.5 + 0.3 * h).toFixed(2))
      }
      if (g >= 104 && g < 106) son(p, 'minecraft:block.note_block.chime', 0.55, 1.5)   // résultat à l'écran
      if (g >= VIE_SCAN.geste + 4 && g < VIE_SCAN.geste + 6 && e) vieGeste(e, 'sp_oui_de_la_tete', 0)   // c'est bon, il passe
      if (t >= VIE_SCAN.fin) { st.mode = 'retour'; st.i = 0; st.jusqua = 0; vieScanSuivant(server); return }
    }
    server.scheduleInTicks(2, tour)
  }
  server.scheduleInTicks(2, tour)
}

// la case est-elle libre pour la caméra (pas de bloc plein) ?
function vieLibre(level, x, y, z) {
  try {
    var b = level.getBlock(Math.floor(x), Math.floor(y), Math.floor(z))
    return !b.blockState.isSolid()
  } catch (x1) { return true }
}

// Bakoutoubo montre la route de Longoni (nœud longoni de son dialogue) : il se tourne vers le nord et regarde au loin.
// La cinématique est fabriquée là où il se tient vraiment : par-dessus l'épaule du joueur, grue lente au-dessus du hameau
// vers la Porte RN1, retour par-dessus l'épaule, plus près (cases serrées : tout reste dans l'axe, côté libre). Un seul
// mouvement lent par plan.
// /atheria_vie_route <joueur> prépare la scène, l'action « cinematique » du dialogue la lance. En cas de souci : le
// fichier quete_bakoutoubo_route d'origine (origine fixe) sert de secours.
function vieRoute(server, p) {
  var tag = 'dialogue.bakoutoubo', f = PNJVIE.fiches[tag], nom = String(p.username)
  var st = PNJVIE.etats[tag] || (PNJVIE.etats[tag] = { mode: 'routine', i: 0, jusqua: 0, salues: {} })
  try {
    var e = vieTrouver(server.overworld(), tag, f, st)
    if (!e || p.distanceToSqr(e) > 12 * 12) throw 'Bakoutoubo trop loin'
    if (!PNJVIE.R) PNJVIE.R = { D: Java.loadClass('fr.atheria.recit.Donnees'), C: Java.loadClass('fr.atheria.recit.Donnees$Cinematique'), P: Java.loadClass('fr.atheria.recit.Protection'), JP: Java.loadClass('com.google.gson.JsonParser') }
    var level = server.overworld(), bx = e.x, by = e.y, bz = e.z
    var r3 = v => Math.round(v * 100) / 100
    // un seul plan (Mika 3/12 : caméra lente et posée) : grue au-dessus du hameau qui s'élève en avançant vers la Porte
    // RN1. Le regard reste posé sur la route à 80 blocs (horizon dans le quart haut de l'image, pas un ciel vide).
    // Coordonnées du monde, quelle que soit la place de Bakoutoubo. Les plans serrés dans la ruelle (2 à 3 blocs)
    // mangeaient l'image avec un mur : le cadrage de dialogue de Récit reprend juste après et choisit le côté dégagé.
    var o = [2413, 67, -2762], g = (x, y, z) => [r3(o[0] + x - bx), r3(o[1] + y - by), r3(o[2] + z - bz)]
    var plans = [{ duree: 7.0, regard: g(22, 0, -80), points: [{ pos: g(4, 24, -22) }, { pos: g(7, 29, -36) }] }]
    var sc = {
      passable: 'toujours', origine: [r3(bx), r3(by), r3(bz)], attente: 0, bandes: true, debut_noir: false,
      entree: 0,   // coupe franche du dialogue à la grue, comme au cinéma : un glissé depuis les yeux traverserait les toits
      eviter_sol: true, montrer_joueur: true,
      commandes_chaque_fois: ['recit dialogue bakoutoubo {joueur} @e[type=easy_npc:humanoid,tag=dialogue.bakoutoubo,limit=1,sort=nearest,distance=..40]'],
      plans: plans,
      evenements: [{ t: 0.5, texte: "Bakoutoubo : « Remonte la grande route vers le nord, 200 pas à peu près. Tu verras des murs : c'est la Porte de Longoni. »", duree: 6.4 }]
    }
    // la scène prend la place de quete_bakoutoubo_route : l'action « cinematique » du dialogue, juste après, la lance
    // (c'est elle qui ferme le dialogue) ; le fichier d'origine est gardé comme secours
    var json = JSON.stringify(sc), cle = 'quete_bakoutoubo_route'
    if (!PNJVIE.routeSecours) PNJVIE.routeSecours = PNJVIE.R.D.CINEMATIQUES.get(cle)
    PNJVIE.R.D.CINEMATIQUES.put(cle, new PNJVIE.R.C(json, 7.0, 'toujours', PNJVIE.R.JP.parseString(json).getAsJsonObject()))
    // il se tourne vers la porte (nord-est) et regarde au loin ; il revient au joueur pour le dernier plan
    server.scheduleInTicks(16, () => { if (e.isAlive()) { vieRegarderVers(e, { x: 2479, z: -2954 }); vieGeste(e, 'regarder_au_loin', 130) } })
    server.scheduleInTicks(146, () => {
      var q = server.getPlayerList().getPlayerByName(nom)
      if (q && e.isAlive()) { vieRegarderVers(e, q); vieGeste(e, 'sp_oui_de_la_tete', 0) }
    })
  } catch (x) {
    console.warn('[PNJVIE] route : ' + x)
    try { if (PNJVIE.routeSecours) PNJVIE.R.D.CINEMATIQUES.put('quete_bakoutoubo_route', PNJVIE.routeSecours) } catch (x2) {}
  }
}

ServerEvents.commandRegistry(event => {
  var Commands = event.commands, A = event.arguments
  event.register(Commands.literal('atheria_scanner').requires(s => s.hasPermission(2))
    .then(Commands.argument('joueur', A.PLAYER.create(event)).executes(ctx => {
      var p = A.PLAYER.getResult(ctx, 'joueur')
      vieScanner(ctx.source.server, String(p.username))
      return 1
    })))
  event.register(Commands.literal('atheria_vie_route').requires(s => s.hasPermission(2))
    .then(Commands.argument('joueur', A.PLAYER.create(event)).executes(ctx => {
      vieRoute(ctx.source.server, A.PLAYER.getResult(ctx, 'joueur'))
      return 1
    })))
})
