// Atheria - rallye de la RN1, lot 8 : « le pilote » (inscrit par RAL_LOTS.pilote, socle de atheria_live_rallye.js).
// Mika 27/12 : « très intuitif, sans bug […] se rapprocher le plus possible d'un vrai jeu de course arcade, très animé, très fun ».
//
// 1. L'écran de l'équipage, par les interfaces du HUD (les mêmes que les spectateurs du lot 4, à sa façon) : en haut la
//    place en grand, le chrono, la prochaine porte et la route avec un point par équipage (le sien cerné) ; à droite ses
//    voisins au classement avec l'écart en mètres, et sa réserve de bonus (le tirage défile quand une caisse est prise) ;
//    au centre, un mot bref pour ce qui vient d'arriver (place gagnée, écart à la porte, départ, aspiration, turbo).
//    Il remplace la barre du haut d'origine et le texte du bas : chaque information n'est qu'à un endroit.
// 2. Le départ canon : accélérer entre le 5e feu rouge et le vert lance la voiture ; plus tôt, les roues patinent.
// 3. L'aspiration : 1,5 s dans le sillage d'une voiture (4 à 16 blocs derrière elle) et la sienne va plus vite qu'elle.
// 4. Les plaques turbo : sur les lignes droites, décalées d'un côté puis de l'autre ; rouler dessus pousse 1 s.
// 5. Le rattrapage : plus un équipage est loin de la tête, plus sa vitesse de pointe monte (jusqu'à + 2,5), sans le dire.
// Coût mesuré au banc à 12 voitures : voir RAL.pil.us / RAL.pil.app (microsecondes par seconde de course).
var RPI = {
  canonMs: 1415,        // fenêtre du départ canon avant le vert : du 5e feu rouge au vert (1 265 ms), et 150 ms pour le trajet jusqu'au serveur
  canonTicks: 26, patinageTicks: 14,
  aspMin: 3.5, aspMax: 16, aspCone: 0.94, aspVit: 12, aspCharge: 30, aspPlafond: 3.5, aspPousse: 6, aspTenue: 20,
  plaquePas: 780, plaqueDebut: 425, plaqueTicks: 20, plaqueRayon2: 3.2,   // la plaque est à 2,5 blocs du milieu de la voie : il faut aller la chercher
  rattDes: 120, rattPlein: 600, rattMax: 2.5,
  Instant: null
}
try { RPI.Instant = Java.loadClass('java.time.Instant') } catch (e) { RPI.Instant = null }

function rpiEtat() { return RAL.pil || (RAL.pil = { portes: {}, plaques: 0, us: 0, app: 0, canon: 0, patine: 0, asp: 0, turbo: 0 }) }
function rpiActif() { return !!RAL.on && !!RAL.pil && !(RAL.lotsCoupes && RAL.lotsCoupes.pilote) && typeof rspHud === 'function' }
function rpiMot(server, q, nom, pts, son, ton) {
  // « medaille » pour un HUD d'avant la 1.1.42, « mot » pour l'écran de course (qui ignore alors la médaille)
  ralEnLigne(server, q).forEach(p => { rspHud(p, { q: 'medaille', nom: nom, pts: pts || '' }); rspHud(p, { q: 'mot', nom: nom, sous: pts || '' }); if (son) ralSon(server, p, son, 0.7, ton || 1) })
}
function rpiM(m) { return m >= 1000 ? (Math.round(m / 100) / 10 + ' km').replace('.', ',') : Math.max(1, Math.round(m)) + ' m' }

