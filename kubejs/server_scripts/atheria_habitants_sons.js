// Atheria - la vie des villes par le son (Mika 03/12 : « rendre vie au serveur… les pnj qui discutent entre eux, la
// foule, les gardes, des travaux… de manière intelligente, bien timé pour immerger le joueur »).
// Tout part des vrais habitants (atheria_habitants.js) et de ce qu'ils font en ce moment (leur consigne) : un son vient
// toujours d'une personne visible, à sa place. Rien ne joue sans joueur à moins de 20 blocs.
//  - Conversations : deux habitants arrêtés à moins de 4 blocs l'un de l'autre échangent 3 à 6 répliques (marmonnements
//    sans paroles, une voix stable par personne), puis se taisent 1 à 3 min. La nuit, seuls les gardes chuchotent.
//  - Foule : à partir de 6 habitants autour du joueur (cantine, file d'eau, marché), un murmure discret qui suit leur
//    nombre. Jamais plus de 2 voix à la fois.
//  - Gardes : bruit d'équipement pendant les rondes, un mot de temps en temps au poste.
//  - Travaux : selon le poste (atelier = métal, cuisine = feu, champs = houe, infirmerie = linge et flacons, eau = seaux...),
//    par séries de 3 à 6 coups puis une pause. De jour seulement.
//  - Le joueur : frôler quelqu'un le fait réagir ; arme au poing, les gens baissent la voix et parlent moins.
//  - La journée : une barre de fer frappée au repas du soir et au couvre-feu ; au poste, une radio de garde grésille, un blessé gémit
//    à l'infirmerie, un pêcheur lance sa ligne.
//  - Après une horde : les gardes réparent (coups de marteau) pendant 3 min, puis la vie revient peu à peu en 5 min.
//  - Danger : un infecté à moins de 24 blocs, une alerte (habitant attaqué), une horde ou une tempête : plus un mot, plus
//    de travaux ; seuls les gardes réagissent. Un joueur blessé il y a moins de 10 s n'entend que le combat.
// Volumes bas (0,15 à 0,5, portée 16 blocs) dans les catégories « Créatures amicales » (voix) et « Blocs » (travaux) :
// chaque joueur les règle avec ses curseurs. Événements atheria:vie.* sans sous-titre (sounds.json).
var VIE = {
  rayonJoueur: 20,
  pres: 4,             // distance max entre deux interlocuteurs
  pauseConv: [1200, 3600],
  pauseTravail: [120, 400],
  pauseGarde: [160, 500],
  pauseFoule: [12, 40],
  danger: 24,
  convParVille: 2,
  pas: 0,
  conv: {},            // ville -> nombre de conversations en cours
  calme: {},           // clé (habitant ou paire) -> tick à partir duquel il peut reparler / retravailler
  blesse: {},          // joueur -> tick de la dernière blessure
  moment: {},          // ville -> moment de la journée au dernier passage (cloches)
  groupe: {},          // ville -> tick du prochain segment du groupe électrogène
  apres: {}            // ville -> tick de fin du dernier danger (réparations, puis la vie reprend peu à peu)
}
// au poste : une radio grésille ; un blessé gémit ; un pêcheur lance sa ligne
var VIE_POSTES = { blesse: ['atheria:vie.gemit', 0.18, 0.75], pecheur: ['atheria:vie.peche', 0.3, 1.0] }
// travail:<groupe> -> genre de bruit (groupe inconnu : rien, on ne fait pas de bruit au hasard)
var VIE_TRAVAUX = {
  atelier: 'metal', groupes: 'metal', portique: 'metal', barrage: 'metal',
  cuisine: 'cuisine', fourneau: 'cuisine', feu: 'cuisine',
  infirmerie: 'soins', soins: 'soins',
  magasin: 'bois', entrepot: 'bois', camp: 'bois', grange: 'bois', abri: 'bois', place: 'bois',
  champs_s: 'champs', champs_n: 'champs', foin: 'champs',
  eau: 'eau', fouille: 'gravats'
}
// [événement, volume, nombre de coups min, max, écart entre coups en ticks min, max]
var VIE_GENRES = {
  metal:   ['atheria:vie.metal', 0.22, 3, 6, 10, 18],
  cuisine: ['atheria:vie.cuisine', 0.3, 2, 4, 14, 30],
  soins:   ['atheria:vie.soins', 0.3, 2, 3, 16, 30],
  bois:    ['atheria:vie.bois', 0.3, 2, 4, 12, 24],
  champs:  ['atheria:vie.champs', 0.3, 3, 5, 12, 20],
  eau:     ['atheria:vie.eau', 0.3, 1, 2, 30, 50],
  gravats: ['atheria:vie.gravats', 0.3, 2, 4, 10, 20]
}

