// Atheria - le grand spectacle du tournoi d'Angellow (Mika 24/12 : « très animé, très visuel avec des cinématiques,
// des interfaces et de l'innovation », puis « assez atypique sur Minecraft » et « le plus intuitif possible »).
// Lot 1, les films (mod Récit, joués par le serveur, rien à télécharger) : ouverture de la soirée, présentation de
// chaque jeu (avec les équipes alignées sur l'avenue), compte à rebours d'Angellow, coup final, joueur du match, podium.
// Appelé par atheria_live_tournoi.js (gardes « typeof tns… ») : sans ce fichier, le tournoi se joue sans films.
// Règles de Récit (rallye, attaque du district) : le point visé est en l'air, à moins de 48 blocs, sans bloc sur la
// ligne de vue, sinon la caméra saute ; un plan qui traverse un bloc est remplacé par une variante libre (tnsTrajet).
var TNS = {
  scene: [157.5, 65, 152.5],          // Angellow au pied du château d'eau
  pod: { x: 150, z: 140 },             // podium : marche du 1er x 149..151, z 140..141 (place nord, dégagée de x 142 à 164, z 138 à 147)
  // plans de présentation par jeu : variantes [points de caméra], point regardé
  plans: {
    course: { v: [[[122, 86, 145], [134, 82, 150]], [[124.3, 87, 147], [129.9, 85, 149.1]]], r: [160, 67, 160], quoi: 'Toute la ville' },
    point: { v: [[[146, 75, 139], [151, 72, 143]], [[146, 82, 136], [151, 78, 141]]], r: [159.5, 66, 150.5], quoi: 'Première zone : la place du château d\'eau' },
    cholera: { v: [[[118, 70, 160], [134, 69.5, 160]], [[130, 71.5, 160], [136, 69.5, 160]]], r: [150, 66.5, 160], quoi: 'Le patient zéro peut être n\'importe qui' },
    sabotage: { v: [[[147, 82, 119], [147, 80, 113]], [[147, 86, 119], [147, 84, 113]]], r: [147, 76, 101], quoi: 'Site A : l\'entrepôt nord. Site B : l\'entrepôt sud' },
    papiers: { v: [[[176, 73, 171], [170, 70, 166]], [[178, 80, 174], [172, 76, 168]]], r: [160, 66, 160], quoi: 'Ramasse les papiers CAF de ta victime' },
    puff: { v: [[[173, 68.6, 160.5], [166.5, 67.8, 160.5]], [[146, 68.6, 160.5], [152.5, 67.8, 160.5]], [[171, 71, 167], [164, 68, 163]]], r: [159.5, 66.5, 160.5],   // entre les pieds du château d'eau, par l'avenue
    quoi: 'Le Puff doré attend sur la place' },
    zone: { v: [[[160, 94, 124], [160, 92, 130]], [[151.8, 100, 137.4], [153.8, 98, 143.1]]], r: [160, 66, 160], quoi: 'Le nuage de spores se resserre en 4 temps' },
    finale: { v: [[[160, 73, 176], [160, 70.5, 170]], [[160, 78, 178], [160, 74, 172]]], r: [160, 66, 160], quoi: 'Le duel d\'Angellow' }
  },
  // alignement des équipes sur l'avenue : les rouges au nord, les bleus au sud, face à face
  // (rangées libres relevées sur les 16 morceaux de l'arène : z 156 et z 164, x 134 à 155)
  rangs: { a: { x0: 134, z: 156.5, face: [0, 1] }, b: { x0: 134, z: 164.5, face: [0, -1] } },
  ouverture: 26, jeu: 11, equipes: 4.5, final: 3.5, mvp: 6
}

function tnsR(v) { return Math.round(v * 100) / 100 }
function tnsFilm() {
  var f = { plans: [], ev: [], t: 0 }
  f.coupe = () => { if (f.plans.length) { f.ev.push({ t: tnsR(f.t - 0.3), fondu: 'fermeture', duree: 0.3 }); f.ev.push({ t: tnsR(f.t), fondu: 'ouverture', duree: 0.4 }) } }
  f.plan = (duree, pts, regard, extra) => {
    f.coupe()
    var pl = { duree: duree, doux: true, points: pts.map(q => ({ pos: [tnsR(q[0]), tnsR(q[1]), tnsR(q[2])] })) }
    if (regard) pl.regard = [tnsR(regard[0]), tnsR(regard[1]), tnsR(regard[2])]
    if (extra) Object.keys(extra).forEach(k => pl[k] = extra[k])
    f.plans.push(pl); f.t += duree
    return f
  }
  f.texte = (t, texte, duree) => { f.ev.push({ t: tnsR(t), texte: texte, duree: duree }); return f }
  f.titre = (t, titre, sur, sous, duree) => { f.ev.push({ t: tnsR(t), titre: titre, sur_titre: sur || '', sous_titre: sous || '', style: 'choc', duree: duree }); return f }
  f.son = (t, son, volume, hauteur) => { f.ev.push({ t: tnsR(t), son: son, volume: volume || 1, hauteur: hauteur || 1 }); return f }
  // fin au noir : chacun se retrouve ensuite à sa place de jeu (ou à la vue des spectateurs)
  f.noir = () => { f.ev.push({ t: tnsR(f.t - 0.5), fondu: 'fermeture', duree: 0.45 }); return f }
  f.json = () => JSON.stringify({ _aide: 'Film du tournoi d\'Angellow, calculé par kubejs/server_scripts/atheria_tournoi_spectacle.js',
    passable: 'jamais', origine: [0, 0, 0], attente: 0, entree: 1.0, bandes: true, debut_noir: false, eviter_sol: false,
    montrer_joueur: true, plans: f.plans, evenements: f.ev })
  return f
}

// la cible reste visible depuis chaque point du trajet (tous les blocs), pas seulement depuis l'arrivée :
// un pied du château d'eau passait devant le champion au milieu d'un plan du podium (film du PC, 25/12)
function tnsVoit(level, pts, regard) {
  for (var j = 0; j + 1 < pts.length; j++) {
    var a = pts[j], b = pts[j + 1], n = Math.max(1, Math.ceil(Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]) + (b[2] - a[2]) * (b[2] - a[2]))))
    for (var i = 0; i <= n; i++) { var f = i / n; if (!lcTrajet(level, [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f], regard)) return false }
  }
  return lcTrajet(level, pts[pts.length - 1], regard)
}
// un plan libre : la première variante qui ne traverse aucun bloc et voit sa cible, sinon la première
function tnsTrajet(level, variantes, regard, sansRepli) {
  if (typeof lcChemin !== 'function') return variantes[0]
  for (var k = 0; k < variantes.length; k++) {
    try { if (lcChemin(level, variantes[k]) && tnsVoit(level, variantes[k], regard)) return variantes[k] } catch (e) { }
  }
  console.warn('[Atheria tournoi] plan sans variante dégagée' + (sansRepli ? ' (plan sauté)' : '') + ', départ ' + JSON.stringify(variantes[0][0]) + ' vers ' + JSON.stringify(regard))
  return sansRepli ? null : variantes[0]
}

function tnsLancer(p, f, nom) {
  try {
    if (typeof LCINE !== 'object' || atheriaLiveFaux(p)) return false
    var json = f.json(), cle = 'tournoi_' + nom + '_' + ('' + p.username).toLowerCase()
    LCINE.Donnees.CINEMATIQUES.put(cle, new LCINE.Cine(json, f.t, 'jamais', LCINE.JsonParser.parseString(json).getAsJsonObject()))
    if (!LCINE.Protection.lancerCinematique(p, cle)) return false
    if (typeof atheriaCineProteger == 'function') atheriaCineProteger(p, 1)
    return true
  } catch (e) { console.error('[Atheria tournoi] film ' + nom + ' pour ' + p.username + ' : ' + e); return false }
}
function tnsLancerTous(ctx, noms, f, nom) {
  var k = 0
  noms.forEach(n => { var p = ctx.trouver(n); if (p && tnDansArene(p) && tnsLancer(p, f, nom)) k++ })
  console.info('[Atheria tournoi] film « ' + nom + ' » (' + f.t.toFixed(1) + ' s) pour ' + k + ' joueur(s)')
  return f.t
}