// ---------- 1. l'écran ----------
function rpiEcran(server, s, rangs) {
  var t = ralTrace(), nb = rangs.length, arrives = rangs.filter(q => q.fini).length
  var temps = Math.max(0, Math.floor((server.tickCount - RAL.tickDepart) / 20))
  if (!RPI.reperes) RPI.reperes = ['Nord', 'Longoni', 'Hameau', 'Forêt', 'Arrivée'].map((nom, g) => ({ f: g == 4 ? 1 : t.portes[g] / t.arrivee, nom: nom }))
  // Une fois par seconde pour tous : le point, la couleur, le nom court et l'avancée de chaque équipage. Par équipage, il ne
  // reste que sa barre et ses voisins au classement (à 12 voitures, tout refaire pour chacun coûtait 15 ms par seconde, banc 27/12).
  var fiches = rangs.map(q => ({ q: q, m: t.s[Math.max(0, Math.min(t.arrivee, q.idx))], c: rspHexa(rspCouleurEquipage(q)[1]), nom: 'n° ' + q.n + ' ' + rspNomCourt(q, 14) }))
  var points = fiches.map(x => ({ f: x.q.fini ? 1 : Math.max(0, Math.min(1, x.q.idx / t.arrivee)), c: x.c, moi: false }))
  var reste = arrives ? Math.max(0, RALLYE.apresPremierSec - (s - RAL.premierFini)) : 0, chrono = arrives ? arrives + (arrives > 1 ? ' arrivés' : ' arrivé') : rspTemps(temps)
  rangs.forEach((q, k) => {
    if (q.abandon || q.retiree && !q.fini) return
    // place gagnée : dite une fois, pas à chaque seconde d'un roue contre roue
    if (!q.fini && q.pilRang && q.rang < q.pilRang && s - (q.pilDit || -9) >= 5) {
      var double_ = rangs[k + 1]
      q.pilDit = s
      rpiMot(server, q, rspRang(q.rang) + ' place', double_ && !double_.fini ? 'n° ' + double_.n + ' doublé' : '', 'minecraft:block.note_block.chime', 1.5)
    }
    q.pilRang = q.rang
    if (q.fini) return
    var enLigne = ralEnLigne(server, q)
    if (!enLigne.length) return
    var suivante = Math.min(t.portes.length - 1, q.porte + 1), dist = Math.max(0, Math.round((t.s[suivante == t.portes.length - 1 ? t.arrivee : t.portes[suivante]] - t.s[q.idx]) / 10) * 10)
    var barre = { q: 'barre', jeu: 'Rallye de la RN1', rang: rspRang(q.rang) + '/' + nb, devant: chrono, obj: RALLYE.portes[suivante] + ' à ' + rpiM(dist), reperes: RPI.reperes, points: points }
    if (arrives) { barre.total = RALLYE.apresPremierSec; barre.reste = reste }
    // le classement : soi et ses 2 voisins (tous jusqu'à 5 équipages), l'écart en mètres, « + » pour celui de devant
    var a = nb > 5 ? Math.max(0, Math.min(nb - 3, k - 1)) : 0, b = nb > 5 ? a + 3 : nb, lignes = [], moi = fiches[k]
    for (var j = a; j < b; j++) {
      var o = fiches[j]
      lignes.push({ r: '' + (j + 1), c: o.c, n: o.nom, moi: j == k, d: j == k ? '' : o.q.fini ? 'arrivé' : (o.m > moi.m ? '+ ' : '- ') + rpiM(Math.abs(o.m - moi.m)) })
    }
    var liste = { q: 'classement', titre: '', mode: 'complet', l: lignes }
    var carte = null
    // la carte du bonus : pas pendant la seconde où son tirage défile (un rafraîchissement l'arrêterait)
    if (q.stock.length && server.tickCount - (q.pilTirage || 0) > 24) {
      var bn = RBONUS.types[q.stock[0]]
      carte = { q: 'bonus', objet: bn.objet, nom: bn.nom + (q.stock.length > 1 ? ' +' + (q.stock.length - 1) : ''), touche: 'Clic droit' }
    }
    // L'écran de course du HUD 1.1.42 : un seul paquet. Les 3 d'avant suivent pour un jeu resté sur un HUD plus ancien
    // (le 1.1.42 les reçoit et ne les dessine pas). Écarts en secondes, à la vitesse de celui qui suit (10 blocs/s au moins).
    var vit = o2 => Math.max(10, o2.q.vitAv || 0), a2 = Math.max(0, Math.min(nb - 4, k - 1)), voisins = []
    for (var j2 = a2; j2 < Math.min(nb, a2 + 4); j2++) {
      var o = fiches[j2], sec = Math.abs(o.m - moi.m) / (o.m > moi.m ? vit(moi) : vit(o))
      voisins.push({ r: '' + (j2 + 1), c: o.c, n: j2 == k ? 'Toi' : rspNomCourt(o.q, 14), moi: j2 == k,
        d: j2 == k ? RALLYE.modeles[q.modele].nom : o.q.fini ? 'arrivé' : (o.m > moi.m ? '+ ' : '− ') + (Math.round(sec * 10) / 10).toFixed(1).replace('.', ',') + ' s' })
    }
    var course = { q: 'course', rang: q.rang, nb: nb, chrono: (server.tickCount - RAL.tickDepart) / 20, f: points[k].f, portes: RPI.reperes.slice(1), points: points.filter((x, j3) => j3 != k),
      proch: RALLYE.portes[suivante], dist: rpiM(dist), l: voisins, asp: q.pilAspOn > 0 ? 1 : (q.pilAsp || 0) >= 10 ? 0.5 : 0 }
    if (arrives) course.reste = reste
    if (q.pilRoue) { course.tirage = true; q.pilRoue = false }
    if (q.stock.length) { var b0 = RBONUS.types[q.stock[0]]; course.objet = b0.objet; course.bonus = b0.nom; course.plus = q.stock.length - 1; course.touche = 'Clic droit' }
    points[k].moi = true   // l'envoi copie les données tout de suite : le même tableau sert à tous
    enLigne.forEach(p => { rspHud(p, course); rspHud(p, barre); rspHud(p, liste); if (carte) rspHud(p, carte) })
    points[k].moi = false
  })
}
// Appelé par les bonus quand un équipage en reçoit un : le tirage défile 1 s sur la carte. Rend vrai si la carte le dit.
function rpiBonus(server, q, type) {
  if (!rpiActif()) return false
  var b = RBONUS.types[type]
  q.pilTirage = server.tickCount
  ralEnLigne(server, q).forEach(p => rspHud(p, { q: 'bonus', objet: b.objet, nom: b.nom + (q.stock.length > 1 ? ' +' + (q.stock.length - 1) : ''), touche: 'Clic droit', tirage: q.stock.length == 1 }))
  q.pilRoue = q.stock.length == 1   // écran de course : le tirage part avec le prochain paquet « course »
  return true
}

