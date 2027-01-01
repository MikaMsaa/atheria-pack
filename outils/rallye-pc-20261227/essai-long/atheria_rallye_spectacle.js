// Atheria - le spectacle du rallye de la RN1 (atheria_live_rallye.js garde toute la logique de course).
// Mika 12/12 : « Fais de même pour l'évent du Rallye, très visuel, très impressionnant », après ses retours sur
// l'attaque du district (titres façon affiche, barres visuelles, PNJ qui font des gestes, le détail et la minutie).
//
// Ce fichier n'ajoute que ce qui se voit et s'entend. Chaque appel venu de la course est protégé : si quelque chose
// casse ici, la course continue sans le décor.
//  - le portique de départ et ses cinq feux, les barrières de la grille (entités d'affichage : aucun bloc, aucun texte) ;
//  - le film de la grille (mod Récit) : son titre « choc » tombe sur la première note de la musique du rallye, puis les
//    cinq feux rouges s'allument sur les temps du morceau et le vert là où l'action commence (atheria_live_rallye.js) ;
//  - le public : habitants à la porte du district, survivants à la station Total, Coupeurs qui huent au péage de Bacar,
//    patrouille au camp de la RN1, paysans et gardes à Coconi. Commissaires de course et mécanos au départ ;
//  - les barres du haut de l'écran (mod atheria_hud 1.1.18) : compte à rebours du paddock, puis une barre par équipage
//    avec la place, la prochaine porte et l'avancée sur le parcours ;
//  - le passage des portes (éclairs, fusées pour le premier), l'étincelle dorée du leader, le son d'un dépassement ;
//  - l'arrivée : salves de fusées, ligne à damier, puis le podium de Coconi sur la pelouse après la ligne : trois marches
//    (or, fer, cuivre), les voitures des 3 premiers garées en éventail, un trophée qui tourne, le public. Les équipages
//    arrivés y attendent les autres avec leur place et le classement à l'écran (mod atheria_hud 1.1.32), puis le film
//    appelle le 3e, le 2e et le vainqueur, et l'écran des résultats se ferme sur le retour de chacun.
var RSPEC = {
  titreFilm: 10.0,       // seconde du film de la grille où tombe le titre : la musique du rallye commence là
  filmPodiumRayon: 130,  // qui voit le film du podium : les joueurs à moins de 130 blocs du podium
  // Le podium de Coconi (voir rspPod pour le repère). Choix de Claude, à valider par Mika : l'emplacement, les hauteurs.
  podium: {
    // [est, hauteur, bloc, verre du faisceau, hauteur du faisceau] : le 1er au milieu, le 2e à l'est (à gauche de
    // l'image, comme sur un vrai podium), le 3e à l'ouest
    marches: [[0, 3, 'minecraft:gold_block', 'minecraft:yellow_stained_glass', 18], [3, 2, 'minecraft:iron_block', 'minecraft:white_stained_glass', 13], [-3, 1, 'minecraft:waxed_copper_block', 'minecraft:orange_stained_glass', 9]],
    garage: [[0, -8.5, 180], [6.2, -7.3, 155], [-6.2, -7.3, -155]],   // les voitures des 3 premiers : [est, sud, lacet], nez vers le public
    tableau: 12,       // secondes d'écran des résultats après le film
    tropheeHaut: 6.2,  // hauteur du pied du trophée au-dessus du sol (les vainqueurs ont la tête à 4,8)
    // les pièces du trophée : [est, haut, sud, largeur, hauteur, profondeur, bloc], autour de son axe
    trophee: [[0, 0, 0, 1.3, 0.25, 1.3, 'minecraft:polished_blackstone'], [0, 0.25, 0, 0.9, 0.2, 0.9, 'minecraft:gold_block'], [0, 0.45, 0, 0.32, 0.75, 0.32, 'minecraft:gold_block'],
      [0, 0.72, 0, 0.55, 0.18, 0.55, 'minecraft:gold_block'], [0, 1.2, 0, 0.85, 0.3, 0.85, 'minecraft:gold_block'], [0, 1.5, 0, 1.25, 0.85, 1.25, 'minecraft:gold_block'],
      [0, 2.35, 0, 1.5, 0.2, 1.5, 'minecraft:gold_block'], [0, 2.5, 0, 1.1, 0.08, 1.1, 'minecraft:glowstone'],
      [-0.95, 1.55, 0, 0.2, 0.78, 0.3, 'minecraft:gold_block'], [0.95, 1.55, 0, 0.2, 0.78, 0.3, 'minecraft:gold_block'],
      [-0.8, 2.15, 0, 0.36, 0.16, 0.26, 'minecraft:gold_block'], [0.8, 2.15, 0, 0.36, 0.16, 0.26, 'minecraft:gold_block'],
      [-0.8, 1.57, 0, 0.36, 0.16, 0.26, 'minecraft:gold_block'], [0.8, 1.57, 0, 0.36, 0.16, 0.26, 'minecraft:gold_block']]
  },
  // [famille de gestes, peaux]. Les noms ne s'affichent que sous le réticule.
  groupes: {
    0: { nom: 'Habitant de la côte nord', gestes: 'joie', peaux: ['habitant_02_ferrailleur', 'habitant_07_couturiere', 'habitant_10_ancien_docker', 'habitant_12_cantiniere', 'habitant_15_porteur', 'habitant_20_boulanger',
      'habitant_23_charpentier', 'habitant_26_vendeur_eau', 'habitant_31_chiffonnier', 'habitant_33_apprenti', 'habitant_45_grainetiere', 'habitant_48_colporteur', 'habitant_58_charretier', 'habitant_67_vendeuse_legumes'] },
    1: { nom: 'Survivant de la route', gestes: 'joie', peaux: ['survivant_09_kaweni_ferrailleur', 'survivant_10_kaweni_veilleuse', 'voyageur_01_colporteur', 'voyageur_02_marcheuse', 'voyageur_03_vieux_guide', 'survivant_02_cache_toits'] },
    2: { nom: 'Coupeur', gestes: 'huees', peaux: ['coupeur_16_peagere', 'coupeur_17_peager_echelle', 'coupeur_19_fouilleur_peage', 'coupeur_27_peager_barriere', 'coupeur_29_gros_bras_peage', 'coupeur_30_guetteur_peage'] },
    3: { nom: 'Patrouille de la RN1', gestes: 'garde', peaux: ['garde_26_portier_rn1', 'garde_27_portiere_rn1', 'garde_28_patrouilleur_route', 'garde_29_patrouilleuse_route', 'survivant_03_sada_cueilleur', 'survivant_06_chirongui_piegeuse'] },
    4: { nom: 'Habitant du sud', gestes: 'joie', peaux: ['paysan_01_semeuse', 'paysan_02_laboureur', 'paysan_05_moissonneur', 'paysan_08_maraichere', 'paysan_10_vieux_paysan', 'paysan_12_porteur_recoltes', 'paysan_13_eleveuse_chevres', 'paysan_14_vacher'] }
  },
  commissaires: ['garde_09_caporal', 'garde_13_chauffeur_convoi', 'garde_19_patrouilleuse', 'garde_03_veterane'],
  mecanos: ['habitant_06_mecano', 'habitant_42_vieux_mecano', 'garde_25_mecano_bunker'],
  gestes: {
    attente: [['sp_attendre', 0], ['regarder_au_loin', 80], ['sp_parler_en_gesticulant', 0], ['sp_montrer_du_doigt', 0], ['sp_admirer', 0], ['sp_prendre_photo', 0], ['sp_faire_coucou', 0], ['regarder_alentour', 90]],
    joie: [['sp_applaudir', 100], ['victoire', 100], ['sp_taper_dans_les_mains', 100], ['sp_bras_tendus', 80], ['sp_faire_signe', 0], ['victoire_2', 100], ['sp_content', 80], ['sp_grand_salut', 80]],
    huees: [['sp_provoquer', 0], ['sp_posture_menacante', 80], ['menacer', 80], ['sp_protester', 0], ['t_es_fou', 0], ['sp_refus_en_colere', 0]],
    garde: [['sp_salut_militaire', 80], ['sp_applaudir', 100], ['sp_montrer_devant', 60], ['sp_grand_salut', 80], ['sp_oui_de_la_tete', 0]],
    commissaire: [['sp_montrer_devant', 60], ['sp_faire_signe', 0], ['parler_radio', 80], ['sp_indiquer_gauche', 0], ['sp_montrer_l_heure', 0]],
    mecano: [['sp_cle_molette', 100], ['sp_reparer_dessous', 120], ['s_essuyer_le_front', 0], ['sp_secouer_poussiere', 0]]
  }
}

function rspCmd(server, c) { server.runCommandSilent('execute in minecraft:overworld run ' + c) }
function rspN(v) { return (Math.round(v * 100) / 100).toFixed(2) }
// point du tracé à « dist » blocs du départ (le long de la route)
function rspIdx(dist) {
  var t = ralTrace(), a = 0, b = t.n - 1
  while (a < b) { var m = (a + b) >> 1; if (t.s[m] < dist) a = m + 1; else b = m }
  return a
}
// position autour du tracé : i = point, lat = blocs vers la droite du sens de marche, av = blocs vers l'avant, h = hauteur
function rspPos(i, lat, h, av) {
  var t = ralTrace()
  i = Math.max(0, Math.min(t.n - 1, i))
  return [t.x[i] - t.dz[i] * (lat || 0) + t.dx[i] * (av || 0), t.y[i] + (h || 0), t.z[i] + t.dx[i] * (lat || 0) + t.dz[i] * (av || 0)]
}
function rspDemi(i) { var t = ralTrace(); return +t.larg.charAt(Math.max(0, Math.min(t.n - 1, i))) >= 3 ? 5 : 4 }
function rspSon(server, pos, son, rayon, volume, hauteur) {
  rspCmd(server, 'playsound ' + son + ' master @a[x=' + Math.floor(pos[0]) + ',y=' + Math.floor(pos[1]) + ',z=' + Math.floor(pos[2]) + ',distance=..' + rayon + '] ' + rspN(pos[0]) + ' ' + rspN(pos[1]) + ' ' + rspN(pos[2]) + ' ' + (volume || 1) + ' ' + (hauteur || 1) + ' 0.25')   // portée 16 x volume : plus loin, entendu de loin (volume min 0,25)
}
function rspPlein(level, x, y, z) { try { return lcPlein(level, x, y, z) } catch (e) { return !level.getBlockState(new ATHERIA_BP(Math.floor(x), Math.floor(y), Math.floor(z))).isAir() } }
// un endroit où poser les pieds, à deux blocs au plus de la hauteur de la route ; null s'il n'y en a pas
function rspSol(level, x, z, y) {
  var essais = [0, 1, -1, 2, -2]
  if (!level.isLoaded(new ATHERIA_BP(Math.floor(x), Math.floor(y), Math.floor(z)))) return null
  for (var k = 0; k < essais.length; k++) {
    var yy = Math.floor(y) + essais[k]
    if (rspPlein(level, x, yy - 1, z) && !rspPlein(level, x, yy, z) && !rspPlein(level, x, yy + 1, z) &&
      level.getBlockState(new ATHERIA_BP(Math.floor(x), yy - 1, Math.floor(z))).getFluidState().isEmpty()) return yy
  }
  return null
}

