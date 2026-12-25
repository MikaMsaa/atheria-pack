// Atheria saison 1 « La Grande Chiasse » : mécaniques de campagne.
// Les étapes de quête sont des tags joueur (lus par FTB Quests comme des stages).
// Toutes les variables sont en var : le Rhino de KubeJS plante (« redeclaration of var ») sur des const déclarés dans plusieurs blocs.
// L'aura, les actes et les annonces de titres sont gérés par la fonction atheria:boucle (datapack).

var ATHERIA_INFECTES = /^(spore:|hordes:)|^minecraft:(zombie|husk|drowned|zombie_villager)$/

function atheriaCmd(server, cmd) {
  server.runCommandSilent(cmd)
}

function atheriaNuit(level) {
  // level.dayTime renvoie undefined avec KubeJS 7 (NaN : la radio ne marchait jamais) : on passe par getDayTime()
  var t = Number(level.getDayTime()) % 24000
  return t >= 13000 && t < 23000
}

// Lecture du carnet et des archives : ouvre un vrai livre (écran de livre vanilla) au lieu d'écrire dans le tchat.
// Astuce : on fait croire au client que l'objet en main est un livre écrit (paquet d'emplacement), on ouvre le livre,
// puis on lui renvoie l'objet réel. Rien ne change côté serveur. En cas d'échec, repli sur le tchat.
var ATHERIA_J = null
function atheriaClasses() {
  // chargées à la première lecture seulement : si une classe est refusée, le reste du script continue de marcher
  if (!ATHERIA_J) ATHERIA_J = {
    WrittenBook: Java.loadClass('net.minecraft.world.item.component.WrittenBookContent'),
    Filterable: Java.loadClass('net.minecraft.server.network.Filterable'),
    DataComponents: Java.loadClass('net.minecraft.core.component.DataComponents'),
    SetSlot: Java.loadClass('net.minecraft.network.protocol.game.ClientboundContainerSetSlotPacket'),
    OpenBook: Java.loadClass('net.minecraft.network.protocol.game.ClientboundOpenBookPacket'),
    ItemStack: Java.loadClass('net.minecraft.world.item.ItemStack'),
    Items: Java.loadClass('net.minecraft.world.item.Items'),
    ArrayList: Java.loadClass('java.util.ArrayList'),
    Component: Java.loadClass('net.minecraft.network.chat.Component'),
    Fmt: Java.loadClass('net.minecraft.ChatFormatting')
  }
  return ATHERIA_J
}

// largeur approximative des caractères de la police Minecraft (page de livre : 114 px, 14 lignes)
function atheriaLargeur(ch) {
  if ('il.,;:!|\''.indexOf(ch) >= 0) return 2
  if ('It[]'.indexOf(ch) >= 0) return 4
  if (ch === ' ' || ch === 'f' || ch === 'k' || ch === '«' || ch === '»') return ch === ' ' ? 4 : 5
  return 6
}

function atheriaCouper(texte, largeurMax, gras) {
  var lignes = [], cur = '', w = 0
  String(texte).split(' ').forEach(mot => {
    var mw = 0
    for (var i = 0; i < mot.length; i++) mw += atheriaLargeur(mot.charAt(i)) + (gras ? 1 : 0)
    if (cur.length && w + 4 + mw > largeurMax) { lignes.push(cur); cur = mot; w = mw }
    else if (cur.length) { cur = cur + ' ' + mot; w += 4 + mw }
    else { cur = mot; w = mw }
  })
  if (cur.length) lignes.push(cur)
  return lignes
}

function atheriaPages(J, titre, paragraphes) {
  // « Archive 07 - Le titre » : petit en-tête gris + titre en gras rouge
  var m = /^(Archive \d+)\s*-\s*(.+)$/.exec(titre)
  var entete = m ? m[1].toUpperCase() : null
  var t = m ? m[2] : titre
  var tl = atheriaCouper(t, 110, true)
  var lignes = []
  paragraphes.forEach((p, ip) => {
    if (ip > 0) lignes.push('')
    atheriaCouper(p, 112, false).forEach(l => lignes.push(l))
  })
  var pages = [], page = [], max = 14 - tl.length - 1 - (entete ? 1 : 0)
  lignes.forEach(l => {
    if (page.length >= max) { pages.push(page); page = []; max = 14 }
    if (page.length === 0 && l === '') return
    page.push(l)
  })
  if (page.length) pages.push(page)
  var out = new J.ArrayList()
  pages.forEach((pg, i) => {
    var c = J.Component.literal('')
    if (i === 0) {
      if (entete) c.append(J.Component.literal(entete + '\n').withStyle(J.Fmt.DARK_GRAY))
      c.append(J.Component.literal(tl.join('\n')).withStyle(J.Fmt.DARK_RED).withStyle(J.Fmt.BOLD))
      c.append(J.Component.literal('\n\n'))
    }
    c.append(J.Component.literal(pg.join('\n')).withStyle(J.Fmt.BLACK))
    out.add(J.Filterable.passThrough(c))
  })
  if (out.size() > 100) out = new J.ArrayList(out.subList(0, 100))
  return out
}

function atheriaLivre(player, hand, titre, paragraphes) {
  var J = atheriaClasses()
  var livre = new J.ItemStack(J.Items.WRITTEN_BOOK)
  livre.set(J.DataComponents.WRITTEN_BOOK_CONTENT, new J.WrittenBook(J.Filterable.passThrough(titre.substring(0, Math.min(32, titre.length))), 'Atheria', 0, atheriaPages(J, titre, paragraphes), true))
  var slot = String(hand) === 'MAIN_HAND' ? player.getInventory().selected : 40
  var reel = player.getItemInHand(hand).copy()
  player.connection.send(new J.SetSlot(-2, 0, slot, livre))
  player.connection.send(new J.OpenBook(hand))
  player.connection.send(new J.SetSlot(-2, 0, slot, reel))
  atheriaCmd(player.server, `execute as ${player.username} at @s run playsound minecraft:item.book.page_turn player @s ~ ~ ~ 1 1`)
}

function atheriaLire(player, id, hand) {
  var txt = global.ATHERIA_TEXTES ? global.ATHERIA_TEXTES[id] : null
  if (!txt) return false
  // Carnet animé du mod atheria_hud (couverture qui s'ouvre, pages qui tournent) ; livre vanilla en secours
  if (typeof atheriaHud === 'function') {
    atheriaHud(player, { t: 'livre', titre: String(txt.titre), texte: txt.lignes.map(l => String(l)).join('\n') })
    return true
  }
  var lignes = txt.lignes.map(l => String(l).replace(/&[0-9a-fklmnor]/g, ''))
  try {
    atheriaLivre(player, hand, String(txt.titre), lignes)
  } catch (e) {
    console.warn('Atheria : livre impossible, repli sur le tchat (' + e + ')')
    player.tell(Text.gold('— ' + txt.titre + ' —'))
    lignes.forEach(l => player.tell(Text.gray(l)))
  }
  return true
}

