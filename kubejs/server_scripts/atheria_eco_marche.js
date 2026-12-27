// Atheria - le marché vivant (Mika 16/12 : « revoir l'économie dynamique, la pousser au maximum, en prenant tout en compte :
// se retrouver pour marchander, lisibilité du HUD, gestion des stocks, facilité à se procurer les objets sans passer par le
// shop (coffres, fabrication, minerais), valeur des objets du marché ; digne des meilleurs systèmes »).
// Inspirations : la valeur de base d'EVE Online (prix de référence calculé), le cours des transactions de l'hôtel des ventes
// d'Albion et du Grand Exchange d'OSRS (moyenne des ventes réelles, bornée autour de la valeur), la brocante des marchands de
// Tarkov (ils rachètent n'importe quoi bien en dessous du cours et le revendent au-dessus : la marge détruit des bons).
//
// 1. VALEUR DE RÉFÉRENCE (atheria_eco_valeurs.js, généré) : pour chaque objet, le moins cher entre le ramasser (matière
//    première réglée), le fabriquer (vraies recettes du jeu, ingrédients au prix du marché, +15 % pour l'atelier) et le
//    trouver (rareté dans les 30 713 coffres de la carte, × utilité : armes ×4, protections ×2,5, soins ×2, bric-à-brac ×0,3).
// 2. COURS (atheriaCours) : il part de la valeur de référence et suit les vraies ventes entre joueurs (tableau d'échange,
//    brocante), entre 0,5 et 3 fois la valeur. Tendance (▲ ▼) : cours du jour face à celui d'il y a 3 jours.
// 3. INDICE DE LA MONNAIE (atheriaIndiceMonnaie) : quand le joueur médian gagne beaucoup de bons en 7 jours, les prix d'Eniy montent
//    (racine du rapport, 0,85 à 1,6) : les bons gardent leur valeur même quand l'argent coule à flots.
// 4. BROCANTE D'ENIY : il rachète presque tout ce qu'on lui tend (40 % du cours, rachat dégressif de la semaine compris)
//    et le revend à 115 % du cours : un objet trouvé en double sert à un autre, et la marge sort des bons du jeu.
// Les règles chiffrées (bornes, garde-fous contre la manipulation, couloir des prix) sont dans atheria_eco_regles.js (ECOR),
// en fonctions pures que le simulateur rejoue. Ce fichier-ci fait le lien avec le jeu.
var MARCHE_ECO = {
  brocante: { max: 30, duree: 7 * 86400000, minLot: 1, plafondSemaine: 150 }
}
// objets dont l'identifiant ne dit pas ce qu'ils sont (une potion de soin et une fiole d'eau, un livre Tranchant V et un
// livre sans intérêt) : pas de cours, pas de brocante, pas de demande au tableau ; ils se vendent au tableau à prix libre
var MARCHE_VARIABLES = ['minecraft:potion', 'minecraft:splash_potion', 'minecraft:lingering_potion', 'minecraft:tipped_arrow', 'minecraft:enchanted_book',
  'minecraft:suspicious_stew', 'minecraft:written_book', 'minecraft:filled_map', 'minecraft:firework_rocket', 'minecraft:firework_star',
  'minecraft:player_head', 'minecraft:goat_horn', 'minecraft:ominous_bottle']

