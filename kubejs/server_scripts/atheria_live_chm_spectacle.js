// Atheria - le grand spectacle de « La nuit du CHM » (Mika 25/12 : « le plus animé et le plus intuitif possible », au
// niveau de l'attaque de Longoni, du rallye et du tournoi). La nuit elle-même (phases, Hajar, Pax, règles, remise en
// état de la carte) reste dans atheria_live_chm.js, qui appelle ce fichier par des gardes « typeof chms… » :
//   chmsDebut, chmsPhase, chmsSeconde, chmsHajarPrise, chmsPirogue, chmsMort, chmsFin, chmsResume.
// Ce qu'il ajoute :
//  - les camps se voient de loin : à chaque point de rassemblement, un faisceau à la couleur du camp, sa bannière, son
//    nom et son chef (Skipoutchou, Zaida, un sergent de la PAF, un vieux piroguier). Dès la salle de Hajar, un grand
//    faisceau sur l'héliport prend la couleur du camp qui la tient, et Hajar se voit à travers les murs à cette couleur.
//    Un faisceau marque la pirogue. Aucun bloc posé (la carte est gelée) : des entités d'affichage étiquetées pour la
//    soirée, recréées si elles manquent, dédoublonnées, retirées avec elle ;
//  - 5 films (mod Récit) : l'ouverture, la brèche, la salle de Hajar, la pirogue, l'aube. Chaque joueur ne reçoit que
//    les plans tournés à moins de CHMS.portee blocs de lui (le serveur n'envoie que 8 tronçons) ; les textes, eux, sont
//    les mêmes pour tous. Chaque plan a une variante, choisie au moment du film sur les blocs du monde ;
//  - les interfaces du HUD 1.1.32 (protocole « epreuve ») : barre de la nuit (phase, temps, objectif du camp, frise des
//    4 phases), tableau des camps, fil des faits d'armes, médailles, écran de l'aube. Plus de barres de boss ;
//  - personne ne reste sur le bord : la carte « Rejoindre mon camp » amène au point de rassemblement (retour au point de
//    départ à la fin), la carte « Choisis ton camp » donne un camp d'un soir à qui n'en a pas dans l'histoire
//    (étiquette chm_nuit_<camp>, retirée à la fin) ;
//  - des meneurs de horde pendant le siège et la brèche (un à la fois, marqué sur la boussole, 10 points pour le camp) ;
//  - l'aube : le jour se lève, film de l'épilogue du camp gagnant, feux d'artifice, écran des camps, bannière du camp.
// Joueurs : /nuitchm venir | camp <camp> | rentrer (les cartes les envoient, personne n'a à les taper).
// Essais (opérateurs, pendant la nuit) : /chms film ouverture|breche|hajar|pirogue|aube   /chms carte   /chms plans
//   /chms meneur
var CHMS = {
  portee: 90,
  hex: { remede: '#2E9E46', graine: '#EBCB3A', ordre: '#3A6BFF', mer: '#33D6E6' },
  coeur: { remede: 'emerald_block', graine: 'gold_block', ordre: 'lapis_block', mer: 'diamond_block' },
  verre: { remede: 'lime_stained_glass', graine: 'yellow_stained_glass', ordre: 'blue_stained_glass', mer: 'light_blue_stained_glass' },
  drapeau: { remede: 'green_banner', graine: 'yellow_banner', ordre: 'blue_banner', mer: 'light_blue_banner' },
  motifs: {
    remede: '[{pattern:"minecraft:circle",color:"white"},{pattern:"minecraft:border",color:"lime"}]',
    graine: '[{pattern:"minecraft:flower",color:"green"},{pattern:"minecraft:border",color:"orange"}]',
    ordre: '[{pattern:"minecraft:rhombus",color:"white"},{pattern:"minecraft:border",color:"light_blue"}]',
    mer: '[{pattern:"minecraft:triangles_bottom",color:"white"},{pattern:"minecraft:gradient_up",color:"blue"}]'
  },
  // chef et faisceau de chaque camp, à côté du point de retour (CHM.camps[c].retour) ; hauteurs relevées sur la carte gelée
  camps: {
    remede: { chef: 'Skipoutchou', skin: 'pnj/skipoutchou', pos: [2907.5, 64, -1337.5], lacet: 0, faisceau: [2907.5, 64, -1340.5] },
    graine: { chef: 'Zaida', skin: 'pnj/zaida', pos: [2836.5, 67, -1284.5], lacet: -90, faisceau: [2836.5, 67, -1282.5] },
    ordre: { chef: 'Sergent de la PAF', skin: 'habitants/garde_01_sergent', pos: [2967.5, 66, -1212.5], lacet: 135, faisceau: [2969.5, 66, -1210.5] },
    mer: { chef: 'Vieux piroguier', skin: 'habitants/pecheur_03_vieux_piroguier', pos: [2974.5, 66, -1274.5], lacet: 90, faisceau: [2977.5, 66, -1274.5] }
  },
  heliport: [2908.5, 157, -1286.5],
  // les faisceaux commencent à 6,5 blocs du sol, au-dessus de la bannière et du nom du camp : un joueur qui passe dessous
  // ou la caméra de retour d'un film ne se retrouve jamais dans la colonne (banc 25/12 : écran entièrement vert)
  pied: 6.5,
  // ce que veut chaque camp (récit, « Final - CHM ») : carte du choix, puis carte du film d'ouverture
  cartes: {
    remede: 'Extraire le remède cette nuit : 300 doses, mais Hajar n\'y survit pas.',
    graine: 'Hajar vit libre au Refuge de Coconi. Le remède sera cultivé lentement.',
    ordre: 'Remettre Hajar à Pax : le traitement est réservé au district de Longoni.',
    mer: 'Hajar part en pirogue vers les autres îles. Personne ne la possède.'
  },
  buts: {
    remede: 'Avec Skipoutchou et les Goblini : tenir Hajar à l\'aube pour extraire le remède, 300 doses.',
    graine: 'Avec Zaida et Coconi : tenir Hajar à l\'aube pour qu\'elle reste libre, au Refuge.',
    ordre: 'Avec la PAF : tenir Hajar à l\'aube et la remettre à Pax, pour le district de Longoni.',
    mer: 'Avec les Pêcheurs : prendre Hajar et l\'amener à la pirogue, sur le rivage, avant l\'aube.'
  },
  // plans des films : [points de caméra, point visé]. Tous vérifiés sur la carte gelée (25/12) : caméra et trajet dans
  // l'air, point visé en l'air à moins de 48 blocs, ligne de vue libre, caméra au-dessus des têtes (le mod Récit ramène
  // la caméra devant tout personnage qui coupe la ligne entre le point visé et elle).
  plans: {
    tour: {
      remede: [[[[2893, 69.5, -1318], [2897, 71, -1316], [2901, 72.5, -1314]], [2907.5, 100, -1299.5]], [[[2921, 69.5, -1319], [2916, 71, -1317], [2912, 72.5, -1315]], [2907.5, 100, -1299.5]]],
      graine: [[[[2832.5, 69.8, -1284.2], [2836.5, 72, -1284.5]], [2866, 96, -1287]], [[[2832.5, 71.8, -1284.2], [2836.5, 74, -1284.5]], [2866, 88, -1287]]],
      ordre: [[[[2969.1, 68.8, -1208.8], [2967.5, 71, -1212.5]], [2952, 88, -1248]], [[[2966.9, 70.8, -1208.8], [2965.5, 73, -1212.5]], [2952, 88, -1248]]],
      mer: [[[[2978.2, 68.8, -1270.9], [2974.5, 71, -1272.5]], [2948, 96, -1284]], [[[2976.2, 70.8, -1273.1], [2972.5, 73, -1274.5]], [2948, 88, -1284]]]
    },
    camp: {
      remede: [[[[2911.5, 67.4, -1329.5], [2909, 67, -1331.5]], [2907.5, 66.2, -1337.5]], [[[2903.5, 67.4, -1329.5], [2906, 67, -1331.5]], [2907.5, 66.2, -1337.5]]],
      graine: [[[[2837.5, 70.4, -1291.5], [2836.8, 70, -1289.5]], [2836.5, 69.2, -1284.5]], [[[2835.5, 70.4, -1291.5], [2836.2, 70, -1289.5]], [2836.5, 69.2, -1284.5]]],
      ordre: [[[[2961.5, 69.4, -1219.5], [2963, 69, -1217]], [2967.5, 68.2, -1212.5]], [[[2963.5, 69.4, -1220.5], [2964.5, 69, -1218]], [2967.5, 68.2, -1212.5]]],
      mer: [[[[2967, 69.4, -1278.5], [2969.5, 69, -1277]], [2974.5, 68.2, -1274.5]], [[[2967, 69.4, -1271.5], [2969.5, 69, -1272.5]], [2974.5, 68.2, -1274.5]]]
    },
    breche: [[[[2856, 70.5, -1279], [2858, 70.2, -1281.5]], [2868.5, 68.8, -1289]], [[[2857, 69.5, -1296], [2859, 69.5, -1294]], [2868.5, 68.8, -1289]]],
    hall: [[[[2893, 73.6, -1287], [2896.5, 73.2, -1287]], [2907.5, 70.5, -1286.5]], [[[2921, 73.6, -1293], [2918, 73.2, -1292]], [2907.5, 70.5, -1286.5]]],
    salle: [[[[2912.5, 79.6, -1263.5], [2915, 79.4, -1265.5]], [2918.5, 78.8, -1268.5]], [[[2924.5, 79.6, -1263.5], [2922, 79.4, -1265.5]], [2918.5, 78.8, -1268.5]]],
    pax: [[[[2964, 69.2, -1192], [2966.5, 68.9, -1195]], [2972.5, 69.2, -1200.5]], [[[2961, 69.2, -1198], [2964, 68.9, -1199.5]], [2972.5, 69.2, -1200.5]]],
    pirogue: [[[[2970, 68.6, -1247], [2972, 68.3, -1244.5]], [2978.5, 67.6, -1239.5]], [[[2969, 68.6, -1234], [2971.5, 68.3, -1236]], [2978.5, 67.6, -1239.5]]],
    aubeEst: [[[[2896, 158.4, -1291], [2902, 158.8, -1289]], [2935, 161, -1286.5]]],
    heliport: [[[[2899, 158.2, -1280], [2903.5, 159.2, -1278.5]], [2908.5, 163, -1286.5]]],
    tourSud: [[[[2907.5, 170, -1238], [2907.5, 174, -1232]], [2907.5, 164, -1274]]]
  },
  meneurs: ['spore:knight', 'spore:howler', 'spore:leaper'],
  paliers: [10, 25, 50, 100, 200],     // médailles : infectés abattus par un joueur dans la nuit
  vif: null,                           // ce que les balises lisent (posé chaque seconde, sans relire l'état de la soirée)
  mem: null                            // mémoire vive de la nuit : cartes déjà proposées, essais de film
}
var CHMS_ID = 'left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f]'
var CHMS_BP = Java.loadClass('net.minecraft.core.BlockPos')

