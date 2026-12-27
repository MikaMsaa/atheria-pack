// Rallye de la RN1, lot 7 « ralenti » : avant le podium, tout le monde revoit le plus beau dépassement de la course, au
// ralenti et de près (choix de Mika du 25/12, maquette 3).
//  - pendant la course, chaque voiture est relevée tous les 2 ticks ; ses 8 dernières secondes sont gardées ;
//  - quand une voiture en passe une autre à moins de 7 blocs, le dépassement reçoit une note (place prise, la tête vaut
//    le plus ; écart ; vitesse ; moment de la course). 1,6 s plus tard, s'il est le meilleur de la course, il garde la
//    trajectoire des voitures (4,2 s) et ses 2 plans de caméra, choisis sur place tant que le terrain y est chargé ;
//  - à la fin, le film du podium s'ouvre sur lui (rspPodium appelle rraPreparer) : image noire, les spectateurs du podium
//    sont emmenés 42 blocs au-dessus de l'endroit ; des copies des voitures, leurs équipages à bord (pantins à la peau des
//    joueurs), refont le dépassement à 0,4 fois la vitesse, filmées de derrière puis du bord de la route ; l'image se
//    ferme, chacun est ramené, le film du podium commence.
// Copies, pantins, sièges et repère portent la marque de la soirée (retirés à la fin, refusés au chargement hors soirée) ;
// les copies sont aussi notées pour la purge des voitures du rallye. Rien n'est écrit sur la carte.
// Rien dans RAL : après un /reload en pleine course, cette course n'a pas de ralenti.
var RRA = {
  pas: 2,            // ticks entre deux relevés
  garde: 8,          // secondes de trajectoire gardées pour chaque voiture
  avant: 2.6,        // secondes de course montrées avant le dépassement
  apres: 1.6,        // et après
  coupe: 1.8,        // seconde de l'extrait où la caméra de poursuite laisse place à celle du bord de la route
  lent: 0.4,         // vitesse du ralenti
  ecart: 7,          // blocs entre les 2 voitures quand l'une passe l'autre, au plus
  rayon: 26,         // une 3e voiture à moins de 26 blocs du dépassement est rejouée aussi
  departMin: 60,     // ticks après le feu vert avant de compter (les voitures sortent de la grille)
  haut: 42,          // blocs au-dessus du dépassement où attendent les spectateurs, hors de l'image
  noir: 3.0,         // secondes d'image noire avant le ralenti : les spectateurs arrivent, le terrain se charge chez eux
  noirRetour: 2.6,   // et après, pendant le retour au podium, que leur jeu a déchargé entre-temps
  avance: 1          // copies : avance donnée à la position envoyée aux joueurs, qui la suivent avec retard (0 = sans)
}
var RRA_S = null   // relevés, dépassements en attente, meilleur, ralenti en cours (objets du jeu : jamais dans RAL)

function rraEtat() { return RRA_S || (RRA_S = { tampons: {}, ordre: {}, attente: [], meilleur: null, jeu: null }) }
function rraC2(x) { return x * x }
function rraDa(d) { return ((d % 360) + 540) % 360 - 180 }

