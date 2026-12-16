// Atheria — le taxi de Kamel au col (chapitre 2) et le montage des pièces sur les épaves réparables.
//
// Choix de Mika (12/12) : « La quête Mordu donne le moteur et la roue qui manquent : le joueur répare le taxi et
// roule jusqu'à Coconi. » Avant, Kamel disait « Prends le taxi » devant une épave sans moteur, avec une roue en moins.
//
// Ce que fait ce fichier :
//  1. Monter une pièce sans viser. La case du moteur de la berline est basse, sous le pare-chocs : la viser à la main
//     est pénible. Avec un moteur, une roue ou un siège du mod de véhicules en main, s'accroupir (ou faire un clic
//     droit sur le sol) à moins de 5 blocs d'un véhicule auquel la pièce manque la monte. Le mod garde le dernier mot
//     sur ce qui va où (un moteur trop gourmand pour la berline reste refusé). Viser la case à la main marche toujours.
//     Sans véhicule à réparer à portée, rien ne change : la pièce se pose au sol comme avant.
//  2. Le taxi du col. Une seule épave existe sur la carte : dès qu'une alliance l'a réparée et emmenée, la suivante ne
//     trouvait plus rien. Quand un joueur qui n'a pas encore réparé le taxi reste près du col et qu'aucune berline
//     jaune n'y est, une épave identique est reposée (même endroit, sans moteur, une roue en moins, réservoir vide).
//     Elle n'est jamais notée dans la liste du rallye : la purge du rallye ne la retire pas.
//  3. Les consignes : ce qui manque au taxi tant qu'il n'est pas réparé, puis « roule jusqu'à Coconi ».
//
// Dépend de atheria_rallye_mts.js (rmtsC, rmtsMonde, rmtsVar) et de atheriaHudAction.
var TAXI = {
  col: [-932.73, 125.37, 1247.75],
  lacet: -108.78,
  pack: 'atheriavh', modele: 'berline', sub: '_jaune',
  roueOtee: 1,          // l'emplacement de la roue qui manque à l'épave de la carte
  portee: 5,            // distance joueur-véhicule pour monter une pièce
  pres: 14,             // une berline jaune à moins de 14 blocs du point = le taxi du col
  vue: 40,              // un joueur à moins de 40 blocs du col fait vérifier que le taxi est là
  absent: 0,            // passages de suite sans taxi alors qu'un joueur attend (8 passages = 16 s, le temps que le mod charge ses véhicules)
  rappel: {},           // joueur -> tick du dernier rappel
  pause: {},            // joueur -> tick du dernier essai de montage accroupi
  pieces: { ItemPartEngine: 'Moteur monté', ItemPartGroundDevice: 'Roue montée', ItemPartSeat: 'Siège monté' },
  moteur: 'mts:mtsofficialpack.enginemercedesm102',
  roue: 'mts:mtsofficialpack.wheelmedium'
}

function taxiAvis(p, objet, texte, couleur) {
  if (typeof atheriaHudAction === 'function') atheriaHudAction(p, objet, texte, couleur || '')
  else p.tell(texte)
}

// getClass() n'est pas ouvert aux scripts : le genre de la pièce se lit dans son nom Java (« …ItemPartEngine@1f2e »).
function taxiGenre(objet) {
  var m = /\.(ItemPart[A-Za-z]+)@/.exec(String(objet))
  return m ? m[1] : ''
}

// 'mts:pack.nom' -> l'objet du mod si c'est un moteur, une roue ou un siège ; sinon null
function taxiObjet(id) {
  var m = /^mts:([a-z0-9_]+)\.(.+)$/.exec(id)
  if (!m) return null
  try {
    var o = rmtsC().Pack.getItem(m[1], m[2])
    if (o == null) return null
    return TAXI.pieces[taxiGenre(o)] ? o : null
  } catch (e) { return null }
}

