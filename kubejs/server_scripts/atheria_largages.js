// Atheria - largages des contrebandiers (validés par Mika le 22/11, refaits le 16/12 : « pousser le système à fond en
// s'inspirant des meilleurs » : Warzone, DayZ, Rust, la Dark Zone de The Division ; revus le 16/12 à la demande de Mika :
// « encore plus visuel et parfaitement fonctionnel dans toutes les situations »).
//
// TROIS SORTES DE CAISSES, reconnaissables à la couleur de leur fumée et de leurs fusées :
//  - VERTE (petit largage) : en journée, de 9 h à 23 h (heure de Paris), quand au moins 3 survivants sont connectés,
//    toutes les 2 h 30 à 5 h, 4 par jour au plus (un seul par jour quand ils ne sont qu'un ou deux). Annoncée 5 min avant,
//    reste 25 min. Butin de ville (garage, hôpital, réfugiés).
//  - ROUGE (grand largage) : le mercredi et le samedi à 20 h, heure de Paris (et le dimanche des semaines « cargaison », atheria_semaine.js),
//    s'il y a quelqu'un pour le voir. Annoncée 15 min avant, reste 45 min. Butin militaire en double.
//  - NOIRE (rare) : un grand largage sur quatre, dès que la première vague d'armes lourdes est arrivée. Butin militaire
//    + une arme lourde déjà sortie. Ce qui sort d'une caisse noire est MARQUÉ : tant que son porteur ne l'a pas ramené dans
//    le district de Longoni, la radio donne sa position toutes les minutes et une fumée noire monte au-dessus de lui
//    (Dark Zone). Ramené dans l'enceinte : la marque tombe et le porteur touche 20 bons.
//
// LE SPECTACLE : un avion des contrebandiers traverse le ciel (bruit de moteur, traînée), lâche la caisse au passage ;
// elle descend sous un parachute à sa couleur, puis une colonne de fumée de cette couleur et des fusées la signalent.
// LA ZONE SE RESSERRE : l'annonce donne un secteur (à 300 blocs près), la caisse posée un point (à 100 près), et à moins
// de 300 blocs une petite icône au-dessus de la barre d'objets donne la distance et la direction. La grande carte et la
// boussole montrent le secteur, puis la caisse (atheria_balises.js).
// L'OUVERTURE : la caisse est scellée ET VIDE : le butin n'y est mis qu'à l'ouverture (rien à aspirer par-dessous).
// Un clic droit lance l'ouverture : 60 s à rester à moins de 4 blocs, une barre la montre à tous ceux qui sont autour.
// Deux alliances au pied de la caisse = ouverture en pause (« contestée »). L'avancée appartient à l'alliance qui ouvre :
// une autre qui prend sa place doit d'abord la défaire. Le bruit attire les infectés : deux vagues (au début et à
// mi-chemin), plus nombreuses avec le nombre de survivants autour. Tant qu'elle est scellée, on ne pose ni ne casse rien
// à moins de 5 blocs (pas d'abri bâti autour de la caisse). Une fois ouverte, premier servi : sa fumée s'éteint.
// L'ÉQUITÉ : une alliance qui a ouvert les deux dernières caisses entend l'annonce suivante 3 minutes après les autres.
// Un joueur seul ouvre une caisse en 45 s au lieu de 60. Un nouveau venu encore protégé du PvP ne bloque pas une caisse
// derrière sa protection. Une caisse ouverte rapporte de la renommée à l'alliance (atheria_alliance_renommee.js).
// SOLIDITÉ : la caisse ne se casse pas et ne saute pas. Elle ne se pose que sur un vrai sol (ni toit, ni arbre, ni eau)
// et ne remplace aucun bloc de la carte. Tout l'état est gardé : un redémarrage pendant l'annonce, la chute ou
// l'ouverture ne perd rien. Une caisse en cours d'ouverture ne repart pas ; la radio prévient 5 minutes avant le départ.
//
// Op : /largage lancer <vert|rouge|noir> [x z] · /largage etat · /largage retirer · /largage marquer (objet en main)

var LARG = {
  fuseau: 1,                // secours si le fuseau de Paris est illisible : heure d'hiver
  grand: { jours: [3, 6], heure: 20, annonce: 15, duree: 45, chanceNoir: 0.25 },
  petit: { debut: 9, fin: 23, joueursMin: 3, ecartMin: 150, ecartMax: 300, maxJour: 4, maxJourPeu: 1, annonce: 5, duree: 25 },
  ouverture: 60,            // secondes
  rayonOuvrir: 4,
  rayonConteste: 8,
  rayonBarre: 48,
  rayonGuide: 300,
  rayonChantier: 5,         // ni pose ni casse autour d'une caisse scellée
  retardGagnant: 3,         // minutes
  resteOuverte: 180,        // secondes au moins entre l'ouverture et le départ
  livraison: 20,            // bons pour une marque noire ramenée à Longoni
  revelationNoire: 60,      // secondes entre deux positions du porteur
  signalNoir: 300,          // secondes pendant lesquelles on suit encore un porteur qui a caché le butin
  chute: { haut: 70, ticks: 200, avion: 100 },
  types: {
    vert: { nom: 'petite caisse', couleur: 0x3C8D4F, toile: 'lime_wool', tables: [['atheria:chests/garage', 'atheria:chests/hopital', 'atheria:chests/refugies']], radio: 'verte' },
    rouge: { nom: 'grande caisse', couleur: 0xB4231C, toile: 'red_wool', tables: ['atheria:chests/militaire', 'atheria:chests/militaire'], radio: 'rouge' },
    noir: { nom: 'caisse noire', couleur: 0x1A1A1A, toile: 'black_wool', tables: ['atheria:chests/militaire', 'atheria:chests/militaire'], lourde: true, radio: 'noire' }
  },
  lieux: [
    // [nom, x, z] : lieux ouverts, loin de Longoni (l'enceinte n'en reçoit jamais) ; rien à Petite-Terre, fermée avant la traversée
    ['les champs de Coconi', -1010, -820],
    ['la station Total de la RN1', 2770, -575],
    ['Dembéni', 2047, 280],
    ['le péage de la RN1', 1615, -20],
    ['les ruines du camp de la RN1', 1047, -40],
    ['Handréma', 1600, 2700],
    ['Chirongui', 800, 3740],
    ['Sada', -3937, 540],
    ['la station de ski de Choungui', -289, 1490],
    ['Vahibé', -2033, 2090],
    ['le village des pêcheurs du Sud', 2479, 5040]
  ]
}
var LARG_ACTIFS = null   // copie en mémoire de persistentData atheria_largages

function atheriaContrebande(server, texte, accent) {
  atheriaHudRadioTous(server, 'contrebandiers', texte, accent)
}

// minutes depuis minuit et jour de la semaine, heure de Paris comme les soirées et les chapitres (heure d'été comprise).
// Jusqu'au 24/12 c'était l'heure de La Réunion : le grand largage de 20 h tombait à 17 h de Paris.
function atheriaLargageHeure() {
  var ms = Date.now(), dec = LARG.fuseau
  try { dec = Java.loadClass('java.time.ZoneId').of('Europe/Paris').getRules().getOffset(Java.loadClass('java.time.Instant').ofEpochMilli(ms)).getTotalSeconds() / 3600 } catch (x) { }
  var d = new Date(ms + dec * 3600 * 1000)
  return { jour: d.getUTCDay(), minutes: d.getUTCHours() * 60 + d.getUTCMinutes(), cle: d.toISOString().substring(0, 10) }
}

function atheriaLargEtat(server) {
  if (LARG_ACTIFS) return LARG_ACTIFS
  var e = null
  try { e = JSON.parse(String(server.persistentData.getString('atheria_largages') || '')) } catch (x) { e = null }
  if (!e || !e.caisses) e = { caisses: [], suivant: 1, gagnants: [], petitJour: '', petitsFaits: 0, petitProchain: 0, attente: null }
  // Rhino relit les nombres JSON en décimaux (« 2752.0 ») : les coordonnées de bloc doivent rester entières
  e.suivant = e.suivant | 0; e.petitsFaits = e.petitsFaits | 0
  e.caisses.forEach(c => { ['id', 'x', 'y', 'z', 'vague'].forEach(k => c[k] = c[k] | 0) })
  ;['recherche', 'chute'].forEach(k => { if (e[k] && e[k].pt) ['x', 'y', 'z'].forEach(a => e[k].pt[a] = e[k].pt[a] | 0) })
  ;['attente', 'recherche', 'chute'].forEach(k => { if (e[k] && e[k].lieu) { e[k].lieu[1] = e[k].lieu[1] | 0; e[k].lieu[2] = e[k].lieu[2] | 0 } })
  LARG_ACTIFS = e
  return e
}

