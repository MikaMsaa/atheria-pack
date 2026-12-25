// ESSAI PC 25/12 (fil des sons) — UNIQUEMENT dans la copie d'essai (kubejs/server_scripts), à sortir après l'essai.
// 1) Imite atheria_live.js pour une soirée en cours : à la connexion, le moment en cours est renvoyé au joueur.
//    Réglage : kubejs/essai_sons_2512.json = { "connexion": "siege_vagues", "ticks": 200 } ; fichier absent : rien.
// 2) Télécommande sans clavier ni tchat : le pilote écrit kubejs/essai_sons_cmd.json, lu 4 fois par seconde :
//    { "id": 7, "m": "tournoi_duel" }            envoie le moment de musique à tous (comme atheriaSonsMusiqueTous)
//    { "id": 8, "m": "rallye_podium", "r": 14.6 } avec r (secondes)
//    { "id": 9, "cmd": "execute in minecraft:the_nether run tp @a 0 120 0" }   lance une commande du serveur
//    Chaque nouvel id est exécuté une fois. Journal serveur de KubeJS : « [ESSAI SONS] <ms> ... ».
PlayerEvents.loggedIn(event => {
  var m = '', ticks = 200
  try { var j = JsonIO.read('kubejs/essai_sons_2512.json'); if (j && j.connexion) { m = '' + j.connexion; if (j.ticks) ticks = Number(j.ticks) } } catch (e) { }
  if (!m) return
  var p = event.player
  p.server.scheduleInTicks(ticks, () => { p.sendData('atheria_musique', { m: m }); console.info('[ESSAI SONS] ' + Date.now() + ' renvoi ' + m + ' à ' + p.username) })
})
var ESSAI_SONS_ID = null
// reprise de G3 (fichier final) : musique à envoyer après une commande, voir « puis » plus bas
var ESSAI_SONS_SUITE = null
ServerEvents.tick(event => {
  var server = event.server
  if (ESSAI_SONS_SUITE && Date.now() >= ESSAI_SONS_SUITE.t) {
    var q = ESSAI_SONS_SUITE
    ESSAI_SONS_SUITE = null
    try {
      server.players.forEach(p => p.sendData('atheria_musique', { m: q.m }))
      console.info('[ESSAI SONS] ' + Date.now() + ' envoi ' + q.m + ' (id ' + q.id + ') ' + (Date.now() - q.t0) + ' ms après la commande (demandé : ' + q.ms + ')')
    } catch (e) { console.error('[ESSAI SONS] ' + e) }
  }
  if (server.tickCount % 5 != 0) return
  var j = null
  try { j = JsonIO.read('kubejs/essai_sons_cmd.json') } catch (e) { return }
  if (!j || j.id == null) return
  var id = '' + j.id
  if (ESSAI_SONS_ID === null) { ESSAI_SONS_ID = id; return }   // premier passage : on ne rejoue pas un ancien ordre
  if (id == ESSAI_SONS_ID) return
  ESSAI_SONS_ID = id
  try {
    if (j.m) {
      var m = '' + j.m
      server.players.forEach(p => p.sendData('atheria_musique', j.r == null ? { m: m } : { m: m, r: Number(j.r) }))
      console.info('[ESSAI SONS] ' + Date.now() + ' envoi ' + m + (j.r == null ? '' : ' r=' + j.r) + ' (id ' + id + ')')
    }
    if (j.cmd) {
      var r = server.runCommandSilent('' + j.cmd)
      var tCmd = Date.now()
      console.info('[ESSAI SONS] ' + tCmd + ' commande « ' + j.cmd + ' » = ' + r + ' (id ' + id + ')')
      // reprise de G3 : { "id": 13, "cmd": "…", "puis": "fin", "ms": 0 } = la commande puis, DANS LE MÊME TICK du serveur,
      // la musique « puis » à tous (ordre du vrai tournoi : sa fin ramène les joueurs puis envoie « fin ») ;
      // ms > 0 : la musique part au premier tick du serveur situé ms millisecondes après la commande
      if (j.puis) {
        var pm = '' + j.puis, pms = j.ms == null ? 0 : Number(j.ms)
        if (!(pms > 0)) {
          server.players.forEach(p => p.sendData('atheria_musique', { m: pm }))
          console.info('[ESSAI SONS] ' + Date.now() + ' envoi ' + pm + ' (id ' + id + ') ' + (Date.now() - tCmd) + ' ms après la commande (demandé : 0, même tick du serveur)')
        } else ESSAI_SONS_SUITE = { t: tCmd + pms, t0: tCmd, m: pm, id: id, ms: pms }
      }
    }
    // passe G (ajouts du fil du PC, demandés par le coordinateur pour « s ») :
    //   { "id": 10, "s": "podium_tournoi_3" }   envoie le signal court à tous (comme le fait le serveur : atheria_signal)
    //   { "id": 11, "etat": 1 }                  écrit la vie, la faim, le monde et la position de chaque joueur
    //   { "id": 12, "soin": 1 }                  soigne chaque joueur comme le rallye le fait (ralSoigner : chaque partie du corps de First Aid)
    if (j.s) {
      var sg = '' + j.s
      server.players.forEach(p => p.sendData('atheria_signal', { s: sg }))
      console.info('[ESSAI SONS] ' + Date.now() + ' signal ' + sg + ' (id ' + id + ')')
    }
    if (j.soin) {
      server.players.forEach(p => {
        var av = p.health
        try { if (typeof ralSoigner === 'function') ralSoigner(p); else p.setHealth(p.maxHealth) } catch (e2) { console.info('[ESSAI SONS] ' + Date.now() + ' soin impossible : ' + e2) }
        console.info('[ESSAI SONS] ' + Date.now() + ' soin de ' + p.username + ' : vie ' + av + ' -> ' + p.health + ' (id ' + id + ')')
      })
    }
    if (j.etat) {
      var ne = 0
      server.players.forEach(p => { ne++; console.info('[ESSAI SONS] ' + Date.now() + ' etat ' + p.username + ' vie ' + p.health + ' faim ' + p.foodData.getFoodLevel() + ' monde ' + p.level.dimension + ' pos ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ' ' + p.z.toFixed(1) + ' (id ' + id + ')') })
      if (!ne) console.info('[ESSAI SONS] ' + Date.now() + ' etat : aucun joueur (id ' + id + ')')
    }
  } catch (e) { console.error('[ESSAI SONS] ' + e) }
})