// ---------- outils ----------
function chmsLe(c) { var le = CHM.camps[c].le; return le.charAt(0).toUpperCase() + le.substring(1) }
// « du Remède », « de la Graine », « au Remède », « à l'Ordre » : la préposition contractée avec l'article du camp
function chmsAvec(prep, c) {
  var le = CHM.camps[c].le
  return le.indexOf('le ') != 0 ? prep + ' ' + le : (prep == 'de' ? 'du ' : 'au ') + le.substring(3)
}
function chmsEntier(c) { return parseInt(CHMS.hex[c].substring(1), 16) }
function chmsMmss(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60) }
function chmsCombien(n) { return !n ? 'personne' : n == 1 ? '1 joueur' : n + ' joueurs' }
function chmsNuit(server) { var e = atheriaLiveEtat(server); return e && e.nom == 'chm' && e.phase == 'encours' ? e : null }
function chmsSurface(p) { return ('' + p.level.dimension) == 'minecraft:overworld' }
function chmsSp(d) {
  if (!d.sp) d.sp = {}
  if (!d.sp.vu) d.sp.vu = {}
  if (!d.sp.inf) d.sp.inf = {}
  if (!d.sp.titres) d.sp.titres = {}
  if (!d.sp.camp) d.sp.camp = {}
  return d.sp
}
function chmsMem() { if (!CHMS.mem) CHMS.mem = { cartes: {}, essais: {} }; return CHMS.mem }
// les vrais joueurs sur le terrain, morts en attente compris (ils gardent la barre de la nuit)
function chmsSurPlace(server) {
  var l = []
  server.players.forEach(p => { if (chmsSurface(p) && chmDans(p.x, p.z, CHM.zone)) l.push(p) })
  return l
}
function chmsEffectifs(server) {
  var n = {}
  chmsSurPlace(server).forEach(p => { var c = chmCampDe(p); if (c) n[c] = (n[c] || 0) + 1 })
  return n
}
function chmsHud(p, o) {
  if (!p || typeof atheriaHud !== 'function' || atheriaLiveFaux(p)) return
  o.t = 'epreuve'
  o.da = 'hopital'   // habillage propre à la nuit du CHM dans le HUD 1.1.32 (accent vert, liseré à croix)
  atheriaHud(p, o)
}
function chmsDire(p, texte, couleur) {
  if (typeof atheriaHudAction === 'function') atheriaHudAction(p, 'minecraft:white_banner', texte, couleur || 'ambre')
  return 1
}
function chmsSon(server, p, son, volume, hauteur) {
  server.runCommandSilent('execute as ' + p.username + ' at @s run playsound ' + son + ' master @s ~ ~ ~ ' + volume + ' ' + hauteur)
}
// le joueur peut recevoir une carte plein écran ou être déplacé sans danger pour lui
function chmsLibre(p) {
  if (!chmsSurface(p) || !p.isAlive() || p.isSpectator() || p.isSleeping() || p.isPassenger()) return false
  if (typeof atheriaCineProtege === 'function' && atheriaCineProtege(p)) return false   // film en cours, ou les 3 s qui le suivent
  if (p.getLastHurtByMobTimestamp() > 0 && p.tickCount - p.getLastHurtByMobTimestamp() < 200) return false
  if (typeof atheriaCombatDernierCoup === 'function') { var dc = atheriaCombatDernierCoup('' + p.username); if (dc && dc[0] && Date.now() - dc[0] < 20000) return false }
  return true
}

