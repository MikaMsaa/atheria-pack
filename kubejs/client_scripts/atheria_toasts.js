// Atheria - bulles « Minecraft » retirées (audit qualité 4/12, « un vrai jeu, pas un énième modpack »).
// Au banc d'essai, la première armure en netherite affiche « Défi accompli ! Couvrez-moi de débris » en haut à droite,
// pile à l'endroit où arrivent la radio et les messages du jeu (atheria_hud). Atheria a ses propres retours (quêtes,
// carnet, radio) : les bulles vanilla de progrès, de recettes et de tutoriel n'apportent rien et cassent l'ambiance.
// Retirées aussi : l'avertissement « Impossible de vérifier les messages » à la connexion (rien à faire côté joueur).
// Les autres bulles (FTB Quests, erreurs de packs, sauvegardes…) restent affichées.
// (instanceof et non getClass : KubeJS interdit getClass, l'erreur coupait la connexion au premier toast de recette)
var ATHERIA_TOASTS_MASQUES = [
  Java.loadClass('net.minecraft.client.gui.components.toasts.AdvancementToast'),
  Java.loadClass('net.minecraft.client.gui.components.toasts.RecipeToast'),
  Java.loadClass('net.minecraft.client.gui.components.toasts.TutorialToast')
]
var ATHERIA_SYSTEM_TOAST = Java.loadClass('net.minecraft.client.gui.components.toasts.SystemToast')
var ATHERIA_SYSTEM_TOAST_ID = Java.loadClass('net.minecraft.client.gui.components.toasts.SystemToast$SystemToastId')

NativeEvents.onEvent('net.neoforged.neoforge.client.event.ToastAddEvent', event => {
  try {
    var t = event.getToast()
    if (t == null) return
    for (var i = 0; i < ATHERIA_TOASTS_MASQUES.length; i++) if (t instanceof ATHERIA_TOASTS_MASQUES[i]) { event.setCanceled(true); return }
    if (t instanceof ATHERIA_SYSTEM_TOAST && t.getToken() == ATHERIA_SYSTEM_TOAST_ID.UNSECURE_SERVER_WARNING) event.setCanceled(true)
  } catch (e) {
    // jamais d'erreur ici : une exception dans un paquet réseau déconnecte le joueur
  }
})