function atheriaLargSauver(server) {
  server.persistentData.putString('atheria_largages', JSON.stringify(atheriaLargEtat(server)))
}

function atheriaLargDir(dx, dz) {
  var a = Math.atan2(dx, -dz) * 180 / Math.PI
  var n = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest']
  return n[Math.round(((a + 360) % 360) / 45) % 8]
}

function atheriaLargArrondi(v, pas) { return Math.round(v / pas) * pas }

// les survivants qui comptent : vivants, dans l'Overworld, ni créatif ni spectateur, ni retenus dans les cases le jour de
// l'ouverture (attente ou vidéo : ils ne peuvent pas aller à une caisse)
function atheriaLargJoueurs(server) {
  return server.players.filter(p => p.isAlive() && !p.isSpectator() && !p.isCreative() && String(p.level.dimension) == 'minecraft:overworld' &&
    !(typeof atheriaOuvertureRetient === 'function' && atheriaOuvertureRetient(p)))
}

// Aucun nouveau largage au calendrier le jour de l'ouverture avant l'heure d'ouverture (le grand largage du samedi 20 h
// tomberait une heure avant, annoncé à des joueurs enfermés dans les cases ; un opérateur en survie suffit à le déclencher),
// ni pendant l'attente dans les cases, ni pendant une soirée (attaque, rallye) : l'annonce tomberait en plein événement.
// /largage à la main reste libre.
function atheriaLargCalendrierSuspendu(server) {
  var now = Date.now()
  if (typeof global.atheriaSaisonDate === 'function' && now >= global.atheriaSaisonDate(0, -21) && now < global.atheriaSaisonDate(0, 0)) return true
  if (typeof ouvEtat === 'function' && ouvEtat(server).mode == 'attente') return true
  return typeof atheriaLiveEtat === 'function' && !!atheriaLiveEtat(server)
}

function atheriaLargAlliance(p) {
  return typeof atheriaAlliance === 'function' ? atheriaAlliance(p) : { id: String(p.uuid), nom: String(p.username) }
}

// annonce à tous, sauf l'alliance qui a ouvert les deux dernières caisses, servie 3 minutes plus tard
function atheriaLargAnnoncer(server, texte, accent) {
  var e = atheriaLargEtat(server), g = e.gagnants || []
  var favori = g.length >= 2 && g[0] == g[1] ? g[0] : null
  if (!favori) return atheriaContrebande(server, texte, accent)
  var retard = []
  server.players.forEach(p => {
    if (atheriaLargAlliance(p).id == favori) retard.push(String(p.username))
    else atheriaHud(p, { t: 'radio', src: 'contrebandiers', texte: texte, accent: accent || '', tous: true })
  })
  if (typeof atheriaDiscord === 'function') atheriaDiscord(D => D.radio('contrebandiers', accent || '', texte))
  server.scheduleInTicks(LARG.retardGagnant * 1200, () => retard.forEach(n => {
    var q = server.getPlayerList().getPlayerByName(n)
    if (q) atheriaHudRadio(q, 'contrebandiers', texte, accent)
  }))
}

// l'alliance servie en retard ne voit pas non plus la caisse sur sa carte pendant ces 3 minutes
function atheriaLargRetardee(server, p, depuis) {
  var g = atheriaLargEtat(server).gagnants || []
  return g.length >= 2 && g[0] == g[1] && atheriaLargAlliance(p).id == g[0] && Date.now() - depuis < LARG.retardGagnant * 60000
}

// point de chute : autour du lieu, sur un vrai sol plat (atheria_terrain.js), hors de l'eau et des zones sûres.
// La caisse (x, y, z), sa botte de paille (x-1) et son feu (x-1, y+1) ne remplacent que de l'air ou de l'herbe.
function atheriaLargPoint(level, lieu, rayon) {
  for (var essai = 0; essai < 60; essai++) {
    var x = lieu[1] + Math.floor(Math.random() * (2 * rayon + 1)) - rayon, z = lieu[2] + Math.floor(Math.random() * (2 * rayon + 1)) - rayon
    if (typeof atheriaZoneSure === 'function' && atheriaZoneSure(level, x, z)) continue
    var y = atheriaSolFranc(level, x, z)
    if (y == -9999 || atheriaSolFranc(level, x - 1, z) != y) continue
    // de la place autour : au moins 5 des 8 cases voisines à une marche près (ni fosse, ni pied de mur)
    var libres = 0
    for (var dx = -1; dx <= 1; dx++) for (var dz = -1; dz <= 1; dz++) {
      if (dx == 0 && dz == 0) continue
      var h = atheriaSolFranc(level, x + dx, z + dz)
      if (h != -9999 && Math.abs(h - y) <= 1) libres++
    }
    if (libres < 5 || !atheriaSolBas(level, x, y, z)) continue
    return { x: x, y: y, z: z }
  }
  return null
}

// ------------------------------------------------------------------ annonce

function atheriaLargPrevoir(server, type, lieu, minutes) {
  var e = atheriaLargEtat(server), T = LARG.types[type]
  // secteur annoncé : décalé du vrai lieu, à 300 blocs près
  var sx = atheriaLargArrondi(lieu[1] + (Math.random() - 0.5) * 300, 100), sz = atheriaLargArrondi(lieu[2] + (Math.random() - 0.5) * 300, 100)
  e.attente = { type: type, lieu: [lieu[0], lieu[1], lieu[2]], quand: Date.now() + minutes * 60000, sx: sx, sz: sz, dit: Date.now() }
  atheriaLargSauver(server)
  var phrase = type == 'vert' ? '« Petit colis dans ' + minutes + ' minutes, secteur ' + lieu[0] + ' (X ' + sx + ', Z ' + sz + ' à 300 près). Fumée verte. »'
    : type == 'noir' ? '« Ce soir c\'est une caisse noire. Dans ' + minutes + ' minutes, secteur ' + lieu[0] + ' (X ' + sx + ', Z ' + sz + ' à 300 près). Ce qu\'il y a dedans, tout le monde saura qui le porte. »'
    : '« Cargaison dans ' + minutes + ' minutes, secteur ' + lieu[0] + ' (X ' + sx + ', Z ' + sz + ' à 300 près). Fumée rouge. »'
  atheriaLargAnnoncer(server, phrase, 'Caisse ' + T.radio)
  // avant-poste radio (Chirongui) : son alliance a le point exact du lieu
  server.players.forEach(q => { if (typeof atheriaApAvantage === 'function' && atheriaApAvantage(q, 'radio')) atheriaHudRadio(q, 'avantpostes', 'Notre radio de Chirongui a capté mieux : ' + lieu[0] + ', X ' + lieu[1] + ', Z ' + lieu[2] + ', à 40 blocs près.', 'Caisse ' + T.radio) })
}

// ------------------------------------------------------------------ l'avion et le parachute
// Des entités d'affichage posées au-dessus du point de chute, dans un tronçon gardé chargé. Elles ne bougent pas : c'est
// leur décalage qui glisse, d'un bout à l'autre du trajet, en une seule commande (le client fait le mouvement, fluide).

function atheriaLargPiece(server, x, y, z, tag, bloc, quat, t0, taille) {
  server.runCommandSilent('summon minecraft:block_display ' + x + ' ' + y + ' ' + z + ' {Tags:["atheria_largage_chute","' + tag + '"],view_range:8f,brightness:{sky:15,block:15},interpolation_duration:0,' +
    'block_state:{Name:"minecraft:' + bloc + '"},transformation:{left_rotation:' + quat + ',right_rotation:[0f,0f,0f,1f],translation:' + t0 + ',scale:' + taille + '}}')
}

function atheriaLargGlisser(server, tag, quat, t1, taille, ticks) {
  server.runCommandSilent('data merge entity @e[tag=' + tag + ',limit=1] {start_interpolation:0,interpolation_duration:' + ticks + ',transformation:{left_rotation:' + quat + ',right_rotation:[0f,0f,0f,1f],translation:' + t1 + ',scale:' + taille + '}}')
}