function tnsAngellow(ctx) { var l = tnNiveau(ctx.server), r = null; if (l) l.getEntities().forEach(e => { if (!r && e.tags.contains('atheria_arbitre')) r = e }); return r }
// le geste d'Angellow, un peu plus tard (en ticks), pendant le film
function tnsGeste(ctx, emote, apresTicks) {
  ctx.server.scheduleInTicks(Math.max(1, apresTicks | 0), () => { var a = tnsAngellow(ctx); if (a && typeof atheriaEmoteJouer === 'function') atheriaEmoteJouer(a, emote, 0) })
}

// plan serré sur Angellow : « SIX… SEVEN… COMBAT ! »
function tnsDecompte(ctx, f, level) {
  var s = TNS.scene, devant = tnsTrajet(level, [[[s[0], 67.2, s[2] + 5], [s[0], 66.9, s[2] + 3.6]], [[s[0] + 2, 67.5, s[2] + 4.5], [s[0] + 1.2, 67, s[2] + 3.2]]], [s[0], 66.6, s[2]])
  var t0 = f.t
  f.plan(TNS.final, devant, [s[0], 66.6, s[2]])
  f.titre(t0 + 0.2, 'SIX…', '', '', 0.9).son(t0 + 0.2, 'minecraft:block.note_block.basedrum', 1, 0.8)
  f.titre(t0 + 1.2, 'SEVEN…', '', '', 0.9).son(t0 + 1.2, 'minecraft:block.note_block.basedrum', 1, 0.8)
  f.titre(t0 + 2.2, 'COMBAT !', '', '', 1.2).son(t0 + 2.2, 'minecraft:entity.lightning_bolt.impact', 0.6, 0.7)
  tnsGeste(ctx, 'six_seven', (t0 + 0.4) * 20)
  return f
}

// ---------------------------------------------------------------- ouverture de la soirée
function tnsOuverture(ctx, noms) {
  var level = tnNiveau(ctx.server)
  if (!level) return 0
  var f = tnsFilm()
  // 1. la grue arrive de l'ouest au-dessus de l'avenue
  f.plan(7, tnsTrajet(level, [[[124, 86, 160], [134, 83, 160], [146, 80, 160]], [[142, 82, 160], [148, 80, 160]]], [160, 70, 160]), [160, 70, 160])
  f.son(0.3, 'minecraft:event.raid.horn', 0.7, 1.1)
  f.texte(0.8, 'Zaida : bienvenue dans l\'arène du Refuge. 7 jeux, puis la finale des 4 meilleurs.', 5)
  // 2. la rue nord-sud, au ras des toits
  f.plan(6, tnsTrajet(level, [[[160, 74, 108], [160, 72, 132]], [[160, 80, 110], [160, 77, 132]]], [160, 67, 150]), [160, 67, 150])
  f.texte(7.4, 'Même équipement pour tous, rien à perdre : ton sac t\'attend à la sortie.', 4.5)
  // 3. le château d'eau, puis Angellow
  var s = TNS.scene
  f.plan(6, tnsTrajet(level, [[[148, 88, 141], [171, 88, 141]], [[159.5, 86, 139.5], [159.5, 84, 145.5]]], [159.5, 81, 155.5]), [159.5, 81, 155.5])
  f.plan(3.5, tnsTrajet(level, [[[s[0], 67.4, s[2] + 6], [s[0], 67, s[2] + 4]], [[s[0] + 2, 68, s[2] + 6], [s[0] + 1, 67.4, s[2] + 4]]], [s[0], 66.6, s[2]]), [s[0], 66.6, s[2]])
  f.titre(f.t - 3.3, 'LE TOURNOI D\'ANGELLOW', '7 jeux · 1 finale · 1 champion', 'Arène du Refuge de Coconi', 3.2)
  f.son(f.t - 3.2, 'minecraft:entity.lightning_bolt.impact', 0.5, 0.6)
  tnsGeste(ctx, 'six_seven', (f.t - 3) * 20)
  f.noir()
  return tnsLancerTous(ctx, noms, f, 'ouverture')
}

// ---------------------------------------------------------------- présentation d'un jeu
// équipes : chacun est posé sur l'avenue, face à l'autre camp, pendant le film (rendu à sa place de jeu ensuite)
function tnsAligner(ctx, eq) {
  ;['a', 'b'].forEach(k => {
    var r = TNS.rangs[k]
    eq[k].forEach((n, i) => {
      var p = ctx.trouver(n)
      if (!p) return
      p.persistentData.remove('atheria_tournoi_spec')
      try { p.setCamera(p) } catch (x) {}
      tnMode(p, 'adventure')
      p.inventory.clearContent()
      var pas = Math.min(1.6, 20 / Math.max(1, eq[k].length)), x = r.x0 + i * pas + 0.5, z = r.z
      tnTp(ctx.server, p, x, 65, z, [x, z + r.face[1] * 10])
      ctx.server.runCommandSilent('effect give ' + n + ' minecraft:glowing ' + (TNS.jeu + 2) + ' 0 true')
    })
  })
}

function tnsPresenter(ctx, id, numero, total, noms, eq) {
  var level = tnNiveau(ctx.server), jeu = TN_JEUX[id], pl = TNS.plans[id]
  if (!level || !pl) return 0
  var f = tnsFilm()
  f.plan(5.5, tnsTrajet(level, pl.v, pl.r), pl.r)
  f.titre(0.6, jeu.nom.toUpperCase(), id == 'finale' ? 'La finale' : 'Jeu ' + numero + ' sur ' + total, pl.quoi, 3.4)
  f.son(0.7, 'minecraft:entity.lightning_bolt.impact', 0.4, 0.8)
  f.texte(3.2, jeu.regle, 5.2)
  if (eq) {
    tnsAligner(ctx, eq)
    f.plan(TNS.equipes, tnsTrajet(level, [[[131, 68.5, 160], [155, 68.5, 160]], [[131, 70, 160], [155, 70, 160]]], [162, 66.5, 160]), [162, 66.5, 160])
    f.texte(f.t - TNS.equipes + 0.3, 'Rouges : ' + eq.a.join(', ') + '. Bleus : ' + eq.b.join(', ') + '.', TNS.equipes - 0.4)
  }
  tnsRoueFilm(ctx, f)
  tnsDecompte(ctx, f, level)
  f.noir()
  return tnsLancerTous(ctx, noms, f, 'jeu')
}

