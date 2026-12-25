// Atheria - trouvailles : les objets de quête qui ne sont dans aucun coffre de la carte gelée (relevé du fil de la carte,
// 2/12 : 523 régions lues). 28 coffres de quête sont posés à la main (lootr_inventory, un exemplaire par joueur), mais
// il manque les archives 9, 13, 15 à 19, 29, 37 à 40 et les Puffs 8 et 10. Sans elles : la branche « Contourner par la forêt »
// (chapitre 2) ne peut pas finir, le palier « 30 archives » est hors d'atteinte et la cache finale ne s'ouvre jamais.
// La carte est gelée : rien n'est posé dessus. Ici, l'objet se trouve en jouant, au lieu prévu par le scénario :
//  - « fouille » : ouvrir n'importe quel conteneur (coffre, tonneau, caisse, sac, meuble de rangement) dans la zone ;
//  - « approche » : arriver à quelques blocs d'un point précis (porte, guichet) ;
//  - « chasse » : tuer des infectés dans la zone (1 chance sur 4 à chaque fois, garanti au bout de N).
// Un exemplaire par joueur, une seule fois (noté dans les données du joueur, tient les redémarrages). Inventaire plein :
// l'objet tombe aux pieds du joueur. Objet perdu ensuite : /objets_perdus le rend (atheria_quetes_secours.js).
// Le conteneur s'ouvre normalement : la trouvaille s'ajoute, elle ne remplace rien.
// En entrant dans la zone, le joueur reçoit une fois un indice discret.
// Ajoutées le 8/12 : la Puff 10 (cache finale, 30 archives trouvées) et l'archive 40 (rame de Hajar, après le final).
// L'équipe peut toujours la donner en live : /atheria_trouvailles donner <joueur> a40.
// Opérateurs : /atheria_trouvailles etat <joueur> | rendre <joueur> <id> (l'objet peut être retrouvé) | donner <joueur> <id>.

