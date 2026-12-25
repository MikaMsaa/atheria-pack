# Fabrique le scenario et le lanceur du 19/12 a partir de ceux du 13/12 (aucun ancien fichier modifie).
import re,io
s=io.open('zz_test_sons.scenario-siege-1312.js',encoding='utf-8-sig').read()
etapes='''var TS_ETAPES = [
  { c: 'gamerule doDaylightCycle false', w: 1, n: 'PREP cycle coupe' },
  { c: 'gamerule doWeatherCycle false', w: 1, n: 'PREP meteo coupee' },
  { c: 'gamerule doMobSpawning false', w: 1, n: 'PREP pas d apparition naturelle (un monstre proche bloque les pistes)' },
  { c: 'weather clear', w: 1, n: 'PREP temps clair' },
  { c: 'time set 1000', w: 1, n: 'ETAPE 1 jour' },
  { c: 'tp @s 2560 67 -2870', w: 4, n: 'ETAPE 1 hors de l enceinte' },
  { c: 'stopsound @s music', w: 40, n: 'ETAPE 1 musique de jour attendue' },
  { c: 'stopsound @s music', w: 1, n: 'ETAPE 1 coupure demandee' },
  { c: 'time set 18000', w: 30, n: 'ETAPE 1 musique de nuit attendue' },
  { c: 'tp @s 2502 67 -2966', w: 5, n: 'ETAPE 2 centre du district, nuit' },
  { c: 'stopsound @s music', w: 45, n: 'ETAPE 2 refuge et groupe electrogene' },
  { c: 'time set 3000', w: 1, n: 'ETAPE 3 de jour, pour que des travaux soient possibles' },
  { c: 'tp @s 2470 67 -3010', w: 2, n: 'ETAPE 3 parmi les habitants' },
  { c: 'fill 2467 70 -3013 2473 70 -3007 minecraft:stone', w: 45, n: 'ETAPE 3 TEMOIN sec sous un toit' },
  { c: 'weather rain', w: 45, n: 'ETAPE 3 PLUIE sous un toit' },
  { c: 'weather clear', w: 5, n: 'ETAPE 3 fin de pluie' },
  { c: 'siege lancer', w: 45, n: 'ETAPE 4 siege' },
  { c: 'live stop', w: 12, n: 'ETAPE 4 arret' },
  { c: 'time set 18000', w: 1, n: 'ETAPE 5 nuit' },
  { c: 'tp @s 2560 67 -2870', w: 3, n: 'ETAPE 5 dehors' },
  // atheria_lunes.js remet #horde a 0 toutes les 5 s : on la repose toutes les 10 ticks
  { c: 'scoreboard players set #horde atheria 1', rep: 10, w: 20, n: 'ETAPE 5 horde' },
  { c: 'scoreboard players set #horde atheria 0', w: 8, n: 'ETAPE 5 fin de horde' },
  { c: 'time set 12400', w: 1, n: 'ETAPE 6 crepuscule' },
  // atheria_decouvertes.js ignore les joueurs en creatif
  { c: 'gamemode survival', w: 1, n: 'ETAPE 6 survie' },
  { c: 'tp @s 2450 70 -1950', w: 12, n: 'ETAPE 6 Majicavo' },
  { c: 'gamemode creative', w: 1, n: 'ETAPE 7 creatif' },
  { c: 'tp @s 2560 67 -2870', w: 1, n: 'ETAPE 7 dehors' },
  // intervalle entre deux cris : 25 a 70 s, donc 80 s au lieu de 60
  { c: 'time set 12500', w: 80, n: 'ETAPE 7 chiens et roussettes' }
]
'''
s,n=re.subn(r'var TS_ETAPES = \[.*?\n\]\n',lambda m:etapes,s,flags=re.S); assert n==1
a="  if (TS.t >= e.w * 20) { TS.i++; TS.t = 0 }"
assert s.count(a)==1
s=s.replace(a,"  if (e.rep && TS.t > 1 && TS.t % e.rep == 0) Client.player.connection.sendCommand(e.c)\n"+a)
s=s.replace('20 * 60 * 1000','13 * 60 * 1000').replace('delai de 20 min','delai de 13 min')
s+='''
// 19/12 : journal de chaque son atheria:* demande au moteur, et debut / fin reels des musiques
NativeEvents.onEvent('net.neoforged.neoforge.client.event.sound.PlaySoundEvent', event => {
  try {
    var x = event.getSound()
    if (x == null) return
    var id = String(x.getLocation())
    if (id.indexOf('atheria:') == 0 || String(x.getSource()).toLowerCase() == 'music')
      tsLog('SON ' + id + ' ' + x.getSource() + ' | ' + Number(x.getX()).toFixed(0) + ' ' + Number(x.getY()).toFixed(0) + ' ' + Number(x.getZ()).toFixed(0))
  } catch (e) { tsLog('erreur son : ' + e) }
})
var TSM = { fond: null, piste: null, f0: 0, p0: 0 }
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => {
  if (!Client.player) return
  if (typeof ATHERIA_SONS === 'undefined') { if (!TSM.avis) { TSM.avis = true; tsLog('ATHERIA_SONS invisible : pas de suivi des musiques') } return }
  var sm = Client.getSoundManager();
  ['fond', 'piste'].forEach(k => {
    var s = ATHERIA_SONS[k], vu = s != null && sm.isActive(s) ? s : null
    if (TSM[k] === vu) return
    if (TSM[k]) tsLog('MUSIQUE FIN ' + k + ' ' + TSM[k].getLocation() + ' apres ' + ((Date.now() - TSM[k + '0']) / 1000).toFixed(1) + ' s')
    TSM[k] = vu
    if (vu) { TSM[k + '0'] = Date.now(); tsLog('MUSIQUE DEBUT ' + k + ' ' + vu.getLocation() + ' fichier ' + (vu.getSound() ? vu.getSound().getLocation() : '?')) }
  })
})
'''
io.open('zz_test_sons.scenario-musique-1912.js','w',encoding='utf-8',newline='\n').write(s)

