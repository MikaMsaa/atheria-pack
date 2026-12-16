// Atheria - largages des contrebandiers (validés par Mika le 22/11, refaits le 16/12 : « pousser le système à fond en
// s'inspirant des meilleurs » : Warzone, DayZ, Rust, la Dark Zone de The Division).
//
// TROIS SORTES DE CAISSES, reconnaissables à la couleur de leur fumée et de leurs fusées :
//  - VERTE (petit largage) : en journée, de 9 h à 23 h (heure de La Réunion), quand au moins 3 survivants sont connectés,
//    toutes les 2 h 30 à 5 h, 4 par jour au plus. Annoncée 5 min avant, reste 25 min. Butin de ville (garage, hôpital, réfugiés).
//  - ROUGE (grand largage) : le mercredi et le samedi à 20 h (et le dimanche des semaines « cargaison », atheria_semaine.js).
//    Annoncée 15 min avant, reste 45 min. Butin militaire en double.
//  - NOIRE (rare) : un grand largage sur quatre, dès que la première vague d'armes lourdes est arrivée. Butin militaire
//    + une arme lourde déjà sortie. Ce qui sort d'une caisse noire est MARQUÉ : tant que son porteur ne l'a pas ramené dans
//    le district de Longoni, la radio donne sa position toutes les minutes et des fusées noires montent au-dessus de lui
//    (Dark Zone). Ramené à Longoni : la marque tombe et le porteur touche 20 bons.
//
// LE SPECTACLE : un avion des contrebandiers passe (bruit de moteur, traînée dans le ciel), la caisse descend en parachute
// pendant une dizaine de secondes, puis la fumée de signal et des fusées de sa couleur montent toutes les 15 s.
// LA ZONE SE RESSERRE : l'annonce donne un secteur (à 300 blocs près), la caisse posée un point (à 100 près), et à moins
// de 300 blocs, une petite icône au-dessus de la barre d'objets donne la distance et la direction.
// L'OUVERTURE : la caisse est scellée. Un clic droit lance l'ouverture : 60 s à rester à moins de 4 blocs, une barre la
// montre à tous ceux qui sont autour. Deux alliances au pied de la caisse = ouverture en pause (« contestée »). Le bruit
// attire les infectés : deux vagues (au début et à mi-chemin), plus nombreuses avec le nombre de survivants autour.
// Une fois ouverte, premier servi. La caisse, ses fumées et ses infectés disparaissent à la fin du temps.
// L'ÉQUITÉ : une alliance qui a ouvert les deux dernières caisses entend l'annonce suivante 3 minutes après les autres.
// Un joueur seul ouvre une caisse en 45 s au lieu de 60. Une caisse ouverte rapporte de la renommée à l'alliance
// (atheria_alliance_renommee.js).
// La caisse ne se casse pas et ne saute pas (sinon son contenu tomberait sans ouverture).
//
// Op : /largage lancer <vert|rouge|noir> [x z] · /largage etat · /largage retirer

var LARG = {
  fuseau: 4,
  grand: { jours: [3, 6], heure: 20, annonce: 15, duree: 45, chanceNoir: 0.25 },
  petit: { debut: 9, fin: 23, joueursMin: 3, ecartMin: 150, ecartMax: 300, maxJour: 4, annonce: 5, duree: 25 },
  ouverture: 60,            // secondes
  rayonOuvrir: 4,
  rayonConteste: 8,
  rayonBarre: 48,
  rayonGuide: 300,
  retardGagnant: 3,         // minutes
  livraison: 20,            // bons pour une marque noire ramenée à Longoni
  revelationNoire: 60,      // secondes entre deux positions du porteur
  types: {
    vert: { nom: 'petite caisse', couleur: 0x3C8D4F, tables: [['atheria:chests/garage', 'atheria:chests/hopital', 'atheria:chests/refugies']], radio: 'verte' },
    rouge: { nom: 'grande caisse', couleur: 0xB4231C, tables: ['atheria:chests/militaire', 'atheria:chests/militaire'], radio: 'rouge' },
    noir: { nom: 'caisse noire', couleur: 0x1A1A1A, tables: ['atheria:chests/militaire', 'atheria:chests/militaire', 'atheria:inject/arme_lourde'], radio: 'noire' }
  },
  lieux: [
    // [nom, x, z] : lieux ouverts, loin de Longoni (l'enceinte n'en reçoit jamais) ; rien à Petite-Terre, fermée avant la traversée
    ['les champs de Coconi', -1010, -820],
    ['la station Total de la RN1', 2770, -575],
    ['Dembeni', 2047, 280],
    ['le péage de la RN1', 1615, -20],
    ['les ruines du camp de la RN1', 1047, -40],
    ['Handrema', 1600, 2700],
    ['Chirongui', 800, 3740],
    ['Sada', -3937, 540],
    ['la station de ski de Choungui', -289, 1490],
    ['Vahibe', -2033, 2090],
    ['le village des pêcheurs du Sud', 2479, 5040]
  ]
}
var LARG_ACTIFS = null   // copie en mémoire de persistentData atheria_largages

