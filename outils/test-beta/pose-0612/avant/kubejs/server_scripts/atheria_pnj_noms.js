// Atheria - noms des PNJ (Mika 01/12 : « les noms des pnj visibles uniquement quand le joueur a son curseur dessus, sauf les pnj de quête »).
// Easy NPC lit la visibilité du nom dans ses attributs d'affichage (NAME_VISIBILITY), pas dans CustomNameVisible.
// MOUSE_OVER : le nom n'apparaît que sous le réticule du joueur. Les PNJ de quête (tag dialogue.*, posés sur la carte)
// n'ont pas cet attribut : ils gardent le réglage par défaut d'Easy NPC, nom toujours affiché.
// La liste complète des attributs est écrite (valeurs par défaut d'Easy NPC 7.17.1), seul NAME_VISIBILITY change.
function atheriaPnjAffichage(nom) {
  return 'DisplayAttribute:[{Type:"LIGHT_LEVEL",Int:0},{Type:"VISIBLE",Bool:1b},{Type:"VISIBLE_AT_DAY",Bool:1b},{Type:"VISIBLE_AT_NIGHT",Bool:1b},' +
    '{Type:"VISIBLE_IN_CREATIVE",Bool:1b},{Type:"VISIBLE_IN_SPECTATOR",Bool:1b},{Type:"VISIBLE_IN_STANDARD",Bool:1b},{Type:"VISIBLE_TO_OWNER",Bool:1b},' +
    '{Type:"VISIBLE_TO_TEAM",Bool:1b},{Type:"INTERACTION_WHEN_INVISIBLE",Bool:1b},{Type:"NAME_VISIBILITY",Text:"' + (nom || 'MOUSE_OVER') + '"},' +
    '{Type:"OPACITY",Int:100},{Type:"BOSS_BAR_COLOR",Text:"PURPLE"},{Type:"BOSS_BAR_RANGE",Int:32},{Type:"BOSS_BAR_STYLE",Text:"PROGRESS"},{Type:"SHOW_BOSS_BAR",Bool:0b}]'
}
// nom en texte JSON pour CustomName, entre apostrophes SNBT
function atheriaPnjNom(texte, couleur) {
  return "'" + JSON.stringify({ text: String(texte), color: couleur }).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'"
}