// premier emplacement libre du véhicule qui accepte cette pièce (c'est le mod qui juge), ou -1
function taxiEmplacement(v, objet) {
  var defs = v.definition.parts
  for (var i = 0; i < defs.size(); i++) {
    if (v.partsInSlots.get(i) != null) continue
    try { if (objet.isPartValidForPackDef(defs.get(i), v.subDefinition, true)) return i } catch (e) { }
  }
  return -1
}

// ce qui manque pour rouler : moteurs et roues (les roues de secours ne comptent pas)
function taxiManque(v) {
  var defs = v.definition.parts, moteur = 0, roues = 0
  for (var i = 0; i < defs.size(); i++) {
    if (v.partsInSlots.get(i) != null) continue
    var d = defs.get(i), t = String(d.types)
    if (d.isSpare) continue
    if (t.indexOf('engine') >= 0) moteur++
    else if (t.indexOf('ground_') >= 0) roues++
  }
  return { moteur: moteur, roues: roues }
}

function taxiManqueTexte(m) {
  var l = []
  if (m.moteur) l.push('le moteur')
  if (m.roues) l.push(m.roues + ' roue' + (m.roues > 1 ? 's' : ''))
  return l.join(' et ')
}

function taxiVehicules(server) { return rmtsMonde(server).getEntitiesExtendingType(rmtsC().Phys) }

// le véhicule à réparer le plus proche du joueur qui accepte cette pièce
function taxiCible(p, objet) {
  var l = taxiVehicules(p.server), mieux = null, emp = -1, dMin = TAXI.portee * TAXI.portee
  for (var i = 0; i < l.size(); i++) {
    var v = l.get(i)
    if (v.isCreative) continue                       // voitures du rallye : jamais touchées
    var dx = v.position.x - p.x, dy = v.position.y - p.y, dz = v.position.z - p.z, d = dx * dx + dy * dy + dz * dz
    if (d >= dMin) continue
    var s = taxiEmplacement(v, objet)
    if (s < 0) continue
    dMin = d; mieux = v; emp = s
  }
  return mieux ? { v: mieux, emp: emp } : null
}

// renvoie true si la pièce a été montée (l'appelant annule alors le clic)
function taxiMonter(p, pile) {
  var id = String(pile.id)
  if (id.indexOf('mts:') != 0) return false
  if (('' + p.level.dimension) != 'minecraft:overworld') return false
  var objet = taxiObjet(id)
  if (objet == null) return false
  var cible = taxiCible(p, objet)
  if (cible == null) return false
  var piece = cible.v.addPartFromStack(objet.getNewStack(null), null, cible.emp, false, true)
  if (piece == null) return false
  pile.shrink(1)
  var manque = taxiManque(cible.v), fait = TAXI.pieces[taxiGenre(objet)]
  var suite = (manque.moteur || manque.roues) ? ' Il manque encore ' + taxiManqueTexte(manque) + '.' : ' Plus rien ne manque.'
  taxiAvis(p, id, fait + '.' + suite, 'vert')
  p.server.runCommandSilent('execute in minecraft:overworld run playsound minecraft:block.anvil.use player @a ' + p.x + ' ' + p.y + ' ' + p.z + ' 0.6 1.3')
  if (typeof atheriaEmoteJouer === 'function') atheriaEmoteJouer(p, 'examiner_sol', 50)
  return true
}

// event.cancel() arrête le gestionnaire sur place : il vient toujours en dernier
ItemEvents.rightClicked(event => {
  var ok = false
  try { ok = taxiMonter(event.player, event.item) } catch (e) { console.error('[Atheria taxi] montage : ' + e) }
  if (ok) event.cancel()
})
BlockEvents.rightClicked(event => {
  if (('' + event.hand) != 'MAIN_HAND') return
  var ok = false
  try { ok = taxiMonter(event.player, event.item) } catch (e) { console.error('[Atheria taxi] montage : ' + e) }
  if (ok) event.cancel()
})