function atheriaLargV(a) { return '[' + a.map(v => v.toFixed(3) + 'f').join(',') + ']' }

// l'avion : 300 blocs en 10 s, au-dessus du point de chute à mi-course, bruit de moteur pour ceux qui sont à moins de 400 blocs
function atheriaLargAvion(server, pt, n) {
  var th = Math.random() * Math.PI * 2, L = 150, T = LARG.chute.ticks, h = Math.min(305, pt.y + LARG.chute.haut + 12)
  var co = Math.cos(th), si = Math.sin(th), quat = atheriaLargV([0, Math.sin(th / 2), 0, Math.cos(th / 2)])
  // [bloc, taille x y z, centre x y z] dans le repère de l'avion (nez vers +z)
  var pieces = [
    ['gray_concrete', 3, 3, 20, 0, 0, 0],            // fuselage
    ['light_gray_concrete', 3, 2.4, 3, 0, -0.2, 11], // nez
    ['gray_concrete', 30, 0.6, 5, 0, 1.6, 1],        // ailes
    ['gray_concrete', 0.6, 5, 4, 0, 3.6, -9],        // dérive
    ['gray_concrete', 11, 0.5, 3, 0, 1.4, -9.5],     // empennage
    ['black_concrete', 1.6, 1.6, 3.4, -7, 0.6, 2.6], // moteurs
    ['black_concrete', 1.6, 1.6, 3.4, 7, 0.6, 2.6],
    ['redstone_block', 0.6, 0.6, 0.6, -15, 1.6, 1],  // feux de bout d'aile
    ['emerald_block', 0.6, 0.6, 0.6, 15, 1.6, 1]
  ]
  var tr = (p, t) => {
    var x = p[4] - p[1] / 2, y = p[5] - p[2] / 2, z = p[6] - p[3] / 2 + t
    return atheriaLargV([x * co + z * si, y, -x * si + z * co])
  }
  pieces.forEach((p, k) => atheriaLargPiece(server, pt.x + 0.5, h, pt.z + 0.5, 'lav' + n + '_' + k, p[0], quat, tr(p, -L), atheriaLargV([p[1], p[2], p[3]])))
  server.scheduleInTicks(3, () => pieces.forEach((p, k) => atheriaLargGlisser(server, 'lav' + n + '_' + k, quat, tr(p, L), atheriaLargV([p[1], p[2], p[3]]), T)))
  server.scheduleInTicks(T + 8, () => server.runCommandSilent('kill @e[tag=atheria_largage_chute,x=' + pt.x + ',y=' + h + ',z=' + pt.z + ',distance=..3]'))
  for (var i = 0; i <= T; i += 4) {
    (function (i) {
      server.scheduleInTicks(i + 3, () => {
        var t = -L + 2 * L * i / T, x = (pt.x + 0.5 + si * (t - 12)).toFixed(1), z = (pt.z + 0.5 + co * (t - 12)).toFixed(1)
        server.runCommandSilent('particle minecraft:cloud ' + x + ' ' + (h + 1) + ' ' + z + ' 0.8 0.3 0.8 0.01 8 force')
        if (i % 20 == 0) server.runCommandSilent('playsound minecraft:entity.minecart.riding ambient @a[x=' + x + ',y=' + h + ',z=' + z + ',distance=..400] ' + x + ' ' + h + ' ' + z + ' 14 0.5')
      })
    })(i)
  }
}

// la caisse descend sous son parachute (toile à la couleur de la caisse), en 10 s
function atheriaLargParachute(server, type, pt, n) {
  var H = LARG.chute.haut, T = LARG.chute.ticks, toile = LARG.types[type].toile, id = '[0.000f,0.000f,0.000f,1.000f]'
  var pieces = [
    ['barrel', 1.2, 1.2, 1.2, 0, 0.6, 0],
    [toile, 7, 0.5, 7, 0, 7.2, 0],
    ['white_wool', 4.4, 0.6, 4.4, 0, 7.7, 0],
    ['black_concrete', 0.08, 6, 0.08, -0.55, 4.2, -0.55],
    ['black_concrete', 0.08, 6, 0.08, 0.55, 4.2, -0.55],
    ['black_concrete', 0.08, 6, 0.08, -0.55, 4.2, 0.55],
    ['black_concrete', 0.08, 6, 0.08, 0.55, 4.2, 0.55]
  ]
  var tr = (p, y) => atheriaLargV([p[4] - p[1] / 2, p[5] - p[2] / 2 + y, p[6] - p[3] / 2])
  pieces.forEach((p, k) => atheriaLargPiece(server, pt.x + 0.5, pt.y, pt.z + 0.5, 'lpa' + n + '_' + k, p[0], id, tr(p, H), atheriaLargV([p[1], p[2], p[3]])))
  server.scheduleInTicks(3, () => pieces.forEach((p, k) => atheriaLargGlisser(server, 'lpa' + n + '_' + k, id, tr(p, 0), atheriaLargV([p[1], p[2], p[3]]), T)))
  var poussiere = atheriaRvbPoussiere(LARG.types[type].couleur)
  for (var i = 8; i <= T; i += 8) {
    (function (i) {
      server.scheduleInTicks(i + 3, () => server.runCommandSilent('particle minecraft:dust{color:' + poussiere + ',scale:2.5} ' + (pt.x + 0.5) + ' ' + (pt.y + H * (1 - i / T) + 1.5).toFixed(1) + ' ' + (pt.z + 0.5) + ' 0.5 0.5 0.5 0 6 force'))
    })(i)
  }
}

function atheriaLargDepart(server, type, lieu, pt) {
  var e = atheriaLargEtat(server), n = e.suivant
  e.chute = { type: type, lieu: [lieu[0], lieu[1], lieu[2]], pt: pt, quand: Date.now(), sx: e.recherche ? e.recherche.sx : null, sz: e.recherche ? e.recherche.sz : null, dit: e.recherche ? e.recherche.dit : 0 }
  e.recherche = null
  atheriaLargSauver(server)
  server.runCommandSilent('forceload add ' + pt.x + ' ' + pt.z)
  server.scheduleInTicks(10, () => atheriaLargAvion(server, pt, n))
  server.scheduleInTicks(10 + LARG.chute.avion, () => atheriaLargParachute(server, type, pt, n))
}

function atheriaLargPoser(server) {
  var e = atheriaLargEtat(server), ch = e.chute
  if (!ch) return
  var type = ch.type, lieu = ch.lieu, pt = ch.pt, T = LARG.types[type]
  server.runCommandSilent('kill @e[tag=atheria_largage_chute,x=' + pt.x + ',y=' + pt.y + ',z=' + pt.z + ',distance=..120]')
  var x = pt.x, y = pt.y, z = pt.z
  // le nom se lit en haut de la fenêtre quand on l'ouvre (« Caisse rouge » au lieu de « Tonneau »)
  server.runCommandSilent('setblock ' + x + ' ' + y + ' ' + z + ' minecraft:barrel[facing=up]{CustomName:\'"Caisse ' + T.radio + '"\'}')
  server.runCommandSilent('setblock ' + (x - 1) + ' ' + y + ' ' + z + ' minecraft:hay_block')
  server.runCommandSilent('setblock ' + (x - 1) + ' ' + (y + 1) + ' ' + z + ' minecraft:campfire[lit=true,signal_fire=true]')
  var id = e.suivant++
  var c = { id: id, type: type, lieu: lieu[0], x: x, y: y, z: z, fin: Date.now() + (type == 'vert' ? LARG.petit.duree : LARG.grand.duree) * 60000,
    ouverte: false, avance: 0, lancee: false, vague: 0, alliance: null, nomAlliance: null, dit: Date.now() }
  e.caisses.push(c)
  e.chute = null
  atheriaLargSauver(server)
  // la caisse posée et la liste qui permet de la retirer rejoignent le disque ensemble (voir atheriaLiveSurDisque) :
  // sans cela, un serveur coupé net juste après laissait la caisse, le foin et le feu sur la carte pour toujours
  if (typeof atheriaLiveSurDisque === 'function') server.scheduleInTicks(1, () => atheriaLiveSurDisque(server))
  server.runCommandSilent('forceload remove ' + x + ' ' + z)
  server.runCommandSilent('playsound minecraft:block.anvil.land block @a[x=' + x + ',y=' + y + ',z=' + z + ',distance=..64] ' + x + ' ' + y + ' ' + z + ' 2 0.6')
  server.runCommandSilent('particle minecraft:campfire_signal_smoke ' + x + ' ' + (y + 1) + ' ' + z + ' 1.2 0.4 1.2 0.02 30 force')
  atheriaLargFusee(server, c)
  atheriaLargAnnoncer(server, '« ' + (type == 'vert' ? 'Le colis est posé' : type == 'noir' ? 'La caisse noire est posée' : 'La cargaison est posée') + ' vers ' + lieu[0] + ', X ' + atheriaLargArrondi(x, 100) + ', Z ' + atheriaLargArrondi(z, 100) +
    '. C\'est scellé : il faut 1 minute pour l\'ouvrir, et ça fait du bruit. »', 'Caisse ' + T.radio)
  server.players.forEach(q => { if (typeof atheriaApAvantage === 'function' && atheriaApAvantage(q, 'radio')) atheriaHudRadio(q, 'avantpostes', 'Notre radio de Chirongui : la caisse est exactement en X ' + x + ', Z ' + z + '.', 'Caisse ' + T.radio) })
}

