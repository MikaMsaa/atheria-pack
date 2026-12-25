// ESSAI PC 25/12 (fil des sons, passe G) — écrit par le fil du PC, UNIQUEMENT dans la copie d'essai, retiré après l'essai.
// 1) Note la vie du joueur quand elle change : « [ESSAI G] <ms> vie 20.00 -> 18.00 | <monde> | x y z ».
// 2) Cas G5 : quitter le monde vers l'écran titre puis y revenir, sans clavier ni souris (mêmes appels que la phase
//    « mortreco » du robot du test bêta du 04/12). Ordres lus 2 fois par seconde dans kubejs/essai_sons_g5.json :
//      { "id": 1, "a": "quitter" }                       quitte le monde (enregistre) et affiche l'écran titre
//      { "id": 2, "a": "revenir", "monde": "essai-2312" } rouvre le monde depuis l'écran titre
//      { "id": 3, "a": "fin" }                            écrit « [BETA] FIN » (secours si le monde ne revient pas)
//    Hors du monde, une ligne « [BETA] coeur attente du monde (essai G5) » toutes les 10 s : le pilote du jeu sait que le jeu vit.
// Journal : logs/kubejs/client.log, lignes « [ESSAI G] <ms> ... ».
var ESSAI_G = { id: null, vie: null, coeur: 0, lot: 0, dehors: false, etait: null, err: 0 }
function essaiGEcran() { return Client.screen == null ? '-' : ('' + Client.screen).replace(/@[0-9a-f]+$/, '').split('.').pop() }
function essaiGMonde() {
  var m = '?'
  try { m = '' + Client.level.dimension; if (!/^[a-z0-9_.-]+:[a-z0-9_.\/-]+$/.test(m)) m = '' + Client.level.dimension().location() } catch (e) { m = '?' }
  return m
}
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  var G = ESSAI_G
  try {
    G.lot++
    var dans = !!(Client.level && Client.player)
    if (dans !== G.etait) {
      console.info('[ESSAI G] ' + Date.now() + (dans ? ' dans le monde ' + essaiGMonde() : ' hors du monde') + ' | ecran ' + essaiGEcran())
      G.etait = dans
      if (!dans) { G.vie = null; G.coeur = 0 }
    }
    if (dans) {
      var p = Client.player, v = p.getHealth()
      if (G.vie === null || Math.abs(v - G.vie) >= 0.05) {
        console.info('[ESSAI G] ' + Date.now() + ' vie ' + (G.vie === null ? '?' : G.vie.toFixed(2)) + ' -> ' + v.toFixed(2) + ' | ' + essaiGMonde() + ' | ' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ' ' + p.z.toFixed(1))
        G.vie = v
      }
    } else if (G.dehors && Date.now() - G.coeur > 10000) {
      // seulement après un « quitter » demandé : au lancement du jeu, le pilote ne doit pas croire que la partie a commencé
      G.coeur = Date.now()
      console.info('[BETA] coeur attente du monde (essai G5), ecran ' + essaiGEcran())
    }
    if (G.lot % 10 != 0) return
    var o = null
    try { o = JsonIO.read('kubejs/essai_sons_g5.json') } catch (x) { return }
    if (!o || o.get('id') == null) return
    var id = '' + o.get('id')
    if (G.id === null) { G.id = id; return }   // premier passage : un ancien ordre n'est pas rejoué
    if (id == G.id) return
    G.id = id
    var a = '' + o.get('a')
    if (a == 'quitter') {
      if (!dans) { console.info('[ESSAI G] ' + Date.now() + ' quitter : déjà hors du monde, rien fait'); return }
      console.info('[ESSAI G] ' + Date.now() + ' quitter : sortie du monde vers l\'écran titre')
      G.dehors = true
      var TS = Java.loadClass('net.minecraft.client.gui.screens.TitleScreen')
      Client.level.disconnect(); Client.disconnect(); Client.setScreen(new TS())
      console.info('[ESSAI G] ' + Date.now() + ' quitter : fait, ecran ' + essaiGEcran())
    } else if (a == 'revenir') {
      if (Client.level) { console.info('[ESSAI G] ' + Date.now() + ' revenir : déjà dans un monde, rien fait'); return }
      var nom = '' + o.get('monde')
      console.info('[ESSAI G] ' + Date.now() + ' revenir : ouverture du monde ' + nom + ' depuis ' + essaiGEcran())
      console.info('[BETA] coeur ouverture du monde ' + nom + ' (essai G5)')
      Client.createWorldOpenFlows().openWorld(nom, () => { console.info('[ESSAI G] ' + Date.now() + ' revenir : ouverture REFUSEE par le jeu') })
      console.info('[ESSAI G] ' + Date.now() + ' revenir : demande passée, ecran ' + essaiGEcran())
    } else if (a == 'fin') {
      console.info('[ESSAI G] ' + Date.now() + ' fin demandée par le pilote du son')
      console.info('[BETA] FIN')
    } else console.info('[ESSAI G] ' + Date.now() + ' ordre inconnu : ' + a)
  } catch (x) { if (G.err < 5) { G.err++; console.info('[ESSAI G] ' + Date.now() + ' erreur : ' + x) } }
})