// Quand le joueur regarde le véhicule, le mod de véhicules garde le clic pour lui et le serveur ne le voit pas : un clic
// à côté de la case ne fait rien. S'accroupir près du véhicule, la pièce en main, la monte donc aussi.
ServerEvents.tick(event => {
  var s = event.server
  if (s.tickCount % 5 != 2) return
  s.players.forEach(p => {
    if (!p.isCrouching()) return
    var pile = p.mainHandItem
    if (String(pile.id).indexOf('mts:') != 0) return
    var nom = '' + p.username
    if (TAXI.pause[nom] && s.tickCount - TAXI.pause[nom] < 20) return
    TAXI.pause[nom] = s.tickCount
    try { taxiMonter(p, pile) } catch (e) { console.error('[Atheria taxi] montage : ' + e) }
  })
})

// ---------- le taxi du col ----------
// Le nom du modèle (definition.systemName) est un champ « transient » : les scripts ne le voient pas. Le nom
// d'enregistrement de l'objet du véhicule, lui, se lit : « berline_jaune ».
function taxiEstBerline(v) {
  try { return String(v.cachedItem.getRegistrationName()).indexOf(TAXI.modele + TAXI.sub) >= 0 } catch (e) { return false }
}

function taxiDuCol(server) {
  var l = taxiVehicules(server), mieux = null, dMin = TAXI.pres * TAXI.pres
  for (var i = 0; i < l.size(); i++) {
    var v = l.get(i)
    if (!taxiEstBerline(v)) continue
    var dx = v.position.x - TAXI.col[0], dz = v.position.z - TAXI.col[2], d = dx * dx + dz * dz
    if (d < dMin) { dMin = d; mieux = v }
  }
  return mieux
}

// Une épave comme celle de la carte : sans moteur, une roue en moins, réservoir vide, frein à main serré.
function taxiPoser(server) {
  var c = rmtsC(), w = rmtsMonde(server)
  var objet = c.Pack.getItem(TAXI.pack, TAXI.modele, TAXI.sub)
  if (objet == null) throw new Error('véhicule inconnu : ' + TAXI.modele + TAXI.sub)
  var v = new c.Phys(w, null, objet, null)
  v.position.set(TAXI.col[0], TAXI.col[1], TAXI.col[2]); v.prevPosition.set(TAXI.col[0], TAXI.col[1], TAXI.col[2])
  v.orientation.setToAngles(new c.P3(0, TAXI.lacet, 0)); v.prevOrientation.set(v.orientation)
  v.motion.set(0, 0, 0); v.prevMotion.set(v.motion)
  w.spawnEntity(v)
  v.addPartsPostAddition(null, null)
  var defs = v.definition.parts
  for (var i = 0; i < defs.size(); i++) {
    var piece = v.partsInSlots.get(i)
    if (piece == null) continue
    if (i == TAXI.roueOtee || String(defs.get(i).types).indexOf('engine') >= 0) v.removePart(piece, false, true)
  }
  try { var n = v.fuelTank.getFluidLevel(); if (n > 0) v.fuelTank.drain(n, true) } catch (e) { }
  rmtsVar(v, 'p_brake').setTo(1, true)
  console.info('[Atheria taxi] épave reposée au col (' + v.uniqueUUID + ')')
  return v
}

