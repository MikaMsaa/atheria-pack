// Atheria - tableau d'échange de Longoni (lot de gameplay 2, Mika 27/11 : « commerce entre joueurs »).
// Un joueur met en vente ce qu'il a en main, à un prix en bons CAF ; un autre l'achète sur le tableau.
// Le vendeur est payé dans sa « caisse » du tableau, moins les frais de la PAF (10 %), et vient encaisser à Longoni.
// Une offre dure 7 jours ; ensuite l'objet retourne dans la caisse de son vendeur.
// Le tableau s'ouvre par un clic droit sur son bloc (ECHANGE.tableaux, ou /atheria_echange tableau x y z),
// ou par /echange à moins de 6 blocs de lui. Écran : mod atheria_hud, genre « echange ».
// Interdits : bons CAF, clés et badges de l'histoire, armes et accessoires réservés aux quêtes (atheria_exclusifs_quetes.js).
// Marché vivant (Mika 16/12, atheria_eco_marche.js) :
//  - chaque fiche montre le cours de l'objet (moyenne des vraies ventes) et sa tendance ; le prix conseillé est prérempli ;
//    une offre ne peut pas dépasser 3 fois le cours ; chaque vente fait bouger le cours ;
//  - DEMANDES : « je cherche 30 cartouches de 9 mm, 12 bons » ; les bons sont mis de côté au tableau ; celui qui a l'objet
//    le fournit d'un clic et touche la somme (moins les frais) ; l'objet attend l'acheteur dans sa caisse ;
//  - le tableau se consulte DE PARTOUT (/echange) : on peut acheter ou demander à distance, l'objet attend à Longoni ;
//    vendre, fournir et encaisser se font sur place ;
//  - les bonnes affaires et les objets de valeur sont annoncés à la radio ; qui cherche un objet est prévenu quand il arrive ;
//  - les nouvelles du tableau (vente, demande servie, offre expirée) attendent le joueur hors ligne jusqu'à sa connexion.
// Revue du 16/12 (fil de la sortie) :
//  - une offre expirée est retirée du tableau (elle y restait, et l'objet était rendu au vendeur toutes les heures) ;
//  - fournir une demande donne les vraies piles du vendeur, et seulement des exemplaires en bon état, sans enchantement
//    ni contenu (avant : des copies du premier exemplaire trouvé, composants compris) ;
//  - potions, livres enchantés et autres objets « variables » ne se demandent pas (on ne sait pas lequel on recevrait) ;
//  - les bons d'une demande annulée ou expirée reviennent à part (« echange_remboursement ») : ce n'est pas un revenu ;
//  - le plafond d'une offre suit le prix d'Eniy du moment ; les prix conseillés sont en bons du jour (cours × indice) ;
//  - seules les ventes entre joueurs qui ne sont pas alliés font bouger le cours (atheria_eco_regles.js) ;
//  - les messages radio envoient l'objet lui-même : le HUD 1.1.22 écrit son nom dans la langue du joueur.
var ECHANGE = {
  tableaux: [[2504, 65, -3118]], // marché gris de Longoni : mur sud du conteneur orange, sous l'auvent (fil de la carte, 30/11)
  rayon: 6,
  parJoueur: 6,
  total: 60,
  duree: 7 * 24 * 3600 * 1000,
  frais: 0.10,
  prixMin: 1,
  prixMax: 999,
  ecran: 10 * 60 * 1000,     // les boutons restent valables 10 minutes après l'ouverture
  plafondCours: 3,           // une offre ne dépasse pas 3 fois le cours de l'objet
  demandes: { parJoueur: 4, total: 40 },
  annonce: { valeur: 25, bonneAffaire: 0.8, delai: 10 * 60 * 1000 }
}
var ECHANGE_ANNONCE = { t: 0 }
var ECHANGE_INTERDITS = ['atheria:bon_caf', 'atheria:badge_somaco', 'atheria:cle_galeries', 'atheria:carte_citoyen', 'atheria:jeton_eniy']

var EchItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
var EchCompound = Java.loadClass('net.minecraft.nbt.CompoundTag')
var EchList = Java.loadClass('net.minecraft.nbt.ListTag')

function atheriaEchDonnees(server) {
  var d = server.persistentData.getCompound('atheria_echange')
  if (!d.contains('offres')) d.put('offres', new EchList())
  if (!d.contains('demandes')) d.put('demandes', new EchList())
  if (!d.contains('avis')) d.put('avis', new EchCompound())
  if (!d.contains('caisses')) d.put('caisses', new EchCompound())
  if (!d.contains('retours')) d.put('retours', new EchCompound())
  if (!d.contains('rembours')) d.put('rembours', new EchCompound())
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
  // pistolet prêté par la PAF pendant l'attaque de Longoni : repris à la fin, il se vendait 10 bons à la brocante (banc 25/12)
  if (/atheria_pret/.test('' + stack.getComponentsPatch())) return 'Cette arme est prêtée par la PAF : elle se rend, elle se vend pas.'
  if (typeof atheriaReserveQuetes == 'function' && atheriaReserveQuetes(stack)) return 'Cette pièce vient d\'une mission : la PAF veut pas qu\'elle change de main.'
  return ''
}

