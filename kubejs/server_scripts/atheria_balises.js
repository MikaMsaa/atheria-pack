// Atheria - balises de la carte et de la boussole (revue du 16/12, Mika : « encore plus visuel »).
// Ce qui se passe sur l'île et qu'il faut pouvoir trouver sans lire de coordonnées : le secteur d'un largage annoncé,
// la caisse posée, le porteur du butin noir, les avant-postes (à la couleur de l'alliance qui les tient) et celui qu'on
// est en train de vous prendre. Chaque mécanique dit ce qu'elle montre à CE joueur (atheriaLargBalises, atheriaApBalises) :
// [genre, nom, x, z, couleur, flou]. Le HUD (1.1.23) les pose sur la boussole ; la grande carte les reçoit avec les alliés
// (atheria_carte.js). Envoyé quand la liste change, et rappelé toutes les 10 s (le HUD l'oublie au bout de 25 s).
var BALISES_ENVOI = {}   // uuid -> [json, heure]

function atheriaBalisesDe(p) {
  var l = []
  if (String(p.level.dimension) != 'minecraft:overworld') return l
  ;[typeof atheriaLargBalises === 'function' ? atheriaLargBalises : null, typeof atheriaApBalises === 'function' ? atheriaApBalises : null, typeof atheriaVehBalises === 'function' ? atheriaVehBalises : null, typeof atheriaReperesBalises === 'function' ? atheriaReperesBalises : null,
    typeof atheriaChmBalises === 'function' ? atheriaChmBalises : null].forEach(f => {
    if (!f) return
    try { f(p).forEach(b => l.push(b)) } catch (x) { console.warn('[Atheria balises] ' + x) }
  })
  return l
}

ServerEvents.tick(event => {
  var server = event.server
  if (server.tickCount % 40 != 29) return
  var now = Date.now()
  server.players.forEach(p => {
    var json = JSON.stringify(atheriaBalisesDe(p)), k = String(p.uuid), avant = BALISES_ENVOI[k]
    if (avant && avant[0] == json && now - avant[1] < 10000) return
    BALISES_ENVOI[k] = [json, now]
    atheriaHud(p, { t: 'balises', json: json })
  })
})

PlayerEvents.loggedOut(event => { delete BALISES_ENVOI[String(event.player.uuid)] })