function taxiTour(server) {
  var pres = []
  server.players.forEach(p => {
    if (('' + p.level.dimension) != 'minecraft:overworld' || p.isSpectator()) return
    var dx = p.x - TAXI.col[0], dz = p.z - TAXI.col[2]
    if (dx * dx + dz * dz < TAXI.vue * TAXI.vue) pres.push(p)
  })
  if (!pres.length) { TAXI.absent = 0; return }
  var v = taxiDuCol(server)
  if (v == null) {
    // personne à servir si tous ceux qui sont là ont déjà réparé le leur
    if (!pres.some(p => !p.tags.contains('taxi_kamel_repare'))) { TAXI.absent = 0; return }
    if (++TAXI.absent < 8) return
    TAXI.absent = 0
    if (!server.overworld().isLoaded(new BlockPos(Math.floor(TAXI.col[0]), Math.floor(TAXI.col[1]), Math.floor(TAXI.col[2])))) return
    taxiPoser(server)
    return
  }
  TAXI.absent = 0
  var manque = taxiManque(v), pret = !manque.moteur && !manque.roues
  pres.forEach(p => {
    if (p.tags.contains('taxi_kamel_repare') || !p.tags.contains('q_ch2_morsure')) return
    var dx = p.x - v.position.x, dz = p.z - v.position.z
    if (dx * dx + dz * dz > 100) return
    if (pret) {
      p.addTag('taxi_kamel_repare')
      var plein = 0
      try { plein = v.fuelTank.getFluidLevel() } catch (e) { }
      taxiAvis(p, 'atheria:cle_taxi', plein >= 500
        ? 'Le taxi de Kamel est réparé. Monte et roule jusqu\'à Coconi.'
        : 'Le taxi de Kamel est réparé. Verse un bidon d\'essence (clic droit près de lui), puis roule jusqu\'à Coconi.', 'vert')
      return
    }
    var nom = '' + p.username, t = server.tickCount
    if (TAXI.rappel[nom] && t - TAXI.rappel[nom] < 900) return
    TAXI.rappel[nom] = t
    var aMoteur = p.inventory.count(TAXI.moteur) > 0, aRoue = p.inventory.count(TAXI.roue) > 0
    var besoin = (manque.moteur && !aMoteur) || (manque.roues && !aRoue)
    taxiAvis(p, 'atheria:cle_taxi', besoin
      ? 'Il manque ' + taxiManqueTexte(manque) + ' au taxi. Les pièces viennent de la quête « Mordu » : toi ou un membre de ton alliance les a reçues.'
      : 'Il manque ' + taxiManqueTexte(manque) + ' au taxi. Prends la pièce en main et accroupis-toi près de lui.', 'ambre')
  })
}

ServerEvents.tick(event => {
  if (event.server.tickCount % 40 != 17) return
  try { taxiTour(event.server) } catch (e) { console.error('[Atheria taxi] ' + e) }
})

// /atheria_taxi etat | poser (op niveau 2) : l'état du taxi du col, ou une épave reposée s'il n'y en a pas.
ServerEvents.commandRegistry(event => {
  var C = event.commands
  event.register(C.literal('atheria_taxi').requires(s => s.hasPermission(2))
    .then(C.literal('etat').executes(ctx => {
      try {
        var v = taxiDuCol(ctx.source.server)
        if (v == null) { ctx.source.sendSystemMessage(Text.yellow('Aucun taxi au col (ou personne assez près pour que le mod le charge).')); return 1 }
        var m = taxiManque(v), plein = Math.round(v.fuelTank.getFluidLevel())
        ctx.source.sendSystemMessage(Text.yellow('Taxi du col : ' + ((m.moteur || m.roues) ? 'il manque ' + taxiManqueTexte(m) : 'complet') + ', réservoir ' + plein + ' / ' + v.fuelTank.getMaxLevel() + ' mB.'))
      } catch (e) { console.error('[Atheria taxi] etat : ' + e) }
      return 1
    }))
    .then(C.literal('poser').executes(ctx => {
      try {
        if (taxiDuCol(ctx.source.server) != null) { ctx.source.sendSystemMessage(Text.yellow('Un taxi est déjà au col.')); return 1 }
        taxiPoser(ctx.source.server)
        ctx.source.sendSystemMessage(Text.yellow('Épave du taxi reposée au col.'))
      } catch (e) { console.error('[Atheria taxi] poser : ' + e); ctx.source.sendSystemMessage(Text.red('Échec : ' + e)) }
      return 1
    })))
})