var TROUVAILLES = {
  cle: 'atheria_trouvailles',
  cleIndices: 'atheria_trouvailles_indices',
  cleChasse: 'atheria_trouvailles_chasse',
  conteneurs: /chest|barrel|lootr|sack|container|storage|crate|cabinet|drawer|locker|safe|shulker|book_pile|basket/,
  J: null,
  // zone = [x1, y1, z1, x2, y2, z2], bornes incluses. approche = [x, y, z, rayon]. chasse = nombre d'infectés qui garantit l'objet.
  // sauf = [x1, z1, x2, z2] exclu de la zone. tag = étape exigée.
  liste: [
    // chapitre 2, branche « Contourner par la forêt » : le carnet du chasseur, dans les bois autour du péage (pas sur le péage)
    { id: 'a09', objet: 'atheria:archive_09', zone: [1296, -64, -368, 1936, 320, 272], sauf: [1560, -96, 1671, -1], chasse: 8,
      indice: 'Un chasseur est passé par ces bois. Les infectés du coin ont peut-être gardé un truc à lui.' },
    // bunker du relais (chapitre 3), avec le journal de l'opérateur
    { id: 'a13', objet: 'atheria:archive_13', zone: [-3744, -64, 1024, -3681, 320, 1087] },
    // campus Somaco (chapitre 5) : laboratoire, barre de verre, entrepôt est, étages de la tour, porte blindée du laboratoire
    { id: 'a15', objet: 'atheria:archive_15', zone: [4186, 60, -633, 4213, 90, -608] },
    { id: 'a16', objet: 'atheria:archive_16', zone: [4163, 68, -665, 4188, 104, -660] },
    { id: 'a17', objet: 'atheria:archive_17', zone: [4245, 66, -684, 4268, 80, -670] },
    { id: 'a18', objet: 'atheria:archive_18', zone: [4162, 76, -691, 4189, 100, -673] },
    { id: 'a19', objet: 'atheria:archive_19', zone: [4184, 62, -640, 4215, 90, -600], approche: [4200, 69, -608, 4],
      indice: 'Y a un truc resté contre la porte blindée du labo.' },
    // tour du relais sur la crête (chapitre 3)
    { id: 'a29', objet: 'atheria:archive_29', zone: [-2064, 170, 1296, -2017, 320, 1343] },
    // Longoni : le guichet de la CAF
    { id: 'a37', objet: 'atheria:archive_37', zone: [2547, 60, -2949, 2563, 80, -2931] },
    // station radio de la route du Bénara
    { id: 'a38', objet: 'atheria:archive_38', zone: [-1072, 100, 1184, -1025, 140, 1231] },
    // Longoni, après la diffusion de la vraie voix (chapitre 5)
    { id: 'a39', objet: 'atheria:archive_39', zone: [2448, -64, -3088, 2623, 320, -2961], tag: 'titre_verite_sortie',
      indice: 'Longoni a un peu changé. Quelqu\'un a glissé un truc dans une caisse du camp.' },
    // la Puff du phare
    { id: 'p08', objet: 'atheria:puff_8', zone: [2904, 40, -2940, 2935, 130, -2909] },
    // la dernière cachette des Puffs (« cache finale » du scénario) : la cabane de la station de ski fantôme, ouverte
    // seulement à qui a trouvé 30 archives (tag archives_30 posé par la quête « 30 archives »)
    { id: 'p10', objet: 'atheria:puff_10', zone: [-292, 185, 1482, -259, 230, 1515], approche: [-276, 201, 1498, 5], tag: 'archives_30',
      indice: 'La cache dont parlaient les archives. Ça doit être dans la cabane.' },
    // « Le dernier dessin » de Hajar : laissé dans sa rame aux dessins une fois la saison finie (titre Survivant d'Atheria)
    { id: 'a40', objet: 'atheria:archive_40', zone: [2097, 40, -2771, 2121, 70, -2747], approche: [2109, 55, -2759, 5], tag: 'titre_survivant_s1',
      indice: 'Hajar est repassée par ici. Y a un dessin de plus contre la vitre de la rame.' }
  ],
  parId: {}
}
TROUVAILLES.liste.forEach(t => { TROUVAILLES.parId[t.id] = t })

function atheriaTrouvaillesLire(p, cle) {
  var s = String(p.persistentData.getString(cle) || '')
  return s ? s.split(',') : []
}

function atheriaTrouvaillesNoter(p, cle, id) {
  var l = atheriaTrouvaillesLire(p, cle)
  if (l.indexOf(id) >= 0) return false
  l.push(id)
  p.persistentData.putString(cle, l.join(','))
  return true
}

function atheriaTrouvailleDansZone(t, x, y, z) {
  var a = t.zone
  if (x < a[0] || x > a[3] || y < a[1] || y > a[4] || z < a[2] || z > a[5]) return false
  if (t.sauf && x >= t.sauf[0] && x <= t.sauf[2] && z >= t.sauf[1] && z <= t.sauf[3]) return false
  return true
}

function atheriaTrouvailleNom(t) {
  try { if (typeof SECOURS != 'undefined' && SECOURS.noms[t.objet]) return SECOURS.noms[t.objet] } catch (e) {}
  return t.objet.replace('atheria:', '').replace('_', ' ')
}