// ---------------------------------------------------------------- fin d'un jeu : le coup final, puis le joueur du match
// fk = [ax, ay, az, vx, vy, vz, auteur, victime] (noté au dernier KO du jeu)
function tnsFinJeu(ctx, m, noms, mvp) {
  var level = tnNiveau(ctx.server)
  if (!level) return 0
  var f = tnsFilm(), fk = m.fk
  if (fk && fk[6]) {
    var dx = fk[3] - fk[0], dz = fk[5] - fk[2], l = Math.sqrt(dx * dx + dz * dz) || 1, ux = dx / l, uz = dz / l
    var A = [fk[0] - ux * 2.6 + uz * 0.8, fk[1] + 2.1, fk[2] - uz * 2.6 - ux * 0.8], B = [fk[0] - ux * 1.6 + uz * 0.6, fk[1] + 1.9, fk[2] - uz * 1.6 - ux * 0.6]
    var cible = [fk[3], fk[4] + 1.2, fk[5]]
    // derrière le tireur s'il est à moins de 28 blocs (Récit : cible à moins de 48 blocs de la caméra), sinon près de la victime,
    // du côté du tireur, puis au-dessus d'elle
    var V = (d, h, lat) => [fk[3] - ux * d + uz * lat, fk[4] + h, fk[5] - uz * d - ux * lat]
    var vs = l <= 28 ? [[A, B], [[A[0], A[1] + 2, A[2]], [B[0], B[1] + 2, B[2]]]] : []
    vs.push([V(6, 2.4, 1.2), V(4, 2, 0.8)], [V(5, 4.5, -1), V(3.5, 3.6, -0.6)], [[fk[3] + 0.6, fk[4] + 8, fk[5] + 0.6], [fk[3] + 0.4, fk[4] + 6, fk[5] + 0.4]])
    // KO sous un toit ou contre un mur : pas de plan plutôt qu'une caméra dans un mur
    var pc = tnsTrajet(level, vs, cible, true)
    if (pc) {
      f.plan(TNS.final, pc, cible)
      f.titre(0.3, 'LE COUP FINAL', '', fk[6] + ' sur ' + fk[7], 2.6)
      f.son(0.3, 'minecraft:entity.player.attack.crit', 1, 0.6)
    }
  }
  var pm = mvp ? ctx.trouver(mvp.nom) : null
  if (pm) {
    // le joueur du match va sur la place nord, à l'endroit du podium, le temps du plan (au pied du château d'eau,
    // un pied passait devant lui pendant le tour de caméra : film du PC, 25/12)
    var x = TNS.pod.x, z = TNS.pod.z + 1
    pm.persistentData.remove('atheria_tournoi_spec')
    tnMode(pm, 'adventure')
    tnTp(ctx.server, pm, x + 0.5, 65, z + 0.5, [x + 0.5, z + 8])
    var t0 = f.t, pts = []
    var tour = (r, y) => { var l = []; for (var i = 0; i <= 4; i++) { var a = Math.PI * (0.25 + i * 0.125); l.push([x + 0.5 + Math.cos(a) * r, y, z + 0.5 + Math.sin(a) * r]) } return l }
    var rm = [x + 0.5, 66.4, z + 1.2]
    f.plan(TNS.mvp, tnsTrajet(level, [tour(4.5, 67.2), tour(6, 67.8)], rm), rm)
    f.titre(t0 + 0.4, 'JOUEUR DU MATCH', '', mvp.nom + ' · ' + mvp.texte, 3.6)
    f.son(t0 + 0.4, 'minecraft:ui.toast.challenge_complete', 0.8, 1)
    ctx.server.scheduleInTicks(Math.round((t0 + 0.6) * 20), () => { if (typeof atheriaEmoteJouer === 'function') atheriaEmoteJouer(pm, 'sp_frimer', 0) })
    tnsGeste(ctx, 'rire', (t0 + 1.5) * 20)
    ctx.server.scheduleInTicks(Math.round(f.t * 20) + 10, () => {
      var e = tnEtat(ctx.server)
      if (!e) return
      var c2 = atheriaLiveCtx(ctx.server, e), p2 = c2.trouver(mvp.nom)
      if (p2 && c2.d.phase != 'jeu' && tnDansArene(p2)) tnSpectateur(c2, p2)
      atheriaLiveEcrire(ctx.server, e)
    })
  }
  if (!f.plans.length) return 0
  f.noir()
  return tnsLancerTous(ctx, noms, f, 'fin')
}

// ---------------------------------------------------------------- podium de la soirée
function tnsPodium(ctx, noms, top) {
  var level = tnNiveau(ctx.server)
  if (!level || !top.length) return 0
  // sur la place nord, dégagée sur 20 blocs (relevé du 25/12 : l'ancien, sous le château d'eau, était caché par un pied)
  // 3 marches de 3 blocs : 2e à gauche de l'image, 1er au centre, 3e à droite ; dos aux façades, face à la caméra
  var P = TNS.pod, hauts = [3, 2, 1], dx = [0, -3, 3], tops = ['minecraft:gold_block', 'minecraft:iron_block', 'minecraft:waxed_copper_block']
  tnCmd(ctx.server, 'fill ' + (P.x + 5) + ' 65 ' + P.z + ' ' + (P.x + 5) + ' 69 ' + P.z + ' minecraft:air')   // le petit poteau à grilles collé à la 3e marche (remis avec l'arène)
  top.slice(0, 3).forEach((n, i) => {
    var x = P.x + dx[i], h = hauts[i]
    if (h > 1) tnCmd(ctx.server, 'fill ' + (x - 1) + ' 65 ' + P.z + ' ' + (x + 1) + ' ' + (64 + h - 1) + ' ' + (P.z + 1) + ' minecraft:polished_blackstone_bricks')
    tnCmd(ctx.server, 'fill ' + (x - 1) + ' ' + (64 + h) + ' ' + P.z + ' ' + (x + 1) + ' ' + (64 + h) + ' ' + (P.z + 1) + ' ' + tops[i])
    // pas de colonne de lumière derrière les marches : vue sur le PC, elle coupait la silhouette des joueurs et son contour brillant passait devant eux
    var p = ctx.trouver(n)
    if (!p) return
    p.persistentData.remove('atheria_tournoi_spec')
    tnMode(p, 'adventure')
    tnTp(ctx.server, p, x + 0.5, 65 + h, P.z + 1, [x + 0.5, P.z + 12])
  })
  var cx = P.x + 0.5, zf = P.z + 1, yh = 65 + 3 + 1.6
  try { tnsPodiumDecor(ctx, P, hauts, dx) } catch (e) { console.error('[Atheria tournoi] décor du podium : ' + e) }
  // le trophée attend haut au-dessus du champion, tourne, et descend sur lui pendant son plan
  var ty = 76.5
  TNS.trophee.forEach(t => tnsBloc(ctx, t[6], [cx, ty, zf - 0.3], [t[3], t[4], t[5]], ['tns_trophee'], 'teleport_duration:22,', [t[0] - t[3] / 2, t[1], t[2] - t[5] / 2]))
  // Angellow à droite des marches, face à la place
  var ar = tnsAngellow(ctx)
  if (ar) try { ar.teleportTo(P.x + 6.5, 65, zf + 0.5); ar.setYRot(0); ar.setYHeadRot(0) } catch (e) { }
  var f = tnsFilm(), rangs = ['1er', '2e', '3e']
  // chacun sa marche et sa propre mise en scène, de plus en plus forte (Mika 25/12 : « une de chaque pour mettre en valeur le positionnement »)
  // 3e : travelling latéral, éclats cuivre ; 2e : contre-plongée qui monte, étincelles et coup de métal ; 1er : le grand plan du champion plus bas
  var effet = (t, cmds) => ctx.server.scheduleInTicks(Math.max(1, Math.round(t * 20)), () => cmds.forEach(c => tnCmd(ctx.server, c)))
  // signature sonore de chaque place (fil des sons : cloche grave, cloche claire, cor), sans couper la musique du champion
  var signal = (t, sig) => ctx.server.scheduleInTicks(Math.max(1, Math.round(t * 20)), () => noms.forEach(n => { var q = ctx.trouver(n); if (q && tnDansArene(q)) try { q.sendData('atheria_signal', { s: sig }) } catch (e) { } }))
  if (top[2]) {
    var x3 = cx + dx[2], y3 = 65 + hauts[2] + 1.6, r3 = [x3, y3 - 0.1, zf + 0.9]
    f.plan(2.6, tnsTrajet(level, [[[x3 + 3.2, y3 + 0.2, zf + 4.2], [x3 + 1.2, y3, zf + 3.8], [x3 - 0.6, y3, zf + 3.6]], [[x3 + 2, y3 + 0.6, zf + 5], [x3, y3 + 0.3, zf + 4]]], r3), r3)
    f.titre(f.t - 2.4, top[2].toUpperCase(), '', rangs[2] + ' du tournoi', 2.2)
    signal(f.t - 2.0, 'podium_tournoi_3')
    effet(f.t - 2.0, ['particle minecraft:dust{color:[0.85,0.45,0.2],scale:1.6} ' + x3 + ' ' + (y3 - 0.6) + ' ' + zf + ' 0.7 0.5 0.4 0 40 force',
      'particle minecraft:wax_off ' + x3 + ' ' + (y3 - 1) + ' ' + zf + ' 0.8 0.3 0.4 0.4 25 force'])
  }
  if (top[1]) {
    var x2 = cx + dx[1], y2 = 65 + hauts[1] + 1.6, r2 = [x2, y2 + 0.1, zf + 0.9]
    f.plan(3.2, tnsTrajet(level, [[[x2, y2 - 1.3, zf + 3.4], [x2 - 0.3, y2 - 0.6, zf + 3.4], [x2, y2 + 0.2, zf + 3.6]], [[x2, y2 - 0.8, zf + 4.5], [x2, y2 + 0.4, zf + 4.2]]], r2), r2)
    f.titre(f.t - 2.4, top[1].toUpperCase(), '', rangs[1] + ' du tournoi', 2.2)
    signal(f.t - 1.8, 'podium_tournoi_2')
    effet(f.t - 1.8, ['particle minecraft:electric_spark ' + x2 + ' ' + (y2 - 0.4) + ' ' + zf + ' 0.8 0.8 0.4 0.6 60 force',
      'particle minecraft:firework ' + x2 + ' ' + (y2 + 0.6) + ' ' + zf + ' 0.3 0.2 0.3 0.12 30 force'])
  }
  // le champion : la caméra avance vers les marches, puis passe devant elles en arc
  var rc = [cx, yh - 0.6, zf + 1.6]
  f.plan(3.6, tnsTrajet(level, [[[cx, 70.5, zf + 14], [cx, 69.8, zf + 9], [cx, 69.4, zf + 6]], [[cx, 72, zf + 14], [cx, 70.5, zf + 7]]], rc), rc)
  f.titre(f.t - 3.4, 'CHAMPION D\'ANGELLOW', 'Le tournoi d\'Angellow', top[0], 3.6)
  f.son(f.t - 3.4, 'minecraft:ui.toast.challenge_complete', 1, 1)
  signal(f.t - 1.2, 'podium_tournoi_1')
  effet(f.t - 1.2, ['particle minecraft:totem_of_undying ' + cx + ' ' + (yh - 0.4) + ' ' + zf + ' 0.6 0.8 0.5 0.7 160 force',
    'particle minecraft:flash ' + cx + ' ' + (yh + 1.5) + ' ' + (zf - 0.5) + ' 0 0 0 0 1 force'])
  var arc = (r, y) => { var l = []; for (var k = 0; k <= 4; k++) { var a = Math.PI * (0.22 + k * 0.14); l.push([cx + Math.cos(a) * r, y, zf + Math.sin(a) * r]) } return l }
  f.plan(5.6, tnsTrajet(level, [arc(6.5, 69.6), arc(5, 69.2), arc(8, 70.5)], rc), rc)
  // trophée : un quinzième de tour par seconde, et 5 blocs de descente entre la fin des plans des marches et le milieu du tour
  var tdeb = Math.round((f.t - 10.5) * 20), tsel = '@e[type=minecraft:block_display,tag=tns_trophee,tag=' + ctx.marque + ']'
  for (var k = 0; k < 32; k++) (kk => ctx.server.scheduleInTicks(1 + kk * 20, () => tnCmd(ctx.server, 'execute in ' + TN.dim + ' as ' + tsel + ' at @s run tp @s ~ ~' +
    (kk * 20 >= tdeb && kk * 20 < tdeb + 100 ? '-1' : '') + ' ~ ~24 ~')))(k)
  tnsGeste(ctx, 'six_seven', (f.t - 6) * 20)
  // gestes des 3 : le champion fête, les deux autres applaudissent (deux fois pendant le film)
  var gestes = () => top.slice(0, 3).forEach((n, i) => { var p = ctx.trouver(n); if (p && typeof atheriaEmoteJouer === 'function') try { atheriaEmoteJouer(p, i == 0 ? (Math.random() < 0.5 ? 'victoire' : 'victoire_2') : 'sp_applaudir', 110, 0) } catch (e) { } })
  ctx.server.scheduleInTicks(Math.round((f.t - 9) * 20), gestes)
  ctx.server.scheduleInTicks(Math.round((f.t - 4) * 20), gestes)
  // le bouquet final, derrière et sur les côtés des marches (dans le champ de la caméra)
  for (var b = 0; b < 8; b++) ctx.server.scheduleInTicks(Math.round((f.t - 7 + b * 0.8) * 20), () => tnCmd(ctx.server, 'summon minecraft:firework_rocket ' + (cx - 8 + Math.random() * 16).toFixed(1) + ' 66 ' + (P.z - 1.8 + Math.random() * 1.2).toFixed(1) +
    ' {LifeTime:' + (20 + Math.floor(Math.random() * 14)) + ',FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:2,explosions:[{shape:"large_ball",colors:[I;15435844,16777215,16766720]}]}}}}'))
  f.noir()
  return tnsLancerTous(ctx, noms, f, 'podium')
}