function atheriaEchNom(stack) {
  try { return String(stack.getHoverName().getString()) } catch (e) { return String(stack.id) }
}

// Le nom d'un objet dans un message radio : le serveur ne connaît que les noms anglais (« Iron Ingot »,
// « item.atheria.trousse_soins »). Il envoie donc l'objet lui-même, et le HUD du joueur (1.1.22) écrit son nom dans sa langue.
function atheriaEchNomRadio(server, tag) {
  try {
    var st = EchItemStack.parseOptional(server.registryAccess(), tag)
    if (st.isEmpty()) return 'objet'
    return '<<obj:' + (typeof atheriaObjetModele == 'function' ? atheriaObjetModele(st, server) : '{id:"' + String(st.id) + '",count:1}') + '>>'
  } catch (e) { return 'objet' }
}

function atheriaEchFrais(prix) { return Math.floor(prix * ECHANGE.frais) }

// ajoute n bons et des objets (liste de CompoundTag) à la caisse d'un joueur. rembours : ce sont ses propres bons qui
// reviennent (demande annulée ou restée sans réponse) ; ils sont comptés à part pour ne pas passer pour un gain dans le
// registre (l'indice des primes de traque et le bilan de session les prenaient pour un revenu).
function atheriaEchCrediter(d, uuid, bons, objet, rembours) {
  var cle = rembours ? 'rembours' : 'caisses', c = d.getCompound(cle)
  if (bons) c.putInt(uuid, c.getInt(uuid) + bons)
  d.put(cle, c)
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
      atheriaEchAvis(server, d, String(o.getString('v')), 'une de tes offres est restée 7 jours sans acheteur. L\'objet t\'attend dans ta caisse.')
      n++
    } else garde.add(o)
  }
  // Revue du 16/12 : cette ligne avait disparu. Sans elle l'offre expirée restait au tableau : l'objet était rendu au
  // vendeur toutes les heures (duplication) et restait achetable.
  if (n) d.put('offres', garde)
  var ld = d.getList('demandes', 10), gd = new EchList(), nd = 0
  for (var i = 0; i < ld.size(); i++) {
    var q = ld.getCompound(i)
    if (maintenant - q.getLong('date') > ECHANGE.duree) {
      atheriaEchCrediter(d, String(q.getString('a')), q.getInt('prix'), null, true)
      atheriaEchAvis(server, d, String(q.getString('a')), 'personne n\'a fourni ta demande en 7 jours. Tes ' + q.getInt('prix') + ' bons t\'attendent dans ta caisse.')
      nd++
    } else gd.add(q)
  }
  if (nd) d.put('demandes', gd)
  if (n || nd) atheriaEchSauver(server, d)
  return n + nd
}

// une nouvelle du tableau : tout de suite à la radio si le joueur est là, sinon à sa prochaine connexion
function atheriaEchAvis(server, d, uuid, texte) {
  var v = server.getPlayerList().getPlayer(Java.loadClass('java.util.UUID').fromString(uuid))
  if (v) { atheriaHudRadio(v, 'contrats', texte, 'Tableau de Longoni :'); return }
  var a = d.getCompound('avis'), l = a.getList(uuid, 8)
  l.add(Java.loadClass('net.minecraft.nbt.StringTag').valueOf(texte))
  while (l.size() > 8) l.remove(0)
  a.put(uuid, l)
  d.put('avis', a)
}