// ---------- premier réveil : le kit de départ ----------
// Seuls le carnet signé « R. » (Rayade) et le livre de quêtes restent dans l'inventaire.
// Revue du prologue (11/12, joueur neuf sur client réel) : la première quête se validait toute seule 2 s après la
// connexion (elle demandait d'AVOIR le carnet, donné à la connexion), ses 14 objets arrivaient aussitôt, et le
// ménage ci-dessous, repassé 2 s et 10 s plus tard, les retirait : le joueur commençait sans rien, alors que la fiche
// de quête affichait « Reçu : lampe, couteau, rations… ». Désormais la quête demande de LIRE le carnet (tag
// carnet_lu, posé au clic droit), donc jamais pendant le chargement ou la vidéo ; et le ménage ne passe plus dès que
// le carnet est lu, pour ne jamais toucher à une récompense.
var ARRIVEE_GARDER = { 'atheria:carnet_survivant': 1, 'ftbquests:book': 1 }
function atheriaViderArrivee(player) {
  if (player.tags.contains('carnet_lu')) return
  var inv = player.inventory, retires = 0
  for (var i = 0; i < inv.getContainerSize(); i++) {
    var st = inv.getItem(i)
    if (st.isEmpty() || ARRIVEE_GARDER['' + st.id]) continue
    retires += st.count
    inv.setItem(i, Item.empty)
  }
  if (retires > 0) console.info('[Atheria kit] ' + player.username + ' : ' + retires + ' objet(s) de départ retiré(s)')
}

PlayerEvents.loggedIn(event => {
  var player = event.player
  if (player.persistentData.getBoolean('atheria_kit')) return
  player.persistentData.putBoolean('atheria_kit', true)
  // Mika 24/11 : on arrive sans rien. Les objets donnés au départ par d'autres mods (livret MTS...) sont retirés,
  // maintenant puis encore 2 s et 10 s plus tard (certains mods les donnent juste après la connexion).
  atheriaViderArrivee(player)
  // le reste du kit de départ est la récompense de la première quête du prologue
  player.give('atheria:carnet_survivant')
  player.give('ftbquests:book')
  var nom = player.username
  ;[40, 200].forEach(t => event.server.scheduleInTicks(t, () => {
    var p = event.server.getPlayerList().getPlayerByName(nom)
    if (p != null) atheriaViderArrivee(p)
  }))
  // Revue du prologue (11/12) : la bannière « Le réveil… lis ton carnet, puis ouvre ton livre de quêtes » tombait en
  // même temps que la consigne « Un chien t'attend devant la porte. Suis-le. » : deux ordres contraires à la première
  // seconde. Au réveil il ne reste que le chien ; le carnet est présenté juste après Bakoutoubo
  // (atheria_premiers_pas.js), au calme.
})

// ---------- cendre grise : 10 minutes, retirée à l'expiration, à la mort ou au premier infecté tué ----------
var ATHERIA_CENDRE_MS = 600000
function atheriaCendreRetire(player, msg) {
  player.persistentData.remove('atheria_cendre_fin')
  if (!player.tags.contains('cendre_grise')) return
  player.removeTag('cendre_grise')
  if (msg) atheriaHudAction(player, 'atheria:cendre_grise', msg, '')
}
// l'expiration est un horodatage réel : elle tient aussi après une déconnexion ou un redémarrage
function atheriaCendreVerifie(player) {
  if (!player.tags.contains('cendre_grise')) return
  var fin = player.persistentData.getLong('atheria_cendre_fin')
  if (!fin || Date.now() >= fin - 1000) atheriaCendreRetire(player, 'La cendre grise s\'effrite. Les infectés te voient à nouveau.')
}
PlayerEvents.loggedIn(event => {
  atheriaCendreVerifie(event.player)
})
EntityEvents.death('minecraft:player', event => {
  atheriaCendreRetire(event.entity, null)
})

