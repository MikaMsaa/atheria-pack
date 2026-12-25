// Atheria - « La nuit du CHM », le final de la saison, automatisé comme L'attaque de Longoni (Mika 22/12 : « je
// préfère l'automatisation » ; rien ne démarre tout seul, c'est lui qui lance, puis les phases s'enchaînent).
// Récit : Atheria_Script_Final.md, « Final - CHM », « Événement live - déroulé recommandé ».
//   /live chm start [minutes]   annonce radio puis la nuit (0 = tout de suite)
//   /chm etat                   phase, camps, qui tient Hajar, morts
//   /chm phase <1-4>            passe directement à une phase (1 siège, 2 brèche, 3 salle de Hajar, 4 aube = clôture)
//   /chm pirogue                fait accoster la pirogue tout de suite
//   /chm vainqueur <camp>       clôt la nuit tout de suite pour ce camp (l'aube se lève, puis l'épilogue)
//   /chm format court|long      durée de la nuit, à choisir avant de la lancer (long : 110 min, court : 75 min)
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
// Le grand spectacle (films, points de rassemblement, interfaces, camp d'un soir, aube) est dans
// atheria_live_chm_spectacle.js, appelé par des gardes « typeof chms… » : sans ce fichier, la nuit se joue comme avant.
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
  phases: [0, 40, 70, 110],                  // minutes (format en cours, posé par chmFormat)
  // /chm format : « long » = le récit (2 h), « court » = la même nuit resserrée. pirogue : minute où elle accoste
  formats: { long: { phases: [0, 40, 70, 110], pirogue: 95 }, court: { phases: [0, 20, 40, 75], pirogue: 62 } },
  format: 'court',   // 75 min (arbitrage du 25/12) ; /chm format long remet 110 min pour la nuit suivante
  // prolongation : à l'aube, une prise de Hajar en cours se joue jusqu'au bout (au plus prolongeSec)
  prolongeSec: 60,
  // camps : couleur d'équipe, poussière, point de retour (y pris au sol). Chaque retour est au sol, à 35-45 blocs d'une
  // entrée (nord, ouest, est) : avant, la Mer revenait à 22 blocs de la porte est, l'Ordre à 80, la Graine sur un auvent.
  camps: {
    // retour : x, z, puis la hauteur relevée sur la carte gelée (sert quand le tronçon n'est pas chargé : sans elle,
    // le joueur était posé à y -64 et tombait dans le vide, banc 25/12)
    remede: { nom: 'Le remède maintenant', court: 'Remède', le: 'le Remède', couleur: 'dark_green', rvb: [0.15, 0.55, 0.2], retour: [2907, -1335, 64] },
    // la Graine se rassemble dans la clairière à ciel ouvert, à 34 blocs de la brèche (avant : 2832, sous les acacias)
    graine: { nom: 'La graine', court: 'Graine', le: 'la Graine', couleur: 'yellow', rvb: [0.95, 0.85, 0.2], retour: [2836, -1290, 67] },
    ordre: { nom: 'L\'ordre', court: 'Ordre', le: 'l\'Ordre', couleur: 'blue', rvb: [0.2, 0.35, 0.95], retour: [2965, -1215, 66] },
    mer: { nom: 'Partir', court: 'Mer', le: 'la Mer', couleur: 'aqua', rvb: [0.2, 0.85, 0.9], retour: [2972, -1275, 66] }
  },
  pirogue: [2978, -1240],                    // on cherche l'eau la plus proche autour de ce point
  pirogueMin: 95,                            // la pirogue accoste 15 min avant l'aube
  debarquement: [2972, -1200],               // Pax et la PAF arrivent du front de mer
  // Pax marche du front de mer à la salle : porte est, pied de l'escalier est, couloir, salle. Bloqué plus de
  // paxEtapeSec sur une étape (banc 22/12 : il restait collé au mur sud), il y est porté avec son escorte.
  paxRoute: [[2945.5, 67, -1250.5], [2942.5, 67, -1286.5], [2918.5, 77, -1259.5], [2918.5, 77, -1265.5]],
  paxEtapeSec: 90, paxSeuilKayssi: 100,      // Kayssi ne descend pas Pax sous 100 PV : aux joueurs de l'achever
  // Chapitre 5 : chaque alliance qui rend les cassettes de Salto à Kayssi ajoute 1 au score #pax_puissance
  // (atheria_chapitre5.js) et lit « Pax sera plus fort au CHM » ; rien ne lisait ce score. Par cassette rendue, Pax
  // gagne 50 PV (3 cassettes comptées au plus : 450 PV) et 1 homme d'escorte (2 au plus : 6 hommes, la salle fait
  // 17 blocs sur 14 et aucun combat à plusieurs contre la PAF n'a encore été mesuré).
  paxVie: 300, paxEscorte: 4, paxParCassette: 50, paxCassettesMax: 3, paxEscortePlusMax: 2,
  vagueSec: 25, plafond: 70,
  infectes: [['spore:inf_human', 40], ['minecraft:zombie', 20], ['spore:inf_villager', 12], ['spore:leaper', 6], ['spore:spitter', 6], ['spore:knight', 4], ['spore:howler', 2]],
  tenirSec: 30, rayonHajar: 6,
  retourSec: 20,
  lune: 'enhancedcelestials2defaultlunarevents:blood_moon'
}
var CHM_VIF = { actif: false, marque: '', aube: false }
var CHM_MORTS = {}    // heure de la dernière mort de chaque joueur
var CHM_BARRES = {}   // dernier texte envoyé à chaque barre (on ne renvoie que ce qui change)
var CHM_AIR = Java.loadClass('net.minecraft.world.level.block.Blocks').AIR.defaultBlockState()