// ---------- 2. le départ canon ----------
// Chaque tick de la grille : depuis quand le pilote a le pied sur l'accélérateur.
function rpiGaz(q, v) {
  var pied = v.throttleVar.currentValue > 0.5
  if (pied && !q.pilGaz) q.pilGazDebut = Date.now()   // un nouvel appui
  q.pilGaz = pied
}
function rpiDepart(server) {
  var m = Date.now(), st = rpiEtat()
  RAL.voitures.forEach(q => {
    if (q.retiree || q.abandon || !q.pilGaz) return
    var depuis = m - q.pilGazDebut, v = ralV(server, q)
    if (depuis <= RPI.canonMs) {
      q.effets.nitro = Math.max(q.effets.nitro || 0, RPI.canonTicks); st.canon++
      rpiMot(server, q, 'Départ canon', '', 'minecraft:entity.firework_rocket.launch', 1.2)
    } else {
      q.gel = RPI.patinageTicks; st.patine++
      rpiMot(server, q, 'Ça patine', 'accélère au 5e feu', 'minecraft:block.fire.extinguish', 0.8)
      if (v != null) { var cap = rmtsCap(v); server.runCommandSilent('execute in minecraft:overworld run particle minecraft:campfire_cosy_smoke ' + (v.position.x - cap.x * 2).toFixed(1) + ' ' + (v.position.y + 0.3).toFixed(1) + ' ' + (v.position.z - cap.z * 2).toFixed(1) + ' 0.5 0.1 0.5 0.01 12') }
    }
  })
}