// ---------- décor ----------
function chmsEtiq(ctx, role) { return 'Tags:["atheria_live","' + ctx.marque + '","chms_decor","' + role + '"]' }
function chmsForme(large, haut) {
  return 'transformation:{scale:[' + large.toFixed(2) + 'f,' + haut.toFixed(1) + 'f,' + large.toFixed(2) + 'f],translation:[' + (-large / 2).toFixed(3) + 'f,0f,' + (-large / 2).toFixed(3) + 'f],' + CHMS_ID + '}'
}
function chmsColonne(ctx, role, pos, bloc, large, haut) {
  ctx.server.runCommandSilent('execute in minecraft:overworld run summon minecraft:block_display ' + pos[0] + ' ' + (pos[1] + CHMS.pied) + ' ' + pos[2] +
    ' {block_state:{Name:"minecraft:' + bloc + '"},' + chmsForme(large, haut) + ',brightness:{sky:15,block:15},view_range:4f,' + chmsEtiq(ctx, role) + '}')
}
function chmsObjetBanniere(c) { return 'id:"minecraft:' + CHMS.drapeau[c] + '",count:1,components:{"minecraft:banner_patterns":' + CHMS.motifs[c] + '}' }
// la bannière tient entre 1,7 et 4,7 blocs du sol (le modèle dépasse de 1,33 fois l'échelle au-dessus de son point) : le nom
// du camp, posé à 4,9, ne la recoupe plus (à l'échelle 2,4 elle montait à 6,4 et cachait le milieu du nom vu de niveau)
function chmsDrapeau(ctx, c) {
  var F = CHMS.camps[c].faisceau
  ctx.server.runCommandSilent('execute in minecraft:overworld run summon minecraft:item_display ' + F[0] + ' ' + (F[1] + 2.6) + ' ' + F[2] +
    ' {billboard:"vertical",item:{' + chmsObjetBanniere(c) + '},transformation:{scale:[1.6f,1.6f,1.6f],translation:[0f,0f,0f],' + CHMS_ID + '},' +
    'brightness:{sky:15,block:15},view_range:2f,' + chmsEtiq(ctx, 'chms_r_' + c + '_d') + '}')
}
function chmsNom(ctx, c) {
  var F = CHMS.camps[c].faisceau
  var texte = JSON.stringify([{ text: chmsLe(c).toUpperCase() + '\n', color: CHMS.hex[c], bold: true }, { text: 'Point de rassemblement', color: '#D8D2C4', bold: false }])
  ctx.server.runCommandSilent('execute in minecraft:overworld run summon minecraft:text_display ' + F[0] + ' ' + (F[1] + 4.9) + ' ' + F[2] +
    ' {billboard:"center",alignment:"center",shadow:1b,line_width:260,background:1711276032,view_range:1.5f,text:\'' + texte.replace(/\\/g, '\\\\').replace(/'/g, '\\\'') + '\',' +
    'transformation:{scale:[2f,2f,2f],translation:[0f,0f,0f],' + CHMS_ID + '},brightness:{sky:15,block:15},' + chmsEtiq(ctx, 'chms_r_' + c + '_n') + '}')
}
function chmsChef(ctx, c) {
  var K = CHMS.camps[c], role = 'chms_r_' + c + '_chef'
  chmPnj(ctx, K.pos, K.chef, K.skin, ['chms_decor', role], null, 0, null)
  ctx.server.runCommandSilent('execute in minecraft:overworld as @e[type=easy_npc:humanoid,tag=' + role + ',limit=1] at @s run tp @s ~ ~ ~ ' + K.lacet + ' 0')
}
// tout ce que la nuit montre en ce moment : [rôle, position, de quoi le faire]
function chmsVoulus(ctx) {
  var d = ctx.d, l = []
  Object.keys(CHMS.camps).forEach(c => {
    var K = CHMS.camps[c], F = K.faisceau
    l.push(['chms_r_' + c + '_c', F, () => chmsColonne(ctx, 'chms_r_' + c + '_c', F, CHMS.coeur[c], 0.26, 70)])
    l.push(['chms_r_' + c + '_h', F, () => chmsColonne(ctx, 'chms_r_' + c + '_h', F, CHMS.verre[c], 0.9, 70)])
    l.push(['chms_r_' + c + '_d', F, () => chmsDrapeau(ctx, c)])
    l.push(['chms_r_' + c + '_n', F, () => chmsNom(ctx, c)])
    l.push(['chms_r_' + c + '_chef', K.pos, () => chmsChef(ctx, c)])
  })
  if (d.phase >= 3) {
    var H = CHMS.heliport, t = d.aube != null ? d.gagnant : d.tient
    l.push(['chms_r_heli_c', H, () => chmsColonne(ctx, 'chms_r_heli_c', H, t ? CHMS.coeur[t] : 'quartz_block', 0.7, 96)])
    l.push(['chms_r_heli_h', H, () => chmsColonne(ctx, 'chms_r_heli_h', H, t ? CHMS.verre[t] : 'white_stained_glass', 2.2, 96)])
  }
  if (d.pirogue) {
    var P = [d.pirogue[0] + 0.5, d.pirogue[1], d.pirogue[2] + 0.5]
    l.push(['chms_r_pir_c', P, () => chmsColonne(ctx, 'chms_r_pir_c', P, CHMS.coeur.mer, 0.2, 48)])
    l.push(['chms_r_pir_h', P, () => chmsColonne(ctx, 'chms_r_pir_h', P, CHMS.verre.mer, 0.7, 48)])
  }
  return l
}
// recrée ce qui manque (début de nuit, tronçon rechargé, redémarrage) et retire les doublons
function chmsDecor(ctx) {
  var level = ctx.server.overworld(), fait = false
  chmsVoulus(ctx).forEach(v => {
    var l = chmEntites(ctx, v[0])
    for (var i = 1; i < l.length; i++) l[i].discard()
    if (l.length || !level.isLoaded(CHMS_BP.containing(v[1][0], v[1][1], v[1][2]))) return
    v[2](); fait = true
  })
  if (fait) chmEntitesPerime()
  // Hajar se voit à travers les murs, à la couleur du camp qui la tient
  var h = chmPremier(ctx, 'chm_hajar')
  if (h && !h.isGlowing()) { h.setGlowing(true); chmsHajarCouleur(ctx, ctx.d.tient) }
}
// ---------- le moniteur de Hajar : l'identité propre à cette nuit (hôpital et contagion, demande de Mika du 25/12) ----------
// Son pouls se lit sur le tableau de l'épreuve et au-dessus d'elle (son nom, visible à travers les murs), et s'entend
// pendant une prise. (Un panneau « moniteur » flottant a été essayé au banc : caché par les lustres de la salle.)
function chmsPouls(d, sec) {
  var base = d.prise ? 98 + Math.round(58 * Math.min(1, d.prise.s / CHM.tenirSec)) : d.tient ? 76 : 68
  return base + (sec * 7) % 5 - 2
}
// chaque seconde de la phase de Hajar : son pouls à jour au-dessus d'elle, et son cœur qui s'entend près d'elle pendant
// une prise (2 battements par seconde passé la moitié)
function chmsMoniteurSec(ctx, sec, joueurs) {
  var d = ctx.d, s = ctx.server
  var h = chmPremier(ctx, 'chm_hajar')
  if (!h) return
  try { h.setCustomName(Text.white('Hajar · ' + chmsPouls(d, sec) + ' bpm')) } catch (e) { }
  if (!d.prise) return
  var vite = d.prise.s * 2 >= CHM.tenirSec
  joueurs.forEach(p => {
    if (p.distanceToSqr(h) > 196) return
    chmsSon(s, p, 'minecraft:entity.warden.heartbeat', 1, vite ? 1.15 : 1)
    if (vite) s.scheduleInTicks(10, () => chmsSon(s, p, 'minecraft:entity.warden.heartbeat', 1, 1.15))
  })
}
function chmsHajarCouleur(ctx, camp) {
  ctx.server.runCommandSilent(camp ? 'team join chm_' + camp + ' @e[type=easy_npc:humanoid,tag=chm_hajar,tag=' + ctx.marque + ']' : 'team leave @e[type=easy_npc:humanoid,tag=chm_hajar,tag=' + ctx.marque + ']')
}
// le faisceau de l'héliport prend la couleur du camp, avec une pulsation
function chmsHeli(ctx, camp) {
  var s = ctx.server, sel = r => '@e[type=minecraft:block_display,tag=' + r + ',tag=' + ctx.marque + ',limit=1]'
  var pre = 'execute in minecraft:overworld run data merge entity '
  s.runCommandSilent(pre + sel('chms_r_heli_c') + ' {block_state:{Name:"minecraft:' + (camp ? CHMS.coeur[camp] : 'quartz_block') + '"},start_interpolation:0,interpolation_duration:6,' + chmsForme(2.4, 96) + '}')
  s.runCommandSilent(pre + sel('chms_r_heli_h') + ' {block_state:{Name:"minecraft:' + (camp ? CHMS.verre[camp] : 'white_stained_glass') + '"},start_interpolation:0,interpolation_duration:6,' + chmsForme(5, 96) + '}')
  s.scheduleInTicks(10, () => {
    s.runCommandSilent(pre + sel('chms_r_heli_c') + ' {start_interpolation:0,interpolation_duration:30,' + chmsForme(0.7, 96) + '}')
    s.runCommandSilent(pre + sel('chms_r_heli_h') + ' {start_interpolation:0,interpolation_duration:30,' + chmsForme(2.2, 96) + '}')
  })
}
// les feux des honneurs, au-dessus du toit (plan « tourSud ») : 1 fusée de cuivre pour la 3e place, 2 étoiles d'argent pour
// la 2e, un bouquet de 6 boules d'or et la pulsation du faisceau pour la 1re
function chmsHonneursFeux(ctx) {
  var s = ctx.server, T = CHMS.honneursT, H = CHMS.heliport, g = ctx.d.gagnant
  if (!T) return
  var a = (quand, f) => s.scheduleInTicks(Math.max(1, Math.round(quand * 20)), () => { try { if (chmsNuit(s)) f() } catch (e) { console.warn('[Atheria CHM] feux des honneurs : ' + e) } })
  // signature sonore de la place, jouée par le client (lot du fil des sons : signal.podium_chm_3 balise, _2 conduit, _1 portail ;
  // catégorie Ambiance, la musique continue). Elle remplace les sons que le film jouait à chaque place.
  ;[3, 2, 1].forEach(n => { if (T['t' + n] != null) a(T['t' + n] + 0.1, () => chmsSurPlace(s).forEach(p => { try { if (!atheriaLiveFaux(p)) p.sendData('atheria_signal', { s: 'podium_chm_' + n }) } catch (e) { } })) })
  if (T.t3 != null) a(T.t3 + 0.2, () => chmsFusee(s, H[0], H[1] + 6, H[2] + 6, 13467442, 'small_ball'))
  if (T.t2 != null) [-6, 6].forEach((dx, i) => a(T.t2 + 0.2 + i * 0.3, () => chmsFusee(s, H[0] + dx, H[1] + 7, H[2] + 6, 12632256, 'star')))
  if (T.t1 != null) {
    ;[-10, -6, -2, 2, 6, 10].forEach((dx, i) => a(T.t1 + 0.2 + i * 0.25, () => chmsFusee(s, H[0] + dx, H[1] + 8 + (i % 2) * 2, H[2] + 5, 16766720, 'large_ball')))
    a(T.t1 + 0.2, () => chmsHeli(ctx, g))
  }
}
function chmsFusee(server, x, y, z, couleur, forme) {
  server.runCommandSilent('execute in minecraft:overworld run summon minecraft:firework_rocket ' + x.toFixed(1) + ' ' + y.toFixed(1) + ' ' + z.toFixed(1) +
    ' {LifeTime:' + (14 + Math.floor(Math.random() * 10)) + ',FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:1,explosions:[{shape:"' +
    (forme || (Math.random() < 0.5 ? 'large_ball' : 'star')) + '",has_twinkle:1b,has_trail:1b,colors:[I;' + couleur + '],fade_colors:[I;16777215]}]}}}}')
}
// tronçons des points de rassemblement gardés chargés pendant la nuit (le décor ne se dédouble pas au rechargement)
function chmsCharges(s, op) {
  Object.keys(CHMS.camps).forEach(c => {
    var F = CHMS.camps[c].pos
    s.runCommandSilent('execute in minecraft:overworld run forceload ' + op + ' ' + Math.floor(F[0] - 6) + ' ' + Math.floor(F[2] - 6) + ' ' + Math.floor(F[0] + 6) + ' ' + Math.floor(F[2] + 6))
  })
}

