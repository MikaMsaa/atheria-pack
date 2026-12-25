// ESSAI PC 25/12 (fil des sons) — sonde, UNIQUEMENT dans la copie d'essai, à retirer après l'essai.
// Écrit dans le journal client de KubeJS (logs/kubejs/client.log) des lignes « [SONDE] <ms> ... » :
//   joue <catégorie> <id>          un son de musique ou un son d'Atheria demandé au moteur (après les refus)
//   refuse <catégorie> <id>        un son refusé par un écouteur (une seule musique à la fois)
//   etat <ce qui joue> | ecran=... | monde=...   à chaque changement
var SONDE_SONS = { etat: '' }
NativeEvents.onEvent('net.neoforged.neoforge.client.event.sound.PlaySoundEvent', event => {
  try {
    var o = event.getOriginalSound(); if (o == null) return
    var src = String(o.getSource()).toLowerCase(), id = String(o.getLocation())
    if (src != 'music' && id.indexOf('atheria') != 0 && !/goat_horn|challenge_complete|raid\.horn|lightning_bolt\.impact/.test(id)) return
    console.info('[SONDE] ' + Date.now() + (event.getSound() == null ? ' refuse ' : ' joue ') + src + ' ' + id)
  } catch (e) { }
})
ClientEvents.tick(event => {
  try {
    if (!Client.player || !Client.level) { if (SONDE_SONS.etat != 'hors du monde') { SONDE_SONS.etat = 'hors du monde'; console.info('[SONDE] ' + Date.now() + ' etat hors du monde') } return }
    var s = ATHERIA_SONS, sm = Client.getSoundManager(), a = []
    if (s.fond && sm.isActive(s.fond)) a.push('fond')
    if (s.piste && sm.isActive(s.piste)) a.push('piste:' + s.humeur)
    if (s.siege && s.siege.inst && sm.isActive(s.siege.inst)) a.push(s.siege.cfg.id + ':' + s.siege.nom)
    if (s.siege && s.siege.pause) a.push('(en attente:' + s.siege.nom + ')')
    var prot = false; try { prot = Java.loadClass('fr.atheria.accueil.client.SonChargement').protegee() } catch (e) { }
    if (prot) a.push('chargement')
    var muet = false; try { muet = Java.loadClass('org.mateof24.conditionalvideos.video.VideoAudioState').shouldMuteAudio() } catch (e) { }
    if (muet) a.push('video-muet')
    var ecran = Client.screen ? ('' + Client.screen).replace(/@.*/, '').split('.').pop() : ''
    var k = (a.join('+') || 'rien') + ' | ecran=' + ecran + ' | monde=' + Client.level.dimension().location()
    if (k != SONDE_SONS.etat) { SONDE_SONS.etat = k; console.info('[SONDE] ' + Date.now() + ' etat ' + k) }
  } catch (e) { }
})
