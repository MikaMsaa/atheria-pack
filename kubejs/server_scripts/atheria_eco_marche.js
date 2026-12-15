// Atheria - le marché vivant (Mika 16/12 : « revoir l'économie dynamique, la pousser au maximum, en prenant tout en compte :
// se retrouver pour marchander, lisibilité du HUD, gestion des stocks, facilité à se procurer les objets sans passer par le
// shop (coffres, fabrication, minerais), valeur des objets du marché ; digne des meilleurs systèmes »).
// Inspirations : la valeur de base d'EVE Online (prix de référence calculé), le cours des transactions de l'hôtel des ventes
// d'Albion et du Grand Exchange d'OSRS (moyenne des ventes réelles, bornée autour de la valeur), la brocante des marchands de
// Tarkov (ils rachètent n'importe quoi bien en dessous du cours et le revendent au-dessus : la marge détruit des bons).
//
// 1. VALEUR DE RÉFÉRENCE (atheria_eco_valeurs.js, généré) : pour chaque objet, le moins cher entre le fabriquer (vraies
//    recettes du jeu, matières premières réglées pour un monde où les grottes sont dangereuses, +15 % pour l'atelier) et le
//    trouver (rareté dans les 30 713 coffres de la carte, × utilité : armes ×4, protections ×2,5, soins ×2, bric-à-brac ×0,3).
// 2. COURS (atheriaCours) : la moyenne glissante des vraies ventes entre joueurs (tableau d'échange, brocante), bornée entre
//    0,5 et 3 fois la valeur de référence. Tant qu'il y a moins de 3 ventes, il se rapproche de la valeur pas à pas.
//    Tendance (▲ ▼) : cours du jour face à celui d'il y a 3 jours.
// 3. INDICE DE LA MONNAIE (atheriaIndiceMonnaie) : quand les joueurs actifs ont en moyenne beaucoup de bons, les prix d'Eniy
//    montent (racine du rapport, 0,85 à 1,6) : les bons gardent leur valeur même quand l'argent coule à flots.
// 4. BROCANTE D'ENIY : il rachète presque tout ce qu'on lui tend (40 % du cours, rachat dégressif de la semaine compris)
//    et le revend à 115 % du cours : un objet trouvé en double sert à un autre, et la marge sort des bons du jeu.
var MARCHE_ECO = {
  ema: 0.3,                 // poids d'une vente dans le cours
  bornes: [0.5, 3],         // le cours reste entre 0,5 et 3 fois la valeur de référence
  confiance: 3,             // nombre de ventes pour que le cours ne dépende plus que des ventes
  tendanceJours: 3,
  monnaie: { ref: 150, min: 0.85, max: 1.6 },
  brocante: { max: 30, duree: 7 * 86400000, rachat: 0.40, revente: 1.15, minUnite: 0.05, minLot: 1, plafondSemaine: 150 }
}