// ---------- cartes : rejoindre son camp, choisir un camp d'un soir ----------
function chmsCarte(ctx, p) {
  var c = chmCampDe(p), dans = chmsSurface(p) && chmDans(p.x, p.z, CHM.zone), n = chmsEffectifs(ctx.server)
  if (!c) {
    // hors du terrain, la carte ne va qu'aux joueurs qui ont passé le contrôle de Rayek (le reste de l'île leur est fermé avant)
    if (!dans && !p.tags.contains('q_ch1_checkpoint')) return
    chmsHud(p, { q: 'choix', titre: 'Choisis ton camp', duree: 40,
      sous: 'Pour cette nuit seulement. ' + (dans ? 'Le camp qui tient Hajar à l\'aube l\'emporte.' : 'Tu es amené au camp, puis ramené ici à la fin.'),
      o: Object.keys(CHM.camps).map(k => ({ nom: chmsLe(k), texte: CHMS.cartes[k], prix: chmsCombien(n[k]), cmd: 'nuitchm camp ' + k, c: CHMS.hex[k] })) })
  } else if (!dans) {
    chmsHud(p, { q: 'choix', titre: 'La nuit du CHM', duree: 25,
      sous: 'Tu combats pour ' + CHM.camps[c].le + '. Sur place dans ton camp : ' + chmsCombien(n[c]) + '.',
      o: [{ nom: 'Rejoindre mon camp', texte: 'Tu es amené au point de rassemblement. À la fin de la nuit, tu es ramené ici.', cmd: 'nuitchm venir', c: CHMS.hex[c] },
        { nom: 'Plus tard', texte: 'Fermer. La carte revient au début de chaque phase.', cmd: '', c: 'gris' }] })
  }
}
// au début de la nuit puis de chaque phase : la carte à ceux qui ne sont pas sur le terrain (ni en combat, ni au volant)
function chmsInviter(ctx) {
  ctx.server.players.forEach(p => { if (chmsLibre(p) && !chmDans(p.x, p.z, CHM.zone)) chmsCarte(ctx, p) })
}
function chmsVenir(p) {
  var s = p.server, e = chmsNuit(s), c = chmCampDe(p)
  if (!e || e.data.aube != null) return chmsDire(p, 'La nuit du CHM ne se joue pas en ce moment.')
  if (!c) { chmsCarte(atheriaLiveCtx(s, e), p); return 1 }
  if (chmsSurface(p) && chmDans(p.x, p.z, CHM.zone)) return chmsDire(p, 'Tu es déjà sur le terrain. Ton camp est marqué sur ta boussole.')
  if (!chmsLibre(p)) return chmsDire(p, 'Pas maintenant : termine ton combat ou descends de ton véhicule, puis réessaie.', 'rouge')
  var r = CHM.camps[c].retour
  // le point de départ est gardé sur le joueur : il y est ramené à la fin, même s'il se déconnecte entre-temps
  if (!String(p.persistentData.getString('chm_retour'))) p.persistentData.putString('chm_retour', p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ' ' + p.z.toFixed(2))
  if (typeof atheriaCineProteger === 'function') atheriaCineProteger(p, 6)
  s.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + (r[0] + 0.5) + ' ' + chmRetourY(s.overworld(), r) + ' ' + (r[1] + 0.5) + ' facing ' + CHMS.heliport[0] + ' 90 ' + CHMS.heliport[2])
  return chmsDire(p, 'Tu as rejoint ' + CHM.camps[c].le + '. À la fin de la nuit, tu es ramené à ton point de départ.', 'vert')
}
function chmsChoisir(p, c) {
  var e = chmsNuit(p.server)
  if (!e || e.data.aube != null) return chmsDire(p, 'La nuit du CHM ne se joue pas en ce moment.')
  if (chmCampDe(p)) return chmsDire(p, 'Tu as déjà un camp : ' + CHM.camps[chmCampDe(p)].le + '.')
  p.addTag('chm_nuit_' + c)
  chmsDire(p, 'Cette nuit, tu combats pour ' + CHM.camps[c].le + '.', 'vert')
  if (!chmsSurface(p) || !chmDans(p.x, p.z, CHM.zone)) chmsVenir(p)
  return 1
}
// retour au point de départ d'un joueur venu par la carte
function chmsRamener(server, p) {
  var r = String(p.persistentData.getString('chm_retour'))
  if (!r) return false
  p.persistentData.remove('chm_retour')
  if (!/^-?[0-9.]+ -?[0-9.]+ -?[0-9.]+$/.test(r) || !chmsSurface(p) || !chmDans(p.x, p.z, CHM.zone)) return false
  if (p.isPassenger() && typeof rmtsFaireDescendre === 'function') rmtsFaireDescendre(p)
  server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + r)
  return true
}
function chmsRentrer(p) {
  if (!String(p.persistentData.getString('chm_retour'))) return chmsDire(p, 'Tu es venu par tes propres moyens : il n\'y a pas de retour à faire.')
  if (!chmsLibre(p)) return chmsDire(p, 'Pas maintenant : termine ton combat, puis réessaie.', 'rouge')
  chmsRamener(p.server, p)
  chmsOublier(p)   // parti de lui-même : son camp d'un soir est rendu, la carte ne le relance plus
  return chmsDire(p, 'Tu es revenu à ton point de départ.', 'vert')
}
function chmsDUnSoir(p) { for (var c in CHM.camps) if (p.tags.contains('chm_nuit_' + c)) return true; return false }
function chmsOublier(p) { Object.keys(CHM.camps).forEach(c => { if (p.tags.contains('chm_nuit_' + c)) p.removeTag('chm_nuit_' + c) }) }

