// Atheria - dépannage en direct (Mika 11/12 : « agir vite pour ne pas frustrer les joueurs, ne pas gêner ceux qui
// n'ont pas eu de bugs en faisant des resets complets »).
// Tout se fait joueur par joueur, depuis la console ou par un opérateur, sans redémarrage :
//   /depannage etat                          le serveur en une ligne (ms par tick, joueurs, entités, soirée en cours)
//   /depannage joueur <j> etat               où il est, ce qui le retient, ses copies d'inventaire
//   /depannage joueur <j> debloquer          libère tout ce qui peut le retenir (cinématique, arrivée, cabane du jour 1,
//                                            portage, monture, vue bouchée) sans toucher à sa progression
//   /depannage joueur <j> surface            le repose à la surface au même endroit (coincé dans un mur, sous la carte)
//   /depannage joueur <j> spawn              le ramène au point d'apparition du monde
//   /depannage joueur <j> retour             le ramène là où il était avant « surface » ou « spawn »
//   /depannage inventaire <j> liste          les copies gardées de son inventaire (n°, âge, raison, nombre d'objets)
//   /depannage inventaire <j> copier         fait une copie maintenant
//   /depannage inventaire <j> manque <n°>    ce que la copie n° contient et qu'il n'a plus sur lui (ne donne rien)
//   /depannage inventaire <j> rendre <n°>    lui donne seulement ce qui manque : jamais de doublon de ce qu'il a encore
//   /depannage entites <j> <rayon>           les entités autour de lui, par type (repérer un amas ou une entité fautive)
//   /depannage annonce <texte>               bannière et ligne de chat pour tout le monde (plan B, pause, reprise)
// Journal d'inventaire : une copie à la connexion, à la déconnexion, à la mort (avant la tombe), à l'inscription à une
// soirée, puis toutes les 10 minutes si l'inventaire a changé. 6 copies par joueur, gardées dans les données du
// serveur (pas dans celles du joueur : elles survivent à un fichier joueur abîmé). Armure et main gauche comprises ;
// le contenu des sacs à dos suit l'objet sac. Les emplacements Curios ne sont pas copiés.
// Attention avant « rendre » sur une copie « mort » : la tombe (Corpse) contient déjà ces objets. On rend la copie
// seulement si la tombe est perdue.
var DEPANNAGE = {
  cle: 'atheria_depannage_inv',
  garde: 6,
  periodeMs: 600000,
  retour: 'atheria_depannage_retour',
  genants: ['minecraft:blindness', 'minecraft:darkness', 'minecraft:nausea', 'minecraft:slowness', 'minecraft:mining_fatigue', 'minecraft:levitation', 'minecraft:weakness'],
  c: null
}

function depC() {
  if (DEPANNAGE.c) return DEPANNAGE.c
  DEPANNAGE.c = {
    Pile: Java.loadClass('net.minecraft.world.item.ItemStack'),
    Nbt: Java.loadClass('net.minecraft.nbt.CompoundTag'),
    Liste: Java.loadClass('net.minecraft.nbt.ListTag'),
    Relief: Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
  }
  return DEPANNAGE.c
}

// ---------- journal d'inventaire ----------
function depRacine(server) {
  var d = server.persistentData
  if (!d.contains(DEPANNAGE.cle)) d.put(DEPANNAGE.cle, new (depC().Nbt)())
  return d.getCompound(DEPANNAGE.cle)
}

function depCopies(server, p) {
  var r = depRacine(server), id = '' + p.getStringUuid()
  if (!r.contains(id)) r.put(id, new (depC().Liste)())
  return r.getList(id, 10)
}

