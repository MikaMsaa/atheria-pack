// Atheria - gardien des PNJ de quête (Mika 1/12 : « anticiper toutes situations »).
// Les 32 PNJ de l'histoire sont posés sur la carte (tag dialogue.<id> ou enfant.<id>). Si l'un d'eux disparaît, est tué,
// poussé, emporté ou doublé, la quête est bloquée pour tout le serveur. Ce script les surveille, seulement autour des joueurs :
//  - PNJ écarté de plus de 2 blocs de sa place : il y est remis, tourné du bon côté ;
//  - PNJ absent alors que sa place est chargée (deux contrôles de suite, 10 s) : il est recréé, d'abord depuis sa copie
//    gardée par le serveur (prise la première fois qu'on le voit à sa place), sinon depuis son preset du pack ;
//  - PNJ en double : seul le plus proche de sa place reste ;
//  - Vinicius reste tuable : son retour un jour plus tard est géré par atheria_campagne.js, on ne le recrée pas avant ;
//  - Kayssi reste à Longoni pour toute la saison (les joueurs en retard y font encore le choix du chapitre 1) et une
//    deuxième Kayssi apparaît à l'acte IV sur le quai de la barge de Petite-Terre, sans commande à taper. Les deux ont le
//    même dialogue, qui s'adapte à l'avancée de chaque joueur.
// Rien n'est chargé de force : un PNJ loin de tout joueur n'est pas contrôlé.
// Opérateurs : /atheria_pnj etat (liste des PNJ vus, recréés, déplacés) | /atheria_pnj refaire <id> (recrée depuis le preset).

