// Atheria - identité des alliances (Mika 16/12 : « couleur et emblème visibles »).
// Chaque alliance (équipe FTB Teams d'au moins un joueur, hors joueur seul) reçoit une couleur, la première libre de la
// palette, gardée tant qu'elle existe :
//  - le nom de ses membres s'affiche à sa couleur au-dessus de leur tête et dans la liste des joueurs (Tab), précédé de ◆ ;
//  - le faisceau des avant-postes qu'elle tient prend cette couleur (atheria_avantpostes.js) ;
//  - entre membres d'une même alliance, pas de tir ami (on ne se blesse pas par erreur) et on se voit invisibles.
// Une équipe vanilla par alliance (« al_ » + début de l'identifiant), remise à jour toutes les 10 s : un joueur qui
// change d'alliance change de couleur. Un joueur seul n'a pas de couleur.
var ALLIANCE_COULEURS = [
  // [bloc (verre teinté), couleur du nom, rvb]
  // les dix premières se distinguent toutes, sur le verre comme sur le nom ; ni blanc (avant-poste libre) ni rouge vif
  // (zone disputée, danger) ; les deux dernières ne servent qu'au-delà de dix alliances
  ['blue', 'blue', 0x3C44AA], ['lime', 'green', 0x80C71F], ['yellow', 'yellow', 0xFED83D], ['orange', 'gold', 0xF9801D],
  ['purple', 'dark_purple', 0x8932B8], ['cyan', 'dark_aqua', 0x169C9C], ['magenta', 'light_purple', 0xC74EBD], ['light_blue', 'aqua', 0x3AB3DA],
  ['green', 'dark_green', 0x5E7C16], ['red', 'dark_red', 0x8E201A], ['pink', 'light_purple', 0xF38BAA], ['brown', 'gold', 0x835432]
]
var ALLIANCE_COULEURS_CACHE = null

function atheriaAllianceCouleurs(server) {
  if (ALLIANCE_COULEURS_CACHE) return ALLIANCE_COULEURS_CACHE
  var e = null
  try { e = JSON.parse(String(server.persistentData.getString('atheria_alliance_couleurs') || '')) } catch (x) { e = null }
  ALLIANCE_COULEURS_CACHE = e || {}
  return ALLIANCE_COULEURS_CACHE
}

// { bloc, texte, rvb } de l'alliance ; attribue la première couleur libre si elle n'en a pas
function atheriaAllianceCouleur(server, id) {
  var e = atheriaAllianceCouleurs(server)
  if (e[id] == null) {
    var prises = Object.keys(e).map(k => e[k] | 0), i = 0
    while (i < ALLIANCE_COULEURS.length && prises.indexOf(i) >= 0) i++
    e[id] = i < ALLIANCE_COULEURS.length ? i : (Object.keys(e).length % ALLIANCE_COULEURS.length)
    server.persistentData.putString('atheria_alliance_couleurs', JSON.stringify(e))
  }
  var c = ALLIANCE_COULEURS[e[id] | 0]
  return { bloc: c[0], texte: c[1], rvb: c[2] }
}

ServerEvents.loaded(event => { ALLIANCE_COULEURS_CACHE = null })

// une alliance dissoute (équipe FTB supprimée) rend sa couleur
function atheriaAllianceExiste(id) {
  try {
    var api = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI').api()
    return api.getManager().getTeamByID(Java.loadClass('java.util.UUID').fromString(id)).isPresent()
  } catch (x) { return true }
}

function atheriaAllianceCouleursMenage(server) {
  var e = atheriaAllianceCouleurs(server), change = false
  Object.keys(e).forEach(id => {
    // une vraie alliance garde sa couleur ; un joueur seul n'en a une que le temps de tenir un avant-poste
    if (atheriaAllianceExiste(id) && (typeof atheriaAllianceGroupe !== 'function' || atheriaAllianceGroupe(id))) return
    // un avant-poste encore tenu garde la couleur de son alliance
    var tenu = false
    if (typeof atheriaApEtat === 'function') { var ap = atheriaApEtat(server); Object.keys(ap).forEach(k => { if (ap[k].tenu == id) tenu = true }) }
    if (!tenu) { delete e[id]; change = true }
  })
  if (change) server.persistentData.putString('atheria_alliance_couleurs', JSON.stringify(e))
}

var ALLIANCE_PREFIXES = {}
function atheriaAllianceIdentiteRafraichir(server) { ALLIANCE_PREFIXES = {} }

function atheriaAllianceEquipeVanilla(id) { return 'al_' + String(id).replace(/-/g, '').substring(0, 12) }

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 200 != 37) return
  var sb = server.getScoreboard()
  server.players.forEach(p => {
    var a = typeof atheriaAlliance === 'function' ? atheriaAlliance(p) : null
    var seul = !a || a.id == String(p.uuid)
    var actuelle = sb.getPlayersTeam(p.username)
    var voulue = seul ? null : atheriaAllianceEquipeVanilla(a.id)
    if (actuelle && String(actuelle.getName()).indexOf('al_') == 0 && String(actuelle.getName()) != voulue) server.runCommandSilent('team leave ' + p.username)
    if (!voulue) return
    var c = atheriaAllianceCouleur(server, a.id)
    var niv = typeof atheriaRenNiveauDe === 'function' ? atheriaRenNiveauDe(server, a.id) : 1
    var prefixe = '◆' + (niv > 1 ? niv : '') + ' '
    if (!sb.getPlayerTeam(voulue)) {
      server.runCommandSilent('team add ' + voulue)
      server.runCommandSilent('team modify ' + voulue + ' color ' + c.texte)
      server.runCommandSilent('team modify ' + voulue + ' friendlyFire false')
      server.runCommandSilent('team modify ' + voulue + ' seeFriendlyInvisibles true')
    }
    // le niveau de renommée devant le nom (◆, ◆2, ◆3…), changé seulement quand il bouge
    if (ALLIANCE_PREFIXES[voulue] != prefixe) {
      ALLIANCE_PREFIXES[voulue] = prefixe
      server.runCommandSilent('team modify ' + voulue + ' prefix ' + JSON.stringify({ text: prefixe, color: c.texte }))
    }
    if (!actuelle || String(actuelle.getName()) != voulue) server.runCommandSilent('team join ' + voulue + ' ' + p.username)
  })
  if (server.tickCount % 12000 == 37) atheriaAllianceCouleursMenage(server)
})