// ---------------------------------------------------------------- l'arène vit : public sur les toits, Zaida et Eniy sur la scène, effets
// 18 places relevées sur la carte de l'arène : toit plat, 2 blocs d'air, vue dégagée sur la place
TNS.public = [[178, 74, 165], [179, 75, 152], [180, 75, 168], [176, 74, 154], [171, 82, 182], [170, 77, 182], [165, 82, 183], [166, 77, 182], [140, 75, 167],
  [143, 74, 169], [136, 74, 165], [143, 74, 165], [139, 75, 151], [136, 74, 154], [141, 74, 147], [148, 82, 136], [147, 77, 137], [154, 82, 136]]
TNS.peaux = ['habitant_02_ferrailleur', 'habitant_07_couturiere', 'habitant_10_ancien_docker', 'habitant_12_cantiniere', 'habitant_15_porteur', 'habitant_20_boulanger',
  'habitant_23_charpentier', 'habitant_26_vendeur_eau', 'habitant_31_chiffonnier', 'habitant_33_apprenti', 'habitant_45_grainetiere', 'habitant_48_colporteur',
  'survivant_09_kaweni_ferrailleur', 'survivant_10_kaweni_veilleuse', 'voyageur_01_colporteur', 'voyageur_02_marcheuse', 'habitant_58_charretier', 'habitant_67_vendeuse_legumes']
var TNS_ACC = 0

function tnsPnj(ctx, x, y, z, lacet, nom, texture, tags, visible) {
  var aff = typeof atheriaPnjAffichage === 'function' ? atheriaPnjAffichage(visible ? 'ALWAYS' : 'MOUSE_OVER') + ',' : ''
  tnCmd(ctx.server, 'summon easy_npc:humanoid ' + x + ' ' + y + ' ' + z + ' {EasyNPCVersion:3,PersistenceRequired:1b,NoGravity:1b,Rotation:[' + lacet.toFixed(1) + 'f,0f],' +
    'CustomName:\'{"text":"' + nom + '","color":"' + (visible ? '#E8C66A' : '#D8D2C4') + '"}\',CustomNameVisible:' + (visible ? 1 : 0) + 'b,' + aff +
    'Tags:["atheria_live","' + ctx.marque + '"' + tags.map(t => ',"' + t + '"').join('') + '],' +
    'EntityAttribute:{IsAttackableByPlayers:0b,IsAttackableByMonsters:0b,IsAttackableByFactions:0b,IsInvulnerable:1b,IsKnockbackResistant:1b,IsExplosionResistant:1b,HealthRegeneration:0.0d},' +
    'VariantType:"STEVE",SkinData:{Type:"RESOURCE_LOCATION",Texture:"atheria:textures/entity/' + texture + '.png"},' +
    'attributes:[{id:"minecraft:generic.movement_speed",base:0.0d}],ObjectiveData:{ObjectiveDataSet:[{Type:"LOOK_AT_PLAYER",Prio:7}]}}')
}

// posé au début de la soirée (place chargée toute la soirée), retiré à la fin avec tout ce qui porte la marque
function tnsDecor(ctx) {
  TNS.public.forEach((q, k) => {
    var x = q[0] + 0.5, z = q[2] + 0.5, lacet = Math.atan2(-(159.5 - x), 159.5 - z) * 180 / Math.PI
    tnsPnj(ctx, x, q[1], z, lacet, 'Spectateur', 'habitants/' + TNS.peaux[k % TNS.peaux.length], ['tns_public', 'tns_v' + (k % 4)], false)
  })
  tnsPnj(ctx, 154.5, 65, 152.5, 0, 'Zaida', 'pnj/zaida', ['tns_scene'], true)
  tnsPnj(ctx, 160.5, 65, 152.5, 0, 'Eniy', 'pnj/eniy', ['tns_scene'], true)
}

// le public réagit (4 groupes, gestes différents pour ne pas bouger d'un bloc) ; au plus une fois toutes les 4 s
function tnsAcclamer(ctx, famille, part) {
  var now = Date.now()
  if (now - TNS_ACC < 4000 || typeof RSPEC === 'undefined' || !RSPEC.gestes[famille]) return
  TNS_ACC = now
  var l = RSPEC.gestes[famille], dec = Math.floor(Math.random() * l.length)
  for (var v = 0; v < 4; v++) {
    if (Math.random() > part) continue
    var c = l[(v + dec) % l.length]
    tnCmd(ctx.server, 'execute as @e[tag=tns_v' + v + ',tag=' + ctx.marque + '] run atheria_emote @s ' + c[0] + ' ' + (c[1] || 0))
  }
  if (famille == 'joie') tnCmd(ctx.server, 'execute as @e[tag=tns_scene,tag=' + ctx.marque + '] run atheria_emote @s sp_applaudir 60')
}