// ---------------------------------------------------------------- clé et valeur d'un objet
// tacz:ammo{tacz:9mm}, tacz:modern_kinetic_gun{tacz:ak47}… ; sinon l'identifiant
function atheriaCleObjet(stack) {
  try {
    var id = String(stack.id)
    if (id.indexOf('tacz:') == 0) {
      var m = ('' + stack.getComponentsPatch()).match(/(GunId|AmmoId|AttachmentId)[^a-z]*"?([a-z0-9_]+:[a-z0-9_\/.]+)/)
      if (m) return id + '{' + m[2] + '}'
    }
    return id
  } catch (e) { return String(stack.id) }
}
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

// ---------------------------------------------------------------- cours
function atheriaCoursEtat(server) {
  var e = null
  try { e = JSON.parse(String(server.persistentData.getString('atheria_cours') || '')) } catch (x) {}
  if (!e || !e.c) e = { c: {}, monnaie: null }
  return e
}
function atheriaCoursEcrire(server, e) { server.persistentData.putString('atheria_cours', JSON.stringify(e)) }
function atheriaJourEco() { return Math.floor((Date.now() + 4 * 3600 * 1000) / 86400000) }

// cours d'une unité, en bons (nombre à virgule) ; 0 si l'objet n'a ni valeur ni vente
function atheriaCours(server, cle, etat) {
  var ref = atheriaValeurRef(cle), e = etat || atheriaCoursEtat(server), c = e.c[cle]
  if (!c) return ref
  var mix = Math.min(1, c.n / MARCHE_ECO.confiance), v = ref > 0 ? ref * (1 - mix) + c.m * mix : c.m
  return ref > 0 ? Math.max(ref * MARCHE_ECO.bornes[0], Math.min(ref * MARCHE_ECO.bornes[1], v)) : v
}
// -1 en baisse, 0 stable, 1 en hausse (±8 % sur 3 jours)
function atheriaCoursTendance(server, cle, etat) {
  var e = etat || atheriaCoursEtat(server), c = e.c[cle]
  if (!c || !c.h || !c.h.length) return 0
  var j = atheriaJourEco(), avant = null
  c.h.forEach(x => { if (x[0] <= j - MARCHE_ECO.tendanceJours && (!avant || x[0] > avant[0])) avant = x })
  if (!avant) avant = c.h[0]
  var r = atheriaCours(server, cle, e) / Math.max(0.001, avant[1])
  return r > 1.08 ? 1 : r < 0.92 ? -1 : 0
}
// une vente réelle : prix d'une unité, nombre d'unités
function atheriaCoursNoter(server, cle, unite, n, source, exemple) {
  if (!(unite > 0)) return
  var e = atheriaCoursEtat(server), c = e.c[cle] || (e.c[cle] = { m: unite, n: 0, h: [], v: 0 })
  var ref = atheriaValeurRef(cle)
  // une vente absurde (cadeau à un allié, prix d'ami) pèse peu : on borne ce qu'elle apporte
  var u = ref > 0 ? Math.max(ref * 0.25, Math.min(ref * 4, unite)) : unite
  var poids = MARCHE_ECO.ema * Math.min(1, Math.sqrt(n) / 2 + 0.5)
  c.m = c.n == 0 ? u : c.m * (1 - poids) + u * poids
  c.n++
  c.v = (c.v || 0) + n
  if (exemple && !c.ex) { try { var t = Java.loadClass('net.minecraft.nbt.TagParser').parseTag(String(exemple)); t.putInt('count', 1); c.ex = String(t.toString()) } catch (x) {} }
  var j = atheriaJourEco(), cours = Math.round(atheriaCours(server, cle, e) * 1000) / 1000
  if (c.h.length && c.h[c.h.length - 1][0] == j) c.h[c.h.length - 1][1] = cours
  else c.h.push([j, cours])
  if (c.h.length > 8) c.h.shift()
  atheriaCoursEcrire(server, e)
  console.info('[Atheria marché] ' + cle + ' : vente à ' + Math.round(unite * 100) / 100 + ' l\'unité (' + source + '), cours ' + cours)
}

// ---------------------------------------------------------------- indice de la monnaie
function atheriaIndiceMonnaie(server) {
  var e = atheriaCoursEtat(server), j = atheriaJourEco()
  if (e.monnaie && e.monnaie.j == j) return e.monnaie.v
  var soldes = {}
  try {
    for (var k = 0; k < 7; k++) {
      var f = atheriaEcoFichier(atheriaEcoJour(Date.now() - k * 86400000))
      if (!f.exists()) continue
      var lignes = ECO_FU['readLines(java.io.File,java.lang.String)'](f, 'UTF-8')
      for (var i = 0; i < lignes.size(); i++) {
        var l = null
        try { l = JSON.parse(String(lignes.get(i))) } catch (x) { continue }
        if (l.s == 'solde' && (!soldes[l.j] || soldes[l.j].t < l.t)) soldes[l.j] = l
      }
    }
  } catch (x) { console.warn('[Atheria marché] indice : ' + x) }
  var l = Object.keys(soldes).map(n => soldes[n]).filter(x => (x.h || 0) >= 2).map(x => x.m)
  var moy = l.length >= 3 ? l.reduce((a, b) => a + b, 0) / l.length : MARCHE_ECO.monnaie.ref
  var v = Math.round(Math.max(MARCHE_ECO.monnaie.min, Math.min(MARCHE_ECO.monnaie.max, Math.sqrt(moy / MARCHE_ECO.monnaie.ref))) * 100) / 100
  e.monnaie = { j: j, v: v, moy: Math.round(moy), n: l.length }
  atheriaCoursEcrire(server, e)
  return v
}

// ---------------------------------------------------------------- brocante d'Eniy
function atheriaBrocanteEtat(server) {
  var d = server.persistentData.getCompound('atheria_brocante')
  if (!d.contains('lots')) d.put('lots', new (Java.loadClass('net.minecraft.nbt.ListTag'))())
  return d
}
function atheriaBrocanteSauver(server, d) { server.persistentData.put('atheria_brocante', d) }

// ce qu'Eniy donne pour ce que le joueur tient : { prix, raison, cle, n }
function atheriaBrocanteOffre(p, stack) {
  if (!stack || stack.isEmpty()) return { prix: 0, raison: 'Prends en main ce que tu veux lui vendre.' }
  var interdit = typeof atheriaEchInterdit == 'function' ? atheriaEchInterdit(stack) : ''
  if (interdit) return { prix: 0, raison: interdit }
  var cle = atheriaCleObjet(stack), n = stack.getCount(), unite = atheriaCours(p.server, cle) * atheriaUsure(stack)
  if (unite < MARCHE_ECO.brocante.minUnite) return { prix: 0, raison: 'Eniy : « Ça, même gratuit j\'en veux pas. »', cle: cle }
  var prix = Math.floor(unite * n * MARCHE_ECO.brocante.rachat * atheriaIndiceMonnaie(p.server))
  if (prix < MARCHE_ECO.brocante.minLot) return { prix: 0, raison: 'Eniy : « Apporte-m\'en plus, là ça vaut pas un bon. »', cle: cle }
  return { prix: prix, raison: '', cle: cle, n: n, unite: unite }
}

function atheriaBrocanteVendre(p, ecran) {
  var server = p.server, st = p.mainHandItem, o = atheriaBrocanteOffre(p, st)
  if (!o.prix) { atheriaEniyDire(p, ecran, o.raison, 'red'); return 0 }
  var d = atheriaBrocanteEtat(server), l = d.getList('lots', 10)
  if (l.size() >= MARCHE_ECO.brocante.max) {
    // la brocante est pleine : le plus vieux lot part à la casse
    l.remove(0)
  }
  // au plus 150 bons de brocante par joueur et par semaine : piller ses coffres pour tout revendre ne fabrique pas
  // des bons sans fin (chaque joueur a ses propres coffres, Lootr)
  var pd = p.persistentData, w = atheriaEniySemaine()
  if (pd.getInt('atheria_brocante_sem') != w) { pd.putInt('atheria_brocante_sem', w); pd.putInt('atheria_brocante_paye', 0) }
  var dejaPaye = pd.getInt('atheria_brocante_paye')
  if (dejaPaye >= MARCHE_ECO.brocante.plafondSemaine) { atheriaEniyDire(p, ecran, 'Eniy : « Mon arrière-boutique déborde de tes affaires. Reviens lundi. »', 'red'); return 0 }
  // rachat dégressif de la semaine (atheria_economie.js) : comme pour les spores
  var r = typeof atheriaEcoRachat == 'function' ? atheriaEcoRachat(p, o.prix) : { paye: o.prix, reduit: false }
  r.paye = Math.min(r.paye, MARCHE_ECO.brocante.plafondSemaine - dejaPaye)
  pd.putInt('atheria_brocante_paye', dejaPaye + r.paye)
  var lot = new (Java.loadClass('net.minecraft.nbt.CompoundTag'))(), id = d.getInt('suivant') + 1
  d.putInt('suivant', id)
  lot.putInt('id', id)
  lot.putString('cle', o.cle)
  lot.putString('nom', typeof atheriaEchNom == 'function' ? atheriaEchNom(st) : String(st.id))
  lot.putLong('date', Date.now())
  lot.put('o', st.save(server.registryAccess()))
  p.setMainHandItem(Java.loadClass('net.minecraft.world.item.ItemStack').EMPTY)
  l.add(lot)
  d.put('lots', l)
  atheriaBrocanteSauver(server, d)
  if (r.paye > 0) atheriaEcoDonner(p, r.paye, 'eniy_brocante')
  atheriaCoursNoter(server, o.cle, o.unite * 0.9, o.n, 'brocante', String(lot.getCompound('o').toString()))   // un rachat tire un peu le cours vers le bas
  atheriaEniyDire(p, ecran, 'Eniy te tend ' + r.paye + ' bons. ' + (r.reduit ? '« Je croule sous ta marchandise cette semaine. Je paie moins jusqu\'à lundi. »' : '« Ça trouvera preneur. »'), 'yellow')
  return 1
}

function atheriaBrocantePrix(server, lot) {
  var st = Java.loadClass('net.minecraft.world.item.ItemStack').parseOptional(server.registryAccess(), lot.getCompound('o'))
  var n = st.getCount(), u = atheriaCours(server, String(lot.getString('cle'))) * atheriaUsure(st)
  return Math.max(1, Math.ceil(u * n * MARCHE_ECO.brocante.revente * atheriaIndiceMonnaie(server)))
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
  p.give(st)
  atheriaEcoNoter(p, 'eniy_brocante_achat', -prix)
  atheriaCoursNoter(server, String(lot.getString('cle')), prix / Math.max(1, st.getCount()) / atheriaUsure(st), st.getCount(), 'brocante_achat', String(lot.getCompound('o').toString()))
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
      atheriaBrocantePrix(server, lot), atheriaCoursTendance(server, String(lot.getString('cle')), e)])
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
      atheriaCoursNoter(ctx.source.server, String(A.STRING.getResult(ctx, 'cle')), parseFloat(String(A.STRING.getResult(ctx, 'unite'))), 1, 'op')
      return 1
    }))))
    .then(C.literal('monnaie').executes(ctx => {
      var e = atheriaCoursEtat(ctx.source.server); e.monnaie = null; atheriaCoursEcrire(ctx.source.server, e)
      ctx.source.sendSystemMessage(Text.of('Indice de la monnaie : ' + atheriaIndiceMonnaie(ctx.source.server) + ' ' + JSON.stringify(atheriaCoursEtat(ctx.source.server).monnaie)))
      return 1
    })))
})
