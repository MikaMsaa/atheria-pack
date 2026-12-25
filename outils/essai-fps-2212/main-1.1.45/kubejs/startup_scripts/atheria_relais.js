// Atheria - relais d'événements de mods écoutés une seule fois par lancement du jeu (Mika 6/12, objectifs par sons).
// Les scripts serveur se rechargent (/reload) : s'ils s'abonnaient eux-mêmes aux événements de FTB Quests, chaque
// rechargement ajouterait un abonné de plus. Ici on s'abonne une fois ; les scripts serveur rangent leurs fonctions
// dans global.atheriaRelais (atheria_objectifs.js), remplacées à chaque /reload.
global.atheriaRelais = {}
try {
  var EvC = Java.loadClass('dev.ftb.mods.ftbquests.events.ObjectCompletedEvent')
  var EvS = Java.loadClass('dev.ftb.mods.ftbquests.events.ObjectStartedEvent')
  var ER = Java.loadClass('dev.architectury.event.EventResult')
  EvC.TASK.register(ev => {
    try { if (global.atheriaRelais.tache) global.atheriaRelais.tache(ev) } catch (e) { console.error('[Atheria relais] tâche : ' + e) }
    return ER.pass()
  })
  // quête finie : page « Histoire / Annexe, pourquoi, reçu » (atheria_quetes_clarte.js, Mika 7/12)
  EvC.QUEST.register(ev => {
    try { if (global.atheriaRelais.fin) global.atheriaRelais.fin(ev) } catch (e) { console.error('[Atheria relais] quête finie : ' + e) }
    return ER.pass()
  })
  EvS.QUEST.register(ev => {
    try { if (global.atheriaRelais.quete) global.atheriaRelais.quete(ev) } catch (e) { console.error('[Atheria relais] quête : ' + e) }
    return ER.pass()
  })
} catch (e) {
  console.error('[Atheria relais] FTB Quests : ' + e)
}