// cours d'un lot (atheria_eco_marche.js) : [clé, cours de l'unité, prix conseillé du lot, tendance]
// en bons du jour : le cours (bons constants) × l'indice de la monnaie. Un objet sans cours : 0 partout (prix libre).
function atheriaEchUnite(server, cle, etat) { return typeof atheriaCours == 'function' ? atheriaCours(server, cle, etat) * atheriaIndiceMonnaie(server) : 0 }
function atheriaEchCours(server, stack) {
  if (typeof atheriaCours != 'function') return ['', 0, 0, 0]
  var cle = atheriaCleObjet(stack), u = atheriaEchUnite(server, cle) * atheriaUsure(stack)
  if (!(u > 0)) return [cle, 0, 0, 0]
  return [cle, u, Math.max(1, Math.round(u * stack.getCount())), atheriaCoursTendance(server, cle)]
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
    var st = EchItemStack.parseOptional(server.registryAccess(), o.getCompound('o')), c = atheriaEchCours(server, st)
    // [id, objet (SNBT), nom, nombre, prix, vendeur, c'est le mien, heures restantes, prix conseillé (cours), tendance]
    offres.push([o.getInt('id'), String(o.getCompound('o').toString()), String(o.getString('nom')), o.getCompound('o').getInt('count') || 1,
      o.getInt('prix'), String(o.getString('n')), mien, Math.ceil(reste / 3600000), c[2], c[3]])
  }
  // demandes : [id, objet (SNBT, le nombre voulu), nom, nombre, prix, acheteur, c'est la mienne, heures restantes,
  //  j'en ai assez pour la fournir, prix conseillé]
  var ld = d.getList('demandes', 10), demandes = [], mesDemandes = 0
  for (var i = 0; i < ld.size(); i++) {
    var q = ld.getCompound(i), mienne = String(q.getString('a')) == moi
    if (mienne) mesDemandes++
    var cle = String(q.getString('cle')), n = q.getInt('n'), reste = Math.max(0, ECHANGE.duree - (Date.now() - q.getLong('date')))
    var u = atheriaEchUnite(server, cle)
    demandes.push([q.getInt('id'), String(q.getCompound('o').toString()), String(q.getString('nom')), n, q.getInt('prix'), String(q.getString('nn')), mienne,
      Math.ceil(reste / 3600000), !mienne && atheriaEchPossede(p, cle) >= n, u > 0 ? Math.max(1, Math.round(u * n)) : 0])
  }
  demandes.reverse()
  offres.reverse() // les plus récentes en haut
  var main = p.mainHandItem, enMain = null
  if (!main.isEmpty()) {
    var interdit = atheriaEchInterdit(main), cm = atheriaEchCours(server, main)
    // ... [4] prix conseillé (cours du lot), [5] prix maximum, [6] tendance
    enMain = [String(main.save(server.registryAccess()).toString()), atheriaEchNom(main), main.getCount(), interdit, cm[2], atheriaEchPlafond(server, main), cm[3]]
  }
  var retours = d.getCompound('retours').getList(moi, 10).size()
  atheriaHud(p, { t: 'ecran', genre: 'echange', json: JSON.stringify({
    onglet: onglet || 'marche',
    solde: atheriaCompter(p, 'atheria:bon_caf'),
    offres: offres,
    miennes: miennes, max: ECHANGE.parJoueur, plein: l.size() >= ECHANGE.total,
    main: enMain,
    caisse: d.getCompound('caisses').getInt(moi) + d.getCompound('rembours').getInt(moi), retours: retours,
    demandes: demandes, mesDemandes: mesDemandes, maxDemandes: ECHANGE.demandes.parJoueur,
    catalogue: atheriaEchCatalogue(server),
    loin: !atheriaEchPresDuTableau(p),
    frais: Math.round(ECHANGE.frais * 100), prixMin: ECHANGE.prixMin, prixMax: ECHANGE.prixMax,
    message: message || '', ok: !!ok
  }) })
  return 1
}

// 25/12 : rend un objet complet (avec ses composants). Ce qui ne rentre pas dans le sac tombe aux pieds du joueur et LUI
// SEUL peut le ramasser, comme avec /give. Avant (p.give), sac plein, l'achat ou l'offre reprise tombait au sol sans un
// mot et n'importe qui pouvait le prendre au bout de 2 s, à l'endroit le plus fréquenté de l'île.
function atheriaEchDonner(p, objet) {
  if (p.getInventory().add(objet) && objet.isEmpty()) return true
  var e = p.drop(objet, false)
  if (!e) return true
  e.setNoPickUpDelay(); e.setTarget(p.getGameProfile().getId())
  // posé à ses pieds, sans élan (drop le lançait 3 blocs devant lui)
  e.setPos(p.x, p.y, p.z); e.setMotion(0, 0, 0)
  // redit toutes les 15 s tant que l'objet est au sol : le premier message part sous l'écran du tableau, encore ouvert
  var redire = () => {
    if (!e.isAlive() || p.hasDisconnected()) return
    atheriaHudAction(p, 'minecraft:chest', 'Sac plein : ton objet est à tes pieds, toi seul peux le ramasser. Fais de la place avant 5 minutes.', 'ambre')
    p.server.scheduleInTicks(300, redire)
  }
  redire()
  return false
}