// la fumée de couleur se voit de loin : une colonne de poussière colorée en continu, une fusée de temps en temps
function atheriaLargFumee(server, c) {
  var T = LARG.types[c.type]
  server.runCommandSilent('particle minecraft:dust{color:' + atheriaRvbPoussiere(T.couleur) + ',scale:4} ' + (c.x - 0.5) + ' ' + (c.y + 14) + ' ' + (c.z + 0.5) + ' 0.7 6 0.7 0 26 force')
  if (c.type == 'noir') server.runCommandSilent('particle minecraft:dust{color:[0.23,0.12,0.29],scale:3} ' + (c.x - 0.5) + ' ' + (c.y + 22) + ' ' + (c.z + 0.5) + ' 0.9 4 0.9 0 8 force')
}

function atheriaLargFusee(server, c) {
  var T = LARG.types[c.type], couleurs = c.type == 'noir' ? '[I;' + 0x1A1A1A + ',' + 0x3B1F4A + ']' : '[I;' + T.couleur + ']'
  // seulement à ciel ouvert : une fusée qui bute sous un obstacle éclate au ras des têtes
  var level = server.overworld(), BP = TERRAIN.BP
  if (!level.isLoaded(BP.containing(c.x, c.y, c.z)) || !level.canSeeSky(BP.containing(c.x, c.y + 2, c.z))) return
  server.runCommandSilent('summon minecraft:firework_rocket ' + (c.x + 0.5) + ' ' + (c.y + 8) + ' ' + (c.z + 0.5) + ' {LifeTime:30,FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:3,explosions:[{shape:"large_ball",colors:' + couleurs + ',fade_colors:[I;16777215],has_trail:1b}]}}}}')
}

// ------------------------------------------------------------------ ouverture

function atheriaLargCaisseA(server, x, y, z) {
  var e = atheriaLargEtat(server)
  for (var i = 0; i < e.caisses.length; i++) { var c = e.caisses[i]; if (c.x == x && c.y == y && c.z == z) return c }
  return null
}

function atheriaLargProtege(server, x, y, z) {
  var e = atheriaLargEtat(server)
  for (var i = 0; i < e.caisses.length; i++) {
    var c = e.caisses[i]
    if ((c.x == x && c.y == y && c.z == z) || (c.x - 1 == x && c.z == z && (c.y == y || c.y + 1 == y))) return c
  }
  return null
}

// une caisse encore scellée à moins de 5 blocs : on n'y pose ni n'y casse rien
function atheriaLargChantier(server, x, y, z) {
  var e = atheriaLargEtat(server), r = LARG.rayonChantier
  for (var i = 0; i < e.caisses.length; i++) {
    var c = e.caisses[i]
    if (!c.ouverte && Math.abs(c.x - x) <= r && Math.abs(c.z - z) <= r && Math.abs(c.y - y) <= r + 1) return c
  }
  return null
}

// le nom de la barre : « libellé · valeur » (le HUD met le libellé à gauche et la valeur à droite)
function atheriaLargBarre(server, c, texte, couleur, valeur) {
  var id = 'atheria:largage_' + c.id, r = LARG.rayonBarre
  server.runCommandSilent('bossbar add ' + id + ' ""')
  server.runCommandSilent('bossbar set ' + id + ' max ' + LARG.ouverture)
  server.runCommandSilent('bossbar set ' + id + ' name ' + JSON.stringify({ text: 'Caisse ' + LARG.types[c.type].radio + ' · ' + texte }))
  server.runCommandSilent('bossbar set ' + id + ' color ' + couleur)
  server.runCommandSilent('bossbar set ' + id + ' value ' + Math.max(0, Math.min(LARG.ouverture, Math.round(valeur))))
  server.runCommandSilent('bossbar set ' + id + ' players @a[x=' + c.x + ',y=' + c.y + ',z=' + c.z + ',distance=..' + r + ']')
}

// les infectés attirés par le bruit : +1 par survivant en plus autour (au plus +3), selon le stade le plus haut présent
function atheriaLargVague(server, c) {
  var level = server.overworld(), autour = [], stade = 1
  atheriaLargJoueurs(server).forEach(q => {
    if (q.distanceToSqr(c.x, c.y, c.z) > 40 * 40) return
    autour.push(q)
    var s = typeof atheriaStadeLu === 'function' ? atheriaStadeLu(q) : 1
    if (s > stade) stade = s
  })
  var n = (c.type == 'vert' ? 3 : 5) + Math.min(4, stade) + Math.min(3, Math.max(0, autour.length - 1))
  var BP = TERRAIN.BP, HM = TERRAIN.HM
  for (var i = 0; i < n; i++) {
    // au sol du quartier, pas sur un toit voisin d'où l'infecté ne redescendrait pas (6 essais par infecté)
    var x = 0, y = -9999, z = 0
    for (var essai = 0; essai < 6 && y == -9999; essai++) {
      var a = Math.random() * Math.PI * 2, d = 18 + Math.random() * 10
      x = Math.floor(c.x + Math.cos(a) * d); z = Math.floor(c.z + Math.sin(a) * d)
      if (typeof atheriaZoneSure === 'function' && atheriaZoneSure(level, x, z)) continue
      y = atheriaSolSortie(level, x, z)
    }
    if (y == -9999) continue
    var m = level.createEntity(typeof atheriaRaidTirer === 'function' ? atheriaRaidTirer(stade) : 'minecraft:zombie')
    if (!m) continue
    m.setPos(x + 0.5, y, z + 0.5)
    m.addTag('atheria_largage_mob')
    m.addTag('atheria_largage_' + c.id)
    m.spawn()
    var proche = null, dmin = 1e9
    autour.forEach(q => { var dd = q.distanceToSqr(m); if (dd < dmin) { dmin = dd; proche = q } })
    if (proche && m.setTarget) m.setTarget(proche)
  }
  server.runCommandSilent('playsound minecraft:entity.zombie.ambient hostile @a[x=' + c.x + ',y=' + c.y + ',z=' + c.z + ',distance=..48] ' + c.x + ' ' + c.y + ' ' + c.z + ' 2 0.6')
}