// ---------- pièces de décor (blocs d'affichage) ----------
// Pièce centrée sur sa position, posée dans le repère de la route au point i : X = travers de la route, Z = vers l'arrière.
function rspPiece(server, i, lat, h, av, bloc, ech, tags) {
  var t = ralTrace(), c = rspPos(i, lat, h, av), lx = -t.dz[i], lz = t.dx[i]
  var a = Math.atan2(-lz, lx), ca = Math.cos(a), sa = Math.sin(a), cx = -ech[0] / 2, cz = -ech[2] / 2
  rspCmd(server, 'summon minecraft:block_display ' + rspN(c[0]) + ' ' + rspN(c[1]) + ' ' + rspN(c[2]) + ' {block_state:{Name:"' + bloc + '"},' +
    'transformation:{scale:[' + ech[0] + 'f,' + ech[1] + 'f,' + ech[2] + 'f],translation:[' + rspN(cx * ca + cz * sa) + 'f,0f,' + rspN(-cx * sa + cz * ca) + 'f],' +
    'left_rotation:[0f,' + Math.sin(a / 2).toFixed(4) + 'f,0f,' + Math.cos(a / 2).toFixed(4) + 'f],right_rotation:[0f,0f,0f,1f]},' +
    'brightness:{sky:15,block:15},view_range:3f,Tags:["atheria_live","' + RAL.marque + '"' + (tags || []).map(x => ',"' + x + '"').join('') + ']}')
}

// Le portique de départ : deux pylônes, une poutre, un bandeau à damier et la rampe des cinq feux, tournée vers la grille.
function rspPortique(server, i) {
  var demi = rspDemi(i)
  ;[-1, 1].forEach(cote => {
    for (var h = 0; h < 7; h++) rspPiece(server, i, cote * (demi + 0.5), h, 0, h % 2 ? 'minecraft:white_concrete' : 'minecraft:black_concrete', [0.6, 1, 0.6], ['ral_portique'])
    rspPiece(server, i, cote * (demi + 0.5), 0, 0, 'minecraft:polished_blackstone', [1.2, 0.5, 1.2], ['ral_portique'])
  })
  rspPiece(server, i, 0, 6.3, 0, 'minecraft:polished_blackstone', [demi * 2 + 2.2, 0.45, 0.45], ['ral_portique'])
  for (var r = 0; r < 2; r++) for (var k = 0; k < demi * 2 + 2; k++)
    rspPiece(server, i, k - demi - 0.5, 6.75 + r * 0.6, 0, (k + r) % 2 ? 'minecraft:black_concrete' : 'minecraft:white_concrete', [1, 0.6, 0.3], ['ral_portique'])
  // la rampe de feux, suspendue sous la poutre par deux tiges
  rspPiece(server, i, -2.6, 5.9, 0, 'minecraft:iron_bars', [0.15, 0.5, 0.15], ['ral_portique'])
  rspPiece(server, i, 2.6, 5.9, 0, 'minecraft:iron_bars', [0.15, 0.5, 0.15], ['ral_portique'])
  rspPiece(server, i, 0, 4.8, 0, 'minecraft:black_concrete', [6.6, 1.15, 0.4], ['ral_portique'])
  for (var f = 0; f < 5; f++) rspPiece(server, i, (f - 2) * 1.25, 4.98, -0.14, 'minecraft:gray_concrete', [0.8, 0.8, 0.35], ['ral_feu', 'ral_feu_' + f])
  // les mêmes cinq feux en colonne sur chaque pylône, à hauteur de pare-brise : vus du volant, le toit de la voiture
  // cache la rampe du haut à la première ligne (constaté au banc dans le vrai jeu)
  ;[-1, 1].forEach(cote => {
    rspPiece(server, i, cote * (demi + 0.5), 0.95, -0.34, 'minecraft:black_concrete', [0.8, 3.0, 0.14], ['ral_portique'])
    for (var f = 0; f < 5; f++) rspPiece(server, i, cote * (demi + 0.5), 1.12 + f * 0.56, -0.44, 'minecraft:gray_concrete', [0.5, 0.42, 0.14], ['ral_feu', 'ral_feu_' + f])
  })
}

// Barrières rouges et blanches de part et d'autre de la grille, là où la place est libre.
function rspBarrieres(server, de, a) {
  var level = server.overworld(), n = 0
  for (var i = de; i <= a; i += 2) {
    var demi = rspDemi(i)
    ;[-1, 1].forEach(cote => {
      var c = rspPos(i, cote * (demi + 1.1), 0, 0)
      if (rspPlein(level, c[0], c[1] + 0.5, c[2]) || !rspPlein(level, c[0], c[1] - 0.5, c[2])) return
      rspPiece(server, i, cote * (demi + 1.1), 0.25, 0, ((i >> 1) + (cote > 0 ? 1 : 0)) % 2 ? 'minecraft:red_concrete' : 'minecraft:white_concrete', [0.22, 0.75, 2.3], ['ral_barriere'])
      n++
    })
  }
  return n
}

function rspFeux(server, allumes, vert) {
  for (var f = 0; f < 5; f++) rspCmd(server, 'execute as @e[tag=ral_feu_' + f + ',tag=' + RAL.marque + '] run data merge entity @s {block_state:{Name:"' +
    (vert ? 'minecraft:emerald_block' : f < allumes ? 'minecraft:redstone_block' : 'minecraft:gray_concrete') + '"}}')
}
// Les mêmes feux à l'écran (interface « feux » du HUD 1.1.32) : 5 feux rouges puis le vert et le mot « Partez ». Un seul
// paquet suffit : le jeu du joueur allume les feux au pas de la musique. ecoule = secondes depuis le premier feu rouge
// (négatif : il s'allumera dans autant de secondes). Un jeu resté en 1.1.31 ignore le paquet : il garde les feux du
// portique, les bips et la ligne du bas.
function rspFeuxHud(server, ecoule) {
  var pas = (RALLYE.vertMs - RALLYE.feuxMs[0]) / 5000
  var envoyer = p => rspHud(p, { q: 'feux', n: 5, dans: Math.round(-ecoule * 1000) / 1000, pas: pas, mot: 'Partez' })
  RAL.feuxHud = 1
  RAL.voitures.forEach(q => { if (!q.retiree && !q.abandon) ralEnLigne(server, q).forEach(envoyer) })
  ;(RAL.aPied || []).forEach(nom => { var p = ralJoueur(server, nom); if (p != null && !ralDe(nom)) envoyer(p) })
}

function rspFusee(server, pos, couleurs, forme, vol) {
  rspCmd(server, 'summon minecraft:firework_rocket ' + rspN(pos[0]) + ' ' + rspN(pos[1]) + ' ' + rspN(pos[2]) + ' {LifeTime:' + (vol || 20) + ',FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:1,explosions:[{shape:"' +
    (forme || 'large_ball') + '",has_twinkle:1b,has_trail:1b,colors:[I;' + couleurs.join(',') + '],fade_colors:[I;16777215]}]}}}}')
}

// ---------- le public ----------
function rspPnj(server, pos, lacet, peau, nom, tags) {
  var aff = typeof atheriaPnjAffichage === 'function' ? atheriaPnjAffichage('MOUSE_OVER') + ',' : ''
  var n = typeof atheriaPnjNom === 'function' ? atheriaPnjNom(nom, '#D8D2C4') : '\'{"text":"' + nom + '"}\''
  rspCmd(server, 'execute positioned ' + rspN(pos[0]) + ' ' + pos[1] + ' ' + rspN(pos[2]) + ' summon easy_npc:humanoid run data merge entity @s ' +
    '{EasyNPCVersion:3,PersistenceRequired:1b,Rotation:[' + lacet.toFixed(1) + 'f,0f],CustomName:' + n + ',CustomNameVisible:0b,' + aff +
    'Tags:["atheria_live","' + RAL.marque + '","ral_pnj"' + tags.map(x => ',"' + x + '"').join('') + '],' +
    'EntityAttribute:{IsAttackableByPlayers:0b,IsAttackableByMonsters:0b,IsAttackableByFactions:0b,IsInvulnerable:1b,IsKnockbackResistant:1b,IsExplosionResistant:1b,HealthRegeneration:0.0d},' +
    'VariantType:"STEVE",SkinData:{Type:"RESOURCE_LOCATION",Texture:"atheria:textures/entity/habitants/' + peau + '.png"},' +
    'HandItems:[{},{}],HandDropChances:[0.0f,0.0f],ArmorDropChances:[0.0f,0.0f,0.0f,0.0f],' +
    'attributes:[{id:"minecraft:generic.follow_range",base:24.0d},{id:"minecraft:generic.movement_speed",base:0.0d}],' +
    'ObjectiveData:{ObjectiveDataSet:[{Type:"FLOAT",Prio:0},{Type:"LOOK_AT_PLAYER",Prio:7}]}}')
}

// un spectateur au bord de la route au point i, du côté « cote » ; rend vrai s'il a trouvé où se tenir
function rspSpectateur(server, i, cote, peau, nom, tags, recul) {
  var level = server.overworld(), t = ralTrace(), demi = rspDemi(i)
  var essais = [demi + 2.4 + (recul || 0), demi + 3.4 + (recul || 0), demi + 1.6, demi + 4.6]
  for (var k = 0; k < essais.length; k++) {
    var c = rspPos(i, cote * essais[k], 0, 0), y = rspSol(level, c[0], c[2], c[1])
    if (y == null) continue
    // tourné vers la route
    var lacet = Math.atan2(-(t.x[i] - c[0]), t.z[i] - c[2]) * 180 / Math.PI
    rspPnj(server, [Math.floor(c[0]) + 0.5, y, Math.floor(c[2]) + 0.5], lacet, peau, nom, tags)
    return true
  }
  return false
}

// Le groupe d'une porte : posé une seule fois, quand ses chunks sont chargés (à l'approche du premier équipage).
function rspPublic(server, g, ig) {
  if (!RAL.public) RAL.public = {}
  if (RAL.public[g]) return
  var level = server.overworld(), c = rspPos(ig, 0, 0, 0)
  if (!level.isLoaded(new ATHERIA_BP(Math.floor(c[0]), Math.floor(c[1]), Math.floor(c[2])))) return
  RAL.public[g] = 1
  var gr = RSPEC.groupes[g], nb = 0, tags = ['ral_public', 'ral_g' + g]
  var places = g == 4 ? [[-14, -1], [-14, 1], [-9, -1], [-9, 1], [-4, -1], [-4, 1], [2, -1], [2, 1]] : [[-12, -1], [-12, 1], [-7, 1], [-7, -1], [-2, -1], [3, 1]]
  places.forEach((pl, k) => { if (rspSpectateur(server, ig + pl[0], pl[1], gr.peaux[k % gr.peaux.length], gr.nom, tags.concat(['ral_v' + (k % 4)]), 0)) nb++ })
  // un commissaire de course juste avant la porte (pas au péage : les Coupeurs n'en veulent pas)
  if (g != 2) rspSpectateur(server, ig - 5, g % 2 ? 1 : -1, RSPEC.commissaires[g % RSPEC.commissaires.length], 'Commissaire de course', ['ral_commissaire', 'ral_g' + g, 'ral_v0'], -1)
  console.info('[Atheria rallye] public de la porte ' + g + ' : ' + nb + ' spectateurs')
  // l'arrivée : le podium est posé en même temps (un premier équipage approche)
  if (ig == ralTrace().arrivee) try { rspPodiumDecor(server) } catch (e) { console.error('[Atheria rallye] décor du podium : ' + e) }
}

