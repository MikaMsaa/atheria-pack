// Atheria - côté joueur de l'enchaînement de l'intro (voir server_scripts/atheria_intro_video.js).
// Prévient le serveur quand l'écran vidéo de Conditional Videos se ferme (vue en entier ou passée).
// Si aucune vidéo n'apparaît dans les 30 s (le lecteur WATERMeDIA met ~10 s à s'ouvrir, test 02/12) après l'arrivée (mod absent, déjà vue), on prévient aussi.
var atheriaVideo = { joueur: null, vue: false, envoye: false, pret: 0, ouverte: false, enJeu: 0, mondePret: false }
ClientEvents.tick(event => {
  var p = Client.player
  if (!p || !Client.level) return
  // chaque ouverture / fermeture d'un écran vidéo (ouverture du jour 1, atheria_ouverture.js)
  var video = Client.screen != null && /conditionalvideos|watermedia/i.test('' + Client.screen)
  if (video != atheriaVideo.ouverte) {
    atheriaVideo.ouverte = video
    p.sendData(video ? 'atheria_video_ouverte' : 'atheria_video_fermee', {})
  }
  if (atheriaVideo.joueur !== p) { atheriaVideo.joueur = p; atheriaVideo.vue = false; atheriaVideo.envoye = false; atheriaVideo.pret = 0; atheriaVideo.enJeu = 0; atheriaVideo.mondePret = false }
  // « monde prêt » de secours (audit 4/12, D11) : atheria_accueil le donne dès que le jeu tourne sans à-coup (12 s au plus).
  // S'il n'a pas pu (écran ouvert par-dessus la carte de chargement), on le donne 14 s après la fin des écrans de chargement.
  if (!atheriaVideo.mondePret) {
    if (/ReceivingLevelScreen|LevelLoadingScreen|ConnectScreen/.test(Client.screen ? '' + Client.screen : '')) atheriaVideo.enJeu = 0
    else if (++atheriaVideo.enJeu >= 280) { atheriaVideo.mondePret = true; p.sendData('atheria_monde_pret', {}) }
  }
  if (atheriaVideo.envoye) return
  var ecran = Client.screen ? '' + Client.screen : ''
  if (/conditionalvideos|watermedia/i.test(ecran)) { atheriaVideo.vue = true; return }
  if (/ReceivingLevelScreen|LevelLoadingScreen|ConnectScreen/.test(ecran)) return
  atheriaVideo.pret++
  if (atheriaVideo.vue || atheriaVideo.pret > 600) {
    p.sendData('atheria_video_finie', {})
    atheriaVideo.envoye = true
  }
})