// ---------- films ----------
// la caméra voit le point visé depuis chaque point du trajet (comme le mod Récit le vérifie : un bloc entre les deux la ramène)
function chmsVoit(level, pts, regard) {
  if (lcPlein(level, regard[0], regard[1], regard[2])) return false
  for (var j = 0; j < pts.length; j++) {
    var a = pts[j], dx = regard[0] - a[0], dy = regard[1] - a[1], dz = regard[2] - a[2]
    var n = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy + dz * dz) / 0.25))
    for (var i = 0; i <= n; i++) if (lcPlein(level, a[0] + dx * i / n, a[1] + dy * i / n, a[2] + dz * i / n)) return false
  }
  return true
}
// première variante d'un plan tournée assez près du joueur, dont le trajet et la vue sont libres en ce moment
function chmsPlan(p, variantes) {
  var level = p.level, r2 = CHMS.portee * CHMS.portee
  for (var i = 0; i < variantes.length; i++) {
    var v = variantes[i], pres = true
    v[0].forEach(q => { if ((q[0] - p.x) * (q[0] - p.x) + (q[2] - p.z) * (q[2] - p.z) > r2) pres = false })
    if (pres && lcChemin(level, v[0]) && chmsVoit(level, v[0], v[1])) return v
  }
  return null
}
// un temps du film : son plan s'il y en a un à portée, sinon le plan d'avant dure plus longtemps, sinon le joueur lui-même
function chmsTemps(f, p, duree, plan) {
  var t = f.t
  if (plan) f.plan(duree, plan[0], plan[1])
  else if (f.plans.length) { f.plans[f.plans.length - 1].duree += duree; f.t += duree }
  else {
    var rg = lcRegard(p), o = lcPlanRetour(p.level, [p.x, p.y, p.z], rg[0], rg[1])[0]
    var pt = { pos: [lcR(o.pos[0]), lcR(o.pos[1]), lcR(o.pos[2])], lacet: o.lacet, tangage: o.tangage }
    f.plans.push({ duree: duree, doux: true, points: [pt, pt] })
    f.t += duree
  }
  return t
}
function chmsLancer(p, f) {
  f.retour(p)
  return siegeCineLancer(p, f.scenario(true), f.t) ? f.t : 0
}
// l'ouverture : le CHM vu du camp du joueur, son camp et son chef, le titre
function chmsFilmOuverture(ctx, p) {
  var c = chmCampDe(p), f = siegeCineFilm(), t
  if (!c) return 0
  var tours = CHMS.plans.tour[c].slice()
  Object.keys(CHMS.plans.tour).forEach(k => { if (k != c) CHMS.plans.tour[k].forEach(v => tours.push(v)) })
  var tour = chmsPlan(p, tours)
  t = chmsTemps(f, p, 6, tour)
  f.ev.push({ t: t, fondu: 'ouverture', duree: 1 })
  f.ev.push({ t: t + 0.3, son: 'minecraft:event.raid.horn', volume: 0.8, hauteur: 0.55 })
  f.ev.push({ t: t + 0.8, texte: 'Mamoudzou, la ville morte. Cette nuit, Hajar est revenue au CHM.', duree: 4.6 })
  t = chmsTemps(f, p, 8, chmsPlan(p, CHMS.plans.camp[c]))
  f.ev.push({ t: t + 0.2, son: 'minecraft:item.goat_horn.sound.0', volume: 0.5, hauteur: 1 })
  f.ev.push({ t: t + 0.3, carte: { titre: 'Ton camp : ' + CHM.camps[c].le, lignes: [CHMS.buts[c], 'Si tu tombes, tu reviens ici ' + CHM.retourSec + ' s plus tard, avec ton sac.'], icone: 'minecraft:' + CHMS.drapeau[c] }, duree: 7.4 })
  t = chmsTemps(f, p, 5, chmsPlan(p, tours.filter(v => v != tour)) || tour)
  f.ev.push({ t: t + 0.2, son: 'minecraft:entity.ravager.roar', volume: 0.6, hauteur: 0.5 })
  f.ev.push({ t: t + 0.5, titre: 'LA NUIT DU CHM', sur_titre: 'Final', sous_titre: 'Le camp qui tient Hajar à l\'aube l\'emporte', style: 'choc', duree: 4.2 })
  f.ev.push({ t: t + 0.65, son: 'minecraft:entity.lightning_bolt.impact', volume: 0.7, hauteur: 0.5 })
  return chmsLancer(p, f)
}
// la brèche : le mur saute à l'image (36 ticks après le début), puis le Patient zéro dans le grand hall
function chmsFilmBreche(ctx, p) {
  var f = siegeCineFilm(), t
  t = chmsTemps(f, p, 5.5, chmsPlan(p, CHMS.plans.breche))
  f.ev.push({ t: t, fondu: 'ouverture', duree: 0.6 })
  f.ev.push({ t: t + 2.3, texte: 'Le mur des urgences a cédé. Les Coupeurs de Vinicius entrent piller l\'hôpital.', duree: 3.4 })
  t = chmsTemps(f, p, 4.6, chmsPlan(p, CHMS.plans.hall))
  f.ev.push({ t: t + 0.3, son: 'minecraft:entity.warden.emerge', volume: 0.8, hauteur: 0.7 })
  f.ev.push({ t: t + 0.7, titre: 'LE PATIENT ZÉRO', sur_titre: 'Grand hall', sous_titre: 'Il s\'est levé', style: 'choc', duree: 3.6 })
  t = chmsTemps(f, p, 6, null)
  f.ev.push({ t: t + 0.2, carte: { titre: 'La brèche', lignes: ['Les couloirs sont ouverts à tous les camps.', 'Vinicius et le Patient zéro rapportent gros au camp qui les abat.',
    'Hajar arrive dans ' + (CHM.phases[2] - CHM.phases[1]) + ' min.'], icone: 'minecraft:iron_bars' }, duree: 5.6 })
  return chmsLancer(p, f)
}
// la salle de Hajar : sa réplique (récit), Pax qui débarque, la règle
function chmsFilmHajar(ctx, p) {
  var f = siegeCineFilm(), t, mer = chmCampDe(p) == 'mer', avant = CHM.phases[3] - CHM.pirogueMin
  t = chmsTemps(f, p, 9, chmsPlan(p, CHMS.plans.salle))
  f.ev.push({ t: t, fondu: 'ouverture', duree: 0.8 })
  f.ev.push({ t: t + 0.4, son: 'minecraft:block.amethyst_block.resonate', volume: 1, hauteur: 0.6 })
  f.ev.push({ t: t + 0.6, texte: 'Hajar : « Vous avez tous une raison. Une bonne raison, même. »', duree: 3.7 })
  f.ev.push({ t: t + 4.4, texte: 'Hajar : « Mais quand vous dites “il faut”, je sais que vous avez arrêté de me demander ce que je veux. »', duree: 4.5 })
  // cassettes rendues à la PAF au chapitre 5 : le plan sur Pax dure 4 s de plus, la phrase passe une fois le titre parti
  var renfort = chmPaxRenfort(ctx.d)
  t = chmsTemps(f, p, renfort ? 9 : 5, chmsPlan(p, CHMS.plans.pax))
  f.ev.push({ t: t + 0.3, son: 'minecraft:item.goat_horn.sound.2', volume: 0.7, hauteur: 0.8 })
  f.ev.push({ t: t + 0.6, titre: 'PAX DÉBARQUE', sur_titre: 'Front de mer', sous_titre: chmPremier(ctx, 'chm_kayssi') ? 'Kayssi vient l\'arrêter' : 'La PAF marche sur la salle', style: 'choc', duree: 3.8 })
  if (renfort) f.ev.push({ t: t + 4.7, texte: renfort, duree: 4 })
  t = chmsTemps(f, p, 7, null)
  f.ev.push({ t: t + 0.2, carte: { titre: 'La salle de Hajar', lignes: ['Grande salle d\'opération, au 2e étage.', 'Reste ' + CHM.tenirSec + ' s près d\'elle, sans adversaire à moins de ' + CHM.rayonHajar + ' blocs : ton camp la tient.',
    mer ? 'La pirogue accoste ' + avant + ' min avant l\'aube : amenez-lui Hajar.' : 'Le camp qui la tient à l\'aube l\'emporte.'], icone: 'minecraft:lead' }, duree: 6.6 })
  return chmsLancer(p, f)
}
function chmsFilmPirogue(ctx, p) {
  var f = siegeCineFilm(), t
  t = chmsTemps(f, p, 5.5, chmsPlan(p, CHMS.plans.pirogue))
  f.ev.push({ t: t, fondu: 'ouverture', duree: 0.6 })
  f.ev.push({ t: t + 0.3, son: 'minecraft:entity.boat.paddle_water', volume: 1, hauteur: 0.8 })
  f.ev.push({ t: t + 0.7, texte: 'La pirogue a accosté, à l\'est du CHM. Prenez Hajar et amenez-la jusqu\'ici avant l\'aube.', duree: 4.4 })
  return chmsLancer(p, f)
}
// phrases d'un épilogue regroupées en sous-titres de « max » lettres au plus
function chmsPhrases(lignes, max) {
  var ph = lignes.join(' ').match(/[^.!?]+[.!?]+/g) || [lignes.join(' ')], r = [], courant = ''
  ph.forEach(x => {
    x = x.trim()
    if (courant && (courant + ' ' + x).length > max) { r.push(courant); courant = x }
    else courant = courant ? courant + ' ' + x : x
  })
  if (courant) r.push(courant)
  return r
}
// les honneurs de la nuit (titres du récit, meilleur combattant)
function chmsHonneurs(ctx) {
  var d = ctx.d, sp = chmsSp(d), l = [], flop = null, mx = 0, sc = ctx.etat.scores || {}
  if (sp.titres.pax) l.push('Aura infinie : ' + sp.titres.pax + ' a abattu Pax.')
  if (sp.titres.vinicius) l.push('Rodri : ' + sp.titres.vinicius + ' a abattu Vinicius.')
  Object.keys(d.morts || {}).forEach(k => { if (d.morts[k] > mx) { mx = d.morts[k]; flop = k } })
  if (flop) l.push('FlopMan : ' + flop + ', ' + mx + (mx > 1 ? ' morts.' : ' mort.'))
  var top = Object.keys(sc).filter(k => sc[k] > 0).sort((a, b) => sc[b] - sc[a])
  return { lignes: l, top: top }
}
// l'aube : le jour se lève depuis le toit, le camp gagnant et son épilogue, les honneurs
function chmsFilmAube(ctx, p, honneurs) {
  var d = ctx.d, g = d.gagnant, f = siegeCineFilm(), t, F = typeof FINAL === 'object' ? FINAL.camps[g] : null
  t = chmsTemps(f, p, 7, chmsPlan(p, CHMS.plans.aubeEst))
  f.ev.push({ t: t, fondu: 'ouverture', duree: 1.2 })
  f.ev.push({ t: t + 0.4, son: 'minecraft:block.amethyst_block.resonate', volume: 1, hauteur: 0.8 })
  f.ev.push({ t: t + 0.9, texte: 'L\'aube se lève sur Mamoudzou. Les infectés se retirent, les armes se taisent.', duree: 5.2 })
  var ph = F ? chmsPhrases(F.lignes, 115) : [], durees = ph.map(x => Math.max(3.6, x.length / 20 + 1.9)), total = 4.8
  durees.forEach(x => total += x + 0.2)
  t = chmsTemps(f, p, total, chmsPlan(p, g == 'mer' ? CHMS.plans.pirogue.concat(CHMS.plans.heliport) : CHMS.plans.heliport))
  f.ev.push({ t: t + 0.4, titre: (chmsLe(g) + ' l\'emporte').toUpperCase(), sur_titre: 'L\'aube', sous_titre: F ? F.gagnant : '', style: 'choc', duree: 4 })
  f.ev.push({ t: t + 0.55, son: 'minecraft:ui.toast.challenge_complete', volume: 0.9, hauteur: 0.8 })
  var quand = t + 4.8
  ph.forEach((x, i) => { f.ev.push({ t: lcR(quand), texte: x, duree: lcR(durees[i]) }); quand += durees[i] + 0.2 })
  // les meilleurs combattants : une mise en scène par place (Mika 25/12 : pas trois fois la même animation).
  // 3e : carte de cuivre ; 2e : carte de fer ; 1er : son nom en grand titre. Les fusées et la signature sonore de
  // chaque place partent au même instant du film (chmsHonneursFeux)
  var top = honneurs.top, sc = ctx.etat.scores || {}, n3 = top.length >= 3, n2 = top.length >= 2
  var dH = (n3 ? 3.4 : 0) + (n2 ? 3.4 : 0) + (top.length ? 5.2 : 0) + (honneurs.lignes.length ? 6 : 0)
  if (dH) {
    t = chmsTemps(f, p, dH + 0.6, chmsPlan(p, CHMS.plans.tourSud))
    var q = t + 0.3
    CHMS.honneursT = { t3: n3 ? q : null, t2: n2 ? q + (n3 ? 3.4 : 0) : null, t1: top.length ? q + (n3 ? 3.4 : 0) + (n2 ? 3.4 : 0) : null }
    if (n3) {
      f.ev.push({ t: lcR(q), carte: { titre: '3e place : ' + top[2], lignes: [sc[top[2]] + ' points'], icone: 'minecraft:copper_ingot' }, duree: 3 })
      q += 3.4
    }
    if (n2) {
      f.ev.push({ t: lcR(q), carte: { titre: '2e place : ' + top[1], lignes: [sc[top[1]] + ' points'], icone: 'minecraft:iron_ingot' }, duree: 3 })
      q += 3.4
    }
    if (top.length) {
      f.ev.push({ t: lcR(q), titre: top[0], sur_titre: 'Meilleur combattant de la nuit', sous_titre: sc[top[0]] + ' points', duree: 4.6 })
      q += 5.2
    }
    if (honneurs.lignes.length) f.ev.push({ t: lcR(q), carte: { titre: 'Les honneurs de la nuit', lignes: honneurs.lignes, icone: 'minecraft:totem_of_undying' }, duree: 5.6 })
  }
  return chmsLancer(p, f)
}