// le camp d'un joueur : celui de sa quête du chapitre final, sinon son camp d'un soir (carte « Choisis ton camp » de
// atheria_live_chm_spectacle.js, étiquette chm_nuit_<camp> retirée à la fin de la nuit)
function chmCampDe(p) {
  var c = typeof finalCampDe === 'function' ? finalCampDe(p) : null
  if (c) return c
  for (var k in CHM.camps) if (p.tags.contains('chm_nuit_' + k)) return k
  return null
}
function chmDans(x, z, b) { return x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3] }
function chmSol(level, x, z) {
  var y = typeof atheriaSolFranc === 'function' ? atheriaSolFranc(level, x, z) : -9999
  if (y == -9999) y = level.getHeight(Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').MOTION_BLOCKING_NO_LEAVES, x, z)
  return y
}
// hauteur d'un point de retour [x, z, y relevé] : le sol s'il est chargé et plausible, sinon la hauteur relevée
function chmRetourY(level, r) {
  var y = level.isLoaded(Java.loadClass('net.minecraft.core.BlockPos').containing(r[0], 64, r[1])) ? chmSol(level, r[0], r[1]) : -9999
  return Math.abs(y - r[2]) <= 3 ? y : r[2]
}
// la durée de la nuit : format gardé dans l'état de la soirée (repris tel quel après un redémarrage)
function chmFormat(d) {
  var f = CHM.formats[d && d.format] || CHM.formats[CHM.format]
  CHM.phases = f.phases; CHM.pirogueMin = f.pirogue
}
function chmTp(server, p, x, y, z, tangage) {
  if (p.isPassenger() && typeof rmtsFaireDescendre === 'function') rmtsFaireDescendre(p)   // descente propre d'un véhicule (atheria_rallye_mts.js)
  server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + x + ' ' + y + ' ' + z + ' ' + (typeof lcRegard === 'function' ? lcRegard(p)[0] : p.getYaw()).toFixed(1) + ' ' + tangage)   // lcRegard : en monde solo « getYaw » n'existe pas
}
function chmJoueurs(ctx) { return ctx.joueurs().filter(p => !atheriaLiveFaux(p) && chmDans(p.x, p.z, CHM.zone)) }

// air respirable sur le terrain de la nuit (appelé par atheria_air.js)
function atheriaChmAirLibre(p) { return CHM_VIF.actif && chmDans(p.x, p.z, CHM.zone) }
// vrai pour un joueur pris par la nuit (sur son terrain, pendant qu'elle se joue) : une seule voix parle, celle de la nuit
// (conseils des premiers pas, notes du carnet, zooms de repérage et film de lune attendent, comme à l'attaque de Longoni)
function atheriaChmPris(p) { return CHM_VIF.actif && p != null && chmDans(p.x, p.z, CHM.zone) }
// vrai pour un combat de la nuit : la victime a un camp et se trouve sur le terrain (et l'auteur, s'il est donné, a un camp)
// lu par atheria_pvp_debutant.js (protection des nouveaux levée) et atheria_combat_credit.js (ni cote, ni traque, ni prime)
function atheriaChmCombat(victime, auteur) {
  if (!CHM_VIF.actif || !victime || !victime.isPlayer() || !chmDans(victime.x, victime.z, CHM.zone) || !chmCampDe(victime)) return false
  return auteur == null || (auteur.isPlayer() && !!chmCampDe(auteur))
}
// vrai pendant la nuit du CHM : elle règle elle-même l'heure chaque seconde (lu par atheria_cycle.js)
function atheriaChmHeure() { return CHM_VIF.actif }

// le grand spectacle (atheria_live_chm_spectacle.js) : absent ou en panne, la nuit se joue sans lui
function chmSp(f, quoi) { try { return f() } catch (e) { console.error('[Atheria CHM] spectacle (' + quoi + ') : ' + e); return null } }
// points du camp (tableau des camps) : infectés, Coupeurs, Pax, Hajar tenue
function chmPoints(d, camp, n) { if (!camp) return; if (!d.pts) d.pts = {}; d.pts[camp] = (d.pts[camp] || 0) + n }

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

// ---------- Pax et les cassettes du chapitre 5 ----------
// d.cassettes : cassettes rendues qui comptent cette nuit, lues une fois à l'entrée en phase 3 (0 à CHM.paxCassettesMax)
function chmCassettes(server) {
  var n = typeof atheriaHabScore === 'function' ? atheriaHabScore(server, '#pax_puissance') : 0
  return Math.max(0, Math.min(CHM.paxCassettesMax, n))
}
function chmPaxVie(d) { return CHM.paxVie + CHM.paxParCassette * (d.cassettes || 0) }
function chmPaxEscorte(d) { return CHM.paxEscorte + Math.min(CHM.paxEscortePlusMax, d.cassettes || 0) }
// la phrase lue par les joueurs (bannière hors du terrain, film de Hajar sur place) ; vide sans cassette rendue
function chmPaxRenfort(d) {
  return d.cassettes ? 'Les cassettes de Salto rendues à la PAF ont renforcé Pax : ' + chmPaxVie(d) + ' PV et ' + chmPaxEscorte(d) + ' hommes d\'escorte.' : ''
}

