// Atheria - « La nuit du CHM », le final de la saison, automatisé comme L'attaque de Longoni (Mika 22/12 : « je
// préfère l'automatisation » ; rien ne démarre tout seul, c'est lui qui lance, puis les phases s'enchaînent).
// Récit : Atheria_Script_Final.md, « Final - CHM », « Événement live - déroulé recommandé ».
//   /live chm start [minutes]   annonce radio puis la nuit (0 = tout de suite)
//   /chm etat                   phase, camps, qui tient Hajar, morts
//   /chm phase <1-4>            passe directement à une phase (1 siège, 2 brèche, 3 salle de Hajar, 4 aube = clôture)
//   /chm pirogue                fait accoster la pirogue tout de suite
//   /chm vainqueur <camp>       clôt la nuit tout de suite pour ce camp
//   /live stop                  arrête tout sans épilogue (le mur est remis, les joueurs rendus à leurs alliances)
// Déroulé (minutes depuis le début, CHM.phases) :
//  1. le siège (0) : nuit tombante, lune de sang forcée, les infectés convergent sur le CHM par vagues ;
//  2. la brèche (40) : un pan du mur des urgences cède (retiré, puis remis à l'identique à la fin), les Coupeurs de
//     Vinicius entrent piller, le Patient zéro se lève dans le grand hall, les couloirs deviennent zone de combat ;
//  3. la salle de Hajar (70) : Hajar apparaît dans la grande salle d'opération (invulnérable). Un camp la « tient » après
//     30 s de présence sans adversaire à moins de 6 blocs. Pax et son escorte débarquent du front de mer ; si un joueur
//     a fait de Kayssi une alliée, elle vient affronter Pax (elle le blesse, les joueurs l'achèvent). La pirogue
//     accoste à la minute 95 : à partir de là, Hajar suit la Mer si la Mer la tient, et la Mer gagne tout de suite
//     en l'amenant à la pirogue (récit : « avant l'aube ») ;
//  4. l'aube (110) : le camp qui tient Hajar gagne (sinon celui qui l'a tenue le plus longtemps ; la Mer ne gagne
//     que par la pirogue), épilogue et titres par finalClore (atheria_final.js).
// Règles de la nuit : air du CHM respirable (Mamoudzou est en zone rouge, 15 à 22 filtres par joueur sinon), les morts
// gardent leur sac (keepInventory le temps de la nuit, sinon on revient au camp les mains vides) et
// reviennent au camp de leur faction après 20 s, chaque camp a sa couleur (nom, équipe, anneau de poussière au-dessus
// de la tête), pas de tir entre membres d'un même camp ni d'une même alliance. Titres : FlopMan (le plus de morts),
// Aura infinie (abat Pax), Rodri (abat Vinicius, qui lâche sa lettre de réclamation).
var CHM = {
  centre: [2907, -1271],
  zone: [2800, -1380, 3010, -1120],          // x1, z1, x2, z2 : le terrain de la nuit (air respirable, retour au camp)
  batiment: [2870, -1297, 2944, -1245],      // le nouveau CHM
  // la carte est gelée : photo des blocs du CHM au début, remise en état à la fin (filet de l'attaque de Longoni,
  // atheria_live_siege.js). Banc 22/12 : 4 nuits d'essai, 700 blocs de décor abîmés au-dessus du grand hall (tapis,
  // armoires, lits, portes), le Patient zéro tire des obus. Même rectangle que la zone protégée « chm ».
  carte: [2864, -1300, 2950, -1185], carteCle: 'atheria_chm_carte', carteHaut: 175,
  hall: [2907.5, 67, -1286.5],
  salle: { x1: 2910, z1: -1275, x2: 2926, z2: -1262, y: 77, hajar: [2918.5, 77, -1268.5] },
  // pan du mur des urgences, côté ouest, à côté des portes (2870, 67, -1294/-1293)
  breche: { x1: 2870, x2: 2870, y1: 67, y2: 70, z1: -1291, z2: -1287 },
  phases: [0, 40, 70, 110],                  // minutes
  // camps : couleur d'équipe, poussière, point de retour (y pris au sol). Chaque retour est au sol, à 35-45 blocs d'une
  // entrée (nord, ouest, est) : avant, la Mer revenait à 22 blocs de la porte est, l'Ordre à 80, la Graine sur un auvent.
  camps: {
    remede: { nom: 'Le remède maintenant', court: 'Remède', le: 'le Remède', couleur: 'dark_green', rvb: [0.15, 0.55, 0.2], retour: [2907, -1335] },
    graine: { nom: 'La graine', court: 'Graine', le: 'la Graine', couleur: 'yellow', rvb: [0.95, 0.85, 0.2], retour: [2832, -1290] },
    ordre: { nom: 'L\'ordre', court: 'Ordre', le: 'l\'Ordre', couleur: 'blue', rvb: [0.2, 0.35, 0.95], retour: [2965, -1215] },
    mer: { nom: 'Partir', court: 'Mer', le: 'la Mer', couleur: 'aqua', rvb: [0.2, 0.85, 0.9], retour: [2972, -1275] }
  },
  pirogue: [2978, -1240],                    // on cherche l'eau la plus proche autour de ce point
  pirogueMin: 95,                            // la pirogue accoste 15 min avant l'aube
  debarquement: [2972, -1200],               // Pax et la PAF arrivent du front de mer
  // Pax marche du front de mer à la salle : porte est, pied de l'escalier est, couloir, salle. Bloqué plus de
  // paxEtapeSec sur une étape (banc 22/12 : il restait collé au mur sud), il y est porté avec son escorte.
  paxRoute: [[2945.5, 67, -1250.5], [2942.5, 67, -1286.5], [2918.5, 77, -1259.5], [2918.5, 77, -1265.5]],
  paxEtapeSec: 90, paxSeuilKayssi: 100,      // Kayssi ne descend pas Pax sous 100 PV : aux joueurs de l'achever
  vagueSec: 25, plafond: 70,
  infectes: [['spore:inf_human', 40], ['minecraft:zombie', 20], ['spore:inf_villager', 12], ['spore:leaper', 6], ['spore:spitter', 6], ['spore:knight', 4], ['spore:howler', 2]],
  tenirSec: 30, rayonHajar: 6,
  retourSec: 20,
  lune: 'enhancedcelestials2defaultlunarevents:blood_moon', luneFin: 'enhancedcelestials2core:default'
}
var CHM_VIF = { actif: false, marque: '' }
var CHM_MORTS = {}    // heure de la dernière mort de chaque joueur
var CHM_BARRES = {}   // dernier texte envoyé à chaque barre (on ne renvoie que ce qui change)
var CHM_AIR = Java.loadClass('net.minecraft.world.level.block.Blocks').AIR.defaultBlockState()