function atheriaContrebande(server, texte, accent) {
  atheriaHudRadioTous(server, 'contrebandiers', texte, accent)
}

// minutes depuis minuit et jour de la semaine, heure de La Réunion
function atheriaLargageHeure() {
  var d = new Date(Date.now() + LARG.fuseau * 3600 * 1000)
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

// les survivants qui comptent : vivants, dans l'Overworld, ni créatif ni spectateur
function atheriaLargJoueurs(server) {
  return server.players.filter(p => p.isAlive() && !p.isSpectator() && !p.isCreative() && String(p.level.dimension) == 'minecraft:overworld')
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

// point de chute : autour du lieu, au sol, hors de l'eau et des zones sûres
function atheriaLargPoint(level, lieu) {
  var BP = Java.loadClass('net.minecraft.core.BlockPos'), HM = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
  for (var essai = 0; essai < 16; essai++) {
    var x = lieu[1] + Math.floor(Math.random() * 81) - 40, z = lieu[2] + Math.floor(Math.random() * 81) - 40
    var y = level.getHeight(HM.MOTION_BLOCKING_NO_LEAVES, x, z)
    if (y <= level.getMinBuildHeight() + 1) continue
    if (!level.getFluidState(BP.containing(x, y - 1, z)).isEmpty() || !level.getFluidState(BP.containing(x, y, z)).isEmpty()) continue
    if (typeof atheriaZoneSure === 'function' && atheriaZoneSure(level, x, z)) continue
    return { x: x, y: y, z: z }
  }
  return null
}

// ------------------------------------------------------------------ annonce, avion, chute

function atheriaLargPrevoir(server, type, lieu, minutes) {
  var e = atheriaLargEtat(server), T = LARG.types[type]
  // secteur annoncé : décalé du vrai lieu, à 300 blocs près
  var sx = atheriaLargArrondi(lieu[1] + (Math.random() - 0.5) * 300, 100), sz = atheriaLargArrondi(lieu[2] + (Math.random() - 0.5) * 300, 100)
  e.attente = { type: type, lieu: lieu, quand: Date.now() + minutes * 60000 }
  atheriaLargSauver(server)
  var phrase = type == 'vert' ? '« Petit colis dans ' + minutes + ' minutes, secteur ' + lieu[0] + ' (X ' + sx + ', Z ' + sz + ' à 300 près). Fumée verte. »'
    : type == 'noir' ? '« Ce soir c\'est une caisse noire. Dans ' + minutes + ' minutes, secteur ' + lieu[0] + '. Ce qu\'il y a dedans, tout le monde saura qui le porte. »'
    : '« Cargaison dans ' + minutes + ' minutes, secteur ' + lieu[0] + ' (X ' + sx + ', Z ' + sz + ' à 300 près). Fumée rouge. »'
  atheriaLargAnnoncer(server, phrase, 'Caisse ' + T.radio)
  // avant-poste radio (Chirongui) : son alliance a le point exact du lieu
  server.players.forEach(q => { if (typeof atheriaApAvantage === 'function' && atheriaApAvantage(q, 'radio')) atheriaHudRadio(q, 'avantpostes', 'Notre radio de Chirongui a capté mieux : ' + lieu[0] + ', X ' + lieu[1] + ', Z ' + lieu[2] + ', à 40 blocs près.', 'Caisse ' + T.radio) })
}

function atheriaLargLancer(server, type, lieu, pt) {
  var level = server.overworld()
  if (!pt) {
    server.runCommandSilent('forceload add ' + (lieu[1] - 40) + ' ' + (lieu[2] - 40) + ' ' + (lieu[1] + 40) + ' ' + (lieu[2] + 40))
    server.scheduleInTicks(60, () => {
      var p2 = atheriaLargPoint(level, lieu)
      if (!p2) { server.runCommandSilent('forceload remove ' + (lieu[1] - 40) + ' ' + (lieu[2] - 40) + ' ' + (lieu[1] + 40) + ' ' + (lieu[2] + 40)); return console.warn('[Atheria largage] aucun point au sol vers ' + lieu[0]) }
      atheriaLargLancer(server, type, lieu, p2)
    })
    return
  }
  server.runCommandSilent('forceload add ' + pt.x + ' ' + pt.z)
  atheriaLargAvion(server, pt)
  server.scheduleInTicks(100, () => atheriaLargChute(server, type, lieu, pt))
}

// l'avion : une traînée qui traverse le ciel en 10 s, avec un bruit de moteur pour ceux qui sont à moins de 400 blocs
function atheriaLargAvion(server, pt) {
  var a = Math.random() * Math.PI * 2, L = 320, h = Math.min(300, pt.y + 90)
  var x0 = pt.x - Math.cos(a) * L, z0 = pt.z - Math.sin(a) * L, dx = Math.cos(a) * 2 * L / 200, dz = Math.sin(a) * 2 * L / 200
  for (var i = 0; i <= 200; i += 2) {
    (function (i) {
      server.scheduleInTicks(i, () => {
        var x = (x0 + dx * i).toFixed(1), z = (z0 + dz * i).toFixed(1)
        server.runCommandSilent('particle minecraft:cloud ' + x + ' ' + h + ' ' + z + ' 0.6 0.2 0.6 0.01 6 force')
        server.runCommandSilent('particle minecraft:large_smoke ' + x + ' ' + h + ' ' + z + ' 0.3 0.1 0.3 0.01 2 force')
        if (i % 20 == 0) server.runCommandSilent('playsound minecraft:entity.minecart.riding ambient @a[x=' + x + ',y=' + h + ',z=' + z + ',distance=..400] ' + x + ' ' + h + ' ' + z + ' 12 0.5')
      })
    })(i)
  }
}

// la caisse descend sous un parachute (deux entités d'affichage), puis se pose
function atheriaLargChute(server, type, lieu, pt) {
  var level = server.overworld(), haut = 70, tag = 'atheria_largage_chute'
  var y0 = pt.y + haut
  server.runCommandSilent('summon minecraft:block_display ' + pt.x + ' ' + y0 + ' ' + pt.z + ' {Tags:["' + tag + '"],teleport_duration:3,block_state:{Name:"minecraft:barrel",Properties:{facing:"up"}},transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[-0.5f,0f,-0.5f],scale:[1f,1f,1f]}}')
  server.runCommandSilent('summon minecraft:block_display ' + pt.x + ' ' + (y0 + 3) + ' ' + pt.z + ' {Tags:["' + tag + '"],teleport_duration:3,block_state:{Name:"minecraft:white_wool"},transformation:{left_rotation:[0f,0f,0f,1f],right_rotation:[0f,0f,0f,1f],translation:[-2f,0f,-2f],scale:[4f,0.4f,4f]}}')
  var etapes = 70   // 3 ticks par étape : ~10 s
  for (var i = 1; i <= etapes; i++) {
    (function (i) {
      server.scheduleInTicks(i * 3, () => {
        var y = (y0 - haut * i / etapes)
        server.runCommandSilent('execute as @e[tag=' + tag + ',x=' + pt.x + ',y=' + (pt.y + haut / 2) + ',z=' + pt.z + ',distance=..80] at @s run tp @s ~ ~' + (-haut / etapes).toFixed(3) + ' ~')
        if (i % 4 == 0) server.runCommandSilent('particle minecraft:dust{color:' + atheriaLargRvb(LARG.types[type].couleur) + ',scale:2} ' + pt.x + ' ' + (y + 1).toFixed(1) + ' ' + pt.z + ' 0.4 0.4 0.4 0 6 force')
        if (i == etapes) atheriaLargPoser(server, type, lieu, pt)
      })
    })(i)
  }
}

function atheriaLargRvb(c) {
  return '[' + (((c >> 16) & 255) / 255).toFixed(2) + ',' + (((c >> 8) & 255) / 255).toFixed(2) + ',' + ((c & 255) / 255).toFixed(2) + ']'
}

function atheriaLargPoser(server, type, lieu, pt) {
  var e = atheriaLargEtat(server), T = LARG.types[type]
  server.runCommandSilent('kill @e[tag=atheria_largage_chute,x=' + pt.x + ',y=' + pt.y + ',z=' + pt.z + ',distance=..100]')
  var x = pt.x, y = pt.y, z = pt.z
  server.runCommandSilent('setblock ' + x + ' ' + y + ' ' + z + ' minecraft:barrel[facing=up]')
  server.runCommandSilent('setblock ' + (x - 1) + ' ' + y + ' ' + z + ' minecraft:hay_block')
  server.runCommandSilent('setblock ' + (x - 1) + ' ' + (y + 1) + ' ' + z + ' minecraft:campfire[lit=true,signal_fire=true]')
  T.tables.forEach(t => {
    var table = Array.isArray(t) ? t[Math.floor(Math.random() * t.length)] : t
    server.runCommandSilent('loot insert ' + x + ' ' + y + ' ' + z + ' loot ' + table)
  })
  if (type == 'noir') atheriaLargMarquerContenu(server, x, y, z)
  var id = e.suivant++
  var c = { id: id, type: type, lieu: lieu[0], x: x, y: y, z: z, fin: Date.now() + (type == 'vert' ? LARG.petit.duree : LARG.grand.duree) * 60000,
    ouverte: false, avance: 0, lancee: false, vague: 0, alliance: null, nomAlliance: null }
  e.caisses.push(c)
  e.attente = null
  atheriaLargSauver(server)
  server.runCommandSilent('playsound minecraft:block.anvil.land block @a[x=' + x + ',y=' + y + ',z=' + z + ',distance=..64] ' + x + ' ' + y + ' ' + z + ' 2 0.6')
  atheriaLargFusee(server, c)
  atheriaLargAnnoncer(server, '« ' + (type == 'vert' ? 'Le colis' : type == 'noir' ? 'La caisse noire' : 'La cargaison') + ' est posé' + (type == 'vert' ? '' : 'e') + ' vers ' + lieu[0] + ', X ' + atheriaLargArrondi(x, 100) + ', Z ' + atheriaLargArrondi(z, 100) +
    '. Elle est scellée : il faut une minute pour l\'ouvrir, et ça fait du bruit. »', 'Caisse ' + T.radio)
  server.players.forEach(q => { if (typeof atheriaApAvantage === 'function' && atheriaApAvantage(q, 'radio')) atheriaHudRadio(q, 'avantpostes', 'Notre radio de Chirongui : la caisse est exactement en X ' + x + ', Z ' + z + '.', 'Caisse ' + T.radio) })
}

// la fumée de couleur se voit de loin : fusée de la couleur de la caisse et nuage de poussière colorée
function atheriaLargFusee(server, c) {
  var T = LARG.types[c.type], couleurs = c.type == 'noir' ? '[I;' + 0x1A1A1A + ',' + 0x3B1F4A + ']' : '[I;' + T.couleur + ']'
  server.runCommandSilent('summon minecraft:firework_rocket ' + c.x + ' ' + (c.y + 2) + ' ' + c.z + ' {LifeTime:30,FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:3,explosions:[{shape:"large_ball",colors:' + couleurs + ',fade_colors:[I;' + (c.type == 'noir' ? 0xFFFFFF : 0xFFFFFF) + '],has_trail:1b}]}}}}')
  for (var k = 0; k < 4; k++) server.runCommandSilent('particle minecraft:dust{color:' + atheriaLargRvb(T.couleur) + ',scale:4} ' + (c.x - 1) + ' ' + (c.y + 4 + k * 4) + ' ' + c.z + ' 1.2 1.5 1.2 0 20 force')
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

function atheriaLargBarre(server, c, texte, couleur, valeur) {
  var id = 'atheria:largage_' + c.id, r = LARG.rayonBarre
  server.runCommandSilent('bossbar add ' + id + ' ""')
  server.runCommandSilent('bossbar set ' + id + ' max ' + LARG.ouverture)
  server.runCommandSilent('bossbar set ' + id + ' name ' + JSON.stringify({ text: texte }))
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
  var BP = Java.loadClass('net.minecraft.core.BlockPos'), HM = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
  for (var i = 0; i < n; i++) {
    var a = Math.random() * Math.PI * 2, d = 18 + Math.random() * 10
    var x = Math.floor(c.x + Math.cos(a) * d), z = Math.floor(c.z + Math.sin(a) * d)
    if (!level.isLoaded(BP.containing(x, 64, z))) continue
    var y = level.getHeight(HM.MOTION_BLOCKING_NO_LEAVES, x, z)
    if (!level.getFluidState(BP.containing(x, y - 1, z)).isEmpty()) continue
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
}

function atheriaLargOuverte(server, c) {
  var e = atheriaLargEtat(server)
  c.ouverte = true
  server.runCommandSilent('bossbar remove atheria:largage_' + c.id)
  server.runCommandSilent('playsound minecraft:block.chest.open block @a[x=' + c.x + ',y=' + c.y + ',z=' + c.z + ',distance=..32] ' + c.x + ' ' + c.y + ' ' + c.z + ' 1.5 0.7')
  atheriaLargJoueurs(server).forEach(q => {
    if (q.distanceToSqr(c.x, c.y, c.z) <= 24 * 24) atheriaHudBanniere(q, 'evenement', 'Largage', 'Caisse ouverte', atheriaLargAlliance(q).id == c.alliance ? 'À vous de vous servir. Les autres arrivent.' : c.nomAlliance + ' l\'a ouverte. Premier servi.')
  })
  e.gagnants = [c.alliance].concat(e.gagnants || []).slice(0, 2)
  if (typeof atheriaRenommee === 'function') atheriaRenommee(server, c.alliance, c.nomAlliance, 'largage_' + c.type)
  if (c.type != 'vert') atheriaContrebande(server, 'a ouvert la ' + LARG.types[c.type].nom + ' de ' + c.lieu + '.', c.nomAlliance)
  if (typeof atheriaJournal === 'function') atheriaJournal(server, 'minecraft:barrel', c.nomAlliance + ' a ouvert la ' + LARG.types[c.type].nom + ' de ' + c.lieu + '.', c.type == 'vert' ? 'vert' : 'rouge')
  atheriaLargSauver(server)
}

function atheriaLargRetirer(server, c) {
  var e = atheriaLargEtat(server)
  server.runCommandSilent('forceload add ' + c.x + ' ' + c.z)
  server.scheduleInTicks(40, () => {
    server.runCommandSilent('setblock ' + c.x + ' ' + c.y + ' ' + c.z + ' minecraft:air')
    server.runCommandSilent('setblock ' + (c.x - 1) + ' ' + c.y + ' ' + c.z + ' minecraft:air')
    server.runCommandSilent('setblock ' + (c.x - 1) + ' ' + (c.y + 1) + ' ' + c.z + ' minecraft:air')
    server.runCommandSilent('kill @e[tag=atheria_largage_' + c.id + ']')
    server.runCommandSilent('forceload remove ' + c.x + ' ' + c.z)
  })
  server.runCommandSilent('bossbar remove atheria:largage_' + c.id)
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

function atheriaLargMarquerContenu(server, x, y, z) {
  var be = server.overworld().getBlockEntity(Java.loadClass('net.minecraft.core.BlockPos').containing(x, y, z))
  if (!be) return
  for (var i = 0; i < be.getContainerSize(); i++) {
    var s = be.getItem(i)
    if (!s.isEmpty() && (s.getMaxStackSize() == 1 || String(s.id) == 'tacz:modern_kinetic_gun')) atheriaLargMarquer(s, true)
  }
  be.setChanged()
}

function atheriaLargPorteurs(server) {
  var l = []
  server.players.forEach(p => {
    var inv = p.getInventory(), n = 0
    for (var i = 0; i < inv.getContainerSize(); i++) if (atheriaLargMarquee(inv.getItem(i))) n++
    if (n > 0) l.push({ p: p, n: n })
  })
  return l
}

function atheriaLargLivrer(p) {
  var inv = p.getInventory(), n = 0
  for (var i = 0; i < inv.getContainerSize(); i++) { var s = inv.getItem(i); if (atheriaLargMarquee(s)) { atheriaLargMarquer(s, false); n++ } }
  if (n == 0) return
  if (typeof atheriaEcoDonner === 'function') atheriaEcoDonner(p, LARG.livraison, 'largage_noir')
  if (typeof atheriaRenommeeJoueur === 'function') atheriaRenommeeJoueur(p, 'livraison_noire')
  else p.server.runCommandSilent('give ' + p.username + ' atheria:bon_caf ' + LARG.livraison)
  atheriaHudBanniere(p, 'quete', 'Caisse noire', 'Livré', 'Tu as ramené le butin noir à Longoni. Plus personne ne te suit. ' + LARG.livraison + ' bons CAF.')
  atheriaContrebande(p.server, 'a ramené le butin de la caisse noire à Longoni. Trop tard pour les autres.', String(p.username))
}

// ------------------------------------------------------------------ boucle

ServerEvents.loaded(event => {
  var server = event.server
  server.runCommandSilent('kill @e[tag=atheria_largage_chute]')
  // ancienne caisse (avant le 16/12) encore posée : retirée comme avant
  var vieux = String(server.persistentData.getString('atheria_largage_pos') || '')
  if (vieux) {
    var p = vieux.split(',').map(Number)
    server.runCommandSilent('forceload add ' + p[0] + ' ' + p[2])
    server.scheduleInTicks(60, () => {
      server.runCommandSilent('setblock ' + (p[0] + 1) + ' ' + p[1] + ' ' + p[2] + ' minecraft:air')
      server.runCommandSilent('setblock ' + p[0] + ' ' + (p[1] + 1) + ' ' + p[2] + ' minecraft:air')
      server.runCommandSilent('setblock ' + p[0] + ' ' + p[1] + ' ' + p[2] + ' minecraft:air')
      server.runCommandSilent('forceload remove ' + p[0] + ' ' + p[2])
    })
    server.persistentData.remove('atheria_largage_pos')
    server.persistentData.remove('atheria_largage_fin')
  }
})

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 20 != 7) return
  var e = atheriaLargEtat(server), now = Date.now(), change = false

  // caisses posées : ouverture, fusées, guidage, fin
  e.caisses.slice().forEach(c => {
    if (now > c.fin) { atheriaLargRetirer(server, c); return }
    var joueurs = atheriaLargJoueurs(server)
    if (!c.ouverte) {
      if (server.tickCount % 300 == 7) atheriaLargFusee(server, c)
      if (c.lancee) {
        var pres = {}, n = 0, prochesTous = 0
        joueurs.forEach(q => {
          var d2 = q.distanceToSqr(c.x + 0.5, c.y, c.z + 0.5)
          if (d2 > LARG.rayonConteste * LARG.rayonConteste) return
          var a = atheriaLargAlliance(q)
          if (!pres[a.id]) { pres[a.id] = { a: a, proche: false, seul: a.id == String(q.uuid) }; n++ }
          if (d2 <= LARG.rayonOuvrir * LARG.rayonOuvrir) { pres[a.id].proche = true; prochesTous++ }
        })
        var ids = Object.keys(pres)
        if (n > 1) atheriaLargBarre(server, c, 'Caisse ' + LARG.types[c.type].radio + ' — contestée', 'red', c.avance)
        else if (n == 1 && pres[ids[0]].proche) {
          var a = pres[ids[0]].a
          c.alliance = a.id; c.nomAlliance = a.nom
          // un joueur seul ouvre plus vite (45 s au lieu de 60) : il n'a personne pour couvrir
          c.avance += pres[ids[0]].seul ? LARG.ouverture / 45 : 1
          change = true
          atheriaLargBarre(server, c, 'Ouverture de la caisse ' + LARG.types[c.type].radio + ' — ' + a.nom, 'yellow', c.avance)
          if (c.avance >= LARG.ouverture / 2 && c.vague < 2) { c.vague = 2; atheriaLargVague(server, c) }
          if (c.avance >= LARG.ouverture) atheriaLargOuverte(server, c)
        } else atheriaLargBarre(server, c, 'Caisse ' + LARG.types[c.type].radio + ' — ouverture en pause', 'white', c.avance)
      }
    }
    // guidage : à moins de 300 blocs, distance et direction toutes les 10 s (tant qu'elle n'est pas vidée)
    if (server.tickCount % 200 == 7 && !c.ouverte) joueurs.forEach(q => {
      var dx = c.x - q.x, dz = c.z - q.z, d = Math.sqrt(dx * dx + dz * dz)
      if (d > LARG.rayonGuide || d < 10) return
      atheriaHudAction(q, 'minecraft:barrel', 'Caisse ' + LARG.types[c.type].radio + ' : ' + atheriaLargArrondi(d, 10) + ' m, ' + atheriaLargDir(dx, dz), c.type == 'vert' ? 'vert' : c.type == 'noir' ? '' : 'rouge')
    })
  })

  // caisse noire : les porteurs du butin marqué
  if (server.tickCount % 200 == 7) {
    var porteurs = atheriaLargPorteurs(server)
    porteurs.forEach(o => {
      var p = o.p, k = 'atheria_noir_vu'
      if (typeof atheriaZoneSure === 'function') { var zs = atheriaZoneSure(p.level, p.x, p.z); if (zs && String(zs.nom).indexOf('longoni') == 0) return atheriaLargLivrer(p) }
      var dernier = p.persistentData.getLong(k)
      if (!dernier) { p.persistentData.putLong(k, now); atheriaHudBanniere(p, 'danger', 'Caisse noire', 'Tu es marqué', 'Tant que tu ne ramènes pas ce butin à Longoni, la radio dira où tu es toutes les minutes.'); return }
      if (now - dernier < LARG.revelationNoire * 1000) return
      p.persistentData.putLong(k, now)
      atheriaContrebande(server, 'porte le butin noir, vers X ' + atheriaLargArrondi(p.x, 50) + ', Z ' + atheriaLargArrondi(p.z, 50) + '.', String(p.username))
      server.runCommandSilent('summon minecraft:firework_rocket ' + p.x.toFixed(1) + ' ' + (p.y + 3).toFixed(1) + ' ' + p.z.toFixed(1) + ' {LifeTime:25,FireworksItem:{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:2,explosions:[{shape:"burst",colors:[I;1710618,3874634],has_twinkle:1b}]}}}}')
    })
    server.players.forEach(p => { if (p.persistentData.getLong('atheria_noir_vu') && !porteurs.some(o => o.p.username == p.username)) p.persistentData.remove('atheria_noir_vu') })
  }

  // un largage annoncé arrive
  if (e.attente && now >= e.attente.quand) {
    var at = e.attente
    e.attente = null
    change = true
    var lieu = LARG.lieux.filter(l => l[0] == at.lieu[0])[0] || at.lieu
    atheriaLargLancer(server, at.type, lieu, null)
  }

  // calendrier (une fois toutes les 20 s suffit)
  if (server.tickCount % 400 == 7 && !e.attente) {
    var h = atheriaLargHeureEtJour()
    // grand largage du soir
    var semaineCargaison = h.jour == 0 && typeof atheriaSemaine === 'function' && atheriaSemaine() == 'cargaison'
    var debut = LARG.grand.heure * 60
    if ((LARG.grand.jours.indexOf(h.jour) >= 0 || semaineCargaison) && h.minutes >= debut - LARG.grand.annonce && h.minutes < debut + 20 && e.grandFait != h.cle) {
      e.grandFait = h.cle
      change = true
      var noir = Math.random() < LARG.grand.chanceNoir && atheriaLargNoirPossible()
      atheriaLargPrevoir(server, noir ? 'noir' : 'rouge', LARG.lieux[Math.floor(Math.random() * LARG.lieux.length)], Math.max(1, debut - h.minutes))
    }
    // petits largages de jour
    else if (h.minutes >= LARG.petit.debut * 60 && h.minutes < LARG.petit.fin * 60 && Math.abs(h.minutes - debut) > 45) {
      if (e.petitJour != h.cle) { e.petitJour = h.cle; e.petitsFaits = 0; change = true }
      if (!e.petitProchain) { e.petitProchain = now + atheriaLargEcart(); change = true }
      var actifs = e.caisses.filter(c => c.type == 'vert').length
      if (now >= e.petitProchain && e.petitsFaits < LARG.petit.maxJour && actifs == 0 && atheriaLargJoueurs(server).length >= LARG.petit.joueursMin &&
        !(typeof atheriaHordeActive === 'function' && atheriaHordeActive(server))) {
        e.petitsFaits++
        e.petitProchain = now + atheriaLargEcart()
        change = true
        atheriaLargPrevoir(server, 'vert', LARG.lieux[Math.floor(Math.random() * LARG.lieux.length)], LARG.petit.annonce)
      }
    }
  }
  if (change) atheriaLargSauver(server)
})

function atheriaLargHeureEtJour() { return atheriaLargageHeure() }
function atheriaLargEcart() { return (LARG.petit.ecartMin + Math.random() * (LARG.petit.ecartMax - LARG.petit.ecartMin)) * 60000 }
function atheriaLargNoirPossible() {
  try {
    var tot = 0
    global.ATHERIA_ARMES_LOURDES.forEach(v => tot += v[1].length)
    return global.atheriaArmesVerrouillees().length < tot
  } catch (x) { return false }
}

// clic droit sur une caisse scellée : lance l'ouverture (la première vague d'infectés arrive)
BlockEvents.rightClicked('minecraft:barrel', event => {
  var b = event.block, server = event.server
  var c = atheriaLargCaisseA(server, b.x, b.y, b.z)
  if (!c || c.ouverte) return
  var p = event.player
  if (!c.lancee) {
    c.lancee = true
    c.vague = 1
    atheriaLargSauver(server)
    atheriaLargVague(server, c)
    server.runCommandSilent('playsound minecraft:block.iron_door.open block @a[x=' + c.x + ',y=' + c.y + ',z=' + c.z + ',distance=..48] ' + c.x + ' ' + c.y + ' ' + c.z + ' 2 0.5')
  }
  atheriaHudAction(p, 'minecraft:barrel', 'Reste près de la caisse : elle s\'ouvre en ' + LARG.ouverture + ' s. Le bruit attire les infectés.', 'ambre')
  event.cancel()
})

// la caisse et son feu ne se cassent pas
BlockEvents.broken(event => {
  var b = event.block
  if (!atheriaLargProtege(event.server, b.x, b.y, b.z)) return
  if (event.player && event.player.isCreative()) return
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
  var lancer = (ctx, type, x, z) => {
    var server = ctx.source.server
    if (!LARG.types[type]) { ctx.source.sendFailure(Text.of('Type : vert, rouge ou noir')); return 0 }
    var lieu = x == null ? LARG.lieux[Math.floor(Math.random() * LARG.lieux.length)] : ['ici', Math.floor(x), Math.floor(z)]
    atheriaLargLancer(server, type, lieu, null)
    ctx.source.sendSystemMessage(Text.of('largage ' + type + ' lancé vers ' + lieu[0] + ' (' + lieu[1] + ', ' + lieu[2] + ')'))
    return 1
  }
  event.register(C.literal('largage').requires(s => s.hasPermission(2))
    .then(C.literal('lancer').then(C.argument('type', A.STRING.create(event))
      .executes(ctx => lancer(ctx, A.STRING.getResult(ctx, 'type'), null, null))
      .then(C.argument('x', A.INTEGER.create(event)).then(C.argument('z', A.INTEGER.create(event))
        .executes(ctx => lancer(ctx, A.STRING.getResult(ctx, 'type'), A.INTEGER.getResult(ctx, 'x'), A.INTEGER.getResult(ctx, 'z')))))))
    .then(C.literal('etat').executes(ctx => {
      var e = atheriaLargEtat(ctx.source.server)
      ctx.source.sendSystemMessage(Text.of(JSON.stringify({ caisses: e.caisses, attente: e.attente, gagnants: e.gagnants, petits: e.petitsFaits, prochain: e.petitProchain ? Math.round((e.petitProchain - Date.now()) / 60000) + ' min' : '-' })))
      return 1
    }))
    .then(C.literal('retirer').executes(ctx => {
      var server = ctx.source.server
      atheriaLargEtat(server).caisses.slice().forEach(c => atheriaLargRetirer(server, c))
      return 1
    })))
})