// ---------- relevés : [tick, x, y, z, tangage, lacet, roulis, point du tracé, braquage] ----------
function rraReleve(server, tick) {
  var S = rraEtat(), N = Math.round(RRA.garde * 20 / RRA.pas)
  RAL.voitures.forEach(q => {
    if (!q.membres.length || q.retiree || q.abandon) return
    var v = ralV(server, q)
    if (v == null) return
    var b = S.tampons[q.n] || (S.tampons[q.n] = { l: [], k: 0 }), a = v.orientation.angles
    var e = [tick, v.position.x, v.position.y, v.position.z, a.x, a.y, a.z, q.idx, rmtsVar(v, 'rudder').currentValue]
    if (b.l.length < N) b.l.push(e); else { b.l[b.k] = e; b.k = (b.k + 1) % N }
  })
}
// le relevé r crans avant le dernier (0 = le dernier), null s'il n'existe pas
function rraCran(b, r) {
  var n = b.l.length
  return r >= n ? null : b.l[((b.k || n) - 1 - r + n) % n]
}
function rraListe(b) { return b.l.slice(b.k).concat(b.l.slice(0, b.k)) }
// position le long de la route, et de côté (positif à droite du sens de marche)
function rraLong(e) { var t = ralTrace(), i = Math.max(0, Math.min(t.n - 1, e[7])); return t.s[i] + (e[1] - t.x[i]) * t.dx[i] + (e[3] - t.z[i]) * t.dz[i] }
// le relevé à ce tick, interpolé, dans une liste dans l'ordre
function rraA(l, tick) {
  if (!l.length) return null
  if (tick <= l[0][0]) return l[0]
  for (var i = 1; i < l.length; i++) if (l[i][0] >= tick) {
    var a = l[i - 1], b = l[i], f = (tick - a[0]) / Math.max(1, b[0] - a[0])
    return [tick, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, a[3] + (b[3] - a[3]) * f, a[4] + rraDa(b[4] - a[4]) * f,
      a[5] + rraDa(b[5] - a[5]) * f, a[6] + rraDa(b[6] - a[6]) * f, f < 0.5 ? a[7] : b[7], a[8] + (b[8] - a[8]) * f]
  }
  return l[l.length - 1]
}
function rraVitesse(b) {   // blocs par tick sur les 10 derniers ticks
  var z = rraCran(b, 0), a = rraCran(b, 5)
  return z && a ? Math.sqrt(rraC2(z[1] - a[1]) + rraC2(z[3] - a[3])) / Math.max(1, z[0] - a[0]) : 0
}
function rraVirage(b) {    // degrés tournés pendant la dernière seconde
  var z = rraCran(b, 0), a = rraCran(b, 10)
  return z && a ? Math.abs(rraDa(z[5] - a[5])) : 0
}