// donne la trouvaille une seule fois ; renvoie true si elle vient d'être donnée
function atheriaTrouvailleDonner(p, t, comment) {
  if (!atheriaTrouvaillesNoter(p, TROUVAILLES.cle, t.id)) return false
  p.give(Item.of(t.objet))
  var texte = 'Tu trouves : ' + atheriaTrouvailleNom(t) + '.'
  try { atheriaHudAction(p, t.objet, texte, 'ambre') } catch (e) { p.tell(Text.of(texte).gold()) }
  try { p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound minecraft:item.book.page_turn player @s ~ ~ ~ 0.9 0.9') } catch (e) {}
  console.info('[TROUVAILLES] ' + p.username + ' trouve ' + t.objet + ' (' + t.id + ', ' + comment + ') en ' + Math.floor(p.x) + ' ' + Math.floor(p.y) + ' ' + Math.floor(p.z))
  return true
}

function atheriaTrouvailleOuverte(p, t, deja) {
  if (deja.indexOf(t.id) >= 0) return false
  if (t.tag && !p.tags.contains(t.tag)) return false
  return true
}

function atheriaTrouvaillesMonde(p) {
  return String(p.level.dimension) == 'minecraft:overworld' && !p.isSpectator()
}

// vrai si le bloc est un rangement : son entité de bloc est un inventaire ou ouvre une fenêtre (meubles Handcrafted et
// Macaw's, sacs, coffres Lootr, armoires Spore...). Le nom du bloc ne suffit pas : un « comptoir » ou une « commode » en est un.
function atheriaTrouvailleRangement(b) {
  var be = b.entity
  if (!be) return false
  try {
    if (!TROUVAILLES.J) TROUVAILLES.J = { C: Java.loadClass('net.minecraft.world.Container'), M: Java.loadClass('net.minecraft.world.MenuProvider') }
    if (be instanceof TROUVAILLES.J.C || be instanceof TROUVAILLES.J.M) return true
  } catch (e) {}
  return TROUVAILLES.conteneurs.test(String(b.id))
}

// fouille : un rangement ouvert dans la zone
BlockEvents.rightClicked(event => {
  var p = event.player
  if (!p || !p.isPlayer() || String(event.hand) != 'MAIN_HAND') return
  try {
    var b = event.block, x = b.x, y = b.y, z = b.z, deja = null, rangement = null
    for (var i = 0; i < TROUVAILLES.liste.length; i++) {
      var t = TROUVAILLES.liste[i]
      if (t.chasse || t.approche || !atheriaTrouvailleDansZone(t, x, y, z)) continue
      if (deja == null) {
        if (!atheriaTrouvaillesMonde(p)) return
        deja = atheriaTrouvaillesLire(p, TROUVAILLES.cle)
      }
      if (!atheriaTrouvailleOuverte(p, t, deja)) continue
      if (rangement == null) rangement = atheriaTrouvailleRangement(b)
      if (!rangement) return
      atheriaTrouvailleDonner(p, t, 'fouille ' + b.id)
    }
  } catch (e) { console.error('[TROUVAILLES] fouille ' + e) }
})

// chasse : les infectés tués dans la zone
EntityEvents.death(event => {
  var p = event.source.actual
  if (!p || !p.isPlayer()) return
  try {
    if (!ATHERIA_INFECTES.test(String(event.entity.type)) || !atheriaTrouvaillesMonde(p)) return
    var deja = atheriaTrouvaillesLire(p, TROUVAILLES.cle), m = event.entity
    for (var i = 0; i < TROUVAILLES.liste.length; i++) {
      var t = TROUVAILLES.liste[i]
      if (!t.chasse || !atheriaTrouvailleOuverte(p, t, deja) || !atheriaTrouvailleDansZone(t, Math.floor(m.x), Math.floor(m.y), Math.floor(m.z))) continue
      var d = p.persistentData.getCompound(TROUVAILLES.cleChasse), n = d.getInt(t.id) + 1
      d.putInt(t.id, n)
      p.persistentData.put(TROUVAILLES.cleChasse, d)
      if (n >= t.chasse || Math.random() < 0.25) atheriaTrouvailleDonner(p, t, 'chasse ' + n)
    }
  } catch (e) { console.error('[TROUVAILLES] chasse ' + e) }
})

// approche et indices : toutes les 2 secondes, seulement pour les joueurs à qui il reste quelque chose à trouver
function atheriaTrouvaillesTour(p) {
  if (!atheriaTrouvaillesMonde(p)) return
  var deja = atheriaTrouvaillesLire(p, TROUVAILLES.cle)
  if (deja.length >= TROUVAILLES.liste.length) return
  var x = Math.floor(p.x), y = Math.floor(p.y), z = Math.floor(p.z), indices = null
  for (var i = 0; i < TROUVAILLES.liste.length; i++) {
    var t = TROUVAILLES.liste[i]
    if (!atheriaTrouvailleOuverte(p, t, deja) || !atheriaTrouvailleDansZone(t, x, y, z)) continue
    if (t.approche) {
      var dx = p.x - (t.approche[0] + 0.5), dy = p.y - t.approche[1], dz = p.z - (t.approche[2] + 0.5)
      if (dx * dx + dz * dz <= t.approche[3] * t.approche[3] && Math.abs(dy) <= 3 && atheriaTrouvailleDonner(p, t, 'approche')) continue
    }
    if (!indices) indices = atheriaTrouvaillesLire(p, TROUVAILLES.cleIndices)
    if (indices.indexOf(t.id) >= 0) continue
    atheriaTrouvaillesNoter(p, TROUVAILLES.cleIndices, t.id)
    var texte = t.indice || 'Y a encore un truc caché ici. Fouille les caisses et les tonneaux.'
    try { atheriaHudAction(p, 'minecraft:spyglass', texte, '') } catch (e) { p.tell(Text.of(texte).gray()) }
    return   // un seul indice à la fois, le suivant au tour d'après
  }
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 40 != 13 || server.players.isEmpty()) return
  server.players.forEach(p => {
    try { atheriaTrouvaillesTour(p) } catch (e) { console.error('[TROUVAILLES] tour ' + e) }
  })
})