// ---------- objets utilisables ----------
ItemEvents.rightClicked(event => {
  var player = event.player
  var id = String(event.item.id)
  var server = player.server
  var name = player.username

  if (id.startsWith('atheria:archive_') || id === 'atheria:carnet_survivant') {
    var lu = atheriaLire(player, id, event.hand)
    // première quête du prologue : avoir ouvert le carnet (la récompense est l'équipement de départ)
    if (lu && id === 'atheria:carnet_survivant' && !player.tags.contains('carnet_lu')) {
      player.addTag('carnet_lu')
      console.info('[Atheria kit] ' + player.username + ' : carnet lu, équipement de départ débloqué')
    }
    if (lu) event.cancel()
    return
  }

  if (id === 'atheria:radio_portative') {
    if (player.isCrouching()) {
      routeRadioVille(player)
      event.cancel()
      return
    }
    if (!atheriaNuit(event.level)) {
      atheriaHudAction(player, 'atheria:radio_portative', 'Ça grésille. La voix parle que la nuit.', '')
      event.cancel()
      return
    }
    atheriaHudBanniere(player, 'signal', '104.0 MHz', '', '« ...si vous entendez ce message, venez au Bénara. Nous avons un remède. Nous avons de l\'eau. Venez au Bénara... »')
    player.addTag('radio_voix')
    // énigme du chapitre 3 : trois points hauts éloignés d'au moins 300 blocs
    // le joueur doit savoir pourquoi un point ne compte pas (trop bas, trop près d'un autre)
    if (player.tags.contains('acte_3') && !player.tags.contains('radio_3_points') && player.y < 100) {
      atheriaHudAction(player, 'atheria:radio_portative', 'Trop bas pour un point d\'écoute : altitude ' + Math.floor(player.y) + ', il faut 100 ou plus.', 'ambre')
    }
    // essai du 25/12 : une fois les 3 points relevés, chaque nouveau point loin des autres affichait « Point d'écoute 4 / 3 »
    if (player.tags.contains('radio_3_points')) {
      atheriaHudAction(player, 'atheria:radio_portative', 'Fréquence déjà notée : 104.7 MHz. Les 4 chiffres : 1, 0, 4, 7.', '')
    } else if (player.tags.contains('acte_3') && player.y >= 100) {
      var data = player.persistentData
      // String(...) : sur la chaîne Java, « s.length » est une méthode, le filtre vidait la liste et on restait à 1 / 3 pour toujours
      var pts = String(data.getString('atheria_radio')).split(';').filter(s => s.length > 0)
      var x = Math.floor(player.x), z = Math.floor(player.z)
      var loin = pts.every(p => {
        var c = p.split(',')
        return Math.hypot(x - Number(c[0]), z - Number(c[1])) >= 300
      })
      if (loin) {
        pts.push(x + ',' + z)
        data.putString('atheria_radio', pts.join(';'))
        // les « 4 chiffres » de l'énigme : la fréquence complète, 104.7, est le code du terminal du labo 7 (elle n'était dite nulle part)
        atheriaHudBanniere(player, 'quete', 'Point d\'écoute ' + pts.length + ' / 3', ['Tu notes : 1 0 _ . _', 'Tu notes : 1 0 4 . _', 'Fréquence complète : 104.7 MHz'][Math.min(2, pts.length - 1)], pts.length >= 3 ? 'Retiens ces 4 chiffres : 1, 0, 4, 7.' : 'Le signal vient de plus loin que le Bénara.')
      } else if (pts.length < 3) {
        atheriaHudAction(player, 'atheria:radio_portative', 'Trop près d\'un point déjà relevé (' + pts.length + ' / 3). Éloigne-toi d\'au moins 300 blocs.', 'ambre')
      }
      if (pts.length >= 3) player.addTag('radio_3_points')
    }
    event.cancel()
    return
  }

  if (id === 'atheria:boitier_ecoute') {
    // essai du chapitre 3 (20/12) : il se posait sur n'importe quelle colline. Il va en haut de la tour du relais.
    var tour = LIEUX.zones.filter(z => z[0] == '742E6B567C39CEBE')[0]
    if (player.x < tour[1] || player.x > tour[4] + 1 || player.z < tour[3] || player.z > tour[6] + 1) {
      atheriaHudAction(player, 'atheria:boitier_ecoute', 'Pas ici. Le boîtier s\'installe tout en haut de la tour du relais.', 'ambre')
    } else if (player.y < 204) {
      atheriaHudAction(player, 'atheria:boitier_ecoute', 'Trop bas. Monte tout en haut de la tour.', 'ambre')
    } else {
      event.item.shrink(1)
      player.addTag('boitier_installe')
      atheriaHudBanniere(player, 'quete', 'Relais', 'Boîtier installé', 'Le relais écoute pour les Goblini, maintenant.')
      atheriaCmd(server, `execute as ${name} at @s run playsound minecraft:block.beacon.power_select player @s ~ ~ ~ 0.6 1.4`)
    }
    event.cancel()
    return
  }

  if (id === 'atheria:carte_caf') {
    var jour = Math.floor(Date.now() / 86400000)
    var data = player.persistentData
    // 25/12 : une carte tendue d'ami en ami payait chacun ; seul celui qui l'a reçue du livre est payé
    var aSonNom = true
    try { aSonNom = typeof secoursRecompenseRecue !== 'function' || secoursRecompenseRecue(player, 'atheria:carte_caf') } catch (x) { aSonNom = true }
    if (!aSonNom) {
      atheriaHudAction(player, 'atheria:carte_caf', 'Cette carte n\'est pas à votre nom. Aucun versement.', 'ambre')
    } else if (data.getInt('atheria_caf_jour') === jour) {
      atheriaHudAction(player, 'atheria:carte_caf', 'Votre demande a déjà été traitée aujourd\'hui. Merci de votre patience.', '')
    } else {
      data.putInt('atheria_caf_jour', jour)
      player.give('4x atheria:bon_caf')
      atheriaHudAction(player, 'atheria:bon_caf', 'Versement CAF : 4 bons. Votre dossier reste incomplet.', 'vert')
    }
    event.cancel()
    return
  }

  if (id === 'atheria:cendre_grise') {
    event.item.shrink(1)
    // 10/11 : plus d'invisibilité (elle cachait aussi le joueur aux autres joueurs en PvP).
    // Le tag cendre_grise est lu par le bestiaire (Dakouane et Contaminés ignorent le joueur).
    var fin = Date.now() + ATHERIA_CENDRE_MS
    player.persistentData.putLong('atheria_cendre_fin', fin)
    player.addTag('cendre_grise')
    atheriaHudAction(player, 'atheria:cendre_grise', 'Cendre grise : 10 minutes. Les petits infectés te voient plus. La PAF, si.', 'ambre')
    server.scheduleInTicks(12000, () => {
      var p2 = server.getPlayerList().getPlayerByName(name)
      if (p2) atheriaCendreVerifie(p2)
    })
    event.cancel()
  }
})

// ---------- constructions (porte, lit, coffre, feu, panneau) ----------
BlockEvents.placed(event => {
  var p = event.entity
  if (!p || !p.isPlayer()) return
  var id = String(event.block.id)
  // pose refusée par la protection des lieux (atheria_protection.js annule l'événement de son côté) : rien n'est posé,
  // donc rien n'est validé. Avant, une porte refusée dans le hameau validait quand même « Un toit, deux neurones ».
  try { if (typeof atheriaProtectionRefuse === 'function' && atheriaProtectionRefuse(p, event.block)) return } catch (e) { console.warn('[Atheria campagne] pose : ' + e) }
  if (id.endsWith('_door')) p.addTag('pose_porte')
  else if (id.endsWith('_bed') || id.startsWith('comforts:')) p.addTag('pose_lit')
  else if (id.endsWith('chest') || id.endsWith('barrel')) p.addTag('pose_coffre')
  else if (id.endsWith('campfire')) p.addTag('pose_feu')
  // chapitre 5 : le camp avancé ne compte que près du campus Somaco (atheria_chapitre5.js)
  if (typeof ch5Camp === 'function') ch5Camp(p, id, event.block)
  else if (id.endsWith('_sign') || id.includes('sign_post')) {
    // « Une tombe, pas une quête » : le panneau ne compte que posé à la station radio, quête ouverte (atheria_tombe_rayade.js).
    // Avant, n'importe quel panneau posé n'importe où et n'importe quand validait la tombe.
    if (typeof atheriaTombePose !== 'function') p.addTag('pose_panneau')
    else if (atheriaTombePose(p, event.block)) { p.addTag('pose_panneau'); atheriaTombeFaite(p) }
  }
})

// ---------- « Ne réveille personne » : les plaques tombent en poussière si on tue un infecté ----------
EntityEvents.death(event => {
  // event.source.entity / getEntity() n'existent pas côté KubeJS 7 : l'attaquant est event.source.actual
  var killer = event.source.actual
  if (!killer || !killer.isPlayer()) return
  if (!ATHERIA_INFECTES.test(String(event.entity.type))) return
  var server = killer.server
  // atheria_chapitre4.js : sacs à dos compris, et les 3 stations redonnent leur plaque
  if ((typeof plaquesTomber === 'function' ? plaquesTomber(killer) : atheriaRetirer(killer, 'atheria:plaque_station', 9999)) > 0) {
    atheriaHudBanniere(killer, 'danger', 'Station', '', 'Le bruit a réveillé toute la station. Tes plaques tombent en poussière : il faut les reprendre aux 3 stations.')
  }
  if (killer.tags.contains('cendre_grise')) {
    atheriaCendreRetire(killer, 'Le sang de l\'infecté a lavé ta cendre. Ils te voient à nouveau.')
  }
})

