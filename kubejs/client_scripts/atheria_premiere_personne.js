// Vue à la première personne (/bug n° 32, 31/12). First Person Model montre le vrai corps du joueur : Spore y dessine ses
// armes à 2 mains 2,5 fois plus grandes qu'un objet normal, et leur garde les tient devant le visage. Le mod a déjà une liste
// d'objets tenus à la manière classique (fusils, arcs, carte) : on y ajoute ces 5 armes à chaque connexion, en mémoire, sans
// remplacer config/firstperson.json, qui garde les réglages de chaque joueur. Le mouvement de combat, lui, montre toujours l'arme.
ClientEvents.loggedIn(event => {
  try {
    var fpm = Java.loadClass('dev.tr7zw.firstperson.FirstPersonModelCore').instance
    var manquent = ['armads', 'cleaver', 'greatsword', 'halberd', 'maul'].map(n => 'spore:' + n).filter(id => !fpm.getConfig().autoVanillaHands.contains(id))
    if (!manquent.length) return
    manquent.forEach(id => fpm.getConfig().autoVanillaHands.add(id))
    fpm.getLogicHandler().reloadAutoVanillaHandsSettings()
  } catch (e) {
    console.error('[Atheria première personne] ' + e)
  }
})
