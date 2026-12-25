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
  // « monde prêt » de secours (audit 4/12, D11) : atheria_accueil le donne quand le jeu a fini de charger (cadence stable, 60 s au plus).
  // S'il n'a pas pu, on le donne 70 s après la fin des écrans de chargement. (5/12 : à 14 s, ce secours lançait la vidéo
  // en plein chargement, avant le signal du mod ; elle saccadait pendant ses 20 premières secondes.)
  if (!atheriaVideo.mondePret) {
    if (/ReceivingLevelScreen|LevelLoadingScreen|ConnectScreen/.test(Client.screen ? '' + Client.screen : '')) atheriaVideo.enJeu = 0
    else if (++atheriaVideo.enJeu >= 1400) { atheriaVideo.mondePret = true; p.sendData('atheria_monde_pret', {}) }
  }
  if (atheriaVideo.envoye) return
  var ecran = Client.screen ? '' + Client.screen : ''
  if (/conditionalvideos|watermedia/i.test(ecran)) { atheriaVideo.vue = true; return }
  if (/ReceivingLevelScreen|LevelLoadingScreen|ConnectScreen/.test(ecran)) return
  atheriaVideo.pret++
  // 5/12 : 2400 ticks (la vidéo peut maintenant partir jusqu'à 80 s après l'arrivée, plus ~10 s d'ouverture du lecteur)
  if (atheriaVideo.vue || atheriaVideo.pret > 2400) {
    p.sendData('atheria_video_finie', {})
    atheriaVideo.envoye = true
  }
})