function chmCampDe(p) { return typeof finalCampDe === 'function' ? finalCampDe(p) : null }
function chmDans(x, z, b) { return x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3] }
function chmSol(level, x, z) {
  var y = typeof atheriaSolFranc === 'function' ? atheriaSolFranc(level, x, z) : -9999
  if (y == -9999) y = level.getHeight(Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').MOTION_BLOCKING_NO_LEAVES, x, z)
  return y
}
function chmTp(server, p, x, y, z, tangage) {
  if (p.isPassenger() && typeof rmtsFaireDescendre === 'function') rmtsFaireDescendre(p)   // descente propre d'un véhicule (atheria_rallye_mts.js)
  server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + x + ' ' + y + ' ' + z + ' ' + (typeof lcRegard === 'function' ? lcRegard(p)[0] : p.getYaw()).toFixed(1) + ' ' + tangage)   // lcRegard : en monde solo « getYaw » n'existe pas
}
function chmJoueurs(ctx) { return ctx.joueurs().filter(p => !atheriaLiveFaux(p) && chmDans(p.x, p.z, CHM.zone)) }

// air respirable sur le terrain de la nuit (appelé par atheria_air.js)
function atheriaChmAirLibre(p) { return CHM_VIF.actif && chmDans(p.x, p.z, CHM.zone) }
// vrai pendant la nuit du CHM : elle règle elle-même l'heure chaque seconde (lu par atheria_cycle.js)
function atheriaChmHeure() { return CHM_VIF.actif }

// ---------- camps : équipes colorées, et retour à l'alliance à la fin ----------
function chmEquipes(ctx) {
  var s = ctx.server
  Object.keys(CHM.camps).forEach(c => {
    s.runCommandSilent('team add chm_' + c)
    s.runCommandSilent('team modify chm_' + c + ' color ' + CHM.camps[c].couleur)
    s.runCommandSilent('team modify chm_' + c + ' friendlyFire false')
    s.runCommandSilent('team modify chm_' + c + ' prefix {"text":"[' + CHM.camps[c].court + '] ","color":"' + CHM.camps[c].couleur + '"}')
  })
}
function chmRanger(ctx, p) {
  var c = chmCampDe(p)
  if (!c) return
  var t = p.getTeam(), nom = t ? '' + t.getName() : ''
  if (nom == 'chm_' + c) return
  if (nom && nom.indexOf('chm_') != 0) ctx.d.equipes[p.username] = nom
  ctx.server.runCommandSilent('team join chm_' + c + ' ' + p.username)
}
function chmRendreEquipes(ctx) {
  var s = ctx.server
  s.players.forEach(p => {
    var t = p.getTeam()
    if (!t || ('' + t.getName()).indexOf('chm_') != 0) return
    var avant = ctx.d.equipes[p.username]
    s.runCommandSilent(avant ? 'team join ' + avant + ' ' + p.username : 'team leave ' + p.username)
  })
  Object.keys(CHM.camps).forEach(c => s.runCommandSilent('team remove chm_' + c))
}

