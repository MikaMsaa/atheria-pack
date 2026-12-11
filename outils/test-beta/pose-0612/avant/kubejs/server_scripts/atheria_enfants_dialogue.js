// Atheria - les 6 enfants de la station des veilleurs parlent dans notre boîte de dialogue (test bêta du 04/12).
// Avant : la boîte blanche d'Easy NPC, texte coupé. Leur preset porte maintenant le tag « dialogue.enfant_<nom> » ;
// ce script le pose aussi sur les enfants déjà en place dans le monde (leur état est gardé par atheria_pnj_quete).
NativeEvents.onEvent('net.neoforged.neoforge.event.entity.EntityJoinLevelEvent', event => {
  try {
    var e = event.getEntity()
    if (event.getLevel().isClientSide() || ('' + e.getType()).indexOf('easy_npc') < 0) return
    var tags = e.getTags().toArray()
    for (var i = 0; i < tags.length; i++) {
      var t = '' + tags[i]
      if (t.indexOf('enfant.') == 0) { e.addTag('dialogue.enfant_' + t.substring(7)); return }
    }
  } catch (err) {}
})
