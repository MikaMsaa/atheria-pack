// Atheria - tableau d'échange de Longoni (lot de gameplay 2, Mika 27/11 : « commerce entre joueurs »).
// Un joueur met en vente ce qu'il a en main, à un prix en bons CAF ; un autre l'achète sur le tableau.
// Le vendeur est payé dans sa « caisse » du tableau, moins les frais de la PAF (10 %), et vient encaisser à Longoni.
// Une offre dure 7 jours ; ensuite l'objet retourne dans la caisse de son vendeur.
// Le tableau s'ouvre par un clic droit sur son bloc (ECHANGE.tableaux, ou /atheria_echange tableau x y z),
// ou par /echange à moins de 6 blocs de lui. Écran : mod atheria_hud, genre « echange ».
// Interdits : bons CAF, clés et badges de l'histoire, armes et accessoires réservés aux quêtes (atheria_exclusifs_quetes.js).
var ECHANGE = {
  tableaux: [[2504, 65, -3118]], // marché gris de Longoni : mur sud du conteneur orange, sous l'auvent (fil de la carte, 30/11)
  rayon: 6,
  parJoueur: 6,
  total: 60,
  duree: 7 * 24 * 3600 * 1000,
  frais: 0.10,
  prixMin: 1,
  prixMax: 999,
  ecran: 10 * 60 * 1000      // les boutons restent valables 10 minutes après l'ouverture
}
var ECHANGE_INTERDITS = ['atheria:bon_caf', 'atheria:badge_somaco', 'atheria:cle_galeries', 'atheria:carte_citoyen', 'atheria:jeton_eniy']

var EchItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
var EchCompound = Java.loadClass('net.minecraft.nbt.CompoundTag')
var EchList = Java.loadClass('net.minecraft.nbt.ListTag')

function atheriaEchDonnees(server) {
  var d = server.persistentData.getCompound('atheria_echange')
  if (!d.contains('offres')) d.put('offres', new EchList())
  if (!d.contains('caisses')) d.put('caisses', new EchCompound())
  if (!d.contains('retours')) d.put('retours', new EchCompound())
  return d
}
function atheriaEchSauver(server, d) { server.persistentData.put('atheria_echange', d) }

function atheriaEchTableaux(server) {
  var l = ECHANGE.tableaux.slice()
  var t = server.persistentData.getCompound('atheria_echange_tableau')
  if (t.contains('x')) l.push([t.getInt('x'), t.getInt('y'), t.getInt('z')])
  return l
}
function atheriaEchPresDuTableau(p) {
  if (String(p.level.dimension) != 'minecraft:overworld') return false
  var r = ECHANGE.rayon + 0.5
  return atheriaEchTableaux(p.server).some(b => p.distanceToSqr(b[0] + 0.5, b[1] + 0.5, b[2] + 0.5) <= r * r)
}

function atheriaEchInterdit(stack) {
  if (ECHANGE_INTERDITS.indexOf(String(stack.id)) >= 0) return 'Les bons CAF, les clés et les badges, ça se vend pas ici.'
  if (typeof atheriaReserveQuetes == 'function' && atheriaReserveQuetes(stack)) return 'Cette pièce vient d\'une mission : la PAF veut pas qu\'elle change de main.'
  return ''
}

function atheriaEchNom(stack) {
  try { return String(stack.getHoverName().getString()) } catch (e) { return String(stack.id) }
}

function atheriaEchFrais(prix) { return Math.floor(prix * ECHANGE.frais) }

// ajoute n bons et des objets (liste de CompoundTag) à la caisse d'un vendeur
function atheriaEchCrediter(d, uuid, bons, objet) {
  var c = d.getCompound('caisses')
  if (bons) c.putInt(uuid, c.getInt(uuid) + bons)
  d.put('caisses', c)
  if (objet) {
    var r = d.getCompound('retours'), l = r.getList(uuid, 10)
    l.add(objet)
    r.put(uuid, l)
    d.put('retours', r)
  }
}