// ---------- interfaces (HUD 1.1.32) ----------
// l'objectif du moment, en une phrase, pour ce joueur
function chmsObjectif(ctx, p, c, sec) {
  var d = ctx.d, r = d.retours ? d.retours['' + p.username] : null
  if (r != null && r > 0 && p.isSpectator()) return 'Tu reviens au camp dans ' + Math.max(0, r - sec) + ' s, avec ton sac.'
  if (!c) return 'Tu n\'as pas de camp : la carte de choix arrive.'
  if (d.phase == 1) return 'Tiens jusqu\'à la brèche. Chaque infecté compte.'
  if (d.phase == 2) return 'Vinicius pille, le Patient zéro est dans le hall.'
  if (d.prise && d.prise.camp == c) return 'Reste près de Hajar : encore ' + Math.max(0, CHM.tenirSec - d.prise.s) + ' s.'
  if (d.prise) return chmsLe(d.prise.camp) + ' prend Hajar : approche-toi pour l\'arrêter.'
  if (d.tient == c) {
    if (c != 'mer') return 'Ton camp tient Hajar : garde-la jusqu\'à l\'aube.'
    return d.pirogue ? 'Amène Hajar à la pirogue, à l\'est : elle te suit.' : 'Garde Hajar : la pirogue accoste dans ' + Math.max(1, Math.ceil((CHM.pirogueMin * 60 - sec) / 60)) + ' min.'
  }
  if (d.tient) return 'Reprends Hajar ' + chmsAvec('à', d.tient) + ' : ' + CHM.tenirSec + ' s près d\'elle.'
  return 'Hajar est au 2e étage : reste ' + CHM.tenirSec + ' s près d\'elle.'
}
function chmsClassement(d) {
  var l = Object.keys(CHM.camps).map(c => ({ c: c, pts: (d.pts || {})[c] || 0, tenue: (d.tenue || {})[c] || 0 }))
  if (d.phase >= 3) l.sort((a, b) => (b.c == d.tient ? 1 : 0) - (a.c == d.tient ? 1 : 0) || b.tenue - a.tenue || b.pts - a.pts)
  else l.sort((a, b) => b.pts - a.pts)
  return l
}
function chmsInterfaces(ctx, sec) {
  var d = ctx.d, s = ctx.server
  if (d.phase < 1 || d.phase > 3) return
  var fin = CHM.phases[3] * 60, t0 = CHM.phases[d.phase - 1] * 60, t1 = CHM.phases[d.phase] * 60
  var jeu = ['Le siège', 'La brèche', 'La salle de Hajar'][d.phase - 1], reste = Math.max(0, t1 - sec), total = t1 - t0
  if (d.prolonge && sec >= fin) { jeu = 'Prolongation'; reste = Math.max(0, fin + CHM.prolongeSec - sec); total = CHM.prolongeSec }
  // lignes de droite : ce qui se passe en ce moment
  var devant = '', derriere = '', derriereMer = ''
  if (d.phase == 1) devant = 'Infectés : ' + chmEntites(ctx, 'chm_mob').length
  if (d.phase == 2) {
    var v = chmPremier(ctx, 'chm_vinicius'), pz = chmPremier(ctx, 'chm_patient'), sp = chmsSp(d)
    devant = v ? 'Vinicius : ' + Math.ceil(v.getHealth()) + ' PV' : sp.titres.vinicius ? 'Vinicius est tombé' : ''
    derriere = pz ? 'Patient zéro : ' + Math.ceil(pz.getHealth()) + ' PV' : sp.titres.patient ? 'Patient zéro abattu' : ''
  }
  if (d.phase == 3) {
    devant = d.prise ? 'Hajar : ' + CHM.camps[d.prise.camp].court + ' ' + Math.round(100 * d.prise.s / CHM.tenirSec) + ' %' : d.tient ? 'Hajar : ' + CHM.camps[d.tient].le : 'Hajar : personne'
    var pax = chmPremier(ctx, 'chm_pax')
    derriereMer = d.pirogue ? 'Pirogue à quai' : 'Pirogue dans ' + Math.max(1, Math.ceil((CHM.pirogueMin * 60 - sec) / 60)) + ' min'
    derriere = pax ? 'Pax : ' + Math.ceil(pax.getHealth()) + ' PV' : derriereMer
  }
  var reperes = [{ f: 0, nom: 'Siège' }, { f: CHM.phases[1] / CHM.phases[3], nom: 'Brèche' }, { f: CHM.phases[2] / CHM.phases[3], nom: 'Hajar' }, { f: 1, nom: 'Aube' }]
  var points = [{ f: CHM.pirogueMin / CHM.phases[3], c: CHMS.hex.mer }, { f: Math.min(1, sec / fin), c: 'or', moi: true }]
  var camps = chmsClassement(d), effectifs = chmsEffectifs(s)
  var sc = ctx.etat.scores || {}, rangs = Object.keys(sc).filter(k => sc[k] > 0).sort((a, b) => sc[b] - sc[a])
  chmsSurPlace(s).forEach(p => {
    var c = chmCampDe(p), n = '' + p.username, r = rangs.indexOf(n)
    chmsHud(p, { q: 'barre', jeu: jeu, reste: reste, total: total, rang: r >= 0 ? (r + 1) + '/' + rangs.length : '', devant: devant,
      derriere: d.phase == 1 ? (c ? 'Ton camp : ' + chmsCombien(effectifs[c]) : '') : c == 'mer' && d.phase == 3 ? derriereMer : derriere,
      obj: chmsObjectif(ctx, p, c, sec), reperes: reperes, points: points })
    chmsHud(p, { q: 'classement', titre: d.phase >= 3 ? 'Hajar · ' + chmsPouls(d, sec) + ' bpm' : 'Camps', mode: 'complet',
      l: camps.map((x, i) => ({ r: '' + (i + 1), c: CHMS.hex[x.c], n: CHM.camps[x.c].court, moi: x.c == c,
        d: d.phase >= 3 ? (x.c == d.tient ? 'tient · ' : '') + chmsMmss(x.tenue) : x.pts + ' pts' })) })
  })
}
function chmsFrag(ctx, a, v, ca, cv, arme) {
  chmsSurPlace(ctx.server).forEach(p => chmsHud(p, { q: 'frag', a: a, v: v, ca: ca || '', cv: cv || '', arme: arme || '' }))
}
function chmsMedaille(p, nom, pts) { chmsHud(p, { q: 'medaille', nom: nom, pts: pts || '' }) }

// ---------- meneurs de horde ----------
function chmsMeneurSec() { return Math.max(90, Math.round(240 * CHM.phases[2] / 70)) }
function chmsMeneur(ctx, sec) {
  var level = ctx.server.overworld(), sp = chmsSp(ctx.d)
  if (chmEntites(ctx, 'chms_meneur').length) return false
  for (var essai = 0; essai < 16; essai++) {
    var a = Math.random() * Math.PI * 2, r = 42 + Math.random() * 14
    var x = Math.floor(CHM.centre[0] + Math.cos(a) * r), z = Math.floor(CHM.centre[1] + Math.sin(a) * r)
    if (typeof atheriaSolFranc !== 'function' || !level.isLoaded(CHMS_BP.containing(x, 64, z))) continue
    var y = atheriaSolFranc(level, x, z)
    if (y < 50 || y > 70) continue
    var m = level.createEntity(CHMS.meneurs[Math.floor(Math.random() * CHMS.meneurs.length)])
    if (!m) return false
    m.setPos(x + 0.5, y, z + 0.5)
    m.addTag('atheria_live'); m.addTag(ctx.marque); m.addTag('chm_mob'); m.addTag('chms_meneur')
    m.setPersistenceRequired()
    m.spawn()
    chmEntitesPerime()
    try { m.setGlowing(true); m.setCustomName(Text.red('Meneur de la horde')); m.setCustomNameVisible(true) } catch (e) { console.warn('[Atheria CHM] meneur, nom : ' + e) }
    try { m.setMaxHealth(m.getMaxHealth() * 3); m.setHealth(m.getMaxHealth()) } catch (e) { console.warn('[Atheria CHM] meneur, vie : ' + e) }
    ctx.server.runCommandSilent('attribute ' + m.getStringUuid() + ' minecraft:generic.scale base set 1.5')
    sp.meneur = { x: x, z: z, fin: sec + 180 }
    var ou = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a)) ? (Math.cos(a) > 0 ? 'l\'est' : 'l\'ouest') : (Math.sin(a) > 0 ? 'le sud' : 'le nord')
    chmsSurPlace(ctx.server).forEach(p => {
      ctx.action(p, 'minecraft:wither_skeleton_skull', 'Un meneur de la horde arrive par ' + ou + ' : 10 points pour le camp qui l\'abat.', 'rouge')
      chmsSon(ctx.server, p, 'minecraft:entity.ravager.roar', 0.5, 0.6)
    })
    return true
  }
  return false
}

// ---------- appels de atheria_live_chm.js ----------
function chmsDebut(ctx) {
  chmsSp(ctx.d)
  CHMS.mem = { cartes: {}, essais: {} }
  chmsCharges(ctx.server, 'add')
  // camp d'un soir ou point de départ restés d'une nuit interrompue
  ctx.server.players.forEach(p => { chmsOublier(p); p.persistentData.remove('chm_retour') })
}