function vieAlea(a, b) { return a + Math.random() * (b - a) }

// une voix stable par habitant (hauteur tirée de son id), plus aiguë pour les enfants
function vieVoix(v, h) {
  // rang de l'habitant dans sa ville (charCodeAt renvoie un caractère sous Rhino : NaN, plus aucune voix)
  var n = (Math.max(0, v.habitants.indexOf(h)) * 37) % 1000
  if (v.metiers[h[3]].enfant) return 1.35 + (n % 15) / 100
  return 0.8 + (n % 32) / 100
}

function vieJouer(server, son, cat, x, y, z, vol, hauteur) {
  if (!isFinite(vol) || !isFinite(hauteur)) hauteur = isFinite(hauteur) ? hauteur : 1, vol = isFinite(vol) ? vol : 0.3
  server.runCommandSilent('execute in minecraft:overworld positioned ' + x.toFixed(1) + ' ' + y.toFixed(1) + ' ' + z.toFixed(1) +
    ' run playsound ' + son + ' ' + cat + ' @a[distance=..24] ~ ~1.6 ~ ' + vol.toFixed(2) + ' ' + Math.max(0.5, Math.min(2, hauteur)).toFixed(2))
}

// alerte de ville : tempête, horde, ou attaque du district de Longoni (atheria_live_siege.js), comme atheria_habitants.js
function vieAlerteVille(server, nomVille) {
  return { tempete: server.persistentData.getLong('atheria_tempete_fin') > Date.now(), horde: atheriaHabScore(server, '#horde') > 0 ||
    (nomVille == 'longoni' && typeof atheriaSiegeEnCours === 'function' && atheriaSiegeEnCours()) }
}

// revérifié avant chaque réplique et chaque coup de travaux : un danger coupe net ce qui était programmé
function vieToujoursCalme(server, nomVille, ent) {
  if (!ent.isAlive()) return false
  var a = vieAlerteVille(server, nomVille)
  return !a.tempete && !a.horde && !vieDanger(server.overworld(), ent.x, ent.y, ent.z)
}

function vieDispo(cle, t) { return !(VIE.calme[cle] > t) }

function vieConversation(server, v, a, b, nuit, voixF) {
  var t = VIE.pas, cle = [a.h[0], b.h[0]].sort().join('+')
  VIE.calme[cle] = t + Math.floor(vieAlea(VIE.pauseConv[0], VIE.pauseConv[1]))
  VIE.calme[a.h[0]] = VIE.calme[b.h[0]] = t + 200
  VIE.conv[v.nom] = (VIE.conv[v.nom] || 0) + 1
  var repliques = Math.floor(vieAlea(3, 7)), delai = 0, vol = (nuit ? 0.22 : 0.42) * (voixF || 1), coupee = { oui: false }
  for (var i = 0; i < repliques; i++) {
    var qui = i % 2 ? b : a
    var son = i == repliques - 1 ? (Math.random() < 0.5 ? 'atheria:vie.oui' : 'atheria:vie.non') : 'atheria:vie.parle'
    delai += Math.floor(vieAlea(24, 56))
    ;(function (qui, son, fin) {
      server.scheduleInTicks(delai, () => {
        if (!coupee.oui && !vieToujoursCalme(server, v.nom, qui.e)) coupee.oui = true   // la conversation s'arrête là, sans finir la phrase
        if (!coupee.oui) vieJouer(server, son, 'neutral', qui.e.x, qui.e.y, qui.e.z, vol * vieAlea(0.85, 1.1), qui.voix + vieAlea(-0.04, 0.04))
        if (fin) VIE.conv[v.nom] = Math.max(0, (VIE.conv[v.nom] || 1) - 1)
      })
    })(qui, son, i == repliques - 1)
  }
}