// Le départ : public le long de la grille, deux commissaires au portique, deux mécanos derrière les dernières voitures.
function rspPublicDepart(server) {
  var gr = RSPEC.groupes[0], nb = 0, de = RALLYE.grilleIdx, fin = RALLYE.grilleIdx + RALLYE.grillePas * 6
  if (!RAL.public) RAL.public = {}
  RAL.public[0] = 1
  for (var k = 0; k < 12; k++) {
    var i = de + 4 + Math.floor(k / 2) * 11
    if (rspSpectateur(server, i, k % 2 ? 1 : -1, gr.peaux[k % gr.peaux.length], gr.nom, ['ral_public', 'ral_g0', 'ral_v' + (k % 4)], 1.2)) nb++
  }
  rspSpectateur(server, fin - 2, -1, RSPEC.commissaires[0], 'Commissaire de course', ['ral_commissaire', 'ral_starter', 'ral_g0', 'ral_v0'], -0.8)
  rspSpectateur(server, fin - 2, 1, RSPEC.commissaires[1], 'Commissaire de course', ['ral_commissaire', 'ral_g0', 'ral_v1'], -0.8)
  rspSpectateur(server, de - 6, -1, RSPEC.mecanos[0], 'Mécano de la PAF', ['ral_mecano', 'ral_g0', 'ral_v0'], -1.4)
  rspSpectateur(server, de - 4, 1, RSPEC.mecanos[1], 'Mécano de la PAF', ['ral_mecano', 'ral_g0', 'ral_v1'], -1.4)
  console.info('[Atheria rallye] public du départ : ' + nb + ' spectateurs')
}

// Les gestes : quatre variantes par groupe (ral_v0 à ral_v3) pour que le public ne bouge pas d'un bloc.
function rspGestes(server, selecteur, famille, part) {
  var l = RSPEC.gestes[famille], dec = Math.floor(Math.random() * l.length)
  for (var v = 0; v < 4; v++) {
    if (part != null && Math.random() > part) continue
    var c = l[(v + dec) % l.length]
    rspCmd(server, 'execute as @e[' + selecteur + ',tag=ral_v' + v + ',tag=' + RAL.marque + '] run atheria_emote @s ' + c[0] + ' ' + (c[1] || 0))
  }
}
function rspGesteGroupe(server, g, famille, part) {
  rspGestes(server, 'tag=ral_public,tag=ral_g' + g, famille || RSPEC.groupes[g].gestes, part)
  if (famille != 'attente') rspGestes(server, 'tag=ral_commissaire,tag=ral_g' + g, 'commissaire', 1)
}

// ---------- barres du haut de l'écran ----------
function rspBarreDepart(server, reste) {
  var c = rspPos(RALLYE.grilleIdx + 30, 0, 0, 0), total = RALLYE.paddockSec
  var nom = 'Rallye de la RN1 · départ dans ' + Math.floor(Math.max(0, reste) / 60) + ':' + (Math.max(0, reste) % 60 < 10 ? '0' : '') + (Math.max(0, reste) % 60)
  if (!RAL.bbDepart) {
    RAL.bbDepart = true
    server.runCommandSilent('bossbar add atheria:ral_depart ""')
    server.runCommandSilent('bossbar set atheria:ral_depart max ' + total)
    server.runCommandSilent('bossbar set atheria:ral_depart color yellow')
  }
  server.runCommandSilent('bossbar set atheria:ral_depart name ' + JSON.stringify({ text: nom }))
  server.runCommandSilent('bossbar set atheria:ral_depart value ' + Math.max(0, Math.min(total, reste)))
  rspCmd(server, 'bossbar set atheria:ral_depart players @a[x=' + Math.floor(c[0]) + ',y=' + Math.floor(c[1]) + ',z=' + Math.floor(c[2]) + ',distance=..' + (RALLYE.rayonPaddock + 20) + ']')
}
function rspBarreDepartRetirer(server) {
  if (RAL.bbDepart) { server.runCommandSilent('bossbar remove atheria:ral_depart'); RAL.bbDepart = false }
}

// Une barre par équipage : « 2e sur 6 · Station Total à 420 m », remplie selon l'avancée. Dorée pour le leader, verte
// deux secondes quand on gagne une place, rouge quand il faut réagir. Rend vrai si la barre est affichée.
function rspBarre(server, q, nb, porte, dist, alerte) {
  // l'écran du lot « pilote » dit tout cela, et mieux : la barre d'origine se retire
  if (typeof rpiActif === 'function' && rpiActif()) { rspBarreRetirer(server, q); return true }
  var t = ralTrace(), id = 'atheria:ral_q' + q.n, tag = 'ral_q' + q.n
  var nom = q.rang + (q.rang == 1 ? 'er' : 'e') + ' sur ' + nb + ' · ' + porte + ' à ' + (dist >= 1000 ? (Math.round(dist / 100) / 10 + ' km').replace('.', ',') : dist + ' m')
  var couleur = alerte ? 'red' : q.flash > 0 ? 'green' : q.rang == 1 && nb > 1 ? 'yellow' : 'white'
  var valeur = Math.max(0, Math.min(1000, Math.round(1000 * q.idx / t.arrivee)))
  if (q.flash > 0) q.flash--
  if (!q.bb) {
    server.runCommandSilent('bossbar add ' + id + ' ""')
    server.runCommandSilent('bossbar set ' + id + ' max 1000')
    server.runCommandSilent('bossbar set ' + id + ' style notched_10')
    q.bb = 1
  }
  var noms = q.membres.join(',')
  if (q.bbNoms != noms) {
    server.runCommandSilent('tag @a[tag=' + tag + '] remove ' + tag)
    q.membres.forEach(nom2 => server.runCommandSilent('tag ' + nom2 + ' add ' + tag))
    q.bbNoms = noms
  }
  var cle = nom + couleur
  if (q.bbCle != cle) {
    // le carré devant le texte est à la couleur de l'équipage, la même que sa traînée (lot 2 « course »)
    server.runCommandSilent('bossbar set ' + id + ' name ' + JSON.stringify([{ text: '■ ', color: rspHexa(rspCouleurEquipage(q)[1]) }, { text: nom, color: 'white' }]))
    server.runCommandSilent('bossbar set ' + id + ' color ' + couleur)
    q.bbCle = cle
  }
  server.runCommandSilent('bossbar set ' + id + ' value ' + valeur)
  server.runCommandSilent('bossbar set ' + id + ' players @a[tag=' + tag + ']')
  return true
}
function rspBarreRetirer(server, q) {
  if (!q.bb) return
  server.runCommandSilent('bossbar remove atheria:ral_q' + q.n)
  server.runCommandSilent('tag @a[tag=ral_q' + q.n + '] remove ral_q' + q.n)
  q.bb = 0; q.bbNoms = ''; q.bbCle = ''
}

// ---------- films (mod Récit) ----------
function rspFilm() {
  var film = { plans: [], ev: [], t: 0 }
  film.plan = (duree, pts, regard) => {
    // après un plan noir (dejaNoir), seulement l'ouverture : repasser par l'image du plan noir la montrerait 0,3 s
    if (film.plans.length) { if (!film.dejaNoir) film.ev.push({ t: lcR(film.t - 0.3), fondu: 'fermeture', duree: 0.3 }); film.ev.push({ t: lcR(film.t), fondu: 'ouverture', duree: 0.4 }) }
    film.dejaNoir = false
    var pl = { duree: duree, doux: true, points: pts.map(q => ({ pos: [lcR(q[0]), lcR(q[1]), lcR(q[2])] })) }
    if (regard) pl.regard = [lcR(regard[0]), lcR(regard[1]), lcR(regard[2])]
    film.plans.push(pl)
    film.t += duree
    return film
  }
  film.retour = p => {
    var rg = lcRegard(p), pr = lcPlanRetour(p.level, [p.x, p.y, p.z], rg[0], rg[1])
    film.ev.push({ t: lcR(film.t - 0.3), fondu: 'fermeture', duree: 0.3 }); film.ev.push({ t: lcR(film.t), fondu: 'ouverture', duree: 0.4 })
    film.plans.push({ duree: 2.5, doux: true, points: pr.map(o => ({ pos: [lcR(o.pos[0]), lcR(o.pos[1]), lcR(o.pos[2])], lacet: o.lacet, tangage: o.tangage })) })
    film.t += 2.5
    return film
  }
  // Fin au noir, sans plan de retour : pour un joueur assis dans une voiture, le retour en douceur vers ses yeux
  // traverserait sa tête et l'habitacle. L'image se ferme, puis s'ouvre sur sa vue de conducteur.
  film.noir = () => { film.ev.push({ t: lcR(film.t - 0.5), fondu: 'fermeture', duree: 0.45 }); return film }
  film.scenario = () => {
    // début au noir : l'ouverture est demandée tout de suite, sinon l'image reste noire jusqu'au premier fondu du film
    if (film.debutNoir) film.ev.unshift({ t: 0, fondu: 'ouverture', duree: 0.7 })
    return film.scenarioBrut()
  }
  film.scenarioBrut = () => ({
    _aide: 'Film du rallye de la RN1, calculé par kubejs/server_scripts/atheria_rallye_spectacle.js',
    passable: 'jamais', origine: [0, 0, 0], attente: 0, entree: 1.2, bandes: true, debut_noir: !!film.debutNoir, eviter_sol: false,
    montrer_joueur: true, plans: film.plans, evenements: film.ev
  })
  return film
}
function rspLancer(p, film) {
  try {
    if (typeof LCINE !== 'object') return false
    var json = JSON.stringify(film.scenario()), nom = 'rallye_' + ('' + p.username).toLowerCase()
    LCINE.Donnees.CINEMATIQUES.put(nom, new LCINE.Cine(json, film.t, 'jamais', LCINE.JsonParser.parseString(json).getAsJsonObject()))
    atheriaCineEcranLibre(p)
    if (!LCINE.Protection.lancerCinematique(p, nom)) return false
    if (typeof atheriaCineProteger == 'function') atheriaCineProteger(p, 1)
    return true
  } catch (e) { console.error('[Atheria rallye] film pour ' + p.username + ' : ' + e); return false }
}
// un trajet de caméra libre : le premier des essais qui ne traverse aucun bloc, sinon le premier
function rspTrajet(level, essais) {
  for (var k = 0; k < essais.length; k++) {
    try { if (lcChemin(level, essais[k].pts) && lcTrajet(level, essais[k].pts[essais[k].pts.length - 1], essais[k].regard)) return essais[k] } catch (e) { }
  }
  return essais[0]
}

// Les plans du film de la grille (les mêmes pour tous ; seul le retour dans les yeux change d'un joueur à l'autre).
// Règles du mod Récit (trouvées pendant l'attaque du district) : le point visé est en l'air, à moins de 48 blocs de la
// caméra, sans bloc ni personnage sur la ligne de vue ; sinon la caméra saute vers sa cible.
function rspPlansGrille(level) {
  var t = ralTrace(), g0 = t.s[RALLYE.grilleIdx], g1 = t.s[RALLYE.grilleIdx + RALLYE.grillePas * 5], pq = t.s[RALLYE.grilleIdx + RALLYE.grillePas * 6]
  var D = (d, lat, h) => rspPos(rspIdx(d), lat, h, 0)
  // 1. la grue : au-dessus des dernières voitures, la caméra descend vers la grille
  var p1 = rspTrajet(level, [14, 18, 11].map(h => ({ pts: [D(g0 + 2, 0, h), D(g0 + 14, 0, h - 3.5), D(g0 + 26, 0, h - 6.5)], regard: D(g0 + 46, 0, 3.4) })))
  // 2. face à la première ligne, sous le portique : les phares, le titre
  var p2 = rspTrajet(level, [0, 1.2, -1.2].map(l => ({ pts: [D(pq + 7, l, 1.5), D(pq + 1, l, 2.0), D(pq - 4, l, 2.5)], regard: D(g1 - 12, 0, 3.3) })))
  // 3. les feux, vus de la première ligne
  var p3 = rspTrajet(level, [0, 1].map(l => ({ pts: [D(g1 + 3, l, 3.0), D(g1 + 8, l, 3.6)], regard: D(pq, 0, 5.4) })))
  return [p1, p2, p3]
}