// les offres trop vieilles retournent dans la caisse de leur vendeur
function atheriaEchExpirer(server) {
  var d = atheriaEchDonnees(server), l = d.getList('offres', 10), garde = new EchList(), maintenant = Date.now(), n = 0
  for (var i = 0; i < l.size(); i++) {
    var o = l.getCompound(i)
    if (maintenant - o.getLong('date') > ECHANGE.duree) {
      atheriaEchCrediter(d, String(o.getString('v')), 0, o.getCompound('o'))
      var v = server.getPlayerList().getPlayer(Java.loadClass('java.util.UUID').fromString(o.getString('v')))
      if (v) atheriaHudRadio(v, 'contrats', 'une de tes offres est restée 7 jours sans acheteur. L\'objet t\'attend dans ta caisse.', 'Tableau de Longoni :')
      n++
    } else garde.add(o)
  }
  if (n) { d.put('offres', garde); atheriaEchSauver(server, d) }
  return n
}

function atheriaEchOffre(d, id) {
  var l = d.getList('offres', 10)
  for (var i = 0; i < l.size(); i++) if (l.getCompound(i).getInt('id') == id) return [i, l.getCompound(i)]
  return null
}

function atheriaEchEnvoyer(p, onglet, message, ok) {
  var server = p.server, d = atheriaEchDonnees(server), moi = atheriaUuid(p), l = d.getList('offres', 10), offres = [], miennes = 0
  for (var i = 0; i < l.size(); i++) {
    var o = l.getCompound(i), mien = String(o.getString('v')) == moi
    if (mien) miennes++
    var reste = Math.max(0, ECHANGE.duree - (Date.now() - o.getLong('date')))
    // [id, objet (SNBT), nom, nombre, prix, vendeur, c'est le mien, heures restantes]
    offres.push([o.getInt('id'), String(o.getCompound('o').toString()), String(o.getString('nom')), o.getCompound('o').getInt('count') || 1,
      o.getInt('prix'), String(o.getString('n')), mien, Math.ceil(reste / 3600000)])
  }
  offres.reverse() // les plus récentes en haut
  var main = p.mainHandItem, enMain = null
  if (!main.isEmpty()) {
    var interdit = atheriaEchInterdit(main)
    enMain = [String(main.save(server.registryAccess()).toString()), atheriaEchNom(main), main.getCount(), interdit]
  }
  var retours = d.getCompound('retours').getList(moi, 10).size()
  atheriaHud(p, { t: 'ecran', genre: 'echange', json: JSON.stringify({
    onglet: onglet || 'marche',
    solde: atheriaCompter(p, 'atheria:bon_caf'),
    offres: offres,
    miennes: miennes, max: ECHANGE.parJoueur, plein: l.size() >= ECHANGE.total,
    main: enMain,
    caisse: d.getCompound('caisses').getInt(moi), retours: retours,
    frais: Math.round(ECHANGE.frais * 100), prixMin: ECHANGE.prixMin, prixMax: ECHANGE.prixMax,
    message: message || '', ok: !!ok
  }) })
  return 1
}

function atheriaEchOuvrir(p, onglet) {
  atheriaEchExpirer(p.server)
  p.persistentData.putLong('atheria_echange_ecran', Date.now())
  // quête « Le marché gris » (chapitre 1, visite de Longoni) : avoir ouvert le tableau une fois
  if (!p.tags.contains('q_ch1_tableau')) p.addTag('q_ch1_tableau')
  return atheriaEchEnvoyer(p, onglet, '', false)
}

// les boutons de l'écran : seulement près du tableau, peu après l'avoir ouvert
function atheriaEchAutorise(p) {
  var t = p.persistentData.getLong('atheria_echange_ecran')
  if (t && Date.now() - t <= ECHANGE.ecran && atheriaEchPresDuTableau(p)) return true
  atheriaHud(p, { t: 'ecran', genre: 'fermer' })
  p.tell(Text.gray('Le tableau d\'échange est à Longoni. Faut aller le voir sur place.'))
  return false
}