// ---------- la brèche : retirée puis remise à l'identique (la carte est gelée) ----------
function chmEtatTexte(st) { return ('' + st).replace(/^Block\{([^}]*)\}/, '$1') }
function chmBrecheOuvrir(ctx) {
  var b = CHM.breche, level = ctx.server.overworld(), BP = Java.loadClass('net.minecraft.core.BlockPos'), garde = []
  for (var x = b.x1; x <= b.x2; x++) for (var y = b.y1; y <= b.y2; y++) for (var z = b.z1; z <= b.z2; z++) {
    var pos = new BP(x, y, z), st = level.getBlockState(pos)
    if (st.isAir() || level.getBlockEntity(pos) != null) continue
    garde.push([x, y, z, chmEtatTexte(st)])
  }
  ctx.d.breche = garde
  atheriaLiveEcrire(ctx.server, ctx.etat)
  atheriaLiveSurDisque(ctx.server)   // gardé et écrit sur le disque AVANT de casser : un arrêt brutal laisse de quoi remettre
  garde.forEach(g => {
    level.setBlock(new BP(g[0], g[1], g[2]), CHM_AIR, 3)
    if (Math.random() < 0.4) ctx.server.runCommandSilent('particle minecraft:block{block_state:"' + g[3].replace(/\[.*$/, '') + '"} ' + g[0] + ' ' + g[1] + ' ' + g[2] + ' 0.4 0.4 0.4 0 12 force')
  })
  ctx.server.runCommandSilent('playsound minecraft:entity.generic.explode hostile @a ' + b.x1 + ' ' + b.y1 + ' ' + b.z1 + ' 3 0.7')
  console.info('[Atheria CHM] brèche : ' + garde.length + ' blocs retirés')
}
function chmBrecheFermer(server, d) {
  if (!d.breche || !d.breche.length) return
  d.breche.forEach(g => server.runCommandSilent('execute in minecraft:overworld run setblock ' + g[0] + ' ' + g[1] + ' ' + g[2] + ' ' + g[3] + ' replace'))
  console.info('[Atheria CHM] brèche refermée : ' + d.breche.length + ' blocs remis')
  d.breche = []
}

// ---------- personnages ----------
function chmPnj(ctx, pos, nom, skin, tags, arme, vie, cible) {
  var tenue = typeof atheriaEqpTenue === 'function' ? atheriaEqpTenue(cible == 'coupeur' ? 'coupeur' : 'paf', 0) : null
  var main = arme ? '{id:"tacz:modern_kinetic_gun",count:1,components:{"minecraft:custom_data":{GunId:"tacz:' + arme + '",GunCurrentAmmoCount:30}}}' : '{}'
  var snbt = '{EasyNPCVersion:3,PersistenceRequired:1b,CustomName:\'{"text":"' + nom + '","color":"#D8D2C4"}\',CustomNameVisible:1b,' +
    'Tags:["atheria_live","' + ctx.marque + '"' + tags.map(t => ',"' + t + '"').join('') + '],' +
    'EntityAttribute:{IsAttackableByPlayers:' + (vie ? '1b' : '0b') + ',IsAttackableByMonsters:0b,IsInvulnerable:' + (vie ? '0b' : '1b') + ',IsKnockbackResistant:1b},' +
    'VariantType:"STEVE",SkinData:{Type:"RESOURCE_LOCATION",Texture:"atheria:textures/entity/' + skin + '.png"},' +
    'HandItems:[' + main + ',{}],HandDropChances:[0.0f,0.0f],' + (tenue ? 'ArmorItems:' + tenue + ',' : '') + 'ArmorDropChances:[0.0f,0.0f,0.0f,0.0f],' +
    'attributes:[{id:"minecraft:generic.follow_range",base:48.0d},{id:"minecraft:generic.max_health",base:' + (vie || 20) + '.0d}],Health:' + (vie || 20) + '.0f,' +
    'ObjectiveData:{ObjectiveDataSet:[{Type:"FLOAT",Prio:0}' + (arme ? ',{Type:"GUN_ATTACK",Prio:2,SpeedModifier:1.0d,AttackInterval:20,AttackRadius:32.0f}' : '') +
    (cible == 'joueurs' || cible == 'coupeur' ? ',{Type:"ATTACK_PLAYER",Prio:2}' : '') + ',{Type:"LOOK_AT_PLAYER",Prio:7}]}}'
  ctx.server.runCommandSilent('execute in minecraft:overworld positioned ' + pos[0] + ' ' + pos[1] + ' ' + pos[2] + ' run summon easy_npc:humanoid ~ ~ ~ ' + snbt)
}
// Coupeur de la maison (atheria_coupeurs.js, comme l'assaut de Majicavo) : sans le tag atheria_coupeur, le PNJ armé
// tirait des flèches à 30 de dégâts (banc 22/12) au lieu de vraies balles à 4
function chmCoupeur(ctx, pos, i, vinicius) {
  if (typeof atheriaCoupeursSnbt !== 'function') return
  var snbt = atheriaCoupeursSnbt(5, i, 'live').replace('Tags:["atheria_coupeur",', 'Tags:["atheria_live","' + ctx.marque + '","' + (vinicius ? 'chm_vinicius' : 'chm_coupeur') + '","atheria_coupeur",')
  if (vinicius) snbt = snbt.replace(/CustomName:'[^']*'/, 'CustomName:\'{"text":"Vinicius","color":"#E03A2E"}\'')
    .replace(/Texture:"[^"]*"/, 'Texture:"atheria:textures/entity/pnj/vinicius.png"')
    .replace(/generic\.max_health",base:[0-9.]+d/, 'generic.max_health",base:150.0d').replace(/Health:[0-9.]+f/, 'Health:150.0f')
    .replace('Text:"NEVER"', 'Text:"ALWAYS"')
  ctx.server.runCommandSilent('execute in minecraft:overworld positioned ' + pos[0] + ' ' + pos[1] + ' ' + pos[2] + ' run summon easy_npc:humanoid ~ ~ ~ ' + snbt)
}
function chmEntites(ctx, tag) {
  var l = []
  ctx.server.overworld().getEntities().forEach(m => { if (m.tags.contains(ctx.marque) && (!tag || m.tags.contains(tag)) && m.isAlive()) l.push(m) })
  return l
}
function chmPremier(ctx, tag) { var l = chmEntites(ctx, tag); return l.length ? l[0] : null }

// ---------- infectés ----------
function chmTirage() {
  var t = 0; CHM.infectes.forEach(x => t += x[1])
  var r = Math.random() * t
  for (var i = 0; i < CHM.infectes.length; i++) { r -= CHM.infectes[i][1]; if (r <= 0) return CHM.infectes[i][0] }
  return CHM.infectes[0][0]
}
function chmVague(ctx, joueurs) {
  var level = ctx.server.overworld(), mobs = chmEntites(ctx, 'chm_mob')
  var n = Math.min(CHM.plafond - mobs.length, 4 + 2 * joueurs.length)
  var i = 0
  for (var essais = 0; i < n && essais < n * 4; essais++) {
    var a = Math.random() * Math.PI * 2, r = 45 + Math.random() * 20
    var x = Math.floor(CHM.centre[0] + Math.cos(a) * r), z = Math.floor(CHM.centre[1] + Math.sin(a) * r)
    if (!level.isLoaded(Java.loadClass('net.minecraft.core.BlockPos').containing(x, 64, z))) continue
    // sol franc seulement (pas de repli sur le haut d'un toit : banc 22/12, 7 infectés sur 30 perchés) et pas au-dessus du rez-de-chaussée
    var y = typeof atheriaSolFranc === 'function' ? atheriaSolFranc(level, x, z) : chmSol(level, x, z)
    if (y < 50 || y > 70) continue
    var m = level.createEntity(chmTirage())
    if (!m) continue
    m.setPos(x + 0.5, y, z + 0.5)
    m.addTag('atheria_live'); m.addTag(ctx.marque); m.addTag('chm_mob')
    m.setPersistenceRequired()
    m.spawn()
    var proche = null, dmin = 1e9
    joueurs.forEach(p => { var d = p.distanceToSqr(m); if (d < dmin) { dmin = d; proche = p } })
    try { if (proche) m.setTarget(proche) } catch (e) { }
    i++
  }
  if (i < n) console.info('[Atheria CHM] vague : ' + i + ' infectés sur ' + n + ' (sol introuvable ou tronçons non chargés)')
}

// ---------- Hajar ----------
function chmHajarTick(ctx, joueurs) {
  var d = ctx.d, h = chmPremier(ctx, 'chm_hajar')
  if (!h) return
  var pres = {}
  joueurs.forEach(p => { var c = chmCampDe(p); if (c && p.isAlive() && !p.isSpectator() && p.distanceToSqr(h) <= CHM.rayonHajar * CHM.rayonHajar) pres[c] = (pres[c] || 0) + 1 })
  var camps = Object.keys(pres)
  if (camps.length == 1 && camps[0] != d.tient) {
    var c = camps[0]
    d.prise = d.prise && d.prise.camp == c ? d.prise : { camp: c, s: 0 }
    d.prise.s++
    joueurs.forEach(p => { if (chmCampDe(p) == c && p.distanceToSqr(h) <= 100) ctx.action(p, 'minecraft:lead', 'Tu prends Hajar : reste près d\'elle, personne d\'autre autour.', 'ambre', d.prise.s / CHM.tenirSec) })
    if (d.prise.s >= CHM.tenirSec) {
      d.tient = c; d.prise = null
      ctx.banniere('evenement', 'La nuit du CHM', CHM.camps[c].le.charAt(0).toUpperCase() + CHM.camps[c].le.substring(1) + ' tient Hajar', c != 'mer' ? 'Gardez-la jusqu\'à l\'aube.' : d.pirogue ? 'Amenez-la à la pirogue avant l\'aube.' : 'Gardez-la jusqu\'à la pirogue, puis amenez-la au rivage avant l\'aube.')
    }
  } else if (camps.length != 1) d.prise = null
  if (d.tient) d.tenue[d.tient] = (d.tenue[d.tient] || 0) + 1
  // la Mer l'emmène : elle suit le joueur de la Mer le plus proche
  if (d.tient == 'mer' && d.pirogue) {
    var guide = null, dmin = 400
    joueurs.forEach(p => { if (chmCampDe(p) == 'mer' && p.isAlive()) { var dd = p.distanceToSqr(h); if (dd < dmin) { dmin = dd; guide = p } } })
    if (guide && dmin > 9) h.teleportTo(guide.x - (guide.x - h.x) * 0.3, guide.y, guide.z - (guide.z - h.z) * 0.3)
    if (d.pirogue && h.distanceToSqr(d.pirogue[0] + 0.5, d.pirogue[1], d.pirogue[2] + 0.5) < 25) { d.gagnant = 'mer'; ctx.terminer() }
  } else {
    var s = CHM.salle
    if (h.x < s.x1 || h.x > s.x2 + 1 || h.z < s.z1 || h.z > s.z2 + 1) h.teleportTo(s.hajar[0], s.hajar[1], s.hajar[2])
  }
}

// ---------- phases ----------
function chmPhase(ctx, n) {
  var d = ctx.d, s = ctx.server, level = s.overworld()
  d.phase = n
  // musique (fil des sons, 22/12) : « chm » posée par le cadre live, « chm_hajar » dès la salle de Hajar ; retour en arrière en répétition
  if (typeof atheriaLiveMusique === 'function' && n < 4) { var mus = n == 3 ? 'chm_hajar' : 'chm'; if (ctx.etat.musique != mus) atheriaLiveMusique(s, ctx.etat, mus) }
  if (n == 1) {
    ctx.banniere('danger', 'La nuit du CHM', 'Le siège', 'La lune de sang se lève sur Mamoudzou. Les infectés convergent sur l\'hôpital. Chaque camp défend son objectif.')
    ctx.radio('Ils arrivent de partout. Tenez jusqu\'à la brèche.', 'La nuit du CHM :')
  }
  if (n == 2) {
    chmBrecheOuvrir(ctx)
    var b = CHM.breche
    chmCoupeur(ctx, [b.x1 - 6.5, b.y1, (b.z1 + b.z2) / 2], 0, true)
    for (var i = 0; i < 3; i++) chmCoupeur(ctx, [b.x1 - 8.5 - i, b.y1, b.z1 + i * 2], i + 1, false)
    // « force » : il se lève même s'il a déjà été vaincu (répétition de la soirée, ou posé puis tué avant la nuit)
    s.runCommandSilent('execute in minecraft:overworld positioned ' + CHM.hall.join(' ') + ' run bestiaire unique patient_zero force')
    s.scheduleInTicks(5, () => level.getEntities().forEach(m => { if (('' + m.type) == 'spore:howitzer' && m.distanceToSqr(CHM.hall[0], CHM.hall[1], CHM.hall[2]) < 64 && !m.tags.contains('atheria_live')) { m.addTag('atheria_live'); m.addTag(ctx.marque); m.addTag('chm_patient') } }))
    ctx.banniere('danger', 'La nuit du CHM', 'La brèche', 'Le mur des urgences a cédé. Les Coupeurs de Vinicius entrent piller, le Patient zéro s\'est levé dans le grand hall.')
  }
  if (n == 3) {
    chmPnj(ctx, CHM.salle.hajar, 'Hajar', 'pnj/hajar', ['chm_hajar'], null, 0, null)
    var y = chmSol(level, CHM.debarquement[0], CHM.debarquement[1])
    chmPnj(ctx, [CHM.debarquement[0] + 0.5, y, CHM.debarquement[1] + 0.5], 'Pax', 'habitants/garde_20_chef_poste_bunker', ['chm_pax'], 'ak47', 300, 'joueurs')
    for (var j = 0; j < 4; j++) chmPnj(ctx, [CHM.debarquement[0] + 2.5 + j, y, CHM.debarquement[1] + 2.5], 'PAF', 'habitants/garde_01_sergent', ['chm_paf'], 'ak47', 40, 'joueurs')
    var kayssi = false
    s.players.forEach(p => { if (p.tags.contains('kayssi_alliee')) kayssi = true })
    if (kayssi) chmPnj(ctx, [CHM.debarquement[0] - 6.5, y, CHM.debarquement[1] - 6.5], 'Kayssi', 'pnj/brigadiere_kayssi', ['chm_kayssi'], 'ak47', 0, null)
    d.pax = { i: 0, s: 0 }
    ctx.banniere('evenement', 'La nuit du CHM', 'La salle de Hajar', 'Hajar est dans la grande salle d\'opération, au 2e étage. Le camp qui la tient à l\'aube l\'emporte. Pax débarque avec la PAF' + (kayssi ? ', et Kayssi vient l\'arrêter.' : '.') + ' La pirogue de la Mer accoste ' + (CHM.phases[3] - CHM.pirogueMin) + ' min avant l\'aube.')
  }
  if (n == 4) {
    if (!d.gagnant) {
      d.gagnant = d.tient != 'mer' ? d.tient : null
      if (!d.gagnant) { var mx = 0; Object.keys(d.tenue).forEach(c => { if (c != 'mer' && d.tenue[c] > mx) { mx = d.tenue[c]; d.gagnant = c } }) }
      if (!d.gagnant) d.gagnant = 'graine'   // personne ne l'a prise : elle reste libre
    }
    ctx.terminer()
  }
  atheriaLiveEcrire(s, ctx.etat)
}

// une pirogue posée sur l'eau la plus proche du point du rivage
function chmPirogue(ctx) {
  var level = ctx.server.overworld(), BP = Java.loadClass('net.minecraft.core.BlockPos'), best = null
  for (var r = 0; r <= 16 && !best; r++) for (var dx = -r; dx <= r && !best; dx++) for (var dz = -r; dz <= r && !best; dz++) {
    if (Math.max(Math.abs(dx), Math.abs(dz)) != r) continue
    var x = CHM.pirogue[0] + dx, z = CHM.pirogue[1] + dz
    var y = level.getHeight(Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').WORLD_SURFACE, x, z)
    if (!level.getBlockState(new BP(x, y - 1, z)).getFluidState().isEmpty()) best = [x, y, z]
  }
  if (!best) best = [CHM.pirogue[0], chmSol(level, CHM.pirogue[0], CHM.pirogue[1]), CHM.pirogue[1]]
  ctx.d.pirogue = best
  ctx.server.runCommandSilent('execute in minecraft:overworld run summon minecraft:boat ' + (best[0] + 0.5) + ' ' + best[1] + ' ' + (best[2] + 0.5) + ' {Type:"oak",Tags:["atheria_live","' + ctx.marque + '","chm_pirogue"],CustomName:\'"Pirogue"\',CustomNameVisible:1b,Invulnerable:1b}')
}

// ---------- chaque seconde ----------
function chmSeconde(ctx, sec) {
  var d = ctx.d, s = ctx.server, level = s.overworld(), joueurs = chmJoueurs(ctx)
  CHM_VIF.actif = true; CHM_VIF.marque = ctx.marque
  // une phase par seconde, dans l'ordre (un /chm phase 3 joue aussi la brèche juste avant)
  for (var n = 1; n <= CHM.phases.length; n++) if (sec >= CHM.phases[n - 1] * 60 && d.phase < n) { chmPhase(ctx, n); break }
  // la nuit avance de la tombée (13 000) à l'aube (23 500), chaque seconde (22/12 : par pas de 10 s, la couleur de la lune
  // de sang montait par à-coups)
  var fin = CHM.phases[3] * 60, t = Math.min(1, sec / fin)
  level.setDayTime(Math.floor(d.jour0 / 24000) * 24000 + 13000 + Math.floor(t * 10500))
  // reposée seulement si elle n'est pas levée (22/12) : chaque pose relance la montée de la couleur du ciel
  if (sec % 30 == 1 && !(typeof lunesDeSangLevee === 'function' && lunesDeSangLevee(level))) s.runCommandSilent('ec setLunarEvent ' + CHM.lune)
  // camps : couleurs, anneau au-dessus de la tête
  if (sec % 2 == 0) s.players.forEach(p => {
    var c = chmCampDe(p)
    if (!c || !chmDans(p.x, p.z, CHM.zone)) return
    chmRanger(ctx, p)
    var k = CHM.camps[c].rvb
    s.runCommandSilent('particle minecraft:dust{color:[' + k.join(',') + '],scale:1.2} ' + p.x.toFixed(1) + ' ' + (p.y + 2.4).toFixed(1) + ' ' + p.z.toFixed(1) + ' 0.25 0.02 0.25 0 6 force @a')
    if (!ctx.inscrit(p)) ctx.inscrire(p)
  })
  // infectés : par vagues jusqu'à la brèche, plus clairsemés ensuite
  if (d.phase <= 2 && sec % CHM.vagueSec == 3 && joueurs.length) chmVague(ctx, joueurs)
  if (d.phase == 3 && sec % (CHM.vagueSec * 2) == 3 && joueurs.length) chmVague(ctx, joueurs)
  if (d.phase >= 3) chmHajarTick(ctx, joueurs)
  // Pax marche sur la salle ; Kayssi le vise
  if (d.phase >= 3 && sec % 2 == 0) {
    var pax = chmPremier(ctx, 'chm_pax'), k = chmPremier(ctx, 'chm_kayssi')
    if (pax && d.pax) {
      var w = CHM.paxRoute[Math.min(d.pax.i, CHM.paxRoute.length - 1)], fin = d.pax.i >= CHM.paxRoute.length - 1
      var arrive = pax.distanceToSqr(w[0], w[1], w[2]) < 9
      d.pax.s += 2
      if (arrive && !fin) { d.pax.i++; d.pax.s = 0 }
      else if (!arrive && d.pax.s > CHM.paxEtapeSec) {
        // bloqué (porte fermée, mur, combat qui s'éternise) : porté à l'étape avec son escorte
        chmEntites(ctx, 'chm_paf').concat([pax]).forEach(m => m.teleportTo(w[0], w[1], w[2]))
        if (!fin) d.pax.i++
        d.pax.s = 0
      } else if (!arrive && !pax.getTarget()) try { pax.getNavigation().moveTo(w[0], w[1], w[2], 1.0) } catch (e) { }
      // l'escorte reste autour de lui
      chmEntites(ctx, 'chm_paf').forEach(m => { try { if (!m.getTarget() && m.distanceToSqr(pax) > 64) m.getNavigation().moveTo(pax, 1.1) } catch (e) { } })
    }
    // Pax et la PAF visent le joueur le plus proche qui n'est pas de l'Ordre (banc 22/12 : un joueur de l'Ordre à
    // côté d'eux attirait tous leurs tirs, annulés un par un, et les autres camps n'étaient jamais visés)
    var cibles = joueurs.filter(p => chmCampDe(p) != 'ordre')
    chmEntites(ctx, 'chm_paf').concat(pax ? [pax] : []).forEach(m => {
      try {
        var t = m.getTarget()
        if (t && t.isAlive() && !(t.isPlayer() && chmCampDe(t) == 'ordre')) return
        var mieux = null, dm = 32 * 32
        cibles.forEach(p => { var dd = p.distanceToSqr(m); if (dd < dm && m.hasLineOfSight(p)) { dm = dd; mieux = p } })
        m.setTarget(mieux)
      } catch (e) { }
    })
    // Kayssi suit Pax : 10 s sans le voir (un mur, un étage), elle le rejoint
    if (pax && k) try {
      k.setTarget(pax)
      d.kVue = k.hasLineOfSight(pax) ? 0 : (d.kVue || 0) + 2
      if (d.kVue >= 10) { k.teleportTo(pax.x, pax.y, pax.z); d.kVue = 0 }
      else if (k.distanceToSqr(pax) > 144) k.getNavigation().moveTo(pax, 1.1)
    } catch (e) { }
  }
  // la pirogue accoste
  if (d.phase == 3 && !d.pirogue && (d.pirogueVoulue || sec >= CHM.pirogueMin * 60)) {
    chmPirogue(ctx)
    ctx.banniere('evenement', 'La nuit du CHM', 'La pirogue accoste', 'Elle attend sur le rivage, à l\'est du CHM. Si la Mer y amène Hajar avant l\'aube, la Mer l\'emporte.')
  }
  chmBarres(ctx, sec)
  // retours au camp
  Object.keys(d.retours).forEach(nom => {
    if (d.retours[nom] < 0 || sec < d.retours[nom]) return
    delete d.retours[nom]
    var p = s.getPlayerList().getPlayerByName(nom)
    if (p) chmAuCamp(ctx, p)
  })
}

function chmBarre(s, id, nom, couleur, valeur, max) {
  var cle = nom + '|' + couleur + '|' + valeur + '|' + max
  if (CHM_BARRES[id] == null) s.runCommandSilent('bossbar add atheria:chm_' + id + ' ""')
  if (CHM_BARRES[id] != cle) {
    CHM_BARRES[id] = cle
    s.runCommandSilent('bossbar set atheria:chm_' + id + ' name ' + JSON.stringify({ text: nom }))
    s.runCommandSilent('bossbar set atheria:chm_' + id + ' color ' + couleur)
    s.runCommandSilent('bossbar set atheria:chm_' + id + ' max ' + max)
    s.runCommandSilent('bossbar set atheria:chm_' + id + ' value ' + valeur)
  }
  if (s.tickCount % 100 < 20) s.runCommandSilent('bossbar set atheria:chm_' + id + ' players @a[x=' + CHM.zone[0] + ',y=-64,z=' + CHM.zone[1] + ',dx=' + (CHM.zone[2] - CHM.zone[0]) + ',dy=448,dz=' + (CHM.zone[3] - CHM.zone[1]) + ']')
}
function chmBarreOter(s, id) { if (CHM_BARRES[id] != null) { s.runCommandSilent('bossbar remove atheria:chm_' + id); delete CHM_BARRES[id] } }
var CHM_PHASES = [['Le siège', 'la brèche', 'red'], ['La brèche', 'Hajar', 'red'], ['La salle de Hajar', 'l\'aube', 'yellow']]
var CHM_COULEURS = { remede: 'green', graine: 'yellow', ordre: 'blue', mer: 'white' }
function chmBarres(ctx, sec) {
  var d = ctx.d, s = ctx.server
  if (d.phase < 1 || d.phase > 3) return
  // 1. la phase et le temps avant la suivante
  var t0 = CHM.phases[d.phase - 1] * 60, t1 = CHM.phases[d.phase] * 60, reste = Math.max(0, t1 - sec)
  var ph = CHM_PHASES[d.phase - 1]
  chmBarre(s, 'phase', ph[0] + ' · ' + ph[1] + ' dans ' + (reste >= 60 ? Math.ceil(reste / 60) + ' min' : reste + ' s'), ph[2], Math.max(0, Math.min(t1 - t0, t1 - sec)), t1 - t0)
  // 2. Hajar : qui la tient, qui la prend
  if (d.phase == 3 && chmPremier(ctx, 'chm_hajar')) {
    if (d.prise) chmBarre(s, 'hajar', 'Hajar · ' + CHM.camps[d.prise.camp].le + ' la prend', CHM_COULEURS[d.prise.camp], d.prise.s, CHM.tenirSec)
    else if (d.tient) chmBarre(s, 'hajar', 'Hajar · tenue par ' + CHM.camps[d.tient].le + (d.tient == 'mer' && d.pirogue ? ', en route vers la pirogue' : ''), CHM_COULEURS[d.tient], 1, 1)
    else chmBarre(s, 'hajar', 'Hajar · personne ne la tient', 'white', 0, 1)
  } else chmBarreOter(s, 'hajar')
  // 3. Pax
  var pax = d.phase == 3 ? chmPremier(ctx, 'chm_pax') : null
  if (pax) chmBarre(s, 'pax', 'Pax · ' + Math.ceil(pax.getHealth()) + ' PV', 'purple', Math.ceil(pax.getHealth()), Math.ceil(pax.getMaxHealth()))
  else chmBarreOter(s, 'pax')
}

function chmAuCamp(ctx, p) {
  var c = chmCampDe(p)
  if (!c) return
  var r = CHM.camps[c].retour, level = ctx.server.overworld()
  var y = chmSol(level, r[0], r[1])
  ctx.server.runCommandSilent('gamemode survival ' + p.username)
  p.removeTag('chm_spectateur')
  chmTp(ctx.server, p, r[0] + 0.5, y, r[1] + 0.5, 0)
  ctx.action(p, 'minecraft:white_banner', 'De retour au camp : ' + CHM.camps[c].nom + '.', 'vert')
}

// ---------- début et fin ----------
// le débarquement de Pax et la pirogue sont loin des joueurs du CHM : leurs tronçons restent chargés pendant la nuit
// (sinon Pax, la PAF, Kayssi et la pirogue n'apparaissent pas, essai banc 22/12)
function chmCharges(s, op) {
  ;[CHM.debarquement, CHM.pirogue].forEach(p => s.runCommandSilent('execute in minecraft:overworld run forceload ' + op + ' ' + (p[0] - 16) + ' ' + (p[1] - 16) + ' ' + (p[0] + 16) + ' ' + (p[1] + 16)))
}

function chmDebut(ctx) {
  var d = ctx.d, s = ctx.server, level = s.overworld()
  d.phase = 0; d.equipes = {}; d.retours = {}; d.morts = {}; d.tenue = {}; d.tient = null; d.prise = null; d.gagnant = null; d.breche = []
  d.jour0 = level.getDayTime()
  CHM_VIF.actif = true; CHM_VIF.marque = ctx.marque
  chmEquipes(ctx)
  chmCharges(s, 'add')
  if (typeof siegeCartePhoto === 'function') siegeCartePhoto(s, CHM.carte, CHM.carteCle, CHM.carteHaut)
  s.runCommandSilent('ec setLunarEvent ' + CHM.lune)
  s.runCommandSilent('weather clear 72000')
  // les morts gardent leur sac le temps de la nuit (la règle d'avant est remise à la fin)
  d.sac = level.getGameRules().getBoolean(Java.loadClass('net.minecraft.world.level.GameRules').RULE_KEEPINVENTORY)
  s.runCommandSilent('gamerule keepInventory true')
}
function chmFin(ctx) {
  var d = ctx.d, s = ctx.server
  try { chmBrecheFermer(s, d) } catch (e) { console.error('[Atheria CHM] mur : ' + e) }
  try { chmRendreEquipes(ctx) } catch (e) { console.error('[Atheria CHM] équipes : ' + e) }
  chmCharges(s, 'remove')
  if (d.sac === false) s.runCommandSilent('gamerule keepInventory false')
  ;['phase', 'hajar', 'pax'].forEach(b => s.runCommandSilent('bossbar remove atheria:chm_' + b))
  CHM_BARRES = {}
  s.players.forEach(p => { if (p.isSpectator() && p.tags.contains('chm_spectateur')) chmAuCamp(ctx, p) })
  s.overworld().getEntities().forEach(m => { try { if (m.tags.contains(ctx.marque)) m.discard() } catch (e) { } })
  if (typeof siegeCarteRemettre === 'function') siegeCarteRemettre(s, CHM.carteCle, CHM.carteHaut)
  // l'heure d'abord, la lune ensuite (22/12) : éteinte à l'heure de la nuit du CHM, la lune de sang restait inscrite pour
  // ce jour-là et se relevait une fois l'heure d'avant remise
  if (d.jour0 != null) s.overworld().setDayTime(d.jour0)
  s.runCommandSilent('ec setLunarEvent ' + CHM.luneFin)
  CHM_VIF.actif = false
  if (d.gagnant && typeof finalClore === 'function') {
    // titres de la nuit avant l'épilogue
    var flop = null, mx = 0
    Object.keys(d.morts).forEach(k => { if (d.morts[k] > mx) { mx = d.morts[k]; flop = k } })
    if (flop) { var p = s.getPlayerList().getPlayerByName(flop); if (p) p.addTag('titre_flopman') }
    finalClore(s, d.gagnant)
  }
}

atheriaLiveDeclarer('chm', {
  titre: 'La nuit du CHM',
  surtitre: 'Final',
  radio: 'semaine',
  annonce: 'Ce soir, tout se joue au Centre hospitalier de Mamoudzou. Hajar y revient. Chaque camp vient la chercher.',
  consigne: 'Rejoins ton camp autour du CHM. Le camp qui tient Hajar à l\'aube l\'emporte.',
  dureeMin: CHM.phases[3] + 10,
  sansConsolation: true,
  objets: [['atheria:trousse_soins', 2]],
  surPlace: (ctx, p) => chmDans(p.x, p.z, CHM.zone),
  debut: ctx => chmDebut(ctx),
  seconde: (ctx, s) => chmSeconde(ctx, s),
  fin: ctx => chmFin(ctx)
})

// ---------- événements ----------
// pas de tir entre membres d'un même camp ou d'une même alliance pendant la nuit
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingChangeTargetEvent', event => {
  if (!CHM_VIF.actif) return
  try {
    var t = event.getNewAboutToBeSetTarget(), m = event.getEntity()
    if (t && t.isPlayer() && (m.tags.contains('chm_pax') || m.tags.contains('chm_paf')) && chmCampDe(t) == 'ordre') event.setCanceled(true)
  } catch (e) { }
})

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingIncomingDamageEvent', event => {
  if (!CHM_VIF.actif) return
  try {
    var v = event.getEntity(), a = event.getSource().actual
    if (!v || v == a) return
    // les personnages de la nuit (Pax, la PAF, Vinicius, ses Coupeurs) ne tombent que sous les coups des joueurs et de
    // Kayssi : sur le banc, un Leaper a tué Vinicius avant qu'un joueur l'atteigne (plus de titre Rodri possible)
    if (!v.isPlayer() && v.tags.contains(CHM_VIF.marque) && !v.tags.contains('chm_mob') && !v.tags.contains('chm_patient') && !(a && (a.isPlayer() || a.tags.contains('chm_kayssi')))) { event.setCanceled(true); return }
    if (!a) return
    // Kayssi blesse Pax mais ne l'achève pas : « Aura infinie » se gagne des mains d'un joueur
    if (a.tags.contains('chm_kayssi') && v.tags.contains('chm_pax') && v.getHealth() - event.getAmount() < CHM.paxSeuilKayssi) { event.setCanceled(true); return }
    // Pax et la PAF sont le camp de l'Ordre : ils ne tirent pas sur lui, et lui ne tire pas sur eux
    var pafA = a.tags.contains('chm_pax') || a.tags.contains('chm_paf'), pafV = v.tags.contains('chm_pax') || v.tags.contains('chm_paf')
    if ((pafA && v.isPlayer() && chmCampDe(v) == 'ordre') || (pafV && a.isPlayer() && chmCampDe(a) == 'ordre')) { event.setCanceled(true); return }
    if (!v.isPlayer() || !a.isPlayer()) return
    var cv = chmCampDe(v), ca = chmCampDe(a)
    if ((cv && cv == ca) || (typeof atheriaAlliance === 'function' && atheriaAlliance(v).id == atheriaAlliance(a).id)) event.setCanceled(true)
  } catch (e) { }
})