function rspFilmGrille(p, plans, pres, equipages) {
  // dec : durée de la présentation des équipages (lot « grille »), glissée après le premier plan. Tout ce qui suit est
  // décalé d'autant : le titre, donc la musique, tombe toujours 3,4 s avant la fin du film.
  var t = ralTrace(), f = rspFilm(), km = ('' + Math.round(t.s[t.arrivee] / 100) / 10).replace('.', ','), dec = pres ? pres.duree : 0, tt = RSPEC.titreFilm + dec
  // 1. la grue au-dessus de la grille, le haut-parleur de la PAF
  f.plan(5, plans[0].pts, plans[0].regard)
  f.ev.push({ t: 0.3, son: 'minecraft:event.raid.horn', volume: 80, hauteur: 0.9 })   // corne : Minecraft la joue à 1 % de sa force, 50 = à moitié
  f.ev.push({ t: 0.8, texte: 'PAF, haut-parleur : équipages en place. La route est ouverte jusqu\'au plateau du sud.', duree: 3.8 })
  // 1 bis. les équipages, du dernier rang au premier : une carte par voiture (ou par rangée de 2 au-delà de 6 voitures)
  if (pres) pres.plans.forEach(pl => {
    var t0 = f.t
    f.plan(pl.duree, pl.pts, pl.regard)
    f.ev.push({ t: lcR(t0 + 0.05), carte: rlgCarte(p, pl, equipages), duree: lcR(pl.duree - 0.1) })
    f.ev.push({ t: lcR(t0 + 0.1), son: 'minecraft:block.beacon.power_select', volume: 0.5, hauteur: 1.6 })
  })
  // 2. les feux vus de la première ligne, essayés un instant (rspGrille) : la règle du départ
  f.plan(RSPEC.titreFilm - 5.3, plans[2].pts, plans[2].regard)
  f.ev.push({ t: 5.4 + dec, texte: '5 feux rouges. Quand ils passent au vert, fonce.', duree: 3.6 })
  // 3. face à la première ligne, les phares : le titre tombe sur la première note de la musique, puis le noir, et
  //    chacun retrouve son volant une demi-seconde avant le premier feu rouge
  f.plan(3.7, plans[1].pts, plans[1].regard)
  f.ev.push({ t: tt, titre: 'LE RALLYE DE LA RN1', sur_titre: 'Côte nord · Longoni · Sud · ' + km + ' km', sous_titre: 'Premier au plateau du sud', style: 'choc', duree: 3.3 })
  f.ev.push({ t: tt + 0.15, son: 'minecraft:entity.lightning_bolt.impact', volume: 0.5, hauteur: 0.6 })
  f.debutNoir = true
  f.noir()
  return rspLancer(p, f) ? f.t : 0
}

// ---------- appels venus de la course ----------
function rspDebut(ctx) {
  var server = ctx.server, depart = RALLYE.grilleIdx + RALLYE.grillePas * 6
  rspPortique(server, depart)
  RAL.poses['a' + depart] = true
  var nb = rspBarrieres(server, RALLYE.grilleIdx - 8, depart - 3)
  rspPublicDepart(server)
  console.info('[Atheria rallye] décor du départ posé : portique, ' + nb + ' barrières')
}

function rspPaddock(ctx, s, reste) {
  var server = ctx.server
  rspBarreDepart(server, reste)
  if (s % 7 == 3) rspGestes(server, 'tag=ral_public,tag=ral_g0', 'attente', 0.6)
  if (s % 11 == 5) { rspGestes(server, 'tag=ral_mecano', 'mecano', 1); rspGestes(server, 'tag=ral_commissaire,tag=ral_g0', 'commissaire', 0.6) }
}

// Le tirage de la grille est fait : le film part pour chaque équipier. Rend le temps, en millisecondes, au bout duquel la
// musique du rallye doit commencer : sur le titre du film (0 sans film : la course choisit).
function rspGrille(ctx, equipages) {
  var server = ctx.server, duree = 0, plans = null, pres = null
  rspBarreDepartRetirer(server)
  rspFeux(server, 0, false)
  try { plans = rspPlansGrille(server.overworld()) } catch (e) { console.error('[Atheria rallye] plans de la grille : ' + e) }
  // les équipages présentés un par un (lot « grille », atheria_rallye_lot1_grille.js) ; sans lui, le film d'avant
  try { if (plans && typeof rlgPresentation === 'function') pres = rlgPresentation(server, equipages) } catch (e) { pres = null; console.error('[Atheria rallye] présentation des équipages : ' + e) }
  var dec = pres ? pres.duree : 0
  if (plans) equipages.forEach(q => ralEnLigne(server, q).forEach(p => { var d = rspFilmGrille(p, plans, pres, equipages); if (d > duree) duree = d }))
  // pendant le film : le haut-parleur, les commissaires s'agitent, les feux sont essayés (tous rouges un instant)
  rspGestes(server, 'tag=ral_starter', 'commissaire', 1)
  rspCmd(server, 'execute as @e[tag=ral_starter,tag=' + RAL.marque + ',limit=1] run atheria_emote @s porte_voix 90')
  if (duree > 0) {
    // l'essai des feux, pendant le plan des feux (le film commence 1,2 s après son envoi ; la présentation passe avant)
    server.scheduleInTicks(Math.round((1.2 + 6.3 + dec) * 20), () => { try { if (RAL.on && RAL.phase == 'grille' && !RAL.feux) rspFeux(server, 5, false) } catch (e) { } })
    server.scheduleInTicks(Math.round((1.2 + 7.5 + dec) * 20), () => { try { if (RAL.on && RAL.phase == 'grille' && !RAL.feux) rspFeux(server, 0, false) } catch (e) { } })
  }
  // la musique part sur le titre du film : 11,2 s après la mise en grille, plus la présentation des équipages
  var avant = duree > 0 ? Math.round((1.2 + RSPEC.titreFilm + dec) * 1000) : 0
  // Les feux à l'écran s'annoncent éteints 1,5 s avant le premier rouge (le film vient de finir). Si ce rendez-vous est
  // perdu (scripts rechargés entre-temps), rspCompte les envoie au premier feu.
  server.scheduleInTicks(Math.round(((avant || RALLYE.introSansFilmMs) + RALLYE.feuxMs[0] - 1500) / 50), () => {
    try { if (RAL.on && RAL.phase == 'grille' && !RAL.feux && !RAL.feuxHud) rspFeuxHud(server, (Date.now() - RAL.introMs - RALLYE.feuxMs[0]) / 1000) } catch (e) { console.error('[Atheria rallye] feux à l\'écran : ' + e) }
  })
  return avant
}

// Le n-ième feu rouge s'allume (n de 1 à 5), sur un temps de la musique.
function rspCompte(server, n) {
  var depart = RALLYE.grilleIdx + RALLYE.grillePas * 6, c = rspPos(depart, 0, 5, 0)
  rspFeux(server, n, false)
  rspSon(server, c, 'minecraft:block.note_block.bit', 120, 1.6, 0.7)
  // Les feux à l'écran : déjà annoncés par rspGrille, sinon envoyés ici ; renvoyés, calés sur l'horloge, si un feu a été
  // sauté (serveur figé, scripts rechargés). La ligne du bas ne répète pas le compte (jamais deux fois la même
  // information) : elle dit quoi faire, et reste le repère d'un jeu en HUD 1.1.31 avec les feux du portique et les bips.
  var saut = n - (RAL.feuxVus || 0)
  RAL.feuxVus = n
  if (saut != 1 || !RAL.feuxHud) rspFeuxHud(server, (Date.now() - RAL.introMs - RALLYE.feuxMs[0]) / 1000)
  if (n == 1 || n == 4) RAL.voitures.forEach(q => {
    if (q.retiree || q.abandon) return
    ralEnLigne(server, q).forEach(p => atheriaHudAction(p, 'minecraft:redstone_block', 'Accélère quand le 5e feu s\'allume : départ canon.', 'rouge'))
  })
  if (n == 3) rspGesteGroupe(server, 0, 'attente', 1)
}

function rspDepart(server) {
  var depart = RALLYE.grilleIdx + RALLYE.grillePas * 6, demi = rspDemi(depart), c = rspPos(depart, 0, 5, 0)
  rspFeux(server, 0, true)
  // à l'écran, le jeu du joueur passe au vert seul ; renvoyé seulement si le départ a plus de 0,3 s de retard sur lui
  // (serveur figé) ou si les feux n'y ont jamais été envoyés
  if (!RAL.feuxHud || Date.now() - RAL.introMs - RALLYE.vertMs > 300) rspFeuxHud(server, (RALLYE.vertMs - RALLYE.feuxMs[0]) / 1000 + 0.01)
  rspSon(server, c, 'minecraft:item.goat_horn.sound.2', 160, 2, 1)
  rspSon(server, c, 'minecraft:block.note_block.bit', 120, 1.8, 1.6)
  ;[-1, 1].forEach(cote => {
    rspFusee(server, rspPos(depart, cote * (demi + 1.5), 1, 0), [65280, 16777215], 'burst', 16)
    rspFusee(server, rspPos(depart, cote * (demi + 1.5), 1, -30), [16766720, 16711680], 'large_ball', 24)
    var b = rspPos(depart, cote * (demi + 0.5), 7.2, 0)
    rspCmd(server, 'particle minecraft:flame ' + rspN(b[0]) + ' ' + rspN(b[1]) + ' ' + rspN(b[2]) + ' 0.2 0.8 0.2 0.04 60 force')
  })
  rspGesteGroupe(server, 0, 'joie', 1)
  // les habitants de Longoni qui passaient par là applaudissent aussi
  var g = rspPos(RALLYE.grilleIdx + 30, 0, 0, 0)
  rspCmd(server, 'execute as @e[tag=ahab.longoni,x=' + Math.floor(g[0]) + ',y=' + Math.floor(g[1]) + ',z=' + Math.floor(g[2]) + ',distance=..60,sort=random,limit=10] run atheria_emote @s sp_applaudir 100')
}