var PNJQ = {
  cle: 'atheria_pnj_quete',
  periode: 100,
  rayon: 48,          // un joueur à moins de 48 blocs de la place : le PNJ est contrôlé
  ecart: 2.0,
  // [tag, x, y, z, regard]
  places: [
    ['dialogue.chef_atelier', 2367.5, 68, -3087.5, 0],   // Mzé Chébani : ateliers publics de Longoni (PR #23 du fil carte ; sans son preset, le gardien note seulement qu'il ne peut pas le recréer)
    ['dialogue.cache_finale', -275.5, 201, 1498.5, -90],   // Cache finale : Cabane de la station de ski fantôme
    ['dialogue.iwania', -949.5, 68, -989.5, 180],   // Iwania : Coconi, cour des sacs
    ['dialogue.angellow', -807.5, 65, -931.5, 0],   // Angellow : Petit camp à l'est de Coconi
    ['dialogue.chef_moula', -978.5, 71, -866.5, 0],   // Chef Moula : Cuisine ouverte de Coconi
    ['dialogue.routouba', -904.5, 67, -1035.5, 180],   // Routouba : Devant le barrage de Coconi
    ['dialogue.kamel_morsure', -941.5, 124, 1248.5, 90],   // Kamel (mordu) : col après la station radio, sur la route, à six blocs du taxi jaune (à 3 blocs, le clic partait sur le taxi MTS derrière lui et le dialogue ne s'ouvrait pas)
    ['dialogue.k2', -1087.5, 71, -879.5, -90],   // K2 : Entrée ouest de Coconi, étals
    ['dialogue.zaida', -1025.5, 73, -829.5, 180],   // Zaida : Salle commune du Refuge de Coconi
    ['dialogue.terminal_du_labo_7', -1798.5, 77, -5096.5, -90],   // Terminal du labo 7 : Bunker du labo 7
    // essai du chapitre 3 (20/12) : le « chemin A » du Prix des soins (voler le Refuge) n'existait pas en jeu
    ['dialogue.reserve_du_refuge', -1016.5, 73, -827.5, 180],   // Réserve du Refuge : devant le coffre de la remise, salle commune de Coconi
    ['dialogue.skipoutchou', -2117.5, 112, -95.5, 0],   // Skipoutchou : Camp caché des Goblini
    ['dialogue.emetteur_du_benara', 232.5, 241, 1434.5, 180],   // Émetteur du Bénara : Station de l'émetteur, mont Bénara
    ['dialogue.kamel_feu', 1047.5, 103, -64.5, 90],   // Kamel (feu de camp) : Ruines C34, feu de camp
    ['dialogue.bacar_b', 1617.5, 70, -41.5, -90],   // Bacar B. : Guérite du péage de la RN1
    ['dialogue.vinicius', 1626.5, 69, -40.5, -90],   // Vinicius : Barrière du péage
    ['dialogue.kamel_pont', 1896.5, 63, 82.5, 90],   // Kamel (pont) : Sous le pont de la RN1 à Dembeni, rive est
    ['dialogue.kamel_cellule', 2363.6, 67, -3060.5, 90],   // Kamel (cellule) : cellule à barreaux du QG de Pax, côté est, tourné vers l'ouest (8/12 : déplacé de plus de 2 blocs pour être remis en place, et filmé de face dans la longueur de la cellule)
    ['dialogue.brigadiere_kayssi', 2359.5, 67, -3053.5, 180],   // Brigadière Kayssi : Bureau du QG de Pax, devant la cellule
    ['dialogue.docteure_saouda', 2359.5, 67, -3012.5, 180],   // Docteure Saouda : Accueil de l'infirmerie de Longoni
    ['dialogue.brigadier_rayek', 2479.5, 66, -2953.5, -90],   // Brigadier Rayek : Porte du district de Longoni, devant la guérite ouest
    ['enfant.mounia', 2093.5, 54, -2756.5, -90],   // Mounia : Station des veilleurs, sous la ville
    ['enfant.faiza', 2096.5, 54, -2765.5, 0],   // Faïza : Station des veilleurs, sous la ville
    ['enfant.yanis', 2104.5, 54, -2765.5, 0],   // Yanis : Station des veilleurs, sous la ville
    ['dialogue.hajar', 2109.5, 55, -2759.5, 0],   // Hajar : Rame aux dessins, station des veilleurs
    ['dialogue.le_foundi_flat', 2120.5, 54, -2753.5, 180],   // Le Foundi Flat : Station des veilleurs, sous la ville
    ['enfant.ibou', 2128.5, 54, -2765.5, 0],   // Ibou : Station des veilleurs, sous la ville
    ['enfant.sami', 2133.5, 54, -2752.5, 180],   // Sami : Station des veilleurs, sous la ville
    ['dialogue.kamel_galeries', 2157.5, 67, -2761.5, 0],   // Kamel (galeries) : Porche de la bouche des veilleurs
    ['dialogue.bakoutoubo', 2413.5, 67, -2762.5, 45],   // Bakoutoubo : Hameau du réveil
    ['enfant.nayla', 2126.5, 54, -2751.5, 180],   // Nayla : Station des veilleurs, sous la ville
    ['dialogue.eniy', 2525.5, 64, -3114.5, 0],   // Eniy : Étal du camp des conteneurs, Longoni
    ['dialogue.jeffrey', 2532.5, 64, 5181.5, 180],   // Ichame (ex-Jeffrey, id interne gardé) : Ponton des Pêcheurs du Sud
    // les marchands (27/12, atheria_marchands.js) ; Ichame, plus haut, est le 4e
    ['dialogue.ferrailleur', 1464.5, 104, -2345.5, 0],   // Madi Souf : zone industrielle de Kawéni, entre les sacs, devant l'immeuble gris
    ['dialogue.maraichere', -985.5, 71, -884.5, 90],   // Mama Zoulfata : allée de la grange, Coconi
    ['dialogue.brocanteur', 2913.5, 65, -1426.5, 90],   // Bwana Soufou : entre les étals du marché couvert de Mamoudzou, au nord du CHM (devant le CHM, l'air est toxique)
    ['dialogue.coffre_fort_de_salto', 4166.5, 83, -678.5, 90],   // Coffre-fort de Salto : Bureau de Salto, campus Somaco
  ],
  // deuxième place, occupée en plus de la première à partir d'un acte : tag -> [tag d'acte, x, y, z, regard]
  actes: { 'dialogue.brigadiere_kayssi': ['acte_4', 3258.5, 66, -705.5, 90] },
  tuables: { 'dialogue.vinicius': 'atheria_vinicius' },
  // skin imposé (le PNJ posé sur la carte gelée a gardé le skin par défaut) ; pour changer un skin plus tard, il suffit de
  // remplacer l'image du pack, sans toucher à la carte
  peaux: { 'dialogue.bakoutoubo': 'atheria:textures/entity/pnj/bakoutoubo.png' },
  caches: { 'dialogue.terminal_du_labo_7': 1, 'dialogue.reserve_du_refuge': 1, 'dialogue.coffre_fort_de_salto': 1, 'dialogue.emetteur_du_benara': 1 },
  absent: {},
  stats: { remis: 0, recrees: 0, doubles: 0 },
  J: null
}