EntityEvents.death(event => {
  if (!CHM_VIF.actif) return
  try {
    var m = event.entity, server = m.server, e = atheriaLiveEtat(server)
    if (!e || e.nom != 'chm') return
    var ctx = atheriaLiveCtx(server, e), a = event.source.actual
    if (m.isPlayer()) {
      // First Aid annonce deux fois la même mort (banc 22/12 : 1 mort comptait pour 2, et 6 points au lieu de 3)
      var t = Date.now()
      if (CHM_MORTS[m.username] && t - CHM_MORTS[m.username] < 2000) return
      CHM_MORTS[m.username] = t
      if (chmCampDe(m) && chmDans(m.x, m.z, CHM.zone)) {
        e.data.morts[m.username] = (e.data.morts[m.username] || 0) + 1
        e.data.retours[m.username] = -1   // lu à sa réapparition : seule une mort sur le terrain ramène au camp
        if (a && a.isPlayer() && chmCampDe(a) != chmCampDe(m)) ctx.score(a, 3)
      }
    } else if (m.tags.contains(ctx.marque) && a && a.isPlayer()) {
      if (m.tags.contains('chm_pax')) {
        a.addTag('titre_aura_infinie'); ctx.score(a, 20)
        ctx.banniere('evenement', 'La nuit du CHM', 'Pax est tombé', a.username + ' l\'a abattu.')
      } else if (m.tags.contains('chm_vinicius')) {
        a.addTag('titre_rodri'); ctx.score(a, 10)
        server.runCommandSilent('execute in minecraft:overworld run summon item ' + m.x + ' ' + (m.y + 0.5) + ' ' + m.z + ' {Item:{id:"atheria:lettre_vinicius",count:1}}')
        ctx.banniere('info', 'La nuit du CHM', 'Vinicius est tombé', a.username + ' l\'a abattu. Il laisse une lettre.')
      } else ctx.score(a, m.tags.contains('chm_patient') ? 15 : 1)
    }
    atheriaLiveEcrire(server, e)
  } catch (err) { console.error('[Atheria CHM] mort : ' + err) }
})