function atheriaLargOuverte(server, c) {
  var e = atheriaLargEtat(server), now = Date.now()
  c.ouverte = true
  c.tOuverte = now
  if (c.fin < now + LARG.resteOuverte * 1000) c.fin = now + LARG.resteOuverte * 1000
  // le butin n'entre dans la caisse qu'ici : rien à aspirer par un entonnoir tant qu'elle est scellée
  LARG.types[c.type].tables.forEach(t => {
    var table = Array.isArray(t) ? t[Math.floor(Math.random() * t.length)] : t
    server.runCommandSilent('loot insert ' + c.x + ' ' + c.y + ' ' + c.z + ' loot ' + table)
  })
  if (LARG.types[c.type].lourde) atheriaLargArmeLourde(server, c)
  if (c.type == 'noir') atheriaLargMarquerContenu(server, c.x, c.y, c.z)
  server.runCommandSilent('bossbar remove atheria:largage_' + c.id)
  server.runCommandSilent('setblock ' + (c.x - 1) + ' ' + (c.y + 1) + ' ' + c.z + ' minecraft:campfire[lit=false,signal_fire=true]')
  server.runCommandSilent('playsound minecraft:block.chest.open block @a[x=' + c.x + ',y=' + c.y + ',z=' + c.z + ',distance=..32] ' + c.x + ' ' + c.y + ' ' + c.z + ' 1.5 0.7')
  server.runCommandSilent('particle minecraft:dust{color:' + atheriaRvbPoussiere(LARG.types[c.type].couleur) + ',scale:2} ' + (c.x + 0.5) + ' ' + (c.y + 1.2) + ' ' + (c.z + 0.5) + ' 0.6 0.5 0.6 0 40 force')
  atheriaLargJoueurs(server).forEach(q => {
    if (q.distanceToSqr(c.x, c.y, c.z) <= 24 * 24) atheriaHudBanniere(q, 'evenement', 'Largage', 'Caisse ouverte', atheriaLargAlliance(q).id == c.alliance ? 'À vous de vous servir. Les autres arrivent.' : c.nomAlliance + ' l\'a ouverte. Premier servi.')
  })
  e.gagnants = [c.alliance].concat(e.gagnants || []).slice(0, 2)
  if (typeof atheriaRenommee === 'function') atheriaRenommee(server, c.alliance, c.nomAlliance, 'largage_' + c.type)
  if (c.type != 'vert') atheriaContrebande(server, 'a ouvert la ' + LARG.types[c.type].nom + ' posée vers ' + c.lieu + '.', c.nomAlliance)
  if (typeof atheriaJournal === 'function') atheriaJournal(server, 'minecraft:barrel', c.nomAlliance + ' a ouvert la ' + LARG.types[c.type].nom + ' posée vers ' + c.lieu + '.', c.type == 'vert' ? 'vert' : 'rouge')
  atheriaLargSauver(server)
}

// une seconde d'ouverture : qui est au pied de la caisse, à qui est l'avancée
function atheriaLargOuvrir(server, c, joueurs) {
  var autour = joueurs.filter(q => atheriaJoueurDebout(q) && q.distanceToSqr(c.x + 0.5, c.y, c.z + 0.5) <= LARG.rayonConteste * LARG.rayonConteste)
  var pres = atheriaPresences(autour), ids = Object.keys(pres)
  if (ids.length > 1) return atheriaLargBarre(server, c, 'contestée', 'red', c.avance)
  if (ids.length == 0) return atheriaLargBarre(server, c, 'ouverture en pause', 'white', c.avance)
  var pr = pres[ids[0]], a = pr.a
  var proche = pr.joueurs.some(q => q.distanceToSqr(c.x + 0.5, c.y, c.z + 0.5) <= LARG.rayonOuvrir * LARG.rayonOuvrir)
  if (!proche) return atheriaLargBarre(server, c, 'approche-toi pour l\'ouvrir', 'white', c.avance)
  if (c.alliance && c.alliance != a.id && c.avance > 0) {
    // l'avancée d'une autre alliance : il faut la défaire avant d'ouvrir pour soi (trois fois plus vite qu'elle n'est montée)
    c.avance = Math.max(0, c.avance - 3)
    return atheriaLargBarre(server, c, a.nom + ' reprend la caisse à ' + c.nomAlliance, 'red', c.avance)
  }
  c.alliance = a.id; c.nomAlliance = a.nom
  // un joueur seul ouvre plus vite (45 s au lieu de 60) : il n'a personne pour couvrir
  c.avance += pr.seul ? LARG.ouverture / 45 : 1
  atheriaLargBarre(server, c, 'ouverture par ' + a.nom, 'yellow', c.avance)
  if (c.avance >= LARG.ouverture / 2 && c.vague < 2) { c.vague = 2; atheriaLargVague(server, c) }
  if (c.avance >= LARG.ouverture) atheriaLargOuverte(server, c)
}

// retrait : tout de suite si le tronçon est chargé, sinon on le charge et on attend (la boucle y revient chaque seconde)
function atheriaLargRetirer(server, c) {
  var e = atheriaLargEtat(server), level = server.overworld()
  if (!level.isLoaded(TERRAIN.BP.containing(c.x, c.y, c.z))) {
    if (!c.retrait) { c.retrait = Date.now(); server.runCommandSilent('forceload add ' + c.x + ' ' + c.z); atheriaLargSauver(server) }
    if (Date.now() - c.retrait < 60000) return
  }
  server.runCommandSilent('setblock ' + c.x + ' ' + c.y + ' ' + c.z + ' minecraft:air')
  server.runCommandSilent('setblock ' + (c.x - 1) + ' ' + (c.y + 1) + ' ' + c.z + ' minecraft:air')
  server.runCommandSilent('setblock ' + (c.x - 1) + ' ' + c.y + ' ' + c.z + ' minecraft:air')
  server.runCommandSilent('kill @e[tag=atheria_largage_' + c.id + ']')
  server.runCommandSilent('bossbar remove atheria:largage_' + c.id)
  if (c.retrait) server.runCommandSilent('forceload remove ' + c.x + ' ' + c.z)
  e.caisses = e.caisses.filter(k => k.id != c.id)
  atheriaLargSauver(server)
}

// ------------------------------------------------------------------ caisse noire : la marque

var LARG_MARQUE = 'atheria_noir'
function atheriaLargMarquee(stack) {
  try {
    if (!stack || stack.isEmpty()) return false
    var cd = stack.getComponents().get(Java.loadClass('net.minecraft.core.component.DataComponents').CUSTOM_DATA)
    return !!cd && cd.copyTag().getBoolean(LARG_MARQUE)
  } catch (x) { return false }
}

function atheriaLargMarquer(stack, oui) {
  var DC = Java.loadClass('net.minecraft.core.component.DataComponents'), CD = Java.loadClass('net.minecraft.world.item.component.CustomData')
  var cd = stack.getComponents().get(DC.CUSTOM_DATA)
  var tag = cd ? cd.copyTag() : new (Java.loadClass('net.minecraft.nbt.CompoundTag'))()
  if (oui) tag.putBoolean(LARG_MARQUE, true)
  else tag.remove(LARG_MARQUE)
  if (tag.isEmpty()) stack.remove(DC.CUSTOM_DATA)
  else stack.set(DC.CUSTOM_DATA, CD.of(tag))
}

// L'arme lourde de la caisse noire. Elle ne passe PAS par une table de butin : le filtre du calendrier des armes
// (atheria_armes_lourdes.js) retire du butin les armes pas encore arrivées et les armes lourdes hors des coffres de
// palier 4, si bien que la table tirait souvent dans le vide (6 armes sur 10 encore fermées pendant la première vague).
// On tire ici parmi les armes déjà arrivées, et on la pose dans la première case libre.
function atheriaLargArmeLourde(server, c) {
  try {
    var dispo = [], now = Date.now()
    global.ATHERIA_ARMES_LOURDES.forEach(v => { if (now >= v[0]) v[1].forEach(id => dispo.push(id)) })
    if (!dispo.length) return false
    var id = dispo[Math.floor(Math.random() * dispo.length)]
    var be = server.overworld().getBlockEntity(TERRAIN.BP.containing(c.x, c.y, c.z))
    if (!be || !be.getContainerSize) return false
    var arme = Item.of('tacz:modern_kinetic_gun[minecraft:custom_data={GunId:"' + id + '",GunFireMode:"SEMI"}]')
    for (var i = 0; i < be.getContainerSize(); i++) {
      if (!be.getItem(i).isEmpty()) continue
      be.setItem(i, arme); be.setChanged()
      return true
    }
    // caisse pleine : l'arme prend la place de la dernière pile
    be.setItem(be.getContainerSize() - 1, arme); be.setChanged()
    return true
  } catch (x) { console.error('[Atheria largages] arme lourde : ' + x); return false }
}

function atheriaLargMarquerContenu(server, x, y, z) {
  var be = server.overworld().getBlockEntity(TERRAIN.BP.containing(x, y, z))
  if (!be) return
  for (var i = 0; i < be.getContainerSize(); i++) {
    var s = be.getItem(i)
    if (!s.isEmpty() && (s.getMaxStackSize() == 1 || String(s.id) == 'tacz:modern_kinetic_gun')) atheriaLargMarquer(s, true)
  }
  be.setChanged()
}

