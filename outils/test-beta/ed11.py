import io
p='pilote.ps1'; t=io.open(p,encoding='utf-8-sig').read()
a="        elseif ($x -eq 'FIN') { $resultat = 'fini' }"
assert t.count(a)==1
t=t.replace(a,"        elseif ($x -match '^JFR (\S+) (\d+)') { try { $pjf = Start-Process $Jcmd -ArgumentList \"$($script:jeuPid) JFR.start name=$($Matches[1]) settings=default duration=$($Matches[2])s filename=`\"$Sortie\$($Matches[1]).jfr`\"\" -NoNewWindow -PassThru -RedirectStandardOutput \"$Sortie\jfr-$($Matches[1]).txt\"; [void]$pjf.WaitForExit(20000); J \"JFR $($Matches[1]) lance pour $($Matches[2]) s\" | Out-Null } catch { J \"JFR impossible : $_\" | Out-Null } }\n"+a)
io.open(p,'w',encoding='utf-8-sig').write(t)
p='zz_beta_client.js'; t=io.open(p,encoding='utf8').read()
a="    zLog('PILES longoni 14')\n  }, { w: 500, mesure: true }),"
assert t.count(a)==1
t=t.replace(a,"    zLog('JFR longoni 40')\n  }, { w: 900, mesure: true }),")
a="  S('lg hameau comptage',"
assert t.count(a)==1
t=t.replace(a,"  S('lg hameau jfr', () => zLog('JFR hameau 30'), { w: 700, mesure: true }),\n"+a)
# mesure propre du delai de dialogue : deux fois de suite au meme PNJ, la 2e sans chargement
a="  .concat(zParler('dialogue.bakoutoubo', 4, 'bakoutoubo', PNJ_HAMEAU))\n  .concat(zParler('dialogue.iwania'"
assert t.count(a)==1
t=t.replace(a,"  .concat(zParler('dialogue.bakoutoubo', 4, 'bakoutoubo', PNJ_HAMEAU))\n  .concat([S('pause calme', () => {}, { w: 240 })]).concat(zParler('dialogue.bakoutoubo', 4, 'bakoutoubo', PNJ_HAMEAU))\n  .concat([S('pause calme 2', () => {}, { w: 240 })]).concat(zParler('dialogue.bakoutoubo', 4, 'bakoutoubo', PNJ_HAMEAU))\n  .concat(zParler('dialogue.iwania'")
io.open(p,'w',encoding='utf8').write(t)