// ---------- les dépassements ----------
function rraCandidats(server, tick) {
  var S = rraEtat(), cur = [], avant = S.ordre, depuis = tick - RAL.tickDepart
  RAL.voitures.forEach(q => {
    var b = S.tampons[q.n], e = b && rraCran(b, 0)
    if (e && e[0] == tick && !q.fini && !(q.gel > 0) && !(q.vide > 0) && !(q.sansPilote > 0)) cur.push({ q: q, b: b, e: e, s: rraLong(e) })
  })
  S.ordre = {}
  cur.forEach(c => { S.ordre[c.q.n] = c.s })
  if (depuis < RRA.departMin) return
  cur.forEach(A => cur.forEach(B => {
    if (A === B || avant[A.q.n] == null || avant[B.q.n] == null || !(avant[A.q.n] < avant[B.q.n] && A.s > B.s)) return   // A était derrière B, il est devant
    var d = Math.sqrt(rraC2(A.e[1] - B.e[1]) + rraC2(A.e[2] - B.e[2]) + rraC2(A.e[3] - B.e[3])), va = rraVitesse(A.b), vb = rraVitesse(B.b)
    // une voiture à l'arrêt ou presque n'est pas dépassée : elle est laissée sur place
    if (d > RRA.ecart || va < 0.45 || vb < va * 0.45) return
    var rang = 1 + (RAL.arrivees || 0) + cur.filter(o => o.s > A.s).length
    var note = (rang == 1 ? 3 : rang <= 3 ? 2 : 1) * (1 + 1.5 * Math.max(0, 1 - d / RRA.ecart)) * (0.6 + 0.4 * Math.min(1, va / 1.5)) *
      (depuis < 400 ? 0.6 : 1) * (0.85 + 0.15 * A.e[7] / ralTrace().arrivee) * (rraVirage(A.b) > 12 ? 1.15 : 1)
    if (S.meilleur && note <= S.meilleur.note) return
    // une passe d'armes : seul le dernier échange entre les deux compte
    S.attente = S.attente.filter(c => !((c.a == A.q.n && c.b == B.q.n) || (c.a == B.q.n && c.b == A.q.n)))
    S.attente.push({ note: note, tick: tick, a: A.q.n, b: B.q.n, rang: rang })
    if (S.attente.length > 4) { S.attente.sort((x, y) => y.note - x.note); S.attente.length = 4 }
  }))
}
// force : la course est finie, ceux qui attendent la suite sont gardés avec ce qu'il y a
function rraCapturer(server, tick, force) {
  var S = rraEtat()
  S.attente = S.attente.filter(c => {
    if (!force && tick < c.tick + Math.round(RRA.apres * 20) + 2) return true
    try { rraGarder(server, c) } catch (e) { console.error('[Atheria rallye] ralenti, dépassement du n° ' + c.a + ' : ' + e) }
    return false
  })
}
function rraGarder(server, c) {
  var S = rraEtat(), t0 = c.tick - Math.round(RRA.avant * 20), t1 = c.tick + Math.round(RRA.apres * 20)
  if (S.meilleur && c.note <= S.meilleur.note) return
  var qa = RAL.voitures.find(q => q.n == c.a), qb = RAL.voitures.find(q => q.n == c.b)
  if (!qa || !qb || !S.tampons[c.a] || !S.tampons[c.b]) return
  var extrait = q => rraListe(S.tampons[q.n]).filter(e => e[0] >= t0 - RRA.pas && e[0] <= t1 + RRA.pas)
  // tout l'avant, et au moins 0,6 s d'après, pour chaque voiture rejouée
  var couvre = l => l.length > 1 && l[0][0] <= t0 + RRA.pas && l[l.length - 1][0] >= c.tick + 12
  var la = extrait(qa), lb = extrait(qb)
  if (!couvre(la) || !couvre(lb)) return
  if (rraLong(la[la.length - 1]) <= rraLong(lb[lb.length - 1])) return   // repassé derrière : ce n'était qu'une passe d'armes
  var voitures = [{ q: qa, l: la }, { q: qb, l: lb }], ea = rraA(la, c.tick), tiers = null, dmin = RRA.rayon
  RAL.voitures.forEach(q => {
    if (q === qa || q === qb || !S.tampons[q.n]) return
    var l = extrait(q), e = couvre(l) ? rraA(l, c.tick) : null, d = e ? Math.sqrt(rraC2(e[1] - ea[1]) + rraC2(e[3] - ea[3])) : 1e9
    if (d < dmin) { dmin = d; tiers = { q: q, l: l } }
  })
  if (tiers) voitures.push(tiers)
  var plans = rraPlans(server.overworld(), voitures, c.tick, t0, t1)
  if (!plans) { console.info('[Atheria rallye] ralenti : le n° ' + c.a + ' passe le n° ' + c.b + ', aucune place pour la caméra'); return }
  var t = ralTrace(), km = ('' + Math.round(t.s[ea[7]] / 100) / 10).replace('.', ',')
  var lieu = typeof RLP === 'object' && RLP.avant ? RLP.avant[Math.max(1, Math.min(4, (qa.porte || 0) + 1))] : ''
  S.meilleur = { note: c.note, tick: c.tick, t0: t0, a: c.a, b: c.b, rang: c.rang, km: km, lieu: lieu, plans: plans,
    voitures: voitures.map(o => ({ n: o.q.n, modele: o.q.modele, sub: o.q.sub, membres: o.q.membres.slice(), peaux: o.q.membres.map(nom => { var p = ralJoueur(server, nom); return p ? '' + p.getStringUuid() : '' }), l: o.l })) }
  console.info('[Atheria rallye] ralenti : le n° ' + c.a + ' passe le n° ' + c.b + ' au km ' + km + ' pour la place ' + c.rang + ' (note ' + c.note.toFixed(2) + ', ' + voitures.length + ' voitures rejouées)')
}