// ---------- la brèche : retirée puis remise à l'identique (la carte est gelée) ----------
function chmEtatTexte(st) { return ('' + st).replace(/^Block\{([^}]*)\}/, '$1') }
function chmBrecheOuvrir(ctx, apresTicks) {
  if (ctx.d.breche && ctx.d.breche.length) return   // déjà ouverte (phase rejouée) : la liste gardée ne doit pas être écrasée par du vide
  var b = CHM.breche, level = ctx.server.overworld(), BP = Java.loadClass('net.minecraft.core.BlockPos'), garde = []
  for (var x = b.x1; x <= b.x2; x++) for (var y = b.y1; y <= b.y2; y++) for (var z = b.z1; z <= b.z2; z++) {
    var pos = new BP(x, y, z), st = level.getBlockState(pos)
    if (st.isAir() || level.getBlockEntity(pos) != null) continue
    garde.push([x, y, z, chmEtatTexte(st)])
  }
  ctx.d.breche = garde
  atheriaLiveEcrire(ctx.server, ctx.etat)
  atheriaLiveSurDisque(ctx.server)   // gardé et écrit sur le disque AVANT de casser : un arrêt brutal laisse de quoi remettre
  // le mur saute à l'image du film de la brèche (apresTicks), sinon tout de suite
  var server = ctx.server, casser = () => {
    garde.forEach(g => {
      level.setBlock(new BP(g[0], g[1], g[2]), CHM_AIR, 3)
      if (Math.random() < 0.4) server.runCommandSilent('particle minecraft:block{block_state:"' + g[3].replace(/\[.*$/, '') + '"} ' + g[0] + ' ' + g[1] + ' ' + g[2] + ' 0.4 0.4 0.4 0 12 force')
    })
    server.runCommandSilent('particle minecraft:explosion_emitter ' + (b.x1 - 0.5) + ' ' + (b.y1 + 1.5) + ' ' + ((b.z1 + b.z2) / 2 + 0.5) + ' 0.2 0.6 1.2 0 3 force')
    server.runCommandSilent('playsound minecraft:entity.generic.explode hostile @a ' + b.x1 + ' ' + b.y1 + ' ' + b.z1 + ' 3 0.7')
    console.info('[Atheria CHM] brèche : ' + garde.length + ' blocs retirés')
  }
  if (apresTicks > 0) server.scheduleInTicks(apresTicks, casser)
  else casser()
}
function chmBrecheFermer(server, d) {
  if (!d.breche || !d.breche.length) return
  d.breche.forEach(g => server.runCommandSilent('execute in minecraft:overworld run setblock ' + g[0] + ' ' + g[1] + ' ' + g[2] + ' ' + g[3] + ' replace'))
  console.info('[Atheria CHM] brèche refermée : ' + d.breche.length + ' blocs remis')
  d.breche = []
}

// ---------- personnages ----------
function chmPnj(ctx, pos, nom, skin, tags, arme, vie, cible) {
  // tenue de la PAF pour Pax, son escorte et Kayssi seulement : Hajar et les chefs de camp gardent leurs habits
  var tenue = arme && typeof atheriaEqpTenue === 'function' ? atheriaEqpTenue(cible == 'coupeur' ? 'coupeur' : 'paf', 0) : null
  chmEntitesPerime()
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
  chmEntitesPerime()
  var snbt = atheriaCoupeursSnbt(5, i, 'live').replace('Tags:["atheria_coupeur",', 'Tags:["atheria_live","' + ctx.marque + '","' + (vinicius ? 'chm_vinicius' : 'chm_coupeur') + '","atheria_coupeur",')
  if (vinicius) snbt = snbt.replace(/CustomName:'[^']*'/, 'CustomName:\'{"text":"Vinicius","color":"#E03A2E"}\'')
    .replace(/Texture:"[^"]*"/, 'Texture:"atheria:textures/entity/pnj/vinicius.png"')
    .replace(/generic\.max_health",base:[0-9.]+d/, 'generic.max_health",base:150.0d').replace(/Health:[0-9.]+f/, 'Health:150.0f')
    .replace('Text:"NEVER"', 'Text:"ALWAYS"')
  ctx.server.runCommandSilent('execute in minecraft:overworld positioned ' + pos[0] + ' ' + pos[1] + ' ' + pos[2] + ' run summon easy_npc:humanoid ~ ~ ~ ' + snbt)
}
// les créatures et le décor de la nuit, relevés une fois par tick (avant : toutes les entités du monde étaient
// parcourues une dizaine de fois par seconde, 18 ms par seconde au banc en phase 3)
var CHM_ENT = { tick: -1, marque: '', l: [] }
function chmEntitesPerime() { CHM_ENT.tick = -1 }
function chmEntites(ctx, tag) {
  var s = ctx.server
  if (CHM_ENT.tick != s.tickCount || CHM_ENT.marque != ctx.marque) {
    var l = []
    s.overworld().getEntities().forEach(m => { if (m.tags.contains(ctx.marque)) l.push(m) })
    CHM_ENT.tick = s.tickCount; CHM_ENT.marque = ctx.marque; CHM_ENT.l = l
  }
  return CHM_ENT.l.filter(m => m.isAlive() && (!tag || m.tags.contains(tag)))
}
// une phase rejouée (coupure du serveur entre deux sauvegardes) ne double jamais ses personnages
function chmOter(ctx, tags) {
  chmEntites(ctx).forEach(m => { if (tags.some(t => m.tags.contains(t))) m.discard() })
  chmEntitesPerime()
}
function chmPremier(ctx, tag) { var l = chmEntites(ctx, tag); return l.length ? l[0] : null }
// Le Patient zéro du bestiaire, pris dans la nuit par ses étiquettes : tout de suite à la brèche, AVANT l'écriture sur le
// disque (posées 5 ticks plus tard, elles manquaient après une coupure nette : banc 25/12, le boss était là mais plus suivi,
// ni barre, ni points, ni retrait à l'aube), puis revu toutes les 5 s (tronçon chargé plus tard, redémarrage). Reconnu à la
// marque que le bestiaire pose sur ses uniques (à la racine de NeoForgeData : persistentData de KubeJS lit un sous-dossier,
// vide ici) ; « pres » : à la brèche, aussi celui qui vient de se lever dans le hall.
function chmPatient(ctx, pres) {
  var n = 0
  ctx.server.overworld().getEntities().forEach(m => {
    if (('' + m.type) != 'spore:howitzer' || m.tags.contains(ctx.marque)) return
    if (String(m.nbt.getCompound('NeoForgeData').getString('atheria_unique')) != 'patient_zero' && !(pres && m.distanceToSqr(CHM.hall[0], CHM.hall[1], CHM.hall[2]) < 64)) return
    m.addTag('atheria_live'); m.addTag(ctx.marque); m.addTag('chm_patient'); n++
  })
  if (n) chmEntitesPerime()
}

// ---------- infectés ----------
// Le mod Spore retire chaque minute les infectés « en trop » du monde (60 de base, 35 évolués), les plus loin des joueurs
// d'abord : ceux des vagues de la nuit (banc 25/12 : 46 à 59 retirés par minute). La nuit tient son propre plafond
// (CHM.plafond) : ce ménage est suspendu pendant qu'elle se joue et rendu à la fin, comme à l'attaque de Longoni
// (siegeSporeMenage, que le script de l'attaque rend chaque seconde hors attaque : il ne peut pas servir ici). La valeur
// ne change qu'en mémoire ; l'état survit à /reload dans global.atheriaRelais.
var CHM_SPORE = (global.atheriaRelais && global.atheriaRelais.chmSpore) || { suspendu: false, avant: false }
if (global.atheriaRelais) global.atheriaRelais.chmSpore = CHM_SPORE
function chmSporeMenage(suspendre) {
  if (CHM_SPORE.suspendu == suspendre) return
  CHM_SPORE.suspendu = suspendre
  try {
    var v = Java.loadClass('com.Harbinger.Spore.core.SConfig').SERVER.dissableDespawnSystem
    if (suspendre) { CHM_SPORE.avant = !!v.get(); v.set(true) } else v.set(CHM_SPORE.avant)
    console.info('[Atheria CHM] ménage des infectés du mod Spore ' + (suspendre ? 'suspendu' : 'rendu'))
  } catch (e) { console.error('[Atheria CHM] ménage du mod Spore : ' + e) }
}
function chmTirage() {
  var t = 0; CHM.infectes.forEach(x => t += x[1])
  var r = Math.random() * t
  for (var i = 0; i < CHM.infectes.length; i++) { r -= CHM.infectes[i][1]; if (r <= 0) return CHM.infectes[i][0] }
  return CHM.infectes[0][0]
}
function chmPresCamp(x, z) {
  for (var c in CHM.camps) { var r = CHM.camps[c].retour; if ((x - r[0]) * (x - r[0]) + (z - r[1]) * (z - r[1]) < 196) return true }
  return false
}
function chmVague(ctx, joueurs) {
  var level = ctx.server.overworld(), mobs = chmEntites(ctx, 'chm_mob')
  var n = Math.min(CHM.plafond - mobs.length, 4 + 2 * joueurs.length)
  var i = 0
  for (var essais = 0; i < n && essais < n * 4; essais++) {
    var a = Math.random() * Math.PI * 2, r = 45 + Math.random() * 20
    var x = Math.floor(CHM.centre[0] + Math.cos(a) * r), z = Math.floor(CHM.centre[1] + Math.sin(a) * r)
    if (!level.isLoaded(Java.loadClass('net.minecraft.core.BlockPos').containing(x, 64, z))) continue
    if (chmPresCamp(x, z)) continue   // jamais sur un point de rassemblement : on y revient après une mort
    // sol franc seulement (pas de repli sur le haut d'un toit : banc 22/12, 7 infectés sur 30 perchés) et pas au-dessus du rez-de-chaussée
    var y = typeof atheriaSolFranc === 'function' ? atheriaSolFranc(level, x, z) : chmSol(level, x, z)
    if (y < 50 || y > 70) continue
    var m = level.createEntity(chmTirage())
    if (!m) continue
    m.setPos(x + 0.5, y, z + 0.5)
    m.addTag('atheria_live'); m.addTag(ctx.marque); m.addTag('chm_mob')
    m.setPersistenceRequired()
    m.spawn()
    chmEntitesPerime()
    var proche = null, dmin = 1e9
    joueurs.forEach(p => { var d = p.distanceToSqr(m); if (d < dmin) { dmin = d; proche = p } })
    try { if (proche) m.setTarget(proche) } catch (e) { }
    i++
  }
  if (i < n) console.info('[Atheria CHM] vague : ' + i + ' infectés sur ' + n + ' (sol introuvable ou tronçons non chargés)')
}

// ---------- Hajar ----------
function chmHajarTick(ctx, joueurs, pas) {
  var d = ctx.d, h = chmPremier(ctx, 'chm_hajar')
  if (!h) return
  var pres = {}
  joueurs.forEach(p => { var c = chmCampDe(p); if (c && p.isAlive() && !p.isSpectator() && p.distanceToSqr(h) <= CHM.rayonHajar * CHM.rayonHajar) pres[c] = (pres[c] || 0) + 1 })
  var camps = Object.keys(pres)
  if (camps.length == 1 && camps[0] != d.tient) {
    var c = camps[0]
    d.prise = d.prise && d.prise.camp == c ? d.prise : { camp: c, s: 0 }
    d.prise.s += pas
    joueurs.forEach(p => { if (chmCampDe(p) == c && p.distanceToSqr(h) <= 100) ctx.action(p, 'minecraft:lead', 'Tu prends Hajar : reste près d\'elle, personne d\'autre autour.', 'ambre', d.prise.s / CHM.tenirSec) })
    if (d.prise.s >= CHM.tenirSec) {
      d.tient = c; d.prise = null
      chmPoints(d, c, 30)
      atheriaLiveEcrire(ctx.server, ctx.etat); atheriaLiveSurDisque(ctx.server)   // qui tient Hajar décide de la nuit : écrit tout de suite
      chmSp(() => typeof chmsHajarPrise === 'function' && chmsHajarPrise(ctx, c, joueurs.filter(p => chmCampDe(p) == c && p.distanceToSqr(h) <= 100)), 'prise')
      ctx.banniere('evenement', 'La nuit du CHM', CHM.camps[c].le.charAt(0).toUpperCase() + CHM.camps[c].le.substring(1) + ' tient Hajar', c != 'mer' ? 'Gardez-la jusqu\'à l\'aube.' : d.pirogue ? 'Amenez-la à la pirogue avant l\'aube.' : 'Gardez-la jusqu\'à la pirogue, puis amenez-la au rivage avant l\'aube.')
    }
  } else if (camps.length != 1) d.prise = null
  if (d.tient) { var av = d.tenue[d.tient] || 0; d.tenue[d.tient] = av + pas; if (Math.floor((av + pas) / 10) > Math.floor(av / 10)) chmPoints(d, d.tient, 1) }
  // la Mer l'emmène : elle suit le joueur de la Mer le plus proche
  if (d.tient == 'mer' && d.pirogue) {
    var guide = null, dmin = 400
    joueurs.forEach(p => { if (chmCampDe(p) == 'mer' && p.isAlive()) { var dd = p.distanceToSqr(h); if (dd < dmin) { dmin = dd; guide = p } } })
    if (guide && dmin > 9) h.teleportTo(guide.x - (guide.x - h.x) * 0.3, guide.y, guide.z - (guide.z - h.z) * 0.3)
    if (d.pirogue && h.distanceToSqr(d.pirogue[0] + 0.5, d.pirogue[1], d.pirogue[2] + 0.5) < 25) { d.gagnant = 'mer'; chmPhase(ctx, 4) }
  } else {
    var s = CHM.salle
    if (h.x < s.x1 || h.x > s.x2 + 1 || h.z < s.z1 || h.z > s.z2 + 1) h.teleportTo(s.hajar[0], s.hajar[1], s.hajar[2])
  }
}

// ---------- phases ----------
function chmPhase(ctx, n) {
  var d = ctx.d, s = ctx.server, level = s.overworld()
  d.phase = n
  // avec le spectacle, le film de la phase porte le message sur le terrain : la bannière ne va qu'aux joueurs d'ailleurs
  var qui = typeof chmsPhase === 'function' ? ctx.joueurs().filter(p => !chmDans(p.x, p.z, CHM.zone)) : null
  // musique (fil des sons, 22/12) : « chm » posée par le cadre live, « chm_hajar » dès la salle de Hajar ; retour en arrière en répétition
  if (typeof atheriaLiveMusique === 'function' && n < 4) { var mus = n == 3 ? 'chm_hajar' : 'chm'; if (ctx.etat.musique != mus) atheriaLiveMusique(s, ctx.etat, mus) }
  if (n == 1) {
    ctx.banniere('danger', 'La nuit du CHM', 'Le siège', 'La lune de sang se lève sur Mamoudzou. Les infectés convergent sur l\'hôpital. Chaque camp défend son objectif.', qui)
    ctx.radio('Ils arrivent de partout. Tenez jusqu\'à la brèche.', 'La nuit du CHM :')
  }
  if (n == 2) {
    // avec le film de la brèche, le mur saute à l'image (36 ticks après le début du film)
    chmBrecheOuvrir(ctx, typeof chmsPhase === 'function' ? 36 : 0)
    chmOter(ctx, ['chm_vinicius', 'chm_coupeur'])
    var b = CHM.breche
    chmCoupeur(ctx, [b.x1 - 6.5, b.y1, (b.z1 + b.z2) / 2], 0, true)
    for (var i = 0; i < 3; i++) chmCoupeur(ctx, [b.x1 - 8.5 - i, b.y1, b.z1 + i * 2], i + 1, false)
    // « force » : il se lève même s'il a déjà été vaincu (répétition de la soirée, ou posé puis tué avant la nuit)
    s.runCommandSilent('execute in minecraft:overworld positioned ' + CHM.hall.join(' ') + ' run bestiaire unique patient_zero force')
    chmPatient(ctx, true)
    ctx.banniere('danger', 'La nuit du CHM', 'La brèche', 'Le mur des urgences a cédé. Les Coupeurs de Vinicius entrent piller, le Patient zéro s\'est levé dans le grand hall.', qui)
  }
  if (n == 3) {
    chmOter(ctx, ['chm_hajar', 'chm_pax', 'chm_paf', 'chm_kayssi'])
    chmPnj(ctx, CHM.salle.hajar, 'Hajar', 'pnj/hajar', ['chm_hajar'], null, 0, null)
    var y = chmRetourY(level, [CHM.debarquement[0], CHM.debarquement[1], 66])
    d.cassettes = chmCassettes(s)
    chmPnj(ctx, [CHM.debarquement[0] + 0.5, y, CHM.debarquement[1] + 0.5], 'Pax', 'habitants/garde_20_chef_poste_bunker', ['chm_pax'], 'ak47', chmPaxVie(d), 'joueurs')
    for (var j = 0; j < chmPaxEscorte(d); j++) chmPnj(ctx, [CHM.debarquement[0] + 2.5 + j, y, CHM.debarquement[1] + 2.5], 'PAF', 'habitants/garde_01_sergent', ['chm_paf'], 'ak47', 40, 'joueurs')
    var kayssi = false
    s.players.forEach(p => { if (p.tags.contains('kayssi_alliee')) kayssi = true })
    if (kayssi) chmPnj(ctx, [CHM.debarquement[0] - 6.5, y, CHM.debarquement[1] - 6.5], 'Kayssi', 'pnj/brigadiere_kayssi', ['chm_kayssi'], 'ak47', 0, null)
    d.pax = { i: 0, s: 0 }
    ctx.banniere('evenement', 'La nuit du CHM', 'La salle de Hajar', 'Hajar est dans la grande salle d\'opération, au 2e étage. Le camp qui la tient à l\'aube l\'emporte. Pax débarque avec la PAF' + (kayssi ? ', et Kayssi vient l\'arrêter.' : '.') + (d.cassettes ? ' ' + chmPaxRenfort(d) : '') + ' La pirogue de la Mer accoste ' + (CHM.phases[3] - CHM.pirogueMin) + ' min avant l\'aube.', qui)
  }
  if (n == 4) {
    if (!d.gagnant) {
      d.gagnant = d.tient != 'mer' ? d.tient : null
      if (!d.gagnant) { var mx = 0; Object.keys(d.tenue).forEach(c => { if (c != 'mer' && d.tenue[c] > mx) { mx = d.tenue[c]; d.gagnant = c } }) }
      if (!d.gagnant) d.gagnant = 'graine'   // personne ne l'a prise : elle reste libre
    }
    // l'aube : la bataille s'arrête (infectés, Coupeurs, Pax et son escorte quittent la scène), le jour se lève, puis la clôture
    d.aube = ctx.secondes
    CHM_VIF.aube = true
    chmOter(ctx, ['chm_mob', 'chm_patient', 'chm_vinicius', 'chm_coupeur', 'chm_pax', 'chm_paf', 'chm_kayssi'])
    ;['phase', 'hajar', 'pax'].forEach(b => chmBarreOter(s, b))
  }
  var duree = chmSp(() => typeof chmsPhase === 'function' ? chmsPhase(ctx, n) : 0, 'phase ' + n) || 0
  if (n == 4) { d.aubeFin = ctx.secondes + duree; if (!duree) ctx.terminer() }   // sans le film de l'aube : clôture tout de suite
  atheriaLiveEcrire(s, ctx.etat)
  // chaque phase est écrite sur le disque tout de suite : coupé net entre deux sauvegardes du monde (5 min), le serveur
  // rejouait la phase à son retour, avec ses personnages en double
  if (n > 1) atheriaLiveSurDisque(s)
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
  chmEntitesPerime()
  chmSp(() => typeof chmsPirogue === 'function' && chmsPirogue(ctx, best), 'pirogue')
}

// ---------- chaque seconde ----------
function chmSeconde(ctx, sec) {
  var d = ctx.d, s = ctx.server, level = s.overworld(), joueurs = chmJoueurs(ctx)
  CHM_VIF.actif = true; CHM_VIF.marque = ctx.marque; CHM_VIF.aube = d.aube != null
  chmFormat(d)        // après un /reload ou un redémarrage, le format de CETTE nuit
  chmSporeMenage(true)   // rappelé chaque seconde : suspendu de nouveau après un redémarrage
  d.vu = Date.now()   // lu au redémarrage : la nuit reprend où elle en était, le temps d'arrêt ne compte pas
  // le cadre appelle toutes les 20 ticks mais « sec » est l'heure réelle : sous la charge un appel vaut plus d'une seconde
  // (prise et tenue de Hajar comptées en vraies secondes, 3 au plus par appel pour qu'un gel du serveur ne donne rien)
  var pas = Math.max(0, Math.min(3, sec - (d.secVu == null ? sec - 1 : d.secVu))); d.secVu = sec
  // l'aube : le jour se lève pendant la cérémonie, puis la clôture (épilogue, titres, récompenses)
  if (d.aube != null) {
    // l'aube reste dans le même jour : passée 24 000, le compteur de jours basculait puis revenait à la remise de l'heure
    level.setDayTime(Math.floor(d.jour0 / 24000) * 24000 + 23500 + Math.min(490, (sec - d.aube) * 20))
    chmSp(() => typeof chmsSeconde === 'function' && chmsSeconde(ctx, sec, joueurs), 'seconde')
    if (sec >= (d.aubeFin || 0)) ctx.terminer()
    return
  }
  if (d.aubeVoulue) { chmPhase(ctx, 4); return }
  // une phase par seconde, dans l'ordre (un /chm phase 3 joue aussi la brèche juste avant)
  for (var n = 1; n <= CHM.phases.length; n++) if (sec >= CHM.phases[n - 1] * 60 && d.phase < n) {
    // prolongation : une prise de Hajar en cours à l'aube se joue jusqu'au bout
    if (n == 4 && d.prise && sec < CHM.phases[3] * 60 + CHM.prolongeSec) {
      if (!d.prolonge) { d.prolonge = true; ctx.banniere('danger', 'La nuit du CHM', 'Prolongation', CHM.camps[d.prise.camp].le.charAt(0).toUpperCase() + CHM.camps[d.prise.camp].le.substring(1) + ' est en train de prendre Hajar : la prise se joue jusqu\'au bout.') }
      break
    }
    chmPhase(ctx, n)
    if (n == 4) return
    break
  }
  // la nuit avance de la tombée (13 300) à l'aube (23 500), chaque seconde (22/12 : par pas de 10 s, la couleur de la lune
  // de sang montait par à-coups)
  var fin = CHM.phases[3] * 60, t = Math.min(1, sec / fin)
  // de 13300, lever de la lune, à 23500 : l'heure ne repasse jamais avant ce lever, sinon le mod couche la lune
  level.setDayTime(Math.floor(d.jour0 / 24000) * 24000 + 13300 + Math.floor(t * 10200))
  if (sec % 5 == 1) {
    // « weather clear 72000 » ne tient que 60 min ; à son terme le jeu lance aussitôt pluie et orage (vu au banc 25/12),
    // qui cachent la lune. Renouvelé ici, il couvre la nuit entière (75 ou 110 min)
    s.runCommandSilent('weather clear 72000')
    // reposée seulement si elle n'est pas levée (22/12) : chaque pose relance la montée de la couleur du ciel. Toutes les
    // 5 s : lancée sous la pluie, la nuit voit sa lune refusée tant que la pluie n'a pas fini de cesser (4 s)
    if (!(typeof lunesDeSangLevee === 'function' && lunesDeSangLevee(level))) s.runCommandSilent('ec setLunarEvent ' + CHM.lune)
  }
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
  // (la première vague part après le film d'ouverture : le temps de voir son camp)
  if (d.phase <= 2 && sec > CHM.vagueSec && sec % CHM.vagueSec == 3 && joueurs.length) chmVague(ctx, joueurs)
  if (d.phase == 3 && sec % (CHM.vagueSec * 2) == 3 && joueurs.length) chmVague(ctx, joueurs)
  if (d.phase >= 2 && sec >= (d.patientSec || 0)) { d.patientSec = sec + 5; if (!chmPremier(ctx, 'chm_patient')) chmPatient(ctx, false) }
  if (d.phase >= 3) chmHajarTick(ctx, joueurs, pas)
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
      // l'escorte reste autour de lui, chacun à sa place sur un cercle de 2,5 blocs : ces PNJ ne se poussent pas, et en
      // marchant tous vers Pax ils finissaient au même point (banc du 25/12 : 6 hommes en un seul). Un homme resté
      // coincé à plus de 24 blocs (vu au même banc, au pied du front de mer) est ramené près de lui
      var paf = chmEntites(ctx, 'chm_paf')
      paf.forEach((m, i) => {
        try {
          var a = i * 6.2832 / paf.length, x = pax.x + Math.cos(a) * 2.5, z = pax.z + Math.sin(a) * 2.5
          if (m.getTarget()) return
          if (m.distanceToSqr(pax) > 576) m.teleportTo(pax.x, pax.y, pax.z)
          else if (m.distanceToSqr(x, pax.y, z) > 4) m.getNavigation().moveTo(x, pax.y, z, 1.1)
        } catch (e) { }
      })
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
  chmSp(() => typeof chmsSeconde === 'function' && chmsSeconde(ctx, sec, joueurs), 'seconde')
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
  // avec le spectacle, tout est dans la barre de la nuit du HUD (phase, Hajar, Pax) : plus de barres de boss empilées
  if (typeof chmsSeconde === 'function') return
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
  var y = chmRetourY(level, r)
  p.setGameMode('survival')   // par l'API : la commande écrivait « Votre mode de jeu a été mis à jour » dans le tchat
  p.removeTag('chm_spectateur')
  // 5 s à l'abri au retour : le temps de voir ce qui entoure le camp avant d'être touché
  if (typeof atheriaCineProteger === 'function') atheriaCineProteger(p, 5)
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
  d.pts = {}
  d.format = CHM.formats[String(s.persistentData.getString('atheria_chm_format'))] ? String(s.persistentData.getString('atheria_chm_format')) : CHM.format
  chmFormat(d)
  d.jour0 = level.getDayTime()
  CHM_VIF.actif = true; CHM_VIF.marque = ctx.marque; CHM_VIF.aube = false
  chmEquipes(ctx)
  chmCharges(s, 'add')
  if (typeof siegeCartePhoto === 'function') siegeCartePhoto(s, CHM.carte, CHM.carteCle, CHM.carteHaut)
  // ciel dégagé d'abord (sous la pluie le mod refuse la lune), puis l'heure de son lever (13300, dimension_settings),
  // puis la lune. Banc 25/12 : par ciel encore clair, la commande du mod avance l'heure à 13300 ; la nuit partait de 13000
  // et la ramenait aussitôt avant ce lever : lune levée puis couchée au lancement, avec les deux annonces du mod
  s.runCommandSilent('weather clear 72000')
  level.setDayTime(Math.floor(d.jour0 / 24000) * 24000 + 13300)
  s.runCommandSilent('ec setLunarEvent ' + CHM.lune)
  // les morts gardent leur sac le temps de la nuit (la règle d'avant est remise à la fin)
  d.sac = level.getGameRules().getBoolean(Java.loadClass('net.minecraft.world.level.GameRules').RULE_KEEPINVENTORY)
  s.runCommandSilent('gamerule keepInventory true')
  chmSp(() => typeof chmsDebut === 'function' && chmsDebut(ctx), 'début')
}
function chmFin(ctx) {
  var d = ctx.d, s = ctx.server
  // le spectacle d'abord : trophée du camp gagnant, écran de fin, retour des joueurs venus par la carte (il lit encore les camps d'un soir)
  chmSp(() => typeof chmsFin === 'function' && chmsFin(ctx), 'fin')
  try { chmBrecheFermer(s, d) } catch (e) { console.error('[Atheria CHM] mur : ' + e) }
  try { chmRendreEquipes(ctx) } catch (e) { console.error('[Atheria CHM] équipes : ' + e) }
  chmCharges(s, 'remove')
  chmSporeMenage(false)
  if (d.sac === false) s.runCommandSilent('gamerule keepInventory false')
  ;['phase', 'hajar', 'pax'].forEach(b => s.runCommandSilent('bossbar remove atheria:chm_' + b))
  CHM_BARRES = {}
  s.players.forEach(p => { if (p.isSpectator() && p.tags.contains('chm_spectateur')) chmAuCamp(ctx, p) })
  s.overworld().getEntities().forEach(m => { try { if (m.tags.contains(ctx.marque)) m.discard() } catch (e) { } })
  if (typeof siegeCarteRemettre === 'function') siegeCarteRemettre(s, CHM.carteCle, CHM.carteHaut)
  // l'heure d'abord, la lune ensuite (22/12) : éteinte à l'heure de la nuit du CHM, la lune de sang restait inscrite pour
  // ce jour-là et se relevait une fois l'heure d'avant remise. Retirée sans la commande du mod (banc 25/12) : le ciel de
  // l'aube étant clair, « ec setLunarEvent » remettait l'heure à 13300 et la nuit retombait juste après l'aube
  if (d.jour0 != null) s.overworld().setDayTime(d.jour0)
  try {
    var lunes = Java.loadClass('dev.corgitaco.enhancedcelestials2core.EnhancedCelestials').lunarForecastWorldData(s.overworld()).orElse(null)
    if (lunes) lunes.removeLunarEvent(0)
  } catch (e) { console.error('[Atheria CHM] lune de sang : ' + e) }
  CHM_VIF.actif = false; CHM_VIF.aube = false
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
  fin: ctx => chmFin(ctx),
  // le journal de la soirée nomme le camp gagnant (atheria_live.js, def.resume)
  resume: (ctx, groupes) => typeof chmsResume === 'function' ? chmsResume(ctx, groupes) : null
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
    // l'aube : la bataille est finie, plus personne n'est blessé sur le terrain pendant la cérémonie
    if (CHM_VIF.aube) { if (v && v.isPlayer() && chmDans(v.x, v.z, CHM.zone)) event.setCanceled(true); return }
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
        if (a && a.isPlayer() && chmCampDe(a) != chmCampDe(m)) { ctx.score(a, 3); chmPoints(e.data, chmCampDe(a), 3) }
        chmSp(() => typeof chmsMort === 'function' && chmsMort(ctx, m, a), 'mort')
      }
    } else if (a && a.isPlayer() && (m.tags.contains(ctx.marque) || (chmCampDe(a) && m.isMonster() && chmDans(m.x, m.z, CHM.zone)))) {
      // (« chaque infecté compte » : ceux de la zone rouge et des hordes aussi, pas seulement ceux des vagues de la nuit)
      var pts = m.tags.contains('chm_pax') ? 20 : m.tags.contains('chm_vinicius') ? 10 : m.tags.contains('chm_patient') ? 15 : 1
      ctx.score(a, pts); chmPoints(e.data, chmCampDe(a), pts)
      if (m.tags.contains('chm_pax')) {
        a.addTag('titre_aura_infinie')
        ctx.banniere('evenement', 'La nuit du CHM', 'Pax est tombé', a.username + ' l\'a abattu.')
      } else if (m.tags.contains('chm_vinicius')) {
        a.addTag('titre_rodri')
        server.runCommandSilent('execute in minecraft:overworld run summon item ' + m.x + ' ' + (m.y + 0.5) + ' ' + m.z + ' {Item:{id:"atheria:lettre_vinicius",count:1}}')
        ctx.banniere('info', 'La nuit du CHM', 'Vinicius est tombé', a.username + ' l\'a abattu. Il laisse une lettre.')
      }
      chmSp(() => typeof chmsMort === 'function' && chmsMort(ctx, m, a), 'mort')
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
    p.setGameMode('spectator')
    p.addTag('chm_spectateur')
    chmTp(server, p, r[0] + 0.5, chmRetourY(server.overworld(), r) + 6, r[1] + 0.5, 30)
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
  if (e && e.nom == 'chm' && e.phase == 'encours') {
    CHM_VIF.actif = true; CHM_VIF.marque = 'atheria_live_' + e.id; CHM_VIF.aube = e.data.aube != null
    chmFormat(e.data)
    // la nuit reprend où la dernière sauvegarde l'a laissée : le temps d'arrêt du serveur ne lui est pas compté
    // (sinon une coupure de 10 min faisait sauter une phase entière au retour)
    if (e.data.vu && Date.now() - e.data.vu > 5000) {
      e.t0 += Date.now() - e.data.vu; e.data.vu = Date.now()
      atheriaLiveEcrire(event.server, e)
      console.info('[Atheria CHM] redémarrage pendant la nuit : reprise à la minute ' + Math.floor((Date.now() - e.t0) / 60000) + ', phase ' + e.data.phase)
    }
  }
})