p=io.open('lancer-test-sons.ps1',encoding='utf-8-sig').read()
def r(a,b):
    global p; assert p.count(a)>=1,a; p=p.replace(a,b)
r('test-siege2-1312','test-musique-1912'); r('$DelaiMaxMin = 10','$DelaiMaxMin = 14'); r('au plus tard 10 min','au plus tard 14 min')
wn=[l for l in io.open('../../test-beta/pilote.ps1',encoding='utf-8-sig') if 'public class WN{' in l][0]
r('. "$PSScriptRoot\\inactivite.ps1"\n','. "$PSScriptRoot\\inactivite.ps1"\n'+wn)
r("$g.MainWindowHandle -ne [IntPtr]::Zero -and -not [Disc]::IsIconic($g.MainWindowHandle)) {","$g.MainWindowHandle -ne [IntPtr]::Zero -and -not [Disc]::IsIconic($g.MainWindowHandle)) { try { [WN]::SansFocus($g.MainWindowHandle) } catch {};")
io.open('lancer-test-musique-1912.ps1','w',encoding='utf-8-sig',newline='\r\n').write(p.replace('\r\n','\n'))
j=io.open('job-test-sons.json',encoding='utf-8-sig').read()
j=j.replace('lancer-test-sons.ps1','lancer-test-musique-1912.ps1').replace('test-vie-copie','test-musique-copie').replace('vie des villes a Longoni, superplat, ~6 min en jeu','sound design du 19/12, superplat, 14 min au plus')
io.open('job-test-musique-1912.json','w',encoding='utf-8').write(j)
g=io.open('guetteur-sons.ps1',encoding='utf-8-sig').read()
g=g.replace('job-test-sons.json','job-test-musique-1912.json').replace('guetteur.txt','guetteur-1912.txt').replace('guetteur-fini.txt','guetteur-fini-1912.txt')
io.open('guetteur-musique-1912.ps1','w',encoding='utf-8-sig').write(g)
