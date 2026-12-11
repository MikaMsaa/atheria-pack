// Atheria - écran de mort (mod client atheria_hud, Mika 1/12) : le texte s'adapte au lieu et à la cause.
// À la mort d'un joueur, le serveur lui envoie où il est mort (un des lieux de atheria_decouvertes.js, ou le plus proche)
// et ce qui l'a tué (famille d'infectés de atheria_carnet.js, autre joueur, ou nom de la créature).
// Le client compose les phrases : légende « À Kawéni, jour 12 », puis « Un rôdeur a eu ta peau. », « Une chute de trop. »...

var MORT_SINGULIER = {
  'Contaminés': 'un contaminé', 'Dakouane': 'des Dakouane', 'Cendreux': 'un cendreux', 'Noyés': 'un noyé',
  'Rôdeurs': 'un rôdeur', 'Chimiks': 'un chimik', 'Sirènes': 'une sirène', 'Pleureuses': 'une pleureuse',
  'Cracheurs': 'un cracheur', 'Gonflés': 'un gonflé', 'Sauteurs': 'un sauteur', 'Blouses': 'une blouse',
  'Soldats de la ICE': 'un soldat de la ICE', 'Koro': 'un Koro', 'Hyper du froid': 'un hyper du froid'
}

// « à Kawéni », « à la station Total »... selon le début du nom
function atheriaMortPrep(nom, pres) {
  var debuts = [['Station ', 'à la station ', 'près de la station '], ['Mont ', 'sur le mont ', 'près du mont '],
    ['Village ', 'au village ', 'près du village '], ['Parc ', 'au parc ', 'près du parc '],
    ['Ville ', 'à la ville ', 'près de la ville '], ['Campus ', 'au campus ', 'près du campus ']]
  for (var i = 0; i < debuts.length; i++) if (nom.indexOf(debuts[i][0]) == 0) return debuts[i][pres ? 2 : 1] + nom.substring(debuts[i][0].length)
  if (!pres) return 'à ' + nom
  return /^[AEIOUÉ]/.test(nom) ? "près d'" + nom : 'près de ' + nom
}

function atheriaMortLieu(x, z) {
  if (typeof DECOUVERTES == 'undefined') return ''
  var proche = null, dmin = 1e9
  for (var i = 0; i < DECOUVERTES.lieux.length; i++) {
    var l = DECOUVERTES.lieux[i]
    if (x >= l[2] && x <= l[4] && z >= l[3] && z <= l[5]) return atheriaMortPrep(l[1])
    var dx = Math.max(l[2] - x, 0, x - l[4]), dz = Math.max(l[3] - z, 0, z - l[5]), d = Math.sqrt(dx * dx + dz * dz)
    if (d < dmin) { dmin = d; proche = l }
  }
  if (proche && dmin < 450) {
    return atheriaMortPrep(proche[1], true)
  }
  return 'en pleine brousse'
}

function atheriaMortQui(e) {
  if (!e) return { qui: '', joueur: false }
  if (e.isPlayer()) return { qui: '' + e.username, joueur: true }
  var id = '' + e.getEncodeId()
  if (typeof CARNET_FAMILLES != 'undefined') {
    for (var i = 0; i < CARNET_FAMILLES.length; i++) if (CARNET_FAMILLES[i][1].indexOf(id) >= 0) return { qui: MORT_SINGULIER[CARNET_FAMILLES[i][0]] || 'un infecté', joueur: false, famille: true }
  }
  if (id.indexOf('spore:') == 0) return { qui: 'un infecté', joueur: false, famille: true }
  var nom = ''
  try { nom = '' + e.getName().getString() } catch (x) {}
  return { qui: nom, joueur: false }
}

NativeEvents.onEvent('net.neoforged.neoforge.event.entity.living.LivingDeathEvent', event => {
  try {
    var v = event.getEntity()
    if (!v.isPlayer()) return
    var s = event.getSource(), q = atheriaMortQui(s.actual)
    var cause = ''
    try { cause = '' + s.getType().msgId() } catch (x) {}
    atheriaHud(v, { t: 'mort', lieu: atheriaMortLieu(v.x, v.z), qui: q.qui, joueur: q.joueur, famille: !!q.famille, cause: cause })
  } catch (e) { console.warn('[Atheria mort] ' + e) }
})