function pnjqJ() {
  if (!PNJQ.J) PNJQ.J = {
    AABB: Java.loadClass('net.minecraft.world.phys.AABB'),
    BP: Java.loadClass('net.minecraft.core.BlockPos'),
    CT: Java.loadClass('net.minecraft.nbt.CompoundTag'),
    TP: Java.loadClass('net.minecraft.nbt.TagParser'),
    FU: Java.loadClass('org.apache.commons.io.FileUtils'),
    CP: Java.loadClass('net.minecraft.world.level.ChunkPos')
  }
  return PNJQ.J
}

function pnjqNote(texte) {
  console.info('[PNJ] ' + texte)
}

function pnjqDonnees(server) {
  var d = server.persistentData
  if (!d.contains(PNJQ.cle)) d.put(PNJQ.cle, new (pnjqJ().CT)())
  return d.getCompound(PNJQ.cle)
}

// copie d'un PNJ sans ce qui est propre à l'instant (identité, vie, position)
function pnjqCopier(ent) {
  var t = ent.saveWithoutId(new (pnjqJ().CT)())
  var retire = ['UUID', 'Health', 'DeathTime', 'HurtTime', 'HurtByTimestamp', 'Pos', 'Motion', 'Rotation', 'Fire', 'FallDistance', 'active_effects', 'Passengers', 'leash']
  for (var i = 0; i < retire.length; i++) t.remove(retire[i])
  return t
}

// preset du pack : bloc « data » du fichier, en NBT. null si le PNJ n'a pas de preset (cache finale).
function pnjqPreset(tag) {
  var J = pnjqJ(), nom = tag.substring(tag.indexOf('.') + 1)
  var chemins = tag.indexOf('enfant.') == 0
    ? [['config', 'easy_npc', 'preset', 'humanoid', 'enfant_' + nom + '.npc.snbt'], ['config', 'easy_npc', 'preset', 'humanoid_slim', 'enfant_' + nom + '.npc.snbt']]
    : [['kubejs', 'data', 'atheria', 'easy_npc', 'preset', 'humanoid', nom + '.npc.snbt'], ['config', 'easy_npc', 'preset', 'humanoid', nom + '.npc.snbt']]
  for (var i = 0; i < chemins.length; i++) {
    try {
      var f = J.FU['getFile(java.lang.String[])'](chemins[i])
      if (!f.isFile()) continue
      var t = J.TP.parseTag(String(J.FU.readFileToString(f, 'UTF-8')))
      if (t.contains('data')) return t.getCompound('data')
    } catch (e) { pnjqNote('preset illisible ' + chemins[i].join('/') + ' : ' + e) }
  }
  return null
}

