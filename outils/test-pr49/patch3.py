p = 'instances/Atheria-test-PR49/minecraft/kubejs/client_scripts/zz_pr49.js'
s = open(p, encoding='utf8').read()
aide = '''var P49N = { vu: false }
function pFerme() {
  var sc = Client.screen; if (sc == null) return
  var nom = '' + sc
  if (nom.indexOf('KnockdownNoticeScreen') >= 0) {
    if (!P49N.vu) { P49N.vu = true; pShot('00_avis_first_aid'); console.info('[PR49] avis First Aid affiche : ' + nom); return }
    var ok = false
    sc.children().forEach(w => { if (!ok && w.onPress) { w.onPress(); ok = true; console.info('[PR49] avis First Aid : bouton ' + w.getMessage().getString()) } })
    if (!ok) Client.setScreen(null)
    return
  }
  console.info('[PR49] ecran ferme ' + nom); Client.setScreen(null)
}
function pStep'''
s = s.replace('function pStep', aide, 1)
s = s.replace("if (Client.screen != null) { if (P49.pret % 40 == 39) Client.setScreen(null) }", "if (Client.screen != null && P49.pret % 40 == 39) pFerme()")
s = s.replace("if (Client.screen != null && !P49.fini) { console.info('[PR49] ecran ferme ' + Client.screen); Client.setScreen(null) }", "if (Client.screen != null && !P49.fini && P49.t % 10 == 5) pFerme()")
s = s.replace(".toString().substring(0, 400)", ".toString()").replace(".toString().substring(0, 600)", ".toString()")
assert s.count('pFerme()') == 3, s.count('pFerme()')
open(p, 'w', encoding='utf8').write(s)

q = 'outils/test-pr49/pilote.ps1'
t = open(q, encoding='utf8').read()
t = t.replace('$FF="$R\\outils\\ffmpeg\\bin\\ffmpeg.exe"', '$FFEXE="$R\\outils\\ffmpeg\\bin\\ffmpeg.exe"').replace('$psi.FileName=$FF;', '$psi.FileName=$FFEXE;')
t = t.replace('$ff=$null', '$film=$null').replace('$ff=[Diagnostics', '$film=[Diagnostics').replace("-and $ff){ if(-not $ff.HasExited){ $ff.StandardInput.Write('q'); $ff.StandardInput.Flush(); [void]$ff.WaitForExit(20000) } }", "-and $film){ if(-not $film.HasExited){ $film.StandardInput.Write('q'); $film.StandardInput.Flush(); [void]$film.WaitForExit(20000) } }")
assert '$FFEXE' in t and '$ff' not in t.replace('$ffmpeg', ''), 'ff'
open(q, 'w', encoding='utf8').write(t)
print('ok')