// Chaque seconde de course, une fois les places calculées.
function rspCourse(ctx, s, rangs) {
  var server = ctx.server, t = ralTrace()
  if (!RAL.acclam) RAL.acclam = {}
  rangs.forEach(q => {
    if (q.fini || q.abandon || q.retiree) return
    // dépassement : la barre passe au vert deux secondes, un son ; dépassé : un son grave
    if (q.rangAv && q.rang < q.rangAv) { q.flash = 2; ralEnLigne(server, q).forEach(p => ralSon(server, p, 'minecraft:entity.experience_orb.pickup', 0.9, 1.7)) }
    else if (q.rangAv && q.rang > q.rangAv) ralEnLigne(server, q).forEach(p => ralSon(server, p, 'minecraft:block.note_block.bass', 0.9, 0.6))
    q.rangAv = q.rang
    // le public d'une porte s'anime à l'approche d'une voiture (pas plus d'une fois toutes les quatre secondes)
    for (var g = 1; g < t.portes.length; g++) {
      var ig = g == t.portes.length - 1 ? t.arrivee : t.portes[g]
      if (ig - q.idx < 55 && ig - q.idx > -12 && RAL.public && RAL.public[g] && s - (RAL.acclam[g] || -9) >= 4) { RAL.acclam[g] = s; rspGesteGroupe(server, g, null, 0.9) }
    }
  })
  // l'étincelle dorée du leader, visible des autres
  var tete = rangs.filter(q => !q.fini && !q.abandon && !q.retiree)[0]
  if (tete && rangs.length > 1) {
    var v = ralV(server, tete)
    if (v != null) rspCmd(server, 'particle minecraft:wax_on ' + rspN(v.position.x) + ' ' + rspN(v.position.y + 3.2) + ' ' + rspN(v.position.z) + ' 0.35 0.2 0.35 0 4 force')
  }
  rspPodiumAnimer(server, s)
  rspAttente(server, s, rangs)
}

function rspPorte(server, q) {
  var t = ralTrace(), g = q.porte, ig = t.portes[g], demi = rspDemi(ig), c = rspPos(ig, 0, 3, 0)
  rspCmd(server, 'particle minecraft:flash ' + rspN(c[0]) + ' ' + rspN(c[1]) + ' ' + rspN(c[2]) + ' 0 0 0 0 1 force')
  rspCmd(server, 'particle minecraft:firework ' + rspN(c[0]) + ' ' + rspN(c[1] + 2) + ' ' + rspN(c[2]) + ' ' + demi + ' 0.6 ' + demi + ' 0.08 50 force')
  rspSon(server, c, 'minecraft:entity.firework_rocket.twinkle', 90, 1.4, 1.1)
  if (RAL.premiers[g] == q.n) [-1, 1].forEach(cote => rspFusee(server, rspPos(ig, cote * (demi + 1), 1, 0), g == 2 ? [16711680, 4210752] : [16766720, 16777215], 'burst', 14))
  if (RAL.public && RAL.public[g]) rspGesteGroupe(server, g, null, 1)
}

function rspArrivee(server, q) {
  var t = ralTrace(), ig = t.arrivee, demi = rspDemi(ig), c = rspPos(ig, 0, 3, 0)
  var couleurs = q.place == 1 ? [16766720, 16777215] : q.place == 2 ? [12632256, 16777215] : q.place == 3 ? [13467442, 16766720] : [16777215, 8421504]
  rspCmd(server, 'particle minecraft:flash ' + rspN(c[0]) + ' ' + rspN(c[1]) + ' ' + rspN(c[2]) + ' 0 0 0 0 1 force')
  var salves = q.place == 1 ? 5 : q.place <= 3 ? 2 : 1
  for (var k = 0; k < salves; k++) (kk => server.scheduleInTicks(kk * 9, () => {
    try { [-1, 1].forEach(cote => rspFusee(server, rspPos(ig, cote * (demi + 1 + kk % 2), 1, kk * 2), couleurs, kk % 2 ? 'star' : 'large_ball', 16 + kk * 2)) } catch (e) { }
  }))(k)
  rspSon(server, c, q.place == 1 ? 'minecraft:item.goat_horn.sound.1' : 'minecraft:entity.firework_rocket.twinkle', 120, 1.6, 1)
  if (RAL.public && RAL.public[4]) rspGesteGroupe(server, 4, 'joie', 1)
  rspBarreRetirer(server, q)
}

// ---------- le podium de Coconi ----------
// Repère du monde (le site ne suit pas la route) : le podium regarde le nord, vers l'arche d'arrivée. rspPod(est, haut,
// sud) part du milieu de la marche d'or, au sol ; les voitures, le public et la route sont au nord (sud négatif).
function rspPod(est, haut, sud) {
  var b = RALLYE.podiumBoite
  return [b[0] + 10.5 + (est || 0), b[1] + (haut || 0), b[5] - 4 + (sud || 0)]
}
// interfaces du mod atheria_hud 1.1.32 (les mêmes que le tournoi d'Angellow) ; un jeu plus ancien ignore ces paquets
function rspHud(p, o) {
  if (!p || typeof atheriaHud !== 'function' || (typeof atheriaLiveFaux === 'function' && atheriaLiveFaux(p))) return
  o.t = 'epreuve'; o.da = 'course'   // habillage propre au rallye (HUD 1.1.32 final) ; un HUD plus ancien ignore le champ
  atheriaHud(p, o)
}
function rspTemps(sec) { var s = Math.floor(sec % 60); return Math.floor(sec / 60) + ':' + (s < 10 ? '0' : '') + s }
function rspNomCourt(q, max) {
  var n = q.membres.join(', ')
  return n.length <= max ? n : q.membres[0] + ' +' + (q.membres.length - 1)
}
// Une couleur par équipage, la même partout (traînée, barre, classement) : [nom, 0xRRGGBB]. L'or reste à la tête de course.
var RSP_COULEURS = [['rouge', 0xE5383B], ['bleu', 0x2F80ED], ['vert', 0x27AE60], ['orange', 0xF2994A], ['violet', 0x9B51E0], ['cyan', 0x00C2D1],
  ['rose', 0xFF6FB5], ['citron', 0xC6E02F], ['blanc', 0xF2F2F2], ['turquoise', 0x1ABC9C], ['magenta', 0xD81B60], ['bleu nuit', 0x3D5AFE]]
function rspCouleurEquipage(q) { return RSP_COULEURS[(q.n - 1) % RSP_COULEURS.length] }
function rspHexa(c) { return '#' + ('00000' + c.toString(16)).slice(-6).toUpperCase() }
function rspCouleurPlace(k) { return k == 0 ? 'or' : k == 1 ? '#C9CED6' : k == 2 ? '#C98A4B' : 'gris' }
function rspRang(n) { return n + (n == 1 ? 'er' : 'e') }
// place du n-ième spectateur : trois rangs face au podium, à l'écart de la route
function rspPlacePublic(n) { return rspPod(-0.5 + (n % 11) * 1.4, 0, -12.6 - (Math.floor(n / 11) % 3) * 1.4) }
// pièce de décor droite dans le repère du monde : c = son coin bas, dec = décalage (pour tourner autour de c)
function rspBloc(server, c, bloc, ech, tags, plus, dec) {
  dec = dec || [0, 0, 0]
  rspCmd(server, 'summon minecraft:block_display ' + rspN(c[0]) + ' ' + rspN(c[1]) + ' ' + rspN(c[2]) + ' {block_state:{Name:"' + bloc + '"},' + (plus || '') +
    'transformation:{scale:[' + ech[0] + 'f,' + ech[1] + 'f,' + ech[2] + 'f],translation:[' + rspN(dec[0]) + 'f,' + rspN(dec[1]) + 'f,' + rspN(dec[2]) + 'f],left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f]},' +
    'brightness:{sky:15,block:15},view_range:3f,Tags:["atheria_live","' + RAL.marque + '"' + (tags || []).map(x => ',"' + x + '"').join('') + ']}')
}
function rspSelTrophee() { var c = rspPod(); return '@e[type=minecraft:block_display,tag=ral_trophee,tag=' + RAL.marque + ',x=' + Math.floor(c[0]) + ',y=' + (c[1] + 12) + ',z=' + Math.floor(c[2]) + ',distance=..24]' }

// Le décor du podium, posé une fois, quand le premier équipage approche de l'arrivée. Tout est en entités d'affichage
// (retirées avec la soirée), sauf les appuis invisibles des marches et les lumières : de vrais blocs, posés dans la
// boîte que la course a mise de côté au début et qu'elle rendra à la fin, ou au démarrage suivant après une coupure.
function rspPodiumDecor(server) {
  if (RAL.pod) return
  var level = server.overworld(), b = RALLYE.podiumBoite, M = RSPEC.podium.marches, noir = 'minecraft:black_concrete', blanc = 'minecraft:white_concrete', nb = 0
  var ok = server.persistentData.contains('atheria_rallye_ouv_' + RALLYE.ouvertures.indexOf(b))
  // sol plein et place libre sous chaque marche, sinon la cérémonie se tient au sol (mêmes places, sans marches)
  if (ok) M.forEach(m => { for (var a = -1; a <= 1; a++) for (var c = -1; c <= 0; c++) { var p = rspPod(m[0] + a, 0, c + 0.5); if (!rspPlein(level, p[0], p[1] - 1, p[2]) || rspPlein(level, p[0], p[1], p[2])) ok = false } })
  RAL.pod = { ok: ok ? 1 : 0, public: 0, pause: 0 }
  if (ok) {
    // appuis des marches : des blocs invisibles et incassables (de l'or posé là serait miné et emporté)
    M.forEach(m => { var p = rspPod(m[0] - 1.5, 0, -1); rspCmd(server, 'fill ' + p[0] + ' ' + p[1] + ' ' + p[2] + ' ' + (p[0] + 2) + ' ' + (p[1] + m[1] - 1) + ' ' + (p[2] + 1) + ' minecraft:barrier') })
    // de la lumière sur toute la pelouse : on y voit de nuit, et aucun infecté n'y apparaît
    for (var x = b[0] + 1; x <= b[3]; x += 3) for (var z = b[2] + 1; z <= b[5]; z += 3) rspCmd(server, 'setblock ' + x + ' ' + b[4] + ' ' + z + ' minecraft:light[level=15] keep')
    M.forEach((m, k) => {
      var p = rspPod(m[0] - 1.5, 0, -1)
      for (var a = 0; a < 3; a++) for (var h = 0; h < m[1]; h++) for (var c = 0; c < 2; c++) rspBloc(server, [p[0] + a, p[1] + h, p[2] + c], m[2], [1, 1, 1], ['ral_podium'])
      rspBloc(server, [p[0] - 0.04, p[1] + m[1], p[2] - 0.04], 'minecraft:smooth_quartz', [3.08, 0.06, 2.08], ['ral_podium'])
      // le rang se lit sans texte : 1, 2 ou 3 points sur la face avant
      for (var r = 0; r <= k; r++) rspBloc(server, [p[0] + 1.33 + (r - k / 2) * 0.6, p[1] + 0.33, p[2] - 0.05], noir, [0.34, 0.34, 0.06], ['ral_podium'])
    })
  }
  // la scène : plancher sombre, liseré à damier, tapis rouge vers les voitures
  var s0 = rspPod(-6, 0, -2.5)
  rspBloc(server, s0, noir, [12, 0.05, 4.4], ['ral_podium'])
  for (var k = 0; k < 12; k++) rspBloc(server, [s0[0] + k, s0[1], s0[2] - 0.5], k % 2 ? blanc : noir, [1, 0.07, 0.5], ['ral_podium'])
  rspBloc(server, rspPod(-1, 0, -6.2), 'minecraft:red_wool', [2, 0.04, 3.2], ['ral_podium'])
  // le fond : un mur sombre coiffé d'un bandeau à damier, deux piliers à lanterne
  var w0 = rspPod(-6, 0, 1.6)
  rspBloc(server, w0, noir, [12, 5.6, 0.3], ['ral_podium'])
  for (var r = 0; r < 2; r++) for (var k = 0; k < 12; k++) rspBloc(server, [w0[0] + k, w0[1] + 5.6 + r * 0.6, w0[2] - 0.02], (k + r) % 2 ? noir : blanc, [1, 0.6, 0.34], ['ral_podium'])
  ;[-6.45, 6].forEach(x => {
    rspBloc(server, rspPod(x, 0, 1.5), 'minecraft:polished_blackstone', [0.45, 7.2, 0.5], ['ral_podium'])
    rspBloc(server, rspPod(x - 0.22, 7.2, 1.3), 'minecraft:sea_lantern', [0.9, 0.45, 0.9], ['ral_podium'])
  })
  // un faisceau derrière chaque marche, couché tant que sa place n'est pas appelée (rspFaisceau le dresse)
  M.forEach((m, k) => {
    rspBloc(server, rspPod(m[0] - 0.6, 0, 1.02), 'minecraft:polished_blackstone', [1.2, 0.3, 0.56], ['ral_podium'])
    rspBloc(server, rspPod(m[0] - 0.25, 0.3, 1.05), m[2], [0.5, 0.02, 0.5], ['ral_fc' + k])
    rspBloc(server, rspPod(m[0] - 0.45, 0.3, 1.02), m[3], [0.9, 0.02, 0.56], ['ral_fv' + k])
  })
  // le trophée : toutes ses pièces sont posées sur le même axe et tournent ensemble (rspPodiumAnimer)
  var axe = rspPod(0, RSPEC.podium.tropheeHaut, 0)
  RSPEC.podium.trophee.forEach(t => rspBloc(server, axe, t[6], [t[3], t[4], t[5]], ['ral_trophee'], 'teleport_duration:22,', [t[0] - t[3] / 2, t[1], t[2] - t[5] / 2]))
  // la ligne d'arrivée, à damier, sous l'arche
  try {
    var ig = ralTrace().arrivee, demi = rspDemi(ig)
    for (var r = 0; r < 2; r++) for (var k = -demi; k < demi; k++) rspPiece(server, ig, k + 0.5, 0.01, r - 0.5, (k + r + 100) % 2 ? noir : blanc, [1, 0.04, 1], ['ral_ligne'])
  } catch (e) { console.error('[Atheria rallye] ligne d\'arrivée : ' + e) }
  // le public du podium : habitants de Coconi de part et d'autre, deux commissaires, une photographe
  var gr = RSPEC.groupes[4], vise = rspPod(0, 0, -2)
  ;[-9.3, 9.3].forEach((est, cote) => {
    for (var k = 0; k < 5; k++) {
      var c = rspPod(est, 0, -7 + k * 1.8), y = rspSol(level, c[0], c[2], c[1])
      if (y == null) continue
      rspPnj(server, [Math.floor(c[0]) + 0.5, y, Math.floor(c[2]) + 0.5], Math.atan2(-(vise[0] - c[0]), vise[2] - c[2]) * 180 / Math.PI, gr.peaux[(k + cote * 5) % gr.peaux.length], gr.nom, ['ral_public', 'ral_g4', 'ral_v' + ((k + cote) % 4)])
      nb++
    }
  })
  // les commissaires au pied des piliers, la photographe devant le public de l'ouest : hors des places où les équipages
  // attendent et hors des lignes de vue du film (rspPlansPodium)
  ;[-7, 7].forEach((est, k) => rspPnj(server, rspPod(est, 0, -0.6), 180, RSPEC.commissaires[2 + k], 'Commissaire de course', ['ral_commissaire', 'ral_g4', 'ral_v' + k]))
  var ph = rspPod(-7.8, 0, -2.6)
  rspPnj(server, ph, Math.atan2(-(vise[0] - ph[0]), vise[2] - ph[2]) * 180 / Math.PI, 'voyageur_02_marcheuse', 'Photographe', ['ral_photographe'])
  console.info('[Atheria rallye] podium posé' + (ok ? '' : ' SANS marches (boîte non mise de côté, ou sol occupé)') + ', ' + nb + ' spectateurs')
}