// Les 2 plans : la poursuite (derrière les voitures, du début de l'extrait à la coupe) et le bord de la route (juste après
// le dépassement, du côté où il s'est fait). Le terrain est lu maintenant, chargé autour des voitures. null : pas de place.
function rraPlans(level, voitures, tPasse, t0, t1) {
  var la = voitures[0].l, lb = voitures[1].l, tc = t0 + Math.round(RRA.coupe * 20)
  var dir = (l, tk) => { var a = rraA(l, tk - 4), b = rraA(l, tk + 4), dx = b[1] - a[1], dz = b[3] - a[3], n = Math.sqrt(dx * dx + dz * dz) || 1; return [dx / n, dz / n] }
  var ea = rraA(la, tPasse), eb = rraA(lb, tPasse), h = dir(la, tPasse)
  var cote = (ea[1] - eb[1]) * -h[1] + (ea[3] - eb[3]) * h[0] >= 0 ? 1 : -1   // côté où passe la voiture qui double
  // la caméra ne passe jamais à moins de 3,5 blocs d'une voiture rejouée (les copies arrivent avec un peu de retard chez
  // les joueurs : à 2,5 blocs, la poursuite est entrée dans un pilote au banc le 25/12)
  var loin = (p, tk) => voitures.every(o => { var e = rraA(o.l, tk); return rraC2(e[1] - p[0]) + rraC2(e[2] + 0.8 - p[1]) + rraC2(e[3] - p[2]) > 12.25 })
  // ... sur tout le trajet de la poursuite, pas seulement à ses 3 points
  var loinTrajet = pts => { for (var tk = t0; tk <= tc; tk += 2) { var u = (tk - t0) / (tc - t0) * 2, k = Math.min(1, Math.floor(u)), f = u - k, a = pts[k], b = pts[k + 1]; if (!loin([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f], tk)) return false } return true }
  var ticks = [t0, Math.round((t0 + tc) / 2), tc], poursuite = null
  ;[[9, 3.4, 1.2], [7, 4.6, 0.6], [11, 5.8, 1.5], [6, 2.6, 2.2]].some(o => {
    var pts = ticks.map(tk => {
      var a = rraA(la, tk), b = rraA(lb, tk), d = dir(la, tk), m = [(a[1] + b[1]) / 2, Math.max(a[2], b[2]), (a[3] + b[3]) / 2]
      return [m[0] - d[0] * o[0] - d[1] * o[2] * cote, m[1] + o[1], m[2] - d[1] * o[0] + d[0] * o[2] * cote]
    })
    if (!lcChemin(level, pts) || !loinTrajet(pts)) return false
    if (!pts.every((p, k) => { var e = rraA(la, ticks[k]); return lcTrajet(level, p, [e[1], e[2] + 1, e[3]]) })) return false
    poursuite = pts
    return true
  })
  if (!poursuite) return null
  var ref = rraA(la, tPasse + 6), hr = dir(la, tPasse + 6), vus = [tc, tPasse, t1].map(tk => { var e = rraA(la, tk); return [e[1], e[2] + 1, e[3]] }), bord = null
  ;[cote, -cote].some(sens => [[6, 1.3, 2], [5, 2.2, 3.5], [8, 1.7, 1], [4.5, 3.4, 4.5]].some(o => {
    var c0 = [ref[1] + hr[0] * o[2] - hr[1] * o[0] * sens, ref[2] + o[1], ref[3] + hr[1] * o[2] + hr[0] * o[0] * sens], c1 = [c0[0] + hr[0] * 1.2, c0[1], c0[2] + hr[1] * 1.2]
    if (!lcChemin(level, [c0, c1]) || !vus.every(p => lcTrajet(level, c1, p))) return false
    for (var tk = tc; tk <= t1; tk += 4) if (!loin(c0, tk) || !loin(c1, tk)) return false
    bord = { pts: [c0, c1], regard: vus[1] }
    return true
  }))
  if (!bord) return null
  // la zone à garder chargée pendant le ralenti : les voitures et les caméras, 24 blocs autour
  var x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, voir = (x, z) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z) }
  voitures.forEach(o => o.l.forEach(e => voir(e[1], e[3])))
  poursuite.concat(bord.pts).forEach(p => voir(p[0], p[2]))
  return { poursuite: poursuite, bord: bord, ciel: [ea[1], ea[2] + RRA.haut, ea[3]], zone: [Math.floor(x0 - 24), Math.floor(z0 - 24), Math.floor(x1 + 24), Math.floor(z1 + 24)] }
}

