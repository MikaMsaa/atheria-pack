// ESSAI PC 25/12 (fil des sons, passe G) — écrit par le fil du PC, UNIQUEMENT dans la copie d'essai (kubejs/server_scripts).
// Note chaque blessure d'un joueur dans le journal serveur de KubeJS : « [ESSAI SONS] <ms> blessure de <joueur> : <cause> ... ».
// Raison : la passe F a laissé le joueur du monde d'essai à 1 PV (téléporté dans la roche du Nether). La passe G va au-dessus
// du plafond du Nether ; si une blessure arrive quand même, on saura quand et pourquoi.
NativeEvents.onEvent('ichttt.mods.firstaid.api.event.FirstAidLivingDamageEvent', event => {
  try {
    var p = event.getEntity()
    if (p.level.isClientSide()) return
    var cause = '?'
    try { cause = '' + event.getSource().getMsgId() } catch (e1) { try { cause = '' + event.getSource() } catch (e2) { } }
    console.info('[ESSAI SONS] ' + Date.now() + ' blessure de ' + p.username + ' : ' + cause + ' ; vie ' + p.health + ' ; monde ' + p.level.dimension + ' ; pos ' + Math.floor(p.x) + ' ' + Math.floor(p.y) + ' ' + Math.floor(p.z))
  } catch (e) { }
})