// les morts attendent 20 s en spectateur à l'endroit où ils sont tombés, puis reviennent au camp de leur faction
PlayerEvents.respawned(event => {
  if (!CHM_VIF.actif) return
  var p = event.player, server = p.server, e = atheriaLiveEtat(server)
  if (!e || e.nom != 'chm' || !chmCampDe(p) || e.data.retours[p.username] !== -1) return
  server.scheduleInTicks(3, () => {
    var e2 = atheriaLiveEtat(server)
    if (!e2 || e2.nom != 'chm') return
    var ctx = atheriaLiveCtx(server, e2), r = CHM.camps[chmCampDe(p)].retour
    server.runCommandSilent('gamemode spectator ' + p.username)
    p.addTag('chm_spectateur')
    chmTp(server, p, r[0] + 0.5, chmSol(server.overworld(), r[0], r[1]) + 6, r[1] + 0.5, 30)
    e2.data.retours[p.username] = ctx.secondes + CHM.retourSec
    atheriaLiveEcrire(server, e2)
    ctx.action(p, 'minecraft:clock', 'Tu reviens au camp dans ' + CHM.retourSec + ' s, avec ton sac.', 'ambre')
  })
})

// déconnecté en spectateur pendant son délai : il revient debout à sa connexion
PlayerEvents.loggedIn(event => {
  var p = event.player, e = atheriaLiveEtat(p.server)
  if (!p.tags.contains('chm_spectateur')) return
  if (e && e.nom == 'chm' && e.data.retours != null) { delete e.data.retours[p.username]; atheriaLiveEcrire(p.server, e) }
  chmAuCamp({ server: p.server, action: (q, i, t, c) => atheriaHudAction(q, i, t, c) }, p)
})