// ---------- le ralenti, au début du film du podium ----------
// Appelée par rspPodium avant d'écrire les films. null : pas de ralenti. Sinon { duree, retour, filmer(f), demarrer(vus) } :
// duree = secondes du film prises avant le podium ; retour = seconde du film où chacun doit être ramené au podium.
function rraPreparer(server, l) {
  if (!RAL.on) return null
  var S = rraEtat()
  rraCapturer(server, server.tickCount, true)
  var M = S.meilleur, equipiers = {}
  if (!M) return null
  l.forEach(q => { if (!q.abandon) q.membres.forEach(nom => { equipiers[nom] = true }) })
  M.repere = '' + Java.loadClass('java.util.UUID').randomUUID()
  var dB = lcR(RRA.coupe / RRA.lent), dC = lcR((RRA.avant + RRA.apres - RRA.coupe) / RRA.lent + 0.5)
  M.duree = lcR(RRA.noir + dB + dC + RRA.noirRetour)
  var qa = RAL.voitures.find(q => q.n == M.a), qb = RAL.voitures.find(q => q.n == M.b)
  var nom = q => q ? rspNomCourt(q, 22) : '', place = M.rang == 1 ? 'prend la tête' : 'prend la ' + rspRang(M.rang) + ' place'
  return {
    duree: M.duree,
    retour: lcR(M.duree - RRA.noirRetour + 0.15),
    // les plans et les sons du ralenti, au début du film (vide) : les mêmes pour tous
    filmer: f => {
      var P = M.plans, fPasse = RRA.noir + RRA.avant / RRA.lent
      f.plan(RRA.noir, [P.poursuite[0], P.poursuite[0]], P.bord.regard)
      f.ev.push({ t: 0, fondu: 'fermeture', duree: 0.01 })   // noir jusqu'à la poursuite : les spectateurs arrivent, le terrain se charge
      f.dejaNoir = true
      f.plan(dB, P.poursuite, P.bord.regard)
      var pB = f.plans[f.plans.length - 1]
      pB.doux = false; pB.regard_entite = M.repere; pB.regard_decalage = [0, 0.6, 0]
      f.plan(dC, P.bord.pts, P.bord.regard)
      var pC = f.plans[f.plans.length - 1]
      pC.doux = false; pC.regard_entite = M.repere; pC.regard_decalage = [0, 0.6, 0]
      f.plan(RRA.noirRetour, [P.bord.pts[1], P.bord.pts[1]], P.bord.regard)
      f.ev.push({ t: lcR(f.t - RRA.noirRetour), fondu: 'fermeture', duree: 0.01 })   // noir : chacun est ramené au podium
      f.dejaNoir = true   // le plan suivant (le podium) s'ouvre sans repasser par l'image du bord de la route
      f.ev.push({ t: lcR(RRA.noir + 0.35), carte: { titre: 'Ralenti', icone: qa ? ralObjet(qa) : '', lignes: ['Le dépassement de la course, km ' + M.km + (M.lieu ? ', ' + M.lieu : '') + '.',
        'N° ' + M.a + ' (' + nom(qa) + ') passe le n° ' + M.b + ' (' + nom(qb) + ') et ' + place + '.'] }, duree: 4.6 })
      f.ev.push({ t: lcR(RRA.noir), son: 'minecraft:block.beacon.power_select', volume: 0.5, hauteur: 0.6 })
      f.ev.push({ t: lcR(fPasse - 1.5), son: 'minecraft:entity.warden.heartbeat', volume: 1, hauteur: 0.9 })
      f.ev.push({ t: lcR(fPasse - 0.75), son: 'minecraft:entity.warden.heartbeat', volume: 1, hauteur: 0.9 })
      f.ev.push({ t: lcR(fPasse - 0.2), son: 'minecraft:item.trident.riptide_1', volume: 0.8, hauteur: 0.6 })
      f.ev.push({ t: lcR(f.t - RRA.noirRetour - 0.5), son: 'minecraft:block.beacon.deactivate', volume: 0.5, hauteur: 0.8 })
    },
    demarrer: vus => { if (vus.length) rraDemarrer(server, M, vus, equipiers) }
  }
}

