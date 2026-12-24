// Atheria - /test pour les bêta-testeurs (opérateurs) : déclencher à la demande ce qui arrive d'habitude tout seul,
// pour l'essayer sans attendre (Mika 28/11 : « ils peuvent tester avec des commandes et en condition naturelle »).
//   /test                      la liste, chaque ligne se clique (la commande s'écrit dans le chat)
//   /test tempete [fin]        tempête de cendres de 10 min (air toxique dehors, infectés plus nombreux)
//   /test horde                la horde de ce soir arrive maintenant sur toi (The Hordes, 5 min)
//   /test lune sang|super|bleue|recolte|superlune|fin  cette lune tout de suite (passe au lever de la lune, 13250)
//   /test zoom  rejoue le zoom de connexion sur toi
//   /test lune cine [sang|super|bleue|recolte|superlune]  joue la cinématique de lune maintenant, sans changer la lune
//   /test cargaison [fin]      la caisse des contrebandiers posée à moins de 20 blocs, annonce radio comprise
//   /test coupeurs [attaque]   les Coupeurs t'arrêtent (péage) ; « attaque » : ils sortent directement
//   /test prime [fin]          te voilà recherché (prime de 30 bons, position à la radio)
//   /test pvp proteger|finir|normal   protection des 3 premières heures : forcée, retirée, ou comptée normalement
//   /test gaz                  une poche de gaz à 2 blocs devant toi
//   /test pompe [semaine]      remplit les pompes de la station la plus proche, ou force sa livraison de la semaine
//   /test zone                 palier du lieu (butin et danger), zone sûre, zone rouge, bonus de quêtes
//   /test nuit | jour          passe à la tombée de la nuit ou au matin
// Chaque essai est noté dans la mémoire de /bug (« commande /test ... ») : un retour envoyé juste après le montre.
var TEST_LISTE = [
  ['tempete', 'tempête de cendres, 10 min', '/test tempete fin pour l\'arrêter'],
  ['horde', 'la horde arrive sur toi, 5 min', ''],
  ['lune sang', 'lune de sang maintenant, avec sa cinématique', 'super, bleue, recolte, superlune : les autres lunes ; fin : lune normale'],
  ['lune cine', 'rejoue la cinématique de lune ici', 'ajoute sang, super, bleue, recolte ou superlune'],
  ['cargaison', 'caisse des contrebandiers près de toi', '/test cargaison fin pour la retirer'],
  ['coupeurs', 'les Coupeurs t\'arrêtent (péage)', 'attaque : ils sortent directement'],
  ['prime', 'tu deviens recherché', '/test prime fin pour l\'effacer'],
  ['pvp finir', 'plus de protection des 3 h', 'proteger : protégé 3 h ; normal : temps de jeu réel'],
  ['gaz', 'poche de gaz devant toi', 'une flamme la fait exploser'],
  ['zone', 'palier du lieu, zone sûre, zone rouge', ''],
  ['pompe', 'remplit les pompes de la station la plus proche', 'semaine : livraison de la semaine, au hasard'],
  ['nuit', 'tombée de la nuit', 'jour : le matin']
]

function testDire(p, texte, couleur) {
  atheriaHudAction(p, 'minecraft:command_block', texte, couleur || 'vert')
}

function testLune(ctx, id, nom) {
  var p = ctx.source.player, server = ctx.source.server
  if (!p) return 0
  // EC2 ne change la lune que la nuit et par ciel clair. La pluie met 4 s à cesser après « weather clear » : demandée
  // plus tôt, la lune était refusée sans rien dire au joueur (PC 24/12, lune restée blanche).
  var pluie = p.level.isRaining() || p.level.isThundering()
  server.runCommandSilent('weather clear')
  server.runCommandSilent('time set 13250') // la lune se lève à 13300
  server.scheduleInTicks(pluie ? 100 : 10, () => {
    server.runCommand('ec setLunarEvent ' + (id || 'enhancedcelestials2core:default'))
    LUNES_CE_SOIR = id == 'enhancedcelestials2defaultlunarevents:super_blood_moon' ? 2 : id == 'enhancedcelestials2defaultlunarevents:blood_moon' ? 1 : 0
    testDire(p, nom, id ? 'rouge' : 'vert')
  })
  return 1
}