function pnjqPoser(ent, h) {
  try { if (ent.isPassenger()) ent.stopRiding() } catch (e) {}
  // moveTo(x, y, z, regard, 0) est introuvable pour Rhino sur une entité lue dans le monde : méthode KubeJS, sinon simple déplacement
  try { ent.setPositionAndRotation(h[0], h[1], h[2], h[3], 0) } catch (e) { ent.teleportTo(h[0], h[1], h[2]) }
  pnjqTourner(ent, h[3])
  try { ent.clearFire() } catch (e) {}
}

// 8/12 : setYBodyRot est introuvable pour Rhino sur un PNJ Easy NPC, et son objectif LOOK_AT_RESET rend la tête au
// corps : sans les champs du corps, un PNJ gardait l'orientation de sa création, pas celle de sa place (banc + vidéo PC)
function pnjqTourner(ent, lacet) {
  try { ent.setPositionAndRotation(ent.x, ent.y, ent.z, lacet, ent.getXRot ? ent.getXRot() : 0) } catch (e) { try { ent.setYRot(lacet) } catch (e2) { } }
  try { ent.yRotO = lacet; ent.yBodyRot = lacet; ent.yBodyRotO = lacet; ent.yHeadRot = lacet; ent.yHeadRotO = lacet } catch (e) { }
}

function pnjqPeau(e, texture, lieu, tag) {
  try {
    var t = e.saveWithoutId(new (pnjqJ().CT)())
    var sk = t.getCompound('SkinData')
    if (String(sk.getString('Texture')) == texture && String(sk.getString('Type')) == 'RESOURCE_LOCATION') return
    var n = new (pnjqJ().CT)()
    n.putString('Type', 'RESOURCE_LOCATION')
    n.putString('Texture', texture)
    t.put('SkinData', n)
    e.load(t)
    pnjqPoser(e, lieu)
    pnjqNote('SKIN posé sur ' + tag + ' : ' + texture)
  } catch (x) { pnjqNote('skin non posé sur ' + tag + ' : ' + x) }
}

function pnjqCreer(server, level, tag, h, forcePreset) {
  var d = pnjqDonnees(server), nbt = null, source = 'copie'
  if (!forcePreset && d.contains(tag)) nbt = d.getCompound(tag).copy()
  if (!nbt) { nbt = pnjqPreset(tag); source = 'preset' }
  if (!nbt) { pnjqNote('IMPOSSIBLE de recréer ' + tag + ' : ni copie ni preset'); return false }
  var id = nbt.contains('id') ? String(nbt.getString('id')) : 'easy_npc:humanoid'
  var ent = level.createEntity(id)
  if (!ent) { pnjqNote('IMPOSSIBLE de créer ' + id + ' pour ' + tag); return false }
  nbt.remove('UUID'); nbt.remove('Pos')
  ent.load(nbt)
  pnjqPoser(ent, h)
  ent.setHealth(ent.getMaxHealth())
  if (!ent.tags.contains(tag)) ent.addTag(tag)
  if (!ent.tags.contains('atheria_pnj_carte')) ent.addTag('atheria_pnj_carte')
  ent.spawn()
  // les objets-PNJ (terminal, coffre, émetteur) sont invisibles mais cliquables : attribut d'affichage d'Easy NPC
  if (source == 'preset' && PNJQ.caches[tag]) {
    try {
      var m = ent.saveWithoutId(new (pnjqJ().CT)())
      m.merge(pnjqJ().TP.parseTag('{' + atheriaPnjAffichage('MOUSE_OVER').replace('{Type:"VISIBLE",Bool:1b}', '{Type:"VISIBLE",Bool:0b}') + '}'))
      ent.load(m); pnjqPoser(ent, h)
    } catch (e) { pnjqNote('affichage caché non posé sur ' + tag + ' : ' + e) }
  }
  PNJQ.stats.recrees++
  pnjqNote('RECREE ' + tag + ' en ' + h[0] + ' ' + h[1] + ' ' + h[2] + ' depuis ' + source)
  return true
}