function rraDemarrer(server, M, vus, equipiers) {
  var R = { M: M, copies: [], equipiers: equipiers, vus: vus.map(p => ({ nom: '' + p.username, pos: [p.x, p.y, p.z], regard: lcRegard(p) })), debutMs: Date.now() + (1.2 + RRA.noir) * 1000, k: 0 }
  RRA_S.jeu = R
  RAL.ralentiIds = []
  // chargé de force dès maintenant : l'endroit du dépassement (les copies y sont posées à l'arrivée des spectateurs) et
  // le podium (personne n'y reste pendant le ralenti : ses voitures, son décor et l'hélicoptère y attendent)
  var b = RALLYE.podiumBoite
  R.zones = [M.plans.zone, [b[0] - 32, b[2] - 32, b[3] + 32, b[5] + 32]]
  R.zones.forEach(z => rspCmd(server, 'forceload add ' + z.join(' ')))
  var vivant = () => RRA_S && RRA_S.jeu === R && RAL.on && RAL.phase == 'podium'
  server.scheduleInTicks(24, () => { if (vivant()) rraEmmener(server, R) })   // image noire : le film a commencé
  server.scheduleInTicks(26, () => { if (vivant()) try { rraPoser(server, R) } catch (e) { console.error('[Atheria rallye] ralenti, copies : ' + e) } })
  server.scheduleInTicks(Math.round((1.2 + M.duree - RRA.noirRetour + 0.1) * 20), () => { if (RRA_S && RRA_S.jeu === R) rraFinir(server, R, true) })
}

// les spectateurs, chacun sur un siège invisible au-dessus de l'endroit, hors de l'image
function rraEmmener(server, R) {
  var c = R.M.plans.ciel
  R.vus.forEach((o, k) => {
    var p = ralJoueur(server, o.nom)
    if (p == null) return
    rmtsFaireDescendre(p)
    var x = rspN(c[0] + (k % 4) * 0.6), y = rspN(c[1] + Math.floor(k / 4) * 0.6), z = rspN(c[2])
    rspCmd(server, 'summon minecraft:armor_stand ' + x + ' ' + y + ' ' + z + ' {Invisible:1b,Marker:1b,NoGravity:1b,Invulnerable:1b,Silent:1b,Tags:["atheria_live","' + RAL.marque + '","ral_ra","ral_ra_siege_' + k + '"]}')
    rspCmd(server, 'tp ' + o.nom + ' ' + x + ' ' + y + ' ' + z)
    rspCmd(server, 'ride ' + o.nom + ' mount @e[type=minecraft:armor_stand,tag=ral_ra_siege_' + k + ',limit=1]')
    // déconnecté là-haut : il redescend en douceur à son retour
    rspCmd(server, 'effect give ' + o.nom + ' minecraft:slow_falling 40 0 true')
    if (typeof atheriaCineProteger === 'function') atheriaCineProteger(p, 20)
  })
}