// ---------- recettes de campagne ----------
ServerEvents.recipes(event => {
  event.shapeless('atheria:antifongique', ['minecraft:brown_mushroom', 'minecraft:red_mushroom', 'minecraft:potion', 'minecraft:sugar']).id('atheria:antifongique')
  event.shaped('atheria:masque_artisanal', ['WCW', ' S '], { W: 'minecraft:white_wool', C: 'minecraft:charcoal', S: 'minecraft:string' }).id('atheria:masque_artisanal')
  event.shapeless('2x atheria:filtre', ['minecraft:charcoal', 'minecraft:charcoal', 'minecraft:paper']).id('atheria:filtre')
  event.shaped('atheria:radio_portative', [' A ', 'CRC', 'III'], { A: 'minecraft:lightning_rod', C: 'minecraft:copper_ingot', R: 'minecraft:redstone', I: 'minecraft:iron_ingot' }).id('atheria:radio_portative')
  event.shapeless('atheria:kit_analyse', ['minecraft:brewing_stand', 'minecraft:glass_bottle', 'minecraft:glass_bottle', 'minecraft:glass_bottle', 'atheria:echantillon_spore', 'minecraft:redstone']).id('atheria:kit_analyse')
  event.shapeless('4x atheria:fusee_eclairante', ['minecraft:gunpowder', 'minecraft:paper', 'minecraft:glowstone_dust']).id('atheria:fusee_eclairante')
  event.shapeless('atheria:trousse_soins', ['firstaid:bandage', 'firstaid:bandage', 'firstaid:plaster', 'minecraft:potion']).id('atheria:trousse_soins')
  event.shapeless('atheria:decoction_fundi', ['minecraft:brown_mushroom', 'minecraft:brown_mushroom', 'atheria:echantillon_spore', 'minecraft:potion']).id('atheria:decoction_fundi')
  event.shaped('atheria:filet', ['S S', ' S ', 'S S'], { S: 'minecraft:string' }).id('atheria:filet')
  event.smoking('atheria:poisson_seche', 'minecraft:cooked_cod').id('atheria:poisson_seche')
  event.shapeless('atheria:cendre_grise', ['minecraft:gunpowder', 'minecraft:bone_meal', 'atheria:echantillon_spore']).id('atheria:cendre_grise')
})

// ---------- /titres : liste de tes titres ----------
// ---------- 10/11 (Mika) : Vinicius revient un jour de jeu après sa mort ----------
// Le PNJ est sauvegardé à sa mort (sans UUID ni vie), puis recréé au même endroit 24 000 ticks plus tard.
// L'échéance est dans les données du serveur : elle tient un redémarrage.
var ATHERIA_CT = null
function atheriaTag() {
  if (!ATHERIA_CT) ATHERIA_CT = Java.loadClass('net.minecraft.nbt.CompoundTag')
  return new ATHERIA_CT()
}
// horloge propre à Atheria, en ticks, gardée dans les données du serveur (getGameTime() est refusé par KubeJS)
// elle avance de 100 toutes les 100 ticks (voir ServerEvents.tick) : précision de 5 s, suffisante pour nos délais
// identifiant stable d'un joueur (validé en test le 10/11 ; la méthode vanilla de l'UUID en texte est refusée par KubeJS)
function atheriaUuid(p) {
  return String(p.getGameProfile().getId())
}
function atheriaTemps(server) {
  return Number(server.persistentData.getLong('atheria_horloge'))
}
// inventaire : runCommandSilent ne renvoie pas le nombre d'objets, on parcourt donc les emplacements
function atheriaCompter(p, id) {
  var inv = p.inventory, n = 0
  for (var i = 0; i < inv.getContainerSize(); i++) {
    var st = inv.getItem(i)
    if (!st.isEmpty() && String(st.id) === id) n += st.getCount()
  }
  return n
}
function atheriaRetirer(p, id, combien) {
  // retire jusqu'à « combien » objets et renvoie le nombre réellement retiré
  var inv = p.inventory, reste = combien
  for (var i = 0; i < inv.getContainerSize() && reste > 0; i++) {
    var st = inv.getItem(i)
    if (st.isEmpty() || String(st.id) !== id) continue
    var k = Math.min(reste, st.getCount())
    st.shrink(k)
    reste -= k
  }
  if (reste < combien) inv.setChanged()
  return combien - reste
}
EntityEvents.death('easy_npc:humanoid', event => {
  var npc = event.entity
  if (String(npc.getName().getString()) !== 'Vinicius') return
  var server = npc.server
  var data = server.persistentData
  if (data.contains('atheria_vinicius')) return   // déjà en attente
  var t = npc.saveWithoutId(atheriaTag())
  var garde = ['UUID', 'Health', 'DeathTime', 'HurtTime', 'HurtByTimestamp', 'Pos', 'Motion', 'Fire', 'FallDistance', 'active_effects', 'Passengers']
  for (var i = 0; i < garde.length; i++) t.remove(garde[i])
  // tué pendant la scène du péage (seul moment où on peut l'abattre) : il revient intouchable, comme avant la scène
  try { if (t.contains('EntityAttribute')) t.getCompound('EntityAttribute').putBoolean('IsAttackableByPlayers', false) } catch (x) {}
  var v = atheriaTag()
  v.put('npc', t)
  v.putDouble('x', npc.x); v.putDouble('y', npc.y); v.putDouble('z', npc.z)
  v.putLong('retour', atheriaTemps(server) + 24000)
  data.put('atheria_vinicius', v)
})
function atheriaViniciusRetour(server) {
  var data = server.persistentData
  if (!data.contains('atheria_vinicius')) return
  var v = data.getCompound('atheria_vinicius')
  if (atheriaTemps(server) < Number(v.getLong('retour'))) return
  var level = server.overworld()
  var ent = level.createEntity('easy_npc:humanoid')
  if (!ent) return
  ent.load(v.getCompound('npc'))
  ent.setPos(v.getDouble('x'), v.getDouble('y'), v.getDouble('z'))
  ent.setHealth(ent.getMaxHealth())
  ent.spawn()
  data.remove('atheria_vinicius')
  atheriaHudRadioTous(server, 'balise', 'la barrière du péage est de nouveau gardée. Vinicius est revenu à son poste.', 'Sur la RN1,')
}