function vieTravail(server, v, h, ent, genre) {
  var g = VIE_GENRES[genre], n = Math.floor(vieAlea(g[2], g[3] + 1)), delai = 0, coupe = { oui: false }
  VIE.calme['t:' + h[0]] = VIE.pas + Math.floor(vieAlea(VIE.pauseTravail[0], VIE.pauseTravail[1]))
  for (var i = 0; i < n; i++) {
    delai += Math.floor(vieAlea(g[4], g[5]))
    server.scheduleInTicks(delai, () => {
      if (!coupe.oui && !vieToujoursCalme(server, v.nom, ent)) coupe.oui = true
      if (!coupe.oui) vieJouer(server, g[0], 'block', ent.x, ent.y - 0.8, ent.z, g[1] * vieAlea(0.8, 1.1), vieAlea(0.9, 1.15)) })
  }
}

// danger autour d'un point : un monstre ou un infecté à moins de 24 blocs
function vieDanger(level, x, y, z) {
  var d = VIE.danger, trouve = false
  level.getEntitiesOfClass(HabMonstre, new HabAABB(x - d, y - 12, z - d, x + d, y + 12, z + d)).forEach(m => { if (m.isAlive() && !m.tags.contains('ahab')) trouve = true })
  if (trouve) return true
  level.getEntities(null, new HabAABB(x - d, y - 12, z - d, x + d, y + 12, z + d)).forEach(m => { if (!trouve && m.isAlive() && HAB_INFECTES.test('' + m.type)) trouve = true })
  return trouve
}