// Tout ce que le joueur a sur lui : sac, armure, main gauche, accessoires (Curios), coffre de l'Ender, et le contenu
// des sacs à dos qu'il porte. fn(pile) est appelée pour chaque pile ; si elle renvoie vrai, la pile a changé.
var LARG_SACS = { vu: false, wrapper: null, curios: null }
function atheriaLargVisiter(p, fn) {
  if (!LARG_SACS.vu) {
    LARG_SACS.vu = true
    try { LARG_SACS.wrapper = Java.loadClass('net.p3pp3rf1y.sophisticatedbackpacks.backpack.wrapper.BackpackWrapper') } catch (x) { LARG_SACS.wrapper = null }
    try { LARG_SACS.curios = Java.loadClass('top.theillusivec4.curios.api.CuriosApi') } catch (x) { LARG_SACS.curios = null }
  }
  var sac = st => {
    if (!LARG_SACS.wrapper || String(st.id).indexOf('sophisticatedbackpacks:') != 0) return
    try {
      var w = LARG_SACS.wrapper.fromExistingData(st)
      if (!w.isPresent()) return
      var h = w.get().getInventoryHandler()
      for (var i = 0; i < h.getSlots(); i++) { var s = h.getStackInSlot(i); if (!s.isEmpty() && fn(s)) h.setStackInSlot(i, s) }
    } catch (x) { }
  }
  var pile = st => { if (!st || st.isEmpty()) return; fn(st); sac(st) }
  var inv = p.getInventory()
  for (var i = 0; i < inv.getContainerSize(); i++) pile(inv.getItem(i))
  try { var ec = p.getEnderChestInventory(); for (var j = 0; j < ec.getContainerSize(); j++) pile(ec.getItem(j)) } catch (x) { }
  if (LARG_SACS.curios) {
    try {
      var o = LARG_SACS.curios.getCuriosInventory(p)
      if (o.isPresent()) { var hc = o.get().getEquippedCurios(); for (var k = 0; k < hc.getSlots(); k++) pile(hc.getStackInSlot(k)) }
    } catch (x) { }
  }
}

function atheriaLargMarquesDe(p) {
  var n = 0
  atheriaLargVisiter(p, s => { if (atheriaLargMarquee(s)) n++; return false })
  return n
}

function atheriaLargLivrer(p) {
  var n = 0
  atheriaLargVisiter(p, s => { if (!atheriaLargMarquee(s)) return false; atheriaLargMarquer(s, false); n++; return true })
  p.persistentData.remove('atheria_noir_vu')
  p.persistentData.remove('atheria_noir_fin')
  if (n == 0) return
  if (typeof atheriaEcoDonner === 'function') atheriaEcoDonner(p, LARG.livraison, 'largage_noir')
  else p.server.runCommandSilent('give ' + p.username + ' atheria:bon_caf ' + LARG.livraison)
  if (typeof atheriaRenommeeJoueur === 'function') atheriaRenommeeJoueur(p, 'livraison_noire')
  atheriaHudBanniere(p, 'quete', 'Caisse noire', 'Livré', 'Tu as ramené le butin noir dans le district de Longoni. Plus personne ne te suit. ' + LARG.livraison + ' bons CAF.')
  atheriaContrebande(p.server, 'a ramené le butin de la caisse noire dans le district de Longoni. Trop tard pour les autres.', String(p.username))
}

// les porteurs suivis en ce moment : [{ nom, x, z }] (atheria_balises.js : carte et boussole)
var LARG_PORTEURS = []

function atheriaLargSuivrePorteurs(server, now) {
  var suivis = []
  server.players.forEach(p => {
    if (p.isSpectator() || p.isCreative() || !p.isAlive() || String(p.level.dimension) != 'minecraft:overworld') return
    var d = p.persistentData, n = atheriaLargMarquesDe(p)
    if (n > 0) {
      // dans l'enceinte de Longoni (pas ses abords) : livré
      var zs = typeof atheriaZoneSure === 'function' ? atheriaZoneSure(p.level, p.x, p.z) : null
      if (zs && String(zs.nom) == 'longoni') return atheriaLargLivrer(p)
      d.putLong('atheria_noir_fin', now + LARG.signalNoir * 1000)
    } else if (d.getLong('atheria_noir_fin') < now) {
      if (d.getLong('atheria_noir_fin')) { d.remove('atheria_noir_fin'); d.remove('atheria_noir_vu') }
      return
    }
    // porteur, ou porteur qui vient de cacher le butin (coffre, sol, complice) : le signal le suit encore 5 minutes
    suivis.push({ nom: String(p.username), x: p.x, z: p.z })
    server.runCommandSilent('particle minecraft:dust{color:[0.08,0.08,0.08],scale:4} ' + p.x.toFixed(1) + ' ' + (p.y + 9).toFixed(1) + ' ' + p.z.toFixed(1) + ' 0.5 4 0.5 0 14 force')
    var dernier = d.getLong('atheria_noir_vu')
    if (!dernier) {
      d.putLong('atheria_noir_vu', now)
      atheriaHudBanniere(p, 'danger', 'Caisse noire', 'Tu es marqué', 'Tant que tu ne ramènes pas ce butin dans le district de Longoni, Hodina FM dira où tu es toutes les minutes. Le cacher ne coupe pas le signal tout de suite.')
      return
    }
    if (now - dernier < LARG.revelationNoire * 1000) return
    d.putLong('atheria_noir_vu', now)
    atheriaContrebande(server, (n > 0 ? 'porte le butin noir' : 'a caché le butin noir, le signal vient encore de lui') + ', vers X ' + atheriaLargArrondi(p.x, 50) + ', Z ' + atheriaLargArrondi(p.z, 50) + '.', String(p.username))
    if (p.level.canSeeSky(p.blockPosition().above(2))) server.runCommandSilent('summon minecraft:firework_rocket ' + p.x.toFixed(1) + ' ' + (p.y + 12).toFixed(1) + ' ' + p.z.toFixed(1) + ' {LifeTime:20,FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:2,explosions:[{shape:"burst",colors:[I;1710618,3874634],has_twinkle:1b}]}}}}')
  })
  LARG_PORTEURS = suivis
}

// mort : le butin tombe au sol avec lui, le signal ne le suit plus
EntityEvents.death('minecraft:player', event => {
  var d = event.entity.persistentData
  if (d.getLong('atheria_noir_fin')) { d.remove('atheria_noir_fin'); d.remove('atheria_noir_vu') }
})

// parti avec le butin noir : la radio dit où, et le signal reprend à son retour
PlayerEvents.loggedOut(event => {
  var p = event.player
  try {
    var arret = false
    try { arret = !p.server.isRunning() } catch (x) { }
    if (arret || p.isCreative() || p.isSpectator() || atheriaLargMarquesDe(p) == 0) return
    var zs = typeof atheriaZoneSure === 'function' ? atheriaZoneSure(p.level, p.x, p.z) : null
    if (zs && String(zs.nom) == 'longoni') return
    atheriaContrebande(p.server, 's\'est déconnecté avec le butin noir, vers X ' + atheriaLargArrondi(p.x, 50) + ', Z ' + atheriaLargArrondi(p.z, 50) + '. Le signal reprendra à son retour.', String(p.username))
  } catch (x) { console.warn('[Atheria largage] départ : ' + x) }
})

// ------------------------------------------------------------------ boucle

ServerEvents.loaded(event => {
  var server = event.server
  LARG_ACTIFS = null
  server.scheduleInTicks(100, () => server.runCommandSilent('kill @e[tag=atheria_largage_chute]'))
  // ancienne caisse (avant le 16/12) encore posée : retirée comme avant
  var vieux = String(server.persistentData.getString('atheria_largage_pos') || '')
  if (vieux) {
    var p = vieux.split(',').map(Number)
    atheriaTerrainCharger(server, p[0], p[2], p[0], p[2], () => {
      server.runCommandSilent('setblock ' + (p[0] + 1) + ' ' + p[1] + ' ' + p[2] + ' minecraft:air')
      server.runCommandSilent('setblock ' + p[0] + ' ' + (p[1] + 1) + ' ' + p[2] + ' minecraft:air')
      server.runCommandSilent('setblock ' + p[0] + ' ' + p[1] + ' ' + p[2] + ' minecraft:air')
    })
    server.persistentData.remove('atheria_largage_pos')
    server.persistentData.remove('atheria_largage_fin')
  }
})