// les copies, leurs équipages et le repère que suit la caméra
function rraPoser(server, R) {
  var level = server.overworld(), c = rmtsC(), M = R.M, G = c.Reglages.settings.general
  // les monstres et les passants de l'endroit, bien vivants, ne passent pas devant la caméra (banc 25/12 : des infectés sur
  // la route cachaient la poursuite) : invisibles le temps du ralenti, sans rien changer d'autre chez eux
  var ici = M.plans.ciel
  rspCmd(server, 'execute positioned ' + rspN(ici[0]) + ' ' + rspN(ici[1] - RRA.haut) + ' ' + rspN(ici[2]) + ' run effect give @e[distance=..48,type=!minecraft:player,tag=!ral_ra] minecraft:invisibility ' + Math.ceil(M.duree + 2) + ' 0 true')
  M.voitures.forEach((o, k) => {
    var e = o.l[0], v = rmtsPoser(server, o.modele, o.sub, e[1], e[2], e[3], e[5], ralPack(o.modele))
    v.orientation.setToAngles(new c.P3(e[4], e[5], e[6])); v.prevOrientation.set(v.orientation)
    rmtsFreinMain(v, false)
    try { rmtsPhares(v, true) } catch (err) { }
    rmtsVar(v, 'rra_copie').setTo(k + 1, true)
    RAL.ralentiIds.push(rmtsId(v))
    var cp = { v: v, o: o, sf: G.carSpeedFactor.value * G.packSpeedFactors.value.get(ralPack(o.modele)), braq: 0 }
    R.copies.push(cp)
    rraPlacer(cp, e, rraA(o.l, M.t0 + RRA.lent))
    // l'équipage à bord : un pantin par joueur, à sa place, avec sa peau
    var sieges = rmtsSieges(v)
    o.membres.forEach((nom, j) => { if (j < sieges.length) try { rraPantin(server, sieges[j], e, nom, o.peaux[j], k, j) } catch (err) { console.error('[Atheria rallye] ralenti, pilote ' + nom + ' : ' + err) } })
  })
  var a = M.voitures[0].l[0], m = level.createEntity('minecraft:item_display')
  m.setPos(a[1], a[2] + 0.6, a[3])
  m.setUUID(Java.loadClass('java.util.UUID').fromString(M.repere))
  m.mergeNbt('{teleport_duration:2}')
  ;['atheria_live', RAL.marque, 'ral_ra', 'ral_ra_repere'].forEach(x => m.addTag(x))
  m.spawn()
  R.repere = m
}
function rraUuidNbt(s) {
  var h = s.replace(/-/g, ''), n = []
  for (var i = 0; i < 4; i++) { var x = parseInt(h.substring(i * 8, i * 8 + 8), 16); n.push(x > 2147483647 ? x - 4294967296 : x) }
  return '[I;' + n.join(',') + ']'
}
function rraPantin(server, siege, e, nom, uuid, k, j) {
  var tag = 'ral_ra_pilote_' + k + '_' + j, peau = uuid ? 'SkinData:{Type:"PLAYER_SKIN",Name:"' + nom + '",UUID:' + rraUuidNbt(uuid) + '},' : ''
  rspCmd(server, 'execute positioned ' + rspN(e[1]) + ' ' + rspN(e[2] + 1) + ' ' + rspN(e[3]) + ' summon easy_npc:humanoid run data merge entity @s ' +
    '{EasyNPCVersion:3,NoAI:1b,PersistenceRequired:1b,CustomNameVisible:0b,Silent:1b,' + peau + 'VariantType:"STEVE",' +
    'Tags:["atheria_live","' + RAL.marque + '","ral_ra","' + tag + '"],' +
    'EntityAttribute:{IsAttackableByPlayers:0b,IsAttackableByMonsters:0b,IsInvulnerable:1b,IsKnockbackResistant:1b,IsExplosionResistant:1b},' +
    'HandItems:[{},{}],HandDropChances:[0.0f,0.0f],ArmorDropChances:[0.0f,0.0f,0.0f,0.0f],ObjectiveData:{ObjectiveDataSet:[]}}')
  var x = e[1], y = e[2], z = e[3], pantin = null
  server.overworld().getEntitiesWithin(AABB.of(x - 3, y - 3, z - 3, x + 3, y + 4, z + 3)).forEach(o => { if (o.tags.contains(tag)) pantin = o })
  if (pantin != null) siege.setRider(Java.loadClass('mcinterface1211.WrapperEntity').getWrapperFor(pantin), true)
}