function chmsPhase(ctx, n) {
  var d = ctx.d, duree = 0
  if (n == 2) chmJoueurs(ctx).forEach(p => { if (p.isAlive()) chmsFilmBreche(ctx, p) })
  if (n == 3) chmJoueurs(ctx).forEach(p => { if (p.isAlive()) chmsFilmHajar(ctx, p) })
  if (n == 4) {
    var honneurs = chmsHonneurs(ctx)
    CHMS.honneursT = null
    chmsDecor(ctx)
    chmsHeli(ctx, d.gagnant)
    chmsHajarCouleur(ctx, d.gagnant)
    chmsSurPlace(ctx.server).forEach(p => {
      chmsHud(p, { q: 'fin' })
      if (!p.isAlive() || atheriaLiveFaux(p)) return
      var t = chmsFilmAube(ctx, p, honneurs)
      if (t > duree) duree = t
    })
    chmsHonneursFeux(ctx)
    duree = Math.ceil(Math.max(duree, 14)) + 1
  }
  return duree
}

function chmsSeconde(ctx, sec, joueurs) {
  var d = ctx.d, s = ctx.server, sp = chmsSp(d), mem = chmsMem()
  CHMS.vif = { phase: d.phase, pirogue: d.pirogue || null, aube: d.aube != null, meneur: sp.meneur || null }
  if (sec < 12 || sec % 5 == 0) chmsDecor(ctx)
  // l'aube : feux d'artifice au-dessus de l'héliport (et de la pirogue si la Mer l'emporte), à la couleur du camp gagnant
  if (d.aube != null) {
    var k = sec - d.aube, H = CHMS.heliport, g = d.gagnant
    var T = CHMS.honneursT, avant = !T || k < Math.floor(T.t3 != null ? T.t3 : T.t2 != null ? T.t2 : T.t1 != null ? T.t1 : 999) - 1
    if (g && k >= 8 && k % 2 == 0 && avant) {
      chmsFusee(s, H[0] + (Math.random() - 0.5) * 14, H[1] + 2, H[2] + (Math.random() - 0.5) * 10, chmsEntier(g))
      if (g == 'mer' && d.pirogue) chmsFusee(s, d.pirogue[0] + 0.5 + (Math.random() - 0.5) * 6, d.pirogue[1] + 2, d.pirogue[2] + 0.5 + (Math.random() - 0.5) * 6, chmsEntier(g))
    }
    return
  }
  // le film d'ouverture, une fois par joueur, à son arrivée sur le terrain pendant le siège
  if (d.phase == 1 && sec >= 4) joueurs.forEach(p => {
    var n = '' + p.username
    if (sp.vu[n] || !chmCampDe(p) || !p.isAlive()) return
    mem.essais[n] = (mem.essais[n] || 0) + 1
    if (chmsFilmOuverture(ctx, p) || mem.essais[n] >= 15) sp.vu[n] = 1
  })
  // la carte : à ceux qui ne sont pas sur le terrain, au début de la nuit puis de chaque phase
  var debut = CHM.phases[Math.max(0, d.phase - 1)] * 60
  if (d.phase >= 1 && d.phase <= 3 && sp.inv != d.phase && sec >= debut + (d.phase == 1 ? 3 : 6)) { sp.inv = d.phase; chmsInviter(ctx) }
  // sur le terrain sans camp, ou camp d'un soir choisi sans être encore venu : la carte, toutes les 60 s au plus
  if (sec % 5 == 2) s.players.forEach(p => {
    var n = '' + p.username, dans = chmsSurface(p) && chmDans(p.x, p.z, CHM.zone)
    if ((dans ? chmCampDe(p) : !chmsDUnSoir(p)) || !chmsLibre(p) || (mem.cartes[n] && Date.now() - mem.cartes[n] < 60000)) return
    mem.cartes[n] = Date.now()
    chmsCarte(ctx, p)
  })
  // qui a combattu pour quel camp (la bannière du camp gagnant va aussi à ceux qui se sont déconnectés avant l'aube)
  if (sec % 10 == 0) joueurs.forEach(p => { var c = chmCampDe(p); if (c) sp.camp['' + p.username] = c })
  // un meneur de horde de temps en temps, pendant le siège et la brèche
  if (d.phase >= 1 && d.phase <= 2 && joueurs.length && sec >= (sp.meneurT || chmsMeneurSec())) { sp.meneurT = sec + chmsMeneurSec(); chmsMeneur(ctx, sec) }
  if (sp.meneur && (sec > sp.meneur.fin || d.phase > 2)) sp.meneur = null
  // les dernières secondes d'une phase s'entendent
  var reste = d.phase >= 1 && d.phase <= 3 ? CHM.phases[d.phase] * 60 - sec : -1
  if (reste >= 1 && (d.phase == 3 ? reste <= 10 && reste % 2 == 0 : reste <= 5)) chmsSurPlace(s).forEach(p => chmsSon(s, p, d.phase == 3 ? 'minecraft:block.bell.use' : 'minecraft:block.note_block.hat', 0.7, d.phase == 3 ? 0.6 : 1.2))
  if (d.phase == 3) chmsMoniteurSec(ctx, sec, joueurs)
  chmsInterfaces(ctx, sec)
}

function chmsHajarPrise(ctx, camp, presents) {
  var s = ctx.server, H = CHMS.heliport
  chmsHeli(ctx, camp)
  chmsHajarCouleur(ctx, camp)
  chmsFrag(ctx, CHM.camps[camp].court, 'Hajar', CHMS.hex[camp], '', 'tient')
  for (var i = 0; i < 3; i++) chmsFusee(s, H[0] + (Math.random() - 0.5) * 10, H[1] + 2, H[2] + (Math.random() - 0.5) * 8, chmsEntier(camp))
  ;(presents || []).forEach(p => { ctx.score(p, 10); chmsMedaille(p, 'Hajar prise', '+10') })
  chmsSurPlace(s).forEach(p => chmsSon(s, p, chmCampDe(p) == camp ? 'minecraft:block.beacon.power_select' : 'minecraft:block.bell.use', 0.9, chmCampDe(p) == camp ? 1 : 0.6))
}

function chmsPirogue(ctx, pos) {
  chmsDecor(ctx)
  chmJoueurs(ctx).forEach(p => { if (p.isAlive() && chmCampDe(p) == 'mer') chmsFilmPirogue(ctx, p) })
}

// une mort de la nuit : fil des faits d'armes, médailles, titres (les points sont comptés par atheria_live_chm.js)
function chmsMort(ctx, m, a) {
  var d = ctx.d, sp = chmsSp(d), tueur = a && a.isPlayer() ? a : null, ct = tueur ? chmCampDe(tueur) : null
  if (m.isPlayer()) {
    var cm = chmCampDe(m)
    if (tueur && ct != cm) { chmsFrag(ctx, '' + tueur.username, '' + m.username, CHMS.hex[ct], CHMS.hex[cm], ''); chmsMedaille(tueur, 'Adversaire à terre', '+3') }
    else if (a && !a.isPlayer()) chmsFrag(ctx, a.tags.contains('chm_pax') ? 'Pax' : a.tags.contains('chm_paf') ? 'PAF' : a.tags.contains('chm_vinicius') ? 'Vinicius' : a.tags.contains('chm_coupeur') ? 'Coupeur' : 'Infecté', '' + m.username, 'rouge', CHMS.hex[cm], '')
    return
  }
  if (!tueur) return
  var n = '' + tueur.username, moi = CHMS.hex[ct] || ''
  if (m.tags.contains('chm_pax')) { sp.titres.pax = n; chmsFrag(ctx, n, 'Pax', moi, 'rouge', ''); chmsMedaille(tueur, 'Pax abattu', '+20') }
  else if (m.tags.contains('chm_vinicius')) { sp.titres.vinicius = n; chmsFrag(ctx, n, 'Vinicius', moi, 'rouge', ''); chmsMedaille(tueur, 'Vinicius abattu', '+10') }
  else if (m.tags.contains('chm_patient')) { sp.titres.patient = n; chmsFrag(ctx, n, 'Patient zéro', moi, 'rouge', ''); chmsMedaille(tueur, 'Patient zéro abattu', '+15') }
  else if (m.tags.contains('chms_meneur')) {
    // 10 points en tout : 1 déjà compté comme infecté
    ctx.score(tueur, 9); chmPoints(d, ct, 9); sp.meneur = null
    chmsFrag(ctx, n, 'Meneur', moi, 'rouge', ''); chmsMedaille(tueur, 'Meneur abattu', '+10')
  } else if (m.tags.contains('chm_coupeur') || m.tags.contains('chm_paf')) chmsFrag(ctx, n, m.tags.contains('chm_paf') ? 'PAF' : 'Coupeur', moi, 'gris', '')
  else {
    sp.inf[n] = (sp.inf[n] || 0) + 1
    if (CHMS.paliers.indexOf(sp.inf[n]) >= 0) chmsMedaille(tueur, sp.inf[n] + ' infectés abattus', '')
  }
}

// la bannière du camp : celle qui flotte au point de rassemblement, remise au camp gagnant (récit : « bannière unique
// pour la base commune »)
function chmsBanniere(c) {
  var nom = JSON.stringify({ text: 'Bannière ' + chmsAvec('de', c), italic: false, color: CHMS.hex[c] }).replace(/'/g, '\\\'')
  return 'minecraft:' + CHMS.drapeau[c] + '[minecraft:custom_name=\'' + nom + '\',minecraft:lore=[\'{"text":"La nuit du CHM","italic":false,"color":"gray"}\',' +
    '\'{"text":"Camp vainqueur du final","italic":false,"color":"gray"}\'],minecraft:enchantment_glint_override=true,minecraft:banner_patterns=' + CHMS.motifs[c] + ']'
}