function atheriaEchOuvrir(p, onglet) {
  atheriaEchExpirer(p.server)
  p.persistentData.putLong('atheria_echange_ecran', Date.now())
  // quête « Le marché gris » (chapitre 1, visite de Longoni) : avoir ouvert le tableau une fois
  if (!p.tags.contains('q_ch1_tableau')) p.addTag('q_ch1_tableau')
  return atheriaEchEnvoyer(p, onglet, '', false)
}

// les boutons de l'écran : peu après l'avoir ouvert ; vendre, fournir et encaisser seulement près du tableau
function atheriaEchAutorise(p, deLoin) {
  var t = p.persistentData.getLong('atheria_echange_ecran')
  // 25/12 : chaque action acceptée relance les 10 minutes (elles ne partaient que de l'ouverture : après 10 minutes passées
  // à lire les offres, le clic suivant fermait l'écran sans un mot)
  if (t && Date.now() - t <= ECHANGE.ecran && (deLoin || atheriaEchPresDuTableau(p))) { p.persistentData.putLong('atheria_echange_ecran', Date.now()); return true }
  if (t && Date.now() - t <= ECHANGE.ecran) { atheriaEchEnvoyer(p, null, 'Ça, ça se fait sur place, au tableau de Longoni.', false); return false }
  atheriaHud(p, { t: 'ecran', genre: 'fermer' })
  atheriaHudAction(p, 'minecraft:oak_sign', 'Le tableau s\'est refermé après 10 minutes sans action. Rouvre-le.', 'ambre')
  return false
}

// combien d'exemplaires « standard » de cet objet le joueur porte : en bon état, sans enchantement, nom ni contenu
// (atheriaObjetStandard). Revue du 16/12 : fournir une demande prenait les premiers exemplaires venus, épée enchantée
// ou sac plein compris, et en donnait à l'acheteur des copies du premier (objets dupliqués avec leurs composants).
function atheriaEchPossede(p, cle) {
  var inv = p.inventory, n = 0
  for (var i = 0; i < inv.getContainerSize(); i++) {
    var st = inv.getItem(i)
    if (!st.isEmpty() && atheriaCleObjet(st) == cle && atheriaObjetStandard(st)) n += st.getCount()
  }
  return n
}
// retire n exemplaires standard et renvoie les piles réellement retirées (ce sont elles qui changent de main)
function atheriaEchPrendre(p, cle, n) {
  var inv = p.inventory, reste = n, piles = []
  for (var i = 0; i < inv.getContainerSize() && reste > 0; i++) {
    var st = inv.getItem(i)
    if (st.isEmpty() || atheriaCleObjet(st) != cle || !atheriaObjetStandard(st)) continue
    var k = Math.min(reste, st.getCount())
    piles.push(st.split(k))
    reste -= k
  }
  inv.setChanged()
  return piles
}

// prix maximum d'un lot : 3 fois son cours (et pas plus de 2 fois le prix d'Eniy s'il le vend) ; 0 = pas de plafond
function atheriaEchPlafond(server, stack) {
  var c = atheriaEchCours(server, stack), plafond = c[1] > 0 ? Math.max(2, Math.ceil(c[1] * stack.getCount() * ECHANGE.plafondCours)) : 0
  var eniy = typeof atheriaEcoPrixMaxEchange === 'function' ? atheriaEcoPrixMaxEchange(stack, server) : 0
  if (eniy > 0) plafond = plafond > 0 ? Math.min(plafond, Math.max(eniy, Math.ceil(c[1] * stack.getCount() * 2))) : eniy
  return Math.min(ECHANGE.prixMax, plafond || ECHANGE.prixMax)
}

// ce qu'on peut demander : les objets déjà échangés (cours connu) et ceux d'Eniy, les plus vendus d'abord
// [clé, objet (SNBT, 1 exemplaire), cours de l'unité, tendance]
function atheriaEchCatalogue(server) {
  if (typeof atheriaCoursEtat != 'function') return []
  var e = atheriaCoursEtat(server), out = []
  Object.keys(e.c).filter(k => e.c[k].ex && !atheriaCleVariable(k) && atheriaCours(server, k, e) > 0).sort((a, b) => (e.c[b].v || 0) - (e.c[a].v || 0)).slice(0, 30).forEach(k => {
    out.push([k, e.c[k].ex, Math.round(atheriaEchUnite(server, k, e) * 100) / 100, atheriaCoursTendance(server, k, e)])
  })
  // tant que peu de choses ont été vendues, le catalogue se complète avec l'essentiel de la survie
  for (var i = 0; i < ECHANGE_ESSENTIEL.length && out.length < 18; i++) {
    var k2 = ECHANGE_ESSENTIEL[i]
    if (out.some(r => r[0] == k2) || !atheriaValeurRef(k2)) continue
    out.push([k2, '{id:"' + k2 + '",count:1}', Math.round(atheriaEchUnite(server, k2, e) * 100) / 100, atheriaCoursTendance(server, k2, e)])
  }
  return out
}
var ECHANGE_ESSENTIEL = ['atheria:ration', 'atheria:bidon_essence', 'atheria:trousse_soins', 'firstaid:bandage', 'firstaid:morphine', 'atheria:antifongique',
  'tacz_tactical_breaching:frag_grenade', 'minecraft:iron_ingot', 'minecraft:gold_ingot', 'minecraft:diamond', 'minecraft:coal', 'minecraft:gunpowder',
  'minecraft:leather', 'minecraft:cooked_beef', 'minecraft:iron_chestplate', 'comforts:sleeping_bag_brown', 'atheria:fusee_eclairante', 'minecraft:ender_chest']