// ---------- 10/11 (Mika) : événements du serveur (sirène du ch1, lune de sang du ch2) ----------
// Un seul événement pour tout le serveur, lancé par l'équipe. Est présent celui qui est dans le rayon du lieu ;
// un mort compte encore 2 min ; créatif et spectateur ne comptent pas ; une déconnexion garde le temps acquis.
// À la fin, chaque joueur présent au moins la moitié du temps reçoit le tag de la quête (même hors ligne : à sa reconnexion).
// Ensuite, la quête de rattrapage s'ouvre (tag « passée ») : 5 min de présence de nuit dans le rayon.
// Tout l'état est dans les données du serveur (persistentData) et tient un redémarrage.
var ATHERIA_EVT = {
  sirene: {
    nom: 'La sirène de Longoni', tenue: 'sirene_tenue', passee: 'sirene_passee', ratt: 'sirene_rattrapage', duree: 25,
    debut: 'Une sirène hurle sur Longoni. Haut-parleur : « Horde au mur est ! Tous ceux qui tiennent debout, au mur. Les autres aussi, on manque de monde. »',
    fin: 'La sirène se tait. Longoni a encore ses murs. Haut-parleur : « Merci à tous. On compte les blessés, restez où vous êtes. »'
  },
  lune_de_sang: {
    nom: 'Lune de sang sur Coconi', tenue: 'lune_de_sang_tenue', passee: 'lune_passee', ratt: 'lune_rattrapage', duree: 25,
    debut: 'La lune devient rouge au-dessus de Coconi. Zaida, au porte-voix : « Tout le monde au barrage ! Ceux qui savent tirer, devant. Ceux qui savent soigner, derrière. Les autres, vous portez. »',
    fin: 'Le jour se lève sur le Refuge. Zaida : « On compte les vivants d\'abord. Les morts, ils peuvent attendre. »'
  }
}
function atheriaEvt(server, id) {
  var data = server.persistentData
  var k = 'atheria_evt_' + id
  if (!data.contains(k)) {
    var e = atheriaTag()
    e.put('presence', atheriaTag()); e.put('morts', atheriaTag()); e.put('valides', atheriaTag())
    data.put(k, e)
  }
  return data.getCompound(k)
}
function atheriaCles(tag) {
  var out = []
  var arr = tag.getAllKeys().toArray()
  for (var i = 0; i < arr.length; i++) out.push(String(arr[i]))
  return out
}
function atheriaCompte(p) {
  return !p.isCreative() && !p.isSpectator()
}
function atheriaDansLieu(e, p) {
  if (String(p.level.dimension) !== e.getString('dim')) return false
  var dx = p.x - e.getDouble('x'), dz = p.z - e.getDouble('z')
  var r = e.getInt('r')
  return dx * dx + dz * dz <= r * r && Math.abs(p.y - e.getDouble('y')) <= 64
}
function atheriaEvtFin(server, id) {
  var d = ATHERIA_EVT[id]
  var e = atheriaEvt(server, id)
  if (!e.getBoolean('actif')) return 0
  e.putBoolean('actif', false)
  e.putBoolean('fini', true)
  if (id == 'lune_de_sang') server.runCommandSilent('ec setLunarEvent enhancedcelestials2core:default')
  atheriaHordeNettoie(server, id)
  var seuil = Math.max(10, e.getInt('ecoule') * 0.5)
  var pres = e.getCompound('presence'), val = e.getCompound('valides')
  var cles = atheriaCles(pres), n = 0
  for (var i = 0; i < cles.length; i++) if (pres.getInt(cles[i]) >= seuil) { val.putBoolean(cles[i], true); n++ }
  atheriaHudBanniereTous(server, 'fin', 'Fin de l\'événement', d.nom, d.fin)
  server.players.forEach(p => atheriaEvtConnexion(server, p))
  return n
}
// à la fin de l'événement et à chaque connexion : tag « passée » pour tous, tag de la quête pour les présents
function atheriaEvtConnexion(server, p) {
  for (var id in ATHERIA_EVT) {
    var d = ATHERIA_EVT[id]
    var k = 'atheria_evt_' + id
    if (!server.persistentData.contains(k)) continue
    var e = server.persistentData.getCompound(k)
    if (!e.getBoolean('fini')) continue
    p.addTag(d.passee)
    var val = e.getCompound('valides'), u = atheriaUuid(p)
    if (val.contains(u)) {
      val.remove(u)
      if (!p.tags.contains(d.tenue)) {
        p.addTag(d.tenue)
        atheriaHudBanniere(p, 'quete', 'Quête validée', d.nom, 'T\'as tenu jusqu\'au bout.')
      }
    }
  }
}
PlayerEvents.loggedIn(event => {
  atheriaEvtConnexion(event.server, event.player)
})
EntityEvents.death('minecraft:player', event => {
  var p = event.entity, server = p.server
  for (var id in ATHERIA_EVT) {
    var k = 'atheria_evt_' + id
    if (!server.persistentData.contains(k)) continue
    var e = server.persistentData.getCompound(k)
    // mort SUR PLACE seulement (essai du 19/12 : une mort n'importe où sur l'île comptait 2 min de présence)
    if (e.getBoolean('actif') && e.contains('dim') && atheriaDansLieu(e, p)) e.getCompound('morts').putLong(atheriaUuid(p), atheriaTemps(server))
  }
})
function atheriaEvtTick(server) {
  var maintenant = atheriaTemps(server)
  for (var id in ATHERIA_EVT) {
    var d = ATHERIA_EVT[id]
    var k = 'atheria_evt_' + id
    if (!server.persistentData.contains(k)) continue
    var e = server.persistentData.getCompound(k)
    if (!e.contains('dim')) continue
    if (e.getBoolean('actif')) {
      e.putInt('ecoule', e.getInt('ecoule') + 10)
      // 22/12 : la lune de sang du récit est une vraie lune de sang d'Enhanced Celestials (avant, seul le bandeau le disait).
      // Elle ne se voit que par ciel dégagé : toutes les 30 s, une tempête de cendres en cours s'arrête et la pluie cesse
      // (elle ne revient pas avant la fin de la soirée). 10 s plus tard, une fois la nuit tombée, la lune est posée.
      if (id == 'lune_de_sang' && e.getInt('ecoule') % 30 == 10) {
        if (typeof atheriaTempeteFin === 'function' && server.persistentData.getLong('atheria_tempete_fin')) atheriaTempeteFin(server)
        server.runCommandSilent('weather clear 36000')
      }
      // Posée une seule fois (reposée seulement si elle a disparu) : chaque pose relance la montée de la couleur, qui suit
      // l'horloge du jeu sur 100 ticks. Sur l'horloge arrêtée de 21500 elle resterait invisible : on recule d'abord à 21000.
      if (id == 'lune_de_sang' && e.getInt('ecoule') % 30 == 20 && typeof lunesDeSangLevee === 'function' && !lunesDeSangLevee(server.overworld())) {
        var niv = server.overworld(), tl = niv.getDayTime(), hl = tl % 24000
        if (hl >= 13000) {
          if (hl > 21000) niv.setDayTime(tl - (hl - 21000))
          server.runCommandSilent('ec setLunarEvent enhancedcelestials2defaultlunarevents:blood_moon')
        }
      }
      var pres = e.getCompound('presence'), morts = e.getCompound('morts')
      server.players.forEach(p => {
        if (!atheriaCompte(p)) return
        var u = atheriaUuid(p)
        var mortRecent = morts.contains(u) && maintenant - Number(morts.getLong(u)) <= 2400
        if ((p.isAlive() && atheriaDansLieu(e, p)) || mortRecent) pres.putInt(u, pres.getInt(u) + 10)
      })
      if (e.getInt('ecoule') % 60 === 0) {
        var presents = 0
        server.players.forEach(p => { if (atheriaCompte(p) && p.isAlive() && atheriaDansLieu(e, p)) presents++ })
        if (presents > 0) atheriaEvtVague(server, id, e, presents)
      }
      if (e.getInt('ecoule') >= e.getInt('duree')) atheriaEvtFin(server, id)
    } else if (e.getBoolean('fini')) {
      server.players.forEach(p => {
        if (!p.tags.contains(d.passee) || p.tags.contains(d.tenue) || p.tags.contains(d.ratt)) return
        if (!atheriaCompte(p) || !p.isAlive() || !atheriaNuit(p.level) || !atheriaDansLieu(e, p)) return
        var cle = 'atheria_ratt_' + id
        var s = p.persistentData.getInt(cle) + 10
        p.persistentData.putInt(cle, s)
        if (s >= 300) {
          p.addTag(d.ratt)
          atheriaHudBanniere(p, 'quete', 'Rattrapage', 'Tu as tenu ta nuit', 'Reste à dégager les infectés qui traînent.')
        }
      })
    }
  }
}
// Essai complet des chapitres 1 et 2 (19/12) : les deux soirées démarrent à 21 h à Paris, quelle que soit l'heure du jeu
// (journée de 15 min, nuit de 10 min). Une fois sur deux elles tombaient en plein jour : « la lune devient rouge » sous
// le soleil, et les infectés de la horde qui brûlent en arrivant. Tant qu'un événement est en cours, l'horloge du jeu
// (atheria_cycle.js) passe par ici : de jour, le soleil se couche en 10 secondes ; ensuite la nuit avance normalement,
// puis l'aube attend la fin de l'événement (« Le jour se lève sur le Refuge »). Renvoie vrai quand l'heure est tenue ici.
// 22/12 : une soirée démarrée en toute fin de nuit restait figée à cette heure-là (lune couchée, lueur de l'aube, infectés
// qui brûlent après 23460) : l'horloge revient à 21500, l'heure où l'aube attend.
function atheriaEvtNuit(server, level) {
  if (!atheriaEvtEnCours(server)) return false
  var t = level.getDayTime(), h = t % 24000
  if (h >= 13000 && h < 21500) return false
  if (h < 13000) level.setDayTime(t + Math.min(60, 13000 - h))
  else if (h > 21500) level.setDayTime(t - (h - 21500))
  return true
}
// vrai pendant la sirène ou la lune de sang du récit (lu aussi par atheria_tempetes.js et atheria_survie.js)
function atheriaEvtEnCours(server) {
  var d = server.persistentData
  for (var id in ATHERIA_EVT) { var k = 'atheria_evt_' + id; if (d.contains(k) && d.getCompound(k).getBoolean('actif')) return true }
  return false
}