// fusées au-dessus de la place
function tnsBouquet(ctx, n, couleurs) {
  for (var b = 0; b < n; b++) ctx.server.scheduleInTicks(1 + b * 12, () => tnCmd(ctx.server, 'summon minecraft:firework_rocket ' + (148 + Math.random() * 24).toFixed(1) + ' 72 ' + (148 + Math.random() * 24).toFixed(1) +
    ' {LifeTime:' + (22 + Math.floor(Math.random() * 12)) + ',FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:2,explosions:[{shape:"large_ball",has_trail:1b,colors:[I;' + couleurs.join(',') + ']}]}}}}'))
}
var TNS_ROUGE = 14423100, TNS_BLEU = 3832575, TNS_OR = 15435844

// réapparition : colonne de lumière et petit son, vus par tous
function tnsApparition(ctx, nom) {
  // vus par les autres seulement : chez le joueur lui-même, les particules collées à la caméra font de gros carrés blancs (vu sur le PC)
  ctx.server.runCommandSilent('execute as ' + nom + ' at @s run particle minecraft:end_rod ~ ~1 ~ 0.2 1 0.2 0.02 25 force @a[name=!' + nom + ']')
  ctx.server.runCommandSilent('execute as ' + nom + ' at @s run particle minecraft:reverse_portal ~ ~0.2 ~ 0.4 0.1 0.4 0.4 40 force @a[name=!' + nom + ']')
  ctx.server.runCommandSilent('execute as ' + nom + ' at @s run playsound minecraft:block.respawn_anchor.charge master @a ~ ~ ~ 0.5 1.4')
}

// la charge saute : souffle, gravats, fumée qui reste
function tnsExplosion(ctx, x, y, z) {
  tnCmd(ctx.server, 'particle minecraft:block{block_state:"minecraft:stone_bricks"} ' + x + ' ' + (y + 1) + ' ' + z + ' 2 2 2 0.6 160 force')
  tnCmd(ctx.server, 'particle minecraft:flame ' + x + ' ' + (y + 1) + ' ' + z + ' 1.5 1.5 1.5 0.2 80 force')
  for (var k = 0; k < 4; k++) ctx.server.scheduleInTicks(1 + k * 20, () => tnCmd(ctx.server, 'particle minecraft:campfire_cosy_smoke ' + x + ' ' + (y + 1) + ' ' + z + ' 1.2 0.5 1.2 0.03 30 force'))
}

// ---------------------------------------------------------------- interfaces (HUD 1.1.32, canal « epreuve », commun avec le rallye)
// Un client sans HUD 1.1.32 ignore ces paquets : les messages radio et la barre d'action restent en secours.
var TNS_DC = Java.loadClass('net.minecraft.core.component.DataComponents')
function tnsHud(p, o) {
  if (!p || typeof atheriaHud !== 'function' || (typeof atheriaLiveFaux === 'function' && atheriaLiveFaux(p))) return
  o.t = 'epreuve'; o.da = 'arene'   // habillage du tournoi dans le HUD 1.1.32 (braise, liseré en lames) ; sans effet sur un HUD plus ancien
  atheriaHud(p, o)
}
function tnsCopie(o) { var r = {}; Object.keys(o).forEach(k => { r[k] = o[k] }); return r }
function tnsHudTous(ctx, o) { tnPresents(ctx).forEach(n => tnsHud(ctx.trouver(n), tnsCopie(o))) }

// barre de match, chaque seconde : jeu, temps, scores des camps, objectif du moment (m.obj)
function tnsBarre(ctx, m, s) {
  var jeu = TN_JEUX[m.jeu], reste = m.fin - s, total = jeu.duree
  if (m.jeu == 'sabotage' && m.pfin) { reste = m.pfin - s; total = m.ph == 'achat' ? 15 : m.ph == 'posee' ? 40 : 105 }
  var obj = m.obj || ''
  if (m.jeu == 'finale' && m.x && m.x.mfin && m.x.phase == 'manche') {
    reste = m.x.mfin - s; total = 40
    if (m.x.drapeauManche === m.x.n && m.x.dfin) { reste = m.x.dfin - s; total = 15; obj = 'Le drapeau est au centre : touche-le pour gagner la manche.' }
  }
  var base = { q: 'barre', jeu: jeu.nom, reste: Math.max(0, reste | 0), total: total, obj: obj }
  if (m.eq) { base.sa = m.sc.a | 0; base.sb = m.sc.b | 0 }
  tnPresents(ctx).forEach(n => { var o = tnsCopie(base); if (m.eq) o.camp = tnCamp(m, n); tnsHud(ctx.trouver(n), o) })
}

// une ligne du fil des frags, pour tout le monde
function tnsFrag(ctx, m, a, v, pa) {
  var arme = ''
  try {
    if (pa) {
      var it = pa.mainHandItem, id = '' + it.id, cd = it.get(TNS_DC.CUSTOM_DATA), g = cd ? '' + cd.copyTag().getString('GunId') : ''
      // le nom de l'arme : celui du tournoi pour les fusils, sinon couteau ou coup
      arme = g ? (TN.noms[g.replace('tacz:', '')] || g.replace('tacz:', '')) : tnAuCouteau(pa) ? (it.get(TNS_DC.CUSTOM_NAME) ? ('' + it.get(TNS_DC.CUSTOM_NAME).getString()).toLowerCase() : 'couteau') : id.indexOf('throwable') >= 0 ? 'grenade' : ''
    }
  } catch (x) {}
  tnsHudTous(ctx, { q: 'frag', a: a || '', v: v, ca: m.eq ? (tnCamp(m, a) == 'a' ? 'rouge' : 'bleu') : 'or', cv: m.eq ? (tnCamp(m, v) == 'a' ? 'rouge' : 'bleu') : '', arme: a ? arme : 'chute' })
}

function tnsMedailles(p, l) { l.forEach(x => tnsHud(p, { q: 'medaille', nom: x[0], pts: '+' + x[1] })) }

// écran de classe pendant l'attente de la réapparition (point chaud, papiers)
function tnsChoixClasse(ctx, p, delai) {
  var txt = { assaut: 'M4A1 et Glock 17. Le kit de base, bon partout.', eclaireur: 'MP5 et Glock 17. Tu cours plus vite.', tireur: 'Kar98 et Glock 17. Pour tenir une rue de loin.', choc: 'M870 et Glock 17. Pour les couloirs et les portes.' }
  var o = Object.keys(TN.classes).map(k => ({ nom: TN.classes[k][0], objet: tnFusil(TN.classes[k][1]).replace(/ \d+$/, ''), texte: txt[k] || '', cmd: 'tournoi classe ' + k, c: k == 'assaut' ? 'rouge' : k == 'eclaireur' ? 'bleu' : k == 'tireur' ? 'or' : 'gris' }))
  tnsHud(p, { q: 'choix', titre: 'Choisis ta classe', sous: 'Tu reviens dans ' + delai + ' s avec ce kit.', duree: Math.max(2, delai), o: o })
}

// écran d'achat du sabotage (reste ouvert pour plusieurs achats ; renvoyé après chaque achat avec le solde à jour)
function tnsChoixAchat(ctx, m, n) {
  var p = ctx.trouver(n)
  if (!p) return
  var argent = m.argent[n] | 0, reste = Math.max(1, (m.pfin - ctx.secondes) | 0)
  var o = Object.keys(TN.magasin).map(k => { var it = TN.magasin[k]; return { nom: it[0], objet: tnMagasinObjet(k).replace(/ \d+$/, ''), texte: it[2] == 'arme' ? 'Arme principale.' : it[2] == 'gilet' ? 'Torse et tête.' : '3 au plus.', prix: it[1] + ' j', cmd: 'tournoi acheter ' + k, c: it[2] == 'arme' ? 'rouge' : it[2] == 'gilet' ? 'bleu' : 'or', actif: argent >= it[1] } })
  tnsHud(p, { q: 'choix', titre: 'Achats · ' + argent + ' jetons', sous: (tnCamp(m, n) == m.att ? 'Tu attaques.' : 'Tu défends.') + ' Clique pour acheter. Tu peux aussi prendre les objets du présentoir.', duree: reste, rester: true, o: o })
}