function rspFaisceau(server, k, haut) {
  ;[['ral_fc' + k, 0.5, 0.5], ['ral_fv' + k, 0.9, 0.56]].forEach(x => rspCmd(server, 'execute as @e[type=minecraft:block_display,tag=' + x[0] + ',tag=' + RAL.marque + '] run data merge entity @s {start_interpolation:0,interpolation_duration:30,transformation:{scale:[' + x[1] + 'f,' + haut + 'f,' + x[2] + 'f]}}'))
}

// Jets d'étincelles de scène au bord avant du plancher, pendant `sec` secondes : des particules lancées droit vers le
// haut (5 à 7 blocs), aucune entité. `ests` = les places des jets le long du bord.
function rspJets(server, ests, sec) {
  for (var i = 0; i < sec * 10; i++) server.scheduleInTicks(i * 2, () => {
    if (!RAL.on || !RAL.pod) return
    ests.forEach(est => {
      var c = rspPod(est, 0.2, -2.8)
      for (var j = 0; j < 3; j++) rspCmd(server, 'particle minecraft:firework ' + rspN(c[0]) + ' ' + rspN(c[1]) + ' ' + rspN(c[2]) + ' ' + rspN((Math.random() - 0.5) * 0.14) + ' 1 ' + rspN((Math.random() - 0.5) * 0.14) + ' ' + rspN(0.5 + Math.random() * 0.25) + ' 0 force')
    })
  })
}

// Gerbe de scène en un point c : pendant `sec` secondes, `n` particules toutes les 2 ticks, lancées vers le haut dans un
// éventail de demi-angle `ouv` (radians, dans le plan est-haut), à la vitesse `vit` (à 25 % près). Aucune entité.
function rspGerbe(server, c, particule, sec, n, ouv, vit) {
  for (var i = 0; i < sec * 10; i++) server.scheduleInTicks(i * 2, () => {
    if (!RAL.on || !RAL.pod) return
    for (var j = 0; j < n; j++) {
      var a = (Math.random() * 2 - 1) * ouv
      rspCmd(server, 'particle ' + particule + ' ' + rspN(c[0]) + ' ' + rspN(c[1]) + ' ' + rspN(c[2]) + ' ' + rspN(Math.sin(a)) + ' ' + rspN(Math.cos(a)) + ' ' + rspN((Math.random() - 0.5) * 0.2) + ' ' + rspN(vit * (0.75 + Math.random() * 0.5)) + ' 0 force')
    }
  })
}

// Infectés venus d'eux-mêmes près du podium : retirés sans bruit (les équipages attendent là, puis regardent le film).
// Tout ce qui porte une étiquette (soirée, quête, boss) est laissé.
function rspBalayer(server) {
  var c = rspPod(), n = 0
  server.overworld().getEntities().forEach(e => {
    try { if (e.isMonster() && e.isAlive() && e.tags.isEmpty() && (e.x - c[0]) * (e.x - c[0]) + (e.z - c[2]) * (e.z - c[2]) < 1600) { e.discard(); n++ } } catch (x) { }
  })
  return n
}

// Chaque seconde, de la pose du décor à la fin de la soirée.
function rspPodiumAnimer(server, s) {
  var d = RAL.pod
  if (!d) return
  // le trophée tourne d'un quinzième de tour par seconde ; le jeu de chaque joueur lisse le mouvement
  if (s >= (d.pause || 0)) rspCmd(server, 'execute as ' + rspSelTrophee() + ' at @s run tp @s ~ ~ ~ ~24 ~')
  if (s % 6 == 2) rspCmd(server, 'execute as @e[tag=ral_photographe,tag=' + RAL.marque + '] run atheria_emote @s sp_prendre_photo 60')
  if (s % 4 == 0 && RAL.arrivees > 0) rspBalayer(server)
}

// Six secondes après son arrivée, un équipage descend : un film court l'amène devant le podium, sa voiture aussi s'il
// est dans les 3 premiers. Rend vrai si la voiture est gardée (la course ne la retire pas). Sans équipage (appel de la
// cérémonie), seule la voiture est garée.
function rspGarer(server, q, v, enLigne) {
  var d = RAL.pod
  if (!d) return false
  var level = server.overworld(), g = RSPEC.podium.garage[q.place - 1], garee = false
  if (g && v != null) {
    var c = rspPod(g[0], 0.6, g[1])
    rmtsPlacer(v, c[0], c[1], c[2], g[2])
    try { rmtsPhares(v, true); rmtsPortes(v, true); rmtsCouper(v) } catch (e) { }
    rspCmd(server, 'particle minecraft:poof ' + rspN(c[0]) + ' ' + rspN(c[1] + 0.4) + ' ' + rspN(c[2]) + ' 1.2 0.4 1.6 0.02 30 force')
    garee = true
  }
  if (!enLigne.length) return garee
  // la caméra part de l'est, loin de l'arche : les fusées de l'équipage suivant éclataient devant l'objectif
  var plan = rspTrajet(level, [0, 1.5].map(e => ({ pts: [rspPod(4.5, 3.6 + e, -19), rspPod(2.6, 4.4 + e, -14.5), rspPod(0.9, 5.2 + e, -11)], regard: rspPod(0, 4.2, -2) })))
  var texte = 'Arrivée : ' + rspRang(q.place) + ' en ' + ralChrono(q.fini) + '. Le podium commence quand tous les équipages sont là.'
  var pas = enLigne.length > 1 ? Math.min(1.1, 2.2 / (enLigne.length - 1)) : 0, arche = rspPod(-4, 0, -23.5)
  enLigne.forEach((p, j) => {
    // les 3 premiers attendent devant leur marche, les autres dans les rangs du public ; tous tournés vers l'arche, pour
    // voir arriver les suivants (le film vient de leur montrer le podium, et la cérémonie les retournera vers lui)
    var c = g ? rspPod(RSPEC.podium.marches[q.place - 1][0] + (j - (enLigne.length - 1) / 2) * pas, 0, -5) : rspPlacePublic(d.public++)
    rspCmd(server, 'tp ' + p.username + ' ' + rspN(c[0]) + ' ' + c[1] + ' ' + rspN(c[2]) + ' ' + rspN(Math.atan2(-(arche[0] - c[0]), arche[2] - c[2]) * 180 / Math.PI) + ' -4')
    var f = rspFilm()
    f.plan(3.6, plan.pts, plan.regard)
    f.ev.push({ t: 0.4, texte: texte, duree: 3.0 })
    f.retour(p)
    rspLancer(p, f)
  })
  return garee
}

// En attendant le podium, les équipages arrivés lisent en haut leur place et le temps qui reste aux autres, et à droite
// le classement des arrivées, tenu à jour.
function rspAttente(server, s, rangs) {
  var arrives = rangs.filter(q => q.fini)
  if (!arrives.length) return
  var enCourse = rangs.length - arrives.length
  arrives.forEach((q, k) => {
    if (!q.rangee) return   // encore à bord : c'est la bannière d'arrivée qui est à l'écran
    var l = arrives.map((x, i) => ({ r: '' + x.place, c: rspCouleurPlace(x.place - 1), n: rspNomCourt(x, 20), d: rspTemps(x.fini), moi: i == k }))
    var barre = { q: 'barre', jeu: 'Rallye de la RN1', rang: rspRang(q.place), total: RALLYE.apresPremierSec, derriere: 'Ton temps : ' + rspTemps(q.fini),
      devant: enCourse ? enCourse + ' en course' : 'Tous arrivés', obj: enCourse ? 'Podium quand tous sont là, ou à 0:00' : 'Le podium commence' }
    if (enCourse) barre.reste = Math.max(0, RALLYE.apresPremierSec - (s - RAL.premierFini))
    ralEnLigne(server, q).forEach(p => {
      rspHud(p, barre)
      rspHud(p, { q: 'classement', titre: 'Arrivées', mode: 'complet', l: l })
    })
  })
}