function atheriaLargZone(l, r) { return (l[1] - r) + ' ' + (l[2] - r) + ' ' + (l[1] + r) + ' ' + (l[2] + r) }

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 20 != 7) return
  var e = atheriaLargEtat(server), now = Date.now(), change = false, level = server.overworld()
  var joueurs = atheriaLargJoueurs(server)

  // caisses posées : ouverture, fumée, guidage, fin
  e.caisses.slice().forEach(c => {
    var pleine = c.lancee && !c.ouverte && c.avance > 0 && joueurs.some(q => q.distanceToSqr(c.x, c.y, c.z) <= LARG.rayonBarre * LARG.rayonBarre)
    if (now > c.fin && !pleine) { atheriaLargRetirer(server, c); return }
    if (c.ouverte) return
    if (!c.avis && c.fin - now < 5 * 60000) {
      c.avis = true; change = true
      atheriaContrebande(server, '« Personne pour la ' + LARG.types[c.type].nom + ' posée vers ' + c.lieu + ' ? On la reprend dans 5 minutes. »', 'Caisse ' + LARG.types[c.type].radio)
    }
    if (server.tickCount % 40 == 7) atheriaLargFumee(server, c)
    if (server.tickCount % 400 == 7) atheriaLargFusee(server, c)
    if (c.lancee) { atheriaLargOuvrir(server, c, joueurs); change = true }
    // guidage : à moins de 300 blocs, distance et direction toutes les 10 s
    if (server.tickCount % 200 == 7 && !c.ouverte) joueurs.forEach(q => {
      var dx = c.x - q.x, dz = c.z - q.z, d = Math.sqrt(dx * dx + dz * dz)
      if (d > LARG.rayonGuide || d < 10) return
      atheriaHudAction(q, 'minecraft:barrel', 'Caisse ' + LARG.types[c.type].radio + ' : ' + atheriaLargArrondi(d, 10) + ' m, ' + atheriaLargDir(dx, dz), c.type == 'vert' ? 'vert' : c.type == 'noir' ? '' : 'rouge')
    })
  })

  // caisse noire : les porteurs du butin marqué
  if (server.tickCount % 100 == 7) atheriaLargSuivrePorteurs(server, now)

  // un largage annoncé arrive : on charge le secteur pour y chercher un vrai sol
  // 25/12 : un largage commandé pendant qu'un autre cherche son sol ou tombe attend son tour (il écrasait le premier,
  // dont le secteur restait chargé de force)
  if (e.attente && now >= e.attente.quand && !e.recherche && !e.chute) {
    e.recherche = { type: e.attente.type, lieu: e.attente.lieu, t: now, rayon: 40, sx: e.attente.sx, sz: e.attente.sz, dit: e.attente.dit }
    e.attente = null
    change = true
    server.runCommandSilent('forceload add ' + atheriaLargZone(e.recherche.lieu, 40))
  }
  if (e.recherche && now - e.recherche.t >= 3000) {
    var re = e.recherche, pt = null
    try { pt = atheriaLargPoint(level, re.lieu, re.rayon) } catch (x) { console.warn('[Atheria largage] recherche : ' + x) }
    if (pt) {
      server.runCommandSilent('forceload remove ' + atheriaLargZone(re.lieu, re.rayon))
      atheriaLargDepart(server, re.type, re.lieu, pt)
    } else if (now - re.t > 12000) {
      server.runCommandSilent('forceload remove ' + atheriaLargZone(re.lieu, re.rayon))
      if (re.rayon < 80) {
        // rien de plat : on élargit pas à pas (12 -> 40 -> 80) pour rester près du point demandé
        re.rayon = re.rayon < 40 ? 40 : 80; re.t = now
        server.runCommandSilent('forceload add ' + atheriaLargZone(re.lieu, re.rayon))
      } else {
        console.warn('[Atheria largage] aucun sol franc vers ' + re.lieu[0] + ' (' + re.lieu[1] + ', ' + re.lieu[2] + ')')
        if (re.dit) atheriaContrebande(server, '« Trop de vent sur ' + re.lieu[0] + ', l\'avion fait demi-tour. Ce sera pour la prochaine. »', 'Caisse ' + LARG.types[re.type].radio)
        e.recherche = null
      }
      change = true
    }
  }
  // la caisse en chute se pose (aussi après un redémarrage ou un rechargement des scripts en pleine chute)
  if (e.chute && now - e.chute.quand >= (LARG.chute.avion + LARG.chute.ticks + 16) * 50) {
    if (level.isLoaded(TERRAIN.BP.containing(e.chute.pt.x, e.chute.pt.y, e.chute.pt.z))) atheriaLargPoser(server)
    else server.runCommandSilent('forceload add ' + e.chute.pt.x + ' ' + e.chute.pt.z)
  }

  // calendrier (une fois toutes les 20 s suffit)
  if (server.tickCount % 400 == 7 && !e.attente && !e.recherche && !e.chute && !atheriaLargCalendrierSuspendu(server)) {
    var h = atheriaLargageHeure()
    // grand largage du soir : seulement s'il y a quelqu'un pour le voir (sinon on attend, jusqu'à 20 h 20)
    var semaineCargaison = h.jour == 0 && typeof atheriaSemaine === 'function' && atheriaSemaine() == 'cargaison'
    var debut = LARG.grand.heure * 60
    if ((LARG.grand.jours.indexOf(h.jour) >= 0 || semaineCargaison) && h.minutes >= debut - LARG.grand.annonce && h.minutes < debut + 20 && e.grandFait != h.cle) {
      if (joueurs.length >= 1) {
        e.grandFait = h.cle
        change = true
        var noir = Math.random() < LARG.grand.chanceNoir && atheriaLargNoirPossible()
        atheriaLargPrevoir(server, noir ? 'noir' : 'rouge', LARG.lieux[Math.floor(Math.random() * LARG.lieux.length)], Math.max(1, debut - h.minutes))
      }
    }
    // petits largages de jour
    else if (h.minutes >= LARG.petit.debut * 60 && h.minutes < LARG.petit.fin * 60 && Math.abs(h.minutes - debut) > 45) {
      if (e.petitJour != h.cle) { e.petitJour = h.cle; e.petitsFaits = 0; change = true }
      if (!e.petitProchain) { e.petitProchain = now + atheriaLargEcart(); change = true }
      var actifs = e.caisses.filter(c => c.type == 'vert').length
      // à un ou deux connectés, un seul petit colis par jour : de quoi s'occuper, pas de quoi se servir seul toute la journée
      var plafond = joueurs.length >= LARG.petit.joueursMin ? LARG.petit.maxJour : LARG.petit.maxJourPeu
      if (now >= e.petitProchain && e.petitsFaits < plafond && actifs == 0 && joueurs.length >= 1 &&
        !(typeof atheriaHordeActive === 'function' && atheriaHordeActive(server))) {
        e.petitsFaits++
        e.petitProchain = now + atheriaLargEcart()
        change = true
        atheriaLargPrevoir(server, 'vert', LARG.lieux[Math.floor(Math.random() * LARG.lieux.length)], LARG.petit.annonce)
      }
    }
  }

  // ménage, une fois par minute : infectés d'une caisse partie, morceaux d'avion ou de parachute restés en l'air
  if (server.tickCount % 1200 == 7) {
    var vivantes = {}
    e.caisses.forEach(c => vivantes['atheria_largage_' + c.id] = true)
    level.getEntities().forEach(m => {
      if (!m.tags.contains('atheria_largage_mob')) return
      var garde = false
      m.tags.forEach(t => { if (vivantes[String(t)]) garde = true })
      if (!garde) m.discard()
    })
    if (!e.chute) server.runCommandSilent('kill @e[tag=atheria_largage_chute]')
  }
  if (change) atheriaLargSauver(server)
})

function atheriaLargEcart() { return (LARG.petit.ecartMin + Math.random() * (LARG.petit.ecartMax - LARG.petit.ecartMin)) * 60000 }
function atheriaLargNoirPossible() {
  try {
    var tot = 0
    global.ATHERIA_ARMES_LOURDES.forEach(v => tot += v[1].length)
    return global.atheriaArmesVerrouillees().length < tot
  } catch (x) { return false }
}