// écran de pari pour les spectateurs d'un duel de la finale
// pièce de décor (entité d'affichage, sans matière, retirée avec la soirée) : c = coin bas, ech = taille, dec = décalage
function tnsBloc(ctx, bloc, c, ech, tags, plus, dec) {
  dec = dec || [0, 0, 0]
  tnCmd(ctx.server, 'summon minecraft:block_display ' + tnsR(c[0]) + ' ' + tnsR(c[1]) + ' ' + tnsR(c[2]) + ' {block_state:{Name:"' + bloc + '"},' + (plus || '') +
    'transformation:{scale:[' + ech[0] + 'f,' + ech[1] + 'f,' + ech[2] + 'f],translation:[' + tnsR(dec[0]) + 'f,' + tnsR(dec[1]) + 'f,' + tnsR(dec[2]) + 'f],left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f]},' +
    'brightness:{sky:15,block:15},view_range:3f,Tags:["atheria_live","' + ctx.marque + '","' + ctx.marque + '_jeu"' + (tags || []).map(x => ',"' + x + '"').join('') + ']}')
}
// le trophée (mêmes pièces que celui du rallye) : [est, haut, sud, largeur, hauteur, profondeur, bloc] autour de son axe
TNS.trophee = [[0, 0, 0, 1.3, 0.25, 1.3, 'minecraft:polished_blackstone'], [0, 0.25, 0, 0.9, 0.2, 0.9, 'minecraft:gold_block'], [0, 0.45, 0, 0.32, 0.75, 0.32, 'minecraft:gold_block'],
  [0, 0.72, 0, 0.55, 0.18, 0.55, 'minecraft:gold_block'], [0, 1.2, 0, 0.85, 0.3, 0.85, 'minecraft:gold_block'], [0, 1.5, 0, 1.25, 0.85, 1.25, 'minecraft:gold_block'],
  [0, 2.35, 0, 1.5, 0.2, 1.5, 'minecraft:gold_block'], [0, 2.5, 0, 1.1, 0.08, 1.1, 'minecraft:glowstone'],
  [-0.95, 1.55, 0, 0.2, 0.78, 0.3, 'minecraft:gold_block'], [0.95, 1.55, 0, 0.2, 0.78, 0.3, 'minecraft:gold_block'],
  [-0.8, 2.15, 0, 0.36, 0.16, 0.26, 'minecraft:gold_block'], [0.8, 2.15, 0, 0.36, 0.16, 0.26, 'minecraft:gold_block'],
  [-0.8, 1.57, 0, 0.36, 0.16, 0.26, 'minecraft:gold_block'], [0.8, 1.57, 0, 0.36, 0.16, 0.26, 'minecraft:gold_block']]

// le décor du podium, comme au rallye : scène sombre à liseré à damier, tapis rouge, mur du fond coiffé d'un damier,
// deux piliers à lanterne, liseré clair sur chaque marche et son rang en points (sans texte), public de part et d'autre
function tnsPodiumDecor(ctx, P, hauts, dx) {
  var noir = 'minecraft:black_concrete', x0 = P.x - 6.5, z0 = P.z
  tnsBloc(ctx, noir, [x0, 65, z0 - 0.6], [14, 0.05, 4.6])
  tnsBloc(ctx, 'minecraft:gold_block', [x0, 65, z0 + 4.1], [14, 0.07, 0.3])   // liseré or au sol (le damier est la marque du rallye)
  tnsBloc(ctx, 'minecraft:red_wool', [P.x - 0.5, 65, z0 + 4.5], [2, 0.04, 3.5])
  tnsBloc(ctx, noir, [x0, 65, z0 - 1.95], [14, 5.6, 0.3])
  // fond d'arène : bande rouge sang entre deux filets d'or, braseros sur les piliers
  tnsBloc(ctx, 'minecraft:red_concrete', [x0, 70.4, z0 - 1.97], [14, 1.2, 0.34])
  ;[70.3, 71.6].forEach(y => tnsBloc(ctx, 'minecraft:gold_block', [x0, y, z0 - 1.99], [14, 0.1, 0.36]))
  ;[x0 - 0.5, x0 + 14.05].forEach(x => { tnsBloc(ctx, 'minecraft:polished_blackstone', [x, 65, z0 - 2], [0.45, 7.2, 0.5]); tnsBloc(ctx, 'minecraft:campfire', [x - 0.3, 72.2, z0 - 2.25], [1, 0.8, 1]) })
  ;[0, 1, 2].forEach(i => {
    var x = P.x + dx[i] - 1, h = hauts[i]
    tnsBloc(ctx, 'minecraft:smooth_quartz', [x - 0.04, 65 + h, z0 - 0.04], [3.08, 0.06, 2.08])
    for (var r = 0; r <= i; r++) tnsBloc(ctx, noir, [x + 1.33 + (r - i / 2) * 0.6, 65.33, z0 + 2.0], [0.34, 0.34, 0.06])
  })
  ;[-1, 1].forEach((cote, c) => { for (var k = 0; k < 4; k++) {
    var x = P.x + 0.5 + cote * (7 + (k % 2)), z = z0 + 2.5 + k * 1.3   // x 142 à 143 et 157 à 158 : libres (relevé du 25/12)
    tnsPnj(ctx, Math.floor(x) + 0.5, 65, Math.floor(z) + 0.5, cote < 0 ? -70 : 70, 'Spectateur', 'habitants/' + TNS.peaux[(k + c * 4 + 3) % TNS.peaux.length], ['tns_public', 'tns_v' + ((k + c) % 4)], false)
  } })
}

// tête du joueur en 3D sur sa carte (le client prend son vrai skin)
function tnsTete(n) { return 'minecraft:player_head[minecraft:profile={name:"' + n + '"}]' }

function tnsChoixPari(ctx, m, s) {
  var x = m.x
  if (!x) return
  var o = []
  x.j.forEach((n, i) => [5, 10].forEach(b => o.push({ nom: n, texte: 'Miser ' + b + ' bons CAF sur ' + n + '. Gagné : la mise doublée à la sortie.', prix: b + ' bons', cmd: 'parier ' + n + ' ' + b, c: i == 0 ? 'rouge' : 'bleu', objet: tnsTete(n) })))
  tnPresents(ctx).filter(n => x.j.indexOf(n) < 0).forEach(n => tnsHud(ctx.trouver(n), { q: 'choix', titre: 'Les paris sont ouverts', sous: x.j[0] + ' contre ' + x.j[1] + '. 20 bons au plus par duel.', duree: Math.max(2, (x.debut - s) | 0), o: o }))
}

// carte d'inscription, à chaque annonce, pour qui n'est pas en combat ni au volant
function tnsInvitation(ctx) {
  var d = ctx.d, reste = Math.max(0, TN.inscriptionSec - ctx.secondes)
  ctx.server.players.forEach(p => {
    var n = '' + p.username
    if (d.j[n] || tnDansArene(p) || p.vehicle || p.isSleeping() || Number(p.persistentData.getLong('atheria_cine_jusqua')) > Date.now()) return
    if (typeof atheriaCombatDernierCoup === 'function') { var dc = atheriaCombatDernierCoup(n); if (dc && dc[0] && Date.now() - dc[0] < 20000) return }
    tnsHud(p, { q: 'choix', titre: 'Le tournoi d\'Angellow', sous: tnJoueurs(d).length + ' inscrits. Les inscriptions ferment dans ' + Math.ceil(reste / 60) + ' min.', duree: 20,
      o: [{ nom: 'Combattre', texte: 'Ton sac est mis de côté et te sera rendu à la fin. Rien n\'est perdu.', cmd: 'tournoi', c: 'or', objet: tnFusil('m4a1').replace(/ \d+$/, '') },
        { nom: 'Plus tard', texte: 'Fermer. La carte revient à chaque annonce, jusqu\'à la fin des inscriptions.', cmd: '', c: 'gris' }] })
  })
}