// ---------- 10/11 (Mika) : la horde des événements marche vers le lieu ----------
// Pendant la sirène ou la lune de sang, des vagues apparaissent au bord du rayon, hors de vue des joueurs,
// jamais dans une base protégée (claim Open Parties and Claims), puis marchent vers le centre.
// Composition du bestiaire : surtout des Dakouane (zombies, en groupes de 4 à 10), quelques Chimiks (spore:braiomil).
// Plafond selon le nombre de joueurs présents. Nettoyage à la fin (et au rechargement d'un tronçon après la fin).
var ATHERIA_HORDE = { dakouane: ['minecraft:zombie', 'minecraft:zombie', 'minecraft:zombie', 'minecraft:husk', 'minecraft:zombie_villager'], chimik: 'spore:braiomil' }
var ATHERIA_HM = null
function atheriaHauteur(level, x, z) {
  if (!ATHERIA_HM) ATHERIA_HM = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
  return level.getHeight(ATHERIA_HM.MOTION_BLOCKING_NO_LEAVES, x, z)
}
var ATHERIA_OPAC = undefined
var ATHERIA_OPAC_AVERTI = false   // pas d'écriture dans global : refusée par les scripts serveur
var ATHERIA_BP = Java.loadClass('net.minecraft.core.BlockPos')
function atheriaClaim(server, level, x, z) {
  // vrai si le tronçon est revendiqué ; en cas de doute (API absente), on considère qu'il l'est : on ne fait rien apparaître
  try {
    if (ATHERIA_OPAC === undefined) ATHERIA_OPAC = Java.loadClass('xaero.pac.common.server.api.OpenPACServerAPI')
    var claims = ATHERIA_OPAC.get(server).getServerClaimsManager()
    return claims.get(level.dimension, x >> 4, z >> 4) != null   // level.dimension est déjà le ResourceLocation (pas de ChunkPos : surcharge ambiguë)
  } catch (err) {
    if (!ATHERIA_OPAC_AVERTI) { ATHERIA_OPAC_AVERTI = true; console.warn('[Atheria] API Open Parties and Claims indisponible : aucune horde d\'événement ne sera créée. ' + err) }
    return true
  }
}
function atheriaHordeVivants(level, id) {
  var n = 0
  level.getEntities().forEach(e => { if (e.tags.contains('atheria_horde_' + id) && e.isAlive()) n++ })
  return n
}
function atheriaHordePoint(server, level, e) {
  var cx = e.getDouble('x'), cz = e.getDouble('z'), r = e.getInt('r')
  for (var essai = 0; essai < 12; essai++) {
    var ang = Math.random() * Math.PI * 2, dist = r + 4 + Math.random() * 16
    // lieu avec un côté d'attaque (sirène : dehors, à l'est du mur) : arc de 120° de ce côté, plus loin, pour que la
    // horde arrive à découvert au lieu d'apparaître sous les yeux des défenseurs (et jamais dans l'enceinte)
    if (e.contains('arc')) { ang = e.getDouble('arc') + (Math.random() - 0.5) * 2.1; dist = r + 26 + Math.random() * 20 }
    var x = Math.floor(cx + Math.cos(ang) * dist), z = Math.floor(cz + Math.sin(ang) * dist)
    if (!level.isLoaded(ATHERIA_BP.containing(x, 64, z))) continue   // jamais de chargement forcé de tronçon
    var y = atheriaHauteur(level, x, z)
    // essai à plusieurs du 19/12 : un tiers de la horde de la sirène naissait sur les toits (15 blocs au-dessus du sol)
    // et n'en descendait pas. Les 8 premiers tirages refusent un point perché ; les 4 derniers prennent ce qu'il y a.
    if (essai < 8 && y > e.getDouble('y') + 10) continue
    var sol = String(level.getBlock(x, y - 1, z).id)
    if (sol.indexOf('water') >= 0 || sol.indexOf('lava') >= 0) continue
    var proche = false
    server.players.forEach(p => { if (String(p.level.dimension) === e.getString('dim') && (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z) < 40 * 40) proche = true })
    if (proche || atheriaClaim(server, level, x, z)) continue
    return [x + 0.5, y, z + 0.5]
  }
  return null
}
// 22/12 : s'appelait atheriaHordeVague, comme la vague des hordes aléatoires d'atheria_hordes.js (20/12). Les fonctions sont
// communes à tous les scripts et la dernière chargée gagne : aucune vague ne venait plus pendant la sirène ni la lune de sang,
// avec une erreur par minute dans le journal.
function atheriaEvtVague(server, id, e, presents) {
  var level = server.getLevel(e.getString('dim'))
  if (!level) return
  var plafond = Math.min(60, 10 + 6 * presents)
  var vivants = atheriaHordeVivants(level, id)
  if (vivants >= plafond) return
  var pt = atheriaHordePoint(server, level, e)
  if (!pt) return
  var taille = Math.min(plafond - vivants, 4 + Math.floor(Math.random() * Math.min(7, 2 + presents)))
  var types = []
  for (var i = 0; i < taille; i++) types.push(ATHERIA_HORDE.dakouane[Math.floor(Math.random() * ATHERIA_HORDE.dakouane.length)])
  if (Math.random() < 0.35 && types.length > 1) types[types.length - 1] = ATHERIA_HORDE.chimik   // un Chimik de temps en temps
  types.forEach(t => {
    var m = level.createEntity(t)
    if (!m) return
    m.setPos(pt[0] + Math.random() * 3 - 1.5, pt[1], pt[2] + Math.random() * 3 - 1.5)
    m.addTag('atheria_horde'); m.addTag('atheria_horde_' + id)
    m.setPersistenceRequired()
    m.spawn()
    // hors de vue : si un joueur proche le voit déjà, on le retire aussitôt
    var vu = false
    server.players.forEach(p => { if (String(p.level.dimension) === e.getString('dim') && p.distanceTo(m) < 64 && p.hasLineOfSight(m)) vu = true })
    if (vu) m.discard()
  })
}
function atheriaHordeGuide(server, id, e) {
  var level = server.getLevel(e.getString('dim'))
  if (!level) return
  var cx = e.getDouble('x'), cy = e.getDouble('y'), cz = e.getDouble('z')
  level.getEntities().forEach(m => {
    if (!m.tags.contains('atheria_horde_' + id) || !m.isAlive()) return
    if (m.getTarget() != null) return   // il a trouvé une proie (vue, lumière, son) : on le laisse faire
    m.getNavigation().moveTo(cx, cy, cz, 1.0)
  })
}
function atheriaHordeNettoie(server, id) {
  server.getAllLevels().forEach(level => level.getEntities().forEach(m => { if (m.tags.contains('atheria_horde_' + id)) m.discard() }))
}
// un infecté d'événement rechargé depuis le disque alors que l'événement est fini : il ne revient pas
EntityEvents.spawned(event => {
  var m = event.entity
  if (!m.tags.contains('atheria_horde')) return
  var server = m.server
  for (var id in ATHERIA_EVT) {
    if (!m.tags.contains('atheria_horde_' + id)) continue
    var k = 'atheria_evt_' + id
    if (!server.persistentData.contains(k) || !server.persistentData.getCompound(k).getBoolean('actif')) event.cancel()
  }
})