ServerEvents.commandRegistry(event => {
  var C = event.commands
  var racine = C.literal('test').requires(s => s.hasPermission(2))
  var joueur = (ctx, f) => { var p = ctx.source.player; if (!p) return 0; try { return f(p, ctx.source.server) || 1 } catch (e) { console.error('[Atheria test] ' + e); testDire(p, 'Essai impossible : ' + e, 'rouge'); return 0 } }

  racine.executes(ctx => {
    ctx.source.sendSystemMessage(Text.gold('Essais des testeurs : clique une ligne, la commande s\'écrit dans le chat.'))
    TEST_LISTE.forEach(l => {
      var ligne = Text.yellow('/test ' + l[0]).clickSuggestCommand('/test ' + l[0]).append(Text.white(' : ' + l[1]))
      if (l[2]) ligne = ligne.append(Text.gray(' (' + l[2] + ')'))
      ctx.source.sendSystemMessage(ligne)
    })
    ctx.source.sendSystemMessage(Text.gray('Un problème ? F8 sur le moment, puis /bug.'))
    return 1
  })

  racine.then(C.literal('tempete')
    .executes(ctx => joueur(ctx, (p, s) => { atheriaTempeteDebut(s); testDire(p, 'Tempête de cendres pour 10 min. Masque dehors.', 'ambre') }))
    .then(C.literal('fin').executes(ctx => joueur(ctx, (p, s) => { atheriaTempeteFin(s); testDire(p, 'Tempête terminée.') }))))

  racine.then(C.literal('horde').executes(ctx => joueur(ctx, (p, s) => {
    s.runCommandSilent('hordes start ' + p.username + ' 6000')
    testDire(p, 'La horde arrive sur toi (5 min).', 'rouge')
  })))

  racine.then(C.literal('lune')
    .then(C.literal('sang').executes(ctx => testLune(ctx, 'enhancedcelestials2defaultlunarevents:blood_moon', 'Lune de sang.')))
    .then(C.literal('super').executes(ctx => testLune(ctx, 'enhancedcelestials2defaultlunarevents:super_blood_moon', 'Super lune de sang.')))
    .then(C.literal('bleue').executes(ctx => testLune(ctx, 'enhancedcelestials2defaultlunarevents:blue_moon', 'Lune bleue.')))
    .then(C.literal('recolte').executes(ctx => testLune(ctx, 'enhancedcelestials2defaultlunarevents:harvest_moon', 'Lune de récolte.')))
    .then(C.literal('superlune').executes(ctx => testLune(ctx, 'enhancedcelestials2defaultlunarevents:super_moon', 'Super lune.')))
    .then(C.literal('fin').executes(ctx => testLune(ctx, null, 'Lune normale.')))
    .then(['sang', 'super', 'bleue', 'recolte', 'superlune'].reduce((n, g) => n.then(C.literal(g)
        .executes(ctx => joueur(ctx, (p) => { if (!atheriaLuneCineEssai(p, g)) testDire(p, 'Cinématique impossible ici.', 'rouge') }))),
      C.literal('cine').executes(ctx => joueur(ctx, (p) => { if (!atheriaLuneCineEssai(p, 'sang')) testDire(p, 'Cinématique impossible ici.', 'rouge') })))))

  racine.then(C.literal('zoom').executes(ctx => joueur(ctx, (p) => {
    if (!atheriaZoomConnexion(p)) testDire(p, 'Pas de place pour la caméra ici.', 'rouge')
  })))

  racine.then(C.literal('cargaison')
    .executes(ctx => joueur(ctx, (p, s) => { atheriaLargageRetire(s); atheriaLargagePose(s, ['ton point d\'essai', Math.floor(p.x), Math.floor(p.z)]); testDire(p, 'Caisse posée près de toi dans 3 s, cherche la fumée.') }))
    .then(C.literal('fin').executes(ctx => joueur(ctx, (p, s) => { atheriaLargageRetire(s); s.persistentData.remove('atheria_largage_fin'); testDire(p, 'Caisse retirée.') }))))

  racine.then(C.literal('coupeurs')
    .executes(ctx => joueur(ctx, (p) => { atheriaCoupeursArreter(p) }))
    .then(C.literal('attaque').executes(ctx => joueur(ctx, (p) => { atheriaCoupeursSortir(p) }))))

  racine.then(C.literal('prime')
    .executes(ctx => joueur(ctx, (p, s) => {
      var d = p.persistentData
      d.putInt('atheria_prime', 30)
      d.putLong('atheria_prime_fin', Date.now() + PRIME_DUREE)
      p.addTag('atheria_recherche')
      atheriaRadio(s, '« Avis à tous : ' + p.username + ' abat les siens. Prime : 30 bons CAF pour qui l\'arrête. »')
      atheriaHudBanniere(p, 'danger', 'Avis de recherche', 'Ta tête est mise à prix', '30 bons CAF. Hodina FM donne ta position toutes les 5 minutes.')
    }))
    .then(C.literal('fin').executes(ctx => joueur(ctx, (p) => {
      var d = p.persistentData
      d.remove('atheria_prime'); d.remove('atheria_prime_fin'); d.remove('atheria_meurtres')
      p.removeTag('atheria_recherche')
      testDire(p, 'Prime effacée.')
    }))))

  racine.then(C.literal('pvp')
    .then(C.literal('proteger').executes(ctx => joueur(ctx, (p) => { p.persistentData.putLong('atheria_pvp_test', Date.now() + PVP_DEBUT.heures * 3600 * 1000); testDire(p, 'Protégé contre les joueurs pendant ' + PVP_DEBUT.heures + ' h (essai).') })))
    .then(C.literal('finir').executes(ctx => joueur(ctx, (p) => { p.persistentData.putLong('atheria_pvp_test', -1); testDire(p, 'Plus de protection : les joueurs peuvent te blesser.', 'ambre') })))
    .then(C.literal('normal').executes(ctx => joueur(ctx, (p) => { p.persistentData.remove('atheria_pvp_test'); var m = atheriaPvpProtectionMin(p); testDire(p, m > 0 ? 'Protection normale : encore ' + atheriaPvpDuree(m) + ' de jeu.' : 'Protection normale : finie pour toi (plus de ' + PVP_DEBUT.heures + ' h de jeu).') }))))

  racine.then(C.literal('gaz').executes(ctx => joueur(ctx, (p) => {
    var v = p.getLookAngle()
    minePocheGaz(p, Math.floor(p.x + v.x() * 2) + 0.5, Math.floor(p.y + 1) + 0.5, Math.floor(p.z + v.z() * 2) + 0.5)
  })))

  racine.then(C.literal('zone').executes(ctx => joueur(ctx, (p) => {
    var lieu = typeof atheriaPalierLieu === 'function' ? atheriaPalierLieu(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)) : '?'
    var bonus = typeof atheriaBonusQuetes === 'function' ? atheriaBonusQuetes(p) : 0
    var butin = typeof atheriaPalierButin === 'function' ? atheriaPalierButin(p) : '?'
    var sure = typeof atheriaZoneSure === 'function' ? atheriaZoneSure(p.level, p.x, p.z) : null
    var rouge = typeof atheriaZoneRougeAir === 'function' && atheriaZoneRougeAir(p)
    testDire(p, 'Palier du lieu ' + lieu + ', bonus de quêtes +' + bonus + ', butin des coffres ici ' + butin + '/5' +
      (sure ? ' ; zone sûre ' + sure.nom : '') + (rouge ? ' ; zone rouge (air toxique)' : ''), rouge ? 'rouge' : 'vert')
  })))

  var testPompes = (ctx, semaine) => joueur(ctx, (p, s) => {
    var pr = atheriaPompesStationProche(p)
    if (pr[0] < 0 || pr[1] > POMPES.rayon + 16) { testDire(p, 'Aucune station-service à moins de ' + (POMPES.rayon + 16) + ' blocs (la plus proche : ' + pr[1] + ' blocs).', 'ambre'); return }
    var st = POMPES.stations[pr[0]], l = atheriaPompesStation(p.level, st) || []
    if (!l.length) { testDire(p, 'Station ' + st[0] + ' : aucune pompe trouvée.', 'rouge'); return }
    var niveaux = []
    l.forEach(pompe => {
      if (semaine) niveaux.push(Math.round(atheriaPompeServir(s, p.level, pompe, true)))
      else {
        var tank = atheriaPompeReservoir(p.level, pompe.x, pompe.y, pompe.z)
        niveaux.push(tank ? Math.round(atheriaPompeAjouter(tank, pompe.fluide, POMPES.plafond)) : -1)
      }
    })
    testDire(p, 'Station ' + st[0] + (semaine ? ', livraison de la semaine' : ', pompes pleines') + ' : ' + niveaux.join(', ') + ' mB.', 'vert')
  })
  racine.then(C.literal('pompe').executes(ctx => testPompes(ctx, false)).then(C.literal('semaine').executes(ctx => testPompes(ctx, true))))

  racine.then(C.literal('nuit').executes(ctx => joueur(ctx, (p, s) => { s.runCommandSilent('time set 12500'); testDire(p, 'Tombée de la nuit.') })))
  racine.then(C.literal('jour').executes(ctx => joueur(ctx, (p, s) => { s.runCommandSilent('time set 1000'); testDire(p, 'Le matin.') })))

  event.register(racine)
})