// Ce que la carte et la boussole montrent à ce joueur : [genre, nom, x, z, couleur, flou] (atheria_balises.js).
// Le secteur annoncé (flou 300), puis la caisse posée (à 100 près) ; l'alliance qui tient la radio de Chirongui a le point exact.
function atheriaLargBalises(p) {
  var server = p.server, e = atheriaLargEtat(server), l = []
  var exact = typeof atheriaApAvantage === 'function' && atheriaApAvantage(p, 'radio')
  ;[e.attente, e.recherche, e.chute].forEach(a => {
    if (!a || a.sx == null || atheriaLargRetardee(server, p, a.dit || 0)) return
    var T = LARG.types[a.type]
    if (exact) l.push(['largage', 'Caisse ' + T.radio, a.lieu[1], a.lieu[2], T.couleur, 40])
    else l.push(['largage', 'Caisse ' + T.radio, a.sx, a.sz, T.couleur, 300])
  })
  e.caisses.forEach(c => {
    if (c.ouverte) return
    var T = LARG.types[c.type]
    // sur place (fumée en vue, guidage déjà affiché), la balise ne se cache pas derrière le retard d'annonce
    var surPlace = Math.abs(p.x - c.x) < 150 && Math.abs(p.z - c.z) < 150
    if (!surPlace && atheriaLargRetardee(server, p, c.dit || 0)) return
    var pres = exact || surPlace
    l.push(['largage', 'Caisse ' + T.radio, pres ? c.x : atheriaLargArrondi(c.x, 100), pres ? c.z : atheriaLargArrondi(c.z, 100), T.couleur, pres ? 0 : 100])
  })
  LARG_PORTEURS.forEach(o => { if (o.nom != String(p.username)) l.push(['porteur', 'Butin noir : ' + o.nom, Math.round(o.x), Math.round(o.z), 0x3B1F4A, 50]) })
  return l
}

// clic droit sur une caisse scellée : lance l'ouverture (la première vague d'infectés arrive)
function atheriaLargClic(server, c, p) {
  if (!c.lancee && p && !p.isSpectator()) {
    c.lancee = true
    c.vague = 1
    atheriaLargSauver(server)
    atheriaLargVague(server, c)
    server.runCommandSilent('playsound minecraft:block.iron_door.open block @a[x=' + c.x + ',y=' + c.y + ',z=' + c.z + ',distance=..48] ' + c.x + ' ' + c.y + ' ' + c.z + ' 2 0.5')
  }
  if (p) atheriaHudAction(p, 'minecraft:barrel', 'Reste près de la caisse : elle s\'ouvre en ' + (typeof atheriaAllianceSeule === 'function' && atheriaAllianceSeule(p) ? 45 : LARG.ouverture) + ' s. Le bruit attire les infectés.', 'ambre')
}

BlockEvents.rightClicked('minecraft:barrel', event => {
  var b = event.block, server = event.server
  var c = atheriaLargCaisseA(server, b.x, b.y, b.z)
  if (!c || c.ouverte) return
  atheriaLargClic(server, c, event.player)
  event.cancel()
})

// la caisse et son feu ne se cassent pas ; rien ne se casse ni ne se pose autour d'une caisse scellée
BlockEvents.broken(event => {
  var b = event.block, server = event.server
  if (!LARG_ACTIFS || !LARG_ACTIFS.caisses.length) return
  if (event.player && event.player.isCreative()) return
  if (atheriaLargProtege(server, b.x, b.y, b.z)) { event.cancel(); return }
  if (atheriaLargChantier(server, b.x, b.y, b.z)) {
    if (event.player) atheriaHudAction(event.player, 'minecraft:barrel', 'Pas de travaux au pied d\'une caisse scellée.', 'rouge')
    event.cancel()
  }
})

BlockEvents.placed(event => {
  var b = event.block, server = event.server
  if (!LARG_ACTIFS || !LARG_ACTIFS.caisses.length) return
  var p = event.player
  if (p && p.isCreative()) return
  if (!atheriaLargChantier(server, b.x, b.y, b.z)) return
  if (p) atheriaHudAction(p, 'minecraft:barrel', 'Pas de travaux au pied d\'une caisse scellée.', 'rouge')
  // le bloc refusé reste dans le sac, mais le jeu du joueur l'avait déjà retiré de sa main (Mika 6/12, atheria_protection.js)
  if (p && typeof atheriaProtectionResync === 'function') atheriaProtectionResync(p)
  event.cancel()
})

NativeEvents.onEvent(Java.loadClass('net.neoforged.bus.api.EventPriority').LOWEST, 'net.neoforged.neoforge.event.level.ExplosionEvent$Detonate', event => {
  try {
    var level = event.getLevel()
    if (level.isClientSide() || !LARG_ACTIFS || !LARG_ACTIFS.caisses.length) return
    var server = level.getServer(), liste = event.getAffectedBlocks(), garder = [], n = 0
    for (var i = 0; i < liste.size(); i++) {
      var bp = liste.get(i)
      if (atheriaLargProtege(server, bp.getX(), bp.getY(), bp.getZ())) n++
      else garder.push(bp)
    }
    if (n > 0) { liste.clear(); garder.forEach(q => liste.add(q)) }
  } catch (x) { console.warn('[Atheria largage] explosion : ' + x) }
})

ServerEvents.commandRegistry(event => {
  var C = event.commands, A = event.arguments
  var lancer = (ctx, type, x, z) => { try { return lancer0(ctx, type, x, z) } catch (err) { console.warn("[Atheria largage] lancer : " + err); throw err } }
  var lancer0 = (ctx, type, x, z) => {
    var server = ctx.source.server, e = atheriaLargEtat(server)
    if (!LARG.types[type]) { ctx.source.sendFailure(Text.of('Type : vert, rouge ou noir')); return 0 }
    if (e.recherche || e.chute) { ctx.source.sendFailure(Text.of('Un largage est déjà en route.')); return 0 }
    var p = ctx.source.player, lieu
    if (x != null) lieu = ['ici', Math.floor(x), Math.floor(z)]
    else if (p) {
      // un admin en jeu sans coordonnées : la caisse tombe devant lui, à 35 blocs, pour qu'il voie l'avion et le parachute
      var v = p.getLookAngle(), n = Math.max(0.01, Math.sqrt(v.x() * v.x() + v.z() * v.z()))
      lieu = ['ici', Math.floor(p.getX() + v.x() / n * 35), Math.floor(p.getZ() + v.z() / n * 35)]
    } else lieu = LARG.lieux[Math.floor(Math.random() * LARG.lieux.length)]
    var proche = lieu[0] == 'ici'
    e.recherche = { type: type, lieu: [lieu[0], lieu[1], lieu[2]], t: Date.now(), rayon: proche ? 12 : 40, sx: lieu[1], sz: lieu[2], dit: 0 }
    server.runCommandSilent('forceload add ' + atheriaLargZone(e.recherche.lieu, e.recherche.rayon))
    atheriaLargSauver(server)
    ctx.source.sendSystemMessage(Text.of('Largage ' + type + ' lancé vers ' + lieu[0] + ' (' + lieu[1] + ', ' + lieu[2] + ') : avion dans 3 s, caisse au sol dans 20 s environ.'))
    return 1
  }
  event.register(C.literal('largage').requires(s => s.hasPermission(2))
    .then(C.literal('lancer').then(C.argument('type', A.STRING.create(event))
      .executes(ctx => lancer(ctx, A.STRING.getResult(ctx, 'type'), null, null))
      .then(C.argument('x', A.INTEGER.create(event)).then(C.argument('z', A.INTEGER.create(event))
        .executes(ctx => lancer(ctx, A.STRING.getResult(ctx, 'type'), A.INTEGER.getResult(ctx, 'x'), A.INTEGER.getResult(ctx, 'z')))))))
    .then(C.literal('etat').executes(ctx => {
      var e = atheriaLargEtat(ctx.source.server)
      ctx.source.sendSystemMessage(Text.of(JSON.stringify({ caisses: e.caisses, attente: e.attente, recherche: e.recherche, chute: e.chute, gagnants: e.gagnants, petits: e.petitsFaits, prochain: e.petitProchain ? Math.round((e.petitProchain - Date.now()) / 60000) + ' min' : '-' })))
      return 1
    }))
    .then(C.literal('retirer').executes(ctx => {
      var server = ctx.source.server
      atheriaLargEtat(server).caisses.slice().forEach(c => { c.fin = 0; c.avance = 0; atheriaLargRetirer(server, c) })
      return 1
    }))
    .then(C.literal('marquer').executes(ctx => {
      var p = ctx.source.player
      if (!p || p.mainHandItem.isEmpty()) return 0
      atheriaLargMarquer(p.mainHandItem, !atheriaLargMarquee(p.mainHandItem))
      return 1
    })))
})