ServerEvents.tick(event => {
  var server = event.server
  // serveur vide : l'horloge Atheria s'arrête avec l'heure du jour (atheria_cycle.js, Mika 7/12)
  if (server.tickCount % 100 === 0 && server.getPlayerCount() > 0) {   // toutes les 5 s : horloge Atheria, puis la horde marche vers le lieu
    server.persistentData.putLong('atheria_horloge', atheriaTemps(server) + 100)
    for (var id in ATHERIA_EVT) {
      var k = 'atheria_evt_' + id
      if (server.persistentData.contains(k) && server.persistentData.getCompound(k).getBoolean('actif')) atheriaHordeGuide(server, id, server.persistentData.getCompound(k))
    }
  }
  if (server.tickCount % 200 !== 0) return
  atheriaEvtTick(server)
  atheriaViniciusRetour(server)
})

// commandes de l'équipe (op niveau 2) : /atheria_evenement <sirene|lune_de_sang> lieu <rayon> | debut [minutes] | fin | etat | donner <joueur> | retirer <joueur>
function atheriaEvtCommandes(event) {
  var Commands = event.commands, Arguments = event.arguments
  var racine = Commands.literal('atheria_evenement').requires(s => s.hasPermission(2))
  Object.keys(ATHERIA_EVT).forEach(id => {
    var d = ATHERIA_EVT[id]
    var b = Commands.literal(id)
    b.then(Commands.literal('lieu').then(Commands.argument('rayon', Arguments.INTEGER.create(event)).executes(ctx => {
      var p = ctx.source.player
      if (!p) return 0
      var e = atheriaEvt(ctx.source.server, id)
      e.putDouble('x', p.x); e.putDouble('y', p.y); e.putDouble('z', p.z)
      e.putString('dim', String(p.level.dimension))
      e.putInt('r', Math.max(16, Number(Arguments.INTEGER.getResult(ctx, 'rayon'))))
      p.tell(Text.yellow('Lieu de « ' + id + ' » fixé ici, rayon ' + e.getInt('r') + ' blocs.'))
      return 1
    })))
    var debut = (ctx, minutes) => {
      var server = ctx.source.server
      var e = atheriaEvt(server, id)
      if (!e.contains('dim')) { ctx.source.sendFailure(Text.red('Fixe d\'abord le lieu : /atheria_evenement ' + id + ' lieu <rayon>')); return 0 }
      if (e.getBoolean('actif')) { ctx.source.sendFailure(Text.red('Déjà en cours.')); return 0 }
      e.putBoolean('actif', true)
      e.putInt('ecoule', 0)
      e.putInt('duree', Math.max(1, minutes) * 60)
      e.put('presence', atheriaTag()); e.put('morts', atheriaTag())
      atheriaHudBanniereTous(server, 'evenement', 'Événement', d.nom, d.debut)
      return 1
    }
    b.then(Commands.literal('debut').executes(ctx => debut(ctx, d.duree))
      .then(Commands.argument('minutes', Arguments.INTEGER.create(event)).executes(ctx => debut(ctx, Number(Arguments.INTEGER.getResult(ctx, 'minutes'))))))
    b.then(Commands.literal('fin').executes(ctx => {
      var n = atheriaEvtFin(ctx.source.server, id)
      ctx.source.sendSuccess(Text.yellow('Événement terminé : ' + n + ' joueur(s) validé(s).'), true)
      return 1
    }))
    b.then(Commands.literal('etat').executes(ctx => {
      var e = atheriaEvt(ctx.source.server, id)
      var pres = e.getCompound('presence'), cles = atheriaCles(pres)
      ctx.source.sendSuccess(Text.yellow(id + ' : ' + (e.getBoolean('actif') ? 'en cours, ' + e.getInt('ecoule') + ' / ' + e.getInt('duree') + ' s' : (e.getBoolean('fini') ? 'terminé' : 'pas commencé'))
        + (e.contains('dim') ? ', lieu ' + Math.round(e.getDouble('x')) + ' ' + Math.round(e.getDouble('z')) + ' r' + e.getInt('r') : ', lieu non fixé') + ', ' + cles.length + ' joueur(s) comptés'), false)
      return 1
    }))
    b.then(Commands.literal('donner').then(Commands.argument('joueur', Arguments.PLAYER.create(event)).executes(ctx => {
      var p = Arguments.PLAYER.getResult(ctx, 'joueur')
      p.addTag(d.tenue); p.addTag(d.passee)
      atheriaHudBanniere(p, 'quete', 'Quête validée', d.nom, 'L\'équipe a validé ta présence.')
      return 1
    })))
    b.then(Commands.literal('retirer').then(Commands.argument('joueur', Arguments.PLAYER.create(event)).executes(ctx => {
      var p = Arguments.PLAYER.getResult(ctx, 'joueur')
      p.removeTag(d.tenue); p.removeTag(d.ratt)
      p.persistentData.remove('atheria_ratt_' + id)
      return 1
    })))
    racine.then(b)
  })
  event.register(racine)
}