function pnjqTour(server) {
  var level = server.overworld(), J = pnjqJ(), joueurs = []
  server.players.forEach(p => { if (String(p.level.dimension) == 'minecraft:overworld' && !p.isSpectator()) joueurs.push(p) })
  if (joueurs.length == 0) return
  var d = pnjqDonnees(server)
  PNJQ.places.forEach(pl => {
    var tag = pl[0], alt = PNJQ.actes[tag]
    var places = [[pl[1], pl[2], pl[3], pl[4]]]
    if (alt) places.push([alt[1], alt[2], alt[3], alt[4]])
    places.forEach((lieu, rang) => {
      var pres = null
      for (var i = 0; i < joueurs.length; i++) {
        var q = joueurs[i], dx = q.x - lieu[0], dz = q.z - lieu[2]
        if (dx * dx + dz * dz <= PNJQ.rayon * PNJQ.rayon) { pres = q; break }
      }
      if (!pres) return
      // la deuxième place n'est occupée qu'à partir de son acte (les tags d'acte sont posés sur tous les joueurs)
      var ici = rang == 0 || pres.tags.contains(alt[0])
      var cx = Math.floor(lieu[0]) >> 4, cz = Math.floor(lieu[2]) >> 4
      if (!level.hasChunk(cx, cz) || !level.areEntitiesLoaded(J.CP.asLong(cx, cz))) return
      var trouves = []
      level.getEntities(null, new J.AABB(lieu[0] - 40, level.getMinBuildHeight(), lieu[2] - 40, lieu[0] + 40, level.getMaxBuildHeight(), lieu[2] + 40)).forEach(e => {
        if (e.isAlive() && e.tags.contains(tag) && String(e.type).indexOf('easy_npc') >= 0) trouves.push(e)
      })
      var cle = tag + '#' + rang
      if (!ici) {
        // deuxième place avant son acte : personne ne doit y être
        trouves.forEach(e => { e.discard(); pnjqNote('RETIRE ' + tag + ' de sa deuxième place (acte pas encore ouvert)') })
        return
      }
      if (trouves.length == 0) {
        if (PNJQ.tuables[tag] && server.persistentData.contains(PNJQ.tuables[tag])) return   // mort prévue, retour géré ailleurs
        PNJQ.absent[cle] = (PNJQ.absent[cle] || 0) + 1
        if (PNJQ.absent[cle] >= 2) { pnjqCreer(server, level, tag, lieu, false); PNJQ.absent[cle] = 0 }
        return
      }
      PNJQ.absent[cle] = 0
      trouves.sort((a, b) => a.distanceToSqr(lieu[0], lieu[1], lieu[2]) - b.distanceToSqr(lieu[0], lieu[1], lieu[2]))
      for (var k = 1; k < trouves.length; k++) { trouves[k].discard(); PNJQ.stats.doubles++; pnjqNote('DOUBLE retiré ' + tag) }
      var e = trouves[0]
      var ex = e.x - lieu[0], ey = e.y - lieu[1], ez = e.z - lieu[2]
      // un PNJ vivant (atheria_pnj_vie.js) se déplace dans sa laisse : il n'est remis à sa place qu'au-delà
      var laisse = PNJQ.ecart
      try { if (rang == 0 && typeof PNJVIE != 'undefined' && PNJVIE.fiches[tag]) laisse = PNJVIE.fiches[tag].laisse } catch (x) {}
      // pendant l'embuscade du péage (atheria_peage_scene.js), Vinicius et Bacar bougent librement
      try { if (typeof PEAGE != 'undefined' && PEAGE.scene && (tag == PEAGE.vinicius || tag == PEAGE.bacar)) laisse = 60 } catch (x) {}
      if (ex * ex + ez * ez > laisse * laisse || Math.abs(ey) > (laisse > PNJQ.ecart ? 4 : 1.5) || e.isPassenger()) {
        pnjqNote('REMIS ' + tag + ' de ' + Math.round(e.x) + ' ' + Math.round(e.y) + ' ' + Math.round(e.z) + ' vers ' + lieu[0] + ' ' + lieu[1] + ' ' + lieu[2])
        pnjqPoser(e, lieu); PNJQ.stats.remis++
      } else if (!d.contains(tag)) {
        d.put(tag, pnjqCopier(e))
      }
      if (!PNJQ.tuables[tag] && !e.isInvulnerable()) e.setInvulnerable(true)
      if (PNJQ.peaux[tag]) pnjqPeau(e, PNJQ.peaux[tag], lieu, tag)
      // gilet de la PAF (Rayek, Kayssi) ou des Coupeurs (Vinicius), une fois par version de tenue (atheria_equipement_pnj.js)
      if (typeof atheriaEqpPnjQuete == 'function') atheriaEqpPnjQuete(e, tag)
    })
  })
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % PNJQ.periode != 53 || server.players.isEmpty()) return
  try { pnjqTour(server) } catch (e) { console.error('[PNJ] ' + e) }
})

