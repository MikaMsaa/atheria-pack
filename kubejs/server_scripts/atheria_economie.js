// Atheria - suivi et garde-fous de l'économie des bons CAF (Mika 6/12 : « calibrer l'économie d'Eniy et le tableau
// d'échange avec les vrais chiffres de la bêta, pour que personne ne casse le marché dès le jour 3 »).
// 1. Registre : chaque gain et chaque dépense de bons des mécaniques (contrats, avant-postes, Eniy, tableau, hordes,
//    raids, contrats d'alliance, primes, honneur, soirées) est noté dans /atheria-economie/AAAA-MM-JJ.jsonl à la racine
//    du serveur, un objet JSON par ligne : { t: heure, j: joueur, s: source, m: montant (+ gain, - dépense) }.
//    Toutes les heures, le solde de bons de chaque joueur connecté est aussi noté (source « solde ») : on voit la masse
//    de bons en circulation et qui accumule. /atheria_eco rapport [jours] résume (opérateurs).
// 2. Rachat d'Eniy dégressif par joueur et par semaine : les 120 premiers bons de rachat sont payés plein tarif, les
//    120 suivants à moitié, au-delà au quart. Une ferme de vaches ou un tas de chair avariée ne fabrique plus des bons
//    sans fin ; le joueur qui chasse les infectés normalement n'atteint pas le seuil.
// 3. Tableau d'échange : un objet qu'Eniy vend ne peut pas être affiché à plus de 2 fois son prix chez Eniy (1,5 fois
//    pour un exclusif) : acheter tout le stock du lundi pour le revendre trois fois plus cher ne marche pas.
var ECO = {
  dossier: 'atheria-economie',
  rachatPaliers: [[120, 1], [240, 0.5], [1e9, 0.25]],
  rachatPaliersMarchand: [[60, 1], [120, 0.5], [1e9, 0.25]],   // chaque autre marchand (atheria_marchands.js) a son propre compteur
  echangeFacteur: 2,
  echangeFacteurExclusif: 1.5,
  soldePeriode: 72000   // une heure
}
var ECO_FU = Java.loadClass('org.apache.commons.io.FileUtils')

function atheriaEcoJour(ms) {
  var d = new Date((ms || Date.now()) + 4 * 3600 * 1000), z = n => (n < 10 ? '0' : '') + n
  return d.getUTCFullYear() + '-' + z(d.getUTCMonth() + 1) + '-' + z(d.getUTCDate())
}

function atheriaEcoFichier(jour) {
  return ECO_FU['getFile(java.lang.String[])']([ECO.dossier, jour + '.jsonl'])
}

// montant > 0 : bons gagnés ; < 0 : bons dépensés (ou brûlés : frais de la PAF)
function atheriaEcoNoter(p, source, montant) {
  try {
    if (!montant) return
    // bilan de session (atheria_bilan.js) : bons gagnés depuis la connexion
    if (montant > 0 && String(source) != 'solde' && String(source) != 'echange_remboursement' && p && p.persistentData) p.persistentData.putInt('atheria_bilan_bons', p.persistentData.getInt('atheria_bilan_bons') + Math.round(montant))
    var l = { t: Date.now(), j: String(p.username || p), s: String(source), m: Math.round(montant) }
    ECO_FU['writeStringToFile(java.io.File,java.lang.String,java.lang.String,boolean)'](atheriaEcoFichier(atheriaEcoJour()), JSON.stringify(l) + '\n', 'UTF-8', true)
  } catch (e) {
    console.error('[Atheria économie] registre : ' + e)
  }
}

// donne des bons et les note (à utiliser par les nouvelles mécaniques)
function atheriaEcoDonner(p, n, source) {
  n = Math.floor(n)
  if (n <= 0) return 0
  p.server.runCommandSilent('give ' + p.username + ' atheria:bon_caf ' + n)
  atheriaEcoNoter(p, source, n)
  return n
}

// ---------------------------------------------------------------- rachat d'Eniy dégressif
// chez : clé d'un autre marchand, sinon Eniy
function atheriaEcoPaliers(chez) { return chez ? ECO.rachatPaliersMarchand : ECO.rachatPaliers }
function atheriaEcoRachatDeja(p, chez) {
  var d = p.persistentData, w = atheriaEniySemaine(), cle = 'atheria_eco_rachat' + (chez ? '_' + chez : '')
  if (d.getInt(cle + '_sem') != w) { d.putInt(cle + '_sem', w); d.putInt(cle, 0) }
  return d.getInt(cle)
}

// ce que le joueur toucherait pour « brut » bons de rachat, sans rien compter (pour afficher le vrai prix avant la vente)
function atheriaEcoRachatApercu(p, brut, chez) {
  var paliers = atheriaEcoPaliers(chez), deja = atheriaEcoRachatDeja(p, chez), reste = brut, paye = 0, pos = deja
  paliers.forEach(t => {
    if (reste <= 0 || pos >= t[0]) return
    var part = Math.min(reste, t[0] - pos)
    paye += part * t[1]
    reste -= part
    pos += part
  })
  paye = Math.floor(paye)
  var taux = 1
  for (var i = 0; i < paliers.length; i++) if (deja + brut <= paliers[i][0] || i == paliers.length - 1) { taux = paliers[i][1]; break }
  return { paye: paye, taux: taux, reduit: paye < brut }
}
// brut = ce qu'Eniy paierait plein tarif ; renvoie { paye, taux } et compte la vente dans la semaine du joueur
function atheriaEcoRachat(p, brut, chez) {
  var r = atheriaEcoRachatApercu(p, brut, chez)
  p.persistentData.putInt('atheria_eco_rachat' + (chez ? '_' + chez : ''), atheriaEcoRachatDeja(p, chez) + brut)
  return r
}

