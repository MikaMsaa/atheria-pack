// Atheria - objets et blocs donnés seulement par les quêtes (Mika 30/12). La mécanique : server_scripts/atheria_recompenses_uniques.js.
StartupEvents.registry('item', event => {
  event.create('atheria:carte_vip').displayName('Carte VIP d\'Eniy').texture('atheria:item/carte_vip').maxStackSize(1).rarity('epic')
    .tooltip(Text.gray('Garde-la sur toi : chaque jour, Eniy te réserve un article rare.'))
  event.create('atheria:disque_atheria').displayName('Disque d\'Atheria').texture('atheria:item/disque_atheria').maxStackSize(1).rarity('rare').jukeboxPlayable('atheria:atheria', true)
})

// trophées des lieux : maquettes sur socle (modèles générés par trophees.py). « _trophy » : la base les compte comme décor
StartupEvents.registry('block', event => {
  var t = (id, nom, genre) => event.create('atheria:' + id + '_trophy').displayName((genre || 'Trophée') + ' : ' + nom).soundType('stone').mapColor('gold').hardness(0.6).resistance(6)
    .notSolid().defaultCutout().suffocating(false).viewBlocking(false).box(2, 0, 2, 14, 12, 14).parentModel('atheria:block/' + id + '_trophy')
  t('maison', 'la maison abandonnée'); t('ferme', 'la ferme'); t('camp', 'le camp'); t('manoir', 'le manoir'); t('tour', 'la tour')
  t('radio', 'la station radio'); t('station', 'la station Total'); t('mine', 'la mine'); t('infeste', 'les lieux infestés'); t('armee', 'le camp de l\'armée')
  t('bunker', 'le bunker'); t('ruine', 'les ruines'); t('paysage', 'les 3 paysages')
  // 50 contrats pour une faction, puis la fin de chaque chapitre
  t('paf', 'PAF'); t('goblini', 'Goblini'); t('passeurs', 'Passeurs'); t('enfants', 'Enfants du Choléra'); t('coconi', 'Refuge de Coconi')
  t('sud', 'Pêcheurs du Sud'); t('coupeurs', 'Coupeurs')
  ;['Les Murs', 'La Route 20', 'Les Goblini', 'Sous la ville', 'Petite-Terre', 'La nuit du CHM'].forEach((n, i) => t('chapitre' + (i + 1), n, 'Souvenir'))
})