// entracte : chaque seconde, la barre dit quel jeu vient et dans combien de temps, et le classement reste à droite
// (sans ça, on regardait l'arène du ciel sans rien à l'écran entre deux jeux)
function tnsEntracte(ctx, s) {
  var d = ctx.d, suite = d.i < d.prog.length ? TN_JEUX[d.prog[d.i]] : null
  var barre = { q: 'barre', jeu: 'Entracte', reste: Math.max(0, (d.reprise - s) | 0), total: TN.entracteSec, obj: suite ? 'Prochain jeu : ' + suite.nom : d.podium ? 'Fin du tournoi : retour chez toi, ton sac t\'attend.' : 'Fin du tournoi : le podium arrive.' }
  var l = tnClassement(d)
  tnPresents(ctx).forEach(n => {
    var p = ctx.trouver(n), k = l.indexOf(n), lignes = []
    l.forEach((x, i) => { if (i < 5 || i == k) lignes.push({ r: '' + (i + 1), c: i == 0 ? 'or' : 'gris', n: x, d: (d.j[x].pts | 0) + ' pts', moi: x == n }) })
    tnsHud(p, tnsCopie(barre))
    tnsHud(p, { q: 'classement', titre: 'Tournoi', mode: 'court', l: lignes })
  })
}

// classement du tournoi à l'entracte (écran fermable) ; à la fin de la soirée, avec les récompenses
function tnsResultats(ctx, apresTicks, titre, sous, pts0, recompense) {
  var d = ctx.d, l = tnClassement(d).slice(0, 16).map((n, i) => ({ r: '' + (i + 1), n: n, v: (d.j[n].pts | 0) + ' pts', e: pts0 && pts0[n] != null && d.j[n].pts - pts0[n] > 0 ? '+' + (d.j[n].pts - pts0[n]) : '', c: i == 0 ? 'or' : '' }))
  var o = { q: 'resultats', titre: titre, sous: sous, colonnes: ['Rang', 'Joueur', 'Points', 'Ce jeu'], l: l, recompense: recompense || '', duree: 18 }
  var noms = tnPresents(ctx)
  var server = ctx.server
  server.scheduleInTicks(Math.max(1, apresTicks | 0), () => {
    try { noms.forEach(n => { var p = server.playerList.getPlayerByName(n); if (p && tnDansArene(p)) tnsHud(p, tnsCopie(o)) }) } catch (x) { console.warn('[Atheria tournoi] classement : ' + x) }
  })
}

// ---------------------------------------------------------------- idées de la soirée : roue d'Angellow, joker, némésis, régie, drapeau de la finale, vote du public
// La roue tourne avant les jeux 2, 4 et 6 : une règle surprise pour tout le jeu (annoncée dans le film du jeu).
TNS.roue = [
  { id: 'presses', nom: 'Pressés', texte: 'Tout le monde court plus vite.', effets: ['minecraft:speed infinite 1'] },
  { id: 'plume', nom: 'Plume', texte: 'Tout le monde saute plus haut.', effets: ['minecraft:jump_boost infinite 2'] },
  { id: 'coriaces', nom: 'Coriaces', texte: 'Les combats durent plus longtemps.', effets: ['minecraft:resistance infinite 0'] },
  { id: 'double', nom: 'Points doubles', texte: 'Ce jeu compte double au classement.', effets: [] },
  { id: 'rien', nom: 'Case vide', texte: 'La roue s\'arrête sur la case vide : règles normales.', effets: [] }
]

function tnsRoueTirer(ctx, id) {
  var d = ctx.d
  d.roue = null
  if (id == 'finale' || [1, 3, 5].indexOf(d.i) < 0) return null
  d.roue = tnHasard(TNS.roue).id
  return d.roue
}
function tnsRoue(d) { var r = null; TNS.roue.forEach(x => { if (x.id == d.roue) r = x }); return r }

// la roue dans le film : les cases défilent puis s'arrêtent
function tnsRoueFilm(ctx, f) {
  var r = tnsRoue(ctx.d)
  if (!r) return
  var t0 = Math.max(0.2, f.t - 4.2)
  for (var k = 0; k < 7; k++) f.texte(t0 + k * 0.3, 'La roue d\'Angellow : ' + TNS.roue[k % TNS.roue.length].nom, 0.3)
  f.titre(t0 + 2.2, r.nom.toUpperCase(), 'La roue d\'Angellow', r.texte, 2.2)
  f.son(t0 + 2.2, 'minecraft:block.note_block.bell', 1, 1.4)
  tnsGeste(ctx, 'six_seven', (t0 + 2.2) * 20)
}

function tnsEffetsRoue(ctx, nom) {
  var r = tnsRoue(ctx.d)
  if (r) r.effets.forEach(ef => ctx.server.runCommandSilent('effect give ' + nom + ' ' + ef + ' true'))
}

// joker : une fois dans la soirée, un joueur double ses points d'un jeu (choisi pendant l'entracte, par une carte)
function tnsJokerCarte(ctx, apresTicks) {
  var d = ctx.d, id = d.i < d.prog.length ? d.prog[d.i] : null, suite = id ? TN_JEUX[id] : null
  if (!suite || id == 'finale') return
  var server = ctx.server, presents = tnPresents(ctx)
  // équipes du jeu suivant tirées dès maintenant (points du tournoi à jour), pour qu'on puisse parier sur un camp
  if (suite.equipes && presents.length >= (suite.min || 2)) d.eqPrevu = tnEquipes(d, presents)
  var cand = d.eqPrevu
    ? [['rouges', 'Les rouges', d.eqPrevu.a.join(', '), 'rouge', 'minecraft:red_banner'], ['bleus', 'Les bleus', d.eqPrevu.b.join(', '), 'bleu', 'minecraft:blue_banner']]
    : tnClassement(d).filter(n => presents.indexOf(n) >= 0).slice(0, 3).map(n => [n, n, (d.j[n].pts | 0) + ' pts au tournoi', 'or', tnsTete(n)])
  // paris du jeu suivant : ouverts jusqu'au début du jeu, 10 bons au plus
  d.pj = { jeu: id, ouvert: true, mises: {}, sur: cand.map(c => c[0]) }
  var joker = {}
  presents.forEach(n => { joker[n] = d.j[n] && d.j[n].joker == null })
  server.scheduleInTicks(Math.max(1, apresTicks | 0), () => presents.forEach(n => {
    var p = server.playerList.getPlayerByName(n)
    if (!p || !tnDansArene(p)) return
    var o = []
    if (joker[n]) o.push({ nom: 'Jouer le joker', texte: 'Une fois dans la soirée : tes points de ce jeu comptent double.', cmd: 'tournoi joker', c: 'or', objet: 'minecraft:nether_star' })
    cand.forEach(c => o.push({ nom: c[1], texte: 'Parier 5 bons CAF. ' + c[2] + '.', prix: '5 bons', cmd: 'parier ' + c[0] + ' 5', c: c[3], objet: c[4] }))
    tnsHud(p, { q: 'choix', titre: 'Avant ' + suite.nom, sous: 'Clique tes choix. Pari gagné : ta part de la cagnotte, à la sortie.', duree: 14, rester: true, o: o })
  }))
  ctx.radio('Les paris sur ' + suite.nom + ' sont ouverts jusqu\'au début du jeu.', 'Zaida :')
}
// paris du jeu : appelé à la fin du jeu, avec le ou les gagnants (un camp, un joueur, un duo)
function tnsPayerParisJeu(ctx, m, res) {
  var d = ctx.d, pj = d.pj
  if (!pj || pj.jeu != m.jeu) return
  d.pj = null
  var g = res.camp != null ? [res.camp == 'a' ? 'rouges' : res.camp == 'b' ? 'bleus' : ''] : res.ordre.slice(0, 1)
  if (res.camp == null && g[0] && m.duo && m.duo[g[0]]) g.push(m.duo[g[0]])
  tnPayerParis(ctx, g.filter(x => x), pj.mises)
}
function tnsJokerPrendre(ctx, n) {
  var d = ctx.d, j = d.j[n]
  if (!j) return 'Tu n\'es pas dans le tournoi.'
  if (j.joker != null) return 'Ton joker est déjà joué.'
  if (d.phase != 'entracte' && d.phase != 'presentation') return 'Le joker se joue entre deux jeux.'
  if (d.i >= d.prog.length || d.prog[d.i] == 'finale') return 'Pas de joker pour la finale.'
  j.joker = d.i
  ctx.radio(n + ' joue son joker sur ' + TN_JEUX[d.prog[d.i]].nom + '.', 'Zaida :')
  return null
}

// points doublés (joker ou roue) : appelé à la fin d'un jeu, avant l'écriture des scores ; idx = rang du jeu dans le programme
function tnsDoubler(ctx, m, idx) {
  var d = ctx.d, r = tnsRoue(d), tous = r && r.id == 'double'
  tnJoueurs(d).forEach(n => {
    var gain = (d.j[n].pts | 0) - ((m.pts0 && m.pts0[n]) | 0)
    if (gain > 0 && (tous || (d.j[n].joker != null && d.j[n].joker == idx))) d.j[n].pts += gain
  })
  d.roue = null
}