// Les plans du film de la cérémonie, les mêmes pour tous. Mêmes règles que le film de la grille : point visé en l'air,
// à moins de 48 blocs, sans bloc ni personnage sur la ligne de vue.
function rspPlansPodium(level) {
  var M = RSPEC.podium.marches
  // la grue : de l'arche d'arrivée, par-dessus les voitures, vers le podium
  var grue = rspTrajet(level, [0, 2, 4].map(e => ({ pts: [rspPod(-3, 16 + e, -29), rspPod(-2, 11.5 + e, -23), rspPod(-1, 8 + e, -17.5)], regard: rspPod(0, 4.5, -4) })))
  var marche = M.map((m, k) => {
    // les vainqueurs : de face, d'en bas, le trophée qui descend au-dessus d'eux
    if (k == 0) return rspTrajet(level, [0, 0.8].map(e => ({ pts: [rspPod(0, 1.2 + e, -5.6), rspPod(0, 1.9 + e, -3.9)], regard: rspPod(0, 4.4, -1.6) })))
    // les suivants : de trois quarts face, la caméra avance vers leur marche, le mur sombre du fond derrière eux
    var c = m[0] > 0 ? 1 : -1
    return rspTrajet(level, [0, 0.8].map(e => ({ pts: [rspPod(m[0] + c * 4.2, m[1] + 1.6 + e, -8.2), rspPod(m[0] + c * 2, m[1] + 1.5 + e, -5.6)], regard: rspPod(m[0], m[1] + 1.1, -1.4) })))
  })
  // l'affiche des vainqueurs : le titre du film couvre l'image de 19 % à 68 % de sa hauteur, alors la caméra vise haut
  // et les vainqueurs tiennent entre 72 % et 89 %, sous le titre ; le mur et le ciel sont derrière lui
  var affiche = rspTrajet(level, [0, 1].map(e => ({ pts: [rspPod(0, 3 + e, -12.2), rspPod(0, 2.7 + e, -10.4)], regard: rspPod(0, 8 + e, -1.6) })))
  // le tour d'honneur : un arc devant le podium, les voitures et le public dans l'image
  var tour = rspTrajet(level, [0, 2].map(e => ({ pts: [rspPod(11, 5.5 + e, -15), rspPod(0, 7 + e, -17.5), rspPod(-11, 5.5 + e, -15)], regard: rspPod(0, 3.5, -3) })))
  return { grue: grue, marche: marche, affiche: affiche, tour: tour }
}

// L'écran des résultats (plein cadre, il se ferme seul) : une ligne par équipage classé, la sienne surlignée.
function rspTableau(ctx, l, p, duree) {
  var t = ralTrace(), km = ('' + Math.round(t.s[t.arrivee] / 100) / 10).replace('.', ','), nbFinis = l.filter(q => q.fini).length, premier = l.length && l[0].fini ? l[0].fini : 0
  var lignes = l.slice(0, 16).map((q, k) => ({
    r: '' + (k + 1), c: rspCouleurPlace(q.fini ? k : 9), n: rspNomCourt(q, 26), moi: q.membres.indexOf('' + p.username) >= 0,
    v: q.fini ? rspTemps(q.fini) : ('' + Math.round(t.s[Math.max(0, Math.min(t.n - 1, q.idx))] / 100) / 10).replace('.', ',') + ' km',
    e: q.fini ? (k && premier ? '+' + rspTemps(q.fini - premier) : '') : 'non arrivé'
  }))
  var rang = -1
  ;(ctx.d.podium || []).forEach((g, i) => { if (g.indexOf('' + p.username) >= 0) rang = i })
  var mien = l.filter(q => q.membres.indexOf('' + p.username) >= 0).length > 0
  var recompense = rang >= 0 ? rspRang(rang + 1) + ' : ' + LIVE.points[rang] + ' points d\'honneur et ' + LIVE.bonsPresence + ' bons CAF' : mien ? LIVE.bonsPresence + ' bons CAF pour ta participation' : ''
  rspHud(p, { q: 'resultats', titre: 'Rallye de la RN1', sous: 'Côte nord · Longoni · Sud · ' + km + ' km · ' + nbFinis + ' sur ' + RAL.voitures.filter(q => q.membres.length).length + ' à l\'arrivée',
    colonnes: ['Rang', 'Équipage', 'Temps', 'Écart'], l: lignes, recompense: recompense, duree: duree })
}