// ---------- 4. les plaques turbo ----------
function rpiPlaques() {
  if (RPI.plaques) return RPI.plaques
  var t = ralTrace(), l = [], cote = 1
  for (var but = RPI.plaqueDebut; but < t.arrivee - 150; but += RPI.plaquePas) {
    // le point le plus proche du but où la route est droite sur 70 points (les caisses sont tous les 390 points, à 195 de là)
    for (var d = 0; d <= 90; d += 6) {
      var i = d % 12 ? but - d : but + d, a = i - 30, b = i + 40
      if (a < 0 || b >= t.n || t.dx[a] * t.dx[b] + t.dz[a] * t.dz[b] < 0.985) continue
      var lat = cote * Math.min(2.5, Math.max(0, rspDemi(i) - 2)), c = rspPos(i, lat, 0.06, 0)
      l.push({ i: i, x: c[0], y: c[1], z: c[2], lacet: Math.atan2(-t.dx[i], t.dz[i]) * 180 / Math.PI, k: l.length })
      cote = -cote
      break
    }
  }
  return RPI.plaques = l
}
// posées à l'approche du premier qui passe, comme les arches : jamais dans un chunk non chargé
function rpiPlaquePoser(server, pl) {
  var txt = JSON.stringify({ text: '▲\n▲\n▲', color: '#3FD0E0', bold: true })
  rspCmd(server, 'summon minecraft:text_display ' + rspN(pl.x) + ' ' + rspN(pl.y) + ' ' + rspN(pl.z) + ' {Rotation:[' + (pl.lacet + 180).toFixed(1) + 'f,-90f],text:' + JSON.stringify(txt) +
    ',background:-1341114044,line_width:40,brightness:{sky:15,block:15},view_range:1.5f,transformation:{scale:[13f,6f,1f],translation:[0f,-2.4f,0f],left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f]},' +
    'Tags:["atheria_live","' + RAL.marque + '","rpi"]}')
}

// ---------- chaque tick de course, par voiture (appelé par ralTick après les bonus) : rend le plafond de vitesse ----------
function rpiVoiture(server, q, v, tick, plafond) {
  if (!rpiActif()) return plafond
  plafond += q.pilRatt || 0
  var x = v.position.x, z = v.position.z, st = RAL.pil
  // plaques
  var pl = rpiPlaques()
  for (var k = q.pilPl || 0; k < pl.length; k++) {
    var c = pl[k]
    if (c.i < q.idx - 12) { q.pilPl = k + 1; continue }
    if (c.i > q.idx + 12) break
    if ((c.x - x) * (c.x - x) + (c.z - z) * (c.z - z) < RPI.plaqueRayon2) {
      q.pilPl = k + 1; st.turbo++
      q.effets.nitro = Math.max(q.effets.nitro || 0, RPI.plaqueTicks)
      rpiMot(server, q, 'Turbo', '', 'minecraft:entity.blaze.shoot', 1.6)
    }
    break
  }
  // aspiration : une voiture devant, dans l'axe
  if ((tick + q.n) % 2 == 0) {
    var cap = rmtsCap(v), vit = rmtsVitesse(v), sillage = false
    if (vit > RPI.aspVit) for (var n = 0; n < RAL.voitures.length; n++) {
      var o = RAL.voitures[n]
      if (o == q || o.retiree || o.abandon || o.fini || o.idx < q.idx || o.idx > q.idx + 20) continue
      var w = ralV(server, o)
      if (w == null) continue
      var dx = w.position.x - x, dz = w.position.z - z, d = Math.sqrt(dx * dx + dz * dz)
      if (d >= RPI.aspMin && d <= RPI.aspMax && (dx * cap.x + dz * cap.z) / d >= RPI.aspCone) { sillage = true; break }
    }
    q.pilAsp = sillage ? Math.min(RPI.aspCharge, (q.pilAsp || 0) + 2) : Math.max(0, (q.pilAsp || 0) - 4)
    if (sillage && q.pilAsp >= RPI.aspCharge) {
      if (!(q.pilAspOn > 0) && tick - (q.pilAspDit || -999) > 160) { q.pilAspDit = tick; st.asp++; rpiMot(server, q, 'Aspiration', '', 'minecraft:entity.phantom.flap', 1.4) }
      q.pilAspOn = RPI.aspTenue
    }
  }
  if (q.pilAspOn > 0) {
    q.pilAspOn--
    plafond += RPI.aspPlafond
    rmtsPousser(v, RPI.aspPousse, plafond)
    // filets d'air de part et d'autre : sans « force », un jeu réglé en particules réduites les allège de lui-même
    if (tick % 3 == 0) server.runCommandSilent('execute in minecraft:overworld run particle minecraft:cloud ' + x.toFixed(1) + ' ' + (v.position.y + 0.8).toFixed(1) + ' ' + z.toFixed(1) + ' 1 0.3 1 0.01 2')
  }
  return plafond
}