function atheriaEchVendre(p, prix) {
  var server = p.server, main = p.mainHandItem
  prix = Math.floor(prix)
  if (main.isEmpty()) return atheriaEchEnvoyer(p, 'miennes', 'Prends en main ce que tu veux vendre.', false)
  var interdit = atheriaEchInterdit(main)
  if (interdit) return atheriaEchEnvoyer(p, 'miennes', interdit, false)
  if (prix < ECHANGE.prixMin || prix > ECHANGE.prixMax) return atheriaEchEnvoyer(p, 'miennes', 'Prix entre ' + ECHANGE.prixMin + ' et ' + ECHANGE.prixMax + ' bons.', false)
  // plafond : 3 fois le cours du lot, et pas plus de 2 fois le prix d'Eniy pour ce qu'il vend
  var plafond = atheriaEchPlafond(server, main)
  if (prix > plafond) return atheriaEchEnvoyer(p, 'miennes', 'Trop cher : ' + plafond + ' bons au plus pour ce lot.', false)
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
  atheriaEchAnnoncer(p, o, n, prix)
  return atheriaEchEnvoyer(p, 'miennes', 'Offre affichée à ' + prix + ' bons. Tu toucheras ' + (prix - atheriaEchFrais(prix)) + ' bons après les frais de la PAF.', true)
}

// qui cherche cet objet est prévenu ; une bonne affaire ou un objet de valeur passe à la radio (une fois toutes les 10 min)
function atheriaEchAnnoncer(p, o, n, prix) {
  var server = p.server, st = EchItemStack.parseOptional(server.registryAccess(), o.getCompound('o')), c = atheriaEchCours(server, st), nom = String(o.getString('nom'))
  var d = atheriaEchDonnees(server), ld = d.getList('demandes', 10), prevenus = {}, nomRadio = atheriaEchNomRadio(server, o.getCompound('o'))
  for (var i = 0; i < ld.size(); i++) {
    var q = ld.getCompound(i), a = String(q.getString('a'))
    if (String(q.getString('cle')) != c[0] || prevenus[a] || a == atheriaUuid(p)) continue
    prevenus[a] = 1
    atheriaEchAvis(server, d, a, 'quelqu\'un vend ce que tu cherches : ' + nomRadio + (n > 1 ? ' ×' + n : '') + ', ' + prix + ' bons.')
  }
  atheriaEchSauver(server, d)
  if (c[2] <= 0 || Date.now() - ECHANGE_ANNONCE.t < ECHANGE.annonce.delai) return
  var affaire = prix <= c[2] * ECHANGE.annonce.bonneAffaire && c[2] >= 5
  if (!affaire && c[2] < ECHANGE.annonce.valeur) return
  ECHANGE_ANNONCE.t = Date.now()
  var suite = (n > 1 ? ' ×' + n : '') + ' à ' + prix + ' bons' + (affaire ? ' (ça vaut ' + c[2] + ')' : '') + '. Le tableau se consulte de partout.', debut = affaire ? 'bonne affaire : ' : 'nouvelle offre : '
  server.players.forEach(v => atheriaHud(v, { t: 'radio', src: 'contrats', texte: debut + nomRadio + suite, accent: 'Tableau de Longoni :', tous: true }))
  if (typeof atheriaDiscord === 'function') atheriaDiscord(D => D.radio('contrats', 'Tableau de Longoni :', debut + nom + suite))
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
  var loin = !atheriaEchPresDuTableau(p)
  if (loin) { atheriaEchCrediter(d, atheriaUuid(p), 0, o.getCompound('o')); atheriaEchSauver(server, d) }
  else atheriaEchDonner(p, objet)
  if (typeof atheriaCoursNoter == 'function') atheriaCoursNoter(server, { cle: atheriaCleObjet(objet), prix: prix, objet: objet, source: 'tableau', vendeur: String(o.getString('n')), acheteur: p.username })
  console.info('[Atheria échange] ' + p.username + ' achète l\'offre ' + id + ' (' + nom + ') à ' + String(o.getString('n')) + ' pour ' + prix + ' bons')
  atheriaEchAvis(server, d, vendeur, p.username + ' a acheté ton offre (' + atheriaEchNomRadio(server, o.getCompound('o')) + ') à ' + prix + ' bons. ' + (prix - atheriaEchFrais(prix)) + ' bons t\'attendent dans ta caisse, à Longoni.')
  atheriaEchSauver(server, d)
  return atheriaEchEnvoyer(p, 'marche', 'Marché conclu pour ' + prix + ' bons.' + (loin ? ' Ton achat t\'attend dans ta caisse, à Longoni.' : ''), true)
}