// La course est finie. Tous les équipages classés sont réunis au podium : les 3 premiers arrivés sur leur marche, les
// autres face à eux. Le film appelle le 3e, le 2e puis le vainqueur ; l'écran des résultats le suit. Rend la durée du tout.
function rspPodium(ctx, l) {
  var server = ctx.server, level = server.overworld(), M = RSPEC.podium.marches, tableau = RSPEC.podium.tableau
  RAL.voitures.forEach(q => rspBarreRetirer(server, q))
  var finis = l.filter(q => q.fini && !q.abandon).slice(0, 3), tous = l.filter(q => !q.abandon)
  var envoyerTableau = (p, apres) => [0, 30].forEach(plus => server.scheduleInTicks(apres + plus, () => {
    // envoyé deux fois : si le film de ce joueur finit en retard, le premier envoi est refusé par son écran de film
    try { if (RAL.on && RAL.phase == 'podium' && ralValide(p)) rspTableau(ctx, l, p, Math.max(4, Math.round(tableau - plus / 20))) } catch (e) { console.error('[Atheria rallye] résultats de ' + p.username + ' : ' + e) }
  }))
  // personne à l'arrivée : pas de cérémonie, chacun lit le classement là où il s'est arrêté
  if (!finis.length) {
    tous.forEach(q => ralEnLigne(server, q).forEach(p => envoyerTableau(p, 20)))
    return tableau + 1
  }
  if (!RAL.pod) rspPodiumDecor(server)   // personne n'était passé assez près de l'arrivée pour le faire poser
  var d = RAL.pod, n = finis.length, rangPublic = 0
  // le ralenti du plus beau dépassement (lot 7) ouvre le film : o secondes avant le podium, chacun y est ramené à « retour »
  var ral = null
  try { if (typeof rraPreparer === 'function') ral = rraPreparer(server, l) } catch (e) { console.error('[Atheria rallye] ralenti : ' + e) }
  var o = ral ? ral.duree : 0
  // tout le monde descend ; les voitures restées sur la route sont retirées (celles du podium restent garées)
  tous.forEach(q => {
    var enLigne = ralEnLigne(server, q), k = finis.indexOf(q)
    enLigne.forEach(p => { rmtsFaireDescendre(p); try { if (typeof ralBonusNettoyer === 'function') ralBonusNettoyer(p) } catch (e) { } })
    if (!q.rangee) {
      q.rangee = true
      var garee = false
      try { if (q.fini) garee = rspGarer(server, q, ralV(server, q), []) } catch (e) { console.error('[Atheria rallye] voiture au podium : ' + e) }
      if (!garee) ralRetirerVoiture(server, q)
    }
    q.cer = 1   // la course protège ces joueurs jusqu'à la fin, même sans voiture
    enLigne.forEach((p, j) => {
      var c = k < 0 ? rspPlacePublic(rangPublic++) : rspPod(M[k][0] + (enLigne.length > 1 ? (j % 2 ? 0.7 : -0.7) : 0), d.ok ? M[k][1] : 0, enLigne.length > 2 ? (j < 2 ? -0.55 : 0.45) : -0.1)
      var tp = 'tp ' + p.username + ' ' + rspN(c[0]) + ' ' + c[1] + ' ' + rspN(c[2]) + ' ' + (k < 0 ? 0 : 180) + ' 0'
      if (ral) server.scheduleInTicks(Math.round((1.2 + ral.retour) * 20), () => { if (RAL.on && RAL.phase == 'podium') rspCmd(server, tp) })
      else rspCmd(server, tp)
    })
  })
  // le film : les mêmes plans et les mêmes temps pour tous ; seul le retour dans les yeux change
  var plans = rspPlansPodium(level), T = [], t = o + 4.6
  for (var k = n - 1; k >= 1; k--) { T[k] = t; t += 4.4 }
  T[0] = t
  var tAffiche = t + 3, tTour = t + 7.6, noms = finis[0].membres.join(' et '), nbFinis = l.filter(q => q.fini).length
  var titre = noms.length <= 26 ? noms.toUpperCase() : 'ÉQUIPAGE N° ' + finis[0].n
  var duree = 0, c0 = rspPod(), r2 = RSPEC.filmPodiumRayon * RSPEC.filmPodiumRayon, vus = []
  server.players.forEach(p => {
    if (!ralValide(p) || (p.x - c0[0]) * (p.x - c0[0]) + (p.z - c0[2]) * (p.z - c0[2]) > r2) return
    vus.push(p)
    var f = rspFilm()
    f.debutNoir = true   // les joueurs viennent d'être déplacés : l'image s'ouvre sur le podium (ou sur le ralenti)
    if (ral) ral.filmer(f)
    f.plan(4.6, plans.grue.pts, plans.grue.regard)
    f.ev.push({ t: lcR(o + 0.25), son: 'minecraft:event.raid.horn', volume: 30, hauteur: 1.1 })   // 30 au plus : l'intro de la musique démarre
    f.ev.push({ t: lcR(o + 0.7), titre: 'LE PODIUM', sur_titre: 'Rallye de la RN1 · carrefour de Coconi', sous_titre: nbFinis + (nbFinis > 1 ? ' équipages à l\'arrivée' : ' équipage à l\'arrivée'), style: 'choc', duree: 3.4 })
    for (var k = n - 1; k >= 1; k--) {
      f.plan(4.4, plans.marche[k].pts, plans.marche[k].regard)
      f.ev.push({ t: T[k] + 0.45, son: 'minecraft:block.beacon.activate', volume: 0.8, hauteur: 1.3 })
      f.ev.push({ t: T[k] + 0.5, texte: 'PAF, haut-parleur : ' + rspRang(k + 1) + ' place, l\'équipage n° ' + finis[k].n + '. ' + finis[k].membres.join(' et ') + ', en ' + ralChrono(finis[k].fini) + '.', duree: 3.6 })
    }
    // les vainqueurs en 2 plans : d'en bas pendant que le trophée descend, puis l'affiche, où le titre ne cache personne
    // (le film rétrécit le sous-titre à la largeur du titre : sous un nom court, il est raccourci pour rester lisible)
    f.plan(3, plans.marche[0].pts, plans.marche[0].regard)
    f.ev.push({ t: T[0] + 0.4, texte: 'PAF, haut-parleur : et les vainqueurs du rallye de la RN1, l\'équipage n° ' + finis[0].n + '.', duree: 2.3 })
    f.plan(4.6, plans.affiche.pts, plans.affiche.regard)
    f.ev.push({ t: tAffiche + 0.3, titre: titre, sur_titre: finis[0].membres.length > 1 ? 'Vainqueurs du rallye de la RN1' : 'Vainqueur du rallye de la RN1', sous_titre: (titre.length >= 10 ? 'Longoni · Coconi en ' : 'en ') + ralChrono(finis[0].fini), style: 'choc', duree: 4 })
    f.ev.push({ t: tAffiche + 0.45, son: 'minecraft:ui.toast.challenge_complete', volume: 0.9, hauteur: 0.9 })
    f.plan(6.4, plans.tour.pts, plans.tour.regard)
    f.ev.push({ t: tTour + 0.6, texte: 'PAF, haut-parleur : merci à tous les équipages. La RN1 est rendue à la circulation.', duree: 4.8 })
    // sur une marche, le retour en douceur vers les yeux traverserait le mur du fond (du décor sans matière) : l'image
    // se ferme et s'ouvre sur la vue du joueur ; dans le public, le retour en douceur est gardé
    if (finis.some(q => q.membres.indexOf('' + p.username) >= 0)) f.noir(); else f.retour(p)
    var vu = rspLancer(p, f)
    if (vu && f.t > duree) duree = f.t
    envoyerTableau(p, vu ? Math.round((1.2 + f.t) * 20) + 8 : 40)
    // Musique du podium (client_scripts/atheria_sons.js) : l'intro repart pour que sa chute tombe sur les vainqueurs,
    // r secondes après cet envoi ; le dernier coup du morceau part à la fin du film.
    ralMusique(p, 'rallye_podium', 1.2 + T[0])
    server.scheduleInTicks(Math.round((1.2 + f.t) * 20), () => { if (RAL.on && RAL.phase == 'podium' && ralValide(p)) ralMusique(p, 'rallye_podium_fin') })
  })
  if (ral) ral.demarrer(vus)
  // pendant le film, sur le terrain : chaque action tombe sur son plan (le film commence 1,2 s après son envoi)
  var a = (sec, fn) => server.scheduleInTicks(Math.round((1.2 + sec) * 20), () => { try { if (RAL.on && RAL.phase == 'podium') fn() } catch (e) { console.error('[Atheria rallye] cérémonie : ' + e) } })
  var geste = (k, emotes) => ralEnLigne(server, finis[k]).forEach(p => { try { if (typeof atheriaEmoteJouer === 'function') atheriaEmoteJouer(p, emotes[Math.floor(Math.random() * emotes.length)], 110, 0) } catch (e) { } })
  // la signature sonore de la place (fil des sons, catégorie Ambiance : la musique continue), chez chaque spectateur du film
  var signal = k => {
    var s = 'podium_rallye_' + (k + 1), nb = 0
    vus.forEach(p => { try { if (ralValide(p)) { p.sendData('atheria_signal', { s: s }); nb++ } } catch (e) { } })
    console.info('[Atheria rallye] podium : ' + s + ' envoyé à ' + nb + ' joueur(s)')
  }
  // la couleur de l'équipage (celle de sa traînée et de sa barre) : une nappe de poudre à ses pieds quand il est appelé, et ses fusées
  var teinte = k => {
    var c = rspCouleurEquipage(finis[k])[1], p = rspPod(M[k][0], (d.ok ? M[k][1] : 0) + 0.3, -0.1)
    rspCmd(server, 'particle minecraft:dust{color:[' + rspN((c >> 16 & 255) / 255) + ',' + rspN((c >> 8 & 255) / 255) + ',' + rspN((c & 255) / 255) + '],scale:2.5} ' + rspN(p[0]) + ' ' + rspN(p[1]) + ' ' + rspN(p[2]) + ' 1.1 0.15 0.5 0 60 force')
  }
  // le trophée attend là-haut, hors de l'image, et descend pour les vainqueurs
  d.pause = RAL.s + Math.ceil(1.2 + T[0]) + 4
  rspCmd(server, 'execute as ' + rspSelTrophee() + ' at @s run tp @s ~ ~14 ~')
  // Une mise en scène par place, de plus en plus forte (Mika 25/12 : « une de chaque pour mettre en valeur le
  // positionnement »), dans le style de la course : le 3e a une gerbe de flammes cuivrées en éventail derrière sa marche,
  // le 2e deux fontaines d'étincelles argentées qui encadrent la sienne, le 1er le trophée, le drapeau à damier en fusées
  // noir et blanc, une pluie de confettis dorés, puis au tour d'honneur les appels de phares et les klaxons des voitures.
  // Chaque place a aussi son geste, sa part du public qui exulte et sa signature sonore.
  var appel = (k, gestes, foule) => { rspFaisceau(server, k, M[k][4]); geste(k, gestes); rspGesteGroupe(server, 4, 'joie', foule); teinte(k); signal(k) }
  var hautMarche = k => d.ok ? M[k][1] : 0
  if (n >= 3) a(T[2] + 0.5, () => {
    appel(2, ['sp_faire_signe'], 0.5)
    var c = rspPod(M[2][0], hautMarche(2) + 0.2, 1.3)
    rspGerbe(server, c, 'minecraft:flame', 1.6, 4, 1.1, 0.3)
    rspCmd(server, 'particle minecraft:lava ' + rspN(c[0]) + ' ' + rspN(c[1] + 0.4) + ' ' + rspN(c[2]) + ' 0.6 0.2 0.2 0 10 force')
    rspFusee(server, rspPod(M[2][0], 1, 3.4), [13467442, rspCouleurEquipage(finis[2])[1]], 'burst', 16)
  })
  if (n >= 2) a(T[1] + 0.5, () => {
    appel(1, ['sp_bras_tendus'], 0.8)
    ;[-1.75, 1.75].forEach(x => {
      var c = rspPod(M[1][0] + x, 0.1, -0.85)
      rspGerbe(server, c, 'minecraft:firework', 3, 3, 0.08, 0.72)
      rspGerbe(server, c, 'minecraft:end_rod', 3, 1, 0.15, 0.25)
    })
    ;[-1.2, 1.2].forEach(x => rspFusee(server, rspPod(M[1][0] + x, 1, 3.4), [12632256, rspCouleurEquipage(finis[1])[1]], 'star', 18))
  })
  a(T[0] + 0.3, () => {
    var c = rspPod(0, RSPEC.podium.tropheeHaut + 1.4, 0)
    rspFaisceau(server, 0, M[0][4])
    teinte(0)
    signal(0)
    // le drapeau à damier : une salve de 4 fusées noir et blanc derrière le mur
    ;[-4.5, -1.5, 1.5, 4.5].forEach((x, j) => server.scheduleInTicks(j * 3, () => rspFusee(server, rspPod(x, 1, 3.4), [1973019, 15790320], 'large_ball', 20 + j * 2)))
    rspCmd(server, 'execute as ' + rspSelTrophee() + ' run data merge entity @s {teleport_duration:50}')
    rspCmd(server, 'execute as ' + rspSelTrophee() + ' at @s run tp @s ~ ~-14 ~ ~120 ~')
    rspCmd(server, 'particle minecraft:flash ' + rspN(c[0]) + ' ' + rspN(c[1]) + ' ' + rspN(c[2]) + ' 0 0 0 0 1 force')
    rspSon(server, c, 'minecraft:item.goat_horn.sound.1', 120, 1.4, 1)
    geste(0, ['victoire', 'victoire_2'])
    rspGesteGroupe(server, 4, 'joie', 1)
    rspJets(server, [-5.6, -1.6, 1.6, 5.6], 2.6)
  })
  var trophee = (duree, dy) => {
    rspCmd(server, 'execute as ' + rspSelTrophee() + ' run data merge entity @s {teleport_duration:' + duree + '}')
    if (dy) rspCmd(server, 'execute as ' + rspSelTrophee() + ' at @s run tp @s ~ ~' + dy + ' ~')
  }
  a(tAffiche, () => trophee(8, 6))
  a(tAffiche + 0.6, () => { trophee(22, 0); geste(0, ['victoire', 'victoire_2']); rspJets(server, [-5.6, -1.6, 1.6, 5.6], 3.4) })
  a(tTour - 0.1, () => trophee(8, -6))
  a(tTour + 0.5, () => trophee(22, 0))
  // la pluie de confettis dorés sur les vainqueurs, puis le bouquet pendant le tour d'honneur (or, leur couleur, damier)
  var papiers = ['gold_block', 'yellow_concrete_powder', 'gold_block', 'white_concrete_powder']
  for (var k = 0; k < 10; k++) (kk => a(T[0] + 0.9 + kk * 0.6, () => {
    var c = rspPod(0, 8.5, -0.8)
    rspCmd(server, 'particle minecraft:falling_dust{block_state:{Name:"minecraft:' + papiers[kk % papiers.length] + '"}} ' + rspN(c[0]) + ' ' + rspN(c[1]) + ' ' + rspN(c[2]) + ' 3.2 0.3 1.4 0 55 force')
  }))(k)
  for (var k = 0; k < 14; k++) (kk => a(tTour + 0.3 + kk * 0.4, () => {
    rspFusee(server, rspPod((kk * 5 % 7 - 3) * 2, 1, 3.6 + kk % 2 * 1.6), kk % 3 == 0 ? [16766720, 16777215] : kk % 3 == 1 ? [rspCouleurEquipage(finis[0])[1], 16766720] : [1973019, 15790320], kk % 2 ? 'star' : 'large_ball', 18 + kk % 4 * 3)
    if (kk % 5 == 0) { rspGesteGroupe(server, 4, 'joie', 1); for (var j = 0; j < n; j++) geste(j, j ? ['sp_applaudir', 'sp_faire_signe'] : ['victoire', 'victoire_2']) }
  }))(k)
  // le tour d'honneur passe devant les voitures du podium, nez vers la caméra : 3 appels de phares et 3 coups de klaxon
  // shortcut: seules l'Evija et la Citadel ont un klaxon dans le pack de voitures ; les autres saluent des phares seulement
  var saluer = eteints => finis.forEach(q => { try { var v = ralV(server, q); if (v != null) { rmtsPhares(v, !eteints); rmtsVar(v, 'horn').setTo(eteints ? 1 : 0, true) } } catch (e) { } })
  for (var k = 0; k < 6; k++) (kk => a(tTour + 0.8 + kk * 0.3, () => saluer(kk % 2 == 0)))(k)
  return (duree ? 1.2 + duree : 2) + 0.4 + tableau
}

// Chaque seconde de la cérémonie.
function rspPodiumSeconde(ctx, s) {
  rspPodiumAnimer(ctx.server, s)
  if (s % 5 == 1) rspGesteGroupe(ctx.server, 4, 'joie', 0.8)
}

function rspFin(server) {
  try {
    server.runCommandSilent('bossbar remove atheria:ral_depart')
    ;(RAL.voitures || []).forEach(q => { server.runCommandSilent('bossbar remove atheria:ral_q' + q.n); server.runCommandSilent('tag @a[tag=ral_q' + q.n + '] remove ral_q' + q.n) })
  } catch (e) { console.error('[Atheria rallye] retrait des barres : ' + e) }
  // barre d'attente, classement, écran des résultats encore ouvert : tout est retiré
  try { server.players.forEach(p => rspHud(p, { q: 'fin' })) } catch (e) { console.error('[Atheria rallye] retrait des interfaces : ' + e) }
}

// Connexion : une étiquette de barre restée d'une course précédente est retirée (le joueur s'était déconnecté en course).
PlayerEvents.loggedIn(event => {
  var p = event.player, nom = p.username
  p.server.scheduleInTicks(80, () => {
    var q = p.server.playerList.getPlayerByName(nom)
    if (q == null || (RAL.on && ralDe(nom))) return
    var vieux = []
    q.tags.forEach(x => { x = '' + x; if (x.indexOf('ral_q') == 0) vieux.push(x) })
    vieux.forEach(x => q.removeTag(x))
  })
})
