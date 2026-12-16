// Atheria - nom d'alliance (Mika 15/12 : « en créant l'alliance on a le droit de choisir un nom »).
// FTB Teams le permet déjà : bouton « Mon alliance » de l'inventaire > « Créer une alliance » > champ « Nom de l'alliance »
// (textes en français : kubejs/assets/ftbteams/lang/fr_fr.json). Laissé vide, FTB Teams l'appelle « Pseudo's Party » :
// on la renomme alors « Alliance de Pseudo » et on montre au chef où changer le nom (roue dentée de « Mon alliance »).
// Vérifié toutes les 20 s pour les joueurs connectés (rien à faire au démarrage : les anciens noms anglais sont repris aussi).
var ALLIANCE_NOM = { anglais: /'s (Party|Team)$/ }

function atheriaAllianceNomVerifier(server) {
  var api
  try { api = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI').api() } catch (e) { return }
  if (!api.isManagerLoaded()) return
  var TP = Java.loadClass('dev.ftb.mods.ftbteams.api.property.TeamProperties')
  server.players.forEach(p => {
    try {
      var t = api.getManager().getTeamForPlayerID(p.uuid)
      if (!t.isPresent() || t.get().isPlayerTeam()) return
      var team = t.get()
      if (String(team.getOwner()) != String(p.uuid)) return
      var nom = String(team.getProperty(TP.DISPLAY_NAME))
      if (!ALLIANCE_NOM.anglais.test(nom)) return
      var nouveau = 'Alliance de ' + p.username
      team.setProperty(TP.DISPLAY_NAME, nouveau)
      team.markDirty()
      team.syncOnePropertyToAll(server, TP.DISPLAY_NAME, nouveau)
      atheriaHudBanniere(p, 'info', 'Alliance', 'Alliance de ' + p.username,
        'Pour la renommer : inventaire, bouton « Mon alliance », roue dentée, « Nom de l\'alliance ».')
      console.info('[Atheria alliance] ' + nom + ' -> ' + nouveau)
    } catch (e) {
      console.warn('[Atheria alliance] nom : ' + e)
    }
  })
}

ServerEvents.tick(event => { if (event.server.tickCount % 400 == 150) atheriaAllianceNomVerifier(event.server) })