// Copie l'inventaire du joueur. Renvoie le nombre de cases copiées, ou -1 si rien n'a changé depuis la dernière copie
// (seulement pour la copie périodique).
function atheriaDepannageCopier(p, raison) {
  if (p.persistentData.contains('atheria_tournoi_sac')) return   // kit du tournoi : la vraie copie a été faite à l'entrée
  var c = depC(), server = p.server, inv = p.getInventory(), acces = p.level.registryAccess()
  var objets = new c.Liste(), total = 0
  for (var i = 0; i < inv.getContainerSize(); i++) {
    var pile = inv.getItem(i)
    if (pile.isEmpty()) continue
    var t = new c.Nbt()
    t.putInt('case', i)
    t.put('o', pile.save(acces))
    objets.add(t)
    total += pile.getCount()
  }
  var copies = depCopies(server, p)
  if (raison == 'période' && copies.size() > 0 && ('' + copies.getCompound(copies.size() - 1).getList('objets', 10)) == ('' + objets)) return -1
  var copie = new c.Nbt()
  copie.putLong('t', Date.now())
  copie.putString('raison', raison)
  copie.putString('nom', '' + p.username)
  copie.putInt('total', total)
  copie.put('objets', objets)
  copies.add(copie)
  while (copies.size() > DEPANNAGE.garde) copies.remove(0)
  p.persistentData.putLong('atheria_depannage_copie', Date.now())
  return objets.size()
}

function depAge(ms) {
  var s = Math.max(0, Math.round((Date.now() - ms) / 1000))
  if (s < 90) return s + ' s'
  if (s < 5400) return Math.round(s / 60) + ' min'
  return Math.round(s / 360) / 10 + ' h'
}

// Ce que la copie contient et que le joueur n'a plus : chaque objet qu'il a encore est décompté une seule fois.
function depManque(p, copie) {
  var c = depC(), inv = p.getInventory(), acces = p.level.registryAccess(), reste = [], piles = [], manque = []
  for (var i = 0; i < inv.getContainerSize(); i++) { var pile = inv.getItem(i); piles.push(pile); reste.push(pile.isEmpty() ? 0 : pile.getCount()) }
  var objets = copie.getList('objets', 10)
  for (var k = 0; k < objets.size(); k++) {
    var voulu = c.Pile.parseOptional(acces, objets.getCompound(k).getCompound('o'))
    if (voulu.isEmpty()) continue
    var besoin = voulu.getCount()
    for (var j = 0; j < piles.length && besoin > 0; j++) {
      if (reste[j] <= 0 || !c.Pile.isSameItemSameComponents(voulu, piles[j])) continue
      var pris = Math.min(besoin, reste[j])
      reste[j] -= pris; besoin -= pris
    }
    if (besoin > 0) manque.push(voulu.copyWithCount(besoin))
  }
  return manque
}

function depTexteObjets(l) {
  if (!l.length) return 'rien'
  return l.map(pile => pile.getCount() + ' × ' + pile.id).join(', ')
}

// ---------- libérer un joueur ----------
function depDebloquer(p) {
  var faits = []
  try { if (typeof atheriaCineProtege === 'function' && atheriaCineProtege(p)) { p.persistentData.putLong('atheria_cine_jusqua', Date.now()); faits.push('protection de cinématique levée') } } catch (e) { }
  try { if (typeof ARRIVEE !== 'undefined' && ARRIVEE.attente[p.username]) { atheriaArriveeLiberer(p, 'dépannage'); faits.push('arrivée tenue levée') } } catch (e) { }
  try { if (p.tags.contains('atheria_ouverture_retenu') && typeof atheriaOuvertureLiberer === 'function') { atheriaOuvertureLiberer(p, 'dépannage'); faits.push('sorti de la cabane du jour 1') } } catch (e) { }
  try { if (typeof atheriaPortageLibrer === 'function' && (atheriaPortageDe(p) || atheriaPorteur(p))) { atheriaPortageLibrer(p); faits.push('portage arrêté') } } catch (e) { }
  try { if (p.getVehicle() != null) { if (typeof rmtsFaireDescendre === 'function') rmtsFaireDescendre(p); if (p.getVehicle() != null) p.stopRiding(); faits.push('descendu de sa monture') } } catch (e) { }
  try { if (p.isNoGravity()) { p.setNoGravity(false); faits.push('gravité rendue') } } catch (e) { }
  var retires = 0
  DEPANNAGE.genants.forEach(id => { try { if (p.hasEffect(id)) { p.removeEffect(id); retires++ } } catch (e) { } })
  if (retires) faits.push(retires + ' effet(s) gênant(s) retiré(s)')
  try { p.closeMenu() } catch (e) { }
  return faits
}