RAL_LOTS.pilote = {
  debut: ctx => { RAL.pil = null; RPI.plaques = null; RPI.reperes = null; rpiEtat() },
  depart: server => { rpiEtat(); rpiDepart(server) },
  porte: (server, q, tick) => {
    // l'écart à la porte : au premier « en tête », aux autres leur retard sur lui
    var st = rpiEtat()
    if (st.portes[q.porte] == null) { st.portes[q.porte] = tick; rpiMot(server, q, 'En tête', RALLYE.portes[q.porte]) }
    else rpiMot(server, q, '+ ' + ('' + Math.round((tick - st.portes[q.porte]) / 2) / 10).replace('.', ',') + ' s', 'sur la tête')
  },
  dernierKm: (server, tete) => { RAL.voitures.forEach(q => { if (!q.fini && !q.abandon && !q.retiree) rpiMot(server, q, 'Dernier kilomètre', q == tete ? 'tiens bon' : 'tout se joue ici') }) },
  course: (ctx, s, rangs) => {
    var server = ctx.server, st = rpiEtat(), a = RPI.Instant ? RPI.Instant.now() : null, t = ralTrace()
    var tete = rangs.find(q => !q.fini)
    rangs.forEach(q => {
      // rattrapage
      var retard = tete && !q.fini ? t.s[Math.min(t.arrivee, tete.idx)] - t.s[Math.min(t.arrivee, q.idx)] : 0
      q.pilRatt = Math.round(100 * RPI.rattMax * Math.max(0, Math.min(1, (retard - RPI.rattDes) / (RPI.rattPlein - RPI.rattDes)))) / 100
    })
    // plaques à moins de 150 points devant un équipage
    var pl = rpiPlaques()
    while (st.plaques < pl.length && rangs.some(q => !q.fini && pl[st.plaques].i - q.idx < 150)) rpiPlaquePoser(server, pl[st.plaques++])
    rpiEcran(server, s, rangs)
    if (a) { var b = RPI.Instant.now(); st.us += Math.round(((b.getEpochSecond() - a.getEpochSecond()) * 1e9 + (b.getNano() - a.getNano())) / 1000); st.app++ }
  },
  fin: server => {
    var st = RAL.pil
    if (st) console.info('[Atheria rallye] lot pilote : ' + st.canon + ' départs canon, ' + st.patine + ' patinages, ' + st.asp + ' aspirations, ' + st.turbo + ' plaques turbo, ' + (st.app ? Math.round(st.us / st.app) : 0) + ' µs par seconde de course')
    if (RAL.marque) rspCmd(server, 'kill @e[type=minecraft:text_display,tag=rpi,tag=' + RAL.marque + ']')
  }
}