// « je cherche » : n exemplaires de l'objet (clé du catalogue), prix total ; les bons sont mis de côté au tableau
function atheriaEchChercher(p, cle, n, prix) {
  var server = p.server, d = atheriaEchDonnees(server), moi = atheriaUuid(p), ld = d.getList('demandes', 10)
  var cat = atheriaCleVariable(cle) ? null : atheriaEchCatalogue(server).filter(x => x[0] == cle)[0]
  if (!cat) return atheriaEchEnvoyer(p, 'demandes', 'Cet objet n\'est pas au catalogue du tableau.', false)
  n = Math.max(1, Math.min(64, Math.floor(n))); prix = Math.floor(prix)
  if (prix < ECHANGE.prixMin || prix > ECHANGE.prixMax) return atheriaEchEnvoyer(p, 'demandes', 'Prix entre ' + ECHANGE.prixMin + ' et ' + ECHANGE.prixMax + ' bons.', false)
  var mes = 0
  for (var i = 0; i < ld.size(); i++) if (String(ld.getCompound(i).getString('a')) == moi) mes++
  if (mes >= ECHANGE.demandes.parJoueur) return atheriaEchEnvoyer(p, 'demandes', 'Tu as déjà ' + ECHANGE.demandes.parJoueur + ' demandes. Annule-en une d\'abord.', false)
  if (ld.size() >= ECHANGE.demandes.total) return atheriaEchEnvoyer(p, 'demandes', 'Le tableau des demandes est plein. Reviens plus tard.', false)
  var dispo = atheriaCompter(p, 'atheria:bon_caf')
  if (dispo < prix) return atheriaEchEnvoyer(p, 'demandes', 'Il te manque ' + (prix - dispo) + ' bons pour mettre cette somme de côté.', false)
  if (atheriaRetirer(p, 'atheria:bon_caf', prix) !== prix) return atheriaEchEnvoyer(p, 'demandes', 'Paiement refusé.', false)
  var modele = Java.loadClass('net.minecraft.nbt.TagParser').parseTag(cat[1])
  modele.putInt('count', n)
  var q = new EchCompound(), id = d.getInt('suivant') + 1
  d.putInt('suivant', id)
  q.putInt('id', id); q.putString('a', moi); q.putString('nn', p.username); q.putString('cle', cle)
  q.putString('nom', atheriaEchNom(EchItemStack.parseOptional(server.registryAccess(), modele)))
  q.putInt('n', n); q.putInt('prix', prix); q.putLong('date', Date.now()); q.put('o', modele)
  ld.add(q)
  d.put('demandes', ld)
  atheriaEchSauver(server, d)
  atheriaEcoNoter(p, 'echange_demande', -prix)
  console.info('[Atheria échange] ' + p.username + ' cherche ' + n + ' x ' + cle + ' pour ' + prix + ' bons (demande ' + id + ')')
  // ceux qui ont l'objet sur eux et sont connectés sont prévenus
  server.players.forEach(v => { if (String(atheriaUuid(v)) != moi && atheriaEchPossede(v, cle) >= n) atheriaHudRadio(v, 'contrats', p.username + ' cherche ce que tu portes : ' + atheriaEchNomRadio(server, modele) + (n > 1 ? ' ×' + n : '') + ' pour ' + prix + ' bons.', 'Tableau de Longoni :') })
  return atheriaEchEnvoyer(p, 'demandes', 'Demande affichée. Tes ' + prix + ' bons sont mis de côté au tableau.', true)
}