function chmsFin(ctx) {
  var d = ctx.d, s = ctx.server, g = d.gagnant, sp = chmsSp(d), complet = d.aube != null && g && CHM.camps[g]
  var surPlace = chmsSurPlace(s)
  surPlace.forEach(p => chmsHud(p, { q: 'fin' }))
  if (complet) {
    // écran de l'aube : les 4 camps, le gagnant en tête
    var camps = Object.keys(CHM.camps).map(c => ({ c: c, pts: (d.pts || {})[c] || 0, tenue: (d.tenue || {})[c] || 0 }))
    camps.sort((a, b) => (b.c == g ? 1 : 0) - (a.c == g ? 1 : 0) || b.tenue - a.tenue || b.pts - a.pts)
    var top = chmsHonneurs(ctx).top.slice(0, 3), sc = ctx.etat.scores || {}
    surPlace.forEach(p => {
      var c = chmCampDe(p)
      chmsHud(p, { q: 'resultats', titre: chmsLe(g) + ' l\'emporte', sous: typeof FINAL === 'object' ? FINAL.camps[g].gagnant : '', colonnes: ['', 'Camp', 'Hajar tenue', 'Points'], duree: 25,
        l: camps.map((x, i) => ({ r: '' + (i + 1), c: CHMS.hex[x.c], n: chmsLe(x.c), v: chmsMmss(x.tenue), e: x.pts + ' pts', moi: x.c == c })),
        recompense: top.length ? 'Meilleurs combattants : ' + top.map(k => k + ' ' + sc[k] + ' pts').join(', ') : '' })
    })
    // la bannière du camp gagnant, à tous ceux qui ont combattu pour lui (au moins 5 min sur le terrain, ou présents à l'aube)
    var m = atheriaLiveMemoire(s), ici = {}, n = 0
    surPlace.forEach(p => { if (chmCampDe(p) == g) ici['' + p.username] = 1 })
    Object.keys(sp.camp).forEach(k => { if (sp.camp[k] == g && (ctx.etat.presence[k] || 0) >= 300) ici[k] = 1 })
    Object.keys(ici).forEach(k => { atheriaLiveDonner(s, m, k, 0, [[chmsBanniere(g), 1]], [], 'La nuit du CHM : la bannière ' + chmsAvec('de', g) + ', camp vainqueur'); n++ })
    if (n) atheriaLiveMemoireEcrire(s, m)
    console.info('[Atheria CHM] aube : ' + g + ', bannière remise à ' + n + ' joueur(s)')
  }
  // chacun retrouve sa place : debout, ramené à son point de départ s'il est venu par la carte, camp d'un soir oublié
  s.players.forEach(p => {
    if (p.isSpectator() && p.tags.contains('chm_spectateur')) chmAuCamp(ctx, p)
    if (p.tags.contains('chm_spectateur')) { p.removeTag('chm_spectateur'); p.setGameMode('survival') }
    chmsRamener(s, p)
    chmsOublier(p)
  })
  chmsCharges(s, 'remove')
  CHMS.vif = null; CHMS.mem = null
}

// la phrase du journal (« Pendant ton absence ») : le camp gagnant, pas le premier au score
function chmsResume(ctx, groupes) {
  var d = ctx.d, g = d.gagnant
  if (d.aube == null || !g || !CHM.camps[g] || typeof FINAL !== 'object') return null
  var noms = (groupes || []).map(x => x.join(' et '))
  return CHM.camps[g].le + ' l\'emporte. ' + FINAL.camps[g].gagnant.replace(/\.$/, '') + (noms.length ? '. Meilleurs combattants : ' + noms.join(', ') : '')
}
// le film de l'aube et l'écran des camps ont déjà tout dit : pas de radio du podium par-dessus
if (typeof LIVE === 'object' && LIVE.defs.chm) LIVE.defs.chm.sansRadioFin = true

// ---------- boussole et carte : son camp, Hajar, la pirogue, le meneur (atheria_balises.js) ----------
function atheriaChmBalises(p) {
  var v = CHMS.vif, l = []
  if (!v || !CHM_VIF.actif || v.aube) return l
  var c = chmCampDe(p)
  if (!chmDans(p.x, p.z, CHM.zone)) { if (c) l.push(['attaque', 'La nuit du CHM', Math.floor(CHMS.heliport[0]), Math.floor(CHMS.heliport[2]), chmsEntier(c), 0]); return l }
  if (c) l.push(['repere', 'Camp : ' + CHM.camps[c].le, CHM.camps[c].retour[0], CHM.camps[c].retour[1], chmsEntier(c), 0])
  if (v.phase >= 3) l.push(['repere', 'Hajar', Math.floor(CHM.salle.hajar[0]), Math.floor(CHM.salle.hajar[2]), 0xF2EEE4, 0])
  if (v.pirogue) l.push(['repere', 'Pirogue', v.pirogue[0], v.pirogue[2], chmsEntier('mer'), 0])
  if (v.meneur) l.push(['attaque', 'Meneur de la horde', v.meneur.x, v.meneur.z, 0xE03A2E, 20])
  return l
}

// ---------- connexion : hors de la nuit, on rend au joueur sa place et son statut ----------
PlayerEvents.loggedIn(event => {
  var p = event.player, s = p.server, e = chmsNuit(s)
  if (e) {
    // la nuit se joue : la carte au bout de 15 s (rejoindre son camp, ou en choisir un)
    s.scheduleInTicks(300, () => {
      var e2 = chmsNuit(s)
      try { if (e2 && e2.data.aube == null && chmsLibre(p) && !chmDans(p.x, p.z, CHM.zone)) chmsCarte(atheriaLiveCtx(s, e2), p) } catch (x) { }
    })
    return
  }
  // la nuit a fini sans lui : plus de spectateur, retour au point de départ, camp d'un soir oublié
  if (p.tags.contains('chm_spectateur')) { p.removeTag('chm_spectateur'); if (p.isSpectator()) p.setGameMode('survival') }
  chmsRamener(s, p)
  chmsOublier(p)
})

ServerEvents.commandRegistry(event => {
  var C = event.commands
  var joueur = (ctx, f) => { var p = ctx.source.player; if (!p) return 0; try { return f(p) } catch (x) { console.error('[Atheria CHM] /nuitchm : ' + x); return 0 } }
  var camp = C.literal('camp')
  Object.keys(CHM.camps).forEach(c => camp.then(C.literal(c).executes(ctx => joueur(ctx, p => chmsChoisir(p, c)))))
  event.register(C.literal('nuitchm')
    .then(camp)
    .then(C.literal('venir').executes(ctx => joueur(ctx, p => chmsVenir(p))))
    .then(C.literal('rentrer').executes(ctx => joueur(ctx, p => chmsRentrer(p)))))
  // essais
  var dire = (ctx, t) => { ctx.source.sendSystemMessage(Text.of(t)); return 1 }
  var nuit = (ctx, f) => {
    var e = chmsNuit(ctx.source.server)
    if (!e) return dire(ctx, 'Pendant la nuit du CHM seulement (/live chm start 0).')
    return f(atheriaLiveCtx(ctx.source.server, e), ctx.source.player)
  }
  var films = { ouverture: chmsFilmOuverture, breche: chmsFilmBreche, hajar: chmsFilmHajar, pirogue: chmsFilmPirogue, aube: (c, p) => { if (!c.d.gagnant) c.d.gagnant = chmCampDe(p) || 'graine'; return chmsFilmAube(c, p, chmsHonneurs(c)) } }
  var film = C.literal('film')
  Object.keys(films).forEach(k => film.then(C.literal(k).executes(ctx => nuit(ctx, (c, p) => p ? dire(ctx, 'Film ' + k + ' : ' + (films[k](c, p) || 'non lancé')) : 0))))
  event.register(C.literal('chms').requires(src => src.hasPermission(2))
    .then(film)
    .then(C.literal('carte').executes(ctx => nuit(ctx, (c, p) => { if (p) chmsCarte(c, p); return 1 })))
    .then(C.literal('meneur').executes(ctx => nuit(ctx, (c, p) => dire(ctx, chmsMeneur(c, c.secondes) ? 'Meneur lâché.' : 'Pas de meneur (un autre est en vie, ou pas de sol libre).'))))
    // chaque plan, chaque variante, sur les blocs du monde : trajet de caméra libre et point visé en vue (sans limite de distance)
    .then(C.literal('plans').executes(ctx => {
      var level = ctx.source.server.overworld(), ko = 0, total = 0, sans = []
      var voir = (nom, variantes) => {
        var bon = 0
        variantes.forEach((v, i) => {
          total++
          if (lcChemin(level, v[0]) && chmsVoit(level, v[0], v[1])) bon++
          else { ko++; console.warn('[Atheria CHM] plan ' + nom + ' variante ' + (i + 1) + ' : trajet ou vue bouchés') }
        })
        if (!bon) sans.push(nom)
      }
      Object.keys(CHMS.plans).forEach(k => {
        if (CHMS.plans[k].length) voir(k, CHMS.plans[k])
        else Object.keys(CHMS.plans[k]).forEach(c => voir(k + ' ' + c, CHMS.plans[k][c]))
      })
      return dire(ctx, total + ' plans vérifiés, ' + ko + ' bouchés (détail dans le journal KubeJS)' + (sans.length ? '. SANS variante dégagée : ' + sans.join(', ') : '. Chaque plan a au moins une variante dégagée.'))
    })))
})
