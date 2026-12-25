// Atheria - un clic droit sur un objet qui ne s'utilise pas dit pourquoi (bêta du 05/12, Mika : « beaucoup d'items ne
// fonctionnent pas, surtout ceux ajoutés » ; les joueurs ne lisent pas les infobulles et cliquent).
// Essai du 05/12 : tous les consommables se consomment ; restent les objets de quête, les pièces de dossier, les clés,
// le masque et ses filtres, qui n'ont rien à faire d'un clic droit. Avant : aucun retour, l'objet avait l'air cassé.
// Ce script ne touche qu'aux objets « atheria: » sans comportement ; tout le reste garde son clic.
var MODE_EMPLOI = {
  // objets qui ont déjà leur clic (campagne, fusée, véhicules, carte routière) ou qui se mangent : on ne dit rien
  sans: ['carnet_survivant', 'radio_portative', 'boitier_ecoute', 'carte_caf', 'cendre_grise', 'fusee_eclairante', 'kit_siphon',
    'pieces_vehicule', 'carte_routiere', 'bidon_essence', 'antifongique', 'decoction_fundi', 'chocolat_dubai', 'ration',
    'ration_luxe', 'trousse_soins', 'poisson_seche', 'serum_zamani', 'sifflet_zamani'],
  textes: {
    masque_artisanal: 'Garde ce masque dans ton sac : il filtre l\'air tout seul tant qu\'il te reste un filtre à charbon.',
    detecteur_gaz: 'Garde-le dans ton sac quand tu descends sous terre : plus il bipe vite, plus une poche de gaz est proche. Ne casse pas la roche là où il s\'affole.',
    filtre: 'Garde tes filtres dans ton sac : ton masque en visse un neuf dès que l\'ancien est usé.',
    // audit 6/12 (Mika : « une utilité à chaque objet ajouté »)
    pass_culture_expire: 'Périmé depuis la fin du monde. Eniy le rachète quand même, 4 bons : il collectionne.',
    puff_eniy: 'Le Puff doré d\'Eniy. Il te le rachète 25 bons, ou tu le gardes pour frimer.',
    bandana_coupeur: 'Garde-le sur toi : les Coupeurs croient que t\'es de la famille et leur péage passe à moitié prix.',
    insigne_soiree: 'Souvenir d\'une soirée tenue jusqu\'au bout. Il se garde, il ne s\'échange pas.',
    sac_vivres: 'Ramène ce sac à la PAF, à la porte : il compte pour la soirée.',
    caisse_paf: 'Ramène cette caisse au point de livraison du convoi.'
  },
  defaut: 'Cet objet ne s\'utilise pas d\'un clic. Garde-le sur toi : passe la souris dessus dans ton sac pour voir à quoi il sert.',
  dernier: {}
}

ItemEvents.rightClicked(event => {
  try {
    var p = event.player
    if (!p || p.level.isClientSide() || ('' + event.hand) != 'MAIN_HAND') return
    var id = '' + event.item.id
    if (id.indexOf('atheria:') != 0) return
    var nom = id.substring(8)
    if (nom.indexOf('archive_') == 0 || MODE_EMPLOI.sans.indexOf(nom) >= 0) return
    var t = Date.now(), cle = '' + p.username
    if (MODE_EMPLOI.dernier[cle] && t - MODE_EMPLOI.dernier[cle] < 4000) return
    MODE_EMPLOI.dernier[cle] = t
    atheriaHudAction(p, id, MODE_EMPLOI.textes[nom] || MODE_EMPLOI.defaut, '')
  } catch (e) {}
})