function atheriaEchFournir(p, id) {
  var server = p.server, d = atheriaEchDonnees(server), ld = d.getList('demandes', 10), k = -1
  for (var i = 0; i < ld.size(); i++) if (ld.getCompound(i).getInt('id') == id) k = i
  if (k < 0) return atheriaEchEnvoyer(p, 'demandes', 'Quelqu\'un a été plus rapide : la demande est plus là.', false)
  var q = ld.getCompound(k), cle = String(q.getString('cle')), n = q.getInt('n'), prix = q.getInt('prix'), acheteur = String(q.getString('a'))
  if (acheteur == atheriaUuid(p)) return atheriaEchEnvoyer(p, 'demandes', 'C\'est ta propre demande.', false)
  if (atheriaEchPossede(p, cle) < n) return atheriaEchEnvoyer(p, 'demandes', 'Il te faut ' + n + ' exemplaires en bon état, sans enchantement ni contenu, sur toi.', false)
  // les vraies piles du vendeur partent dans la caisse de l'acheteur
  var piles = atheriaEchPrendre(p, cle, n), pris = 0
  piles.forEach(st => { pris += st.getCount() })
  if (pris < n) { piles.forEach(st => atheriaEchDonner(p, st)); return atheriaEchEnvoyer(p, 'demandes', 'Il te faut ' + n + ' exemplaires en bon état sur toi.', false) }
  ld.remove(k)
  d.put('demandes', ld)
  piles.forEach(st => atheriaEchCrediter(d, acheteur, 0, st.save(server.registryAccess())))
  var net = prix - atheriaEchFrais(prix)
  atheriaEchAvis(server, d, acheteur, p.username + ' a fourni ta demande (' + atheriaEchNomRadio(server, q.getCompound('o')) + (n > 1 ? ' ×' + n : '') + '). Ça t\'attend dans ta caisse, à Longoni.')
  atheriaEchSauver(server, d)
  atheriaEcoDonner(p, net, 'echange_vente')
  if (typeof atheriaCoursNoter == 'function') atheriaCoursNoter(server, { cle: cle, prix: prix, n: n, objet: piles[0], source: 'demande', vendeur: p.username, acheteur: String(q.getString('nn')) })
  console.info('[Atheria échange] ' + p.username + ' fournit la demande ' + id + ' (' + n + ' x ' + cle + ') pour ' + prix + ' bons')
  return atheriaEchEnvoyer(p, 'demandes', 'Marché conclu : ' + net + ' bons pour toi, après les frais de la PAF.', true)
}

function atheriaEchAnnuler(p, id) {
  var server = p.server, d = atheriaEchDonnees(server), ld = d.getList('demandes', 10), k = -1
  for (var i = 0; i < ld.size(); i++) if (ld.getCompound(i).getInt('id') == id && String(ld.getCompound(i).getString('a')) == atheriaUuid(p)) k = i
  if (k < 0) return atheriaEchEnvoyer(p, 'demandes', 'Cette demande n\'est plus sur le tableau.', false)
  var prix = ld.getCompound(k).getInt('prix')
  ld.remove(k)
  d.put('demandes', ld)
  atheriaEchCrediter(d, atheriaUuid(p), prix, null, true)
  atheriaEchSauver(server, d)
  return atheriaEchEnvoyer(p, 'demandes', 'Demande annulée. Tes ' + prix + ' bons t\'attendent dans ta caisse.', true)
}

function atheriaEchRetirer(p, id) {
  var server = p.server, d = atheriaEchDonnees(server), t = atheriaEchOffre(d, id)
  if (!t || String(t[1].getString('v')) != atheriaUuid(p)) return atheriaEchEnvoyer(p, 'miennes', 'Cette offre n\'est plus sur le tableau.', false)
  var l = d.getList('offres', 10)
  l.remove(t[0])
  d.put('offres', l)
  atheriaEchSauver(server, d)
  atheriaEchDonner(p, EchItemStack.parseOptional(server.registryAccess(), t[1].getCompound('o')))
  return atheriaEchEnvoyer(p, 'miennes', 'Tu reprends ton offre.', true)
}