ServerEvents.commandRegistry(event => {
  var { commands: Commands } = event, Arg = event.arguments
  event.register(Commands.literal('atheria_pnj').requires(src => src.hasPermission(2))
    .then(Commands.literal('etat').executes(ctx => {
      var d = pnjqDonnees(ctx.source.server), copies = 0
      PNJQ.places.forEach(pl => { if (d.contains(pl[0])) copies++ })
      var l = 'PNJ de quête : ' + PNJQ.places.length + ' places, ' + copies + ' copies gardées, ' + PNJQ.stats.remis + ' remis, ' + PNJQ.stats.recrees + ' recréés, ' + PNJQ.stats.doubles + ' doubles retirés depuis le démarrage'
      ctx.source.sendSystemMessage(Text.of(l)); pnjqNote(l)
      return 1
    }))
    .then(Commands.literal('refaire').then(Commands.argument('id', Arg.STRING.create(event)).executes(ctx => {
      // recrée le PNJ depuis le preset du pack (après une mise à jour du preset) : l'ancien est retiré s'il est chargé
      var server = ctx.source.server, level = server.overworld(), id = String(Arg.STRING.getResult(ctx, 'id'))
      var pl = PNJQ.places.filter(x => x[0] == 'dialogue.' + id || x[0] == 'enfant.' + id || x[0] == id)[0]
      if (!pl) { ctx.source.sendSystemMessage(Text.of('PNJ inconnu : ' + id)); return 0 }
      var h = [pl[1], pl[2], pl[3], pl[4]]   // la deuxième place (acte) se refait toute seule depuis la copie
      if (!level.hasChunk(Math.floor(h[0]) >> 4, Math.floor(h[2]) >> 4)) { ctx.source.sendSystemMessage(Text.of('Place non chargée : approche-toi de ' + h[0] + ' ' + h[1] + ' ' + h[2])); return 0 }
      if (!pnjqPreset(pl[0])) { ctx.source.sendSystemMessage(Text.of('Pas de preset pour ' + pl[0])); return 0 }
      level.getEntities(null, new (pnjqJ().AABB)(h[0] - 40, level.getMinBuildHeight(), h[2] - 40, h[0] + 40, level.getMaxBuildHeight(), h[2] + 40)).forEach(e => {
        if (e.tags.contains(pl[0]) && String(e.type).indexOf('easy_npc') >= 0) e.discard()
      })
      pnjqDonnees(server).remove(pl[0])
      var ok = pnjqCreer(server, level, pl[0], h, true)
      ctx.source.sendSystemMessage(Text.of(ok ? 'PNJ recréé depuis le preset : ' + pl[0] : 'Échec, voir le journal'))
      return ok ? 1 : 0
    }))))
})