// signal de camp (barre de fer frappée, jamais une cloche d'église) au repas du soir et au couvre-feu (3 coups au centre, joueurs de la ville seulement)
function vieCloches(server, v, moment, enAlerte) {
  var avant = VIE.moment[v.nom]
  VIE.moment[v.nom] = moment
  if (!avant || avant == moment || enAlerte || (moment != 'soir' && moment != 'nuit') || v.cloche === false) return
  var z = v.zone, cx = (z[0] + z[2]) / 2, cz = (z[1] + z[3]) / 2, y = server.overworld().getHeight(Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').MOTION_BLOCKING_NO_LEAVES, Math.floor(cx), Math.floor(cz)) + 4
  for (var i = 0; i < 3; i++) server.scheduleInTicks(i * 34, () => server.runCommandSilent('execute in minecraft:overworld positioned ' + cx + ' ' + y + ' ' + cz +
    ' run playsound atheria:vie.gong block @a[distance=..160] ~ ~ ~ 2.5 ' + (moment == 'nuit' ? '0.6' : '0.75')))
}

function vieDehors(level, ent) { return level.canSeeSky(ent.blockPosition().above()) }

// la nuit, le groupe électrogène du district (Longoni est éclairé) ronronne au centre ; coupé pendant une alerte
// segments de 12 s fondus, relancés toutes les 9,5 s : jamais de boucle audible. Volume 1,75 = portée de 28 blocs
// (16 x 1,75) ; le niveau entendu reste celui de sounds.json (0,55), le jeu plafonne le gain à 1.
function vieGroupe(server, v, nuit, enAlerte) {
  if (v.nom != 'longoni' || !nuit || enAlerte || VIE.pas < (VIE.groupe[v.nom] || 0)) return
  VIE.groupe[v.nom] = VIE.pas + 190
  var z = v.zone, cx = (z[0] + z[2]) / 2, cz = (z[1] + z[3]) / 2
  var y = server.overworld().getHeight(Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').MOTION_BLOCKING_NO_LEAVES, Math.floor(cx), Math.floor(cz)) + 1
  server.runCommandSilent('execute in minecraft:overworld positioned ' + cx + ' ' + y + ' ' + cz + ' run playsound atheria:vie.groupe block @a[distance=..30] ~ ~ ~ 1.75 ' + vieAlea(0.98, 1.02).toFixed(2))
}

function vieVille(server, v, joueurs) {
  var e = HAB.etat[v.nom]
  if (!e || !e.actif) return
  var level = server.overworld(), now = atheriaHabMaintenant(), t = VIE.pas
  var moment = atheriaHabMoment(level.getDayTime()), nuit = moment == 'nuit'
  var alerte = vieAlerteVille(server, v.nom)
  var enAlerte = alerte.tempete || alerte.horde
  if (e.alerte) Object.keys(e.alerte).forEach(k => { if (now - e.alerte[k] < 60000) enAlerte = true })
  if (enAlerte) VIE.apres[v.nom] = { t: t, horde: alerte.horde || (VIE.apres[v.nom] && VIE.apres[v.nom].horde && VIE.apres[v.nom].t > t - 40) }
  // après un danger : 0 au départ, la vie revient en 5 min (les gens ressortent, reparlent doucement)
  var depuis = VIE.apres[v.nom] ? t - VIE.apres[v.nom].t : 1e9, reprise = Math.min(1, depuis / 6000)
  var reparer = VIE.apres[v.nom] && VIE.apres[v.nom].horde && depuis < 3600
  vieCloches(server, v, moment, enAlerte)
  vieGroupe(server, v, nuit, enAlerte)
  // sous la pluie, personne ne travaille ni ne bavarde à découvert
  var pluie = level.isRaining()
  joueurs.forEach(p => {
    if (VIE.blesse['' + p.username] > t - 200) return
    var r = VIE.rayonJoueur, r2 = r * r, proches = []
    v.habitants.forEach(h => {
      var ent = e.ents[h[0]]
      if (!ent || !ent.isAlive() || ent.distanceToSqr(p) > r2) return
      var c = atheriaHabConsigne(v, h, moment, alerte)
      var sorte = c.split(':')[0]
      if (sorte == 'dormir' || sorte == 'abri') return
      proches.push({ h: h, e: ent, sorte: sorte, groupe: c.split(':')[1], garde: !!v.metiers[h[3]].garde, voix: vieVoix(v, h),
        arret: ent.getNavigation().isDone() })
    })
    if (!proches.length) return
    var danger = enAlerte || vieDanger(level, p.x, p.y, p.z)
    // un joueur arme au poing : on baisse la voix, on parle moins
    var arme = /^tacz:|gun|rifle|pistol/.test('' + p.mainHandItem.id)
    var voixF = arme ? 0.6 : 1
    // frôlé : la personne réagit, une fois de temps en temps
    if (!danger) proches.forEach(q => {
      if (!q.arret || q.e.distanceToSqr(p) > 6.25 || !vieDispo('fr:' + q.h[0], t)) return
      VIE.calme['fr:' + q.h[0]] = t + 600
      vieJouer(server, Math.random() < 0.5 ? 'atheria:vie.parle' : 'atheria:vie.non', 'neutral', q.e.x, q.e.y, q.e.z, 0.35 * voixF, q.voix)
    })
    // gardes : équipement pendant la ronde, un mot au poste ; en danger, une réplique sèche (voix basse)
    proches.forEach(q => {
      if (!q.garde || !vieDispo('g:' + q.h[0], t)) return
      VIE.calme['g:' + q.h[0]] = t + Math.floor(vieAlea(VIE.pauseGarde[0], VIE.pauseGarde[1])) * (danger ? 0.5 : 1)
      if (danger) vieJouer(server, 'atheria:vie.non', 'neutral', q.e.x, q.e.y, q.e.z, 0.45, q.voix - 0.08)
      else if (!q.arret) vieJouer(server, 'atheria:vie.garde', 'neutral', q.e.x, q.e.y - 0.6, q.e.z, 0.2, vieAlea(0.9, 1.1))
      else if (reparer) vieTravail(server, v, q.h, q.e, 'bois')
      else if (Math.random() < 0.25) vieJouer(server, 'atheria:vie.radio', 'neutral', q.e.x, q.e.y - 0.4, q.e.z, 0.22, vieAlea(0.9, 1.05))
      else if (Math.random() < 0.35) vieJouer(server, 'atheria:vie.parle', 'neutral', q.e.x, q.e.y, q.e.z, (nuit ? 0.2 : 0.3) * voixF, q.voix)
    })
    if (danger) return
    // postes particuliers (blessés à l'infirmerie, pêcheurs)
    proches.forEach(q => {
      var ps = VIE_POSTES[q.h[3]]
      if (!ps || !q.arret || !vieDispo('p:' + q.h[0], t)) return
      VIE.calme['p:' + q.h[0]] = t + Math.floor(vieAlea(500, 1400))
      vieJouer(server, ps[0], 'neutral', q.e.x, q.e.y, q.e.z, ps[1], ps[2] * vieAlea(0.95, 1.05))
    })
    if (Math.random() > reprise) return
    // travaux, de jour
    if (!nuit) proches.forEach(q => {
      if (q.sorte != 'travail' || !q.arret || (pluie && vieDehors(level, q.e))) return
      var genre = VIE_TRAVAUX[q.groupe]
      if (!genre || !vieDispo('t:' + q.h[0], t) || !vieDispo(q.h[0], t)) return
      if (Math.random() < 0.5) vieTravail(server, v, q.h, q.e, genre)
      else VIE.calme['t:' + q.h[0]] = t + Math.floor(vieAlea(40, 120))
    })
    // conversations : deux personnes arrêtées l'une près de l'autre (la nuit, seulement des gardes)
    if ((VIE.conv[v.nom] || 0) < VIE.convParVille) {
      var libres = proches.filter(q => q.arret && vieDispo(q.h[0], t) && (!nuit || q.garde) && q.sorte != 'travail' || (q.arret && q.sorte == 'travail' && Math.random() < 0.15 && vieDispo(q.h[0], t)))
      var faite = false
      for (var i = 0; i < libres.length && !faite; i++) for (var j = i + 1; j < libres.length && !faite; j++) {
        var a = libres[i], b = libres[j]
        if (a.e.distanceToSqr(b.e) > VIE.pres * VIE.pres || !vieDispo([a.h[0], b.h[0]].sort().join('+'), t)) continue
        if (pluie && (vieDehors(level, a.e) || vieDehors(level, b.e))) continue
        if (Math.random() < (arme ? 0.2 : 0.4)) { vieConversation(server, v, a, b, nuit, voixF); faite = true }
      }
    }
    // foule : 6 personnes ou plus autour du joueur, de jour : un murmure diffus, porté par les gens présents
    var nb = proches.filter(q => !q.garde || q.arret).length
    if (!nuit && !pluie && nb >= 6 && vieDispo('f:' + v.nom + ':' + p.username, t)) {
      VIE.calme['f:' + v.nom + ':' + p.username] = t + Math.floor(vieAlea(VIE.pauseFoule[0], VIE.pauseFoule[1]) * 12 / Math.min(12, nb))
      var q = proches[Math.floor(Math.random() * proches.length)]
      vieJouer(server, 'atheria:vie.parle', 'neutral', q.e.x, q.e.y, q.e.z, 0.15 + 0.01 * Math.min(10, nb), q.voix + vieAlea(-0.05, 0.05))
    }
  })
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 20 != 9 || typeof HAB === 'undefined' || !HAB_EN_LIGNE) return
  VIE.pas = server.tickCount
  var joueurs = []
  server.players.forEach(p => { if (('' + p.level.dimension) === 'minecraft:overworld' && p.isAlive() && !p.isSpectator()) joueurs.push(p) })
  if (!joueurs.length) return
  Object.keys(HAB.villes).forEach(n => {
    var v = HAB.villes[n], z = v.zone, r = VIE.rayonJoueur + 8
    var ici = joueurs.filter(p => p.x > z[0] - r && p.x < z[2] + r && p.z > z[1] - r && p.z < z[3] + r)
    if (!ici.length) return
    try { vieVille(server, v, ici) } catch (x) { console.error('[Atheria vie] ' + n + ' : ' + x) }
  })
  // ménage des délais périmés (une fois par minute)
  if (server.tickCount % 1200 == 9) Object.keys(VIE.calme).forEach(k => { if (VIE.calme[k] < VIE.pas) delete VIE.calme[k] })
})

// un joueur blessé n'entend plus que le combat pendant 10 s
EntityEvents.afterHurt(event => {
  var e = event.entity
  if (e && e.isPlayer()) VIE.blesse['' + e.username] = e.server.tickCount
})