function atheriaEchVendre(p, prix) {
  var server = p.server, main = p.mainHandItem
  prix = Math.floor(prix)
  if (main.isEmpty()) return atheriaEchEnvoyer(p, 'miennes', 'Prends en main ce que tu veux vendre.', false)
  var interdit = atheriaEchInterdit(main)
  if (interdit) return atheriaEchEnvoyer(p, 'miennes', interdit, false)
  if (prix < ECHANGE.prixMin || prix > ECHANGE.prixMax) return atheriaEchEnvoyer(p, 'miennes', 'Prix entre ' + ECHANGE.prixMin + ' et ' + ECHANGE.prixMax + ' bons.', false)
  // plafond (atheria_economie.js) : pas plus de 2 fois le prix d'Eniy pour ce qu'il vend, 1,5 fois pour un exclusif
  var plafond = typeof atheriaEcoPrixMaxEchange === 'function' ? atheriaEcoPrixMaxEchange(main) : 0
  if (plafond > 0 && prix > plafond) return atheriaEchEnvoyer(p, 'miennes', 'Eniy vend la même chose moins cher : ' + plafond + ' bons au plus pour ce lot sur le tableau.', false)
  var d = atheriaEchDonnees(server), l = d.getList('offres', 10), moi = atheriaUuid(p), miennes = 0
  for (var i = 0; i < l.size(); i++) if (String(l.getCompound(i).getString('v')) == moi) miennes++
  if (miennes >= ECHANGE.parJoueur) return atheriaEchEnvoyer(p, 'miennes', 'Tu as déjà ' + ECHANGE.parJoueur + ' offres sur le tableau. Retires-en une d\'abord.', false)
  if (l.size() >= ECHANGE.total) return atheriaEchEnvoyer(p, 'miennes', 'Le tableau est plein. Reviens quand des offres seront parties.', false)
  var o = new EchCompound(), id = d.getInt('suivant') + 1, nom = atheriaEchNom(main)
  d.putInt('suivant', id)
  o.putInt('id', id)
  o.putString('v', moi)
  o.putString('n', p.username)
  o.putString('nom', nom)
  o.putInt('prix', prix)
  o.putLong('date', Date.now())
  o.put('o', main.save(server.registryAccess()))
  var n = main.getCount()
  p.setMainHandItem(EchItemStack.EMPTY)
  l.add(o)
  d.put('offres', l)
  atheriaEchSauver(server, d)
  console.info('[Atheria échange] ' + p.username + ' vend ' + n + ' x ' + nom + ' pour ' + prix + ' bons (offre ' + id + ')')
  return atheriaEchEnvoyer(p, 'miennes', 'Offre affichée à ' + prix + ' bons. Tu toucheras ' + (prix - atheriaEchFrais(prix)) + ' bons après les frais de la PAF.', true)
}

function atheriaEchAcheter(p, id) {
  var server = p.server, d = atheriaEchDonnees(server), t = atheriaEchOffre(d, id)
  if (!t) return atheriaEchEnvoyer(p, 'marche', 'Quelqu\'un a été plus rapide : l\'offre est plus là.', false)
  var o = t[1], prix = o.getInt('prix'), vendeur = String(o.getString('v'))
  if (vendeur == atheriaUuid(p)) return atheriaEchEnvoyer(p, 'marche', 'C\'est ta propre offre.', false)
  var dispo = atheriaCompter(p, 'atheria:bon_caf')
  if (dispo < prix) return atheriaEchEnvoyer(p, 'marche', 'Il te manque ' + (prix - dispo) + ' bons.', false)
  if (atheriaRetirer(p, 'atheria:bon_caf', prix) !== prix) return atheriaEchEnvoyer(p, 'marche', 'Paiement refusé.', false)
  var l = d.getList('offres', 10)
  l.remove(t[0])
  d.put('offres', l)
  atheriaEchCrediter(d, vendeur, prix - atheriaEchFrais(prix), null)
  if (typeof atheriaEcoNoter === 'function') atheriaEcoNoter(p, 'echange_achat', -prix)
  atheriaEchSauver(server, d)
  var objet = EchItemStack.parseOptional(server.registryAccess(), o.getCompound('o')), nom = String(o.getString('nom'))
  p.give(objet)
  console.info('[Atheria échange] ' + p.username + ' achète l\'offre ' + id + ' (' + nom + ') à ' + String(o.getString('n')) + ' pour ' + prix + ' bons')
  var v = server.getPlayerList().getPlayer(Java.loadClass('java.util.UUID').fromString(vendeur))
  if (v) atheriaHudRadio(v, 'contrats', p.username + ' a acheté ton offre à ' + prix + ' bons. ' + (prix - atheriaEchFrais(prix)) + ' bons t\'attendent dans ta caisse, à Longoni.', 'Tableau de Longoni :')
  return atheriaEchEnvoyer(p, 'marche', 'Marché conclu pour ' + prix + ' bons. ' + String(o.getString('n')) + ' sera payé à Longoni.', true)
}