function atheriaEchEncaisser(p) {
  var server = p.server, d = atheriaEchDonnees(server), moi = atheriaUuid(p)
  var c = d.getCompound('caisses'), ventes = c.getInt(moi), rb = d.getCompound('rembours'), rendus = rb.getInt(moi), bons = ventes + rendus
  var r = d.getCompound('retours'), l = r.getList(moi, 10)
  if (bons <= 0 && l.size() == 0) return atheriaEchEnvoyer(p, 'miennes', 'Ta caisse est vide.', false)
  c.remove(moi); r.remove(moi); rb.remove(moi)
  d.put('caisses', c); d.put('retours', r); d.put('rembours', rb)
  atheriaEchSauver(server, d)
  if (bons > 0) p.server.runCommandSilent('give ' + p.username + ' atheria:bon_caf ' + bons)
  if (typeof atheriaEcoNoter === 'function') {
    if (ventes > 0) atheriaEcoNoter(p, 'echange_vente', ventes)
    if (rendus > 0) atheriaEcoNoter(p, 'echange_remboursement', rendus)
  }
  for (var i = 0; i < l.size(); i++) atheriaEchDonner(p, EchItemStack.parseOptional(server.registryAccess(), l.getCompound(i)))
  var texte = 'Tu encaisses ' + (bons > 0 ? bons + ' bons' : '') + (bons > 0 && l.size() ? ' et ' : '') + (l.size() ? l.size() + ' objet' + (l.size() > 1 ? 's' : '') : '') + '.'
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
  var bons = d.getCompound('caisses').getInt(moi) + d.getCompound('rembours').getInt(moi), n = d.getCompound('retours').getList(moi, 10).size()
  var avis = d.getCompound('avis').getList(moi, 8), lignes = []
  for (var i = 0; i < avis.size(); i++) lignes.push(String(avis.getString(i)))
  if (lignes.length) { var a = d.getCompound('avis'); a.remove(moi); d.put('avis', a); atheriaEchSauver(p.server, d) }
  lignes.forEach((l, i) => p.server.scheduleInTicks(160 + i * 100, () => atheriaHudRadio(p, 'contrats', l, 'Tableau de Longoni :')))
  if (bons > 0 || n > 0) p.server.scheduleInTicks(200 + lignes.length * 100, () => atheriaHudRadio(p, 'contrats', 'ta caisse t\'attend à Longoni : ' + (bons > 0 ? bons + ' bons' : '') + (bons > 0 && n ? ' et ' : '') + (n ? n + ' objet' + (n > 1 ? 's' : '') : '') + '.', 'Tableau de Longoni :'))
})

ServerEvents.commandRegistry(event => {
  var { commands: Commands, arguments: Arg } = event
  var joueur = ctx => ctx.source.player
  event.register(Commands.literal('echange')
    .executes(ctx => {
      var p = joueur(ctx)
      if (!p) return 0
      // de partout : on consulte, on achète et on demande ; l'objet attend à Longoni
      return atheriaEchOuvrir(p, 'marche')
    })
    .then(Commands.literal('vendre').then(Commands.argument('prix', Arg.INTEGER.create(event)).executes(ctx => {
      var p = joueur(ctx)
      return p && atheriaEchAutorise(p) ? atheriaEchVendre(p, Arg.INTEGER.getResult(ctx, 'prix')) : 0
    })))
    .then(Commands.literal('acheter').then(Commands.argument('offre', Arg.INTEGER.create(event)).executes(ctx => {
      var p = joueur(ctx)
      return p && atheriaEchAutorise(p, true) ? atheriaEchAcheter(p, Arg.INTEGER.getResult(ctx, 'offre')) : 0
    })))
    .then(Commands.literal('retirer').then(Commands.argument('offre', Arg.INTEGER.create(event)).executes(ctx => {
      var p = joueur(ctx)
      return p && atheriaEchAutorise(p) ? atheriaEchRetirer(p, Arg.INTEGER.getResult(ctx, 'offre')) : 0
    })))
    .then(Commands.literal('chercher').then(Commands.argument('cle', Arg.STRING.create(event)).then(Commands.argument('nombre', Arg.INTEGER.create(event))
      .then(Commands.argument('prix', Arg.INTEGER.create(event)).executes(ctx => {
        var p = joueur(ctx)
        return p && atheriaEchAutorise(p, true) ? atheriaEchChercher(p, String(Arg.STRING.getResult(ctx, 'cle')), Arg.INTEGER.getResult(ctx, 'nombre'), Arg.INTEGER.getResult(ctx, 'prix')) : 0
      })))))
    .then(Commands.literal('fournir').then(Commands.argument('demande', Arg.INTEGER.create(event)).executes(ctx => {
      var p = joueur(ctx)
      return p && atheriaEchAutorise(p) ? atheriaEchFournir(p, Arg.INTEGER.getResult(ctx, 'demande')) : 0
    })))
    .then(Commands.literal('annuler').then(Commands.argument('demande', Arg.INTEGER.create(event)).executes(ctx => {
      var p = joueur(ctx)
      return p && atheriaEchAutorise(p, true) ? atheriaEchAnnuler(p, Arg.INTEGER.getResult(ctx, 'demande')) : 0
    })))
    .then(Commands.literal('encaisser').executes(ctx => {
      var p = joueur(ctx)
      return p && atheriaEchAutorise(p) ? atheriaEchEncaisser(p) : 0
    }))
    .then(Commands.literal('onglet').then(Commands.argument('nom', Arg.STRING.create(event)).executes(ctx => {
      var p = joueur(ctx)
      return p && atheriaEchAutorise(p, true) ? atheriaEchEnvoyer(p, String(Arg.STRING.getResult(ctx, 'nom')), '', false) : 0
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
