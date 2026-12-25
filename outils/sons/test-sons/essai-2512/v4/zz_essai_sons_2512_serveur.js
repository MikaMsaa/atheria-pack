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
ServerEvents.tick(event => {
  var server = event.server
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
      console.info('[ESSAI SONS] ' + Date.now() + ' commande « ' + j.cmd + ' » = ' + r + ' (id ' + id + ')')
    }
  } catch (e) { console.error('[ESSAI SONS] ' + e) }
})