// ---------------------------------------------------------------- plafond du tableau d'échange
// prix maximum (bons) pour « n » exemplaires de cet objet, ou 0 si Eniy ne le vend pas (pas de plafond).
// Revue du 16/12 : le plafond suit le prix d'Eniy du moment (il restait calé sur le prix écrit d'avant le marché vivant).
function atheriaEcoPrixMaxEchange(stack, server) {
  try {
    var n = stack.getCount()
    if (typeof ENIY_ARTICLES === 'undefined' || typeof atheriaCleObjet !== 'function') return 0
    var cle = atheriaCleObjet(stack)
    if (stack.isEnchanted()) return 0   // une pioche enchantée n'est pas celle du ferrailleur : prix libre
    for (var i = 0; i < ENIY_ARTICLES.length; i++) {
      var a = ENIY_ARTICLES[i]
      if (atheriaEniyCle(a) != cle) continue
      var lot = server && typeof atheriaEniyPrixServeur === 'function' ? atheriaEniyPrixServeur(a, server, false) : a[4]
      return Math.max(1, Math.ceil(lot / a[3] * n * (a[9] ? ECO.echangeFacteurExclusif : ECO.echangeFacteur)))
    }
  } catch (e) {
    console.error('[Atheria économie] plafond échange : ' + e)
  }
  return 0
}

// ---------------------------------------------------------------- bons gagnés sur 7 jours, par joueur
// Sert à l'indice de la monnaie (atheria_eco_marche.js) et à celui de la traque (atheria_honneur_traque.js), une fois par
// jour chacun. Les ventes entre joueurs et les primes de traque sont des transferts, pas des revenus : 3 amis qui se
// repassaient des bons tenaient la médiane (banc 25/12).
function atheriaEcoGains() {
  var gains = {}
  try {
    for (var i = 0; i < 7; i++) {
      var f = atheriaEcoFichier(atheriaEcoJour(Date.now() - i * 86400000))
      if (!f.exists()) continue
      String(ECO_FU['readFileToString(java.io.File,java.lang.String)'](f, 'UTF-8')).split('\n').forEach(l => {
        if (!l) return
        try { var o = JSON.parse(l); if (o.m > 0 && o.s != 'solde' && !/^(echange_|prime_traque)/.test(o.s)) gains[o.j] = (gains[o.j] || 0) + o.m } catch (x) { }
      })
    }
  } catch (x) { console.warn('[Atheria économie] gains de la semaine : ' + x) }
  return gains
}

// ---------------------------------------------------------------- soldes de l'heure
ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % ECO.soldePeriode != 1234) return
  server.players.forEach(p => {
    var n = atheriaCompter(p, 'atheria:bon_caf')
    try {
      var l = { t: Date.now(), j: String(p.username), s: 'solde', m: n, h: Math.round(atheriaTempsJeuTicks(p) / 72000 * 10) / 10 }
      ECO_FU['writeStringToFile(java.io.File,java.lang.String,java.lang.String,boolean)'](atheriaEcoFichier(atheriaEcoJour()), JSON.stringify(l) + '\n', 'UTF-8', true)
    } catch (e) { }
  })
})

// ---------------------------------------------------------------- rapport (opérateurs)
function atheriaEcoRapport(src, jours) {
  var gains = {}, joueurs = {}, soldes = {}, total = 0, depenses = 0
  for (var k = 0; k < jours; k++) {
    var f = atheriaEcoFichier(atheriaEcoJour(Date.now() - k * 86400000))
    if (!f.exists()) continue
    var lignes = ECO_FU['readLines(java.io.File,java.lang.String)'](f, 'UTF-8')
    for (var i = 0; i < lignes.size(); i++) {
      var l = null
      try { l = JSON.parse(String(lignes.get(i))) } catch (e) { continue }
      if (l.s == 'solde') { if (!soldes[l.j] || soldes[l.j].t < l.t) soldes[l.j] = l; continue }
      gains[l.s] = (gains[l.s] || 0) + l.m
      if (l.s == 'echange_remboursement') continue   // des bons mis de côté qui reviennent : ni gain ni dépense
      if (l.m > 0) { total += l.m; joueurs[l.j] = (joueurs[l.j] || 0) + l.m } else depenses -= l.m
    }
  }
  var out = ['Économie des ' + jours + ' derniers jours : ' + total + ' bons gagnés, ' + depenses + ' dépensés.']
  Object.keys(gains).sort((a, b) => Math.abs(gains[b]) - Math.abs(gains[a])).forEach(s => out.push('  ' + s + ' : ' + gains[s]))
  out.push('Gagné par joueur :')
  Object.keys(joueurs).sort((a, b) => joueurs[b] - joueurs[a]).slice(0, 10).forEach(j => out.push('  ' + j + ' : ' + joueurs[j] + (soldes[j] ? ' (solde ' + soldes[j].m + ', ' + soldes[j].h + ' h de jeu)' : '')))
  out.forEach(l => src.sendSystemMessage(Text.of(l)))
  console.info('[Atheria économie] ' + out.join(' | '))
  return 1
}

ServerEvents.commandRegistry(event => {
  var Commands = event.commands, Arg = event.arguments
  event.register(Commands.literal('atheria_eco').requires(s => s.hasPermission(2))
    .then(Commands.literal('rapport')
      .executes(ctx => atheriaEcoRapport(ctx.source, 7))
      .then(Commands.argument('jours', Arg.INTEGER.create(event)).executes(ctx => atheriaEcoRapport(ctx.source, Math.max(1, Math.min(60, Arg.INTEGER.getResult(ctx, 'jours'))))))))
})
