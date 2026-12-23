// Journal du serveur : on ne garde du mod TaCZ Tactical Breaching que ses avertissements et ses erreurs.
// À chaque tir, sa partie « tirs entendus de loin » écrit 2 lignes plus 2 par joueur connecté, et cela deux fois (ses deux
// crochets), sans réglage pour le couper (1.0.5, dernière version au 23/12) : 16 lignes par tir à 3 joueurs (journal du
// serveur du 20/12), 52 à 12 joueurs. Pendant l'attaque de Longoni le journal devenait illisible et le serveur perdait du
// temps à l'écrire. Les tirs lointains eux-mêmes ne changent pas.
try {
  Java.loadClass('org.apache.logging.log4j.core.config.Configurator').setLevel('com.victoriomods.taczballisticbreaching.TaczTacticalBreaching', Java.loadClass('org.apache.logging.log4j.Level').WARN)
} catch (e) {
  console.warn('[Atheria journal] le journal du mod des tirs lointains n\'a pas pu être réduit : ' + e)
}