function depEtatJoueur(p) {
  var l = []
  l.push(p.username + ' : ' + Math.round(p.x) + ' ' + Math.round(p.y) + ' ' + Math.round(p.z) + ' dans ' + p.level.dimension + ', vie ' + Math.round(p.health) + ', mode ' + ('' + p.gameMode.getGameModeForPlayer()).toLowerCase())
  var retenu = []
  try { if (typeof atheriaCineProtege === 'function' && atheriaCineProtege(p)) retenu.push('cinématique') } catch (e) { }
  try { if (typeof ARRIVEE !== 'undefined' && ARRIVEE.attente[p.username]) retenu.push('arrivée tenue') } catch (e) { }
  if (p.tags.contains('atheria_ouverture_retenu')) retenu.push('cabane du jour 1')
  try { if (typeof atheriaATerre === 'function' && atheriaATerre(p)) retenu.push('à terre') } catch (e) { }
  try { if (typeof atheriaPorteur === 'function' && atheriaPorteur(p)) retenu.push('porté') } catch (e) { }
  if (p.getVehicle() != null) retenu.push('monture ' + p.getVehicle().getType())
  if (p.isNoGravity()) retenu.push('sans gravité')
  try { if (typeof ralDe === 'function' && ralDe(p.username)) retenu.push('équipage du rallye') } catch (e) { }
  l.push('Retenu par : ' + (retenu.length ? retenu.join(', ') : 'rien'))
  var copies = depCopies(p.server, p)
  l.push('Copies d\'inventaire : ' + copies.size() + (copies.size() ? ', la dernière il y a ' + depAge(copies.getCompound(copies.size() - 1).getLong('t')) : ''))
  return l
}

function depDeplacer(p, x, y, z) {
  p.persistentData.putString(DEPANNAGE.retour, p.x.toFixed(1) + ';' + p.y.toFixed(1) + ';' + p.z.toFixed(1))
  try { if (p.getVehicle() != null) { if (typeof rmtsFaireDescendre === 'function') rmtsFaireDescendre(p); if (p.getVehicle() != null) p.stopRiding() } } catch (e) { }
  // un joueur encore tenu par l'arrivée protégée serait ramené à son ancien point : on déplace aussi ce point
  try { if (typeof ARRIVEE !== 'undefined' && ARRIVEE.attente[p.username]) { var a = ARRIVEE.attente[p.username]; a.x = x; a.y = y; a.z = z } } catch (e) { }
  p.teleportTo(x, y, z)
  p.fallDistance = 0
  if (typeof atheriaCineProteger === 'function') atheriaCineProteger(p, 5)
}

// ---------- déclencheurs du journal ----------
PlayerEvents.loggedIn(event => { var p = event.player; p.server.scheduleInTicks(100, () => { try { if (p.isAlive()) atheriaDepannageCopier(p, 'connexion') } catch (e) { console.warn('[Atheria dépannage] copie à la connexion : ' + e) } }) })
PlayerEvents.loggedOut(event => { try { atheriaDepannageCopier(event.player, 'déconnexion') } catch (e) { console.warn('[Atheria dépannage] copie à la déconnexion : ' + e) } })
EntityEvents.death(event => {
  var e = event.entity
  if (!e.isPlayer()) return
  try { atheriaDepannageCopier(e, 'mort') } catch (err) { console.warn('[Atheria dépannage] copie à la mort : ' + err) }
})
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 600 != 300) return
  var now = Date.now()
  server.players.forEach(p => {
    try {
      if (!p.isAlive() || now - Number(p.persistentData.getLong('atheria_depannage_copie')) < DEPANNAGE.periodeMs) return
      if (atheriaDepannageCopier(p, 'période') < 0) p.persistentData.putLong('atheria_depannage_copie', now)
    } catch (e) { }
  })
})