// ---------- 10/11 : rachat des Puffs (prix en une seule constante, à confirmer par Mika) ----------
var ATHERIA_PRIX_PUFF = 5   // validé par Mika le 10/11 ; la vraie récompense est la collection complète
function atheriaVendrePuff(server, p) {
  var nom = p.username
  var vendues = p.persistentData.getInt('atheria_puffs_vendues')   // un bit par numéro de Puff déjà vendu
  var proposee = false, pasNotee = 0
  for (var n = 1; n <= 10; n++) {
    if (atheriaCompter(p, 'atheria:puff_' + n) < 1) continue
    proposee = true
    if (vendues & (1 << n)) continue
    // la quête de cette Puff doit être validée (récompense récupérée) avant la revente : la collection reste atteignable
    if (!p.tags.contains('puff_validee_' + n)) { pasNotee = n; continue }
    if (atheriaRetirer(p, 'atheria:puff_' + n, 1) !== 1) continue   // retirée d'abord : rien n'est payé sans Puff
    p.persistentData.putInt('atheria_puffs_vendues', vendues | (1 << n))
    server.runCommandSilent('give ' + nom + ' atheria:bon_caf ' + ATHERIA_PRIX_PUFF)
    atheriaHudBanniere(p, 'quete', 'Eniy', 'Puff n° ' + n + ' vendue, + ' + ATHERIA_PRIX_PUFF + ' bons', '« Je la revendrai 10 fois plus cher. À quelqu\'un d\'autre. »')
    return 1
  }
  if (pasNotee) { atheriaHudBanniere(p, 'info', 'Eniy', '', '« La Puff n° ' + pasNotee + ', note-la d\'abord dans ta collection (récupère la récompense de sa quête). Après, on parle affaires. »'); return 0 }
  atheriaHudBanniere(p, 'info', 'Eniy', '', proposee ? '« Celle-là, tu me l\'as déjà vendue. Je rachète pas 2 fois la même. »' : '« Pas de Puff, pas de bons. C\'est comme ça. »')
  return 0
}

ServerEvents.commandRegistry(event => {
  var { commands: Commands } = event
  atheriaEvtCommandes(event)
  // rachat des Puffs par Eniy : la Puff est retirée AVANT le paiement ; chaque numéro ne se vend qu'une fois par joueur
  event.register(Commands.literal('atheria_vendre_puff').requires(src => src.hasPermission(2))
    .then(Commands.argument('joueur', event.arguments.PLAYER.create(event)).executes(ctx => {
      var p = event.arguments.PLAYER.getResult(ctx, 'joueur')
      return atheriaVendrePuff(ctx.source.server, p)
    })))
  // achat chez un PNJ : /atheria_payer <joueur> <prix> <objet> (bons CAF comptés sur tout l'inventaire)
  var Arg = event.arguments
  event.register(Commands.literal('atheria_payer').requires(src => src.hasPermission(2))
    .then(Commands.argument('joueur', Arg.PLAYER.create(event))
      .then(Commands.argument('prix', Arg.INTEGER.create(event))
        .then(Commands.argument('objet', Arg.GREEDY_STRING.create(event)).executes(ctx => {
          var p = Arg.PLAYER.getResult(ctx, 'joueur')
          var prix = Number(Arg.INTEGER.getResult(ctx, 'prix'))   // java.lang.Integer : sans Number(), !== est toujours vrai
          var objet = String(Arg.GREEDY_STRING.getResult(ctx, 'objet')).trim()
          var server = ctx.source.server, nom = p.username
          var a = atheriaCompter(p, 'atheria:bon_caf')
          if (a < prix) { atheriaHudAction(p, 'atheria:bon_caf', 'Il te manque ' + (prix - a) + ' bons. Eniy fait pas crédit.', 'rouge'); return 0 }
          if (atheriaRetirer(p, 'atheria:bon_caf', prix) !== prix) { atheriaHudAction(p, 'atheria:bon_caf', 'Paiement refusé.', 'rouge'); return 0 }   // ne devrait pas arriver : compté juste avant
          server.runCommandSilent('give ' + nom + ' ' + objet + ' 1')
          atheriaHudBanniere(p, 'quete', 'Eniy', 'Achat conclu, - ' + prix + ' bons', '« Pas remboursé, pas garanti, pas de questions. »')
          return 1
        })))))
  event.register(Commands.literal('titres').executes(ctx => {
    var player = ctx.source.player
    var titres = []
    player.tags.forEach(t => { if (String(t).startsWith('titre_')) titres.push((global.ATHERIA_TITRES || {})[String(t).substring(6)] || String(t).substring(6)) })
    // dans le carnet, sur un bout de papier à gauche de l'écran (mod atheria_hud)
    atheriaHudNoteDemandee(player, 'Tes titres', titres.length ? titres.join(', ') : 'Aucun pour l\'instant. Ça se gagne sur le terrain.', titres.length + (titres.length > 1 ? ' titres' : ' titre'))
    return 1
  }))
})