function atheriaEchRetirer(p, id) {
  var server = p.server, d = atheriaEchDonnees(server), t = atheriaEchOffre(d, id)
  if (!t || String(t[1].getString('v')) != atheriaUuid(p)) return atheriaEchEnvoyer(p, 'miennes', 'Cette offre n\'est plus sur le tableau.', false)
  var l = d.getList('offres', 10)
  l.remove(t[0])
  d.put('offres', l)
  atheriaEchSauver(server, d)
  p.give(EchItemStack.parseOptional(server.registryAccess(), t[1].getCompound('o')))
  return atheriaEchEnvoyer(p, 'miennes', 'Tu reprends ton offre.', true)
}

function atheriaEchEncaisser(p) {
  var server = p.server, d = atheriaEchDonnees(server), moi = atheriaUuid(p)
  var c = d.getCompound('caisses'), bons = c.getInt(moi), r = d.getCompound('retours'), l = r.getList(moi, 10)
  if (bons <= 0 && l.size() == 0) return atheriaEchEnvoyer(p, 'miennes', 'Ta caisse est vide.', false)
  c.remove(moi); r.remove(moi)
  d.put('caisses', c); d.put('retours', r)
  atheriaEchSauver(server, d)
  if (bons > 0) p.server.runCommandSilent('give ' + p.username + ' atheria:bon_caf ' + bons)
  if (bons > 0 && typeof atheriaEcoNoter === 'function') atheriaEcoNoter(p, 'echange_vente', bons)
  for (var i = 0; i < l.size(); i++) p.give(EchItemStack.parseOptional(server.registryAccess(), l.getCompound(i)))
  var texte = 'Tu encaisses ' + (bons > 0 ? bons + ' bons' : '') + (bons > 0 && l.size() ? ' et ' : '') + (l.size() ? l.size() + ' objet' + (l.size() > 1 ? 's' : '') + ' non vendu' + (l.size() > 1 ? 's' : '') : '') + '.'
  p.server.scheduleInTicks(2, () => atheriaEchEnvoyer(p, 'miennes', texte, true))
  return 1
}

// clic droit sur le bloc du tableau
BlockEvents.rightClicked(event => {
  if ('' + event.hand != 'MAIN_HAND') return
  var b = event.block, p = event.player
  if (!p || String(b.level.dimension) != 'minecraft:overworld') return
  var ici = atheriaEchTableaux(p.server).some(t => t[0] == b.x && t[1] == b.y && t[2] == b.z)
  if (!ici) return
  atheriaEchOuvrir(p, 'marche')
  event.cancel()
})

// les offres expirées repartent une fois par heure de jeu (3000 ticks)
ServerEvents.tick(event => {
  if (event.server.tickCount % 3000 == 700) atheriaEchExpirer(event.server)
})