// Une copie à l'endroit e (relevé), en route vers suivant (le relevé d'un tick de ralenti plus tard). Le mod n'envoie aux
// joueurs que des écarts, que leur jeu rattrape en retard (au carré de l'écart, 4 % par tick) : la position envoyée a
// l'avance qui compense ce retard, et le mouvement, pour que les roues tournent chez eux.
function rraPlacer(cp, e, suivant) {
  var c = rmtsC(), v = cp.v, d = [suivant[1] - e[1], suivant[2] - e[2], suivant[3] - e[3]]
  var av = x => RRA.avance && x ? (x > 0 ? 1 : -1) * Math.sqrt(Math.abs(x) / 0.04) * RRA.avance : 0
  var x = e[1] + av(d[0]), y = e[2], z = e[3] + av(d[2])
  var ecart = new c.P3(x - v.position.x, y - v.position.y, z - v.position.z), avant = v.orientation.convertToAngles().copy()
  v.prevPosition.set(v.position); v.position.set(x, y, z)
  v.motion.set(d[0] / cp.sf, d[1] / cp.sf, d[2] / cp.sf)
  var dl = rraDa(suivant[5] - e[5])
  v.orientation.setToAngles(new c.P3(e[4], e[5] + av(dl), e[6]))
  var tour = v.orientation.convertToAngles().copy().subtract(avant).clamp180()
  v.addToServerDeltas(ecart, tour, 0)
  c.Interfaces.packetInterface.sendToAllClients(new c.Mouvement(v, ecart, tour, 0))
  // les roues avant braquent comme celles de la vraie voiture
  if (Math.abs(e[8] - cp.braq) > 1) { cp.braq = e[8]; rmtsVar(v, 'input_rudder').setTo(e[8], true) }
}

// chaque tick du ralenti : le temps du film (horloge réelle, le serveur peut ramer) donne l'instant de la course rejoué
function rraJouer(server) {
  var R = RRA_S.jeu
  if (!R.copies.length) return
  var M = R.M, tau = Math.max(0, (Date.now() - R.debutMs) / 1000 * RRA.lent), tk = M.t0 + Math.min(RRA.avant + RRA.apres + 0.3, tau) * 20
  R.copies.forEach(cp => {
    if (!cp.v.isValid) return
    var e = rraA(cp.o.l, tk), suivant = rraA(cp.o.l, tk + RRA.lent)
    rraPlacer(cp, e, tau > 0 && tau < RRA.avant + RRA.apres + 0.3 ? suivant : e)
  })
  if (R.repere && !R.repere.isRemoved()) { var a = rraA(M.voitures[0].l, tk); R.repere.setPos(a[1], a[2] + 0.6, a[3]) }
}

function rraFinir(server, R, retour) {
  RRA_S.jeu = null
  R.copies.forEach(cp => { try { rmtsRetirer(server, cp.v) } catch (e) { console.error('[Atheria rallye] ralenti, retrait d\'une copie : ' + e) } })
  R.copies = []
  RAL.ralentiIds = []
  server.overworld().getEntities().forEach(e => { if (e.tags.contains('ral_ra')) e.discard() })
  // les spectateurs qui ne sont d'aucun équipage retrouvent leur place ; les équipages, rspPodium les met sur le podium
  R.vus.forEach(o => {
    var p = ralJoueur(server, o.nom)
    if (p == null) return
    rspCmd(server, 'effect clear ' + o.nom + ' minecraft:slow_falling')
    if (retour && !R.equipiers[o.nom]) rspCmd(server, 'tp ' + o.nom + ' ' + o.pos.map(rspN).join(' ') + ' ' + rspN(o.regard[0]) + ' ' + rspN(o.regard[1]))
  })
  ;(R.zones || []).forEach(z => rspCmd(server, 'forceload remove ' + z.join(' ')))
}

RAL_LOTS.ralenti = {
  debut: ctx => { RRA_S = null; rraEtat() },
  tick: (server, tick) => {
    var S = RRA_S
    if (!S) return
    if (RAL.phase == 'course') {
      if (tick % RRA.pas == 0) { rraReleve(server, tick); rraCandidats(server, tick) }
      if (S.attente.length) rraCapturer(server, tick, false)
    } else if (S.jeu) rraJouer(server)
  },
  fin: server => { if (RRA_S && RRA_S.jeu) rraFinir(server, RRA_S.jeu, false); RRA_S = null }
}