ServerEvents.commandRegistry(event => {
  var { commands: Commands } = event
  var Arg = event.arguments
  var joueurEtId = (nom, action) => Commands.literal(nom).then(Commands.argument('joueur', Arg.PLAYER.create(event))
    .then(Commands.argument('id', Arg.STRING.create(event)).executes(ctx => {
      var p = Arg.PLAYER.getResult(ctx, 'joueur'), t = TROUVAILLES.parId[String(Arg.STRING.getResult(ctx, 'id'))]
      if (!t) { ctx.source.sendSystemMessage(Text.of('Trouvaille inconnue. Connues : ' + TROUVAILLES.liste.map(x => x.id).join(' '))); return 0 }
      ctx.source.sendSystemMessage(Text.of(action(p, t)))
      return 1
    })))
  event.register(Commands.literal('atheria_trouvailles').requires(src => src.hasPermission(2))
    .then(Commands.literal('etat').then(Commands.argument('joueur', Arg.PLAYER.create(event)).executes(ctx => {
      var p = Arg.PLAYER.getResult(ctx, 'joueur'), deja = atheriaTrouvaillesLire(p, TROUVAILLES.cle)
      var reste = TROUVAILLES.liste.filter(t => deja.indexOf(t.id) < 0).map(t => t.id)
      var ligne = p.username + ' : trouvées ' + (deja.join(' ') || 'aucune') + ' | restent ' + (reste.join(' ') || 'aucune')
      ctx.source.sendSystemMessage(Text.of(ligne))
      console.info('[TROUVAILLES] ' + ligne)
      return 1
    })))
    .then(joueurEtId('rendre', (p, t) => {
      var garde = id => id != t.id
      p.persistentData.putString(TROUVAILLES.cle, atheriaTrouvaillesLire(p, TROUVAILLES.cle).filter(garde).join(','))
      p.persistentData.putString(TROUVAILLES.cleIndices, atheriaTrouvaillesLire(p, TROUVAILLES.cleIndices).filter(garde).join(','))
      var d = p.persistentData.getCompound(TROUVAILLES.cleChasse)
      d.remove(t.id)
      p.persistentData.put(TROUVAILLES.cleChasse, d)
      return t.id + ' peut être retrouvée par ' + p.username + '.'
    }))
    .then(joueurEtId('donner', (p, t) => atheriaTrouvailleDonner(p, t, 'opérateur') ? t.objet + ' donné à ' + p.username + '.' : p.username + ' l\'a déjà trouvée (utilise « rendre » d\'abord).')))
})