PlayerEvents.loggedIn(event => {
  var p = event.player, d = atheriaEchDonnees(p.server), moi = atheriaUuid(p)
  var bons = d.getCompound('caisses').getInt(moi), n = d.getCompound('retours').getList(moi, 10).size()
  if (bons > 0 || n > 0) p.server.scheduleInTicks(200, () => atheriaHudRadio(p, 'contrats', 'ta caisse t\'attend à Longoni : ' + (bons > 0 ? bons + ' bons' : '') + (bons > 0 && n ? ' et ' : '') + (n ? n + ' objet' + (n > 1 ? 's' : '') : '') + '.', 'Tableau de Longoni :'))
})

ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arg } = event
  var joueur = ctx => ctx.source.player
  event.register(Commands.literal('echange')
    .executes(ctx => {
      var p = joueur(ctx)
      if (!p) return 0
      if (!atheriaEchPresDuTableau(p)) { p.tell(Text.gray('Le tableau d\'échange est à Longoni. Faut aller le voir sur place.')); return 0 }
      return atheriaEchOuvrir(p, 'marche')
    })
    .then(Commands.literal('vendre').then(Commands.argument('prix', Arg.INTEGER.create(event)).executes(ctx => {
      var p = joueur(ctx)
      return p && atheriaEchAutorise(p) ? atheriaEchVendre(p, Arg.INTEGER.getResult(ctx, 'prix')) : 0
    })))
    .then(Commands.literal('acheter').then(Commands.argument('offre', Arg.INTEGER.create(event)).executes(ctx => {
      var p = joueur(ctx)
      return p && atheriaEchAutorise(p) ? atheriaEchAcheter(p, Arg.INTEGER.getResult(ctx, 'offre')) : 0
    })))
    .then(Commands.literal('retirer').then(Commands.argument('offre', Arg.INTEGER.create(event)).executes(ctx => {
      var p = joueur(ctx)
      return p && atheriaEchAutorise(p) ? atheriaEchRetirer(p, Arg.INTEGER.getResult(ctx, 'offre')) : 0
    })))
    .then(Commands.literal('encaisser').executes(ctx => {
      var p = joueur(ctx)
      return p && atheriaEchAutorise(p) ? atheriaEchEncaisser(p) : 0
    }))
    .then(Commands.literal('onglet').then(Commands.argument('nom', Arg.STRING.create(event)).executes(ctx => {
      var p = joueur(ctx)
      return p && atheriaEchAutorise(p) ? atheriaEchEnvoyer(p, String(Arg.STRING.getResult(ctx, 'nom')), '', false) : 0
    }))))

  // opérateurs : poser le tableau, l'ouvrir pour un joueur (dialogue de PNJ), compter les offres
  event.register(Commands.literal('atheria_echange').requires(src => src.hasPermission(2))
    .then(Commands.literal('tableau').then(Commands.argument('pos', Arg.BLOCK_POS.create(event)).executes(ctx => {
      var b = Arg.BLOCK_POS.getResult(ctx, 'pos'), t = new EchCompound()
      t.putInt('x', b.x); t.putInt('y', b.y); t.putInt('z', b.z)
      ctx.source.server.persistentData.put('atheria_echange_tableau', t)
      ctx.source.sendSystemMessage(Text.yellow('Tableau d\'échange posé en ' + b.x + ' ' + b.y + ' ' + b.z))
      return 1
    })))
    .then(Commands.literal('ouvrir').then(Commands.argument('joueur', Arg.PLAYER.create(event)).executes(ctx => atheriaEchOuvrir(Arg.PLAYER.getResult(ctx, 'joueur'), 'marche'))))
    .then(Commands.literal('expirer').executes(ctx => {
      var n = atheriaEchExpirer(ctx.source.server)
      ctx.source.sendSystemMessage(Text.yellow(n + ' offre(s) expirée(s)'))
      return 1
    }))
    .then(Commands.literal('etat').executes(ctx => {
      var d = atheriaEchDonnees(ctx.source.server)
      ctx.source.sendSystemMessage(Text.yellow(d.getList('offres', 10).size() + ' offres, ' + d.getCompound('caisses').getAllKeys().size() + ' caisses, tableau(x) : ' + JSON.stringify(atheriaEchTableaux(ctx.source.server))))
      return 1
    })))
})