// ---------- commandes ----------
ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arg } = event
  var dire = (ctx, s) => { ctx.source.sendSystemMessage(Text.of(s)); return 1 }
  var qui = ctx => Arg.PLAYER.getResult(ctx, 'joueur')
  var copieN = (ctx, p) => {
    var copies = depCopies(ctx.source.server, p), n = Arg.INTEGER.getResult(ctx, 'copie')
    return n >= 1 && n <= copies.size() ? copies.getCompound(n - 1) : null
  }
  event.register(Commands.literal('depannage').requires(src => src.hasPermission(2))
    .then(Commands.literal('etat').executes(ctx => {
      var server = ctx.source.server, entites = 0, hostiles = 0
      server.overworld().getEntities().forEach(e => { entites++; try { if (e.isMonster()) hostiles++ } catch (err) { } })
      var live = typeof atheriaLiveEtat === 'function' ? atheriaLiveEtat(server) : null
      return dire(ctx, 'Serveur : ' + Math.round(server.getAverageTickTimeNanos() / 1e5) / 10 + ' ms par tick (50 = limite), ' + server.players.size() + ' joueur(s), ' + entites + ' entités dont ' + hostiles + ' hostiles, soirée : ' + (live ? live.nom + ' (' + live.phase + ')' : 'aucune') + '.')
    }))
    .then(Commands.literal('joueur').then(Commands.argument('joueur', Arg.PLAYER.create(event))
      .then(Commands.literal('etat').executes(ctx => { depEtatJoueur(qui(ctx)).forEach(s => dire(ctx, s)); return 1 }))
      .then(Commands.literal('debloquer').executes(ctx => {
        var p = qui(ctx), faits = depDebloquer(p)
        console.info('[Atheria dépannage] ' + p.username + ' débloqué : ' + (faits.join(', ') || 'rien à lever'))
        if (faits.length) atheriaHudAction(p, 'minecraft:lime_dye', 'Un organisateur t\'a débloqué. Tu peux reprendre.', 'vert')
        return dire(ctx, p.username + ' : ' + (faits.length ? faits.join(', ') + '.' : 'rien ne le retenait côté serveur. S\'il reste figé, c\'est son écran : Échap, sinon déconnexion puis reconnexion.'))
      }))
      .then(Commands.literal('surface').executes(ctx => {
        var p = qui(ctx), level = p.level, x = Math.floor(p.x), z = Math.floor(p.z)
        var y = level.getHeight(depC().Relief.MOTION_BLOCKING_NO_LEAVES, x, z)
        if (y <= level.getMinBuildHeight() + 1) return dire(ctx, 'Pas de sol sous ' + p.username + ' à cet endroit. Utilise « spawn ».')
        depDeplacer(p, x + 0.5, y + 0.1, z + 0.5)
        console.info('[Atheria dépannage] ' + p.username + ' reposé à la surface en ' + x + ' ' + y + ' ' + z)
        atheriaHudAction(p, 'minecraft:lime_dye', 'Un organisateur t\'a reposé à la surface.', 'vert')
        return dire(ctx, p.username + ' reposé à la surface en ' + x + ' ' + y + ' ' + z + '.')
      }))
      .then(Commands.literal('spawn').executes(ctx => {
        var p = qui(ctx), s = ctx.source.server.overworld().getSharedSpawnPos()
        if (('' + p.level.dimension) != 'minecraft:overworld') return dire(ctx, p.username + ' est dans ' + p.level.dimension + ' : utilise « execute in minecraft:overworld run tp ' + p.username + ' ' + s.getX() + ' ' + s.getY() + ' ' + s.getZ() + ' ».')
        depDeplacer(p, s.getX() + 0.5, s.getY() + 0.1, s.getZ() + 0.5)
        console.info('[Atheria dépannage] ' + p.username + ' ramené au point d\'apparition')
        atheriaHudAction(p, 'minecraft:lime_dye', 'Un organisateur t\'a ramené au point d\'apparition.', 'vert')
        return dire(ctx, p.username + ' ramené au point d\'apparition (' + s.getX() + ' ' + s.getY() + ' ' + s.getZ() + ').')
      }))
      .then(Commands.literal('retour').executes(ctx => {
        var p = qui(ctx), m = String(p.persistentData.getString(DEPANNAGE.retour) || '').split(';')
        if (m.length != 3 || isNaN(+m[0])) return dire(ctx, 'Pas de position d\'avant pour ' + p.username + '.')
        depDeplacer(p, +m[0], +m[1], +m[2])
        return dire(ctx, p.username + ' ramené en ' + Math.round(+m[0]) + ' ' + Math.round(+m[1]) + ' ' + Math.round(+m[2]) + '.')
      }))))
    .then(Commands.literal('inventaire').then(Commands.argument('joueur', Arg.PLAYER.create(event))
      .then(Commands.literal('liste').executes(ctx => {
        var p = qui(ctx), copies = depCopies(ctx.source.server, p)
        if (!copies.size()) return dire(ctx, 'Aucune copie pour ' + p.username + '.')
        for (var i = 0; i < copies.size(); i++) { var k = copies.getCompound(i); dire(ctx, 'n° ' + (i + 1) + ' : il y a ' + depAge(k.getLong('t')) + ', ' + k.getString('raison') + ', ' + k.getList('objets', 10).size() + ' cases, ' + k.getInt('total') + ' objets') }
        return 1
      }))
      .then(Commands.literal('copier').executes(ctx => { var p = qui(ctx); return dire(ctx, 'Copie faite pour ' + p.username + ' : ' + atheriaDepannageCopier(p, 'commande') + ' cases.') }))
      .then(Commands.literal('manque').then(Commands.argument('copie', Arg.INTEGER.create(event)).executes(ctx => {
        var p = qui(ctx), k = copieN(ctx, p)
        if (!k) return dire(ctx, 'Copie inconnue. Vois « liste ».')
        return dire(ctx, 'Dans la copie (' + k.getString('raison') + ', il y a ' + depAge(k.getLong('t')) + ') et plus sur ' + p.username + ' : ' + depTexteObjets(depManque(p, k)) + '.')
      })))
      .then(Commands.literal('rendre').then(Commands.argument('copie', Arg.INTEGER.create(event)).executes(ctx => {
        var p = qui(ctx), k = copieN(ctx, p)
        if (!k) return dire(ctx, 'Copie inconnue. Vois « liste ».')
        var manque = depManque(p, k)
        if (!manque.length) return dire(ctx, p.username + ' a déjà tout ce que contient cette copie.')
        atheriaDepannageCopier(p, 'avant rendu')
        var texte = depTexteObjets(manque)
        manque.forEach(pile => p.give(pile))
        console.info('[Atheria dépannage] rendu à ' + p.username + ' depuis la copie « ' + k.getString('raison') + ' » : ' + texte)
        atheriaHudAction(p, 'minecraft:chest', 'Un organisateur t\'a rendu ' + manque.length + ' objet(s) perdu(s). Regarde ton inventaire.', 'vert')
        return dire(ctx, 'Rendu à ' + p.username + ' : ' + texte + '.' + (k.getString('raison') == 'mort' ? ' Attention : si sa tombe existe encore, elle contient les mêmes objets.' : ''))
      })))))
    .then(Commands.literal('entites').then(Commands.argument('joueur', Arg.PLAYER.create(event)).then(Commands.argument('rayon', Arg.INTEGER.create(event)).executes(ctx => {
      var p = qui(ctx), r = Math.max(4, Math.min(128, Arg.INTEGER.getResult(ctx, 'rayon'))), par = {}, total = 0
      p.level.getEntitiesWithin(AABB.of(p.x - r, p.y - r, p.z - r, p.x + r, p.y + r, p.z + r)).forEach(e => { var t = '' + e.getType(); par[t] = (par[t] || 0) + 1; total++ })
      var l = Object.keys(par).sort((a, b) => par[b] - par[a]).slice(0, 12).map(t => par[t] + ' ' + t)
      return dire(ctx, total + ' entités à ' + r + ' blocs de ' + p.username + ' : ' + l.join(', ') + '. Pour en retirer : execute at ' + p.username + ' run kill @e[type=<type>,distance=..' + r + ']')
    }))))
    .then(Commands.literal('annonce').then(Commands.argument('texte', Arg.GREEDY_STRING.create(event)).executes(ctx => {
      var server = ctx.source.server, texte = '' + Arg.GREEDY_STRING.getResult(ctx, 'texte')
      atheriaHudBanniereTous(server, 'info', 'Organisation', 'Message aux joueurs', texte)
      server.players.forEach(p => p.tell(Text.of('[Organisation] ' + texte).gold()))
      console.info('[Atheria dépannage] annonce : ' + texte)
      return dire(ctx, 'Annonce envoyée à ' + server.players.size() + ' joueur(s).')
    }))))
})