// némésis : celui qui t'a mis KO 3 fois dans la soirée ; l'abattre rapporte une médaille
function tnsNemesis(ctx, a, v, l) {
  var d = ctx.d
  if (!a || !v) return
  if (!d.nem) d.nem = {}
  var nv = d.nem[v] = d.nem[v] || {}
  nv[a] = (nv[a] || 0) + 1
  if (nv[a] == 3) { var pv = ctx.trouver(v); if (pv) ctx.action(pv, 'minecraft:wither_skeleton_skull', a + ' est ta némésis. Abats-le pour une médaille.', 'rouge') }
  var na = d.nem[a]
  if (na && (na[v] | 0) >= 3) { na[v] = 0; l.push(['Némésis abattue', 3]) }
}

// régie automatique : un spectateur sans réapparition (éliminé, hors du duel) suit le dernier joueur qui a marqué, toutes les 6 s
function tnsRegie(ctx, m, s) {
  if (s % 6) return
  var d = ctx.d
  tnPresents(ctx).forEach(n => {
    var j = d.j[n], p = ctx.trouver(n)
    if (!p || !j || j.etat == 'vivant' || p.persistentData.getBoolean('tn_suivi_libre')) return
    if (m.joue.indexOf(n) >= 0 && m.r[n] !== -1) return   // il revient bientôt : il garde la vue sur son adversaire
    // en équipe, on ne regarde que son camp (comme dans les jeux de tir : pas d'informations sur l'adversaire)
    var camp = m.eq ? tnCamp(m, n) : null, vivants = tnVivants(ctx, m, camp)
    if (!vivants.length) return
    var star = m.dernierFrag && vivants.indexOf(m.dernierFrag) >= 0 ? m.dernierFrag : vivants[0], ps = ctx.trouver(star)
    if (ps) { try { p.setCamera(ps) } catch (x) {} }
  })
}

// drapeau de la finale : au bout des 40 s, un drapeau au centre ; le premier qui le touche gagne la manche (15 s, sinon le plus en forme)
function tnsDrapeau(ctx, m, s, pl) {
  var x = m.x, cx = (TN.duel[0][0] + TN.duel[1][0]) / 2, cz = (TN.duel[0][1] + TN.duel[1][1]) / 2
  if (x.drapeauManche !== x.n) {
    x.drapeauManche = x.n; x.dfin = s + 15
    tnPoser(ctx, m, 'drapeau', cx, 65, cz, 'minecraft:red_banner')
    ctx.radio('Le drapeau est au centre : le premier qui le touche gagne la manche.', 'Angellow arbitre :')
    x.j.forEach(n => { var p = ctx.trouver(n); if (p) tnsHud(p, { q: 'medaille', nom: 'Le drapeau', pts: 'au centre' }) })
    return false
  }
  for (var i = 0; i < 2; i++) if (pl[i] && tnDist(pl[i], cx, cz) < 1.6) { tnRetirer(ctx, 'drapeau'); tnFinaleManche(ctx, m, s, x.j[i], x.j[i] + ' prend le drapeau.'); return true }
  if (s >= x.dfin) { tnRetirer(ctx, 'drapeau'); tnFinaleManche(ctx, m, s, pl[0].health == pl[1].health ? tnHasard(x.j) : pl[0].health > pl[1].health ? x.j[0] : x.j[1]); return true }
  if (s % 2 == 0) tnCmd(ctx.server, 'particle minecraft:end_rod ' + cx + ' 70 ' + cz + ' 0.1 4 0.1 0.01 20 force')
  return false
}

// vote du public : toutes les 2 min d'un jeu, ceux qui regardent choisissent un coup de théâtre (10 s pour voter)
TNS.votes = [
  { id: 'largage', nom: 'Largage', texte: 'Une caisse d\'armes tombe sur la place. Premier arrivé, premier servi.', c: 'or' },
  { id: 'ruee', nom: 'La ruée', texte: 'Tout le monde court plus vite pendant 20 s.', c: 'rouge' },
  { id: 'nuit', nom: 'Coupure', texte: 'Le courant saute : 8 s de quasi-nuit pour les combattants.', c: 'bleu' }
]
function tnsVote(ctx, m, s) {
  var d = ctx.d
  if (m.jeu == 'finale' || m.jeu == 'sabotage') return
  if (!m.voteA) m.voteA = m.t0 + 120
  if (m.vote && s >= m.vote.fin) {
    var c = {}, best = null
    Object.keys(m.vote.voix).forEach(n => { var k = m.vote.voix[n]; c[k] = (c[k] || 0) + 1; if (!best || c[k] > c[best]) best = k })
    m.vote = null
    if (best) tnsVoteAppliquer(ctx, m, s, best, c[best])
    return
  }
  if (m.vote || s < m.voteA) return
  m.voteA = s + 120
  // ceux qui regardent pour de bon (éliminés, hors du jeu) ; jamais un joueur qui réapparaît dans 3 s
  var regard = tnPresents(ctx).filter(n => d.j[n].etat != 'vivant' && (m.joue.indexOf(n) < 0 || m.r[n] == -1))
  if (!regard.length) return
  // le largage donne une arme : seulement dans les jeux où l'on ramasse des armes, jamais dans la course aux armes
  var o = TNS.votes.filter(v => v.id != 'largage' || ['zone', 'point', 'papiers'].indexOf(m.jeu) >= 0).map(v => ({ nom: v.nom, texte: v.texte, cmd: 'tournoi vote ' + v.id, c: v.c }))
  m.vote = { fin: s + 10, voix: {}, ids: o.map(x => x.cmd.split(' ')[2]) }
  regard.forEach(n => tnsHud(ctx.trouver(n), { q: 'choix', titre: 'Le public décide', sous: 'Tu regardes : choisis le prochain coup de théâtre. 10 s pour voter.', duree: 10, o: o }))
}
function tnsVoter(ctx, n, id) {
  var m = ctx.d.m
  if (!m || !m.vote) return 'Pas de vote en ce moment.'
  if (ctx.d.j[n] && ctx.d.j[n].etat == 'vivant' && m.joue.indexOf(n) >= 0) return 'Le vote est pour ceux qui regardent.'
  if (m.vote.ids.indexOf(id) < 0) return 'Ce choix n\'est pas proposé.'
  m.vote.voix[n] = id
  return null
}
function tnsVoteAppliquer(ctx, m, s, id, nb) {
  var v = null
  TNS.votes.forEach(x => { if (x.id == id) v = x })
  if (!v) return
  ctx.radio('Le public a choisi (' + nb + ' voix) : ' + v.nom + '. ' + v.texte, 'Zaida :')
  var vivants = tnVivants(ctx, m)
  if (id == 'ruee') vivants.forEach(n => ctx.server.runCommandSilent('effect give ' + n + ' minecraft:speed 20 1 true'))
  if (id == 'nuit') vivants.forEach(n => ctx.server.runCommandSilent('effect give ' + n + ' minecraft:darkness 8 0 true'))
  if (id == 'largage') { m.largage = [159.5, 160.5]; tnPoser(ctx, m, 'largage', 159.5, 65, 160.5, 'minecraft:chest'); tnCmd(ctx.server, 'summon minecraft:firework_rocket 159.5 66 160.5 {LifeTime:30}') }
}
function tnsLargageSeconde(ctx, m) {
  if (!m.largage) return
  var pris = null
  tnVivants(ctx, m).forEach(n => { var p = ctx.trouver(n); if (!pris && p && tnDist(p, m.largage[0], m.largage[1]) < 1.8) pris = p })
  if (pris) { m.largage = null; tnRetirer(ctx, 'largage'); tnCaisse(ctx, pris); ctx.radio(pris.username + ' a pris le largage.', 'Zaida :') }
  else tnCmd(ctx.server, 'particle minecraft:campfire_signal_smoke ' + m.largage[0] + ' 66 ' + m.largage[1] + ' 0.2 2 0.2 0.02 3 force')
}

// chaque seconde d'un jeu
function tnsSeconde(ctx, m, s) {
  tnsRegie(ctx, m, s)
  tnsVote(ctx, m, s)
  tnsLargageSeconde(ctx, m)
}