// ---------------------------------------------------------------- clé et valeur d'un objet
// tacz:ammo{tacz:9mm}, tacz:modern_kinetic_gun{tacz:ak47}… ; sinon l'identifiant ; « {*} » pour un objet variable
function atheriaCleObjet(stack) {
  try {
    var id = String(stack.id)
    if (id.indexOf('tacz:') == 0) {
      var m = ('' + stack.getComponentsPatch()).match(/(GunId|AmmoId|AttachmentId)[^a-z]*"?([a-z0-9_]+:[a-z0-9_\/.]+)/)
      if (m) return id + '{' + m[2] + '}'
    }
    if (MARCHE_VARIABLES.indexOf(id) >= 0) return id + '{*}'
    return id
  } catch (e) { return String(stack.id) }
}
function atheriaCleVariable(cle) { return String(cle).indexOf('{*}') > 0 }
function atheriaValeurRef(cle) {
  if (typeof ATHERIA_VALEURS == 'undefined') return 0
  var v = ATHERIA_VALEURS[cle]
  return v ? v[0] : 0
}
// usure : un objet abîmé vaut moins (au moins 20 % de sa valeur)
function atheriaUsure(stack) {
  try {
    if (!stack.isDamageableItem() || stack.getMaxDamage() <= 0) return 1
    return Math.max(0.2, 1 - stack.getDamageValue() / stack.getMaxDamage())
  } catch (e) { return 1 }
}
// objet « standard » : en bon état et sans rien de particulier (ni enchantement, ni nom, ni contenu). Les objets TaCZ
// portent toujours des données (calibre, chargeur) : seul leur état compte. Sert à savoir si une vente dit quelque chose
// du cours, et quels exemplaires peuvent servir une demande du tableau.
function atheriaObjetStandard(stack) {
  try {
    if (atheriaUsure(stack) < 0.999) return false
    if (String(stack.id).indexOf('tacz:') == 0) return true
    return stack.getComponentsPatch().isEmpty()
  } catch (e) { return false }
}
// SNBT d'un exemplaire neutre, pour l'icône du catalogue : jamais le contenu ni les enchantements de l'objet vendu
function atheriaObjetModele(stack, server) {
  try {
    if (String(stack.id).indexOf('tacz:') != 0) return '{id:"' + String(stack.id) + '",count:1}'
    var t = stack.save(server.registryAccess()); t.putInt('count', 1)
    return String(t.toString())
  } catch (e) { return '{id:"' + String(stack.id) + '",count:1}' }
}

// ---------------------------------------------------------------- cours
// l'état est gardé en mémoire (avant : relu et redécodé à chaque prix affiché, une fois par article et par lot)
var MARCHE_CACHE = { e: null }
function atheriaCoursEtat(server) {
  if (MARCHE_CACHE.e) return MARCHE_CACHE.e
  var e = null
  try { e = JSON.parse(String(server.persistentData.getString('atheria_cours') || '')) } catch (x) {}
  if (!e || !e.c || e.v != 2) e = { v: 2, c: {}, monnaie: null, p: { j: 0, t: {}, k: {} } }   // v2 : cours en bons constants
  if (!e.p) e.p = { j: 0, t: {}, k: {} }
  MARCHE_CACHE.e = e
  return e
}
function atheriaCoursEcrire(server, e) { MARCHE_CACHE.e = e; server.persistentData.putString('atheria_cours', JSON.stringify(e)) }
function atheriaJourEco() { return Math.floor((Date.now() + 4 * 3600 * 1000) / 86400000) }

// cours d'une unité, en bons constants (nombre à virgule) ; 0 si l'objet n'a ni valeur ni assez de ventes
function atheriaCours(server, cle, etat) {
  var e = etat || atheriaCoursEtat(server)
  return ECOR.cours(e.c[cle], atheriaValeurRef(cle), atheriaJourEco())
}
// -1 en baisse, 0 stable, 1 en hausse (±8 % sur 3 jours)
function atheriaCoursTendance(server, cle, etat) {
  var e = etat || atheriaCoursEtat(server), j = atheriaJourEco()
  return ECOR.tendance(e.c[cle], ECOR.cours(e.c[cle], atheriaValeurRef(cle), j), j)
}
// deux joueurs liés (même alliance, ou anciens alliés de moins de 7 jours) : leurs ventes ne font pas le cours
function atheriaEcoLies(server, nomA, nomB) {
  try {
    var a = server.getPlayerList().getPlayerByName(nomA), b = server.getPlayerList().getPlayerByName(nomB)
    if (a && b && typeof atheriaMemeAlliance == 'function' && atheriaMemeAlliance(a, b)) return true
    if (typeof atheriaTraqueEtat == 'function') {
      var t = atheriaTraqueEtat(server), ma = t.equipes[nomA], mb = t.equipes[nomB]
      if (ma && mb && ma.id && ma.id == mb.id) return true
      if (typeof atheriaTraqueExAllie == 'function' && atheriaTraqueExAllie(t, nomA, nomB)) return true
    }
  } catch (x) { console.warn('[Atheria marché] alliés : ' + x) }
  return false
}
// une vente réelle. v = { cle, prix (bons payés pour le lot), objet (le lot vendu), source, vendeur, acheteur (noms ; « eniy ») }
// Le volume et le catalogue sont toujours mis à jour ; le cours seulement si la vente compte (voir ECOR.compte).
function atheriaCoursNoter(server, v) {
  var cle = String(v.cle)
  if (!cle || atheriaCleVariable(cle) || !(v.prix > 0)) return
  var e = atheriaCoursEtat(server), j = atheriaJourEco(), ref = atheriaValeurRef(cle), st = v.objet
  var n = Math.max(1, v.n || (st ? st.getCount() : 1))
  var c = e.c[cle] || (e.c[cle] = { m: 0, n: 0, h: [], v: 0 })
  c.v = (c.v || 0) + n
  if (st && !c.ex) c.ex = atheriaObjetModele(st, server)
  var compte = st && !atheriaObjetStandard(st) ? 0 : v.source == 'op' ? 1 : ECOR.compte(e.p, String(v.vendeur || ''), String(v.acheteur || ''), cle, j,
    v.vendeur != 'eniy' && v.acheteur != 'eniy' && atheriaEcoLies(server, String(v.vendeur), String(v.acheteur)))
  var cours = ECOR.cours(c, ref, j)
  if (compte > 0) {
    var indice = e.monnaie ? e.monnaie.v : 1
    cours = ECOR.noter(c, ref, v.prix / n / indice, n, j, (ECOR.poids[v.source] || 1) * compte)
    cours = Math.round(cours * 1000) / 1000
    if (c.h.length && c.h[c.h.length - 1][0] == j) c.h[c.h.length - 1][1] = cours
    else c.h.push([j, cours])
    if (c.h.length > 8) c.h.shift()
  }
  if (!c.n && !c.ex) delete e.c[cle]
  atheriaCoursEcrire(server, e)
  console.info('[Atheria marché] ' + cle + ' : ' + n + ' pour ' + v.prix + ' bons (' + v.source + ', ' + (v.vendeur || '?') + ' -> ' + (v.acheteur || '?') + ')' + (compte > 0 ? ', poids ' + compte + ', cours ' + cours : ', sans effet sur le cours'))
}

// Un joueur gagne plus de 5 fois ce que gagnent les autres : les admins sont prévenus, une fois par semaine et par joueur.
// Rien n'est retiré : c'est peut-être un bon joueur, ou une faille à fermer.
function atheriaRichesseAlerte(server, gains, noms) {
  if (noms.length < ECOR.monnaie.joueurs + 1) return
  var pd = server.persistentData, w = atheriaEniySemaine(), dit = String(pd.getString('atheria_richesse_dit')).split('|')
  if (dit[0] != String(w)) dit = [String(w)]
  noms.forEach(n => {
    var autres = noms.filter(x => x != n).map(x => gains[x]).sort((a, b) => a - b), med = autres[Math.floor(autres.length / 2)]
    if (gains[n] <= 200 || gains[n] <= med * 5 || dit.indexOf(n) >= 0) return
    dit.push(n)
    atheriaAdminJournalAlerte(server, 'gagne beaucoup plus que les autres : ' + gains[n] + ' bons en 7 jours, les autres environ ' + med + ' (/atheria_economie pour le détail)', n, null)
  })
  pd.putString('atheria_richesse_dit', dit.join('|'))
}

// ---------------------------------------------------------------- indice de la monnaie
function atheriaIndiceMonnaie(server) {
  var e = atheriaCoursEtat(server), j = atheriaJourEco()
  if (e.monnaie && e.monnaie.j == j) return e.monnaie.v
  // 27/12 : la richesse se lit dans ce que chacun GAGNE en 7 jours, plus dans ses poches : les bons dorment dans les
  // coffres, l'indice voyait tout le monde pauvre et baissait les prix (première soirée : 1 669 bons gagnés).
  var gains = atheriaEcoGains(), noms = Object.keys(gains).filter(n => gains[n] >= 20)   // moins de 20 : de passage
  var r = ECOR.indice(noms.map(n => gains[n]))
  atheriaRichesseAlerte(server, gains, noms)
  e.monnaie = { j: j, v: r.v, med: r.med, n: r.n }
  atheriaCoursEcrire(server, e)
  return r.v
}

// ---------------------------------------------------------------- brocante d'Eniy
function atheriaBrocanteEtat(server) {
  var d = server.persistentData.getCompound('atheria_brocante')
  if (!d.contains('lots')) d.put('lots', new (Java.loadClass('net.minecraft.nbt.ListTag'))())
  return d
}
function atheriaBrocanteSauver(server, d) { server.persistentData.put('atheria_brocante', d) }
function atheriaBrocanteSemaine(p) {
  var pd = p.persistentData, w = atheriaEniySemaine()
  if (pd.getInt('atheria_brocante_sem') != w) { pd.putInt('atheria_brocante_sem', w); pd.putInt('atheria_brocante_paye', 0) }
  return pd.getInt('atheria_brocante_paye')
}
// prix d'une unité neuve chez Eniy en ce moment (promotion et marchandage compris), 0 s'il ne vend pas cet objet
function atheriaBrocanteNeuf(server, cle) {
  if (typeof ENIY_ARTICLES == 'undefined' || typeof atheriaEniyPrixServeur != 'function') return 0
  for (var i = 0; i < ENIY_ARTICLES.length; i++) {
    var a = ENIY_ARTICLES[i]
    if (atheriaEniyCle(a) == cle) return atheriaEniyPrixServeur(a, server, true) / a[3]
  }
  return 0
}

// ce qu'Eniy donne pour ce que le joueur tient : { prix (ce qu'il touchera vraiment), raison, cle, n, reduit }
// Revue du 16/12 : le prix affiché est le prix payé. Avant, le rachat dégressif et le plafond de la semaine étaient
// retirés après coup : l'écran promettait 20 bons et le joueur en recevait 5.
function atheriaBrocanteOffre(p, stack) {
  if (!stack || stack.isEmpty()) return { prix: 0, raison: 'Prends en main ce que tu veux lui vendre.' }
  var interdit = typeof atheriaEchInterdit == 'function' ? atheriaEchInterdit(stack) : ''
  if (interdit) return { prix: 0, raison: interdit }
  var server = p.server, cle = atheriaCleObjet(stack), n = stack.getCount(), ref = atheriaValeurRef(cle)
  if (typeof ENIY_RACHAT != 'undefined' && ENIY_RACHAT.some(r => r[4] ? r[4].test(String(stack.id)) : r[0] == String(stack.id)))
    return { prix: 0, raison: 'Eniy : « Ça, je te le prends au comptoir. Onglet Vendre. »', cle: cle }
  // 27/12 : l'or, le diamant et le netherite ne se vendent à aucun marchand, sous aucune forme (Eniy payait 115 bons les 64
  // diamants) : une ressource de pioche achetait les munitions de tout le monde. L'horloge et le rail de propulsion en sont
  // faits aussi. shortcut: les autres objets qui contiennent un peu d'or passent, à compléter si le registre en montre un.
  if (/(^|[:_\/])(gold|golden|diamond|netherite)([_\/]|$)|:ancient_debris$|^minecraft:(clock|powered_rail)$/.test(String(stack.id)))
    return { prix: 0, raison: 'Eniy : « L\'or, le diamant, le netherite, j\'y touche pas. Garde-le ou passe par le tableau. »', cle: cle }
  // le marchand du métier, dès que le joueur peut aller le voir (la porte de Rayek passée)
  var specialiste = typeof atheriaMarchandPour == 'function' && atheriaMarchandOuvert(p) ? atheriaMarchandPour(String(stack.id)) : null
  if (specialiste) return { prix: 0, raison: 'Eniy : « Ça, va voir ' + specialiste.nom + ', ' + specialiste.ou + '. C\'est son métier. »', cle: cle }
  // sans valeur de référence, personne ne sait ce que ça vaut : Eniy ne paie pas sur la foi de trois ventes entre amis
  if (!(ref > 0) || atheriaCleVariable(cle)) return { prix: 0, raison: 'Eniy : « Ça, je sais pas ce que ça vaut. Essaie le tableau. »', cle: cle }
  var cours = atheriaCours(server, cle), usure = atheriaUsure(stack)
  if (cours * usure < ECOR.brocante.minUnite) return { prix: 0, raison: 'Eniy : « Ça, même gratuit j\'en veux pas. »', cle: cle }
  var brut = ECOR.brocanteRachat(cours, usure, n, atheriaIndiceMonnaie(server), atheriaBrocanteNeuf(server, cle))
  if (brut < MARCHE_ECO.brocante.minLot) return { prix: 0, raison: 'Eniy : « Apporte-m\'en plus, là ça vaut pas un bon. »', cle: cle }
  var reste = MARCHE_ECO.brocante.plafondSemaine - atheriaBrocanteSemaine(p)
  if (reste <= 0) return { prix: 0, raison: 'Eniy : « Mon arrière-boutique déborde de tes affaires. Reviens lundi. »', cle: cle }
  var r = typeof atheriaEcoRachatApercu == 'function' ? atheriaEcoRachatApercu(p, brut) : { paye: brut, reduit: false }
  var prix = Math.min(r.paye, reste)
  if (prix < MARCHE_ECO.brocante.minLot) return { prix: 0, raison: 'Eniy : « Je croule sous ta marchandise cette semaine. Reviens lundi. »', cle: cle }
  return { prix: prix, raison: '', cle: cle, n: n, brut: brut, reduit: prix < brut }
}

function atheriaBrocanteLotPrix(server, lot, etat) {
  var st = Java.loadClass('net.minecraft.world.item.ItemStack').parseOptional(server.registryAccess(), lot.getCompound('o'))
  return ECOR.brocanteRevente(atheriaCours(server, String(lot.getString('cle')), etat), atheriaUsure(st), st.getCount(), atheriaIndiceMonnaie(server))
}
function atheriaBrocantePrix(server, lot) { return atheriaBrocanteLotPrix(server, lot, null) }

function atheriaBrocanteVendre(p, ecran) {
  var server = p.server, st = p.mainHandItem, o = atheriaBrocanteOffre(p, st)
  if (!o.prix) { atheriaEniyDire(p, ecran, o.raison, 'red'); return 0 }
  var d = atheriaBrocanteEtat(server), l = d.getList('lots', 10)
  if (l.size() >= MARCHE_ECO.brocante.max) {
    // la brocante est pleine : le lot qui vaut le moins part à la casse, sauf si c'est celui qu'on apporte
    // (avant : le plus vieux partait, et trente lots de bric-à-brac suffisaient à vider l'étal de ses belles pièces)
    var e = atheriaCoursEtat(server), pire = -1, pv = 1e9
    for (var i = 0; i < l.size(); i++) { var v = atheriaBrocanteLotPrix(server, l.getCompound(i), e); if (v < pv) { pv = v; pire = i } }
    var neuf = ECOR.brocanteRevente(atheriaCours(server, o.cle, e), atheriaUsure(st), st.getCount(), atheriaIndiceMonnaie(server))
    if (neuf <= pv) { atheriaEniyDire(p, ecran, 'Eniy : « Mon étal est plein, et j\'ai mieux que ça dessus. Repasse plus tard. »', 'red'); return 0 }
    l.remove(pire)
  }
  // au plus 150 bons de brocante par joueur et par semaine : piller ses coffres pour tout revendre ne fabrique pas
  // des bons sans fin (chaque joueur a ses propres coffres, Lootr) ; rachat dégressif de la semaine (atheria_economie.js)
  var pd = p.persistentData, dejaPaye = atheriaBrocanteSemaine(p)
  if (typeof atheriaEcoRachat == 'function') atheriaEcoRachat(p, o.brut)
  pd.putInt('atheria_brocante_paye', dejaPaye + o.prix)
  var lot = new (Java.loadClass('net.minecraft.nbt.CompoundTag'))(), id = d.getInt('suivant') + 1
  d.putInt('suivant', id)
  lot.putInt('id', id)
  lot.putString('cle', o.cle)
  lot.putString('nom', typeof atheriaEchNom == 'function' ? atheriaEchNom(st) : String(st.id))
  lot.putLong('date', Date.now())
  lot.put('o', st.save(server.registryAccess()))
  var vendu = st.copy()
  p.setMainHandItem(Java.loadClass('net.minecraft.world.item.ItemStack').EMPTY)
  l.add(lot)
  d.put('lots', l)
  atheriaBrocanteSauver(server, d)
  atheriaEcoDonner(p, o.prix, 'eniy_brocante')
  // un rachat dit seulement que l'objet est en trop : il tire un peu le cours vers le bas (prix retenu : 90 % du cours)
  atheriaCoursNoter(server, { cle: o.cle, prix: atheriaCours(server, o.cle) * 0.9 * vendu.getCount() * atheriaIndiceMonnaie(server), objet: vendu, source: 'brocante', vendeur: p.username, acheteur: 'eniy' })
  atheriaEniyDire(p, ecran, 'Eniy te tend ' + o.prix + ' bons. ' + (o.reduit ? '« Je croule sous ta marchandise cette semaine. Je paie moins jusqu\'à lundi. »' : '« Ça trouvera preneur. »'), 'yellow')
  return 1
}

function atheriaBrocanteAcheter(p, id, ecran) {
  var server = p.server, d = atheriaBrocanteEtat(server), l = d.getList('lots', 10), k = -1
  for (var i = 0; i < l.size(); i++) if (l.getCompound(i).getInt('id') == id) k = i
  if (k < 0) { atheriaEniyDire(p, ecran, 'Eniy : « Déjà parti. Fallait être plus rapide. »', 'red'); return 0 }
  var lot = l.getCompound(k), prix = atheriaBrocantePrix(server, lot), dispo = atheriaCompter(p, 'atheria:bon_caf')
  if (dispo < prix) { atheriaEniyDire(p, ecran, 'Il t\'en manque ' + (prix - dispo) + '. Eniy ne fait pas crédit.', 'red'); return 0 }
  if (atheriaRetirer(p, 'atheria:bon_caf', prix) !== prix) { atheriaEniyDire(p, ecran, 'Paiement refusé.', 'red'); return 0 }
  l.remove(k)
  d.put('lots', l)
  atheriaBrocanteSauver(server, d)
  var st = Java.loadClass('net.minecraft.world.item.ItemStack').parseOptional(server.registryAccess(), lot.getCompound('o'))
  atheriaEchDonner(p, st.copy())   // sac plein : à ses pieds, pour lui seul (atheria_echange.js)
  atheriaEcoNoter(p, 'eniy_brocante_achat', -prix)
  // un achat d'occasion dit que l'objet est demandé (prix ramené à l'état neuf)
  atheriaCoursNoter(server, { cle: String(lot.getString('cle')), prix: prix / atheriaUsure(st), objet: st, source: 'brocante_achat', vendeur: 'eniy', acheteur: p.username })
  atheriaEniyDire(p, ecran, 'Eniy encaisse ' + prix + ' bons. « D\'occasion, mais ça tire encore. »', 'yellow')
  return 1
}

// lots trop vieux : partis à la casse (personne ne les récupère : ils sortent du jeu)
function atheriaBrocanteVieux(server) {
  var d = atheriaBrocanteEtat(server), l = d.getList('lots', 10), garde = new (Java.loadClass('net.minecraft.nbt.ListTag'))(), n = 0
  for (var i = 0; i < l.size(); i++) {
    var lot = l.getCompound(i)
    if (Date.now() - lot.getLong('date') > MARCHE_ECO.brocante.duree) n++
    else garde.add(lot)
  }
  if (n) { d.put('lots', garde); atheriaBrocanteSauver(server, d) }
}

// pour l'écran de la boutique : [id, objet (SNBT), nom, nombre, prix, tendance]
function atheriaBrocanteListe(server) {
  var d = atheriaBrocanteEtat(server), l = d.getList('lots', 10), out = [], e = atheriaCoursEtat(server)
  for (var i = l.size() - 1; i >= 0; i--) {
    var lot = l.getCompound(i)
    out.push([lot.getInt('id'), String(lot.getCompound('o').toString()), String(lot.getString('nom')), lot.getCompound('o').getInt('count') || 1,
      atheriaBrocanteLotPrix(server, lot, e), atheriaCoursTendance(server, String(lot.getString('cle')), e)])
  }
  return out
}

ServerEvents.tick(event => {
  if (event.server.tickCount % 6000 == 2500) atheriaBrocanteVieux(event.server)
})

// ---------------------------------------------------------------- opérateurs
ServerEvents.commandRegistry(event => {
  var C = event.commands, A = event.arguments
  event.register(C.literal('atheria_marche').requires(s => s.hasPermission(2))
    .then(C.literal('cours').executes(ctx => {
      var p = ctx.source.player, server = ctx.source.server
      if (!p || p.mainHandItem.isEmpty()) { ctx.source.sendSystemMessage(Text.of('Prends un objet en main.')); return 0 }
      var cle = atheriaCleObjet(p.mainHandItem), e = atheriaCoursEtat(server), v = typeof ATHERIA_VALEURS != 'undefined' ? ATHERIA_VALEURS[cle] : null
      ctx.source.sendSystemMessage(Text.of(cle + ' : référence ' + (v ? v[0] + ' (origine ' + ['matière', 'fabrication', 'coffres', 'main'][v[1]] + ', ' + v[2] + ' dans les coffres)' : 'aucune') +
        ', cours ' + Math.round(atheriaCours(server, cle, e) * 1000) / 1000 + ', tendance ' + atheriaCoursTendance(server, cle, e) + ', ventes ' + JSON.stringify(e.c[cle] || null) +
        ', Eniy le reprend ' + atheriaBrocanteOffre(p, p.mainHandItem).prix + ' bons, indice monnaie ' + atheriaIndiceMonnaie(server)))
      return 1
    }))
    .then(C.literal('noter').then(C.argument('cle', A.STRING.create(event)).then(C.argument('unite', A.STRING.create(event)).executes(ctx => {
      atheriaCoursNoter(ctx.source.server, { cle: String(A.STRING.getResult(ctx, 'cle')), prix: parseFloat(String(A.STRING.getResult(ctx, 'unite'))), n: 1, source: 'op' })
      return 1
    }))))
    .then(C.literal('monnaie').executes(ctx => {
      var e = atheriaCoursEtat(ctx.source.server); e.monnaie = null; atheriaCoursEcrire(ctx.source.server, e)
      ctx.source.sendSystemMessage(Text.of('Indice de la monnaie : ' + atheriaIndiceMonnaie(ctx.source.server) + ' ' + JSON.stringify(atheriaCoursEtat(ctx.source.server).monnaie)))
      return 1
    })))
})
