// Atheria - appareils volants : objets, établis fixes, chantier, kérosène (Mika 26/12 : « le craft sera long et dur à faire,
// ça ne doit pas être à la portée du premier venu »). La mécanique est dans server_scripts/atheria_aeronefs.js.
// Modèles : kubejs/assets/atheria/models/block (générés par sources/atheria-vehicules/modeles/aeronefs_blocs.py).
StartupEvents.registry('item', event => {
  var o = (id, nom, pile, rarete) => { var i = event.create('atheria:' + id).displayName(nom).texture('atheria:item/' + id).maxStackSize(pile); if (rarete) i.rarity(rarete) }
  o('plan_avion_civil', 'Plan d\'appareil civil', 1, 'rare')
  o('plan_helico_guerre', 'Plan d\'hélicoptère de guerre', 1, 'epic')
  o('plan_appareil_ancien', 'Plan d\'appareil d\'avant-guerre', 1, 'epic')
  o('turbine_aerienne', 'Turbine révisée', 1, 'rare')
  o('rotor_aerien', 'Rotor équilibré', 1, 'rare')
  o('electronique_vol', 'Électronique de bord', 1, 'rare')
  o('blindage_aerien', 'Blindage léger', 1, 'rare')
  o('piece_aerienne', 'Pièce d\'aéronef', 16, 'uncommon')
  o('bidon_kerosene', 'Bidon de kérosène', 4, 'uncommon')
})

StartupEvents.registry('block', event => {
  // posés par le serveur dans des lieux fixes, ou suivis par lui : rien ne les casse, ni pioche ni explosion ni piston
  var b = (id, nom, boites, lumiere, objet) => {
    var c = event.create('atheria:' + id).displayName(nom).soundType('metal').mapColor('metal').unbreakable().resistance(3600000).noDrops().notSolid().defaultCutout().suffocating(false).viewBlocking(false)
    boites.forEach(x => c.box(x[0], x[1], x[2], x[3], x[4], x[5]))
    c.rightClick(e => { })   // le clic s'arrête au bloc côté joueur : l'objet en main ne répond pas par-dessus (la suite est dans atheria_aeronefs.js)
    if (lumiere) c.lightLevel(lumiere)
    if (!objet) c.noItem()
  }
  b('etabli_turbine', 'Banc de turbines', [[0, 0, 2, 16, 16, 14]])
  b('etabli_rotor', 'Banc d\'équilibrage de rotors', [[1, 0, 1, 15, 2, 15], [5, 2, 5, 11, 16, 11]])
  b('etabli_electronique', 'Banc d\'électronique', [[0, 0, 1, 16, 15, 15]], 0.4)
  b('etabli_blindage', 'Presse à blindage', [[0, 0, 1, 16, 9, 15], [0, 9, 1, 16, 16, 6]])
  b('raffinerie_kerosene', 'Raffinerie de kérosène', [[0, 0, 0, 16, 16, 16]], 0.5)
  b('mallette_plan', 'Mallette blindée', [[1, 0, 3, 15, 6, 13]], 0.2)
  b('chantier_aerien_1', 'Berceau de montage', [[0, 0, 0, 16, 9, 16]], 0, true)
  b('chantier_aerien_2', 'Appareil en montage', [[0, 0, 0, 16, 16, 16]])
  b('chantier_aerien_3', 'Appareil presque fini', [[0, 0, 0, 16, 16, 16]])
})

// vrai fluide : Immersive Vehicles refuse un carburant qui n'existe pas (le serveur tombait à la pose d'un appareil)
StartupEvents.registry('fluid', event => {
  event.create('atheria:kerosene').displayName('Kérosène').tint(0x5F8FC8).noBucket().noBlock()
})