// redémarrage pendant la nuit : la brèche reste notée dans l'état, le drapeau vif revient
ServerEvents.loaded(event => {
  var e = atheriaLiveEtat(event.server)
  if (e && e.nom == 'chm' && e.phase == 'encours') { CHM_VIF.actif = true; CHM_VIF.marque = 'atheria_live_' + e.id }
})

ServerEvents.commandRegistry(event => {
  var C = event.commands, A = event.arguments
  var dire = (ctx, t) => { ctx.source.sendSystemMessage(Text.of(t)); return 1 }
  var enCours = ctx => { var e = atheriaLiveEtat(ctx.source.server); return e && e.nom == 'chm' && e.phase == 'encours' ? e : null }
  var vainqueur = C.literal('vainqueur')
  Object.keys(CHM.camps).forEach(c => vainqueur.then(C.literal(c).executes(ctx => {
    var e = enCours(ctx)
    if (!e) return dire(ctx, 'La nuit du CHM n\'est pas en cours (/live chm start 0).')
    e.data.gagnant = c; e.finDemandee = true
    atheriaLiveEcrire(ctx.source.server, e)
    return dire(ctx, 'Clôture à la prochaine seconde : ' + CHM.camps[c].nom + '.')
  })))
  event.register(C.literal('chm').requires(s => s.hasPermission(2))
    .then(C.literal('etat').executes(ctx => {
      var e = enCours(ctx)
      if (!e) return dire(ctx, 'La nuit du CHM n\'est pas en cours.')
      var d = e.data, par = {}
      ctx.source.server.players.forEach(p => { var c = chmCampDe(p) || 'sans camp'; par[c] = (par[c] || 0) + 1 })
      return dire(ctx, 'Phase ' + d.phase + ' depuis le début ' + Math.floor((Date.now() - e.t0) / 60000) + ' min. Hajar tenue par : ' + (d.tient || 'personne') +
        '. Camps en ligne : ' + JSON.stringify(par) + '. Morts : ' + JSON.stringify(d.morts) + '. Brèche : ' + (d.breche ? d.breche.length : 0) + ' blocs gardés.')
    }))
    .then(C.literal('phase').then(C.argument('n', A.INTEGER.create(event)).executes(ctx => {
      var e = enCours(ctx)
      if (!e) return dire(ctx, 'La nuit du CHM n\'est pas en cours.')
      var n = Math.max(1, Math.min(4, A.INTEGER.getResult(ctx, 'n')))
      // on recale l'horloge de la soirée sur le début de cette phase : la suite s'enchaîne d'elle-même
      e.t0 = Date.now() - CHM.phases[n - 1] * 60000 - 1000
      atheriaLiveEcrire(ctx.source.server, e)
      return dire(ctx, 'Phase ' + n + ' dans la seconde.')
    })))
    .then(C.literal('pirogue').executes(ctx => {
      var e = enCours(ctx)
      if (!e) return dire(ctx, 'La nuit du CHM n\'est pas en cours.')
      e.data.pirogueVoulue = true
      atheriaLiveEcrire(ctx.source.server, e)
      return dire(ctx, e.data.phase == 3 ? 'La pirogue accoste dans la seconde.' : 'La pirogue accostera dès la phase 3.')
    }))
    .then(vainqueur))
})