ServerEvents.commandRegistry(event => {
  var C = event.commands, A = event.arguments
  var dire = (ctx, t) => { ctx.source.sendSystemMessage(Text.of(t)); return 1 }
  var enCours = ctx => { var e = atheriaLiveEtat(ctx.source.server); return e && e.nom == 'chm' && e.phase == 'encours' ? e : null }
  var vainqueur = C.literal('vainqueur')
  Object.keys(CHM.camps).forEach(c => vainqueur.then(C.literal(c).executes(ctx => {
    var e = enCours(ctx)
    if (!e) return dire(ctx, 'La nuit du CHM n\'est pas en cours (/live chm start 0).')
    e.data.gagnant = c; e.data.aubeVoulue = true
    atheriaLiveEcrire(ctx.source.server, e)
    return dire(ctx, 'L\'aube se lève à la prochaine seconde : ' + CHM.camps[c].nom + '.')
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
    .then(C.literal('format').then(C.literal('court').executes(ctx => chmFormatVoulu(ctx, 'court', dire))).then(C.literal('long').executes(ctx => chmFormatVoulu(ctx, 'long', dire))))
    .then(vainqueur))
})
// /chm format : retenu pour la prochaine nuit (une nuit en cours garde le sien)
function chmFormatVoulu(ctx, f, dire) {
  ctx.source.server.persistentData.putString('atheria_chm_format', f)
  var ph = CHM.formats[f].phases
  return dire(ctx, 'Prochaine nuit du CHM en format ' + f + ' : brèche à ' + ph[1] + ' min, Hajar à ' + ph[2] + ' min, pirogue à ' + CHM.formats[f].pirogue + ' min, aube à ' + ph[3] + ' min.')
}
